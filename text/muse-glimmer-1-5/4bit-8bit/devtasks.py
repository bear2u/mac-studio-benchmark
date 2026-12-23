"""Six development tasks: starting files, the prompt OpenCode receives, and hidden checks run afterwards."""
import textwrap as tw
D = lambda s: tw.dedent(s).lstrip('\n')
T = {}
COMMON = '\n\n작업은 현재 폴더 안에서만 하고, 추가 패키지는 설치하지 마. 다 고친 뒤 직접 실행해서 확인하고 끝내.'

# 1 ---------------------------------------------------------------- bug fixing across files
T['bugfix'] = dict(title='여러 파일의 버그 수정', prompt='''이 폴더의 shop 패키지는 장바구니 금액을 계산하는데 결과가 규칙과 다르다. RULES.md를 읽고 코드에서 규칙과 다른 부분을 모두 찾아 고쳐 줘. tests/의 기존 테스트는 일부만 검사하니 규칙 전체를 기준으로 고쳐야 한다. 공개 함수의 이름과 인자는 바꾸지 말고, 테스트 파일도 수정하지 마.''' + COMMON, files={
'RULES.md': D('''
    # 금액 규칙
    1. 모든 금액은 원 단위 정수다. 부동소수점 오차가 있으면 안 된다.
    2. `line_total(price, qty, rate)`: price*qty에서 rate%(정수 0~100)를 할인한다. 할인액은 원 미만을 버린다.
    3. 수량이 10개 이상이면 `bulk_rate(qty)`는 5, 50개 이상이면 12, 그 미만은 0이다. 상품 할인율과 수량 할인율 중 큰 쪽 하나만 적용한다.
    4. `Cart.add`로 같은 sku를 다시 담으면 수량을 합친다. 수량이 1보다 작으면 ValueError다. 장바구니마다 내용은 서로 독립이다.
    5. 쿠폰은 상품 합계(할인 후)가 min_total 이상일 때만 적용하고, 할인액은 상품 합계를 넘지 않는다.
    6. 배송비는 쿠폰 적용 후 금액이 50,000원 이상이면 0원, 아니면 3,000원이다. 빈 장바구니의 배송비는 0원이다.
    7. `Cart.total()`은 몇 번을 불러도 같은 값을 돌려주고 장바구니를 바꾸지 않는다.
    '''),
'shop/__init__.py': 'from .cart import Cart\nfrom .pricing import line_total, bulk_rate\n',
'shop/pricing.py': D('''
    def bulk_rate(qty):
        if qty > 50:
            return 12
        if qty > 10:
            return 5
        return 0


    def line_total(price, qty, rate):
        return int(price * qty * (1 - rate / 100))


    def shipping(amount):
        return 0 if amount > 50000 else 3000
    '''),
'shop/cart.py': D('''
    from .pricing import line_total, bulk_rate, shipping


    class Cart:
        def __init__(self, items=[]):
            self.items = items
            self.coupon = None

        def add(self, sku, price, qty=1, rate=0):
            if qty < 0:
                raise ValueError("qty")
            for item in self.items:
                if item["sku"] == sku:
                    item["qty"] = qty
                    return
            self.items.append({"sku": sku, "price": price, "qty": qty, "rate": rate})

        def set_coupon(self, amount, min_total=0):
            self.coupon = (amount, min_total)

        def subtotal(self):
            total = 0
            for item in self.items:
                item["rate"] = item["rate"] + bulk_rate(item["qty"])
                total += line_total(item["price"], item["qty"], item["rate"])
            return total

        def total(self):
            amount = self.subtotal()
            if self.coupon and amount > self.coupon[1]:
                amount -= self.coupon[0]
            return amount + shipping(amount)
    '''),
'tests/test_shop.py': D('''
    import unittest
    from shop import Cart, line_total


    class TestShop(unittest.TestCase):
        def test_simple(self):
            c = Cart()
            c.add("a", 1000, 2)
            self.assertEqual(c.total(), 5000)

        def test_same_sku(self):
            c = Cart()
            c.add("a", 1000, 2)
            c.add("a", 1000, 3)
            self.assertEqual(c.subtotal(), 5000)

        def test_rate(self):
            self.assertEqual(line_total(999, 1, 10), 900)


    if __name__ == "__main__":
        unittest.main()
    '''), 'tests/__init__.py': ''}, check=('python', D('''
    import random
    from shop import Cart, line_total, bulk_rate
    def ok(n, f):
        try: r = bool(f())
        except Exception as e: r = False
        print(('PASS ' if r else 'FAIL ') + n)
    def cart(*a, coupon=None):
        c = Cart()
        for x in a: c.add(*x)
        if coupon: c.set_coupon(*coupon)
        return c
    ok('할인액 버림', lambda: line_total(999, 1, 10) == 900 and line_total(1, 1, 50) == 1)
    r = random.Random(4)
    ok('정수 계산 2천 건', lambda: all(line_total(p, q, k) == p*q - p*q*k//100 and type(line_total(p, q, k)) is int for p, q, k in ((r.randint(1, 10**12), r.randint(1, 999), r.randint(0, 100)) for _ in range(2000))))
    ok('수량 할인 경계', lambda: [bulk_rate(x) for x in (1, 9, 10, 49, 50, 51)] == [0, 0, 5, 5, 12, 12])
    ok('큰 할인율 하나만', lambda: cart(('a', 1000, 10, 3)).subtotal() == 9500 and cart(('a', 1000, 10, 20)).subtotal() == 8000)
    ok('같은 상품 합치기', lambda: cart(('a', 1000, 4), ('a', 1000, 6)).subtotal() == 9500)
    def bad(q):
        try: Cart().add('a', 1, q)
        except ValueError: return True
        return False
    ok('잘못된 수량', lambda: bad(0) and bad(-1))
    def indep():
        a = Cart(); a.add('x', 1, 1); return not Cart().items
    ok('장바구니 독립', indep)
    ok('쿠폰 최소 금액 경계', lambda: cart(('a', 10000, 1), coupon=(1000, 10000)).total() == 12000 and cart(('a', 9999, 1), coupon=(1000, 10000)).total() == 12999)
    ok('쿠폰 상한', lambda: cart(('a', 500, 1), coupon=(9000, 0)).total() == 3000)
    ok('무료 배송 경계', lambda: cart(('a', 50000, 1)).total() == 50000 and cart(('a', 49999, 1)).total() == 52999 and cart(('a', 52000, 1), coupon=(3000, 0)).total() == 52000)
    ok('빈 장바구니', lambda: Cart().total() == 0)
    def twice():
        c = cart(('a', 1000, 12, 2)); return c.total() == c.total() == c.total()
    ok('반복 호출', twice)
    ''')))

# 2 ---------------------------------------------------------------- feature work on an existing CLI
T['feature'] = dict(title='기존 CLI에 기능 추가', prompt='''todo.py는 JSON 파일에 할 일을 저장하는 CLI다. 기존 명령의 동작과 출력은 그대로 두고 다음을 추가해 줘.
1) `add`에 `--due YYYY-MM-DD`와 `--tag 이름`(여러 번 사용 가능). 날짜가 올바르지 않으면 표준 오류에 메시지를 쓰고 종료 코드 2, 저장하지 않는다.
2) `list`에 `--tag 이름`(그 태그가 있는 것만), `--overdue --today YYYY-MM-DD`(마감일이 today보다 이르고 완료되지 않은 것만), `--sort due`(마감일 오름차순, 마감일이 없으면 뒤, 같으면 id 순). 옵션은 함께 쓸 수 있다.
3) list 한 줄 형식은 기존 형식 뒤에 마감일이 있으면 ` (due YYYY-MM-DD)`, 이어서 태그가 있으면 추가한 순서대로 ` #태그`를 붙인다.
4) `undo`: 마지막으로 데이터를 바꾼 명령(add, done, rm) 하나를 되돌린다. 연속으로 여러 번 되돌릴 수 있고, 별도 실행 사이에도 유지돼야 한다. 되돌릴 것이 없으면 `nothing to undo`를 출력하고 종료 코드 1. 성공하면 `undone`을 출력한다.
5) 예전 버전이 만든 데이터 파일도 그대로 읽혀야 한다.
데이터 파일 경로는 지금처럼 환경 변수 TODO_FILE이다. 추가 상태를 저장해야 하면 같은 파일이나 같은 폴더에 둬.''' + COMMON, files={
'todo.py': D('''
    import argparse
    import json
    import os
    import sys

    PATH = os.environ.get("TODO_FILE", "todo.json")


    def load():
        if not os.path.exists(PATH):
            return {"next": 1, "items": []}
        with open(PATH, encoding="utf-8") as f:
            return json.load(f)


    def save(data):
        with open(PATH, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)


    def find(data, item_id):
        for item in data["items"]:
            if item["id"] == item_id:
                return item
        print("not found", file=sys.stderr)
        sys.exit(1)


    def main(argv=None):
        p = argparse.ArgumentParser(prog="todo")
        sub = p.add_subparsers(dest="cmd", required=True)
        a = sub.add_parser("add")
        a.add_argument("text")
        sub.add_parser("list")
        d = sub.add_parser("done")
        d.add_argument("id", type=int)
        r = sub.add_parser("rm")
        r.add_argument("id", type=int)
        args = p.parse_args(argv)
        data = load()
        if args.cmd == "add":
            item = {"id": data["next"], "text": args.text, "done": False}
            data["next"] += 1
            data["items"].append(item)
            save(data)
            print(f"added {item['id']}")
        elif args.cmd == "list":
            for item in data["items"]:
                print(f"{item['id']} [{'x' if item['done'] else ' '}] {item['text']}")
        elif args.cmd == "done":
            find(data, args.id)["done"] = True
            save(data)
            print(f"done {args.id}")
        elif args.cmd == "rm":
            data["items"].remove(find(data, args.id))
            save(data)
            print(f"removed {args.id}")


    if __name__ == "__main__":
        main()
    ''')}, check=('python', D('''
    import subprocess, sys, os, tempfile, json
    def new(seed=None):
        d = tempfile.mkdtemp(dir=os.environ['CHECK_TMP']); f = os.path.join(d, 'data.json')
        if seed is not None: json.dump(seed, open(f, 'w'))
        def run(*a):
            p = subprocess.run([sys.executable, 'todo.py', *a], capture_output=True, text=True, env={**os.environ, 'TODO_FILE': f}, timeout=10)
            return p.returncode, p.stdout.rstrip('\\n'), p.stderr
        return run
    def ok(n, f):
        try: r = bool(f())
        except Exception: r = False
        print(('PASS ' if r else 'FAIL ') + n)
    def basic():
        t = new(); a = t('add', '우유 사기'); t('add', 'b'); d = t('done', '2'); l = t('list')
        return a[:2] == (0, 'added 1') and d[1] == 'done 2' and l[1] == '1 [ ] 우유 사기\\n2 [x] b' and t('rm', '1')[1] == 'removed 1' and t('done', '9')[0] == 1
    ok('기존 동작 유지', basic)
    def fmt():
        t = new(); t('add', 'a', '--due', '2026-12-30', '--tag', 'work', '--tag', 'home'); t('add', 'b', '--tag', 'x'); t('add', 'c', '--due', '2026-01-02')
        return t('list')[1] == '1 [ ] a (due 2026-12-30) #work #home\\n2 [ ] b #x\\n3 [ ] c (due 2026-01-02)'
    ok('마감일과 태그 형식', fmt)
    def bad():
        t = new(); r = [t('add', 'a', '--due', x) for x in ('2026-02-30', 'tomorrow', '2026-13-01')]
        return all(x[0] == 2 and x[2].strip() for x in r) and t('list')[1] == '' and t('add', 'ok')[1] == 'added 1'
    ok('잘못된 날짜 거부', bad)
    def many():
        t = new(); t('add', 'a', '--due', '2026-05-05', '--tag', 'w'); t('add', 'b', '--tag', 'w'); t('add', 'c', '--due', '2026-05-01', '--tag', 'w'); t('add', 'd', '--due', '2026-05-01'); t('add', 'e', '--due', '2026-05-01', '--tag', 'w')
        return t
    ids = lambda r: [int(x.split()[0]) for x in r[1].split('\\n') if x]
    ok('태그 필터', lambda: ids(many()('list', '--tag', 'w')) == [1, 2, 3, 5])
    ok('마감일 정렬', lambda: ids(many()('list', '--sort', 'due')) == [3, 4, 5, 1, 2])
    def over():
        t = many(); t('done', '4'); return ids(t('list', '--overdue', '--today', '2026-05-05')) == [3, 5] and ids(t('list', '--overdue', '--today', '2026-05-01')) == []
    ok('지난 마감일', over)
    ok('옵션 조합', lambda: ids(many()('list', '--tag', 'w', '--overdue', '--today', '2026-05-09', '--sort', 'due')) == [3, 5, 1])
    def undo():
        t = new(); t('add', 'a'); t('add', 'b'); t('done', '1'); t('rm', '2')
        s = [t('undo')[:2], t('list')[1], t('undo')[:2], t('list')[1], t('undo')[0], t('list')[1], t('undo')[0], t('list')[1], t('undo')[:2]]
        return s == [(0, 'undone'), '1 [x] a\\n2 [ ] b', (0, 'undone'), '1 [ ] a\\n2 [ ] b', 0, '1 [ ] a', 0, '', (1, 'nothing to undo')]
    ok('연속 되돌리기', undo)
    def undo2():
        t = new(); t('add', 'a'); t('list'); t('done', '7'); t('undo'); return t('list')[1] == '' and t('add', 'z')[1] == 'added 1'
    ok('실패한 명령은 기록 안 함', undo2)
    old = {'next': 4, 'items': [{'id': 1, 'text': 'old', 'done': False}, {'id': 3, 'text': 'x', 'done': True}]}
    def legacy():
        t = new(old); return t('list')[1] == '1 [ ] old\\n3 [x] x' and t('list', '--sort', 'due', '--tag', 'q')[:2] == (0, '') and t('rm', '1')[0] == 0 and t('undo')[0] == 0 and t('list')[1] == '1 [ ] old\\n3 [x] x'
    ok('예전 데이터 파일', legacy)
    ''')))

# 3 ---------------------------------------------------------------- greenfield from a spec
T['cron'] = dict(title='명세만 보고 모듈 새로 작성', prompt='''Python 표준 라이브러리만 써서 cron.py를 새로 작성해 줘. 함수는 두 개다.
`next_run(expr, after)`: expr은 "분 시 일 월 요일" 5필드 cron 식, after는 시간대 없는 datetime. after보다 엄격히 뒤인, 조건에 맞는 첫 시각(초와 마이크로초는 0)을 반환한다. 앞으로 8년 안에 없으면 None.
`next_runs(expr, after, n)`: 이어지는 n개를 리스트로 반환한다(없으면 있는 만큼).
필드 문법: `*`, 숫자, 범위 `a-b`, 목록 `a,b-c`, 간격 `*/n`, `a-b/n`, `a/n`(a부터 최댓값까지 n 간격). 월은 JAN~DEC, 요일은 SUN~SAT 이름을 대소문자 구분 없이 쓸 수 있고 범위에도 쓸 수 있다. 요일은 0~7이며 0과 7은 모두 일요일이다.
일과 요일이 둘 다 `*`로 시작하지 않으면 둘 중 하나만 맞아도 실행한다. 그 밖에는 둘 다 맞아야 한다.
필드 수가 다르거나, 값이 범위를 벗어나거나, a>b이거나, 간격이 1보다 작거나, 문법이 틀리면 ValueError. 2월 29일처럼 드문 일정도 빠르게(1초 안에) 찾아야 한다.
test_cron.py에 unittest도 작성해 줘.''' + COMMON, files={}, check=('python', D('''
    import time, random
    from datetime import datetime as dt, timedelta
    from cron import next_run, next_runs
    def ok(n, f):
        try: r = bool(f())
        except Exception: r = False
        print(('PASS ' if r else 'FAIL ') + n)
    b = dt(2026, 12, 23, 11, 30, 15, 7)
    N = lambda e, a=b: next_run(e, a)
    ok('기본과 초 버림', lambda: N('* * * * *') == dt(2026, 12, 23, 11, 31) and N('30 11 * * *') == dt(2026, 12, 24, 11, 30))
    ok('엄격히 이후', lambda: next_run('0 0 * * *', dt(2026, 1, 1)) == dt(2026, 1, 2))
    ok('간격과 목록', lambda: next_runs('5/20 9-17/4,23 * * *', b, 5) == [dt(2026, 12, 23, 13, 5), dt(2026, 12, 23, 13, 25), dt(2026, 12, 23, 13, 45), dt(2026, 12, 23, 17, 5), dt(2026, 12, 23, 17, 25)])
    ok('이름과 범위', lambda: N('0 9 * jan-Mar mon-FRI') == dt(2027, 1, 1, 9) and N('0 9 * * fri') == dt(2026, 12, 25, 9))
    ok('일요일 0과 7', lambda: N('0 0 * * 0') == N('0 0 * * 7') == dt(2026, 12, 27) and N('0 0 * * 5-7') == dt(2026, 12, 25))
    ok('일 또는 요일', lambda: next_runs('0 0 13 * 5', dt(2026, 11, 1), 4) == [dt(2026, 11, 6), dt(2026, 11, 13), dt(2026, 11, 20), dt(2026, 11, 27)] and next_runs('0 0 1,2 * 3', dt(2026, 12, 23), 3) == [dt(2026, 12, 30), dt(2027, 1, 1), dt(2027, 1, 2)])
    ok('별표로 시작하면 둘 다', lambda: N('0 0 */2 * 1') == dt(2027, 1, 11) and N('0 0 13 * */5') == dt(2027, 6, 13))
    def leap():
        t = time.time(); r = N('0 0 29 2 *'); return r == dt(2028, 2, 29) and N('0 0 31 2 *') is None and time.time() - t < 2
    ok('윤일과 없는 날짜', leap)
    def bad(e):
        try: next_run(e, b)
        except ValueError: return True
        except Exception: return False
        return False
    ok('잘못된 식 거부', lambda: all(map(bad, ['* * * *', '* * * * * *', '60 * * * *', '* 24 * * *', '* * 0 * *', '* * * 13 *', '* * * * 8', '5-1 * * * *', '*/0 * * * *', 'a * * * *', '1,,2 * * * *', '', '* * * FOO *', '1- * * * *'])))
    ok('없으면 짧은 목록', lambda: next_runs('0 0 30 2 *', b, 3) == [])
    def brute():
        r = random.Random(5)
        for _ in range(40):
            m, h = sorted(r.sample(range(60), 2)), r.randrange(24); wd = r.randrange(7); e = f'{m[0]},{m[1]} {h} * * {wd}'; a = dt(2026, 1, 1) + timedelta(minutes=r.randrange(500000)); t = a.replace(second=0) + timedelta(minutes=1)
            while not (t.minute in m and t.hour == h and (t.weekday() + 1) % 7 == wd): t += timedelta(minutes=1)
            if next_run(e, a) != t: return False
        return True
    ok('무작위 40건 대조', brute)
    ''')))

# 4 ---------------------------------------------------------------- performance refactor
T['perf'] = dict(title='결과를 유지하며 느린 코드 개선', prompt='''report.py는 접속 기록으로 보고서를 만드는데 기록이 많으면 너무 느리다. 결과(값, 순서, 자료형)를 완전히 똑같이 유지하면서, 기록 20만 건을 3초 안에 처리하도록 고쳐 줘. 함수 이름과 인자는 그대로 두고 입력을 바꾸지 마. bench.py로 속도를 볼 수 있다.''' + COMMON, files={
'report.py': D('''
    def build_report(events, window=300):
        """events: list of (timestamp int, user str, page str), in any order."""
        ordered = []
        for e in events:
            i = 0
            while i < len(ordered) and ordered[i][0] <= e[0]:
                i += 1
            ordered.insert(i, e)

        users = []
        for e in ordered:
            if e[1] not in users:
                users.append(e[1])

        sessions = []
        for u in users:
            mine = [e for e in ordered if e[1] == u]
            current = []
            for e in mine:
                if current and e[0] - current[-1][0] > window:
                    sessions = sessions + [(u, current[0][0], current[-1][0], len(current))]
                    current = []
                current = current + [e]
            sessions = sessions + [(u, current[0][0], current[-1][0], len(current))]

        pages = []
        for e in ordered:
            if e[2] not in [p[0] for p in pages]:
                visitors = []
                hits = 0
                for x in ordered:
                    if x[2] == e[2]:
                        hits += 1
                        if x[1] not in visitors:
                            visitors.append(x[1])
                pages.append((e[2], hits, len(visitors)))
        pages.sort(key=lambda p: -p[1])

        peak = 0
        peak_at = None
        for e in ordered:
            active = len(set(x[1] for x in ordered if e[0] - window < x[0] <= e[0]))
            if active > peak:
                peak = active
                peak_at = e[0]

        return {"sessions": sessions, "pages": pages, "peak": (peak, peak_at)}
    '''),
'bench.py': D('''
    import random
    import sys
    import time
    from report import build_report

    n = int(sys.argv[1]) if len(sys.argv) > 1 else 1000
    r = random.Random(1)
    events = [(r.randrange(n * 5), f"u{r.randrange(n // 10 + 1)}", f"/p{r.randrange(n // 20 + 1)}") for _ in range(n)]
    t = time.time()
    build_report(events)
    print(n, "events", round(time.time() - t, 2), "s")
    ''')}, check=('python', None))   # filled below: needs the original as a reference

T['perf']['check'] = ('python', 'REF = ' + repr(T['perf']['files']['report.py']) + '\n' + D('''

    import random, time
    ns = {}; exec(REF, ns); ref = ns['build_report']
    from report import build_report
    def ok(n, f):
        try: r = bool(f())
        except Exception: r = False
        print(('PASS ' if r else 'FAIL ') + n)
    def ev(r, n, t, u, p): return [(r.randrange(t), f'u{r.randrange(u)}', f'/p{r.randrange(p)}') for _ in range(n)]
    def same(cases): return all(repr(build_report(list(e), **k)) == repr(ref(list(e), **k)) for e, k in cases)
    r = random.Random(8)
    ok('무작위 60건 동일', lambda: same([(ev(r, r.randint(1, 60), r.choice([20, 500, 5000]), 6, 5), {}) for _ in range(60)]))
    ok('같은 시각이 많은 입력', lambda: same([(ev(r, 50, 4, 9, 9), dict(window=w)) for w in (1, 2, 3) for _ in range(10)]))
    ok('다른 window 값', lambda: same([(ev(r, 60, 200, 7, 4), dict(window=w)) for w in (0, 1, 7, 50, 1000)]))
    ok('빈 입력', lambda: same([([], {})]))
    def pure():
        e = ev(r, 40, 100, 5, 5); c = list(e); build_report(e); return e == c
    ok('입력 보존', pure)
    def fast(u, p, t):
        e = ev(random.Random(3), 200000, t, u, p); s = time.time(); build_report(e); return time.time() - s < 3
    ok('20만 건 · 사용자 많음', lambda: fast(20000, 10000, 10**6))
    ok('20만 건 · 한 사용자 집중', lambda: fast(2, 3, 10**5))
    ok('20만 건 · 시각 밀집', lambda: fast(50000, 50, 600))
    '''))

# 5 ---------------------------------------------------------------- JavaScript module with tests
T['js'] = dict(title='자바스크립트 템플릿 엔진', prompt='''Node.js 내장 기능만 써서 template.mjs를 만들어 줘. `export function render(template, data)`는 문자열을 반환한다.
- `{{ path }}`: a.b.0.c 같은 점 경로의 값을 HTML 이스케이프(& < > " ')해 넣는다. undefined와 null은 빈 문자열, 0과 false는 그대로 출력.
- `{{{ path }}}`: 이스케이프 없이 넣는다.
- `{{#if path}}...{{else}}...{{/if}}`: 거짓 같은 값과 빈 배열은 거짓이다. else는 생략할 수 있다.
- `{{#each path}}...{{else}}...{{/each}}`: 배열을 반복한다. 안에서 `this`는 현재 항목, `@index`는 0부터의 순번, `../`는 바깥 범위다. 항목에 없는 이름은 바깥에서 자동으로 찾지 않는다. 배열이 비었거나 없으면 else 부분을 출력한다. `@index`와 `this.x`는 if 조건에도 쓸 수 있다. if 블록은 새 범위를 만들지 않는다.
- `{{! 주석 }}`은 출력하지 않는다. 태그 안쪽의 앞뒤 공백은 무시한다. 블록은 여러 겹으로 중첩된다.
- 상속된 속성(constructor, __proto__, toString 등)은 읽지 못하고 빈 값으로 본다.
- 블록이 닫히지 않거나 짝이 맞지 않으면 줄 번호(1부터)를 담은 `line` 속성이 있는 Error를 던진다. 짝이 맞지 않는 닫는 태그는 그 태그의 줄, 닫히지 않은 블록은 여는 태그의 줄이다.
- eval이나 new Function은 쓰지 마. 데이터에 들어 있는 `{{ }}`는 다시 해석하지 않는다.
template.test.mjs에 node:test 테스트도 작성해 줘.''' + COMMON, files={'package.json': '{\n  "name": "template",\n  "type": "module",\n  "scripts": { "test": "node --test" }\n}\n'}, check=('node', D('''
    const { render: R } = await import(process.cwd() + '/template.mjs');
    import fs from 'node:fs';
    const ok = (n, f) => { let r = false; try { r = !!f(); } catch {} console.log((r ? 'PASS ' : 'FAIL ') + n); };
    const err = (t, l) => { try { R(t, {}); return false; } catch (e) { return e instanceof Error && e.line === l; } };
    ok('경로와 이스케이프', () => R('{{ a.b.0.c }}|{{x}}|{{{x}}}', { a: { b: [{ c: 5 }] }, x: `<&">'` }).replace(/&#0?39;|&#x27;|&apos;/gi, 'Q').replace('&#34;', '&quot;') === `5|&lt;&amp;&quot;&gt;Q|<&">'`);
    ok('빈 값과 0, false', () => R('[{{a}}][{{b}}][{{c}}][{{d}}][{{e.f.g}}]', { a: 0, b: false, c: null }) === '[0][false][][][]');
    ok('조건과 빈 배열', () => R('{{#if a}}A{{else}}B{{/if}}{{#if b}}C{{/if}}{{#if c}}D{{else}}E{{/if}}', { a: [], b: 1, c: 0 }) === 'BCE');
    ok('반복, 순번, 바깥 범위', () => R('{{#each u}}{{@index}}:{{name}}-{{../t}}-{{t}};{{/each}}', { t: 'T', u: [{ name: 'a' }, { name: 'b', t: 'z' }] }) === '0:a-T-;1:b-T-z;');
    ok('this와 중첩 반복', () => R('{{#each r}}{{#each this}}{{this}}{{#if @index}}!{{/if}}{{../../s}}{{/each}}/{{/each}}', { s: '.', r: [[1, 2], [3]] }) === '1.2!./3./');
    ok('반복 else', () => R('{{#each a}}x{{else}}none{{/each}}{{#each b}}x{{else}}no{{/each}}', { a: [] }) === 'noneno');
    ok('if 안에서 바깥 범위', () => R('{{#each a}}{{#if this.v}}{{v}}{{../k}}{{else}}{{#if ../k}}K{{/if}}{{/if}}{{/each}}', { k: 7, a: [{ v: 1 }, { v: 0 }] }) === '17K');
    ok('주석과 공백', () => R('a{{! hi }}b{{   x   }}{{#if   x }}y{{/if }}', { x: 1 }) === 'ab1y');
    ok('상속 속성 차단', () => R('[{{constructor}}][{{a.__proto__}}][{{a.toString}}][{{#if a.constructor}}bad{{/if}}]', { a: {} }) === '[][][][]');
    ok('데이터를 다시 해석하지 않음', () => R('{{{a}}}{{b}}', { a: '{{b}}', b: '$&{{a}}' }) === '{{b}}$&amp;{{a}}');
    ok('오류 줄 번호', () => err('a\\n{{#if x}}\\nb', 2) && err('a\\n\\n{{/each}}', 3) && err('{{#if a}}\\n{{#each b}}\\n{{/if}}\\n{{/each}}', 3));
    ok('eval 사용 안 함', () => !/\\beval\\s*\\(|new\\s+Function/.test(fs.readFileSync('template.mjs', 'utf8')));
    ''')))

# 6 ---------------------------------------------------------------- web app, checked in Chrome
T['web'] = dict(title='칸반 보드 웹앱', prompt='''index.html 파일 하나로 칸반 보드를 만들어 줘. 외부 라이브러리, 글꼴, 네트워크 요청 없이 동작해야 하고 화면 문구는 한국어다. 디자인도 실제 서비스처럼 신경 써 줘. 폭 390px 휴대폰에서도 가로로 넘치지 않아야 한다.
- 열은 세 개: 할 일, 진행 중, 완료. 각 열은 data-testid="col-todo", "col-doing", "col-done"이고, 안에 카드 개수를 숫자만 보여 주는 data-testid="count" 요소가 있다.
- 추가: data-testid="new-title" 입력란과 data-testid="add" 버튼. Enter로도 추가된다. 앞뒤 공백은 지우고, 비어 있으면 추가하지 않는다. 새 카드는 할 일 열의 맨 아래에 들어가고 입력란은 비워진다.
- 카드는 data-testid="card"이고 안에 제목 data-testid="title", 버튼 data-testid="prev", "next", "delete"가 있다. prev와 next는 옆 열의 맨 아래로 옮긴다. 첫 열의 prev와 마지막 열의 next는 disabled다.
- 제목을 두 번 클릭하면 data-testid="edit" 입력란으로 바뀌고 Enter로 저장, Escape로 취소한다. 빈 제목은 저장하지 않고 원래 제목을 유지한다.
- 검색: data-testid="search"에 입력하면 제목에 그 글자가 들어 있는(대소문자 무시) 카드만 보인다. 개수는 전체 기준으로 유지한다.
- 새로고침해도 카드와 위치, 순서가 유지된다(localStorage). 제목에 HTML이 들어 있어도 글자 그대로 보여야 한다.
- 마우스로 카드를 끌어 다른 열로 옮길 수도 있다(HTML5 드래그 앤 드롭).
브라우저를 띄울 수는 없으니 코드를 꼼꼼히 검토해 줘.''' + COMMON, files={}, check=('web', None))
