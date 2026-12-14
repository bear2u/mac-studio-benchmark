const $=id=>document.getElementById(id)
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const sec=n=>n==null?'—':n.toFixed(1)+'초'
const time=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
const player=new Audio()
player.preload='metadata'
let list,slots,active=0,aligned=false,filter='전체',pending=null
const item=id=>list.find(t=>t.id===id)
const current=()=>slots[active]
function sync(){
 const t=current(),pos=pending??player.currentTime
 $('now').textContent=(active?'B':'A')+' · '+t.name+'　'+time(pos)+' / '+time(Math.round(t.seconds))
 $('play').textContent=player.paused?'▶ 재생':'Ⅱ 일시정지'
 slots.forEach((s,i)=>{
  const el=$('s'+i),loc=pos+(aligned?s.hook-t.hook:0)
  el.classList.toggle('on',active===i)
  el.querySelector('button').setAttribute('aria-pressed',i===active)
  el.querySelector('i').style.left=Math.min(100,Math.max(0,loc*100/s.seconds))+'%'
  el.querySelector('input').value=loc
 })
 $('hook').disabled=slots.some(s=>s.hook==null)
 $('hook').setAttribute('aria-pressed',aligned)
}
function start(i,at,play=true){
 const next=slots[i]
 active=i
 $('error').textContent=''
 if(player.getAttribute('src')!==next.id+'.mp3'){
  player.src=next.id+'.mp3'
 }
 pending=Math.min(next.seconds-.05,Math.max(0,at))
 if(player.readyState>=1)seek()
 if(play)player.play().catch(e=>{if(e.name!=='AbortError')$('error').textContent='재생 버튼을 다시 눌러 주세요.'})
 else player.pause()
 sync()
}
function seek(){if(pending!==null){player.currentTime=pending;pending=null}}
function change(i){
 const from=current(),to=slots[i]
 const at=(pending??player.currentTime)+(aligned?to.hook-from.hook:0)
 start(i,at>=to.seconds||player.ended?(aligned?to.hook:0):at)
}
function decks(){
 $('pair').innerHTML=slots.map((t,i)=>{
 const key=i?'B':'A'
 const bars=t.wave.map((p,j)=>{const h=Math.max(2,p*.86);return '<rect x="'+j*4+'" y="'+(50-h/2)+'" width="2.6" height="'+h+'" />'}).join('')
 return `<div id="s${i}" class="slot"><div class="row"><button class="pick" aria-label="${key} 듣기">${key}</button><select aria-label="${key} 비교곡">${list.map(s=>'<option value="'+s.id+'" '+(s.id===t.id?'selected':'')+'>'+esc(s.name)+'</option>').join('')}</select></div>
 <div class="scope"><svg viewBox="0 0 880 100" preserveAspectRatio="none" fill="${i?'#9fded8':'#ffb8bd'}" aria-hidden="true">${bars}</svg><i></i><input type="range" min="0" max="${t.seconds}" step=".05" aria-label="${key} 탐색"></div>
 <div class="row muted"><span>${t.voice!=null?'첫 가사 '+sec(t.voice)+' · 후렴 '+sec(t.hook):t.group+' · '+sec(t.seconds)}</span><a href="${t.id}.mp3" download>MP3 ↓</a></div></div>`
 }).join('')
 slots.forEach((t,i)=>{
 const el=$('s'+i)
 el.querySelector('button').onclick=()=>change(i)
 el.querySelector('select').onchange=e=>assign(i,e.target.value)
 el.querySelector('input').oninput=e=>start(i,+e.target.value,!player.paused)
 })
 sync()
}
function assign(i,id,at=null,show=false){
 const wasPlaying=!player.paused,old=current(),pos=pending??player.currentTime
 slots[i]=item(id)
 if(slots.some(s=>s.hook==null))aligned=false
 decks()
 if(at!=null)start(i,at)
 else if(active===i)start(i,aligned?pos-old.hook+slots[i].hook:0,wasPlaying)
 if(show)$('listen').scrollIntoView()
}
function rows(){
 const key=$('sort').value
 const group=t=>t.group==='보컬'?0:t.group==='연주'?1:2
 const ordered=[...list].sort((a,b)=>group(a)-group(b)||(key?(a[key]??999)-(b[key]??999):0))
 $('rows').innerHTML=ordered.map(t=>`<tr><td><button data-id="${t.id}">▶ ${esc(t.name)}</button></td><td>${sec(t.seconds)}</td><td>${sec(t.elapsed)}<span style="width:${Math.round(t.elapsed*2)}px"></span></td><td>${sec(t.voice)}</td><td>${sec(t.hook)}</td><td>${t.cer==null?'—':t.cer.toFixed(1)+'%'}</td><td>${t.lufs.toFixed(1)}</td><td>${t.peak.toFixed(2)}</td></tr>`).join('')
}
function cards(){
 $('tabs').innerHTML=['전체','보컬','연주','효과음'].map(g=>`<button aria-pressed="${g===filter}">${g}</button>`).join('')
 $('cards').innerHTML=list.filter(t=>filter==='전체'||filter===t.group).map(t=>`<article><div class="row"><span class="k">${esc(t.name)}</span><small>${t.group} · ${sec(t.seconds)}</small></div><h3>${esc(t.headline)}</h3><p>${esc(t.note)}</p>
 <div class="actions"><button data-id="${t.id}">▶ 처음</button><button data-id="${t.id}" data-at="${Math.max(0,t.cue-.45)}">${t.hook?'후렴':'포인트'} ${sec(t.cue)}</button><button data-slot="0" data-id="${t.id}">A 지정</button><button data-slot="1" data-id="${t.id}">B 지정</button></div>
 ${t.asr?'<details><summary>Cohere 전사 · '+t.edits+'자 차이 ('+t.cer.toFixed(1)+'%)</summary><p>'+esc(t.asr)+'</p></details>':''}</article>`).join('')
}
async function init(){
 const r=await fetch('results.json');const data=await r.json()
 list=data.tracks;slots=[item('ace-sft'),item('ace-xl-base')]
 for(const [k,v] of Object.entries({lyrics:'lyrics',style:'style',inst:'instrumental',fx:'sfx'}))$(k).textContent=data.input[v]
 $('picks').innerHTML=[
 ['01　가사 전달','ACE-Step · SFT','전주 없이 바로 1절로 들어간다. 전사 오류율은 3.7%로 가장 낮았고, 마지막 길게 뻗는 음과 건반 후주까지 남았다.','ace-sft'],
 ['02　후렴의 화음','ACE-Step · XL Base','30초부터 리드와 백 보컬의 거리를 들어보자. ‘사라져’를 되받는 화음은 듣기엔 매력적이지만 전사에서는 가사 추가로 잡힌다.','ace-xl-base'],
 ['03　여유 있는 편곡','ACE Music V1 Flash','허밍과 색소폰으로 문을 열고 1절에서 속도를 늦춘다. 후렴을 촘촘히 불러 48초 안에 첫 리프가 다시 돌아온다.','flash']
 ].map(([k,n,p,id])=>`<div class="picknote"><span class="k">${k}</span><h3>${n}</h3><p>${p}</p><button data-id="${id}" data-at="${item(id).hook-.4}">▶ 후렴 듣기</button></div>`).join('')
 decks();rows();cards();start(0,0,false)
 $('play').onclick=()=>player.paused?start(active,player.ended?0:pending??player.currentTime):player.pause()
 $('reset').onclick=()=>{aligned=false;start(active,0)}
 $('hook').onclick=()=>{aligned=!aligned;if(aligned)start(active,current().hook-.4);else sync()}
 $('sort').onchange=rows
 $('tabs').onclick=e=>{if(e.target.matches('button')){filter=e.target.textContent;cards()}}
 document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-id]');if(!b)return
 const {id,slot,at}=b.dataset
 aligned=false
 assign(Number(slot||0),id,slot==null?Number(at||0):null,true)
 })
 player.onloadedmetadata=seek
 player.onerror=()=>{$('error').textContent='오디오를 불러올 수 없습니다.'}
 for(const ev of ['play','pause','timeupdate','ended','seeked'])player.addEventListener(ev,sync)
}
init().catch(()=>{$('error').textContent='측정 파일을 불러오지 못했습니다. 페이지를 새로고침해 주세요.'})
