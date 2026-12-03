import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { captureSmokeManifest, verifyProduction } from './check-production.mjs';

const article = 'artykuly/najnowszy-artykul.html';
const built = {
  'index.html': '<h1>Poza Szumem</h1>',
  [article]: '<h1>Najnowszy artykuł</h1><p>Treść artykułu</p>',
  'feed.xml': '<rss><channel><item><link>https://pozaszumem.pl/' + article + '</link></item></channel></rss>',
  'sitemap.xml': '<urlset/>',
  'robots.txt': 'User-agent: *\nSitemap: https://pozaszumem.pl/sitemap.xml\n'
};

async function fixture(t, responseFor) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'poza-smoke-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  for (const [file, contents] of Object.entries({
    ...built, 'data/articles.json': JSON.stringify([{ slug: 'najnowszy-artykul' }])
  })) {
    const fullPath = path.join(root, file);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, contents);
  }
  const server = http.createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost');
    const page = url.pathname.slice(1) || 'index.html';
    response.end(responseFor?.(page, url) ?? built[page] ?? '');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  return { url: 'http://127.0.0.1:' + server.address().port + '/', manifest: await captureSmokeManifest(root) };
}

test('accepts the exact build, including the latest published article and RSS', async t => {
  const { url, manifest } = await fixture(t);
  assert.equal(await verifyProduction(url, manifest, { attempts: 1 }), article);
});

test('rejects a 200 fallback page returned for the newest article', async t => {
  const { url, manifest } = await fixture(t, page => page === article ? built['index.html'] : undefined);
  await assert.rejects(verifyProduction(url, manifest, { attempts: 1 }), /artykuly\/najnowszy-artykul\.html: does not match/);
});

test('rejects a stale feed and checks a new uncached URL on retry', async t => {
  const requestedVersions = [];
  const { url, manifest } = await fixture(t, (page, request) => {
    if (page !== 'feed.xml') return;
    requestedVersions.push(request.searchParams.get('__pages_verify'));
    return requestedVersions.length === 1 ? '<rss><channel/></rss>' : undefined;
  });
  assert.equal(await verifyProduction(url, manifest, { attempts: 2, retryDelay: 0 }), article);
  assert.equal(requestedVersions.length, 2);
  assert(requestedVersions.every(Boolean));
  assert.notEqual(...requestedVersions);
});
