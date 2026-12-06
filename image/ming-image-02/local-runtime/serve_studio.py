"""Serve the benchmark's upload UI and the installed MLX model on this Mac."""
import h3_parts
import base64
import binascii
import io
import os
import json
import re
import shutil
import subprocess
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image, ImageOps, UnidentifiedImageError

ROOT = Path(os.environ.get("MING_STUDIO_ROOT", Path.home() / "Documents/ChatGPT/ming image"))
UI = Path(__file__).resolve().parents[1] / "studio"
MODEL = ROOT / "models/Ming-Image-0.2-Design-Layer-8bit"
ENGINE = ROOT / "local-runtime/ming-image-swift/.build/release/MingImageGate"
PORT = 8764
ORIGIN = f"http://127.0.0.1:{PORT}"
SLOT = threading.Lock()
ASSETS = {"/": ("index.html", "text/html; charset=utf-8"),
          "/studio.css": ("studio.css", "text/css; charset=utf-8"),
          "/studio.js": ("studio.js", "text/javascript; charset=utf-8")}
ASSETS["/chat.js"] = ("chat.js", "text/javascript; charset=utf-8")
ASSETS["/jobs.js"] = ("jobs.js", "text/javascript; charset=utf-8")
for image in (UI / "archive").glob("*/*.png"):
    name = image.relative_to(UI).as_posix()
    ASSETS["/" + name] = (name, "image/png")
for sample in (UI / "samples").glob("*"):
    mime = {".png": "image/png", ".webp": "image/webp"}.get(sample.suffix)
    if mime and sample.is_file():
        name = sample.relative_to(UI).as_posix()
        ASSETS["/" + name] = (name, mime)
LIMIT = 20 * 1024 * 1024

def read_input(payload, path):
    count = payload.get("count")
    if type(count) is not int or not 2 <= count <= 12:
        raise ValueError("레이어 수는 2~12 사이여야 합니다.")
    spec = payload.get("spec")
    if not isinstance(spec, str) or len(spec) > 12000 or spec.splitlines()[:1] != [f"Decompose this image into {count} layers."]:
        raise ValueError("레이어 지정문을 확인하세요.")
    url = payload.get("image")
    if not isinstance(url,str) or not re.match(r"^data:image/(png|jpeg|webp);base64,",url):
        raise ValueError("PNG, JPEG 또는 WebP 파일을 선택하세요.")
    data = base64.b64decode(url.split(",",1)[1],validate=True)
    if len(data) > LIMIT: raise ValueError("20 MB 이하의 파일을 선택하세요.")
    with Image.open(io.BytesIO(data)) as im:
        if im.format not in ("PNG","JPEG","WEBP") or im.width*im.height > 40_000_000:
            raise ValueError("지원하는 형식의 4천만 화소 이하 이미지를 선택하세요.")
        ImageOps.exif_transpose(im).convert("RGBA").save(path)
    return count,spec

def process(payload):
    with tempfile.TemporaryDirectory(prefix="ming-web-") as temp:
        d=Path(temp)
        count,spec=read_input(payload,d/"input.png")
        (d/"spec.txt").write_text(spec,encoding="utf-8")
        args=[str(ENGINE),"--layer-root",str(MODEL),"--layer-pkg",str(d/"input.png"),
              "--spec-file",str(d/"spec.txt"),"--resolution","512","--seed","42","--out",str(d)]
        result=subprocess.run(args,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=780)
        layers=sorted(d.glob("input_layer*.png"))
        if result.returncode or len(layers)!=count or not (d/"input_composite.png").is_file():
            raise RuntimeError("로컬 MLX 모델이 레이어를 모두 생성하지 못했습니다.")
        def data_url(p):
            return "data:image/png;base64,"+base64.b64encode(p.read_bytes()).decode("ascii")
        return {"composite":data_url(d/"input_composite.png"),"layers":[data_url(p) for p in layers]}

BROWSER_APIS = ("/api/h3-part", "/api/chat", "/api/decompose")


def chat_decision(payload):
    root = Path(__file__).parent / "chat"
    node = shutil.which("node")
    if not node:
        versions = sorted((Path.home() / ".nvm/versions/node").glob("v*/bin/node"), reverse=True)
        node = str(versions[0]) if versions else None
    if not node or not (root / "node_modules/ai").is_dir():
        raise RuntimeError("로컬 CHAT 런타임이 없습니다. chat 폴더에서 npm ci를 실행하세요.")
    run = subprocess.run([node, str(root / "planner.mjs")], input=json.dumps(payload),
                         text=True, capture_output=True, timeout=120)
    if run.returncode:
        print(run.stderr[:500], flush=True)
        raise RuntimeError("로컬 Qwen 응답을 처리하지 못했습니다. 8765 포트의 Qwen4 서버와 요청 내용을 확인하세요.")
    return json.loads(run.stdout)


class Handler(BaseHTTPRequestHandler):
    def send(self,code,mime,body):
        self.send_response(code)
        self.send_header("Content-Type",mime)
        self.send_header("Content-Length",str(len(body)))
        if self.path in BROWSER_APIS and self.headers.get("Origin") == "https://bear2u.github.io":
            self.send_header("Access-Control-Allow-Origin", "https://bear2u.github.io")
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Methods", "POST")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Access-Control-Allow-Private-Network", "true")
        self.send_header("Cache-Control","no-store")
        self.send_header("X-Content-Type-Options","nosniff")
        self.end_headers()
        self.wfile.write(body)

    def respond(self,code,value):
        self.send(code,"application/json",json.dumps(value,ensure_ascii=False).encode())

    def do_GET(self):
        asset=ASSETS.get(self.path.split("?",1)[0])
        if not asset or self.headers.get("Host")!=ORIGIN.split("//")[1]:
            self.send_error(404);return
        name,mime=asset
        self.send(200,mime,(UI/name).read_bytes())

    def do_OPTIONS(self):
        if self.path in BROWSER_APIS and self.headers.get("Host") == ORIGIN.split("//")[1] and self.headers.get("Origin") == "https://bear2u.github.io":
            self.send(204, "text/plain", b"")
        else:
            self.send_error(403)

    def do_POST(self):
        if self.path not in BROWSER_APIS:
            self.send_error(404);return
        origins = (ORIGIN, "https://bear2u.github.io")
        if self.headers.get_content_type() != "application/json" or self.headers.get("Origin") not in origins or self.headers.get("Host") != ORIGIN.split("//")[1]:
            self.respond(403,{"error":"로컬 실행 화면에서 요청하세요."});return
        length=self.headers.get("Content-Length","")
        max_body = 4_000_000 if self.path == "/api/chat" else LIMIT*4//3+100000
        if not length.isdecimal() or int(length)>max_body:
            self.respond(413,{"error":"이미지가 너무 큽니다."});return
        if not SLOT.acquire(blocking=False):
            self.respond(409,{"error":"Mac에서 다른 이미지를 처리 중입니다. 잠시 후 다시 시도하세요."});return
        try:
            self.connection.settimeout(60)
            payload=json.loads(self.rfile.read(int(length)))
            if not isinstance(payload,dict): raise ValueError("잘못된 요청입니다.")
            if self.path == "/api/chat":
                response = chat_decision(payload)
            elif self.path == "/api/h3-part":
                response = h3_parts.generate(payload)
            else:
                response = process(payload)
            self.respond(200,response)
        except (ValueError,binascii.Error,UnidentifiedImageError,Image.DecompressionBombError,OSError) as exc:
            self.respond(400,{"error":str(exc)[:250]})
        except (RuntimeError,subprocess.TimeoutExpired) as exc:
            self.respond(503,{"error":"로컬 실행 제한 시간을 초과했습니다." if isinstance(exc,subprocess.TimeoutExpired) else str(exc)})
        finally:
            SLOT.release()

if __name__=="__main__":
    if not ENGINE.is_file() or not (MODEL/"config.json").is_file() or not (UI/"index.html").is_file():
        raise SystemExit("로컬 모델, MLX 실행기 또는 웹 화면 파일이 없습니다.")
    server=ThreadingHTTPServer(("127.0.0.1",PORT),Handler)
    print(ORIGIN,flush=True)
    server.serve_forever()
