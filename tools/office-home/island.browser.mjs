// Run against a staging server that mounts all four Pages outputs at their public paths.
// Set OFFICE_SITE_URL to the origin and use the same Playwright runtime as review.browser.mjs.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(process.env.OFFICE_TEST_RUNTIME + '/package.json');
const { chromium } = require('playwright');
const origin = new URL(process.env.OFFICE_SITE_URL).origin;
const guide = '/animation-studio/after-the-rain/';
const game = '/after-the-rain/';
const film = '/animation-studio/limehouse/';
const routes = {
  '/world/': guide,
  '/johansson-world/': guide,
  '/johansson-town/': game,
  '/johansson-town/rain-alley/': game,
  '/johansson-town/loading-report.html': game,
  '/animation-studio/limehouse-street/': film,
  '/linux-port/': guide,
  '/linux-port/install/': guide,
  '/thuans-storage/': guide,
  '/ferry-deck-fighters/': guide,
  '/mizuhama-1988/': guide,
  '/world/credits/': '/johansson-world/credits/'
};
for (const prefix of ['/', '/world/', '/johansson-world/']) {
  routes[prefix + 'sakura/'] = guide + '#sakura';
  routes[prefix + 'sakura/play/'] = game;
}

const browser = await chromium.launch({ executablePath: process.env.OFFICE_CHROMIUM_PATH });
try {
  for (const javaScriptEnabled of [false, true]) {
    const context = await browser.newContext({ javaScriptEnabled });
    const cases = { ...routes };
    if (javaScriptEnabled) {
      cases['/johansson-town/?avatar=ab%2Bc'] = '/avatar-creator/?r=ab%2Bc';
      cases['/world/credits/?q=art#music'] = '/johansson-world/credits/?q=art#music';
    }
    const page = await context.newPage();
    for (const [source, dest] of Object.entries(cases)) {
      const url = origin + dest;
      // Check the real destination, then intercept its body to avoid repeated game downloads.
      assert.equal((await context.request.head(url)).status(), 200, url);
      const target = url.split('#')[0];
      await page.route(target, route => route.fulfill({ contentType: 'text/html', body: '<title>Destination</title>' }));
      await page.goto(origin + source, { waitUntil: 'commit' });
      await page.waitForURL(u => u.href === url, { timeout: 5000 });
      assert.equal(await page.title(), 'Destination', source);
      await page.unroute(target);
    }
    console.log(Object.keys(cases).length, 'bookmarks passed', { javaScriptEnabled });
    await context.close();
  }

  const page = await browser.newPage();
  await page.goto(origin + '/world/credits/?part=sakura&q=tray');
  const results = page.locator('#credit-results li');
  await results.first().waitFor();
  assert.equal(await page.locator('#credit-search').inputValue(), 'tray');
  assert.equal(await page.locator('#credit-part').inputValue(), 'sakura');
  assert.match(await page.locator('#credit-results').innerText(), /kitchenware_tray_a01/);
  await page.locator('#credit-search').fill('');
  await page.locator('#credit-part').selectOption('');
  assert(await results.count() > 10);
  await page.getByText('← After the Rain').click();
  await page.locator('#sakura').waitFor();
  for (const name of ['thuan', 'maggie']) {
    const url = game + 'assets/audio/dialogue/' + name + '-hello.mp3';
    assert.equal(await page.locator('a[href="' + url + '"]').count(), 1);
    assert.equal((await page.request.head(origin + url)).status(), 200, url);
  }
  await page.getByText('Earlier island credits').click();
  await results.first().waitFor();
  console.log('Credit filters, island guide and voice links passed');

  await page.goto(origin + film);
  const watch = await page.locator('#films a[href^="https://youtu.be/"]').evaluateAll(
    links => links.map(link => new URL(link.href).pathname)
  );
  assert.deepEqual(watch, ['/dHO7aAivim8', '/RNQ7FRAx0cI', '/f1OJ4aRVqks']);
  assert.equal(await page.locator('.cover .film-link').getAttribute('href'),
    await page.locator('#films li:last-child a[href^="https://youtu.be/"]').getAttribute('href'));
  const samples = page.locator('.polly-audio');
  assert.equal(await samples.count(), 2);
  for (const sample of await samples.all()) {
    const url = await sample.evaluate(link => link.href);
    assert.equal((await page.request.head(url)).status(), 200, url);
    await sample.click();
    assert.equal(await sample.textContent(), 'Stop Polly');
    assert.equal(await page.locator('.polly-audio[data-playing]').count(), 1);
  }
  await samples.last().click();
  assert.equal(await page.locator('.polly-audio[data-playing]').count(), 0);
  console.log('Limehouse film links and interview controls passed');
} finally {
  await browser.close();
}
