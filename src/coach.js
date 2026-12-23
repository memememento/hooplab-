/* HoopLab — Adaptive Coach (on-device rules) + AI Coach (Claude, opt-in).
   The rules engine runs on the phone and never sends anything anywhere.
   The AI review is optional: inside claude.ai it uses the viewer's Claude account;
   in the installed app it uses the user's own Anthropic API key, stored only on this device.
   Every change, rules- or AI-made, passes the same safety gates and limits. */
'use strict';
const LOAD_STEP = { goblet_squat: 5, rdl: 5, reverse_lunge: 5, calf_raise: 10, ham_curl: 5, chest_press: 5, cable_row: 5, lat_pulldown: 5, lateral_raise: 2.5 };
const AUTO_KINDS = ['load', 'duration', 'reduce'];
const KEY_LS = 'hooplab.apiKey';
const RIR_OPTS = [[4, '4+ left'], [2.5, '2–3 left'], [1, '1 left'], [0, '0 · max']];
const FEEL_OPTS = [['easy', 'Too easy'], ['right', 'Just right'], ['hard', 'Too hard']];

function coachState() {
  if (!S.coach) S.coach = {};
  const C = S.coach;
  if (C.auto === undefined) C.auto = true;
  C.loads = C.loads || {}; C.history = C.history || []; C.pending = C.pending || []; C.byKey = C.byKey || {}; C.ai = C.ai || {};
  return C;
}
const apiKey = () => { try { return localStorage.getItem(KEY_LS) || ''; } catch (e) { return ''; } };
const inClaudeViewer = () => !!(window.claude && typeof window.claude.use === 'function');

const COACH = {
  repRange(s) { const m = String(s).match(/(\d+)(?:\s*[–-]\s*(\d+))?/); return m ? [+m[1], +(m[2] || m[1])] : null; },
  firstNum(s) { const m = String(s).match(/\d+/); return m ? +m[0] : null; },
  bump(s, d) { return String(s).replace(/(\d+)(\s*[–-]\s*(\d+))?/, (all, a, _x, b) => (b ? `${+a + d}–${+b + d}` : `${+a + d}`)); },
  target(id) { const l = coachState().loads[id]; return l ? l.w : null; },
  key(phase, day, id) { return `p${phase}.${day}.${id}`; },
  base(pl, it) {
    const key = COACH.key(pl.phase, pl.day, it.ex), c = S.customRx[key] || {};
    return { key, sets: c.sets ?? it.sets, reps: c.reps ?? it.reps, rest: c.rest ?? it.rest, load: c.load ?? it.load ?? '', defSets: it.sets, defReps: it.reps };
  },
  /* Safety gates: reasons an INCREASE is not allowed right now. Reductions are never blocked. */
  gates(date, id) {
    const ex = EX.byId[id], out = [];
    if (!ex || ex.cat === 'rehab' || ex.cat === 'rehab-add' || id === 'REHAB') { out.push('Elbow rehab doses are set by your physiotherapist and are never changed'); return out; }
    if (['game', 'mobility'].includes(ex.cat)) out.push('Not progressed by the coach');
    const lvl = effLevel(date);
    if (lvl === 'yellow' || lvl === 'red') out.push(`Readiness was ${lvl.toUpperCase()} that day`);
    if (S.program.deload) out.push('Lighter (deload) week is active');
    const within = (d, n) => { const k = daysBetween(d, date); return k >= 0 && k <= n; };
    if (['upper', 'core'].includes(ex.cat)) {
      const el = Object.keys(S.elbow).filter(d => within(d, 7)).map(d => S.elbow[d]);
      if (el.some(e => (e.daily ?? 0) >= 4 || (e.during ?? 0) >= 4 || (e.after ?? 0) >= 4 || e.newSymptoms)) out.push('Elbow symptoms reached 4/10+ (or new symptoms) in the last 7 days');
    }
    if (['lower', 'plyo', 'agility', 'cardio'].includes(ex.cat)) {
      const rd = Object.keys(S.readiness).filter(d => within(d, 2)).map(d => S.readiness[d]);
      if (rd.some(x => x.soreness >= 6)) out.push('Leg soreness was 6+/10 in the last 2 days');
      if (S.games.some(g => g.painAny && within(g.date, 7)) && ex.cat !== 'cardio') out.push('Pain was reported in a game this week');
    }
    const r = exRec(date, id);
    if (r && r.status === 'skipped' && /pain|elbow/i.test(r.reason || '')) out.push('Skipped because of pain');
    return out;
  },
  feels(id, upTo, n) {
    return Object.keys(S.workouts).filter(d => d <= upTo && S.workouts[d].ex[id] && S.workouts[d].ex[id].status === 'done').sort().slice(-n).map(d => S.workouts[d].ex[id]);
  },
  evaluate(date, id) {
    const ex = EX.byId[id]; if (!ex) return null;
    const pl = planFor(date), it = pl.items.find(i => i.ex === id); if (!it) return null;
    const r = exRec(date, id); if (!r || r.status !== 'done') return null;
    const base = COACH.base(pl, it), blocked = COACH.gates(date, id);
    const mk = (kind, change, reason) => ({ id: uid(), date, ex: id, day: pl.day, phase: pl.phase, kind, change, reason, blocked: blocked.length && !['reduce', 'tip'].includes(kind) ? blocked : null, source: 'rules' });
    if (ex.cat === 'rehab' || ex.cat === 'rehab-add') return null;
    if (ex.log === 'strength') {
      const sets = (r.sets || []).filter(s => s.done || num(s.r) != null);
      if (!sets.length) return null;
      const [lo, hi] = COACH.repRange(base.reps) || [8, 10];
      const ws = sets.map(s => num(s.w)).filter(v => v != null), w = ws.length ? Math.max(...ws) : null;
      const reps = sets.map(s => num(s.r)).filter(v => v != null);
      // one rating per exercise (older per-set "reps left" data still counts)
      const rirs = sets.map(s => s.rir).filter(v => v != null), aR = rirs.length ? avg(rirs) : null;
      const feel = r.feel || (aR == null ? null : aR >= 3 ? 'easy' : aR >= 1.5 ? 'right' : 'hard');
      const step = LOAD_STEP[id] || 5;
      const allTop = reps.length >= base.sets && reps.every(x => x >= hi);
      if (feel === 'hard' && w && reps.some(x => x < lo)) {
        const to = Math.max(step, Math.floor(w * 0.9 / step) * step);
        if (to < w) return mk('reduce', { load: { from: w, to } }, `Felt too hard and some sets fell short of ${lo} reps. Next time: ${to} lb.`);
      }
      if (allTop) {
        if (!feel) return mk('tip', null, `You hit ${hi}+ reps on every set. Tap how it felt so the coach can raise the weight.`);
        if (feel !== 'hard') {
          if (!w) return mk('tip', null, 'Log the weight you used so the coach can set your next target.');
          const inc = Math.min(step, Math.max(step, Math.round(w * 0.1 / step) * step));
          return mk('load', { load: { from: w, to: w + inc } }, `Every set hit ${hi}+ reps and it felt ${feel === 'easy' ? 'easy' : 'manageable'}. Next time: ${w + inc} lb, starting at ${lo} reps.`);
        }
      }
      if (feel === 'easy' && !allTop) return mk('tip', null, `Felt easy. Stay at ${w ?? 'this'} lb and add a rep per set until every set reaches ${hi}.`);
      return null;
    }
    const recent = COACH.feels(id, date, 2);
    const easy = rr => rr.feel === 'easy' || (rr.rpe != null && rr.rpe <= 3 && id !== 'bike_intervals');
    const hard = rr => rr.feel === 'hard' || (rr.rpe != null && rr.rpe >= 9);
    if (recent.length >= 2 && recent.every(hard) && base.sets > 1) return mk('reduce', { rx: { sets: base.sets - 1 } }, 'Felt too hard two sessions in a row. Dropping one set until it feels manageable.');
    if (hard(r)) return mk('tip', null, 'Felt too hard. Keep this level, take longer rests, and check your readiness and sleep.');
    if (id === 'aerobic' || id === 'cooldown_walk') {
      if (id === 'aerobic' && recent.length >= 2 && recent.every(easy)) {
        const first = COACH.firstNum(base.reps);
        if (first != null && first + 5 <= 45) return mk('duration', { rx: { reps: COACH.bump(base.reps, 5) } }, 'Easy aerobic felt too easy twice in a row. Adding 5 minutes (still conversational pace).');
        return mk('tip', null, 'You are at the 45-minute cap for easy cardio. Keep the pace conversational.');
      }
      return null;
    }
    if (id === 'bike_intervals') {
      const tgt = (String(base.reps).match(/RPE\s*(\d+)/) || [])[1];
      const tooEasy = r.feel === 'easy' || (r.rpe != null && tgt && r.rpe <= +tgt - 2);
      if (tooEasy) {
        if (base.sets < base.defSets + 3) return mk('volume', { rx: { sets: base.sets + 1 } }, 'Intervals felt easy. Add one round next time (same effort target).');
        return mk('tip', null, 'Intervals feel easy at the round cap. The next program week will raise the intensity.');
      }
      return null;
    }
    if (ex.cat === 'plyo') {
      if (recent.length >= 2 && recent.every(easy)) {
        const cur = COACH.firstNum(base.reps), def = COACH.firstNum(base.defReps);
        if (cur != null && def != null && cur + 1 <= def + 2) return mk('volume', { rx: { reps: COACH.bump(base.reps, 1) } }, 'Jumps felt easy twice with good quality. One more rep per set. Stop any set where height or landings get worse.');
        return mk('tip', null, 'Jump volume is at its cap. Harder jumps come with the next program weeks, not with more reps.');
      }
      return null;
    }
    if (ex.cat === 'agility' || id === 'sl_balance') {
      if (recent.length >= 2 && recent.every(easy)) {
        if (id === 'sl_balance') { const cur = COACH.firstNum(base.reps); if (cur != null && cur + 10 <= 45) return mk('volume', { rx: { reps: COACH.bump(base.reps, 10) } }, 'Balance holds felt easy. Add 10 seconds per hold.'); return null; }
        if (base.sets < base.defSets + 2) return mk('volume', { rx: { sets: base.sets + 1 } }, 'Felt easy twice. Add one set, same controlled speed.');
      }
      return null;
    }
    if (ex.cat === 'core' && recent.length >= 2 && recent.every(easy) && base.sets < base.defSets + 1) return mk('volume', { rx: { sets: base.sets + 1 } }, 'Felt easy twice. Add one set.');
    return null;
  },
  apply(sug, source) {
    if (sug.blocked) return false;
    const C = coachState(), key = COACH.key(sug.phase, sug.day, sug.ex);
    const prev = { load: C.loads[sug.ex] ? Object.assign({}, C.loads[sug.ex]) : null, rx: S.customRx[key] ? Object.assign({}, S.customRx[key]) : null };
    if (sug.change && sug.change.load) C.loads[sug.ex] = { w: sug.change.load.to, at: sug.date };
    if (sug.change && sug.change.rx) {
      const pl = PROGRAM.plan(sug.day, sug.phase <= 4 ? [1, 3, 5, 7][sug.phase - 1] : 9), it = pl.items.find(i => i.ex === sug.ex);
      if (it) { const b = COACH.base(pl, it); S.customRx[key] = Object.assign({ sets: b.sets, reps: b.reps, rest: b.rest, load: b.load }, sug.change.rx); }
    }
    C.history.push(Object.assign({}, sug, { appliedAt: new Date().toISOString(), prev, key, source: source || sug.source }));
    if (C.history.length > 200) C.history.splice(0, C.history.length - 200);
    C.pending = C.pending.filter(p => p.id !== sug.id);
    return true;
  },
  undo(id, silent) {
    const C = coachState(), h = C.history.find(x => x.id === id); if (!h || h.undone) return;
    if (h.change && h.change.load) { if (h.prev.load) C.loads[h.ex] = h.prev.load; else delete C.loads[h.ex]; }
    if (h.change && h.change.rx) { if (h.prev.rx) S.customRx[h.key] = h.prev.rx; else delete S.customRx[h.key]; }
    h.undone = true;
    if (!silent) toast('Change undone');
  },
  clearEval(date, id) {
    const C = coachState(), k = date + '|' + id, old = C.byKey[k];
    if (!old) return;
    if (C.history.some(x => x.id === old && !x.undone)) COACH.undo(old, true);
    C.pending = C.pending.filter(p => p.id !== old); delete C.byKey[k];
  },
  onDone(date, id) {
    const C = coachState();
    COACH.clearEval(date, id);
    const s = COACH.evaluate(date, id); if (!s) return;
    C.byKey[date + '|' + id] = s.id;
    if (!s.blocked && C.auto && AUTO_KINDS.includes(s.kind)) { COACH.apply(s, 'rules'); toast('Coach: ' + COACH.short(s)); }
    else { C.pending.push(s); if (C.pending.length > 20) C.pending.splice(0, C.pending.length - 20); if (s.kind !== 'tip') toast(s.blocked ? 'Coach: increase held (safety rule)' : 'Coach has a suggestion for you'); }
  },
  short(s) {
    const n = EX.byId[s.ex] ? EX.byId[s.ex].name : s.ex;
    if (s.change && s.change.load) return `${n} → ${s.change.load.to} lb next time`;
    if (s.change && s.change.rx) { const x = s.change.rx; return `${n} → ${x.sets != null ? x.sets + ' sets' : x.reps != null ? x.reps : x.rest + ' s rest'}`; }
    return n;
  }
};

/* ---------- AI Coach (Claude) ---------- */
const AI_RULES = `You are the strength and conditioning coach inside HoopLab, a personal training app for a 24-year-old, about 6 ft, roughly 210 lb recreational basketball player who is returning after a long period of inactivity.
Goals, in priority order: last a full basketball game without fading in the second half; build lower-body strength and power toward dunking someday; improve lateral quickness and change of direction; lose fat toward 200 lb while keeping muscle; get stronger without aggravating a partial tear of the right common extensor tendon (elbow).
Weekly structure: Monday rest (no jumping the day before a game), Tuesday basketball game, Wednesday easy aerobic, Thursday vertical day 1 (squats and RDLs each paired set-for-set with jumps: complex training), Friday upper body + elbow rehab, Saturday vertical day 2 (jumps first, then short bike intervals), Sunday agility + easy aerobic with no jumping. Vertical jump is his top athletic priority; keep the two vertical days, and never move jump or heavy leg work to Sunday or Monday. He dislikes running; prefer bike, elliptical or incline walking.

Your job: read the training data and decide whether next week's workouts should be made a bit more challenging where they were clearly too easy, held where appropriate, or reduced where recovery or symptoms suggest it.

Hard rules (the app also enforces these and discards anything that breaks them):
- Never change, add or comment on doses of elbow rehab exercises (ids starting with rx_ or add_). They are set by his physiotherapist.
- Never increase an exercise listed in blocked_increases.
- Load: at most +10% (minimum one step: 5 lb, or 2.5 lb for lateral_raise) above the current target or last logged weight, and only when logged sets reached the top of the rep range and the exercise was rated easy or just right (feel).
- Sets: at most one more than the program default. Plyometric reps: at most +1 per set. No maximal sprinting, no high-volume or maximal jumping.
- Protect Tuesday's game: nothing that leaves his legs heavy on Tuesday.
- When data is thin or mixed, hold steady and say so. Do not invent data.
- You give training suggestions, not medical advice. If symptoms look worse or persistent, recommend assessment by a physiotherapist or doctor.

Output format: summary is 2–4 plain sentences. adjustments only use exercise_id values that appear in plan_this_phase, with a day on which that exercise appears. value is: the new weight in lb for "load" or "reduce" (just the number), an integer for "sets", rep text like "8–10" for "reps", seconds for "rest", and "" for "hold". focus has at most 3 short items for next week. cautions has at most 3 short items, or none.`;

const AI_SHAPE = `Reply with only a JSON object of this shape: {"summary": string, "adjustments": [{"exercise_id": string, "day": "mon"|"tue"|"wed"|"thu"|"fri"|"sat"|"sun", "change": "load"|"sets"|"reps"|"rest"|"hold"|"reduce", "value": string, "reason": string}], "focus": [string], "cautions": [string]}`;

COACH.ai = {
  payload() {
    const t = today(), C = coachState(), from = addDays(t, -21);
    const ph = curPhase(), wkForPhase = ph <= 4 ? [1, 3, 5, 7][ph - 1] : 9;
    const plan = {};
    PROGRAM.DAYS.forEach(d => {
      const pl = PROGRAM.plan(d, S.program.week);
      const items = pl.items.filter(i => i.ex !== 'REHAB' && EX.byId[i.ex] && !['rehab', 'rehab-add'].includes(EX.byId[i.ex].cat)).map(i => { const b = COACH.base(pl, i); return { exercise_id: i.ex, name: EX.byId[i.ex].name, category: EX.byId[i.ex].cat, sets: b.sets, reps: b.reps, rest_s: b.rest, default_sets: i.sets, coach_target_lb: COACH.target(i.ex) }; });
      if (items.length) plan[d] = items;
    });
    const sessions = Object.keys(S.workouts).filter(d => d >= from && d <= t).sort().map(d => {
      const w = S.workouts[d];
      return { date: d, day: dayKey(d), completed: !!w.completed, exercises: Object.entries(w.ex).filter(([id]) => EX.byId[id] && !['rehab', 'rehab-add'].includes(EX.byId[id].cat)).map(([id, r]) => ({ id, status: r.status || null, sets: (r.sets || []).filter(s => s.w != null || s.r != null).map(s => ({ w: s.w ?? null, r: s.r ?? null, rir: s.rir ?? null })), feel: r.feel || null, rpe: r.rpe ?? null, amount: r.amount ?? null })) };
    });
    const blocked = {};
    Object.values(plan).flat().forEach(i => { const g = COACH.gates(t, i.exercise_id).filter(x => !/Readiness was/.test(x) || effLevel(t)); if (g.length) blocked[i.exercise_id] = g; });
    const lw = latestWeight();
    return {
      today: t, program_week: S.program.week, phase: PROGRAM.PHASES[ph].name, deload_week: !!S.program.deload,
      athlete: { age: S.profile.age, height_in: S.profile.heightIn, latest_weight_lb: lw ? lw.lb : null, goal_weight_lb: S.profile.goalWeight },
      plan_this_phase: plan,
      sessions_last_21_days: sessions,
      readiness: Object.keys(S.readiness).filter(d => d >= from).sort().map(d => { const r = S.readiness[d]; return { date: d, sleep_h: r.sleep, energy_1_5: r.energy, soreness_0_10: r.soreness, elbow_0_10: r.elbow, level: r.override ? r.override.level : r.result }; }),
      elbow_log: Object.keys(S.elbow).filter(d => d >= from).sort().map(d => { const e = S.elbow[d]; return { date: d, daily: e.daily ?? null, during_exercise: e.during ?? null, after_exercise: e.after ?? null, worse_next_morning: e.morningWorse ?? null, new_symptoms: !!e.newSymptoms }; }),
      games: S.games.filter(g => g.date >= from).sort((a, b) => a.date.localeCompare(b.date)).map(g => ({ date: g.date, minutes: g.duration, energy_1_5: g.energy, rpe: g.rpe, first_half_1_5: g.first, second_half_1_5: g.second, heavy_legs: g.heavy, pain: !!g.painAny })),
      rules_engine_pending: C.pending.filter(p => p.kind !== 'tip').map(p => ({ exercise_id: p.ex, suggestion: p.reason, blocked: p.blocked })),
      blocked_increases: blocked
    };
  },
  async run() {
    const C = coachState();
    const data = COACH.ai.payload();
    const user = 'Training data (JSON):\n' + JSON.stringify(data);
    C.ai.running = true; if (SHEET && SHEET.title === 'Coach') refreshSheet(); render(true);
    let res;
    try {
      if (inClaudeViewer()) {
        const sample = await window.claude.use('sample');
        if (!sample) res = { ok: false, message: 'AI is not available in this view.' };
        else {
          try { res = { ok: true, data: await sample.json(AI_RULES + '\n\n' + user + '\n\n' + AI_SHAPE, { effort: 'medium', cache: false }), model: 'Claude (your claude.ai account)' }; }
          catch (e) { res = { ok: false, message: ({ not_granted: 'You did not allow HoopLab to use Claude.', rate_limited: 'Claude usage limit reached. Try again later.', invalid_json: 'The answer could not be read. Try again.', refused: 'Claude declined this request.', sampling_disabled: 'Claude is not available for this account.' })[e && e.code] || 'AI review failed (' + ((e && e.code) || 'error') + ').' }; }
        }
      } else {
        const key = apiKey();
        if (!key) res = { ok: false, message: 'Add your Anthropic API key below first.' };
        else { await COACH.ai.loadBridge(); res = await window.HoopAI.review({ apiKey: key, system: AI_RULES, user }); }
      }
    } catch (e) { res = { ok: false, message: 'AI review failed: ' + (e && e.message || e) }; }
    C.ai.running = false;
    if (res.ok) {
      const d = res.data || {};
      const adj = (Array.isArray(d.adjustments) ? d.adjustments : []).slice(0, 12).map(a => COACH.ai.validate(a));
      C.ai.last = { at: new Date().toISOString(), model: res.model, summary: String(d.summary || ''), focus: (d.focus || []).slice(0, 3).map(String), cautions: (d.cautions || []).slice(0, 3).map(String), adjustments: adj };
      C.ai.error = null;
    } else C.ai.error = res.message;
    save(); if (SHEET && SHEET.title === 'Coach') refreshSheet(); render(true);
  },
  loadBridge() {
    if (window.HoopAI) return Promise.resolve();
    return new Promise((ok, fail) => { const s = document.createElement('script'); s.src = 'hoopai.js'; s.onload = () => (window.HoopAI ? ok() : fail(new Error('AI module missing'))); s.onerror = () => fail(new Error('Could not load the AI module. Connect to the internet and try again.')); document.head.appendChild(s); });
  },
  /* Turn one AI adjustment into a coach suggestion, or explain why it was discarded. */
  validate(a) {
    const out = { raw: { exercise_id: String(a.exercise_id || ''), day: String(a.day || ''), change: String(a.change || ''), value: String(a.value ?? ''), reason: String(a.reason || '') } };
    const id = out.raw.exercise_id, ex = EX.byId[id], day = out.raw.day, t = today();
    const reject = why => Object.assign(out, { ok: false, why });
    if (!ex) return reject('Unknown exercise');
    if (['rehab', 'rehab-add'].includes(ex.cat) || /^(rx_|add_)/.test(id)) return reject('Elbow rehab doses are never changed');
    if (!PROGRAM.DAYS.includes(day)) return reject('Unknown day');
    const pl = PROGRAM.plan(day, S.program.week), it = pl.items.find(i => i.ex === id);
    if (!it) return reject(`Not in ${PROGRAM.DAY_NAMES[day]}'s plan`);
    const b = COACH.base(pl, it), gates = COACH.gates(t, id), ch = out.raw.change, v = out.raw.value.trim();
    const sug = { id: uid(), date: t, ex: id, day, phase: pl.phase, reason: out.raw.reason, source: 'ai', blocked: null };
    const cur = COACH.target(id) ?? (() => { const ls = lastSets(id, addDays(t, 1)); const ws = ls.map(s => num(s.w)).filter(x => x != null); return ws.length ? Math.max(...ws) : null; })();
    if (ch === 'hold') return Object.assign(out, { ok: true, info: true, sug: Object.assign(sug, { kind: 'tip', change: null }) });
    if (ch === 'load' || ch === 'reduce') {
      if (ex.log !== 'strength') return reject('Load changes only apply to weighted lifts');
      const to = num(v); if (to == null || to <= 0) return reject('No valid weight given');
      if (cur == null) return reject('No logged weight to compare against yet');
      const step = LOAD_STEP[id] || 5;
      if (to > cur) {
        if (gates.length) return reject('Blocked: ' + gates[0]);
        if (to - cur > Math.max(step, cur * 0.1) + 0.01) return reject(`Increase too large (max ${Math.max(step, Math.round(cur * 0.1))} lb)`);
      } else if (to < cur * 0.8) return reject('Reduction larger than 20%');
      return Object.assign(out, { ok: true, sug: Object.assign(sug, { kind: to > cur ? 'load' : 'reduce', change: { load: { from: cur, to } } }) });
    }
    if (ch === 'sets') {
      const n = parseInt(v, 10); if (!Number.isFinite(n) || n < 1) return reject('No valid set count');
      if (n > b.sets && gates.length) return reject('Blocked: ' + gates[0]);
      if (n > b.defSets + 1) return reject(`Max ${b.defSets + 1} sets for this exercise`);
      return Object.assign(out, { ok: true, sug: Object.assign(sug, { kind: n > b.sets ? 'volume' : 'reduce', change: { rx: { sets: n } } }) });
    }
    if (ch === 'reps') {
      if (!v || v.length > 30) return reject('No valid reps');
      const nv = COACH.firstNum(v), cv = COACH.firstNum(b.reps), dv = COACH.firstNum(b.defReps);
      if (nv == null) return reject('No valid reps');
      if (cv != null && nv > cv && gates.length) return reject('Blocked: ' + gates[0]);
      if (ex.cat === 'plyo' && dv != null && nv > dv + 1) return reject('Jump reps can rise by at most 1 per set');
      if (dv != null && nv > dv * 1.5 + 2) return reject('Rep change too large');
      return Object.assign(out, { ok: true, sug: Object.assign(sug, { kind: cv != null && nv > cv ? 'volume' : 'reduce', change: { rx: { reps: v } } }) });
    }
    if (ch === 'rest') {
      const s = parseInt(v, 10); if (!Number.isFinite(s) || s < 30 || s > 240) return reject('Rest must be 30–240 s');
      return Object.assign(out, { ok: true, sug: Object.assign(sug, { kind: 'volume', change: { rx: { rest: s } } }) });
    }
    return reject('Unknown change type');
  }
};

/* ---------- UI: effort inputs inside the exercise sheet ---------- */
function rirChips(date, id, i, cur) {
  return `<div class="rir" role="group" aria-label="Reps left after set ${i + 1}">${RIR_OPTS.map(([v, l]) => `<button type="button" class="${cur === v ? 'on' : ''}" data-act="setRir" data-date="${date}" data-ex="${id}" data-i="${i}" data-v="${v}">${l}</button>`).join('')}</div>`;
}
function feelChips(date, id, cur) {
  return `<label class="f">How did it feel?</label><div class="toggle" style="flex-wrap:nowrap">${FEEL_OPTS.map(([v, l]) => `<button type="button" style="flex:1" class="${cur === v ? 'on' : ''}" data-act="setFeel" data-date="${date}" data-ex="${id}" data-v="${v}">${l}</button>`).join('')}</div>`;
}
ACT.setRir = el => {
  const d = el.dataset.date, id = el.dataset.ex, i = +el.dataset.i, s = setsArr(d, id, i)[i], v = +el.dataset.v;
  s.rir = s.rir === v ? undefined : v;
  const r = exRec(d, id); if (r && r.status === 'done') COACH.onDone(d, id);
  commit();
};
ACT.setFeel = el => {
  const d = el.dataset.date, id = el.dataset.ex, r = exRec(d, id, true);
  r.feel = r.feel === el.dataset.v ? undefined : el.dataset.v;
  if (r.status === 'done') COACH.onDone(d, id);
  commit();
};

/* ---------- UI: coach card (Today) and coach sheet ---------- */
function coachCard() {
  const C = coachState(), recent = C.history.filter(h => !h.undone && daysBetween(localDay(h.appliedAt), today()) <= 7).slice(-3).reverse();
  const pend = C.pending.filter(p => p.kind !== 'tip' && !p.blocked).length;
  let h = `<div class="card"><div class="card-head"><div class="ic">${IC.bolt}</div><div class="grow"><h3>Coach</h3><div class="muted small">Raises the challenge when sessions are too easy, and holds back when recovery or your elbow say so</div></div></div>`;
  if (!recent.length && !pend) h += `<p class="small muted">After each exercise, tap Too easy, Just right or Too hard. The coach uses those ratings to progress your next session.</p>`;
  recent.forEach(x => (h += `<div class="row" style="padding:5px 0"><span class="dot ${x.kind === 'reduce' ? 'yellow' : 'green'}"></span><div class="grow small">${esc(COACH.short(x))}${x.source === 'ai' ? ' <span class="chip blue">AI</span>' : ''}</div><button class="linkbtn" data-act="coachUndo" data-id="${x.id}">Undo</button></div>`));
  if (pend) h += `<p class="small" style="margin-top:6px"><b>${pend}</b> suggestion${pend === 1 ? '' : 's'} waiting for your OK.</p>`;
  h += `<div class="row wrap" style="margin-top:8px"><button class="btn sm primary" data-act="coachOpen">Open coach</button><button class="btn sm" data-act="coachOpen" data-ai="1">${IC.bolt} AI weekly review</button></div></div>`;
  return h;
}
ACT.coachOpen = () => openSheet('Coach', coachSheetHTML);
ACT.coachUndo = el => { COACH.undo(el.dataset.id); commit(); };
ACT.coachApply = el => { const C = coachState(), s = C.pending.find(p => p.id === el.dataset.id); if (s && COACH.apply(s, s.source)) { toast('Applied: ' + COACH.short(s)); commit(); } };
ACT.coachDismiss = el => { const C = coachState(); C.pending = C.pending.filter(p => p.id !== el.dataset.id); commit(); };
ACT.coachAuto = () => { const C = coachState(); C.auto = !C.auto; commit(); };
ACT.aiRun = () => { if (!coachState().ai.running) COACH.ai.run(); };
ACT.aiApply = el => {
  const C = coachState(), a = C.ai.last && C.ai.last.adjustments[+el.dataset.i];
  if (!a || !a.ok || a.applied) return;
  const fresh = COACH.ai.validate(a.raw); // re-check against today's gates
  if (!fresh.ok) { a.ok = false; a.why = fresh.why; commit(); return toast('No longer allowed: ' + fresh.why); }
  if (fresh.info) { a.applied = true; commit(); return; }
  COACH.apply(fresh.sug, 'ai'); a.applied = true; a.histId = fresh.sug.id; toast('Applied: ' + COACH.short(fresh.sug)); commit();
};
ACT.aiKeySave = () => { const v = ($('#aiKey') || {}).value || ''; if (!/^sk-ant-/.test(v.trim())) return toast('That does not look like an Anthropic API key (starts with sk-ant-)'); try { localStorage.setItem(KEY_LS, v.trim()); toast('API key saved on this device'); } catch (e) { toast('Could not save the key here'); } refreshSheet(); };
ACT.aiKeyRemove = () => { try { localStorage.removeItem(KEY_LS); } catch (e) { } toast('API key removed'); refreshSheet(); };

function coachSheetHTML() {
  const C = coachState();
  let h = `<div class="card flat tight"><div class="row between"><div class="grow"><b>Auto-apply safe changes</b><div class="small muted">Weight targets, extra easy-cardio minutes and reductions apply automatically (you can undo). Extra sets, reps and jumps always wait for your OK.</div></div><button class="btn sm ${C.auto ? 'ok' : ''}" data-act="coachAuto" aria-pressed="${C.auto}">${C.auto ? 'On' : 'Off'}</button></div></div>`;
  const pend = C.pending.slice().reverse();
  h += `<h4 style="margin-top:14px">Suggestions</h4>`;
  if (!pend.length) h += `<p class="small muted">Nothing waiting. Suggestions appear after you finish and rate exercises.</p>`;
  pend.forEach(p => {
    h += `<div class="card tight" style="margin:8px 0"><div class="small muted">${esc(EX.byId[p.ex] ? EX.byId[p.ex].name : p.ex)} · ${fmtD(p.date)}${p.source === 'ai' ? ' · AI' : ''}</div><div style="margin:3px 0">${esc(p.reason)}</div>`;
    if (p.blocked) h += `<div class="small" style="color:var(--yellow)">Held: ${esc(p.blocked[0])}</div>`;
    h += `<div class="row" style="margin-top:6px">${p.kind !== 'tip' && !p.blocked ? `<button class="btn sm primary" data-act="coachApply" data-id="${p.id}">Apply</button>` : ''}<button class="btn sm" data-act="coachDismiss" data-id="${p.id}">Dismiss</button></div></div>`;
  });
  // AI
  h += `<div class="divider"></div><h4>AI weekly review</h4><p class="small muted">Claude reads a summary of your last 3 weeks and suggests what to make harder, hold or ease off. Every suggestion goes through the same safety rules before you can apply it, and your elbow rehab is never changed.</p>`;
  if (inClaudeViewer()) h += `<p class="small">Runs on your Claude account. You'll be asked to allow it the first time.</p>`;
  else {
    const k = apiKey();
    h += k ? `<div class="row" style="margin:8px 0"><span class="chip green">API key saved on this device</span><button class="linkbtn" data-act="aiKeyRemove">Remove</button></div>`
      : `<div class="card flat tight" style="margin:8px 0"><div class="small"><b>Setup (once):</b> create an API key at console.anthropic.com → API keys, and set a monthly spend limit there. A review usually costs a few cents. The key is stored only on this phone and is never included in backups.</div><div class="row" style="margin-top:8px"><input type="password" id="aiKey" autocomplete="off" placeholder="sk-ant-…" style="min-width:0"><button class="btn" data-act="aiKeySave">Save</button></div></div>`;
  }
  h += `<button class="btn primary block" data-act="aiRun" ${C.ai.running ? 'disabled' : ''}>${C.ai.running ? 'Claude is reviewing… (up to a minute)' : IC.bolt + ' Run AI review'}</button>`;
  if (C.ai.error) h += notice('warn', esc(C.ai.error));
  const L = C.ai.last;
  if (L) {
    h += `<div class="card" style="margin-top:12px"><div class="small muted">${fmtDL(localDay(L.at))}${L.model ? ' · ' + esc(L.model) : ''}</div><p style="margin-top:6px">${esc(L.summary)}</p>`;
    if (L.adjustments.length) h += `<h4 style="margin-top:10px">Proposed changes</h4>` + L.adjustments.map((a, i) => `<div style="padding:8px 0;border-top:1px solid var(--border)"><div class="small"><b>${esc(EX.byId[a.raw.exercise_id] ? EX.byId[a.raw.exercise_id].name : a.raw.exercise_id)}</b> · ${esc(PROGRAM.DAY_NAMES[a.raw.day] || a.raw.day)} · ${esc(a.raw.change)}${a.raw.value ? ' → ' + esc(a.raw.value) : ''}</div><div class="small muted">${esc(a.raw.reason)}</div>${a.ok ? (a.applied ? '<span class="chip green" style="margin-top:4px">Applied</span>' : `<button class="btn sm primary" style="margin-top:6px" data-act="aiApply" data-i="${i}">${a.info ? 'OK' : 'Apply'}</button>`) : `<div class="small" style="color:var(--yellow);margin-top:4px">Not applied: ${esc(a.why)}</div>`}</div>`).join('');
    if (L.focus.length) h += `<h4 style="margin-top:10px">Focus next week</h4><ul class="bul small">${L.focus.map(f => `<li>${esc(f)}</li>`).join('')}</ul>`;
    if (L.cautions.length) h += `<h4 style="margin-top:10px">Cautions</h4><ul class="bul small">${L.cautions.map(f => `<li>${esc(f)}</li>`).join('')}</ul>`;
    h += `<p class="small faint">AI suggestions are training ideas, not medical advice.</p></div>`;
  }
  h += `<details class="more"><summary>What gets sent to Claude</summary><p class="small muted">Numbers only: your program, logged sets, effort ratings, readiness, elbow scores, game ratings, age, height and weight. No names, notes or photos.</p><pre style="white-space:pre-wrap;font-size:11px;max-height:220px;overflow:auto;background:var(--surface2);padding:8px;border-radius:8px">${esc(JSON.stringify(COACH.ai.payload(), null, 1)).slice(0, 6000)}</pre></details>`;
  // targets + history + rules
  const loads = Object.entries(C.loads);
  if (loads.length) h += `<div class="divider"></div><h4>Current weight targets</h4>` + loads.map(([id, l]) => `<div class="kv"><span>${esc(EX.byId[id] ? EX.byId[id].name : id)}</span><b>${l.w} lb</b></div>`).join('');
  const hist = C.history.slice(-10).reverse();
  if (hist.length) h += `<div class="divider"></div><h4>Recent changes</h4>` + hist.map(x => `<div class="row" style="padding:5px 0"><div class="grow small">${esc(COACH.short(x))} <span class="faint">· ${fmtD(localDay(x.appliedAt))}${x.source === 'ai' ? ' · AI' : ''}</span></div>${x.undone ? '<span class="small faint">undone</span>' : `<button class="linkbtn" data-act="coachUndo" data-id="${x.id}">Undo</button>`}</div>`).join('');
  h += `<details class="more"><summary>How the coach decides</summary><ul class="bul small">
    <li><b>Weights:</b> when every set reaches the top of the rep range and you rate it Too easy or Just right, the target goes up one step (5 lb; 2.5 lb on lateral raises). Too hard with missed reps lowers it ~10%.</li>
    <li><b>Easy cardio:</b> +5 min after two "too easy" sessions (max 45 min). <b>Intervals:</b> +1 round when they feel easy (max 3 extra).</li>
    <li><b>Jumps, agility, core:</b> +1 rep or +1 set after two easy sessions, with low caps, and only with your OK.</li>
    <li><b>Never increases</b> on yellow/red readiness days, during deload weeks, after pain-related skips, when legs were 6+/10 sore, after game pain, or on upper body when your elbow log hit 4/10 or new symptoms in the last 7 days.</li>
    <li><b>Never touches</b> your elbow rehab exercises.</li>
    <li>The 8-week program still only advances through the weekly progression check.</li></ul></details>`;
  return h;
}
