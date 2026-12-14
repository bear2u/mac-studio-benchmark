const $=id=>document.getElementById(id)
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const sec=n=>n==null?'—':n.toFixed(1)+'초'
const time=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
const player=new Audio()
const previews=[...document.querySelectorAll('audio'),player]
for(const audio of previews)audio.addEventListener('play',()=>{
 if(!audio.paused)for(const other of previews)if(other!==audio)other.pause()
})
const notes={
 'ace-sft':['첫 소절부터 가사가 잘 들려요','반주가 잔잔해서 첫 네 줄이 특히 또렷해요. ‘네가 앉아’는 조금 흐리지만, 마지막 ‘와’를 길게 부르고 건반 소리로 자연스럽게 끝나요.'],
 'ace-xl-base':['‘사라져’를 뒤에서 한 번 더 불러요','노래가 시작되면 드럼과 관악기 소리가 작아져요. 후렴에서 낮은 목소리가 겹쳐도 가사를 따라가기 쉬워요.'],
 flash:['콧노래와 색소폰이 주고받아요','처음엔 여유롭게 부르다가 후렴에서 빨라져 ‘접으면’이 흐리게 들려요. 마지막 6초는 색소폰으로 마무리해요.'],
 'ace-xl-sft':['여러 목소리가 후렴을 나눠 불러요','한 목소리가 ‘우산을 접으면’을 부르면 여러 목소리가 ‘네가 와’로 답해요. ‘빈 정류장’에서는 서로 다른 가사가 겹쳐요.'],
 'ace-xl-turbo':['노래 사이사이에 색소폰이 들려요','처음 10초에 나온 멜로디가 후렴에서 다시 들려요. ‘접으면’은 두 번 다 ‘줘보면’처럼 들려요.'],
 'ace-base':['첫 부분은 또렷하지만 끝이 잘려요','처음에는 혼자 불러 발음이 잘 들려요. 후렴에서는 여러 목소리가 조금씩 어긋나고 마지막 ‘우산을 접으면’이 도중에 끊겨요.'],
 'ace-turbo':['1절을 건너뛰고 후렴부터 불러요','피아노와 드럼, 색소폰이 22초쯤 이어져요. 앞 네 줄은 빠졌지만 마지막 후렴은 선명해서 짧은 광고 음악처럼 들려요.'],
 'yue-q8':['‘네가 와’ 뒤에 색소폰이 답해요','색소폰이 같은 멜로디를 두 번 연주한 뒤 노래가 시작돼요. ‘빈 정류장에’를 부르다 끝나서 마지막 줄은 들을 수 없어요.'],
 'yue-q4':['낮은 색소폰 소리와 느긋한 노래','‘위에’와 ‘서 있어’ 사이를 길게 쉬어요. 후렴 직전에 반주가 작아져 높은 목소리가 도드라져요. ‘사라져’ 뒤에는 콧노래로 끝나요.'],
 'yue-bf16':['빠른 반주 위에 한 줄씩 쉬어 가요','색소폰이 짧은 음을 빠르게 연주해요. 노래는 ‘접으면’과 ‘네가 와’ 사이에도 한 번 쉬어요. 후렴 두 줄까지만 불러요.'],
 'yue-inst':['설명을 덧붙이기 좋은 잔잔한 연주','낮은 베이스와 건반 소리가 반복돼요. 38초쯤부터 색소폰 같은 소리가 앞으로 나와요.'],
 'sa-music':['5초부터 멜로디가 귀에 들어와요','잔잔하게 시작하다가 드럼과 색소폰 같은 소리가 커져요. 40초쯤 낮은 소리가 갑자기 사라지고 짧은 멜로디만 남아요.'],
 'sa-sfx':['차가 지나가고 철컥 소리가 나요','짧게 ‘딱’ 한 뒤 더 크게 ‘철컥’ 하는 소리가 들려요. 소리만 듣고 우산을 접는 장면인지 버스가 지나가는 장면인지 구분하기는 어려워요.']
}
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
 $('rows').innerHTML=ordered.map(t=>`<tr><td><button data-id="${t.id}">▶ ${esc(t.name)}</button></td><td>${sec(t.seconds)}</td><td>${sec(t.elapsed)}<span style="width:${Math.round(t.elapsed*2)}px"></span></td><td>${sec(t.voice)}</td><td>${sec(t.hook)}</td><td>${t.cer==null?'—':t.edits+'자 ('+t.cer.toFixed(1)+'%)'}</td><td>${t.lufs.toFixed(1)}</td><td>${t.peak.toFixed(2)}</td></tr>`).join('')
}
function cards(){
 $('tabs').innerHTML=['전체','보컬','연주','효과음'].map(g=>`<button aria-pressed="${g===filter}">${g}</button>`).join('')
 $('cards').innerHTML=list.filter(t=>filter==='전체'||filter===t.group).map(t=>`<article><div class="row"><span class="k">${esc(t.name)}</span><small>${t.group} · ${sec(t.seconds)}</small></div><h3>${esc(notes[t.id][0])}</h3><p>${esc(notes[t.id][1])}</p>
 <div class="actions"><button data-id="${t.id}">▶ 처음부터 듣기</button><button data-id="${t.id}" data-at="${Math.max(0,t.cue-.45)}">${t.hook?'후렴':'주요 부분'} ${sec(t.cue)}</button><button data-slot="0" data-id="${t.id}">A에 넣기</button><button data-slot="1" data-id="${t.id}">B에 넣기</button></div>
 ${t.asr?'<details><summary>AI가 받아쓴 가사 보기 · '+t.edits+'자 차이 ('+t.cer.toFixed(1)+'%)</summary><p>'+esc(t.asr)+'</p></details>':''}</article>`).join('')
}
async function init(){
 const r=await fetch('results.json');const data=await r.json()
 list=data.tracks;slots=[item('ace-sft'),item('ace-xl-base')]
 for(const [k,v] of Object.entries({lyrics:'lyrics',style:'style',inst:'instrumental',fx:'sfx'}))$(k).textContent=data.input[v].replace('[verse]','[1절]').replace('[chorus]','[후렴]')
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
