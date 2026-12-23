/* HoopLab — vector exercise illustration engine.
   Figures are built from joint angles (0° = straight down, 90° = forward/right, 180° = up, -90° = back/left)
   so every pose is anatomically proportioned. No external images are used. */
const FIG = (() => {
  const L = { thigh: 24, shin: 23, foot: 8, torso: 33, ua: 16, fa: 15, hr: 7 };
  const PW = 120, PH = 140, FLOOR = 132;
  const rad = a => a * Math.PI / 180;
  const d = (a, len) => [Math.sin(rad(a)) * len, Math.cos(rad(a)) * len];
  const add = (p, v) => [p[0] + v[0], p[1] + v[1]];
  const f = n => Math.round(n * 10) / 10;
  const P = p => `${f(p[0])},${f(p[1])}`;

  function solve(p) {
    const hip = p.hip ? [...p.hip] : [60, 60];
    const front = !!p.front;
    const t = p.torso ?? 180;
    const hw = front ? 6 : 0, sw = front ? 11 : 0;
    const sh = add(hip, d(t, L.torso));
    const head = add(sh, d(p.headA ?? t, L.hr + 4));
    const J = { hip, sh, head };
    [['N', hw], ['F', -hw]].forEach(([k, off]) => {
      const s = p['leg' + k] || [0, 0, 90];
      const root = [hip[0] + off, hip[1]];
      const knee = add(root, d(s[0], L.thigh));
      const ankle = add(knee, d(s[1], L.shin));
      const fa = s[2] ?? (front ? (k === 'N' ? 90 : -90) : 90);
      const toe = add(ankle, d(fa, L.foot * (front ? 0.6 : 1)));
      Object.assign(J, { ['hip' + k]: root, ['knee' + k]: knee, ['ankle' + k]: ankle, ['toe' + k]: toe });
    });
    [['N', sw], ['F', -sw]].forEach(([k, off]) => {
      const s = p['arm' + k] || [4, 4];
      const root = [sh[0] + off, sh[1]];
      const elbow = add(root, d(s[0], L.ua));
      const hand = add(elbow, d(s[1], L.fa));
      Object.assign(J, { ['sh' + k]: root, ['elbow' + k]: elbow, ['hand' + k]: hand });
    });
    if (!p.hip) {
      let maxY;
      if (p.ground === 'all') {
        maxY = Math.max(...Object.entries(J).map(([n, v]) => v[1] + (n === 'head' ? L.hr : n.startsWith('hand') ? 3.5 : (n === 'hip' || n === 'sh') ? 7.5 : 4)));
      } else {
        maxY = Math.max(J.ankleN[1] + 3, J.toeN[1] + 2.5, J.ankleF[1] + 3, J.toeF[1] + 2.5);
      }
      const pts = Object.values(J);
      const minY = Math.min(...pts.map(v => v[1])) - L.hr - 2;
      let lift = p.lift || 0;
      const top = FLOOR - maxY - lift + minY - 0; // top after shift
      const over = 17 - (minY + FLOOR - maxY - lift);
      if (over > 0 && lift > 0) lift = Math.max(3, lift - over);
      const dy = FLOOR - maxY - lift;
      let dx;
      if (p.x != null) dx = p.x - hip[0];
      else { const xs = pts.map(v => v[0]); dx = 60 - (Math.min(...xs) + Math.max(...xs)) / 2; }
      for (const k in J) J[k] = [J[k][0] + dx, J[k][1] + dy];
    }
    return J;
  }

  const seg = (a, b, w, c) => `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" stroke-width="${w}" class="${c}"/>`;
  const dot = (p, r, c) => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${r}" class="${c}"/>`;

  function figure(J, p, cls = '') {
    const front = !!p.front;
    const arm = (k, c) => seg(J['sh' + k], J['elbow' + k], 7.5, c) + seg(J['elbow' + k], J['hand' + k], 6.2, c) + dot(J['hand' + k], 3.6, c + 'h');
    const leg = (k, c) => seg(J['hip' + k], J['knee' + k], 10.5, c) + seg(J['knee' + k], J['ankle' + k], 8.2, c) + seg(J['ankle' + k], J['toe' + k], 5, c);
    let s = `<g class="figure ${cls}">`;
    if (front) {
      s += leg('N', 'fN') + leg('F', 'fN');
      const a = add(J.hipN, [3, 2]), b = add(J.hipF, [-3, 2]), c = add(J.shF, [-2, 0]), e = add(J.shN, [2, 0]);
      s += `<path d="M${P(a)}L${P(b)}L${P(c)}L${P(e)}Z" class="fbody"/>`;
      s += seg(J.sh, J.head, 6, 'fN') + dot(J.head, L.hr, 'fNh');
      s += arm('N', 'fN') + arm('F', 'fN');
    } else {
      s += arm('F', 'fF') + leg('F', 'fF');
      s += seg(J.hip, J.sh, 15, 'fN') + seg(J.sh, J.head, 6, 'fN') + dot(J.head, L.hr, 'fNh');
      s += leg('N', 'fN') + arm('N', 'fN');
      if (p.farFront) s += arm('F', 'fF');
      s += dot(add(J.head, [ (p.face ?? 1) * 4.5, -1]), 1.3, 'eye');
    }
    return s + '</g>';
  }

  const pt = (J, v) => (typeof v === 'string' ? J[v] : v);

  const PROPS = {
    barbell: (J, o) => { const [x, y] = add(pt(J, o.at), o.off || [-8, 2]); return `<circle cx="${f(x)}" cy="${f(y)}" r="7" class="eq"/><circle cx="${f(x)}" cy="${f(y)}" r="2" class="eye"/>`; },
    kb: (J, o) => { const [x, y] = add(pt(J, o.at), o.off || [3, 5]); return `<path d="M${f(x - 4)},${f(y - 4)} q4,-8 8,0" class="eqs"/><circle cx="${f(x)}" cy="${f(y + 1)}" r="6.5" class="eq"/>`; },
    db: (J, o) => {
      const [x, y] = add(pt(J, o.at), o.off || [0, 0]);
      if (o.v) return `<rect x="${f(x - 1.5)}" y="${f(y - 7)}" width="3" height="14" class="eq"/><rect x="${f(x - 4.5)}" y="${f(y - 8.5)}" width="9" height="4" rx="1.2" class="eq"/><rect x="${f(x - 4.5)}" y="${f(y + 4.5)}" width="9" height="4" rx="1.2" class="eq"/>`;
      return `<rect x="${f(x - 7)}" y="${f(y - 1.5)}" width="14" height="3" class="eq"/><rect x="${f(x - 8.5)}" y="${f(y - 4.5)}" width="4" height="9" rx="1.2" class="eq"/><rect x="${f(x + 4.5)}" y="${f(y - 4.5)}" width="4" height="9" rx="1.2" class="eq"/>`;
    },
    bench: (J, o) => `<rect x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h || 5}" rx="2" class="eq"/><line x1="${o.x + 5}" y1="${o.y + 4}" x2="${o.x + 5}" y2="${FLOOR}" class="eqs"/><line x1="${o.x + o.w - 5}" y1="${o.y + 4}" x2="${o.x + o.w - 5}" y2="${FLOOR}" class="eqs"/>`,
    box: (J, o) => `<rect x="${o.x}" y="${FLOOR - o.h}" width="${o.w}" height="${o.h}" rx="2" class="eqbox"/>`,
    table: (J, o) => `<rect x="${o.x}" y="${o.y}" width="${o.w}" height="5" rx="1.5" class="eq"/><line x1="${o.x + o.w - 8}" y1="${o.y + 5}" x2="${o.x + o.w - 8}" y2="${FLOOR}" class="eqs"/>`,
    seat: (J, o) => `<rect x="${o.x}" y="${o.y}" width="${o.w}" height="5" rx="2" class="eq"/><line x1="${o.x + o.w / 2}" y1="${o.y + 5}" x2="${o.x + o.w / 2}" y2="${FLOOR}" class="eqs"/><line x1="${o.x + o.w / 2 - 12}" y1="${FLOOR}" x2="${o.x + o.w / 2 + 12}" y2="${FLOOR}" class="eqs"/>`,
    pad: (J, o) => `<line x1="${o.x1}" y1="${o.y1}" x2="${o.x2}" y2="${o.y2}" stroke-width="6" class="eqline"/>`,
    cable: (J, o) => { const a = pt(J, o.from), b = o.to; return `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${b[0]}" y2="${b[1]}" class="cable"/><circle cx="${b[0]}" cy="${b[1]}" r="4" class="eq"/>`; },
    stack: (J, o) => `<rect x="${o.x}" y="${o.y}" width="${o.w || 10}" height="${FLOOR - o.y}" rx="2" class="eqbox"/>`,
    handle: (J, o) => { const [x, y] = pt(J, o.at); return o.v ? `<line x1="${f(x)}" y1="${f(y - 6)}" x2="${f(x)}" y2="${f(y + 6)}" stroke-width="3.5" class="eqline"/>` : `<line x1="${f(x - 9)}" y1="${f(y)}" x2="${f(x + 9)}" y2="${f(y)}" stroke-width="3.5" class="eqline"/>`; },
    cone: (J, o) => `<path d="M${o.x - 5},${FLOOR} L${o.x},${FLOOR - 11} L${o.x + 5},${FLOOR}Z" class="cone"/>`,
    ball: (J, o) => { const [x, y] = o.at ? add(pt(J, o.at), o.off || [0, 0]) : [o.x, o.y]; const r = o.r || 6; return `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" class="ball"/><path d="M${f(x - r)},${f(y)}H${f(x + r)}M${f(x)},${f(y - r)}V${f(y + r)}" class="ballline"/>`; },
    tball: (J, o) => { const [x, y] = add(pt(J, o.at), o.off || [0, 0]); return `<circle cx="${f(x)}" cy="${f(y)}" r="${o.r || 5}" class="eq"/>`; },
    hoop: (J, o) => `<line x1="${o.x + 14}" y1="${o.y - 20}" x2="${o.x + 14}" y2="${o.y + 6}" stroke-width="3" class="eqline"/><line x1="${o.x - 8}" y1="${o.y}" x2="${o.x + 14}" y2="${o.y}" stroke-width="2.5" class="rim"/><path d="M${o.x - 7},${o.y + 1} L${o.x - 3},${o.y + 11} L${o.x + 9},${o.y + 11} L${o.x + 13},${o.y + 1}" class="net"/>`,
    mark: (J, o) => `<line x1="${o.x}" y1="${FLOOR - 1}" x2="${o.x}" y2="${FLOOR + 3}" stroke-width="2" class="eqline"/>`,
    wall: (J, o) => `<rect x="${o.x}" y="20" width="6" height="${FLOOR - 20}" class="eqbox"/>`,
    plate: (J, o) => `<line x1="${o.x}" y1="${o.y1}" x2="${o.x}" y2="${o.y2}" stroke-width="5" class="eqline"/>`,
    text: (J, o) => `<text x="${o.x}" y="${o.y}" class="ftxt${o.c ? ' ' + o.c : ''}" text-anchor="${o.a || 'middle'}">${o.s}</text>`,
    bike: (J) => {
      const seat = add(J.hip, [-3, 7]); const bar = J.handN;
      const crank = [(J.ankleN[0] + J.ankleF[0]) / 2, (J.ankleN[1] + J.ankleF[1]) / 2];
      const fw = add(crank, [24, 2]);
      return `<line x1="${f(crank[0] - 34)}" y1="${FLOOR}" x2="${f(crank[0] + 40)}" y2="${FLOOR}" stroke-width="4" class="eqline"/>` +
        `<path d="M${P(seat)} L${P(crank)} L${P([crank[0] - 26, FLOOR])}" class="eqframe"/>` +
        `<path d="M${P(crank)} L${P(fw)} L${P([bar[0] + 4, bar[1] + 6])}" class="eqframe"/>` +
        `<line x1="${f(fw[0])}" y1="${f(fw[1])}" x2="${f(fw[0] + 8)}" y2="${FLOOR}" class="eqframe"/>` +
        `<circle cx="${f(fw[0])}" cy="${f(fw[1])}" r="11" class="eqring"/>` +
        `<rect x="${f(seat[0] - 9)}" y="${f(seat[1] - 2)}" width="17" height="4.5" rx="2" class="eq"/>` +
        `<line x1="${f(bar[0] - 3)}" y1="${f(bar[1])}" x2="${f(bar[0] + 6)}" y2="${f(bar[1] + 1)}" stroke-width="3.5" class="eqline"/>` +
        `<circle cx="${f(crank[0])}" cy="${f(crank[1])}" r="9" class="eqring"/>`;
    },
    incline: (J, o) => `<path d="M2,${FLOOR} L118,${FLOOR - 10} L118,${FLOOR + 2} L2,${FLOOR + 2}Z" class="eqbox"/>`
  };

  function arrow(J, a) {
    const A = add(pt(J, a.a), a.ao || [0, 0]), B = add(pt(J, a.b ?? a.a), a.bo || [0, 0]);
    const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, dx = B[0] - A[0], dy = B[1] - A[1];
    const len = Math.hypot(dx, dy) || 1, k = a.c || 0;
    const C = [mx - dy / len * k, my + dx / len * k];
    const head = (tip, from) => {
      const ux = tip[0] - from[0], uy = tip[1] - from[1], ul = Math.hypot(ux, uy) || 1, nx = ux / ul, ny = uy / ul, hs = 5;
      return `<path d="M${P([tip[0] - nx * hs - ny * hs * 0.65, tip[1] - ny * hs + nx * hs * 0.65])}L${P(tip)}L${P([tip[0] - nx * hs + ny * hs * 0.65, tip[1] - ny * hs - nx * hs * 0.65])}" class="arwh${a.m ? ' m' : ''}"/>`;
    };
    let s = `<path d="M${P(A)} Q${P(C)} ${P(B)}" class="arw${a.dash ? ' dash' : ''}${a.m ? ' m' : ''}"/>` + head(B, C);
    if (a.both) s += head(A, C);
    return s;
  }

  function panel(fr, i) {
    const J = fr.pose ? solve(fr.pose) : {};
    let s = `<g transform="translate(${i * PW},0)">`;
    if (!fr.noFloor) s += `<line x1="3" y1="${FLOOR}" x2="${PW - 3}" y2="${FLOOR}" class="gnd"/>`;
    (fr.props || []).filter(o => !o.front).forEach(o => (s += PROPS[o.t](J, o)));
    if (fr.raw) s += typeof fr.raw === 'function' ? fr.raw() : fr.raw;
    if (fr.ghost) { const G = solve(fr.ghost); s += figure(G, fr.ghost, 'ghost'); }
    if (fr.pose) s += figure(J, fr.pose);
    (fr.props || []).filter(o => o.front).forEach(o => (s += PROPS[o.t](J, o)));
    (fr.arrows || []).forEach(a => (s += arrow(J, a)));
    if (fr.label) s += `<text x="5" y="11" class="flabel">${i + 1} · ${fr.label}</text>`;
    return s + '</g>';
  }

  function render(frames, opts = {}) {
    if (!frames || !frames.length) return '';
    const n = frames.length;
    let s = `<svg viewBox="0 0 ${n * PW} ${PH}" class="fig" role="img" aria-label="${opts.alt || 'Exercise illustration'}" xmlns="http://www.w3.org/2000/svg">`;
    for (let i = 1; i < n; i++) s += `<line x1="${i * PW}" y1="14" x2="${i * PW}" y2="${PH - 14}" class="fdiv"/>`;
    frames.forEach((fr, i) => (s += panel(fr, i)));
    return s + '</svg>';
  }

  /* ---------- Forearm / hand close-ups for rehab (side view, forearm on a table) ---------- */
  const H = {};
  H.table = (y = 89, w = 120) => `<rect x="0" y="${y}" width="${w}" height="6" rx="2" class="eq"/><line x1="10" y1="${y + 6}" x2="10" y2="${y + 16}" class="eqs"/>`;
  // affected (right) forearm resting on table: elbow (12,y) → wrist (wx,y)
  H.forearm = (y = 80, wx = 56) => seg([2, 26], [12, y], 17, 'fN') + seg([12, y], [wx, y], 15, 'fN');
  // hand from wrist w at angle ang (0 = straight ahead, +ve = up). palm: 'up'|'down'. fist / curl / open
  H.hand = (w, ang, o = {}) => {
    const u = [Math.cos(rad(ang)), -Math.sin(rad(ang))];
    const nUp = [u[1], -u[0]];
    const c = o.cls || 'fN';
    const m = add(w, [u[0] * 17, u[1] * 17]);
    let s = seg(add(w, [u[0] * 2, u[1] * 2]), m, 16.5, c);
    if (o.fist) { const fc = add(m, [u[0] * 3, u[1] * 3]); s += `<circle cx="${f(fc[0])}" cy="${f(fc[1])}" r="10.5" class="${c}h"/>`; const k1 = add(fc, [nUp[0] * 5 + u[0] * 4, nUp[1] * 5 + u[1] * 4]), k2 = add(fc, [-nUp[0] * 5 + u[0] * 4, -nUp[1] * 5 + u[1] * 4]); s += `<line x1="${f(k1[0])}" y1="${f(k1[1])}" x2="${f(k2[0])}" y2="${f(k2[1])}" class="crease"/>`; }
    else if (o.curl) { const k = add(m, [u[0] * 9, u[1] * 9]); s += seg(m, k, 11, c) + seg(k, add(k, [nUp[0] * 9 + u[0] * 2, nUp[1] * 9 + u[1] * 2]), 10, c); }
    else s += seg(m, add(m, [u[0] * 18, u[1] * 18]), 11, c);
    // wrist crease so the hand reads as a separate segment
    const c1 = add(w, [nUp[0] * 7, nUp[1] * 7]), c2 = add(w, [-nUp[0] * 7, -nUp[1] * 7]);
    s += `<line x1="${f(c1[0])}" y1="${f(c1[1])}" x2="${f(c2[0])}" y2="${f(c2[1])}" class="crease"/>`;
    if (o.palm === 'up' || o.palm === 'down') {
      const sg = o.palm === 'up' ? 1 : -1;
      const a = add(w, [nUp[0] * 10.5 * sg + u[0] * 3, nUp[1] * 10.5 * sg + u[1] * 3]);
      const b = add(a, [u[0] * 15, u[1] * 15]);
      s += `<line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0])}" y2="${f(b[1])}" class="palm"/>`;
    }
    return s;
  };
  H.helper = (from, to, w = 12) => { const dx = to[0] - from[0], dy = to[1] - from[1], l = Math.hypot(dx, dy); const t2 = [to[0] + dx / l * 14, to[1] + dy / l * 14]; return seg(from, to, w, 'fF') + seg(to, t2, 13, 'fF') + `<line x1="${f(to[0] - dy / l * 6)}" y1="${f(to[1] + dx / l * 6)}" x2="${f(to[0] + dy / l * 6)}" y2="${f(to[1] - dx / l * 6)}" class="crease"/>`; };
  H.arrow = (a, b, opt = {}) => arrow({}, Object.assign({ a, b }, opt));
  H.txt = (x, y, s, c = '') => `<text x="${x}" y="${y}" class="ftxt ${c}" text-anchor="middle">${s}</text>`;

  // top-down hand for finger extension
  H.handTop = (cx, cy, spread, band) => {
    let s = `<rect x="${cx - 13}" y="${cy - 4}" width="26" height="30" rx="10" class="fNh"/>` + seg([cx, cy + 22], [cx, cy + 50], 18, 'fN');
    const angs = [-1.5, -0.5, 0.5, 1.5].map(k => k * (spread ? 13 : 3.5));
    const xs = [-9, -3, 3, 9];
    const lens = [20, 24, 23, 18];
    const tips = [];
    angs.forEach((a, i) => { const b = [cx + xs[i], cy]; const t = add(b, [Math.sin(rad(a)) * lens[i], -Math.cos(rad(a)) * lens[i]]); tips.push(t); s += seg(b, t, 6, 'fN'); });
    // thumb
    s += seg([cx - 12, cy + 16], [cx - 22 - (spread ? 4 : 0), cy + 3], 7, 'fN');
    if (band) {
      const pts = tips.map(t => add(t, [0, 7]));
      s += `<path d="M${P(pts[0])} ${pts.slice(1).map(p => 'L' + P(p)).join(' ')}" class="band"/>`;
      s += `<path d="M${P(pts[0])} Q${f(cx)},${f(pts[0][1] + 7)} ${P(pts[3])}" class="band"/>`;
    }
    return s;
  };

  /* ---------- Moving figure: one panel that glides between the frames ----------
     Joint angles are blended (so limbs keep their length), then the whole figure is placed by its
     steadiest joint: planted feet stay planted, a hanging body stays under its hands. */
  const lerp = (a, b, t) => a + (b - a) * t;
  const full = p => {
    const front = !!p.front, leg = k => { const s = p['leg' + k] || [0, 0, 90]; return [s[0], s[1], s[2] ?? (front ? (k === 'N' ? 90 : -90) : 90)]; };
    return { front, torso: p.torso ?? 180, headA: p.headA ?? p.torso ?? 180, legN: leg('N'), legF: leg('F'), armN: p.armN || [4, 4], armF: p.armF || [4, 4] };
  };
  const ANCHORS = ['ankleN', 'ankleF', 'toeN', 'toeF', 'handN', 'handF', 'hip', 'sh', 'head'];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function prep(frames) {
    if (!frames || frames.length < 2 || frames.some(fr => !fr.pose || fr.raw) || frames.some(fr => !!fr.pose.front !== !!frames[0].pose.front)) return null;
    const n = frames.length, J = frames.map(fr => solve(fr.pose)), P = frames.map(fr => full(fr.pose));
    let travel = 0;
    const anchor = J.map((a, i) => {
      const b = J[(i + 1) % n];
      Object.keys(a).forEach(k => { travel = Math.max(travel, dist(a[k], b[k])); });
      return ANCHORS.reduce((best, k) => (dist(a[k], b[k]) < dist(a[best], b[best]) - 0.01 ? k : best), ANCHORS[0]);
    });
    return travel < 3 ? null : { frames, n, J, P, anchor };
  }
  const mixProp = (a, b, e) => {
    const o = Object.assign({}, e < 0.5 ? a : b);
    Object.keys(a).forEach(k => {
      if (typeof a[k] === 'number' && typeof b[k] === 'number') o[k] = lerp(a[k], b[k], e);
      else if (Array.isArray(a[k]) && Array.isArray(b[k]) && a[k].length === b[k].length && a[k].every(v => typeof v === 'number')) o[k] = a[k].map((v, i) => lerp(v, b[k][i], e));
    });
    return o;
  };
  /* pos runs 0..n; each whole step holds a frame, then moves to the next (the last one moves back to the first) */
  function moveInner(M, pos) {
    const { frames, n, J, P } = M, HOLD = M.hold ?? 0.34;
    pos = ((pos % n) + n) % n;
    const i = Math.floor(pos), j = (i + 1) % n, u = pos - i;
    const x = u < HOLD ? 0 : (u - HOLD) / (1 - HOLD), e = x * x * (3 - 2 * x);
    const A = P[i], B = P[j], mixA = (a, b) => a.map((v, k) => lerp(v, b[k], e));
    const pose = { front: A.front, hip: [0, 0], torso: lerp(A.torso, B.torso, e), headA: lerp(A.headA, B.headA, e), legN: mixA(A.legN, B.legN), legF: mixA(A.legF, B.legF), armN: mixA(A.armN, B.armN), armF: mixA(A.armF, B.armF) };
    const near = e < 0.5 ? frames[i] : frames[j];
    pose.face = near.pose.face; pose.farFront = near.pose.farFront;
    const K = solve(pose), a = M.anchor[i], tx = lerp(J[i][a][0], J[j][a][0], e) - K[a][0], ty = lerp(J[i][a][1], J[j][a][1], e) - K[a][1];
    for (const k in K) K[k] = [K[k][0] + tx, K[k][1] + ty];
    const pa = frames[i].props || [], pb = frames[j].props || [];
    const props = pa.length === pb.length && pa.every((o, k) => o.t === pb[k].t && o.t !== 'text') ? pa.map((o, k) => mixProp(o, pb[k], e)) : (near.props || []);
    let s = '';
    if (!near.noFloor) s += `<line x1="3" y1="${FLOOR}" x2="${PW - 3}" y2="${FLOOR}" class="gnd"/>`;
    props.filter(o => !o.front).forEach(o => (s += PROPS[o.t](K, o)));
    s += figure(K, pose);
    props.filter(o => o.front).forEach(o => (s += PROPS[o.t](K, o)));
    if (near.label) s += `<text x="5" y="11" class="flabel">${(e < 0.5 ? i : j) + 1} · ${near.label}</text>`;
    return s;
  }
  const moving = (M, id, alt) => `<svg viewBox="0 0 ${PW} ${PH}" class="fig figmove" data-ex="${id}" role="img" aria-label="${alt || 'Exercise illustration'}" xmlns="http://www.w3.org/2000/svg">${moveInner(M, 0)}</svg>`;

  return { render, H, PW, PH, FLOOR, solve, prep, moveInner, moving, draw: p => figure(solve(p), p) };
})();
