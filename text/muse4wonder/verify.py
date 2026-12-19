"""Python 3.9+. Recompute the public measurements in this directory. Offline. No model needed.
This checks aggregates against the distributed records. It does not prove the origin of those records,
retrain a model or recreate held-out grading. It never executes generated JavaScript."""
import csv, hashlib, json, statistics, math, random
from pathlib import Path
from collections import defaultdict
root=Path(__file__).resolve().parent
if not __debug__:raise RuntimeError('Run without -O so all checks are enabled.')
def read(name):
    with (root/(name+'.csv')).open(encoding='utf-8-sig',newline='') as f:return list(csv.DictReader(f))
def near(x,y,tol=.0001):return abs(float(x)-float(y))<=tol
def stats(x):return [round(y,3) for y in (min(x),statistics.median(x),max(x))]
def tally(rows,k):return sum(int(r[k]) for r in rows)
data=json.loads((root/'measurements.json').read_text(encoding='utf-8'))
groups=defaultdict(list)
for r in read('batches'):
    groups[(int(r['n']),r['phase'])].append(r)
proof=data['run']
assert set(groups)=={(i,p) for i in range(41,168) for p in ('plan','draft','check','final')}
overlaps=[]
for (n,phase),rows in groups.items():
    assert len(rows)==4 and [q['who'] for q in rows]==list('ABCD')
    assert len({r['model'] for r in rows})==1 and all(r['batch']=='4' for r in rows)
    seeds=[int(r['seed']) for r in rows]
    encoded=json.dumps(seeds,separators=(',',':')).encode()
    seed=int(hashlib.sha256(encoded).hexdigest()[:7],16)
    assert len(set(seeds))==4 and all(int(q['combined'])==seed for q in rows)
    overlap=min(float(q['end']) for q in rows)-max(float(q['start']) for q in rows)
    assert overlap>0
    overlaps.append(overlap)
    if n==167:
        reference=next(u for u in proof['sample']['stage'] if u['phase']==phase)
        assert near(reference['overlap'],overlap) and reference['output']==tally(rows,'tokens')
assert len(groups)==508==proof['batches'] and 4*len(groups)==2032==proof['calls']
assert near(proof['jointMin'],min(overlaps))
print('Parallel calls:',proof['calls'],'batches:',len(groups))
spec=data['dflash'];rates=defaultdict(list)
repeated=high=miss=0
for (index,k),batch in groups.items():
    assert len(set(x['messageHash'] for x in batch))==4
    assert len({(x['loggedRounds'],x['acceptancePct'],x['correct']) for x in batch})==1
    percent=float(batch[0]['acceptancePct'])
    assert int(batch[0]['loggedRounds'])>0 and 0<=percent<=100
    rates[k].append(percent)
    if k=='final':
        repeated+=sum(x['answerHash']==y['answerHash'] for x,y in zip(batch,groups[index,'draft']))
        if percent>=95:
            high+=1;miss+=int(batch[0]['correct'])<4
assert (repeated,high,miss)==(spec['identical'],spec['atLeast95'],spec['withError'])
for k,values in rates.items():
    assert spec['rates'][k]==dict(batches=127,lo=min(values),median=statistics.median(values),hi=max(values))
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
    if 41<=kv['n']<=167:
        assert all(int(groups[kv['n'],k][0]['correct'])==kv['correct'] for k in rates)
    public.extend(people)
assert len(public)==len(rows)==4*data['collected']['teams']
for r,original in zip(rows,public):
    assert r=={k:str(v) for k,v in original.items()}
assert tally(rows,'admit')==data['collected']['selected']
assert tally(rows,'submitted')==data['collected']['submitted'] and tally(rows,'solved')==data['collected']['solved']
assert len({(p['n'],p['actor']) for p in rows})==len(rows)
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
    effects['interaction']=change(effects['trainedBoard'],effects['baseBoard'])
    for key,values in effects.items():
        assert paired(values)==suite['paired'][key],(suite['kind'],suite['trainingCount'],key)
    print(suite['kind'],suite['trainingCount'],'Team@4 change (pp):',round(team,3),'all 6 intervals verified')
assert seen==len(scores)
print('All checks passed.')
