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
  const stats=node(root,'dl','','kv')
  const row=(k,s)=>{const r=node(stats,'div','');node(r,'dt',k);return node(r,'dd',s)}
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
 reset()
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
 trial.value=first[1]
 const sign=(n,dp=0)=>(n>0?'+':'')+n.toFixed(dp).replace('-','−')
 function display(){
  const suite=data.scores[+trial.value],kind=method.value,d=suite.paired[kind]
  const single=kind==='solo',count=single?1:4,paired=kind.endsWith('Board'),trained=kind==='trainedBoard'?'trained':'base'
  const setup=paired?[[trained,'independent','독립'],[trained,'team','게시판']]:[['base',kind,'기본'],['trained',kind,fmt(suite.trainingCount)+'건']]
  const [a,b]=setup.map(([model,label])=>suite.byTask[model][label])
  const outcomes=a.map((row,j)=>b[j][0]-row[0])
  const side=setup.map(([model,label,name])=>name+' '+suite.metrics[model][label].correct+'/'+(count*suite.taskCount))
  $('pairedText').textContent=side.join(' → ')+' · '+sign(d.deltaPP,2)+'%p　증가 '+d.better+'문제 · 동률 '+d.ties+'문제 · 감소 '+d.worse+'문제'
  const pane=$('comparison')
  pane.replaceChildren()
  function choose(i){
   const record=$('individual');record.replaceChildren()
   for(const [j,button] of [...pane.children].entries())button.setAttribute('aria-pressed',String(i===j))
   const tab=node(node(record,'div','','tableBox'),'table','')
   node(tab,'caption','평가 '+(i+1)+'번 · 참여자 '+count+'명 기준 정답 수와 출력 토큰 합계')
   const tr=node(node(tab,'thead',''),'tr','')
   for(const k of ['조건','초안','최종','검산','출력','시간'])node(tr,'th',k).scope='col'
   const body=node(tab,'tbody','')
   for(const [j,r] of [a[i],b[i]].entries()){
    const line=node(body,'tr','')
    node(line,'th',setup[j][2]).scope='row'
    for(const label of [r[1],r[0],r[2],fmt(r[3]),r[4].toFixed(2)+'초'])node(line,'td',label)
   }
  }
  for(const [j,diff] of outcomes.entries()){
   const b=node(pane,'button','',diff>0?'better':diff<0?'worse':'equal')
   b.type='button'
   b.setAttribute('aria-label',(j+1)+'번 · '+(diff===0?'같음':Math.abs(diff)+'개 '+(diff>0?'증가':'감소')))
   node(b,'span',String(j+1))
   node(b,'strong',diff===0?'=':sign(diff))
   b.addEventListener('click',()=>choose(j))
  }
  choose(0)
 }
 trial.addEventListener('change',display)
 method.addEventListener('change',display)
 display()
}
compareScores()
