/* HoopLab — Progress, Nutrition, Games, Photos, Weekly review, Settings, Backup, Boot */
'use strict';

function vProgress() {
  const tabs = [['overview', 'Overview'], ['body', 'Weight'], ['fuel', 'Protein'], ['games', 'Games'], ['photos', 'Photos'], ['review', 'Weekly review']];
  let h = `<div class="page-head"><h1>Progress</h1></div><div class="seg scroll" style="margin-bottom:14px">${tabs.map(([k, l]) => `<button class="${ui.progTab === k ? 'on' : ''}" data-act="progTab" data-k="${k}">${l}</button>`).join('')}</div>`;
  return h + ({ overview: pOverview, body: pBody, fuel: pFuel, games: pGames, photos: pPhotos, review: pReview }[ui.progTab])();
}
ACT.progTab = el => { ui.progTab = el.dataset.k; render(true, 'fade'); };

function weeklyAvgWeights() {
  const g = {};
  S.weights.forEach(w => { const m = mondayOf(w.date); (g[m] = g[m] || []).push(w.lb); });
  return Object.keys(g).sort().map(m => ({ x: m, y: r1(avg(g[m])) }));
}
function pOverview() {
  const t = today(), lw = latestWeight(), start = S.profile.startWeight, goal = S.profile.goalWeight;
  const last7 = Array.from({ length: 7 }, (_, k) => addDays(t, -k));
  const pDays = last7.filter(d => (S.protein[d] || []).length);
  const pAvg = avg(pDays.map(proteinTotal));
  const ws = weekStats(mondayOf(t)), lj = latestJump(), gs = sortedGames(), lg = gs[gs.length - 1];
  const el7 = last7.map(d => S.elbow[d]).filter(x => x && x.daily != null);
  const GLOW = { weight: 'green', protein: 'green', week: 'acc', vert: 'acc', elbow: 'blue', games: 'red' };
  const tile = (k, label, v, d) => `<button class="stat tile lit glow-${GLOW[k]}" data-act="pChart" data-k="${k}"><div class="k">${label}<span class="chev">${IC.chev}</span></div><div class="v">${v}</div><div class="d">${d}</div></button>`;
  let h = `<div class="grid2">
    ${tile('weight', 'Weight', `${lw ? lw.lb : NIL}<small> lb</small>`, `${lw ? `${Math.max(0, r1(lw.lb - goal))} lb to goal (${goal})` : 'Add a weigh-in'}${bar(lw ? (start - lw.lb) / Math.max(0.1, start - goal) : 0, 'green')}`)}
    ${tile('protein', 'Protein, 7-day avg', `${pAvg != null ? Math.round(pAvg) : NIL}<small> g</small>`, `${pDays.length} day${pDays.length === 1 ? '' : 's'} logged · goal ${S.profile.proteinGoal}`)}
    ${tile('week', 'This week', `${ws.done}<small>/${ws.planned} sessions</small>`, `${Math.round(ws.pct * 100)}% complete`)}
    ${tile('vert', 'Approach vertical', `${lj && lj.approach != null ? lj.approach : NIL}<small> in</small>`, `${Object.values(S.milestones).filter(m => m.done).length}/8 dunk milestones`)}
    ${tile('elbow', 'Elbow, 7-day avg', `${el7.length ? r1(avg(el7.map(x => x.daily))) : NIL}<small>/10</small>`, `${el7.length} entr${el7.length === 1 ? 'y' : 'ies'}`)}
    ${tile('games', 'Last game', `${lg ? lg.energy : NIL}<small>/5 energy</small>`, lg ? `2nd half ${lg.second ?? '—'}/5 · ${fmtD(lg.date)}` : 'No games logged')}</div>
    <p class="small faint" style="margin:10px 2px 0;text-align:center">Tap a tile to see its chart.</p>`;
  const rdDays = Object.keys(S.readiness).sort().slice(-28);
  h += secTitle('Readiness', `<span class="small muted">last 4 weeks</span>`) + `<div class="card"><div class="row wrap" style="gap:4px">${rdDays.length ? rdDays.map(d => { const l = effLevel(d); return `<span title="${d}" style="width:18px;height:18px;border-radius:5px;background:var(--${l})"></span>`; }).join('') : '<span class="muted small">No check-ins yet.</span>'}</div></div>`;
  return h;
}
const P_CHART = {
  weight: ['Body weight', () => { const goal = S.profile.goalWeight; return lineChart({ series: [{ name: 'Weekly avg', color: 'var(--acc)', pts: weeklyAvgWeights() }], goal, goalLabel: `goal ${goal}`, empty: 'Log your weekly weigh-in to see the trend.', alt: 'Weekly weight' }) + `<p class="small muted">Weekly average.</p><button class="btn block" data-act="goto" data-tab="progress" data-sub="body">Open Weight</button>`; }],
  protein: ['Protein', () => { const t = today(), g = S.profile.proteinGoal, days = Array.from({ length: 14 }, (_, k) => addDays(t, k - 13)); return barChart({ bars: days.map(d => ({ label: String(parseD(d).getDate()), v: proteinTotal(d), color: proteinTotal(d) >= g ? 'var(--green)' : 'var(--acc)' })), max: Math.max(g * 1.15, ...days.map(proteinTotal)), goal: g, alt: 'Protein per day' }) + `<p class="small muted">Grams per day, last 14 days. The dashed line is your ${g} g target.</p><button class="btn block" data-act="goto" data-tab="progress" data-sub="fuel">Open Protein</button>`; }],
  week: ['Training consistency', () => { const t = today(), weeks = Array.from({ length: 8 }, (_, k) => addDays(mondayOf(t), -7 * (7 - k))); return barChart({ bars: weeks.map(m => { const s = weekStats(m); return { label: fmtD(m, { month: 'numeric', day: 'numeric' }), v: s.pct * 100, top: `${s.done}/${s.planned}`, color: m === mondayOf(t) ? 'var(--acc2)' : 'var(--acc)' }; }), max: 100, fmt: v => Math.round(v) + '%', alt: 'Weekly completion' }) + `<p class="small muted">Sessions completed per week (Tue game + Wed–Sun). Monday is rest.</p>`; }],
  vert: ['Vertical jump', () => lineChart({ series: [{ name: 'Standing', color: 'var(--acc2)', pts: sortedJumps().map(j => ({ x: j.date, y: j.standing })) }, { name: 'Approach', color: 'var(--acc)', pts: sortedJumps().map(j => ({ x: j.date, y: j.approach })) }], legend: true, empty: 'Add measurements in Dunk Lab.', alt: 'Vertical' }) + `<button class="btn block" style="margin-top:10px" data-act="goto" data-tab="dunk">Open Dunk Lab</button>`],
  elbow: ['Elbow rehab', () => { const t = today(), weeks = Array.from({ length: 6 }, (_, k) => addDays(mondayOf(t), -7 * (5 - k))); const bars = weeks.map(m => { let n = 0; for (let k = 0; k < 7; k++) n += rehabCount(addDays(m, k)); return { label: fmtD(m, { month: 'numeric', day: 'numeric' }), v: n / 28 * 100, color: 'var(--acc2)' }; }); return barChart({ bars, max: 100, fmt: v => Math.round(v) + '%', alt: 'Rehab adherence', h: 120 }) + `<p class="small muted">Prescribed exercises done per week (4 exercises × 7 days).</p>` + lineChart({ series: [{ name: 'Daily pain', color: 'var(--acc)', pts: sortedElbow().map(x => ({ x: x.date, y: x.daily })) }, { name: 'After exercise', color: 'var(--yellow)', pts: sortedElbow().map(x => ({ x: x.date, y: x.after })) }], yMin: 0, yMax: 10, legend: true, h: 130, empty: '', alt: 'Elbow pain' }) + `<p class="small muted">Next-morning worse: ${sortedElbow().filter(x => x.morningWorse).length} of ${sortedElbow().length} entries.</p><button class="btn block" data-act="goto" data-tab="elbow">Open Rehab</button>`; }],
  games: ['Game conditioning', () => { const gs = sortedGames(); return lineChart({ series: [{ name: 'Energy', color: 'var(--acc)', pts: gs.map(g => ({ x: g.date, y: g.energy })) }, { name: '1st half', color: 'var(--green)', pts: gs.map(g => ({ x: g.date, y: g.first })) }, { name: '2nd half', color: 'var(--acc2)', pts: gs.map(g => ({ x: g.date, y: g.second })) }], yMin: 1, yMax: 5, legend: true, empty: 'Log games on Tuesdays to track second-half fatigue.', alt: 'Game conditioning' }) + `<button class="btn block" style="margin-top:10px" data-act="goto" data-tab="progress" data-sub="games">Open Games</button>`; }]
};
ACT.pChart = el => { const c = P_CHART[el.dataset.k]; if (c) openSheet(c[0], c[1]); };

/* ---------- weight ---------- */
function pBody() {
  const ws = sortedWeights(), lw = ws[ws.length - 1], start = S.profile.startWeight, goal = S.profile.goalWeight;
  let h = `<div class="card lit glow-green"><div class="grid3"><div class="stat"><div class="k">Current</div><div class="v">${lw ? lw.lb : NIL}</div></div><div class="stat"><div class="k">Start</div><div class="v">${start}</div></div><div class="stat"><div class="k">Goal</div><div class="v">${goal}</div></div></div>
    <div class="grid2" style="margin-top:8px"><div class="stat"><div class="k">Total change</div><div class="v">${lw ? (lw.lb - start > 0 ? '+' : '') + r1(lw.lb - start) : NIL}<small> lb</small></div></div><div class="stat"><div class="k">Remaining</div><div class="v">${lw ? Math.max(0, r1(lw.lb - goal)) : r1(start - goal)}<small> lb</small></div></div></div>
    <div style="margin-top:10px">${bar(lw ? (start - lw.lb) / Math.max(0.1, start - goal) : 0, 'green')}</div>
    <button class="linkbtn" data-act="settings">Change start / goal weight</button></div>`;
  h += `<div class="card" id="wForm"><h3>Add weigh-in</h3><div class="grid2"><div><label class="f">Date</label><input type="date" name="date" value="${today()}"></div><div><label class="f">Weight (lb)</label><input type="number" inputmode="decimal" step="0.1" name="lb" placeholder="${lw ? lw.lb : start}"></div></div><label class="f">Notes (optional)</label><input type="text" name="notes" placeholder="e.g. after travel, salty dinner"><button class="btn primary block" style="margin-top:10px" data-act="wSave">Save weigh-in</button>
    <p class="small muted" style="margin-top:8px">Weigh once a week under similar conditions (e.g. ${PROGRAM.DAY_NAMES[S.profile.weighDay]} morning, after the bathroom, before eating). Day-to-day swings of 1–3 lb from water, salt and food are normal — watch the weekly trend, not single readings.</p></div>`;
  h += secTitle('Weekly trend') + `<div class="card">${lineChart({ series: [{ name: 'Weekly average', color: 'var(--acc)', pts: weeklyAvgWeights() }, { name: 'Individual weigh-ins', color: 'var(--fig2)', pts: ws.map(w => ({ x: w.date, y: w.lb })), dash: true }], goal, goalLabel: `goal ${goal}`, legend: true, empty: 'No weigh-ins yet.', alt: 'Weight trend' })}</div>`;
  if (ws.length) h += `<div class="list">${[...ws].reverse().map(w => `<div class="li"><div class="grow"><div class="t">${r1(w.lb)} lb</div><div class="s">${fmtDL(w.date)}${w.notes ? ' · ' + esc(w.notes) : ''}</div></div><button class="iconbtn" data-act="wDel" data-id="${w.id}" aria-label="Delete">${IC.trash}</button></div>`).join('')}</div>`;
  return h;
}
ACT.wSave = () => {
  const f = $('#wForm'), lb = num(fval(f, 'lb'));
  if (lb == null || lb < 80 || lb > 500) return toast('Enter a weight in lb');
  S.weights.push({ id: uid(), date: fval(f, 'date') || today(), lb, notes: fval(f, 'notes') });
  commit(); toast('Weigh-in saved');
};
ACT.wDel = async el => { if (!await ask('Delete this weigh-in?')) return; S.weights = S.weights.filter(w => w.id !== el.dataset.id); commit(); };

/* ---------- protein ---------- */
function recentFoods() {
  const seen = new Map();
  Object.keys(S.protein).sort().reverse().forEach(d => (S.protein[d] || []).slice().reverse().forEach(e => { const k = e.name.trim().toLowerCase(); if (k && !seen.has(k)) seen.set(k, e); }));
  return [...seen.values()].slice(0, 8);
}
function pFuel() {
  const d = ui.fuelDate, list = S.protein[d] || [], tot = proteinTotal(d), goal = S.profile.proteinGoal;
  let h = `<div class="row between" style="margin-bottom:8px"><button class="iconbtn" data-act="fuelNav" data-d="-1" aria-label="Previous day">${IC.back}</button><b>${d === today() ? 'Today' : fmtDL(d)}</b><button class="iconbtn" data-act="fuelNav" data-d="1" aria-label="Next day" ${d >= today() ? 'disabled style="opacity:.3"' : ''}>${IC.chev}</button></div>`;
  h += `<div class="card lit glow-green"><div class="row between"><div><div class="big">${tot}<small class="muted" style="font-size:16px"> / ${goal} g</small></div><div class="small muted">${tot >= goal ? 'Target reached ✓' : `${goal - tot} g remaining`}</div></div>${ring(tot / goal, Math.round(tot / goal * 100) + '%')}</div><div style="margin-top:10px">${bar(tot / goal, tot >= goal ? 'green' : '')}</div>
    <div class="row" style="margin-top:8px"><span class="small muted grow">Daily target</span><input type="number" inputmode="numeric" style="width:96px" value="${goal}" data-chg="proteinGoal"><span class="small muted">g</span></div></div>`;
  h += `<div class="card" id="pForm"><h3>Add food</h3><label class="f">Food (optional)</label><input type="text" name="name" placeholder="e.g. Greek yogurt 1 cup"><div class="grid2"><div><label class="f">Protein (g)</label><input type="number" inputmode="decimal" name="g" placeholder="20"></div><div><label class="f">Meal</label><select name="meal">${['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Pre-game', 'Post-workout'].map(m => `<option>${m}</option>`).join('')}</select></div></div>
    <button class="btn primary block" style="margin-top:10px" data-act="pAdd" data-date="${d}">${IC.plus} Add</button>
    ${recentFoods().length ? `<div class="small muted" style="margin:10px 0 6px">Quick add (recent)</div><div class="row wrap" style="gap:6px">${recentFoods().map(e => `<button class="chip" style="border:0;cursor:pointer;min-height:32px" data-act="pQuick" data-n="${esc(e.name)}" data-g="${e.g}" data-m="${esc(e.meal || 'Snack')}" data-date="${d}">${esc(e.name)} · ${e.g}g</button>`).join('')}</div>` : ''}</div>`;
  if (list.length) h += `<div class="list">${list.map(e => `<div class="li"><div class="grow"><div class="t">${esc(e.name)}</div><div class="s">${esc(e.meal || '')}${e.time ? ' · ' + e.time : ''}</div></div><b>${e.g} g</b><button class="iconbtn" data-act="pDel" data-id="${e.id}" data-date="${d}" aria-label="Remove">${IC.trash}</button></div>`).join('')}</div>`;
  else h += `<div class="empty">No foods logged for this day.</div>`;
  const days = Array.from({ length: 14 }, (_, k) => addDays(today(), k - 13));
  h += secTitle('Last 14 days') + `<div class="card">${barChart({ bars: days.map(x => ({ label: parseD(x).getDate(), v: proteinTotal(x), color: proteinTotal(x) >= goal ? 'var(--green)' : 'var(--acc)' })), max: Math.max(goal * 1.2, ...days.map(proteinTotal)), goal, alt: 'Daily protein' })}</div>`;
  h += secTitle('Nutrition guidance') + `<div class="card small"><ul class="bul">
    <li><b>Moderate deficit:</b> roughly 300–500 kcal/day below maintenance, if appropriate. HoopLab doesn't set an exact calorie target — that needs more information (activity, intake history) and ideally a dietitian.</li>
    <li><b>Protein first:</b> spread your ${goal} g target over 3–5 meals.</li>
    <li><b>Fibre:</b> aim for roughly 25–35 g a day (vegetables, fruit, beans, oats, whole grains).</li>
    <li><b>Hydration:</b> drink regularly, more on game and training days.</li>
    <li><b>Carbs around basketball & hard sessions:</b> a carb-containing meal 2–3 h before Tuesday games and Saturday conditioning, and carbs + protein afterwards.</li>
    <li><b>Don't crash diet:</b> aggressive restriction hurts performance, recovery and muscle retention. Basketball performance and recovery come before speed of weight loss.</li></ul>
    <div class="notice info" style="margin:10px 0 0">${IC.info}<div><b>About belly fat:</b> you can't choose where you lose fat. Ab exercises strengthen the core but don't burn fat from the abdomen specifically — overall fat loss (diet + training) is what reduces it.</div></div></div>`;
  return h;
}
ACT.fuelNav = el => { const n = addDays(ui.fuelDate, +el.dataset.d); if (n <= today()) { ui.fuelDate = n; render(true); } };
CHG.proteinGoal = el => { const v = num(el.value); if (v && v >= 40 && v <= 400) { S.profile.proteinGoal = Math.round(v); commit(); toast('Protein target updated'); } };
function addProtein(d, name, g, meal) {
  (S.protein[d] = S.protein[d] || []).push({ id: uid(), name, g, meal, time: d === today() ? new Date().toTimeString().slice(0, 5) : '' });
  commit(); toast(`+${g} g protein`);
}
ACT.pAdd = el => {
  const f = $('#pForm') || $('#pFormSheet'), name = (fval(f, 'name') || '').trim() || 'Protein', g = num(fval(f, 'g'));
  if (g == null || g <= 0 || g > 300) return toast('Enter the grams of protein');
  if ($('#pFormSheet')) closeSheet();
  addProtein(el.dataset.date, name, Math.round(g * 10) / 10, fval(f, 'meal'));
};
ACT.pQuick = el => addProtein(el.dataset.date, el.dataset.n, num(el.dataset.g), el.dataset.m);
ACT.pDel = el => { const d = el.dataset.date; S.protein[d] = (S.protein[d] || []).filter(e => e.id !== el.dataset.id); commit(); };
ACT.proteinForm = el => {
  const d = el.dataset.date || today();
  openSheet('Add protein', () => `<div id="pFormSheet"><label class="f">Food (optional)</label><input type="text" name="name" placeholder="e.g. Chicken breast 6 oz"><div class="grid2"><div><label class="f">Protein (g)</label><input type="number" inputmode="decimal" name="g"></div><div><label class="f">Meal</label><select name="meal">${['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Pre-game', 'Post-workout'].map(m => `<option>${m}</option>`).join('')}</select></div></div><button class="btn primary block" style="margin-top:12px" data-act="pAdd" data-date="${d}">Add</button>
    ${recentFoods().length ? `<div class="small muted" style="margin:12px 0 6px">Quick add</div><div class="row wrap" style="gap:6px">${recentFoods().map(e => `<button class="chip" style="border:0;cursor:pointer;min-height:32px" data-act="pQuickSheet" data-n="${esc(e.name)}" data-g="${e.g}" data-m="${esc(e.meal || 'Snack')}" data-date="${d}">${esc(e.name)} · ${e.g}g</button>`).join('')}</div>` : ''}</div>`);
};
ACT.pQuickSheet = el => { closeSheet(); ACT.pQuick(el); };

/* ---------- games ---------- */
function pGames() {
  const gs = sortedGames();
  let h = `<button class="btn primary block" data-act="gameForm" data-date="${today()}" style="margin-bottom:12px">${IC.plus} Log a game</button>`;
  if (!gs.length) return h + `<div class="empty">No games logged yet. After each Tuesday game, log energy, RPE and how your first and second halves felt.</div>`;
  const last4 = gs.slice(-4), first4 = gs.slice(0, 4);
  h += `<div class="grid3"><div class="stat"><div class="k">Games</div><div class="v">${gs.length}</div></div><div class="stat"><div class="k">Avg energy</div><div class="v">${r1(avg(last4.map(g => g.energy)))}</div><div class="d">last ${last4.length}</div></div><div class="stat"><div class="k">Avg 2nd half</div><div class="v">${last4.some(g => g.second) ? r1(avg(last4.filter(g => g.second).map(g => g.second))) : NIL}</div><div class="d">last ${last4.length}</div></div></div>`;
  if (gs.length >= 6) { const a = avg(first4.filter(g => g.second).map(g => g.second)), b = avg(last4.filter(g => g.second).map(g => g.second)); if (a && b) h += `<p class="small muted" style="margin-top:8px">Second-half rating: first ${first4.length} games avg ${r1(a)} → last ${last4.length} games avg ${r1(b)}.</p>`; }
  else h += `<p class="small muted" style="margin-top:8px">Trends become meaningful after ~6 games.</p>`;
  h += secTitle('Conditioning by half') + `<div class="card">${lineChart({ series: [{ name: '1st half', color: 'var(--green)', pts: gs.map(g => ({ x: g.date, y: g.first })) }, { name: '2nd half', color: 'var(--acc2)', pts: gs.map(g => ({ x: g.date, y: g.second })) }, { name: 'Energy', color: 'var(--acc)', pts: gs.map(g => ({ x: g.date, y: g.energy })) }], yMin: 1, yMax: 5, legend: true, alt: 'Game ratings' })}</div>`;
  h += secTitle('Exertion & minutes') + `<div class="card">${lineChart({ series: [{ name: 'RPE', color: 'var(--red)', pts: gs.map(g => ({ x: g.date, y: g.rpe })) }], yMin: 0, yMax: 10, h: 120, alt: 'RPE' })}${lineChart({ series: [{ name: 'Minutes', color: 'var(--acc)', pts: gs.map(g => ({ x: g.date, y: g.duration })) }], h: 120, empty: '', alt: 'Minutes', legend: true })}</div>`;
  h += `<div class="list">${[...gs].reverse().map(g => `<div class="li tap" data-act="gameForm" data-id="${g.id}"><div class="grow"><div class="t">${fmtDL(g.date)} · ${g.points ?? 0} pts</div><div class="s">${g.duration ?? '—'} min · energy ${g.energy}/5 · RPE ${g.rpe} · halves ${g.first ?? '—'}/${g.second ?? '—'} · heavy legs: ${{ no: 'no', some: 'a bit', yes: 'yes' }[g.heavy] || '—'}${g.painAny ? ' · <span style="color:var(--red)">pain</span>' : ''}${gameUsedText(g).length ? ` · <span class="acc">used: ${gameUsedText(g).join(', ')}</span>` : ''}</div></div><span class="chev">${IC.chev}</span></div>`).join('')}</div>`;
  return h;
}

/* ---------- photos ---------- */
let PHOTOS = null;
function pPhotos() {
  let h = notice('info', '<b>Private:</b> photos are compressed and stored only on this device (in the browser\'s IndexedDB). They are never uploaded. Include them in backups if you want to move them.');
  h += `<div class="card" id="phForm"><h3>Add progress photo</h3><div class="grid2"><div><label class="f">Pose</label><select name="pose"><option value="front">Front</option><option value="side">Side</option><option value="back">Back</option></select></div><div><label class="f">Date</label><input type="date" name="date" value="${today()}"></div></div>
    <label class="btn primary block" style="margin-top:12px">${IC.camera} Choose / take photo<input type="file" accept="image/*" id="phFile" data-chg="photoFile" style="display:none"></label>
    <p class="small muted" style="margin-top:8px">Tip: same spot, lighting, time of day and distance each time — e.g. every 2–4 weeks.</p></div>`;
  h += `<div class="seg" style="margin-bottom:10px">${[['all', 'All'], ['front', 'Front'], ['side', 'Side'], ['back', 'Back']].map(([k, l]) => `<button class="${ui.photoPose === k ? 'on' : ''}" data-act="photoPose" data-k="${k}">${l}</button>`).join('')}</div>`;
  h += `<div class="row between" style="margin-bottom:8px"><span class="small muted">${ui.photoSel.length ? `${ui.photoSel.length}/2 selected for comparison` : 'Select two photos to compare'}</span><div class="row">${ui.photoSel.length ? '<button class="btn sm" data-act="photoClear">Clear</button>' : ''}<button class="btn sm ${ui.photoSel.length === 2 ? 'primary' : ''}" data-act="photoCompare" ${ui.photoSel.length === 2 ? '' : 'disabled'}>Compare</button></div></div>`;
  h += `<div id="photoGallery"><div class="empty">Loading photos…</div></div>`;
  return h;
}
async function loadPhotos() {
  try { PHOTOS = (await PhotoDB.all()).sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created); }
  catch (e) { const g = $('#photoGallery'); if (g) g.innerHTML = `<div class="empty">Photo storage unavailable in this browser mode (${esc(e.message)}).</div>`; return; }
  const g = $('#photoGallery'); if (!g) return;
  const list = PHOTOS.filter(p => ui.photoPose === 'all' || p.pose === ui.photoPose);
  if (!list.length) { g.innerHTML = `<div class="empty">No photos yet.</div>`; return; }
  const byDate = {}; list.forEach(p => (byDate[p.date] = byDate[p.date] || []).push(p));
  g.innerHTML = Object.keys(byDate).sort().reverse().map(d => `<div class="small muted" style="font-weight:700;margin:12px 0 6px">${fmtD(d, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })} · week of ${fmtD(mondayOf(d))}</div><div class="pgrid">${byDate[d].map(p => `<div class="ph ${ui.photoSel.includes(p.id) ? 'sel' : ''}" data-act="photoTap" data-id="${p.id}"><img src="${photoURL(p)}" alt="${p.pose} photo ${p.date}" loading="lazy"><div class="cap">${p.pose[0].toUpperCase() + p.pose.slice(1)}${ui.photoSel.includes(p.id) ? ' ✓' : ''}</div></div>`).join('')}</div>`).join('');
}
CHG.photoFile = async el => {
  const file = el.files && el.files[0]; if (!file) return;
  const f = $('#phForm');
  try {
    toast('Compressing…');
    const c = await compressImage(file);
    await PhotoDB.put({ id: uid(), date: fval(f, 'date') || today(), pose: fval(f, 'pose') || 'front', created: Date.now(), data: c.data, type: c.type, w: c.w, h: c.h, size: c.size });
    toast(`Photo saved (${Math.round(c.size / 1024)} KB)`);
    el.value = ''; loadPhotos();
  } catch (e) { toast('Could not save photo: ' + e.message); }
};
ACT.photoPose = el => { ui.photoPose = el.dataset.k; render(true); };
ACT.photoClear = () => { ui.photoSel = []; render(true); };
ACT.photoTap = el => {
  const id = el.dataset.id;
  const p = PHOTOS.find(x => x.id === id);
  if (ui.photoSel.includes(id)) ui.photoSel = ui.photoSel.filter(x => x !== id);
  else if (ui.photoSel.length < 2 && ui.photoSel.length > 0) ui.photoSel.push(id);
  else {
    openSheet(`${p.pose[0].toUpperCase() + p.pose.slice(1)} · ${fmtD(p.date)}`, () => `<img src="${photoURL(p)}" style="width:100%;border-radius:12px;display:block" alt="progress photo"><div class="small muted" style="margin-top:6px">${p.w}×${p.h} · ${Math.round((p.size || p.data.byteLength) / 1024)} KB · stored on this device only</div>
      <div class="row" style="margin-top:12px"><button class="btn grow" data-act="photoSelect" data-id="${p.id}">Select to compare</button><button class="btn danger" data-act="photoDel" data-id="${p.id}">${IC.trash} Delete</button></div>`);
    return;
  }
  render(true);
};
ACT.photoSelect = el => { ui.photoSel = [el.dataset.id]; closeSheet(); render(true); toast('Now tap a second photo'); };
ACT.photoDel = async el => {
  if (!await ask('Delete this photo permanently?')) return;
  await PhotoDB.del(el.dataset.id); photoURLs.delete(el.dataset.id); ui.photoSel = ui.photoSel.filter(x => x !== el.dataset.id);
  closeSheet(); render(true); toast('Photo deleted');
};
ACT.photoCompare = () => {
  const [a, b] = ui.photoSel.map(id => PHOTOS.find(p => p.id === id)).sort((x, y) => x.date.localeCompare(y.date));
  if (!a || !b) return;
  openSheet('Compare', () => `<div class="compare"><div><img src="${photoURL(a)}" alt="earlier"><div class="small" style="margin-top:4px"><b>${fmtD(a.date)}</b> · ${a.pose}</div></div><div><img src="${photoURL(b)}" alt="later"><div class="small" style="margin-top:4px"><b>${fmtD(b.date)}</b> · ${b.pose}</div></div></div>
    <p class="small muted" style="margin-top:8px">${daysBetween(a.date, b.date)} days apart. ${(() => { const wa = S.weights.filter(w => Math.abs(daysBetween(w.date, a.date)) <= 4).pop(), wb = S.weights.filter(w => Math.abs(daysBetween(w.date, b.date)) <= 4).pop(); return wa && wb ? `Weight around those dates: ${wa.lb} → ${wb.lb} lb.` : ''; })()} Lighting and posture strongly affect how photos look.</p>`);
};

/* ---------- weekly review ---------- */
function weekReview(mon) {
  const days = Array.from({ length: 7 }, (_, k) => addDays(mon, k)), prevMon = addDays(mon, -7);
  const ws = weekStats(mon);
  const rds = days.map(d => S.readiness[d]).filter(Boolean);
  const lv = { green: 0, yellow: 0, red: 0 }; rds.forEach(r => lv[r.override ? r.override.level : r.result]++);
  const inWk = (arr, f) => arr.filter(x => f(x.date));
  const wIn = sortedWeights().filter(w => w.date >= mon && w.date <= days[6]);
  const wPrev = sortedWeights().filter(w => w.date >= prevMon && w.date < mon);
  const pDays = days.filter(d => (S.protein[d] || []).length);
  const pAvg = avg(pDays.map(proteinTotal));
  const jIn = sortedJumps().filter(j => j.date >= mon && j.date <= days[6]);
  const jBefore = sortedJumps().filter(j => j.date < mon);
  const eIn = days.map(d => S.elbow[d]).filter(x => x && x.daily != null);
  const ePrev = Array.from({ length: 7 }, (_, k) => S.elbow[addDays(prevMon, k)]).filter(x => x && x.daily != null);
  const rehabN = days.reduce((a, d) => a + rehabCount(d), 0);
  const recs = [];
  const enough = rds.length >= 3;
  if (ws.done < 3) recs.push('Consistency first: completion was low — repeat this week\'s plan rather than progressing.');
  if (enough && (lv.red >= 2 || avg(rds.map(r => r.soreness)) >= 5)) recs.push('Recovery looked limited (several red days or high soreness). Hold or reduce training load next week; prioritise sleep.');
  if (eIn.length >= 3 && ePrev.length >= 3 && avg(eIn.map(x => x.daily)) - avg(ePrev.map(x => x.daily)) >= 1) recs.push('Elbow pain rose versus last week — keep upper-body loads light and mention it to your physiotherapist if it persists.');
  if (eIn.some(x => x.newSymptoms)) recs.push('New weakness/numbness/loss of function was recorded — arrange a reassessment before loading the elbow further.');
  if (rehabN < 14) recs.push(`Prescribed elbow exercises were done ${rehabN}/28 times — try anchoring them to a daily habit (e.g. after brushing teeth).`);
  if (pDays.length >= 3 && pAvg < S.profile.proteinGoal * 0.85) recs.push(`Protein averaged ${Math.round(pAvg)} g on logged days — below your ${S.profile.proteinGoal} g target. Add a protein source to one more meal.`);
  if (wIn.length && wPrev.length) { const ch = avg(wIn.map(w => w.lb)) - avg(wPrev.map(w => w.lb)); if (ch < -2.5) recs.push('Weight dropped quickly this week — consider eating a little more to protect performance and recovery.'); }
  if (!recs.length && enough && ws.done >= 4) recs.push('Solid week. If the progression check agrees, consider moving to the next program week.');
  if (!enough) recs.push('Not enough readiness data this week to judge recovery — check in daily for better recommendations.');
  return { days, ws, rds, lv, wIn, wPrev, pDays, pAvg, jIn, jBefore, eIn, ePrev, rehabN, recs };
}
function pReview() {
  const t = today();
  const def = dayIdx(t) >= 6 ? mondayOf(t) : addDays(mondayOf(t), -7);
  const mon = ui.reviewWeek || def;
  const R = weekReview(mon);
  const wAvg = R.wIn.length ? avg(R.wIn.map(w => w.lb)) : null, wpAvg = R.wPrev.length ? avg(R.wPrev.map(w => w.lb)) : null;
  let h = `<div class="row between" style="margin-bottom:8px"><button class="iconbtn" data-act="revNav" data-d="-7" aria-label="Previous week">${IC.back}</button><div style="text-align:center"><b>${fmtD(mon)} – ${fmtD(addDays(mon, 6))}</b><div class="small muted">${mon === mondayOf(t) ? 'This week (in progress)' : ''}</div></div><button class="iconbtn" data-act="revNav" data-d="7" aria-label="Next week" ${mon >= mondayOf(t) ? 'disabled style="opacity:.3"' : ''}>${IC.chev}</button></div>`;
  h += `<div class="card"><div class="kv"><span>Workouts completed</span><b>${R.ws.done - R.ws.games}/5 training + ${R.ws.games} game${R.ws.games === 1 ? '' : 's'}</b></div>
    <div class="kv"><span>Basketball sessions</span><b>${R.ws.games}</b></div>
    <div class="kv"><span>Readiness (${R.rds.length} check-ins)</span><b>${R.rds.length ? `<span style="color:var(--green)">${R.lv.green} green</span> · <span style="color:var(--yellow)">${R.lv.yellow} yellow</span> · <span style="color:var(--red)">${R.lv.red} red</span>` : '—'}</b></div>
    <div class="kv"><span>Avg sleep · energy · soreness</span><b>${R.rds.length ? `${r1(avg(R.rds.map(r => r.sleep)))} h · ${r1(avg(R.rds.map(r => r.energy)))}/5 · ${r1(avg(R.rds.map(r => r.soreness)))}/10` : '—'}</b></div>
    <div class="kv"><span>Weight change vs previous week</span><b>${wAvg != null && wpAvg != null ? `${wAvg - wpAvg > 0 ? '+' : ''}${r1(wAvg - wpAvg)} lb (avg ${r1(wAvg)})` : wAvg != null ? `${r1(wAvg)} lb (no prior week to compare)` : 'no weigh-in'}</b></div>
    <div class="kv"><span>Avg daily protein</span><b>${R.pAvg != null ? `${Math.round(R.pAvg)} g (${R.pDays.length} day${R.pDays.length === 1 ? '' : 's'} logged)` : 'not logged'}</b></div>
    <div class="kv"><span>Vertical jump</span><b>${R.jIn.length ? (() => { const j = R.jIn[R.jIn.length - 1], p = R.jBefore[R.jBefore.length - 1]; return `appr ${j.approach ?? '—'} in${p && p.approach != null && j.approach != null ? ` (${j.approach - p.approach >= 0 ? '+' : ''}${r1(j.approach - p.approach)})` : ''}`; })() : 'not measured'}</b></div>
    <div class="kv"><span>Elbow pain (daily avg)</span><b>${R.eIn.length ? `${r1(avg(R.eIn.map(x => x.daily)))}/10${R.ePrev.length ? ` vs ${r1(avg(R.ePrev.map(x => x.daily)))} prev` : ''}` : 'not logged'}</b></div>
    <div class="kv"><span>Prescribed rehab done</span><b>${R.rehabN}/28</b></div></div>`;
  h += secTitle('Recommendations for next week') + `<div class="card"><ul class="bul">${R.recs.map(r => `<li>${r}</li>`).join('')}</ul><p class="small muted">Rule-based suggestions from what you logged — not predictions or medical advice.</p><button class="btn primary block" data-act="progCheck">Open progression check</button></div>`;
  return h;
}
ACT.revNav = el => { const t = today(); const def = dayIdx(t) >= 6 ? mondayOf(t) : addDays(mondayOf(t), -7); const n = addDays(ui.reviewWeek || def, +el.dataset.d); if (n <= mondayOf(t)) { ui.reviewWeek = n; render(true); } };

/* ---------- settings / backup ---------- */
ACT.settings = () => openSheet('Settings & data', settingsHTML, { onMount: storageInfo });
function settingsHTML() {
  const p = S.profile;
  return `<div id="setForm"><h4>Profile & goals</h4>
    <div class="grid2"><div><label class="f">Age</label><input type="number" name="age" value="${p.age}"></div><div><label class="f">Height (in)</label><input type="number" name="heightIn" value="${p.heightIn}"></div>
    <div><label class="f">Starting weight (lb)</label><input type="number" step="0.1" name="startWeight" value="${p.startWeight}"></div><div><label class="f">Goal weight (lb)</label><input type="number" step="0.1" name="goalWeight" value="${p.goalWeight}"></div>
    <div><label class="f">Protein target (g)</label><input type="number" name="proteinGoal" value="${p.proteinGoal}"></div><div><label class="f">Weigh-in day</label><select name="weighDay">${PROGRAM.DAYS.map(d => `<option value="${d}" ${p.weighDay === d ? 'selected' : ''}>${PROGRAM.DAY_NAMES[d]}</option>`).join('')}</select></div>
    <div><label class="f">Program week</label><input type="number" name="week" min="1" max="52" value="${S.program.week}"></div><div><label class="f">Theme</label><select name="theme">${[['dark', 'Dark'], ['light', 'Light'], ['system', 'System']].map(([v, l]) => `<option value="${v}" ${p.theme === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>
    <button class="btn primary block" style="margin-top:12px" data-act="setSave">Save settings</button></div>
    <div class="divider"></div><h4>Backup & restore</h4>
    <p class="small muted">Your data lives only in this browser on this device. Export a backup regularly (e.g. weekly) and keep it in Files/iCloud Drive.</p>
    <div class="stack"><button class="btn block primary" data-act="exportData" data-photos="1">${IC.download} Export backup (with photos)</button><button class="btn block" data-act="exportData" data-photos="0">${IC.download} Export backup (data only, smaller)</button>
    <button class="btn block" data-act="copyBackup">${IC.note} Copy backup text (data only)</button>
    <label class="btn block">${IC.upload} Restore from backup…<input type="file" accept=".json,application/json" data-chg="importData" style="display:none"></label></div>
    <div class="card flat tight small" style="margin-top:12px" id="storageInfo">Checking storage…</div>
    <div class="divider"></div><h4>Phone reminders</h4><p class="small muted">Add your week to your phone's Calendar so it reminds you about workouts, rehab and the weekly check.</p><button class="btn block" data-act="calOpen">${IC.calendar} Phone calendar reminders</button>
    <div class="divider"></div><h4>Install on iPhone</h4><ol class="steps small"><li>Open HoopLab's HTTPS address in <b>Safari</b>.</li><li>Tap the <b>Share</b> button → <b>Add to Home Screen</b>.</li><li>Open HoopLab from the new icon — it runs full-screen and works offline.</li></ol>
    <p class="small muted">Home Screen install and offline mode need the app to be served over HTTPS. A downloaded HTML file opened directly is not an installable PWA.</p>
    <div class="divider"></div><h4>Privacy & safety</h4><ul class="bul small"><li>No account, no server, no analytics, no ads. Nothing you enter leaves this device unless you run an AI review, which sends a numbers-only training summary to Claude. See Coach → What gets sent.</li><li>Photos stay on this device (IndexedDB).</li><li>HoopLab is a training and self-monitoring tool — not a substitute for medical care or individualised physiotherapy. Readiness colours are not medical clearance, and no vertical jump number guarantees a dunk.</li></ul>
    <div class="divider"></div><button class="btn danger block" data-act="resetAll">${IC.trash} Erase all HoopLab data on this device</button>
    <p class="small faint" style="margin-top:12px;text-align:center">HoopLab ${APP_VERSION}</p>`;
}
async function storageInfo() {
  const el = $('#storageInfo'); if (!el) return;
  let s = `<b>Storage</b><br>App data: ${Math.round(JSON.stringify(S).length / 1024)} KB (localStorage). `;
  try { const ph = await PhotoDB.all(); s += `Photos: ${ph.length} (${Math.round(ph.reduce((a, p) => a + (p.size || p.data.byteLength), 0) / 1024)} KB, IndexedDB). `; } catch (e) { s += 'Photos: unavailable. '; }
  try { if (navigator.storage && navigator.storage.persisted) { const pers = await navigator.storage.persisted(); s += pers ? '<br><span style="color:var(--green)">Persistent storage granted.</span>' : `<br>Browser may clear data under storage pressure or after long inactivity (Safari can remove website data that isn't used for a while; Home Screen apps are better protected). <button class="linkbtn" data-act="persist">Request persistent storage</button>`; } } catch (e) { }
  el.innerHTML = s;
}
ACT.persist = async () => { try { const ok = await navigator.storage.persist(); toast(ok ? 'Persistent storage granted' : 'Browser declined — keep exporting backups'); storageInfo(); } catch (e) { toast('Not supported here'); } };
ACT.setSave = () => {
  const f = $('#setForm'), p = S.profile;
  const n = k => num(fval(f, k));
  if (n('age')) p.age = n('age'); if (n('heightIn')) p.heightIn = n('heightIn');
  if (n('startWeight')) p.startWeight = n('startWeight'); if (n('goalWeight')) p.goalWeight = n('goalWeight');
  if (n('proteinGoal')) p.proteinGoal = Math.round(n('proteinGoal'));
  p.weighDay = fval(f, 'weighDay'); p.theme = fval(f, 'theme');
  const wk = parseInt(fval(f, 'week'));
  if (wk && wk !== S.program.week) { S.program.history.push({ date: today(), from: S.program.week, to: wk, decision: 'manual', label: 'Manually set week', flags: 0 }); S.program.week = clamp(wk, 1, 52); }
  applyTheme(); closeSheet(); commit(); toast('Settings saved');
};
ACT.exportData = async el => {
  const withPhotos = el.dataset.photos === '1';
  const out = { app: 'HoopLab', format: 1, version: APP_VERSION, exportedAt: new Date().toISOString(), state: S, photos: [] };
  if (withPhotos) { try { const ph = await PhotoDB.all(); for (const p of ph) { const { data, ...meta } = p; out.photos.push(Object.assign(meta, { dataURL: await bufToDataURL(data, p.type) })); } } catch (e) { toast('Photos could not be read — exporting data only'); } }
  const name = `hooplab-backup-${today()}${withPhotos ? '' : '-data'}.json`;
  const r = await saveFile(name, JSON.stringify(out));
  if (r !== 'cancelled') { S.profile.lastBackup = today(); save(); toast(r === 'shared' ? 'Choose “Save to Files” to keep it' : 'Backup downloaded'); }
};
CHG.importData = async el => {
  const file = el.files && el.files[0]; if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== 'HoopLab' || !data.state) throw new Error('Not a HoopLab backup file');
    const nPh = (data.photos || []).length;
    if (!await ask(`Restore backup from ${data.exportedAt ? new Date(data.exportedAt).toLocaleString() : 'unknown date'}?\n\nThis REPLACES all current HoopLab data on this device${nPh ? ` and its photos (${nPh} photo${nPh === 1 ? '' : 's'} in backup)` : ' (photos on this device are kept, since the backup has none)'}.`)) { el.value = ''; return; }
    S = migrate(data.state); save();
    if (nPh) { await PhotoDB.clear(); photoURLs.clear(); for (const p of data.photos) { const { dataURL, ...meta } = p; await PhotoDB.put(Object.assign(meta, { data: await dataURLToBuf(dataURL) })); } }
    applyTheme(); closeSheet(); render(); toast('Backup restored');
  } catch (e) { toast('Restore failed: ' + e.message); }
  el.value = '';
};
ACT.copyBackup = async () => {
  const txt = JSON.stringify({ app: 'HoopLab', format: 1, version: APP_VERSION, exportedAt: new Date().toISOString(), state: S, photos: [] });
  try { await navigator.clipboard.writeText(txt); S.profile.lastBackup = today(); save(); toast('Backup copied — paste it into a note or file and save it as .json'); }
  catch (e) { openSheet('Backup text', () => `<p class="small muted">Copying was blocked. Select all of this text, copy it and save it as a .json file.</p><textarea id="bkTxt" style="min-height:240px;font-size:16px" readonly>${esc(txt)}</textarea>`, { onMount: b => { const t = $('#bkTxt', b); t.focus(); t.select(); } }); }
};
ACT.resetAll = async () => {
  if (!await ask('Erase ALL HoopLab data and photos on this device? Export a backup first if you might need it.')) return;
  if (!await ask('Are you sure? This cannot be undone.')) return;
  try { localStorage.removeItem(LS_KEY); localStorage.removeItem('hooplab.apiKey'); } catch (e) { } try { await PhotoDB.clear(); } catch (e) { }
  photoURLs.clear(); S = defaultState(); save(); closeSheet(); render(); toast('All data erased');
};
function applyTheme() {
  const t = S.profile.theme;
  const dark = t === 'dark' || (t === 'system' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const m = $('meta[name="theme-color"]'); if (m) m.content = dark ? '#000000' : '#f2f2f7';
}

/* ---------- boot ---------- */
function boot() {
  loadState(); applyTheme();
  if (S.coach && S.coach.ai) S.coach.ai.running = false; // a review that was cut off by closing the app must not stay "running"
  $('#setBtn').innerHTML = IC.gear;
  $('#sheetClose').innerHTML = IC.x;
  $('#tReset').innerHTML = IC.reset; $('#tClose').innerHTML = IC.x;
  render();
  window.addEventListener('scroll', () => $('.topbar').classList.toggle('scrolled', window.scrollY > 46), { passive: true });
  $('#scrim').addEventListener('click', closeSheet);
  initSheetDrag(); initGestures();
  if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => S.profile.theme === 'system' && applyTheme());
  // day rollover while app is open
  let lastDay = today();
  setInterval(() => { if (today() !== lastDay) { lastDay = today(); ui.trainDate = lastDay; ui.fuelDate = lastDay; if (!SHEET) render(true); } }, 60000);
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('sw.js').catch(() => { });
  }
}
document.addEventListener('DOMContentLoaded', boot);

