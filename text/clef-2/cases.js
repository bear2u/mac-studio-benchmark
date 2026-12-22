'use strict';
const $ = id => document.getElementById(id);
const groups = ['도구 선택','청구서 판단','포스터 판별','동시 질문'];
const labels = {calendar:'일정 조회',mail:'메일 검색',weather:'날씨 조회',compute:'계산',animate:'영상 생성',edit:'영상 편집',reply:'직접 답변'};
const pct = x => (100*x).toFixed(2)+'%';
function add(parent, tag, text, cls) {
  const el = document.createElement(tag);
  el.textContent = text;
  if (cls) el.className = cls;
  parent.append(el);
  return el;
}
function describe(r) {
  const s = r.request.state;
  if (r.image) return '포스터 '+r.name.slice(-1);
  if (typeof s==='string') return s;
  return s.invoice+' · $'+s.total_usd.toLocaleString('en-US')+' · '+s.status;
}
function showAnswer(parent,r,key) {
  const a = r.result.answers[key];
  const q = r.request.questions[key];
  const section = add(parent,'div','','question');
  add(section,'strong',q.instructions);
  let options,meta;
  if (a.type==='noul') {
    options = [['예',a.noul],['아니요',1-a.noul]];
    meta = '참일 확률 '+pct(a.noul);
  } else {
    options = Object.entries(a.probabilities).map(([id,p])=>[labels[id] || q.criteria[id],p]);
    meta = (a.type==='score' ? '기대 점수 '+a.score.toFixed(3)+' / 3 · ' : '')+'신뢰도 '+pct(a.confidence);
  }
  const correct = r.expected[key]===r.predicted[key];
  add(section,'p',(correct?'정답':'오답')+' · '+meta,'note');
  const peak = Math.max(...options.map(x=>x[1]));
  if (a.type!=='score') options.sort((a,b)=>b[1]-a[1]);
  for (const [label,p] of options) {
    const row = add(section,'div','',p===peak?'win':'');
    const pair = add(row,'div','','pair');
    add(pair,'span',label);
    add(pair,'span',pct(p));
    const rail = add(row,'div','','rail');
    add(rail,'i','').style.width = pct(p);
  }
}
async function init() {
  const [first,last] = await Promise.all([1,2].map(async i=>{
    const resp=await fetch('run-'+i+'.json');
    if (!resp.ok) throw Error(resp.status);
    return (await resp.json()).records;
  }));
  const select = $('request');
  const result = $('result');
  const buttons = $('groups');
  const prev = $('prev'), next = $('next');
  let list;
  function render() {
    const r = list[select.selectedIndex];
    const before = first.find(x=>x.name===r.name);
    result.replaceChildren();
    const prompt = add(result,'div','','prompt');
    add(prompt,'h3',describe(r));
    if (r.image) {
      const img = add(prompt,'img','');
      img.src = r.image;
      img.alt = r.request.questions.subject.criteria[r.expected.subject];
      img.width = 144;
      img.height = 256;
    }
    add(prompt,'p','1차 '+before.ms.toFixed(2)+'ms · 2차 '+r.ms.toFixed(2)+'ms','note');
    add(prompt,'p','입력 '+r.result.usage.input_tokens+'토큰 · '+r.hits+'/'+Object.keys(r.expected).length+'문항 정답','note');
    const answers = add(result,'div','');
    for (const key in r.request.questions) showAnswer(answers,r,key);
  }
  function choose(group, index=0) {
    list = last.filter(r=>r.group===group);
    [...buttons.children].forEach((btn,i)=>btn.setAttribute('aria-pressed',String(groups[i]===group)));
    select.replaceChildren(...list.map((r,i)=>new Option((i+1)+' / '+list.length+'  ·  '+describe(r),r.name)));
    select.selectedIndex = index;
    select.disabled = false;
    prev.hidden = next.hidden = list.length===1;
    prev.disabled = next.disabled = false;
    render();
  }
  for (const name of groups) {
    const btn = add(buttons,'button',name==='동시 질문'?'장애 대응':name);
    btn.onclick = ()=>choose(name);
  }
  select.onchange = render;
  function move(n) {
    select.selectedIndex=(select.selectedIndex+n+list.length)%list.length;
    render();
  }
  prev.onclick = ()=>move(-1);
  next.onclick = ()=>move(1);
  $('example').onclick = e => {
    e.preventDefault();
    choose(groups[2],2);
    select.focus({preventScroll:true});
    $('groups').scrollIntoView({block:'start'});
  };
  if (new URLSearchParams(location.search).get('case')==='image3') choose(groups[2],2);
  else choose(groups[0],5);
}
init().catch(()=>{
  $('result').textContent='요청을 불러오지 못했습니다. 아래 결과 JSON에서 세부 기록을 확인할 수 있습니다.';
});
