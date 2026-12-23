/* Everyday flows, done the way a person would with taps and typing, then checked against what was saved.
   Run: node tests/flows.test.js */
const { chromium } = require('playwright');
const { serve, ok, near, done, PHONE, dismissCele } = require('./lib');
(async () => {
  const srv = await serve(), browser = await chromium.launch();
  const ctx = await browser.newContext(PHONE), page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(srv.url); await page.waitForSelector('[data-act="tab"]');
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('hooplab.v1')));
  const tab = t => page.click(`[data-act="tab"][data-tab="${t}"]`);
  const sheetGone = () => page.waitForFunction(() => !SHEET);
  const T = await page.evaluate(() => ({ today: today(), mon: mondayOf(today()), thu: addDays(mondayOf(today()), 3), tue: addDays(mondayOf(today()), 1) }));

  // morning check-in
  await page.click('#main [data-act="rdOpen"]');
  await page.fill('#sheetBody input[name="sleep"]', '7.5');
  await page.click('#sheetBody [name="energy"] [data-v="4"]');
  await page.click('#sheetBody .btn.primary'); await page.waitForTimeout(300);
  let S = await state();
  ok(S.readiness[T.today] && S.readiness[T.today].sleep === 7.5 && S.readiness[T.today].energy === 4, 'check-in saved', JSON.stringify(S.readiness));
  ok(/GREEN|YELLOW|RED/i.test(await page.textContent('#sheetBody, #main')), 'check-in shows a readiness level');
  await page.evaluate(() => closeSheet()); await sheetGone();

  // protein from Today
  await page.click('#main [data-act="proteinForm"]');
  await page.fill('#sheetBody input[name="g"]', '42');
  await page.click('#sheetBody [data-act="pAdd"]'); await page.waitForTimeout(300);
  S = await state();
  const pt = await page.evaluate(() => proteinTotal(today()));
  ok(pt === 42 && S.protein[T.today][0].name === 'Protein', 'protein saved with grams only (the food name is optional)', JSON.stringify(S.protein));
  if (await page.evaluate(() => !!SHEET)) { await page.evaluate(() => closeSheet()); await sheetGone(); }
  ok((await page.textContent('#main')).includes('42'), 'Today shows the protein total');

  // a full Thursday session: tick every exercise, log a set, finish
  await tab('train');
  await page.evaluate(d => { ui.trainDate = d; render(true, false); }, T.thu);
  await page.evaluate(() => [...document.querySelectorAll('#main [data-act="exOpen"]')].find(e => /Goblet/.test(e.textContent)).click());
  await page.waitForSelector('#sheetBody .setrow');
  const inputs = await page.$$('#sheetBody .setrow input');
  await inputs[0].fill('35'); await inputs[1].fill('8');
  await page.click('#sheetBody .setrow .status'); await page.waitForTimeout(250);
  ok(await page.$('#sheetBody .setrow.done'), 'a logged set shows as done');
  ok(!(await page.isHidden('#timer')), 'rest timer starts after a set');
  await page.click('#tClose');
  S = await state();
  const w = S.workouts[T.thu] || {};
  ok(JSON.stringify(w).includes('35'), 'set weight saved under the right day', JSON.stringify(w).slice(0, 200));
  await page.evaluate(() => closeSheet()); await sheetGone();
  const quick = await page.$$('#main [data-act="exQuick"]');
  for (let i = 0; i < quick.length; i++) { const q = (await page.$$('#main [data-act="exQuick"]'))[i]; if (!(await q.evaluate(e => e.classList.contains('done')))) await q.click(); }
  await dismissCele(page);
  const prog = await page.evaluate(d => dayProgress(d), T.thu);
  ok(prog.done === prog.total && prog.total >= 8, 'every exercise ticked', JSON.stringify(prog));
  ok(await page.evaluate(d => sessionDone(d), T.thu), 'ticking the last exercise completes the session by itself');
  await page.click('#main [data-act="sessionToggle"]'); await page.waitForTimeout(200);
  ok(!(await page.evaluate(d => sessionDone(d), T.thu)), 'tapping "Session complete" undoes it');
  await page.click('#main [data-act="sessionToggle"]'); await dismissCele(page);
  ok(await page.evaluate(d => sessionDone(d), T.thu), 'and tapping again marks it complete');
  ok((await page.$$('#main .wd.done')).length >= 1, 'week strip shows the finished day');
  await page.fill('#main textarea', 'Felt <b>strong</b> & fast'); await page.locator('#main textarea').blur(); await page.waitForTimeout(200);
  await page.evaluate(() => render(true, false));
  ok(await page.inputValue('#main textarea') === 'Felt <b>strong</b> & fast' && !(await page.$('#main textarea b')), 'session note kept and shown as plain text');

  // stretch block ticks do not count as exercises
  await page.click('#main [data-act="stToggle"]');
  const st = await page.$('#main [data-act="stTick"]'); if (st) await st.click();
  ok((await page.evaluate(d => dayProgress(d), T.thu)).total === prog.total, 'stretches do not change the exercise count');

  // game log on Tuesday
  await page.evaluate(d => { ui.trainDate = d; render(true, false); }, T.tue);
  await page.click('#main [data-act="gameForm"]');
  await page.fill('#gForm [name="duration"]', '90'); await page.fill('#gForm [name="points"]', '14');
  for (const n of ['energy', 'first', 'second']) await page.click(`#gForm [name="${n}"] [data-v="4"]`);
  await page.click('#gForm [name="rpe"] [data-v="7"]');
  await page.click('#sheetBody [data-act="gameSave"]'); await sheetGone(); await dismissCele(page);
  S = await state();
  ok(S.games.length === 1 && S.games[0].date === T.tue && S.games[0].points === 14 && S.games[0].rpe === 7, 'game saved', JSON.stringify(S.games));
  ok((await page.textContent('#main')).includes('Game logged'), 'game day shows the logged game');

  // weigh-in
  await tab('progress'); await page.click('#main [data-act="progTab"][data-v="weight"], #main .seg.scroll button:nth-child(2)');
  await page.fill('#main input[name="lb"], #main input[type="number"]', '209.4');
  await page.click('#main .btn.primary'); await page.waitForTimeout(300);
  S = await state();
  ok(S.weights.length === 1 && S.weights[0].lb === 209.4, 'weigh-in saved', JSON.stringify(S.weights));
  ok((await page.textContent('#main')).includes('209.4'), 'weigh-in shown');

  // elbow rehab: tick the four prescribed exercises + heat, log symptoms
  await tab('elbow');
  const rt = await page.$$('#main [data-act="rehabToggle"]');
  for (let i = 0; i < rt.length; i++) await (await page.$$('#main [data-act="rehabToggle"]'))[i].click();
  await page.click('#main [data-act="heatToggle"]');
  S = await state();
  ok(Object.values(S.rehab[T.today] || {}).filter(Boolean).length === 4 && S.heat[T.today], 'four rehab exercises and heat ticked', JSON.stringify([S.rehab, S.heat]));
  const rx = await page.evaluate(() => PRESCRIBED.map(id => { const e = EX.byId[id]; return e.name + '|' + e.rxText; }));
  ok(rx.join(';') === 'Wrist flexion strengthening isometric, palm up|3 sets · 8 repetitions · 3-second hold;Wrist Flexors Stretch|2 sets · 4 repetitions · 10-second hold;Glenohumeral Positional Control Triceps Press (JEMS)|3 sets · 8 repetitions · 5-second hold;Wrist/finger flexion strengthening, squeezing ball or hand grip|3 sets · 6 repetitions · 3-second hold', 'prescribed doses are exactly as written by the physiotherapist', rx.join(';'));
  await tab('today');
  ok((await page.textContent('#main')).includes('4/4') || (await page.textContent('#main')).includes('4 of 4'), 'Today shows rehab 4 of 4');

  // settings: change the theme, then a backup round trip
  await page.click('[data-act="settings"]');
  await page.selectOption('#sheetBody select[name="theme"]', 'light');
  await page.click('#sheetBody .btn.primary'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.documentElement.dataset.theme) === 'light', 'theme change applies');
  if (await page.evaluate(() => !!SHEET)) { await page.evaluate(() => closeSheet()); await sheetGone(); }
  const before = await state();
  await page.evaluate(() => { localStorage.setItem('hooplab.apiKey', 'sk-ant-test-key'); saveFile = async (name, text) => { window.__bk = text; return 'saved'; }; });
  await page.click('[data-act="settings"]'); await page.click('#sheetBody [data-act="exportData"]:not([data-photos="1"])'); await page.waitForFunction(() => window.__bk);
  const backup = await page.evaluate(() => window.__bk);
  await page.evaluate(() => closeSheet()); await sheetGone();
  await page.evaluate(() => { localStorage.removeItem('hooplab.v1'); });
  await page.reload(); await page.waitForSelector('[data-act="tab"]');
  ok((await state()) === null || (await page.evaluate(() => S.games.length)) === 0, 'after erasing, the app starts empty');
  await page.click('[data-act="settings"]');
  await page.setInputFiles('#sheetBody input[data-chg="importData"]', { name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(backup) });
  await page.waitForTimeout(400);
  if (await page.isVisible('#ask')) await page.click('#askOk');
  await page.waitForTimeout(600);
  const after = await state();
  ok(after && after.games.length === 1 && after.weights.length === 1 && after.readiness[T.today] && JSON.stringify(after.workouts) === JSON.stringify(before.workouts) && JSON.stringify(after.rehab) === JSON.stringify(before.rehab), 'backup restores games, weigh-ins, check-ins, workouts and rehab');
  ok(!backup.includes('sk-ant'), 'backup never contains the API key');

  ok(errors.length === 0, 'no page errors', errors.join(' | '));
  await browser.close(); await srv.close(); done();
})().catch(e => { console.error(e); process.exit(1); });
