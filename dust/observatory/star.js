const $=selector=>document.querySelector(selector);
const names={dust:'Dust 9B 원본',repair:'1차 · 연결 수정',detail:'2차 · 세부 묘사',final:'Codex 최종본',night:'야간 배색'};
const notes={
 dust:'발톱 두 쌍과 초승달이 떠 있습니다. 옆에서 보면 목이 머리 위로 솟아 있습니다.',
 repair:'네 발에 발톱을 세 개씩 붙였습니다. 중앙 탑과 돔이 만나는 높이를 조정하고 초승달을 고정했습니다.',
 detail:'거북 얼굴과 등판을 다시 설계했습니다. 새로 넣은 랜턴이 등껍질에 묻힌 상태입니다.',
 final:'랜턴을 바깥으로 옮기고 볼 무늬와 입선을 조정했습니다. 달 끝에는 작은 별을 달았습니다.',
 night:'최종본의 17개 색상만 바꿨습니다. 재추론 없이 같은 형상을 유지했습니다.'
};
const orbits={a:'38deg 74deg',b:'-90deg 83deg',c:'149deg 63deg',d:'0deg 87deg'};
const params=new URLSearchParams(location.search);
let step=Object.keys(names).slice(1).includes(params.get('step')) ? params.get('step'):'final';
let angle=Object.keys(orbits).includes(params.get('angle')) ? params.get('angle'):'a';
const fmt=x=>x.toLocaleString('ko-KR');
function draw(update){
 document.querySelectorAll('[data-step]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.step===step));
 document.querySelectorAll('[data-angle]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.angle===angle));
 $('#pair').innerHTML=['dust',step].map(k=>{
   const t=metrics[k];
   return `<figure><button class="frame" data-model="${k}" aria-label="${names[k]} 회전 뷰어"><img src="${k}-${angle}.webp" alt="${names[k]} Blender 렌더"><span>3D로 보기 ↗</span></button><figcaption><h3>${names[k]}</h3><small>삼각형 ${fmt(t.triangles)}개 · ${t.clusters}그룹</small><p>${notes[k]}</p><div class="links"><a href="${k}.glb" download>GLB ↓</a><a href="${k}.py.txt">코드</a><a href="${k}-${angle}.webp">확대</a></div></figcaption></figure>`;
 }).join('');
 if(update)history.replaceState(null,'','?step='+step+'&angle='+angle);
}
$('#controls').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.step)step=b.dataset.step;else angle=b.dataset.angle;
 draw(true);
});
$('#metrics').innerHTML=Object.entries(names).map(([k,title])=>{
 const t=metrics[k];
 return `<tr><td><a href="${k}.audit.json">${title}</a></td><td>${t.clusters}</td><td>${t.objects}</td><td>${fmt(t.triangles)}</td><td>${t.materials}</td><td>${fmt(+(t.glb_bytes/1024).toFixed(1))} KiB</td><td>${t.execute_s.toFixed(2)}초</td></tr>`;
}).join('');
const modal=$('dialog');
$('#close').onclick=()=>modal.close();
modal.onclose=()=>$('#stage').replaceChildren();
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-model],[data-palette]');if(!b)return;
 const key=b.dataset.model||b.dataset.palette, view=b.dataset.palette?'a':angle;
 $('#title').textContent=names[key];
 $('#file').href=key+'.glb';
 $('#hint').textContent='드래그로 회전 · 휠이나 두 손가락으로 확대';
 const v=document.createElement('model-viewer');
 for(const [a,value] of Object.entries({src:key+'.glb',poster:key+'-'+view+'.webp',alt:names[key],'camera-controls':'','camera-orbit':orbits[view]+' auto','shadow-intensity':'.6','interaction-prompt':'none'}))v.setAttribute(a,value);
 const fail=()=>{$('#hint').textContent='3D 표시가 어려운 환경입니다. GLB를 내려받아 확인하세요.'};
 v.addEventListener('error',fail);$('#stage').append(v);modal.showModal();
 await import('../model-viewer.min.js').catch(fail);
});
draw(false);
