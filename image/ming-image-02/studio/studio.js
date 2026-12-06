"use strict";
const $ = id => document.getElementById(id);
const space = "https://inclusionai-ming-image-0-2-design-layer.hf.space";
const endpoint = space + "/gradio_api/call/decompose";
const local = location.origin === "http://127.0.0.1:8764";
const publicPage = "https://bear2u.github.io/mac-studio-benchmark/";
let selection = null, busy = false, resultUrls = [];
const layerTitle = i => i === 0 ? "모델 합성본" : "레이어 " + String(i).padStart(2, "0");
function status(text, error = false) {
  $("status").textContent = text;
  $("status").classList.toggle("error", error);
}
function show(url, title, name) {
  $("empty").hidden = true;
  $("preview").hidden = false;
  $("preview").src = url;
  $("preview").alt = title;
  $("view-title").textContent = title;
  $("save").hidden = !name;
  if (name) { $("save").href = url; $("save").download = name; }
}
let stack = [];
const stackDialog = $("stack-dialog");
const stackCanvas = $("stack-canvas");

function drawStack() {
  const ctx = stackCanvas.getContext("2d");
  ctx.clearRect(0, 0, stackCanvas.width, stackCanvas.height);
  // The frontmost layer is first in the list, so paint in reverse order.
  for (let i = stack.length - 1; i >= 0; i--) {
    if (stack[i].visible) ctx.drawImage(stack[i].image, 0, 0);
  }
  const visible = stack.filter(layer => layer.visible).length;
  $("stack-info").textContent = `${stackCanvas.width} × ${stackCanvas.height} px · ${visible}/${stack.length}장 표시`;
}

function renderStackList() {
  const list = $("stack-list");
  list.replaceChildren();
  stack.forEach((layer, position) => {
    const row = document.createElement("li");
    row.className = "stack-row";
    const label = document.createElement("label");
    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.checked = layer.visible;
    toggle.setAttribute("aria-label", layer.name + " 표시");
    toggle.onchange = () => {
      layer.visible = toggle.checked;
      drawStack();
    };
    const thumbnail = layer.image.cloneNode();
    thumbnail.className = "";
    label.append(toggle, thumbnail, document.createTextNode(layer.name));
    row.append(label);
    for (const [offset, arrow, direction] of [[-1, "↑", "앞으로"], [1, "↓", "뒤로"]]) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = arrow;
      button.title = layer.name + " " + direction;
      button.setAttribute("aria-label", button.title);
      const next = position + offset;
      button.disabled = next < 0 || next >= stack.length;
      button.onclick = () => {
        stack.splice(position, 1);
        stack.splice(next, 0, layer);
        renderStackList();
        const buttons = list.children[next].querySelectorAll("button");
        const preferred = buttons[offset === -1 ? 0 : 1];
        (preferred.disabled ? list.children[next].querySelector("input") : preferred).focus();
        drawStack();
      };
      row.append(button);
    }
    list.append(row);
  });
}

$("open-stack").onclick = async () => {
  const current = stack;
  try {
    await Promise.all(current.map(layer => layer.image.decode()));
    if (current !== stack || !current.length) return;
    const image = current[0].image;
    stackCanvas.width = image.naturalWidth;
    stackCanvas.height = image.naturalHeight;
    renderStackList();
    drawStack();
    stackDialog.showModal();
  } catch {
    if (current === stack) status("레이어 이미지를 열 수 없습니다.", true);
  }
};
$("close-stack").onclick = () => stackDialog.close();
$("export-stack").onclick = () => {
  stackCanvas.toBlob(blob => {
    if (!blob) { $("stack-info").textContent = "합성 PNG를 저장하지 못했습니다."; return; }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "recomposed.png";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }, "image/png");
};

function clearResults() {
  if (stackDialog.open) stackDialog.close();
  stack = [];
  $("stack-list").replaceChildren();
  $("open-stack").hidden = true;
  for (const url of resultUrls) URL.revokeObjectURL(url);
  resultUrls = [];
  $("layers").className = "";
  $("layers").textContent = "";
  $("total").textContent = "";
  $("save").hidden = true;
}
function render(blobs, descriptions) {
  clearResults();
  resultUrls = blobs.map(blob => URL.createObjectURL(blob));
  $("layers").className = "tiles";
  $("total").textContent = (blobs.length - 1) + "장 · 앞에서 뒤 순서";
  resultUrls.forEach((url, i) => {
    const button = document.createElement("button");
    button.type = "button"; button.className = "tile";
    const img = document.createElement("img"); img.src = url; img.className = "thumb"; img.alt = "";
    const label = document.createElement("span"); label.textContent = layerTitle(i);
    button.append(img, label);
    if (i > 0) {
      const description = descriptions[i - 1];
      stack.push({image: img, visible: true, name: description ? layerTitle(i) + " · " + description : layerTitle(i)});
    }
    button.onclick = () => {
      for (const other of $("layers").children) other.setAttribute("aria-pressed", String(other === button));
      show(url, layerTitle(i), (i ? "layer-" + String(i).padStart(2, "0") : "composite") + ".png");
    };
    $("layers").append(button);
  });
  $("layers").firstElementChild.click();
  $("open-stack").hidden = false;
}
$("provider").textContent = local ? "이 Mac에서 MLX 8비트 모델로 처리합니다." : "분해를 누르면 이미지가 Hugging Face 공식 Space로 전송됩니다. 이 Space의 GPU 시간 제한을 충족하는 Hugging Face 계정이 필요합니다.";
if (local) {
  $("back").href = publicPage + "?section=image#ming-image-design-layer";
  $("credentials").hidden = true;
  $("alternative").firstElementChild.href = publicPage + "image/ming-image-02/studio/";
  $("alternative").firstElementChild.textContent = "공식 Space로 실행하는 화면 ↗";
}
let inputVersion = 0;
const samples = document.querySelectorAll(".sample");
async function selectInput(file, sample = null) {
  const version = ++inputVersion;
  if (selection) URL.revokeObjectURL(selection.url);
  selection = null;
  clearResults();
  $("run").disabled = true;
  $("preview").hidden = true;
  $("preview").removeAttribute("src");
  $("empty").hidden = false;
  $("view-title").textContent = "미리보기";
  for (const item of samples) item.setAttribute("aria-pressed", "false");
  $("filename").textContent = sample ? sample.textContent.trim() : file?.name || "선택한 파일 없음";
  if (!file && !sample) { status("샘플을 선택하거나 이미지를 첨부하세요."); return; }

  let url;
  try {
    if (sample) {
      $("file").value = "";
      status("샘플 원본을 불러오는 중…");
      const response = await fetch(sample.dataset.src);
      if (!response.ok) throw new Error("샘플 이미지를 불러올 수 없습니다.");
      file = await response.blob();
    }
    if (version !== inputVersion) return;
    if (!["image/png","image/jpeg","image/webp"].includes(file.type) || file.size > 20 * 1024 * 1024) {
      throw new Error("20 MB 이하의 PNG, JPEG, WebP 파일을 선택하세요.");
    }
    url = URL.createObjectURL(file);
    const img = new Image(); img.src = url; await img.decode();
    if (version !== inputVersion) { URL.revokeObjectURL(url); return; }
    if (img.naturalWidth * img.naturalHeight > 40000000) throw new Error("4천만 화소 이하의 이미지를 선택하세요.");
    if (sample) {
      sample.setAttribute("aria-pressed", "true");
      if (!$("description").value.trim()) $("count").value = sample.dataset.count;
    }
    selection = {file, url};
    show(url, "입력 이미지");
    $("run").disabled = false;
    status("분해할 준비가 됐습니다.");
  } catch (err) {
    if (url) URL.revokeObjectURL(url);
    if (version === inputVersion) status(err.message || "이미지를 읽을 수 없습니다.", true);
  }
}
$("file").onchange = () => selectInput($("file").files[0]);
for (const sample of samples) sample.onclick = () => selectInput(null, sample);
function asDataUrl(file) {
  return new Promise((resolve,reject) => {
    const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = () => reject(new Error("파일 읽기 실패")); r.readAsDataURL(file);
  });
}
async function post(url, data, headers, signal) {
  const response = await fetch(url, {method:"POST",headers:{"Content-Type":"application/json",...headers},body:JSON.stringify(data),signal});
  if (!response.ok) {
    let detail;
    try { const body = await response.json(); detail = body.error || body.detail; } catch {}
    throw new Error(typeof detail === "string" ? detail : "서버 응답 오류 · HTTP " + response.status);
  }
  return response.json();
}
function parseEvent(block) {
  const lines = block.trim().split(/\r?\n/);
  const event = lines.find(s => s.startsWith("event:"))?.slice(6).trim();
  if (!["complete","error"].includes(event)) return null;
  const raw = lines.filter(s => s.startsWith("data:")).map(s=>s.slice(5).trimStart()).join("\n");
  const data = raw ? JSON.parse(raw) : null;
  if (event === "error") throw new Error(data?.error || data?.message || "공식 Space에서 실행에 실패했습니다.");
  return data?.[0];
}
async function awaitResult(id, headers, signal) {
  const response = await fetch(endpoint + "/" + encodeURIComponent(id), {headers,signal});
  if (!response.ok) throw new Error("결과 연결 오류 · HTTP " + response.status);
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let pending = "";
  try {
    while (true) {
      const {done,value} = await reader.read();
      pending += value || "";
      const blocks = pending.split(/\r?\n\r?\n/);
      pending = blocks.pop();
      if (done && pending.trim()) blocks.push(pending);
      for (const block of blocks) { const result = parseEvent(block); if (result) return result; }
      if (done) throw new Error("결과 수신 전에 공식 Space 연결이 종료됐습니다.");
    }
  } finally { await reader.cancel().catch(()=>{}); }
}
async function getImages(payload, count, headers, signal) {
  if (!payload?.composite || !Array.isArray(payload.layers) || payload.layers.length !== count) throw new Error("서버가 요청한 레이어를 모두 반환하지 않았습니다.");
  return Promise.all([payload.composite,...payload.layers].map(async value => {
    const url = new URL(value, space);
    if (local ? !value.startsWith("data:image/png;base64,") : url.origin !== space) throw new Error("결과 이미지 주소를 확인할 수 없습니다.");
    const r = await fetch(url,{headers:local ? {} : headers,signal});
    if (!r.ok) throw new Error("PNG 다운로드 오류 · HTTP " + r.status);
    const blob = await r.blob();
    if (blob.type !== "image/png") throw new Error("PNG 결과를 열 수 없습니다.");
    return blob;
  }));
}
$("controls").onsubmit = async e => {
  e.preventDefault(); if (!selection || busy) return;
  const count = Number($("count").value);
  const desc = $("description").value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  if (desc.length && desc.length !== count) { status("레이어 수와 지정한 줄 수를 맞춰 주세요.",true); return; }
  const spec = "Decompose this image into " + count + " layers." + (desc.length ? "\n" + desc.map((s,i)=> "Layer "+(i+1)+": "+s).join("\n") : "");
  const token = $("token").value.trim();
  const headers = !local && token ? {Authorization:"Bearer "+token} : {};
  busy = true; $("inputs").disabled = true; $("run").textContent = "분해 중…";
  const start = Date.now();
  const tick = () => status((local ? "Mac에서 처리 중" : "공식 Space에 요청 중") + " · " + Math.floor((Date.now()-start)/1000) + "초");
  tick(); const clock = setInterval(tick,1000);
  try {
    const signal = AbortSignal.timeout(15*60*1000);
    const image = await asDataUrl(selection.file);
    let result;
    if (local) result = await post("/api/decompose",{image,count,spec},headers,signal);
    else {
      const job = await post(endpoint,{data:[image,"512 · fastest",4,1.0,42,count,spec]},headers,signal);
      if (!job.event_id) throw new Error("공식 Space가 작업 번호를 반환하지 않았습니다.");
      result = await awaitResult(job.event_id,headers,signal);
    }
    const blobs = await getImages(result,count,headers,signal);
    render(blobs, desc); status("분해 완료 · "+count+"장 · 전체 "+Math.round((Date.now()-start)/1000)+"초");
  } catch(err) {
    let msg = err.message || "분해에 실패했습니다.";
    if (!local && /quota|duration|subscribe|unauthori|401|403|authentication/i.test(msg)) {
      $("credentials").open = true;
      msg = "공식 Space의 인증 또는 GPU 할당량 제한입니다. 사용 가능한 계정 토큰을 입력하거나 이 Mac의 8비트 모델로 열어 주세요. ("+msg+")";
    }
    status(msg,true);
  } finally { clearInterval(clock); busy = false; $("inputs").disabled = false; $("run").textContent="분해"; }
};
// An image can be selected while the deferred script is still downloading.
if ($("file").files.length) $("file").onchange();
