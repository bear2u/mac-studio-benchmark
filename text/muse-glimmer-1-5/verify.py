from checkout import checkout
from copy import deepcopy
from random import Random
from decimal import Decimal, localcontext
rng=Random(1219)
counts={}
def check(kind,items,coupon,want):
    original=deepcopy(items)
    try: got=checkout(items,coupon)
    except ValueError: got='ValueError'
    assert got==want and items==original,(kind,items,coupon,got,want)
    if isinstance(got,dict):assert all(type(v) is int for v in got.values())
    counts[kind]=counts.get(kind,0)+1
def valid(kind,items,c):
    n=sum(p*q for _,p,q in items)
    with localcontext() as ctx:
        ctx.prec=150
        d=int(Decimal(n)*Decimal(c)/Decimal(100))
    fee=0 if n==d or n-d>=50000 else 3000
    check(kind,items,c,dict(subtotal=n,discount=d,shipping=fee,total=n-d+fee))
for items,c in [([],0),([('a',0,9)],20),([('a',50000,1)],0),([('b',49999,1)],0),([('c',50001,1)],0),([('d',100000,1)],50),([('e',99998,1)],50),([('f',3,1),('g',3,1)],50),([('a',999,2),('a',999,3)],100),([('x',10**48+9,7)],93),([('국',12800,3),('차',9900,1)],10)]:
    valid('boundary',items,c)
for items,c in [([('',0,1)],0), ([(1,1,1)],0),([('a',1,1),('a',2,0)],1),([('a',1,0),('a',2,0)],20),([('a',True,2)],0),([('a',2,False)],0),([('a',-3,7)],0),([('a',4,-1)],0),([('a',1.2,1)],0),([('a',10,0.2)],0),([('a',5)],5),([],True),([],-1),([],101),([],0.3),([],None)]:
    check('invalid',items,c,'ValueError')
for i in range(200):
    prices=[rng.randrange(0,25000) for _ in range(8)]
    items=[(str(j),prices[j],rng.randrange(0,8)) for j in rng.choices(range(8),k=rng.randrange(1,36))]
    valid('random',items,rng.randrange(101))
valid('large',[('x',1,1)]*100000,12)
print(counts,sum(counts.values()))
