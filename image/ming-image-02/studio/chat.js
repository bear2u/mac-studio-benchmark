"use strict";
const chatEndpoint = "http://127.0.0.1:8764/api/chat";
let chatting = false;
const conversation = [];

function setChatMode(enabled) {
  $("controls").classList.toggle("chat-mode",enabled);
  $("manual-mode").setAttribute("aria-pressed",String(!enabled));
  $("chat-mode").setAttribute("aria-pressed",String(enabled));
  $("chat-panel").hidden = !enabled;
  if (enabled) $("chat-input").focus();
}
$("manual-mode").onclick = () => setChatMode(false);
$("chat-mode").onclick = () => setChatMode(true);
function chatOperation() { return $("controls").elements["chat-operation"].value; }
function chatRequest() {
  const text = $("chat-input").value.trim();
  if (!text && chatOperation()==="rigging" && (selection || $("chat-file").files.length))
    return "이 캐릭터를 좌우 팔다리가 독립적으로 움직이도록 리깅용 레이어로 분해해 줘.";
  return text;
}
window.syncChatControls = () => {
  $("chat-send").disabled = chatting || busy || inputLoading || !chatRequest();
};
$("chat-input").oninput = window.syncChatControls;
const chatPlaceholders = {
  create:$("chat-input").placeholder,
  edit:"수정할 이미지나 레이어와 바꿀 내용을 설명하세요.",
  rigging:"캐릭터 이미지를 선택하고 보내세요. 따로 움직일 파츠를 지정할 수도 있습니다."
};
$("chat-operation").onchange = () => {
  $("chat-input").placeholder = chatPlaceholders[chatOperation()];
  window.syncChatControls();
};

function syncAttachment() {
  const file = $("chat-file").files[0];
  $("chat-attachment").hidden = !file;
  $("chat-filename").textContent = file?.name || "";
  window.syncChatControls();
}
$("chat-file").onchange = syncAttachment;
$("chat-remove").onclick = () => {
  $("chat-file").value = "";
  syncAttachment();
};

function chatLine(role, text, image) {
  conversation.push(image ? {role,text,image} : {role,text});
  const row = document.createElement("p");
  row.className = "chat-" + role;
  row.textContent = text;
  if (image?.startsWith("data:image/webp;base64,")) {
    const preview = new Image();
    preview.alt = role === "user" ? "첨부 이미지" : "편집 결과";
    preview.onload = () => { if (row === $("chat-log").lastElementChild) $("chat-log").scrollTop = $("chat-log").scrollHeight; };
    preview.src = image;
    row.append(preview);
  }
  $("chat-log").append(row);
  $("chat-log").scrollTop = $("chat-log").scrollHeight;
}
window.restoreStudioChat = messages => {
  conversation.length=0; $("chat-log").replaceChildren(); $("chat-progress").textContent="";
  if (Array.isArray(messages)) {
    for (const m of messages.slice(-16)) {
      if ((m.role==="user" || m.role==="assistant") && typeof m.text==="string") chatLine(m.role,m.text,m.image);
    }
  }
};
document.addEventListener("studio:reset", () => {
  if (!chatting) { $("chat-remove").click(); window.restoreStudioChat(); $("chat-input").value=""; window.syncChatControls(); }
});

// One local visual context: the actual composite, plus a compact sheet of numbered layers.
async function chatPreview(file) {
  if (!selection && !file) return undefined;
  const main = currentJob ? stackCanvas : $("preview");
  if (selection && !currentJob) await main.decode();
  const mainHeight = selection ? 320 : 0;
  const layers = stack.slice(0,48);
  const canvas = document.createElement("canvas");
  canvas.width = 640; canvas.height = mainHeight + Math.ceil(layers.length/8)*84 + (file ? 180 : 0);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#e3e4e1"; ctx.fillRect(0,0,canvas.width,canvas.height);
  function fit(source, box, x, y, w, h) {
    const ratio = Math.min(w/box.width,h/box.height);
    const dw=box.width*ratio, dh=box.height*ratio;
    ctx.drawImage(source,box.left,box.top,box.width,box.height,x+(w-dw)/2,y+(h-dh)/2,dw,dh);
  }
  if (selection) fit(main,{left:0,top:0,width:main.naturalWidth||main.width,height:main.naturalHeight||main.height},0,0,640,320);
  ctx.font="bold 15px sans-serif";
  layers.forEach((layer,i)=>{
    const x=(i%8)*80, y=mainHeight+Math.floor(i/8)*84;
    const box=partBounds(layer);
    if (box) fit(layer.image,box,x+2,y+2,76,60);
    ctx.fillStyle="#213c30"; ctx.fillText("#"+layer.id,x+5,y+79);
  });
  if (file) {
    const bitmap = await createImageBitmap(file);
    try {
      const y = canvas.height - 180;
      ctx.fillStyle="#213c30"; ctx.fillText("Uploaded style reference",6,y+16);
      fit(bitmap,{left:0,top:0,width:bitmap.width,height:bitmap.height},0,y+20,640,160);
    } finally { bitmap.close(); }
  }
  return canvas.toDataURL("image/jpeg",.82);
}

function chatContext(file) {
  return {hasImage:Boolean(selection),selected:pickedLayer?.id ?? null,
    layers:stack.map(layer=>({id:layer.id,name:layer.name.slice(0,300),visible:layer.visible})),
    guideLayer:"",hasGuideFile:Boolean(file)};
}

async function runChatAction(name, params, attachment) {
  if (name === "decompose") {
    if (attachment && selection?.file !== attachment) await useChatInput(attachment);
    if (!await decompose({chat:true,count:params.count,labels:params.labels,rigKinds:params.rigKinds})) throw Error($("status").textContent);
    return stack.length + "개 레이어로 분해했습니다." + (currentJob.meta.rigNote || "");
  }
  if (name !== "edit" && name !== "create") throw Error("지원하지 않는 편집 요청입니다.");
  const layerEdit = name==="edit" && params.layerId>0;
  if (layerEdit) {
    const layer=stack.find(item=>item.id===params.layerId);
    if (!layer) throw Error("수정할 파츠의 이름이나 레이어 번호를 메시지로 알려 주세요.");
    selectStackLayer(layer);
  }
  const whole = name==="edit" && !layerEdit;
  const options={chat:true,attachment,prompt:params.prompt,fullImage:whole || params.kind==="image",editWhole:whole};
  if (!await generatePart(layerEdit,options)) throw Error($("h3-status").textContent);
  const title=layerTitle(pickedLayer.id);
  if (layerEdit) return title+"을 수정했습니다.";
  if (whole) return "전체 이미지 수정본을 "+title+"에 추가했습니다.";
  return (options.fullImage ? "새 이미지" : "새 파츠")+"를 "+title+"에 추가했습니다.";
}

function chatThumbnail(image, box) {
  const ratio = Math.min(1, 384 / Math.max(box.width,box.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1,Math.round(box.width*ratio));
  canvas.height = Math.max(1,Math.round(box.height*ratio));
  canvas.getContext("2d").drawImage(image,box.left,box.top,box.width,box.height,0,0,canvas.width,canvas.height);
  return canvas.toDataURL("image/webp",.8);
}

function resultThumbnail(action) {
  if (action !== "decompose") {
    const box = partBounds(pickedLayer);
    if (box) return chatThumbnail(pickedLayer.image,box);
    return;
  }
  const cols = Math.min(4,stack.length);
  const canvas = document.createElement("canvas");
  canvas.width = cols*104;
  canvas.height = Math.ceil(stack.length/cols)*98;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle="#edf0ed"; ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.font="14px sans-serif";
  stack.forEach((layer,i) => {
    const x = (i%cols)*104, y = Math.floor(i/cols)*98;
    const box = partBounds(layer);
    if (box) {
      const scale = Math.min(96/box.width,72/box.height);
      const w = box.width*scale, h = box.height*scale;
      ctx.drawImage(layer.image,box.left,box.top,box.width,box.height,x+(104-w)/2,y+(76-h)/2,w,h);
    }
    ctx.fillStyle="#213c30"; ctx.fillText(layerTitle(layer.id),x+5,y+92);
  });
  return canvas.toDataURL("image/webp",.85);
}

async function attachmentThumbnail(file) {
  if (!["image/png","image/jpeg","image/webp"].includes(file.type) || file.size > 20*1024*1024)
    throw Error("20 MB 이하의 PNG, JPEG, WebP 파일을 첨부하세요.");
  const bitmap = await createImageBitmap(file).catch(() => { throw Error("첨부 이미지를 읽을 수 없습니다."); });
  try {
    if (bitmap.width*bitmap.height > 40000000) throw Error("4천만 화소 이하의 이미지를 첨부하세요.");
    return chatThumbnail(bitmap,{left:0,top:0,width:bitmap.width,height:bitmap.height});
  } finally { bitmap.close(); }
}

async function useChatInput(file) {
  await selectInput(file);
  if (selection?.file !== file) throw Error($("status").textContent);
}

async function sendChat() {
  const request=chatRequest();
  if (!request || chatting || busy || inputLoading) return;
  const history=conversation.slice(-16).map(m=>({role:m.role,text:m.text.slice(0,3000)}));
  const completed=[];
  const executed=new Set();
  const attachment=$("chat-file").files[0];
  const operation=chatOperation();
  chatting=true;
  const locked=[$("chat-operation"),$("chat-attachment"),document.querySelector(".chat-attach"),$("inputs"),$("h3-panel"),document.querySelector(".history"),document.querySelector(".work"),document.querySelector(".mode-switch")];
  locked.forEach(el=>{el.inert=true;});
  window.syncChatControls();
  try {
    const image = attachment && await attachmentThumbnail(attachment);
    if (attachment && (!currentJob || operation==="rigging")) await useChatInput(attachment);
    $("chat-input").value="";
    $("chat-file").value=""; syncAttachment();
    chatLine("user",attachment ? request+"\n첨부 · "+attachment.name : request,image);
    for (let step=0;step<8;step++) {
      $("chat-progress").textContent="Qwen이 요청을 읽는 중…";
      const decision=await post(chatEndpoint,{request,operation,history,completed,context:chatContext(attachment),preview:await chatPreview(attachment && attachment !== selection?.file ? attachment : null)}, {}, AbortSignal.timeout(125000));
      if (decision.name==="reply") { chatLine("assistant",decision.text); break; }
      if ((decision.name==="edit" || decision.name==="create") && decision.name!==operation)
        throw Error("선택한 작업 모드와 응답이 다릅니다. 로컬 CHAT 런타임 버전을 확인해 주세요.");
      const {more,...params}=decision.params;
      if (operation==="rigging" && !Array.isArray(params.rigKinds)) throw Error("리깅 분해를 지원하는 로컬 CHAT 런타임을 확인해 주세요.");
      const signature=JSON.stringify([decision.name,params]);
      if (executed.has(signature)) throw Error("같은 작업이 반복되어 중단했습니다.");
      executed.add(signature);
      const progress = {decompose:"Ming이 레이어를 분해하는 중…", create:"H3 Image가 이미지를 생성하는 중…", edit:"H3 Image가 이미지를 수정하는 중…"};
      $("chat-progress").textContent=progress[decision.name];
      const receipt=await runChatAction(decision.name,params,attachment);
      completed.push(receipt+" "+(params.prompt || ""));
      chatLine("assistant",receipt,resultThumbnail(decision.name));
      if (!more) break;
      if (step===7) chatLine("assistant","한 번에 처리할 수 있는 편집 단계에 도달했습니다. 이어서 요청해 주세요.");
    }
  } catch (err) {
    chatLine("assistant",err instanceof TypeError ? "로컬 서버에 연결할 수 없습니다. 이 Mac에서 Ming 스튜디오를 실행하고 로컬 네트워크 접근을 허용하세요." : err.message);
  } finally {
    if (currentJob) {
      currentJob.meta.chat=conversation.slice(-16);
      await remember();
    }
    chatting=false; locked.forEach(el=>{el.inert=false;});
    $("chat-progress").textContent=""; window.syncChatControls(); $("chat-input").focus({preventScroll:true});
  }
}
$("chat-send").onclick=sendChat;
$("chat-input").onkeydown=event=>{
  if (event.key==="Enter" && !event.shiftKey && !event.isComposing && event.keyCode!==229) {
    event.preventDefault(); sendChat();
  }
};
