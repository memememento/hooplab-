/* Quick whole-app check: every tab and every training day renders, key sheets open, nothing throws.
   Run: node tests/smoke.test.js */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const { ROOT, serve, ok, done, PHONE } = require('./lib');
(async () => {
  const srv = await serve(), browser = await chromium.launch();
  const ctx = await browser.newContext(PHONE), page = await ctx.newPage();
  const errors = [], outside = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', r => { const u = r.url(); if (!u.startsWith(srv.url) && !u.startsWith('blob:') && !u.startsWith('data:')) outside.push(u); });
  await page.goto(srv.url); await page.waitForSelector('[data-act="tab"]');

  const ver = await page.evaluate(() => APP_VERSION);
  ok(/^\d+\.\d+\.\d+$/.test(ver), 'app version set', ver);
  ok(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').includes(`hooplab-${ver}`), 'service worker cache name matches the version');
  ok(fs.readFileSync(path.join(ROOT, 'HoopLab-standalone.html'), 'utf8').includes(`APP_VERSION = '${ver}'`), 'standalone file is the same version');

  for (const t of ['today', 'train', 'elbow', 'dunk', 'progress']) {
    await page.click(`[data-act="tab"][data-tab="${t}"]`); await page.waitForTimeout(150);
    ok((await page.textContent('#main')).trim().length > 80, `tab renders: ${t}`);
  }
  // every weekday plan for every program week builds, with its stretch blocks where they exist
  const plans = await page.evaluate(() => { const out = []; for (let w = 1; w <= 8; w++) for (const d of ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']) { const p = PROGRAM.plan(d, w); out.push({ w, d, n: p.items.length, title: p.title, st: p.stretch ? Object.keys(p.stretch).join('+') : '' }); } return out; });
  ok(plans.length === 56 && plans.every(p => p.title), 'all 56 day plans build (8 weeks × 7 days)');
  ok(plans.filter(p => p.st).length >= 8 * 5, 'training days carry stretch blocks', JSON.stringify(plans.filter(p => p.w === 1).map(p => p.st)));
  // each day of this week renders in Train
  await page.click('[data-act="tab"][data-tab="train"]');
  const days = await page.evaluate(() => { const m = mondayOf(today()), out = []; for (let i = 0; i < 7; i++) { ui.trainDate = addDays(m, i); render(true, false); out.push(document.querySelector('#main').textContent.length); } ui.trainDate = today(); render(true, false); return out; });
  ok(days.length === 7 && days.every(n => n > 150), 'all seven days render in Train', days.join());
  // every exercise has a picture and opens
  const ex = await page.evaluate(() => { const ids = EX.list.map(e => e.id), bad = []; for (const id of ids) { try { const h = exSheetHTML(id, today()); if (!h || h.length < 100 || !h.includes('<svg')) bad.push(id); } catch (e) { bad.push(id + ':' + e.message); } } return { n: ids.length, bad }; });
  ok(ex.n > 60 && ex.bad.length === 0, `all ${ex.n} exercise sheets build with a picture`, ex.bad.join());
  // the elbow prescription is intact
  await page.click('[data-act="tab"][data-tab="elbow"]'); await page.waitForTimeout(150);
  ok((await page.textContent('#main')).includes('Giovanni Versace'), 'Elbow Rehab names the prescribing physiotherapist');
  await page.click('[data-act="elbowExtra"]'); // the additional exercises are folded away until opened
  ok((await page.textContent('#main')).includes('ONLY PERFORM AFTER APPROVAL FROM MY PHYSIOTHERAPIST'), 'additional elbow exercises keep their approval warning');
  // reminders page + a calendar file
  const r = await page.request.get(srv.url + 'reminders.html'); ok(r.ok() && (await r.text()).includes('.ics'), 'reminders page loads');
  const cal = fs.readdirSync(path.join(ROOT, 'cal')); ok(cal.length === 288 && !cal.some(f => fs.readFileSync(path.join(ROOT, 'cal', f), 'utf8').includes('SUMMARY:HoopLab')), '288 calendar files, none titled HoopLab');
  // backup round trip keeps camera jumps
  const kept = await page.evaluate(() => { S.jumps.push({ id: 'x1', date: today(), reach: 96, standing: 20.5, approach: null, notes: 'Measured with camera', cam: true }); save(); const copy = migrate(JSON.parse(JSON.stringify(S))); return copy.jumps.some(j => j.id === 'x1' && j.cam && j.standing === 20.5); });
  ok(kept, 'saved state keeps camera jumps through migrate()');
  ok(outside.length === 0, 'no request left the site', outside.join(' '));
  ok(errors.length === 0, 'no page errors', errors.join(' | '));
  await browser.close(); await srv.close(); done();
})().catch(e => { console.error(e); process.exit(1); });
