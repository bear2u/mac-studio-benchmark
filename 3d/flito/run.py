from pathlib import Path
import os,sys,random,time,json,shutil,types
base=Path(__file__).resolve().parent
os.chdir(base/'src')
sys.path.insert(0,str(base/'src/demos/flito'))
import fastapi_flito_demo as demo
import mlx.core as mx
import torch, numpy as np
from PIL import Image
from time import perf_counter as clock
from importlib.metadata import version
out=base/'results'
out.mkdir(exist_ok=True)
demo.ASSETS_DIR=str(out/'raw')
demo.RESULTS_DIR=str(out/'tokens')
demo.rembg_device="cpu"
demo.rembg_threads=12
cases=['castle','dragon','mage']
def save(p,obj):
 p.write_text(json.dumps(obj,indent=2,default=str))
def prep():
 print('init rembg',flush=True)
 t=clock()
 demo.get_rembg_session()
 print('init',clock()-t)
 for n in ['warm']+cases:
  src=base/'inputs'/((n if n!='warm' else 'dragon')+'.png')
  t=clock()
  img=Image.open(src).convert('RGB')
  d=demo.preprocess_image(img,remove_bg=True,crop=True,img_resolution=518)
  elapsed=clock()-t
  x=d['rgba'].cpu().numpy()
  print(n,elapsed,x.shape,flush=True)
  np.save(out/(n+'.npy'),x)
  Image.fromarray((x*255).round().astype('uint8')).save(out/(n+'.png'))
  save(out/(n+'.json'),dict(seconds=elapsed,model=demo.rembg_model_name,threads=demo.rembg_threads))
def run(key,cases):
 path=base/'weights'/('flito_'+key+'.ckpt')
 t=clock()
 slot=demo.load_model_slot(model_id='a',checkpoint_url=str(path),device=torch.device('mps'),gs_decoder_backend_arg='mlx',dino_backend_arg='mlx')
 demo.model_slots['a']=slot
 load=clock()-t
 args=types.SimpleNamespace(sdf_mesh='auto',sdf_mesh_conv_backend='auto',sdf_mesh_flexicubes_device=None,voxel_decoder_checkpoint_url=str(base/'weights/lito_new_ft_voxel.ckpt'))
 demo.setup_sdf_mesh(args)
 print('pairing',demo.sdf['pairing'])
 settings=dict(checkpoint=key,load=load,setup=clock()-t,steps=slot.default_sampling_steps,mode=slot.default_inference_mode,solver=slot.default_ode_sampling_method,cfg=slot.default_cfg_scale,dino=slot.dino_backend,gs=slot.gs_decoder_backend,px=slot.cond_px,torch=torch.__version__,mlx=version('mlx'))
 print('settings',settings,flush=True)
 root=out/key;root.mkdir(exist_ok=True)
 save(root/'settings.json',settings)
 for case in cases:
  dest=root/case;dest.mkdir(exist_ok=True)
  if (dest/'report.json').exists():continue
  rgba=torch.from_numpy(np.load(out/('dragon.npy' if case=='warm' else case+'.npy')))
  seed=42
  np.random.seed(seed);random.seed(seed);torch.manual_seed(seed);mx.random.seed(seed)
  marks={}
  print('begin',case,flush=True)
  stat=dict(subject=case,key=key,seed=seed)
  t=clock()
  for event in demo.generate_3d_with_progress(slot=slot,sampling_steps=slot.default_sampling_steps,cfg_scale=slot.default_cfg_scale,cond_rgba=rgba,compress_spz=True,inference_mode=slot.default_inference_mode,ode_sampling_method=slot.default_ode_sampling_method):
   if event['type']=='progress' and 'time' in event:marks[event['step']]=event['time']
   if event['type']=='complete':
    print('gs',event,flush=True)
    stat['gs']=event;stat['until_spz']=clock()-t
    for e in ['spz','ply']:
     if e+'_filename' in event:shutil.copyfile(Path(demo.ASSETS_DIR)/event[e+'_filename'],dest/('scene.'+e))
   if event['type']=='ply_ready':stat['ply']=event
   if event['type']=='error':raise ValueError(event)
  stat['until_ply']=clock()-t
  stat['timings']=marks
  stat['core']=marks['sampling']+marks['decoding']
  save(dest/'gs.json',stat)
  t=clock()
  for event in demo.decode_sdf_mesh_with_progress(result_id=stat['gs']['result_id'],model_id='a',cells='finetuned',colour='gaussians'):
   if event['type']=='complete':
    stat['mesh_wall']=clock()-t;stat['mesh']=event
    print('mesh',event,flush=True)
    shutil.copyfile(Path(demo.ASSETS_DIR)/event['glb_filename'],dest/'mesh.glb')
   if event['type']=='error':raise ValueError(event)
  assert 'mesh' in stat
  save(dest/'report.json',stat)
  print('done',case,stat['core'],stat['mesh_wall'],flush=True)
if sys.argv[1]=='prep':prep()
else:run(sys.argv[1],sys.argv[2:] or ['warm']+cases)
