const metrics=[
  ['평균 생성 속도 · 토큰/초',[49.33,44.01,9.66],'추론과 응답 형식 토큰을 포함한 디코딩 속도입니다. 막대가 길수록 빠릅니다.'],
  ['평균 본문 속도 · 글자/초',[60.61,43.01,11.13],'사용자가 읽는 본문 글자 수를 경과 시간으로 나눴습니다. 막대가 길수록 빠릅니다.'],
  ['평균 소요 시간 · 초',[7.97,8.84,39.91],'출력 한도 384토큰에 도달할 때까지 걸린 시간입니다. 막대가 짧을수록 빠릅니다.']
];
function bind(id,update){
  const buttons=document.querySelectorAll('#'+id+' button');
  buttons.forEach((b,i)=>b.addEventListener('click',()=>{
    buttons.forEach((x,j)=>x.setAttribute('aria-pressed',String(i===j)));
    update(i);
  }));
}
bind('metrics',i=>{
  const [heading,values,help]=metrics[i];
  document.querySelector('#chartTitle').textContent=heading;
  document.querySelector('#explain').textContent=help;
  document.querySelectorAll('.bar').forEach((bar,j)=>{
    bar.querySelector('i').style.width=values[j]/Math.max(...values)*100+'%';
    bar.querySelector('strong').textContent=values[j].toFixed(2);
  });
});
bind('editions',i=>document.querySelectorAll('.reading').forEach((el,j)=>el.hidden=j!==i));
const links=[...document.querySelectorAll('nav a')];
function mark(){
  let active=links[0];
  for(const a of links)if(document.querySelector(a.hash).getBoundingClientRect().top<110)active=a;
  links.forEach(a=>a.classList.toggle('active',a===active));
}
addEventListener('scroll',mark,{passive:true});
mark();
