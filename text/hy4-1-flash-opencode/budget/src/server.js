import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createStore } from './store.js';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const DEFAULT_DATA_FILE = path.join(ROOT_DIR, 'data', 'entries.json');
const MAX_BODY_BYTES = 1024 * 1024;

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'Cache-Control': 'no-store',
  });
  res.end(payload);
}

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCFullYear(year);
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

function isValidMonth(value) {
  return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

function validateEntry(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, '올바른 내역 데이터가 아닙니다.');
  }
  const { date, type, category, amount, memo } = body;
  if (!isValidDate(date)) throw new HttpError(400, '올바른 날짜가 아닙니다.');
  if (type !== 'income' && type !== 'expense') throw new HttpError(400, '올바른 유형이 아닙니다.');
  if (typeof category !== 'string' || category.trim() === '') {
    throw new HttpError(400, '카테고리를 입력해 주세요.');
  }
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new HttpError(400, '금액은 양의 정수여야 합니다.');
  }
  if (memo !== undefined && typeof memo !== 'string') {
    throw new HttpError(400, '메모는 문자열이어야 합니다.');
  }
  return {
    date,
    type,
    category: category.trim(),
    amount,
    memo: memo ?? '',
  };
}

async function readJsonBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new HttpError(400, '요청 본문이 너무 큽니다.');
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new HttpError(400, '잘못된 JSON입니다.');
  }
}

function getMonthFilter(searchParams) {
  if (!searchParams.has('month')) return null;
  const month = searchParams.get('month');
  if (!isValidMonth(month)) throw new HttpError(400, '올바른 월 형식이 아닙니다.');
  return month;
}

function filterByMonth(items, month) {
  return month ? items.filter((item) => item.date.startsWith(`${month}-`)) : items;
}

function sortedEntries(items) {
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => (a.item.date === b.item.date
      ? b.index - a.index
      : b.item.date.localeCompare(a.item.date)))
    .map(({ item }) => item);
}

function buildSummary(items) {
  const summary = { income: 0, expense: 0, balance: 0, byCategory: {} };
  for (const item of items) {
    if (item.type === 'income') {
      summary.income += item.amount;
    } else {
      summary.expense += item.amount;
      summary.byCategory[item.category] = (summary.byCategory[item.category] ?? 0) + item.amount;
    }
  }
  summary.balance = summary.income - summary.expense;
  return summary;
}

async function handleApi(req, res, pathname, searchParams, store) {
  const method = req.method;

  if (pathname === '/api/entries') {
    if (method === 'GET') {
      const month = getMonthFilter(searchParams);
      const items = await store.list();
      return sendJson(res, 200, sortedEntries(filterByMonth(items, month)));
    }
    if (method === 'POST') {
      const body = await readJsonBody(req);
      const item = { id: crypto.randomUUID(), ...validateEntry(body) };
      const created = await store.add(item);
      return sendJson(res, 201, created);
    }
    throw new HttpError(405, '허용되지 않는 메서드입니다.');
  }

  const entryMatch = /^\/api\/entries\/([^/]+)$/.exec(pathname);
  if (entryMatch) {
    let id;
    try {
      id = decodeURIComponent(entryMatch[1]);
    } catch {
      throw new HttpError(400, '잘못된 식별자입니다.');
    }
    if (method === 'PUT') {
      const existing = await store.get(id);
      if (!existing) throw new HttpError(404, '내역을 찾을 수 없습니다.');
      const body = await readJsonBody(req);
      const updated = await store.update(id, { id, ...validateEntry(body) });
      if (!updated) throw new HttpError(404, '내역을 찾을 수 없습니다.');
      return sendJson(res, 200, updated);
    }
    if (method === 'DELETE') {
      const removed = await store.remove(id);
      if (!removed) throw new HttpError(404, '내역을 찾을 수 없습니다.');
      res.writeHead(204);
      return res.end();
    }
    throw new HttpError(405, '허용되지 않는 메서드입니다.');
  }

  if (pathname === '/api/summary') {
    if (method !== 'GET') throw new HttpError(405, '허용되지 않는 메서드입니다.');
    const month = getMonthFilter(searchParams);
    const items = filterByMonth(await store.list(), month);
    return sendJson(res, 200, buildSummary(items));
  }

  throw new HttpError(404, '요청한 API를 찾을 수 없습니다.');
}

function resolveStaticPath(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  if (decoded.includes('\0') || decoded.includes('\\')) return null;
  if (decoded.split('/').includes('..')) return null;
  const resolved = path.resolve(PUBLIC_DIR, `.${decoded}`);
  if (resolved !== PUBLIC_DIR && !resolved.startsWith(`${PUBLIC_DIR}${path.sep}`)) return null;
  return resolved;
}

async function serveStatic(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    throw new HttpError(405, '허용되지 않는 메서드입니다.');
  }
  const filePath = resolveStaticPath(pathname);
  if (!filePath) throw new HttpError(400, '잘못된 경로입니다.');

  let target = filePath;
  try {
    const stats = await fs.stat(target);
    if (stats.isDirectory()) target = path.join(target, 'index.html');
    const content = await fs.readFile(target);
    const contentType = CONTENT_TYPES[path.extname(target)] ?? 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': content.length,
      'Cache-Control': 'no-store',
    });
    res.end(req.method === 'HEAD' ? undefined : content);
  } catch (err) {
    if (err.code === 'ENOENT' || err.code === 'ENOTDIR') {
      throw new HttpError(404, '파일을 찾을 수 없습니다.');
    }
    throw err;
  }
}

export function createServer({ dataFile } = {}) {
  const store = createStore(dataFile ?? process.env.DATA_FILE ?? DEFAULT_DATA_FILE);
  return http.createServer((req, res) => {
    (async () => {
      let url;
      try {
        url = new URL(req.url ?? '/', 'http://127.0.0.1');
      } catch {
        throw new HttpError(400, '잘못된 요청입니다.');
      }
      if (url.pathname.startsWith('/api/')) {
        await handleApi(req, res, url.pathname, url.searchParams, store);
      } else {
        await serveStatic(req, res, url.pathname);
      }
    })().catch((err) => {
      if (res.headersSent) {
        res.destroy();
        return;
      }
      if (err instanceof HttpError) {
        sendJson(res, err.status, { error: err.message });
      } else {
        console.error(err);
        sendJson(res, 500, { error: '서버 오류가 발생했습니다.' });
      }
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const port = Number(process.env.PORT ?? 4310);
  createServer().listen(port, '127.0.0.1', () => {
    console.log(`가계부 서버: http://127.0.0.1:${port}`);
  });
}
