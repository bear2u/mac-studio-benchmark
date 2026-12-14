const $=id=>document.getElementById(id)
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const sec=n=>n==null?'—':n.toFixed(1)+'초'
const time=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
const player=new Audio()
const previews=[...document.querySelectorAll('audio'),player]
for(const audio of previews)audio.addEventListener('play',()=>{
 if(!audio.paused)for(const other of previews)if(other!==audio)other.pause()
})
player.preload='metadata'
let list,slots,active=0,aligned=false,pending=null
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
 $('rows').innerHTML=ordered.map(t=>`<tr><td><button data-id="${t.id}">▶ ${esc(t.name)}</button></td><td>${sec(t.seconds)}</td><td>${sec(t.elapsed)}<span style="width:${Math.round(t.elapsed*2)}px"></span></td><td>${sec(t.voice)}</td><td>${sec(t.hook)}</td><td>${t.cer==null?'—':t.edits+'자 ('+t.cer.toFixed(1)+'%)'}</td><td>${t.lufs.toFixed(1)}</td><td>${t.peak.toFixed(2)}</td></tr>`).join('')
}
async function init(){
 const r=await fetch('results.json?v=all17');const data=await r.json()
 list=data.tracks;slots=list.slice(0,2)
 for(const [k,v] of Object.entries({lyrics:'lyrics',style:'style',inst:'instrumental',fx:'sfx'}))$(k).textContent=data.input[v].replace('[verse]','[1절]').replace('[chorus]','[후렴]')
 $('fx').textContent=list.filter(t=>t.group==='효과음').map(t=>t.name.split(' · ').pop()+' — '+t.request.prompt[0]).join('\n\n')
 $('fx').className='text'
 $('transcripts').innerHTML=list.filter(t=>t.asr).map(t=>'<h3>'+esc(t.name)+'</h3><p>'+esc(t.asr)+'</p>').join('')
 decks();rows();start(0,0,false)
 $('play').onclick=()=>player.paused?start(active,player.ended?0:pending??player.currentTime):player.pause()
 $('reset').onclick=()=>{aligned=false;start(active,0)}
 $('hook').onclick=()=>{aligned=!aligned;if(aligned)start(active,current().hook-.4);else sync()}
 $('sort').onchange=rows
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
