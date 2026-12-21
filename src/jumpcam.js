/* =====================================================================
   Measure a vertical jump from a video (air-time method).
   height = g × (time in the air)² ÷ 8
   The video is read on the phone only: never uploaded, never stored.
   ===================================================================== */
const CAM_G = 9.80665;
const CAM_SPEED = [[1, 'Normal'], [4, 'Slo-mo 120'], [8, 'Slo-mo 240']];
const CAM_FPS = [24, 25, 30, 48, 50, 60, 100, 120, 240];
let CAM = null;

/* ----- the maths (pure functions) ----- */
/* videoSecs: seconds between the two marked frames as the clip plays; slow: how many times slower than real life the clip plays */
function camJump(videoSecs, slow = 1) { const air = videoSecs / slow; return { air, inches: CAM_G * air * air / 8 / 0.0254 }; }
/* how much the answer moves if a mark is one frame off */
function camPlusMinus(videoSecs, slow, frameSecs) { return CAM_G * (videoSecs / slow) * (frameSecs / slow) / 4 / 0.0254; }
/* a real jump lasts well under a second, so a longer gap means the clip itself is slow motion */
function camGuessSpeed(videoSecs) { return videoSecs < 1.05 ? 1 : videoSecs < 3.6 ? 4 : 8; }
const camFloor = (t, fd) => Math.floor(t / fd + 1e-6) * fd;
function camSnapFps(frameSecs) {
  const fps = 1 / frameSecs, near = CAM_FPS.reduce((a, b) => Math.abs(b - fps) < Math.abs(a - fps) ? b : a);
  return Math.abs(near - fps) / near < 0.12 ? 1 / near : frameSecs;
}

/* ----- lifecycle ----- */
function camReset() {
  if (!CAM) return;
  CAM.dead = true;
  try { CAM.video.pause(); CAM.video.removeAttribute('src'); CAM.video.load(); } catch (e) { }
  if (CAM.url) URL.revokeObjectURL(CAM.url);
  CAM = null;
}
ACT.camOpen = () => { camReset(); openSheet('Measure with camera', camHTML, { onMount: camMount, onClose: camReset }); };

CHG.camFile = el => {
  const f = el.files && el.files[0]; if (!f || !SHEET) return;
  camReset();
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.preload = 'auto'; v.controls = false;
  const c = CAM = { video: v, url: URL.createObjectURL(f), t: 0, fd: 1 / 30, fdKnown: false, ready: false, err: false, a: null, b: null, slow: 1, slowManual: false, goal: null, zoom: false, exact: !!v.requestVideoFrameCallback };
  const live = () => CAM === c && !c.dead;
  v.addEventListener('error', () => { if (live()) { c.err = true; camPanel(); } });
  v.addEventListener('loadedmetadata', () => { if (live()) camDetect(c).then(fd => { if (!live()) return; if (fd) { c.fd = fd; c.fdKnown = true; } c.ready = true; camSeek(0); camPanel(); }); }, { once: true });
  v.addEventListener('seeked', () => {
    if (!live()) return;
    if (c.goal != null && Math.abs(v.currentTime - c.goal) > 0.0005) { v.currentTime = c.goal; return; }
    c.goal = null;
    if (Math.abs(c.t - v.currentTime) > c.fd) c.t = v.currentTime; // no exact frame time reported: use the player's clock
    camTick();
  });
  v.addEventListener('timeupdate', () => { if (live() && !v.requestVideoFrameCallback) { c.t = v.currentTime; camTick(); } });
  ['play', 'pause', 'ended'].forEach(ev => v.addEventListener(ev, () => { if (live() && c.ready) camPanel(); }));
  if (v.requestVideoFrameCallback) { // exact time of the frame on screen
    const loop = (now, meta) => { if (!live()) return; c.t = meta.mediaTime; camTick(); v.requestVideoFrameCallback(loop); };
    v.requestVideoFrameCallback(loop);
  }
  v.src = c.url; v.load();
  refreshSheet(false);
};

/* play a moment of the clip slowly and time the gaps between frames, to learn how many frames per second it has */
function camDetect(c) {
  const v = c.video;
  return new Promise(res => {
    if (!v.requestVideoFrameCallback) { try { v.currentTime = 0.001; } catch (e) { } return res(null); }
    const ts = []; let done = false;
    const finish = () => {
      if (done) return; done = true; clearTimeout(to);
      try { v.pause(); v.playbackRate = 1; } catch (e) { }
      const d = []; for (let i = 1; i < ts.length; i++) { const x = ts[i] - ts[i - 1]; if (x > 0.0005) d.push(x); }
      d.sort((a, b) => a - b);
      res(d.length >= 3 ? camSnapFps(d[Math.floor(d.length / 2)]) : null);
    };
    const to = setTimeout(finish, 2200);
    const cb = (now, meta) => { if (done) return; ts.push(meta.mediaTime); if (ts.length >= 14) finish(); else v.requestVideoFrameCallback(cb); };
    v.requestVideoFrameCallback(cb);
    try { v.playbackRate = 0.25; const p = v.play(); if (p && p.catch) p.catch(finish); } catch (e) { finish(); }
  });
}

/* ----- moving through the clip ----- */
function camSeek(t) {
  const v = CAM.video, max = Math.max(0, (v.duration || 0) - 0.001);
  t = Math.min(max, Math.max(0, t)); CAM.goal = t;
  if (!v.seeking) v.currentTime = t;
}
ACT.camStep = el => {
  if (!CAM || !CAM.ready) return;
  const c = CAM, n = +el.dataset.n; c.video.pause();
  // start of the frame we are on (or heading to). Without exact frame times, assume frames sit on multiples of the frame length.
  const from = c.goal != null ? c.goal - c.fd / 2 : c.exact ? c.t : camFloor(c.video.currentTime, c.fd);
  camSeek(Math.max(0, from + n * c.fd) + c.fd / 2);      // aim at the middle of the target frame
};
ACT.camPlay = () => {
  if (!CAM || !CAM.ready) return;
  const v = CAM.video;
  if (v.paused) { if (v.ended || v.currentTime >= v.duration - 0.05) v.currentTime = 0; v.playbackRate = 0.5; const p = v.play(); if (p && p.catch) p.catch(() => { }); } else v.pause();
};
ACT.camZoom = (el, e) => {
  if (!CAM || !CAM.ready) return;
  const r = el.getBoundingClientRect(), v = CAM.video;
  CAM.zoom = !CAM.zoom;
  v.style.transformOrigin = `${((e.clientX - r.left) / r.width * 100).toFixed(1)}% ${((e.clientY - r.top) / r.height * 100).toFixed(1)}%`;
  v.classList.toggle('zoom', CAM.zoom);
};
ACT.camMark = el => {
  if (!CAM || !CAM.ready) return;
  const c = CAM, k = el.dataset.k; c.video.pause();
  c[k] = c.exact ? c.t : camFloor(c.video.currentTime, c.fd);
  if (c.a != null && c.b != null && c.b > c.a && !c.slowManual) c.slow = camGuessSpeed(c.b - c.a);
  camPanel();
};
ACT.camSpeed = el => { if (!CAM) return; CAM.slow = +el.dataset.s; CAM.slowManual = true; camPanel(); };

function camResult() {
  const c = CAM; if (!c || c.a == null || c.b == null || c.b <= c.a) return null;
  const j = camJump(c.b - c.a, c.slow);
  return { ...j, pm: camPlusMinus(c.b - c.a, c.slow, c.fd), inchesR: r1(j.inches) };
}
ACT.camSave = el => {
  const r = camResult(); if (!r) return;
  const kind = el.dataset.kind, label = kind === 'standing' ? 'standing' : 'approach';
  const d = today(); let j = S.jumps.find(x => x.date === d && x.cam);
  if (j && j[kind] != null && j[kind] >= r.inchesR) { toast(`Kept today's best ${label} jump: ${j[kind]} in`); closeSheet(); return; }
  if (!j) { j = { id: uid(), date: d, reach: S.profile.standingReach ?? null, standing: null, approach: null, notes: 'Measured with camera', cam: true }; S.jumps.push(j); }
  j[kind] = r.inchesR;
  closeSheet(); commit();
  toast(`Saved: ${r.inchesR} in ${label} vertical`);
};

/* ----- screens ----- */
const camT = t => t.toFixed(3) + ' s';
const camPick = (cls, text) => `<label class="${cls}">${text}<input type="file" accept="video/*" data-chg="camFile" style="display:none"></label>`;

function camHTML() {
  if (!CAM) return camIntroHTML();
  return `<div id="camWrap"><div class="camstage" id="camStage" data-act="camZoom"></div><div id="camPanelBox">${camPanelHTML()}</div></div>`;
}
function camIntroHTML() {
  return `<div id="camIntro">
    <p style="margin-top:0">Film one jump, then mark the moment your feet leave the floor and the moment they touch down. The time in the air gives the height.</p>
    <ol class="steps">
      <li><b>Film it.</b> Prop the phone near floor level, a few steps back, feet in the picture the whole time. <b>Slo-mo</b> in the Camera app is the most accurate.</li>
      <li><b>Jump.</b> Land on the same spot with your legs straight, the way you left the floor. Tucking your knees makes the number too high.</li>
      <li><b>Pick the video</b> below and mark two frames.</li>
    </ol>
    ${camPick('btn primary block', `${IC.camera} Choose or record a video`)}
    <p class="small muted" style="margin-top:12px">The video stays on your phone. It is not uploaded and not saved. Only the number is kept.</p>
    <details class="more"><summary>How it works, and how accurate it is</summary>
      <p class="small">Height = 9.81 × air time² ÷ 8. That is plain physics: once your feet leave the floor, gravity alone decides how long you stay up.</p>
      <p class="small">The catch is frame rate. A normal 30-frames-a-second video can be off by about 2 inches. Slo-mo (120 or 240 frames a second) gets that down to roughly half an inch or less.</p>
      <p class="small">Camera numbers usually read a little lower than reach-and-touch numbers, because they do not count rising onto your toes. Compare camera with camera.</p>
      <div class="card tight" style="margin:8px 0"><div style="font-style:italic">“There was almost perfect agreement between the force platform and My Jump for the countermovement jump height (intraclass correlation coefficient = 0.997, P &lt; 0.001; Bland-Altman bias = 1.1 ± 0.5 cm, P &lt; 0.001).”</div>
        <div class="small muted" style="margin-top:6px">Balsalobre-Fernández, Glaister &amp; Lockey, 2015, J Sports Sci. Quoted from the abstract (via PubMed); I have not read the full text. That study tested a different app (My Jump) using the same air-time method with 240-frames-a-second video. This tool has not been checked against a force plate.</div>
        <a class="small" href="https://doi.org/10.1080/02640414.2014.996184" target="_blank" rel="noopener">doi.org/10.1080/02640414.2014.996184</a></div>
    </details></div>`;
}
function camPanelHTML() {
  const c = CAM, v = c.video;
  if (c.err) return `${notice('warn', 'This video could not be opened here. Try another clip.')}${camPick('btn primary block', `${IC.camera} Choose another video`)}`;
  if (!c.ready) return `<p class="muted" id="camWait" style="text-align:center;margin:18px 0">Reading the video…</p>`;
  const r = camResult(), fps = Math.round(1 / c.fd), bad = c.a != null && c.b != null && c.b <= c.a;
  const hint = bad ? 'Landing has to come after takeoff. Mark them again.'
    : c.a == null ? '<b>1.</b> Go to the first frame where both feet are off the floor, then tap Takeoff.'
      : c.b == null ? '<b>2.</b> Now go to the first frame where a foot touches the floor again, then tap Landing.'
        : 'Marks set. Tap one again to move it.';
  let h = `<input type="range" id="camScrub" min="0" max="${(v.duration || 0).toFixed(3)}" step="0.001" value="${c.t.toFixed(3)}" aria-label="Move through the video" style="width:100%">
    <div class="camctl">
      <button class="btn" data-act="camStep" data-n="-5" aria-label="Back 5 frames">−5</button>
      <button class="btn" data-act="camStep" data-n="-1" aria-label="Back 1 frame">−1</button>
      <button class="btn" data-act="camPlay" aria-label="${v.paused ? 'Play slowly' : 'Pause'}">${v.paused ? IC.play : IC.pause}</button>
      <button class="btn" data-act="camStep" data-n="1" aria-label="Forward 1 frame">+1</button>
      <button class="btn" data-act="camStep" data-n="5" aria-label="Forward 5 frames">+5</button>
    </div>
    <p class="small muted camline"><span id="camTime">${camT(c.t)}</span><span>${c.fdKnown ? `${fps} frames a second` : 'about 30 frames a second'} · tap the video to zoom</span></p>
    <p class="camhint${bad ? ' bad' : ''}" id="camHint">${hint}</p>
    <div class="grid2">
      ${[['a', 'Takeoff', 'Feet leave the floor'], ['b', 'Landing', 'Feet touch down']].map(([k, t, d]) => `<button class="btn cammark${c[k] != null ? ' set' : ''}" data-act="camMark" data-k="${k}"><b>${c[k] != null ? '✓ ' : ''}${t}</b><small>${c[k] != null ? camT(c[k]) : d}</small></button>`).join('')}
    </div>`;
  if (r) {
    const odd = r.inches > 48 ? 'That is higher than a real jump. Check the two marks and the video speed.' : r.inches < 4 ? 'That is very low. Check the two marks and the video speed.' : '';
    const pm = r.pm >= 1 ? r1(r.pm) : Math.max(0.1, r1(r.pm));
    h += `<div class="card camres" id="camRes">
      <div class="cambig"><span id="camInches">${r.inchesR}</span><small> in</small></div>
      <div class="small muted" id="camSub">In the air for ${r.air.toFixed(2)} s · give or take ${pm} in</div>
      ${odd ? `<p class="small" style="color:var(--red);margin:8px 0 0">${odd}</p>` : ''}
      <label class="f" style="margin-top:12px">How the video plays</label>
      <div class="seg" id="camSpeed">${CAM_SPEED.map(([s, n]) => `<button class="${c.slow === s ? 'on' : ''}" data-act="camSpeed" data-s="${s}">${n}</button>`).join('')}</div>
      <p class="small muted" style="margin:8px 0 0">${c.slow === 1 ? 'Normal speed.' : `Slow motion, ${c.slow}× slower than real life.`} ${c.slowManual ? '' : 'Picked from how long the jump lasts in the clip. Change it if it is wrong.'}</p>
      ${c.slow === 1 && r.pm >= 1 ? `<p class="small muted" style="margin:8px 0 0">For a tighter number, film in Slo-mo.</p>` : ''}
      <label class="f" style="margin-top:14px">Save as</label>
      <div class="grid2"><button class="btn primary" data-act="camSave" data-kind="standing">Standing jump</button><button class="btn primary" data-act="camSave" data-kind="approach">Approach jump</button></div>
    </div>`;
  }
  h += `<div style="text-align:center;margin-top:10px">${camPick('linkbtn', 'Use a different video')}</div>`;
  return h;
}
function camMount(body) {
  if (!CAM) return;
  const st = body.querySelector('#camStage');
  if (st && CAM.video.parentNode !== st) st.appendChild(CAM.video);
  camWire();
}
function camWire() {
  const s = $('#camScrub'); if (!s || !CAM) return;
  s.oninput = () => { CAM.video.pause(); camSeek(+s.value); };
  s.onpointerdown = () => { CAM.drag = true; };
  s.onpointerup = s.onpointercancel = s.onchange = () => { CAM.drag = false; };
}
/* redraw the controls under the video without touching the video itself */
function camPanel() {
  const b = $('#camPanelBox'); if (!b || !CAM) return;
  const sb = $('#sheetBody'), y = sb ? sb.scrollTop : 0;
  b.innerHTML = camPanelHTML(); camWire();
  if (sb) sb.scrollTop = y;
}
function camTick() {
  if (!CAM) return;
  const t = $('#camTime'); if (t) t.textContent = camT(CAM.t);
  const s = $('#camScrub'); if (s && !CAM.drag) s.value = CAM.t.toFixed(3);
}
