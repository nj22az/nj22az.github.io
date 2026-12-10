// Quick travel buttons: they show only what fits where one is, and each puts one inside the place it names.
//
//   node ferry/checks/quick.cjs          (the site served on port 8765: python3 -m http.server 8765)
//
// The owner, 9 and 10 December 2026: "I need quick travel buttons in the Chisum", "Add quick buttons so I can travel to
// the engine room quickly", "Use intelligent buttons only show the buttons I need". Everything is pressed for real.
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
    const tap = async sel => {
      await page.waitForTimeout(400);
      const loc = page.locator(sel).first();
      if (await loc.isVisible()) await loc.scrollIntoViewIfNeeded();
      const b = await loc.boundingBox();
      if (!b) throw new Error('not shown: ' + sel);
      await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    };
    const shown = () => page.evaluate(() => [...document.querySelectorAll('#go .btn[data-room]')].map(b => ({ room: b.dataset.room, name: b.textContent })));
    const inside = room => page.evaluate(room => {
      const f = window.__ferry, w = f.state.walk, [, deck, id] = room.split(':');
      const sp = f.spaces.find(s => s.deck === deck && s.id === id);
      if (!w || !sp) return false;
      return sp.stand ? true : (w.x >= sp.min[0] - 0.3 && w.x <= sp.max[0] + 0.3 && w.z >= sp.min[2] - 0.3 && w.z <= sp.max[2] + 0.3 && w.y >= sp.min[1] - 0.7 && w.y <= sp.max[1] + 0.2);
    }, room);
    const where = () => page.evaluate(() => window.__ferry.whereOnFoot());

    // Outside: a few places only.
    await tap('#fn-go');
    let list = await shown();
    check(list.length <= 7 && list.some(b => b.room === 'room:machinery:ecr') && list.some(b => b.room === 'room:machinery:engine-room'),
      `${label}: outside, ${list.length} buttons (${list.map(b => b.name).join(', ')})`);
    await tap('#go .btn[data-room="room:machinery:ecr"]');
    check(await inside('room:machinery:ecr'), `${label}: one press from outside puts one in the engine control room (${await where()})`);
    check(await page.locator('#go').isHidden(), `${label}: the buttons are put away after travelling`);

    // In the engine room: its rooms and a way elsewhere, not the cabins.
    await tap('#fn-go');
    list = await shown();
    const names = list.map(b => b.name);
    check(names.includes('Engine room') && names.includes('Engine workshop') && names.includes('Bridge') && !names.includes('Galley') && list.length <= 14,
      `${label}: in the engine control room, ${list.length} buttons (${names.join(', ')})`);
    if (label === 'phone') await page.screenshot({ path: '/tmp/smart-phone-er.png' });
    await tap('#go .btn[data-room="room:bridge:wheelhouse"]');
    check(await inside('room:bridge:wheelhouse'), `${label}: "Bridge" from the engine room goes to the wheelhouse`);
    await tap('#fn-go');
    list = await shown();
    check(list.some(b => b.room === 'room:bridge:chart-room') && list.some(b => b.room === 'room:machinery:ecr') && !list.some(b => b.room === 'room:machinery:workshop'),
      `${label}: on the bridge, ${list.length} buttons (${list.map(b => b.name).join(', ')})`);
    if (label === 'phone') await page.screenshot({ path: '/tmp/smart-phone-bridge.png' });

    if (label === 'desktop') {
      await tap('#go .btn.all');
      const all = await shown();
      const bad = [];
      for (const q of all) {
        await page.evaluate(() => { if (document.querySelector('#go').closest('.grp').hidden) document.querySelector('#fn-go').click(); });
        if (!(await page.locator('#go .btn.all[aria-pressed="true"]').count())) await tap('#go .btn.all');
        await tap(`#go .btn[data-room="${q.room}"]`);
        if (!(await inside(q.room))) bad.push(`${q.name} (at ${await where()})`);
      }
      check(all.length >= 30 && bad.length === 0, `"All places" lists ${all.length}, each puts one inside its place (${bad.length ? 'not: ' + bad.join('; ') : 'all'})`);
    } else {
      await tap('#go .btn[data-room="room:machinery:ecr"]');
      const box = await page.locator('#bar').boundingBox();
      check(box && box.x >= 0 && box.x + box.width <= viewport.width + 1, `phone: the bar fits the screen's width`);
    }
    // The links under her name, from outside.
    await page.evaluate(() => window.__ferry.leaveWalk());
    await tap('#boarding a[data-boarding="ecr"]');
    check(await inside('room:machinery:ecr'), `${label}: "Go to the control room" under her name goes there`);
    await page.close();
  }
  check(errors.length === 0, `no errors in the console (${errors.slice(0, 3).join(' | ') || 'none'})`);
  await browser.close();
  console.log(fails.length ? `\n${fails.length} FAILED` : '\nall passed');
  process.exit(fails.length ? 1 : 0);
})();
