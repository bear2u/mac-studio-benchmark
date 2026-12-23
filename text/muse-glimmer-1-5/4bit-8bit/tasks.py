"""Auto-graded tasks. Every expected value is computed here, not typed in by hand."""
import json, re, random, datetime, itertools, ast, subprocess, sys, tempfile, os
from functools import lru_cache

T = []
def num(name, prompt, want):
    def g(a):
        m = re.findall(r'정답\s*[:：]\s*\**\s*([^\n*]+)', a)
        return bool(m) and re.sub(r'(원|개|번|명)$', '', re.sub(r'[\s,`.$]', '', m[-1])) == str(want).replace(' ', '').replace(',', '')
    T.append((name, 'reason', prompt + '\n마지막 줄에 "정답: 값" 형식으로 답만 적어 줘.', g, want))

num('count_div', '1부터 2000까지의 정수 중 3 또는 7로 나누어떨어지지만 5로는 나누어떨어지지 않는 수는 몇 개인가?',
    sum((n % 3 == 0 or n % 7 == 0) and n % 5 != 0 for n in range(1, 2001)))
def joseph(n, k):
    p = list(range(1, n + 1)); i = 0
    while len(p) > 1: i = (i + k - 1) % len(p); p.pop(i)
    return p[0]
num('josephus', '1번부터 23번까지 23명이 원형으로 앉아 있다. 1번부터 세기 시작해 매번 5번째 사람을 내보내고, 그다음 사람부터 다시 센다. 마지막에 남는 사람은 몇 번인가?', joseph(23, 5))
def paths():
    @lru_cache(None)
    def f(x, y):
        if x < 0 or y < 0 or (x, y) in ((3, 3), (5, 4)): return 0
        return 1 if x == y == 0 else f(x - 1, y) + f(x, y - 1)
    return f(7, 7)
num('paths', '격자에서 (0,0)에서 (7,7)까지 오른쪽 또는 위로 한 칸씩만 이동한다. 점 (3,3)과 (5,4)를 지나지 않는 경로는 몇 개인가?', paths())
num('primes', '200보다 크고 300보다 작은 모든 소수의 합은?', sum(n for n in range(201, 300) if all(n % d for d in range(2, 18))))
num('weekday', '2026년 12월 23일은 수요일이다. 2031년 8월 17일은 무슨 요일인가? 값은 "월요일" 같은 형식으로 적어 줘.', '월화수목금토일'[datetime.date(2031, 8, 17).weekday()] + '요일')
num('subsets', '집합 {1,2,...,10}의 부분집합 중 연속한 두 정수를 함께 포함하지 않고 원소의 합이 짝수인 것은 몇 개인가? 공집합도 센다(합 0).',
    sum(1 for r in range(11) for c in itertools.combinations(range(1, 11), r) if all(b - a > 1 for a, b in zip(c, c[1:])) and sum(c) % 2 == 0))
num('powmod', '7의 2026제곱을 1000으로 나눈 나머지는?', pow(7, 2026, 1000))
def knaves():
    out = []
    for a, b, c, d in itertools.product((True, False), repeat=4):
        s = [(a, not b), (b, c == d), (c, sum((a, b, c, d)) == 1), (d, a != c)]
        if all(x == y for x, y in s): out.append(''.join(n for n, v in zip('ABCD', (a, b, c, d)) if v) or '없음')
    return out
kn = knaves()
if len(kn) == 1:
    num('knaves', 'A, B, C, D는 각각 항상 참말만 하는 기사이거나 항상 거짓말만 하는 건달이다.\nA: "B는 건달이다."\nB: "C와 D는 같은 종류다."\nC: "우리 넷 중 기사는 정확히 한 명이다."\nD: "A와 C는 서로 다른 종류다."\n기사를 모두 알파벳 순으로 붙여서 적어 줘(예: AC).', kn[0])
def bill():
    t = 0
    for u, r in ((200, 120), (200, 214), (10**9, 307)):
        k = min(max(637 - t_used[0], 0), u); t += k * r; t_used[0] += k
    base = 7300 + t; vat = base // 10
    return (base + vat) // 10 * 10
t_used = [0]
num('bill', '전기요금: 기본요금 7,300원. 사용량 요금은 처음 200kWh는 kWh당 120원, 다음 200kWh는 214원, 그 이후는 307원이다. 기본요금과 사용량 요금의 합에 부가세 10%(원 미만 버림)를 더하고, 최종 금액은 10원 미만을 버린다. 637kWh를 썼다면 최종 금액은 몇 원인가?', bill())
P1 = '''def f(n):
    s, seen = [], set()
    while n not in seen:
        seen.add(n)
        s.append(n)
        n = sum(int(c) ** 2 for c in str(n)) + len(s) % 3
    return len(s) * 1000 + n
print(f(2027))'''
P2 = '''a = [3, 1, 4, 1, 5, 9, 2, 6]
for i in range(len(a)):
    j = (a[i] + i) % len(a)
    a[i], a[j] = a[j], a[i] + 1
print(sum(x * (k + 1) for k, x in enumerate(a)))'''
for i, p in enumerate((P1, P2), 1):
    w = subprocess.run([sys.executable, '-I', '-c', p], capture_output=True, text=True, timeout=5).stdout.strip()
    num(f'trace{i}', f'다음 Python 3 코드가 출력하는 값은?\n```python\n{p}\n```', w)
E_ = {('A','B'):7,('A','C'):3,('B','D'):2,('C','B'):2,('C','D'):8,('C','E'):9,('D','E'):3,('D','F'):6,('E','F'):2,('B','E'):6}
def short():
    best = {}
    def go(n, l):
        if n == 'F': best[l] = best.get(l, 0) + 1; return
        for (x, y), w in E_.items():
            if x == n: go(y, l + w)
    go('A', 0); m = min(best); return f'{m}/{best[m]}'
num('graph', '방향 그래프의 간선과 길이: ' + ', '.join(f'{a}→{b} {w}' for (a, b), w in E_.items()) + '. A에서 F까지의 최단 거리와 그 최단 경로의 개수를 "거리/개수" 형식으로 구해 줘.', short())

RULE = '\n표준 라이브러리 import 없이 함수 정의 하나만 출력해 줘. 필요하면 함수 안에 보조 함수를 둬도 된다. 설명은 쓰지 마.'
HARN = '''import json,sys
src,name,cases=json.load(sys.stdin)
ns={}
exec(src,ns)
ok=0
for args,want in cases:
    try: ok+=json.loads(json.dumps(ns[name](*args)))==want
    except Exception: pass
print(ok,len(cases))'''
def code(name, prompt, ref, gen, seed=7, n=80):
    r = random.Random(seed); cases = []
    for _ in range(n):
        a = gen(r); cases.append((a, json.loads(json.dumps(ref(*json.loads(json.dumps(a)))))))
    def g(a):
        m = re.findall(r'```(?:python)?\s*\n(.*?)```', a, re.S); src = m[-1] if m else a
        try: tree = ast.parse(src)
        except SyntaxError: return False
        for x in ast.walk(tree):
            if isinstance(x, (ast.Import, ast.ImportFrom)): return False
            if isinstance(x, ast.Attribute) and x.attr.startswith('__'): return False
            if isinstance(x, ast.Name) and x.id in ('open', 'exec', 'eval', 'compile', '__import__', 'globals', 'input', 'getattr'): return False
        try:
            with tempfile.TemporaryDirectory() as t:
                p = subprocess.run(['/usr/bin/sandbox-exec', '-p', '(version 1)(allow default)(deny network*)(deny file-write*)', sys.executable, '-I', '-c', HARN],
                                   input=json.dumps([src, name, cases]), capture_output=True, text=True, timeout=12, cwd=t, env={'PATH': '/usr/bin:/bin'})
            o, k = map(int, p.stdout.split()[-2:]); return o == k
        except Exception: return False
    T.append((name, 'code', prompt + RULE, g, f'{n} cases'))

def eval_expr(s):
    s = s.replace(' ', ''); i = 0
    def fac():
        nonlocal i
        if s[i] == '-': i += 1; return -fac()
        if s[i] == '(':
            i += 1; v = add(); i += 1; return v
        j = i
        while i < len(s) and s[i].isdigit(): i += 1
        return int(s[j:i])
    def mul():
        nonlocal i
        v = fac()
        while i < len(s) and s[i] in '*/':
            o = s[i]; i += 1; w = fac()
            if o == '*': v *= w
            elif w == 0: raise ZeroDivisionError
            else: q = abs(v) // abs(w); v = q if (v < 0) == (w < 0) else -q
        return v
    def add():
        nonlocal i
        v = mul()
        while i < len(s) and s[i] in '+-':
            o = s[i]; i += 1; w = mul(); v = v + w if o == '+' else v - w
        return v
    try: return add()
    except ZeroDivisionError: return None
def gexpr(r):
    def e(d):
        if d == 0 or r.random() < .25: return str(r.randint(0, 20))
        k = r.random()
        if k < .15: return '-' + ('(' + e(d - 1) + ')')
        if k < .4: return '(' + e(d - 1) + ')'
        return e(d - 1) + r.choice([' + ', '-', '*', ' / ']) + e(d - 1)
    return [e(4)]
code('eval_expr', 'Python 함수 eval_expr(s)를 작성해 줘. 음이 아닌 정수, + - * /, 괄호, 단항 마이너스, 공백으로 된 올바른 수식 문자열을 계산해 정수를 반환한다. 나눗셈은 0 방향으로 버림하고, 계산 중 0으로 나누면 None을 반환한다. 단항 마이너스는 *와 /보다 먼저 적용되고 연속될 수 있다. eval은 쓰지 마.', eval_expr, gexpr)
def justify(words, width):
    out, i = [], 0
    while i < len(words):
        j, l = i, 0
        while j < len(words) and l + len(words[j]) + (j - i) <= width: l += len(words[j]); j += 1
        w = words[i:j]
        if j == len(words) or len(w) == 1: out.append(' '.join(w).ljust(width))
        else:
            q, m = divmod(width - l, len(w) - 1)
            out.append(''.join(x + ' ' * (q + (k < m)) for k, x in enumerate(w[:-1])) + w[-1])
        i = j
    return out
code('justify', 'Python 함수 justify(words, width)를 작성해 줘. 단어를 순서대로 최대한 많이 넣어 줄을 만들고 각 줄을 정확히 width 글자로 양쪽 정렬한 문자열 리스트를 반환한다. 남는 공백은 왼쪽 간격부터 하나씩 더 배분한다. 마지막 줄과 단어가 하나뿐인 줄은 왼쪽 정렬하고 오른쪽을 공백으로 채운다. 빈 리스트면 빈 리스트를 반환한다. 모든 단어 길이는 width 이하다.', justify,
     lambda r: [[''.join(r.choice('abcdef') for _ in range(r.randint(1, 8))) for _ in range(r.randint(0, 14))], r.randint(8, 20)])
def lru(cap, ops):
    d, out = {}, []
    for t, op in enumerate(ops):
        for k in [k for k, v in d.items() if v[1] is not None and v[1] <= t]: del d[k]
        if op[0] == 'get':
            v = d.pop(op[1], None)
            if v is not None: d[op[1]] = v
            out.append(v[0] if v else None)
        else:
            _, k, v, ttl = op; d.pop(k, None)
            if len(d) >= cap: del d[next(iter(d))]
            d[k] = (v, None if ttl is None else t + ttl)
    return out
code('lru_ttl', 'Python 함수 lru_ttl(cap, ops)를 작성해 줘. ops의 i번째 연산은 시각 i에 실행된다. ["put", key, value, ttl]은 값을 저장하고(ttl이 정수면 시각 i+ttl부터 만료, None이면 만료 없음), 기존 키면 값과 만료 시각을 모두 바꾼다. ["get", key]는 값 또는 None을 결과에 추가한다. 매 연산 전에 만료된 항목을 먼저 제거한다. 새 키를 넣을 때 항목이 cap개면 가장 오래전에 사용(put 또는 성공한 get)된 항목을 제거한다. get 결과의 리스트를 반환한다. cap은 1 이상이다.', lambda c, o: lru(c, o),
     lambda r: [r.randint(1, 4), [['get', r.choice('abcde')] if r.random() < .5 else ['put', r.choice('abcde'), r.randint(1, 99), r.choice([None, None, 1, 2, 4, 7])] for _ in range(r.randint(1, 30))]])
def torus(g):
    if not g or not g[0]: return 0
    h, w = len(g), len(g[0]); seen, best = set(), 0
    for y in range(h):
        for x in range(w):
            if g[y][x] == '#' and (y, x) not in seen:
                st, c = [(y, x)], 0; seen.add((y, x))
                while st:
                    a, b = st.pop(); c += 1
                    for q in (((a + 1) % h, b), ((a - 1) % h, b), (a, (b + 1) % w), (a, (b - 1) % w)):
                        if g[q[0]][q[1]] == '#' and q not in seen: seen.add(q); st.append(q)
                best = max(best, c)
    return best
code('torus', "Python 함수 torus(grid)를 작성해 줘. grid는 '#'과 '.'로 된 같은 길이 문자열의 리스트다. 위아래와 좌우 끝이 서로 이어진 격자에서 상하좌우로 연결된 '#' 덩어리 중 가장 큰 것의 칸 수를 반환한다. '#'이 없거나 빈 격자면 0이다. 큰 격자도 있으니 재귀는 쓰지 마.", torus,
     lambda r: (lambda h, w, p: [[''.join('#' if r.random() < p else '.' for _ in range(w)) for _ in range(h)]])(r.randint(0, 9), r.randint(1, 9), r.choice([.2, .4, .6])))
def merge_edits(text, edits):
    out = text
    keep, end = [], -1
    for s, e, t in sorted(edits, key=lambda x: (x[0], x[1])):
        if 0 <= s <= e <= len(text) and s >= end: keep.append((s, e, t)); end = e
    for s, e, t in reversed(keep): out = out[:s] + t + out[e:]
    return out
code('apply_edits', 'Python 함수 apply_edits(text, edits)를 작성해 줘. edits는 [start, end, new] 리스트이고, 모두 원래 text 기준 위치에서 text[start:end]를 new로 바꾼다. 0 <= start <= end <= len(text)가 아닌 편집은 무시한다. 남은 편집을 (start, end) 오름차순으로 안정 정렬한 뒤 차례로 보면서, start가 직전에 채택한 편집의 end보다 작으면 버리고 아니면 채택한다. 채택한 편집을 모두 적용한 문자열을 반환한다. 같은 위치의 삽입이 여럿이면 정렬된 순서대로 이어진다.', merge_edits,
     lambda r: (lambda n: [''.join(r.choice('abcdefgh') for _ in range(n)), [[r.randint(-1, n), r.randint(0, n + 1), r.choice(['', 'X', 'YZ', '123'])] for _ in range(r.randint(0, 6))]])(r.randint(0, 14)))

def ko(name, prompt, g): T.append((name, 'korean', prompt, g, 'rule'))
def lines(a): return [l.strip() for l in a.strip().split('\n') if l.strip()]
ko('acrostic', '"겨울바다"로 4행시를 써 줘. 정확히 네 줄이고 각 줄은 순서대로 겨, 울, 바, 다로 시작한다. 각 줄은 공백 포함 15자 이상 25자 이하. 쉼표, 숫자, 영문, 제목, 설명은 쓰지 마.',
   lambda a: len(lines(a)) == 4 and all(l[0] == c and 15 <= len(l) <= 25 for l, c in zip(lines(a), '겨울바다')) and not re.search(r'[,，0-9A-Za-z]', a))
ko('wordcount', '등대지기에 대한 글을 정확히 다섯 문장으로 써 줘. 모든 문장은 "다."로 끝나고, "등대"라는 글자는 글 전체에 정확히 세 번 나온다. 마침표는 문장 끝에만 쓴다. 숫자, 영문, 따옴표, 제목은 쓰지 마.',
   lambda a: a.count('.') == 5 and len(re.findall(r'다\.', a)) == 5 and a.strip().endswith('다.') and a.count('등대') == 3 and not re.search(r'[0-9A-Za-z"“”\'‘’]', a))
SRC = '회의 기록: 12/3(목) 오후 2시 반 본사 3층, 참석 김하늘·박준·이서연. 박준은 병가로 불참 처리함. 예산은 1억 2천5백만 원에서 8% 삭감하기로 했고, 다음 회의는 2주 뒤 같은 요일 오전 10시.'
def js(a):
    m = re.search(r'\{.*\}', a, re.S)
    try: return json.loads(m[0]) == dict(start='2026-12-03T14:30', attendees=['김하늘', '이서연'], budget=115000000, next='2026-12-17T10:00')
    except Exception: return False
ko('extract', '아래 2026년 회의 기록을 JSON 객체 하나로만 정리해 줘. 키: start(YYYY-MM-DDTHH:MM), attendees(실제 참석자 이름 배열, 원문 순서), budget(삭감 후 예산, 원 단위 정수), next(다음 회의, YYYY-MM-DDTHH:MM).\n' + SRC, js)
ITEMS = [('사과', 3, 1200), ('배', 2, 2500), ('귤', 10, 300), ('감', 4, 900), ('포도', 1, 5400), ('딸기', 2, 4300), ('멜론', 1, 9800)]
srt = [f'{n}|{q*p:,}원' for n, q, p in sorted(ITEMS, key=lambda x: (-x[1] * x[2], x[0])) if q * p >= 3600]
ko('table', '품목(이름, 수량, 단가): ' + ', '.join(f'({n}, {q}, {p})' for n, q, p in ITEMS) + '. 금액=수량×단가가 3,600원 이상인 품목만, 금액이 큰 순서(같으면 이름 가나다순)로 한 줄에 하나씩 "이름|금액원" 형식(천 단위 쉼표)으로 출력해 줘. 다른 글은 쓰지 마.', lambda a: lines(a.replace(' ', '')) == srt)

if __name__ == '__main__':
    for n, k, p, g, w in T: print(k, n, w)
    print(len(T), 'tasks; knave solutions', kn)
    # sanity: reference code must pass its own grader, junk must fail
    import inspect
    for n, f in (('eval_expr', eval_expr), ('justify', justify), ('torus', torus), ('apply_edits', merge_edits), ('lru_ttl', lru)):
        s = inspect.getsource(f).replace('def ' + f.__name__, 'def ' + n, 1); g = [t for t in T if t[0] == n][0][3]
        print(n, 'ref passes', g('```python\n' + s + '```'), 'junk fails', not g('```python\ndef ' + n + '(*a): return None\n```'))
