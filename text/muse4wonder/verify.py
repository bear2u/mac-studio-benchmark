"""Python 3.9+. Recompute the public measurements in this directory. Offline. No model needed.
This checks aggregates against the distributed records. It does not prove the origin of those records,
retrain a model or recreate held-out grading. It never executes generated JavaScript."""
import csv, hashlib, json, statistics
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
assert prev==n==data['study']['n'] and counts['turns']==4*n
assert int(log[-1]['tokens'])==counts['tokens']==counts['ignored']+counts['targets']
assert int(log[-1]['targets'])==counts['targets']==sum(data['audit']['targetKinds'].values())
assert sum(data['study']['actors'].values())==sum(data['study']['received'].values())==n
assert sum(v['trained'] for v in data['study']['topics'].values())==n
assert data['audit']['individualFinalCases']==n*195
mask=data['mask'];assert sum(q['train'] for q in mask['rows'])==mask['targets']==265
assert sum(q['ignore'] for q in mask['rows'])+mask['targets']==mask['total']==1724
print('Trained perspectives:',n,'targets:',counts['targets'],'foreign targets:',counts['foreignTargets'])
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
scores=read('scores');seen=0
for suite in data['scores']:
    by={}
    for model in ('base','trained'):
        for kind in ('solo','independent','team'):
            rows=[r for r in scores if r['split']==suite['kind'] and int(r['cohort'])==suite['trainingCount'] and r['model']==model and r['condition']==kind]
            goal=suite['metrics'][model][kind];seen+=len(rows)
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
    print(suite['kind'],suite['trainingCount'],'Team@4 change (pp):',round(team,3))
assert seen==len(scores)
print('All checks passed.')
