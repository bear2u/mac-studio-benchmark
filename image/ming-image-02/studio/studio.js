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
let assets = [];
let compositeTitle = "";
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
  return stack.map(({id,asset,visible,opacity,x,y,name}) => ({id,asset,visible,opacity,x,y,name}));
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
  const selectedId = pickedLayer?.id;
  stack = editHistory[next].map(edit => ({...edit, image:assets[edit.asset].image}));
  pickedLayer = stack.find(layer => layer.id === selectedId) || null;
  renderTiles();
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
  const edits = layerEdits();
  if (!archivedJobs.some(archive => archive.id === job.meta.id)) {
    // Persist only active pixels. Undo keeps old versions in memory while this job is open.
    const used = [0, ...new Set(stack.map(layer => layer.asset).sort((a,b) => a-b))];
    if (!job.storedAssets || used.length !== job.storedAssets.length || used.some((id,i) => id !== job.storedAssets[i])) {
      job.pendingImages = {input:selection.file, blobs:used.map(id => assets[id].blob)};
      job.storedAssets = used;
    }
    for (const edit of edits) edit.asset = used.indexOf(edit.asset);
  }
  const meta = {...job.meta, updated:Date.now(), count:stack.length, edits};
  job.meta = meta;
  // Transactions on the metadata store commit in creation order.
  $("history-note").textContent = "작업 저장 중…";
  const pending = job.pendingImages;
  job.saved = jobsDB.write(meta, pending).then(() => {
    if (job.pendingImages === pending) job.pendingImages = null;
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
  busy = true; updateH3Controls();
  $("inputs").disabled = true;
  $("restore").disabled = true;
  ++inputVersion;
  inputLoading = false;
  try {
    await currentJob?.saved;
    const meta = await jobsDB.read("jobs",id).catch(() => null) || fallback;
    const archive = archivedJobs.find(job => job.id === id);
    const images = archive ? await loadArchivedImages(archive) : await jobsDB.read("images",id);
    if (!images?.input || !Array.isArray(images.blobs) || images.blobs.length < 1) {
      throw new Error("작업의 원본 이미지를 찾을 수 없습니다.");
    }
    const savedLayers = meta.edits;
    if (savedLayers ? savedLayers.length !== meta.count || savedLayers.some(e => !images.blobs[e.asset ?? e.id]) : images.blobs.length !== meta.count + 1) {
      throw new Error("작업에 저장된 파츠 이미지를 찾을 수 없습니다.");
    }
    const desc = meta.descriptions || [];
    render(images.blobs, desc, meta.edits, meta.compositeName || archive?.compositeName);
    if (selection) URL.revokeObjectURL(selection.url);
    selection = {file:images.input, url:URL.createObjectURL(images.input)};
    $("filename").textContent = meta.name;
    $("file").value = "";
    for (const sample of samples) sample.setAttribute("aria-pressed","false");
    $("count").value = Math.min(12, Math.max(2, meta.decomposeCount || meta.count));
    $("description").value = desc.join("\n");
    $("run").disabled = false;
    currentJob = {meta, saved:Promise.resolve(), storedAssets:assets.map((_,i) => i)};
    $("history-note").textContent = historyDefault;
    $("jobs").value = id;
    window.restoreStudioChat?.(meta.chat);
    status(meta.name + " · 저장된 레이어를 열었습니다.");
    await openStack();
  } catch (err) {
    status(err.message || "저장된 작업을 열 수 없습니다.", true);
  } finally {
    busy = false;
    updateH3Controls();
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
  updateH3Controls();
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
  $("delete-part").disabled = !layer;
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

function forkArchive(suffix) {
  if (!archivedJobs.some(job => job.id === currentJob.meta.id)) return;
  const meta = {...currentJob.meta, id:crypto.randomUUID(), created:Date.now(), name:currentJob.meta.name+" · "+suffix};
  currentJob = {meta, saved:Promise.resolve()};
}

$("delete-part").onclick = () => {
  if (busy || translation || !pickedLayer) return;
  forkArchive("편집본");
  stack = stack.filter(layer => layer !== pickedLayer);
  pickedLayer = null;
  renderTiles();
  renderStackList();
  drawStack();
  commitEdit();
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
    const name = document.createElement("span");
    name.textContent = layer.name;
    pick.title = layer.name;
    pick.append(thumbnail, name);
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
  const guide = $("h3-guide-layer");
  const previous = guide.value;
  guide.replaceChildren(new Option("사용 안 함",""), ...stack.map(layer => new Option(layer.name,String(layer.id))));
  if (stack.some(layer => String(layer.id) === previous)) guide.value = previous;
  selectStackLayer(pickedLayer);
}

async function openStack() {
  const current = stack;
  try {
    const image = current[0]?.image || assets[0].image;
    await Promise.all(current.length ? current.map(layer => layer.image.decode()) : [image.decode()]);
    if (current !== stack) return;
    stackCanvas.width = image.naturalWidth;
    stackCanvas.height = image.naturalHeight;
    overlay.width = stackCanvas.width; overlay.height = stackCanvas.height;
    renderStackList();
    drawStack();
    $("preview-panel").hidden = true;
    stackEditor.hidden = false;
    updateH3Controls();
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
  updateH3Controls();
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
  document.dispatchEvent(new Event("studio:reset"));
  if ($("part-view").open) $("part-view").close();
  currentJob = null;
  $("retry-save").hidden = true;
  stackEditor.hidden = true;
  $("preview-panel").hidden = false;
  stack = [];
  $("h3-guide-layer").replaceChildren(new Option("사용 안 함",""));
  editHistory = [];
  historyIndex = 0;
  updateHistoryButtons();
  pickedLayer = null;
  $("picked-layer").textContent = "";
  $("stack-list").replaceChildren();
  $("open-stack").hidden = true;
  for (const url of resultUrls) URL.revokeObjectURL(url);
  resultUrls = [];
  assets = [];
  updateH3Controls();
  $("layers").className = "";
  $("layers").textContent = "";
  $("total").textContent = "";
  $("save").hidden = true;
}
function addAsset(blob) {
  const url = URL.createObjectURL(blob);
  resultUrls.push(url);
  const image = new Image();
  image.src = url;
  return assets.push({blob, image}) - 1;
}
function renderTiles() {
  $("layers").replaceChildren();
  $("layers").className = "tiles";
  $("total").textContent = stack.length + "장 · 앞에서 뒤 순서";
  for (const item of [{id:0, asset:0, name:compositeTitle}, ...stack]) {
    const button = document.createElement("button");
    button.type = "button"; button.className = "tile";
    const img = assets[item.asset].image.cloneNode();
    img.className = "thumb"; img.alt = "";
    const label = document.createElement("span");
    label.textContent = item.id ? layerTitle(item.id) : item.name;
    button.append(img, label);
    button.onclick = () => {
      for (const other of $("layers").children) other.setAttribute("aria-pressed", String(other === button));
      show(img.src, label.textContent, (item.id ? "layer-" + String(item.id).padStart(2, "0") : "composite") + ".png");
    };
    $("layers").append(button);
  }
  $("layers").firstElementChild.click();
}
function render(blobs, descriptions, edits, compositeName) {
  clearResults();
  blobs.forEach(addAsset);
  compositeTitle = compositeName || layerTitle(0);
  const initial = Array.isArray(edits) && new Set(edits.map(e => e.id)).size === edits.length &&
    edits.every(e => Number.isInteger(e.id) && e.id > 0 && assets[e.asset ?? e.id])
    ? edits : blobs.slice(1).map((_, i) => ({id:i+1}));
  stack = initial.map(e => {
    const asset = e.asset ?? e.id;
    const desc = descriptions[e.id - 1];
    return {id:e.id, asset, image:assets[asset].image, name:e.name || layerTitle(e.id) + (desc ? " · " + desc : ""),
      visible:e.visible !== false, opacity:Number.isFinite(e.opacity) ? Math.max(0,Math.min(100,e.opacity)) : 100,
      x:Number.isSafeInteger(e.x) ? e.x : 0, y:Number.isSafeInteger(e.y) ? e.y : 0};
  });
  editHistory = [layerEdits()];
  renderTiles();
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
let inputLoading = false;
const samples = document.querySelectorAll(".sample");
async function selectInput(file, sample = null) {
  const version = ++inputVersion;
  inputLoading = Boolean(file || sample);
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
  } finally {
    if (version === inputVersion) { inputLoading = false; updateH3Controls(); }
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
async function getImages(payload, count, headers, signal, localResponse) {
  if (!payload?.composite || !Array.isArray(payload.layers) || payload.layers.length !== count) throw new Error("서버가 요청한 레이어를 모두 반환하지 않았습니다.");
  return Promise.all([payload.composite,...payload.layers].map(async value => {
    const url = new URL(value, space);
    if (localResponse ? !value.startsWith("data:image/png;base64,") : url.origin !== space) throw new Error("결과 이미지 주소를 확인할 수 없습니다.");
    const r = await fetch(url,{headers:localResponse ? {} : headers,signal});
    if (!r.ok) throw new Error("PNG 다운로드 오류 · HTTP " + r.status);
    const blob = await r.blob();
    if (blob.type !== "image/png") throw new Error("PNG 결과를 열 수 없습니다.");
    return blob;
  }));
}
$("controls").onsubmit = event => { event.preventDefault(); if (!$("controls").classList.contains("chat-mode")) decompose(); };
// Follow the transparent gap between two limbs. Continue its last known position
// through connected fabric (e.g. the waistband) and rows containing just one foot.
function rigSeams(data, width, height) {
  const rows = [];
  let occupied = 0;
  for (let y=0; y<height; y++) {
    const runs = [];
    let start = -1;
    for (let x=0; x<=width; x++) {
      const solid = x<width && data[(y*width+x)*4+3]>=64;
      if (solid && start<0) start=x;
      if (!solid && start>=0) {
        if (x-start>=3) runs.push([start,x]);
        start=-1;
      }
    }
    if (!runs.length) continue;
    occupied++;
    // Use the two widest runs; tiny detached antialiasing fragments and
    // outlines do not reliably indicate a second limb.
    if (runs.length<2) continue;
    runs.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]));
    const [left,right]=runs.slice(0,2).sort((a,b)=>a[0]-b[0]);
    const gap=right[0]-left[1];
    if (gap>=3 && gap>=.1*Math.min(left[1]-left[0],right[1]-right[0]))
      rows.push({y,x:(left[1]+right[0])/2});
  }
  if (rows.length<Math.max(4,occupied*.22)) return null;
  const seams = new Int32Array(height);
  let next=0;
  for (let y=0; y<height; y++) {
    while (next<rows.length-1 && rows[next].y<y) next++;
    const b=rows[next], a=rows[Math.max(0,next-1)];
    const fraction=Math.min(1,Math.max(0,(y-a.y)/(b.y-a.y || 1)));
    seams[y]=Math.round(a.x+fraction*(b.x-a.x));
  }
  return seams;
}

async function splitRigPair(blob) {
  const image = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width=image.width; canvas.height=image.height;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  try { ctx.drawImage(image,0,0); } finally { image.close(); }
  const {width,height}=canvas;
  const left=ctx.getImageData(0,0,width,height);
  const seams=rigSeams(left.data,width,height);
  if (!seams) return null;
  const right=ctx.createImageData(width,height);
  for (let y=0; y<height; y++) {
    const from=(y*width+seams[y])*4, end=(y+1)*width*4;
    right.data.set(left.data.subarray(from,end),from);
    left.data.fill(0,from,end);
  }
  ctx.putImageData(left,0,0);
  const leftBlob=await pngBlob(canvas);
  ctx.putImageData(right,0,0);
  return [leftBlob,await pngBlob(canvas)];
}

async function expandRigLayers(images, descriptions, kinds) {
  if (kinds.length!==descriptions.length || images.length!==kinds.length+1)
    throw Error("리깅 파츠 계획과 모델 출력 수가 다릅니다.");
  const blobs=[images[0]], labels=[], grouped=[];
  for (const [i,kind] of kinds.entries()) {
    const original=images[i+1];
    const name=kind==="armPair" ? "팔·손" : kind==="legPair" ? "다리·발" : "";
    if (name) {
      const pair=await splitRigPair(original);
      if (pair) {
        blobs.push(...pair);
        labels.push("화면 왼쪽 "+name,"화면 오른쪽 "+name);
        continue;
      }
      grouped.push(name);
    }
    blobs.push(original); labels.push(descriptions[i]);
  }
  const note=grouped.length ? " 좌우 경계가 불분명해 "+grouped.join(", ")+"은 한 장에 유지했습니다." : "";
  return {blobs,labels,note};
}

async function decompose(options = {}) {
  if (!selection || busy) return false;
  const localEngine = local || options.chat;
  const count = options.count ?? Number($("count").value);
  const desc = options.labels ?? $("description").value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  if (desc.length && desc.length !== count) { status("레이어 수와 지정한 줄 수를 맞춰 주세요.",true); return false; }
  const spec = "Decompose this image into " + count + " layers." + (desc.length ? "\n" + desc.map((s,i)=> "Layer "+(i+1)+": "+s).join("\n") : "");
  const token = $("token").value.trim();
  const headers = !localEngine && token ? {Authorization:"Bearer "+token} : {};
  busy = true; updateH3Controls(); $("restore").disabled = true; $("inputs").disabled = true; $("run").textContent = "분해 중…";
  const start = Date.now();
  const tick = () => status((localEngine ? "Mac에서 처리 중" : "공식 Space에 요청 중") + " · " + Math.floor((Date.now()-start)/1000) + "초");
  tick(); const clock = setInterval(tick,1000);
  try {
    const signal = AbortSignal.timeout(15*60*1000);
    const source = options.chat && currentJob ? await pngBlob(stackCanvas) : selection.file;
    const image = await asDataUrl(source);
    let result;
    if (localEngine) result = await post("http://127.0.0.1:8764/api/decompose",{image,count,spec},headers,signal);
    else {
      const job = await post(endpoint,{data:[image,"512 · fastest",4,1.0,42,count,spec]},headers,signal);
      if (!job.event_id) throw new Error("공식 Space가 작업 번호를 반환하지 않았습니다.");
      result = await awaitResult(job.event_id,headers,signal);
    }
    const images = await getImages(result,count,headers,signal,localEngine);
    const {blobs, labels, note} = options.rigKinds
      ? await expandRigLayers(images,desc,options.rigKinds)
      : {blobs:images, labels:desc};
    if (source !== selection.file) {
      URL.revokeObjectURL(selection.url);
      selection = {file:source,url:URL.createObjectURL(source)};
    }
    render(blobs, labels);
    const meta = {id:crypto.randomUUID(), name:$("filename").textContent, count:labels.length || count, descriptions:labels, created:Date.now()};
    if (note) meta.rigNote = note;
    currentJob = {meta, saved:Promise.resolve()};
    const saved = remember();
    clearInterval(clock);
    status("분해 완료 · "+stack.length+"장 · 전체 "+Math.round((Date.now()-start)/1000)+"초");
    await Promise.all([openStack(), saved]);
    return true;
  } catch(err) {
    let msg = err.message || "분해에 실패했습니다.";
    if (!localEngine && /quota|duration|subscribe|unauthori|401|403|authentication/i.test(msg)) {
      $("credentials").open = true;
      msg = "공식 Space의 인증 또는 GPU 할당량 제한입니다. 사용 가능한 계정 토큰을 입력하거나 이 Mac의 8비트 모델로 열어 주세요. ("+msg+")";
    }
    status(msg,true);
    return false;
  } finally { clearInterval(clock); busy = false; updateH3Controls(); $("restore").disabled = false; $("inputs").disabled = false; $("run").textContent="분해"; }
}
function updateH3Controls() {
  window.syncChatControls?.();
  const ready = !busy && !inputLoading && Boolean($("h3-prompt").value.trim());
  $("h3-add").disabled = !ready;
  $("h3-edit").disabled = !ready || !pickedLayer || stackEditor.hidden;
  $("h3-target").textContent = pickedLayer && !stackEditor.hidden
    ? "수정 대상 · " + pickedLayer.name : "수정할 파츠는 오른쪽 목록에서 선택하세요.";
}
function pngBlob(canvas) {
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("파츠 PNG를 만들 수 없습니다.")), "image/png"));
}
function fittedCanvas(image, width, height, box) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const scale = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight);
  const w = Math.max(1, Math.round(image.naturalWidth * scale));
  const h = Math.max(1, Math.round(image.naturalHeight * scale));
  const x = box.left + Math.round((box.width - w) / 2);
  const y = box.top + Math.round((box.height - h) / 2);
  canvas.getContext("2d").drawImage(image, x, y, w, h);
  return canvas;
}
function guidePng(image, box) {
  const scale = Math.min(1, 1024 / Math.max(box.width, box.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(box.width * scale));
  canvas.height = Math.max(1, Math.round(box.height * scale));
  canvas.getContext("2d").drawImage(image, box.left, box.top, box.width, box.height, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/png");
}

async function attachGuides(data, target, options) {
  const guides = [];
  const file = options.chat ? options.attachment : $("h3-guide-file").files[0];
  if (file) {
    if (!["image/png","image/jpeg","image/webp"].includes(file.type) || file.size > 20 * 1024 * 1024)
      throw new Error("참조 이미지는 20 MB 이하의 PNG, JPEG, WebP 파일을 선택하세요.");
    const url = URL.createObjectURL(file);
    try {
      const image = new Image(); image.src = url;
      await image.decode();
      guides.push({source:"upload", image:guidePng(image,{left:0,top:0,width:image.naturalWidth,height:image.naturalHeight})});
    } finally { URL.revokeObjectURL(url); }
  }
  const layer = !options.chat && stack.find(item => String(item.id) === $("h3-guide-layer").value);
  if (layer && layer !== target) {
    const box = partBounds(layer);
    if (!box) throw new Error("참조 파츠가 투명합니다. 다른 파츠를 선택하세요.");
    guides.push({source:"layer", image:guidePng(layer.image, box)});
  }
  if (guides.length) data.styleReferences = guides;
}
$("h3-guide-file").onchange = () => { $("clear-guide").hidden = !$("h3-guide-file").files.length; };
$("clear-guide").onclick = () => { $("h3-guide-file").value = ""; $("clear-guide").hidden = true; };

async function generatePart(edit, options = {}) {
  const prompt = options.prompt ?? $("h3-prompt").value.trim();
  const target = edit ? pickedLayer : null;
  if (busy || inputLoading || !prompt || (edit && !target)) return;
  const input = selection;
  const firstGeneratedLayer = !currentJob && !input;
  ++inputVersion;
  busy = true;
  $("inputs").disabled = $("restore").disabled = $("h3-panel").disabled = true;
  stackEditor.inert = $("preview-panel").inert = true;
  updateH3Controls();
  const start = Date.now();
  const tick = () => { $("h3-status").textContent = "이 Mac에서 H3 Image " + (edit ? "수정" : "생성") + " 중 · " + Math.floor((Date.now()-start)/1000) + "초"; };
  tick();
  const timer = setInterval(tick,1000);
  try {
    const data = {prompt};
    if (options.fullImage) {
      data.fullImage = true;
      const src = currentJob ? stackCanvas : $("preview");
      data.aspect = currentJob ? src.width/src.height : (src.naturalWidth/src.naturalHeight || 1);
      if (options.editWhole) {
        if (currentJob) data.reference = stackCanvas.toDataURL("image/png");
        else {
          await src.decode();
          data.reference = guidePng(src, {left:0,top:0,width:src.naturalWidth,height:src.naturalHeight});
        }
      }
    }
    let bounds;
    if (target) {
      bounds = partBounds(target);
      if (!bounds) throw new Error("전체가 투명한 레이어입니다. 새 파츠 생성을 사용하세요.");
      const ref = document.createElement("canvas");
      ref.width = bounds.width; ref.height = bounds.height;
      ref.getContext("2d").drawImage(target.image, -bounds.left, -bounds.top);
      data.reference = ref.toDataURL("image/png");
    }
    await attachGuides(data, target, options);
    const result = await post("http://127.0.0.1:8764/api/h3-part", data, {}, AbortSignal.timeout(14*60*1000));
    if (!result.image?.startsWith("data:image/png;base64,")) throw new Error("H3 Image가 PNG를 반환하지 않았습니다.");
    const image = new Image();
    image.src = result.image;
    await image.decode();
    let width = currentJob ? stackCanvas.width : 768;
    let height = currentJob ? stackCanvas.height : 768;
    let background = null;
    if (!currentJob && input) {
      const original = new Image();
      original.src = input.url;
      await original.decode();
      const scale = Math.min(1, 1536 / Math.max(original.naturalWidth, original.naturalHeight));
      width = Math.max(1, Math.round(original.naturalWidth * scale));
      height = Math.max(1, Math.round(original.naturalHeight * scale));
      background = await pngBlob(fittedCanvas(original,width,height,{left:0,top:0,width,height}));
    }
    const fit = bounds || {left:Math.round(width*.1), top:Math.round(height*.1), width:width*.8, height:height*.8};
    let output;
    if (options.fullImage) {
      output = document.createElement("canvas");
      output.width = width; output.height = height;
      output.getContext("2d").drawImage(image,0,0,width,height);
    } else output = fittedCanvas(image,width,height,fit);
    const blob = await pngBlob(output);
    const shortName = "H3 · " + prompt.slice(0,60);
    if (!currentJob) {
      const first = background || blob;
      render([first, first], [background ? "입력 이미지" : shortName], null, "시작 이미지");
      if (!input) {
        selection = {file:first, url:URL.createObjectURL(first)};
        $("filename").textContent = shortName;
        $("run").disabled = false;
        status("생성한 이미지를 분해할 수 있습니다.");
      }
      currentJob = {meta:{id:crypto.randomUUID(), name:$("filename").textContent,
        created:Date.now(), descriptions:[], compositeName:"시작 이미지"}, saved:Promise.resolve()};
    }
    forkArchive("H3 편집");
    // Keep immutable source images so undo can restore a previous image as well as its position.
    if (!firstGeneratedLayer) {
      const asset = addAsset(blob);
      await assets[asset].image.decode();
      if (target) {
        Object.assign(target, {asset, image:assets[asset].image, bounds:undefined});
        pickedLayer = target;
      } else {
        const id = Math.max(0, ...stack.map(layer => layer.id)) + 1;
        pickedLayer = {id, asset, image:assets[asset].image, name:layerTitle(id)+" · "+shortName,
          x:0, y:0, opacity:100, visible:true};
        stack.unshift(pickedLayer);
      }
    } else {
      pickedLayer = stack[0];
    }
    currentJob.meta.decomposeCount ??= Number($("count").value);
    renderTiles();
    if (firstGeneratedLayer) remember();
    else commitEdit();
    await openStack();
    await currentJob.saved;
    $("h3-status").textContent = (edit ? "선택 파츠를 수정했습니다." : "새 파츠를 추가했습니다.") + " · " + Math.round((Date.now()-start)/1000) + "초";
    return true;
  } catch (err) {
    $("h3-status").textContent = err instanceof TypeError ? "로컬 H3 서버에 연결할 수 없습니다. 이 Mac에서 Ming-Image 웹 실행을 시작하고 브라우저의 로컬 네트워크 접근을 허용하세요." : err.message;
    return false;
  } finally {
    clearInterval(timer);
    busy = false;
    $("inputs").disabled = $("restore").disabled = $("h3-panel").disabled = false;
    stackEditor.inert = $("preview-panel").inert = false;
    updateH3Controls();
  }
}
$("h3-prompt").oninput = updateH3Controls;
$("h3-add").onclick = () => generatePart(false);
$("h3-edit").onclick = () => generatePart(true);
$("h3-status").textContent = local ? "이 Mac의 MiniMax H3 Image로 실행합니다." : "H3는 이 브라우저를 연 Mac의 로컬 서버에서 실행합니다.";

// An image can be selected while the deferred script is still downloading.
if ($("file").files.length) $("file").onchange();
