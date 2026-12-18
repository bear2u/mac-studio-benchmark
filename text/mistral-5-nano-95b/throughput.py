import json,time,urllib.request,os
base=os.environ.get('LLAMA_URL','http://127.0.0.1:8080').rstrip('/')
def post(path,**kwargs):
 return urllib.request.urlopen(urllib.request.Request(base+'/'+path,json.dumps(kwargs).encode(),{'Content-Type':'application/json'}),timeout=240)
def tok(s):
 return json.load(post('tokenize',content=s,add_special=False))['tokens']
body=tok('오후에는 우체국 앞 돌계단에 고인 빗물이 말랐다. 창문에 붙인 안내문 한 귀퉁이가 펄럭였다. 선착장에는 마지막 배를 기다리는 사람들이 서 있었다. 하린은 자루를 고쳐 메고 자전거를 끌었다.\n')
end=tok('\n다음 장면부터 한국어로 이야기를 이어간다.\n')
def run(n,i):
 a=tok('겨울 우편 배달 기록 '+str(i)+'권.\n')
 ids=a+(body*(1+n//len(body)))[:n-len(a)-len(end)]+end
 assert len(ids)==n
 start=time.monotonic()
 first=None
 with post('completion',prompt=ids,n_predict=256,cache_prompt=False,ignore_eos=True,temperature=0,seed=42,stream=True) as f:
  for l in f:
   if not l.startswith(b'data: {'):continue
   d=json.loads(l[6:])
   if first is None and d.get('content'):first=round(time.monotonic()-start,3)
   if d.get('stop'):break
 t=d['timings']
 row=dict(n=n,i=i,wall=round(time.monotonic()-start,3),first=first,**{k:round(t[k],3)for k in ['prompt_n','prompt_ms','prompt_per_second','predicted_n','predicted_ms','predicted_per_second']})
 print(json.dumps(row),flush=True)
 assert t['prompt_n']==n and t['predicted_n']==256
for i in range(1,4):
 for n in (512,8192,32768):run(n,i)
