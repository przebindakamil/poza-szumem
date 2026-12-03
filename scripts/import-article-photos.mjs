import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import sharp from 'sharp';
import { commonsFilePage, commonsPhotoUrl, licenseLink, photoSourcePath } from './article-photos.mjs';

const MAX_BYTES = 25_000_000;
const selected = new Set(process.argv.slice(2));
const files = (await fs.readdir('content')).filter(file => /^(?!_)[a-z0-9-]+\.md$/.test(file));
for (const slug of selected) if (!files.includes(slug + '.md')) throw new Error('Article not found: ' + slug);

async function getImage(source) {
  const request = { signal: AbortSignal.timeout(35_000), redirect: 'manual', headers: { 'User-Agent': 'PozaSzumem image importer (https://pozaszumem.pl/)' } };
  let url = commonsPhotoUrl(source);
  let response = await fetch(url, request);
  if ([301, 302, 303, 307, 308].includes(response.status)) {
    const location = response.headers.get('location');
    if (!location) throw new Error('Missing Wikimedia redirect');
    url = new URL(location, url);
    await response.body?.cancel();
    if (url.protocol !== 'https:' || url.host !== 'upload.wikimedia.org' || url.username || url.password) throw new Error('Unexpected image host');
    response = await fetch(url, request);
  }
  if (!response.ok || !/^image\/(?:jpeg|png|webp)(?:;|$)/i.test(response.headers.get('content-type') || '')) throw new Error('Wikimedia returned no supported image, HTTP ' + response.status);
  if (Number(response.headers.get('content-length')) > MAX_BYTES) throw new Error('Original exceeds import budget');
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > MAX_BYTES) throw new Error('Original exceeds import budget');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, size);
}

let failures = 0;
for (const file of files) {
  const slug = file.slice(0, -3);
  if (selected.size && !selected.has(slug)) continue;
  const { data } = matter(await fs.readFile(path.join('content', file), 'utf8'));
  if (!/^https:\/\//.test(data.image || '')) continue;
  try {
    commonsPhotoUrl(data.image);
    if (!data.imageAlt || !data.imageCredit || !commonsFilePage(data.imageSourceUrl) || !licenseLink(data.imageLicense || '')) {
      throw new Error('Missing alt text, attribution, source or supported license');
    }
    const target = photoSourcePath(data.image);
    if (await fs.stat(target).catch(error => { if (error.code !== 'ENOENT') throw error; return null; })) continue;
    const source = await getImage(data.image);
    const master = await sharp(source, { limitInputPixels: 70_000_000 }).autoOrient()
      .resize({ width: 1440, height: 1800, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 90, effort: 5 }).toBuffer();
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, master, { flag: 'wx' });
    console.log(`Imported ${slug}: ${target} (${master.length} bytes)`);
  } catch (error) {
    failures++;
    console.error(`${slug}: ${error.message}`);
  }
}
if (failures) process.exitCode = 1;
