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
