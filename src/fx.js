/* HoopLab — visual moments: day colours, court art, the session-complete screen, medals and personal-best flashes.
   Nothing here changes what is saved, apart from marking a set as a personal best. */

/* each day has a colour: work (orange), game (red), recovery (indigo) */
const toneOf = pl => 'tone-' + ((pl && pl.tone) || 'work');
/* half court, seen from above, drawn faintly behind a card */
const courtArt = (cls = '') => `<svg class="court-art ${cls}" viewBox="0 0 200 190" aria-hidden="true"><path d="M12 0v52A94.7 94.7 0 0 0 188 52V0"/><path d="M76 0v76h48V0"/><circle cx="100" cy="76" r="24"/><path d="M84 17a16 16 0 0 0 32 0"/><path d="M86 10h28"/><circle cx="100" cy="16.5" r="5"/><path d="M0 188h200M76 188a24 24 0 0 1 48 0"/></svg>`;

/* ---------- personal bests ---------- */
function prevBest(id, before) {
  let b = null;
  for (const d in S.workouts) {
    if (d >= before) continue;
    ((S.workouts[d].ex[id] || {}).sets || []).forEach(s => { const w = num(s.w); if (w != null && num(s.r) != null && (b == null || w > b)) b = w; });
  }
  return b;
}
/* a set is a personal best when it is heavier than anything logged on an earlier day (and than the other sets today) */
function isPB(d, id, i) {
  const sets = ((S.workouts[d] || { ex: {} }).ex[id] || {}).sets || [], s = sets[i] || {}, w = num(s.w), pb = prevBest(id, d);
  if (w == null || w <= 0 || num(s.r) == null || pb == null || w <= pb) return false;
  return !sets.some((x, j) => j !== i && x.done && num(x.w) != null && num(x.w) >= w);
}
function sessionPBs(d) {
  const w = S.workouts[d]; if (!w) return [];
  return Object.keys(w.ex).map(id => ({ id, w: Math.max(0, ...(w.ex[id].sets || []).filter(s => s.pb && s.done).map(s => num(s.w) || 0)) })).filter(x => x.w > 0 && EX.byId[x.id]);
}

/* ---------- session-complete screen ---------- */
let CELE_T = null;
function celebrate(d, delay = 420) { if (SHEET) closeSheet(); clearTimeout(CELE_T); CELE_T = setTimeout(() => showCele(d), delay); }
function showCele(d) {
  if ($('#cele')) return;
  const pl = planFor(d), w = S.workouts[d] || { ex: {} }, p = dayProgress(d), mon = mondayOf(d), ws = weekStats(mon), still = lessMotion();
  const game = pl.type === 'game' ? S.games.find(g => g.date === d) : null, pbs = sessionPBs(d);
  let tiles = [];
  if (game) {
    if (game.points != null) tiles.push(['Points', game.points, '']);
    if (game.energy != null) tiles.push(['Energy', game.energy, '/5']);
    if (game.rpe != null) tiles.push(['Effort', game.rpe, '/10']);
  } else {
    let sets = 0, mins = 0;
    Object.keys(w.ex).forEach(id => { const r = w.ex[id], ex = EX.byId[id]; sets += (r.sets || []).filter(s => s.done).length; if (ex && ex.log === 'cardio' && num(r.amount) != null) mins += num(r.amount); });
    tiles.push(['Exercises', p.done, '']);
    if (pbs.length) tiles.push([pbs.length === 1 ? 'Personal best' : 'Personal bests', pbs.length, '']);
    if (sets) tiles.push(['Sets', sets, '']);
    if (mins) tiles.push(['Minutes', Math.round(mins), '']);
  }
  tiles = tiles.slice(0, 3);
  const R = 62, C = (2 * Math.PI * R).toFixed(1);
  const strip = Array.from({ length: 7 }, (_, k) => {
    const dd = addDays(mon, k), q = planFor(dd), rest = q.type === 'rest', done = !rest && sessionDone(dd);
    return `<span class="wd ${toneOf(q)}${done ? ' done' : ''}${rest ? ' rest' : ''}${dd === d ? ' now fill' : ''}"><span class="l">${'MTWTFSS'[k]}</span><span class="c">${done ? IC.check : IC[q.icon] || ''}</span></span>`;
  }).join('');
  const left = ws.planned - ws.done;
  const el = document.createElement('div');
  el.id = 'cele'; el.className = `cele ${toneOf(pl)}${still ? ' still' : ''}`;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Session complete');
  el.innerHTML = `<div class="cele-bg">${courtArt('cele-court')}</div><div class="cele-in">
    <div class="cele-ring"><svg viewBox="0 0 150 150"><circle class="glow" cx="75" cy="75" r="50"/><circle class="track" cx="75" cy="75" r="${R}"/><circle class="prog" cx="75" cy="75" r="${R}" stroke-dasharray="${C} ${C}" style="--c:${C}" transform="rotate(-90 75 75)"/><path class="tick" d="M51 77l16 16 33-35"/></svg>${Array.from({ length: 12 }, (_, i) => `<i style="--a:${i * 30}deg;--d:${(i % 3) * 50}ms"></i>`).join('')}</div>
    <div class="eyebrow acc">${fmtD(d, { weekday: 'long' })}${pl.type === 'train' ? ` · Week ${w.week || S.program.week}` : ''}</div>
    <h2>${game ? 'Game logged' : 'Session complete'}</h2>
    <div class="cele-sub">${pl.title}</div>
    ${tiles.length ? `<div class="cele-stats n${tiles.length}">${tiles.map(([k, n, suf]) => `<div><b data-n="${n}">${still ? n : 0}</b>${suf ? `<small>${suf}</small>` : ''}<span>${k}</span></div>`).join('')}</div>` : ''}
    ${pbs.length ? `<div class="cele-pb">${IC.medal}<span>${pbs.slice(0, 2).map(x => `${esc(EX.byId[x.id].name)} · ${x.w} lb`).join('<br>')}</span></div>` : ''}
    <div class="wkstrip cele-wk" aria-hidden="true">${strip}</div>
    <div class="cele-week">${left <= 0 ? 'Every session done this week' : `${ws.done} of ${ws.planned} sessions done this week`}</div>
    <button class="btn primary block" data-act="celeClose">Done</button></div>`;
  document.body.appendChild(el); document.body.classList.add('cele-open');
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
  if (!still) {
    const t0 = performance.now() + 750, dur = 900, bs = [...el.querySelectorAll('b[data-n]')];
    const step = now => {
      if (!el.isConnected) return;
      const x = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - x, 3);
      bs.forEach(b => { b.textContent = Math.round(Number(b.dataset.n) * e); });
      if (x < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const btn = el.querySelector('button'); if (btn) setTimeout(() => { try { btn.focus({ preventScroll: true }); } catch (e) { } }, 60);
}
ACT.celeClose = () => { const el = $('#cele'); if (!el) return; el.classList.remove('on'); document.body.classList.remove('cele-open'); setTimeout(() => el.remove(), 320); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#cele')) ACT.celeClose(); });

/* ---------- dunk milestone medals ---------- */
const MEDAL_TIER = ['bronze', 'bronze', 'silver', 'silver', 'gold', 'gold', 'gold', 'legend'];
const MEDAL_SHORT = { standing: 'Standing vert', approach: 'Approach vert', touch: 'Touch rim', touch_consistent: 'Touch 3 of 5', grab: 'Grab rim', tennis: 'Tennis ball', mini: 'Mini ball', regulation: 'Dunk' };
const MEDAL_RIM = '<path d="M20 41h24"/><path class="thin" d="M22.5 41l3 8h13l3-8"/>';
const MEDAL_GLYPH = {
  standing: '<path d="M32 48V25M23 33l9-9 9 9"/>',
  approach: '<path d="M22 36l10-10 10 10M22 47l10-10 10 10"/>',
  touch: MEDAL_RIM + '<circle class="fill" cx="32" cy="31" r="3.4"/>',
  touch_consistent: MEDAL_RIM + '<circle class="fill" cx="22.5" cy="31" r="2.8"/><circle class="fill" cx="32" cy="27.5" r="2.8"/><circle class="fill" cx="41.5" cy="31" r="2.8"/>',
  grab: MEDAL_RIM + '<path d="M26 41v-7a6 6 0 0 1 12 0v7"/>',
  tennis: '<circle cx="32" cy="36" r="8.5"/><path class="thin" d="M25.6 30.6q6 5.4 0 10.8M38.4 30.6q-6 5.4 0 10.8"/>',
  mini: '<circle cx="32" cy="36" r="10.5"/><path class="thin" d="M21.5 36h21M32 25.5v21M24.6 28.6q5.6 7.4 0 14.8M39.4 28.6q-5.6 7.4 0 14.8"/>',
  regulation: '<path class="fill" d="M24.5 18.5l2-6.5 5.5 4.5 5.5-4.5 2 6.5z"/><circle cx="32" cy="38" r="11.5"/><path class="thin" d="M20.5 38h23M32 26.5v23M24 29.8q6.2 8.2 0 16.4M40 29.8q-6.2 8.2 0 16.4"/>'
};
function medalSVG(k, done) {
  const i = Math.max(0, MILESTONES.findIndex(m => m[0] === k));
  return `<svg class="medal-svg ${done ? MEDAL_TIER[i] : 'locked'}" viewBox="0 0 64 72" aria-hidden="true"><path class="base" d="M32 4L58 19v32L32 68 6 51V19z"/><path class="hi" d="M32 4L58 19 32 36 6 19z"/><path class="lo" d="M6 51l26-15 26 15-26 17z"/><path class="edge" d="M32 9.5L53.5 21.8v27L32 62.5 10.5 48.8v-27z"/><g class="glyph">${MEDAL_GLYPH[k] || ''}</g></svg>`;
}
function medalGrid() {
  return `<div class="medals">${MILESTONES.map(([k, t, , elbow]) => {
    const m = S.milestones[k] || {};
    return `<button class="medal${m.done ? ' done' : ''}${ui.medalPop === k ? ' pop' : ''}" data-act="msOpen" data-k="${k}" aria-label="${esc(t)}: ${m.done ? 'earned' : 'not earned yet'}">${medalSVG(k, m.done)}${elbow && !m.done ? `<span class="mlock">${IC.lock}</span>` : ''}<span class="mt">${MEDAL_SHORT[k] || t}</span></button>`;
  }).join('')}</div>`;
}
ACT.msOpen = el => {
  const k = el.dataset.k, def = MILESTONES.find(x => x[0] === k);
  openSheet('Milestone', () => {
    const m = S.milestones[k] || {};
    return `<div class="medal-big${m.done ? ' done' : ''}">${medalSVG(k, m.done)}</div><h3 style="text-align:center;margin-top:6px">${def[1]}</h3><p class="muted" style="text-align:center;margin:6px 0 14px">${def[2]}</p>
      ${def[3] ? notice('warn', 'This step involves gripping. It waits for elbow clearance from your physiotherapist.') : ''}
      ${m.done ? `<label class="f">Earned on</label><input type="date" value="${m.date || ''}" max="${today()}" data-chg="msDate" data-k="${k}">
        <button class="btn block" style="margin-top:14px" data-act="msToggle" data-k="${k}">Remove this medal</button>`
      : `<button class="btn primary block" style="margin-top:6px" data-act="msToggle" data-k="${k}">${IC.check} I did this</button>`}`;
  });
};
