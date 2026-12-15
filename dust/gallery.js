const $ = sel => document.querySelector(sel);
const titles = {castle:'푸른 지붕의 성',mage:'랜턴을 든 마녀',dragon:'에메랄드 드래곤'};
const focusText = {castle:'네 모서리 탑과 중앙 성채의 높이, 성문과 계단의 연결을 살펴봤습니다.',mage:'모자와 얼굴의 위치, 손가락과 랜턴 손잡이, 가방과 옷의 겹침을 살펴봤습니다.',dragon:'네 다리와 목의 연결, 날개막의 면적, 꼬리의 곡선을 살펴봤습니다.'};
const labels = {text:'Text-to-3D',image:'Image-to-3D'};
let size = 'mlx-9b', angle = 'a';
const dialog = $('dialog');
const num = n=>n.toLocaleString('ko-KR');
function draw(){
  document.querySelectorAll('#sizes button').forEach(b=>b.setAttribute('aria-pressed', b.dataset.value===size));
  document.querySelectorAll('#views button').forEach(b=>b.setAttribute('aria-pressed', b.dataset.value===angle));
  $('#intro').textContent=report.intro[size];
  $('#explain').textContent=size==='mlx-9b'?'여섯 입력을 한 배치로 처리했습니다. 생성 시간은 배치 시작부터 해당 코드가 완성될 때까지입니다.':size==='2b'?'성 한 가지에 한해 원본 ComfyUI 엔진으로 두 입력을 각각 검증했습니다.':'여섯 입력을 한 번에 하나씩 순서대로 실행했습니다.';
  $('#metrics').replaceChildren();
  $('#gallery').replaceChildren();
  $('#jump').replaceChildren();
  for (const [id,title] of Object.entries(titles)){
    if (!report.runs[size+'-'+id+'-text'])continue;
    const sec=document.createElement('section');
    sec.id=id;
    const jump=document.createElement("a");jump.href="#"+id;jump.textContent=title;$("#jump").append(jump);
    sec.innerHTML='<h2>'+title+'</h2><div class="grid"></div>';
    const grid=sec.querySelector('.grid');
    const ref='inputs/'+id+'.png';
    grid.innerHTML=`<figure class="ref"><button class="frame" data-ref="${ref}" aria-label="${title} 기준 이미지 크게 보기"><img src="${ref}" alt="${title} 기준 이미지"><span>확대</span></button><figcaption><h3>기준 이미지</h3><small>Image-to-3D 입력 1장</small><p>${focusText[id]}</p></figcaption></figure>`;
    for(const [mode,label] of Object.entries(labels)){
      const key=[size,id,mode].join('-'), r=report.runs[key];
      const glb='results/'+key+'.glb', poster='renders/'+key+'-'+angle+'.webp';
      const frame=r.status==='OK'?`<button class="frame" data-model="${key}" aria-label="${title} ${label} 3D로 보기"><img alt="${title} ${label} 렌더" src="${poster}"><span>3D로 보기 ↗</span></button>`:'<div class="frame">GLB 변환 실패</div>';
      grid.insertAdjacentHTML('beforeend',`<figure>${frame}<figcaption><h3>${label}</h3><small>${r.status==='OK'?'삼각형 '+num(r.triangles)+'개 · 재질 '+r.details.scene_materials+'개':r.status}</small><p>${r.review}</p><div class="links">${r.status==='OK'?'<a href="'+glb+'" download>GLB ↓</a>':''}<a href="results/${key}.py.txt">코드</a><a href="results/${key}.json">기록</a></div></figcaption></figure>`);
      $('#metrics').insertAdjacentHTML('beforeend',`<tr><td>${title} · ${mode==='text'?'텍스트':'이미지'}</td><td>${r.latency_s.toFixed(1)}초</td><td>${r.execute_s.toFixed(2)}초</td><td>${num(r.output_tokens)}</td><td>${num(r.triangles||0)}</td><td>${r.details.scene_materials||'–'}</td><td>${num(Math.round((r.glb_bytes||0)/1024))} KiB</td></tr>`);
    }
    const fold=document.createElement('details');
    fold.innerHTML='<summary>Text-to-3D 입력 프롬프트</summary><p lang="en"></p>';
    fold.querySelector('p').textContent=report.prompts[id];
    sec.append(fold);
    $('#gallery').append(sec);
  }
}
function sync(){
  const q=new URLSearchParams(location.search);
  size=['mlx-9b','mlx-2b','2b'].includes(q.get('run'))?q.get('run'):'mlx-9b';
  angle=['a','b','c','d'].includes(q.get('view'))?q.get('view'):'a';
  draw();
}
document.querySelectorAll('button[data-value]').forEach(b=>b.onclick=()=>{
  if(b.closest('#sizes'))size=b.dataset.value;else angle=b.dataset.value;
  history.replaceState(null,'','?run='+size+'&view='+angle);
  draw();
});
$('#close').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>$('#stage').replaceChildren());
$('#gallery').onclick=async e=>{
  const b=e.target.closest('.frame');if(!b)return;
  const key=b.dataset.model, ref=b.dataset.ref;
  $('#title').textContent=b.getAttribute('aria-label');
  $('#file').href=ref||'results/'+key+'.glb';
  $('#hint').textContent=ref?'원본 입력 이미지':'드래그로 회전 · 휠이나 두 손가락으로 확대';
  dialog.showModal();
  if(ref){$('#stage').append(b.querySelector('img').cloneNode());return}
  const viewer=document.createElement('model-viewer');
  viewer.setAttribute('poster',b.querySelector('img').src);
  viewer.setAttribute('src',$('#file').href);
  viewer.setAttribute('alt',$('#title').textContent);
  viewer.setAttribute('camera-controls','');
  viewer.setAttribute('camera-orbit',({a:'25deg 73deg',b:'-90deg 82deg',c:'165deg 65deg',d:'0deg 87deg'})[angle]+' auto');
  viewer.setAttribute('shadow-intensity','0.5');
  viewer.setAttribute('interaction-prompt','none');
  const fail=()=>{$('#hint').textContent='3D 표시를 지원하지 않는 환경입니다. GLB를 내려받아 확인하세요.'};
  viewer.addEventListener('error',fail);
  $('#stage').append(viewer);
  await import('./model-viewer.min.js').catch(fail);
};
sync();
