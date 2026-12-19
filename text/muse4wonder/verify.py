"""Python 3.9+. Recompute the public measurements in this directory. Offline. No model needed.
This checks aggregates against the distributed records. It does not prove the origin of those records,
retrain a model or recreate held-out grading. It never executes generated JavaScript."""
import csv, hashlib, json, statistics, math, random, re
from pathlib import Path
from collections import defaultdict, Counter
root=Path(__file__).resolve().parent
if not __debug__:raise RuntimeError('Run without -O so all checks are enabled.')
def read(name):
    with (root/(name+'.csv')).open(encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f))
def near(x,y,tol=.0001):return abs(float(x)-float(y))<=tol
def stats(x):return [round(y,3) for y in (min(x),statistics.median(x),max(x))]
def tally(rows,k):return sum(int(r[k]) for r in rows)
data=json.loads((root/'measurements.json').read_text(encoding='utf-8'))
# 20 objects, five views, five surface variants. Check arithmetic from the exported PNG-independent counters.
lab=data['surface']
surfaces=read('surfaces')
assert lab['pixels']==336 and len(lab['views'])==5 and len(lab['items'])==20 and len(surfaces)==500
assert len(lab['images'])==12
for name in ('island-before.png','island-after.png'):
    blob=(root/name).read_bytes()
    assert hashlib.sha256(blob).hexdigest()==lab['images'][name]
    assert [int.from_bytes(blob[n:n+4],'big') for n in (16,20)]==[1280,820]
run=lab['scene']
assert not run['training'] and run['actors']==4 and run['objects']==20 and run['modules']==17
assert run['layouts']==sum(z[1] for z in run['engines'])==22 and len(run['engines'])==3
assert {m[0] for m in run['engines']}=={'chrome','webkit','firefox'}
assert run['visits']==sum(z[3] for z in run['walks'])==48 and len(run['walks'])==4
assert set(run['ornaments'])==set('ABCD')
for who,shapes in run['ornaments'].items():
    assert len(shapes)==8
    for s in shapes:
        ps=s['points']
        assert len(ps)==4 and all(0<=k<=512 for point in ps for k in point)
        a=abs(sum(x*v-y*u for (x,y),(u,v) in zip(ps,ps[1:]+ps[:1])))/2
        assert near(s['area'],a,.01) and (s['area']==0)==(who=='C')
        if who=='C':assert ps[1]==ps[3]==[256,256]
stage={v['id']:v for v in run['bench']}
assert stage['compass1']['actor']=='A' and stage['compass1']['people']==[[17,1,1]]*4
assert len(run['bench'])==len(stage) and stage['materials1']['n']==60
assert stage['lighting1']['n']==stage['sunrise1']['n']==72 and stage['bindings1']['n']==24
for row in run['bench']:
    assert len(row['people'])==4 and row['tokens']>0 and row['seconds']>0
    for passed,checked,stopped in row['people']:
        assert 0<=passed<=row['n'] and checked in (0,1) and stopped in (0,1)
    if row['actor']:
        i='ABCD'.index(row['actor'])
        assert row['people'][i]==[row['n'],1,1]
assert stage['lighting1']['people']==[[72,0,1]]*4 and not stage['lighting1']['actor']
assert stage['sunrise1']['people']==[[72,1,1]]*4 and stage['sunrise1']['actor']
for obj in ('awning','tower'):
    for style in ('web','norm','raw','live','baked768'):
        file=obj+'-'+style+'.png'
        assert hashlib.sha256((root/file).read_bytes()).hexdigest()==lab['images'][file]
modes=['web','mid','baked512','baked768','baked1024']
articles={(int(r['n']),r['model'],int(r['view'])):r for r in surfaces}
assert set(articles)=={(i,k,j) for i in range(20) for k in modes for j in range(1,6)}
for k in modes:
    diff=[];rate=[];sizes=0
    for i,sub in enumerate(lab['items']):
        assert i==sub['id']
        entries=[articles[i,k,j] for j in range(1,6)]
        a=sub['sizes'][k]
        swatches=[]
        for j,v in enumerate(entries,1):
            pixels=int(v['commonPixels']);union=int(v['unionPixels'])
            assert 0<pixels<=union<=336**2 and 0<int(v['sumAbsRGB'])<=765*pixels
            if k!='mid':
                q=articles[i,'web',j]
                assert int(v['triangles'])==sub['faces'] and v['commonPixels']==q['commonPixels'] and v['unionPixels']==q['unionPixels']
            assert a['size']==int(v['bytes']) and 0<=int(v['over32'])<=pixels
            swatches.append(int(v['sumAbsRGB'])/(pixels*3))
            rate.append(int(v['over32'])/pixels)
        assert near(statistics.mean(swatches),a['mae'],1e-9)
        sizes+=a['size'];diff.extend(swatches)
    m=lab['metrics'][k]
    assert near(m['mae'],statistics.mean(diff),1e-9) and near(m['errors'],statistics.mean(rate),1e-9)
    assert m['bytes']==sizes
assert sum(q['sizes']['baked768']['mae']<q['sizes']['web']['mae'] for q in lab['items'])==lab['better']==20
assert sum(q['faces'] for q in lab['items'])==lab['shape']['web']==163994
assert sum(q['original'] for q in lab['items'])==lab['shape']['original']==16823810
print('Color error by mesh variant:',[round(lab['metrics'][k]['mae'],3) for k in modes])
groups=defaultdict(list)
for r in read('batches'):
    groups[(int(r['n']),r['phase'])].append(r)
proof=data['run']
end=data['collected']['teams']
phases=('plan','draft','check','final')
assert proof['start']==41 and proof['end']==end>=167 and proof['tasks']==end-40
assert set(groups)<={(i,p) for i in range(41,end+1) for p in phases}
overlaps=[];widths=Counter();interrupted=[];submitted=set();all_calls=0
for n in range(41,end+1):
    active=list('ABCD');stops=[];sizes=[];published=0
    first_seed=int(groups[n,'plan'][0]['seed'])
    for idx,(phase,limit) in enumerate(zip(phases,(610,1540,1050,1580))):
        rows=groups.get((n,phase),[])
        assert [q['who'] for q in rows]==active
        sizes.append(len(rows))
        if not rows:continue
        widths[str(len(rows))]+=1
        all_calls+=len(rows)
        assert len({r['model'] for r in rows})==1 and all(int(r['batch'])==len(rows) for r in rows)
        seeds=[int(r['seed']) for r in rows]
        assert seeds==[first_seed+101*'ABCD'.index(w)+idx for w in active]
        encoded=json.dumps(seeds,separators=(',',':')).encode()
        seed=int(hashlib.sha256(encoded).hexdigest()[:7],16)
        assert len(set(seeds))==len(rows) and all(int(q['combined'])==seed for q in rows)
        overlap=min(float(q['end']) for q in rows)-max(float(q['start']) for q in rows)
        assert overlap>0
        if len(rows)==4:overlaps.append(overlap)
        if n==167:
            reference=next(u for u in proof['sample']['stage'] if u['phase']==phase)
            assert near(reference['overlap'],overlap) and reference['output']==tally(rows,'tokens')
        active=[]
        for row in rows:
            who,finish,tok=row['who'],row['finish'],int(row['tokens'])
            assert 0<tok<=limit and finish in ('stop','length','empty')
            if finish!='stop':
                assert finish!='length' or tok==limit
                stops.append([who,phase,finish,tok])
                continue
            active.append(who);published+=1
            if phase=='final':submitted.add((n,who))
    if stops:interrupted.append(dict(n=n,widths=sizes,stopped=stops,posts=published,submissions=len(active),admitted=0))
assert len(groups)==proof['batches'] and all_calls==proof['calls']
assert widths==proof['widths'] and interrupted==proof['partial']
assert proof['sources']=={'base':end-43,'adapter-32':3}
assert len(data['metalCalls'])==40 and len(data['practiceClock'])==end
for j,(duration,outputs) in enumerate(data['practiceClock'],1):
    assert len(outputs)==16 and all(isinstance(x,int) and x>=0 for x in outputs)
    if j<41:
        assert all(outputs)
        timeline=data['metalCalls'][j-1]
    else:
        strings=[q for p in phases for q in groups.get((j,p),[])]
        issued={(q['phase'],q['who']):int(q['tokens']) for q in strings}
        assert outputs==[issued.get((p,w),0) for p in phases for w in 'ABCD']
        assert all(q['model']==('adapter-32' if j<=43 else 'base') for q in strings)
        timeline=[(float(q['start']),float(q['end']),int(q['tokens'])) for q in strings]
    assert all(0<=b<e for b,e,t in timeline)
    assert min(b for b,e,t in timeline)==0 and near(duration,max(e for b,e,t in timeline),.00001)
    assert [x for x in outputs if x]==[t for b,e,t in timeline]
assert near(statistics.median(x[0] for x in data['practiceClock']),data['duration']['median'],.0051)
for example in data['cases']:
    elapsed,counts=data['practiceClock'][example['n']-1]
    assert sum(counts)==example['tokens'] and near(example['seconds'],elapsed,.01)
assert near(proof['jointMin'],min(overlaps))
print('Parallel calls:',proof['calls'],'batches:',len(groups))
spec=data['dflash'];rates=defaultdict(list)
repeated=high=miss=0
for (index,k),batch in groups.items():
    assert len(set(x['messageHash'] for x in batch))==len(batch)
    assert len({(x['loggedRounds'],x['acceptancePct'],x['correct']) for x in batch})==1
    percent=float(batch[0]['acceptancePct'])
    assert int(batch[0]['loggedRounds'])>0 and 0<=percent<=100
    rates[k].append(percent)
    if k=='final':
        drafts={y['who']:y['answerHash'] for y in groups[index,'draft'] if y['finish']=='stop'}
        repeated+=sum(x['answerHash']==drafts[x['who']] for x in batch if x['finish']=='stop')
        if percent>=95:
            high+=1;miss+=int(batch[0]['correct'])<4
assert len(submitted)==spec['finalCount']
assert (repeated,high,miss)==(spec['identical'],spec['atLeast95'],spec['withError'])
for k,values in rates.items():
    assert spec['rates'][k]==dict(batches=len(values),lo=min(values),median=statistics.median(values),hi=max(values))
print('DFlash batch medians:',[statistics.median(v) for v in rates.values()])
assert {r['number'] for r in data['timelines']}=={9,167,188,190}
for group in data['timelines']:
    events=group['events']
    assert [e['id'] for e in events]==list(range(1,17))
    assert [(e['post']) for e in events]==sorted(e['post'] for e in events)
    assert group['seconds']==events[-1]['post']>=group['responseSeconds']==max(e['response'] for e in events)
    for k in 'ABCD':
        assert [e['stage'] for e in events if e['actor']==k]==[0,1,2,3]
    for event in events:
        assert 0<=event['request']<event['response']<=event['post']
        for before in event['seen']:
            q=events[before-1]
            assert 0<before<event['id'] and q['actor']!=event['actor']
            assert q['post']<=event['request']+.001 and q['stage']+1==event['stage']
        if group['number']==167:
            ref=proof['sample']['calls'][4*event['stage']+'ABCD'.index(event['actor'])]
            assert ref['tokens']==event['tokens'] and ref['who']==event['actor']
            assert near(event['request'],ref['start']) and near(event['response'],ref['end'])
    if group['number']==9:
        assert events[9]['test']=='found' and events[9]['peer']=='D'
        assert 10 in events[11]['seen'] and events[11]['corrected'] and events[11]['actor']=='D'
    if group['number']==188:
        assert sum(e.get('test')=='invalid' for e in events)==4
        assert all(e['ok'] and not e['admit'] for e in events if e['stage']==3)
assert set(data['game']['images'])=={'route.png','shop.png','village.png'}
for f,meta in data['game']['images'].items():
    b=(root/f).read_bytes()
    assert hashlib.sha256(b).hexdigest()==meta['sha256']
    assert int.from_bytes(b[16:20],'big')==meta['width'] and int.from_bytes(b[20:24],'big')==meta['height']
print('Board replay:',64,'posts, 3 game captures.')
speed=read('width')
assert len(speed)==36 and data['batchTest']['trained']==0
batches=defaultdict(dict)
for item in speed:
    key=(int(item['n']),item['stage'])
    batches[key][int(item['width'])]=item
assert set(batches)=={(i,j) for i in (167,168,170) for j in ('plan','draft','check','final')}
for group in batches.values():
    assert set(group)=={1,2,4} and len({r['inputs'] for r in group.values()})==1
    assert sorted(int(r['order']) for r in group.values())==[1,2,3]
for w in (1,2,4):
    parts=[g[w] for g in batches.values()]
    assert all(sum(r['order']==str(t) for r in parts)==4 for t in [1,2,3])
    sec=sum(float(i['seconds']) for i in parts)
    q=data['batchTest']['summary'][str(w)]
    assert q['groups']==len(parts) and q['requests']==tally(parts,'requests')==q['calls']*w==48
    assert near(sec,q['seconds']) and q['input']==tally(parts,'inputs')
    assert near(max(float(i['peakGiB']) for i in parts),q['peak'],.00051)
    assert q['output']==tally(parts,'tokens') and near(q['output']/sec,q['tps'],.00051)
    assert q['matching']==tally(parts,'matches') and q['complete']==tally(parts,'stops')
    assert q['fasterThanSerial']==sum(float(g[w]['seconds'])<float(g[1]['seconds']) for g in batches.values())
    assert tally([r for r in parts if r['stage']=='final'],'matches')==12
    if w==4:assert q['fasterThanSerial']==12
    print('Batch width:',w,'seconds:',round(sec,3),'total tokens/s:',q['tps'],'exact matches:',q['matching'])
m=data['ram']['summary'];rows=read('memory');active=[x for x in rows if x['stage']=='team']
assert len(rows)==len(data['ram']['series']) and len(active)==m['samples']==155
assert m['baselineG']==int(rows[0]['systemUsedG'])
assert stats([int(q['systemUsedG']) for q in active])==m['wholeSystemG']
assert near(max(float(q['lifetimePeakGiB']) for q in active),m['macPeak'])
assert stats([float(q['physicalGiB']) for q in active])==m['macPhysical']
for record,src in zip(rows,data['ram']['series']):
    assert all(str(src[k])==v for k,v in record.items())
pr=read('practice')
assert [int(v['n']) for v in pr]==list(range(168,178))
assert stats([float(q['peak']) for q in pr])==m['peakMLX']
assert stats([int(q['inputs']) for q in pr])==m['prompt']
print('Process peak GiB:',round(m['macPeak'],2),'MLX min / median / max GiB:',*m['peakMLX'])
log=read('learning');n=data['target'];prev=0;counts=data['audit']['counts']
for line in log:
    prev+=int(line['added'])
    assert int(line['cumulative'])==prev and int(line['reloaded'])==32 and not int(line['foreignTargets'])
assert len({q['sha'] for q in log})==len(log)
assert near(sum(float(q['seconds']) for q in log),data['duration']['train'],.0051)
assert near(max(float(q['peak']) for q in log),data['duration']['trainPeak'],.00051)
assert data['duration']['wall']>=data['duration']['train']>0
assert prev==n==data['study']['n'] and counts['turns']==4*n
assert int(log[-1]['tokens'])==counts['tokens']==counts['ignored']+counts['targets']
assert int(log[-1]['targets'])==counts['targets']==sum(data['audit']['targetKinds'].values())
assert sum(data['study']['actors'].values())==sum(data['study']['received'].values())==n
assert sum(v['trained'] for v in data['study']['topics'].values())==n
assert data['audit']['individualFinalCases']==n*195
mask=data['mask'];assert sum(q['train'] for q in mask['rows'])==mask['targets']==265
assert sum(q['ignore'] for q in mask['rows'])+mask['targets']==mask['total']==1724
print('Trained perspectives:',n,'targets:',counts['targets'],'foreign targets:',counts['foreignTargets'])
src=data['receipts'];rows=read('traces')
public=[]
for entry in src['groups']:
    kv=dict(zip(src['fields'],entry[:-1]))
    people=[dict(kv,**dict(zip(src['detail'],person))) for person in entry[-1]]
    assert [p['actor'] for p in people]==list('ABCD')
    assert sum(p['solved'] for p in people)==kv['correct']
    if 41<=kv['n']<=end:
        assert all(int(q['correct'])==kv['correct'] for k in rates for q in groups.get((kv['n'],k),[]))
        assert all(p['submitted']==int((kv['n'],p['actor']) in submitted) for p in people)
        if sum(p['submitted'] for p in people)<4:
            assert all(not p['admit'] and not p['cohort'] and 'team' in p['reasons'].split() for p in people)
    public.extend(people)
assert len(public)==len(rows)==4*data['collected']['teams']
assert [p['n'] for p in public[::4]]==list(range(1,end+1))
for r,original in zip(rows,public):
    assert r=={k:str(v) for k,v in original.items()}
assert tally(rows,'admit')==data['collected']['selected']
assert tally(rows,'submitted')==data['collected']['submitted'] and tally(rows,'solved')==data['collected']['solved']
assert len({(p['n'],p['actor']) for p in rows})==len(rows)
if end>=467:
    case=data['energy']
    assert case['task']==467 and case['compare']==448 and case['input']==[[7,3,3,2],['eat']]
    assert case['initial']==7 and case['gain']==3 and case['limit']==8
    assert case['expected']==case['corrected']==case['peer']==[min(3,8-n) for n in range(9)]
    assert case['draft']==[min(3,8-min(8,n+3)) for n in range(9)]
    assert case['draftCode']=='s[3]--;s[0]=Math.min(8,s[0]+3);tot[0]+=Math.min(3,8-s[0]);'
    assert case['finalCode']=='let d=Math.min(3,8-s[0]);s[3]--;s[0]+=d;tot[0]+=d;'
    receipt={p['actor']:p for p in public if p['n']==467}
    a=receipt['A']
    assert a['draftHidden']==138 and a['finalHidden']==187 and a['peer']=='C' and a['probe']==1
    assert case['peerEvidence']==sorted(map(int,a['evidencePosts'].split()))==[9,10,12]
    assert a['admit'] and case['cohort']==a['cohort'] and case['targets']==a['targets']
    assert all(receipt[k]['peer']=='A' and receipt[k]['probe']==1 and receipt[k]['counterexample'] for k in 'BCD')
    rejected=[p for p in public if p['n']==448 and p['actor']!='A']
    assert len(rejected)==3 and all(not p['admit'] and p['solved'] and p['draftHidden']==171 and 'unsupported' in p['reasons'].split() for p in rejected)
labels=('plan','draft','check','final')
trained=sorted([q for q in rows if int(q['cohort'])],key=lambda p:int(p['sequence']))
assert len(trained)==n and len({p['n'] for p in trained})==data['study']['tasks']
assert [int(q['sequence']) for q in trained]==list(range(1,n+1))
matrix={k:dict.fromkeys('ABCD',0) for k in 'ABCD'}
for p in trained:
    assert p['admit']==p['submitted']==p['solved']=='1' and p['reasons']=='' and int(p['correct'])>=3
    assert p['peer'] in matrix and p['peer']!=p['actor'] and 1<=int(p['probe'])<=8
    assert p['finalHidden']=='187' and p['finalPublic']=='8' and p['foreignTargets']=='0'
    assert sum(int(p[t]) for t in labels)==int(p['targets'])<int(p['tokens'])
    matrix[p['actor']][p['peer']]+=1
for b in log:
    part=[r for r in trained if r['cohort']==b['cumulative']]
    assert len(part)==int(b['added'])
    assert tally(trained[:int(b['cumulative'])],'targets')==int(b['targets'])
    assert tally(trained[:int(b['cumulative'])],'tokens')==int(b['tokens'])
assert {k:tally(trained,k) for k in labels}==data['audit']['targetKinds']
assert matrix==data['study']['matrix'] and tally(trained,'counterexample')==data['study']['peerCounterexample']
assert tally(trained,'differentDraft')==data['study']['differentDraft'] and tally(trained,'differentOutput')==data['study']['differentOutput']
fixes=[p for p in trained if int(p['draftPublic'])+int(p['draftHidden'])<195]
assert len(fixes)==data['study']['verifiedFix'] and tally(fixes,'readEvidence')==data['study']['readCounterexampleAndFixed']
assert all(p['sequence']==p['targets']==p['tokens']=='0' for p in rows if p['cohort']=='0')
example=next(p for p in fixes if p['n']=='9' and p['actor']=='D')
assert '10' in example['evidencePosts'].split() and example['draftHidden']=='159' and example['targets']=='265'
print('Training tasks:',data['study']['tasks'],'private checks passed:',tally(trained,'finalHidden'),'peer counterexamples:',tally(trained,'counterexample'))
case=next(q for q in data['cases'] if q['n']==9);probe=case['people'][2]['observed']
flat=[];spatial=[]
for j,(a,b,c) in enumerate(probe['input']):
    u=[x-y for x,y in zip(b,a)];v=[x-y for x,y in zip(c,a)]
    cross=[u[(i+1)%3]*v[(i+2)%3]-u[(i+2)%3]*v[(i+1)%3] for i in range(3)]
    if cross[-1]==0:flat.append(j)
    if cross==[0,0,0]:spatial.append(j)
assert probe['peerRun']['value']==flat==[0,1,2]
assert probe['expect']==probe['own']['value']==spatial==[1,2]
print('Task 9, input 8:',flat,'->',spatial)
def change(x,y):
    assert len(x)==len(y)>0
    return [a-b for a,b in zip(x,y)]
def paired(values):
    n=len(values);rng=random.Random(20261219)
    results=sorted(sum(rng.choices(values,k=n))/n for i in range(12000))
    plus=sum(x>0 for x in values);minus=sum(x<0 for x in values)
    nonzero=plus+minus
    p=min(1,2*sum(math.comb(nonzero,j) for j in range(min(plus,minus)+1))/2**nonzero)
    return dict(better=plus,worse=minus,ties=n-nonzero,deltaPP=round(100*statistics.mean(values),3),
                ci95PP=[round(100*results[j],3) for j in (299,11699)],signP=round(p,6))
contrast=read('contrast');summary=data['contrast']
assert len(contrast)==240 and summary['enrolled']==0 and summary['source']==241
peers={(x['n'],x['actor']):x for x in rows if x['readEvidence']=='1' and int(x['n'])<=241}
assert len(peers)==30 and set(peers)=={(o['n'],o['actor']) for o in contrast}
lookup={(q['n'],q['actor'],q['repeat'],q['condition']):q for q in contrast}
assert len(lookup)==len(contrast)
for (task,actor),p in peers.items():
    for attempt in range(1,5):
        one,two=[lookup[task,actor,str(attempt),arm] for arm in ('shown','removed')]
        assert int(one['removedPosts'])==int(two['removedPosts'])==len(p['evidencePosts'].split())
        assert one['before']==two['before'] and one['ownProof']==two['ownProof']
        assert int(one['order'])+int(two['order'])==3
        for v in (one,two):
            assert 0<=int(v['passed'])<=195
            assert (v['solved']=='1')==(v['passed']=='195' and v['finished']=='1')
for k in ('shown','removed'):
    items=[q for q in contrast if q['condition']==k]
    assert len(items)==120 and sum(q['order']=='1' for q in items)==60
    counts=summary['counts'][k]
    for src,dest in [('prefix','totalInput'),('output','totalOutput'),('finished','complete'),('solved','solved')]:
        assert tally(items,src)==counts[dest]
    assert tally([v for v in items if v['n']=='9' and v['actor']=='D'],'solved')==summary['example'][k]
for name,keep in [('primary',('0','1')),('direct',('1',)),('others',('0',))]:
    part=[q for q in contrast if q['ownProof'] in keep]
    problems=sorted(set(int(r['n']) for r in part))
    def series(k):
        return [statistics.mean(int(z['solved']) for z in part if int(z['n'])==j and z['condition']==k) for j in problems]
    full,reduced=series('shown'),series('removed')
    percent=lambda xs:round(100*statistics.mean(xs),3)
    assert summary[name]==dict(views=len(part)//8,problems=len(problems),shown=percent(full),removed=percent(reduced),**paired(change(full,reduced)))
for r in 'CD':
    entry=next(q for q in trained if q['actor']==r and q['n']=='190')
    info=data['swap']['people'][r]
    assert int(entry['draftHidden'])==info['passed'] and int(entry['finalHidden'])==info['final']==187
    assert int(entry['targets'])==info['training'] and int(entry['cohort'])==info['cohort']==448
    for arm in ('shown','removed'):
        assert info[arm]==tally([v for v in contrast if v['n']=='190' and v['actor']==r and v['condition']==arm],'solved')
print('Incoming evidence contrast:',summary['primary']['deltaPP'],'pp,',len(contrast),'diagnostic submissions')
scores=read('scores');seen=0;baseline=None
for suite in data['scores']:
    by={};answers={}
    assert suite['protocol']==data['experiment']['secondary' if suite['kind']=='repair-tests' else 'primary']
    for model in ('base','trained'):
        for kind in ('solo','independent','team'):
            rows=[r for r in scores if r['split']==suite['kind'] and int(r['cohort'])==suite['trainingCount'] and r['model']==model and r['condition']==kind]
            goal=suite['metrics'][model][kind];seen+=len(rows)
            for entry in rows:
                a,b,c,d,e=map(int,(entry['attempts'],entry['submitted'],entry['correct'],entry['draft'],entry['regressed']))
                assert (1 if kind=='solo' else 4)==a>=b>=c>=0 and b>=d>=e>=0
                assert d-e+int(entry['corrected'])==c
                assert 0<=int(entry['predicted'])<=int(entry['bothRan'])<=int(entry['checks'])<=b
            answers[model,kind]=[int(z['correct'])/int(z['attempts']) for z in rows]
            for line,values in zip(rows,suite['byTask'][model][kind]):
                assert all(near(line[k],v) for k,v in zip(('correct','draft','predicted','tokens','seconds'),values))
            assert len(rows)==len(suite['byTask'][model][kind])
            assert [int(r['n']) for r in rows]==list(range(1,suite['taskCount']+1))
            for k in ['correct','attempts','submitted','draft','checks','bothRan','predicted','corrected','evidenced','regressed','tokens']:
                assert tally(rows,k)==goal[k]
            assert near(max(float(r['peak']) for r in rows),goal['peakGiB'],.00051)
            assert near(sum(float(r['seconds']) for r in rows)/len(rows),goal['meanSeconds'],.00051)
            by[(model,kind)]=tally(rows,'correct')/tally(rows,'attempts')
            assert near(100*by[(model,kind)],goal['accuracy'],.00051)
    team=100*(by['trained','team']-by['base','team'])
    diff=team-100*(by['trained','independent']-by['base','independent'])
    assert near(team,suite['paired']['team']['deltaPP'],.00051) and near(diff,suite['paired']['interaction']['deltaPP'],.00051)
    if suite['kind']=='dev':
        fixed=[r for r in scores if r['split']=='dev' and r['cohort']==str(suite['trainingCount']) and r['model']=='base']
        fixed=[{k:v for k,v in r.items() if k!='cohort'} for r in fixed]
        if baseline is not None:assert baseline==fixed
        baseline=fixed
    effects={k:change(answers['trained',k],answers['base',k]) for k in ('solo','team','independent')}
    for model in ('base','trained'):
        effects[model+'Board']=change(answers[model,'team'],answers[model,'independent'])
        effects[model+'Seats']=change(answers[model,'team'],answers[model,'solo'])
    effects['interaction']=change(effects['trainedBoard'],effects['baseBoard'])
    for key,values in effects.items():
        assert paired(values)==suite['paired'][key],(suite['kind'],suite['trainingCount'],key)
    print(suite['kind'],suite['trainingCount'],'Team@4 change (pp):',round(team,3),'all 8 intervals verified')
assert seen==len(scores)
if 'visualTransfer' in data:
    x=data['visualTransfer']
    assert x['ok'] and not x['training'] and x['registered']==768
    assert len(x['plan'])==64 and len(x['raw'])==x['tasks']==12 and x['answers']==48
    assert any(r['cumulative']==1000 and r['sha']==x['adapter'] for r in data['learning'])
    assert {r['id']:r['n'] for r in x['raw']}=={k:r['n'] for k,r in stage.items()}
    for model in ('base','trained'):
        tab=x['counts'][model];p=[];length=tokens=0;elapsed=0
        checks=complete=code=0
        for row in x['raw']:
            each=row[model]
            assert 0<row['limit']<=1160 and len(each['people'])==4
            assert 0<=each['lengthStops']<=16 and 0<=each['changed']<=4 and each['tokens']>0 and each['seconds']>0
            length+=each['lengthStops'];tokens+=each['tokens'];elapsed+=each['seconds']
            qualified=0
            for total,verified,done in each['people']:
                assert 0<=total<=row['n'] and verified in (0,1) and done in (0,1)
                code+=int(total==row['n']);checks+=verified;complete+=done
                qualified+=int(total==row['n'] and verified and done)
            p.append(qualified)
        assert (code,checks,complete)==(tab['code'],tab['checks'],tab['completed'])
        assert p==tab['scores'] and sum(p)==tab['qualified']
        assert length==tab['length'] and tokens==tab['tokens'] and near(elapsed,tab['seconds'])
    deltas=[t-b for t,b in zip(x['counts']['trained']['scores'],x['counts']['base']['scores'])]
    assert (x['better'],x['ties'],x['worse'])==(sum(k>0 for k in deltas),deltas.count(0),sum(k<0 for k in deltas))
    print('Paired game coding diagnostics:',x['tasks'],'exercises per model, strict pass',x['counts']['base']['qualified'],'vs',x['counts']['trained']['qualified'])
    compass=next(q for q in x['raw'] if q['id']=='compass1')
    area_test=data['roseCheck']
    assert area_test['registered']==832 and area_test['plan']=='6071603cf2edcb1f32effc6b877017638c9319e86a506ff82411c943f2625cd7'
    assert area_test['policy']['usedForTraining']==False and area_test['policy']['size']==512
    for model in ['base','trained']:
        group=area_test[model]
        assert set(group)==set('ABCD')
        for who,item in group.items():
            assert item['valid']==(compass[model]['people']['ABCD'.index(who)][0]==17)
            if item['status']!='paths':
                assert item['status'] in ('unavailable','format') and set(item)=={'status','valid'}
                continue
            assert len(item['paths'])==8 and 0<=item['visible']<=8
            count=0
            for poly in item['paths']:
                points=poly['points']
                assert len(points)==4 and all(len(p)==2 and all(type(k) in (float,int) and 0<=k<=512 for k in p) for p in points)
                assert poly['color'] is None or re.fullmatch(r'#[0-9a-fA-F]{6}',poly['color'])
                a=round(abs(sum(x*v-y*u for (x,y),(u,v) in zip(points,points[1:]+points[:1])))/2,5)
                assert a==poly['area']
                count+=a>.01
            assert item['visible']==count
        print('Compass points with measurable area',model,[group[w].get('visible') for w in 'ABCD'])
else:
    assert 'roseCheck' not in data
print('All checks passed.')
