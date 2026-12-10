// Quick travel buttons: each one, pressed from the outside view, puts one on foot inside the place it names.
//
//   node ferry/checks/quick.cjs          (the site served on port 8765: python3 -m http.server 8765)
//
// The owner, 9 December 2026: "I need quick travel buttons in the Chisum". Each button is pressed for real (the rail's
// icon, then the button), first from the outside view and then on foot, and must leave one inside its room.
const { chromium } = require('playwright');
const fails = [];
const check = (ok, text) => { console.log((ok ? 'ok    ' : 'FAIL  ') + text); if (!ok) fails.push(text); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  for (const [label, viewport, touch] of [['desktop', { width: 1280, height: 800 }, false], ['phone', { width: 390, height: 844 }, true]]) {
    const page = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch });
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto((process.env.CHISUM_URL || 'http://localhost:8765/ferry/') + '?t=' + Date.now());
    await page.waitForFunction(() => window.__ferry && document.body.classList.contains('ready'), null, { timeout: 180000 });
    const quick = await page.evaluate(() => window.__ferry.quick);
    check(quick.length >= 20, `${label}: ${quick.length} quick travel buttons (${quick.map(q => q.name).join(', ')})`);
    const inside = async room => page.evaluate(room => {
      const f = window.__ferry, w = f.state.walk, [, deck, id] = room.split(':');
      const sp = f.spaces.find(s => s.deck === deck && s.id === id);
      if (!w || !sp) return false;
      return sp.stand ? true : (w.x >= sp.min[0] - 0.3 && w.x <= sp.max[0] + 0.3 && w.z >= sp.min[2] - 0.3 && w.z <= sp.max[2] + 0.3 && w.y >= sp.min[1] - 0.7 && w.y <= sp.max[1] + 0.2);
    }, room);
    // From the outside view: the icon, then the engine control room's button, with real clicks.
    const tap = async sel => { await page.waitForTimeout(400); if (await page.locator(sel).isVisible()) await page.locator(sel).scrollIntoViewIfNeeded(); const b = await page.locator(sel).boundingBox(); if (!b) { await page.screenshot({ path: '/tmp/quick-fail.png' }); throw new Error('not shown: ' + sel + ' ' + JSON.stringify(await page.evaluate(() => ({ open: [...document.querySelectorAll('#desk .grp')].map(g => g.dataset.fn + ':' + g.hidden), exp: document.querySelector('#fn-go').getAttribute('aria-expanded') })))); } await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
    // The engine room in one tap (the owner, 10 December 2026), from the outside view, then from elsewhere on foot.
    await tap('#fn-er');
    check(await inside('room:machinery:engine-room'), `${label}: one tap on the engine room icon puts one in the engine room (${await page.evaluate(() => window.__ferry.whereOnFoot())})`);
    await page.evaluate(() => window.__ferry.travelTo('room:bridge:wheelhouse'));
    await tap('#fn-er');
    check(await inside('room:machinery:engine-room'), `${label}: and again from the wheelhouse on foot`);
    await page.evaluate(() => window.__ferry.leaveWalk && window.__ferry.leaveWalk());
    if (!(await page.evaluate(() => document.body.classList.contains('walking')))) {
      await tap('#boarding a[data-boarding="engine"]');
      check(await inside('room:machinery:engine-room'), `${label}: the "Go to the engine room" link under her name goes there`);
      await page.evaluate(() => window.__ferry.leaveWalk && window.__ferry.leaveWalk());
    } else check(false, `${label}: could not leave the walk to try the link`);
    await tap('#fn-go');
    const ecr = quick.find(q => q.room === 'room:machinery:ecr');
    await tap(`#go .btn[data-room="${ecr.room}"]`);
    check(await page.evaluate(() => document.body.classList.contains('walking')), `${label}: from the outside view a press goes aboard`);
    check(await inside(ecr.room), `${label}: and puts one in the engine control room (${await page.evaluate(() => window.__ferry.whereOnFoot())})`);
    check(await page.locator('#go').isHidden(), `${label}: the buttons are put away after travelling`);
    if (label === 'desktop') {
      const bad = [];
      for (const q of quick) {
        await tap('#fn-go');
        await tap(`#go .btn[data-room="${q.room}"]`);
        if (!(await inside(q.room))) bad.push(`${q.name} (at ${await page.evaluate(() => window.__ferry.whereOnFoot())})`);
      }
      check(bad.length === 0, `on foot, every button puts one inside its place (${bad.length ? 'not: ' + bad.join('; ') : 'all'})`);
    } else {
      await tap('#fn-go');
      await page.screenshot({ path: '/tmp/quick-phone.png' });
      const box = await page.locator('#go').boundingBox();
      check(box && box.x >= 0 && box.x + box.width <= viewport.width + 1, `phone: the list fits the screen's width (${box && Math.round(box.width)} px)`);
      const bridge = quick.find(q => q.room === 'room:bridge:wheelhouse');
      await tap(`#go .btn[data-room="${bridge.room}"]`);
      check(await inside(bridge.room), `phone: on foot a press puts one in the wheelhouse`);
    }
    await page.close();
  }
  check(errors.length === 0, `no errors in the console (${errors.slice(0, 3).join(' | ') || 'none'})`);
  await browser.close();
  console.log(fails.length ? `\n${fails.length} FAILED` : '\nall passed');
  process.exit(fails.length ? 1 : 0);
})();
