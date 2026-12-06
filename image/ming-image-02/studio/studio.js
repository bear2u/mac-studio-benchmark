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
let currentJob = null;
const knownJobs = new Map(archivedJobs.map(job => [job.id, job]));
const historyDefault = "새 작업과 편집 내용은 이 브라우저에 자동 저장됩니다.";
function showJobs(selected = $("jobs").value) {
  const sorted = [...knownJobs.values()].sort((a, b) => (b.created || 0) - (a.created || 0));
  $("jobs").replaceChildren(...sorted.map(job => {
    const date = job.created ? new Date(job.created).toLocaleString("ko-KR") + " · " : "";
    return new Option(date + job.name + " · " + job.count + "장", job.id);
  }));
  if (knownJobs.has(selected)) $("jobs").value = selected;
}
showJobs();
jobsDB.read("jobs").then(records => {
  for (const job of records) {
    if (!knownJobs.get(job.id)?.updated) knownJobs.set(job.id, job);
  }
  showJobs();
}).catch(() => { $("history-note").textContent = "브라우저 저장소를 열 수 없습니다. 기존 예제 작업은 열 수 있습니다."; });

function remember() {
  const job = currentJob;
  if (!job) return;
  const meta = {...job.meta, updated: Date.now(), edits: stack.map(({id,visible,opacity}) => ({id,visible,opacity}))};
  job.meta = meta;
  // Transactions on the metadata store commit in creation order.
  $("history-note").textContent = "작업 저장 중…";
  job.saved = jobsDB.write(meta, job.pendingImages).then(() => {
    job.pendingImages = null;
    knownJobs.set(meta.id, meta);
    if (currentJob === job && job.meta === meta) {
      showJobs(meta.id);
      $("history-note").textContent = "현재 작업을 이 브라우저에 저장했습니다.";
      $("retry-save").hidden = true;
    }
  }).catch(() => {
    if (currentJob === job && job.meta === meta) {
      $("history-note").textContent = "저장하지 못했습니다. 브라우저 저장 공간을 확인하세요.";
      $("retry-save").hidden = false;
    }
  });
  return job.saved;
}
$("retry-save").onclick = remember;

$("restore").onclick = async () => {
  if (busy) return;
  const id = $("jobs").value;
  const fallback = knownJobs.get(id);
  if (!fallback) return;
  busy = true;
  $("inputs").disabled = true;
  $("restore").disabled = true;
  ++inputVersion;
  try {
    await currentJob?.saved;
    const meta = await jobsDB.read("jobs",id).catch(() => null) || fallback;
    const archive = archivedJobs.find(job => job.id === id);
    const images = archive ? await loadArchivedImages(archive) : await jobsDB.read("images",id);
    if (!images?.input || images.blobs.length !== meta.count + 1) throw new Error("작업의 원본 이미지를 찾을 수 없습니다.");
    const desc = meta.descriptions || [];
    render(images.blobs, desc, meta.edits, archive?.compositeName);
    if (selection) URL.revokeObjectURL(selection.url);
    selection = {file:images.input, url:URL.createObjectURL(images.input)};
    $("filename").textContent = meta.name;
    $("file").value = "";
    for (const sample of samples) sample.setAttribute("aria-pressed","false");
    $("count").value = meta.count;
    $("description").value = desc.join("\n");
    $("run").disabled = false;
    currentJob = {meta, saved:Promise.resolve(), pendingImages:null};
    $("history-note").textContent = historyDefault;
    $("jobs").value = id;
    status(meta.name + " · 저장된 레이어를 열었습니다.");
    await openStack();
  } catch (err) {
    status(err.message || "저장된 작업을 열 수 없습니다.", true);
  } finally {
    busy = false;
    $("inputs").disabled = false;
    $("restore").disabled = false;
  }
};
const stackDialog = $("stack-dialog");
const stackCanvas = $("stack-canvas");

let pickedLayer = null;
const probe = document.createElement("canvas");
probe.width = probe.height = 1;
const probeContext = probe.getContext("2d", {willReadFrequently:true});

function selectStackLayer(layer, reveal = false) {
  pickedLayer = layer;
  const list = $("stack-list");
  for (const row of list.children) {
    const active = layer != null && row.dataset.layerId === String(layer.id);
    row.toggleAttribute("data-picked", active);
    if (active) row.setAttribute("aria-current", "true");
    else row.removeAttribute("aria-current");
    if (active && reveal) {
      row.querySelector('input[type="range"]').focus({preventScroll:true});
      const box = row.getBoundingClientRect(), view = list.getBoundingClientRect();
      if (box.top < view.top) list.scrollTop += box.top - view.top;
      else if (box.bottom > view.bottom) list.scrollTop += box.bottom - view.bottom;
    }
  }
  $("picked-layer").textContent = layer ? layerTitle(layer.id) + " 선택됨" : "";
}

stackCanvas.parentElement.addEventListener("click", event => {
  // The canvas element fills its grid cell, but object-fit centers the bitmap inside it.
  const rect = stackCanvas.getBoundingClientRect();
  const scale = Math.min(rect.width / stackCanvas.width, rect.height / stackCanvas.height);
  if (!scale) return;
  const left = rect.left + (rect.width - stackCanvas.width * scale) / 2;
  const top = rect.top + (rect.height - stackCanvas.height * scale) / 2;
  const x = Math.floor((event.clientX - left) / scale);
  const y = Math.floor((event.clientY - top) / scale);
  let hit = null;
  if (x >= 0 && y >= 0 && x < stackCanvas.width && y < stackCanvas.height) {
    hit = stack.find(layer => {
      if (!layer.visible || layer.opacity === 0) return false;
      probeContext.clearRect(0, 0, 1, 1);
      probeContext.drawImage(layer.image, x, y, 1, 1, 0, 0, 1, 1);
      const alpha = probeContext.getImageData(0, 0, 1, 1).data[3];
      return Math.round(alpha * layer.opacity / 100) > 0;
    });
  }
  selectStackLayer(hit || null, true);
});

function drawStack() {
  const ctx = stackCanvas.getContext("2d");
  ctx.clearRect(0, 0, stackCanvas.width, stackCanvas.height);
  // The frontmost layer is first in the list, so paint in reverse order.
  for (let i = stack.length - 1; i >= 0; i--) {
    if (stack[i].visible) {
      ctx.globalAlpha = stack[i].opacity / 100;
      ctx.drawImage(stack[i].image, 0, 0);
    }
  }
  ctx.globalAlpha = 1;
  const visible = stack.filter(layer => layer.visible).length;
  $("stack-info").textContent = `${stackCanvas.width} × ${stackCanvas.height} px · ${visible}/${stack.length}장 표시`;
}

function moveLayer(from, to, keyboardOffset = 0) {
  if (from === to || to < 0 || to >= stack.length) return;
  const [layer] = stack.splice(from, 1);
  stack.splice(to, 0, layer);
  renderStackList();
  if (keyboardOffset) {
    const row = $("stack-list").children[to];
    const button = row.querySelector(keyboardOffset === -1 ? ".forward" : ".backward");
    (button.disabled ? row.querySelector("input") : button).focus();
  }
  drawStack();
  remember();
}

function enableDrag(grip, row, position) {
  grip.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    const list = $("stack-list");
    grip.setPointerCapture(event.pointerId);
    row.classList.add("drag-source");
    let target;
    function locate(ev) {
      target?.classList.remove("drop-target");
      const bounds = list.getBoundingClientRect();
      if (ev.clientY < bounds.top + 24) list.scrollTop -= 18;
      if (ev.clientY > bounds.bottom - 24) list.scrollTop += 18;
      target = document.elementFromPoint(ev.clientX,ev.clientY)?.closest(".stack-row");
      if (target && target !== row) target.classList.add("drop-target");
    }
    function finish(ev) {
      if (ev.pointerId !== event.pointerId) return;
      const dropped = ev.type === "pointerup";
      if (dropped) locate(ev);
      const to = Array.from(list.children).indexOf(target);
      target?.classList.remove("drop-target");
      row.classList.remove("drag-source");
      grip.onpointermove = grip.onpointerup = grip.onpointercancel = grip.onlostpointercapture = null;
      if (grip.hasPointerCapture(ev.pointerId)) grip.releasePointerCapture(ev.pointerId);
      if (dropped) moveLayer(position, to);
    }
    grip.onpointermove = ev => { if (ev.pointerId === event.pointerId) locate(ev); };
    grip.onpointerup = grip.onpointercancel = grip.onlostpointercapture = finish;
  };
}

function renderStackList() {
  const list = $("stack-list");
  list.replaceChildren();
  stack.forEach((layer, position) => {
    const row = document.createElement("li");
    row.className = "stack-row";
    row.dataset.layerId = layer.id;
    const activate = () => { if (pickedLayer !== layer) selectStackLayer(layer); };
    row.addEventListener("pointerdown", activate);
    row.addEventListener("focusin", activate);
    const grip = document.createElement("span");
    grip.className = "grip";
    grip.title = layer.name + " 드래그로 순서 변경";
    grip.setAttribute("aria-hidden", "true");
    grip.textContent = "⠿";
    enableDrag(grip, row, position);
    row.append(grip);
    const label = document.createElement("label");
    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.checked = layer.visible;
    toggle.setAttribute("aria-label", layer.name + " 표시");
    toggle.onchange = () => {
      layer.visible = toggle.checked;
      drawStack();
      remember();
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
      button.className = offset === -1 ? "forward" : "backward";
      button.onclick = () => moveLayer(position, next, offset);
      row.append(button);
    }
    const opacity = document.createElement("label");
    opacity.className = "opacity-control";
    const slider = document.createElement("input");
    slider.type = "range"; slider.min = 0; slider.max = 100; slider.value = layer.opacity;
    slider.setAttribute("aria-label", layer.name + " 불투명도");
    const value = document.createElement("output");
    value.value = layer.opacity + "%";
    slider.oninput = () => {
      layer.opacity = Number(slider.value);
      value.value = layer.opacity + "%";
      drawStack();
      remember();
    };
    opacity.append("불투명도",slider,value);
    row.append(opacity);
    list.append(row);
  });
  selectStackLayer(pickedLayer);
}

async function openStack() {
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
}
$("open-stack").onclick = openStack;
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
  currentJob = null;
  $("retry-save").hidden = true;
  if (stackDialog.open) stackDialog.close();
  stack = [];
  pickedLayer = null;
  $("picked-layer").textContent = "";
  $("stack-list").replaceChildren();
  $("open-stack").hidden = true;
  for (const url of resultUrls) URL.revokeObjectURL(url);
  resultUrls = [];
  $("layers").className = "";
  $("layers").textContent = "";
  $("total").textContent = "";
  $("save").hidden = true;
}
function render(blobs, descriptions, edits, compositeName) {
  clearResults();
  resultUrls = blobs.map(blob => URL.createObjectURL(blob));
  $("layers").className = "tiles";
  $("total").textContent = (blobs.length - 1) + "장 · 앞에서 뒤 순서";
  resultUrls.forEach((url, i) => {
    const button = document.createElement("button");
    button.type = "button"; button.className = "tile";
    const img = document.createElement("img"); img.src = url; img.className = "thumb"; img.alt = "";
    const label = document.createElement("span"); label.textContent = i === 0 && compositeName ? compositeName : layerTitle(i);
    button.append(img, label);
    if (i > 0) {
      const description = descriptions[i - 1];
      stack.push({id:i, image: img, visible: true, opacity:100, name: description ? layerTitle(i) + " · " + description : layerTitle(i)});
    }
    button.onclick = () => {
      for (const other of $("layers").children) other.setAttribute("aria-pressed", String(other === button));
      show(url, label.textContent, (i ? "layer-" + String(i).padStart(2, "0") : "composite") + ".png");
    };
    $("layers").append(button);
  });
  if (edits?.length === stack.length && new Set(edits.map(e => e.id)).size === stack.length &&
      edits.every(e => Number.isInteger(e.id) && e.id >= 1 && e.id <= stack.length)) {
    stack = edits.map(e => ({...stack[e.id - 1], visible:e.visible !== false,
      opacity:Number.isFinite(e.opacity) ? Math.max(0,Math.min(100,e.opacity)) : 100}));
  }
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
  busy = true; $("restore").disabled = true; $("inputs").disabled = true; $("run").textContent = "분해 중…";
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
    render(blobs, desc);
    const meta = {id:crypto.randomUUID(), name:$("filename").textContent, count, descriptions:desc, created:Date.now()};
    currentJob = {meta, pendingImages:{input:selection.file, blobs}, saved:Promise.resolve()};
    await remember();
    status("분해 완료 · "+count+"장 · 전체 "+Math.round((Date.now()-start)/1000)+"초");
  } catch(err) {
    let msg = err.message || "분해에 실패했습니다.";
    if (!local && /quota|duration|subscribe|unauthori|401|403|authentication/i.test(msg)) {
      $("credentials").open = true;
      msg = "공식 Space의 인증 또는 GPU 할당량 제한입니다. 사용 가능한 계정 토큰을 입력하거나 이 Mac의 8비트 모델로 열어 주세요. ("+msg+")";
    }
    status(msg,true);
  } finally { clearInterval(clock); busy = false; $("restore").disabled = false; $("inputs").disabled = false; $("run").textContent="분해"; }
};
// An image can be selected while the deferred script is still downloading.
if ($("file").files.length) $("file").onchange();
