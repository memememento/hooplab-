/* HoopLab — exercise library */
const EX = (() => {
  const H = FIG.H, F = FIG.FLOOR;
  // ---- reusable poses ----
  const STAND = { torso: 180, legN: [0, 0, 90], legF: [1, 1, 90], armN: [6, 4], armF: [-4, -2] };
  const ATH = { torso: 160, legN: [36, -14, 90], legF: [32, -16, 90], armN: [30, 80], armF: [22, 70] };
  const DIP = { torso: 140, legN: [55, -20, 90], legF: [52, -22, 90], armN: [-50, -40], armF: [-45, -35] };
  const AIR = { torso: 180, legN: [4, 0, 25], legF: [-3, -3, 25], armN: [150, 158], armF: [156, 164], lift: 12 };
  const LAND = { torso: 148, legN: [50, -18, 90], legF: [47, -20, 90], armN: [60, 85], armF: [52, 80] };
  const RUN_A = { torso: 162, legN: [70, 10, 95], legF: [-25, -70, 60], armN: [-45, 30], armF: [55, 150] };
  const RUN_B = { torso: 162, legN: [-25, -70, 60], legF: [70, 10, 95], armN: [55, 150], armF: [-45, 30] };
  const WALK_A = { torso: 180, legN: [22, 5, 90], legF: [-18, -25, 110], armN: [-15, -5], armF: [18, 30] };
  const WALK_B = { torso: 180, legN: [-18, -25, 110], legF: [22, 5, 90], armN: [18, 30], armF: [-15, -5] };
  const m = (base, extra) => Object.assign({}, base, extra);
  const SHUF_W = { front: true, torso: 180, legN: [32, -6], legF: [-32, 6], armN: [55, 25], armF: [-55, -25] };
  const SHUF_N = { front: true, torso: 180, legN: [20, -4], legF: [-20, 4], armN: [55, 25], armF: [-55, -25] };

  // seated machine baseline (hip explicit)
  const SEAT = (extra) => Object.assign({ hip: [44, 107], torso: 180, legN: [90, 0, 90], legF: [88, 2, 90] }, extra);

  const list = [
    /* ================= CARDIO / GAME ================= */
    {
      id: 'aerobic', name: 'Easy aerobic: bike / elliptical / incline walk', cat: 'cardio', log: 'cardio', rest: 0,
      purpose: 'Builds your aerobic base so you recover faster between hard efforts in a game. Low impact — no running required.',
      steps: ['Pick a machine: stationary bike (first choice), elliptical, or treadmill incline walk.', 'Bike: set the seat so your knee is slightly bent at the bottom of the pedal stroke.', 'Settle into a conversational pace — about RPE 3–4/10. You should be able to speak in full sentences.', 'Keep a steady, smooth rhythm (bike ~75–90 rpm, whatever feels comfortable).', 'Stay at the same easy effort for the whole session — it should feel almost too easy.'],
      mistakes: ['Drifting into a hard effort — this turns recovery into fatigue.', 'Seat too low (knee pain) or too high (hips rocking).', 'Gripping the handles tightly — keep a relaxed, open-hand grip to protect your right elbow.'],
      mods: ['Incline walk: 6–10% incline at a brisk but comfortable speed, hands off the rails if possible.', 'Elliptical: light resistance; let the arms swing lightly rather than pushing/pulling hard.', 'Tired or sore: cut the duration, keep the intensity easy.'],
      frames: [
        { label: 'Bike', pose: { hip: [40, 74], torso: 152, legN: [75, -15, 95], legF: [25, 5, 80], armN: [55, 45], armF: [50, 40] }, props: [{ t: 'bike' }], noFloor: true },
        { label: 'Incline walk', pose: m(WALK_A, { torso: 172, x: 58, lift: 5 }), props: [{ t: 'incline' }, { t: 'text', x: 92, y: 110, s: '6–10%', c: 'muted' }], noFloor: true, arrows: [{ a: [30, 34], b: [80, 26], c: -4 }] }
      ]
    },
    {
      id: 'bike_warmup', name: 'Bike warm-up', cat: 'cardio', log: 'cardio', rest: 0,
      purpose: 'Raises body temperature and prepares the hips, knees and ankles before strength or conditioning work.',
      steps: ['Start very easy for 2 minutes.', 'Gradually increase resistance or cadence every minute.', 'Finish at a moderate effort (RPE ~5/10) — warm, not tired.'],
      mistakes: ['Starting hard.', 'Skipping it when short on time — shorten the session instead.'],
      mods: ['Elliptical or incline walk are fine alternatives.'],
      frames: [
        { label: 'Easy start', pose: { hip: [40, 74], torso: 160, legN: [75, -15, 95], legF: [25, 5, 80], armN: [60, 45], armF: [55, 40] }, props: [{ t: 'bike' }, { t: 'text', x: 92, y: 24, s: 'RPE 2–3', c: 'muted' }], noFloor: true },
        { label: 'Build to moderate', pose: { hip: [40, 74], torso: 152, legN: [25, 5, 80], legF: [75, -15, 95], armN: [55, 45], armF: [50, 40] }, props: [{ t: 'bike' }, { t: 'text', x: 92, y: 24, s: 'RPE ~5', c: 'acc' }], noFloor: true }
      ]
    },
    {
      id: 'bike_intervals', name: 'Bike intervals', cat: 'cardio', log: 'intervals', rest: 120,
      purpose: 'Improves repeated-effort capacity — your ability to go hard, recover, and go again, like the end of a basketball possession.',
      steps: ['Warm up for 8 minutes, finishing at a moderate effort.', 'Work interval: raise resistance/cadence to the prescribed effort (e.g. RPE 6–7 = hard but controlled; you could keep going).', 'Recovery: drop to very easy spinning for the prescribed time.', 'Repeat for the prescribed number of rounds. Use the rest timer for recoveries.', 'Cool down for 5 minutes of easy spinning.'],
      mistakes: ['Going all-out on the first interval and fading.', 'Resistance so high your cadence collapses.', 'Skipping the cool-down.'],
      mods: ['Feeling flat: do fewer rounds or lengthen the recovery.', 'Elliptical works if the bike is unavailable — avoid rowing machines (hard gripping) unless your elbow is cleared.'],
      frames: [
        { label: 'Work', pose: { hip: [40, 74], torso: 140, legN: [75, -15, 95], legF: [25, 5, 80], armN: [70, 40], armF: [65, 35] }, props: [{ t: 'bike' }, { t: 'text', x: 92, y: 22, s: 'RPE 6–7', c: 'acc' }], noFloor: true },
        { label: 'Recover', pose: { hip: [40, 74], torso: 165, legN: [25, 5, 80], legF: [75, -15, 95], armN: [50, 45], armF: [45, 40] }, props: [{ t: 'bike' }, { t: 'text', x: 92, y: 22, s: 'Very easy', c: 'muted' }], noFloor: true }
      ]
    },
    {
      id: 'court_shuttle', name: 'Court shuttles (controlled)', cat: 'agility', log: 'reps', rest: 60,
      purpose: 'Basketball-specific repeated efforts with acceleration, deceleration and turning — introduced only once bike intervals are well tolerated.',
      steps: ['Start on the baseline in an athletic stance.', 'Accelerate to the free-throw line (or half court) at the prescribed effort (≈70–80%, never all-out early on).', 'Decelerate with short choppy steps, sink your hips, touch the line, and return.', 'Walk back and rest for the prescribed time before the next rep.'],
      mistakes: ['Sprinting flat out before your body is ready.', 'Stopping on a straight leg — absorb with bent knees and hips.', 'Cutting the rest short.'],
      mods: ['Replace with bike intervals if knees, shins or Achilles are irritated.', 'Shorten the distance (baseline to free-throw line).'],
      frames: [{
        label: 'Top view', noFloor: true, raw: () => `<rect x="8" y="22" width="104" height="96" rx="4" class="court"/><line x1="8" y1="70" x2="112" y2="70" class="courtl"/><rect x="38" y="22" width="44" height="30" class="courtl"/>` +
          H.arrow([52, 26], [52, 64], {}) + H.arrow([68, 64], [68, 28], { dash: true }) + H.txt(60, 128, 'Baseline → line → back', 'muted') + `<circle cx="60" cy="26" r="4" class="ball"/>`
      }, { label: 'Decelerate', pose: { torso: 165, legN: [55, 25, 90], legF: [-10, -25, 90], armN: [40, 80], armF: [-20, 30] }, arrows: [{ a: 'hip', ao: [-30, -20], b: 'hip', bo: [-8, -20], m: 1 }] }]
    },
    {
      id: 'cooldown_walk', name: 'Cool-down walk', cat: 'cardio', log: 'cardio', rest: 0,
      purpose: 'Brings your heart rate down gradually and helps you transition into recovery.',
      steps: ['Walk at an easy pace for about 5 minutes.', 'Breathe slowly through the nose if you can.', 'Finish with a drink of water.'],
      mistakes: ['Sitting straight down after hard efforts.'], mods: ['Easy spinning on a bike also works.'],
      frames: [{ label: 'Stride', pose: WALK_A }, { label: 'Stride', pose: WALK_B }]
    },
    {
      id: 'walk_easy', name: 'Comfortable walk (optional)', cat: 'cardio', log: 'cardio', rest: 0,
      purpose: 'Gentle movement on rest days to help you feel loose — completely optional.',
      steps: ['Walk at a relaxed pace for 10–30 minutes.', 'This should not feel like training.'], mistakes: ['Turning it into a hard hike.'], mods: ['Skip it if you feel you need full rest.'],
      frames: [{ label: 'Easy pace', pose: WALK_A }, { label: 'Easy pace', pose: WALK_B }]
    },
    {
      id: 'game_warmup', name: 'Progressive game warm-up', cat: 'game', log: 'check', rest: 0,
      purpose: 'Prepares your muscles, joints and nervous system for the speed of a game so you start sharp and lower your injury risk.',
      steps: ['2–3 min: easy jog, brisk walk or easy shuffles around the court.', 'Leg swings: 10 front-to-back and 10 side-to-side per leg.', 'Walking lunges with an overhead reach: 5 per side.', 'Lateral shuffles: 2 widths of the court, easy pace.', 'High-knee marches → A-skips: 2 lengths.', 'Easy carioca: 2 lengths.', 'Gradually build the speed of your movements over the last few minutes.'],
      mistakes: ['Going straight into full-speed play.', 'Static stretching for long periods right before playing.', 'Rushing — this takes 8–12 minutes.'],
      mods: ['Shoot around between drills if time is short.', 'If anything feels tight or painful, keep it easy and extend the warm-up.'],
      frames: [
        { label: 'March / A-skip', pose: { torso: 178, legN: [95, 0, 95], legF: [0, 0, 70], armN: [-30, 10], armF: [60, 150] }, arrows: [{ a: 'kneeN', ao: [6, 20], b: 'kneeN', bo: [6, 2], m: 1 }] },
        { label: 'Lateral lunge', pose: { front: true, torso: 180, legN: [55, -5], legF: [-12, -12], armN: [20, -30], armF: [-20, 30] }, arrows: [{ a: [40, 30], b: [80, 30], both: true, m: 1 }] }
      ]
    },
    {
      id: 'accel_build', name: 'Controlled accelerations', cat: 'agility', log: 'reps', rest: 60,
      purpose: 'Reintroduces quick starts gradually so your hamstrings, calves and Achilles are ready for game speed.',
      steps: ['Start in an athletic stance.', 'Lean slightly forward and push the ground back behind you with short, quick steps.', 'Build to the prescribed effort (≈60–75% early on) over 10–15 m.', 'Gradually slow down over another 10 m — never stop abruptly.', 'Walk back to recover.'],
      mistakes: ['Going all-out in the first reps.', 'Standing straight up immediately.', 'Overstriding (reaching out in front of the body).'],
      mods: ['Keep effort ≤60% if legs feel heavy.', 'Do them as a fast walk-to-jog if any lower-limb pain.'],
      frames: [{ label: 'Lean & push', pose: m(RUN_A, { torso: 145 }), arrows: [{ a: 'toeF', ao: [-2, -2], b: 'toeF', bo: [-18, -2], m: 1 }] }, { label: 'Rise gradually', pose: RUN_B, arrows: [{ a: [30, 20], b: [90, 20] }] }]
    },
    {
      id: 'submax_jumps', name: 'Submaximal warm-up jumps', cat: 'plyo', log: 'reps', rest: 30,
      purpose: 'A few easy jumps prime the legs for play without adding fatigue.',
      steps: ['Stand tall, feet hip-width.', 'Dip slightly and jump at roughly 50–70% effort.', 'Land softly on both feet with knees bent and tracking over your toes.', 'Reset fully between jumps.'],
      mistakes: ['Max-effort jumps before the game.', 'Landing with straight legs or knees caving in.'], mods: ['Skip if your knees, Achilles or calves are sore.'],
      frames: [{ label: 'Easy dip', pose: m(DIP, { torso: 150, legN: [40, -15, 90], legF: [38, -17, 90] }) }, { label: '≈60% effort', pose: m(AIR, { lift: 9 }), arrows: [{ a: 'hip', ao: [24, 10], b: 'hip', bo: [24, -10] }] }]
    },
    {
      id: 'game', name: 'Basketball game', cat: 'game', log: 'game', rest: 0,
      purpose: 'Skill development and game conditioning. Log the game afterwards so you can see your second-half fatigue improve over time.',
      steps: ['Complete the progressive warm-up.', 'Hydrate before and during play.', 'Pace yourself: sub out or take it easier briefly rather than going until you are completely spent.', 'Finish with a 5-minute cool-down walk.', 'Log the game in HoopLab (energy, RPE, first/second half feel, any pain).'],
      mistakes: ['Skipping the warm-up.', 'Playing through sharp or worsening pain.', 'Hanging on the rim or forceful ball gripping with your right elbow before you are cleared.'],
      mods: ['Yellow readiness: play, but consider shorter stints and longer breaks.', 'Red readiness: consider sitting out or playing very light.'],
      frames: [{ label: 'Play', pose: { torso: 160, legN: [45, -10, 90], legF: [20, -30, 90], armN: [35, 10], armF: [60, 120] }, props: [{ t: 'ball', at: 'handN', off: [3, 12], front: true }] }, { label: 'Pace & recover', pose: m(WALK_A, { torso: 176 }), props: [{ t: 'hoop', x: 100, y: 32 }] }]
    },
    /* ================= MOBILITY ================= */
    {
      id: 'hip_mobility', name: 'Half-kneeling hip flexor stretch', cat: 'mobility', log: 'check', rest: 0,
      purpose: 'Opens the front of the hip so you can extend fully when sprinting and jumping, and reduces the stiffness that builds from sitting.',
      steps: ['Kneel on one knee (use a pad), front foot flat, both knees at about 90°.', 'Squeeze the glute of the kneeling leg and tuck your pelvis slightly.', 'Shift your hips gently forward until you feel a stretch at the front of the back hip.', 'Optional: reach the same-side arm overhead.', 'Hold 30–45 s per side, breathing slowly. 1–2 rounds.'],
      mistakes: ['Arching the lower back instead of tucking the pelvis.', 'Lunging too far forward.'], mods: ['Kneel on a folded towel or pad.', 'Hold onto a bench with your LEFT hand for balance if needed.'],
      frames: [
        { label: 'Set up', pose: { torso: 180, legN: [85, 0, 90], legF: [-8, -90, -90], armN: [6, 4], armF: [-4, -2] } },
        { label: 'Shift & reach', pose: { torso: 186, legN: [70, -15, 90], legF: [-30, -95, -90], armN: [6, 4], armF: [160, 165] }, arrows: [{ a: 'hip', ao: [-12, 18], b: 'hip', bo: [6, 18], m: 1 }] }
      ]
    },
    {
      id: 'ankle_mobility', name: 'Knee-to-wall ankle mobility', cat: 'mobility', log: 'check', rest: 0,
      purpose: 'Improves ankle dorsiflexion for deeper squats, better landings and quicker change of direction.',
      steps: ['Half-kneel facing a wall, front foot a few inches from it.', 'Keeping the heel down, drive the knee forward over the middle toes toward the wall.', 'Pause 2 s, then return.', '10 reps per side. Move the foot back slightly as it gets easier.'],
      mistakes: ['Letting the heel lift.', 'Knee collapsing inward.'], mods: ['Do it standing with hands on the wall if kneeling is uncomfortable.'],
      frames: [
        { label: 'Start', pose: { x: 54, torso: 180, legN: [85, 0, 90], legF: [-8, -90, -90], armN: [60, 80], armF: [55, 75] }, props: [{ t: 'wall', x: 100 }] },
        { label: 'Knee to wall', pose: { x: 54, torso: 175, legN: [90, 25, 90], legF: [-15, -95, -90], armN: [60, 85], armF: [55, 80] }, props: [{ t: 'wall', x: 100 }], arrows: [{ a: 'kneeN', ao: [-14, -12], b: 'kneeN', bo: [2, -12], m: 1 }] }
      ]
    },
    /* ---- moving stretches (before training) ---- */
    {
      id: 'dyn_leg_swing', name: 'Leg swings', cat: 'mobility', log: 'check', rest: 0, hold: '10 swings per leg',
      purpose: 'Loosens the hamstrings and the front of the hip with movement, so your legs feel free before you squat, jump or run.',
      steps: ['Stand side-on to a wall or rack. Rest your LEFT hand on it for balance.', 'Stand tall on one leg and swing the other leg forward and back like a pendulum.', 'Start small. Let each swing go a little higher as it loosens.', 'Keep your chest tall. The leg moves, the back does not.', '10 swings, then turn around and do the other leg.'],
      mistakes: ['Kicking as high as you can from the first rep.', 'Leaning back and forth with the swing.'], mods: ['Tight hamstrings: bend the knee a little on the way forward.', 'Turn to face the wall and swing the leg side to side across your body for the inner thigh.'],
      frames: [
        { label: 'Swing forward', pose: { x: 52, torso: 180, legF: [0, 0, 90], legN: [62, 58, 110], armN: [-20, -10], armF: [70, 85] }, props: [{ t: 'wall', x: 104 }], arrows: [{ a: 'ankleN', ao: [-22, 22], b: 'ankleN', bo: [0, -10], c: -8, m: 1 }] },
        { label: 'Swing back', pose: { x: 52, torso: 176, legF: [0, 0, 90], legN: [-32, -55, 60], armN: [20, 15], armF: [70, 85] }, props: [{ t: 'wall', x: 104 }], arrows: [{ a: 'ankleN', ao: [24, 14], b: 'ankleN', bo: [2, -8], c: 8, m: 1 }] }
      ]
    },
    {
      id: 'dyn_lunge_reach', name: 'Reverse lunge with reach', cat: 'mobility', log: 'check', rest: 0, hold: '5 per side, slow',
      purpose: 'Opens the hip flexors and quads of the back leg while warming up the front leg. A moving version of the hip flexor stretch.',
      steps: ['Stand tall, feet hip-width.', 'Step one foot back into a long lunge and lower the back knee toward the floor.', 'Squeeze the glute of the back leg and reach both arms up to the ceiling.', 'Pause for 2 seconds. You should feel the front of the back hip open.', 'Push through the front foot to stand. Alternate sides, 5 each.'],
      mistakes: ['Arching the lower back to reach higher.', 'Front knee caving inward.', 'Rushing. The pause is where it works.'], mods: ['Shorter step and a higher back knee if your knees complain.', 'Hands on hips instead of overhead if your shoulders are tight.'],
      frames: [
        { label: 'Stand tall', pose: m(STAND, {}) },
        { label: 'Step back, reach up', pose: { torso: 180, legN: [78, 2, 90], legF: [-28, -78, 10], armN: [172, 176], armF: [166, 170] }, arrows: [{ a: 'handN', ao: [12, 14], b: 'handN', bo: [12, -6], m: 1 }, { a: 'hip', ao: [-16, 8], b: 'hip', bo: [-2, 8], m: 1 }] }
      ]
    },
    {
      id: 'dyn_squat_pry', name: 'Deep squat hold', cat: 'mobility', log: 'check', rest: 0, hold: '5 slow squats, 5 s at the bottom',
      purpose: 'Opens the hips, inner thighs and ankles in the exact position you squat and land in. Good for thick, tight legs.',
      steps: ['Feet a little wider than shoulder-width, toes turned out slightly.', 'Sink slowly into the deepest squat you can keep your heels down in.', 'Bring your elbows inside your knees and gently press the knees out.', 'Stay for 5 seconds, shifting your weight a little side to side.', 'Stand up and repeat 5 times.'],
      mistakes: ['Heels lifting.', 'Rounding hard through the lower back.', 'Dropping in fast and bouncing.'], mods: ['Hold a rack or post with your LEFT hand and sit back.', 'Put a small plate under each heel if your ankles are stiff.'],
      frames: [
        { label: 'Sink down', pose: { torso: 158, legN: [102, -38, 90], legF: [100, -40, 90], armN: [48, 118], armF: [46, 120] }, arrows: [{ a: 'hip', ao: [-16, -26], b: 'hip', bo: [-16, -4], m: 1 }] },
        { label: 'Press knees out', pose: { front: true, torso: 180, legN: [68, -28], legF: [-68, 28], armN: [22, -62], armF: [-22, 62] }, arrows: [{ a: 'kneeN', ao: [2, -12], b: 'kneeN', bo: [16, -12], m: 1 }, { a: 'kneeF', ao: [-2, -12], b: 'kneeF', bo: [-16, -12], m: 1 }] }
      ]
    },
    {
      id: 'dyn_arm_circle', name: 'Arm circles and swings', cat: 'mobility', log: 'check', rest: 0, hold: '10 circles each way, then 10 swings',
      purpose: 'Warms the shoulders and opens the chest before pressing and pulling. Nothing is held in the hands, so the elbow is not loaded.',
      steps: ['Stand tall with your arms straight out to the sides.', 'Draw 10 slow circles forward, starting small and growing.', 'Draw 10 circles backward.', 'Then swing both arms open wide and across your chest, like giving yourself a hug, 10 times.', 'Keep your hands relaxed and open throughout.'],
      mistakes: ['Fast, jerky circles.', 'Shrugging the shoulders up to the ears.', 'Making fists.'], mods: ['Smaller circles if a shoulder pinches.', 'If the right elbow is sore, do the circles with that arm slightly bent and relaxed.'],
      frames: [
        { label: 'Circles', pose: { front: true, torso: 180, legN: [8, 2], legF: [-8, -2], armN: [90, 90], armF: [-90, -90] }, arrows: [{ a: 'handN', ao: [2, -12], b: 'handN', bo: [2, 12], c: -12, m: 1 }, { a: 'handF', ao: [-2, -12], b: 'handF', bo: [-2, 12], c: 12, m: 1 }] },
        { label: 'Open wide, then hug', pose: { front: true, torso: 180, legN: [8, 2], legF: [-8, -2], armN: [105, 125], armF: [-105, -125] }, arrows: [{ a: [84, 62], b: [66, 70], m: 1 }, { a: [36, 62], b: [54, 70], m: 1 }] }
      ]
    },
    {
      id: 'dyn_wall_slide', name: 'Wall slides', cat: 'mobility', log: 'check', rest: 0, hold: '8 slow reps',
      purpose: 'Gets the shoulder blades and upper back moving so pressing and pulling feel smoother.',
      steps: ['Stand with your back, head and hips against a wall, feet a small step forward.', 'Raise your arms into a "W": elbows bent, backs of the arms resting lightly on the wall.', 'Slide your arms up toward a "Y" as far as you can while keeping your ribs down.', 'Slide back down to the "W" and squeeze your shoulder blades gently.', '8 slow reps. Nothing here should load the right elbow.'],
      mistakes: ['Arching the lower back off the wall.', 'Forcing the arms flat against the wall.'], mods: ['Arms a little in front of the wall if your shoulders are tight.', 'Lie on your back on the floor and do the same movement.'],
      frames: [
        { label: '"W"', pose: { front: true, torso: 180, legN: [8, 2], legF: [-8, -2], armN: [72, 172], armF: [-72, -172] } },
        { label: 'Slide up to "Y"', pose: { front: true, torso: 180, legN: [8, 2], legF: [-8, -2], armN: [140, 160], armF: [-140, -160] }, arrows: [{ a: 'handN', ao: [10, 14], b: 'handN', bo: [10, -4], m: 1 }, { a: 'handF', ao: [-10, 14], b: 'handF', bo: [-10, -4], m: 1 }] }
      ]
    },
    /* ---- held stretches (after training) ---- */
    {
      id: 'st_couch', name: 'Couch stretch (quads)', cat: 'mobility', log: 'check', rest: 0, hold: '30–45 s per side',
      purpose: 'The strongest stretch for the quads and hip flexors, which do most of the work when you squat, jump and play. No hands needed.',
      steps: ['Kneel in front of a bench with a pad under your knee.', 'Place the top of your back foot on the bench behind you. Front foot flat on the floor.', 'Squeeze the glute of the back leg and tuck your pelvis under.', 'Bring your chest up tall until you feel a strong stretch down the front of the back thigh.', 'Breathe slowly for 30–45 seconds. Switch sides.'],
      mistakes: ['Arching the lower back instead of tucking the pelvis.', 'Forcing through knee pain.', 'Holding your breath.'], mods: ['Too strong: keep the back foot on the floor (the half-kneeling hip flexor stretch).', 'Lean forward onto your front thigh to ease it.', 'Standing version: hold a rack with your LEFT hand and rest the back foot on a bench behind you.'],
      frames: [
        { label: 'Back foot on the bench', pose: { x: 66, torso: 160, legN: [84, 0, 90], legF: [-14, -150, -110], armN: [40, 70], armF: [38, 72] }, props: [{ t: 'box', x: 22, w: 24, h: 26 }] },
        { label: 'Tuck and sit tall', pose: { x: 66, torso: 180, legN: [84, 0, 90], legF: [-16, -152, -110], armN: [-10, 30], armF: [-8, 32] }, props: [{ t: 'box', x: 22, w: 24, h: 26 }], arrows: [{ a: 'sh', ao: [16, 4], b: 'sh', bo: [6, -10], c: 6, m: 1 }] }
      ]
    },
    {
      id: 'st_hamstring', name: 'Hamstring stretch, heel on a step', cat: 'mobility', log: 'check', rest: 0, hold: '30–45 s per side',
      purpose: 'Lengthens the hamstrings after squats, RDLs, jumping and running, without rounding your back or gripping anything.',
      steps: ['Rest one heel on a low step or bench, leg straight, toes pointing up.', 'Hands on your hips. Stand tall on the other leg.', 'Push your hips back and tip your chest forward with a flat back.', 'Stop when you feel the stretch in the back of the raised thigh.', 'Breathe slowly for 30–45 seconds. Switch sides.'],
      mistakes: ['Rounding the back to get lower.', 'Locking the knee hard.', 'Bouncing.'], mods: ['Use a lower step, or the floor, if it is too strong.', 'Soften the raised knee slightly if you feel it behind the knee rather than in the thigh.'],
      frames: [
        { label: 'Heel up, stand tall', pose: { x: 44, torso: 178, legF: [0, 0, 90], legN: [50, 50, 150], armN: [-28, 48], armF: [-26, 50] }, props: [{ t: 'box', x: 70, w: 26, h: 16 }] },
        { label: 'Hips back, chest forward', pose: { x: 44, torso: 138, legF: [-6, -6, 90], legN: [46, 46, 150], armN: [-10, 60], armF: [-8, 62] }, props: [{ t: 'box', x: 70, w: 26, h: 16 }], arrows: [{ a: 'hip', ao: [-6, -12], b: 'hip', bo: [-22, -12], m: 1 }] }
      ]
    },
    {
      id: 'st_calf', name: 'Calf stretch on a step', cat: 'mobility', log: 'check', rest: 0, hold: '30 s straight knee + 30 s bent knee, per side',
      purpose: 'Calves and Achilles tendons take every jump, landing and push-off. Straight knee reaches the upper calf, bent knee the lower calf.',
      steps: ['Stand on a step with the ball of one foot on the edge. Hold a rail lightly with your LEFT hand.', 'Let that heel sink slowly below the step with the knee straight.', 'Hold 30 seconds, breathing slowly.', 'Now bend that knee a little and hold another 30 seconds. The stretch moves lower.', 'Switch sides.'],
      mistakes: ['Dropping fast or bouncing at the bottom.', 'Letting the foot roll outward.'], mods: ['On the floor: stand in a long stride, back heel down, and lean your hips forward.', 'If your Achilles is sore, keep it gentle and skip the bent-knee part.'],
      frames: [
        { label: 'Heel down, knee straight', pose: { x: 50, lift: 7, torso: 180, legN: [0, 0, 118], legF: [30, -22, 90], armN: [8, 4], armF: [60, 80] }, props: [{ t: 'box', x: 51, w: 46, h: 11 }], arrows: [{ a: 'ankleN', ao: [-12, -10], b: 'ankleN', bo: [-12, 4], m: 1 }] },
        { label: 'Then knee bent', pose: { x: 50, lift: 7, torso: 176, legN: [22, -22, 122], legF: [34, -24, 90], armN: [8, 4], armF: [60, 80] }, props: [{ t: 'box', x: 51, w: 46, h: 11 }], arrows: [{ a: 'kneeN', ao: [4, -12], b: 'kneeN', bo: [16, -8], m: 1 }] }
      ]
    },
    {
      id: 'st_figure4', name: 'Seated figure-4 (glutes)', cat: 'mobility', log: 'check', rest: 0, hold: '30–45 s per side',
      purpose: 'Stretches the glutes and the deep hip rotators, which tighten up from squatting, jumping and defensive slides.',
      steps: ['Sit tall on a bench with both feet flat.', 'Cross one ankle over the opposite knee so your legs make a "4".', 'Let the raised knee relax down toward the floor.', 'Keep your back flat and lean your chest forward until you feel the stretch deep in the hip.', 'Breathe slowly for 30–45 seconds. Switch sides.'],
      mistakes: ['Rounding the back instead of leaning from the hips.', 'Pushing the knee down hard with your hand.'], mods: ['Sit more upright if it is too strong.', 'On the floor: lie on your back with the same leg position and rest the lower foot on a wall.'],
      frames: [
        { label: 'Ankle over knee', pose: { hip: [46, 106], torso: 178, legF: [90, 0, 90], legN: [142, 35, 90], armN: [40, 70], armF: [38, 72] }, props: [{ t: 'bench', x: 22, y: 113, w: 40 }] },
        { label: 'Lean forward, flat back', pose: { hip: [46, 106], torso: 142, legF: [90, 0, 90], legN: [142, 35, 90], armN: [30, 60], armF: [28, 62] }, props: [{ t: 'bench', x: 22, y: 113, w: 40 }], arrows: [{ a: 'head', ao: [-8, -16], b: 'head', bo: [8, -12], c: -4, m: 1 }] }
      ]
    },
    {
      id: 'st_adductor', name: 'Side lunge stretch (inner thigh)', cat: 'mobility', log: 'check', rest: 0, hold: '30 s per side',
      purpose: 'Opens the inner thighs (adductors), which work hard in wide squats, lateral slides and changes of direction.',
      steps: ['Stand with your feet wide, toes pointing forward. Hands on your hips.', 'Bend one knee and shift your hips toward that side.', 'Keep the other leg straight with the whole foot on the floor.', 'Sit your hips back slightly until you feel the stretch along the inside of the straight leg.', 'Hold 30 seconds. Shift to the other side.'],
      mistakes: ['Letting the bent knee cave inward.', 'Lifting the heel of the bent leg.', 'Bouncing.'], mods: ['Narrower stance and less depth if it is too strong.', 'As a warm-up: shift slowly side to side without holding.'],
      frames: [
        { label: 'Wide stance', pose: { front: true, torso: 180, legN: [30, 26], legF: [-30, -26], armN: [22, -45], armF: [-22, 45] } },
        { label: 'Shift to one side', pose: { front: true, x: 68, torso: 180, legN: [58, -12], legF: [-44, -44], armN: [22, -45], armF: [-22, 45] }, arrows: [{ a: 'hip', ao: [-14, -22], b: 'hip', bo: [6, -22], m: 1 }] }
      ]
    },
    {
      id: 'st_childs', name: "Child's pose", cat: 'mobility', log: 'check', rest: 0, hold: '45–60 s',
      purpose: 'A resting stretch for the lower back, lats and hips. Your arms simply rest on the floor, so nothing is loaded.',
      steps: ['Kneel on a mat with your knees apart and big toes together.', 'Sit your hips back toward your heels.', 'Fold forward and rest your chest between your thighs.', 'Let your arms rest forward on the floor, palms down and relaxed. Do not push through the hands.', 'Breathe slowly into your lower back for 45–60 seconds.'],
      mistakes: ['Pressing hard into the hands.', 'Holding tension in the shoulders.'], mods: ['Put a pad between your hips and heels if your knees are stiff.', 'If the right elbow or wrist is uncomfortable, rest that arm by your side.'],
      frames: [
        { label: 'Kneel', pose: { ground: 'all', torso: 180, legN: [0, -90, -90], legF: [2, -88, -90], armN: [6, 4], armF: [-4, -2] } },
        { label: 'Sit back and fold', pose: { ground: 'all', torso: 76, headA: 84, legN: [56, -90, -90], legF: [58, -88, -90], armN: [86, 90], armF: [82, 86] }, arrows: [{ a: 'hip', ao: [8, -22], b: 'hip', bo: [-8, -14], m: 1 }] }
      ]
    },
    {
      id: 'st_chest', name: 'Chest opener, hands behind head', cat: 'mobility', log: 'check', rest: 0, hold: '30 s, twice',
      purpose: 'Opens the chest and the front of the shoulders after pressing, with no weight through the hands or elbows.',
      steps: ['Sit or stand tall.', 'Rest your fingertips lightly behind your head. Do not pull on your neck.', 'Draw your elbows wide and gently back.', 'Lift your chest and squeeze your shoulder blades together.', 'Breathe slowly for 30 seconds. Relax, then repeat once.'],
      mistakes: ['Pushing the head forward.', 'Arching the lower back to fake the stretch.'], mods: ['Lie on your back along a rolled towel with your arms out to the sides, palms up, and let gravity do it.', 'If bending the right elbow fully is uncomfortable, let that arm hang and open only the chest.'],
      frames: [
        { label: 'Fingertips behind head', pose: { front: true, torso: 180, legN: [8, 2], legF: [-8, -2], armN: [150, -77], armF: [-150, 77] } },
        { label: 'Elbows wide and back', pose: { front: true, torso: 180, legN: [8, 2], legF: [-8, -2], armN: [110, -100], armF: [-110, 100] }, arrows: [{ a: 'elbowN', ao: [-8, -10], b: 'elbowN', bo: [8, -10], m: 1 }, { a: 'elbowF', ao: [8, -10], b: 'elbowF', bo: [-8, -10], m: 1 }] }
      ]
    },
    {
      id: 'st_cross_body', name: 'Cross-body shoulder stretch', cat: 'mobility', log: 'check', rest: 0, hold: '30 s per side',
      purpose: 'Stretches the back of the shoulder after rows and pulldowns.',
      steps: ['Stand tall and bring one arm straight across your chest.', 'Hook the other forearm behind it, above the elbow. Hook, do not grip.', 'Gently draw the arm closer to your chest.', 'Keep the shoulder down, away from your ear.', 'Hold 30 seconds. Switch sides.'],
      mistakes: ['Pulling on the elbow joint itself.', 'Twisting the body instead of moving the arm.', 'Gripping hard with the helping hand.'], mods: ['When the right arm is the helper, keep it relaxed and use only light pressure.', 'Skip the side that bothers your elbow.'],
      frames: [
        { label: 'Arm across', pose: { front: true, torso: 180, legN: [8, 2], legF: [-8, -2], armN: [-88, -90], armF: [-6, -4] } },
        { label: 'Hook and draw in', pose: { front: true, torso: 180, legN: [8, 2], legF: [-8, -2], armN: [-88, -90], armF: [22, 172] }, arrows: [{ a: 'elbowN', ao: [2, 12], b: 'elbowN', bo: [-10, 12], m: 1 }] }
      ]
    },
    /* ================= LOWER BODY STRENGTH ================= */
    {
      id: 'bw_squat', name: 'Bodyweight squat', cat: 'lower', log: 'reps', rest: 60,
      purpose: 'Grooves the squat pattern and builds the leg strength base for jumping.',
      steps: ['Feet about shoulder-width, toes slightly out.', 'Arms forward for balance; brace your trunk.', 'Sit hips back and down; knees track over your toes.', 'Go to a comfortable depth with a neutral back.', 'Drive through the whole foot to stand.'],
      mistakes: ['Knees caving in.', 'Heels lifting.', 'Rounding the lower back at the bottom.'], mods: ['Squat to a bench/box to control depth.'],
      frames: [{ label: 'Start', pose: m(STAND, { armN: [90, 90], armF: [86, 86] }) }, { label: 'Bottom', pose: { torso: 150, legN: [80, -30, 90], legF: [78, -32, 90], armN: [100, 95], armF: [96, 92] }, arrows: [{ a: 'hip', ao: [-14, -30], b: 'hip', bo: [-14, -6], m: 1 }] }]
    },
    {
      id: 'goblet_squat', name: 'Goblet squat', cat: 'lower', log: 'strength', rest: 90,
      purpose: 'Builds quad and glute strength — the engine for jumping and driving to the basket — with an easy-to-learn, back-friendly position.',
      steps: ['Hold a dumbbell or kettlebell vertically against your chest, elbows tucked.', 'Feet about shoulder-width, toes slightly turned out.', 'Brace your trunk, then sit down between your hips, knees tracking over toes.', 'Lower to a depth you can control with a neutral spine.', 'Drive up through the whole foot. Leave 2–3 reps in reserve.'],
      mistakes: ['Knees caving inward.', 'Heels lifting / weight on toes.', 'Rounding the back at the bottom.', 'Squeezing the weight with a hard grip — cradle it against your chest instead.'],
      mods: ['Elbow irritated by holding the weight: use bodyweight, a light weight cradled in both palms, or a Smith/leg-press machine.', 'Limited depth: squat to a box.'],
      frames: [{ label: 'Start', pose: m(STAND, { armN: [22, 150], armF: [20, 152] }), props: [{ t: 'kb', at: 'handN', off: [2, 8], front: true }] },
      { label: 'Bottom', pose: { torso: 150, legN: [80, -30, 90], legF: [78, -32, 90], armN: [45, 160], armF: [43, 162] }, props: [{ t: 'kb', at: 'handN', off: [2, 8], front: true }], arrows: [{ a: 'hip', ao: [-14, -30], b: 'hip', bo: [-14, -6], m: 1, both: true }] }]
    },
    {
      id: 'squat_heavy', name: 'Squat (Smith machine or leg press)', cat: 'lower', log: 'strength', rest: 150,
      purpose: 'Heavier squats build the leg strength behind your jump. Paired with jumps right after (complex training), this is the main vertical-jump builder in your plan.',
      steps: ['Smith machine: bar across your upper back, feet slightly forward, about shoulder-width.', 'Hold the bar loosely, thumbs over the top, wrists straight. Your back holds the weight, not your hands.', 'Brace, then sit down until thighs are about parallel or as deep as you control.', 'Drive up powerfully through the whole foot.', 'Leave the prescribed reps in reserve. Never grind to failure.'],
      mistakes: ['Squeezing the bar hard (stresses the elbow).', 'Knees caving in.', 'Bouncing out of the bottom.', 'Going to failure; it slows recovery for the next vertical day.'],
      mods: ['Leg press if holding the bar bothers your right elbow: same sets and reps, no gripping needed.', 'Goblet squat with a lighter weight if no machine is free.'],
      frames: [{ label: 'Start', pose: m(STAND, { armN: [-35, 170], armF: [-33, 172] }), props: [{ t: 'barbell', at: 'sh', front: true }] },
        { label: 'Bottom', pose: { torso: 145, legN: [82, -30, 90], legF: [80, -32, 90], armN: [-5, 150], armF: [-3, 152] }, props: [{ t: 'barbell', at: 'sh', front: true }], arrows: [{ a: 'hip', ao: [-16, -28], b: 'hip', bo: [-16, -4], m: 1, both: true }] }]
    },
    {
      id: 'rdl', name: 'Romanian deadlift (dumbbells)', cat: 'lower', log: 'strength', rest: 90,
      purpose: 'Strengthens hamstrings and glutes — crucial for sprinting, jumping and protecting the hamstrings when you accelerate.',
      steps: ['Stand tall with light dumbbells, soft knees.', 'Push your hips straight back, letting the weights slide close to your thighs.', 'Keep your back flat and shins nearly vertical.', 'Lower until you feel a strong hamstring stretch (usually mid-shin).', 'Drive hips forward to stand tall. Leave 2–3 reps in reserve.'],
      mistakes: ['Rounding the back.', 'Bending the knees into a squat.', 'Letting the weights drift away from the legs.', 'Over-gripping heavy dumbbells — keep loads light enough for a relaxed grip.'],
      mods: ['Elbow or grip limits: use a hip-hinge machine, cable pull-through, or hamstring curl instead; or hold one dumbbell in the left hand only for a lighter version.', 'Use a kettlebell between the feet for a shorter range.'],
      frames: [{ label: 'Start', pose: m(STAND, { legN: [4, -4, 90], legF: [5, -3, 90], armN: [2, 0], armF: [0, -2] }), props: [{ t: 'db', at: 'handN', front: true }] },
      { label: 'Hinge', pose: { torso: 100, legN: [15, -5, 90], legF: [16, -4, 90], armN: [0, 0], armF: [-2, -2] }, props: [{ t: 'db', at: 'handN', front: true }], arrows: [{ a: 'hip', ao: [-4, -10], b: 'hip', bo: [-24, -10], m: 1 }] }]
    },
    {
      id: 'reverse_lunge', name: 'Reverse lunge', cat: 'lower', log: 'strength', rest: 75,
      purpose: 'Single-leg strength and balance for planting, cutting and one-foot takeoffs — easier on the knees than forward lunges.',
      steps: ['Stand tall, hands on hips or holding light dumbbells.', 'Step one foot back and lower until the back knee hovers just above the floor.', 'Front shin stays fairly vertical; torso tall.', 'Push through the front heel to return.', 'Complete all reps on one side, then switch.'],
      mistakes: ['Front knee caving in.', 'Stepping too short (knee shoots forward).', 'Slamming the back knee down.'],
      mods: ['Hold a bench or rack with your left hand for balance.', 'Bodyweight only at first; reduce range if knees are irritated.'],
      frames: [{ label: 'Start', pose: m(STAND, { armN: [-20, 60], armF: [-18, 62] }) }, { label: 'Bottom', pose: { torso: 180, legN: [85, 0, 90], legF: [-25, -100, 35], armN: [-20, 60], armF: [-18, 62] }, arrows: [{ a: 'kneeF', ao: [-6, -24], b: 'kneeF', bo: [-6, -4], m: 1 }] }]
    },
    {
      id: 'calf_raise', name: 'Standing calf raise', cat: 'lower', log: 'strength', rest: 60,
      purpose: 'Strengthens the calves and Achilles tendon — they absorb and produce force on every jump and landing.',
      steps: ['Stand with the balls of your feet on the floor or a step; hold something for balance with your LEFT hand.', 'Rise up as high as you can onto your toes.', 'Pause 1 s at the top.', 'Lower slowly over 2–3 s.'],
      mistakes: ['Bouncing quickly.', 'Rolling onto the outside of the foot.', 'Partial range.'],
      mods: ['Single-leg version as you get stronger.', 'Seated calf raise machine if standing is uncomfortable.', 'Add a dumbbell in the left hand only to protect the right elbow.'],
      frames: [{ label: 'Lowered', pose: m(STAND, {}), props: [] }, { label: 'Up on toes', pose: m(STAND, { legN: [0, 0, 22], legF: [1, 1, 22] }), arrows: [{ a: 'ankleN', ao: [-12, 0], b: 'ankleN', bo: [-12, -16], m: 1 }] }]
    },
    {
      id: 'ham_curl', name: 'Hamstring curl (machine)', cat: 'lower', log: 'strength', rest: 75,
      purpose: 'Directly strengthens the hamstrings at the knee, which helps protect them during sprinting and deceleration.',
      steps: ['Set the machine so your knees line up with its pivot point.', 'Rest your hands lightly on the handles — no hard gripping.', 'Curl your heels toward your glutes in a controlled way.', 'Pause, then lower slowly over 2–3 s.'],
      mistakes: ['Lifting the hips.', 'Swinging the weight.', 'Dropping the weight on the way down.'],
      mods: ['Seated leg curl machine if available.', 'No machine: glute bridge or slider leg curls.'],
      frames: [{ label: 'Start', pose: { hip: [64, 100], torso: -90, headA: -100, legN: [92, 92, 90], legF: [90, 90, 90], armN: [20, -40], armF: [24, -38], face: -1 }, props: [{ t: 'bench', x: 14, y: 108, w: 82 }, { t: 'handle', at: [101, 95], v: 1, front: true }], noFloor: false },
      { label: 'Curl', pose: { hip: [64, 100], torso: -90, headA: -100, legN: [92, 200, 180], legF: [90, 198, 180], armN: [20, -40], armF: [24, -38], face: -1 }, props: [{ t: 'bench', x: 14, y: 108, w: 82 }], arrows: [{ a: 'ankleN', ao: [16, 20], b: 'ankleN', bo: [10, 2], c: 8, m: 1 }] }]
    },
    /* ================= PLYOMETRICS / JUMP ================= */
    {
      id: 'snap_down', name: 'Snap-down landing drill', cat: 'plyo', log: 'reps', rest: 60,
      purpose: 'Teaches you to absorb force quickly in a strong athletic position — the foundation of safe jumping and cutting.',
      steps: ['Stand tall on the balls of your feet, arms overhead.', 'Quickly "snap" down: swing the arms back and drop into a quarter-squat.', 'Land with feet flat, knees over toes, hips back, chest up.', 'Freeze for 2 s in the landing — check your knees are not caving in.', 'Stand up, reset fully, repeat.'],
      mistakes: ['Landing with straight legs.', 'Knees collapsing inward.', 'Loud landings — aim to be quiet.'],
      mods: ['Slow it down at first (a "drop" rather than a "snap").'],
      frames: [{ label: 'Tall', pose: m(STAND, { legN: [0, 0, 40], legF: [1, 1, 40], armN: [158, 164], armF: [164, 170] }) }, { label: 'Snap & stick', pose: LAND, arrows: [{ a: 'hip', ao: [-16, -26], b: 'hip', bo: [-16, -4], m: 1 }] }]
    },
    {
      id: 'pogo', name: 'Low pogo hops', cat: 'plyo', log: 'reps', rest: 75,
      purpose: 'Develops springy, stiff ankles and prepares the Achilles tendon for jumping. Kept LOW amplitude.',
      steps: ['Stand tall, feet hip-width, slight bend in the knees.', 'Hop lightly using mostly your ankles — only a few centimetres off the floor.', 'Land on the balls of your feet and rebound quickly and quietly.', 'Keep knees nearly still; rhythm smooth.', 'Stop the set if form gets sloppy or noisy.'],
      mistakes: ['Hopping high and using the knees too much.', 'Landing on the heels.', 'Continuing when the calves/Achilles feel sore.'],
      mods: ['Replace with fast calf raises if the Achilles or shins are irritated.', 'Do them on a gym floor or turf, not concrete.'],
      frames: [{ label: 'Ground contact', pose: m(STAND, { legN: [6, -4, 50], legF: [7, -3, 50], armN: [-10, 40], armF: [-8, 42] }) }, { label: 'Small hop', pose: m(STAND, { legN: [3, -2, 28], legF: [4, -1, 28], armN: [-10, 40], armF: [-8, 42], lift: 8 }), arrows: [{ a: 'hip', ao: [22, 26], b: 'hip', bo: [22, 8], both: true }] }]
    },
    {
      id: 'squat_jump', name: 'Controlled squat jump', cat: 'plyo', log: 'reps', rest: 90,
      purpose: 'Develops concentric explosive power from a static position. Introduced once landings are solid.',
      steps: ['Lower into a half-squat, arms back, and pause 1–2 s.', 'Jump straight up explosively, swinging the arms.', 'Land softly back into the half-squat and stick it.', 'Reset fully (stand and breathe) before the next rep.'],
      mistakes: ['Bouncing straight into the next rep.', 'Knees caving on landing.', 'Doing too many reps — quality over quantity.'],
      mods: ['Reduce height to ~70% effort.', 'Skip on days with heavy legs or knee/Achilles soreness.'],
      frames: [{ label: 'Pause low', pose: DIP }, { label: 'Jump', pose: AIR, arrows: [{ a: 'hip', ao: [26, 18], b: 'hip', bo: [26, -6] }] }, { label: 'Stick', pose: LAND }]
    },
    {
      id: 'cmj', name: 'Countermovement jump', cat: 'plyo', log: 'reps', rest: 90,
      purpose: 'The classic vertical jump: quick dip and arm swing into an explosive jump. Builds the power you need to get to the rim.',
      steps: ['Stand tall, feet hip-width.', 'Quickly dip into a quarter-squat while swinging the arms back.', 'Immediately reverse: drive the arms up and extend hips, knees and ankles.', 'Land softly in an athletic position and stick it.', 'Rest fully between reps (60–120 s between sets).'],
      mistakes: ['Dipping too deep and slow.', 'Poor arm swing.', 'Stiff, noisy landings.', 'Continuing when jump height drops.'],
      mods: ['Start at ~80% effort.', 'Skip on fatigued legs.'],
      frames: [{ label: 'Tall', pose: STAND }, { label: 'Quick dip', pose: DIP, arrows: [{ a: 'handN', ao: [10, -18], b: 'handN', bo: [-2, 0], c: -6, m: 1 }] }, { label: 'Explode', pose: AIR, arrows: [{ a: 'hip', ao: [26, 18], b: 'hip', bo: [26, -6] }] }]
    },
    {
      id: 'broad_jump', name: 'Broad jump (stick landing)', cat: 'plyo', log: 'reps', rest: 90,
      purpose: 'Horizontal power and landing control — carries over to first-step quickness and long takeoffs.',
      steps: ['Stand behind a line, feet hip-width.', 'Dip and swing the arms back.', 'Jump forward, driving the arms forward and up.', 'Land softly with both feet, knees bent, and hold the landing 2 s.', 'Walk back and rest fully.'],
      mistakes: ['Landing with the knees caving or the chest collapsing.', 'Jumping farther than you can control.'],
      mods: ['Jump a shorter, controlled distance.', 'Skip if knees or Achilles are irritated.'],
      frames: [{ label: 'Load', pose: m(DIP, { x: 32 }), arrows: [{ a: 'sh', ao: [6, -16], b: [112, 70], c: -22 }] }, { label: 'Land & stick', pose: m(LAND, { x: 70 }), props: [{ t: 'mark', x: 14 }] }]
    },
    {
      id: 'lateral_bound', name: 'Lateral bound (stick)', cat: 'plyo', log: 'reps', rest: 90,
      purpose: 'Builds side-to-side power and single-leg landing control for defensive slides and change of direction.',
      steps: ['Stand on your right leg, slight squat.', 'Push sideways off the right leg and land softly on the left leg.', 'Stick the landing for 2 s — knee over toes, hips back.', 'Bound back to the right leg. Each landing = 1 rep.'],
      mistakes: ['Knee caving inward on landing.', 'Going for distance before control.', 'Bouncing straight into the next rep.'],
      mods: ['Shorter distance; or "skater steps" with the trailing foot touching down for support.'],
      frames: [{ label: 'Load (right leg)', pose: { front: true, x: 40, torso: 172, legN: [12, -4], legF: [-70, -125, -90], armN: [40, 30], armF: [-60, -40] }, arrows: [{ a: 'head', ao: [12, -2], b: 'head', bo: [60, 6], c: -14 }] },
      { label: 'Stick (left leg)', pose: { front: true, x: 76, torso: 188, legN: [70, 125, 90], legF: [-12, 4], armN: [55, 40], armF: [-40, -20] } }]
    },
    {
      id: 'approach_2f', name: 'Two-foot approach jump', cat: 'plyo', log: 'reps', rest: 120,
      purpose: 'Combines your run-up speed with a two-foot takeoff — the most common dunk approach for powerful jumpers.',
      steps: ['Start with a 2–3 step approach (build to 4–5 steps later).', 'Gradually accelerate; the last two steps are a quick "right-left" (or left-right) penultimate step.', 'On the penultimate step lower your hips slightly and swing the arms back.', 'Plant both feet just ahead of your hips and explode upward, driving both arms high.', 'Land softly on both feet and decelerate.'],
      mistakes: ['Approaching too fast to convert speed into height.', 'Long, reaching last step that stalls momentum.', 'Landing stiff-legged.', 'Too many reps — stop when height drops.'],
      mods: ['Use a 1–2 step approach.', 'Touch a high target (net, backboard) with the LEFT hand only — no rim hanging or right-hand grabbing until your elbow is cleared.'],
      frames: [{ label: 'Approach', pose: m(RUN_A, { x: 50 }), arrows: [{ a: [16, 22], b: [70, 22] }] }, { label: 'Penultimate', pose: m(DIP, { legN: [60, 15, 90], legF: [20, -40, 90] }) }, { label: 'Take off', pose: AIR, props: [{ t: 'hoop', x: 92, y: 20 }] }]
    },
    {
      id: 'approach_1f', name: 'One-foot approach jump', cat: 'plyo', log: 'reps', rest: 120,
      purpose: 'A running, one-leg takeoff (like a layup) — converts speed into height and is usually the most natural dunk approach.',
      steps: ['Use a 3–5 step approach at a controlled speed.', 'Plant your takeoff foot (usually the left for right-handers) slightly ahead of your hips.', 'Drive the opposite knee up hard and swing the arms upward.', 'Jump up, not forward. Land on both feet if possible and decelerate.'],
      mistakes: ['Leaning back at takeoff.', 'Running in too fast.', 'Landing on one stiff leg.'],
      mods: ['Short approach (2–3 steps).', 'Reach with the LEFT hand only until your right elbow is cleared.'],
      frames: [{ label: 'Approach', pose: m(RUN_B, { x: 50 }), arrows: [{ a: [16, 22], b: [70, 22] }] }, { label: 'Plant', pose: { torso: 168, legN: [30, 15, 90], legF: [-30, -60, 70], armN: [-60, -40], armF: [-50, -30] } }, { label: 'Knee drive', pose: { torso: 180, legF: [5, 0, 30], legN: [95, 10, 80], armN: [150, 160], armF: [155, 165], lift: 10 }, props: [{ t: 'hoop', x: 92, y: 20 }] }]
    },
    {
      id: 'decel_drill', name: 'Deceleration drill', cat: 'agility', log: 'reps', rest: 60,
      purpose: 'Trains you to stop quickly and safely — most non-contact injuries happen while slowing down or cutting.',
      steps: ['Jog or run forward at the prescribed effort (≈50–70%).', 'On your cue, stop within 2–3 short, choppy steps.', 'Finish low: hips back, knees bent and over toes, chest up.', 'Hold 2 s, reset and repeat.'],
      mistakes: ['Stopping on straight legs.', 'Leaning back.', 'Knees caving inward.'],
      mods: ['Start from a walk or jog.', 'Increase speed only when stops look and feel controlled.'],
      frames: [{ label: 'Run in', pose: RUN_A, arrows: [{ a: [12, 22], b: [70, 22] }] }, { label: 'Brake low', pose: { torso: 165, legN: [55, 25, 90], legF: [-10, -25, 90], armN: [40, 80], armF: [-20, 30] } }]
    },
    {
      id: 'dunk_approach', name: 'Dunk approach rhythm (no rim contact)', cat: 'plyo', log: 'reps', rest: 120,
      purpose: 'Rehearses the footwork rhythm of your dunk approach at submaximal effort so takeoffs become automatic.',
      steps: ['Mark your starting point 3–5 steps from the takeoff spot.', 'Walk the footwork first: e.g. right–LEFT–right–LEFT (plant) for a left-foot takeoff.', 'Progress to a jog, then a controlled run, staying at ≈70–80% effort.', 'Jump and reach with the LEFT hand toward a target; land on two feet.', 'Note which approach feels best and record it.'],
      mistakes: ['Changing your step pattern every rep.', 'Max-effort attempts every time.', 'Grabbing or hanging on the rim with the right arm.'],
      mods: ['Footwork only (no jump) on fatigued days.'],
      frames: [{ label: 'Footwork (top view)', noFloor: true, raw: () => {
        const steps = [[16, 104, 'R'], [36, 82, 'L'], [58, 66, 'R'], [80, 46, 'L']];
        return steps.map(([x, y, s], i) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="9" transform="rotate(35 ${x} ${y})" class="${i === 3 ? 'foot acc' : 'foot'}"/><text x="${x + 11}" y="${y + 4}" class="ftxt">${s}</text>`).join('') +
          `<circle cx="102" cy="24" r="9" class="rimtop"/>` + H.txt(60, 128, 'Plant → take off', 'muted');
      } }, { label: 'Controlled jump', pose: m(AIR, { armF: [-40, -30], lift: 14 }), props: [{ t: 'hoop', x: 92, y: 20 }] }]
    },
    /* ================= AGILITY ================= */
    {
      id: 'def_shuffle', name: 'Lateral defensive shuffle', cat: 'agility', log: 'reps', rest: 45,
      purpose: 'Builds the defensive slide: low hips, quick feet, staying in front of your opponent.',
      steps: ['Wide athletic stance: feet wider than shoulders, hips low, chest up, hands active.', 'Push off the trailing leg and step with the lead foot.', 'Bring the trail foot toward — but never touching — the lead foot.', 'Keep your head level (no bobbing up and down).', 'Shuffle for the prescribed time, then switch direction.'],
      mistakes: ['Feet clicking together or crossing.', 'Standing up tall.', 'Leaning the torso into the movement.'],
      mods: ['Go slower and shorter distances first.', 'Add a direction change only when this is comfortable.'],
      frames: [{ label: 'Wide stance', pose: m(SHUF_W, { torso: 180 }), arrows: [{ a: [24, 22], b: [96, 22], m: 1 }] }, { label: 'Close (no click)', pose: SHUF_N, arrows: [{ a: [24, 22], b: [96, 22], m: 1 }] }]
    },
    {
      id: 'fwd_back', name: 'Forward / backward movement', cat: 'agility', log: 'reps', rest: 45,
      purpose: 'Improves transitions between attacking and backpedalling on defence while staying balanced.',
      steps: ['Start in an athletic stance.', 'Move forward 4–5 steps under control.', 'Sink the hips, then backpedal 4–5 steps with weight on the balls of your feet.', 'Keep the chest slightly forward when backpedalling — do not lean back.'],
      mistakes: ['Leaning backwards.', 'Overstriding.', 'Standing too tall.'], mods: ['Walk it through first, then jog.'],
      frames: [{ label: 'Forward', pose: RUN_A, arrows: [{ a: [24, 20], b: [96, 20] }] }, { label: 'Backpedal', pose: { torso: 165, legN: [40, -10, 90], legF: [-30, -60, 70], armN: [20, 70], armF: [30, 80] }, arrows: [{ a: [96, 20], b: [24, 20] }] }]
    },
    {
      id: 'sl_balance', name: 'Single-leg balance', cat: 'agility', log: 'time', rest: 30,
      purpose: 'Improves ankle and knee stability and body control for landings and cuts.',
      steps: ['Stand on one leg with a soft knee.', 'Lift the other knee to hip height or rest it lightly behind you.', 'Keep the pelvis level and the standing knee over the middle toes.', 'Hold for the prescribed time, then switch.'],
      mistakes: ['Locking the standing knee.', 'Hip dropping on one side.'],
      mods: ['Easier: touch a wall with the LEFT hand.', 'Harder: close your eyes or reach forward with the free leg.'],
      frames: [{ label: 'Hold', pose: { torso: 180, legN: [6, -4, 90], legF: [90, 0, 90], armN: [30, 30], armF: [25, 25] } }, { label: 'Progress: reach', pose: { torso: 120, legN: [12, -6, 90], legF: [-80, -85, -60], armN: [125, 125], armF: [120, 120] } }]
    },
    {
      id: 'closeout', name: 'Closeout drill (controlled)', cat: 'agility', log: 'reps', rest: 60,
      purpose: 'Game-specific: run at a shooter, then decelerate with choppy steps into a balanced, high-hand contest.',
      steps: ['Start under the basket.', 'Run toward a cone/shooter at a controlled speed (≈70%).', 'In the last 2–3 m, chop your feet, lower your hips and raise one hand.', 'Finish balanced; slide one or two steps either way.', 'Jog back and repeat.'],
      mistakes: ['Running in fast and flying past.', 'Upright, stiff-legged stop.'], mods: ['Walk-to-jog speed while learning.'],
      frames: [{ label: 'Run out', pose: RUN_A, arrows: [{ a: [12, 22], b: [70, 22] }] }, { label: 'Chop & contest', pose: { torso: 168, legN: [45, -5, 90], legF: [30, -25, 90], armN: [172, 180], armF: [30, 80] }, props: [{ t: 'cone', x: 108 }] }]
    },
    {
      id: 'cod_drill', name: 'Change-of-direction (5-10-5) at 75–80%', cat: 'agility', log: 'reps', rest: 75,
      purpose: 'Develops cutting, deceleration and re-acceleration in a basketball-like pattern.',
      steps: ['Set three cones in a line, 5 yards apart. Start at the middle cone.', 'Shuffle or run 5 yards to one side, touch the line with the outside hand (LEFT hand if possible).', 'Push back the other way 10 yards and touch.', 'Return 5 yards through the middle.', 'Stay at the prescribed effort (≈75–80%) — controlled cuts, not all-out.'],
      mistakes: ['Cutting off one straight leg.', 'Rounding wide turns.', 'Max effort before you are ready.'], mods: ['Shuffle instead of run.', 'Reduce to 3-6-3 yards.'],
      frames: [{ label: 'Top view', noFloor: true, raw: () => `<circle cx="18" cy="70" r="5" class="conet"/><circle cx="60" cy="70" r="5" class="conet"/><circle cx="102" cy="70" r="5" class="conet"/>` +
        H.arrow([56, 60], [22, 60], {}) + H.arrow([24, 76], [98, 76], {}) + H.arrow([98, 92], [62, 92], {}) + H.txt(39, 50, '5', 'muted') + H.txt(60, 110, '10', 'muted') + H.txt(60, 22, 'Start at middle cone', 'muted') },
      { label: 'Plant & push', pose: { front: true, torso: 180, legN: [10, -2], legF: [-45, -20], armN: [35, 20], armF: [-55, -30] }, arrows: [{ a: [70, 20], b: [100, 20] }] }]
    },
    /* ================= UPPER BODY ================= */
    {
      id: 'chest_press', name: 'Chest press machine', cat: 'upper', log: 'strength', rest: 90,
      purpose: 'Builds chest, shoulder and triceps strength with a stable, adjustable path that is easier to control around your elbow.',
      steps: ['Set the seat so the handles line up with mid-chest.', 'Use the NEUTRAL (palms facing in) handles if available; hold with a relaxed grip — no white-knuckle squeezing.', 'Shoulder blades gently back, feet flat.', 'Press smoothly until the arms are nearly straight (do not snap the elbows).', 'Return slowly over 2–3 s. Leave 2–3 reps in reserve.'],
      mistakes: ['Shoulders shrugging up.', 'Locking the elbows forcefully.', 'Heavy loads that force a hard grip.'],
      mods: ['Elbow symptoms: reduce load and range, or press with an open palm against the handle.', 'Stop or omit if pain rises during the set or is worse afterwards.'],
      frames: [{ label: 'Start', pose: SEAT({ torso: 184, armN: [-60, 90], armF: [-62, 88] }), props: [{ t: 'seat', x: 26, y: 113, w: 30 }, { t: 'pad', x1: 30, y1: 110, x2: 33, y2: 66 }, { t: 'handle', at: 'handN', v: 1, front: true }] },
      { label: 'Press', pose: SEAT({ torso: 184, armN: [88, 90], armF: [86, 88] }), props: [{ t: 'seat', x: 26, y: 113, w: 30 }, { t: 'pad', x1: 30, y1: 110, x2: 33, y2: 66 }, { t: 'handle', at: 'handN', v: 1, front: true }], arrows: [{ a: 'handN', ao: [-22, -14], b: 'handN', bo: [-2, -14], m: 1 }] }]
    },
    {
      id: 'cable_row', name: 'Seated cable row', cat: 'upper', log: 'strength', rest: 90,
      purpose: 'Strengthens the upper back and rear shoulders for posture and balance with your pressing work.',
      steps: ['Sit tall with feet on the platform and knees slightly bent.', 'Use a neutral-grip (palms facing) handle; hold it with a relaxed grip.', 'Start with arms long and shoulders slightly forward.', 'Pull by drawing your shoulder blades back, then bring the handle toward your lower ribs.', 'Return slowly. Torso stays still.'],
      mistakes: ['Leaning back and using momentum.', 'Shrugging.', 'Bending the wrists or gripping hard.'],
      mods: ['Chest-supported row machine to reduce grip demand.', 'Lower the weight if the right forearm/elbow feels it; stop if pain rises.'],
      frames: [{ label: 'Arms long', pose: { hip: [30, 112], torso: 172, legN: [80, 100, 180], legF: [78, 98, 180], armN: [88, 92], armF: [86, 90] }, props: [{ t: 'bench', x: 10, y: 118, w: 34, h: 4 }, { t: 'plate', x: 82, y1: 92, y2: 120 }, { t: 'cable', from: 'handN', to: [108, 88] }, { t: 'handle', at: 'handN', v: 1, front: true }] },
      { label: 'Row', pose: { hip: [30, 112], torso: 182, legN: [80, 100, 180], legF: [78, 98, 180], armN: [-35, 85], armF: [-37, 83] }, props: [{ t: 'bench', x: 10, y: 118, w: 34, h: 4 }, { t: 'plate', x: 82, y1: 92, y2: 120 }, { t: 'cable', from: 'handN', to: [108, 88] }, { t: 'handle', at: 'handN', v: 1, front: true }], arrows: [{ a: 'elbowN', ao: [14, -10], b: 'elbowN', bo: [-4, -10], m: 1 }] }]
    },
    {
      id: 'lat_pulldown', name: 'Lat pulldown', cat: 'upper', log: 'strength', rest: 90,
      purpose: 'Builds the lats and upper back — important for strength, posture and shoulder health.',
      steps: ['Secure your thighs under the pad.', 'Use a neutral (palms facing) grip attachment if available; a relaxed hook-style grip.', 'Lean back slightly; start with arms reaching up.', 'Pull the elbows down toward your sides, bringing the handle to your upper chest.', 'Control the bar back up over 2–3 s.'],
      mistakes: ['Pulling behind the neck.', 'Swinging the torso.', 'Heavy loads that require a crushing grip.'],
      mods: ['Lighter weight, more control.', 'Single-arm (LEFT) version or straight-arm alternatives if right elbow is irritated.', 'Omit if it provokes elbow symptoms.'],
      frames: [{ label: 'Reach up', pose: SEAT({ torso: 188, armN: [178, 178], armF: [176, 176] }), props: [{ t: 'seat', x: 26, y: 113, w: 30 }, { t: 'cable', from: 'handN', to: [70, 22] }, { t: 'handle', at: 'handN', front: true }] },
      { label: 'Pull to chest', pose: SEAT({ torso: 192, armN: [10, 150], armF: [8, 148] }), props: [{ t: 'seat', x: 26, y: 113, w: 30 }, { t: 'cable', from: 'handN', to: [70, 22] }, { t: 'handle', at: 'handN', front: true }], arrows: [{ a: 'elbowN', ao: [14, -30], b: 'elbowN', bo: [14, -6], m: 1 }] }]
    },
    {
      id: 'lateral_raise', name: 'Lateral raise (light)', cat: 'upper', log: 'strength', rest: 60,
      purpose: 'Strengthens the side delts for shoulder health and upper-body balance.',
      steps: ['Hold light dumbbells at your sides, palms facing in, relaxed grip.', 'Slight bend in the elbows.', 'Raise the arms out to the side to about shoulder height.', 'Pause, then lower slowly over 2–3 s.'],
      mistakes: ['Shrugging the shoulders.', 'Swinging.', 'Going too heavy.'],
      mods: ['Cable or machine lateral raise to reduce gripping.', 'Right-elbow symptoms: do the left side only, or use a very light weight / no weight.'],
      frames: [{ label: 'Start', pose: { front: true, torso: 180, legN: [4, 0], legF: [-4, 0], armN: [8, 4], armF: [-8, -4] }, props: [{ t: 'db', at: 'handN', v: 1, front: true }, { t: 'db', at: 'handF', v: 1, front: true }] },
      { label: 'Raise', pose: { front: true, torso: 180, legN: [4, 0], legF: [-4, 0], armN: [88, 92], armF: [-88, -92] }, props: [{ t: 'db', at: 'handN', v: 1, front: true }, { t: 'db', at: 'handF', v: 1, front: true }], arrows: [{ a: 'handN', ao: [-8, 30], b: 'handN', bo: [2, 8], c: -6, m: 1 }, { a: 'handF', ao: [8, 30], b: 'handF', bo: [-2, 8], c: 6, m: 1 }] }]
    },
    {
      id: 'dead_bug', name: 'Dead bug', cat: 'core', log: 'reps', rest: 45,
      purpose: 'Trains your trunk to stay stable while your arms and legs move — the core control behind powerful, efficient jumping.',
      steps: ['Lie on your back, arms pointing to the ceiling, hips and knees at 90°.', 'Press your lower back gently into the floor.', 'Slowly extend one leg and the OPPOSITE arm toward the floor.', 'Stop before your back arches; exhale.', 'Return and switch sides.'],
      mistakes: ['Lower back arching off the floor.', 'Moving too fast.', 'Holding the breath.'], mods: ['Move only the legs at first.', 'Keep the arms still if overhead movement bothers your elbow.'],
      frames: [{ label: 'Start', pose: { ground: 'all', x: 70, torso: -90, headA: -90, legN: [180, 90, 90], legF: [178, 88, 90], armN: [180, 180], armF: [178, 178], face: 0 } },
      { label: 'Extend opposite', pose: { ground: 'all', x: 70, torso: -90, headA: -90, legN: [96, 92, 110], legF: [178, 88, 90], armN: [180, 180], armF: [-95, -95], face: 0 }, arrows: [{ a: 'ankleN', ao: [-14, -18], b: 'ankleN', bo: [6, -6], c: 6, m: 1 }] }]
    },
    /* ================= ELBOW REHAB — PRESCRIBED ================= */
    {
      id: 'rx_flex_iso', name: 'Wrist flexion strengthening isometric, palm up', cat: 'rehab', log: 'check', rest: 30, prescribed: true,
      rxText: '3 sets · 8 repetitions · 3-second hold',
      original: ['Sit with the forearm resting on a table and palm facing upward.', 'Place the other hand on the palm of the affected hand.', 'Attempt to lift the affected wrist while resisting the movement with the other hand.', 'Keep the forearm in contact with the table.', 'Hold the position.', 'The original instructions also specify actively trying to make a fist with the fingers.'],
      purpose: 'Prescribed by your physiotherapist (Giovanni Versace, 27 March 2026).',
      steps: [], mistakes: ['Letting the forearm lift off the table.', 'Pushing into pain above 4/10.'], mods: ['Adjust effort or repetitions if necessary (per your original program).'],
      frames: [
        { label: 'Set-up', noFloor: true, raw: () => H.table() + H.forearm() + H.hand([56, 80], 0, { palm: 'up', fist: true }) + H.helper([118, 34], [92, 60]) + H.txt(60, 118, 'Palm up · forearm on table', 'muted') + H.txt(60, 128, 'other hand on palm', 'muted') },
        { label: 'Hold 3 s', noFloor: true, raw: () => H.table() + H.forearm() + H.hand([56, 80], 0, { palm: 'up', fist: true }) + H.helper([118, 34], [92, 60]) + H.arrow([66, 64], [66, 42], {}) + H.arrow([108, 28], [100, 42], { m: 1 }) + H.txt(60, 118, 'Lift ↔ resist', 'acc') + H.txt(60, 128, 'no movement · fist', 'muted') }
      ]
    },
    {
      id: 'rx_flex_stretch', name: 'Wrist Flexors Stretch', cat: 'rehab', log: 'check', rest: 15, prescribed: true,
      rxText: '2 sets · 4 repetitions · 10-second hold',
      original: ['Stand and hold one hand with the other.', 'Position the palm facing away.', 'Straighten the arm forward.', 'Use the supporting hand to gently bend the fingers toward the floor.', 'Hold while breathing smoothly, then relax.'],
      purpose: 'Prescribed by your physiotherapist (Giovanni Versace, 27 March 2026).',
      steps: [], mistakes: ['Pulling hard or bouncing.', 'Bending the elbow.'], mods: ['Adjust effort or repetitions if necessary (per your original program).'],
      frames: [
        { label: 'Arm forward', noFloor: true, raw: () => `<line x1="2" y1="56" x2="64" y2="56" stroke-width="15" class="fN"/>` + H.hand([64, 56], -90, { palm: 'up' }) + H.txt(36, 40, 'arm straight', 'muted') + H.arrow([96, 92], [80, 76], { m: 1 }) + H.txt(98, 104, 'palm side', 'muted') + H.txt(98, 113, 'faces away', 'muted') + H.txt(60, 128, 'fingers point down', 'muted') },
        { label: 'Gentle 10 s hold', noFloor: true, raw: () => `<line x1="2" y1="56" x2="64" y2="56" stroke-width="15" class="fN"/>` + H.hand([64, 56], -112, { palm: 'up' }) + H.helper([116, 116], [88, 98]) + H.arrow([100, 84], [80, 96], { c: 4, m: 1 }) + H.txt(60, 128, 'gently bend fingers', 'acc') }
      ]
    },
    {
      id: 'rx_jems', name: 'Glenohumeral Positional Control Triceps Press (JEMS)', cat: 'rehab', log: 'check', rest: 30, prescribed: true,
      rxText: '3 sets · 8 repetitions · 5-second hold',
      original: ['Sit with a loose fist resting on a table in front of you.', 'Place the other hand over the shoulder to monitor its position.', 'Draw yourself upward and feel your weight through your sitting bones.', 'Without moving the shoulder, slowly increase pressure through the fist into the table over a count of five.', 'Slowly release the pressure.'],
      purpose: 'Prescribed by your physiotherapist (Giovanni Versace, 27 March 2026).',
      steps: [], mistakes: ['Shoulder hiking or rolling forward.', 'Slumping.'], mods: ['Adjust effort or repetitions if necessary (per your original program).'],
      frames: [
        { label: 'Sit tall', pose: { farFront: true, hip: [38, 104], torso: 180, legN: [90, 0, 90], legF: [88, 2, 90], armN: [62, 95], armF: [45, 215] }, props: [{ t: 'seat', x: 22, y: 111, w: 30 }, { t: 'table', x: 58, y: 81, w: 60 }], arrows: [{ a: 'head', ao: [-14, 6], b: 'head', bo: [-14, -10] }] },
        { label: 'Press 5 s', pose: { farFront: true, hip: [38, 104], torso: 180, legN: [90, 0, 90], legF: [88, 2, 90], armN: [62, 95], armF: [45, 215] }, props: [{ t: 'seat', x: 22, y: 111, w: 30 }, { t: 'table', x: 58, y: 81, w: 60 }], arrows: [{ a: 'handN', ao: [0, -22], b: 'handN', bo: [0, -6], m: 1 }] }
      ]
    },
    {
      id: 'rx_grip', name: 'Wrist/finger flexion strengthening, squeezing ball or hand grip', cat: 'rehab', log: 'check', rest: 30, prescribed: true,
      rxText: '3 sets · 6 repetitions · 3-second hold',
      original: ['Hold a towel or ball in the hand.', 'Squeeze until minor discomfort is felt or you can no longer close the fist.', 'The original written instructions specify bending the wrist up and down afterward.', 'If discomfort exceeds the prescribed limit, reduce grip effort or reduce the amount of wrist movement.'],
      purpose: 'Prescribed by your physiotherapist (Giovanni Versace, 27 March 2026).',
      steps: [], mistakes: ['Squeezing past the prescribed discomfort limit.'], mods: ['Reduce grip effort or the amount of wrist movement (per your original program).'],
      frames: [
        { label: 'Hold ball', noFloor: true, raw: () => H.table() + H.forearm() + `<circle cx="80" cy="70" r="11" class="ball"/>` + H.hand([56, 80], 6, { curl: true }) + H.txt(60, 122, 'Towel or ball', 'muted') },
        { label: 'Squeeze 3 s', noFloor: true, raw: () => H.table() + H.forearm() + H.hand([56, 80], 4, { fist: true }) + `<circle cx="84" cy="68" r="5" class="ball"/>` + H.arrow([82, 40], [82, 54], { m: 1 }) + H.arrow([112, 74], [100, 74], { m: 1 }) + H.txt(60, 122, 'Squeeze', 'acc') },
        { label: 'Wrist up & down', noFloor: true, raw: () => H.table(89, 58) + H.forearm() + H.hand([56, 80], 32, { fist: true }) + `<g opacity=".32">${H.hand([56, 80], -32, { fist: true })}</g>` + H.arrow([104, 46], [104, 112], { c: -12, both: true }) + H.txt(60, 128, 'Bend wrist up & down', 'muted') }
      ]
    },
    /* ================= ELBOW — ADDITIONAL (REQUIRE PHYSIO APPROVAL) ================= */
    {
      id: 'add_ext_iso', name: 'Wrist extension isometric', cat: 'rehab-add', log: 'check', rest: 30,
      purpose: 'Low-load static contraction of the wrist extensors (which attach at the common extensor tendon). Isometrics allow load without joint movement.',
      setup: ['Forearm supported on a table.', 'Palm facing downward.', 'Wrist in a neutral or slightly extended position.', 'Place the opposite hand on the back of the affected hand to provide gentle resistance.'],
      steps: ['Attempt to extend the wrist (lift the back of the hand) without allowing any movement.', 'Begin with LOW effort if cleared.', 'Hold, then relax slowly.'],
      mistakes: ['Pressing hard immediately.', 'Allowing the wrist to move.'], mods: ['Effort level, hold time and repetitions to be set by your physiotherapist.'],
      frames: [
        { label: 'Set-up', noFloor: true, raw: () => H.table() + H.forearm() + H.hand([56, 80], 4, { palm: 'down' }) + H.helper([118, 36], [94, 62]) + H.txt(60, 118, 'Palm down · wrist neutral', 'muted') + H.txt(60, 128, 'other hand on back of hand', 'muted') },
        { label: 'Gentle hold', noFloor: true, raw: () => H.table() + H.forearm() + H.hand([56, 80], 4, { palm: 'down' }) + H.helper([118, 36], [94, 62]) + H.arrow([70, 66], [70, 44], {}) + H.arrow([110, 30], [102, 44], { m: 1 }) + H.txt(60, 118, 'Low effort', 'acc') + H.txt(60, 128, 'no movement', 'muted') }
      ]
    },
    {
      id: 'add_ext_ecc', name: 'Light resisted wrist extension', cat: 'rehab-add', log: 'check', rest: 45,
      purpose: 'Dynamic loading of the wrist extensors with an emphasis on a slow lowering (eccentric) phase.',
      setup: ['Forearm supported on a table or your thigh, hand over the edge.', 'Palm facing downward.', 'Very light dumbbell or light resistance band.'],
      steps: ['Lift the back of the hand up (wrist extension) in a controlled way — use the other hand to assist the lift if instructed.', 'Lower slowly, taking around 3–4 seconds.', 'Only introduce after isometric loading is tolerated AND your physiotherapist approves.'],
      mistakes: ['Weight too heavy.', 'Fast, jerky lowering.', 'Forearm lifting off the support.'], mods: ['Use a band instead of a dumbbell for a lighter start.'],
      frames: [
        { label: 'Lift', noFloor: true, raw: () => H.table(89, 58) + H.forearm() + H.hand([56, 80], 30, { palm: 'down', fist: true }) + `<g transform="rotate(-60 82 62)"><rect x="70" y="59" width="24" height="5" rx="2" class="eq"/><rect x="68" y="55" width="5" height="13" rx="1.5" class="eq"/><rect x="91" y="55" width="5" height="13" rx="1.5" class="eq"/></g>` + H.txt(60, 118, 'Palm down · very light', 'muted') + H.txt(60, 128, 'hand over table edge', 'muted') },
        { label: 'Lower 3–4 s', noFloor: true, raw: () => H.table(89, 58) + H.forearm() + `<g opacity=".3">${H.hand([56, 80], 30, { fist: true })}</g>` + H.hand([56, 80], -40, { palm: 'down', fist: true }) + H.arrow([96, 56], [86, 112], { c: -8, m: 1 }) + H.txt(60, 128, 'Slow lowering', 'acc') }
      ]
    },
    {
      id: 'add_finger_ext', name: 'Finger extension with elastic band', cat: 'rehab-add', log: 'check', rest: 30,
      purpose: 'Works the finger extensors (part of the common extensor group) with very light resistance.',
      setup: ['Place a light elastic band around the fingers (and thumb if comfortable).', 'Forearm supported, hand relaxed.'],
      steps: ['Gently spread/open the fingers against the band.', 'Return slowly.', 'Avoid excessive resistance or pain.'],
      mistakes: ['Band too strong.', 'Fast snapping movements.'], mods: ['Start without a band if needed.'],
      frames: [
        { label: 'Fingers together', noFloor: true, raw: () => FIG.H.handTop(60, 50, false, true) + H.txt(60, 124, 'Light band', 'muted') },
        { label: 'Gently spread', noFloor: true, raw: () => FIG.H.handTop(60, 50, true, true) + H.arrow([36, 40], [24, 34], { m: 1 }) + H.arrow([84, 40], [96, 34], { m: 1 }) + H.txt(60, 124, 'Open slowly', 'acc') }
      ]
    },
    {
      id: 'add_pron_sup', name: 'Forearm pronation and supination', cat: 'rehab-add', log: 'check', rest: 30,
      purpose: 'Controlled forearm rotation to restore comfortable movement. Begins without resistance.',
      setup: ['Sit with the forearm supported on a table, elbow bent at about 90° and tucked in.', 'Start with the thumb pointing up.'],
      steps: ['Slowly rotate the palm to face down (pronation).', 'Return through thumb-up and rotate the palm to face up (supination).', 'Begin WITHOUT resistance. Add resistance (e.g. holding a light hammer handle) only if approved and tolerated.'],
      mistakes: ['Moving the elbow or shoulder to make the rotation.', 'Rushing.'], mods: ['Smaller range of motion.'],
      frames: [
        { label: 'Palm down', noFloor: true, raw: () => rot(0) },
        { label: 'Thumb up (start)', noFloor: true, raw: () => rot(90) },
        { label: 'Palm up', noFloor: true, raw: () => rot(180) }
      ]
    }
  ];

  // end-on view of forearm rotation (looking at the hand from the fingertips)
  function rot(deg) {
    const cx = 60, cy = 74;
    const thumbA = deg; // 0 → thumb pointing left (palm down), 90 → up, 180 → right (palm up)
    const tr = (a, rr) => [cx - Math.cos(a * Math.PI / 180) * rr, cy - Math.sin(a * Math.PI / 180) * rr];
    const t = tr(thumbA, 26);
    const palmSide = deg < 45 ? 'down' : deg > 135 ? 'up' : 'side';
    let s = `<rect x="18" y="98" width="84" height="6" rx="2" class="eq"/>`;
    s += `<g transform="rotate(${deg} ${cx} ${cy})"><rect x="${cx - 28}" y="${cy - 9}" width="56" height="18" rx="9" class="fNh"/>` +
      `<line x1="${cx - 22}" y1="${cy + 11}" x2="${cx + 22}" y2="${cy + 11}" class="palm"/></g>`;
    s += `<circle cx="${t[0].toFixed(1)}" cy="${t[1].toFixed(1)}" r="6" class="fNh"/>`;
    s += `<text x="${t[0].toFixed(1)}" y="${(t[1] + 2.5).toFixed(1)}" class="ftxt tiny" text-anchor="middle">T</text>`;
    s += `<path d="M30,40 A36,36 0 0 1 90,40" class="arw m dash"/>`;
    s += `<text x="60" y="124" class="ftxt muted" text-anchor="middle">${palmSide === 'down' ? 'palm faces table' : palmSide === 'up' ? 'palm faces ceiling' : 'thumb up'}</text>`;
    return s;
  }

  /* ================= BASKETBALL SKILLS (court session, not tied to a day) ================= */
  // Front view: the player's LEFT hand is on the viewer's right (the "N" limbs).
  const HND = { front: true, torso: 180, legN: [28, -6], legF: [-28, 6] };
  const SHOOT = { torso: 178, legN: [14, -6, 90], legF: [9, -9, 90], armN: [105, 160], armF: [95, 140] };
  const FLOAT = { torso: 176, legN: [70, 8, 80], legF: [4, 0, 30], armN: [130, 155], armF: [30, 70], lift: 3, x: 45 };
  const DRIVE = m(RUN_A, { torso: 148, armN: [50, 50], armF: [-40, 10], x: 54 });
  const HOOP = { t: 'hoop', x: 94, y: 30 };
  const bl = (at, off) => ({ t: 'ball', at, off, front: true });
  list.push(
    {
      id: 'sk_left_pound', name: 'Left-hand pound dribbles', cat: 'skill', log: 'reps', rest: 0, dose: '3 × 30 s: ankle, knee, then waist height',
      purpose: 'Builds a left hand you can trust, so defenders can no longer sit on your right. It also gives your right elbow a rest.',
      steps: ['Athletic stance: knees bent, chest up, right arm up as a guard.', 'Pound the ball hard with your left hand, just outside your left foot.', '30 seconds at ankle height, 30 at knee height, 30 at waist height.', 'Push the ball down with your fingertips and keep your eyes up, not on the ball.'],
      mistakes: ['Watching the ball.', 'Soft, slow dribbles: pound it harder than feels natural.', 'Standing tall.'],
      mods: ['Stand facing a wall and keep your eyes on one spot at head height.'],
      harder: ['Walk forward and backward while pounding, eyes up.', 'Two-ball pound dribbles: both hands together for 30 seconds, then alternating for 30 seconds.', 'Left hand only, up the court at a jog, with a hesitation at each line.'],
      frames: [{ label: 'Low and hard', pose: m(HND, { armN: [32, 2], armF: [-60, -120] }), props: [bl('handN', [1, 20])], arrows: [{ a: 'handN', ao: [13, 6], b: 'handN', bo: [13, 26], both: true }] }, { label: 'Higher, eyes up', pose: m(HND, { armN: [55, 20], armF: [-60, -120] }), props: [bl('handN', [1, 12])], arrows: [{ a: 'handN', ao: [13, 4], b: 'handN', bo: [13, 34], both: true }] }]
    },
    {
      id: 'sk_left_layup', name: 'Left-hand layups', cat: 'skill', log: 'reps', rest: 0, dose: '10 makes from the block, then 10 off one dribble',
      purpose: 'Lets you finish on the left side of the rim with the ball away from the defender, so driving left becomes a real option.',
      steps: ['Start on the left block with the ball in your left hand.', 'Step with your right foot and jump off it, driving your left knee up.', 'Lay the ball soft and high off the top corner of the square with your left hand.', 'After 10 makes, back up to the left elbow: one left-hand dribble, two steps (left, then right), and jump off the right foot.'],
      mistakes: ['Switching to the right hand at the last moment.', 'Jumping off the wrong foot: it should be the right.', 'Throwing it hard at the glass.'],
      mods: ['Stand still under the rim and practise only the left-hand touch off the glass.'],
      harder: ['Mikan drill: under the rim, alternate a right-hand and a left-hand layup without letting the ball touch the floor. 20 in a row.', 'Start from the left wing with two dribbles at game speed.', 'Go around a chair in the lane and finish with a left-hand reverse on the far side of the rim.'],
      frames: [{ label: 'Jump off the right foot', pose: { torso: 168, legN: [30, 15, 90], legF: [-30, -60, 70], armN: [70, 130], armF: [55, 115], x: 46 }, props: [bl('handN', [2, -7])] }, { label: 'Left hand', pose: { torso: 180, legF: [5, 0, 30], legN: [95, 10, 80], armN: [130, 155], armF: [30, 60], lift: 3, x: 49 }, props: [bl('handN', [4, -7]), HOOP] }]
    },
    {
      id: 'sk_hesi', name: 'Hesitation, then go', cat: 'skill', log: 'reps', rest: 0, dose: '5 each hand, finish at the rim',
      purpose: 'Change of pace is what makes a dribbler shifty. You already have the first step. The hesitation makes the defender stand up before you use it.',
      steps: ['Start at the top of the key and dribble toward a cone at about half speed.', 'At the cone, rise up slightly: lift your chest and eyes to the rim as if you are about to stop or shoot, and let the ball hang a little higher for one dribble.', 'The moment you rise, drop your shoulder low and push off hard past the cone.', 'Two dribbles to the rim and finish.', 'Slow, slow, then fast: the speed change is the move.'],
      mistakes: ['Same speed the whole way, with no real slow-down.', 'Carrying the ball: keep your hand on top or on the side, never under it.', 'Standing fully upright so you cannot explode.'],
      mods: ['Walk through it first: walk, pause, then one quick step.'],
      harder: ['Add a crossover straight after the hesitation.', 'Stop and go: dribble hard to the elbow, stop in two steps, pause, then explode again. Braking fast is half of changing pace.', 'A friend guards you at half effort. If they stand up, go by. If they stay low, pull up or float it.'],
      frames: [{ label: 'Slow down, rise up', pose: { torso: 174, legN: [20, -4, 90], legF: [-8, -20, 90], armN: [38, 78], armF: [10, 30], x: 50 }, props: [bl('handN', [2, 10]), { t: 'cone', x: 104 }] }, { label: 'Drop low and go', pose: m(DRIVE, { torso: 142 }), props: [bl('handN', [4, 14])], arrows: [{ a: [12, 22], b: [70, 22] }] }]
    },
    {
      id: 'sk_inout', name: 'In-and-out dribble', cat: 'skill', log: 'reps', rest: 0, dose: '5 each hand, finish at the rim',
      purpose: 'Looks like a crossover but stays in the same hand. A defender who bites on the fake leans the wrong way, and you still get to drive right.',
      steps: ['Dribble at a cone with your right hand at a controlled speed.', 'Start to bring the ball across your body as if crossing over, and jab your left foot toward the middle with a head and shoulder fake.', 'Roll your hand from the inside of the ball to the outside and push it back out to the right.', 'Push off your left foot and drive right. Finish at the rim.', 'Repeat with the left hand, going left.'],
      mistakes: ['Only moving the ball: the fake has to come from your head, shoulders and foot.', 'Getting your hand under the ball (a carry).', 'Ball too high and slow.'],
      mods: ['Practise it standing still: in, out, in, out, with the foot fake.'],
      harder: ['In-and-out straight into a crossover.', 'Full speed from the wing.', 'Against a live defender at half effort.'],
      frames: [{ label: 'Fake in (right hand)', pose: m(HND, { torso: 174, armF: [-8, 28], armN: [55, 25] }), props: [bl('handF', [1, 13])], arrows: [{ a: 'handF', ao: [-24, 30], b: 'handF', bo: [0, 30] }] }, { label: 'Back out and go', pose: m(HND, { torso: 188, armF: [-48, -12], armN: [55, 25] }), props: [bl('handF', [-1, 13])], arrows: [{ a: 'handF', ao: [22, 30], b: 'handF', bo: [-4, 30] }] }]
    },
    {
      id: 'sk_cross', name: 'Shifty crossover', cat: 'skill', log: 'reps', rest: 0, dose: '5 each direction, finish at the rim',
      purpose: 'Your counter when defenders overplay your right hand. Sell the drive right, then snap the ball low to your left and go.',
      steps: ['Dribble at a cone with your right hand.', 'One step before the cone, plant your right foot hard out to the right and lean your shoulders that way, as if driving right.', 'Snap the ball low and quick across your body, below your knees, to your left hand.', 'Push off that right foot, get your right shoulder past the cone and drive left.', 'Finish with a left-hand layup. Then repeat from left to right.'],
      mistakes: ['Crossing high and in front of the defender, where it can be stolen.', 'No plant or lean, so nobody is fooled.', 'Slowing down after the cross instead of exploding.'],
      mods: ['Stationary crossovers first: low and wide, 20 in a row.'],
      harder: ['Hesitation into crossover.', 'Double cross: right to left and straight back to right.', 'Against a live defender at half effort.'],
      frames: [{ label: 'Sell right', pose: m(HND, { torso: 190, legF: [-38, 6], armF: [-42, -6], armN: [50, 30] }), props: [bl('handF', [-1, 13])] }, { label: 'Snap it low to the left', pose: m(HND, { torso: 172, armN: [35, 5], armF: [-50, -30] }), props: [bl('handN', [1, 16])], arrows: [{ a: 'handF', ao: [6, 34], b: 'handN', bo: [-9, 22], c: 7 }] }]
    },
    {
      id: 'sk_btl_cross', name: 'Between the legs into crossover', cat: 'skill', log: 'reps', rest: 0, dose: '5 each direction, finish at the rim',
      purpose: 'A two-move combo. The first move shifts the defender\'s weight one way, and the second takes you the other way.',
      steps: ['Dribble at a cone with your right hand.', 'Step your left foot forward and put the ball between your legs, right hand to left hand.', 'As the defender shifts, cross the ball straight back low in front, left hand to right hand.', 'Explode right, your strong side, and finish at the rim.', 'Repeat the other way: between the legs left to right, cross back to the left, finish left-handed.'],
      mistakes: ['Pausing between the two moves.', 'Standing up tall as the ball goes between your legs.', 'Looking down at the ball.'],
      mods: ['Do the combo standing still until it is one rhythm: through, cross.'],
      harder: ['Change the order: crossover first, then between the legs.', { t: 'Low combo into a jumper: two or three very low dribble moves in a row, then a quick pickup into a pull-up.', pro: 'Kyrie Irving drills this with coach Phil Handy.' }, 'Against a live defender at half effort.'],
      frames: [{ label: 'Through the legs', pose: m(HND, { legN: [32, -6], legF: [-32, 6], armF: [-22, 6], armN: [30, 0] }), props: [{ t: 'ball', x: 60, y: 116, front: true }], arrows: [{ a: [42, 106], b: [78, 106] }] }, { label: 'Cross back and go', pose: m(HND, { torso: 188, armF: [-38, -6], armN: [50, 30] }), props: [bl('handF', [-1, 14])], arrows: [{ a: 'handN', ao: [-6, 28], b: 'handF', bo: [9, 22], c: -7 }] }]
    },
    {
      id: 'sk_floater_form', shots: { made: 20, hint: 'Count how many shots it takes to get your 20 makes.' }, name: 'Floater: form shots', cat: 'skill', log: 'reps', rest: 0, dose: '10 makes on each side of the lane',
      purpose: 'The shot for when the rim is packed. You release it early and high, before the shot blocker can reach it.',
      steps: ['Stand 6–8 feet from the rim, just inside the dotted line.', 'Take a short one-two step and jump off two feet (easier to control) or one foot.', 'Lift the ball with one hand, elbow under it, and push it up, not out. Think high and soft, with very little wrist snap.', 'The ball should peak well above the rim and drop straight in.', 'Land where you took off. Do not drift into the big man.'],
      mistakes: ['Shooting it flat, like a normal jump shot.', 'Drifting forward into the defender.', 'Rushing: the floater is a touch shot.'],
      mods: ['Start 3–4 feet from the rim with no jump, just the high one-hand push.'],
      harder: [{ t: 'Three takeoffs: 5 makes off the left foot, 5 off the right foot, 5 off both feet.', pro: 'CJ McCollum practises his floater off each foot and off both.' }, { t: 'Change the height and the target: some high over a tall defender, some off the glass from the side.', pro: 'McCollum adjusts how high he shoots it, and whether he uses the backboard, to the defender.' }, 'Shoot over a friend holding a hand or a broom up near the rim. Use the left hand on the left side.'],
      frames: [{ label: 'Short step, go up', pose: { torso: 174, legN: [32, -10, 90], legF: [20, -14, 90], armN: [95, 160], armF: [80, 140], x: 40 }, props: [bl('handN', [0, -7]), HOOP] }, { label: 'High, soft', pose: FLOAT, props: [bl('handN', [4, -7]), HOOP], arrows: [{ a: 'handN', ao: [11, -9], b: [92, 27], c: -9, dash: true }] }]
    },
    {
      id: 'sk_drive_floater', shots: { made: 10, hint: 'Count how many shots it takes to get your 10 makes.' }, name: 'Drive into floater', cat: 'skill', log: 'reps', rest: 0, dose: '10 makes, alternating sides',
      purpose: 'Puts the floater into your real game: you drive hard, see the paint is full, and stop short to float it instead of passing out.',
      steps: ['Start on the wing behind the three-point line.', 'Take two hard dribbles toward the rim, the way you normally drive.', 'Around the dotted line, stop short with a quick one-two or a jump stop.', 'Go straight up and float it high over an imaginary shot blocker.', 'Alternate: right wing, then left wing.'],
      mistakes: ['Driving all the way to the rim out of habit.', 'Floating while still moving forward at full speed.', 'Deciding too late.'],
      mods: ['Walk the footwork first: two dribbles, stop, float.'],
      harder: ['Add a hesitation or crossover before the drive.', { t: 'Take one or two extra dribbles to get closer before you stop, for a shorter floater.', pro: 'Mike Conley describes doing exactly this against big men who drop back.' }, { t: 'Read a friend at the rim: if they stay back, floater. If they step up, go by for the layup.', pro: 'Jeremy Lamb: read the defense and take what they give you.' }],
      frames: [{ label: 'Two hard dribbles', pose: DRIVE, props: [bl('handN', [4, 14])], arrows: [{ a: [12, 22], b: [70, 22] }] }, { label: 'Stop short', pose: m(DIP, { torso: 150, armN: [45, 105], armF: [38, 98] }), props: [bl('handN', [3, -3])] }, { label: 'Float it', pose: FLOAT, props: [bl('handN', [4, -7]), HOOP], arrows: [{ a: 'handN', ao: [11, -9], b: [92, 27], c: -9, dash: true }] }]
    },
    {
      id: 'sk_pullup', shots: { made: 20, hint: 'Count how many shots it takes to get your 20 makes.' }, name: 'One-dribble pull-up', cat: 'skill', log: 'reps', rest: 0, dose: '10 makes going right, 10 going left',
      purpose: 'The simplest shot off the dribble, and the closest to the catch-and-shoot you already trust. One dribble, stop, and shoot your normal shot.',
      steps: ['Start at the three-point line in a ready position, as if you just caught the ball.', 'Take one hard dribble toward the elbow.', 'Plant your inside foot, then your outside foot (a one-two), and get square and balanced.', 'Rise and shoot your normal jump shot from 12–15 feet.', 'Ten makes going right, ten going left.'],
      mistakes: ['Drifting sideways on the shot.', 'A soft dribble that leaves the ball low and late.', 'Changing your shooting form because you moved first.'],
      mods: ['One dribble, stop and hold, without shooting, until the stop is balanced.'],
      harder: ['Shot fake first, then the one-dribble pull-up.', 'Two dribbles, then pull up.', 'Add a hesitation or crossover into the pull-up.'],
      frames: [{ label: 'One hard dribble', pose: DRIVE, props: [bl('handN', [4, 14])], arrows: [{ a: [12, 22], b: [70, 22] }] }, { label: 'Rise, shoot', pose: m(SHOOT, { lift: 4, legN: [6, 0, 40], legF: [2, -3, 40], x: 50 }), props: [bl('handN', [1, -8]), HOOP] }]
    },
    {
      id: 'sk_catch_shoot', shots: { made: 25, hint: 'Count how many shots it takes to get your 25 makes.' }, name: 'Catch-and-shoot: 5 spots', cat: 'skill', log: 'reps', rest: 0, dose: '5 makes at each of 5 spots',
      purpose: 'This is your best weapon, so keep it sharp. The other drills add options. This one keeps your base.',
      steps: ['Five spots: both corners, both wings and the top of the key.', 'Spin the ball out to yourself, or have a friend pass, and catch it with your feet and hands ready.', 'Step into the shot in one motion: no extra dip or dribble.', 'Five makes, then move to the next spot.'],
      mistakes: ['Catching flat-footed and then getting ready.', 'Rushing the release.', 'Fading backward.'],
      mods: ['Step in to mid-range if the three is short today.'],
      harder: ['Count makes out of 25 attempts and try to beat your best.', { t: 'Two in a row: make two in a row at each of the 5 spots before you move on. Time it and try to beat your time.', pro: 'A game Stephen Curry plays with his trainer Brandon Payne.' }, 'The same game, but jog in from half court to each catch.'],
      frames: [{ label: 'Feet and hands ready', pose: m(ATH, { armN: [75, 125], armF: [65, 115], x: 30 }), props: [{ t: 'ball', x: 108, y: 48, front: true }], arrows: [{ a: [100, 50], b: 'handN', bo: [9, -1], dash: true }] }, { label: 'One motion', pose: m(SHOOT, { x: 44 }), props: [bl('handN', [1, -8]), HOOP] }]
    },
    {
      id: 'sk_free_throws', shots: { taken: 10, hint: 'Shoot 10 and enter how many went in.' }, name: 'Free throws when tired', cat: 'skill', log: 'reps', rest: 0, dose: '10 shots to finish, count your makes',
      purpose: 'You get fouled a lot driving to the rim. Free throws while you are breathing hard are free points in a real game.',
      steps: ['Do these last, while you are still breathing hard.', 'Use the same routine every time: the same number of dribbles, a breath, then shoot.', 'Two shots at a time, then step off the line and back on, like a real trip to the line.', 'Count how many you make out of 10.'],
      mistakes: ['Rushing because you are tired.', 'Changing your routine from shot to shot.'],
      mods: ['Shoot five instead of ten on a short day.'],
      harder: ['Run to half court and back between each pair.', 'Do not leave until you make two in a row.', 'Finish with five in a row.'],
      frames: [{ label: 'Same routine', pose: { torso: 170, legN: [20, -8, 90], legF: [16, -10, 90], armN: [42, 92], armF: [36, 86], x: 44 }, props: [bl('handN', [3, 8]), HOOP] }, { label: 'Hold it', pose: m(SHOOT, { armN: [125, 140], armF: [100, 135], x: 38 }), props: [bl('handN', [5, -7]), HOOP], arrows: [{ a: 'handN', ao: [12, -9], b: [91, 27], c: -9, dash: true }] }]
    }
  );

  const byId = {};
  list.forEach(e => (byId[e.id] = e));
  const CAT_LABEL = { cardio: 'Conditioning', mobility: 'Mobility', lower: 'Lower body', plyo: 'Jump / plyometric', agility: 'Agility', upper: 'Upper body', core: 'Core', rehab: 'Elbow — prescribed', 'rehab-add': 'Elbow — additional (needs physio approval)', game: 'Basketball', skill: 'Basketball skill' };
  return { list, byId, CAT_LABEL };
})();
