/* HoopLab — app shell, Today, Training */
'use strict';
const ui = { tab: 'today', trainDate: today(), trainView: 'week', libCat: 'all', progTab: 'overview', fuelDate: today(), photoSel: [], photoPose: 'all', rd: null, editRx: false, skipFor: null, reviewWeek: null, rdEdit: false, elbowEdit: false };
const ACT = {}; // click actions
const CHG = {}; // change actions

/* ---------- domain helpers ---------- */
const curPhase = () => PROGRAM.phaseOf(S.program.week);
const effLevel = date => { const r = S.readiness[date]; return r ? (r.override ? r.override.level : r.result) : null; };
function planFor(date) {
  const w = S.workouts[date];
  const wk = w && w.week ? w.week : S.program.week;
  return PROGRAM.plan(dayKey(date), wk);
}
const isCurrentOrFuture = date => date >= mondayOf(today());
function rxOf(date, it, pl) {
  pl = pl || planFor(date);
  const key = `p${pl.phase}.${pl.day}.${it.ex}`;
  const c = S.customRx[key] || {};
  let sets = c.sets ?? it.sets, reps = c.reps ?? it.reps, rest = c.rest ?? it.rest, load = c.load ?? it.load ?? '';
  const ex = EX.byId[it.ex]; const plyo = ex && ex.cat === 'plyo';
  const lvl = date ? effLevel(date) : null;
  const deload = S.program.deload && date && isCurrentOrFuture(date);
  let adj = null;
  if (it.ex !== 'REHAB' && it.ex !== 'game' && pl.type === 'train') {
    if (lvl === 'red') adj = plyo ? 'Readiness RED: skip jumps today.' : 'Readiness RED: consider replacing today with easy aerobic work, mobility and rehab.';
    else if (lvl === 'yellow' || deload) {
      if (sets > 1 && ex && ex.cat !== 'cardio') sets = sets - 1;
      adj = (deload ? 'Lighter (deload) week' : 'Readiness YELLOW') + (plyo ? ': halve the jumps or skip them.' : ': one fewer set, moderate effort (RPE ≤ 6).');
    }
  }
  return { sets, reps, rest, load, adj, key, custom: !!S.customRx[key], baseSets: c.sets ?? it.sets };
}
function W(date, create) {
  if (!S.workouts[date] && create) S.workouts[date] = { day: dayKey(date), week: S.program.week, ex: {}, completed: false, notes: '' };
  return S.workouts[date];
}
function exRec(date, id, create) { const w = W(date, create); if (!w) return null; if (!w.ex[id] && create) w.ex[id] = {}; return w.ex[id] || null; }
const PRESCRIBED = ['rx_flex_iso', 'rx_flex_stretch', 'rx_jems', 'rx_grip'];
const ADDITIONAL = ['add_ext_iso', 'add_ext_ecc', 'add_finger_ext', 'add_pron_sup'];
const rehabCount = date => PRESCRIBED.filter(id => S.rehab[date] && S.rehab[date][id]).length;
function itemStatus(date, it) {
  if (it.ex === 'REHAB') { const n = rehabCount(date); return n === 4 ? 'done' : n ? 'part' : ''; }
  if (it.ex === 'game' && S.games.some(g => g.date === date)) return 'done';
  const r = exRec(date, it.ex);
  if (!r) return '';
  if (r.status) return r.status === 'done' ? 'done' : 'skip';
  if (r.sets && r.sets.some(s => s.done)) return 'part';
  return '';
}
function dayProgress(date) {
  const pl = planFor(date);
  const req = pl.items.filter(i => !i.optional);
  if (!req.length) return { done: 0, total: 0, pct: 0 };
  const done = req.filter(i => ['done', 'skip'].includes(itemStatus(date, i))).length;
  return { done, total: req.length, pct: done / req.length };
}
const sessionDone = date => { const w = S.workouts[date]; return !!(w && w.completed) || (dayKey(date) === 'tue' && S.games.some(g => g.date === date)); };
function weekStats(mon) {
  let planned = 0, done = 0, games = 0;
  for (let k = 1; k < 7; k++) { const d = addDays(mon, k); planned++; if (sessionDone(d)) done++; if (S.games.some(g => g.date === d)) games++; }
  return { planned, done, games, pct: done / planned };
}
const sortedWeights = () => [...S.weights].sort((a, b) => a.date.localeCompare(b.date));
const latestWeight = () => { const w = sortedWeights(); return w.length ? w[w.length - 1] : null; };
const proteinTotal = date => (S.protein[date] || []).reduce((a, e) => a + (Number(e.g) || 0), 0);
const sortedJumps = () => [...S.jumps].sort((a, b) => a.date.localeCompare(b.date));
const latestJump = () => {
  const j = sortedJumps(); if (!j.length) return null;
  const last = k => { const x = j.filter(r => r[k] != null).pop(); return x ? x[k] : null; };
  return { date: j[j.length - 1].date, reach: last('reach'), standing: last('standing'), approach: last('approach') };
};
const sortedGames = () => [...S.games].sort((a, b) => a.date.localeCompare(b.date));

/* ---------- shell ---------- */
const TABS = [['today', 'Today', IC.today], ['train', 'Train', IC.train], ['elbow', 'Rehab', IC.elbow], ['dunk', 'Dunk', IC.dunk], ['progress', 'Progress', IC.progress]];
const TAB_TITLES = { today: 'Today', train: 'Training', elbow: 'Elbow Rehab', dunk: 'Dunk Lab', progress: 'Progress' };
function renderNav() {
  $('#nav').innerHTML = TABS.map(([k, l, ic]) => `<button data-act="tab" data-tab="${k}" class="${ui.tab === k ? 'on' : ''}" aria-label="${TAB_TITLES[k]}">${ic}<span>${l}</span></button>`).join('');
}
/* a row of tabs that scrolls sideways: keep the chosen tab in view and fade the edge where more tabs are hidden */
function segScroll(root) {
  root.querySelectorAll('.seg.scroll').forEach(s => {
    const on = s.querySelector('.on');
    if (on) s.scrollLeft = on.offsetLeft - (s.clientWidth - on.offsetWidth) / 2;
    const fade = () => { s.classList.toggle('moreL', s.scrollLeft > 4); s.classList.toggle('moreR', s.scrollLeft < s.scrollWidth - s.clientWidth - 4); };
    s.addEventListener('scroll', fade, { passive: true }); fade();
  });
}
/* anim: 'enter' (default on navigation), 'fade' (sub-tab change), false (none) */
function render(keepScroll, anim) {
  const y = window.scrollY, m = $('#main');
  const V = { today: vToday, train: vTrain, elbow: vElbow, dunk: vDunk, progress: vProgress }[ui.tab];
  m.classList.remove('enter', 'fade');
  m.innerHTML = V();
  segScroll(m);
  ui.dayAnim = null;
  $('#tbTitle').textContent = TAB_TITLES[ui.tab];
  renderNav();
  const cls = anim === false ? null : anim || (keepScroll ? null : 'enter');
  if (cls) { void m.offsetWidth; m.classList.add(cls); }
  window.scrollTo(0, keepScroll ? y : ui.restoreY || 0); ui.restoreY = 0;
  if (ui.tab === 'progress' && ui.progTab === 'photos') loadPhotos();
}
const rerender = () => { render(true); if (SHEET) refreshSheet(); };
function commit() { save(); rerender(); }

/* ---------- event delegation ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const f = ACT[el.dataset.act];
  if (f) { e.preventDefault(); f(el, e); if (el.classList.contains('status') || el.classList.contains('num')) popAfter('act', el.dataset); }
});
document.addEventListener('change', e => {
  const el = e.target.closest('[data-chg]');
  if (el && CHG[el.dataset.chg]) { CHG[el.dataset.chg](el, e); if (el.type === 'checkbox') popAfter('chg', el.dataset); }
});
/* the screen re-renders after an action, so find the tapped control again and give it a little pop */
function popAfter(kind, d) {
  const sel = `[data-${kind}="${d[kind]}"]` + ['ex', 'date', 'i', 'k'].filter(k => d[k] != null).map(k => `[data-${k}="${d[k]}"]`).join('');
  requestAnimationFrame(() => { try { $$(sel).forEach(n => n.classList.add('pop')); } catch (e) { } });
}
/* swipe left/right on a training day to change day; select-all when a number field gets focus */
function initGestures() {
  const m = $('#main'); let x0 = null, y0 = 0;
  m.addEventListener('touchstart', e => {
    x0 = null;
    if (ui.tab !== 'train' || ui.trainView !== 'week' || !e.target.closest('#dayWrap') || e.target.closest('input,textarea,select')) return;
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
  }, { passive: true });
  m.addEventListener('touchend', e => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) { ui.dayAnim = dx < 0 ? 'slideL' : 'slideR'; ui.trainDate = addDays(ui.trainDate, dx < 0 ? 1 : -1); render(true, false); }
  }, { passive: true });
  document.addEventListener('focusin', e => { if (e.target.matches && e.target.matches('input[type=number]')) setTimeout(() => { try { e.target.select(); } catch (err) { } }, 0); });
}
document.addEventListener('input', e => {
  const el = e.target;
  if (el.type === 'range' && el.nextElementSibling && el.nextElementSibling.tagName === 'OUTPUT') el.nextElementSibling.textContent = el.value;
});
ACT.tab = el => {
  const t = el.dataset.tab;
  if (t === ui.tab && !SHEET) return window.scrollTo({ top: 0, behavior: 'smooth' }); // tap the current tab = back to top
  ui.scrollY = ui.scrollY || {}; ui.scrollY[ui.tab] = window.scrollY;
  ui.tab = t; closeSheet(); ui.restoreY = ui.scrollY[t] || 0; render();
};
ACT.close = () => closeSheet();
ACT.goto = el => { ui.tab = el.dataset.tab; if (el.dataset.sub) ui.progTab = el.dataset.sub; if (el.dataset.date) { ui.trainDate = el.dataset.date; ui.trainView = 'week'; } closeSheet(); render(); };
ACT.timer = el => { TIMER.start(Number(el.dataset.sec) || 60, el.dataset.label || 'Rest'); };
ACT.tToggle = () => (TIMER.running ? TIMER.pause() : TIMER.left() > 0 ? TIMER.resume() : TIMER.reset());
ACT.tReset = () => TIMER.reset();
ACT.tAdd = () => TIMER.add(15);
ACT.tClose = () => TIMER.close();
ACT.toggleBtn = el => { // generic toggle-group (no rerender)
  const g = el.closest('.toggle'); $$('button', g).forEach(b => b.classList.toggle('on', b === el));
  g.dataset.value = el.dataset.v;
};
const fval = (root, name) => { const el = $(`[name="${name}"]`, root); if (!el) return null; if (el.classList.contains('toggle')) return el.dataset.value ?? null; if (el.type === 'checkbox') return el.checked; return el.value; };
const toggleGroup = (name, opts, val) => `<div class="toggle" name="${name}" data-value="${val ?? ''}">${opts.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<button type="button" data-act="toggleBtn" data-v="${v}" class="${String(val) === String(v) ? 'on' : ''}">${l}</button>`; }).join('')}</div>`;
const slider = (name, val, min = 0, max = 10, step = 1) => `<div class="range"><input type="range" name="${name}" min="${min}" max="${max}" step="${step}" value="${val}"><output>${val}</output></div>`;
const statusBtn = (st, act, attrs) => `<button class="status ${st === 'done' ? 'done' : st === 'skip' ? 'skip' : ''}" data-act="${act}" ${attrs} aria-label="Toggle complete">${st === 'done' ? IC.check : st === 'skip' ? IC.x : st === 'part' ? '<span style="width:8px;height:8px;border-radius:50%;background:var(--yellow)"></span>' : ''}</button>`;
const notice = (kind, html, icon) => `<div class="notice ${kind}">${icon || (kind === 'danger' || kind === 'warn' ? IC.warn : kind === 'ok' ? IC.check : IC.info)}<div>${html}</div></div>`;
const secTitle = (t, right = '') => `<div class="section-title"><h3>${t}</h3>${right}</div>`;

/* ================= TODAY ================= */
function weekStrip(sel, train) {
  const mon = mondayOf(sel), t = today();
  return `<div class="wkstrip${train ? ' train' : ''}" aria-label="Week">${Array.from({ length: 7 }, (_, k) => {
    const d = addDays(mon, k), pl = planFor(d), rest = pl.type === 'rest', done = !rest && sessionDone(d);
    const pop = ui.popDay === d ? ' pop' : '';
    return `<button class="wd ${toneOf(pl)}${d === sel ? ' now' : ''}${d === t && d !== sel ? ' tdy' : ''}${done ? ' done' : ''}${rest ? ' rest' : ''}${pop}" ${train ? `data-act="selDay" data-d="${d}"` : `data-act="goto" data-tab="train" data-date="${d}"`} aria-label="${PROGRAM.DAY_NAMES[PROGRAM.DAYS[k]]} ${parseD(d).getDate()}: ${esc(pl.short)}${done ? ', done' : ''}"><span class="l">${'MTWTFSS'[k]}</span><span class="c">${done ? IC.check : IC[pl.icon] || ''}</span>${train ? `<span class="dn">${parseD(d).getDate()}</span>` : ''}</button>`;
  }).join('')}</div>`;
}
/* three rings, outside to inside: workout, elbow rehab, protein */
function rings3(items) {
  const R = [52, 39.5, 27];
  return `<div class="rings" aria-hidden="true"><svg viewBox="0 0 120 120">${items.map((it, i) => {
    const r = R[i], c = 2 * Math.PI * r, p = clamp(it.pct, 0, 1);
    return `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${it.color}" stroke-opacity=".2" stroke-width="10"/><circle class="prog" cx="60" cy="60" r="${r}" fill="none" stroke="${it.color}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)} ${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - p)).toFixed(1)}" style="--c:${c.toFixed(1)}${p <= 0 ? ';opacity:0' : ''}"/>`;
  }).join('')}</svg></div>`;
}
function vToday() {
  const t = today(), pl = planFor(t);
  let h = `<div class="page-head"><div class="eyebrow">${fmtD(t, { weekday: 'long', month: 'long', day: 'numeric' })}</div><h1>Today</h1></div>`;
  h += installBanner();
  h += weekStrip(t);
  h += readinessRow(t);
  // hero: today's session, with the day's three numbers as rings
  const prog = dayProgress(t), lvl = effLevel(t), done = sessionDone(t);
  const rc = rehabCount(t), heat = !!S.heat[t], pt = proteinTotal(t), goal = S.profile.proteinGoal;
  const rest = pl.type === 'rest';
  const eyebrow = rest ? 'Rest day' : pl.type === 'game' ? 'Game day' : `Week ${S.program.week} · ${PROGRAM.PHASES[pl.phase].name}`;
  const wVal = rest ? 'Rest' : done ? 'Done' : `${prog.done}/${prog.total}`;
  const closed = (rest || done) && rc >= 4 && pt >= goal;
  let burst = false;
  if (closed && S.profile.ringsDay !== t) { S.profile.ringsDay = t; save(); burst = true; setTimeout(() => toast('All three rings closed today'), 500); }
  const leg = (color, name, val, ok) => `<div class="lg"><i style="background:${color}"></i><span class="n">${name}</span><b class="${ok ? 'ok' : ''}">${val}</b></div>`;
  h += `<div class="card hero today-hero ${toneOf(pl)}">${courtArt()}<div class="eyebrow acc">${eyebrow}</div><h2>${pl.title}</h2><div class="muted small" style="margin-top:5px">${rest ? 'Recovery before tomorrow\'s game. Gentle mobility or a walk is optional.' : pl.purpose[0]}</div>
    <div class="th-mid${closed ? ' closed' : ''}${burst ? ' burst' : ''}">${rings3([{ pct: rest || done ? 1 : prog.pct, color: 'var(--acc)' }, { pct: rc / 4, color: 'var(--acc2)' }, { pct: pt / goal, color: 'var(--green)' }])}
      <div class="lgs">${leg('var(--acc)', 'Workout', wVal, rest || done)}${leg('var(--acc2)', 'Elbow rehab', `${rc}/4`, rc >= 4)}${leg('var(--green)', 'Protein', `${pt}<small>/${goal} g</small>`, pt >= goal)}</div></div>`;
  if (!rest && (lvl === 'yellow' || lvl === 'red')) h += `<p class="small" style="color:var(--${lvl});margin:0 0 2px"><b>${PROGRAM.READY_TEXT[lvl].t}.</b> Adjusted guidance is shown on each exercise.</p>`;
  const cta = pl.type === 'game' ? 'Open game-day plan' : rest ? 'View optional recovery' : done ? 'View workout' : prog.done ? 'Continue workout' : 'Start workout';
  h += `<button class="btn ${done || rest ? '' : 'primary'} block" data-act="goto" data-tab="train" data-date="${t}">${cta}</button>`;
  if (pl.type === 'game' && !S.games.some(g => g.date === t)) h += `<button class="btn block" style="margin-top:8px" data-act="gameForm" data-date="${t}">${IC.ball} Log today's game</button>`;
  h += `</div>`;
  // elbow: tick the 4 prescribed exercises + heat right here
  const SHORT = { rx_flex_iso: 'Wrist flexion hold', rx_flex_stretch: 'Wrist flexor stretch', rx_jems: 'Triceps press (JEMS)', rx_grip: 'Ball / grip squeeze' };
  const DOSE = { rx_flex_iso: '3×8 · 3 s', rx_flex_stretch: '2×4 · 10 s', rx_jems: '3×8 · 5 s', rx_grip: '3×6 · 3 s' };
  h += `<div class="card"><div class="card-head"><div class="ic blue">${IC.elbow}</div><div class="grow"><h3>Elbow rehab</h3><div class="muted small">${rc} of 4 done today</div></div><button class="btn sm" data-act="goto" data-tab="elbow">How-to</button></div>
    <div class="segbar">${PRESCRIBED.map(id => `<i class="${S.rehab[t] && S.rehab[t][id] ? 'on' : ''}"></i>`).join('')}</div>
    ${PRESCRIBED.map(id => `<label class="check"><input type="checkbox" data-chg="rehabTick" data-ex="${id}" data-date="${t}" ${S.rehab[t] && S.rehab[t][id] ? 'checked' : ''}><span class="grow">${SHORT[id]}</span><span class="small muted">${DOSE[id]}</span></label>`).join('')}
    <label class="check"><input type="checkbox" data-chg="heat" data-date="${t}" ${heat ? 'checked' : ''}><span class="grow">Heat</span><span class="small muted">15 min</span></label>
    <div class="small faint" style="margin-top:8px">Keep discomfort below 4/10.</div></div>`;
  // protein, with one-tap repeats of recent foods
  const rf = recentFoods().slice(0, 3);
  h += `<div class="card"><div class="card-head" style="margin-bottom:12px"><div class="ic green">${IC.food}</div><div class="grow"><h3>Protein</h3><div class="muted small">${pt >= goal ? 'Target reached' : `${goal - pt} g to go`}</div></div><div class="bignum">${pt}<small>/${goal} g</small></div></div>${bar(pt / goal, 'green')}
    <div class="hscroll" style="margin-top:12px"><button class="chip acc" data-act="proteinForm" data-date="${t}">+ Add food</button>${rf.map(e => `<button class="chip" data-act="pQuick" data-n="${esc(e.name)}" data-g="${e.g}" data-m="${esc(e.meal || 'Snack')}" data-date="${t}">+ ${esc(e.name)} · ${e.g} g</button>`).join('')}</div></div>`;
  h += weeklyCard(t);
  h += calNudge();
  const adv = elbowAdvice();
  if (adv) h += notice(adv.lvl === 'danger' ? 'danger' : 'warn', adv.short);
  // everything else lives behind "More"
  h += `<button class="btn block ghost" style="margin-top:4px" data-act="todayMore">${ui.todayMore ? 'Show less' : 'More: coach, reminders, snapshot'}</button>`;
  if (ui.todayMore) {
    h += coachCard();
    h += secTitle('Reminders', `<button class="linkbtn" data-act="calOpen">Phone calendar</button>`) + `<div class="card tight">${reminders(t).map(r => `<div class="row" style="padding:6px 0;align-items:flex-start"><span class="dot ${r[0]}" style="margin-top:7px"></span><div class="small">${r[1]}</div></div>`).join('')}</div>`;
    const lw = latestWeight(), ws = weekStats(mondayOf(t)), lj = latestJump(), lg = sortedGames().slice(-1)[0];
    h += secTitle('Snapshot', `<button class="linkbtn" data-act="goto" data-tab="progress" data-sub="overview">All progress</button>`);
    h += `<div class="grid2">
    <div class="stat"><div class="k">Weight</div><div class="v">${lw ? lw.lb : NIL}<small> lb</small></div><div class="d">Goal ${S.profile.goalWeight} lb${lw ? ` · ${r1(lw.lb - S.profile.goalWeight)} to go` : ''}</div></div>
    <div class="stat"><div class="k">This week</div><div class="v">${ws.done}<small>/${ws.planned} sessions</small></div><div class="d">${Math.round(ws.pct * 100)}% complete</div></div>
    <div class="stat"><div class="k">Approach vert</div><div class="v">${lj && lj.approach != null ? lj.approach : NIL}<small> in</small></div><div class="d">${lj ? 'Measured ' + fmtD(lj.date) : 'Not measured yet'}</div></div>
    <div class="stat"><div class="k">Last game</div><div class="v">${lg ? lg.energy : NIL}<small>/5 energy</small></div><div class="d">${lg ? `2nd half ${lg.second ?? '—'}/5 · ${fmtD(lg.date)}` : 'No games logged'}</div></div></div>`;
  }
  h += `<p class="faint small" style="margin-top:16px">HoopLab is a training and self-monitoring tool — not medical care or individualised physiotherapy.</p>`;
  return h;
}
function reminders(t) {
  const dk = dayKey(t), out = [];
  const R = {
    mon: 'Rest day, no jumping: basketball tomorrow. Eat normally (don\'t under-eat), hydrate and aim for 7–9 h of sleep.',
    tue: 'Game day: a carb-containing meal 2–3 h before, water through the day, full 8–12 min warm-up, cool-down walk after. Log the game.',
    wed: 'Easy day after the game. Keep cardio conversational — you should finish feeling better.',
    thu: 'Vertical day 1: squat set, rest, jump set, rest. Full effort on every jump, and end a set if landings get loud or height drops.',
    fri: 'Upper body: modify or omit anything that provokes your elbow. Do your prescribed rehab.',
    sat: 'Vertical day 2: jumps first while fresh, then the bike intervals. Refuel with carbs + protein after.',
    sun: 'No jumping today (game in 2 days). Controlled agility, no maximal cutting.'
  };
  out.push(['acc', R[dk]]);
  const hasData = Object.keys(S.workouts).length + S.weights.length + Object.keys(S.readiness).length > 3;
  if (hasData && (!S.profile.lastBackup || daysBetween(S.profile.lastBackup, t) >= 7)) out.push(['yellow', `${S.profile.lastBackup ? `Last backup ${daysBetween(S.profile.lastBackup, t)} days ago.` : 'No backup yet.'} Your data lives only on this phone. <button class="linkbtn" data-act="settings">Back up now</button>`]);
  if (!S.readiness[t]) out.push(['yellow', 'Do your daily readiness check-in (30 seconds).']);
  if (!S.heat[t]) out.push(['', 'Apply heat for 15 minutes today (from your original program).']);
  if (rehabCount(t) < 4) out.push(['', `Prescribed elbow exercises: ${rehabCount(t)}/4 done today.`]);
  return out;
}

/* Weekly check: one short card on Sunday (stays through Monday until done) */
function weeklyCard(t) {
  const dk = dayKey(t);
  if (dk !== 'sun' && dk !== 'mon') return '';
  const sun = dk === 'sun' ? t : addDays(t, -1);
  const inWin = d => d >= sun && d <= addDays(sun, 1);
  const weighed = S.weights.some(w => inWin(w.date));
  const checked = S.program.history.some(x => inWin(x.date));
  const backed = S.profile.lastBackup && daysBetween(S.profile.lastBackup, t) < 7;
  if (dk === 'mon' && weighed && checked && backed) return '';
  const row = (done, label, ctrl) => `<div class="row" style="padding:8px 0;border-top:1px solid var(--border)"><span class="status ${done ? 'done' : ''}" style="width:24px;height:24px">${done ? IC.check : ''}</span><div class="grow">${label}</div>${done ? '' : ctrl}</div>`;
  const lw = latestWeight();
  return `<div class="card" id="wkCard"><div class="card-head"><div class="ic">${IC.calendar}</div><div class="grow"><h3>Weekly check</h3><div class="muted small">About 2 minutes, once a week</div></div></div>
    ${row(weighed, 'Weigh-in <span class="small muted">(morning, before eating)</span>', `<input type="number" inputmode="decimal" step="0.1" id="wkLb" placeholder="${lw ? lw.lb : 'lb'}" style="width:86px;min-height:38px;padding:6px 8px"><button class="btn sm" data-act="wkWeigh">Save</button>`)}
    ${row(checked, 'Progress, repeat or ease off next week', `<button class="btn sm primary" data-act="progCheck">Start</button>`)}
    ${row(backed, 'Back up your data', `<button class="btn sm" data-act="settings">Back up</button>`)}
    <div class="small muted" style="padding-top:8px;border-top:1px solid var(--border)">Optional: <button class="linkbtn" data-act="coachOpen">AI review</button> · <button class="linkbtn" data-act="goto" data-tab="progress" data-sub="review">Week summary</button></div></div>`;
}
ACT.wkWeigh = () => { const lb = num(($('#wkLb') || {}).value); if (lb == null || lb < 80 || lb > 500) return toast('Enter your weight in lb'); S.weights.push({ id: uid(), date: today(), lb, notes: '' }); commit(); toast('Weigh-in saved'); };
ACT.todayMore = () => { ui.todayMore = !ui.todayMore; render(true); };
CHG.rehabTick = el => { const d = el.dataset.date; S.rehab[d] = S.rehab[d] || {}; if (el.checked) S.rehab[d][el.dataset.ex] = true; else delete S.rehab[d][el.dataset.ex]; autoComplete(d); commit(); };

/* ---------- readiness ---------- */
function readinessRow(t) {
  const r = S.readiness[t];
  if (!r) return `<button class="card rowcard" data-act="rdOpen"><span class="ic">${IC.heart}</span><span class="grow"><b>Morning check-in</b><span class="small muted" style="display:block">Takes 30 seconds</span></span><span class="chip acc">Start</span></button>`;
  const lvl = r.override ? r.override.level : r.result;
  return `<button class="card rowcard" data-act="rdOpen"><span class="dot lg ${lvl}" style="margin:0 13px 0 9px"></span><span class="grow"><b>${PROGRAM.READY_TEXT[lvl].t}</b><span class="small muted" style="display:block">${lvl[0].toUpperCase() + lvl.slice(1)}${r.override ? ' (override)' : ''} · ${r.sleep} h sleep · energy ${r.energy}/5</span></span><span class="chev">${IC.chev}</span></button>`;
}
ACT.rdOpen = () => { ui.rdEdit = false; openSheet('Daily check-in', () => readinessCard(today())); };
function readinessCard(t) {
  const r = S.readiness[t];
  if (r && !ui.rdEdit) {
    const lvl = r.override ? r.override.level : r.result;
    const tx = PROGRAM.READY_TEXT[lvl];
    return `<div class="ready ${lvl}"><div class="row between"><div class="lvl">${lvl.toUpperCase()}${r.override ? ' · OVERRIDDEN' : ''}</div><button class="linkbtn" data-act="rdEdit">Edit</button></div>
      <h3 style="margin-top:4px">${tx.t}</h3><p class="small">${tx.d}</p>
      ${r.override ? `<p class="small"><b>You chose ${r.override.level.toUpperCase()}</b> (rule result: ${r.result.toUpperCase()})${r.override.reason ? ` — “${esc(r.override.reason)}”` : ''}</p>` : ''}
      <details class="more"><summary>Why? (rules used)</summary><ul class="reasons">${r.reasons.map(x => `<li><span class="dot ${x.lvl}"></span>${esc(x.t)}</li>`).join('')}</ul>
      <p class="small muted" style="margin-top:8px">Rule: any red input, or 3+ yellow inputs → RED. Any yellow → YELLOW. Otherwise GREEN. This is a simple self-check, not a medical assessment, injury clearance or validated prediction.</p></details>
      <div class="row wrap" style="margin-top:8px">${['green', 'yellow', 'red'].filter(l => l !== lvl).map(l => `<button class="btn sm" data-act="rdOverride" data-l="${l}">Override → ${l}</button>`).join('')}${r.override ? `<button class="btn sm" data-act="rdOverride" data-l="">Remove override</button>` : ''}</div></div><button class="btn primary block" data-act="close">Done</button>`;
  }
  const prev = Object.keys(S.readiness).filter(d => d < t).sort().pop();
  const p = prev ? S.readiness[prev] : null;
  const d = ui.rd || { sleep: r ? r.sleep : 7, energy: r ? r.energy : 3, soreness: r ? r.soreness : 2, elbow: r ? r.elbow : p ? p.elbow : 2, notes: r ? r.notes : '' };
  return `<div id="rdForm">
    <label class="f" style="margin-top:4px">Hours of sleep</label><input type="number" name="sleep" inputmode="decimal" step="0.5" min="0" max="16" value="${d.sleep}">
    <label class="f">Energy (1 = very low, 5 = great)</label>${toggleGroup('energy', [1, 2, 3, 4, 5], d.energy)}
    <label class="f">Leg soreness (0–10)</label>${slider('soreness', d.soreness)}
    <label class="f">Right elbow pain (0–10)</label>${slider('elbow', d.elbow)}
    <label class="f">Notes (optional)</label><input type="text" name="notes" value="${esc(d.notes)}" placeholder="e.g. tight calves, stressful day">
    <div class="row" style="margin-top:18px"><button class="btn primary grow" style="min-height:50px" data-act="rdSave">Get recommendation</button>${r ? '<button class="btn" data-act="rdCancel">Cancel</button>' : ''}</div></div>`;
}
ACT.rdSave = () => {
  const root = $('#rdForm'), t = today();
  const e = { sleep: num(fval(root, 'sleep')), energy: Number(fval(root, 'energy')), soreness: Number(fval(root, 'soreness')), elbow: Number(fval(root, 'elbow')), notes: fval(root, 'notes') || '' };
  if (e.sleep == null || !e.energy) return toast('Enter sleep hours and choose an energy level');
  const prev = Object.keys(S.readiness).filter(d => d < t).sort().pop();
  const res = PROGRAM.readiness(e, prev ? S.readiness[prev].elbow : null);
  S.readiness[t] = Object.assign(e, res, { override: null, at: new Date().toISOString() });
  // mirror elbow pain into the elbow log (daily pain) if not yet logged
  S.elbow[t] = Object.assign({ daily: e.elbow }, S.elbow[t] || {});
  ui.rdEdit = false; ui.rd = null; commit();
};
ACT.rdEdit = () => { ui.rdEdit = true; rerender(); };
ACT.rdCancel = () => { ui.rdEdit = false; rerender(); };
ACT.rdOverride = el => {
  const t = today(), r = S.readiness[t]; const l = el.dataset.l;
  if (!l) { r.override = null; return commit(); }
  openSheet('Override recommendation', () => `<p>The rules suggested <b>${r.result.toUpperCase()}</b>. You're choosing <b>${l.toUpperCase()}</b>. This is recorded with today's check-in.</p>
    ${l === 'green' && r.result !== 'green' ? notice('warn', 'Overriding to green does not make it safe to train through worsening pain. Stop if symptoms rise during the session.') : ''}
    <label class="f">Reason (optional)</label><input type="text" id="ovReason" placeholder="e.g. slept badly but feel fine">
    <button class="btn primary block" style="margin-top:12px" data-act="rdOvSave" data-l="${l}">Save override</button>`);
};
ACT.rdOvSave = el => { const r = S.readiness[today()]; r.override = { level: el.dataset.l, reason: $('#ovReason').value.trim(), at: new Date().toISOString() }; closeSheet(); commit(); toast('Override recorded'); };
CHG.heat = el => { const d = el.dataset.date; if (el.checked) S.heat[d] = true; else delete S.heat[d]; commit(); };

/* ================= TRAINING ================= */
function vTrain() {
  let h = `<div class="page-head row between"><h1>Training</h1><button class="btn sm" data-act="coachOpen">${IC.bolt} Coach</button></div><div class="seg"><button class="${ui.trainView === 'week' ? 'on' : ''}" data-act="trainView" data-v="week">Plan</button><button class="${ui.trainView === 'skills' ? 'on' : ''}" data-act="trainView" data-v="skills">Skills</button><button class="${ui.trainView === 'program' ? 'on' : ''}" data-act="trainView" data-v="program">Program</button><button class="${ui.trainView === 'lib' ? 'on' : ''}" data-act="trainView" data-v="lib">Library</button></div>`;
  if (ui.trainView === 'lib') return h + `<div style="height:14px"></div>` + vLibrary();
  if (ui.trainView === 'skills') return h + `<div style="height:14px"></div>` + vSkills();
  if (ui.trainView === 'program') return h + `<div style="height:14px"></div>` + vProgram();
  const sel = ui.trainDate, mon = mondayOf(sel), t = today();
  h += `<div class="wknav"><button class="iconbtn" data-act="wkNav" data-d="-7" aria-label="Previous week">${IC.back}</button><div class="lab">${fmtD(mon)} – ${fmtD(addDays(mon, 6))}${mon === mondayOf(t) ? ' <span class="muted">· This week</span>' : ''}</div><button class="iconbtn" data-act="wkNav" data-d="7" aria-label="Next week">${IC.chev}</button></div>`;
  h += weekStrip(sel, true);
  h += vDay(sel);
  return h;
}
ACT.trainView = el => { ui.trainView = el.dataset.v; render(true, 'fade'); };
ACT.wkNav = el => { ui.dayAnim = Number(el.dataset.d) > 0 ? 'slideL' : 'slideR'; ui.trainDate = addDays(ui.trainDate, Number(el.dataset.d)); render(true, false); };
ACT.selDay = el => { if (el.dataset.d === ui.trainDate) return; ui.dayAnim = el.dataset.d > ui.trainDate ? 'slideL' : 'slideR'; ui.trainDate = el.dataset.d; render(true, false); };

function vDay(date) {
  const pl = planFor(date), lvl = effLevel(date), w = S.workouts[date];
  const dp = dayProgress(date), sd = sessionDone(date);
  let h = `<div id="dayWrap" class="${ui.dayAnim || ''}"><div class="card hero dayhero ${toneOf(pl)}"><div class="row between" style="align-items:flex-start;gap:12px"><div class="grow"><div class="eyebrow acc">${fmtDL(date)} · Week ${w && w.week ? w.week : S.program.week}</div><h2>${pl.title}</h2><div class="muted small" style="margin-top:5px">${pl.type === 'rest' ? 'Recovery before tomorrow\'s game.' : pl.purpose[0]}</div></div>${pl.type !== 'rest' ? ring(sd ? 1 : dp.pct, sd ? IC.check : `${dp.done}/${dp.total}`) : ''}</div>
    <details class="more" style="margin:8px 0 0"><summary>About this session</summary><ul class="bul small muted">${pl.purpose.map(p => `<li>${p}</li>`).join('')}</ul><p class="small">${pl.note}</p></details></div>`;
  if (lvl && pl.type !== 'rest') h += `<div class="ready ${lvl}" style="padding:12px 14px"><div class="lvl">READINESS: ${lvl.toUpperCase()}${S.readiness[date].override ? ' (override)' : ''}</div><div class="small" style="margin-top:3px">${PROGRAM.READY_TEXT[lvl].d}</div></div>`;
  else if (date === today() && pl.type !== 'rest') h += notice('info', `No readiness check-in yet today. <button class="linkbtn" data-act="rdOpen">Check in</button>`);
  if (S.program.deload && isCurrentOrFuture(date) && pl.type === 'train') h += notice('info', '<b>Lighter (deload) week</b> active: one fewer set and fewer jumps are shown.');
  h += stretchBlock(date, pl, 'pre');
  h += `<div class="list">`;
  pl.items.forEach(it => {
    if (it.ex === 'REHAB') {
      const st = itemStatus(date, it);
      h += `<div class="li tap" data-act="goto" data-tab="elbow"><div class="thumb">${IC.elbow}</div><div class="grow"><div class="t">Prescribed elbow rehab</div><div class="s">4 exercises · ${rehabCount(date)}/4 done · open Elbow Rehab</div></div>${st === 'done' ? `<span class="status done">${IC.check}</span>` : `<span class="chev">${IC.chev}</span>`}</div>`;
      return;
    }
    const ex = EX.byId[it.ex], rx = rxOf(date, it, pl), st = itemStatus(date, it);
    const r = exRec(date, it.ex);
    const tgl = COACH.target(it.ex);
    const sub = (ex.log === 'cardio' || it.sets === 1 ? esc(rx.reps) : `${rx.sets} × ${esc(rx.reps)}`) + (tgl != null ? ` · ${tgl} lb` : '');
    h += `<div class="li tap${st === 'done' ? ' isdone' : ''}" data-act="exOpen" data-ex="${it.ex}" data-date="${date}"><div class="thumb">${thumb(ex)}</div><div class="grow"><div class="t">${it.pair ? `<span class="chip acc">Pair ${it.pair}</span> ` : ''}${ex.name}${it.optional ? ' <span class="chip">optional</span>' : ''}</div><div class="s">${sub}${rx.rest ? ` · rest ${fmtRest(rx.rest)}` : ''}${rx.custom ? ' · <span class="acc">edited</span>' : ''}</div>${rx.adj ? `<div class="s" style="color:var(--${lvl === 'red' ? 'red' : 'yellow'})">${rx.adj}</div>` : ''}${r && r.status === 'skipped' ? `<div class="s">Skipped: ${esc(r.reason || '')}</div>` : ''}</div>${statusBtn(st, 'exQuick', `data-ex="${it.ex}" data-date="${date}"`)}</div>`;
  });
  h += `</div>`;
  if (pl.type === 'game') {
    const g = S.games.find(x => x.date === date);
    h += g ? `<div class="card tight"><div class="row between"><div><b>Game logged</b><div class="small muted">${g.duration || '—'} min · energy ${g.energy}/5 · RPE ${g.rpe}/10 · ${g.points ?? 0} pts</div></div><button class="btn sm" data-act="gameForm" data-id="${g.id}">Edit</button></div></div>`
      : `<button class="btn primary block" style="margin-bottom:12px" data-act="gameForm" data-date="${date}">${IC.ball} Log game</button>`;
  }
  h += stretchBlock(date, pl, 'post');
  if (pl.type !== 'rest') {
    const done = !!(w && w.completed);
    h += `<button class="btn block ${done ? 'ok' : 'primary'}" style="margin-top:10px" data-act="sessionToggle" data-date="${date}">${done ? IC.check + ' Session complete — tap to undo' : 'Mark session complete'}</button>`;
  }
  h += `<label class="f">Session notes</label><textarea data-chg="sessNote" data-date="${date}" placeholder="How did it feel? Anything to adjust next time?">${esc(w ? w.notes : '')}</textarea></div>`;
  return h;
}
const fmtRest = s => (s >= 60 ? `${Math.floor(s / 60)}:${pad2(s % 60)}` : `${s}s`);
function thumb(ex) {
  const fr = ex.frames[ex.frames.length > 1 ? 1 : 0];
  return FIG.render([Object.assign({}, fr, { label: '' })]).replace('class="fig"', 'class="fig" preserveAspectRatio="xMidYMid meet"');
}
ACT.sessionToggle = el => {
  const d = el.dataset.date, w = W(d, true); w.completed = !w.completed; w.completedAt = w.completed ? new Date().toISOString() : null;
  if (w.completed) ui.popDay = d;
  commit(); ui.popDay = null; if (w.completed) celebrate(d, 250);
};
CHG.sessNote = el => { W(el.dataset.date, true).notes = el.value; save(); };
ACT.exQuick = (el, e) => {
  e.stopPropagation();
  const d = el.dataset.date, id = el.dataset.ex;
  if (id === 'game') return ACT.gameForm(el);
  const r = exRec(d, id, true);
  if (r.status) { delete r.status; delete r.reason; COACH.clearEval(d, id); } else { r.status = 'done'; COACH.onDone(d, id); }
  autoComplete(d); commit();
};
function autoComplete(d) {
  const p = dayProgress(d), w = W(d, true);
  if (p.total && p.done === p.total && !w.completed) { w.completed = true; w.completedAt = new Date().toISOString(); ui.popDay = d; setTimeout(() => { ui.popDay = null; }, 0); celebrate(d); }
}

/* ---------- moving exercise figures ----------
   The figure glides between its frames. Tap it to switch between the moving view and the labelled steps. */
const FIG_STILL = new Set(['game']);                              // frames are two separate ideas, not one movement
const FIG_PEDAL = new Set(['aerobic', 'bike_warmup', 'bike_intervals']);
const FIG_FLOW = new Set(['cooldown_walk', 'walk_easy', 'pogo']); // continuous rhythm, no pause at each end
const FIGM = {}, FIGRUN = { on: false, last: 0, t0: {} };
const lessMotion = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
function figMotion(id) {
  if (id in FIGM) return FIGM[id];
  const ex = EX.byId[id]; let M = null;
  if (ex && ex.frames && !FIG_STILL.has(id)) {
    if (FIG_PEDAL.has(id)) {
      const f0 = ex.frames[0], sw = Object.assign({}, f0, { label: '', pose: Object.assign({}, f0.pose, { legN: f0.pose.legF, legF: f0.pose.legN }) });
      M = FIG.prep([Object.assign({}, f0, { label: '' }), sw]); if (M) { M.hold = 0; M.ms = 620; }
    } else {
      M = FIG.prep(ex.frames);
      if (M) { M.hold = FIG_FLOW.has(id) ? 0 : 0.34; M.ms = FIG_FLOW.has(id) ? 560 : ex.cat === 'mobility' ? 2300 : 1500; }
    }
  }
  return (FIGM[id] = M);
}
function figBlock(ex) {
  const M = figMotion(ex.id), steps = FIG.render(ex.frames, { alt: ex.name });
  if (!M) return `<div class="figwrap">${steps}</div>`;
  const move = ui.figSteps == null ? !lessMotion() : !ui.figSteps;
  return `<button type="button" class="figwrap tap${move ? ' move' : ''}" data-act="figToggle" aria-label="${move ? 'Show the steps side by side' : 'Play the movement'}">${move ? FIG.moving(M, ex.id, ex.name) : steps}<span class="figtag">${move ? 'Steps' : IC.play + 'Play'}</span></button>`;
}
ACT.figToggle = () => { const move = ui.figSteps == null ? !lessMotion() : !ui.figSteps; ui.figSteps = move; refreshSheet(); };
function figKick() { if (!FIGRUN.on && document.querySelector('svg.figmove')) { FIGRUN.on = true; requestAnimationFrame(figStep); } }
function figStep(now) {
  const els = document.querySelectorAll('svg.figmove');
  if (!els.length || document.hidden) { FIGRUN.on = false; return; }
  if (now - FIGRUN.last > 30) {
    FIGRUN.last = now;
    els.forEach(el => { const id = el.dataset.ex, M = figMotion(id); if (!M) return; if (FIGRUN.t0[id] == null) FIGRUN.t0[id] = now; el.innerHTML = FIG.moveInner(M, (now - FIGRUN.t0[id]) / M.ms); });
  }
  requestAnimationFrame(figStep);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) figKick(); });

/* ---------- exercise sheet ---------- */
ACT.exOpen = el => { ui.editRx = false; ui.skipFor = null; ui.holdText = null; const id = el.dataset.ex, d = el.dataset.date || null; openSheet(EX.byId[id].name, () => exSheetHTML(id, d), { onClose: releaseWake }); if (d) keepAwake(); };
/* keep the screen on while a workout exercise is open (where the browser supports it) */
let wakeLock = null;
async function keepAwake() { try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch (e) { wakeLock = null; } }
function releaseWake() { try { if (wakeLock) wakeLock.release(); } catch (e) { } wakeLock = null; }
document.addEventListener('visibilitychange', () => { if (!document.hidden && SHEET && $('#sheetBody .setrow, #sheetBody [data-act=exStatus]')) keepAwake(); });
function installBanner() {
  const standalone = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
  if (standalone || S.profile.hideInstall || inClaudeViewer() || location.protocol === 'file:' || !/iPhone|iPad|iPod/.test(navigator.userAgent)) return '';
  return notice('info', `<b>Install HoopLab:</b> tap the Share button in Safari, then <b>Add to Home Screen</b>. It then opens full-screen like an app and works offline. <button class="linkbtn" data-act="hideInstall">Dismiss</button>`);
}
ACT.hideInstall = () => { S.profile.hideInstall = true; commit(); };
function exSheetHTML(id, date) {
  const ex = EX.byId[id];
  let it = null, pl = null, rx = null;
  if (date) { pl = planFor(date); it = pl.items.find(i => i.ex === id); if (it) rx = rxOf(date, it, pl); }
  let h = `<div class="row wrap" style="gap:6px"><span class="chip ${ex.cat === 'rehab-add' ? 'red' : ex.cat === 'rehab' ? 'green' : 'acc'}">${EX.CAT_LABEL[ex.cat]}</span>${date ? `<span class="chip">${fmtDL(date)}</span>` : ''}</div>`;
  if (ex.cat === 'rehab-add') h += `<div class="banner-approval" style="margin-top:10px">ADDITIONAL EXERCISES — ONLY PERFORM AFTER APPROVAL FROM MY PHYSIOTHERAPIST.</div>`;
  if (rx && !ui.editRx) {
    h += `<div class="rx"><div class="stat"><div class="k">Sets</div><div class="v">${rx.sets}</div></div><div class="stat"><div class="k">Reps / time</div><div class="v"${String(rx.reps).length > 7 ? ' style="font-size:14px;line-height:1.25;margin-top:5px"' : ''}>${esc(rx.reps)}</div></div><div class="stat"><div class="k">Rest</div><div class="v">${rx.rest ? fmtRest(rx.rest) : NIL}</div></div></div>`;
    const tg = COACH.target(id);
    if (tg != null) h += `<p class="small"><b>Coach target:</b> <span class="acc" style="font-weight:700">${tg} lb</span>${rx.load ? ` · ${esc(rx.load)}` : ''}</p>`;
    else if (rx.load) h += `<p class="small"><b>Load:</b> ${esc(rx.load)}</p>`;
    if (it.note) h += `<p class="small"><b>Note:</b> ${esc(it.note)}</p>`;
    if (it.pair) { const mate = pl.items.find(x => x.pair === it.pair && x.ex !== id); if (mate) h += `<p class="small"><span class="chip acc">Pair ${it.pair}</span> Alternate with <b>${esc(EX.byId[mate.ex].name)}</b>: one set of this, rest 2–3 min, one set of that, rest 2–3 min.</p>`; }
    if (rx.adj) h += notice('warn', rx.adj);
  } else if (rx && ui.editRx) {
    h += `<div class="card flat" id="rxEdit"><h4>Edit prescription</h4><div class="grid2"><div><label class="f">Sets</label><input type="number" name="sets" inputmode="numeric" min="1" max="10" value="${rx.baseSets ?? rx.sets}"></div><div><label class="f">Rest (seconds)</label><input type="number" name="rest" inputmode="numeric" min="0" step="15" value="${rx.rest}"></div></div>
      <label class="f">Reps / time</label><input type="text" name="reps" value="${esc(rx.reps)}"><label class="f">Load / target</label><input type="text" name="load" value="${esc(rx.load)}" placeholder="e.g. 35 lb, light">
      <p class="small muted">Applies to this exercise on ${PROGRAM.DAY_NAMES[pl.day]}s in the ${PROGRAM.PHASES[pl.phase].name} phase.</p>
      <div class="row"><button class="btn primary grow" data-act="rxSave" data-ex="${id}" data-date="${date}">Save</button><button class="btn" data-act="rxReset" data-ex="${id}" data-date="${date}">Reset default</button><button class="btn ghost" data-act="rxEdit">Cancel</button></div></div>`;
  } else if (ui.holdText || ex.hold) h += `<div class="card flat tight" style="margin-top:10px"><div class="muted small">How much</div><b>${esc(ui.holdText || ex.hold)}</b></div>`;
  else if (ex.dose) h += skillHead(ex);
  else if (ex.rxText) h += `<div class="card flat tight" style="margin-top:10px"><div class="muted small">Prescription (unchanged from your program)</div><b>${ex.rxText}</b></div>`;
  h += figBlock(ex);
  const hasLog = !!(date && it);
  if (hasLog) h += logSection(ex, date, rx, pl) + `<div class="divider"></div>`;
  if (ex.cat === 'skill') h += skillRateHTML(ex) + shotsHTML(ex) + `<div class="divider"></div>`;
  if (ex.prescribed) {
    h += `<p class="small muted">${ex.purpose}</p><h4 style="margin-top:12px">Original instructions</h4><ul class="bul">${ex.original.map(s => `<li>${esc(s)}</li>`).join('')}</ul>`;
    h += notice('info', '<b>Original program safety:</b> keep discomfort below 4/10 during exercises. Adjust effort or repetitions if necessary. Apply heat at least once daily for 15 minutes.');
    h += `<p class="small faint">Illustrations are a visual aid. If anything differs from how your physiotherapist demonstrated it, follow your physiotherapist.</p>`;
  } else {
    h += `<h4 style="margin-top:${hasLog ? 0 : 12}px">Purpose</h4><p>${ex.purpose}</p>`;
    if (ex.setup) h += `<h4 style="margin-top:12px">Set-up</h4><ul class="bul">${ex.setup.map(s => `<li>${s}</li>`).join('')}</ul>`;
    h += `<h4 style="margin-top:12px">${ex.setup ? 'Movement' : 'How to do it'}</h4><ol class="steps">${ex.steps.map(s => `<li>${s}</li>`).join('')}</ol>`;
  }
  if (ex.mistakes && ex.mistakes.length) h += `<h4 style="margin-top:12px">Common mistakes</h4><ul class="bul">${ex.mistakes.map(s => `<li>${s}</li>`).join('')}</ul>`;
  if (ex.mods && ex.mods.length) h += `<h4 style="margin-top:12px">Modifications</h4><ul class="bul">${ex.mods.map(s => `<li>${s}</li>`).join('')}</ul>`;
  if (ex.cat === 'skill') h += skillLevelsHTML(ex);
  if (ex.cat === 'skill') h += notice('info', 'Right elbow: keep discomfort below 4/10. If this brings symptoms on, cut the right-hand reps and keep the left-hand work.');
  if (ex.cat === 'rehab-add') h += notice('danger', '<b>Starting dose:</b> not pre-filled — the right effort, hold time and repetitions for a partial tear depend on your assessment. Loading and progression require clinician approval. These exercises are not presented as proven treatment for your specific tear or as a substitute for physiotherapy.');
  if (['upper'].includes(ex.cat)) h += notice('warn', 'Right elbow: modify or omit if this provokes symptoms. Use comfortable grips and controlled movement.');
  if (ex.cat === 'plyo') h += notice('info', 'Rest 60–120 s between demanding sets. Stop when jump height, landing quality or coordination drops. No rim hanging or forceful right-hand gripping until clinically cleared.');
  if (ex.log === 'strength') h += historySection(id);
  return h;
}
function logSection(ex, date, rx, pl) {
  const id = ex.id, r = exRec(date, id) || {};
  let h = `<div class="row between" style="margin-top:14px"><h4>Log · ${fmtDL(date)}</h4>${rx.rest ? `<button class="btn sm" data-act="timer" data-sec="${rx.rest}" data-label="Rest · ${esc(ex.name)}">${IC.timer} ${fmtRest(rx.rest)}</button>` : ''}</div>`;
  if (ex.log === 'strength') {
    const prev = lastSets(id, date);
    const n = Math.max(rx.sets, (r.sets || []).length);
    const tgt = COACH.target(id);
    h += `<div class="setrow small muted" style="margin-top:8px"><span></span><span style="text-align:center">Weight (lb)</span><span style="text-align:center">Reps</span><span></span></div>`;
    for (let i = 0; i < n; i++) {
      const s = (r.sets || [])[i] || {}, p = prev[i] || prev[prev.length - 1] || {};
      h += `<div class="setrow${s.done ? ' done' : ''}${s.pb && s.done ? ' pb' : ''}${ui.pbFlash === id + '.' + i ? ' flash' : ''}"><span class="n">${s.pb && s.done ? IC.medal : i + 1}</span><input type="number" inputmode="decimal" enterkeyhint="done" placeholder="${tgt ?? p.w ?? 'lb'}" value="${s.w ?? ''}" data-chg="setW" data-ex="${id}" data-date="${date}" data-i="${i}"><input type="number" inputmode="numeric" enterkeyhint="done" placeholder="${p.r ?? 'reps'}" value="${s.r ?? ''}" data-chg="setR" data-ex="${id}" data-date="${date}" data-i="${i}">${statusBtn(s.done ? 'done' : '', 'setDone', `data-ex="${id}" data-date="${date}" data-i="${i}" data-rest="${rx.rest}"`)}</div>`;
    }
    h += `<div class="row"><button class="linkbtn" data-act="addSet" data-ex="${id}" data-date="${date}">+ Add set</button>${prev.length || tgt ? `<span class="small muted">Grey = ${tgt ? 'coach target' : 'last time'}</span>` : ''}</div>`;
  } else if (ex.log === 'cardio' || ex.log === 'intervals') {
    h += `<div class="grid2"><div><label class="f">${ex.log === 'intervals' ? 'Rounds completed' : 'Minutes'}</label><input type="number" inputmode="decimal" value="${r.amount ?? ''}" data-chg="exField" data-k="amount" data-ex="${id}" data-date="${date}"></div><div><label class="f">Effort (RPE 1–10)</label><input type="number" inputmode="numeric" min="1" max="10" value="${r.rpe ?? ''}" data-chg="exField" data-k="rpe" data-ex="${id}" data-date="${date}"></div></div>`;
    if (id === 'aerobic' || id === 'bike_warmup') h += `<label class="f">Machine</label><select data-chg="exField" data-k="mode" data-ex="${id}" data-date="${date}">${['Bike', 'Elliptical', 'Incline walk', 'Other'].map(o => `<option ${r.mode === o ? 'selected' : ''}>${o}</option>`).join('')}</select>`;
  } else if (ex.log === 'reps' || ex.log === 'time') {
    const sets = (r.sets || []);
    h += `<div class="row wrap" style="margin-top:8px">${Array.from({ length: rx.sets }, (_, i) => `<button class="btn sm ${sets[i] && sets[i].done ? 'ok' : ''}" data-act="setDone" data-ex="${id}" data-date="${date}" data-i="${i}" data-rest="${rx.rest}">${sets[i] && sets[i].done ? IC.check : ''} Set ${i + 1}</button>`).join('')}</div>`;
  } else if (ex.log === 'game') {
    h += `<button class="btn primary block" style="margin-top:8px" data-act="gameForm" data-date="${date}">${IC.ball} Log game</button>`;
  }
  if (['strength', 'cardio', 'intervals', 'reps', 'time'].includes(ex.log) && !['cooldown_walk', 'walk_easy', 'game_warmup', 'bike_warmup'].includes(id) && !['mobility', 'rehab', 'rehab-add'].includes(ex.cat)) h += feelChips(date, id, r.feel);
  // status
  if (ex.log !== 'game') {
    if (ui.skipFor === id) {
      h += `<div class="card flat" id="skipBox" style="margin-top:10px"><h4>Skip — why?</h4><select name="reason">${['Elbow symptoms', 'Other pain', 'Fatigue / poor recovery', 'Readiness yellow/red', 'Short on time', 'Equipment unavailable', 'Other'].map(o => `<option>${o}</option>`).join('')}</select><input type="text" name="detail" placeholder="Details (optional)" style="margin-top:8px"><div class="row" style="margin-top:8px"><button class="btn primary grow" data-act="skipSave" data-ex="${id}" data-date="${date}">Save skip</button><button class="btn" data-act="skipCancel">Cancel</button></div></div>`;
    } else if (r.status) {
      h += `<div class="row" style="margin-top:12px"><span class="chip ${r.status === 'done' ? 'green' : ''}">${r.status === 'done' ? 'Completed' : 'Skipped' + (r.reason ? ': ' + esc(r.reason) : '')}</span><button class="btn sm" data-act="exStatus" data-s="" data-ex="${id}" data-date="${date}">Undo</button></div>`;
    } else {
      h += `<div class="row" style="margin-top:12px"><button class="btn primary grow" data-act="exStatus" data-s="done" data-ex="${id}" data-date="${date}">${IC.check} Mark done</button><button class="btn" data-act="skipOpen" data-ex="${id}">Skip</button></div>`;
    }
  }
  h += `<label class="f">Exercise notes</label><textarea data-chg="exField" data-k="note" data-ex="${id}" data-date="${date}" placeholder="Felt easy, elbow fine, increase next time…">${esc(r.note || '')}</textarea>`;
  const idx = pl.items.findIndex(x => x.ex === id), nx = pl.items.slice(idx + 1).find(x => x.ex !== 'REHAB');
  if (nx) h += `<button class="btn block" style="margin-top:12px" data-act="exOpen" data-ex="${nx.ex}" data-date="${date}">Next: ${esc(EX.byId[nx.ex].name)} ${IC.chev}</button>`;
  else if (pl.items.some(x => x.ex === 'REHAB')) h += `<button class="btn block" style="margin-top:12px" data-act="goto" data-tab="elbow">Next: prescribed elbow rehab ${IC.chev}</button>`;
  if (!ui.editRx && pl.type !== 'game') h += `<button class="btn block ghost" style="margin-top:10px" data-act="rxEdit">${IC.edit} Edit sets / reps / rest / load</button>`;
  return h;
}
function lastSets(id, before) {
  const ds = Object.keys(S.workouts).filter(d => d < before && S.workouts[d].ex[id] && (S.workouts[d].ex[id].sets || []).some(s => s.w != null || s.r != null)).sort();
  return ds.length ? S.workouts[ds[ds.length - 1]].ex[id].sets : [];
}
function strengthHistory(id) {
  return Object.keys(S.workouts).sort().map(d => ({ d, sets: ((S.workouts[d].ex[id] || {}).sets || []).filter(s => num(s.w) != null && num(s.r) != null) })).filter(x => x.sets.length);
}
function historySection(id) {
  const hs = strengthHistory(id);
  if (!hs.length) return `<div class="divider"></div><h4>History</h4><p class="small muted">Log weight and reps to see your history and personal bests here.</p>`;
  let best = null, bestE = null;
  hs.forEach(x => x.sets.forEach(s => {
    const w = num(s.w), rr = num(s.r);
    if (!best || w > best.w || (w === best.w && rr > best.r)) best = { w, r: rr, d: x.d };
    const e = w * (1 + rr / 30); if (rr <= 12 && (!bestE || e > bestE.e)) bestE = { e, d: x.d };
  }));
  let h = `<div class="divider"></div><h4>History & personal bests</h4><div class="grid2" style="margin:8px 0"><div class="stat"><div class="k">Heaviest set</div><div class="v">${best.w}<small> lb × ${best.r}</small></div><div class="d">${fmtD(best.d)}</div></div><div class="stat"><div class="k">Est. 1-rep max*</div><div class="v">${bestE ? Math.round(bestE.e) : NIL}<small> lb</small></div><div class="d">*rough estimate, not a target</div></div></div>`;
  h += lineChart({ series: [{ name: 'Top set (lb)', color: 'var(--acc)', pts: hs.map(x => ({ x: x.d, y: Math.max(...x.sets.map(s => num(s.w))) })) }], h: 130, alt: 'Top set weight over time' });
  h += `<div class="hist">${hs.slice(-6).reverse().map(x => `<div class="h"><span>${fmtD(x.d)}</span><span>${x.sets.map(s => `${s.w}×${s.r}`).join(', ')}</span></div>`).join('')}</div>`;
  return h;
}
const setsArr = (d, id, i) => { const r = exRec(d, id, true); r.sets = r.sets || []; while (r.sets.length <= i) r.sets.push({}); return r.sets; };
CHG.setW = el => { setsArr(el.dataset.date, el.dataset.ex, +el.dataset.i)[+el.dataset.i].w = num(el.value); save(); };
CHG.setR = el => { setsArr(el.dataset.date, el.dataset.ex, +el.dataset.i)[+el.dataset.i].r = num(el.value); save(); };
ACT.setDone = el => {
  const d = el.dataset.date, id = el.dataset.ex, i = +el.dataset.i, sets = setsArr(d, id, i), s = sets[i];
  // capture typed values from inputs (in case change event didn't fire yet)
  const row = el.closest('.setrow');
  if (row) { const ins = $$('input', row); if (ins[0] && ins[0].value !== '') s.w = num(ins[0].value); if (ins[1] && ins[1].value !== '') s.r = num(ins[1].value); }
  s.done = !s.done;
  if (s.done && isPB(d, id, i)) { s.pb = true; ui.pbFlash = `${id}.${i}`; setTimeout(() => { ui.pbFlash = null; }, 0); toast(`Personal best · ${num(s.w)} lb`); } else delete s.pb;
  if (s.done) {
    const pl = planFor(d), it = pl.items.find(x => x.ex === id), rx = rxOf(d, it, pl);
    if (sets.filter(x => x.done).length >= rx.sets) { exRec(d, id).status = 'done'; COACH.onDone(d, id); autoComplete(d); }
    else if (Number(el.dataset.rest)) TIMER.start(Number(el.dataset.rest), 'Rest · ' + EX.byId[id].name);
  }
  commit();
};
ACT.addSet = el => { const r = exRec(el.dataset.date, el.dataset.ex, true); r.sets = r.sets || []; const pl = planFor(el.dataset.date), it = pl.items.find(x => x.ex === el.dataset.ex); while (r.sets.length < rxOf(el.dataset.date, it, pl).sets) r.sets.push({}); r.sets.push({}); commit(); };
CHG.exField = el => { const r = exRec(el.dataset.date, el.dataset.ex, true); const k = el.dataset.k; r[k] = ['amount', 'rpe'].includes(k) ? num(el.value) : el.value; save(); };
ACT.exStatus = el => { const d = el.dataset.date, id = el.dataset.ex, r = exRec(d, id, true); if (el.dataset.s) r.status = el.dataset.s; else { delete r.status; delete r.reason; } if (r.status === 'done') { COACH.onDone(d, id); autoComplete(d); } else COACH.clearEval(d, id); commit(); };
ACT.skipOpen = el => { ui.skipFor = el.dataset.ex; refreshSheet(); };
ACT.skipCancel = () => { ui.skipFor = null; refreshSheet(); };
ACT.skipSave = el => { const box = $('#skipBox'); const r = exRec(el.dataset.date, el.dataset.ex, true); const det = fval(box, 'detail'); r.status = 'skipped'; r.reason = fval(box, 'reason') + (det ? ' — ' + det : ''); ui.skipFor = null; commit(); };
ACT.rxEdit = () => { ui.editRx = !ui.editRx; refreshSheet(false); };
ACT.rxSave = el => {
  const box = $('#rxEdit'), d = el.dataset.date, pl = planFor(d), it = pl.items.find(x => x.ex === el.dataset.ex), key = `p${pl.phase}.${pl.day}.${it.ex}`;
  const sets = clamp(parseInt(fval(box, 'sets')) || it.sets, 1, 10), rest = Math.max(0, parseInt(fval(box, 'rest')) || 0);
  S.customRx[key] = { sets, rest, reps: fval(box, 'reps') || it.reps, load: fval(box, 'load') };
  ui.editRx = false; commit(); toast('Prescription updated');
};
ACT.rxReset = el => { const d = el.dataset.date, pl = planFor(d); delete S.customRx[`p${pl.phase}.${pl.day}.${el.dataset.ex}`]; ui.editRx = false; commit(); toast('Reset to program default'); };

/* ---------- library ---------- */
function vLibrary() {
  const cats = ['all', 'lower', 'plyo', 'agility', 'cardio', 'upper', 'core', 'mobility', 'game', 'skill', 'rehab', 'rehab-add'];
  const lab = { all: 'All', lower: 'Lower', plyo: 'Jumps', agility: 'Agility', cardio: 'Cardio', upper: 'Upper', core: 'Core', mobility: 'Mobility', game: 'Game', skill: 'Skills', rehab: 'Elbow Rx', 'rehab-add': 'Elbow extra' };
  let h = `<div class="seg scroll" style="margin-bottom:12px">${cats.map(c => `<button class="${ui.libCat === c ? 'on' : ''}" data-act="libCat" data-c="${c}">${lab[c]}</button>`).join('')}</div>`;
  const items = EX.list.filter(e => ui.libCat === 'all' || e.cat === ui.libCat);
  h += `<div class="list">${items.map(e => `<div class="li tap" data-act="exOpen" data-ex="${e.id}"><div class="thumb">${thumb(e)}</div><div class="grow"><div class="t">${e.name}</div><div class="s">${EX.CAT_LABEL[e.cat]}</div></div><span class="chev">${IC.chev}</span></div>`).join('')}</div>`;
  return h;
}
ACT.libCat = el => { ui.libCat = el.dataset.c; render(true, 'fade'); };

/* ---------- 8-week program & progression ---------- */
function vProgram() {
  const wk = S.program.week, ph = curPhase();
  let h = `<div class="card lit"><div class="row between"><div><div class="muted small" style="font-weight:650">CURRENT PROGRAM WEEK</div><div class="big">Week ${wk}</div><div class="acc" style="font-weight:700">${PROGRAM.PHASES[ph].name}</div></div>${ring(Math.min(wk, 8) / 8, wk <= 8 ? `${wk}/8` : '8+')}</div>
    <p class="small muted" style="margin-top:8px">The program does <b>not</b> advance automatically. Each week, the progression check looks at completion, soreness, technique, pain and recovery — then you decide.</p>
    <button class="btn primary block" data-act="progCheck">Weekly progression check</button>
    <label class="check" style="margin-top:8px"><input type="checkbox" data-chg="deload" ${S.program.deload ? 'checked' : ''}> Make this a lighter (deload) week</label></div>`;
  if (wk >= 9) { const cyc = ((wk - 9) % 4) + 1; h += notice('info', `Continuation cycle week ${cyc}/4. ${cyc === 4 ? '<b>Suggested lighter week</b> — consider ticking “deload” and re-testing verticals.' : 'Build week: small increases only when reps feel smooth with 2–3 in reserve.'}`); }
  [1, 2, 3, 4, 5].forEach(p => {
    const P = PROGRAM.PHASES[p];
    h += `<div class="card ${p === ph ? '' : 'flat'}" style="${p === ph ? 'box-shadow:inset 0 0 0 1.5px var(--acc)' : ''}"><div class="row between"><div><div class="muted small" style="font-weight:650">${P.weeks}</div><h3>${P.name}</h3></div>${p === ph ? '<span class="chip acc">Current</span>' : p < ph ? '<span class="chip green">Done</span>' : ''}</div><ul class="bul small">${P.focus.map(f => `<li>${f}</li>`).join('')}</ul>
    <details class="more"><summary>See weekly sessions</summary>${PROGRAM.DAYS.map(dk => { const t = PROGRAM.T[dk], its = t.items(p); return `<div style="margin-top:8px"><b class="small">${PROGRAM.DAY_NAMES[dk]} — ${t.title}</b><div class="small muted">${its.map(i => i.ex === 'REHAB' ? 'Prescribed elbow rehab' : `${EX.byId[i.ex].name}${i.sets > 1 ? ` ${i.sets}×${i.reps}` : ` (${i.reps})`}`).join(' · ')}</div></div>`; }).join('')}</details></div>`;
  });
  if (S.program.history.length) h += secTitle('Progression history') + `<div class="list">${[...S.program.history].reverse().map(x => `<div class="li"><div class="grow"><div class="t">${x.label}</div><div class="s">${fmtD(x.date)} · week ${x.from} → ${x.to}${x.flags ? ` · ${x.flags} concern(s) flagged` : ''}</div></div></div>`).join('')}</div>`;
  return h;
}
CHG.deload = el => { S.program.deload = el.checked; commit(); };
const PQ = [
  ['consistency', 'I completed most planned sessions this week (about 4 of 5 training days, plus the game).'],
  ['soreness', 'Muscle soreness was manageable — mostly 3/10 or less within 48 h of sessions.'],
  ['technique', 'Technique felt solid: controlled lifts and quiet, stable landings.'],
  ['elbow', 'Right elbow symptoms were stable or improving, and prescribed exercises stayed below 4/10.'],
  ['recovery', 'Sleep and energy were generally OK (readiness mostly green).'],
  ['pain', 'No new or worsening joint pain (knees, Achilles, shins, back).']
];
ACT.progCheck = () => { ui.pq = {}; openSheet('Weekly progression check', progCheckHTML); };
function progCheckHTML() {
  const mon = mondayOf(today()), lastMon = addDays(mon, -7);
  const refMon = dayIdx(today()) >= 5 ? mon : lastMon; // weekend → this week; else last full week
  const ws = weekStats(refMon);
  const rds = Object.keys(S.readiness).filter(d => d >= refMon && d <= addDays(refMon, 6)).map(d => S.readiness[d]);
  const sore = avg(rds.map(r => r.soreness)), counts = { green: 0, yellow: 0, red: 0 }; rds.forEach(r => counts[r.override ? r.override.level : r.result]++);
  let h = `<p class="small muted">Week reviewed: ${fmtD(refMon)} – ${fmtD(addDays(refMon, 6))}. You are on program week <b>${S.program.week}</b>.</p>
    <div class="grid3" style="margin:10px 0"><div class="stat"><div class="k">Sessions</div><div class="v">${ws.done}/${ws.planned}</div></div><div class="stat"><div class="k">Avg soreness</div><div class="v">${sore == null ? NIL : r1(sore)}</div></div><div class="stat"><div class="k">Readiness</div><div class="v" style="font-size:14px"><span style="color:var(--green)">${counts.green}G</span> <span style="color:var(--yellow)">${counts.yellow}Y</span> <span style="color:var(--red)">${counts.red}R</span></div></div></div>`;
  if (rds.length < 3) h += notice('info', 'Fewer than 3 readiness check-ins this week — answers below matter more than the numbers.');
  h += PQ.map(([k, q]) => `<div style="padding:10px 0;border-top:1px solid var(--border)"><div class="small" style="margin-bottom:6px">${q}</div>${toggleGroupPQ(k)}</div>`).join('');
  const ans = ui.pq || {}, answered = PQ.every(([k]) => ans[k]);
  if (answered) {
    const no = PQ.filter(([k]) => ans[k] === 'no').map(([k]) => k);
    const serious = no.includes('elbow') || no.includes('pain');
    let rec, recKey;
    if (!no.length) { rec = S.program.week >= 8 ? `Progress to week ${S.program.week + 1} (continuation cycle).` : `Progress to week ${S.program.week + 1}.`; recKey = 'advance'; }
    else if (no.length === 1 && !serious) { rec = `Repeat week ${S.program.week} — consolidate before progressing.`; recKey = 'repeat'; }
    else { rec = `Hold back: repeat week ${S.program.week} as a lighter week (or step back a week).${serious ? ' Pain-related answers: if symptoms persist or worsen, get them assessed by a healthcare professional.' : ''}`; recKey = 'deload'; }
    h += `<div class="card flat" style="margin-top:12px"><div class="muted small" style="font-weight:700">SUGGESTION</div><p style="font-weight:650">${rec}</p><p class="small muted">You decide — the suggestion is based only on your answers.</p>
      <div class="stack">${[['advance', `Advance to week ${S.program.week + 1}`], ['repeat', `Repeat week ${S.program.week}`], ['deload', `Repeat week ${S.program.week} as a lighter week`], ['back', `Step back to week ${Math.max(1, S.program.week - 1)}`]].filter(([k]) => k !== 'back' || S.program.week > 1).map(([k, l]) => `<button class="btn block ${k === recKey ? 'primary' : ''}" data-act="progApply" data-k="${k}" data-flags="${no.length}">${l}${k === recKey ? ' (suggested)' : ''}</button>`).join('')}</div></div>`;
  }
  return h;
}
function toggleGroupPQ(k) { const v = (ui.pq || {})[k]; return `<div class="toggle">${[['yes', 'Yes'], ['no', 'No']].map(([x, l]) => `<button type="button" class="${v === x ? 'on' : ''}" data-act="pq" data-k="${k}" data-v="${x}">${l}</button>`).join('')}</div>`; }
ACT.pq = el => { ui.pq[el.dataset.k] = el.dataset.v; refreshSheet(); };
ACT.progApply = el => {
  const k = el.dataset.k, from = S.program.week;
  const to = k === 'advance' ? from + 1 : k === 'back' ? Math.max(1, from - 1) : from;
  const label = { advance: 'Advanced', repeat: 'Repeated week', deload: 'Lighter week', back: 'Stepped back' }[k];
  S.program.week = to; S.program.deload = k === 'deload';
  S.program.history.push({ date: today(), from, to, decision: k, label, flags: Number(el.dataset.flags), answers: Object.assign({}, ui.pq) });
  closeSheet(); commit(); toast(`${label}: now on week ${to}`);
};

/* ---------- game log ---------- */
ACT.gameForm = el => {
  // one game per day: opening the form for a day that already has a game edits that game
  const g = el.dataset.id ? S.games.find(x => x.id === el.dataset.id) : S.games.find(x => x.date === (el.dataset.date || today()));
  const d = g ? g.date : (el.dataset.date || today());
  const v = g || { date: d, duration: '', energy: null, rpe: null, points: '', heavy: null, first: null, second: null, painAny: false, pain: '', notes: '', rebounds: '', assists: '' };
  openSheet(g ? 'Edit game' : 'Log game', () => `<div id="gForm">
    <label class="f">Date</label><input type="date" name="date" value="${v.date}">
    <div class="grid2"><div><label class="f">Game duration (min)</label><input type="number" inputmode="numeric" name="duration" value="${v.duration ?? ''}"></div><div><label class="f">Points</label><input type="number" inputmode="numeric" name="points" value="${v.points ?? ''}"></div></div>
    <label class="f">Overall energy (1–5)</label>${toggleGroup('energy', [1, 2, 3, 4, 5], v.energy)}
    <label class="f">Perceived exertion (RPE 1–10)</label>${toggleGroup('rpe', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], v.rpe)}
    <label class="f">Did your legs feel heavy?</label>${toggleGroup('heavy', [['no', 'No'], ['some', 'A bit'], ['yes', 'Yes, very']], v.heavy)}
    <label class="f">Conditioning — first half (1 = gassed, 5 = great)</label>${toggleGroup('first', [1, 2, 3, 4, 5], v.first)}
    <label class="f">Conditioning — second half</label>${toggleGroup('second', [1, 2, 3, 4, 5], v.second)}
    <label class="f">Tap anything you used <span class="muted" style="font-weight:400">· optional</span></label><div class="row wrap" id="gUsed">${GAME_USED.map(([k, l]) => `<button type="button" class="chip pick ${v.used && v.used[k] ? 'on' : ''}" data-act="pickToggle" data-k="${k}">${l}</button>`).join('')}</div>
    <label class="check" style="margin-top:8px"><input type="checkbox" name="painAny" ${v.painAny ? 'checked' : ''}> Any pain or injury?</label>
    <input type="text" name="pain" value="${esc(v.pain)}" placeholder="Where / what happened (optional)">
    <details class="more"><summary>Optional stats</summary><div class="grid2"><div><label class="f">Rebounds</label><input type="number" inputmode="numeric" name="rebounds" value="${v.rebounds ?? ''}"></div><div><label class="f">Assists</label><input type="number" inputmode="numeric" name="assists" value="${v.assists ?? ''}"></div></div></details>
    <label class="f">Notes</label><textarea name="notes" placeholder="What went well? When did you fade?">${esc(v.notes)}</textarea>
    <div class="row" style="margin-top:12px"><button class="btn primary grow" data-act="gameSave" data-id="${g ? g.id : ''}">Save game</button>${g ? `<button class="btn danger" data-act="gameDel" data-id="${g.id}">${IC.trash}</button>` : ''}</div></div>`);
};
ACT.gameSave = el => {
  const f = $('#gForm');
  const g = { id: el.dataset.id || uid(), date: fval(f, 'date') || today(), duration: num(fval(f, 'duration')), points: num(fval(f, 'points')), energy: num(fval(f, 'energy')), rpe: num(fval(f, 'rpe')), heavy: fval(f, 'heavy') || null, first: num(fval(f, 'first')), second: num(fval(f, 'second')), painAny: fval(f, 'painAny'), pain: fval(f, 'pain'), notes: fval(f, 'notes'), rebounds: num(fval(f, 'rebounds')), assists: num(fval(f, 'assists')), used: Object.fromEntries($$('#gUsed .pick', f).map(b => [b.dataset.k, b.classList.contains('on')])) };
  if (!g.energy || !g.rpe) return toast('Choose energy and RPE');
  const fresh = planFor(g.date).type === 'game' && !sessionDone(g.date); // first game logged for this game day
  const i = S.games.findIndex(x => x.id === g.id), was = i >= 0 ? S.games[i].date : null;
  if (i >= 0) S.games[i] = g; else S.games.push(g);
  if (was && was !== g.date) gameUnmark(was);
  if (planFor(g.date).type === 'game') { exRec(g.date, 'game', true).status = 'done'; W(g.date, true).completed = true; } // only game day counts the game as the session
  closeSheet(); commit(); if (fresh) celebrate(g.date, 380); else toast('Game saved');
  if (g.painAny) setTimeout(() => toast('Pain noted — if it persists or worsens, get it assessed.'), 2600);
};
ACT.gameDel = async el => { if (!await ask('Delete this game log?')) return; const g = S.games.find(x => x.id === el.dataset.id); S.games = S.games.filter(x => x.id !== el.dataset.id); if (g) gameUnmark(g.date); closeSheet(); commit(); };
/* a game was deleted or moved off this day: the day is no longer "done" because of it */
function gameUnmark(d) {
  if (S.games.some(x => x.date === d) || planFor(d).type !== 'game') return;
  const r = exRec(d, 'game'); if (r) delete r.status;
  const w = W(d); if (w) { w.completed = false; w.completedAt = null; }
}
