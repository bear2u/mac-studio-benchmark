'use strict'
const $=id=>document.getElementById(id),data=JSON.parse($('measures').textContent)
const node=(to,tag,text,cls)=>{const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;to.append(el);return el}
const text=v=>JSON.stringify(v),fmt=n=>n.toLocaleString('ko-KR')
function toggle(id,n,action){
 const group=$(id),buttons=[...group.querySelectorAll('button')]
 const update=value=>{for(const b of buttons)b.setAttribute('aria-pressed',Number(b.dataset.id)===value?'true':'false');action(value)}
 for(const b of buttons)b.addEventListener('click',()=>update(Number(b.dataset.id)))
 update(n)
 return update
}
const example=data.cases.find(row=>row.n===167),batch=data.run.sample
let phase=2,actor=2
const labels=['접근법 공유','코드 초안 게시','동료 코드 검산','최종 코드 제출']
function paintLog(){
 const root=$('log'),person=example.people[actor],stage=batch.stage[phase],call=batch.calls.find(r=>r.who===person.actor&&r.phase===stage.phase)
 root.replaceChildren()
 const head=node(root,'div','','logHead')
 node(head,'strong',person.actor+'의 '+labels[phase])
 node(head,'span',call.start.toFixed(2)+'~'+call.end.toFixed(2)+'초 · 입력 '+fmt(call.prefix)+' / 출력 '+fmt(call.tokens)+'토큰')
 if(phase===0){
  node(root,'blockquote',person.plan)
  node(root,'p','대화마다 식별자와 난수 시드를 구분했습니다. 네 명 모두 동일한 행동 규칙을 읽었습니다.')
 }else if(phase===2){
  node(root,'p',person.actor+'가 '+person.peer+'의 초안('+person.post+'번 글)을 선택했습니다. 공개된 입력 8개 중 '+person.probe+'번의 결과를 예측한 뒤 두 함수를 각각 실행했습니다.')
  const group=node(root,'dl','','kv logValues')
  for(const [label,v] of [['선택한 입력',person.probeData],['사전 예측',person.expected],[person.actor+'의 코드',person.actual.value],[person.peer+'의 코드',person.peerRan.value]]){
   const item=node(group,'div','')
   node(item,'dt',label);node(node(item,'dd',''),'code',text(v))
  }
  const d=node(root,'details','')
  node(d,'summary','직접 남긴 검산 메모 보기');node(d,'blockquote',person.note)
 }else{
  const before=phase===1
  node(root,'p',before?'게시판에 올린 첫 구현입니다. 동료는 시험할 초안을 직접 선택했습니다.':'이 답은 비공개 검사 '+person.passed+'/'+person.checks+'개를 통과했습니다. '+(person.admit?'검산까지 통과해 학습에 선별됐습니다.':'검산 또는 중복 기준으로 학습에서는 빠졌습니다.'))
  node(node(root,'pre',''),'code',before?person.initial:person.final)
 }
 const meta=node(root,'div','','batchData')
 node(meta,'span','동시 요청 '+call.batch+'개')
 node(meta,'span','네 호출이 겹친 시간 '+stage.overlap.toFixed(3)+'초')
 node(meta,'span','배치 출력 '+fmt(stage.output)+'토큰')
}
const showStage=toggle('phase',phase,n=>{phase=n;paintLog()})
toggle('actor',actor,n=>{actor=n;paintLog()})
for(const b of document.querySelectorAll('.lanes a'))b.addEventListener('click',()=>{showStage(+b.dataset.phase);$('actor').querySelectorAll('button')[+b.dataset.who].click()})
const slider=$('sample'),series=data.ram.series
function updateReading(){
 const entry=series[+slider.value],t=entry.elapsed
 $('cursor').style.left=(100*t/series.at(-1).elapsed)+'%'
 const title=entry.stage==='prepare'?'모델 준비':entry.n+'번 실습'
 const line=title+' · '+t.toFixed(1)+'초　맥 전체 '+entry.systemUsedG+'G　프로세스 '+entry.physicalGiB.toFixed(2)+'GiB'
 $('reading').textContent=line
 slider.setAttribute('aria-valuetext',line)
}
slider.value=String(series.findIndex(v=>v.physicalGiB===Math.max(...series.map(d=>d.physicalGiB))))
slider.addEventListener('input',updateReading)
$('plot').addEventListener('click',e=>{
 const area=$('plot').getBoundingClientRect(),t=(e.clientX-area.left)/area.width*series.at(-1).elapsed
 slider.value=series.reduce((a,v,i)=>Math.abs(v.elapsed-t)<Math.abs(series[a].elapsed-t)?i:a,0)
 updateReading()
})
updateReading()
const svg=$('shape'),triangle=data.cases.find(x=>x.n===9).people[2].observed.input[0]
function draw(tag,attrs,label){
 const item=document.createElementNS('http://www.w3.org/2000/svg',tag)
 for(const [key,v] of Object.entries(attrs))item.setAttribute(key,v)
 if(label)item.textContent=label
 svg.append(item)
}
toggle('plane',0,n=>{
 svg.replaceChildren()
 const point=([x,y,z])=>[204+x*57,113-36*(n?z:y)],p=triangle.map(point)
 for(let i=-3;i<=2;i++)draw('line',{x1:204+i*57,x2:204+i*57,y1:15,y2:207,stroke:'#d5e2e6'})
 for(let i=-2;i<=2;i++)draw('line',{y1:113-36*i,y2:113-36*i,x1:22,x2:336,stroke:'#d5e2e6'})
 draw('path',{d:'M22 113H340 M204 12V207',stroke:'#8aabb1','stroke-width':1.25})
 draw('text',{x:345,y:118},'x');draw('text',{x:212,y:18},n?'z':'y')
 draw('polygon',{points:p.map(k=>k.join(',')).join(' '),fill:'#c1efe1',stroke:'#047564','stroke-width':3,'stroke-linejoin':'round'})
 for(const [i,[cx,cy]] of p.entries()){
  if(!n&&i===1)continue
  draw('circle',{cx,cy,r:6,stroke:'#fff','stroke-width':2,fill:i===2?'#2162b0':'#047564'})
  const name=(!n&&i===0?'P·Q':'PQR'[i])
  draw('text',{x:cx+(i===2?-24:13),y:cy+(i===2?-9:6),class:'label'},name)
 }
 draw('text',{x:185,y:228,'text-anchor':'middle',class:'coordinates'},n?'P(1, 2)　Q(1, −1)　R(−2, −2)':'P(1, −1)　Q(1, −1)　R(−2, −1)')
 $('shapeCaption').textContent=n?'XZ에서는 세 점이 삼각형을 이룹니다.':'XY에서는 P와 Q가 한 점으로 겹칩니다.'
})
const nav=[...document.querySelectorAll('nav a')]
let scheduled=false
function highlight(){
 const a=nav.filter(k=>document.querySelector(k.hash).getBoundingClientRect().top<120).at(-1)||nav[0]
 for(const k of nav)if(k===a)k.setAttribute('aria-current','location');else k.removeAttribute('aria-current')
 scheduled=false
}
addEventListener('scroll',()=>{if(!scheduled){scheduled=true;requestAnimationFrame(highlight)}},{passive:true})
highlight()

// Game tasks only. Read numeric receipts and approved labels from the page, never fetch user data.
function library(){
 const src=data.receipts,unpack=(fields,values)=>Object.fromEntries(fields.map((k,j)=>[k,values[j]]))
 const tickets=src.groups.map(g=>({...unpack(src.fields,g),people:g.at(-1).map(v=>unpack(src.detail,v))}))
 const reasons={team:'팀의 제출 또는 정답 수 부족',absent:'최종 답 누락',unsupported:'수정을 뒷받침할 반례 부족',format:'잘못된 검산 요청',execution:'실행 실패',prediction:'입력의 정답 예측 실패',empty:'구체적 검산 내용 없음',plan:'근거가 없는 접근법',wrong:'최종 코드 오답',repeat:'같은 문제에서 검산 내용 중복',duplicate:'기존 기록과 중복',length:'길이 또는 형식 기준 미달'}
 const categories={studio:'게임 기능',field:'게임 행동',mesh:'FLiTo 소품',feedback:'실패 재검증',debug:'이전 오류',replay:'저장과 재생',expedition:'복합 활동'}
 const status=p=>p.cohort?'학습 반영':p.admit?'학습 대기':'선별 제외'
 const failed=p=>p.draftHidden+p.draftPublic!==195
 const matches=(g,p)=>({all:true,learned:p.cohort>0,found:!!p.cohort&&!!p.counterexample,fixed:!!p.cohort&&!!p.readEvidence&&failed(p),feedback:g.topic==='feedback',excluded:g.people.every(t=>!t.admit),mesh:g.topic==='mesh'})[$('scope').value]
 const el=$('tasks'),lookup=$('lookup')
 let entries=[],current=9
 const focus=(g,actor)=>{
  const list=$('members');list.replaceChildren()
  for(const person of g.people){
   const b=node(list,'button','')
   b.type='button'
   b.setAttribute('aria-pressed',String(person.actor===actor))
   node(b,'strong',person.actor+' · '+(person.solved?'정답':person.submitted?'오답':'미제출'))
   node(b,'span',status(person))
   b.addEventListener('click',()=>{focus(g,person.actor);list.children[g.people.indexOf(person)].focus({preventScroll:true})})
  }
  const p=g.people.find(k=>k.actor===actor),root=$('record');root.replaceChildren()
  const [duration,outputs]=data.practiceClock[g.n-1]
  const lane='ABCD'.indexOf(actor),own=outputs.filter((_,i)=>i%4===lane)
  const add=(sum,tokens)=>sum+tokens
  const item=$('timing');item.replaceChildren()
  node(item,'span','실습 '+duration.toFixed(2)+'초')
  node(item,'span','네 명 합계 '+fmt(outputs.reduce(add,0))+'토큰')
  const selected=$('personLink')
  selected.textContent=g.n+'번 '+actor+' 기록 바로가기 ↗'
  selected.href='?practice='+g.n+'&peer='+actor+'#records'
  const stats=node(root,'dl','','kv')
  const row=(k,s)=>{const r=node(stats,'div','');node(r,'dt',k);return node(r,'dd',s)}
  row(actor+'의 출력',fmt(own.reduce(add,0))+'토큰 · '+own.map((v,i)=>['접근법','초안','검산','최종 답'][i]+' '+(v?fmt(v):'미실행')).join(' / '))
  const lost=data.run.partial?.find(x=>x.n===g.n)
  if(lost){
   const stop=lost.stopped.find(q=>q[0]===actor)
   if(stop)row('생성 중단',({plan:'접근법',draft:'초안',check:'검산',final:'최종 답'})[stop[1]]+' 단계에서 '+(stop[2]==='length'?fmt(stop[3])+'토큰 한도에 도달했습니다.':'빈 응답을 받았습니다.'))
   row('팀 기록','실행 인원 '+lost.widths.join(' → ')+'명 · 게시글 '+lost.posts+'개 · 최종 제출 '+lost.submissions+'명. 네 명이 모두 제출하지 못해 이 팀 전체를 학습에서 제외했습니다.')
  }
  row('검산',p.peer?p.actor+' → '+p.peer+'의 초안 '+p.post+'번 글 · 입력 '+p.probe+'번':'유효한 검산 요청이 없습니다.')
  if(p.peer&&p.submitted&&!p.reasons.split(' ').includes('execution')){
   const share=p.differentOutput?'두 코드의 결과가 달랐습니다.':'두 코드의 결과가 같았습니다.'
   row('실행 결과',share+(p.counterexample?' '+p.actor+'의 예측이 맞았고 '+p.peer+'의 초안은 틀렸습니다.':''))
  }
  if(p.submitted){
   row('공개 입력',p.draftPublic+'/8 → '+p.finalPublic+'/8')
   row('비공개 검사',p.draftHidden+'/187 → '+p.finalHidden+'/187')
   if(p.readEvidence)row('받은 반례',p.evidencePosts.split(' ').join('·')+'번 글을 읽었습니다.'+(failed(p)&&p.solved?' 이후 제출한 코드가 전부 통과했습니다.':''))
  }
  if(p.cohort){
   row('학습 순서',fmt(p.sequence)+'번째 기록 · 누적 '+fmt(p.cohort)+'건 학습본')
   row('손실 계산',fmt(p.tokens)+'토큰 중 본인 발화 '+fmt(p.targets)+'토큰 · 동료와 도구 출력 '+p.foreignTargets+'토큰')
   const line=node(root,'div','','meter perTurn')
   line.setAttribute('aria-hidden','true')
   const counts=[p.plan,p.draft,p.check,p.final]
   counts.forEach((value,i)=>node(line,'i','','ph'+i).style.width=(100*value/p.targets)+'%')
   node(root,'p',counts.map((n,i)=>['접근법','초안','검산','최종 답'][i]+' '+n+'토큰').join('　'),'muted')
  }else{
   row('학습 반영','0토큰')
   row(p.admit?'선별 완료':'제외 사유',p.admit?'이 집계 시점에 다음 학습을 기다리는 기록입니다.':p.reasons.split(' ').map(k=>reasons[k]).join(' · '))
  }
 }
 const show=(id,who)=>{
  const g=entries.find(g=>g.n===id)||entries[0]
  $('teamDetail').hidden=!g
  for(const item of [el,$('previous'),$('following')])item.disabled=entries.length<2
  if(!g){$('foundCount').textContent='조건에 맞는 문제가 없습니다. 검색어 또는 기록 유형을 바꿔 보세요.';return}
  el.value=String(g.n)
  current=g.n
  $('foundCount').textContent=fmt(entries.length)+'개 문제 중 '+(entries.indexOf(g)+1)+'번째'
  const head=$('entryMeta')
  head.replaceChildren()
  node(head,'strong',g.n+'번 · '+g.title)
  const model=g.model==='metal'?'Metal 기본':g.model==='base'?'MLX 기본':'MLX '+g.model.slice(7)+'건 학습본'
  node(head,'span',[categories[g.topic],model,'정답 '+g.correct+'/4'].join(' · '))
  if(g.fromTask){
   const b=node(head,'button',g.fromTask+'번의 원래 오류 보기 →')
   b.type='button'
   b.addEventListener('click',()=>{reset(g.fromTask);el.focus({preventScroll:true})})
  }
  const member=g.people.find(p=>p.actor===who)||g.people.find(p=>matches(g,p))
  focus(g,member.actor)
 }
 const populate=(id,who)=>{
  const s=lookup.value.trim().replace(/^#/,'').toLowerCase()
  entries=tickets.filter(g=>(!s||g.title.toLowerCase().includes(s)||g.n===Number(s))&&g.people.some(p=>matches(g,p)))
  el.replaceChildren()
  for(const g of entries)node(el,'option',g.n+' · '+g.title).value=g.n
  if(!entries.length)node(el,'option','검색 결과 없음')
  show(id,who)
 }
 const reset=(id=9)=>{$('scope').value='all';lookup.value='';populate(id,id===9?'D':undefined)}
 const move=dir=>show(entries[(entries.findIndex(g=>g.n===current)+dir+entries.length)%entries.length].n)
 el.addEventListener('change',()=>show(+el.value))
 for(const [k,v] of [['previous',-1],['following',1]])$(k).addEventListener('click',()=>move(v))
 $('scope').addEventListener('change',()=>populate())
 lookup.addEventListener('input',()=>populate())
 $('clearSet').addEventListener('click',()=>reset())
 $('openPair').addEventListener('click',()=>{reset(190);$('members').children[3].click();$('records').scrollIntoView();el.focus({preventScroll:true})})
 $('openMesh').addEventListener('click',()=>{reset(188);$('records').scrollIntoView();el.focus({preventScroll:true})})
 const params=new URLSearchParams(location.search),initial=Number(params.get('practice')),member=params.get('peer')
 if(tickets.some(g=>g.n===initial)&&/^[ABCD]$/.test(member||''))populate(initial,member)
 else reset()
}
library()

function compareScores(){
 const trial=$('trial'),method=$('treatment')
 const options=data.scores.map((q,index)=>[q,index])
 const first=options.find(([q])=>q.kind==='test')||options.at(-1)
 for(const [q,i] of options){
  const name=q.kind==='dev'?'개발':q.kind==='test'?'최종':'게임 오류'
  node(trial,'option',name+' '+q.taskCount+'문제 · '+fmt(q.trainingCount)+'건').value=i
 }
 const query=new URL(location.href).searchParams
 const init=options.find(([q])=>q.kind===query.get('suite')&&q.trainingCount===Number(query.get('cohort')))||first
 trial.value=init[1]
 if([...method.options].some(o=>o.value===query.get('compare')))method.value=query.get('compare')
 const sign=(n,dp=0)=>(n>0?'+':'')+n.toFixed(dp).replace('-','−')
 function display(){
  const suite=data.scores[+trial.value],kind=method.value,d=suite.paired[kind]
  const single=kind==='solo',count=single?1:4,paired=kind.endsWith('Board'),direct=kind.endsWith('Seats'),trained=kind.startsWith('trained')?'trained':'base'
  const setup=direct?[[trained,'solo','혼자'],[trained,'team','협업 4명']]:paired?[[trained,'independent','독립'],[trained,'team','게시판']]:[['base',kind,'기본'],['trained',kind,fmt(suite.trainingCount)+'건']]
  const [a,b]=setup.map(([model,label])=>suite.byTask[model][label])
  const outcomes=a.map((row,j)=>direct?25*b[j][0]-100*row[0]:b[j][0]-row[0])
  $('comparison').classList.toggle('points',direct)
  $('comparison').setAttribute('aria-label','문제 번호와 '+(direct?'정답률 차이':'정답 수의 차이'))
  const side=setup.map(([model,label,name])=>name+' '+suite.metrics[model][label].correct+'/'+suite.metrics[model][label].attempts)
  $('pairedText').textContent=(direct?'정답률 비교 · ':'')+side.join(' → ')+' · '+sign(d.deltaPP,2)+'%p　증가 '+d.better+'문제 · 동률 '+d.ties+'문제 · 감소 '+d.worse+'문제'
  const pane=$('comparison')
  pane.replaceChildren()
  function choose(i){
   const record=$('individual');record.replaceChildren()
   for(const [j,button] of [...pane.children].entries())button.setAttribute('aria-pressed',String(i===j))
   const tab=node(node(record,'div','','tableBox'),'table','')
   node(tab,'caption','평가 '+(i+1)+'번 · '+(direct?'혼자와 협업 · 정답 수 / 제출 기회':('참여자 '+count+'명 기준 정답 수와 출력 토큰 합계')))
   const tr=node(node(tab,'thead',''),'tr','')
   for(const k of ['조건','초안','최종','검산','출력','시간'])node(tr,'th',k).scope='col'
   const body=node(tab,'tbody','')
   for(const [j,r] of [a[i],b[i]].entries()){
    const line=node(body,'tr','')
    node(line,'th',setup[j][2]).scope='row'
    const denom=direct?(j===0?'/1':'/4'):''
    for(const label of [r[1]+denom,r[0]+denom,r[2]+denom,fmt(r[3]),r[4].toFixed(2)+'초'])node(line,'td',label)
   }
  }
  for(const [j,diff] of outcomes.entries()){
   const b=node(pane,'button','',diff>0?'better':diff<0?'worse':'equal')
   b.type='button'
   b.setAttribute('aria-label',(j+1)+'번 · '+(diff===0?'같음':Math.abs(diff)+(direct?'%포인트 ':'개 ')+(diff>0?'증가':'감소')))
   node(b,'span',String(j+1))
   node(b,'strong',diff===0?'=':sign(diff))
   b.addEventListener('click',()=>choose(j))
  }
  choose(direct?Math.max(0,outcomes.findIndex(n=>n!==0)):0)
 }
 for(const jump of document.querySelectorAll('[data-seats]'))jump.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
  e.preventDefault();trial.value=first[1];method.value=jump.dataset.seats;display()
  history.replaceState(null,'',jump.href)
  $('bytask').scrollIntoView({block:'start'});method.focus({preventScroll:true})
 })
 trial.addEventListener('change',display)
 method.addEventListener('change',display)
 display()
}
compareScores()

function timelinePlayer(){
 const frames=data.timelines,range=$('filmRange'),play=$('startFilm')
 const names=['3D 반례','자동 저장','삼각형 검사','교차 검산'],motions=['접근법 게시','초안 게시','검산 보고','최종 제출']
 const comments={
  invalid:'검산 요청이 형식 검사를 통과하지 못했습니다.',
  failed:'두 함수 중 하나 이상을 실행할 수 없었습니다.',
  prediction:'선택한 입력의 결과를 잘못 예측했습니다.',
  found:'동료의 초안이 틀린 반례를 확인했습니다.',
  self:'검산으로 자신의 초안에서 오류를 확인했습니다.',
  match:'두 코드의 실행 결과가 사전 예측과 같았습니다.'
 }
 let seq=0,t=0,speed=1,frameId=0,time=0,lastKey='',selected=-1
 const elapsed=()=>frames[seq].seconds
 const percent=x=>x/elapsed()*100+'%'
 const pause=()=>{
  if(frameId)cancelAnimationFrame(frameId)
  frameId=0;play.textContent=t>=elapsed()?'다시 재생':'재생'
 }
 const choose=x=>{pause();t=x;redraw()}
 function describe(stage,source){
  const root=$('eventCard')
  root.replaceChildren()
  if(stage<0){
   node(root,'strong','0 / 16　첫 요청')
   node(root,'p','A·B·C·D가 같은 문제로 시작합니다. 첫 글이 올라오면 여기에서 확인할 수 있습니다.')
   return
  }
  const r=source[stage]
  node(root,'strong',r.id+' / 16　'+r.actor+'의 '+motions[r.stage])
  node(root,'span',r.post.toFixed(3)+'초 · '+fmt(r.tokens)+'토큰')
  const observed=r.seen.length?'이 단계에서 읽은 글은 '+r.seen.join('·')+'번입니다.':'이 단계에서 추가로 읽은 동료 글은 없습니다.'
  let note=''
  if(r.stage===0)note='문제의 접근법을 한 문장으로 공유했습니다.'
  if(r.stage===1)note='본인이 작성한 함수를 동료들이 실행해 볼 수 있도록 게시했습니다.'
  if(r.stage===2){
   if(r.peer)note=r.peer+'의 초안('+r.related+'번 글)과 본인 초안을 '+r.probe+'번 입력으로 검사했습니다. '
   note+=comments[r.test]
  }
  if(r.stage===3){
   note='최종 채점 결과는 '+(r.ok?'정답':'오답')+'입니다. '
   if(r.corrected)note+='초안에서 틀렸던 문제를 고쳤습니다. '
   note+=r.admit?'이 기록은 학습에 선별됐습니다.':'이 기록은 학습에서 빠졌습니다.'
  }
  node(root,'p',note+(r.stage===0?'':' '+observed))
 }
 function redraw(){
  const f=frames[seq]
  range.value=Math.round(t/elapsed()*10000)
  $('filmSec').textContent=t.toFixed(2)+' / '+elapsed().toFixed(2)+'초'
  range.setAttribute('aria-valuetext',t.toFixed(3)+'초')
  $('beam').style.left=percent(t)
  const next=f.events.findIndex(q=>q.post>t)
  selected=next<0?f.events.length-1:next-1
  const key=seq+'-'+selected
  if(!frameId)play.textContent=t>=elapsed()?'다시 재생':'재생'
  $('earlier').disabled=t===0
  $('later').disabled=t>=elapsed()
  if(key===lastKey)return
  lastKey=key
  for(const b of $('markers').querySelectorAll('button')){
   b.setAttribute('aria-pressed',String(+b.dataset.post===selected+1))
   b.classList.toggle('dim',+b.dataset.post>selected+1)
  }
  describe(selected,f.events)
 }
 function tick(at){
  t=Math.min(elapsed(),t+Math.max(at-time,0)/1000*speed)
  time=at
  redraw()
  if(t>=elapsed())pause()
  else frameId=requestAnimationFrame(tick)
 }
 function start(){
  if(frameId){pause();return}
  if(t>=elapsed())t=0
  play.textContent='일시 정지'
  time=performance.now()
  frameId=requestAnimationFrame(tick)
 }
 play.addEventListener('click',start)
 $('earlier').addEventListener('click',()=>{
  const before=frames[seq].events.filter(q=>q.post<t-1e-8).at(-1)
  choose(before?.post||0)
 })
 $('later').addEventListener('click',()=>choose(frames[seq].events.find(q=>q.post>t)?.post||elapsed()))
 $('restartFilm').addEventListener('click',()=>choose(0))
 $('filmRate').addEventListener('click',()=>{speed=speed===4?1:speed*2;$('filmRate').textContent=speed+'배속'})
 range.addEventListener('input',()=>choose((+range.value/10000)*elapsed()))
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 const switchTopic=toggle('film',0,idx=>{
  pause()
  seq=idx
  const f=frames[idx],grid=$('markers')
  $('filmName').textContent=f.number+'번 · '+names[idx]+' · '+f.engine
  grid.replaceChildren()
  for(const who of 'ABCD'){
   const row=node(grid,'div','','lane')
   node(row,'span',who)
   const lane=node(row,'div','')
   for(const q of f.events.filter(r=>r.actor===who)){
    const b=node(lane,'button','','ph'+q.stage)
    b.style.left=percent(q.request)
    b.style.width=percent(q.response-q.request)
    b.dataset.post=q.id;b.type='button'
    b.title=q.id+'번 · '+who+'의 '+motions[q.stage]+' · '+q.post.toFixed(3)+'초'
    b.setAttribute('aria-label',b.title)
    b.addEventListener('click',()=>choose(q.post))
   }
  }
  node(node(grid,'div','','beamArea'),'div','','').id='beam'
  choose(idx===0?f.events[9].post:0)
 })
 $('goCross').addEventListener('click',()=>{switchTopic(3);choose(frames[3].events[8].post);$('replay').scrollIntoView();$('later').focus({preventScroll:true})})
}
timelinePlayer()

// Offline, recorded views of the same two reconstructions. No 3D assets or code are fetched.
function surfaces(){
 const catalog=data.surface.items
 let chosen=1,condition=2
 const cut=$('cut'),area=$('splitImage')
 const show=()=>{
  const item=catalog[chosen],detail=item.sizes,side=$('surfaceFacts')
  const stages=[['raw','web',fmt(item.high)+'면',fmt(item.faces)+'면'],['live','norm','이전 탐험 설정','표면 방향 추가'],['web','baked768','이전 정점 색','현재 텍스처']]
  const spec=stages[condition],model=chosen?'awning':'tower'
  for(const [j,id] of ['left','right'].entries()){
   const shot=$(id+'Shot')
   shot.src=model+'-'+spec[j]+'.png'
   shot.alt=item.title+' · '+spec[2+j]
   $(id+'Side').textContent=spec[2+j]
  }
  side.replaceChildren()
  node(side,'small',item.title+' · 비교 '+(condition+1)+'/3')
  node(side,'h4',['간소화 뒤 색 경계가 무너집니다','표면이 빛을 받는 방향을 복원하면','삼각형 수는 그대로입니다'][condition])
  const feature=chosen?'차양의 빨간 줄무늬':'지붕의 흰 띠'
  const notes=[
   '조명과 카메라는 같습니다. '+feature+'를 살펴보세요. 꼭짓점이 줄면서 주변의 색이 넓은 삼각형에 걸쳐 섞입니다.',
   '왼쪽은 개선 전 섬의 광원과 재질로 소품만 따로 그렸습니다. 오른쪽은 같은 메시의 표면 방향을 계산해 빛을 받도록 바꿨습니다. 밝기는 달라져도 '+feature+'의 경계는 흐립니다.',
   '동일한 조명에서 '+fmt(item.faces)+'개의 삼각형으로 양쪽을 렌더링했습니다. 고해상도 모델에서 표면의 색을 옮기니 '+feature+'가 다시 보입니다. 이 실험에서 모델 가중치는 변경하지 않았습니다.'
  ]
  node(side,'p',notes[condition])
  const facts=node(side,'dl','','kv')
  for(const [k,v] of [['웹용 삼각형',fmt(item.faces)+'개'],['색 오차',detail.web.mae.toFixed(2)+' → '+detail.baked768.mae.toFixed(2)],['크기',Math.round(detail.web.size/1024)+' → '+Math.round(detail.baked768.size/1024)+' KiB']]){
   const entry=node(facts,'div','')
   node(entry,'dt',k);node(entry,'dd',v)
  }
  node(side,'p','수치는 기존 웹용과 텍스처 실험본의 비교입니다.','muted')
  const links=node(side,'div','','surfaceLinks')
  for(const [j,id] of ['left','right'].entries()){
   const a=node(links,'a',(j?'오른쪽':'왼쪽')+' 원본 ↗')
   a.href=$(id+'Shot').getAttribute('src')
   a.setAttribute('aria-label',item.title+' '+spec[j+2]+' 렌더링 크게 보기')
  }
 }
 const move=()=>{
  const x=cut.value+'%'
  area.style.setProperty('--cut',x)
  $('cutValue').textContent=x
  cut.setAttribute('aria-valuetext','왼쪽 '+x+', 오른쪽 '+(100-+cut.value)+'%')
 }
 cut.addEventListener('input',move)
 const shift=e=>{const rect=area.getBoundingClientRect();cut.value=String(Math.round((e.clientX-rect.left)/rect.width*100));move()}
 area.addEventListener('pointerdown',e=>{if(e.isPrimary){area.setPointerCapture(e.pointerId);shift(e)}})
 area.addEventListener('pointermove',e=>{if(area.hasPointerCapture(e.pointerId))shift(e)})
 area.addEventListener('dragstart',e=>e.preventDefault())
 toggle('objects',1,k=>{chosen=k;show()})
 toggle('stageSet',2,k=>{condition=k;show()})
 move()
}
surfaces()
function inspectRecovery(){
 const study=data.energy
 if(!study)return
 const control=$('energyAt')
 const draw=()=>{
  const start=Number(control.value)
  const right=study.expected[start],first=study.draft[start],peer=study.peer[start],fixed=study.corrected[start]
  $('energyNow').textContent=start+' / 8'
  $('energyFirst').textContent='+'+first
  $('energyPeer').textContent='+'+peer
  $('energyLast').textContent='+'+fixed
  $('energyFirst').classList.toggle('under',first!==right)
  ;[...$('energyMeter').children].forEach((seg,i)=>{seg.className=i<start?'old':i<start+right?'gained':''})
  const change=start===8?'에너지가 가득 차 식사를 하지 않습니다.':start+' → '+(start+right)+'. 실제 회복량은 '+right+'입니다.'
  const discrepancy=first!==right?' 초안은 '+(right-first)+'만큼 적게 기록했습니다.':' 이 입력에서는 초안도 맞았습니다.'
  $('energyExplain').textContent=change+discrepancy+(start===7?' 실제 검산 입력입니다.':' 저장한 코드로 추가 확인한 입력입니다.')
  control.setAttribute('aria-valuetext',start+'에서 '+(start+right)+'로 변경')
 }
 control.addEventListener('input',draw)
 $('energyReset').addEventListener('click',()=>{control.value=study.initial;draw()})
 draw()
}
inspectRecovery()
