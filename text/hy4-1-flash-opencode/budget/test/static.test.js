import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { withServer, rawRequest } from './helpers.js';

test('루트와 정적 파일을 정상적으로 제공한다', async () => {
  await withServer(async ({ base }) => {
    const index = await fetch(`${base}/`);
    assert.equal(index.status, 200);
    assert.match(index.headers.get('content-type'), /text\/html/);
    const html = await index.text();
    assert.match(html, /<html lang="ko">/);

    const css = await fetch(`${base}/style.css`);
    assert.equal(css.status, 200);
    assert.match(css.headers.get('content-type'), /text\/css/);
    assert.match(await css.text(), /\.container/);

    const js = await fetch(`${base}/app.js`);
    assert.equal(js.status, 200);
    assert.match(js.headers.get('content-type'), /text\/javascript/);
    assert.match(await js.text(), /api\/entries/);

    assert.equal((await fetch(`${base}/missing.js`)).status, 404);
  });
});

test('경로 탈출 시도는 막고 외부 파일을 노출하지 않는다', async () => {
  await withServer(async ({ base, dir }) => {
    const secretFile = path.join(path.dirname(dir), `secret-${path.basename(dir)}.txt`);
    await fs.writeFile(secretFile, 'TOP_SECRET_VALUE', 'utf8');
    try {
      const encodedSecret = encodeURIComponent(secretFile);
      const attempts = [
        '/../package.json',
        '/%2e%2e/package.json',
        '/%2e%2e%2fpackage.json',
        `/..%2f${encodedSecret}`,
        `/%2e%2e${encodedSecret}`,
        `/%2e%2e/%2e%2e/${encodedSecret}`,
        '/%00/../package.json',
        '/\\..\\package.json',
      ];
      for (const target of attempts) {
        const response = await rawRequest(base, target);
        assert.ok(
          response.status === 400 || response.status === 404,
          `${target}: expected 400/404, got ${response.status}`,
        );
        assert.ok(!response.body.includes('TOP_SECRET_VALUE'), `${target} leaked secret`);
        assert.ok(!response.body.includes('"type": "module"'), `${target} leaked package.json`);
      }
    } finally {
      await fs.rm(secretFile, { force: true });
    }
  });
});
