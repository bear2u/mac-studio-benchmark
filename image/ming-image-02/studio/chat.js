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
window.syncChatControls = () => {
  $("chat-send").disabled = chatting || busy || inputLoading || !$("chat-input").value.trim();
};
$("chat-input").oninput = window.syncChatControls;

function chatLine(role, text) {
  conversation.push({role,text});
  const row = document.createElement("p");
  row.className = "chat-" + role;
  row.textContent = text;
  $("chat-log").append(row);
  $("chat-log").scrollTop = $("chat-log").scrollHeight;
}
window.restoreStudioChat = messages => {
  conversation.length=0; $("chat-log").replaceChildren(); $("chat-progress").textContent="";
  if (Array.isArray(messages)) {
    for (const m of messages.slice(-16)) {
      if ((m.role==="user" || m.role==="assistant") && typeof m.text==="string") chatLine(m.role,m.text);
    }
  }
};
document.addEventListener("studio:reset", () => {
  if (!chatting) { window.restoreStudioChat(); $("chat-input").value=""; window.syncChatControls(); }
});

// One local visual context: the actual composite, plus a compact sheet of numbered layers.
async function chatPreview() {
  const file = $("h3-guide-file").files[0];
  if (!selection && !file) return undefined;
  if (file && (!["image/png","image/jpeg","image/webp"].includes(file.type) || file.size > 20*1024*1024)) {
    throw Error("참조 이미지는 20 MB 이하의 PNG, JPEG, WebP 파일을 선택하세요.");
  }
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

function chatContext() {
  return {hasImage:Boolean(selection),selected:pickedLayer?.id ?? null,
    layers:stack.map(layer=>({id:layer.id,name:layer.name.slice(0,300),visible:layer.visible})),
    guideLayer:$("h3-guide-layer").value,hasGuideFile:Boolean($("h3-guide-file").files.length)};
}

async function runChatAction(name, params) {
  if (name === "decompose") {
    if (!await decompose({chat:true,count:params.count,labels:params.labels})) throw Error($("status").textContent);
    return params.count + "개 레이어로 분해했습니다.";
  }
  if (name !== "edit" && name !== "create") throw Error("지원하지 않는 편집 요청입니다.");
  const layerEdit = name==="edit" && params.layerId>0;
  if (layerEdit) {
    const layer=stack.find(item=>item.id===params.layerId);
    if (!layer) throw Error("수정할 레이어가 없습니다. 파츠를 선택해 주세요.");
    selectStackLayer(layer);
  }
  const whole = name==="edit" && !layerEdit;
  const options={prompt:params.prompt,fullImage:whole || params.kind==="image",editWhole:whole};
  if (!await generatePart(layerEdit,options)) throw Error($("h3-status").textContent);
  const title=layerTitle(pickedLayer.id);
  if (layerEdit) return title+"을 수정했습니다.";
  if (whole) return "전체 이미지 수정본을 "+title+"에 추가했습니다.";
  return (options.fullImage ? "새 이미지" : "새 파츠")+"를 "+title+"에 추가했습니다.";
}

async function sendChat() {
  const request=$("chat-input").value.trim();
  if (!request || chatting || busy || inputLoading) return;
  const history=conversation.slice(-16).map(m=>({...m,text:m.text.slice(0,3000)}));
  const completed=[];
  const executed=new Set();
  chatting=true;
  const locked=[$("inputs"),$("h3-panel"),document.querySelector(".history"),document.querySelector(".work"),document.querySelector(".mode-switch")];
  locked.forEach(el=>{el.inert=true;});
  $("chat-input").value="";
  window.syncChatControls();
  chatLine("user",request);
  try {
    for (let step=0;step<8;step++) {
      $("chat-progress").textContent="Qwen이 요청을 읽는 중…";
      const decision=await post(chatEndpoint,{request,history,completed,context:chatContext(),preview:await chatPreview()}, {}, AbortSignal.timeout(125000));
      if (decision.name==="reply") { chatLine("assistant",decision.text); break; }
      const {more,...params}=decision.params;
      const signature=JSON.stringify([decision.name,params]);
      if (executed.has(signature)) throw Error("같은 작업이 반복되어 중단했습니다.");
      executed.add(signature);
      $("chat-progress").textContent=decision.name==="decompose" ? "Ming이 레이어를 분해하는 중…" : "H3 Image가 이미지를 만드는 중…";
      const receipt=await runChatAction(decision.name,params);
      completed.push(receipt+" "+(params.prompt || ""));
      chatLine("assistant",receipt);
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
