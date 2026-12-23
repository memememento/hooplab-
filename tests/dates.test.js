/* Date edge cases in the user's time zone: week boundaries, New Year, clock changes, late evening.
   Run: node tests/dates.test.js */
const { chromium } = require('playwright');
const { serve, ok, done, PHONE } = require('./lib');
const CASES = [
  ['2026-12-27T23:30:00', 'sun', '2026-12-21'], // Sunday late evening: still this week
  ['2026-12-28T00:10:00', 'mon', '2026-12-28'], // just after midnight Monday: new week
  ['2027-01-01T08:00:00', 'fri', '2026-12-28'], // New Year inside a week
  ['2027-03-14T12:00:00', 'sun', '2027-03-08'], // clocks go forward (23-hour day)
  ['2027-03-15T07:00:00', 'mon', '2027-03-15'],
  ['2027-11-07T12:00:00', 'sun', '2027-11-01'], // clocks go back (25-hour day)
  ['2027-11-08T07:00:00', 'mon', '2027-11-08'],
  ['2028-02-29T21:00:00', 'tue', '2028-02-28'], // leap day
];
(async () => {
  const srv = await serve(), browser = await chromium.launch();
  for (const [when, key, monday] of CASES) {
    const ctx = await browser.newContext({ ...PHONE, timezoneId: 'America/Toronto' }), page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(String(e)));
    await page.clock.install({ time: new Date(when + (when < '2027-03-14' || when >= '2027-11-07T02' ? '-05:00' : '-04:00')) });
    await page.goto(srv.url); await page.waitForSelector('[data-act="tab"]');
    const r = await page.evaluate(() => {
      const t = today(), m = mondayOf(t), week = Array.from({ length: 7 }, (_, i) => addDays(m, i));
      const tabs = ['today', 'train', 'elbow', 'dunk', 'progress'].map(k => { ui.tab = k; render(); return document.querySelector('#main').textContent.length > 80; });
      return { t, key: dayKey(t), m, week, keys: week.map(dayKey).join(), span: daysBetween(week[0], week[6]), next: addDays(t, 1), back: addDays(addDays(t, 1), -1), tabs, strip: document.querySelectorAll('.wkstrip .wd').length };
    });
    const d = when.slice(0, 10);
    ok(r.t === d && r.key === key, `${when}: today is ${d} (${key})`, JSON.stringify([r.t, r.key]));
    ok(r.m === monday && r.keys === 'mon,tue,wed,thu,fri,sat,sun' && new Set(r.week).size === 7 && r.span === 6, `${when}: week starts ${monday} and has seven different days`, JSON.stringify(r));
    ok(r.back === r.t && r.next !== r.t, `${when}: adding and removing a day round-trips`);
    ok(r.tabs.every(Boolean) && errors.length === 0, `${when}: every tab renders without errors`, errors.join(' | '));
    await ctx.close();
  }
  await browser.close(); await srv.close(); done();
})().catch(e => { console.error(e); process.exit(1); });
