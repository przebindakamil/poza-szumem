import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

export const PHOTO_BUDGET = 150_000;
const SOCIAL_BUDGET = 180_000;
export const PHOTO_PATH = 'assets/articles/responsive/';
const RENDER_VERSION = '1';
const WIDTHS = [480, 800, 1200];
const hash = data => createHash('sha256').update(data).digest('hex').slice(0, 16);

export function photoSourcePath(source) {
  return `assets/photo-sources/${hash(source)}.webp`;
}

export function licenseLink(license) {
  const match = /^CC (BY(?:-SA)?) (\d\.\d)$/i.exec(license);
  if (match) return `https://creativecommons.org/licenses/${match[1].toLowerCase()}/${match[2]}/`;
  if (/^CC0(?: 1\.0)?$/i.test(license)) return 'https://creativecommons.org/publicdomain/zero/1.0/';
  if (/^Public Domain$/i.test(license)) return 'https://creativecommons.org/publicdomain/mark/1.0/';
  return '';
}

export function commonsPhotoUrl(input) {
  const url = new URL(input);
  if (url.protocol !== 'https:' || url.host !== 'commons.wikimedia.org' || url.username || url.password ||
      !/^\/wiki\/Special:Redirect\/file\/[^/]+$/i.test(url.pathname) || url.search || url.hash) {
    throw new Error('Expected a Wikimedia Commons Special:Redirect/file URL');
  }
  return url;
}

export function commonsFilePage(input) {
  try {
    const source = new URL(input);
    return source.protocol === 'https:' && source.host === 'commons.wikimedia.org' && !source.username && !source.password &&
      /^\/wiki\/File:/i.test(decodeURIComponent(source.pathname));
  } catch {
    return false;
  }
}

async function compress(render, budget, minQuality) {
  for (const quality of [82, 76, 70, 64, 58, 52, 46, 40].filter(q => q >= minQuality)) {
    const result = await render(quality);
    if (result.data.length <= budget) return result;
  }
  throw new Error(`Photo exceeds ${budget} bytes after compression`);
}

export async function renderArticlePhoto(input, slug, output) {
  const photo = sharp(input, { limitInputPixels: 70_000_000 }).autoOrient();
  const metadata = await photo.metadata();
  const sourceWidth = metadata.autoOrient?.width ?? metadata.width;
  if (!Number.isInteger(sourceWidth) || sourceWidth <= 0) throw new Error('Photo has invalid dimensions');
  const imageId = hash(Buffer.concat([Buffer.from(RENDER_VERSION), input]));
  const prefix = `${PHOTO_PATH}${slug}-${imageId}`;
  await fs.mkdir(path.join(output, PHOTO_PATH), { recursive: true });
  const widths = [...new Set(WIDTHS.map(width => Math.min(width, sourceWidth)))];
  const variants = [];
  for (const width of widths) {
    const result = await compress(quality => photo.clone().resize({ width, withoutEnlargement: true }).webp({ quality, effort: 5 }).toBuffer({ resolveWithObject: true }), PHOTO_BUDGET, 40);
    const file = `${prefix}-${result.info.width}w.webp`;
    await fs.writeFile(path.join(output, file), result.data);
    variants.push({ file, width: result.info.width, height: result.info.height });
  }

  const socialFile = `${prefix}-social.jpg`;
  const social = await compress(quality => photo.clone()
    .resize(1200, 630, { fit: 'contain', background: '#17392c' })
    .flatten({ background: '#17392c' }).jpeg({ quality, mozjpeg: true }).toBuffer({ resolveWithObject: true }), SOCIAL_BUDGET, 40);
  await fs.writeFile(path.join(output, socialFile), social.data);
  return { variants, fallback: variants[Math.min(1, variants.length - 1)], socialFile };
}
