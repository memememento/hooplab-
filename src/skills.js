/* HoopLab — basketball skill session (court work).
   Built around the player's game; deliberately not tied to a day of the week.
   Each drill has ordered levels: level 1 is the basic drill, the "harder" list holds levels 2+. */
'use strict';
const SKILL_BLOCKS = [
  { name: 'Left hand', min: 6, why: 'So defenders can no longer sit on your right.', drills: ['sk_left_pound', 'sk_left_layup'] },
  { name: 'Shifty moves', min: 10, why: 'Move the defender first, then use your first step.', drills: ['sk_hesi', 'sk_inout', 'sk_cross', 'sk_btl_cross'] },
  { name: 'When the rim is packed', min: 10, why: 'A floater and a one-dribble pull-up, so you can score instead of passing out.', drills: ['sk_floater_form', 'sk_drive_floater', 'sk_pullup'] },
  { name: 'Keep your strengths sharp', min: 6, why: 'Your catch-and-shoot, and the free throws you earn by getting fouled.', drills: ['sk_catch_shoot', 'sk_free_throws'] }
];
const SKILL_RATES = [['sloppy', 'Sloppy'], ['ok', 'Okay'], ['clean', 'Clean']];

/* Word-for-word quotes from articles that were opened and read. */
const PRO_SOURCES = [
  { h: 'Floater', src: 'Joe Wolfond, theScore, 18 Feb 2020: "In an NBA enthralled with Moreyball, the floater has become a secret weapon"', url: 'https://www.thescore.com/nba/news/1946131', items: [
    { who: 'CJ McCollum', q: 'Off the left foot, off the right foot, off both feet. If you practice it and you work on it, it can become an efficient shot for you.' },
    { who: 'CJ McCollum', q: 'For me it\'s just about timing and touch. Figuring out how high I want to shoot it, depending on who we\'re playing against.' },
    { who: 'Mike Conley', q: 'Now I\'m taking one or two dribbles, getting closer and closer, because they continue to drop, and it either leaves a shorter floater or a shorter lob.' },
    { who: 'Jeremy Lamb', q: 'People can take away layups, but a floater, they can\'t really take it away. Or if they do take it away then you can get a layup. So, you\'ve just got to read the defense and take what they give you.' }] },
  { h: 'Shooting games', src: 'Mark Medina, NBA.com, 13 Jun 2022: "\'He\'s in love with getting better\': How Stephen Curry has maintained peak conditioning"', url: 'https://www.nba.com/news/how-stephen-curry-maintains-peak-conditioning', items: [
    { who: 'Brandon Payne, Stephen Curry\'s trainer', q: 'Every drill is a game. Every drill is competitive. And everything we do is against time and score,' },
    { who: 'The article', q: 'Payne also has organized a game called “Two in a Row,” which entails Curry needing to make at least two consecutive 3-pointers in five spots in at least 90 seconds.' }] },
  { h: 'Handle', src: 'Marc J. Spears, Andscape, 6 Mar 2017: "How Kyrie Irving became the best dribbler in the NBA"', url: 'https://andscape.com/features/kyrie-irving-dribbling-cleveland-cavaliers/', items: [
    { who: 'The article, on Kyrie Irving and coach Phil Handy', q: 'Handy has Irving work on his hand speed in the dribble and the combinations that go with it. They practice on two- and three-low dribble combinations with a quick pickup for a jumper.' },
    { who: 'The article', q: 'The key ingredient to Irving’s handles is a very low dribble. But it takes work.' }] }
];

function skillSt() {
  if (!S.skills) S.skills = {};
  const k = S.skills; k.log = k.log || []; k.lvl = k.lvl || {}; k.rate = k.rate || {}; k.shots = k.shots || {};
  return k;
}
const skillLog = () => skillSt().log;
const skillMax = id => (EX.byId[id].harder || []).length;            // highest level index (0 = basic drill)
const skillLvl = id => Math.max(0, Math.min(skillSt().lvl[id] || 0, skillMax(id)));
const lvlText = (ex, i) => { if (i === 0) return 'The basic drill, as described below.'; const l = ex.harder[i - 1]; return typeof l === 'string' ? l : l.t; };
const lvlPro = (ex, i) => { const l = i > 0 ? ex.harder[i - 1] : null; return l && typeof l !== 'string' ? l.pro : ''; };
const skillRatedToday = id => (skillSt().rate[id] || []).find(r => r.d === today());

function vSkills() {
  const log = skillLog(), t = today(), doneToday = log.includes(t), mon = mondayOf(t);
  const wk = log.filter(d => d >= mon && d <= addDays(mon, 6)).length;
  let h = `<div class="card hero"><div class="eyebrow acc">Court session · about 30 min</div><h2>Skill work</h2>
    <p class="small muted">Built around your game. There is no set day: do it whenever you get court time.</p>
    <button class="btn ${doneToday ? '' : 'primary'} block" data-act="skillDone">${doneToday ? 'Logged today · tap to undo' : 'Log today\'s session'}</button>
    <div class="small muted" style="margin-top:10px;text-align:center" id="skillCount">${log.length ? `${wk} this week · ${log.length} in total · last ${fmtD(log[log.length - 1])}` : 'No sessions logged yet'}</div></div>`;
  SKILL_BLOCKS.forEach(b => {
    h += secTitle(b.name, `<span class="small muted">${b.min} min</span>`) + `<p class="small muted" style="margin:-4px 2px 10px">${b.why}</p>`;
    h += `<div class="list">${b.drills.map(id => {
      const ex = EX.byId[id], lv = skillLvl(id), rt = skillRatedToday(id);
      return `<div class="li tap ${rt ? 'isdone' : ''}" data-act="exOpen" data-ex="${id}"><div class="thumb">${thumb(ex)}</div><div class="grow"><div class="t">${ex.name}</div><div class="s"><span class="acc" style="font-weight:650">Level ${lv + 1} of ${skillMax(id) + 1}</span> · ${ex.dose}${ex.shots && shotLast(id) ? ` · <b>last ${shotLast(id).m}/${shotLast(id).n}</b>` : ''}</div></div><span class="chev">${IC.chev}</span></div>`;
    }).join('')}</div>`;
  });
  h += secTitle('Is it showing up?') + usedCard();
  h += secTitle('Good to know');
  h += `<div class="card"><ul class="bul small" style="margin-top:0"><li><b>Getting harder over time:</b> open a drill and rate it after you do it. Two <b>Clean</b> sessions in a row move that drill up a level. Two Sloppy sessions step it back.</li><li><b>Shooting numbers:</b> the shooting drills have a spot for made and taken. It is optional, and it draws your trend.</li><li><b>Short on time?</b> Do the first drill in each block (about 12 minutes).</li><li><b>Monday</b> is the day before your game: dribbling and set shooting only, no drives, layups or floaters.</li><li><b>Thursday and Saturday:</b> do your vertical workout first, while your legs are fresh.</li><li><b>Right elbow:</b> keep discomfort below 4/10. If dribbling or shooting brings symptoms on, cut the right-hand reps and keep the left-hand work. Ask your physiotherapist how much shooting is right for you.</li></ul>
    <button class="btn block" data-act="skillSources">Drills the pros use (with sources)</button></div>`;
  return h;
}

/* --- inside the drill sheet --- */
function skillHead(ex) {
  const lv = skillLvl(ex.id), max = skillMax(ex.id), pro = lvlPro(ex, lv);
  return `<div class="card flat tight" style="margin-top:10px"><div class="row between"><div class="muted small">Your level</div><span class="chip acc" id="skillLvlChip">Level ${lv + 1} of ${max + 1}</span></div>
    <b style="display:block;margin-top:4px">${lvlText(ex, lv)}</b>${pro ? `<span class="small" style="color:var(--acc2)">${pro}</span>` : ''}
    <div class="muted small" style="margin-top:8px">Amount: ${ex.dose}</div></div>`;
}
function skillRateHTML(ex) {
  const lv = skillLvl(ex.id), max = skillMax(ex.id), rt = skillRatedToday(ex.id), cur = rt ? rt.v : null;
  return `<label class="f">How did it go today?</label><div class="toggle" style="flex-wrap:nowrap">${SKILL_RATES.map(([v, l]) => `<button type="button" style="flex:1" class="${cur === v ? 'on' : ''}" data-act="skillRate" data-ex="${ex.id}" data-v="${v}">${l}</button>`).join('')}</div>
    <p class="small muted" style="margin:8px 0 0">Two Clean sessions in a row move you up a level.</p>
    <div class="row" style="margin-top:8px">${lv < max ? `<button class="btn sm grow" data-act="skillMove" data-ex="${ex.id}" data-d="1">Move up now</button>` : ''}${lv > 0 ? `<button class="btn sm ghost grow" data-act="skillMove" data-ex="${ex.id}" data-d="-1">Step back</button>` : ''}</div>`;
}
function skillLevelsHTML(ex) {
  const lv = skillLvl(ex.id);
  return `<h4 style="margin-top:12px">All levels</h4><ol class="lvls">${[0, ...ex.harder.map((_, i) => i + 1)].map(i => `<li class="${i === lv ? 'cur' : i < lv ? 'past' : 'next'}"><span class="n">${i < lv ? '✓' : i + 1}</span><span>${i === 0 ? 'The basic drill above.' : lvlText(ex, i)}${lvlPro(ex, i) ? `<span class="pro">${lvlPro(ex, i)}</span>` : ''}</span></li>`).join('')}</ol>`;
}

ACT.skillDone = () => {
  const log = skillLog(), t = today(), i = log.indexOf(t);
  if (i >= 0) log.splice(i, 1); else { log.push(t); log.sort(); }
  commit(); toast(i >= 0 ? 'Skill session removed' : 'Skill session logged');
};
ACT.skillRate = el => {
  const k = skillSt(), id = el.dataset.ex, v = el.dataset.v, t = today(), lv = skillLvl(id);
  const had = (k.rate[id] || []).find(r => r.d === t);
  let arr = (k.rate[id] || []).filter(r => r.d !== t);
  if (had && had.v === v) { k.rate[id] = arr; commit(); return; }       // tap again = clear today's rating
  arr.push({ d: t, v, lvl: lv }); arr.sort((a, b) => (a.d < b.d ? -1 : 1));
  k.rate[id] = arr = arr.slice(-30);
  if (!k.log.includes(t)) { k.log.push(t); k.log.sort(); }
  const last2 = arr.filter(r => r.lvl === lv).slice(-2);
  let msg = '';
  if (last2.length === 2 && last2.every(r => r.v === 'clean') && lv < skillMax(id)) { k.lvl[id] = lv + 1; msg = `Level up: ${EX.byId[id].name} is now level ${lv + 2}`; }
  else if (last2.length === 2 && last2.every(r => r.v === 'sloppy') && lv > 0) { k.lvl[id] = lv - 1; msg = `Stepped back to level ${lv} to clean it up`; }
  commit(); if (msg) toast(msg);
};
ACT.skillMove = el => {
  const k = skillSt(), id = el.dataset.ex, to = Math.max(0, Math.min(skillMax(id), skillLvl(id) + Number(el.dataset.d)));
  k.lvl[id] = to; commit(); toast(`${EX.byId[id].name}: level ${to + 1}`);
};
ACT.skillSources = () => openSheet('Drills the pros use', () => `<p class="small muted" style="margin-top:0">These quotes are copied word-for-word from articles I opened and read. The matching drills are marked in blue inside each drill. Every other drill here is a standard coaching drill and is not tied to a named player.</p>` +
  PRO_SOURCES.map(sec => `<h4 style="margin-top:14px">${sec.h}</h4>` + sec.items.map(r => `<div class="card tight" style="margin:8px 0"><div style="font-style:italic">“${esc(r.q)}”</div><div class="small muted" style="margin-top:6px">${esc(r.who)}</div></div>`).join('') + `<div class="small muted">${esc(sec.src)}</div><a class="small" href="${sec.url}" target="_blank" rel="noopener">Open the article</a>`).join('') +
  `<p class="small faint" style="margin-top:14px">These players train full-time with professional staff. The amounts in HoopLab are scaled down for you, and your elbow and recovery rules still come first.</p>`);
