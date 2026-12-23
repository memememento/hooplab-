/* One check per bug fixed in 1.11.0, so none of them comes back unnoticed.
   Run: node tests/bugs.test.js */
const { chromium } = require('playwright');
const { serve, ok, done, PHONE, dismissCele } = require('./lib');
(async () => {
  const srv = await serve(), browser = await chromium.launch();
  const errors = [];
  const fresh = async (opts = {}) => {
    const ctx = await browser.newContext({ ...PHONE, ...opts }), page = await ctx.newPage();
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(srv.url); await page.waitForSelector('[data-act="tab"]');
    return page;
  };
  const tab = (page, t) => page.click(`[data-act="tab"][data-tab="${t}"]`);
  const gone = page => page.waitForFunction(() => !SHEET);
  const close = async page => { await page.evaluate(() => closeSheet()); await gone(page); };
  let page = await fresh();
  const D = await page.evaluate(() => { const m = mondayOf(today()); return { today: today(), yest: addDays(today(), -1), tue: addDays(m, 1), thu: addDays(m, 3), fri: addDays(m, 4) }; });
  const show = (page, d) => page.evaluate(d => { ui.tab = 'train'; ui.trainView = 'week'; ui.trainDate = d; render(true, false); }, d);

  // 1. a stretch's dose must never appear on an additional (unapproved) elbow exercise
  await show(page, D.thu);
  await page.click('#main [data-act="stToggle"]'); await page.click('#main [data-act="stOpen"]');
  ok((await page.textContent('#sheetBody')).includes('How much'), 'a stretch shows its own dose');
  await close(page);
  await tab(page, 'elbow'); await page.click('#main [data-act="elbowExtra"]'); await page.click('#main [data-act="extraOpen"]');
  ok(!(await page.textContent('#sheetBody')).includes('How much'), 'an additional elbow exercise shows no dose from elsewhere');
  ok((await page.textContent('#sheetBody')).includes('ONLY PERFORM AFTER APPROVAL FROM MY PHYSIOTHERAPIST'), 'and keeps its approval warning');
  await close(page);

  // 2. changing the date in the symptom form shows that day's entry; nothing is deleted or overwritten by accident
  await page.evaluate(D => { S.elbow[D.today] = { daily: 1, during: 0, after: 0, notes: 'today note' }; S.elbow[D.yest] = { daily: 5, during: 6, after: 2, notes: 'flare-up' }; save(); render(); }, D);
  await page.click('#main [data-act="elbowForm"]');
  await page.fill('#eForm input[name="date"]', D.yest); await page.waitForTimeout(250);
  const shown = await page.evaluate(() => ({ daily: document.querySelector('#eForm [name="daily"]').value, notes: document.querySelector('#eForm [name="notes"]').value }));
  ok(shown.daily === '5' && shown.notes === 'flare-up', 'picking another date loads that day\'s entry', JSON.stringify(shown));
  await page.click('#sheetBody [data-act="elbowSave"]'); await gone(page);
  let S = await page.evaluate(() => S);
  ok(S.elbow[D.today] && S.elbow[D.today].notes === 'today note' && S.elbow[D.yest].daily === 5 && S.elbow[D.yest].during === 6 && S.elbow[D.yest].notes === 'flare-up', 'both entries are intact after saving', JSON.stringify(S.elbow));

  // 3. editing sets on a lighter (deload) week starts from the full number, not the reduced one
  const base = await page.evaluate(D => { S.program.deload = true; save(); const pl = planFor(D.thu), it = pl.items.find(i => i.ex === 'goblet_squat') || pl.items.find(i => i.sets > 1); window.__it = it.ex; return { ex: it.ex, sets: it.sets, shown: rxOf(D.thu, it, pl).sets }; }, D);
  ok(base.shown === base.sets - 1, 'deload week shows one fewer set', JSON.stringify(base));
  await show(page, D.thu);
  await page.click(`#main [data-act="exOpen"][data-ex="${base.ex}"]`); await page.click('#sheetBody [data-act="rxEdit"]');
  await page.fill('#rxEdit [name="rest"]', '75'); await page.click('#rxEdit [data-act="rxSave"]'); await page.waitForTimeout(200);
  S = await page.evaluate(() => S);
  const saved = Object.values(S.customRx)[0];
  ok(saved && saved.sets === base.sets && saved.rest === 75, 'saving only the rest keeps the full sets', JSON.stringify(S.customRx));
  await close(page); await page.evaluate(() => { S.program.deload = false; S.customRx = {}; save(); });

  // 4. game log: no duplicates, no false "complete", clean undo
  await show(page, D.tue);
  await page.click('#main [data-act="gameForm"]');
  await page.click('#gForm [name="energy"] [data-v="4"]'); await page.click('#gForm [name="rpe"] [data-v="7"]');
  await page.click('#sheetBody [data-act="gameSave"]'); await gone(page); await dismissCele(page);
  await page.click('#main [data-act="exQuick"][data-ex="game"]'); await page.waitForTimeout(250);
  ok(await page.textContent('#sheetTitle') === 'Edit game', 'tapping the game tick opens the saved game, not a blank one');
  await page.click('#sheetBody [data-act="gameSave"]'); await gone(page);
  ok(await page.evaluate(() => S.games.length) === 1, 'saving again does not add a second game');
  const moved = await page.evaluate(D => { const g = S.games[0]; ACT.gameForm({ dataset: { id: g.id } }); document.querySelector('#gForm [name="date"]').value = D.thu; ACT.gameSave(document.querySelector('#sheetBody [data-act="gameSave"]')); return { n: S.games.length, date: S.games[0].date, tueDone: sessionDone(D.tue), thuDone: sessionDone(D.thu), tueTick: itemStatus(D.tue, planFor(D.tue).items.find(i => i.ex === 'game')) }; }, D);
  ok(moved.n === 1 && moved.date === D.thu && !moved.tueDone && !moved.tueTick, 'moving a game off Tuesday un-completes Tuesday', JSON.stringify(moved));
  ok(!moved.thuDone, 'a game on a training day does not mark that day\'s workout complete', JSON.stringify(moved));
  await page.evaluate(D => { const g = S.games[0]; ACT.gameForm({ dataset: { id: g.id } }); document.querySelector('#gForm [name="date"]').value = D.tue; ACT.gameSave(document.querySelector('#sheetBody [data-act="gameSave"]')); }, D);
  ok(await page.evaluate(D => sessionDone(D.tue), D), 'moving it back completes Tuesday again');
  await dismissCele(page);
  await show(page, D.tue); await page.click('#main [data-act="gameForm"]'); await page.click('#sheetBody [data-act="gameDel"]'); await page.click('#askOk'); await gone(page);
  const del = await page.evaluate(D => ({ n: S.games.length, done: sessionDone(D.tue), tick: itemStatus(D.tue, planFor(D.tue).items.find(i => i.ex === 'game')) }), D);
  ok(del.n === 0 && !del.done && !del.tick, 'deleting the game un-completes Tuesday', JSON.stringify(del));

  // 5. a camera standing jump must not blank the approach number from an earlier test
  await page.evaluate(D => { S.profile.standingReach = 96; S.jumps = [{ id: 'a', date: addDays(D.today, -20), reach: 96, standing: 22, approach: 27, notes: '' }, { id: 'b', date: D.today, reach: null, standing: 23.5, approach: null, notes: 'Measured with camera', cam: true }]; save(); }, D);
  const dc = await page.evaluate(() => { const c = dunkCalc(); return { appr: c.appr, stand: c.stand, reach: latestJump().reach }; });
  ok(dc.appr === 27 && dc.stand === 23.5 && dc.reach === 96, 'Dunk Lab uses the latest approach and the latest standing jump', JSON.stringify(dc));
  await tab(page, 'dunk');
  ok(!(await page.textContent('#main')).includes('Add a jump test') && (await page.textContent('#main')).includes('27'), 'Dunk Lab still shows the approach number');
  await page.evaluate(() => { S.jumps = []; save(); });

  // 6. Friday completes when rehab is the last thing ticked
  await show(page, D.fri);
  const q = await page.$$('#main [data-act="exQuick"]');
  for (let i = 0; i < q.length; i++) await (await page.$$('#main [data-act="exQuick"]'))[i].click();
  ok(!(await page.evaluate(D => sessionDone(D.fri), D)), 'Friday is not complete before rehab is done');
  await page.evaluate(D => { for (const id of PRESCRIBED) ACT.rehabToggle({ dataset: { date: D.fri, ex: id } }, { stopPropagation() { } }); }, D);
  const fr = await page.evaluate(D => ({ p: dayProgress(D.fri), done: sessionDone(D.fri) }), D);
  ok(fr.p.done === fr.p.total && fr.done, 'ticking rehab last completes Friday', JSON.stringify(fr));

  // 7. an AI review cut off by closing the app does not stay "running"
  await page.evaluate(() => { coachState().ai.running = true; save(); });
  await page.reload(); await page.waitForSelector('[data-act="tab"]');
  await tab(page, 'train'); await page.click('#main [data-act="coachOpen"]');
  ok(!(await page.$('#sheetBody [data-act="aiRun"][disabled]')) && (await page.textContent('#sheetBody [data-act="aiRun"]')).includes('Run AI review'), 'after a restart the AI review button works again');
  await close(page);

  // 9. edited reps text is shown as text
  await page.evaluate(D => { const pl = planFor(D.thu), it = pl.items.find(i => i.sets > 1); S.customRx[`p${pl.phase}.${pl.day}.${it.ex}`] = { sets: 3, rest: 60, reps: '4 <i id="inj">x</i>', load: '' }; save(); }, D);
  await show(page, D.thu);
  ok(!(await page.$('#main #inj')) && (await page.textContent('#main')).includes('<i id="inj">'), 'typed reps text cannot turn into page markup');
  await page.evaluate(() => { S.customRx = {}; save(); });

  // 12. small text fields no longer make the iPhone zoom in (needs 16px or more)
  await page.evaluate(() => { S.milestones.standing = { done: true, date: today() }; save(); }); await tab(page, 'dunk');
  await page.click('#main .medal[data-k="standing"]');
  const fs = await page.$eval('#sheetBody input[data-chg="msDate"]', e => parseFloat(getComputedStyle(e).fontSize));
  await close(page);
  ok(fs >= 16, 'milestone date field is 16px or larger', String(fs));
  const all = await page.evaluate(() => { const bad = []; for (const t of ['today', 'train', 'elbow', 'dunk', 'progress']) { ui.tab = t; render(); document.querySelectorAll('#main input:not([type=range]):not([type=checkbox]):not([type=file]), #main select, #main textarea').forEach(e => { const f = parseFloat(getComputedStyle(e).fontSize); if (f < 16) bad.push(t + ':' + (e.name || e.id || e.type) + ':' + f); }); } return bad; });
  ok(all.length === 0, 'no field on any tab is under 16px', all.join());
  // the "more numbers" panel in Dunk Lab stays open while you change a number in it
  await page.evaluate(() => { S.profile.standingReach = 96; S.jumps = [{ id: 'a', date: today(), reach: 96, standing: 22, approach: 27, notes: '' }]; save(); ui.tab = 'dunk'; render(); });
  await page.click('#main details.more summary'); await page.waitForTimeout(100);
  await page.fill('#main input[data-chg="clearance"]', '8'); await page.locator('#main input[data-chg="clearance"]').blur(); await page.waitForTimeout(200);
  ok(await page.evaluate(() => S.profile.dunkClearance === 8 && document.querySelector('#main details.more').open), 'Dunk Lab settings panel stays open after a change');

  // 11. day counting is right across a clock change in the UK
  const uk = await fresh({ timezoneId: 'Europe/London' });
  const dd = await uk.evaluate(() => [daysBetween('2027-03-27', '2027-03-28'), daysBetween('2027-03-28', '2027-03-29'), daysBetween('2027-10-30', '2027-10-31'), daysBetween('2027-10-31', '2027-11-01'), daysBetween('2026-12-01', '2027-03-01')]);
  ok(dd.join() === '1,1,1,1,90', 'days between dates are right across UK clock changes', dd.join());

  ok(errors.length === 0, 'no page errors', errors.join(' | '));
  await browser.close(); await srv.close(); done();
})().catch(e => { console.error(e); process.exit(1); });
