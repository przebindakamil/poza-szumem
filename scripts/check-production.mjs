import { createHash, randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

export async function captureSmokeManifest(root = '_site') {
  const [latest] = JSON.parse(await fs.readFile(path.join(root, 'data/articles.json'), 'utf8'));
  if (!latest || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(latest.slug)) {
    throw new Error('Cannot determine the latest built article');
  }
  const article = 'artykuly/' + latest.slug + '.html';
  const entries = [
    ['', 'index.html'],
    [article, article],
    ['feed.xml', 'feed.xml'],
    ['sitemap.xml', 'sitemap.xml'],
    ['robots.txt', 'robots.txt']
  ];
  return Object.fromEntries(await Promise.all(entries.map(async ([url, file]) => [
    url, sha256(await fs.readFile(path.join(root, file)))
  ])));
}

export async function verifyProduction(siteUrl, manifest, { attempts = 12, retryDelay = 5000 } = {}) {
  const origin = new URL(siteUrl);
  const articles = Object.keys(manifest).filter(key => /^artykuly\/[a-z0-9]+(?:-[a-z0-9]+)*\.html$/.test(key));
  const checked = ['', 'feed.xml', 'sitemap.xml', 'robots.txt', ...articles];
  if (articles.length !== 1 || checked.some(key => !/^[a-f\d]{64}$/.test(manifest[key] || ''))) {
    throw new Error('Invalid production manifest: expected hashes for homepage, latest article, RSS, sitemap and robots.txt');
  }
  const pages = [...checked, 'kategorie/', 'serie/', 'wybor-tygodnia.html', 'assets/share.png'];
  for (let attempt = 1; attempt <= attempts; attempt++) {
    // Change the URL per attempt as intermediary caches may ignore no-cache.
    const version = randomUUID();
    try {
      await Promise.all(pages.map(async page => {
        const expected = new URL(page, origin);
        expected.searchParams.set('__pages_verify', version);
        const label = page || '/';
        const response = await fetch(expected, {
          cache: 'no-store',
          headers: { 'cache-control': 'no-cache' },
          signal: AbortSignal.timeout(10000)
        });
        if (!response.ok) throw new Error(label + ': HTTP ' + response.status);
        const final = new URL(response.url);
        if (final.origin !== origin.origin || final.pathname !== expected.pathname) {
          throw new Error(label + ': unexpected redirect to ' + final.origin + final.pathname);
        }
        if (manifest[page]) {
          const actual = sha256(Buffer.from(await response.arrayBuffer()));
          if (actual !== manifest[page]) throw new Error(label + ': does not match the deployed build yet');
        } else {
          await response.body?.cancel();
        }
      }));
      return articles[0];
    } catch (error) {
      if (attempt === attempts) throw error;
      console.log('Waiting for Pages: ' + error.message);
      await sleep(retryDelay);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes('--capture')) {
    const value = JSON.stringify(await captureSmokeManifest());
    if (process.env.GITHUB_OUTPUT) await fs.appendFile(process.env.GITHUB_OUTPUT, 'manifest=' + value + '\n');
    else console.log(value);
  } else {
    const { siteUrl } = JSON.parse(await fs.readFile('content/editorial.json', 'utf8'));
    const manifest = process.env.PRODUCTION_SMOKE_MANIFEST
      ? JSON.parse(process.env.PRODUCTION_SMOKE_MANIFEST)
      : await captureSmokeManifest();
    const url = process.env.SITE_URL || siteUrl;
    const article = await verifyProduction(url, manifest);
    console.log('Production verified: ' + url + ' (including ' + article + ' and feed.xml)');
  }
}
