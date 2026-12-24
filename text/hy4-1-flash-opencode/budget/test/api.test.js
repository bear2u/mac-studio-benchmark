import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { withServer, startServer, postEntry } from './helpers.js';

const validEntry = {
  date: '2026-01-15',
  type: 'expense',
  category: '식비',
  amount: 12000,
  memo: '점심',
};

test('빈 저장소에서 내역 조회와 요약은 0이다', async () => {
  await withServer(async ({ base }) => {
    const entries = await fetch(`${base}/api/entries`);
    assert.equal(entries.status, 200);
    assert.deepEqual(await entries.json(), []);

    const summary = await fetch(`${base}/api/summary`);
    assert.equal(summary.status, 200);
    assert.deepEqual(await summary.json(), { income: 0, expense: 0, balance: 0, byCategory: {} });
  });
});

test('추가한 항목을 반환하고 저장 파일에 보존한다', async () => {
  await withServer(async ({ base, dataFile }) => {
    const response = await postEntry(base, validEntry);
    assert.equal(response.status, 201);
    const created = await response.json();
    assert.match(created.id, /^.+$/);
    assert.deepEqual({ ...created, id: undefined }, { ...validEntry, id: undefined });

    const stored = JSON.parse(await fs.readFile(dataFile, 'utf8'));
    assert.equal(stored.length, 1);
    assert.equal(stored[0].id, created.id);
  });
});

test('memo를 생략하면 빈 문자열이 되고 카테고리는 앞뒤 공백이 정리된다', async () => {
  await withServer(async ({ base }) => {
    const response = await postEntry(base, {
      date: '2024-02-29',
      type: 'income',
      category: '  월급  ',
      amount: 3000000,
    });
    assert.equal(response.status, 201);
    const created = await response.json();
    assert.equal(created.memo, '');
    assert.equal(created.category, '월급');
  });
});

test('잘못된 입력은 400과 오류 메시지를 반환한다', async () => {
  await withServer(async ({ base }) => {
    const invalid = [
      { ...validEntry, amount: 0 },
      { ...validEntry, amount: -5 },
      { ...validEntry, amount: 12.5 },
      { ...validEntry, amount: '1000' },
      { ...validEntry, date: '2026-02-30' },
      { ...validEntry, date: '2026-13-01' },
      { ...validEntry, date: '2026-1-05' },
      { ...validEntry, date: '2025-02-29' },
      { ...validEntry, type: 'transfer' },
      { ...validEntry, category: '   ' },
      { ...validEntry, category: 123 },
      { ...validEntry, memo: 42 },
      null,
      [],
    ];
    for (const entry of invalid) {
      const response = await postEntry(base, entry);
      assert.equal(response.status, 400, `expected 400 for ${JSON.stringify(entry)}`);
      const body = await response.json();
      assert.equal(typeof body.error, 'string');
      assert.ok(body.error.length > 0);
    }

    const broken = await fetch(`${base}/api/entries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"date": "2026-01-01",',
    });
    assert.equal(broken.status, 400);
    assert.equal(typeof (await broken.json()).error, 'string');

    const badMonth = await fetch(`${base}/api/entries?month=2026-13`);
    assert.equal(badMonth.status, 400);
    const badSummaryMonth = await fetch(`${base}/api/summary?month=2026-1`);
    assert.equal(badSummaryMonth.status, 400);
  });
});

test('월 필터, 날짜 내림차순 정렬, 요약과 카테고리별 지출을 계산한다', async () => {
  await withServer(async ({ base }) => {
    const items = [
      { date: '2026-01-10', type: 'income', category: '월급', amount: 1000000 },
      { date: '2026-02-05', type: 'expense', category: '식비', amount: 15000, memo: '아침' },
      { date: '2026-02-01', type: 'expense', category: '식비', amount: 25000 },
      { date: '2026-02-20', type: 'expense', category: '교통', amount: 30000 },
      { date: '2026-02-28', type: 'income', category: '용돈', amount: 50000 },
    ];
    for (const item of items) {
      const response = await postEntry(base, item);
      assert.equal(response.status, 201);
    }

    const all = await (await fetch(`${base}/api/entries`)).json();
    assert.deepEqual(all.map((item) => item.date), [
      '2026-02-28', '2026-02-20', '2026-02-05', '2026-02-01', '2026-01-10',
    ]);

    const feb = await (await fetch(`${base}/api/entries?month=2026-02`)).json();
    assert.equal(feb.length, 4);
    assert.ok(feb.every((item) => item.date.startsWith('2026-02-')));

    const febSummary = await (await fetch(`${base}/api/summary?month=2026-02`)).json();
    assert.deepEqual(febSummary, {
      income: 50000,
      expense: 70000,
      balance: -20000,
      byCategory: { 식비: 40000, 교통: 30000 },
    });

    const allSummary = await (await fetch(`${base}/api/summary`)).json();
    assert.deepEqual(allSummary, {
      income: 1050000,
      expense: 70000,
      balance: 980000,
      byCategory: { 식비: 40000, 교통: 30000 },
    });
  });
});

test('전체 수정과 삭제, 없는 항목은 404', async () => {
  await withServer(async ({ base }) => {
    const created = await (await postEntry(base, validEntry)).json();
    const url = `${base}/api/entries/${encodeURIComponent(created.id)}`;

    const invalidUpdate = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...validEntry, amount: -1 }),
    });
    assert.equal(invalidUpdate.status, 400);

    const updated = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date: '2026-03-03',
        type: 'income',
        category: '상여',
        amount: 500000,
        memo: '보너스',
      }),
    });
    assert.equal(updated.status, 200);
    const body = await updated.json();
    assert.deepEqual(body, {
      id: created.id,
      date: '2026-03-03',
      type: 'income',
      category: '상여',
      amount: 500000,
      memo: '보너스',
    });

    const deleted = await fetch(url, { method: 'DELETE' });
    assert.equal(deleted.status, 204);
    assert.equal(await deleted.text(), '');

    const remaining = await (await fetch(`${base}/api/entries`)).json();
    assert.deepEqual(remaining, []);

    assert.equal((await fetch(url, { method: 'DELETE' })).status, 404);
    const missingUpdate = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(validEntry),
    });
    assert.equal(missingUpdate.status, 404);
  });
});

test('동시 POST로 항목이 사라지지 않고 서버 재시작 후에도 남는다', async () => {
  await withServer(async ({ base, dataFile }) => {
    const count = 25;
    const responses = await Promise.all(Array.from({ length: count }, (_, index) => postEntry(base, {
      ...validEntry,
      amount: index + 1,
    })));
    assert.ok(responses.every((response) => response.status === 201));
    const created = await Promise.all(responses.map((response) => response.json()));
    assert.equal(new Set(created.map((item) => item.id)).size, count);

    const entries = await (await fetch(`${base}/api/entries`)).json();
    assert.equal(entries.length, count);

    const restarted = await startServer(dataFile);
    try {
      const afterRestart = await (await fetch(`${restarted.base}/api/entries`)).json();
      assert.equal(afterRestart.length, count);
      const summary = await (await fetch(`${restarted.base}/api/summary`)).json();
      assert.equal(summary.expense, (count * (count + 1)) / 2);
    } finally {
      await restarted.close();
    }
  });
});

test('알 수 없는 API 경로와 메서드는 404/405를 반환한다', async () => {
  await withServer(async ({ base }) => {
    assert.equal((await fetch(`${base}/api/unknown`)).status, 404);
    assert.equal((await fetch(`${base}/api/entries`, { method: 'DELETE' })).status, 405);
    assert.equal((await fetch(`${base}/api/summary`, { method: 'POST', body: '{}' })).status, 405);
  });
});
