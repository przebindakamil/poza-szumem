import { test, expect } from '@playwright/test';
test('library and every article load without JavaScript errors', async ({ page, request }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('./');
  await expect(page.locator('.article-card').first()).toBeVisible();
  const links = await page.locator('.article-card .card-link').evaluateAll(nodes => nodes.map(node => node.getAttribute('href')));
  expect(links.length).toBeGreaterThanOrEqual(19);
  for (const link of links) expect((await request.get(link)).status(), link).toBe(200);
  await page.locator('.article-card .card-link').first().click();
  await expect(page.locator('.article-body')).toBeVisible();
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/article-' + test.info().project.name + '.png', fullPage: true });
});
test('blocked browser storage does not stop the page', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    Object.defineProperty(Storage.prototype, 'getItem', { value: () => { throw new DOMException('Blocked', 'SecurityError'); } });
    Object.defineProperty(Storage.prototype, 'setItem', { value: () => { throw new DOMException('Blocked', 'SecurityError'); } });
  });
  await page.goto('./');
  await expect(page.locator('.pwa-install')).toBeVisible();
  await page.locator('.theme-toggle').click();
  expect(errors).toEqual([]);
});
test('exact article stays readable offline', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }));
  });
  await page.locator('.article-card .card-link').first().click();
  await expect(page.locator('.article-body')).toBeVisible();
  await page.evaluate(async () => {
    const cache = await caches.open((await caches.keys()).find(key => key.startsWith('poza-szumem-')));
    for (let i = 0; i < 50; i++) {
      if (await caches.match(location.href)) return;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw new Error('Article was not cached: ' + JSON.stringify({ url: location.href, controller: navigator.serviceWorker.controller?.scriptURL, caches: await caches.keys(), keys: (await cache.keys()).map(request => request.url) }));
  });
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.article-body')).toBeVisible();
});

test('library sorting, filters and list view survive a return from an article', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('./');
  await page.locator('#article-sort').selectOption('shortest');
  const minutes = await page.locator('.article-card .card-footer').evaluateAll(nodes => nodes.map(node => Number(node.textContent.match(/(\d+)\s*min/)?.[1] || 0)));
  expect(minutes).toEqual([...minutes].sort((a, b) => a - b));
  const financeCount = await page.locator('.article-card[data-category="finanse"]').count();
  expect(financeCount).toBeGreaterThan(0);
  await page.getByLabel('Lista', { exact: true }).check();
  await expect(page.locator('.article-grid')).toHaveClass(/list-view/);
  await page.locator('.category-menu summary').click();
  await page.getByRole('button', { name: 'Finanse i biznes', exact: true }).click();
  await expect(page.locator('.article-card:not([hidden])')).toHaveCount(financeCount);
  await page.locator('.article-card:not([hidden]) .card-link').first().click();
  await page.locator('.article-back').click();
  await expect(page.locator('.article-card:not([hidden])')).toHaveCount(financeCount);
  await expect(page.locator('.article-grid')).toHaveClass(/list-view/);
  await expect(page.locator('#article-sort')).toHaveValue('shortest');
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/library-' + test.info().project.name + '.png', fullPage: true });
});

test('saved articles persist and are separate from highlights', async ({ page }) => {
  await page.goto('./');
  await page.locator('.article-card .bookmark-toggle').first().click();
  await page.getByRole('link', { name: 'Zapisane', exact: true }).click();
  await expect(page.locator('.article-card:not([hidden])')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('.article-card:not([hidden])')).toHaveCount(1);
  await page.locator('.article-card:not([hidden]) .bookmark-toggle').click();
  await expect(page.locator('.article-card:not([hidden])')).toHaveCount(0);
  await expect(page.locator('#empty-state')).toBeVisible();
});
test('unfinished reading can be resumed from the library', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('./');
  await page.locator('.article-card .card-link').first().click();
  await page.evaluate(() => window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * 0.35));
  await expect.poll(() => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('poza-szumem-positions-v1') || '{}')).length)).toBe(1);
  await page.locator('.article-back').click();
  await expect(page.locator('.continue-reading')).toBeVisible();
  await page.locator('.continue-reading a').first().click();
  await expect(page.getByRole('button', { name: 'Wznów czytanie' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(200);
  expect(errors).toEqual([]);
});
test('highlights dialog restores keyboard focus', async ({ page }) => {
  await page.goto('./');
  const opener = page.getByRole('button', { name: 'Moje fragmenty', exact: true });
  await opener.click();
  await expect(page.locator('.highlights-panel')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
});

test('generated collections, article metadata and feed work', async ({ page, request }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('./');
  await expect(page.locator('svg.lucide-search')).toHaveCount(1);
  const featured = page.locator('.featured-reading');
  await expect(featured).toHaveAttribute('data-rotation-days', '3');
  const featuredSlug = await featured.getAttribute('data-recommended-slug');
  expect(featuredSlug).toBeTruthy();
  await expect(featured.locator('.featured-cta')).toHaveAttribute('href', 'artykuly/' + featuredSlug + '.html');
  expect((await request.get('artykuly/' + featuredSlug + '.html')).status()).toBe(200);
  await page.screenshot({ path: 'test-results/home-' + test.info().project.name + '.png' });
  await page.getByRole('link', { name: 'Kategorie', exact: true }).click();
  await expect(page.locator('h1')).toHaveText('Kategorie');
  await page.locator('.category-index a').first().click();
  await expect(page.locator('.article-card').first()).toBeVisible();
  await page.locator('.article-card .card-link').first().click();
  await expect(page.locator('.article-hero-grid')).toBeVisible();
  const heroImage = page.locator('.article-hero-media img');
  expect(await heroImage.count()).toBeLessThanOrEqual(1);
  if (await heroImage.count()) await expect(heroImage).toHaveAttribute('alt', /.+/);
  await expect(page.locator('.article-save-button')).toBeVisible();
  await expect(page.locator('.article-save-button .bookmark-label')).toHaveText(/Zapisz|Zapisano/);
  const headingCount = await page.locator('.article-body h2, .article-body h3').count();
  if (headingCount > 1) {
    await expect(page.locator('.article-toc')).toBeVisible();
    if (test.info().project.name === 'mobile') {
      await expect(page.locator('.article-toc-mobile')).toBeVisible();
      await page.locator('.article-toc-mobile summary').click();
      await expect(page.locator('.article-toc-mobile .toc-link').first()).toBeVisible();
    } else {
      await expect(page.locator('.article-toc-desktop')).toBeVisible();
    }
    await page.locator('.article-body h2, .article-body h3').nth(1).scrollIntoViewIfNeeded();
    await expect.poll(() => page.locator('.toc-link.active').count()).toBeGreaterThan(0);
  } else {
    await expect(page.locator('.article-toc')).toHaveCount(0);
  }
  await expect(page.locator('.article-byline')).toHaveText(/Poza Szumem/);
  await expect(page.locator('.article-sources a').first()).toBeVisible();
  await expect(page.locator('.related-articles')).toBeVisible();
  const relatedLinks = page.locator('.related-articles .related-link');
  const relatedCount = await relatedLinks.count();
  expect(relatedCount).toBeGreaterThan(0);
  expect(relatedCount).toBeLessThanOrEqual(3);
  const currentPath = new URL(page.url()).pathname;
  const relatedPaths = await relatedLinks.evaluateAll(nodes => nodes.map(node => new URL(node.href).pathname));
  expect(relatedPaths).not.toContain(currentPath);
  const schema = await page.locator('script[type="application/ld+json"]').textContent();
  const schemaData = JSON.parse(schema);
  expect(schemaData['@type']).toBe('Article');
  expect(schemaData.image).toBeTruthy();
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /.+/);
  expect((await request.get('feed.xml')).status()).toBe(200);
  expect((await request.get('sitemap.xml')).status()).toBe(200);
  expect((await request.get('assets/share.png')).headers()['content-type']).toBe('image/png');
  expect(errors).toEqual([]);
});
test('the library works without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4173/poza-szumem/');
  await expect(page.locator('.article-card').first()).toBeVisible();
  await page.locator('.article-card .card-link').first().click();
  await expect(page.locator('.article-body h2').first()).toBeVisible();
  await context.close();
});

test('category views ignore personal saved filters and return to their category', async ({ page }) => {
  await page.goto('./');
  await page.locator('.article-card .bookmark-toggle').first().click();
  await page.getByRole('link', { name: 'Zapisane', exact: true }).click();
  await expect(page.locator('.article-card:not([hidden])')).toHaveCount(1);
  await page.getByRole('link', { name: 'Kategorie', exact: true }).click();
  await page.locator('a[href="finanse.html"]').click();
  const financeCount = await page.locator('.article-card:not([hidden])').count();
  expect(financeCount).toBeGreaterThan(0);
  await page.locator('.article-card .card-link').first().click();
  await page.locator('.article-back').click();
  await expect(page).toHaveURL(/kategorie\/finanse\.html/);
  await expect(page.locator('.article-card:not([hidden])')).toHaveCount(financeCount);
});
test('an update preserves previously cached articles and their offline styling', async ({ page, context, request }) => {
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }));
  });
  const url = await page.locator('.article-card .card-link').first().getAttribute('href');
  const html = await (await request.get(url)).text();
  const target = new URL(url, 'http://127.0.0.1:4173/poza-szumem/').href;
  await page.evaluate(async ({ target, html }) => {
    const old = await caches.open('poza-szumem-previous-release');
    await old.put(target, new Response(html.replace(/(script\.js|styles\.css)\?v=[a-z0-9]+/g, '$1?v=old'), { headers: { 'Content-Type': 'text/html' } }));
    const changed = new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }));
    await navigator.serviceWorker.register('sw.js?upgrade-test=1', { updateViaCache: 'none' });
    await changed;
  }, { target, html });
  await expect.poll(() => page.evaluate(() => caches.keys())).not.toContain('poza-szumem-previous-release');
  await context.setOffline(true);
  await page.goto(target);
  await expect(page.locator('.article-body')).toBeVisible();
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).margin)).toBe('0px');
  await expect(page.locator('.focus-toggle')).toBeVisible();
});


test('editorial dashboard shows seven day plan', async ({ page }) => {
  await page.goto('admin/');
  await expect(page.getByRole('heading', { name: 'Plan publikacji', exact: true })).toBeVisible();
  await expect(page.locator('.plan-day')).toHaveCount(7);
  await expect(page.locator('.summary-card')).toHaveCount(4);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow');
});


test('article reader polish stays accessible and responsive', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('artykuly/co-naprawde-dzieje-sie-w-glowie-modelu-ai.html');

  await expect(page.locator('main.article-shell')).toHaveAttribute('id', 'article-content');
  await expect(page.locator('.article-reading-layout')).toBeVisible();
  await expect(page.locator('.skip-link')).toHaveAttribute('href', '#article-content');
  await page.locator('.skip-link').focus();
  await expect(page.locator('.skip-link')).toBeVisible();

  await expect(page.locator('.article-hero-copy > .article-heading-footer')).toHaveCount(1);
  await expect(page.locator('.article-kicker-row > .article-actions .article-save-button')).toHaveCount(1);
  const saveButton = page.locator('.article-save-button');
  await expect(saveButton).toBeVisible();
  const saveBox = await saveButton.boundingBox();
  expect(saveBox?.height || 0).toBeGreaterThanOrEqual(34);
  expect(saveBox?.height || 999).toBeLessThanOrEqual(40);
  if (test.info().project.name === 'mobile') {
    expect(saveBox?.width || 999).toBeLessThanOrEqual(42);
  }

  await expect(page.locator('#related-heading')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);

  const initialTheme = await page.locator('html').getAttribute('data-theme');
  await page.locator('.theme-toggle').click();
  const nextTheme = await page.locator('html').getAttribute('data-theme');
  expect(nextTheme).not.toBe(initialTheme);
  await expect(page.locator('.theme-toggle')).toHaveAttribute('aria-pressed', nextTheme === 'dark' ? 'true' : 'false');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', nextTheme === 'dark' ? '#111512' : '#355f4a');

  expect(errors).toEqual([]);
});


test('real editorial photography is used for photo-first articles', async ({ page }) => {
  await page.goto('artykuly/kwiaty-maja-pola-elektryczne-trzmiele-potrafia-je-wyczuc.html');
  const image = page.locator('.article-hero-media img');
  await expect(image).toBeVisible();
  await expect(image).toHaveAttribute('src', /^\.\.\/assets\/articles\/responsive\/[^/]+\.webp$/);
  await expect(image).toHaveAttribute('alt', /trzmiel/i);
  await expect(page.locator('.article-hero-media figcaption a').first()).toHaveAttribute('href', /commons\.wikimedia\.org\/wiki\/File:/);
  await expect(page.locator('.article-hero-media figcaption')).toContainText('CC BY-SA 4.0');
});

test('editorial photograph uses a budgeted local variant, with attribution and offline reading', async ({ page, context, request }) => {
  const relative = 'artykuly/jak-fregata-zasypia-nad-oceanem.html';
  const foreign = [];
  const base = new URL(test.info().project.use.baseURL);
  await page.route('**/*', route => {
    if (new URL(route.request().url()).origin === base.origin) return route.continue();
    foreign.push(route.request().url());
    return route.abort();
  });
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise(resolve => navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }));
  });
  await page.goto(relative);
  const image = page.locator('[data-optimized-photo] img');
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate(node => node.complete && node.naturalWidth > 0)).toBe(true);
  const current = await image.evaluate(node => node.currentSrc);
  expect(current).toMatch(/\/assets\/articles\/responsive\/[^/]+-\d+w\.webp$/);
  expect((await (await request.get(current)).body()).byteLength).toBeLessThanOrEqual(150_000);
  expect(foreign).toEqual([]);
  const caption = page.locator('[data-optimized-photo] figcaption');
  await expect(caption.getByRole('link', { name: /Diego Delso/ })).toHaveAttribute('href', /^https:\/\/commons\.wikimedia\.org\//);
  await expect(caption.getByRole('link', { name: 'CC BY-SA 4.0' })).toHaveAttribute('href', 'https://creativecommons.org/licenses/by-sa/4.0/');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /\/assets\/articles\/responsive\/[^/]+-social\.jpg$/);
  await expect.poll(() => page.evaluate(url => caches.match(url).then(Boolean), current)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.article-body')).toBeVisible();
  await expect.poll(() => image.evaluate(node => node.complete && node.naturalWidth > 0)).toBe(true);
});

test('latest published story can be reached from the first screen without JavaScript', async ({ browser, page }) => {
  const context = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    javaScriptEnabled: false,
    viewport: test.info().project.use.viewport
  });
  const reader = await context.newPage();
  try {
    await reader.goto('./');
    const latest = reader.getByRole('link', { name: /^Najnowszy tekst · \d+ min:/ });
    await expect(latest).toBeInViewport({ ratio: 1 });
    const firstStory = reader.locator('.article-card .card-link').first();
    await expect(latest).toHaveAttribute('href', await firstStory.getAttribute('href'));
    await expect(reader.locator('.featured-cta')).toHaveCount(1);
    await latest.click();
    await expect(reader.locator('.article-body')).toBeVisible();
  } finally {
    await context.close();
  }
  await page.goto('./');
  await expect(page.getByRole('button', { name: 'Odkryj coś nowego', exact: true })).toBeVisible();
});

test('saved view keeps separate search, sort and view preferences', async ({ page }) => {
  await page.goto('./');
  const getSearch = () => page.locator('#article-search');
  const visible = page.locator('.article-card:not([hidden])');
  const first = page.locator('.article-card .card-link').first();
  const firstHref = await first.getAttribute('href');
  await page.getByRole('button', { name: 'Szukaj', exact: true }).click();
  await getSearch().fill('termin-bez-wynikow');
  await expect(visible).toHaveCount(0);
  await page.locator('#article-sort').selectOption('longest');
  await page.getByLabel('Lista', { exact: true }).check();

  // Open the newest article from outside the filtered list, then save it.
  await page.locator('.latest-article-link').click();
  const bookmark = page.locator('.article-actions .bookmark-toggle');
  await expect(bookmark).toBeVisible();
  await bookmark.click();
  await page.getByRole('link', { name: 'Zapisane', exact: true }).click();
  await expect(visible).toHaveCount(1);
  await expect(visible.locator('.card-link')).toHaveAttribute('href', firstHref);
  await expect(getSearch()).toHaveValue('');
  await expect(page.locator('#article-sort')).toHaveValue('newest');

  await page.getByRole('button', { name: 'Szukaj', exact: true }).click();
  await getSearch().fill('inne-haslo-bez-wynikow');
  await expect(visible).toHaveCount(0);
  await page.getByRole('link', { name: 'Biblioteka', exact: true }).click();
  await expect(getSearch()).toHaveValue('termin-bez-wynikow');
  await expect(page.locator('#article-sort')).toHaveValue('longest');
  await expect(page.locator('.article-grid')).toHaveClass(/list-view/);
  await page.getByRole('link', { name: 'Zapisane', exact: true }).click();
  await expect(getSearch()).toHaveValue('inne-haslo-bez-wynikow');
  await page.reload();
  await expect(getSearch()).toHaveValue('inne-haslo-bez-wynikow');
  await page.locator('#clear-filters').click();
  await expect(visible).toHaveCount(1);
});

test('reader controls include their visible labels in their accessible names', async ({ page }) => {
  await page.goto('./');
  await page.locator('.latest-article-link').click();
  const smaller = page.getByRole('button', { name: 'A−: zmniejsz tekst', exact: true });
  const larger = page.getByRole('button', { name: 'A+: powiększ tekst', exact: true });
  await expect(smaller).toBeVisible();
  await expect(larger).toBeVisible();
  await larger.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-reader-size', 'large');
  await smaller.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-reader-size', 'normal');
});

test('editorial reading paths work from the first screen without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    javaScriptEnabled: false,
    reducedMotion: 'reduce',
    viewport: test.info().project.use.viewport
  });
  const reader = await context.newPage();
  try {
    await reader.goto('./');
    const entry = reader.locator('.hero-discovery').getByRole('link', { name: 'Ścieżki czytania' });
    await expect(entry).toBeInViewport({ ratio: 1 });
    await entry.focus();
    await reader.keyboard.press('Enter');
    await expect(reader.getByRole('heading', { name: 'Ścieżki czytania', exact: true })).toBeVisible();
    await expect(reader.locator('.reading-path')).toHaveCount(3);
    const jump = reader.getByRole('navigation', { name: 'Przejdź do ścieżki' });
    await jump.getByRole('link', { name: 'Mapy, których nie widzimy' }).click();
    await expect(reader).toHaveURL(/sciezki-czytania\.html#mapy-zwierzat$/);
    const route = reader.getByRole('region', { name: 'Mapy, których nie widzimy' });
    const minutes = await route.locator('li .reading-path-meta').allTextContents();
    expect(minutes).toHaveLength(3);
    const total = minutes.reduce((sum, label) => sum + Number.parseInt(label, 10), 0);
    await expect(route.locator(':scope > .reading-path-meta')).toHaveText('3 teksty · ' + total + ' min łącznie');
    const articles = route.getByRole('listitem');
    await expect(articles.first().getByRole('heading')).toHaveText('Jak gołąb odnajduje dom, którego nie widzi');
    await expect(articles.last().getByRole('heading')).toHaveText('Pszczoły, które tańcem wskazują drogę');
    await expect(articles.first().locator('p')).not.toBeEmpty();
    expect(await reader.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(route.getByRole('heading', { level: 2 })).toBeFocused();
    await reader.keyboard.press('Tab');
    await expect(articles.first().getByRole('link')).toBeFocused();
    await reader.keyboard.press('Enter');
    await expect(reader.getByRole('heading', { level: 1, name: 'Jak gołąb odnajduje dom, którego nie widzi' })).toBeVisible();
    await reader.getByRole('link', { name: 'Ścieżka czytania: Mapy, których nie widzimy' }).click();
    await expect(reader).toHaveURL(/sciezki-czytania\.html#mapy-zwierzat$/);
    await expect(reader.getByRole('heading', { name: 'Mapy, których nie widzimy' })).toBeInViewport();
  } finally {
    await context.close();
  }
});

test('readers can find the project and follow the existing RSS feed without JavaScript', async ({ browser, request }) => {
  const context = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    javaScriptEnabled: false,
    reducedMotion: 'reduce',
    viewport: test.info().project.use.viewport
  });
  const reader = await context.newPage();
  try {
    await reader.goto('./');
    const follow = reader.getByRole('link', { name: 'Obserwuj w RSS', exact: true });
    await expect(follow).toBeInViewport({ ratio: 1 });
    const latestHref = await reader.locator('.latest-article-link').getAttribute('href');
    await follow.focus();
    await reader.keyboard.press('Enter');
    await expect(reader).toHaveURL(/o-projekcie\.html#rss$/);
    const heading = reader.getByRole('heading', { name: 'Jak obserwować w RSS' });
    await expect(heading).toBeInViewport();
    await expect(heading).toBeFocused();
    const feedAddress = reader.locator('.rss-address');
    await expect(feedAddress).toHaveAttribute('href', 'feed.xml');
    await expect(feedAddress).toHaveAttribute('type', 'application/rss+xml');
    await expect(reader.getByRole('link', { name: 'O projekcie', exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(reader.getByRole('heading', { name: 'Gdzie trafiają zapisy' })).toBeVisible();
    expect(await reader.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const response = await request.get(new URL(await feedAddress.getAttribute('href'), reader.url()).href);
    expect(response.ok()).toBe(true);
    expect(await response.text()).toContain('<link>https://pozaszumem.pl/' + latestHref + '</link>');
    const sitemap = await request.get('./sitemap.xml');
    expect(await sitemap.text()).toContain('<loc>https://pozaszumem.pl/o-projekcie.html</loc>');
  } finally {
    await context.close();
  }
});

test('narrow reader controls sit before the text and never follow a scroll', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./artykuly/jak-fregata-zasypia-nad-oceanem.html');
  const controls = page.getByRole('group', { name: 'Ustawienia czytania' });
  const focus = controls.getByRole('button', { name: 'Tryb skupienia', exact: true });
  const larger = controls.getByRole('button', { name: 'A+: powiększ tekst' });
  await expect(controls).toBeVisible();
  expect(await controls.evaluate(node => getComputedStyle(node).position)).toBe('static');
  expect(await controls.evaluate(node => node.getBoundingClientRect().bottom
    <= document.querySelector('.article-reading-layout').getBoundingClientRect().top)).toBe(true);
  expect(await controls.evaluate(node => node.getBoundingClientRect().top
    >= document.querySelector('.article-hero-media').getBoundingClientRect().bottom)).toBe(true);
  expect(await focus.evaluate(node => node.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
  await larger.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-reader-size', 'large');
  await focus.click();
  const exit = controls.getByRole('button', { name: 'Wyjdź z trybu skupienia', exact: true });
  await expect(exit).toHaveAttribute('aria-pressed', 'true');
  await expect(exit).toHaveText('Wyjdź z trybu skupienia');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('.article-body p').last().scrollIntoViewIfNeeded();
  await expect(controls).not.toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(focus).toHaveAttribute('aria-pressed', 'false');
  await expect(focus).toBeFocused();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-reader-size', 'large');
});

test('pixel Santa runs continuously and flees a nearby pointer without a hide button', async ({ page }) => {
  await page.clock.install();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  const santa = page.locator('.pixel-santa');
  await expect(santa).toBeVisible();
  await expect(santa).toHaveAccessibleName('Złap Mikołaja');
  await expect(santa).toHaveCSS('pointer-events', 'none');
  await expect(santa.locator('.santa-stride-a')).toHaveCSS('animation-iteration-count', 'infinite');
  await expect(page.getByRole('button', { name: 'Ukryj Mikołaja' })).toHaveCount(0);
  const box = () => santa.boundingBox();
  const first = await box();
  await page.clock.runFor(220);
  const middle = await box();
  const normalDistance = Math.hypot(first.x - middle.x, first.y - middle.y);
  expect(normalDistance).toBeGreaterThan(3);
  expect(normalDistance).toBeLessThan(42);
  await page.evaluate(({ x, y }) => {
    window.dispatchEvent(new PointerEvent('pointerdown', {
      clientX: x + 5, clientY: y + 5, pointerType: 'touch'
    }));
  }, middle);
  await page.clock.runFor(130);
  await expect(santa).toHaveClass(/is-fleeing/);
  const fleeing = await box();
  expect(Math.hypot(middle.x - fleeing.x, middle.y - fleeing.y)).toBeGreaterThan(10);
  expect(Math.hypot(middle.x - fleeing.x, middle.y - fleeing.y)).toBeLessThan(85);
  await page.locator('.latest-article-link').click();
  await expect(santa).toHaveCount(0);
});

test('pixel Santa respects reduced motion and can be stopped with Escape', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  const santa = page.locator('.pixel-santa');
  await expect(santa).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(santa).toBeHidden();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(santa).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(santa).toBeHidden();
});

test('Santa keeps his page position when a phone viewport shrinks or scrolls', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 850 });
  await page.clock.install();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => { Math.random = () => .99999; });
  await page.goto('./');
  const santa = page.locator('.pixel-santa');
  await expect(santa).toBeVisible();
  await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 200));
  const position = () => santa.evaluate(node => {
    const matrix = new DOMMatrix(getComputedStyle(node).transform);
    return { x: matrix.m41, y: matrix.m42 };
  });
  const between = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const original = await position();
  expect(original.y).toBeGreaterThan(650);
  await page.setViewportSize({ width: 390, height: 550 });
  await page.clock.runFor(116);
  const resized = await position();
  expect(between(original, resized)).toBeLessThan(30);
  await page.evaluate(() => window.scrollTo({ top: 500, behavior: 'instant' }));
  await page.clock.runFor(116);
  expect(between(resized, await position())).toBeLessThan(30);
  await expect(santa).toHaveCSS('position', 'absolute');
});

test('catching the runner shows different holiday lines and does not intercept navigation', async ({ page }) => {
  await page.clock.install();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => { Math.random = () => .99999; });
  await page.goto('./');
  const santa = page.getByRole('button', { name: 'Złap Mikołaja' });
  await expect(santa).toBeVisible();
  await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 150));
  const coords = await santa.boundingBox();
  if (test.info().project.use.hasTouch) {
    await page.touchscreen.tap(coords.x + coords.width / 2, coords.y + coords.height / 2);
  } else {
    await page.mouse.click(coords.x + coords.width / 2, coords.y + coords.height / 2);
  }
  const bubble = page.locator('.santa-quip');
  await expect(bubble).not.toBeEmpty();
  const firstLine = await bubble.textContent();
  expect(await bubble.evaluate(node => {
    const rect = node.getBoundingClientRect();
    return rect.left >= 0 && rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight;
  })).toBe(true);
  await santa.focus();
  await page.keyboard.press('Enter');
  await expect(bubble).not.toHaveText(firstLine);
  await page.clock.fastForward(4700);
  await expect(bubble).toBeEmpty();
  await page.locator('.latest-article-link').click();
  await expect(santa).toHaveCount(0);
});

test('Santa sticks to horizontal and vertical gaps and the speech bubble follows him', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 640 });
  await page.clock.install();
  await page.addInitScript(() => { Math.random = () => .99999; });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  const santa = page.getByRole('button', { name: 'Złap Mikołaja' });
  await expect(santa).toBeVisible();
  await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 150));
  await santa.focus();
  await page.keyboard.press('Enter');
  await santa.evaluate(node => node.blur());
  const getPositions = () => page.evaluate(() => {
    const pos = node => {
      const m = new DOMMatrix(getComputedStyle(node).transform);
      return { x: m.m41, y: m.m42, width: node.offsetWidth, height: node.offsetHeight };
    };
    return {
      santa: pos(document.querySelector('.pixel-santa')),
      bubble: pos(document.querySelector('.santa-quip'))
    };
  });
  const first = await getPositions();
  let last = first;
  for (let i = 0; i < 16; i++) {
    await page.clock.runFor(16);
    const next = await getPositions();
    expect(Math.min(Math.abs(next.santa.x - last.santa.x), Math.abs(next.santa.y - last.santa.y))).toBeLessThan(.05);
    const gap = Math.min(Math.abs(next.santa.y - (next.bubble.y + next.bubble.height)),
      Math.abs(next.bubble.y - (next.santa.y + next.santa.height)));
    expect(gap).toBeCloseTo(8, 0);
    last = next;
  }
  expect(Math.hypot(last.santa.x - first.santa.x, last.santa.y - first.santa.y)).toBeGreaterThan(5);
  expect(Math.hypot(last.bubble.x - first.bubble.x, last.bubble.y - first.bubble.y)).toBeGreaterThan(5);
});
