/* HoopLab — 8-week progressive program + continuation, readiness rules */
const PROGRAM = (() => {
  const PHASES = {
    1: { name: 'Reconditioning', weeks: 'Weeks 1–2', focus: ['Reintroduce consistent training', 'Lower volumes, technique first', 'Build aerobic consistency', 'No maximal sprinting or jumping', 'Let muscle soreness settle'] },
    2: { name: 'Building the foundation', weeks: 'Weeks 3–4', focus: ['Gradually add strength volume (toward 3 sets)', 'Easy aerobic sessions toward 25–30 min', 'Controlled jumping only if landings & recovery allow'] },
    3: { name: 'Athletic development', weeks: 'Weeks 5–6', focus: ['Progress lower-body strength', 'More deliberate explosive work', 'Controlled basketball-specific movement drills', 'Progress conditioning intervals'] },
    4: { name: 'Basketball-specific development', weeks: 'Weeks 7–8', focus: ['Sport-specific acceleration & deceleration', 'Lateral movement and change of direction', 'Repeated high-intensity efforts', 'Advanced jump progressions if appropriate'] },
    5: { name: 'Ongoing performance cycles', weeks: 'Week 9 onward', focus: ['Repeat 4-week cycles: 3 build weeks + 1 lighter (deload) week', 'Small load increases only when reps feel smooth with 2–3 in reserve', 'Re-test verticals every ~4 weeks, not more often', 'Keep Tuesday protected; keep elbow rehab going as advised by your physio'] }
  };
  const phaseOf = w => (w <= 2 ? 1 : w <= 4 ? 2 : w <= 6 ? 3 : w <= 8 ? 4 : 5);
  const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  const DAY_NAMES = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };

  const i = (ex, sets, reps, rest, extra = {}) => Object.assign({ ex, sets, reps, rest }, extra);

  const T = {
    mon: {
      title: 'Complete rest', short: 'Rest', type: 'rest', icon: 'rest', tone: 'rec',
      purpose: ['Recover before Tuesday basketball', 'Avoid unnecessary fatigue'],
      items: () => [i('walk_easy', 1, '10–30 min', 0, { optional: true }), i('hip_mobility', 1, '30–45 s/side', 0, { optional: true }), i('ankle_mobility', 1, '10/side', 0, { optional: true })],
      note: 'No demanding workout and no jumping the day before a game. Everything below is optional.'
    },
    tue: {
      title: 'Basketball game', short: 'Game', type: 'game', icon: 'ball', tone: 'game',
      purpose: ['Basketball performance', 'Skill development', 'Game conditioning'],
      items: () => [i('game_warmup', 1, '8–12 min', 0), i('accel_build', 1, '3–4 × 10–15 m @ 60–75%', 60), i('submax_jumps', 1, '3–5 easy jumps (if appropriate)', 30, { optional: true }), i('game', 1, 'Play', 0), i('cooldown_walk', 1, '5 min', 0)],
      note: 'Log your game afterwards — it is the best measure of whether your conditioning is improving.'
    },
    wed: {
      title: 'Active recovery + aerobic base', short: 'Aerobic', type: 'train', icon: 'bike', tone: 'rec',
      purpose: ['Improve cardiovascular fitness', 'Recover from basketball', 'Build aerobic capacity'],
      items: p => [
        i('aerobic', 1, ['15–25 min easy', '25–30 min easy', '25–30 min easy', '30 min easy', '30–35 min easy'][p - 1], 0),
        i('hip_mobility', 1, '30–45 s/side', 0), i('ankle_mobility', 1, '10/side', 0),
        i('calf_raise', 2, p >= 3 ? '15' : '12', 60, { optional: true, note: 'Easy — only if comfortable.' })
      ],
      note: 'Conversational pace. You should finish feeling better than when you started.'
    },
    thu: {
      title: 'Vertical day 1: squats + jumps', short: 'Vert 1', type: 'train', icon: 'legs', tone: 'work',
      purpose: ['Squats paired with jumps (complex training)', 'Build the strength and power behind your vertical', '5 days before the next game: full recovery time'],
      items: p => {
        const A = 'A', B = 'B';
        return ({
          1: [i('bike_warmup', 1, '5–7 min', 0), i('snap_down', 2, '4', 60), i('goblet_squat', 2, '8', 120, { pair: A, load: 'Light — 3+ reps in reserve' }), i('cmj', 2, '3 @ ~70% effort, stick each landing', 120, { pair: A }), i('rdl', 2, '8', 90, { load: 'Light — 3+ reps in reserve' }), i('reverse_lunge', 2, '6/leg', 75, { load: 'Bodyweight' }), i('pogo', 2, '8 (low)', 75, { note: 'Only if calves/Achilles/knees feel fine.' }), i('calf_raise', 2, '12', 60)],
          2: [i('bike_warmup', 1, '5–7 min', 0), i('snap_down', 2, '4', 60), i('goblet_squat', 3, '6–8', 120, { pair: A, load: '2–3 reps in reserve' }), i('cmj', 3, '3, full effort, stick it', 120, { pair: A }), i('rdl', 3, '8', 120, { pair: B, load: '2–3 reps in reserve' }), i('broad_jump', 3, '2 (stick)', 120, { pair: B }), i('reverse_lunge', 2, '6/leg', 75), i('ham_curl', 2, '10', 75), i('pogo', 2, '10 (low)', 75), i('calf_raise', 3, '12', 60)],
          3: [i('bike_warmup', 1, '5–7 min', 0), i('snap_down', 2, '3', 60), i('squat_heavy', 3, '5 (~80% effort)', 150, { pair: A, load: '2 reps in reserve' }), i('cmj', 3, '4, full effort', 120, { pair: A }), i('rdl', 3, '6', 120, { pair: B }), i('broad_jump', 3, '2 (stick)', 120, { pair: B }), i('reverse_lunge', 2, '6/leg', 90), i('ham_curl', 2, '8', 75), i('calf_raise', 3, '10 (slow lowering)', 60)],
          4: [i('bike_warmup', 1, '5–7 min', 0), i('snap_down', 2, '3', 60), i('squat_heavy', 3, '4 (~85% effort)', 180, { pair: A, load: '1–2 reps in reserve' }), i('cmj', 3, '4, full effort', 120, { pair: A }), i('rdl', 3, '5', 120, { pair: B }), i('broad_jump', 3, '3 (stick)', 120, { pair: B }), i('lateral_bound', 2, '3/side', 90), i('calf_raise', 3, '10', 60)],
          5: [i('bike_warmup', 1, '5–7 min', 0), i('snap_down', 2, '3', 60), i('squat_heavy', 3, '4–5', 180, { pair: A, load: '1–2 reps in reserve' }), i('cmj', 3, '4, full effort', 120, { pair: A }), i('rdl', 3, '5–6', 120, { pair: B }), i('broad_jump', 3, '3 (stick)', 120, { pair: B }), i('lateral_bound', 2, '3/side', 90), i('ham_curl', 2, '8', 75), i('calf_raise', 3, '10', 60)]
        })[p];
      },
      note: 'Pairs: do one set of the lift, rest 2–3 min, then one set of the jumps, rest 2–3 min, and repeat. Every jump at full intent with a quiet, stuck landing. Stop a set if height or landings get worse.'
    },
    fri: {
      title: 'Upper-body strength + elbow rehab', short: 'Upper + rehab', type: 'train', icon: 'arm', tone: 'work',
      purpose: ['Preserve and develop upper-body muscle', 'Strengthen without aggravating the right elbow'],
      items: p => {
        const s = p >= 2 ? 3 : 2;
        return [i('bike_warmup', 1, '5 min', 0), i('chest_press', s, '8–10', 90, { load: 'Light, neutral grip' }), i('cable_row', s, '10–12', 90, { load: 'Light, relaxed grip' }), i('lat_pulldown', s, '8–10', 90, { load: 'Light, neutral grip' }), i('lateral_raise', 2, '10–12', 60, { load: 'Very light' }), i('dead_bug', p >= 3 ? 3 : 2, '8/side', 45), i('REHAB', 1, 'Prescribed program', 0)];
      },
      note: 'Modify or omit ANY upper-body exercise that provokes elbow symptoms. Prefer comfortable grips and slow, controlled movement.'
    },
    sat: {
      title: 'Vertical day 2: jumps + conditioning', short: 'Vert 2', type: 'train', icon: 'bolt', tone: 'work',
      purpose: ['Pure jump training while fresh', 'Short bike intervals afterwards for game stamina', '72 h before Tuesday: legs recover in time'],
      items: p => ({
        1: [i('bike_warmup', 1, '8 min (bike + movement)', 0), i('snap_down', 2, '4', 60), i('pogo', 2, '8 (low)', 75), i('squat_jump', 2, '3 @ ~70%, pause in the dip', 90), i('bike_intervals', 4, '1 min @ RPE 6–7 / 2 min easy', 120), i('cooldown_walk', 1, '5 min easy', 0)],
        2: [i('bike_warmup', 1, '8 min', 0), i('snap_down', 2, '3', 60), i('pogo', 2, '10 (low)', 75), i('squat_jump', 3, '3, full effort', 90), i('cmj', 2, '3, full effort', 90), i('bike_intervals', 5, '1 min @ RPE 7 / 2 min easy', 120), i('cooldown_walk', 1, '5 min easy', 0)],
        3: [i('bike_warmup', 1, '8 min', 0), i('pogo', 2, '10', 75), i('approach_2f', 3, '2 (short approach)', 120), i('lateral_bound', 2, '3/side', 90), i('squat_jump', 2, '3', 90), i('bike_intervals', 5, '1 min @ RPE 7–8 / 90 s easy', 90), i('court_shuttle', 3, 'baseline→FT line & back @ ~70%', 60, { optional: true, note: 'Only if knees, shins and Achilles feel good.' }), i('cooldown_walk', 1, '5 min easy', 0)],
        4: [i('bike_warmup', 1, '8 min', 0), i('pogo', 2, '12', 75), i('approach_2f', 3, '3', 120, { note: 'Short approach, ~90% effort. Stop if height drops.' }), i('approach_1f', 2, '2/side', 120), i('lateral_bound', 3, '3/side', 90), i('bike_intervals', 6, '30 s @ RPE 8 / 90 s easy', 90), i('court_shuttle', 4, 'baseline→half court & back @ ~80%', 50, { optional: true }), i('cooldown_walk', 1, '5 min easy', 0)],
        5: [i('bike_warmup', 1, '8 min', 0), i('pogo', 2, '12', 75), i('approach_2f', 3, '3', 120), i('approach_1f', 2, '2/side', 120), i('lateral_bound', 3, '3/side', 90), i('bike_intervals', 6, '30 s @ RPE 8 / 75–90 s easy', 90), i('court_shuttle', 4, 'baseline→half court & back @ ~80%', 50, { optional: true }), i('cooldown_walk', 1, '5 min easy', 0)]
      })[p],
      note: 'Jumps first, while you are fresh, then the bike. Full intent on every jump, full rest between sets. No all-out sprinting.'
    },
    sun: {
      title: 'Agility + easy aerobic', short: 'Agility', type: 'train', icon: 'feet', tone: 'work',
      purpose: ['Improve defensive footwork', 'Improve lateral movement', 'Improve balance and coordination'],
      items: p => ({
        1: [i('def_shuffle', 3, '8–10 s each way', 45), i('fwd_back', 3, '8–10 s', 45), i('sl_balance', 2, '20 s/side', 30), i('aerobic', 1, '10–20 min easy', 0)],
        2: [i('def_shuffle', 4, '10 s each way', 45), i('fwd_back', 4, '10 s', 45), i('sl_balance', 3, '30 s/side', 30), i('decel_drill', 3, '3 @ ~50%', 60, { optional: true }), i('aerobic', 1, '20–25 min easy', 0)],
        3: [i('def_shuffle', 4, '10–12 s with 1 direction change', 45), i('fwd_back', 3, '10 s', 45), i('decel_drill', 3, '4 @ 60–70%', 60), i('closeout', 3, '4', 60), i('sl_balance', 2, '30 s/side (reach)', 30), i('aerobic', 1, '20 min easy', 0)],
        4: [i('def_shuffle', 4, '12 s with 2 direction changes', 45), i('decel_drill', 3, '4 @ 70–80%', 60), i('closeout', 3, '5', 60), i('cod_drill', 4, '1 @ 75–80%', 75), i('sl_balance', 2, '30 s/side (reach)', 30), i('aerobic', 1, '20 min easy', 0)],
        5: [i('def_shuffle', 4, '12 s with 2 direction changes', 45), i('decel_drill', 3, '4 @ 75–80%', 60), i('closeout', 3, '5', 60), i('cod_drill', 4, '1 @ 80%', 75), i('aerobic', 1, '20 min easy', 0)]
      })[p],
      note: 'No jumping today: the game is in 2 days. Controlled movement before speed, no maximal cutting.'
    }
  };

  /* Stretching, matched to the day. pre = moving stretches (no long holds before jumping or lifting),
     post = held stretches. Entries are [exercise id, dose]; without a dose the exercise's own is used.
     Nothing here stretches or loads the wrist or forearm: that stays with the prescribed elbow rehab. */
  const HOLD = '30–45 s per side';
  const STRETCH = {
    mon: { post: { title: 'Optional easy stretch', mins: 5, note: 'Gentle only. Tomorrow is game day, so nothing forced.', items: [['st_hamstring', '30 s per side'], ['st_figure4', '30 s per side'], ['st_calf', '30 s per side, straight knee'], ['st_childs']] } },
    tue: { post: { title: 'After the game: stretch', mins: 7, note: 'Do these within about an hour of playing, while your legs are still warm.', items: [['st_calf'], ['st_couch', HOLD], ['st_hamstring', HOLD], ['st_figure4', HOLD], ['st_adductor']] } },
    wed: {
      pre: { title: 'Before: loosen up', mins: 2, note: 'Keep them moving. No long holds.', items: [['dyn_leg_swing'], ['dyn_squat_pry']] },
      post: { title: 'After: long leg stretch', mins: 9, note: 'Your main flexibility session of the week. You are warm and nothing explosive follows, so take your time.', items: [['st_couch', '45 s per side'], ['st_hamstring', '45 s per side'], ['st_calf'], ['st_figure4', '45 s per side'], ['st_adductor', '45 s per side'], ['st_childs']] }
    },
    thu: {
      pre: { title: 'Before: loosen up', mins: 5, note: 'After the bike warm-up. Keep them moving: long holds right before jumping can take a little off your jump.', items: [['dyn_leg_swing'], ['dyn_lunge_reach'], ['dyn_squat_pry'], ['ankle_mobility', '10 per side']] },
      post: { title: 'After: stretch', mins: 7, note: 'Squats, jumps and RDLs tighten the quads, hamstrings and hips. Hold each one and breathe slowly.', items: [['st_couch', HOLD], ['st_hamstring', HOLD], ['st_figure4', HOLD], ['st_calf'], ['st_adductor']] }
    },
    fri: {
      pre: { title: 'Before: loosen up', mins: 3, note: 'Hands stay open and relaxed. Nothing is gripped.', items: [['dyn_arm_circle'], ['dyn_wall_slide']] },
      post: { title: 'After: stretch', mins: 4, note: 'Chest, shoulders and back only. Wrist and forearm stretching stays with your prescribed elbow rehab.', items: [['st_chest'], ['st_cross_body'], ['st_childs']] }
    },
    sat: {
      pre: { title: 'Before: loosen up', mins: 5, note: 'After the bike warm-up. Keep them moving: long holds right before jumping can take a little off your jump.', items: [['dyn_leg_swing'], ['dyn_lunge_reach'], ['dyn_squat_pry'], ['ankle_mobility', '10 per side']] },
      post: { title: 'After: stretch', mins: 6, note: 'Calves first: they took every pogo and landing today.', items: [['st_calf'], ['st_couch', HOLD], ['st_hamstring', HOLD], ['st_figure4', HOLD]] }
    },
    sun: {
      pre: { title: 'Before: loosen up', mins: 4, note: 'Side-to-side work today, so the inner thighs get extra attention.', items: [['dyn_leg_swing'], ['st_adductor', '8 slow shifts per side, no hold'], ['dyn_lunge_reach']] },
      post: { title: 'After: stretch', mins: 6, note: 'Slides and cuts load the inner thighs and hips.', items: [['st_adductor'], ['st_figure4', HOLD], ['st_calf'], ['hip_mobility', HOLD]] }
    }
  };

  function plan(day, week) {
    const p = phaseOf(week);
    const t = T[day];
    return Object.assign({}, t, { day, phase: p, items: t.items(p), stretch: STRETCH[day] || {} });
  }

  /* Readiness: simple, transparent, conservative rules (NOT a medical assessment) */
  const READY_RULES = [
    { k: 'sleep', label: 'Sleep', red: v => v < 5, yellow: v => v < 6.5, redT: 'under 5 h', yellowT: '5–6.4 h', okT: '6.5 h or more' },
    { k: 'energy', label: 'Energy', red: v => v <= 1, yellow: v => v === 2, redT: '1/5', yellowT: '2/5', okT: '3–5/5' },
    { k: 'soreness', label: 'Leg soreness', red: v => v >= 7, yellow: v => v >= 4, redT: '7–10', yellowT: '4–6', okT: '0–3' },
    { k: 'elbow', label: 'Right elbow pain', red: v => v >= 6, yellow: v => v >= 4, redT: '6–10', yellowT: '4–5', okT: '0–3' }
  ];
  function readiness(entry, prevElbow) {
    const reasons = [];
    let reds = 0, yellows = 0;
    READY_RULES.forEach(r => {
      const v = Number(entry[r.k]);
      if (r.red(v)) { reds++; reasons.push({ lvl: 'red', t: `${r.label}: ${v}${r.k === 'sleep' ? ' h' : ''} (red range ${r.redT})` }); }
      else if (r.yellow(v)) { yellows++; reasons.push({ lvl: 'yellow', t: `${r.label}: ${v}${r.k === 'sleep' ? ' h' : ''} (yellow range ${r.yellowT})` }); }
      else reasons.push({ lvl: 'green', t: `${r.label}: ${v}${r.k === 'sleep' ? ' h' : ''} (OK range ${r.okT})` });
    });
    if (prevElbow != null && Number(entry.elbow) - prevElbow >= 2) { yellows++; reasons.push({ lvl: 'yellow', t: `Elbow pain up ${Number(entry.elbow) - prevElbow} points since your last check-in` }); }
    const result = reds > 0 || yellows >= 3 ? 'red' : yellows > 0 ? 'yellow' : 'green';
    return { result, reasons };
  }
  const READY_TEXT = {
    green: { t: 'Usual plan may be reasonable', d: 'Your inputs are in the OK ranges. Train as planned, still listening to your body during the session.' },
    yellow: { t: 'Consider a lighter session', d: 'Drop about one set from each exercise, keep effort moderate (RPE ≤ 6), and skip or halve jumping. Game day: longer warm-up, shorter stints.' },
    red: { t: 'Scale down or prioritise recovery', d: 'Consider swapping today for easy aerobic work (10–20 min), mobility and your prescribed elbow exercises if comfortable. Game day: consider sitting out or playing very light.' }
  };

  return { PHASES, phaseOf, DAYS, DAY_NAMES, T, plan, READY_RULES, readiness, READY_TEXT };
})();
