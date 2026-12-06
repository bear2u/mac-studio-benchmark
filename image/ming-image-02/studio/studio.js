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

function layerEdits() {
  return stack.map(({id,visible,opacity,x,y}) => ({id,visible,opacity,x,y}));
}

let editHistory = [];
let historyIndex = 0;
function updateHistoryButtons() {
  $("undo-edit").disabled = historyIndex <= 0;
  $("redo-edit").disabled = historyIndex + 1 >= editHistory.length;
}

function commitEdit() {
  const next = layerEdits();
  if (JSON.stringify(next) === JSON.stringify(editHistory[historyIndex])) return;
  editHistory.splice(historyIndex + 1);
  editHistory.push(next);
  historyIndex = editHistory.length - 1;
  updateHistoryButtons();
  remember();
}

function stepHistory(delta) {
  const next = historyIndex + delta;
  if (translation || !editHistory[next]) return;
  const layers = new Map(stack.map(layer => [layer.id, layer]));
  stack = editHistory[next].map(edit => Object.assign(layers.get(edit.id), edit));
  historyIndex = next;
  renderStackList();
  drawStack();
  updateHistoryButtons();
  remember();
}
$("undo-edit").onclick = () => stepHistory(-1);
$("redo-edit").onclick = () => stepHistory(1);

function remember() {
  const job = currentJob;
  if (!job) return;
  const meta = {...job.meta, updated: Date.now(), edits: layerEdits()};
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
const stackEditor = $("stack-editor");
const stackCanvas = $("stack-canvas");

let pickedLayer = null;
function selectStackLayer(layer) {
  pickedLayer = layer;
  const list = $("stack-list");
  for (const row of list.children) {
    const active = layer != null && row.dataset.layerId === String(layer.id);
    row.toggleAttribute("data-picked", active);
    row.querySelector(".pick-part").setAttribute("aria-pressed", String(active));
  }
  drawSelection();
}

const overlay = $("selection-overlay");
const outline = overlay.getContext("2d", {willReadFrequently:true});

// Some PNGs contain nearly invisible alpha noise across their transparent margins.
function partBounds(layer) {
  if (layer.bounds !== undefined) return layer.bounds;
  const width = layer.image.naturalWidth, height = layer.image.naturalHeight;
  const source = document.createElement("canvas");
  source.width = width; source.height = height;
  const ctx = source.getContext("2d");
  ctx.drawImage(layer.image, 0, 0);
  const pixels = ctx.getImageData(0, 0, width, height).data;
  let peakAlpha = 0;
  for (let i = 3; i < pixels.length && peakAlpha < 255; i += 4) {
    peakAlpha = Math.max(peakAlpha, pixels[i]);
  }
  const marginAlpha = Math.floor(peakAlpha / 64);
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (pixels[(y * width + x) * 4 + 3] <= marginAlpha) continue;
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = y;
    }
  }
  layer.bounds = right < left ? null : {left, top, width:right-left+1, height:bottom-top+1};
  return layer.bounds;
}
function openPartView(position) {
  const layer = stack[position];
  const box = partBounds(layer);
  const canvas = $("part-view-image");
  $("part-view-title").textContent = layer.name + " 확대 보기";
  canvas.setAttribute("aria-label", layer.name);
  canvas.hidden = !box;
  $("part-view-empty").hidden = Boolean(box);
  if (box) {
    canvas.width = box.width;
    canvas.height = box.height;
    canvas.getContext("2d").drawImage(layer.image, box.left, box.top, box.width, box.height,
      0, 0, box.width, box.height);
  }
  $("part-position").textContent = (position + 1) + " / " + stack.length;
  $("part-prev").disabled = position === 0;
  $("part-next").disabled = position === stack.length - 1;
  $("part-prev").onclick = () => openPartView(position - 1);
  $("part-next").onclick = () => openPartView(position + 1);
  $("save-cropped-part").disabled = !box;
  $("save-cropped-part").onclick = () => downloadCanvas(canvas, "layer-" + String(layer.id).padStart(2,"0") + "-cropped.png");
  if (!$("part-view").open) $("part-view").showModal();
}

function drawSelection() {
  const layer = pickedLayer;
  const box = layer ? partBounds(layer) : null;
  outline.clearRect(0, 0, overlay.width, overlay.height);
  $("export-part").disabled = !layer;
  $("reset-position").disabled = !layer || (!layer.x && !layer.y);
  $("picked-layer").textContent = layer ? layerTitle(layer.id) + ` 선택 · X ${layer.x} / Y ${layer.y}` : "";
  const movable = Boolean(box && layer.visible && layer.opacity);
  stackCanvas.toggleAttribute("data-movable", movable);
  if (!movable) return;
  // This overlay is independent of the image used for PNG export.
  outline.save();
  outline.drawImage(layer.image, layer.x, layer.y);
  outline.globalCompositeOperation = "source-in";
  outline.fillStyle = "rgba(0, 169, 255, .22)";
  outline.fillRect(0, 0, overlay.width, overlay.height);
  outline.globalCompositeOperation = "source-over";
  const rect = [box.left + layer.x + .5, box.top + layer.y + .5, Math.max(1,box.width-1), Math.max(1,box.height-1)];
  outline.strokeStyle = "white"; outline.lineWidth = 2;
  outline.strokeRect(...rect);
  outline.strokeStyle = "#005da9"; outline.setLineDash([5,4]);
  outline.strokeRect(...rect);
  outline.restore();
}

function imagePoint(event) {
  const rect = stackCanvas.getBoundingClientRect();
  const scale = Math.min(rect.width / stackCanvas.width, rect.height / stackCanvas.height);
  const left = rect.left + (rect.width - stackCanvas.width * scale) / 2;
  const top = rect.top + (rect.height - stackCanvas.height * scale) / 2;
  return {x:(event.clientX-left)/scale, y:(event.clientY-top)/scale};
}
let translation = null;
stackCanvas.onpointerdown = event => {
  if (event.button !== 0 || !event.isPrimary || translation || !stackCanvas.hasAttribute("data-movable")) return;
  const layer = pickedLayer;
  const start = imagePoint(event);
  event.preventDefault();
  stackCanvas.setPointerCapture(event.pointerId);
  translation = {id:event.pointerId, layer, start, x:layer.x, y:layer.y};
};
function translatePointer(event) {
  if (!translation || translation.id !== event.pointerId) return;
  const {layer,start,x,y} = translation;
  const point = imagePoint(event);
  layer.x = x + Math.round(point.x-start.x);
  layer.y = y + Math.round(point.y-start.y);
  drawStack();
}
stackCanvas.onpointermove = translatePointer;
function endTranslation(event) {
  if (!translation || translation.id !== event.pointerId) return;
  const {layer,x,y} = translation;
  if (event.type === "pointerup") {
    translatePointer(event);
    if (layer.x !== x || layer.y !== y) commitEdit();
  } else {
    layer.x = x; layer.y = y; drawStack();
  }
  translation = null;
  if (stackCanvas.hasPointerCapture(event.pointerId)) stackCanvas.releasePointerCapture(event.pointerId);
}
stackCanvas.onpointerup = stackCanvas.onpointercancel = stackCanvas.onlostpointercapture = endTranslation;
$("reset-position").onclick = () => {
  if (!pickedLayer) return;
  pickedLayer.x = 0; pickedLayer.y = 0;
  drawStack(); commitEdit();
};

function drawStack() {
  const ctx = stackCanvas.getContext("2d");
  ctx.clearRect(0, 0, stackCanvas.width, stackCanvas.height);
  // The frontmost layer is first in the list, so paint in reverse order.
  for (let i = stack.length - 1; i >= 0; i--) {
    if (stack[i].visible) {
      ctx.globalAlpha = stack[i].opacity / 100;
      ctx.drawImage(stack[i].image, stack[i].x, stack[i].y);
    }
  }
  ctx.globalAlpha = 1;
  drawSelection();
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
  commitEdit();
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
    row.onclick = event => { if (event.target === row) activate(); };
    const grip = document.createElement("span");
    grip.className = "grip";
    grip.title = layer.name + " 드래그로 순서 변경";
    grip.setAttribute("aria-hidden", "true");
    grip.textContent = "⠿";
    enableDrag(grip, row, position);
    row.append(grip);
    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.checked = layer.visible;
    toggle.setAttribute("aria-label", layer.name + " 표시");
    toggle.onchange = () => {
      layer.visible = toggle.checked;
      drawStack();
      commitEdit();
    };
    const thumbnail = layer.image.cloneNode();
    thumbnail.className = "";
    const pick = document.createElement("button");
    pick.type = "button";
    pick.className = "pick-part";
    pick.onclick = activate;
    pick.append(thumbnail, document.createTextNode(layer.name));
    const zoom = document.createElement("button");
    zoom.type = "button";
    zoom.className = "zoom-part";
    zoom.title = layer.name + " 확대 보기";
    zoom.setAttribute("aria-label", zoom.title);
    zoom.setAttribute("aria-haspopup", "dialog");
    zoom.onclick = () => openPartView(position);
    row.append(toggle, pick, zoom);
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
    };
    slider.onchange = commitEdit;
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
    overlay.width = stackCanvas.width; overlay.height = stackCanvas.height;
    renderStackList();
    drawStack();
    $("preview-panel").hidden = true;
    stackEditor.hidden = false;
    if (window.matchMedia("(max-width:740px)").matches) stackEditor.scrollIntoView({block:"start"});
  } catch {
    if (current === stack) status("레이어 이미지를 열 수 없습니다.", true);
  }
}
$("open-stack").onclick = openStack;
$("show-originals").onclick = () => {
  stackEditor.hidden = true;
  $("preview-panel").hidden = false;
  $("open-stack").focus({preventScroll:true});
};
function downloadCanvas(canvas, filename) {
  canvas.toBlob(blob => {
    if (!blob) { $("stack-info").textContent = "합성 PNG를 저장하지 못했습니다."; return; }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }, "image/png");
}
$("export-stack").onclick = () => downloadCanvas(stackCanvas, "recomposed.png");
$("export-part").onclick = () => {
  if (!pickedLayer) return;
  const part = document.createElement("canvas");
  part.width = stackCanvas.width; part.height = stackCanvas.height;
  const ctx = part.getContext("2d");
  ctx.globalAlpha = pickedLayer.opacity / 100;
  ctx.drawImage(pickedLayer.image, pickedLayer.x, pickedLayer.y);
  downloadCanvas(part, "layer-" + String(pickedLayer.id).padStart(2,"0") + "-positioned.png");
};

function clearResults() {
  if ($("part-view").open) $("part-view").close();
  currentJob = null;
  $("retry-save").hidden = true;
  stackEditor.hidden = true;
  $("preview-panel").hidden = false;
  stack = [];
  editHistory = [];
  historyIndex = 0;
  updateHistoryButtons();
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
      stack.push({id:i, image: img, visible: true, opacity:100, x:0, y:0, name: description ? layerTitle(i) + " · " + description : layerTitle(i)});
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
      x:Number.isSafeInteger(e.x) ? e.x : 0, y:Number.isSafeInteger(e.y) ? e.y : 0,
      opacity:Number.isFinite(e.opacity) ? Math.max(0,Math.min(100,e.opacity)) : 100}));
  }
  editHistory = [layerEdits()];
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
    const saved = remember();
    clearInterval(clock);
    status("분해 완료 · "+count+"장 · 전체 "+Math.round((Date.now()-start)/1000)+"초");
    await Promise.all([openStack(), saved]);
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
