const $=id=>document.getElementById(id)
const names={castle:'성',dragon:'드래곤',mage:'마법사'}
const labels={gs:'가우시안',mesh:'SDF 메시',pbr:'PBR 메시',input:'입력'}
const verdicts={
 castle:'파란 지붕과 아치형 성문은 1단계부터 알아보기 쉽습니다. 뒤쪽으로 돌리면 탑의 간격과 창문 배열이 달라집니다. 뒷면은 원본에 없는 부분이라 추정한 모습입니다.',
 dragon:'1단계에서도 날개와 꼬리의 윤곽이 뚜렷합니다. 다만 SDF 메시의 뒤쪽에서 날개 끝 일부가 떨어져 있습니다. 4단계 MF의 날개 끝과 꼬리도 확대해서 비교해 보세요.',
 mage:'넓은 모자와 가방, 등불은 1단계에도 남았습니다. 4단계 두 모델에서 눈과 입의 경계가 더 또렷해졌지만, 얼굴 표정은 원본과 다릅니다. 작은 손가락과 손잡이는 메시에서 확인해 보세요.'
}
const sec=t=>t.toFixed(2)+'초',mb=n=>(n/1e6).toFixed(1)+' MB',num=n=>n.toLocaleString('ko-KR')
const keys=[...new Set(runs.map(r=>r.key))],title=k=>runs.find(r=>r.key===k).title
const avg=(k,col)=>{const arr=runs.filter(r=>r.key===k);return arr.reduce((s,r)=>s+r[col],0)/arr.length}
const row=(label,values)=>'<tr><th scope="row">'+label+'</th>'+values.map(v=>'<td>'+v+'</td>').join('')+'</tr>'
const stats=entries=>entries.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')
const pressed=(field,x)=>document.querySelectorAll('[data-'+field+']').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[field]===String(x))))
$('flow').innerHTML=stats([['전처리','prep'],['3D 생성','core'],['SPZ 저장','spz_write'],['PLY 저장','ply_write'],['SDF 메시','mesh']].map(([k,v])=>[k,sec(avg('1step',v))]))
$('averages').innerHTML=keys.map((k,i)=>row(title(k),[sec(avg(k,'sampling')),sec(avg(k,'decode')),'<b>'+sec(avg(k,'core'))+'</b>',sec(avg(k,'spz_ready')),sec(avg(k,'total')),[3.2,8.5,9,188][i]+'초'])).join('')
$('individual').innerHTML=runs.map(r=>row(names[r.case]+' · '+r.title,['prep','core','spz_write','ply_write','mesh','total'].map(k=>sec(r[k])))).join('')
$('topo').innerHTML=keys.map(k=>row(title(k),Object.keys(names).map(n=>{
 const r=runs.find(d=>d.case===n&&d.key===k)
 return r?r.dominant.toFixed(2)+'% · '+num(r.boundary)+'개':'—'
}))).join('')
$('materials').innerHTML=pbr.map(r=>row(names[r.case],[sec(r.pbr),num(r.faces),r.dominant.toFixed(2)+'%',mb(r.glb_bytes)])).join('')
$('pbrSection').hidden=!pbr.length
$('models').innerHTML=keys.map(k=>'<button data-k="'+k+'">'+title(k)+'</button>').join('')
let n='dragon',k='1step',f='gs',a=0,v=0,live=false,player,version=0,mod
const module=()=>mod??=import('./player.js')
const current=()=>runs.find(r=>r.key===k&&r.case===n)
const prefix=()=>k+'-'+n
const file=()=>f==='input'?'input/'+n+'.png':'files/'+prefix()+({gs:'.spz',mesh:'.glb.gz',pbr:'-pbr.glb.gz'}[f])
const poster=()=>f==='input'?file():'shots/'+prefix()+'-'+({gs:'gs',mesh:'mesh',pbr:'pbr-mesh'}[f])+'-'+a+'.jpg'
function gallery(){
 $('subject').textContent=names[n]+' · 단계별 비교'
 $('verdict').textContent=verdicts[n]
 $('original').href='../../dust/inputs/'+n+'.png'
 $('gallery').innerHTML=runs.filter(r=>r.case===n).map(r=>'<button data-key="'+r.key+'" aria-pressed="'+(r.key===k)+'"><img src="shots/'+r.key+'-'+n+'-gs-'+v+'.jpg" loading="lazy" alt="'+names[n]+' '+r.title+' '+v+'도"><span>'+r.title+'<strong>'+sec(r.core)+'</strong></span></button>').join('')
 pressed('v',v)
}
function still(){
 $('poster').src=poster()
 $('poster').alt=names[n]+' '+title(k)+' '+labels[f]+' '+a+'도'
 $('stamp').textContent=names[n]+' · '+(f==='input'?'518 × 518':title(k)+' · '+labels[f])
 $('poster').hidden=false
 $('canvas').hidden=true
 $('stage').classList.remove('live')
 $('flat').hidden=$('hint').hidden=true
 $('enter').hidden=f==='input'
}
async function update(){
 const seq=++version
 if(!current()) k='1step'
 const r=current(),mat=pbr.find(x=>x.case===n),geom=f==='pbr'?mat:r
 document.querySelector('[data-f=pbr]').hidden=k!=='1step'||!mat
 $('selected').textContent=names[n]+' · '+r.title
 for(const [s,x]of Object.entries({k,n,f,a}))pressed(s,x)
 $('angles').hidden=f==='input'
 document.querySelectorAll('[data-a]').forEach(b=>b.disabled=f==='input')
 $('stats').innerHTML=stats([['전처리',sec(r.prep)],['3D 생성',sec(r.core)],[f==='pbr'?'PBR 변환':'SDF 변환',sec(f==='pbr'?mat.pbr:r.mesh)],['삼각형',num(geom.faces)]])
 const size=f==='input'?'':mb(f==='gs'?r.spz_bytes:geom.gz_bytes)
 $('description').textContent=({gs:'시점에 따라 색이 달라지는 가우시안입니다. 삼각형 수와 변환 시간은 같은 결과에서 만든 SDF 메시 기준입니다.',mesh:'가우시안 색상을 입힌 SDF 메시입니다. GLB 원본 '+mb(geom.glb_bytes)+'를 무손실 압축해 전송합니다.',input:'배경 제거와 크기 조정을 마친 실제 모델 입력입니다. 원본 사진은 아래 비교 영역에서 볼 수 있습니다.',pbr:'실험용 재질 메시입니다. 뷰어에서는 정점 색상을 표시합니다. GLB 원본 '+mb(geom.glb_bytes)+'를 압축해 전송합니다.'})[f]
 $('download').textContent=(f==='input'?'입력 PNG':f==='gs'?'SPZ':f==='mesh'?'SDF GLB':'PBR GLB')+' 내려받기 ↓'
 $('status').textContent=size?'전송 크기 '+size:'배경이 투명한 PNG'
 gallery()
 const url=file()
 still()
 $('enter').textContent='3D로 돌려보기 ↗'
 if(!live||f==='input')return
 $('enter').textContent='불러오는 중…'
 try{
  const lib=await module()
  if(seq!==version)return
  if(!player){player=lib.createViewer($('canvas'));player.center(a)}
  await player.load(url)
  if(seq!==version)return
  $('canvas').hidden=false;$('poster').hidden=true
  $('stage').classList.add('live')
  $('flat').hidden=$('hint').hidden=false
 }catch(e){
  if(seq!==version)return
  live=false;still()
  $('enter').textContent='3D 다시 열기'
  $('status').textContent='3D를 열지 못했습니다. WebGL 2 지원과 연결 상태를 확인해 주세요.'
  console.error(e)
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 const d=b.dataset
 if(d.n){n=d.n}
 else if(d.k){k=d.k;if(f==='pbr'&&k!=='1step')f='mesh'}
 else if(d.f){f=d.f;if(f==='input')live=false}
 else if(d.a){a=Number(d.a);pressed('a',a);player?.center(a);if(!live)still();return}
 else if(d.v){v=Number(d.v);gallery();return}
 else if(d.key){k=d.key;f='gs';a=v;player?.center(a);$('viewer').scrollIntoView()}
 else if(b.id==='enter'){live=true}
 else if(b.id==='flat'){live=false}
 else return
 update()
})
$('download').addEventListener('click',async()=>{
 const url=file(),btn=$('download')
 const a=document.createElement('a')
 a.download=url.split('/').pop().replace(/\.gz$/,'')
 btn.disabled=true
 try{
  if(url.endsWith('.gz')){
   $('status').textContent='원본 GLB를 준비하고 있습니다…'
   const lib=await module(),data=await lib.readFile(url)
   if(new DataView(data).getUint32(0,true)!==0x46546c67)throw Error('GLB')
   a.href=URL.createObjectURL(new Blob([data],{type:'model/gltf-binary'}))
   setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  }else a.href=url
  a.click();$('status').textContent='다운로드 요청 · '+a.download
 }catch{$('status').textContent='다운로드에 실패했습니다. 다시 시도해 주세요.'}
 finally{btn.disabled=false}
})
update()
