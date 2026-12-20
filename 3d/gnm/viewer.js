import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
async function start(){
const el=id=>document.getElementById(id);
const response=await fetch('geometry.bin');
if(!response.ok)throw Error(response.status);
const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
const files={};
let offset=0;
for(const [key,length] of Object.entries({"driver": 10692600, "transfer": 10692600, "portrait": 213852, "neutral": 213852, "faces": 211944, "colors": 53463, "visible": 135152})){
 files[key]=bytes.slice(offset,offset+length);
 offset+=length;
 if(key==='driver'||key==='transfer'){
  const xyz=new Int16Array(files[key]);
  const stride=17821*3;
  for(let i=stride;i<xyz.length;i++)xyz[i]+=xyz[i-stride];
 }
}
const read=(key,C)=>new C(files[key]);
const levels={"jaw_drop": [0.00046, 0.00046, 0.00045, 0.00041, 0.0004, 0.00042, 0.00042, 0.00042, 0.00044, 0.00047, 0.00052, 0.00061, 0.00072, 0.00144, 0.03975, 0.27519, 0.39502, 0.45155, 0.45843, 0.43616, 0.39601, 0.33165, 0.25095, 0.16392, 0.09838, 0.056, 0.02997, 0.02201, 0.02144, 0.03729, 0.12845, 0.30291, 0.4166, 0.46811, 0.50929, 0.53868, 0.51278, 0.52802, 0.54071, 0.51727, 0.52935, 0.54761, 0.57058, 0.60043, 0.60794, 0.61865, 0.6202, 0.64299, 0.63351, 0.54281, 0.28135, 0.11937, 0.03568, 0.01446, 0.00862, 0.00589, 0.00469, 0.00444, 0.00495, 0.00546, 0.00563, 0.00596, 0.00627, 0.00669, 0.00887, 0.01808, 0.04125, 0.05453, 0.05024, 0.04521, 0.03865, 0.03069, 0.03374, 0.04086, 0.04575, 0.04614, 0.04344, 0.0395, 0.03689, 0.03256, 0.02497, 0.01964, 0.01408, 0.01014, 0.00855, 0.00416, 0.00105, 0.00047, 0.0003, 0.00028, 0.00026, 0.00027, 0.00025, 0.00024, 0.00025, 0.00025, 0.00025, 0.00026, 0.00026, 0.00029], "eyes_closed_l": [0.0, 0.0, 0.0, 0.327, 0.37014, 0.15732, 0.04492, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.07441, 0.12146, 0.13637, 0.15045, 0.12629, 0.09724, 0.06716, 0.05239, 0.04518, 0.05268, 0.04476, 0.0454, 0.03712, 0.06846, 0.05563, 0.05549, 0.08571, 0.11984, 0.09537, 0.09964, 0.09052, 0.0876, 0.06022, 0.07538, 0.07293, 0.08533, 0.07827, 0.09493, 0.09573, 0.09999, 0.08417, 0.08591, 0.08268, 0.06219, 0.09049, 0.43509, 0.31236, 0.20596, 0.07613, 0.06219, 0.03665, 0.03894, 0.03971, 0.03005, 0.02163, 0.02232, 0.01846, 0.01371, 0.01083, 0.00943], "eyes_closed_r": [0.0, 0.0, 0.0, 0.38281, 0.4106, 0.12299, 0.00649, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.05968, 0.11868, 0.16906, 0.18244, 0.15945, 0.0978, 0.07481, 0.06148, 0.04803, 0.05786, 0.05397, 0.05678, 0.04398, 0.07153, 0.05604, 0.05346, 0.09163, 0.1202, 0.11927, 0.1319, 0.11693, 0.10902, 0.07217, 0.09349, 0.07268, 0.08687, 0.0643, 0.08038, 0.09147, 0.10333, 0.07659, 0.08726, 0.07616, 0.06273, 0.09684, 0.48971, 0.35301, 0.22201, 0.06769, 0.06337, 0.03277, 0.04093, 0.04096, 0.01562, 0.02713, 0.02199, 0.01682, 0.01157, 0.01332, 0.01441], "lip_corner_puller_l": [0.28719, 0.28516, 0.28695, 0.30768, 0.30982, 0.29564, 0.29697, 0.30135, 0.29318, 0.30208, 0.28852, 0.27457, 0.27119, 0.27132, 0.24002, 0.11883, 0.07676, 0.08643, 0.11697, 0.14265, 0.17666, 0.20711, 0.21582, 0.23538, 0.24975, 0.26791, 0.28181, 0.29352, 0.29986, 0.25782, 0.08553, 0.04227, 0.04443, 0.04991, 0.05099, 0.07151, 0.10813, 0.11506, 0.12431, 0.14283, 0.22562, 0.24593, 0.25148, 0.26451, 0.28741, 0.28958, 0.28611, 0.30657, 0.31017, 0.29517, 0.37982, 0.37086, 0.35987, 0.35356, 0.35196, 0.34787, 0.34351, 0.34764, 0.35773, 0.36108, 0.35103, 0.34792, 0.35162, 0.35268, 0.34494, 0.31871, 0.31321, 0.31805, 0.30377, 0.30643, 0.31533, 0.32842, 0.33443, 0.33919, 0.33251, 0.345, 0.36038, 0.36275, 0.37015, 0.3667, 0.35746, 0.35347, 0.35242, 0.35076, 0.34233, 0.27583, 0.22094, 0.24011, 0.29224, 0.30072, 0.30927, 0.30948, 0.31319, 0.32393, 0.32008, 0.31585, 0.31427, 0.32145, 0.31823, 0.3131], "inner_brow_raiser_l": [0.00012, 8e-05, 7e-05, 0.0021, 0.00374, 0.00044, 0.00022, 0.00014, 0.00011, 8e-05, 8e-05, 7e-05, 5e-05, 3e-05, 0.01195, 0.54358, 0.73955, 0.79838, 0.76468, 0.77295, 0.76857, 0.75625, 0.68868, 0.5738, 0.44502, 0.3, 0.21019, 0.17957, 0.13817, 0.10018, 0.16458, 0.25588, 0.33577, 0.31605, 0.33136, 0.38628, 0.44465, 0.45484, 0.41446, 0.36416, 0.3361, 0.37246, 0.37362, 0.37897, 0.3678, 0.45913, 0.43779, 0.42599, 0.46007, 0.44705, 0.12327, 0.03972, 0.04025, 0.04038, 0.02618, 0.0154, 0.00883, 0.00895, 0.01056, 0.0101, 0.00838, 0.01053, 0.00883, 0.00958, 0.01063, 0.01103, 0.01607, 0.0199, 0.00917, 0.00665, 0.00642, 0.00496, 0.00731, 0.00928, 0.00624, 0.00724, 0.01194, 0.01614, 0.02126, 0.01995, 0.01281, 0.01655, 0.0128, 0.00683, 0.00561, 0.01749, 0.01584, 0.01145, 0.00847, 0.00774, 0.00552, 0.00367, 0.0023, 0.00127, 0.00194, 0.0021, 0.00153, 0.00112, 0.00133, 0.00135]};
document.querySelector('section').hidden=false;
const sets={transfer:read('transfer',Int16Array),driver:read('driver',Int16Array),portrait:read('portrait',Float32Array),neutral:read('neutral',Float32Array)};
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));el('stage').prepend(renderer.domElement);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(28,1,.001,10),controls=new OrbitControls(cam,renderer.domElement);
controls.enableDamping=false;controls.enablePan=false;controls.minDistance=.26;controls.maxDistance=1.29;
function reset(){cam.position.set(0,0,.78);controls.target.set(0,0,0);controls.update()}reset();
const count=17821*3, xyz=new Float32Array(count),geom=new T.BufferGeometry(),pos=new T.BufferAttribute(xyz,3);
geom.setAttribute('position',pos.setUsage(T.DynamicDrawUsage));
const visible=read('visible',Uint32Array),faces=read('faces',Uint16Array),index=new Uint16Array(visible.length*3);
visible.forEach((q,j)=>index.set(faces.subarray(3*q,3*q+3),3*j))
geom.setIndex(new T.BufferAttribute(index,1));
const colors=read('colors',Uint8Array);geom.setAttribute('color',new T.BufferAttribute(colors,3,true))
const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.055,roughness:.62,side:T.DoubleSide});
const mesh=new T.Mesh(geom,mat);mesh.frustumCulled=false;scene.add(mesh);
scene.add(new T.HemisphereLight(0xeaf4ff,0xb98c86,.83))
function light(c,i,x,y,z){let d=new T.DirectionalLight(c,i);d.position.set(x,y,z);scene.add(d)}
light(0xffefd9,2.22,-3,4,3);light(0xb1deff,.66,3,0,2);light(0x64edd3,2.8,3,3,-3);light(0xf8cbbb,1.2,-3,2,-4);
const values=[['jaw_drop','입 벌림'],['eyes_closed_l','왼쪽 눈 감김'],['eyes_closed_r','오른쪽 눈 감김'],['lip_corner_puller_l','왼쪽 입꼬리'],['inner_brow_raiser_l','눈썹 올림']];
el('bars').innerHTML=values.map(([k,l])=>'<div><span>'+l+'</span><b><i id="'+k+'"></i></b><output id="v'+k+'"></output></div>').join('')
let mode='transfer',last=-1,idx=0,playing=false,clock=0;
const player=el('src');
function draw(i,force=false){
 i=Math.max(0,Math.min(99,i));idx=i;
 if(!force&&last===i)return;last=i;
 const v=sets[mode],motion=v.length>count,base=motion?i*count:0,m=motion?1/65535:1;
 for(let j=0;j<count;j++)xyz[j]=v[base+j]*m;
 mesh.position.y=mode==='neutral'?-.24:.027;pos.needsUpdate=true;geom.computeVertexNormals();
 el('range').value=i;el('title').textContent=({transfer:'사진에 영상 표정 적용',driver:'영상에서 추출한 얼굴',portrait:'사진에서 추출한 얼굴',neutral:'사진 인물의 중립 표정'})[mode]
 el('counter').textContent=String(i+1).padStart(3,'0')+'  /  100';
 for(const [k] of values){const v=levels[k][i];el(k).style.width=100*v+'%';el('v'+k).textContent=v.toFixed(2)}
 renderer.render(scene,cam)
}
function size(){let w=el('stage').clientWidth,h=el('stage').clientHeight;cam.aspect=w/h;cam.updateProjectionMatrix();renderer.setSize(w,h);draw(idx,true)}
new ResizeObserver(size).observe(el('stage'));controls.addEventListener('change',()=>renderer.render(scene,cam))
function pause(){playing=false;player.pause();el('play').textContent='재생'}
async function play(){if(idx===99)player.currentTime=0;await player.play();playing=true;el('play').textContent='정지'}
function loop(){if(playing)draw(Math.floor(player.currentTime*10));requestAnimationFrame(loop)}
function choose(m){mode=m;document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===m));draw(idx,true)}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>choose(b.dataset.mode));
el('home').onclick=reset;el('wire').onclick=()=>{mat.wireframe=!mat.wireframe;el('wire').classList.toggle('active',mat.wireframe);draw(idx,true)}
el('play').onclick=()=>playing?pause():play()
el('range').oninput=e=>{pause();player.currentTime=+e.target.value/10;draw(+e.target.value)};
size();choose('transfer');loop();el('loading').hidden=true;
}
start().catch(()=>{
 document.querySelector('section').hidden=true;
 document.getElementById('loading').innerHTML='3D 뷰어를 열 수 없습니다. WebGL 2를 지원하는 최신 브라우저로 다시 시도하거나 <a href="./#demo">비교 영상</a>을 보세요.';
});
