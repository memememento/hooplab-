/* HoopLab — Elbow Rehab + Dunk Lab */
'use strict';

/* ================= ELBOW ================= */
const sortedElbow = () => Object.keys(S.elbow).sort().map(d => Object.assign({ date: d }, S.elbow[d]));
function elbowAdvice() {
  const e = sortedElbow(); if (!e.length) return null;
  const t = today();
  const recentNew = e.filter(x => x.newSymptoms && daysBetween(x.date, t) <= 14);
  if (recentNew.length) return { lvl: 'danger', short: 'Elbow: new weakness / numbness / loss of function recorded — arrange reassessment with a healthcare professional.', long: `On ${fmtD(recentNew[recentNew.length - 1].date)} you recorded new weakness, numbness, tingling or loss of function. Please arrange a reassessment with a healthcare professional promptly, and avoid loading the elbow until you have been seen.` };
  const daily = e.filter(x => x.daily != null);
  const msgs = [];
  if (daily.length >= 6) {
    const a = avg(daily.slice(-3).map(x => x.daily)), b = avg(daily.slice(-6, -3).map(x => x.daily));
    if (a - b >= 1.5) msgs.push(`daily pain is trending up (last 3 entries avg ${r1(a)} vs ${r1(b)} before)`);
  }
  const last7 = daily.filter(x => daysBetween(x.date, t) <= 7);
  if (last7.length >= 5 && last7.filter(x => x.daily >= 4).length >= 5) msgs.push('pain has been 4/10 or higher on most days this week');
  const last3 = e.slice(-3);
  if (last3.filter(x => x.morningWorse).length >= 2) msgs.push('symptoms were worse the next morning on 2 of your last 3 entries');
  const last = e[e.length - 1];
  if (last && last.during >= 4 && daysBetween(last.date, t) <= 2) msgs.push(`exercise discomfort reached ${last.during}/10 — your program says keep it below 4/10, so reduce effort or repetitions`);
  if (!msgs.length) return null;
  return { lvl: 'warn', short: 'Elbow: ' + msgs[0] + '.', long: `Your log shows that ${msgs.join('; ')}. Consider easing upper-body loading. If symptoms are worsening or persistent, arrange a reassessment with your physiotherapist or another healthcare professional.` };
}
function vElbow() {
  const t = today(), rc = rehabCount(t), heat = !!S.heat[t];
  let h = `<div class="page-head"><h1>Elbow Rehab</h1><div class="muted small" style="margin-top:4px">Right common extensor tendon — partial tear (deep fibres, ~6 × 6 on ultrasound)</div></div>`;
  const adv = elbowAdvice();
  if (adv) h += notice(adv.lvl === 'danger' ? 'danger' : 'warn', adv.long);
  // today's checklist comes first
  h += `<div class="card rehab-today lit glow-blue"><div class="card-head"><div class="ic blue">${IC.elbow}</div><div class="grow"><h3>Today's rehab</h3><div class="muted small" id="rehabCount">${rc} of 4 done${heat ? ' · heat done' : ''}</div></div>${ring(rc / 4, rc >= 4 ? IC.check : `${rc}/4`)}</div>
    <div class="list">${PRESCRIBED.map(id => { const ex = EX.byId[id], done = S.rehab[t] && S.rehab[t][id]; return `<div class="li tap${done ? ' isdone' : ''}" data-act="exOpen" data-ex="${id}"><div class="thumb">${thumb(ex)}</div><div class="grow"><div class="t">${ex.name}</div><div class="s">${ex.rxText}</div></div>${statusBtn(done ? 'done' : '', 'rehabToggle', `data-ex="${id}" data-date="${t}"`)}</div>`; }).join('')}
      <div class="li${heat ? ' isdone' : ''}"><div class="thumb ic">${IC.flame}</div><div class="grow"><div class="t">Heat</div><div class="s">15 minutes · <button class="linkbtn" data-act="timer" data-sec="900" data-label="Heat 15 min">Start timer</button></div></div>${statusBtn(heat ? 'done' : '', 'heatToggle', `data-date="${t}"`)}</div></div>
    <p class="small" style="margin:12px 0 0"><b class="acc">Keep discomfort below 4/10 during exercises.</b> Adjust effort or repetitions if necessary. Apply heat at least once daily for 15 minutes.</p>
    <p class="small faint" style="margin:6px 0 0">Assigned by Giovanni Versace · March 27, 2026. Doses are exactly as prescribed and cannot be edited in HoopLab.</p></div>`;
  // 7-day grid
  const days = Array.from({ length: 7 }, (_, k) => addDays(t, k - 6));
  h += `<div class="card tight"><div class="small muted" style="font-weight:650;margin-bottom:6px">Last 7 days</div><table class="tbl"><tr><th></th>${days.map(d => `<th style="text-align:center">${parseD(d).toLocaleDateString(undefined, { weekday: 'narrow' })}</th>`).join('')}</tr>
    ${PRESCRIBED.map((id, k) => `<tr><td class="small">Ex ${k + 1}</td>${days.map(d => `<td style="text-align:center">${S.rehab[d] && S.rehab[d][id] ? '<span class="dot" style="display:inline-block;background:var(--acc2)"></span>' : '<span class="dot" style="display:inline-block;opacity:.4"></span>'}</td>`).join('')}</tr>`).join('')}
    <tr><td class="small">Heat</td>${days.map(d => `<td style="text-align:center">${S.heat[d] ? '<span class="dot" style="display:inline-block;background:var(--acc)"></span>' : '<span class="dot" style="display:inline-block;opacity:.4"></span>'}</td>`).join('')}</tr></table></div>`;
  h += `<button class="card rowcard" data-act="physio"><span class="ic">${IC.note}</span><span class="grow"><b>Physio visit summary</b><span class="small muted" style="display:block">One page to show at your appointment</span></span><span class="chev">${IC.chev}</span></button>`;
  // additional exercises: kept apart, folded away until opened
  const apN = ADDITIONAL.filter(id => S.extraApproval[id] && S.extraApproval[id].approved).length;
  const open = ui.elbowExtra != null ? ui.elbowExtra : apN > 0;
  h += `<button class="card rowcard" data-act="elbowExtra" aria-expanded="${open}"><span class="ic red">${IC.lock}</span><span class="grow"><b>Additional exercises</b><span class="small muted" style="display:block">Only after physiotherapist approval · ${apN ? `approval recorded for ${apN} of 4` : 'none approved'}</span></span><span class="chev${open ? ' down' : ''}">${IC.chev}</span></button>`;
  if (open) {
    h += `<div class="banner-approval">ADDITIONAL EXERCISES — ONLY PERFORM AFTER APPROVAL FROM MY PHYSIOTHERAPIST.</div>`;
    h += `<p class="small muted">Kept separate from your prescribed program. Not approved by default. These are not presented as proven treatment for your specific tear or as a substitute for physiotherapy.</p>`;
    h += `<div class="list">${ADDITIONAL.map(id => { const ex = EX.byId[id], ap = S.extraApproval[id]; const done = S.rehab[t] && S.rehab[t][id]; return `<div class="li tap" data-act="extraOpen" data-ex="${id}"><div class="thumb">${thumb(ex)}</div><div class="grow"><div class="t">${ex.name}</div><div class="s">${ap && ap.approved ? `<span class="chip green">Approval recorded ${ap.date ? fmtD(ap.date) : ''}</span>` : '<span class="chip red">Not approved</span>'}</div></div>${ap && ap.approved ? statusBtn(done ? 'done' : '', 'rehabToggle', `data-ex="${id}" data-date="${t}"`) : `<span class="chev">${IC.lock}</span>`}</div>`; }).join('')}</div>`;
  }
  // symptoms
  h += secTitle('Symptom log', `<button class="btn sm" data-act="elbowForm" data-date="${t}">${IC.plus} Log</button>`);
  const es = sortedElbow().filter(x => daysBetween(x.date, t) <= 90);
  h += `<div class="card">${lineChart({ series: [{ name: 'Daily', color: 'var(--acc)', pts: es.map(x => ({ x: x.date, y: x.daily })) }, { name: 'During exercise', color: 'var(--acc2)', pts: es.map(x => ({ x: x.date, y: x.during })) }, { name: 'After exercise', color: 'var(--yellow)', pts: es.map(x => ({ x: x.date, y: x.after })) }], yMin: 0, yMax: 10, goal: 4, goalLabel: '4/10 limit', legend: true, h: 150, empty: 'No pain ratings yet. Your morning check-in adds one each day.', alt: 'Elbow pain history' })}
    <details class="more"><summary>About this chart</summary><p class="small muted">Your daily check-in already records elbow pain. Use Log during flare-ups or after exercise felt off. The 4/10 line is your program's limit for discomfort <i>during prescribed exercises</i>. Pain scores alone do not establish whether the tissue is safe or healing — they are one signal among many.</p></details></div>`;
  const all = sortedElbow().slice(-10).reverse(), recent = ui.elbowAll ? all : all.slice(0, 3);
  if (recent.length) h += `<div class="list">${recent.map(x => `<div class="li tap" data-act="elbowForm" data-date="${x.date}"><div class="grow"><div class="t">${fmtDL(x.date)}</div><div class="s">Daily ${x.daily ?? '—'} · during ${x.during ?? '—'} · after ${x.after ?? '—'}${x.morningWorse ? ' · worse next morning' : ''}${x.newSymptoms ? ' · <span style="color:var(--red)">new symptoms</span>' : ''}${x.aggravating ? ' · ' + esc(x.aggravating) : ''}</div></div><span class="chev">${IC.chev}</span></div>`).join('')}</div>`;
  if (all.length > 3) h += `<button class="btn block ghost" data-act="elbowAll">${ui.elbowAll ? 'Show fewer' : `Show the last ${all.length} entries`}</button>`;
  h += notice('info', 'Seek reassessment from a healthcare professional if symptoms are worsening or persistent, or if you notice new weakness, numbness, tingling or loss of function. HoopLab does not provide medical clearance.');
  return h;
}
ACT.elbowExtra = () => { const apN = ADDITIONAL.filter(id => S.extraApproval[id] && S.extraApproval[id].approved).length; const cur = ui.elbowExtra != null ? ui.elbowExtra : apN > 0; ui.elbowExtra = !cur; render(true); };
ACT.elbowAll = () => { ui.elbowAll = !ui.elbowAll; render(true); };
ACT.heatToggle = el => { const d = el.dataset.date; if (S.heat[d]) delete S.heat[d]; else S.heat[d] = true; commit(); };
ACT.rehabToggle = (el, e) => {
  e.stopPropagation();
  const d = el.dataset.date, id = el.dataset.ex;
  S.rehab[d] = S.rehab[d] || {};
  if (S.rehab[d][id]) delete S.rehab[d][id]; else S.rehab[d][id] = true;
  autoComplete(d); commit();
};
ACT.extraOpen = el => {
  const id = el.dataset.ex; ui.holdText = null; ui.editRx = false; ui.skipFor = null;
  openSheet(EX.byId[id].name, () => {
    const ap = S.extraApproval[id] || {};
    let h = exSheetHTML(id, null);
    h += `<div class="divider"></div><div class="card flat" id="apForm"><h4>Your approval record</h4><p class="small muted">Only tick this after your physiotherapist has approved this specific exercise for you. HoopLab cannot verify approval — this is your own record.</p>
      <label class="check"><input type="checkbox" name="approved" ${ap.approved ? 'checked' : ''}> My physiotherapist approved this exercise</label>
      <div class="grid2"><div><label class="f">Date approved</label><input type="date" name="date" value="${ap.date || ''}"></div><div><label class="f">Approved by</label><input type="text" name="by" value="${esc(ap.by || '')}" placeholder="Name"></div></div>
      <label class="f">Dose your physio prescribed</label><input type="text" name="dose" value="${esc(ap.dose || '')}" placeholder="e.g. as instructed by physio">
      <button class="btn primary block" style="margin-top:10px" data-act="apSave" data-ex="${id}">Save record</button></div>`;
    return h;
  });
};
ACT.apSave = el => {
  const f = $('#apForm'), id = el.dataset.ex;
  const rec = { approved: fval(f, 'approved'), date: fval(f, 'date'), by: fval(f, 'by'), dose: fval(f, 'dose') };
  if (rec.approved && !rec.date) return toast('Add the date it was approved');
  S.extraApproval[id] = rec; closeSheet(); commit(); toast(rec.approved ? 'Approval recorded' : 'Saved');
};
ACT.elbowForm = el => {
  const d0 = el.dataset.date || today();
  const v = S.elbow[d0] || {};
  const rd = S.readiness[d0];
  openSheet('Elbow symptoms', () => `<div id="eForm">
    <label class="f">Date</label><input type="date" name="date" value="${d0}" max="${today()}" data-chg="elbowDate">
    <label class="f">Daily elbow pain (0–10)</label>${slider('daily', v.daily ?? (rd ? rd.elbow : 0))}
    <label class="f">Pain during exercise (0–10)</label>${slider('during', v.during ?? 0)}
    <label class="f">Pain after exercise (0–10)</label>${slider('after', v.after ?? 0)}
    <label class="f">Symptoms worse the following morning?</label>${toggleGroup('morningWorse', [['no', 'No'], ['yes', 'Yes']], v.morningWorse ? 'yes' : v.morningWorse === false ? 'no' : '')}
    <label class="check" style="margin-top:10px"><input type="checkbox" name="newSymptoms" ${v.newSymptoms ? 'checked' : ''}> New weakness, numbness, tingling or loss of function</label>
    <label class="f">Aggravating movements</label><input type="text" name="aggravating" value="${esc(v.aggravating || '')}" placeholder="e.g. gripping the bar on rows, carrying bags">
    <label class="f">Notes</label><textarea name="notes">${esc(v.notes || '')}</textarea>
    <div class="row" style="margin-top:12px"><button class="btn primary grow" data-act="elbowSave" data-orig="${d0}">Save</button>${S.elbow[d0] ? `<button class="btn danger" data-act="elbowDel" data-date="${d0}">${IC.trash}</button>` : ''}</div></div>`);
};
CHG.elbowDate = el => { if (el.value) ACT.elbowForm({ dataset: { date: el.value } }); };
ACT.elbowSave = el => {
  const f = $('#eForm'), d = fval(f, 'date') || today();
  const mw = fval(f, 'morningWorse');
  const rec = { daily: num(fval(f, 'daily')), during: num(fval(f, 'during')), after: num(fval(f, 'after')), morningWorse: mw === 'yes' ? true : mw === 'no' ? false : null, newSymptoms: fval(f, 'newSymptoms'), aggravating: fval(f, 'aggravating'), notes: fval(f, 'notes') };
  S.elbow[d] = rec; closeSheet(); commit();
  if (rec.newSymptoms) toast('New symptoms recorded — please arrange a reassessment.');
  else if (rec.during >= 4) toast('Above 4/10 during exercise — reduce effort or reps next time.');
  else toast('Symptoms saved');
};
ACT.elbowDel = async el => { if (!await ask('Delete this entry?')) return; delete S.elbow[el.dataset.date]; closeSheet(); commit(); };

/* ================= DUNK LAB ================= */
const RIM = 120;
const ftin = inches => (inches == null ? '—' : `${Math.floor(inches / 12)}′${r1(inches % 12)}″`);
const MILESTONES = [
  ['standing', 'Improve standing vertical', 'Beat your first measured standing vertical.'],
  ['approach', 'Improve approach vertical', 'Beat your first measured approach vertical.'],
  ['touch', 'Touch the rim', 'Fingertips touch the rim (left hand is fine).'],
  ['touch_consistent', 'Consistently touch the rim', 'e.g. 3 of 5 controlled attempts on a fresh day.'],
  ['grab', 'Grab the rim', 'Left hand only until the right elbow is cleared. No hanging.', true],
  ['tennis', 'Dunk a tennis ball', 'The smallest ball to control above the rim.', true],
  ['mini', 'Dunk a mini basketball', 'A bigger ball, same approach.', true],
  ['regulation', 'Dunk a regulation basketball', 'The long-term goal. Needs ball control and safe landings.', true]
];
function dunkCalc() {
  const reach = S.profile.standingReach, lj = latestJump();
  const appr = lj ? lj.approach : null, stand = lj ? lj.standing : null;
  const need = reach != null ? RIM - reach : null;
  return { reach, need, appr, stand, gap: need != null && appr != null ? need - appr : null, aTouch: reach != null && appr != null ? reach + appr : null, sTouch: reach != null && stand != null ? reach + stand : null, lj };
}
function vDunk() {
  const c = dunkCalc(), clr = S.profile.dunkClearance;
  const hit = c.gap != null && c.gap <= 0;
  let h = `<div class="page-head"><h1>Dunk Lab</h1></div>`;
  h += `<div class="card hero">`;
  if (c.reach == null) {
    h += `<div class="eyebrow acc">Step 1</div><h2>Measure your standing reach</h2><p class="small muted">Stand side-on to a wall, flat-footed, reach one arm straight up and mark the highest fingertip point. Measure floor → mark in inches.</p>
      <div class="row" id="reachForm" style="margin-top:12px"><input type="number" inputmode="decimal" step="0.25" name="reach" placeholder="e.g. 96" class="grow"><button class="btn primary" style="margin-top:0" data-act="reachSave">Save</button></div>${rimGraphic(c, clr)}`;
  } else if (c.appr == null && c.stand == null) {
    h += `<div class="eyebrow acc">Rim touch</div><h2>${r1(c.need)} in of vertical needed</h2>${rimGraphic(c, clr)}<p class="small muted">The picture is to scale: the rim is 120 in and your standing reach is ${c.reach} in. Add a jump test to see how close you get.</p><button class="btn primary block" data-act="jumpForm">Add a jump test</button>`;
  } else {
    const t = c.aTouch != null ? c.aTouch : c.sTouch, gap = RIM - t, hitT = gap <= 0, dGap = RIM + clr - t;
    h += `<div class="eyebrow acc">Rim touch${c.aTouch == null ? ' · standing jump' : ''}</div><div class="big" style="margin-top:4px">${hitT ? 'Rim reached' : `${r1(gap)} in <small style="font-size:17px;font-weight:650;color:var(--muted);letter-spacing:0">to go</small>`}</div>
      ${rimGraphic(c, clr)}
      <p class="small muted" style="margin:6px 0 0">Drawn to scale. ${dGap > 0 ? `The dunk line is a rough estimate (rim + ${clr} in): <b style="color:var(--text)">${r1(dGap)} in</b> above your best touch.` : `Your best touch is above the estimated dunk line (rim + ${clr} in).`}${c.aTouch == null ? ' Add a run-up jump test to see your approach touch.' : ''}${(p => p.length ? ` The faint lines are your earlier jump tests: <b style="color:var(--text)">${t - p[0].v >= 0 ? '+' : '−'}${r1(Math.abs(t - p[0].v))} in</b> since ${fmtD(p[0].date)}. Tap a dot in the close-up for its date.` : '')(t > c.reach + 0.5 ? rimPast(c) : [])}</p>`;
    if (hitT) h += `<p class="small" style="color:var(--green);margin:10px 0 0"><b>Theoretical rim-touch threshold reached</b> (touch ≥ 120 in). Touching the rim is still not the same as dunking.</p>`;
  }
  h += `</div>`;
  if (c.reach != null) {
    h += `<div class="card"><div class="grid3"><div class="stat"><div class="k">Approach</div><div class="v">${c.appr != null ? c.appr : NIL}<small> in</small></div><div class="d">with run-up</div></div><div class="stat"><div class="k">Standing</div><div class="v">${c.stand != null ? c.stand : NIL}<small> in</small></div><div class="d">no run-up</div></div><div class="stat"><div class="k">Needed</div><div class="v">${r1(c.need)}<small> in</small></div><div class="d">to touch rim</div></div></div>
      <details class="more" ontoggle="ui.dunkMore=this.open"${ui.dunkMore ? ' open' : ''}><summary>More numbers and settings</summary>
        <div class="kv"><span>Approach touch</span><b>${c.aTouch != null ? `${r1(c.aTouch)} in · ${ftin(c.aTouch)}` : '—'}</b></div>
        <div class="kv"><span>Standing touch</span><b>${c.sTouch != null ? `${r1(c.sTouch)} in · ${ftin(c.sTouch)}` : '—'}</b></div>
        <div class="kv"><span>Run-up adds</span><b>${c.appr != null && c.stand != null ? r1(c.appr - c.stand) + ' in' : '—'}</b></div>
        <div class="row" id="reachForm" style="margin-top:10px"><div class="grow"><label class="f" style="margin-top:0">Standing reach (in)${S.profile.reachDate ? ` · set ${fmtD(S.profile.reachDate)}` : ''}</label><input type="number" inputmode="decimal" step="0.25" name="reach" value="${c.reach}"></div><button class="btn" style="align-self:flex-end" data-act="reachSave">Update</button></div>
        <p class="small" style="margin-top:14px">To dunk, your hand generally needs to get some distance <i>above</i> the rim with the ball. HoopLab uses an adjustable rough assumption, not a validated figure:</p>
        <div class="row"><label class="small grow">Assumed clearance above rim (in)</label><input type="number" inputmode="decimal" style="width:90px" value="${clr}" data-chg="clearance"></div>
        <div class="kv" style="margin-top:8px"><span>Touch height for a dunk attempt (est.)</span><b>${RIM + clr} in</b></div><div class="kv"><span>Approach vertical for that (est.)</span><b>${r1(RIM + clr - c.reach)} in</b></div></details>
      <p class="small muted" style="margin:10px 0 0"><b>Touching the rim is not dunking.</b> A dunk also needs clearance above the rim, ball control, grip, a good approach and safe landings. No vertical number guarantees one.</p></div>`;
  }
  // measurements
  h += secTitle('Vertical jump', `<button class="btn sm" data-act="jumpForm">${IC.plus} Add</button>`);
  const js = sortedJumps();
  h += `<div class="card"><button class="btn block primary" data-act="camOpen" style="margin-bottom:12px">${IC.camera} Measure with camera</button>${lineChart({ series: [{ name: 'Standing vertical', color: 'var(--acc2)', pts: js.map(j => ({ x: j.date, y: j.standing })) }, { name: 'Approach vertical', color: 'var(--acc)', pts: js.map(j => ({ x: j.date, y: j.approach })) }], legend: true, empty: 'No measurements yet. Test on a fresh day after a warm-up — best of 3 attempts, every ~4 weeks.', alt: 'Vertical jump history' })}`;
  if (js.length) {
    const first = js[0], last = js[js.length - 1];
    if (js.length > 1) h += `<div class="grid2" style="margin-top:10px"><div class="stat"><div class="k">Standing change</div><div class="v">${first.standing != null && last.standing != null ? (last.standing - first.standing >= 0 ? '+' : '') + r1(last.standing - first.standing) : '—'}<small> in</small></div></div><div class="stat"><div class="k">Approach change</div><div class="v">${first.approach != null && last.approach != null ? (last.approach - first.approach >= 0 ? '+' : '') + r1(last.approach - first.approach) : '—'}<small> in</small></div></div></div>`;
    h += `<table class="tbl" style="margin-top:10px"><tr><th>Date</th><th>Reach</th><th>Stand</th><th>Appr</th><th>Touch</th><th></th></tr>${[...js].reverse().map(j => `<tr><td>${fmtD(j.date)}${j.cam ? ' <span class="camtag" title="Measured with camera">cam</span>' : ''}</td><td>${j.reach ?? '—'}</td><td>${j.standing ?? '—'}</td><td>${j.approach ?? '—'}</td><td>${j.reach != null && j.approach != null ? r1(j.reach + j.approach) : '—'}</td><td><button class="linkbtn" data-act="jumpForm" data-id="${j.id}">Edit</button></td></tr>`).join('')}</table>`;
  }
  h += `</div>`;
  // milestones
  const doneN = MILESTONES.filter(([k]) => S.milestones[k] && S.milestones[k].done).length;
  h += secTitle('Dunk milestones', `<span class="small muted">${doneN}/8</span>`);
  h += `<div class="card">${medalGrid()}
    <p class="small" style="margin:14px 0 0;color:var(--red)"><b>The last four involve gripping.</b> They wait for elbow clearance from your physiotherapist.</p></div>`;
  // progression
  h += secTitle('Your vertical plan');
  h += `<div class="card"><p style="margin-top:0"><b>Squats and jumps together</b>, two days a week.</p>
    <div class="kv"><span>Thu</span><b>Squats paired with jumps</b></div><div class="kv"><span>Sat</span><b>Jumps, then bike intervals</b></div><div class="kv"><span>Sun, Mon</span><b>No jumping before the game</b></div>
    <p class="small muted">The jumps get harder as the program weeks go on. Nothing separate to track here: just follow Thursday and Saturday in Train.</p>
    <button class="btn block" data-act="research">See the research (with sources)</button>
    <details class="more"><summary>Jump safety rules</summary><ul class="bul small"><li>Rest about 60–120 seconds between demanding jump sets.</li><li>Stop when jump height, landing quality or coordination drops.</li><li>Test your max jump about every 4 weeks, not more often.</li><li>No demanding jumping on heavily fatigued legs (check your readiness).</li><li>At about 210 lb, each landing loads your calves, Achilles, patellar tendons and knees heavily. Progress gradually and favour soft surfaces.</li><li>No ball gripping, rim hanging or elbow-stressing activities until you have clinical clearance.</li></ul></details></div>`;
  return h;
}
ACT.reachSave = () => {
  const v = num(fval($('#reachForm'), 'reach'));
  if (v == null || v < 60 || v > 110) return toast('Enter standing reach in inches (60–110)');
  S.profile.standingReach = v; S.profile.reachDate = today(); commit(); toast('Standing reach updated');
};
CHG.clearance = el => { const v = num(el.value); if (v != null && v >= 0 && v <= 24) { S.profile.dunkClearance = v; commit(); } };
ACT.jumpForm = el => {
  const j = el.dataset.id ? S.jumps.find(x => x.id === el.dataset.id) : null;
  const v = j || { date: today(), reach: S.profile.standingReach ?? '', standing: '', approach: '', notes: '' };
  openSheet(j ? 'Edit measurement' : 'New measurement', () => `<div id="jForm">
    ${notice('info', 'Warm up fully first. Take the best of 3 attempts. Test on a fresh day, roughly every 4 weeks — not after games or leg sessions.')}
    <label class="f">Date</label><input type="date" name="date" value="${v.date}">
    <label class="f">Standing reach (in)</label><input type="number" inputmode="decimal" step="0.25" name="reach" value="${v.reach ?? ''}">
    <div class="grid2"><div><label class="f">Standing vertical (in)</label><input type="number" inputmode="decimal" step="0.25" name="standing" value="${v.standing ?? ''}"></div><div><label class="f">Approach vertical (in)</label><input type="number" inputmode="decimal" step="0.25" name="approach" value="${v.approach ?? ''}"></div></div>
    <label class="f">Notes</label><input type="text" name="notes" value="${esc(v.notes || '')}" placeholder="e.g. 3-step approach, left-foot takeoff">
    <div class="row" style="margin-top:12px"><button class="btn primary grow" data-act="jumpSave" data-id="${j ? j.id : ''}">Save</button>${j ? `<button class="btn danger" data-act="jumpDel" data-id="${j.id}">${IC.trash}</button>` : ''}</div></div>`);
};
ACT.jumpSave = el => {
  const f = $('#jForm');
  const j = { id: el.dataset.id || uid(), date: fval(f, 'date') || today(), reach: num(fval(f, 'reach')), standing: num(fval(f, 'standing')), approach: num(fval(f, 'approach')), notes: fval(f, 'notes') };
  const was = S.jumps.find(x => x.id === j.id); if (was && was.cam) j.cam = true;
  if (j.standing == null && j.approach == null) return toast('Enter at least one vertical');
  if (j.reach != null && (S.profile.standingReach == null || j.date >= (S.profile.reachDate || ''))) { S.profile.standingReach = j.reach; S.profile.reachDate = j.date; }
  const i = S.jumps.findIndex(x => x.id === j.id); if (i >= 0) S.jumps[i] = j; else S.jumps.push(j);
  // auto milestone suggestions
  const js = sortedJumps();
  if (js.length > 1) {
    const f0 = js[0];
    if (j.standing != null && f0.standing != null && j.standing > f0.standing && !(S.milestones.standing || {}).done) toast('New standing best vs. first test — mark milestone 1 if you like.');
  }
  closeSheet(); commit();
};
ACT.jumpDel = async el => { if (!await ask('Delete this measurement?')) return; S.jumps = S.jumps.filter(j => j.id !== el.dataset.id); closeSheet(); commit(); };
ACT.msToggle = async el => {
  const k = el.dataset.k, m = S.milestones[k] || {};
  const def = MILESTONES.find(x => x[0] === k);
  if (!m.done && def[3] && !await ask('This milestone involves gripping the rim or ball. Only record it if you were cleared by your clinician for that with your right arm (or you used your left hand). Record it?')) return;
  S.milestones[k] = m.done ? { done: false } : { done: true, date: today() };
  if (SHEET) closeSheet();
  if (!m.done) { ui.medalPop = k; setTimeout(() => { ui.medalPop = null; }, 0); toast('Medal earned · ' + (MEDAL_SHORT[k] || def[1])); }
  commit();
};
CHG.msDate = el => { const m = S.milestones[el.dataset.k]; if (m) { m.date = el.value; save(); } };

/* ---------- the research behind the vertical plan (quoted from the papers' abstracts) ---------- */
const RESEARCH = [
  { h: 'Squats + jumps together beat either alone (head-to-head trials)', items: [
    { q: 'The SP group achieved a statistically greater improvement (p < 0.0001) than the S or P groups alone.', src: 'Adams et al., 1992, J Strength Cond Res — squat vs plyometric vs squat-plyometric, 6 weeks', doi: '10.1519/00124278-199202000-00006' },
    { q: 'the combination training group produced improvements in vertical jump performance and leg strength that were significantly greater than improvements in the other 2 training groups (plyometric training and weight training).', src: 'Fatouros et al., 2000, J Strength Cond Res — 12 weeks, 41 men', doi: '10.1519/00124278-200011000-00016' } ] },
  { h: 'Meta-analyses: complex training (alternating lift and jump) does best on average', items: [
    { q: 'Complex training was more effective than weight resistance (2.6 cm; 95% CI: 0.2, 5.5 cm) and plyometric training (2.9 cm; 95% CI: 0.2, 5.8 cm)', src: 'Ma, Xu & Xu, 2025, J Sports Sci Med — meta-analysis', doi: '10.52082/jssm.2025.236' },
    { q: 'both training interventions may lead to positive performance-based adaptations in team-sports with CPX interventions potentially leading to slightly greater effects.', src: 'Cormier et al., 2020, J Strength Cond Res — meta-analysis of 27 studies (CPX = set-for-set complex training)', doi: '10.1519/JSC.0000000000003493' } ] },
  { h: 'Honest caveat: not every analysis finds a winner', items: [
    { q: 'None of the training interventions were superior compared to each other in strength and/or power trained subjects, as well as in non-strength and/or power trained subjects. The ﬁndings support the combination of strength and power training to improve countermovement jump height.', src: 'Brandt et al., 2023, Int J Sports Med — network meta-analysis of 24 studies', doi: '10.1055/a-2105-0540' },
    { q: 'squat training, jump training, and their combination seem to be equally effective in improving jump and sprint performance in team sports athletes.', src: 'Ulloa-Sánchez et al., 2025, J Strength Cond Res — meta-analysis, 131 articles', doi: '10.1519/jsc.0000000000005161' } ] },
  { h: 'How much jumping, and how to rest', items: [
    { q: 'training volumes of more than 10 weeks and more than 20 sessions, using high-intensity programs (with more than 50 jumps per session), were the strategies that seemed to maximize the probability of obtaining significantly greater improvements', src: 'de Villarreal et al., 2009, J Strength Cond Res — meta-analysis of 56 studies. Your plan starts lower than this on purpose (bodyweight + return from inactivity) and builds up.', doi: '10.1519/JSC.0b013e318196b7c6' },
    { q: 'the combination of different types of plyometrics (squat jump + countermovement jump + drop jump) is recommended rather than using only 1 form', src: 'de Villarreal et al., 2009 (same paper). Your plan mixes squat jumps, countermovement jumps, pogos and snap-downs.', doi: '10.1519/JSC.0b013e318196b7c6' },
    { q: 'protocols with intracomplex rest intervals ≥2 min (ES = 0.55)', src: 'Freitas et al., 2017, PLoS One — complex training meta-analysis (why you rest 2–3 min inside each pair)', doi: '10.1371/journal.pone.0180223' } ] },
  { h: 'Two vertical days a week is enough', items: [
    { q: 'Training twice weekly promoted more consistent gains, while three weekly sessions induced transient impairments linked to higher DOMS.', src: 'Li et al., 2025, Front Physiol — jump athletes, 4 weeks (non-randomized)', doi: '10.3389/fphys.2025.1671750' },
    { q: 'Increases in 10- and 40-m sprint speed, COD speed, and VJ height can be achieved and maintained with as little as 1 plyometric training session per week.', src: 'Moran et al., 2024, J Strength Cond Res — randomized trial in soccer players', doi: '10.1519/JSC.0000000000004756' } ] },
  { h: 'Why no jumping in the 2 days before a game', items: [
    { q: 'Force plates can be used to evaluate recovery post-exercise, with a decline in performance on Days 1 and 2, and full recovery by Day 3.', src: 'Williams et al., 2025, J Funct Morphol Kinesiol — meta-analysis of 22 studies', doi: '10.3390/jfmk10020230' },
    { q: 'Fatigue peaked between 24 and 48 h post-exercise and returned to baseline by 72 h.', src: 'Kadlubowski et al., 2026, Front Sports Act Living — squats + plyometrics in elite youth soccer players', doi: '10.3389/fspor.2026.1742295' } ] },
  { h: 'What to expect', items: [
    { q: 'PT provides a statistically significant and practically relevant improvement in vertical jump height with the mean effect ranging from 4.7% (SJ and DJ), over 7.5% (CMJA) to 8.7% (CMJ).', src: 'Markovic, 2007, Br J Sports Med — meta-analysis of jump training alone. Results vary a lot between people; these are averages, not promises.', doi: '10.1136/bjsm.2007.035113' } ] }
];
ACT.research = () => openSheet('The research', () => `<p class="small muted">Quotes are copied word-for-word from each paper's published abstract. I have not read the full texts.</p>` +
  RESEARCH.map(sec => `<h4 style="margin-top:14px">${sec.h}</h4>` + sec.items.map(r => `<div class="card tight" style="margin:8px 0"><div style="font-style:italic">“${esc(r.q)}”</div><div class="small muted" style="margin-top:6px">${esc(r.src)}</div><a class="small" href="https://doi.org/${r.doi}" target="_blank" rel="noopener">doi.org/${r.doi}</a></div>`).join('')).join('') +
  `<p class="small faint" style="margin-top:12px">Training research, not medical advice. Your elbow and recovery rules still take priority.</p>`);
