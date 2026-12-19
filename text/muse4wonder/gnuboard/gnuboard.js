function displayResults(results){
 const variant={base:'원본',island:'게임 1,000건',market:'그누보드 추가'};
 const form={solo:'단독',independent:'독립 4인',team:'게시판 4인',roles:'고정 역할'};
 const format={test:'본평가',dev:'개발용',integration:'MySQL 추가'};
 const names=Object.keys(variant),kinds=Object.keys(form);
 const q=new URL(location.href).searchParams;
 const dec=(n,k=1)=>n==null?'—':n.toLocaleString('ko-KR',{minimumFractionDigits:k,maximumFractionDigits:k});
 const signed=(n,k=2)=>(n>0?'+':'')+dec(n,k);
 const num=(x,n)=>nf(x)+' / '+nf(n);
 const pressed=(el,ok)=>el.setAttribute('aria-pressed',String(ok));
 const switcher=one('syntaxSwitch');
 const metricDef={
  keyword:['함수 형식 보정 후 정답률',v=>dec(100*v.solved/v.answers)+'%',v=>num(v.solved,v.answers)+' · 누락 '+v.missing,100,'보조 분석입니다. 함수 선언 첫 단어가 빠진 최종 답안에만 function을 붙여 검사했습니다. 아래 문제별 결과와 측정표는 제출 원문 기준입니다.'],
  rate:['개인 정답률',v=>dec(v.rate)+'%',v=>num(v.solved,v.attempts)+' 정답',100,'문제의 입력 195개를 전부 통과한 개인 답안의 비율입니다. 미제출도 오답에 포함합니다.'],
  meanSeconds:['평균 시간',v=>dec(v.meanSeconds,2)+'초',v=>nf(v.timed)+'회 측정',0,'문제별로 첫 생성 시작부터 마지막 생성 종료까지 잰 시간입니다. 모델 로드, 대기열, 채점과 도중에 재개한 기록은 뺐습니다.'],
  medianSeconds:['시간 중앙값',v=>dec(v.medianSeconds,2)+'초',v=>nf(v.timed)+'회 측정',0,'문제당 시간의 중앙값입니다. 네 명이 함께 실행한 시간도 실제 벽시계 시간으로 측정했습니다.'],
  meanTokens:['평균 출력 토큰',v=>dec(v.meanTokens,0),v=>'총 '+nf(v.tokens),0,'개별 대화가 생성한 토큰을 합쳐서 문제 수로 나눴습니다. 고정 역할은 네 사람이 순서대로 한 번씩만 응답합니다.'],
  peak:['MLX 최고 메모리',v=>dec(v.peak,2),v=>'GiB',0,'한 조건에서 실행기가 기록한 가장 높은 MLX 메모리 사용량입니다. 운영체제와 다른 프로세스의 메모리는 별도입니다.'],
  caseRate:['입력별 통과율',v=>dec(v.caseRate,2)+'%',v=>nf(v.checks)+'개 통과',100,'전체 입력 검사 중 맞은 비율입니다. 하나라도 틀리면 그 답안 전체를 오답으로 처리하는 개인 정답률과 함께 보세요.'],
  corrected:['오답 수정',v=>nf(v.corrected)+'개',v=>'초안 정답 '+v.draft,0,'초안 코드는 틀렸지만 최종 답은 맞은 경우입니다. 동료의 조언 때문인지까지 이 숫자로는 알 수 없습니다.'],
  regressed:['정답 손실',v=>nf(v.regressed)+'개',v=>'초안 정답 '+v.draft,0,'맞았던 초안에서 정답을 놓친 횟수입니다. 고정 역할에서는 구현자가 쓴 초안과 수정자가 낸 마지막 답을 비교했습니다.']
 };
 const matrix=(caption,keys,f,header='풀이 방식')=>{
  const table=node('table',null,'rateGrid'),head=node('thead'),line=node('tr'),body=node('tbody');
  table.append(node('caption',caption),head,body);
  for(const s of [header,...Object.values(variant)]){
   const c=node('th',s);c.scope='col';line.append(c);
  }
  head.append(line);
  for(const key of keys){
   const row=node('tr');row.dataset.way=key;
   const c=node('th',form[key]);c.scope='row';row.append(c);
   for(const name of names){const el=node('td');el.dataset.weight=name;f(el,name,key);row.append(el)}
   body.append(row);
  }
  return table;
 };
 function drawMatrix(){
  const group=one('set').value,sel=one('measure').value,s=results.eval[group],r=s.metrics;
  const [name,v,h,target,guide]=metricDef[sel];
  const ceiling=target||Math.max(1,...Object.values(r).flatMap(v=>Object.values(v).map(x=>x[sel])));
  const table=matrix(format[group]+' · '+name,kinds,(el,arm,mode)=>{
   const row=sel==='keyword'?report.keyword[group][arm][mode]:r[arm][mode],bar=node('div',null,'meterLine'),fill=node('i');
   fill.style.width=(100*Math.max(0,sel==='keyword'?100*row.solved/row.answers:row[sel])/ceiling).toFixed(3)+'%';bar.append(fill);bar.setAttribute('aria-hidden','true');
   el.append(node('b',v(row)),node('span',h(row)),bar);
  });
  if(switcher){
   pressed(switcher,sel==='keyword');
   switcher.textContent=sel==='keyword'?'제출 원문으로 비교하기 ↑':'형식 보정 뒤 표 보기 ↑';
  }
  put(one('matrix'),table);one('quantity').textContent=format[group]+' '+s.n+'문제 · '+guide;
 }
 if(switcher)switcher.onclick=()=>{
  const s=one('measure');
  s.value=s.value==='keyword'?'rate':'keyword';
  drawMatrix();
  s.focus({preventScroll:true});
  one('modeTable').scrollIntoView({block:'start'});
 };
 function loadCSV(){
  const keys='part id arm mode solved attempts draft corrected regressed complete predicted ran checks privateChecks matchingTrainCode tokens seconds peak restored calls batch4 longestPrefix'.split(' ');
  const values=Object.keys(format).flatMap(c=>results.eval[c].records).map(v=>keys.map(k=>typeof v[k]==='boolean'?Number(v[k]):v[k]));
  const table=[keys,...values].map(r=>r.join(',')).join('\r\n')+'\r\n';
  const url=URL.createObjectURL(new Blob(['\ufeff',table],{type:'text/csv;charset=utf-8'}));
  one('csv').href=url;
 }
 function changePart(group){
  for(const key of ['set','questionSet'])one(key).value=group;
  drawMatrix();resetCells();
 }
 let chosen=q.get('problem')||'';
 const incoming=Object.keys(format).find(id=>results.eval[id].questions.some(it=>it.id===chosen));
 if(kinds.includes(q.get('method')))one('approach').value=q.get('method');
 if(incoming)one('set').value=one('questionSet').value=incoming;
 for(const el of ['set','questionSet'])one(el).onchange=()=>{chosen='';changePart(one(el).value)};
 one('measure').onchange=drawMatrix;
 one('approach').onchange=()=>{deep('method',one('approach').value);resetCells()};
 function resetCells(){
  const s=results.eval[one('questionSet').value],mode=one('approach').value;
  const diff=s.paired[mode+'_market_island'];
  const get=(a,id)=>s.records.find(r=>r.arm===a&&r.mode===mode&&r.id===id);
  const pool=one('cells');put(pool);
  const rows=s.questions.map(t=>{
   const delta=get('market',t.id).solved-get('island',t.id).solved;
   return {t,delta};
  });
  if(!rows.some(v=>v.t.id===chosen))chosen=rows[0].t.id;
  function detail(){
   const {t}=rows.find(v=>v.t.id===chosen);
   for(const e of pool.children)pressed(e,e.dataset.key===chosen);
   const pane=one('peek');
   const head=node('div',null,'questionHead'),label=node('div');
   label.append(node('span',format[s.part]+'　 /　'+form[mode]+'　 /　'+chosen),node('h4',t.title));
   const links=node('div',null,'move');
   for(const [k,name]of [[-1,'이전'],[1,'다음']]){
    const z=node('button',name);
    z.id=k===1?'nextExample':'prevExample';z.setAttribute('aria-label',name+' 문제');
    z.onclick=()=>{pick(rows[(rows.findIndex(v=>v.t.id===chosen)+k+rows.length)%rows.length].t.id)};
    links.append(z);
   }
   head.append(label,links);if(t.statement!==t.title)label.append(node('p',t.statement));
   const cards=node('div',null,'threeModels');
   for(const name of names){
    const a=get(name,t.id);const box=node('div');
    box.append(node('h4',variant[name]),node('strong',num(a.solved,a.attempts)+' 정답'));
    for(const u of a.details){
     const r=node('div',null,'agentLine'),status=u.ok?'통과':u.finished?'오답':'미완료';
     const code=mode==='roles'?'B→D':u.actor;
     const bad=u.draft&&!u.ok,cls=bad?'warn':u.ok?'ok':'';
     const start=u.draft?'통과':'미통과';
     r.append(node('b',code),node('span',start+' → '+status,cls),node('small',u.score+'/195'));
     r.title='비공개 입력 '+u.hidden+'/187개 통과';box.append(r);
    }
    box.append(node('div','출력 '+nf(a.tokens)+'토큰 · '+(a.restored?'재개 기록':dec(a.seconds,2)+'초'),'note'));
    cards.append(box);
   }
   put(pane,head,cards,node('p','각 줄은 초안에서 최종 답으로 바뀐 결과와 마지막 답이 맞힌 입력 수입니다.'+(mode==='roles'?' B는 구현자, D는 수정자입니다.':''),'questionFoot'));
  }
  function pick(id){chosen=id;deep('problem',id);deep('method',mode);detail()}
  rows.forEach(({t,delta},i)=>{
   const badge=delta>0?'plus':delta<0?'minus':'tie';
   const s=delta?signed(delta,0):'＝';const el=node('button',null,badge);
   el.dataset.key=t.id;el.title=t.title;
   el.setAttribute('aria-label',String(i+1)+'번 '+t.title+' · '+(delta?'정답 수 '+signed(delta,0):'동률'));
   el.append(node('span',String(i+1).padStart(2,'0')),node('b',s));
   el.onclick=()=>pick(t.id);pool.append(el);
  });
  one('shift').textContent='상승 '+diff.won+'개 · 동률 '+diff.tied+'개 · 하락 '+diff.lost+'개　/　평균 '+signed(diff.delta)+'%p　/　95% 구간 '+signed(diff.ci[0])+' ~ '+signed(diff.ci[1])+'%p　/　양측 부호검정 p '+(diff.signP<.001?'<0.001':dec(diff.signP,3));
  detail();
 }
 const ret=results.retention;
 put(one('carry'),matrix('기존 게임 개발 문제 12개',kinds.slice(0,3),(cell,name,method)=>{
  const data=ret.results[method];cell.append(node('b',num(data.solved[name],data.attempts)));
 }));
 loadCSV();drawMatrix();resetCells();
 drawLearning(results.training);displayDB(report.dbExample);
 const picks=report.selection;
 const tab=node('table',null,'dedupTable');
 const top=node('thead'),head=node('tr'),list=node('tbody');
 for(const l of ['참여자','정답','중복 제거 전','실제 학습','역순 가정','24가지 순서 평균'])head.append(node('th',l));
 for(const [k,v] of Object.entries(picks.actual)){
  const row=node('tr');row.append(node('th',k));
  for(const l of [v.correct,v.ready,v.used,picks.reverse[k],dec(picks.otherOrder[k],1)])row.append(node('td',String(l)));
  list.append(row);
 }
 top.append(head);tab.append(top,list);put(one('choice'),tab);
}
function drawLearning(t){
 const cards=node('div',null,'trainingCards');
 for(const [key,stage] of [['learn','기획서로 구현'],['repairs','직접 낸 오답 수정']]){
  const r=t[key].counts,item=node('div');
  item.append(node('h4',stage+' · '+nf(r.teams)+'문제'));
  for(const [tag,v] of [
   ['개인별 제출 '+nf(r.complete)+'개',r.complete],
   ['처음부터 정답 '+nf(r.draft)+'개',r.draft],
   ['최종 정답 '+nf(r.solved)+'개',r.solved],
   ['학습에 사용 '+nf(r.kept)+'건',r.kept]
  ]){
   const line=node('div',null,'rank'),track=node('div'),mark=node('i');
   mark.style.width=100*v/r.attempts+'%';track.append(mark);line.append(node('span',tag),track);item.append(line);
  }
  item.append(node('p','오답에서 정답 '+nf(r.improved)+'개 · 정답에서 오답 '+nf(r.worse)+'개','note'));cards.append(item);
 }
 put(one('funnel'),cards);
 one('maskBar').firstElementChild.style.width=100*t.totals.newTargets/t.totals.newTokens+'%';
 const grid=node('ol',null,'runsList');
 for(const v of t.updates){
  const li=node('li');
  li.append(node('b',v.generation+'단계'),node('span',v.added+'건 · 누적 '+nf(v.total)+'건'),node('span','학습 '+nf(v.targets)+'토큰'),node('span','손실 '+v.loss.toFixed(4)),node('span',v.seconds.toFixed(1)+'초'),node('code',v.sha.slice(0,12)));
  grid.append(li);
 }
 put(one('phases'),grid);
}
function displayDB(data){
 const dbLabels=['스크랩','재고','장바구니','문서 이력'];
 const panel=one('dbDemo'),tabs=one('dbList');
 const part=resultsById=>report.results.eval.integration.records.filter(e=>e.mode==='team'&&e.id===resultsById);
 const pick=i=>{
  const x=data[i];
  Array.from(tabs.children).forEach((q,j)=>q.setAttribute('aria-pressed',String(i===j)));
  const head=node('div',null,'queryHead');
  head.append(node('h4',x.name),node('p',x.start),node('span','공개 입력 '+x.index+'번　 /　 업무 195건 중 한 사례'));
  const timeline=node('ol',null,'dbSteps'),compare=node('div',null,'dbScore');
  for(const [j,k]of x.steps.entries()){
   const li=node('li');li.append(node('b',String(j+1)),node('span',k.action),node('strong',k.accepted?'반영':'거절',k.accepted?'ok':'warn'),node('span',k.after));
   timeline.append(li);
  }
  const rows=part(x.id);
  compare.append(node('div',x.summary,'totalDb'));
  const cols=node('div',null,'scoreline header');
  cols.append(node('span','게시판 4인'),node('span','이 사례 통과'),node('span','195건 전부 통과'));compare.append(cols);
  for(const [arm,label] of [['base','원본'],['island','게임 1,000건'],['market','그누보드 추가']]){
   const hit=x.scores.find(q=>q.arm===arm&&q.mode==='team').matches.filter(Boolean).length;
   const all=rows.find(q=>q.arm===arm).solved;
   const line=node('div',null,'scoreline');
   line.append(node('b',label),node('span',hit+'명'),node('strong',all+'명'));compare.append(line);
  }
  const note=node('div',null,'note');
  note.append('이 사례를 통과해도 다른 입력에서 틀릴 수 있습니다. ');
  const button=node('a','이 업무의 네 답안 비교 ↑');button.href='#questions';
  button.onclick=e=>{
   e.preventDefault();one('approach').value='team';one('questionSet').value='integration';
   one('questionSet').dispatchEvent(new Event('change'));one('cells').querySelector('[data-key="'+x.id+'"]').click();place('questions');
  };
  note.append(button);compare.append(note);
  const tail=node('div',null,'dbLedger');tail.append(timeline,compare);
  put(panel,head,tail);
  one('dbIn').textContent='입력\n'+JSON.stringify(x.rawInput,null,1);
  one('dbOut').textContent='원본 결과\n'+JSON.stringify(x.rawResult,null,1);
 };
 put(tabs,...dbLabels.map((label,i)=>{const item=node('button',label);item.onclick=()=>pick(i);return item}));
 pick(1);
}

function shipping(){
 const s=report.story;
 if(!s)return;
 one('see51').onclick=e=>{e.preventDefault();showEvent(s.lesson,true)};
 one('original51').href=source+s.original[0]+'#L'+s.original[2]+'-L'+s.original[3];
 const notes={
 A:'A는 정책이 free이면 바로 0을 반환해야 한다고 예측했습니다. 3번 입력에 자기 코드와 B의 코드를 실행해 반례를 게시하고 무료배송 분기를 보완했습니다.',
 B:'B는 자기 검사에서 정액 배송비 3을 확인했습니다. A가 B의 초안을 직접 실행한 결과를 읽은 뒤 무료배송 조건을 고쳤습니다.',
 C:'C도 무료배송 조건을 추가해 모든 검사를 통과했습니다. C의 초안에서 같은 오류를 실행으로 재현한 기록이 없어 이번 학습에서 제외됐습니다.',
 D:'D도 A의 글을 읽었습니다. 최종 코드에서 무료배송 분기가 여전히 빠져 있어 3번 입력에 배송비 11을 청구했습니다.'
 };
 const buttons=one('exampleActor');
 function choose(q){
  [...buttons.children].forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===q.actor)));
  const flag=one('sampleDecision');
  flag.textContent=q.admitted?'학습 후보 · 정답과 근거 확인':q.actor==='C'?'학습 제외 · 확인 근거 부족':'학습 제외 · 오답';
  flag.className=q.admitted?'ok':'warn';
  put(one('exampleText'),node('p',notes[q.actor]));
  put(one('codepair'),...q.calls.map((turn,j)=>{
   const box=node('article'),head=node('div',null,'headRow');
   head.append(node('b',q.actor+'의 '+(j?'최종 코드':'초안')),node('span','입력 3의 배송비 '+turn.result,turn.result===s.expected?'ok':'warn'));
   box.append(head,node('pre',turn.code),node('p','비공개 검사 '+turn.passed+' / 187 통과','score'));return box;
  }));
 }
 for(const q of s.people){
  const b=node('button',q.actor);b.onclick=()=>choose(q);buttons.append(b)
 }
 choose(s.people[1]);
}

'use strict';
const one=id=>document.getElementById(id);
function node(tag,txt,cls){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n}
const put=(el,...objects)=>{el.replaceChildren(...objects)};
const nf=v=>v.toLocaleString('ko-KR');
function link(text,href,cls=''){const a=node('a',text,cls);a.href=href;return a}
function option(text,id){const op=node('option',text);op.value=id;return op}
const currentSection=()=>{
 let anchor='results';
 document.querySelectorAll('main section').forEach(s=>{if(s.getBoundingClientRect().top<130)anchor=s.id});
 const t=window.scrollY+window.innerHeight;
 if(t>=document.documentElement.scrollHeight-12)anchor='method';
 document.querySelectorAll('nav a').forEach(a=>{const active=a.hash==='#'+anchor;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
};
const source='https://github.com/gnuboard/g7/blob/c61b8405d2ba3d4aec415fac5a190df8d6ac6fad/';
const pretty=txt=>String(txt).trim().toLowerCase().normalize('NFC').replace(/\s+/g,'');
const fmtDate=v=>new Intl.DateTimeFormat('ko-KR',{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit',hour12:false,timeZone:'Asia/Seoul'}).format(v*1000);
let report,items=[],activeItem='',activeCard='',follow=true,live=false;
function place(id){const u=new URL(location.href);u.hash=id;history.replaceState(null,'',u);one(id)?.scrollIntoView({block:'start'})}
function deep(name,value){
 const u=new URL(location.href);
 if(value)u.searchParams.set(name,value);else u.searchParams.delete(name);
 try{history.replaceState(null,'',u)}catch(_){}
}
function loadDetails(heading,items,sortKey){
 const box=node('details');box.append(node('summary',heading+' · '+nf(items.length)+'개'));
 if(!items.length)box.append(node('p','이 기능군에 직접 분류한 경로가 없습니다.','note'));
 box.ontoggle=()=>{
  if(!box.open||box.dataset.loaded)return;
  box.dataset.loaded='1';
  for(const [id,method,path,title,src,lo] of items){
   const li=node('div',null,'route');
   li.append(node('small',id+'　'+title),link((method?method+'　':'')+path+' ↗',source+(src.startsWith('vendor/')?'vendor-bundle.json':src+'#L'+lo)));box.append(li);
  }
 };
 return box;
}
function card(v){
 const root=one('card');root.scrollTop=0;
 if(!v){put(root,node('p','다른 검색어나 분야로 다시 찾아보세요.','empty'));return}
 const dl=node('dl');
 for(const [title,txt] of [['사용자',v.actor],['목적',v.need],['인수 조건',v.accept],['예외',v.edge]])dl.append(node('dt',title),node('dd',txt));
 put(root,node('div',v.id+'　/　'+v.area,'id'),node('h3',v.title),dl);
 const lessons=report.lessons.filter(s=>s.sections.includes(v.id));
 root.append(node('h4','모델에 전달한 실습 '+lessons.length+'개'));
 for(const s of lessons){
  const box=node('details',null,'lesson');
  box.append(node('summary',s.name),node('p',s.statement),node('p',s.req,'contract'));
  const info=node('small',s.slug+'　·　'+s.scope+'　·　195개 입력','caption');box.append(info);
  const lines=node('div',null,'linkline');
  for(const [file,method,start] of s.refs)lines.append(link(method+' ↗',source+file+'#L'+start));
  if(lines.childElementCount)box.append(lines);
  const jump=node('button','네 명의 답안 점수 보기 ↑');jump.dataset.lesson=s.slug;
  jump.hidden=!items.some(row=>row.id===s.slug);jump.onclick=()=>showEvent(s.slug,true);
  box.append(node('br'),jump);root.append(box);
 }
 root.append(node('div',null,'spacer'));
 if(v.api)root.append(loadDetails('화면과 이동',v.views),loadDetails('HTTP 등록과 원본 위치',v.api));
 else root.append(node('p','화면 경로 '+v.viewCount+'개 · HTTP 등록 '+v.apiCount+'개','note'));
}
function selectFeature(id,byUser=false){
 activeCard=id;
 const options=[...one('matches').querySelectorAll('button')];let choice;
 for(const btn of options){
  const ok=btn.dataset.id===id;
  btn.setAttribute('aria-current',String(ok));
  if(ok)choice=btn;
 }
 if(choice){
  const row=choice.getBoundingClientRect(),area=one('matches').getBoundingClientRect();
  if(row.top<area.top||row.bottom>area.bottom)one('matches').scrollTop+=row.top-area.top-(area.height-row.height)/2;
 }
 card(report.features.find(v=>v.id===id));
 if(byUser)deep('part',id);
}
function find(prefer=activeCard){
 const q=pretty(one('query').value),family=one('areas').value;
 const rows=report.features.filter(v=>(!family||v.area===family)&&(!q||v.index.includes(q)));
 one('found').textContent='검색 결과 '+nf(rows.length)+'개';
 const buttons=rows.map(v=>{
  const b=node('button');b.append(node('span',v.id),v.title);b.dataset.id=v.id;
  b.onclick=()=>selectFeature(v.id,true);
  return b;
 });
 put(one('matches'),...buttons);
 selectFeature(rows.some(v=>v.id===prefer)?prefer:(rows[0]?.id||''));
}
function jumpToFeature(key){
 one('query').value='';one('areas').value='';find(key);deep('part',key);place('features');
}
function catalog(){
 for(const area of new Set(report.features.map(v=>v.area)))one('areas').append(option(area,area));
 for(const v of report.features){
  const related=report.lessons.filter(s=>s.sections.includes(v.id)).map(s=>s.name+' '+s.statement+' '+s.slug);
  v.index=pretty([v.id,v.title,v.area,v.actor,v.need,v.edge,v.accept,...related,...(v.api||[]).map(p=>p.slice(0,4).join(' ')),...(v.views||[]).map(p=>p.slice(0,4).join(' '))].join(' '));
 }
 one('query').oninput=()=>find();
 one('areas').onchange=()=>find();
 one('clear').onclick=()=>{one('query').value='';one('areas').value='';deep('part','');find('E06');one('query').focus()};
 find(new URL(location.href).searchParams.get('part')||'E06');
}
function actor(v){
 const box=node('article');
 const title=node('div',null,'headRow');
 title.append(node('b',v.actor,'badge b'+v.actor),node('span',v.kept?'학습 후보':v.solved?'통과 · 제외':v.finished?'오답':'미완료','between '+(v.kept?'ok':v.solved?'':'warn')));
 const grades=node('div',v.passDraft+' → '+v.passFinal,'steps');
 grades.append(node('small',' / 195'));
 const line=node('div',null,'track'),val=node('i');val.style.width=(100*v.passFinal/195)+'%';line.append(val);
 box.append(title,grades,line);
 if(v.against){
  box.append(node('p',v.against+'의 '+v.target+'번 초안 검산'),node('p','입력 '+v.test+'번 · '+(v.ran?(v.predicted?'예측 일치':'예측 불일치'):'실행 미완료')));
 }else box.append(node('p','동료 검산 미확인'));
 if(v.correction&&v.solved&&v.passDraft<195)box.append(node('p','오류 근거 확인 후 통과','ok'));
 else box.append(node('p','동료 글 '+v.read+'개 읽음'));
 if(v.excluded?.length)box.append(node('p',v.excluded.join(' · '),'whySkip'));
 return box;
}
function drawTeam(v){
 const host=one('team');
 if(!v){put(host,node('p',items.length?'이 조건을 만족하는 기록이 없습니다.':'네 명의 첫 채점이 끝나면 여기에 표시합니다.','empty'));return}
 const t=node('div',null,'teamtitle'),left=node('div'),right=node('div',null,'teamScore');
 left.append(node('h3',v.name));
 const origin=v.repair?report.lessons.find(s=>s.slug===v.repair.id):report.lessons.find(s=>s.slug===v.id);
 if(origin)left.append(node('p',origin.statement));
 if(v.repair){
  const ref=v.repair;
  left.append(node('p',ref.id+'번 '+ref.author+'의 '+(ref.draft?'초안':'최종 답안')+'이 새 입력 195개 중 '+ref.fails+'개에서 실패해 다시 풀었습니다.'));
 }
 const chips=node('div',null,'chips');
 for(const id of v.section){const a=link(id+' ↘','#features');a.onclick=e=>{e.preventDefault();jumpToFeature(id)};chips.append(a)}
 const pairing=v.repair?items.find(x=>x.id===v.repair.id):items.find(x=>x.repair?.id===v.id);
 if(pairing){
  const a=link((v.repair?'원래 실습 ':'오류 수정 ')+pairing.id+' ↔','#board');
  a.dataset.counterpart=pairing.id;a.onclick=e=>{e.preventDefault();showEvent(pairing.id,true)};chips.append(a);
 }
 left.append(chips);
 right.append(node('strong',v.correct+' / 4 통과'),node('b','학습 후보 '+v.kept+'건'));t.append(left,right);
 const q=node('div',null,'quad');q.append(...v.people.map(actor));
 const a=node('div',null,'timeRow');
 for(const value of ['초안 → 최종 검사 통과 수',v.seconds.toFixed(2)+'초',nf(v.tokens)+'토큰',v.peak?'MLX 최대 '+v.peak.toFixed(2)+' GiB':'재개 · 메모리 제외'])a.append(node('span',value));
 put(host,t,q,a);
 if(v.repair&&report.errors?.[v.id]){
  const row=report.errors[v.id];
  const zone=node('div',null,'failureView'),cases=node('div',null,'observation');
  zone.append(node('h4','오류를 재현한 공개 입력 '+row.case+'번'),node('p',row.explanation));
  for(const [name,val]of [['입력',row.x],['이전 제출 결과',row.prior],['기획과 원본을 대조한 값',row.expected]]){
   const entry=node('div');entry.append(node('b',name),node('code',JSON.stringify(val)));cases.append(entry);
  }
  zone.append(cases,node('small','이 설명은 채점 후에 작성했습니다. 네 명은 답을 내기 전에 입력만 볼 수 있었습니다.'));
  host.append(zone);
 }
 if(v.id==='100117'&&v.draft===0&&v.correct===4&&v.kept===0){
  host.append(node('p','상태를 담은 문자열 hidden도 자바스크립트에서는 참으로 평가됩니다. 네 명 모두 초안에서 이 조건을 놓쳤다가 명시적인 문자열 비교로 고쳤습니다. A·B·C는 검사 입력의 재고 경고까지 잘못 예측했고 D가 고른 입력에서는 오류가 드러나지 않았습니다. 네 최종 답안은 정답이지만 수정 근거를 입증한 기록은 없습니다.','whyAll'));
 }
}
function fillRows(desired=''){
 const filter=one('eventType').value;
 const list=items.filter(s=>({all:true,repair:!!s.repair,corrected:s.people.some(p=>p.solved&&p.passDraft<195),excluded:s.correct>s.kept,kept:s.kept>0})[filter]);
 const select=one('events'),rows=list.slice().reverse();
 const chosen=rows.find(v=>v.id===desired)||rows[0];
 const selected=chosen?.id||'';
 const opts=rows.map(v=>option(v.id+' · '+v.name+'　'+v.correct+'/4',v.id));
 if(!opts.length)opts.push(option('기록 없음',''));
 if(select.length!==opts.length||rows[0]?.id!==select.options[0]?.value||select.dataset.filter!==filter){
  put(select,...opts);select.dataset.filter=filter;
 }
 select.disabled=!chosen;
 select.value=selected;
 const i=rows.indexOf(chosen);
 one('prev').disabled=(!chosen||i===rows.length-1);
 one('next').disabled=(!chosen||!i);
 if(activeItem!==selected||!one('team').childElementCount)drawTeam(chosen);
 activeItem=selected;
 one('nItems').textContent=filter==='all'?nf(items.length)+'개 채점':nf(list.length)+' / '+nf(items.length)+'개';
}
function showEvent(id,move=false){
 follow=false;if(move)one('eventType').value='all';
 fillRows(id);deep('lesson',activeItem);
 if(move)place('board');
}
function controls(){
 one('eventType').onchange=()=>{follow=false;fillRows();deep('lesson',activeItem)};
 one('events').onchange=e=>showEvent(e.target.value);
 one('prev').onclick=()=>{const s=one('events');showEvent(s.options[s.selectedIndex+1].value)};
 one('next').onclick=()=>{const s=one('events');showEvent(s.options[s.selectedIndex-1].value)};
 window.addEventListener('scroll',currentSection,{passive:true});currentSection();
}


function pulse(s){
 const n=s.quantity.learn,nums=s.rows.filter(v=>!v.repair).length,r=s.rows.length-nums,m=s.quantity.repairs;
 const done=Object.values(s.compared).every(q=>q.completed===q.expected),now=s.current;
 const expected=Object.values(s.compared).reduce((t,y)=>t+y.expected,0);
 const total=Object.values(s.compared).reduce((t,y)=>t+y.completed,0);
 const t=one('summary');if(!t)return;
 const stats=[
  ['기능 실습',nf(nums)+' / '+n,'네 명이 함께 푼 문제'],
  ['오답 다시 풀기',nf(r)+(m?' / '+m:'건'),m?'새 입력에서 실패 재현':'첫 실습 뒤 선별'],
  ['추가 학습 완료',nf(s.trained)+'건','기존 1,000건과 별도'],
  ['학습 후보',nf(s.available)+'건','검증을 통과한 개인 기록']
 ];
 const cols=stats.map(([head,value,hint])=>{const el=node('div');el.append(node('span',head),node('b',value),node('small',hint));return el});
 put(t,...cols);
 const stale=Date.now()/1000-s.generated>240;
 const waiting=now.phase==='waiting';
 const title=done?'그누보드 432회 평가 완료':stale?'저장된 최근 진행 기록':waiting?'공용 GPU 사용 대기':total?'분리 평가 중':s.receipt?'가중치 재검증 완료':now.phase==='training'?'공통 LoRA 학습 중':nums===n&&r===m?'학습 후보 검사 중':nums===n?'오류 재현과 수정':'네 명이 실습 중입니다';
 one('job').textContent=title;
 one('dot').classList.toggle('pending',!done&&(stale||waiting));
 one('time').textContent=fmtDate(s.generated)+' KST 기록';
 one('time').dateTime=new Date(s.generated*1000).toISOString();
 const first=total?'평가 실행':s.confirmed&&s.seen===n+m?'LoRA 학습':r||m?'오류 수정 실습':'기능 실습';
 const [completed,to]=total?[total,expected]:s.confirmed&&s.seen===n+m?[s.trained,s.confirmed]:r||m?[r,m]:[nums,n];
 const ratio=Math.min(100,100*completed/Math.max(to,1));
 one('fill').style.width=ratio+'%';one('progressLabel').textContent=first+'　'+nf(completed)+' / '+nf(to)+'　·　'+ratio.toFixed(1)+'%';
 one('target').textContent='새로 학습한 토큰 '+nf(s.newTargets)+'개';
 if(s.separate && one('secondStatus')){
  const b=s.separate;
  one('secondStatus').hidden=false;
  one('secondStatus').textContent='후속 실험 별도 집계　·　실습 '+b.lessons+'/32　·　선별 '+b.confirmed+'건　·　학습 확인 '+b.added+'건　·　평가 '+b.exam+'/56'+(b.measured?'　·　재채점 완료':'');
 }
 one('digest').textContent='어댑터 '+s.stateHash+'　·　실험 계획 '+s.protocol;
}
function update(data){
 pulse(data);items=data.rows;
 const desired=new URL(location.href).searchParams.get('lesson');
 if(desired&&items.some(v=>v.id===desired)&&!activeItem){follow=false;activeItem='';fillRows(desired)}else fillRows(follow?'':activeItem);
 document.querySelectorAll('button[data-lesson]').forEach(v=>v.hidden=!items.some(row=>row.id===v.dataset.lesson));
}
async function readJSON(path){
 const r=await fetch(path,{cache:'no-store',credentials:'omit',redirect:'error'});
 if(!r.ok)throw Error('data unavailable');return await r.json();
}
async function refresh(){
 if(document.hidden)return;
 try{
  const d=await readJSON('gnuboard-status.json');
  if(d.protocol===report.snapshot.protocol){update(d);one('statusError').hidden=true}
 }catch(err){one('statusError').hidden=false}
}
function showAnchor(){
 if(!/^#[A-Za-z][A-Za-z0-9_-]*$/.test(location.hash))return;
 const target=one(location.hash.slice(1));
 if(!target)return;
 for(let n=target;n;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;
 target.scrollIntoView({block:'start'});
}
async function load(){
 try{
  report=window.G7_DATA||await readJSON('gnuboard.json');
  live=document.body.dataset.live==='1';
  controls();update(report.snapshot);catalog();shipping();
  for(const item of document.querySelectorAll('button[data-repair]'))item.onclick=()=>showEvent(item.dataset.repair,true);
  if(typeof displayResults==='function'&&report.results)displayResults(report.results);
  if(live){await refresh();setInterval(refresh,15000);document.addEventListener('visibilitychange',refresh)}
  window.addEventListener('hashchange',showAnchor);
  for(const a of document.querySelectorAll('.quick a[href^="#"]')){
   a.addEventListener('click',()=>{if(a.hash===location.hash)showAnchor()});
  }
  showAnchor();
  currentSection();
 }catch(e){
  one('board').prepend(node('p','연구 자료를 불러오지 못했습니다. 페이지를 새로 열어 주세요.','caution'));console.error(e);
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',load);else load();
