/* The 1.12 visuals: day colours, moving figures, session-complete screen, personal bests, medals.
   Run: node tests/fx.test.js */
const { chromium } = require('playwright');
const { serve, ok, done, PHONE, dismissCele } = require('./lib');
(async () => {
  const srv = await serve(), browser = await chromium.launch();
  const errors = [];
  const fresh = async (when, opts = {}) => {
    const ctx = await browser.newContext({ ...PHONE, timezoneId: 'America/Toronto', ...opts }), page = await ctx.newPage();
    page.on('pageerror', e => errors.push(String(e)));
    await page.clock.setFixedTime(new Date(when));
    await page.goto(srv.url); await page.waitForSelector('[data-act="tab"]');
    return page;
  };
  const gone = page => page.waitForFunction(() => !SHEET);
  const close = async page => { await page.evaluate(() => closeSheet()); await gone(page); };
  const THU = '2026-12-17T12:00:00-05:00', TUE = '2026-12-15T12:00:00-05:00', MON = '2026-12-14T12:00:00-05:00';

  /* ---- day colours ---- */
  let page = await fresh(THU);
  const tones = await page.evaluate(() => PROGRAM.DAYS.map(d => PROGRAM.plan(d, 1).tone).join());
  ok(tones === 'rec,game,rec,work,work,work,work', 'every day has a colour: recovery, game or work', tones);
  const strip = await page.$$eval('#main .wkstrip .wd', els => els.map(e => [...e.classList].find(c => c.startsWith('tone-'))).join());
  ok(strip === 'tone-rec,tone-game,tone-rec,tone-work,tone-work,tone-work,tone-work', 'the week strip carries the day colours', strip);
  ok(await page.$('#main .today-hero.tone-work > svg.court-art'), 'Thursday: orange Today card with the court drawing');
  const col = async p => p.$eval('#main .today-hero .eyebrow', e => getComputedStyle(e).color);
  const cThu = await col(page);
  await page.context().close();
  page = await fresh(TUE); ok(await page.$('#main .today-hero.tone-game'), 'Tuesday: game-day colour on the Today card'); const cTue = await col(page); await page.context().close();
  page = await fresh(MON); ok(await page.$('#main .today-hero.tone-rec'), 'Monday: recovery colour on the Today card'); const cMon = await col(page); await page.context().close();
  ok(new Set([cThu, cTue, cMon]).size === 3, 'the three day colours are actually different', [cThu, cTue, cMon].join(' | '));

  /* ---- moving figures ---- */
  page = await fresh(THU);
  const mv = await page.evaluate(() => {
    const out = { moving: 0, still: [], bad: [], rehabMoves: [] };
    EX.list.forEach(ex => {
      const M = figMotion(ex.id);
      if (/^(rx_|add_)/.test(ex.id) && M) out.rehabMoves.push(ex.id);
      if (!M) { out.still.push(ex.id); return; }
      out.moving++;
      for (let p = 0; p < M.n; p += 0.07) { const s = FIG.moveInner(M, p); if (/NaN|undefined|Infinity/.test(s)) { out.bad.push(ex.id); break; } }
      // the first frame of the moving figure is the first labelled step, joint for joint
      const a = FIG.solve(ex.frames[0].pose), first = FIG.moveInner(M, 0);
      if (!FIG_PEDAL.has(ex.id) && !first.includes(`cx="${Math.round(a.head[0] * 10) / 10}" cy="${Math.round(a.head[1] * 10) / 10}"`)) out.bad.push(ex.id + ':start');
    });
    return out;
  });
  ok(mv.moving >= 50 && mv.bad.length === 0, `${mv.moving} exercises move, with valid drawings at every point`, mv.bad.join());
  ok(mv.rehabMoves.length === 0 && ['rx_flex_iso', 'rx_flex_stretch', 'rx_jems', 'rx_grip'].every(id => mv.still.includes(id)), 'the elbow rehab drawings are left exactly as they were', mv.rehabMoves.join());
  await page.evaluate(() => { ui.tab = 'train'; ui.trainView = 'week'; ui.trainDate = today(); render(); });
  await page.click('#main [data-act="exOpen"][data-ex="goblet_squat"]'); await page.waitForSelector('#sheetBody svg.figmove');
  const f1 = await page.$eval('#sheetBody svg.figmove', e => e.innerHTML); await page.waitForTimeout(900);
  const f2 = await page.$eval('#sheetBody svg.figmove', e => e.innerHTML);
  ok(f1 !== f2, 'the figure in the exercise sheet is moving');
  await page.click('#sheetBody [data-act="figToggle"]');
  ok(!(await page.$('#sheetBody svg.figmove')) && (await page.textContent('#sheetBody .figtag')).includes('Play') && (await page.$$eval('#sheetBody .figwrap .flabel', e => e.length)) >= 2, 'tapping it shows the labelled steps side by side');
  await page.click('#sheetBody [data-act="figToggle"]');
  ok(await page.$('#sheetBody svg.figmove'), 'tapping again plays it');
  await close(page);
  await page.evaluate(() => { ui.tab = 'elbow'; render(); });
  await page.click('#main [data-act="exOpen"][data-ex="rx_flex_iso"]');
  ok(!(await page.$('#sheetBody svg.figmove')) && !(await page.$('#sheetBody .figtag')) && (await page.textContent('#sheetBody')).includes(await page.evaluate(() => EX.byId.rx_flex_iso.rxText)), 'a prescribed elbow exercise keeps its still drawing and its exact dose');
  await close(page); await page.context().close();
  const calm = await fresh(THU, { reducedMotion: 'reduce' });
  await calm.evaluate(() => { ui.tab = 'train'; ui.trainDate = today(); render(); });
  await calm.click('#main [data-act="exOpen"][data-ex="goblet_squat"]');
  ok(!(await calm.$('#sheetBody svg.figmove')) && (await calm.textContent('#sheetBody .figtag')).includes('Play'), 'with Reduce Motion on, figures start still (Play is still offered)');
  await calm.context().close();

  /* ---- personal best + session-complete screen ---- */
  page = await fresh(THU);
  await page.evaluate(() => {
    const t = today(), prev = addDays(t, -7);
    W(prev, true).ex.goblet_squat = { sets: [{ w: 35, r: 8, done: true }, { w: 35, r: 8, done: true }], status: 'done' };
    save(); ui.tab = 'train'; ui.trainView = 'week'; ui.trainDate = t; render();
  });
  const setRow = async (i, w, r) => { await page.fill(`#sheetBody .setrow input[data-chg="setW"] >> nth=${i}`, String(w)); await page.fill(`#sheetBody .setrow input[data-chg="setR"] >> nth=${i}`, String(r)); await page.click(`#sheetBody .setrow [data-act="setDone"] >> nth=${i}`); await page.waitForTimeout(150); };
  await page.click('#main [data-act="exOpen"][data-ex="goblet_squat"]');
  await setRow(0, 30, 8);
  ok(!(await page.$('#sheetBody .setrow.pb')), 'a lighter set than last week is not a personal best');
  await page.click('#sheetBody .setrow [data-act="setDone"] >> nth=0'); await page.waitForTimeout(100);
  await setRow(0, 45, 8);
  ok(await page.$('#sheetBody .setrow.pb') && (await page.textContent('#toast')).includes('Personal best'), 'a heavier set than any earlier day is flagged as a personal best');
  await page.click('#sheetBody .setrow [data-act="setDone"] >> nth=0'); await page.waitForTimeout(100);
  ok(!(await page.$('#sheetBody .setrow.pb')) && !(await page.evaluate(() => S.workouts[today()].ex.goblet_squat.sets[0].pb)), 'un-ticking the set removes the flag');
  await setRow(0, 45, 8);
  await page.evaluate(() => { closeSheet(); TIMER.close(); });
  await gone(page);
  const firstEver = await page.evaluate(() => { const t = today(); const r = exRec(t, 'rdl', true); r.sets = [{ w: 40, r: 8 }]; return isPB(t, 'rdl', 0); });
  ok(firstEver === false, 'the very first time an exercise is logged is not called a personal best');
  await page.evaluate(() => { delete S.workouts[today()].ex.rdl; save(); render(); });
  const quick = await page.$$('#main [data-act="exQuick"]');
  for (let i = 0; i < quick.length; i++) { const q = (await page.$$('#main [data-act="exQuick"]'))[i]; if (!(await q.evaluate(e => e.classList.contains('done')))) await q.click(); }
  await page.waitForSelector('#cele.on');
  const total = await page.evaluate(() => dayProgress(today()).total);
  await page.waitForTimeout(2300);
  const cele = await page.evaluate(() => ({ text: document.querySelector('#cele').textContent, nums: [...document.querySelectorAll('#cele .cele-stats b')].map(b => b.textContent), labels: [...document.querySelectorAll('#cele .cele-stats span')].map(b => b.textContent), days: document.querySelectorAll('#cele .wkstrip .wd').length, tone: document.querySelector('#cele').className, wide: document.documentElement.scrollWidth > innerWidth }));
  ok(cele.text.includes('Session complete') && cele.days === 7 && cele.tone.includes('tone-work'), 'ticking the last exercise opens the session-complete screen', cele.text.slice(0, 80));
  ok(cele.labels[0] === 'Exercises' && cele.nums[0] === String(total) && cele.labels.includes('Personal best') && cele.text.includes('Goblet squat · 45 lb'), 'it counts up to the real numbers and names the personal best', JSON.stringify([cele.nums, cele.labels]));
  ok(cele.text.includes('1 of 6 sessions done this week') && !cele.wide, 'it shows where the week stands and fits the screen');
  await page.click('#cele [data-act="celeClose"]'); await page.waitForFunction(() => !document.querySelector('#cele'));
  ok(await page.evaluate(() => sessionDone(today()) && !document.body.classList.contains('cele-open')), 'Done closes it and the session stays complete');
  await page.evaluate(() => { render(); }); await page.waitForTimeout(700);
  ok(!(await page.$('#cele')), 'it does not come back on its own');
  await page.context().close();
  // small phone
  const small = await fresh(THU, { viewport: { width: 320, height: 568 } });
  await small.evaluate(() => { const t = today(); planFor(t).items.forEach(it => { if (it.ex !== 'REHAB') exRec(t, it.ex, true).status = 'done'; }); PRESCRIBED.forEach(id => { S.rehab[t] = S.rehab[t] || {}; S.rehab[t][id] = true; }); autoComplete(t); commit(); });
  await small.waitForSelector('#cele.on'); await small.waitForTimeout(400);
  const fit = await small.evaluate(() => { const c = document.querySelector('#cele'), b = c.querySelector('button').getBoundingClientRect(); c.scrollTop = c.scrollHeight; const b2 = c.querySelector('button').getBoundingClientRect(); return { wide: c.scrollWidth > c.clientWidth + 1, reach: b.bottom <= innerHeight || b2.bottom <= innerHeight + 1 }; });
  ok(!fit.wide && fit.reach, 'on a small phone the screen fits and the Done button can be reached', JSON.stringify(fit));
  await small.context().close();
  // game day
  const game = await fresh('2026-12-15T21:00:00-05:00');
  await game.evaluate(() => { ui.tab = 'train'; ui.trainDate = today(); render(); ACT.gameForm({ dataset: { date: today() } }); });
  await game.fill('#gForm [name="points"]', '14'); await game.click('#gForm [name="energy"] [data-v="4"]'); await game.click('#gForm [name="rpe"] [data-v="7"]');
  await game.click('#sheetBody [data-act="gameSave"]'); await game.waitForSelector('#cele.on'); await game.waitForTimeout(2200);
  const gt = await game.evaluate(() => ({ t: document.querySelector('#cele').textContent, n: [...document.querySelectorAll('#cele .cele-stats b')].map(b => b.textContent).join(), tone: document.querySelector('#cele').className }));
  ok(gt.t.includes('Game logged') && gt.n === '14,4,7' && gt.tone.includes('tone-game'), 'logging the game on game day shows the game version', JSON.stringify(gt).slice(0, 160));
  await dismissCele(game); await game.context().close();

  /* ---- medals ---- */
  page = await fresh(THU);
  await page.evaluate(() => { ui.tab = 'dunk'; render(); });
  const med = await page.evaluate(() => ({ n: document.querySelectorAll('#main .medal').length, locks: document.querySelectorAll('#main .medal .mlock').length, done: document.querySelectorAll('#main .medal.done').length, note: document.querySelector('#main').textContent.includes('They wait for elbow clearance from your physiotherapist.') }));
  ok(med.n === 8 && med.locks === 4 && med.done === 0 && med.note, 'eight medals, none earned, the four gripping ones marked as waiting for clearance', JSON.stringify(med));
  await page.click('#main .medal[data-k="touch"]'); await page.click('#sheetBody [data-act="msToggle"]'); await gone(page);
  ok(await page.evaluate(() => S.milestones.touch.done && S.milestones.touch.date === today() && document.querySelector('#main .medal[data-k="touch"]').classList.contains('done') && !!document.querySelector('#main .medal[data-k="touch"] .medal-svg.silver')), 'marking a milestone lights up its medal and saves today\'s date');
  await page.click('#main .medal[data-k="grab"]');
  ok((await page.textContent('#sheetBody')).includes('elbow clearance from your physiotherapist'), 'a gripping milestone warns about elbow clearance');
  await page.click('#sheetBody [data-act="msToggle"]'); await page.waitForSelector('#ask:not(.hidden)'); await page.click('#askCancel'); await page.waitForTimeout(150);
  ok(!(await page.evaluate(() => (S.milestones.grab || {}).done)), 'and still asks before recording it; cancelling records nothing');
  await close(page);
  await page.click('#main .medal[data-k="touch"]'); await page.click('#sheetBody [data-act="msToggle"]'); await gone(page);
  ok(!(await page.evaluate(() => S.milestones.touch.done)) && !(await page.$('#main .medal.done')), 'a medal can be removed again');
  const over = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  ok(!over, 'the medal grid fits the screen');

  /* ---- Dunk Lab rim picture (to scale: 2.5 units per inch, floor at 350) ---- */
  const rim = async (reach, jumps, width) => {
    if (width) await page.setViewportSize({ width, height: 700 });
    return page.evaluate(([reach, jumps]) => {
      S.profile.standingReach = reach; S.jumps = jumps.map((j, i) => Object.assign({ id: 'j' + i, date: today(), reach, notes: '' }, j)); save(); ui.tab = 'dunk'; render(true, false);
      const g = document.querySelector('#main svg.rimfig'), yOf = c => { const e = g.querySelector('line.ln.' + c); return e ? +e.getAttribute('y1') : null; }, top = sel => { const e = g.querySelector(sel); return e ? e.getBBox().y : null; };
      const ly = [...g.querySelectorAll('text:not(.tapet):not(.spant):not(.zt):not(.zl)')].map(t => +t.getAttribute('y')).sort((a, b) => a - b);
      return { html: g.outerHTML, text: g.textContent, hoop: +g.querySelector('.hoop').getAttribute('y1'), reach: yOf('reach'), touch: yOf('touch'), stand: yOf('stand'), dunk: yOf('dunk'), you: top('.you'), jumper: top('.jumper'), gap: g.querySelector('rect.gap') ? +g.querySelector('rect.gap').getAttribute('height') : null, over: !!g.querySelector('rect.over'),
        minLabelGap: Math.min(...ly.slice(1).map((v, i) => v - ly[i])), head: document.querySelector('#main .card.hero').textContent, wide: document.documentElement.scrollWidth > innerWidth };
    }, [reach, jumps]);
  };
  const near = (a, b, tol = 1.2) => a != null && Math.abs(a - b) <= tol;
  let r = await rim(null, []);
  ok(r.hoop === 50 && r.text.includes('Rim 120') && !r.text.includes('Reach') && r.jumper == null && !/NaN|undefined/.test(r.html), 'before a reach is entered the picture shows the rim at 10 ft and no measurements');
  r = await rim(96, []);
  ok(near(r.reach, 350 - 96 * 2.5) && near(r.hoop - r.reach, -60) && near(r.you, r.reach, 1.5) && near(r.gap, 60) && r.head.includes('24 in of vertical needed'), 'with a reach of 96 in, the fingertips sit on the reach line, 24 in below the rim, to scale', JSON.stringify([r.reach, r.you, r.gap]));
  r = await rim(96, [{ standing: 17, approach: 20.5 }]);
  ok(near(r.touch, 350 - 116.5 * 2.5) && near(r.stand, 350 - 113 * 2.5) && near(r.jumper, r.touch, 1.5) && near(r.gap, 8.75) && r.text.includes('Touch 116.5') && r.head.includes('3.5 in'), 'a measured jump puts the jumping figure\'s hand on the touch line, 3.5 in under the rim', JSON.stringify([r.touch, r.jumper, r.gap]));
  ok(r.minLabelGap >= 15 && near(r.dunk, 350 - 126 * 2.5) && r.head.includes('9.5 in') && !/NaN|undefined/.test(r.html), 'the labels never overlap and the dunk line sits at rim + clearance', String(r.minLabelGap));
  r = await rim(96, [{ standing: 22, approach: 27 }]);
  ok(r.over && r.gap == null && r.head.includes('Rim reached') && r.head.includes('not the same as dunking'), 'a touch above the rim is shown in green and still says it is not a dunk');
  r = await rim(96, [{ standing: 19.5, approach: null }]);
  ok(near(r.touch, 350 - 115.5 * 2.5) && r.head.includes('standing jump') && r.head.includes('4.5 in'), 'with only a standing jump (for example from the camera) the picture uses that', r.head.slice(0, 60));
  r = await rim(96, [{ standing: 17, approach: 20.5 }], 320);
  ok(!r.wide && r.minLabelGap >= 15, 'the picture fits a small phone');
  await page.setViewportSize({ width: 390, height: 844 });

  /* ---- earlier jump tests on the rim picture ---- */
  const hist = async list => page.evaluate(list => {
    S.profile.standingReach = 96; S.jumps = list.map(([ago, standing, approach], i) => ({ id: 'h' + i, date: addDays(today(), -ago), reach: 96, standing, approach, notes: '' })); save(); ui.tab = 'dunk'; render(true, false);
    const g = document.querySelector('#main svg.rimfig'), dots = [...g.querySelectorAll('.zd')];
    return { lines: [...g.querySelectorAll('.pastl')].map(l => +l.getAttribute('y1')), dots: dots.length, now: g.querySelectorAll('.zd.now').length, vals: dots.map(d => d.dataset.v), zoom: !!g.querySelector('.zoom'),
      cy: dots.map(d => +d.querySelector('.dot').getAttribute('cy')), rimY: g.querySelector('.zrim') ? +g.querySelector('.zrim').getAttribute('y1') : null, head: document.querySelector('#main .card.hero').textContent, bad: /NaN|undefined|Infinity/.test(g.outerHTML), wide: document.documentElement.scrollWidth > innerWidth };
  }, list);
  let hi = await hist([[150, 14, 15.5], [118, 14.5, 17], [90, 15.5, 18], [62, 16, 19.5], [34, 16.5, 20], [3, 17, 21.5]]);
  ok(hi.lines.length === 5 && near(hi.lines[0], 350 - 111.5 * 2.5) && near(hi.lines[4], 350 - 116 * 2.5), 'each earlier jump test is a faint line at its own height, to scale', JSON.stringify(hi.lines));
  ok(hi.zoom && hi.dots === 6 && hi.now === 1 && hi.vals.join() === '111.5,113,114,115.5,116,117.5' && hi.cy.every((v, i) => !i || v < hi.cy[i - 1]) && hi.rimY < hi.cy[5] && !hi.bad, 'the close-up shows every test climbing toward the rim line', JSON.stringify([hi.vals, hi.cy, hi.rimY]));
  ok(hi.head.includes('+6 in') && hi.head.includes('earlier jump tests') && !hi.wide, 'the caption says how far the touch has come since the first test');
  await page.clock.runFor(400); // the test clock is frozen: let the closed medal sheet finish hiding
  const spot = await page.evaluate(() => { window.scrollTo(0, 0); const r = document.querySelector('#main svg.rimfig .zd .dot').getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, e = document.elementFromPoint(x, y); return { x, y, on: !!(e && e.closest('.zd')), what: e ? e.tagName + '#' + e.id + '.' + (e.getAttribute('class') || '') + ' body:' + document.body.className : 'none' }; });
  ok(spot.on, 'the history dots are on top and can be tapped', spot.what + ' @' + Math.round(spot.x) + ',' + Math.round(spot.y));
  await page.mouse.click(spot.x, spot.y);
  ok(/touch 111\.5″ \(15\.5 in with run-up\)/.test(await page.textContent('#toast')), 'tapping a dot shows that test\'s date and height', await page.textContent('#toast'));
  hi = await hist([[40, 20, 26], [3, 19, 24]]);
  ok(hi.dots === 2 && hi.head.includes('−2 in') && hi.rimY > hi.cy[0] && !hi.bad, 'a lower latest test is shown honestly as a drop', hi.head.slice(0, 200));
  hi = await hist([[3, 17, 21.5]]);
  ok(!hi.zoom && hi.lines.length === 0 && !hi.head.includes('earlier jump tests'), 'with a single test there is no history to show');
  hi = await hist([[90, 15, null], [40, 16, null], [3, 17, null]]);
  ok(hi.dots === 3 && hi.vals.join() === '111,112,113', 'standing-only tests build the same history');

  /* ---- charts ---- */
  const ch = await page.evaluate(() => {
    const t = today(); S.jumps = [[60, 17, 20], [30, 18, 22], [2, 19, 24.5]].map(([ago, standing, approach], i) => ({ id: 'c' + i, date: addDays(t, -ago), reach: 96, standing, approach, notes: '' }));
    for (let i = 0; i < 5; i++) S.protein[addDays(t, -i)] = [{ id: 'p' + i, g: 100 + i * 20, name: '' }];
    save(); ui.tab = 'dunk'; render(true, false);
    const c = document.querySelector('#main svg.chart'), tags = [...c.querySelectorAll('.tag text')].map(x => x.textContent), bb = [...c.querySelectorAll('.tag rect')].map(r => [+r.getAttribute('x'), +r.getAttribute('y'), +r.getAttribute('width')]);
    const fill = c.querySelector('.area').getAttribute('fill'), one = lineChart({ series: [{ name: 'a', color: 'red', pts: [{ x: t, y: 5 }] }] });
    const bars = barChart({ bars: [{ label: 'a', v: 0 }, { label: 'b', v: 5 }, { label: 'c', v: 10 }] });
    return { tags, bb, grad: !!c.querySelector('defs ' + fill.slice(4, -1)), lines: c.querySelectorAll('.ln.draw').length, halo: c.querySelectorAll('.halo').length, d: c.querySelector('.ln').getAttribute('d'), one: /NaN|undefined/.test(one) || !one.includes('class="tag"'), cbar: (bars.match(/class="cbar/g) || []).length, track: (bars.match(/class="track"/g) || []).length, nowBar: bars.includes('cbar now') };
  });
  ok(ch.tags.sort().join() === '19,24.5' && ch.bb.every(([x, y, w]) => x >= 34 && x + w <= 340 && y >= 0) && Math.abs(ch.bb[0][1] - ch.bb[1][1]) >= 17, 'each line ends in a tag with its latest value, inside the chart and not overlapping', JSON.stringify([ch.tags, ch.bb]));
  ok(ch.grad && ch.lines === 2 && ch.halo === 1 && ch.d.includes('C') && !ch.one, 'lines are smooth, the main one has a soft fill, and a single reading still draws');
  ok(ch.cbar === 2 && ch.track === 3 && ch.nowBar, 'bar charts keep a track for every day and highlight the latest bar');

  /* ---- opening screen ---- */
  {
    const ctx2 = await browser.newContext(PHONE), p2 = await ctx2.newPage(), e2 = []; p2.on('pageerror', e => e2.push(String(e)));
    await p2.goto(srv.url); await p2.waitForSelector('[data-act="tab"]');
    const first = await p2.evaluate(() => { const s = document.getElementById('splash'), cs = s && getComputedStyle(s); return { there: !!s, word: s ? s.querySelector('.sp-word').textContent : '', pe: cs ? cs.pointerEvents : '', z: cs ? +cs.zIndex : 0, hold: document.body.classList.contains('splashing') }; });
    ok(first.there && first.word === 'HoopLab' && first.pe === 'none' && first.z >= 200 && first.hold, 'the opening screen shows the HoopLab mark on top and never blocks taps', JSON.stringify(first));
    await p2.click('[data-act="tab"][data-tab="dunk"]');
    ok(await p2.evaluate(() => ui.tab === 'dunk'), 'the app underneath already responds while the mark is showing');
    await p2.waitForFunction(() => !document.getElementById('splash') && !document.body.classList.contains('splashing'), null, { timeout: 4000 });
    ok(e2.length === 0, 'the mark clears itself within a couple of seconds and leaves nothing behind', e2.join(' | '));
    await ctx2.close();
    const ctx3 = await browser.newContext(Object.assign({}, PHONE, { reducedMotion: 'reduce' })), p3 = await ctx3.newPage();
    await p3.goto(srv.url); await p3.waitForSelector('[data-act="tab"]');
    ok(await p3.evaluate(() => !document.getElementById('splash') && !document.body.classList.contains('splashing')), 'with reduced motion there is no opening animation');
    await ctx3.close();
  }
  /* ---- card finish ---- */
  const lit = await page.evaluate(() => {
    const out = {}; ui.tab = 'progress'; ui.progTab = 'overview'; render(true, false);
    out.tiles = document.querySelectorAll('#main button.stat.tile.lit').length; out.tileBg = getComputedStyle(document.querySelector('#main button.stat.tile.lit')).backgroundImage.includes('gradient');
    ui.tab = 'elbow'; render(true, false); out.rehab = !!document.querySelector('#main .card.rehab-today.lit.glow-blue');
    out.shadow = getComputedStyle(document.querySelector('#main .card')).boxShadow !== 'none'; out.wide = document.documentElement.scrollWidth > innerWidth;
    return out;
  });
  ok(lit.tiles === 6 && lit.tileBg && lit.rehab && lit.shadow && !lit.wide, 'lead cards carry their colour glow and every card has the shared finish', JSON.stringify(lit));

  ok(errors.length === 0, 'no page errors', errors.join(' | '));
  await browser.close(); await srv.close(); done();
})().catch(e => { console.error(e); process.exit(1); });
