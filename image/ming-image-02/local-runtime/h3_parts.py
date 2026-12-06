"""Generate and edit a single layer with the locally installed MiniMax H3 Image MLX."""
import base64
import io
import os
import secrets
import subprocess
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

RUNTIME = Path(os.environ.get("H3_IMAGE_ROOT", Path.home() / "workspaces/image-test"))
MODEL = RUNTIME / "models/bf16"
CLI = RUNTIME / ".venv/bin/h3-mlx"


def cutout(image, color):
    rgb = np.array(image.convert("RGB"), dtype=np.float32)
    if color == "green":
        dominance = rgb[:, :, 1] - np.maximum(rgb[:, :, 0], rgb[:, :, 2])
    else:
        dominance = np.minimum(rgb[:, :, 0], rgb[:, :, 2]) - rgb[:, :, 1]
    alpha = np.clip((90 - dominance) / 65, 0, 1)
    part = image.convert("RGBA")
    part.putalpha(Image.fromarray(np.uint8(alpha * 255)))
    bounds = part.getbbox()
    if not bounds:
        raise RuntimeError("생성된 파츠가 비어 있습니다. 프롬프트를 바꿔 다시 시도하세요.")
    return part.crop(bounds)


def generate(payload):
    prompt = payload.get("prompt")
    if not isinstance(prompt, str) or not 1 <= len(prompt.strip()) <= 2500:
        raise ValueError("파츠 프롬프트를 1~2500자로 입력하세요.")
    if not CLI.is_file() or not (MODEL / "model_index.json").is_file():
        raise RuntimeError("이 Mac에서 H3 Image MLX 실행기와 모델을 찾을 수 없습니다.")
    with tempfile.TemporaryDirectory(prefix="ming-h3-") as tmp:
        folder = Path(tmp)
        ref = None
        if "reference" in payload:
            url = payload["reference"]
            prefix = "data:image/png;base64,"
            if not isinstance(url, str) or not url.startswith(prefix):
                raise ValueError("참조 이미지는 PNG여야 합니다.")
            with Image.open(io.BytesIO(base64.b64decode(url[len(prefix):], validate=True))) as im:
                if im.format != "PNG" or im.width * im.height > 4_194_304:
                    raise ValueError("참조 파츠 크기를 확인하세요.")
                ref = im.convert("RGBA")
        # Avoid the subject's dominant hue when choosing the removable backdrop.
        green_subject = any(word in prompt.lower() for word in ("green", "초록", "녹색", "연두"))
        if ref is not None:
            pixels = np.asarray(ref.resize((64, 64)), dtype=np.int16)
            visible = pixels[:, :, 3] > 64
            green = pixels[:, :, 1] > np.maximum(pixels[:, :, 0], pixels[:, :, 2]) + 40
            green_subject = green_subject or np.count_nonzero(green & visible) > .08 * np.count_nonzero(visible)
        key = "magenta" if green_subject else "green"
        key_rgb = (255, 0, 255) if green_subject else (0, 255, 0)
        scene = ref is not None and ref.getchannel("A").getextrema()[0] == 255
        args = [str(CLI), "generate", "--model", str(MODEL), "--text-encoder", str(MODEL / "text_encoder"),
                "--seed", str(secrets.randbelow(2**31)), "--output", str(folder / "result.png")]
        width = height = 768
        instruction = prompt.strip()
        if ref is not None:
            ratio = max(.4, min(2.5, ref.width / ref.height))
            width = max(32, round(768 * ratio**.5 / 32) * 32)
            height = max(32, round(768 / ratio**.5 / 32) * 32)
            framed = Image.new("RGB", (width, height), key_rgb)
            fitted = ImageOps.contain(ref, (width, height) if scene else (int(width*.86), int(height*.86)), Image.Resampling.LANCZOS)
            framed.paste(fitted, ((width-fitted.width)//2, (height-fitted.height)//2), fitted)
            framed.save(folder / "reference.png")
            args.extend(["--image", str(folder / "reference.png")])
            instruction = "Edit the subject in <Picture 1> according to this instruction: " + instruction
        if not scene:
            instruction += f". One isolated subject, fully in frame, on a uniform pure chroma {key} backdrop, no ground, no shadow, no text unless requested."
        args.extend(["--width", str(width), "--height", str(height), "--", instruction])
        result = subprocess.run(args, cwd=RUNTIME, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=780)
        if result.returncode or not (folder / "result.png").is_file():
            raise RuntimeError("H3 Image 생성에 실패했습니다. 로컬 모델과 가용 메모리를 확인하세요.")
        with Image.open(folder / "result.png") as output:
            image = output.convert("RGBA") if scene else cutout(output, key)
        buf = io.BytesIO()
        image.save(buf, format="PNG")
        return {"image": "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")}
