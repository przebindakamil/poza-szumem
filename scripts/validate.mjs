import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { load } from 'cheerio';
import { PHOTO_BUDGET } from './article-photos.mjs';
const root = path.resolve('_site');
const { siteUrl } = JSON.parse(await fs.readFile('content/editorial.json', 'utf8'));
const canonicalPages = new Set();
const catalog = JSON.parse(await fs.readFile(path.join(root, 'data/articles.json'), 'utf8'));
assert(catalog.length >= 19, 'Archive must be preserved');
const unique = new Set(catalog.map(record => record.slug));
assert.equal(unique.size, catalog.length, 'Duplicate slugs');
const todayParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Warsaw',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
}).formatToParts(new Date());
const todayValue = Object.fromEntries(todayParts.map(part => [part.type, part.value]));
const warsawToday = todayValue.year + '-' + todayValue.month + '-' + todayValue.day;
for (const record of catalog) {
  assert(record.date <= warsawToday, 'Public catalog contains a future article: ' + record.slug);
}
async function walk(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const result = [];
  for (const entry of entries) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...await walk(target)); else result.push(target);
  }
  return result;
}
for (const file of (await walk(root)).filter(file => file.endsWith('.html') && !file.includes(path.sep + 'admin' + path.sep))) {
  const $ = load(await fs.readFile(file, 'utf8'));
  assert.equal($('h1').length, 1, file + ': one H1');
  assert.equal($('link[rel="canonical"]').length, 1, file + ': canonical');
  assert($('meta[property="og:image"]').attr('content'), file + ': share image');
  const appVersion = new URL($('script[src*="script.js"]').attr('src'), 'https://local.test').searchParams.get('v');
  const iconVersion = new URL($('script[src*="lucide"]').attr('src'), 'https://local.test').searchParams.get('v');
  assert(appVersion && iconVersion === appVersion, file + ': matching icon asset version');
  for (const node of $('[href], [src]').toArray()) {
    for (const attribute of ['href', 'src']) {
      const href = $(node).attr(attribute);
      if (!href || /^(https?:|data:|mailto:|tel:|#)/.test(href)) continue;
      const url = new URL(href, 'https://local.test/' + path.relative(root, file).split(path.sep).join('/'));
      const target = path.join(root, decodeURIComponent(url.pathname).replace(/^\//, ''));
      const stat = await fs.stat(target).catch(() => null);
      assert(stat?.isFile(), file + ': missing ' + href);
    }
  }
  const ids = $('[id]').toArray().map(node => $(node).attr('id'));
  assert.equal(new Set(ids).size, ids.length, file + ': duplicate IDs');
  for (const node of $('a[href^="#"]').toArray()) {
    const href = $(node).attr('href');
    if (href === '#' || href === '#saved' || href.startsWith('#category/')) continue;
    assert(ids.includes(decodeURIComponent(href.slice(1))), file + ': missing anchor ' + href);
  }
  for (const node of $('script[type="application/ld+json"]').toArray()) JSON.parse($(node).text());

  const relativeFile = path.relative(root, file).split(path.sep).join('/');
  const canonical = new URL(relativeFile.replace(/(^|\/)index\.html$/, '$1'), siteUrl).href;
  assert.equal($('link[rel="canonical"]').attr('href'), canonical, file + ': preferred canonical URL');
  assert.equal($('meta[property="og:url"]').attr('content'), canonical, file + ': matching sharing URL');
  if (relativeFile !== '404.html') canonicalPages.add(canonical);
  if (relativeFile.startsWith('artykuly/')) {
    assert.equal($('main.article-shell#article-content').length, 1, file + ': article main target');
    assert.equal($('.skip-link[href="#article-content"]').length, 1, file + ': article skip link');
    assert.equal($('.article-reading-layout').length, 1, file + ': article reading layout');
    assert($('.article-body').parent().hasClass('article-reading-main'), file + ': article body wrapper');
    assert($('.related-articles').length <= 1, file + ': duplicate related section');
    assert($('#related-heading').length <= 1, file + ': duplicate related heading');
    assert($('.related-link').length <= 3, file + ': too many related links');
    assert($('.article-hero-media img').length <= 1, file + ': at most one hero image');
    if ($('.article-hero-media img').length) {
      assert($('.article-hero-media img').attr('alt')?.trim(), file + ': hero image alt');
      const heroSrc = $('.article-hero-media img').attr('src') || '';
      assert(heroSrc && (/^(https?:)/.test(heroSrc) || /assets\/articles\//.test(heroSrc)), file + ': editorial hero asset');
    }
    const photo = $('[data-optimized-photo] img');
    if (photo.length) {
      const current = new URL(relativeFile, 'https://local.test/');
      assert(Number(photo.attr('width')) > 0 && Number(photo.attr('height')) > 0, file + ': photo dimensions');
      const variants = (photo.attr('srcset') || '').split(',').map(value => value.trim().split(/\s+/));
      assert(photo.attr('sizes') && variants.length, file + ': responsive variants');
      assert(variants.some(([name]) => name === photo.attr('src')), file + ': fallback must be a responsive variant');
      const seenWidths = new Set();
      for (const [name, descriptor] of variants) {
        const url = new URL(name, current);
        assert(url.origin === current.origin && /^\/assets\/articles\/responsive\/[^/]+\.webp$/.test(url.pathname), file + ': nonlocal photo');
        assert(/^[1-9]\d*w$/.test(descriptor || '') && !seenWidths.has(descriptor), file + ': invalid srcset width');
        seenWidths.add(descriptor);
        const info = await fs.stat(path.join(root, url.pathname.slice(1)));
        assert(info.isFile() && info.size > 0 && info.size <= PHOTO_BUDGET, file + ': image budget for ' + name);
      }
      const social = new URL($('meta[property="og:image"]').attr('content'));
      const originalHost = new URL($('link[rel="canonical"]').attr('href')).host;
      assert(social.host === originalHost && /\/assets\/articles\/responsive\/[^/]+-social\.jpg$/.test(social.pathname), file + ': local photo share image');
      assert((await fs.stat(path.join(root, 'assets/articles/responsive', path.basename(social.pathname)))).size <= 180_000, file + ': share image budget');
      const article = catalog.find(entry => entry.slug === path.basename(relativeFile, '.html'));
      if (article?.imageSourceUrl?.startsWith('https://commons.wikimedia.org/')) {
        assert($('[data-optimized-photo] figcaption a').length === 2, file + ': source and license links');
      }
    }
    assert($('meta[property="og:image"]').attr('content'), file + ': article social image');
  }
}
const schedule = JSON.parse(await fs.readFile('content/schedule.json', 'utf8'));
assert(Array.isArray(schedule.items), 'schedule.items must be an array');
const allowedStatuses = new Set(['idea', 'research', 'draft', 'ready']);
const allowedCategories = new Set(['rozwoj', 'ai', 'sport', 'finanse', 'swiat', 'dom', 'kultura', 'zwierzeta']);
const scheduleDates = new Set();
for (const item of schedule.items) {
  assert(/^\d{4}-\d{2}-\d{2}$/.test(item.date || ''), 'Invalid schedule date');
  assert(!scheduleDates.has(item.date), 'Duplicate schedule date: ' + item.date);
  scheduleDates.add(item.date);
  assert(typeof item.title === 'string' && item.title.trim(), 'Schedule item must have a title: ' + item.date);
  assert(allowedStatuses.has(item.status), 'Invalid schedule status: ' + item.status);
  assert(allowedCategories.has(item.category), 'Invalid schedule category: ' + item.category);
  if (item.notes !== undefined) assert(typeof item.notes === 'string', 'Schedule notes must be text: ' + item.date);
}
const admin = load(await fs.readFile(path.join(root, 'admin', 'index.html'), 'utf8'));
assert.equal(admin('meta[name="robots"]').attr('content'), 'noindex,nofollow', 'Admin dashboard must not be indexed');
const adminData = JSON.parse(await fs.readFile(path.join(root, 'admin', 'data.json'), 'utf8'));
assert(Array.isArray(adminData.schedule), 'Admin schedule data');
assert(Array.isArray(adminData.articles), 'Admin article data');

const rss = load(await fs.readFile(path.join(root, 'feed.xml'), 'utf8'), { xmlMode: true });
assert.equal(rss('item').length, catalog.length, 'RSS item count');
assert.equal(rss('item').first().children('link').text(), new URL('artykuly/' + catalog[0].slug + '.html', siteUrl).href, 'RSS starts with the latest public article');
const sitemap = load(await fs.readFile(path.join(root, 'sitemap.xml'), 'utf8'), { xmlMode: true });
const sitemapUrls = sitemap('url > loc').toArray().map(node => sitemap(node).text());
assert.equal(new Set(sitemapUrls).size, sitemapUrls.length, 'No duplicates in sitemap');
assert.deepEqual(new Set(sitemapUrls), canonicalPages, 'Sitemap lists all public canonical pages exactly once');
const robots = await fs.readFile(path.join(root, 'robots.txt'), 'utf8');
assert(robots.split(/\r?\n/).includes('Sitemap: ' + new URL('sitemap.xml', siteUrl).href), 'robots.txt advertises the public sitemap');
assert(!/^Disallow:/im.test(robots), 'Crawlers must be able to read the admin noindex tag');
console.log('Validated ' + catalog.length + ' articles, links, metadata, RSS and sitemap');
