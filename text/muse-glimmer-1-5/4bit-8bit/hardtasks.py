"""60 generated problems (6 types x 10, fixed seed). Answers are computed by code. Low reasoning effort."""
import random, itertools, subprocess, sys, re, io, contextlib
R = random.Random(20261223); T = []
def grade(want):
    def g(a):
        m = re.findall(r'정답\s*[:：]\s*\**\s*([^\n*]+)', a)
        return bool(m) and re.sub(r'(원|개|명|가지)$', '', re.sub(r'[\s,`.$]', '', m[-1])) == str(want)
    return g
def add(kind, i, p, want): T.append((f'{kind}{i:02}', kind, p + '\n마지막 줄에 "정답: 값" 형식으로 답만 적어 줘.', grade(want), str(want)))
for i in range(10):
    a, b, c = R.randint(1200, 9899), R.randint(120, 989), R.randint(10000, 99999)
    add('arith', i, f'{a} × {b} − {c} 를 계산해 줘.', a * b - c)
for i in range(10):
    n = R.randint(400, 3000); a, b, c = R.sample([4, 6, 7, 9, 10, 11, 13, 15], 3)
    add('count', i, f'1부터 {n}까지의 정수 중 {a}의 배수이거나 {b}의 배수이지만 {c}의 배수는 아닌 수는 몇 개인가?', sum((x % a == 0 or x % b == 0) and x % c != 0 for x in range(1, n + 1)))
for i in range(10):
    a, b, c, m, n = R.randint(2, 9), R.randint(3, 17), R.randint(2, 6), R.randint(23, 97), R.randint(9, 13)
    s = f'''x, y, out = {R.randint(1, 20)}, {R.randint(1, 20)}, 0
for i in range({n}):
    if (x + y) % {c} == 0:
        x = (x * {a} + i) % {m}
    elif x > y:
        y = (y + {b} * i) % {m}
    else:
        x, y = y, (x + {b}) % {m}
    out += x - (y if i % 2 else 0)
print(out, x, y)'''
    f = io.StringIO()
    with contextlib.redirect_stdout(f): exec(s, {})
    add('trace', i, f'다음 Python 3 코드가 출력하는 세 값을 빈칸 없이 슬래시로 이어 적어 줘(예: 3/4/5).\n```python\n{s}\n```', '/'.join(f.getvalue().split()))
for i in range(10):
    V = 'ABCDEFGHI'; E = {(V[a], V[a + 1]): R.randint(3, 9) for a in range(8)}
    while len(E) < 19:
        a, b = sorted(R.sample(range(9), 2)); 
        if b - a <= 4: E.setdefault((V[a], V[b]), R.randint(2, 7) * (b - a) - R.randint(0, 3))
    d = {'A': (0, 1)}
    for v in V[1:]:
        o = [(d[a][0] + w, d[a][1]) for (a, b), w in E.items() if b == v]; m = min(o)[0]; d[v] = (m, sum(k for l, k in o if l == m))
    e = list(E.items()); R.shuffle(e)
    add('graph', i, '방향 그래프의 간선과 길이: ' + ', '.join(f'{a}→{b} {w}' for (a, b), w in e) + '. A에서 I까지의 최단 거리와 그 최단 경로의 개수를 "거리/개수" 형식으로 구해 줘.', f"{d['I'][0]}/{d['I'][1]}")
i = 0
while i < 10:
    N = 'ABCDEF'; st = []
    for k in range(6):
        p, q = R.sample([x for x in range(6) if x != k], 2); t = R.randrange(4)
        st.append([(f'{N[p]}는 건달이다.', lambda v, p=p, q=q: not v[p]), (f'{N[p]}와 {N[q]}는 같은 종류다.', lambda v, p=p, q=q: v[p] == v[q]),
                   (f'{N[p]}와 {N[q]} 중 적어도 한 명은 건달이다.', lambda v, p=p, q=q: not (v[p] and v[q])), (f'기사는 모두 {2 + q % 3}명이다.', lambda v, p=p, q=q: sum(v) == 2 + q % 3)][t])
    s = [v for v in itertools.product((True, False), repeat=6) if all(v[k] == st[k][1](v) for k in range(6))]
    if len(s) != 1 or not any(s[0]): continue
    add('logic', i, 'A~F 여섯 명은 각각 항상 참말만 하는 기사이거나 항상 거짓말만 하는 건달이다.\n' + '\n'.join(f'{N[k]}: "{st[k][0]}"' for k in range(6)) + '\n기사를 모두 알파벳 순으로 붙여서 적어 줘(예: ACD).', ''.join(n for n, v in zip(N, s[0]) if v)); i += 1
for i in range(10):
    rows = [(R.choice(['서울', '부산', '대구', '광주']), R.choice(['식품', '의류', '가전']), R.randint(1, 9), R.randint(12, 98) * 100, R.choice(['완료', '완료', '취소'])) for _ in range(14)]
    c, g, r = R.choice(['서울', '부산', '대구', '광주']), R.choice(['식품', '의류', '가전']), R.choice([5, 10, 15, 20])
    w = sum(q * p * (100 - r) // 100 if q >= 5 else q * p for a, b, q, p, z in rows if z == '완료' and (a == c or b == g))
    add('table', i, '주문 표(번호|도시|분류|수량|단가|상태):\n' + '\n'.join(f'{k + 1}|{a}|{b}|{q}|{p}|{z}' for k, (a, b, q, p, z) in enumerate(rows)) + f'\n상태가 완료이고 도시가 {c}이거나 분류가 {g}인 주문만 골라 금액(수량×단가)을 더해 줘. 수량이 5개 이상인 주문은 그 주문 금액에서 {r}%를 할인한다. 합계는 몇 원인가?', w)
if __name__ == '__main__':
    for k in range(0, 60, 10): print(T[k][2][:420], '\n->', T[k][4], '\n')
    print(len(T), 'self-check', all(g('풀이\n정답: ' + w) and not g('정답: 1x') for _, _, _, g, w in T))
