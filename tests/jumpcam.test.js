/* Camera vertical measurement, driven with made-up videos of a box that "jumps" for a known time.
   Run: node tests/jumpcam.test.js   (needs ffmpeg and Playwright's Chromium) */
const { chromium } = require('playwright'), { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const { serve, ok, near, done, PHONE } = require('./lib');
const TMP = path.join(__dirname, '.tmp'); fs.mkdirSync(TMP, { recursive: true });
const G = 9.80665, inches = air => G * air * air / 8 / 0.0254;

/* a white box on a floor that leaves the ground at t0 and lands at t1 (seconds of video time) */
function makeVideo(name, fps, dur, t0, t1, peak = 220) {
  const f = path.join(TMP, name); if (fs.existsSync(f)) return f;
  const k = peak / Math.pow((t1 - t0) / 2, 2);
  const y = `if(between(t\\,${t0}\\,${t1})\\,270-${k}*(t-${t0})*(${t1}-t)\\,270)`;
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', `color=c=0x202020:s=180x320:r=${fps}:d=${dur}`, '-f', 'lavfi', '-i', `color=c=white:s=30x30:r=${fps}:d=${dur}`,
    '-filter_complex', `[0]drawbox=x=0:y=300:w=180:h=4:color=gray:t=fill[bg];[bg][1]overlay=x=75:y='${y}'`, '-c:v', 'libvpx-vp9', '-b:v', '400k', '-g', '8', '-an', f]);
  return f;
}
/* how far the box is above the floor in the frame on screen, in pixels */
const lift = page => page.evaluate(() => {
  const v = CAM.video, c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
  const x = c.getContext('2d'); x.drawImage(v, 0, 0); const d = x.getImageData(90, 0, 1, c.height).data;
  let bottom = -1; for (let i = 0; i < c.height; i++) if (d[i * 4] > 200) bottom = i;
  return 299 - bottom;
});
const settle = page => page.waitForFunction(() => CAM && CAM.goal == null && !CAM.video.seeking && Math.abs(CAM.t - CAM.video.currentTime) <= CAM.fd);
async function step(page, n) { await page.click(`[data-act="camStep"][data-n="${n}"]`); await settle(page); await page.waitForTimeout(25); }
async function openCam(page, file) {
  await page.waitForFunction(() => SHEET || !document.querySelector('#camIntro, #camWrap')); // let a closing sheet finish
  if (!await page.$('#camIntro, #camWrap')) { await page.click('[data-act="tab"][data-tab="dunk"]'); await page.click('[data-act="camOpen"]'); }
  await page.setInputFiles('input[data-chg="camFile"]', file);
  await page.waitForSelector('#camScrub, .notice', { timeout: 15000 });
}
/* step forward frame by frame; mark the first airborne frame and the first frame back on the floor */
async function markByWatching(page, startAt) {
  await page.evaluate(t => { const s = document.querySelector('#camScrub'); s.value = t; s.dispatchEvent(new Event('input', { bubbles: true })); }, startAt);
  await settle(page);
  let frames = 0, up = false, n = 0;
  for (; n < 400; n++) {
    const h = await lift(page);
    if (!up && h > 2) { up = true; await page.click('[data-act="camMark"][data-k="a"]'); }
    else if (up && h <= 2) { await page.click('[data-act="camMark"][data-k="b"]'); break; }
    if (up) frames++;
    await step(page, 1);
  }
  return frames;
}

(async () => {
  const normal = makeVideo('normal30.webm', 30, 3, 1.01, 1.61);          // 0.6 s in the air, normal video
  const hi = makeVideo('true120.webm', 120, 2, 0.505, 1.105);            // 0.6 s in the air, real-time 120 fps file
  const slow8 = makeVideo('baked240.webm', 30, 12, 4.08, 8.88);          // the same 0.6 s jump, exported 8× slow at 30 fps
  const slow4 = makeVideo('baked120.webm', 30, 6, 2.04, 4.44);           // the same jump, exported 4× slow at 30 fps
  const junk = path.join(TMP, 'notavideo.mp4'); fs.writeFileSync(junk, 'this is not a video');

  const srv = await serve(), browser = await chromium.launch();
  const ctx = await browser.newContext(PHONE), page = await ctx.newPage();
  const errors = [], outside = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', r => { const u = r.url(); if (!u.startsWith(srv.url) && !u.startsWith('blob:') && !u.startsWith('data:')) outside.push(u); });
  await page.goto(srv.url); await page.waitForSelector('[data-act="tab"][data-tab="dunk"]');

  // the maths
  const m = await page.evaluate(() => ({ j: camJump(0.6, 1), j8: camJump(4.8, 8), pm30: camPlusMinus(0.6, 1, 1 / 30), pm240: camPlusMinus(4.8, 8, 1 / 30), g: [0.6, 1.2, 2.4, 3.2, 4.8, 6].map(camGuessSpeed), snap: [1 / 29.97, 1 / 59.9, 1 / 238, 1 / 17].map(x => Math.round(1 / camSnapFps(x))) }));
  near(m.j.inches, 17.37, 0.01, 'maths: 0.6 s in the air = 17.4 in');
  near(m.j8.inches, m.j.inches, 1e-9, 'maths: 4.8 s at 8× slow = the same jump');
  near(m.pm30, 1.93, 0.01, 'maths: one frame at 30 fps is worth about 1.9 in on this jump');
  near(m.pm240, m.pm30 / 8, 1e-9, 'maths: 240 fps is 8× tighter');
  ok(m.g.join() === '1,4,4,4,8,8', 'speed guess: under ~1 s normal, 1–3.6 s slo-mo 120, longer slo-mo 240', m.g.join());
  ok(m.snap.join() === '30,60,240,17', 'frame rate snaps to common values', m.snap.join());

  // entry point + intro
  await page.click('[data-act="tab"][data-tab="dunk"]');
  ok(await page.isVisible('[data-act="camOpen"]'), 'Dunk Lab shows "Measure with camera"');
  await page.click('[data-act="camOpen"]');
  ok(await page.isVisible('#camIntro'), 'intro sheet opens');
  ok((await page.textContent('#camIntro')).includes('not uploaded'), 'intro says the video is not uploaded');
  ok(await page.getAttribute('input[data-chg="camFile"]', 'accept') === 'video/*' && await page.getAttribute('input[data-chg="camFile"]', 'capture') === null, 'file picker: any video, no forced camera');
  ok((await page.textContent('#camIntro')).includes('doi.org/10.1080/02640414.2014.996184'), 'source link present');

  // a file that is not a video
  await openCam(page, junk);
  ok((await page.textContent('#camPanelBox')).includes('could not be opened'), 'unreadable file: clear message');

  // normal 30 fps clip
  await openCam(page, normal);
  let st = await page.evaluate(() => ({ fps: Math.round(1 / CAM.fd), known: CAM.fdKnown, paused: CAM.video.paused, t: CAM.video.currentTime, rate: CAM.video.playbackRate }));
  ok(st.known && st.fps === 30, 'normal clip: 30 frames a second detected', JSON.stringify(st));
  ok(st.paused && st.t < 0.05 && st.rate === 1, 'after reading, the clip is paused at the start', JSON.stringify(st));
  ok((await page.textContent('#camHint')).includes('Takeoff'), 'hint asks for takeoff first');
  ok(!await page.$('#camRes'), 'no result before marks');
  // frame stepping moves exactly one frame at a time
  const t0 = await page.evaluate(() => CAM.t); for (let i = 0; i < 6; i++) await step(page, 1);
  near(await page.evaluate(() => CAM.t), t0 + 6 / 30, 0.002, '+1 six times = six frames forward');
  await step(page, 5); await step(page, -1); await step(page, -5);
  near(await page.evaluate(() => CAM.t), t0 + 5 / 30, 0.002, '+5, −1, −5 lands five frames from the start');
  let frames = await markByWatching(page, 0.7);
  ok(frames === 18, 'normal clip: 18 frames between the marks', String(frames));
  near(+(await page.textContent('#camInches')), 17.4, 0.05, 'normal clip: shows 17.4 in');
  ok((await page.textContent('#camSub')).includes('0.60 s') && (await page.textContent('#camSub')).includes('1.9 in'), 'normal clip: air time and give-or-take shown', await page.textContent('#camSub'));
  ok(await page.textContent('#camSpeed button.on') === 'Normal', 'normal clip: speed picked = Normal');
  ok((await page.textContent('#camRes')).includes('film in Slo-mo'), 'normal clip: suggests slo-mo for a tighter number');
  // marking landing before takeoff
  await page.evaluate(() => { const s = document.querySelector('#camScrub'); s.value = 0.5; s.dispatchEvent(new Event('input', { bubbles: true })); }); await settle(page);
  await page.click('[data-act="camMark"][data-k="b"]');
  ok(!await page.$('#camRes') && (await page.textContent('#camHint')).includes('after takeoff'), 'landing before takeoff: no result, clear hint');
  // zoom
  await page.click('#camStage', { position: { x: 100, y: 250 } });
  ok(await page.evaluate(() => CAM.video.classList.contains('zoom')), 'tap the video zooms in');
  await page.click('#camStage'); ok(await page.evaluate(() => !CAM.video.classList.contains('zoom')), 'tap again zooms out');
  // slow play button
  await page.click('[data-act="camPlay"]'); await page.waitForFunction(() => !CAM.video.paused);
  ok(await page.evaluate(() => CAM.video.playbackRate) === 0.5, 'play runs at half speed');
  await page.click('[data-act="camPlay"]'); await page.waitForFunction(() => CAM.video.paused); ok(true, 'pause works');
  // re-mark properly and save as standing
  frames = await markByWatching(page, 0.7);
  await page.click('[data-act="camSave"][data-kind="standing"]');
  let S = await page.evaluate(() => JSON.parse(localStorage.getItem('hooplab.v1')));
  ok(S.jumps.length === 1 && S.jumps[0].standing === 17.4 && S.jumps[0].approach === null && S.jumps[0].cam === true, 'saved as standing vertical with a camera marker', JSON.stringify(S.jumps));
  ok(await page.evaluate(() => CAM === null && SHEET === null), 'sheet closed and the video released');
  ok(await page.isVisible('.camtag'), 'history row is tagged "cam"');
  ok(!JSON.stringify(S).includes('blob:') && JSON.stringify(S).length < 60000, 'nothing about the video is stored');

  // real-time 120 fps file
  await openCam(page, hi);
  st = await page.evaluate(() => ({ fps: Math.round(1 / CAM.fd), known: CAM.fdKnown }));
  ok(st.known && st.fps === 120, '120 fps file: frame rate detected', JSON.stringify(st));
  frames = await markByWatching(page, 0.4);
  ok(frames === 72, '120 fps file: 72 frames between the marks', String(frames));
  near(+(await page.textContent('#camInches')), 17.4, 0.05, '120 fps file: 17.4 in');
  ok(await page.textContent('#camSpeed button.on') === 'Normal' && (await page.textContent('#camSub')).includes('0.5 in'), '120 fps file: treated as real time, give or take 0.5 in', await page.textContent('#camSub'));
  await page.click('[data-act="camSave"][data-kind="approach"]');
  S = await page.evaluate(() => JSON.parse(localStorage.getItem('hooplab.v1')));
  ok(S.jumps.length === 1 && S.jumps[0].standing === 17.4 && S.jumps[0].approach === 17.4, 'same day: approach added to the same entry', JSON.stringify(S.jumps));

  // slow motion exported 8× slow
  await openCam(page, slow8);
  frames = await markByWatching(page, 3.8);
  ok(frames === 144, 'baked 240 clip: 144 frames between the marks', String(frames));
  ok(await page.textContent('#camSpeed button.on') === 'Slo-mo 240', 'baked 240 clip: slo-mo 240 picked automatically');
  near(+(await page.textContent('#camInches')), 17.4, 0.05, 'baked 240 clip: 17.4 in');
  ok((await page.textContent('#camSub')).includes('0.2 in'), 'baked 240 clip: give or take 0.2 in', await page.textContent('#camSub'));
  await page.click('[data-act="camSpeed"][data-s="4"]');
  near(+(await page.textContent('#camInches')), 69.5, 0.1, 'changing the speed by hand recalculates');
  ok((await page.textContent('#camRes')).includes('higher than a real jump'), 'impossible result is flagged');
  await page.click('[data-act="camSpeed"][data-s="8"]');
  // a lower repeat on the same day keeps the best
  await page.evaluate(() => { CAM.b -= 0.8; camPanel(); });
  const lower = +(await page.textContent('#camInches'));
  await page.click('[data-act="camSave"][data-kind="standing"]');
  S = await page.evaluate(() => JSON.parse(localStorage.getItem('hooplab.v1')));
  ok(lower < 17.4 && S.jumps[0].standing === 17.4, 'a lower jump the same day keeps today\'s best', `${lower} ${JSON.stringify(S.jumps)}`);

  // slow motion exported 4× slow
  await openCam(page, slow4);
  frames = await markByWatching(page, 1.8);
  ok(await page.textContent('#camSpeed button.on') === 'Slo-mo 120', 'baked 120 clip: slo-mo 120 picked automatically');
  near(+(await page.textContent('#camInches')), 17.4, 0.05, 'baked 120 clip: 17.4 in');
  // switching video resets marks; closing releases it
  await page.setInputFiles('#camPanelBox input[data-chg="camFile"]', normal); await page.waitForFunction(() => CAM && CAM.ready && CAM.a === null);
  ok(!await page.$('#camRes'), '"Use a different video" starts clean');
  await page.click('[data-act="close"]');
  ok(await page.evaluate(() => CAM === null), 'closing the sheet releases the video');

  // editing a camera entry by hand keeps the marker; dunk maths still works
  await page.click('[data-act="jumpForm"][data-id]'); await page.fill('#jForm [name=reach]', '96'); await page.click('[data-act="jumpSave"]');
  S = await page.evaluate(() => JSON.parse(localStorage.getItem('hooplab.v1')));
  ok(S.jumps[0].cam === true && S.jumps[0].reach === 96, 'editing by hand keeps the camera marker');

  // a browser that cannot report exact frame times: falls back to the player clock and 30 frames a second
  const page2 = await ctx.newPage();
  await page2.addInitScript(() => { delete HTMLVideoElement.prototype.requestVideoFrameCallback; });
  page2.on('pageerror', e => errors.push(String(e)));
  await page2.goto(srv.url); await page2.waitForSelector('[data-act="tab"][data-tab="dunk"]');
  await openCam(page2, normal);
  st = await page2.evaluate(() => ({ known: CAM.fdKnown, fps: Math.round(1 / CAM.fd), has: 'requestVideoFrameCallback' in CAM.video }));
  ok(!st.has && !st.known && st.fps === 30, 'fallback: no exact frame times, 30 frames a second assumed', JSON.stringify(st));
  ok((await page2.textContent('.camline')).includes('about 30'), 'fallback: says "about 30 frames a second"');
  frames = await markByWatching(page2, 0.7);
  ok(frames === 18, 'fallback: 18 frames between the marks', String(frames));
  near(+(await page2.textContent('#camInches')), 17.4, 0.05, 'fallback: 17.4 in');
  await page2.close();

  ok(outside.length === 0, 'no request left the site during the whole flow', outside.join(' '));
  ok(errors.length === 0, 'no page errors', errors.join(' | '));
  await page.screenshot({ path: path.join(TMP, 'dunk.png') });
  await browser.close(); await srv.close(); done();
})().catch(e => { console.error(e); process.exit(1); });
