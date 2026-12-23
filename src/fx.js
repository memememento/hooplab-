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
const MEDAL_TIER = ['bronze', 'bronze', 'silver', 'silver', 'gold', 'gold', 'gold', 'elite'];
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

/* ---------- opening screen ----------
   The mark is plain HTML + CSS in the page, so it shows before any of this runs and fades by itself.
   Here we only hold the first screen's entrance animations until the mark starts to clear, then tidy up. */
(() => {
  const s = document.getElementById('splash'); if (!s) return;
  if (lessMotion()) { s.remove(); return; }
  document.body.classList.add('splashing');
  const go = () => document.body.classList.remove('splashing');
  setTimeout(go, 800);
  s.addEventListener('animationend', e => { if (e.target === s) { go(); s.remove(); } });
})();

/* ---------- Dunk Lab: the rim, to scale ----------
   Side view with one scale for everything (2.5 units per inch): the floor, the rim at 120 in, your standing reach,
   your highest measured touch, and the estimated dunk line (rim + your chosen clearance). */
/* earlier jump tests of the same kind as the headline touch (run-up if there is one), oldest first, without the current one */
function rimPast(c) {
  if (c.reach == null) return [];
  const k = c.aTouch != null ? 'approach' : 'standing';
  return sortedJumps().filter(j => j[k] != null && Number.isFinite(j[k])).slice(0, -1).map(j => ({ date: j.date, val: j[k], v: c.reach + j[k], kind: k }));
}
ACT.rimPast = el => toast(`${el.dataset.d ? fmtD(el.dataset.d) : 'Latest'}: touch ${el.dataset.v}″ (${el.dataset.val} in ${el.dataset.k === 'approach' ? 'with run-up' : 'standing'})`);
function rimGraphic(c, clr) {
  const W = 340, H = 366, FLOOR = 350, PX = 2.5, TOPV = 136, y = v => FLOOR - Math.min(v, TOPV) * PX, f = n => Math.round(n * 10) / 10;
  const known = c.reach != null, reach = known ? clamp(c.reach, 48, 118) : 96;
  const touch = c.aTouch != null ? c.aTouch : c.sTouch;            // highest measured touch (run-up if there is one)
  const best = known ? Math.max(reach, touch ?? 0, c.sTouch ?? 0) : null;
  const dunk = RIM + (num(clr) != null ? clamp(num(clr), 0, 20) : 6);
  // figures share one scale, set so the standing figure's fingertips sit exactly on the reach line
  const STANDP = { hip: [0, 0], torso: 180, legN: [0, 0, 90], legF: [1, 1, 90], armN: [176, 178], armF: [-5, -3] };
  const JUMPP = { hip: [0, 0], torso: 178, legN: [6, -4, 28], legF: [-6, -12, 28], armN: [168, 174], armF: [-22, -34] };
  const ext = p => { const J = FIG.solve(p); return { top: J.handN[1] - 3.6, bot: Math.max(J.ankleN[1], J.toeN[1], J.ankleF[1], J.toeF[1]) + 2.5 }; };
  const es = ext(STANDP), ej = ext(JUMPP), k = reach * PX / (es.bot - es.top);
  const place = (p, e, cx, handY) => `<g transform="translate(${f(cx)},${f(handY - e.top * k)}) scale(${f(k * 100) / 100})">${FIG.draw(p)}</g>`;
  const jumping = known && touch != null && touch > reach + 0.5;
  const jumpingPast = () => (jumping ? rimPast(c).slice(-8) : []);
  let s = `<svg class="fig rimfig" viewBox="0 0 ${W} ${H}" role="img" aria-label="Side view to scale: rim at 120 inches${known ? `, standing reach ${r1(c.reach)} inches` : ''}${touch != null ? `, highest touch ${r1(touch)} inches` : ''}">`;
  // gap bands
  const X0 = 104, X1 = 262;
  if (known) {
    if (best < RIM) s += `<rect class="gap" x="${X0}" y="${f(y(RIM))}" width="${X1 - X0}" height="${f(y(best) - y(RIM))}"/>`;
    else if (best > RIM) s += `<rect class="over" x="${X0}" y="${f(y(best))}" width="${X1 - X0}" height="${f(y(RIM) - y(best))}"/>`;
    if (best < dunk) s += `<rect class="gap2" x="${X0}" y="${f(y(dunk))}" width="${X1 - X0}" height="${f(y(Math.max(best, RIM)) - y(dunk))}"/>`;
  }
  // earlier jump tests: one faint line each, brighter the more recent
  const past = jumpingPast(), PN = past.length;
  past.forEach((o, i) => { s += `<line class="pastl" x1="${X0}" y1="${f(y(o.v))}" x2="${X1}" y2="${f(y(o.v))}" style="--o:${f(0.16 + 0.34 * (i + 1) / PN)};--i:${i}"/>`; });
  // floor, stanchion, backboard, rim and net
  const yr = y(RIM);
  s += `<line class="floor" x1="${X0 - 6}" y1="${FLOOR}" x2="${W - 4}" y2="${FLOOR}"/>`;
  s += `<path class="pole" d="M268 ${f(yr - 16)}H296Q318 ${f(yr - 16)} 318 ${f(yr + 8)}V${FLOOR}"/><path class="pole thin" d="M306 ${FLOOR}h24"/>`;
  s += `<rect class="board" x="262" y="${f(Math.max(6, yr - 36 * PX))}" width="6" height="${f(yr + 6 * PX - Math.max(6, yr - 36 * PX))}" rx="2"/>`;
  s += `<path class="netp" d="M216 ${f(yr + 2)}l5 ${f(16 * PX)}h25l5 -${f(16 * PX)}M224 ${f(yr + 2)}l3 ${f(16 * PX)}M235 ${f(yr + 2)}v${f(16 * PX)}M246 ${f(yr + 2)}l-3 ${f(16 * PX)}M218 ${f(yr + 12)}h34M220 ${f(yr + 23)}h30"/>`;
  s += `<line class="hoop" x1="214" y1="${f(yr)}" x2="262" y2="${f(yr)}"/>`;
  // labelled height lines, with the labels spread out so they never overlap
  const L = [];
  if (known) L.push({ v: reach, t: `Reach ${r1(c.reach)}″`, c: 'reach' });
  if (c.sTouch != null && c.aTouch != null) L.push({ v: c.sTouch, t: `Standing ${r1(c.sTouch)}″`, c: 'stand' });
  if (known && touch != null) L.push({ v: touch, t: `Touch ${r1(touch)}″`, c: 'touch' });
  L.push({ v: RIM, t: 'Rim 120″', c: 'rimL' });
  L.push({ v: dunk, t: `Dunk ≈ ${r1(dunk)}″`, c: 'dunk' });
  L.sort((a, b) => b.v - a.v); // top of the picture first
  const GAP = 16; L.forEach((o, i) => { o.y = y(o.v); o.ly = i ? Math.max(o.y, L[i - 1].ly + GAP) : Math.max(12, o.y); });
  for (let i = L.length - 1; i >= 0; i--) { const max = i === L.length - 1 ? FLOOR - 8 : L[i + 1].ly - GAP; if (L[i].ly > max) L[i].ly = max; }
  // a measuring tape up the left edge: a tick every foot, numbered where no label is in the way
  s += `<path class="tape" d="M${X0 - 6} ${FLOOR}V${f(y(RIM))}${Array.from({ length: 11 }, (_, i) => `M${X0 - 6} ${f(y(i * 12))}h${i % 5 === 0 ? 6 : 3.5}`).join('')}"/>`;
  [2, 4, 6, 8].forEach(ft => { const ty = y(ft * 12); if (!L.some(o => Math.abs(o.ly - ty) < 13 || Math.abs(o.y - ty) < 9)) s += `<text class="tapet" x="${X0 - 10}" y="${f(ty + 3.4)}" text-anchor="end">${ft} ft</text>`; });
  L.forEach(o => {
    if (o.c !== 'rimL') s += `<line class="ln ${o.c}" x1="${X0}" y1="${f(o.y)}" x2="${X1}" y2="${f(o.y)}"/>`;
    s += `<path class="lead ${o.c}" d="M82 ${f(o.ly)}h6L${X0 - 6} ${f(o.y)}h6"/><text class="${o.c}" x="80" y="${f(o.ly + 3.6)}" text-anchor="end">${o.t}</text>`;
  });
  // the gap, measured
  if (known && Math.abs(RIM - best) * PX >= 13) { const a = y(Math.max(best, RIM)), b = y(Math.min(best, RIM)); s += `<path class="span${best >= RIM ? ' ok' : ''}" d="M${X0 + 9} ${f(a + 2)}V${f(b - 2)}M${X0 + 5.5} ${f(a + 5.5)}l3.5 -3.5 3.5 3.5M${X0 + 5.5} ${f(b - 5.5)}l3.5 3.5 3.5 -3.5"/><text class="spant${best >= RIM ? ' ok' : ''}" x="${X0 + 16}" y="${f((a + b) / 2 + 3.6)}">${r1(Math.abs(RIM - best))}″</text>`; }
  // you: standing with one arm up, and (once a jump is measured) at the top of your jump
  s += `<g class="you${jumping ? ' dim' : ''}${known ? '' : ' unknown'}">${place(STANDP, es, 134, y(reach))}</g>`;
  if (jumping) s += `<g class="jumper" style="--lift:${f((Math.min(touch, TOPV) - reach) * PX)}px">${place(JUMPP, ej, 188, y(touch))}</g>`;
  // ...and a magnified close-up of the climb beside the hoop: every test as a dot, the rim as the line to reach
  if (PN) {
    const bx = 224, bw = 82, by = 152, bh = 150, it = by + 26, ib = by + bh - 22;
    const pts = past.concat([{ date: c.lj && c.lj.date, v: touch, val: touch - reach, kind: past[0].kind, now: true }]);
    const lo = Math.min(...pts.map(o => o.v), RIM) - 0.5, hi = Math.max(...pts.map(o => o.v), RIM) + 0.5, zy = v => ib - (v - lo) / (hi - lo) * (ib - it);
    const zx = i => bx + 12 + i * (bw - 24) / (pts.length - 1), P = pts.map((o, i) => [zx(i), zy(o.v)]);
    s += `<g class="zoom"><rect class="zbox" x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="12"/><text class="zt" x="${bx + 10}" y="${by + 16}">Your climb</text>`;
    s += `<line class="zrim" x1="${bx + 8}" y1="${f(zy(RIM))}" x2="${bx + bw - 8}" y2="${f(zy(RIM))}"/>`;
    s += `<path class="zp" pathLength="1" d="${smoothPath(P)}"/>`;
    pts.forEach((o, i) => { s += `<g class="zd${o.now ? ' now' : ''}" data-act="rimPast" data-d="${o.date || ''}" data-v="${r1(o.v)}" data-val="${r1(o.val)}" data-k="${o.kind}" style="--i:${i}"><circle class="hit" cx="${f(P[i][0])}" cy="${f(P[i][1])}" r="11"/><circle class="dot" cx="${f(P[i][0])}" cy="${f(P[i][1])}" r="${o.now ? 4.2 : 2.8}"/></g>`; });
    s += `<text class="zl" x="${bx + 10}" y="${by + bh - 8}">${fmtD(past[0].date)}</text><text class="zl" x="${bx + bw - 10}" y="${by + bh - 8}" text-anchor="end">Now</text></g>`;
  }
  return s + '</svg>';
}
