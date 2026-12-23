/* HoopLab — small add-ons: game transfer taps, shooting numbers, physio summary, phone calendar file.
   Everything here is worked out on the device. Nothing is sent anywhere. */
'use strict';

/* ---------- game log: "tap anything you used" ---------- */
const GAME_USED = [['left', 'Left hand'], ['mid', 'Floater or pull-up'], ['move', 'Beat my man with a move']];
ACT.pickToggle = el => { el.classList.toggle('on'); };
const gameUsedText = g => (g.used ? GAME_USED.filter(([k]) => g.used[k]).map(([, l]) => l.toLowerCase()) : []);
/* last few games where the taps were available (older logs have no "used" record) */
function usedCard() {
  const gs = sortedGames().filter(g => g.used).slice(-5);
  if (!gs.length) return `<div class="card tight"><b>In your games</b><div class="small muted" style="margin-top:3px">When you log a game, tap what you used (left hand, a floater or pull-up, a move). The count shows up here, so you can see the drills reaching your games.</div></div>`;
  return `<div class="card tight" id="usedCard"><div class="row between"><b>In your games</b><span class="small muted">last ${gs.length} logged</span></div>
    ${GAME_USED.map(([k, l]) => { const n = gs.filter(g => g.used[k]).length; return `<div class="row" style="margin-top:9px"><span class="grow small">${l}</span><span class="pips">${gs.map(g => `<i class="${g.used[k] ? 'on' : ''}"></i>`).join('')}</span><b class="small" style="width:34px;text-align:right">${n}/${gs.length}</b></div>`; }).join('')}</div>`;
}

/* ---------- shooting numbers, inside the shooting drills ---------- */
const shotList = id => { const k = skillSt(); k.shots = k.shots || {}; return k.shots[id] || []; };
const shotPct = s => (s.n ? Math.round(s.m / s.n * 100) : 0);
const shotLast = id => { const a = shotList(id); return a.length ? a[a.length - 1] : null; };
function shotsHTML(ex) {
  if (!ex.shots) return '';
  const a = shotList(ex.id), t = today(), td = a.find(s => s.d === t), last = a.length ? a[a.length - 1] : null;
  const best = a.reduce((b, s) => (!b || shotPct(s) > shotPct(b) ? s : b), null);
  const l5 = a.slice(-5), avg5 = l5.length ? Math.round(l5.reduce((x, s) => x + s.m, 0) / l5.reduce((x, s) => x + s.n, 0) * 100) : null;
  let h = `<label class="f">Shooting numbers <span class="muted" style="font-weight:400">· optional</span></label>
    <div class="row shotrow"><input type="number" inputmode="numeric" min="0" id="shMade" placeholder="Made" aria-label="Shots made" value="${td ? td.m : ex.shots.made || ''}"><span class="muted">of</span><input type="number" inputmode="numeric" min="1" id="shTaken" placeholder="Shots" aria-label="Shots taken" value="${td ? td.n : ex.shots.taken || ''}"><button class="btn sm primary" data-act="shotSave" data-ex="${ex.id}">${td ? 'Update' : 'Save'}</button></div>`;
  if (!a.length) return h + `<p class="small muted" style="margin:8px 0 0">${ex.shots.hint}</p>`;
  h += `<div class="grid3" style="margin-top:10px" id="shotStats"><div class="stat"><div class="k">${last.d === t ? 'Today' : 'Last'}</div><div class="v">${last.m}<small>/${last.n}</small></div><div class="d">${shotPct(last)}%</div></div><div class="stat"><div class="k">Last ${l5.length}</div><div class="v">${avg5}<small>%</small></div><div class="d">average</div></div><div class="stat"><div class="k">Best</div><div class="v">${shotPct(best)}<small>%</small></div><div class="d">${fmtD(best.d)}</div></div></div>`;
  if (a.length > 1) h += `<div style="margin-top:8px">${lineChart({ series: [{ name: 'Made %', color: 'var(--acc)', pts: a.map(s => ({ x: s.d, y: shotPct(s) })) }], yMin: 0, yMax: 100, h: 140, fmt: v => Math.round(v) + '%', alt: 'Shooting percentage over time' })}</div>`;
  if (td) h += `<button class="linkbtn small" style="margin-top:6px" data-act="shotDel" data-ex="${ex.id}">Remove today's numbers</button>`;
  return h;
}
ACT.shotSave = el => {
  const id = el.dataset.ex, m = num($('#shMade').value), n = num($('#shTaken').value), t = today();
  if (m == null || n == null || n < 1 || m < 0) return toast('Enter shots made and shots taken');
  if (m > n) return toast('Made cannot be more than shots taken');
  const k = skillSt(); k.shots = k.shots || {};
  const a = (k.shots[id] || []).filter(s => s.d !== t);
  a.push({ d: t, m: Math.round(m), n: Math.round(n) }); a.sort((x, y) => (x.d < y.d ? -1 : 1));
  k.shots[id] = a.slice(-120);
  if (!k.log.includes(t)) { k.log.push(t); k.log.sort(); }
  commit(); toast(`Saved: ${Math.round(m)} of ${Math.round(n)}`);
};
ACT.shotDel = el => { const k = skillSt(), id = el.dataset.ex; k.shots[id] = shotList(id).filter(s => s.d !== today()); commit(); };

/* ---------- physio visit summary ---------- */
function physioSt() { if (!S.physio) S.physio = {}; const p = S.physio; p.notes = p.notes || []; p.days = p.days || 28; return p; }
function physioData(days) {
  const t = today();
  const firstUse = [...Object.keys(S.rehab), ...Object.keys(S.heat), ...Object.keys(S.readiness), ...Object.keys(S.elbow)].sort()[0] || t;
  let from = addDays(t, -(days - 1)); if (firstUse > from) from = firstUse;
  const n = daysBetween(from, t) + 1, list = Array.from({ length: n }, (_, k) => addDays(from, k));
  const inP = d => d >= from && d <= t;
  const ex = PRESCRIBED.map(id => ({ id, name: EX.byId[id].name, rx: EX.byId[id].rxText, done: list.filter(d => S.rehab[d] && S.rehab[d][id]).length }));
  const allFour = list.filter(d => PRESCRIBED.every(id => S.rehab[d] && S.rehab[d][id])).length;
  const heat = list.filter(d => S.heat[d]).length;
  const el = sortedElbow(), cur = el.filter(x => inP(x.date)), pFrom = addDays(from, -n), prev = el.filter(x => x.date >= pFrom && x.date < from);
  const daily = cur.filter(x => x.daily != null), pDaily = prev.filter(x => x.daily != null);
  const hi = daily.reduce((b, x) => (!b || x.daily > b.daily ? x : b), null);
  const during = cur.filter(x => x.during != null), after = cur.filter(x => x.after != null);
  const flags = [];
  const mw = cur.filter(x => x.morningWorse).length; if (mw) flags.push(`Worse the next morning on ${mw} logged day${mw > 1 ? 's' : ''}.`);
  const ns = cur.filter(x => x.newSymptoms); if (ns.length) flags.push(`New weakness, numbness, tingling or loss of function recorded on ${ns.map(x => fmtD(x.date)).join(', ')}.`);
  const ag = [...new Set(cur.map(x => (x.aggravating || '').trim()).filter(Boolean))]; if (ag.length) flags.push(`Things I noted as aggravating: ${ag.map(esc).join('; ')}.`);
  if (during.length) flags.push(`During exercise: average ${r1(avg(during.map(x => x.during)))}/10, highest ${Math.max(...during.map(x => x.during))}/10 (${during.length} entries).`);
  if (after.length) flags.push(`After exercise: average ${r1(avg(after.map(x => x.after)))}/10, highest ${Math.max(...after.map(x => x.after))}/10 (${after.length} entries).`);
  S.games.filter(g => inP(g.date) && g.painAny).forEach(g => flags.push(`Game on ${fmtD(g.date)}: pain noted${g.pain ? ' (' + esc(g.pain) + ')' : ''}.`));
  const upper = list.filter(d => dayKey(d) === 'fri' && sessionDone(d)).length;
  return {
    from, to: t, n, full: n >= days, ex, allFour, heat,
    pain: { n: daily.length, avg: daily.length ? r1(avg(daily.map(x => x.daily))) : null, prev: pDaily.length >= 3 ? r1(avg(pDaily.map(x => x.daily))) : null, hi, over: daily.filter(x => x.daily >= 4).length, pts: daily.map(x => ({ x: x.date, y: x.daily })) },
    flags, upper, skills: skillLog().filter(inP).length, games: S.games.filter(g => inP(g.date)).length,
    extra: ADDITIONAL.map(id => ({ name: EX.byId[id].name, ap: S.extraApproval[id] }))
  };
}
const PHYSIO_QS = ['How much dribbling and shooting is right for my elbow at the moment?', 'Should any of my prescribed exercises or amounts change?', 'May I start any of the additional exercises? Which ones, and how much?', 'Are push-ups, rows and curls okay, and how heavy?', 'What should make me stop and get it checked again?'];
function physioHTML() {
  const p = physioSt(), d = physioData(p.days), pct = (a, b) => (b ? Math.round(a / b * 100) : 0);
  let h = `<div class="seg" style="margin-bottom:10px">${[[14, '2 weeks'], [28, '4 weeks'], [56, '8 weeks']].map(([v, l]) => `<button class="${p.days === v ? 'on' : ''}" data-act="physioDays" data-v="${v}">${l}</button>`).join('')}</div>
    <p class="small muted" style="margin:0 2px 12px">${fmtD(d.from)} to ${fmtD(d.to)} · ${d.n} day${d.n > 1 ? 's' : ''}${d.full ? '' : ' (since I started tracking)'}. Entered by me in HoopLab. Not a medical record.</p>`;
  h += `<div class="card"><h3>Prescribed exercises</h3><div class="small muted">Assigned by Giovanni Versace · March 27, 2026</div>
    <div class="bigline"><b>${pct(d.allFour, d.n)}%</b><span>of days all four done<br>(${d.allFour} of ${d.n} days)</span></div>
    ${d.ex.map(e => `<div style="margin-top:10px"><div class="row between" style="align-items:flex-start;gap:10px"><span class="small"><b>${e.name}</b></span><span class="small muted nowrap">${e.done}/${d.n} days</span></div><div class="small faint" style="margin:1px 0 5px">${e.rx}</div>${bar(e.done / d.n, 'blue')}</div>`).join('')}
    <div style="margin-top:12px"><div class="row between"><span class="small"><b>Heat</b> · 15 min</span><span class="small muted">${d.heat}/${d.n} days</span></div><div style="margin-top:5px">${bar(d.heat / d.n)}</div></div></div>`;
  const P = d.pain;
  h += `<div class="card"><h3>Elbow pain, 0 to 10</h3><div class="small muted">Daily rating from my morning check-in · ${P.n} entr${P.n === 1 ? 'y' : 'ies'}</div>
    ${P.n ? `<div class="grid3" style="margin:10px 0"><div class="stat"><div class="k">Average</div><div class="v">${P.avg}</div><div class="d">${P.prev != null ? `was ${P.prev} before` : 'no earlier data'}</div></div><div class="stat"><div class="k">Highest</div><div class="v">${P.hi.daily}</div><div class="d">${fmtD(P.hi.date)}</div></div><div class="stat"><div class="k">Days at 4+</div><div class="v">${P.over}</div><div class="d">of ${P.n} rated</div></div></div>
    ${lineChart({ series: [{ name: 'Daily pain', color: 'var(--acc)', pts: P.pts }], yMin: 0, yMax: 10, goal: 4, goalLabel: '4/10 limit', h: 150, alt: 'Daily elbow pain' })}` : '<div class="empty">No pain ratings in this period.</div>'}</div>`;
  h += `<div class="card"><h3>Worth mentioning</h3>${d.flags.length ? `<ul class="bul small">${d.flags.map(f => `<li>${f}</li>`).join('')}</ul>` : '<div class="small muted" style="margin-top:4px">Nothing flagged in this period.</div>'}</div>`;
  h += `<div class="card"><h3>What else the elbow has been doing</h3><div class="grid3" style="margin-top:10px"><div class="stat"><div class="k">Upper-body</div><div class="v">${d.upper}</div><div class="d">gym sessions</div></div><div class="stat"><div class="k">Court skills</div><div class="v">${d.skills}</div><div class="d">dribble + shoot</div></div><div class="stat"><div class="k">Games</div><div class="v">${d.games}</div><div class="d">played</div></div></div></div>`;
  h += `<div class="card"><h3>Additional exercises</h3><div class="small muted">Not part of my prescription. I only do these if you approve them.</div>
    ${d.extra.map(e => `<div class="row between" style="margin-top:9px"><span class="small">${e.name}</span>${e.ap && e.ap.approved ? `<span class="chip green">Approval recorded${e.ap.date ? ' ' + fmtD(e.ap.date) : ''}</span>` : '<span class="chip">Not approved</span>'}</div>`).join('')}</div>`;
  h += `<div class="card"><h3>Questions to ask</h3><ul class="bul small">${PHYSIO_QS.map(q => `<li>${q}</li>`).join('')}</ul></div>`;
  h += `<div class="card"><h3>What my physio said</h3><div class="small muted">Write it down here so the answer is not lost. HoopLab does not change your prescribed exercises from these notes.</div>
    <div class="row" style="margin-top:10px"><input type="date" id="phDate" value="${today()}" style="flex:0 0 150px"></div>
    <textarea id="phText" placeholder="e.g. Shooting is fine up to 50 shots, three days a week. Recheck in 4 weeks." style="margin-top:8px"></textarea>
    <button class="btn primary block" style="margin-top:8px" data-act="physioNote">Save note</button>
    ${[...p.notes].sort((a, b) => (a.date < b.date ? 1 : -1)).map(n => `<div class="pnote"><div class="row between"><b class="small">${fmtDL(n.date)}</b><button class="linkbtn small" data-act="physioNoteDel" data-id="${n.id}">Delete</button></div><div class="small" style="white-space:pre-wrap;margin-top:3px">${esc(n.text)}</div></div>`).join('')}</div>`;
  h += `<button class="btn block" data-act="physioCopy">${IC.note} Copy summary as text</button>
    <p class="small faint" style="margin-top:10px">This is my own tracking, for discussion. It is not a diagnosis, and it does not show whether the tendon is healing.</p>`;
  return h;
}
function physioText() {
  const p = physioSt(), d = physioData(p.days), P = d.pain, L = [];
  L.push(`Elbow rehab summary: ${fmtD(d.from)} to ${fmtD(d.to)} (${d.n} days)`, 'Self-reported in HoopLab. Not a medical record.', '');
  L.push('PRESCRIBED EXERCISES (Giovanni Versace, March 27, 2026)', `All four done on ${d.allFour} of ${d.n} days`);
  d.ex.forEach(e => L.push(`- ${e.name} (${e.rx}): ${e.done}/${d.n} days`));
  L.push(`- Heat 15 min: ${d.heat}/${d.n} days`, '');
  L.push('DAILY ELBOW PAIN (0-10)');
  if (P.n) L.push(`Average ${P.avg}${P.prev != null ? ` (previous period ${P.prev})` : ''}; highest ${P.hi.daily} on ${fmtD(P.hi.date)}; ${P.over} of ${P.n} rated days at 4 or more`); else L.push('No ratings in this period');
  L.push('', 'WORTH MENTIONING');
  if (d.flags.length) d.flags.forEach(f => L.push('- ' + f.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'"))); else L.push('Nothing flagged');
  L.push('', `OTHER ELBOW LOAD: ${d.upper} upper-body gym sessions, ${d.skills} court skill sessions, ${d.games} games`, '');
  L.push('ADDITIONAL EXERCISES (only with physiotherapist approval)');
  d.extra.forEach(e => L.push(`- ${e.name}: ${e.ap && e.ap.approved ? 'approval recorded' + (e.ap.date ? ' ' + fmtD(e.ap.date) : '') : 'not approved'}`));
  return L.join('\n');
}
ACT.physio = () => openSheet('Physio visit summary', physioHTML);
ACT.physioDays = el => { physioSt().days = Number(el.dataset.v); commit(); };
ACT.physioNote = () => {
  const text = $('#phText').value.trim(); if (!text) return toast('Write the note first');
  physioSt().notes.push({ id: uid(), date: $('#phDate').value || today(), text }); commit(); toast('Note saved');
};
ACT.physioNoteDel = async el => { if (!await ask('Delete this note?')) return; const p = physioSt(); p.notes = p.notes.filter(n => n.id !== el.dataset.id); commit(); };
ACT.physioCopy = async () => {
  const txt = physioText();
  try { await navigator.clipboard.writeText(txt); toast('Summary copied'); }
  catch (e) { openSheet('Summary as text', () => `<p class="small muted" style="margin-top:0">Copying is blocked here. Select the text below and copy it.</p><textarea readonly style="min-height:320px">${esc(txt)}</textarea>`); }
};

/* ---------- phone calendar reminders (.ics made on the device) ---------- */
/* Phone reminders. iPhone only lets Safari hand events to Calendar, and a home-screen app is not Safari,
   so set-up happens on reminders.html (ready-made .ics files on the same site). The app only points the way there. */
const CAL_SITE = 'https://memememento.github.io/hooplab-/';
function calSt() { if (!S.cal) S.cal = {}; const c = S.cal; c.workout = c.workout || '18:00'; c.rehab = c.rehab || '20:30'; c.weekly = c.weekly || '09:00'; return c; }
function calLinks() {
  const c = calSt(), t = k => c[k].replace(':', '');
  let base = CAL_SITE;
  try { if (/^https?:$/.test(location.protocol) && /(\.github\.io|^localhost|^127\.0\.0\.1)$/.test(location.hostname)) base = new URL('./', location.href).href; } catch (e) { }
  const url = `${base}reminders.html#w=${t('workout')}&r=${t('rehab')}&c=${t('weekly')}`;
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const inApp = navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  // From the home-screen app, ask iPhone to open the page in Safari itself.
  return { url, inApp: ios && inApp, href: ios && inApp && /^https:/.test(url) ? 'x-safari-' + url : url };
}
function calHTML() {
  const l = calLinks();
  return `<div id="calForm"><p class="small muted" style="margin-top:0">Your phone's own Calendar does the reminding, so it works even when HoopLab is closed. On iPhone only Safari can add events to Calendar, so set-up happens on a small HoopLab page in Safari.</p>
    <a class="btn primary block" id="calGo" href="${esc(l.href)}" target="_blank" rel="noopener">${IC.calendar} Open reminder set-up</a>
    <button class="btn block ghost" style="margin-top:8px" data-act="calCopy">Copy the link instead</button>
    <input id="calUrl" type="text" readonly value="${esc(l.url)}" aria-label="Reminder set-up link" style="display:none;margin-top:8px;font-size:16px">
    <ol class="steps small" style="margin-top:14px"><li>Tap <b>Open reminder set-up</b>. Safari opens the page.</li><li><b>If nothing happens:</b> tap <b>Copy the link instead</b>, open Safari yourself, and paste it into the address bar.</li><li>On the page, pick a time and tap <b>Add to Calendar</b> for workouts, rehab and the weekly check.</li><li>Each time, tap <b>Add All</b> on the sheet that slides up.</li></ol>
    <p class="small muted">Nothing about you is sent. Safari only downloads a ready-made calendar file for the time you pick, from the same site that serves HoopLab.</p>
    <p class="small muted"><b>To stop them later:</b> delete a HoopLab event in Calendar and choose "Delete All Future Events".</p></div>`;
}
ACT.calOpen = () => openSheet('Phone calendar reminders', calHTML);
const calMark = () => { calSt().done = today(); save(); };
/* the set-up link is a real link (it has to leave the app), so it is watched here rather than through data-act */
document.addEventListener('click', e => { if (e.target && e.target.closest && e.target.closest('#calGo')) calMark(); }, true);
ACT.calCopy = async () => {
  const url = calLinks().url, box = $('#calUrl');
  const manual = () => { if (box) { box.style.display = 'block'; box.focus(); box.select(); } toast('Copy the link shown, then paste it in Safari'); };
  try { await navigator.clipboard.writeText(url); calMark(); toast('Link copied. Open Safari and paste it in the address bar'); } catch (e) { manual(); }
};
function calNudge() {
  const c = calSt();
  if (c.done || c.hide) return '';
  return `<div class="card rowcard nudge" data-act="calOpen" role="button" tabindex="0"><span class="ic">${IC.calendar}</span><span class="grow"><b>Get reminders on your phone</b><span class="small muted" style="display:block">Add your week to Calendar · one time set-up</span></span><button class="linkbtn small" data-act="calHide" aria-label="Hide this">Hide</button></div>`;
}
ACT.calHide = (el, e) => { if (e) e.stopPropagation(); calSt().hide = true; commit(); };

/* ---------- stretching: moving stretches before, held stretches after, matched to the day ---------- */
const stDay = d => (S.stretch && S.stretch[d]) || {};
function stWeek(date) { const mon = mondayOf(date); let n = 0; for (let k = 0; k < 7; k++) if (stDay(addDays(mon, k)).post) n++; return n; }
function stretchBlock(date, pl, k) {
  const b = pl.stretch && pl.stretch[k]; if (!b) return '';
  const done = !!stDay(date)[k], open = ui.stOpen === date + k, n = b.items.length;
  const wk = k === 'post' ? stWeek(date) : 0;
  const sub = `${n} ${k === 'pre' ? 'moving' : 'held'} stretches · ${b.mins} min${wk ? ` · ${wk} this week` : ''}`;
  let h = `<div class="card stblock ${k}${done ? ' isdone' : ''}" id="st_${k}"><div class="sthead" data-act="stToggle" data-k="${k}" data-date="${date}" role="button" tabindex="0" aria-expanded="${open}"><span class="ic">${k === 'pre' ? IC.flame : IC.rest}</span><span class="grow"><b>${b.title}</b><span class="small muted" style="display:block">${sub}</span></span>${statusBtn(done ? 'done' : '', 'stTick', `data-k="${k}" data-date="${date}"`)}<span class="chev${open ? ' down' : ''}">${IC.chev}</span></div>`;
  if (open) {
    h += `<p class="small muted stnote">${b.note}</p><div class="stlist">` + b.items.map(([id, dose]) => { const ex = EX.byId[id]; return `<div class="li tap" data-act="stOpen" data-ex="${id}" data-dose="${esc(dose || ex.hold || '')}"><div class="thumb">${thumb(ex)}</div><div class="grow"><div class="t">${ex.name}</div><div class="s">${esc(dose || ex.hold || '')}</div></div><span class="chev">${IC.chev}</span></div>`; }).join('') + `</div>`;
    h += `<p class="small muted stnote">${k === 'pre' ? 'Smooth and controlled. You should feel looser, not tired.' : 'Ease in until you feel a firm stretch, never pain. Breathe out slowly and let it relax.'} <button class="linkbtn" data-act="stWhy">Why this order?</button></p>`;
  }
  return h + '</div>';
}
ACT.stToggle = el => { const key = el.dataset.date + el.dataset.k; ui.stOpen = ui.stOpen === key ? null : key; rerender(); };
ACT.stTick = (el, e) => {
  if (e) e.stopPropagation();
  const d = el.dataset.date, k = el.dataset.k; if (!S.stretch) S.stretch = {};
  const r = S.stretch[d] || (S.stretch[d] = {});
  if (r[k]) { delete r[k]; if (!Object.keys(r).length) delete S.stretch[d]; } else { r[k] = true; toast(k === 'pre' ? 'Loosened up' : 'Stretch done'); }
  commit();
};
ACT.stOpen = el => { ui.editRx = false; ui.skipFor = null; ui.holdText = el.dataset.dose || null; openSheet(EX.byId[el.dataset.ex].name, () => exSheetHTML(el.dataset.ex, null)); };
/* quoted word for word from the papers' abstracts on PubMed; the full papers were not read */
const ST_WHY = [
  { q: 'DS produced small-to-moderate performance improvements when completed within minutes of physical activity.', src: 'Behm, Blazevich, Kay, McHugh, 2016, Appl Physiol Nutr Metab (systematic review). DS = dynamic (moving) stretching.', doi: '10.1139/apnm-2015-0235' },
  { q: 'A dose-response relationship illustrated greater performance deficits with ≥60 s (-4.6%) than with <60 s (-1.1%) SS per muscle group.', src: 'Same review. SS = static (held) stretching, tested right after the stretch.', doi: '10.1139/apnm-2015-0235' },
  { q: 'The detrimental effects of static stretch are mainly limited to longer durations (≥ 60 s), which may not be typically used during preexercise routines in clinical, healthy, or athletic populations.', src: 'Kay, Blazevich, 2012, Med Sci Sports Exerc (systematic review).', doi: '10.1249/MSS.0b013e318225cb27' },
  { q: 'Evaluated data indicates that performing stretching at least 5 days a week for at least 5 min per week using static stretching may be beneficial to promote ROM improvements.', src: 'Thomas, Bianco, Paoli, Palma, 2018, Int J Sports Med (review). ROM = range of motion.', doi: '10.1055/s-0044-101146' },
  { q: 'SS and PNF stretching had no clear effect on all-cause or overuse injuries; no data are available for DS.', src: 'Behm et al., 2016, same review. So this is for flexibility and feeling looser, not a promise against injury.', doi: '10.1139/apnm-2015-0235' }
];
ACT.stWhy = (el, e) => {
  if (e) e.stopPropagation();
  openSheet('Why this order?', () => `<p style="margin-top:0"><b>Before training: move.</b> Moving stretches warm the muscles without the small drop in power that long holds can cause right before jumping or lifting.</p><p><b>After training: hold.</b> Held stretches are what build flexibility over weeks, and what matters most is doing them often. A few minutes after each session adds up.</p>
    ${ST_WHY.map(r => `<div class="card tight" style="margin:8px 0"><div style="font-style:italic">“${esc(r.q)}”</div><div class="small muted" style="margin-top:6px">${esc(r.src)}</div><a class="small" href="https://doi.org/${r.doi}" target="_blank" rel="noopener">doi.org/${r.doi}</a></div>`).join('')}
    <p class="small muted">Quoted word for word from the papers' abstracts on PubMed. The full papers were not read.</p>
    <p class="small muted">General training information, not medical advice. Stretches here avoid loading the wrist and forearm; anything for the elbow stays with your physiotherapist's programme.</p>`);
};
