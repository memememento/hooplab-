/* HoopLab — core: utilities, storage, photos DB, charts, icons, timer, sheets */
'use strict';
const APP_VERSION = '1.14.0';
const LS_KEY = 'hooplab.v1';

/* ---------- dates & utils ---------- */
const pad2 = n => String(n).padStart(2, '0');
const dstr = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const today = () => dstr(new Date());
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return dstr(d); };
const dayIdx = s => (parseD(s).getDay() + 6) % 7; // Mon=0
const dayKey = s => PROGRAM.DAYS[dayIdx(s)];
const mondayOf = s => addDays(s, -dayIdx(s));
const dnum = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; }; // whole days, the same in every time zone
const localDay = iso => dstr(new Date(iso)); // a saved timestamp as the local calendar day
const daysBetween = (a, b) => dnum(b) - dnum(a);
const fmtD = (s, o = { month: 'short', day: 'numeric' }) => parseD(s).toLocaleDateString(undefined, o);
const fmtDL = s => parseD(s).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : null; };
const r1 = n => Math.round(n * 10) / 10;
const NIL = '<span class="nil">–</span>'; // "no value yet" in a big number slot
const avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- state ---------- */
function defaultState() {
  const t = today();
  return {
    v: 1, created: t,
    profile: { age: 24, heightIn: 72, startWeight: 211, goalWeight: 200, proteinGoal: 160, standingReach: null, reachDate: null, dunkClearance: 6, weighDay: 'sun', theme: 'dark' },
    program: { week: 1, startDate: mondayOf(t), deload: false, history: [] },
    readiness: {}, workouts: {}, customRx: {}, games: [], elbow: {}, rehab: {}, heat: {}, extraApproval: {},
    jumps: [], milestones: {}, plyo: { unlocked: { 1: true }, criteria: {}, log: {} },
    protein: {}, weights: [], notes: [], skills: { log: [], lvl: {}, rate: {}, shots: {} }, physio: { notes: [], days: 28 }, cal: {}, stretch: {},
    coach: { auto: true, loads: {}, history: [], pending: [], byKey: {}, ai: {} }
  };
}
let S;
function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    S = raw ? migrate(JSON.parse(raw)) : defaultState();
  } catch (e) { console.error(e); S = defaultState(); }
}
function migrate(s) {
  const d = defaultState();
  for (const k in d) if (s[k] === undefined) s[k] = d[k];
  s.profile = Object.assign(d.profile, s.profile || {});
  s.program = Object.assign(d.program, s.program || {});
  s.plyo = Object.assign(d.plyo, s.plyo || {});
  return s;
}
let saveWarned = false;
function save() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(S)); }
  catch (e) { if (!saveWarned) { toast('Could not save — storage may be full. Export a backup.'); saveWarned = true; } }
}

/* ---------- photo storage (IndexedDB, local only) ---------- */
const PhotoDB = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((res, rej) => {
      if (!('indexedDB' in window)) return rej(new Error('IndexedDB unavailable'));
      const r = indexedDB.open('hooplab', 1);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('photos')) r.result.createObjectStore('photos', { keyPath: 'id' }); };
      r.onsuccess = () => { this.db = r.result; res(this.db); };
      r.onerror = () => rej(r.error);
    });
  },
  async run(mode, fn) {
    const db = await this.open();
    return new Promise((res, rej) => {
      const tx = db.transaction('photos', mode); const st = tx.objectStore('photos');
      const out = fn(st);
      tx.oncomplete = () => res(out && out.result !== undefined ? out.result : out);
      tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error);
    });
  },
  all() { return this.run('readonly', st => st.getAll()); },
  put(rec) { return this.run('readwrite', st => st.put(rec)); },
  del(id) { return this.run('readwrite', st => st.delete(id)); },
  clear() { return this.run('readwrite', st => st.clear()); }
};
const photoURLs = new Map();
function photoURL(p) {
  if (photoURLs.has(p.id)) return photoURLs.get(p.id);
  const u = URL.createObjectURL(new Blob([p.data], { type: p.type || 'image/jpeg' }));
  photoURLs.set(p.id, u); return u;
}
async function compressImage(file, maxSide = 1280, q = 0.82) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Could not read image')); i.src = url; });
    const sc = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * sc), h = Math.round(img.naturalHeight * sc);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    const blob = await new Promise(res => c.toBlob(res, 'image/jpeg', q));
    return { data: await blob.arrayBuffer(), type: 'image/jpeg', w, h, size: blob.size };
  } finally { URL.revokeObjectURL(url); }
}
const bufToDataURL = (buf, type) => new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(new Blob([buf], { type })); });
const dataURLToBuf = async u => (await (await fetch(u)).arrayBuffer());

/* ---------- icons ---------- */
const IC = (() => {
  const p = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  return {
    today: p('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
    train: p('<path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11"/>'),
    elbow: p('<path d="M4 20l6-7 4 2 6-11"/><circle cx="10" cy="13" r="2.2"/><path d="M14 4h6v6"/>'),
    dunk: p('<path d="M4 7h16"/><path d="M6 7l2 6h8l2-6"/><path d="M9 13l1 5M15 13l-1 5"/><circle cx="12" cy="3.5" r="1.5"/>'),
    progress: p('<path d="M3 20h18"/><path d="M6 16v-5M11 16V8M16 16v-3M21 16V5"/>'),
    gear: p('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    plus: p('<path d="M12 5v14M5 12h14"/>'),
    check: p('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    x: p('<path d="M6 6l12 12M18 6L6 18"/>'),
    timer: p('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>'),
    play: p('<path d="M7 4.5v15l12-7.5z"/>'),
    pause: p('<path d="M8 5v14M16 5v14"/>'),
    reset: p('<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>'),
    chev: p('<path d="M9 6l6 6-6 6"/>'),
    back: p('<path d="M15 6l-6 6 6 6"/>'),
    info: p('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'),
    warn: p('<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17h.01"/>'),
    camera: p('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
    trash: p('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
    download: p('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
    upload: p('<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>'),
    flame: p('<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 .8 1.5 1.5 2 2.5 2C11 7.5 11 5.5 12 3z"/>'),
    ball: p('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.6 5.6c3.4 3.4 3.4 9.4 0 12.8M18.4 5.6c-3.4 3.4-3.4 9.4 0 12.8"/>'),
    bike: p('<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-7h5l3 7M10 9L8.5 6H7M15 9l-1.5-3H16"/>'),
    bolt: p('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'),
    legs: p('<path d="M9 3v7l-2 5 2 6M15 3v7l2 5-2 6"/>'),
    feet: p('<path d="M3 17v-4l4-6 3 3 5 2c3 1 6 2 6 5z"/><path d="M3 17h18M11 10l-1.5 2M14 11l-1.5 2"/>'),
    rest: p('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'),
    arm: p('<path d="M5 19c2-6 4-8 8-9l3-5 3 2-2 5c-1 3-4 6-9 8"/>'),
    food: p('<path d="M6 3v8M4 3v5a2 2 0 0 0 4 0V3M6 11v10M16 21V3c2.5 1 4 3.5 4 7h-4"/>'),
    scale: p('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 9a4 4 0 0 1 8 0zM12 9l1.5-2"/>'),
    photo: p('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>'),
    note: p('<path d="M5 3h10l4 4v14H5z"/><path d="M9 12h6M9 16h6"/>'),
    edit: p('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
    medal: p('<circle cx="12" cy="14.5" r="5.5"/><path d="M8.5 9.5L6 3h4l2 4 2-4h4l-2.5 6.5"/>'),
    lock: p('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
    calendar: p('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    heart: p('<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>'),
    share: p('<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 12v8h14v-8"/>'),
    logo: `<svg viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#ff7a1a"/><circle cx="16" cy="16" r="9" fill="none" stroke="#0a0c10" stroke-width="2"/><path d="M7 16h18M16 7v18M10 9.5c3.5 3.5 3.5 9.5 0 13M22 9.5c-3.5 3.5-3.5 9.5 0 13" fill="none" stroke="#0a0c10" stroke-width="1.6"/></svg>`
  };
})();

/* ---------- in-app confirmation (native confirm() is blocked in some web views) ---------- */
function ask(msg, okLabel = 'Confirm') {
  return new Promise(res => {
    const d = $('#ask'); $('#askMsg').textContent = msg; $('#askOk').textContent = okLabel;
    d.classList.remove('hidden'); $('#askOk').focus();
    const done = v => { d.classList.add('hidden'); $('#askOk').onclick = $('#askCancel').onclick = null; res(v); };
    $('#askOk').onclick = () => done(true); $('#askCancel').onclick = () => done(false);
  });
}

/* ---------- toast ---------- */
let toastT;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400);
}

/* ---------- bottom sheet ---------- */
let SHEET = null;
function openSheet(title, renderFn, opts = {}) {
  if (SHEET && SHEET.opts.onClose) SHEET.opts.onClose(); // a sheet replaced by another still gets to clean up
  SHEET = { title, renderFn, opts };
  const sh = $('#sheet');
  $('#sheetTitle').textContent = title;
  $('#sheetBody').innerHTML = renderFn();
  $('#scrim').classList.remove('hidden'); sh.classList.remove('hidden');
  requestAnimationFrame(() => { $('#scrim').classList.add('on'); sh.classList.add('on'); });
  $('#sheetBody').scrollTop = 0;
  document.body.style.overflow = 'hidden'; document.body.classList.add('sheet-open');
  if (opts.onMount) opts.onMount($('#sheetBody'));
  figKick();
}
function refreshSheet(keepScroll = true) {
  if (!SHEET) return;
  const b = $('#sheetBody'); const st = b.scrollTop;
  $('#sheetTitle').textContent = SHEET.title;
  b.innerHTML = SHEET.renderFn();
  if (keepScroll) b.scrollTop = st;
  if (SHEET.opts.onMount) SHEET.opts.onMount(b);
  figKick();
}
function closeSheet() {
  if (!SHEET) return;
  const cb = SHEET.opts.onClose; SHEET = null;
  $('#scrim').classList.remove('on'); $('#sheet').classList.remove('on');
  document.body.style.overflow = ''; document.body.classList.remove('sheet-open');
  setTimeout(() => { if (!SHEET) { $('#scrim').classList.add('hidden'); $('#sheet').classList.add('hidden'); $('#sheetBody').innerHTML = ''; } }, 260);
  if (cb) cb();
}

/* swipe the sheet's header down to dismiss it (like native iOS sheets) */
function initSheetDrag() {
  const sh = $('#sheet'), top = $('#sheetTop'), scrim = $('#scrim');
  let y0 = null, dy = 0, t0 = 0;
  top.addEventListener('touchstart', e => { if (!SHEET || e.target.closest('button')) return; y0 = e.touches[0].clientY; dy = 0; t0 = Date.now(); }, { passive: true });
  top.addEventListener('touchmove', e => {
    if (y0 == null) return;
    dy = Math.max(0, e.touches[0].clientY - y0);
    sh.classList.add('drag'); sh.style.transform = `translateY(${dy}px)`; scrim.style.opacity = String(Math.max(0, 1 - dy / 600));
    if (e.cancelable) e.preventDefault();
  }, { passive: false });
  const end = () => {
    if (y0 == null) return;
    const v = dy / Math.max(1, Date.now() - t0);
    sh.classList.remove('drag'); sh.style.transform = ''; scrim.style.opacity = '';
    if (dy > 120 || (dy > 30 && v > 0.5)) closeSheet();
    y0 = null; dy = 0;
  };
  top.addEventListener('touchend', end); top.addEventListener('touchcancel', end);
}

/* ---------- rest timer ---------- */
const TIMER = {
  end: 0, remain: 0, total: 0, running: false, label: 'Rest', visible: false, done: false, iv: null, ac: null,
  start(sec, label = 'Rest') {
    this.total = sec; this.remain = sec * 1000; this.label = label; this.done = false; this.visible = true;
    try { this.ac = this.ac || new (window.AudioContext || window.webkitAudioContext)(); this.ac.resume && this.ac.resume(); } catch (e) { }
    this.resume();
  },
  resume() { if (this.remain <= 0) return; this.end = Date.now() + this.remain; this.running = true; this.loop(); this.draw(); },
  pause() { if (!this.running) return; this.remain = Math.max(0, this.end - Date.now()); this.running = false; clearInterval(this.iv); this.draw(); },
  reset() { this.remain = this.total * 1000; this.running = false; this.done = false; clearInterval(this.iv); this.draw(); },
  add(s) { if (this.running) this.end += s * 1000; else this.remain = Math.max(0, this.remain + s * 1000); this.total += s; this.done = false; this.draw(); },
  close() { this.running = false; this.visible = false; clearInterval(this.iv); this.draw(); },
  loop() {
    clearInterval(this.iv);
    this.iv = setInterval(() => {
      if (!this.running) return;
      const left = this.end - Date.now();
      if (left <= 0) { this.remain = 0; this.running = false; this.done = true; clearInterval(this.iv); this.beep(); }
      this.draw();
    }, 250);
  },
  left() { return this.running ? Math.max(0, this.end - Date.now()) : this.remain; },
  beep() {
    try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) { }
    try {
      const ac = this.ac; if (!ac) return;
      [0, 0.25, 0.5].forEach(t => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; o.connect(g); g.connect(ac.destination); g.gain.setValueAtTime(0.0001, ac.currentTime + t); g.gain.exponentialRampToValueAtTime(0.3, ac.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + t + 0.18); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + 0.2); });
    } catch (e) { }
  },
  fmt(ms) { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${pad2(s % 60)}`; },
  draw() {
    const el = $('#timer'); if (!el) return;
    el.classList.toggle('hidden', !this.visible); document.body.classList.toggle('timer-on', this.visible);
    el.classList.toggle('done', this.done);
    if (!this.visible) return;
    $('#tLabel').textContent = this.done ? `${this.label} — done` : this.label;
    $('#tTime').textContent = this.fmt(this.left());
    $('#tToggle').innerHTML = this.running ? IC.pause : IC.play;
    $('#tToggle').setAttribute('aria-label', this.running ? 'Pause timer' : 'Start timer');
    const bar = $('#tBar'); if (bar) bar.style.width = (this.total ? clamp(1 - this.left() / (this.total * 1000), 0, 1) * 100 : 0) + '%';
  }
};
document.addEventListener('visibilitychange', () => { if (!document.hidden) TIMER.draw(); });

/* ---------- charts (inline SVG) ---------- */
/* round axis steps (1, 2, 2.5, 5 × a power of ten) so charts read 200 / 205 / 210 instead of 199.1 / 203.4 */
function niceTicks(lo, hi, n = 3) {
  const raw = Math.max(hi - lo, 1e-9) / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / mag;
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag, t = [];
  for (let v = Math.floor(lo / step + 1e-9) * step; v < hi + step - step * 1e-6; v += step) t.push(+v.toFixed(6));
  return t;
}
/* a smooth line through the points that never overshoots them (monotone cubic) */
function smoothPath(P) {
  const n = P.length, pt = p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  const dx = [], m = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = P[i + 1][0] - P[i][0]; m[i] = dx[i] > 0 ? (P[i + 1][1] - P[i][1]) / dx[i] : 0; }
  if (n < 3 || dx.some(d => d <= 0)) return P.map((p, i) => (i ? 'L' : 'M') + pt(p)).join('');
  const t = [m[0]];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : 2 * m[i - 1] * m[i] / (m[i - 1] + m[i]);
  t[n - 1] = m[n - 2];
  let d = 'M' + pt(P[0]);
  for (let i = 0; i < n - 1; i++) d += `C${pt([P[i][0] + dx[i] / 3, P[i][1] + t[i] * dx[i] / 3])} ${pt([P[i + 1][0] - dx[i] / 3, P[i + 1][1] - t[i + 1] * dx[i] / 3])} ${pt(P[i + 1])}`;
  return d;
}
let CHART_N = 0;
function lineChart(o) {
  const series = o.series.map(s => Object.assign({}, s, { pts: s.pts.filter(p => p.y != null && Number.isFinite(p.y)).sort((a, b) => dnum(a.x) - dnum(b.x)) }));
  const all = series.flatMap(s => s.pts);
  if (!all.length) return `<div class="empty">${o.empty || 'No data yet'}</div>`;
  const W = 340, H = o.h || 170, pl = 34, pr = 12, pt = 16, pb = 24, id = 'cg' + (++CHART_N);
  const xs = all.map(p => dnum(p.x));
  let x0 = Math.min(...xs), x1 = Math.max(...xs); if (x1 - x0 < 6) { const c = (x0 + x1) / 2; x0 = c - 3; x1 = c + 3; }
  const ys = all.map(p => p.y); if (o.goal != null) ys.push(o.goal);
  let y0 = o.yMin ?? Math.min(...ys), y1 = o.yMax ?? Math.max(...ys);
  if (y1 - y0 < (o.minSpan || 2)) { const c = (y0 + y1) / 2, h = (o.minSpan || 2) / 2; y0 = o.yMin ?? c - h; y1 = o.yMax ?? c + h; }
  const ticks = niceTicks(y0, y1);
  if (o.yMin == null) y0 = ticks[0]; if (o.yMax == null) y1 = ticks[ticks.length - 1];
  const X = v => pl + (v - x0) / (x1 - x0) * (W - pl - pr), Y = v => pt + (1 - (v - y0) / (y1 - y0)) * (H - pt - pb);
  const fmt = v => (o.fmt ? o.fmt(v) : r1(v));
  let s = `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="${esc(o.alt || 'chart')}">`, defs = '', marks = '';
  ticks.filter(v => v >= y0 - 1e-9 && v <= y1 + 1e-9).forEach(v => { const y = Y(v); s += `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" class="gl"/><text x="${pl - 5}" y="${y + 3.5}" text-anchor="end">${fmt(v)}</text>`; });
  if (o.goal != null) s += `<line x1="${pl}" x2="${W - pr}" y1="${Y(o.goal)}" y2="${Y(o.goal)}" class="goal"/><text x="${W - pr}" y="${Y(o.goal) - 4}" text-anchor="end" style="fill:var(--green)">${o.goalLabel || 'goal'}</text>`;
  const minD = all.reduce((a, p) => (dnum(p.x) < dnum(a) ? p.x : a), all[0].x), maxD = all.reduce((a, p) => (dnum(p.x) > dnum(a) ? p.x : a), all[0].x);
  s += `<text x="${pl}" y="${H - 6}">${fmtD(minD)}</text>`;
  if (minD !== maxD) s += `<text x="${W - pr}" y="${H - 6}" text-anchor="end">${fmtD(maxD)}</text>`;
  const main = series.find(x => x.pts.length > 1 && !x.dash) || series.find(x => x.pts.length), tags = [];
  series.forEach((se, k) => {
    if (!se.pts.length) return;
    const P = se.pts.map(p => [X(dnum(p.x)), Y(p.y)]), path = smoothPath(P), last = P[P.length - 1];
    if (se.pts.length > 1 && se === main) {
      defs += `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:${se.color};stop-opacity:.34"/><stop offset="1" style="stop-color:${se.color};stop-opacity:0"/></linearGradient>`;
      s += `<path d="${path}L${last[0].toFixed(1)},${H - pb}L${P[0][0].toFixed(1)},${H - pb}Z" class="area" fill="url(#${id})"/>`;
    }
    if (se.pts.length > 1) s += `<path d="${path}" class="ln${se.dash ? '' : ' draw'}" ${se.dash ? '' : 'pathLength="1" '}style="stroke:${se.color}${se.dash ? ';stroke-dasharray:5 4' : ''}"/>`;
    const small = se.pts.length > 30;
    P.slice(0, -1).forEach(p => (marks += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${small ? 1.8 : 3}" class="pt" style="fill:${se.color}"/>`));
    // the latest value stands out: a soft halo, a bigger dot and its number
    if (!se.dash) {
      marks += `${se === main ? `<circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="5" class="halo" style="fill:${se.color}"/>` : ''}<circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="4.6" class="pt now" style="fill:${se.color}"/>`;
      tags.push({ x: last[0], y: last[1], t: String(fmt(se.pts[se.pts.length - 1].y)), color: se.color });
    }
  });
  // value tags, kept inside the chart and off each other
  tags.sort((a, b) => a.y - b.y).forEach((g, i) => {
    const w = g.t.length * 6.4 + 12, x = clamp(g.x - w / 2, pl + 2, W - w - 2);
    let y = g.y - 26; if (y < 1 || (i && Math.abs(g.y - tags[i - 1].y) < 20)) y = g.y + 9;
    if (y + 17 > H - pb + 4) y = g.y - 26;
    marks += `<g class="tag"><rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="17" rx="8.5" style="fill:${g.color}"/><text x="${(x + w / 2).toFixed(1)}" y="${(y + 12.2).toFixed(1)}" text-anchor="middle">${g.t}</text></g>`;
  });
  s += marks + (defs ? `<defs>${defs}</defs>` : '') + '</svg>';
  if (series.length > 1 || o.legend) s += `<div class="legend">${series.map(se => `<span><i style="background:${se.color}"></i>${esc(se.name)}</span>`).join('')}</div>`;
  return s;
}
function barChart(o) {
  if (!o.bars.length) return `<div class="empty">${o.empty || 'No data yet'}</div>`;
  const W = 340, H = o.h || 150, pl = 30, pr = 6, pt = 14, pb = 22, n = o.bars.length;
  const bt = niceTicks(0, o.max || Math.max(1, ...o.bars.map(b => b.v || 0)), 2), max = bt[bt.length - 1];
  const bw = (W - pl - pr) / n, ih = H - pt - pb;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="chart bars" role="img" aria-label="${esc(o.alt || 'bar chart')}">`;
  bt.map(v => v / max).forEach(k => { const y = pt + (1 - k) * ih; s += `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" class="gl"/><text x="${pl - 4}" y="${y + 3.5}" text-anchor="end">${o.fmt ? o.fmt(max * k) : Math.round(max * k)}</text>`; });
  o.bars.forEach((b, i) => {
    const v = b.v || 0, h = (Math.min(v, max) / max) * ih, x = pl + i * bw + bw * 0.18, y = H - pb - h, w = bw * 0.64, r = Math.min(5, w / 2), hh = Math.max(h, v ? 2 : 0);
    s += `<rect class="track" x="${x.toFixed(1)}" y="${pt}" width="${w.toFixed(1)}" height="${ih}" rx="${r.toFixed(1)}"/>`;
    if (hh) s += `<rect class="cbar${i === n - 1 ? ' now' : ''}" x="${x.toFixed(1)}" y="${(H - pb - hh).toFixed(1)}" width="${w.toFixed(1)}" height="${hh.toFixed(1)}" rx="${Math.min(r, hh / 2).toFixed(1)}" style="fill:${b.color || 'var(--acc)'};--i:${i}"/>`;
    if (b.top) s += `<text x="${(x + bw * 0.32).toFixed(1)}" y="${(y - 3).toFixed(1)}" text-anchor="middle" style="font-size:9.5px">${b.top}</text>`;
    s += `<text x="${(x + bw * 0.32).toFixed(1)}" y="${H - 7}" text-anchor="middle"${i === n - 1 ? ' class="nowl"' : ''}>${esc(b.label)}</text>`;
  });
  if (o.goal != null) { const y = pt + (1 - o.goal / max) * ih; s += `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" class="goal"/>`; }
  return s + '</svg>';
}
function ring(pct, label) {
  const r = 27, c = 2 * Math.PI * r, p = clamp(pct, 0, 1);
  return `<div class="ring${p >= 1 ? ' complete' : ''}"><svg viewBox="0 0 64 64"><circle class="track" cx="32" cy="32" r="${r}" fill="none" stroke-width="7"/><circle class="prog" cx="32" cy="32" r="${r}" fill="none" stroke="var(--acc)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)} ${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - p)).toFixed(1)}" style="--c:${c.toFixed(1)}${p <= 0 ? ';opacity:0' : ''}"/></svg><b>${label}</b></div>`;
}
const bar = (pct, cls = '') => `<div class="bar ${cls}"><i style="width:${(clamp(pct, 0, 1) * 100).toFixed(1)}%"></i></div>`;

/* ---------- download / share ---------- */
async function saveFile(name, text, type = 'application/json') {
  const blob = new Blob([text], { type });
  // Inside the claude.ai viewer, plain downloads are blocked: use its save prompt.
  if (window.claude && typeof window.claude.use === 'function') {
    let dl = null;
    try { dl = await window.claude.use('downloads'); } catch (e) { }
    if (dl) {
      try { await dl.save({ filename: name, data: blob }); return 'downloaded'; }
      catch (e) { if (e && e.code === 'declined') return 'cancelled'; toast('Save failed here (' + (e && e.code || 'error') + '). Use "Copy backup text" instead.'); return 'cancelled'; }
    }
  }
  const file = typeof File === 'function' ? new File([blob], name, { type }) : null;
  if (file && navigator.canShare && navigator.canShare({ files: [file] }) && /iP(hone|ad|od)/.test(navigator.userAgent)) {
    try { await navigator.share({ files: [file], title: name }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'cancelled'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  return 'downloaded';
}
