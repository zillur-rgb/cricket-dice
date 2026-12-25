/* Cricket Dice UI (2/7): The live match: play screen, the field, scorecard, bowler picker, innings break and result.
   The js/*.js files are plain scripts loaded in order by index.html and share one scope:
   a name declared at the top of one file can be used in the files after it. */
'use strict';
// ======================= PLAY SCREEN =======================
// In Länderliga/Städtepokal matches both captains' plans are decided automatically
const autoPlans = () => !!state.ctx;
// a ball is bowled by tapping its picture: the hints for that, in the other languages (the rest are in i18n.js)
if (typeof I18N !== 'undefined') {
  Object.assign(I18N.de.w, {
    'The captains have set their plans. Tap the bar to bowl.': 'Die Kapitäne haben ihre Pläne gemacht. Tippe auf den Balken, um zu bowlen.',
    'Set both captains\' plans, then tap the bar to bowl.': 'Lege die Pläne beider Kapitäne fest und tippe dann auf den Balken.',
    'Tap to bowl': 'Tippen zum Bowlen',
  });
  Object.assign(I18N.bn.w, {
    'The captains have set their plans. Tap the bar to bowl.': 'অধিনায়কেরা পরিকল্পনা ঠিক করেছেন। বল করতে বারে ট্যাপ করুন।',
    'Set both captains\' plans, then tap the bar to bowl.': 'দুই অধিনায়কের পরিকল্পনা ঠিক করে বারে ট্যাপ করুন।',
    'Tap to bowl': 'বল করতে ট্যাপ করুন',
  });
}
function decidePlans() {
  if (!autoPlans()) return;
  const m = state.match, i = inn();
  if (!i || i.done) return;
  const key = `${m.currentInnings}-${i.log.length}`;
  if (state.autoKey === key) return;
  state.autoKey = key;
  state.bat = E.cpuBatMode(m);
  state.bowl = E.cpuBowlPlan(m);
}

function renderPlay() {
  const m = state.match;
  decidePlans();
  // TV view: the picture and the scorecard on the left, the batters, bowlers and bowling figures on the right
  // (no scoreboard card: the picture shows it). The Auto over / Sim innings card only if switched on in Settings.
  if (viewMode() === 'tv') {
    app.innerHTML = `${tvBarHTML()}<section class="match tvl">
    <div class="col col-top">
      <div class="o-2 panel delivery" id="delivery" style="cursor:pointer">${deliveryInner(false)}</div>
      ${autoPlans() ? '' : `<div class="o-4">${plansHTML()}</div>`}
    </div>
    <div class="col col-main">
      <div class="o-live">${mobileLiveHTML(true)}</div>
      <div class="o-7 panel">
        <h2 class="card-head">Scorecard</h2>
        ${m.innings.map((_, k) => scorecardHTML(k)).reverse().join('')}
      </div>
    </div>
    <div class="col col-side">
      ${SETTINGS.simButtons ? `<div class="o-3">${actionsHTML()}</div>` : ''}
      <div class="o-5">${playersHTML(true)}</div>
      <div class="o-6">${bowlingFiguresHTML(window.innerWidth > 860)}</div>
    </div>
  </section>`;
  } else app.innerHTML = `<section class="match">
    <div class="col col-main">
      ${viewMode() === 'tv' ? '' : `<div class="o-1">${scoreboardHTML()}</div>`}
      <div class="o-live">${mobileLiveHTML()}</div>
      <div class="o-2 panel delivery" id="delivery" style="cursor:pointer">${deliveryInner(false)}</div>
      ${autoPlans() ? '' : `<div class="o-4">${plansHTML()}</div>`}
      <div class="o-5">${playersHTML()}</div>
      <div class="o-6">${bowlingFiguresHTML()}</div>
    </div>
    <div class="col col-side">
      <div class="o-3 sticky-actions">${actionsHTML()}</div>
      <div class="o-7 panel">
        <h2 class="card-head">Scorecard</h2>
        ${m.innings.map((_, k) => scorecardHTML(k)).reverse().join('')}
      </div>
    </div>
  </section>`;

  app.querySelectorAll('[data-bat]').forEach(b => b.onclick = () => { state.bat = b.dataset.bat; state.preview = true; renderPlay(); });
  app.querySelectorAll('[data-bowl]').forEach(b => b.onclick = () => { state.bowl = b.dataset.bowl; state.preview = true; renderPlay(); });
  // a tap on the ball's picture (needle, dice or field) bowls the next ball; during a ball it skips the animation
  const dl = document.getElementById('delivery');
  if (dl) dl.onclick = e => {
    // the menu button on the score strip opens the menu instead of bowling
    if (e && e.target && e.target.closest && e.target.closest('.tv-menu')) { e.stopPropagation(); if (window.openTvDrawer) window.openTvDrawer(); return; }
    if (state.busy || inn().done) return;
    if (E.needsBowler(state.match)) { openBowlerPicker(); return; }
    playBall();
  };
  // the Auto over / Sim innings buttons exist twice: side column (desktop) and quick panel (phone)
  app.querySelectorAll('[data-act=auto-over]').forEach(b => b.onclick = () => autoPlay(false));
  // Simulating ends the innings (often the match), so ask first: easy to tap by mistake
  app.querySelectorAll('[data-act=auto-inn]').forEach(b => b.onclick = () => {
    const m = state.match, i = inn(), bt = team(i.bat);
    const chase = i.target !== null && !i.superOver ? ' This is the chase, so the match will end.' : i.superOver ? ' This finishes the Super Over innings.' : '';
    confirmBox({
      title: 'Simulate the rest of the innings?',
      text: `The computer plays every remaining ball of ${bt.name}'s innings (${E.oversStr(i.balls)} of ${i.superOver ? 1 : m.overs} overs bowled).${chase} This can't be undone.`,
      ok: 'Sim innings',
      onOk: () => autoPlay(true),
    });
  });
  bindTvBar();
  app.querySelectorAll('.js-quick').forEach(q => q.onchange = () => { state.quick = q.checked; SETTINGS.quick = q.checked; saveSettings(); app.querySelectorAll('.js-quick').forEach(x => { x.checked = q.checked; }); });
  bindPlayerLinks(app);
  const i = inn();
  if (i.bowler === null && !i.done) setButtonsDisabled(true);
}

// 🔥 / ❄️ for players in form or out of form (from their last 5 matches)
function formIcon(f) {
  if (!f) return '';
  const hi = Math.max(f.bat, f.bowl), lo = Math.min(f.bat, f.bowl);
  if (hi >= 2 && hi >= -lo) return `<span class="form-ic" title="In form: batting ${f.bat >= 0 ? '+' : ''}${f.bat}, bowling ${f.bowl >= 0 ? '+' : ''}${f.bowl}">🔥</span>`;
  if (lo <= -2) return `<span class="form-ic" title="Out of form: batting ${f.bat >= 0 ? '+' : ''}${f.bat}, bowling ${f.bowl >= 0 ? '+' : ''}${f.bowl}">❄️</span>`;
  return '';
}
const formIconOf = pid => formIcon(C.formOf(state.db, pid));

// A player's name that opens their player card (only for players from the 120-player pool)
function pLink(p, extra) {
  const label = esc(p.name) + (extra || '') + formIcon(p.form);
  return p.pid && pmap()[p.pid] ? `<button class="plink" data-player="${p.pid}">${label}</button>` : label;
}

// Phone layout: Auto over / Sim innings on the left, batters and current bowler on the right
// (a ball is bowled by tapping its picture above)
// TV view on a phone: the header and the tabs give way to a slim bar; ☰ opens the menu from the left
function tvBarHTML() {
  const comp = state.ctx && state.db ? state.db.competitions.find(c => c.id === state.ctx.compId) : null;
  const f = comp ? comp.fixtures.find(x => x.id === state.ctx.fixtureId) : null;
  const m = state.match;
  const pill = comp && f && typeof compPill === 'function' ? compPill(comp, f) : '';
  const tm = k => esc(m.teams[k].name);
  const icon = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="${d}"/></svg>`;
  const items = [...document.querySelectorAll('.mainnav [data-nav]')].map(b => `<button class="${b.classList.contains('active') ? 'on' : ''}" data-drawer-nav="${b.dataset.nav}">${esc(b.textContent)}</button>`).join('');
  const prof = document.getElementById('btn-profile');
  return `<div class="tvbar"><button class="tvbar-btn" id="tvbar-open" aria-label="Menu">${icon('M4 7h16M4 12h16M4 17h16')}</button>
    <div class="tvbar-title">${pill}<b>${tm(0)}</b> vs <b>${tm(1)}</b></div></div>
  <div class="tvdrawer-scrim" id="tvdrawer-scrim" hidden></div>
  <nav class="tvdrawer" id="tvdrawer" hidden>
    <div class="tvdrawer-head"><span>Cricket Dice</span><button class="tvbar-btn" id="tvdrawer-close" aria-label="Close menu">${icon('M6 6l12 12M18 6L6 18')}</button></div>
    ${items}<div class="tvdrawer-sep"></div><button data-drawer-click="btn-rules">How it works</button>
    ${prof && !prof.hidden ? `<button data-drawer-click="btn-profile">${esc(prof.textContent)}</button>` : ''}
  </nav>`;
}
function bindTvBar() {
  const d = document.getElementById('tvdrawer'), sc = document.getElementById('tvdrawer-scrim'), op = document.getElementById('tvbar-open');
  if (!d || !op) return;
  const show = on => { d.hidden = !on; sc.hidden = !on; };
  op.onclick = () => show(true);
  window.openTvDrawer = () => show(true);
  sc.onclick = () => show(false);
  document.getElementById('tvdrawer-close').onclick = () => show(false);
  d.querySelectorAll('[data-drawer-nav]').forEach(b => b.onclick = () => { show(false); const t = document.querySelector(`.mainnav [data-nav="${b.dataset.drawerNav}"]`); if (t) t.click(); });
  d.querySelectorAll('[data-drawer-click]').forEach(b => b.onclick = () => { show(false); const t = document.getElementById(b.dataset.drawerClick); if (t) t.click(); });
}

function mobileLiveHTML(tv = viewMode() === 'tv') {
  const m = state.match, i = inn();
  const bt = team(i.bat), bw = team(i.bowl);
  const bat = idx => {
    const b = i.batters[idx];
    const lim = m.maxBallsPerBatter && !b.returned && !i.superOver ? `/${m.maxBallsPerBatter}` : '';
    return `<div class="ml-row ${idx === i.striker ? 'on-strike' : ''}"><span class="pname">${pLink(bt.players[idx], idx === i.striker ? ' *' : '')}</span><span class="num">${b.runs} (${b.balls}${lim})</span></div>${b.fours || b.sixes ? `<div class="ml-sub">${b.fours}×4 · ${b.sixes}×6</div>` : ''}`;
  };
  const bIdx = i.bowler !== null ? i.bowler : i.lastOverBowler;
  let bowler = '<div class="ml-row muted">Choose a bowler</div>';
  if (bIdx !== null && i.bowlers[bIdx]) {
    const s = i.bowlers[bIdx];
    bowler = `<div class="ml-row"><span class="pname">${pLink(bw.players[bIdx])}</span><span class="num">${oversFig(s.balls)}-${s.maidens || 0}-${s.runs}-${s.wkts}</span></div>`;
  }
  const tokens = (i.overLog[i.overLog.length - 1] || []).map(t => {
    const cls = t === '4' ? 't4' : t === '6' ? 't6' : t === 'W' ? 'tW' : (t.startsWith('wd') || t.startsWith('nb')) ? 'tx' : '';
    return `<span class="tok sm ${cls}">${esc(t)}</span>`;
  }).join('');
  if (tv) {
    // a narrow card: the name on its own line, the score under it, so nothing is cut off
    const batTv = idx => {
      const b = i.batters[idx];
      const lim = m.maxBallsPerBatter && !b.returned && !i.superOver ? `/${m.maxBallsPerBatter}` : '';
      return `<div class="tvc-bat${idx === i.striker ? ' on-strike' : ''}"><div class="tvc-bname">${pLink(bt.players[idx], idx === i.striker ? ' *' : '')}</div>
        <div class="tvc-bscore"><b>${b.runs}</b> (${b.balls}${lim})${b.fours || b.sixes ? ` <span class="tvc-b46">${b.fours}×4 ${b.sixes}×6</span>` : ''}</div></div>`;
    };
    // TV view on a phone: two cards under the picture, the batters and the bowler
    let bcard = '<div class="ml-row muted">Choose a bowler</div>';
    if (bIdx !== null) {
      const s = i.bowlers[bIdx] || { balls: 0, maidens: 0, runs: 0, wkts: 0 };
      const over = Math.floor(i.balls / 6), ordN = m.bowlOrder && m.bowlOrder[i.bowl], ordL = m.bowlOrderLow && m.bowlOrderLow[i.bowl];
      const ord = i.lowOrder && ordL ? ordL : ordN;
      const unsure = ordL && i.target && i.lowOrder == null && over + 1 >= 3;
      const nx = !i.superOver && ord && over + 1 < m.overs && !unsure ? ord[over + 1] : null;
      const lastB = i.lastOverBowler !== null && i.lastOverBowler !== bIdx && i.bowlers[i.lastOverBowler] ? i.bowlers[i.lastOverBowler] : null;
      const sur = pl => esc(pl.name.split(' ').slice(-1)[0]);
      bcard = `<div class="tvc-name">${pLink(bw.players[bIdx])}</div><div class="tvc-fig">${oversFig(s.balls)}-${s.maidens || 0}-${s.runs}-${s.wkts}</div>
        <div class="tvc-sub">Econ ${s.balls ? (s.runs * 6 / s.balls).toFixed(1) : '–'}${nx !== null ? ` · next: ${sur(bw.players[nx])}` : ''}</div>
        ${lastB ? `<div class="tvc-sub">Last over: ${sur(bw.players[i.lastOverBowler])} ${oversFig(lastB.balls)}-${lastB.maidens || 0}-${lastB.runs}-${lastB.wkts}</div>` : ''}`;
    }
    return `<div class="tvcards">
      <div class="panel tvc"><div class="ml-label">At the crease</div>
        ${i.done ? '' : batTv(i.striker) + (i.nonStriker !== null ? batTv(i.nonStriker) : '<div class="ml-row"><span class="lastman">Last man · bats alone</span></div>')}
        ${i.partnership ? `<div class="tvc-sub">P'ship ${i.partnership.runs} (${i.partnership.balls})</div>` : ''}</div>
      <div class="panel tvc"><div class="ml-label">Bowling</div>${bcard}</div>
    </div>${SETTINGS.simButtons ? `<div class="ml-small tvc-sim"><button class="secondary" data-act="auto-over">Auto over</button><button class="secondary" data-act="auto-inn">Sim inns</button></div>` : ''}`;
  }
  return `<div class="panel controls mlive">
    <div class="ml-left">
      <div class="ml-small"><button class="secondary" data-act="auto-over">Auto over</button><button class="secondary" data-act="auto-inn">Sim inns</button></div>
    </div>
    <div class="ml-right">
      <div class="ml-label">At the crease</div>
      ${i.done ? '' : bat(i.striker) + (i.nonStriker !== null ? bat(i.nonStriker) : '<div class="ml-row"><span class="lastman">Last man · bats alone</span></div>')}
      <div class="ml-label">Bowling</div>
      ${bowler}
      <div class="this-over sm">${tokens || '<span class="muted" style="font-size:12px">New over</span>'}</div>
    </div>
  </div>`;
}

// ---------- Over summary ----------
function makeOverSummary(ev) {
  const m = state.match, i = inn();
  const evs = i.log.filter(e => e.over === ev.over);
  const runs = evs.reduce((x, e) => x + (e.runs || 0), 0), wk = evs.filter(e => e.type === 'wicket').length;
  const bIdx = i.lastOverBowler !== null && i.lastOverBowler !== undefined ? i.lastOverBowler : i.bowler;
  const bs = bIdx !== null && bIdx !== undefined ? i.bowlers[bIdx] : null;
  state.overSum = {
    over: ev.over + 1, runs, wk, tokens: (i.overLog[i.overLog.length - 1] || []).slice(),
    balls: evs.map(e => ({ ball: `${e.over}.${e.ball}`, tok: tokenFor(e), wicket: e.type === 'wicket' ? `${e.batter}: ${e.how}` : '' })),
    bowlerIdx: bIdx,
    bowler: bs ? `${team(i.bowl).players[bIdx].name} ${oversFig(bs.balls)}-${bs.maidens || 0}-${bs.runs}-${bs.wkts}` : '',
    score: `${team(i.bat).short || team(i.bat).name} ${i.runs}/${i.wkts}`,
    need: i.target !== null ? `need ${i.target - i.runs} from ${(i.superOver ? 6 : m.overs * 6) - i.balls}` : '',
    maiden: !!ev.maiden,
    bat: i.bat,
  };
}
function overSummaryHTML() {
  const S = state.overSum;
  if (!S) return '';
  const toks = S.tokens.map(t => { const cls = t === '4' ? 't4' : t === '6' ? 't6' : t === 'W' ? 'tW' : (t.startsWith('wd') || t.startsWith('nb')) ? 'tx' : ''; return `<span class="tok sm ${cls}">${esc(t)}</span>`; }).join('');
  return `<div class="over-sum">
    <div class="os-head"><b>End of over ${S.over}</b><span>${S.runs} run${S.runs === 1 ? '' : 's'}${S.wk ? ` · ${S.wk} wicket${S.wk === 1 ? '' : 's'}` : ''}${S.maiden ? ' · maiden!' : ''}</span></div>
    <div class="this-over sm">${toks}</div>
    <div class="os-line">${esc(S.score)}${S.need ? ` · ${esc(S.need)}` : ''}</div>
    ${S.bowler ? `<div class="os-line muted">${esc(S.bowler)}</div>` : ''}
  </div>`;
}

function scoreboardHTML() {
  const m = state.match, i = inn(), t = team(i.bat), bt = team(i.bowl);
  const phase = E.phaseOf(m, i);
  const crr = E.runRate(i.runs, i.balls);
  let sub = `<span>CRR <b>${crr.toFixed(2)}</b></span>`;
  let target = '';
  if (i.target !== null) {
    const need = i.target - i.runs, left = (i.superOver ? 6 : m.overs * 6) - i.balls;
    const rrr = left ? need * 6 / left : 0;
    sub += `<span>RRR <b>${rrr.toFixed(2)}</b></span><span>Target <b>${i.target}</b></span>`;
    target = `<div class="sb-target">${esc(t.name)} need <b>${need}</b> run${need === 1 ? '' : 's'} from <b>${left}</b> ball${left === 1 ? '' : 's'}</div>`;
  } else {
    const proj = Math.round(i.runs + crr * (m.overs * 6 - i.balls) / 6);
    sub += `<span>Projected <b>${i.balls ? proj : '–'}</b></span>`;
  }
  sub += `<span>Partnership <b>${i.partnership.runs} (${i.partnership.balls})</b></span>`;
  return `<div class="scoreboard">
    <div class="sb-top">
      <div class="sb-team">${teamDot(t)}${esc(t.name)}</div>
      <div class="badges">
        ${i.freeHit ? '<span class="badge fh">Free hit</span>' : ''}
        <span class="badge ${i.superOver ? 'so' : ''}">${i.superOver ? `${i.superOver > 1 ? i.superOver + '. ' : ''}Super Over` : phase === 'powerplay' ? 'Powerplay' : phase === 'death' ? 'Death overs' : 'Middle overs'}</span>
      </div>
    </div>
    <div class="sb-main">
      <div class="sb-score">${i.runs}/${i.wkts}</div>
      <div class="sb-overs">${E.oversStr(i.balls)} / ${m.overs} ov</div>
    </div>
    <div class="sb-sub">${sub}</div>
    <div class="sb-vs">${state.ctx ? derbyTag(m.teams[0].id, m.teams[1].id) : ''}vs ${esc(bt.name)}${i.superOver ? ` · scores were level on ${m.innings[0].runs}` : m.innings.length === 2 ? ` · 1st innings ${m.innings[0].runs}/${m.innings[0].wkts}` : ''}</div>
    ${target}
  </div>`;
}

function barHTML(probs, pos, hitKey, animate, fresh) {
  const segs = OUT_ORDER.map(k => {
    const w = probs[k] * 100;
    const label = w >= 7 ? `<span>${OUT_LABEL[k]}<small>${pct(probs[k])}</small></span>` : w >= 3.2 ? `<span>${k === 'W' ? 'W' : k}</span>` : '';
    return `<div class="seg seg-${k} ${k === hitKey ? 'hit' : ''}" style="flex:0 0 ${w}%" title="${OUT_LABEL[k]}: ${pct(probs[k])}">${label}</div>`;
  }).join('');
  const showNeedle = pos !== null && pos !== undefined;
  const burst = fresh && hitKey === '6' ? `<div class="burst">${Array.from({ length: 18 }, (_, i) => { const a = Math.PI * 2 * i / 18, r = 60 + (i % 3) * 25;
    return `<i style="left:${pos}%;--dx:${(Math.cos(a) * r).toFixed(0)}px;--dy:${(Math.sin(a) * r * 0.6 - 20).toFixed(0)}px"></i>`; }).join('')}</div>` : '';
  return `<div class="bar-wrap ${fresh && hitKey === 'W' ? 'shake' : ''}" title="${animate ? 'Tap to skip' : 'Tap to bowl'}"><div class="bar ${hitKey && !animate ? 'dim' : ''} ${fresh ? 'fresh' : ''}">${segs}</div>
    <div class="needle ${showNeedle && !animate ? 'show' : ''}" style="left:${showNeedle && !animate ? pos : 0}%"></div>${burst}</div>`;
}

function deliveryInner(animating) {
  const m = state.match, i = inn();
  let probs, caption, pos = null, hit = null, flash = '';

  if (!state.preview && state.last) {
    const L = state.last, ev = L.ev;
    probs = ev.probs; pos = L.pos;
    hit = animating ? null : ev.outcome;
    caption = `<span>${esc(ev.bowler)} to ${esc(ev.batter)} · ${ev.over}.${ev.ball}</span><span>Ball: <b>${PLAN_NAME[L.bowlPlan]}</b> · Shot: <b>${MODE_NAME[L.batMode]}</b>${ev.freeHit ? ' · Free hit' : ''}</span>`;
    if (!animating) flash = flashHTML(ev, state.fresh);
    else flash = `<div class="flash"><div class="small">${ev.outcome === undefined ? '' : '&nbsp;'}</div></div>`;
  } else if (i.bowler !== null) {
    probs = E.ballProbabilities(m, state.bat, state.bowl).legal;
    caption = `<span>Odds for this ball: <b>${PLAN_NAME[state.bowl]}</b> vs <b>${MODE_NAME[state.bat]}</b></span><span>${esc(team(i.bowl).players[i.bowler].name)} to ${esc(team(i.bat).players[i.striker].name)}</span>`;
    flash = `<div class="flash"><div class="small">${autoPlans() ? 'The captains have set their plans. Tap the bar to bowl.' : 'Set both captains\' plans, then tap the bar to bowl.'}</div></div>`;
  } else if (state.last) {
    probs = state.last.ev.probs; pos = state.last.pos; hit = state.last.ev.outcome;
    caption = `<span>End of over</span><span></span>`;
    flash = state.overSum ? overSummaryHTML() : flashHTML(state.last.ev, state.fresh);
  } else {
    if (viewMode() !== 'needle') return viewHTML(null, false);
    return `<div class="flash"><div class="small">Choose a bowler to start the over.</div></div>`;
  }
  // the dice and the field are only the picture: no captions or messages under them
  if (viewMode() !== 'needle') return viewHTML(state.preview ? null : state.last, animating);
  return `${barHTML(probs, pos, hit, animating, state.fresh)}<div class="bar-caption">${caption}</div>${flash}`;
}

// ---------- The needle ----------
// Calm balls (dot, 1, 2, 3) glide in and settle. Big balls (4, 6, out) slow down near a border and creep
// over it, and about half the time first slip into the next segment and drift back. A tap on the bar skips.
const NEEDLE_BIG = { 4: true, 6: true, W: true };
function needlePlan(probs, k, x) {
  let acc = 0;
  const cuts = OUT_ORDER.map(o => { const c = { k: o, from: acc * 100, to: (acc + probs[o]) * 100 }; acc += probs[o]; return c; });
  const i = cuts.findIndex(c => c.k === k), c = cuts[i];
  const easeOut = t => 1 - Math.pow(1 - t, 3), easeIn = t => t * t, lin = t => t, inOut = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  if (!NEEDLE_BIG[k] || !c) return { cuts, legs: [[Math.min(99.5, x + 1 + Math.random()), 360 + Math.random() * 60, easeOut], [x, 90, inOut]] };
  const right = cuts[i + 1];
  if (right && right.to - right.from > 0.5 && Math.random() < 0.55) {     // teases the next segment, then drifts back
    const into = Math.min(right.to - 0.5, c.to + Math.min(2.6, (right.to - right.from) * 0.5));
    return { cuts, legs: [[Math.max(0, c.to - 6), 330, easeOut], [into, 240, lin], [into, 70, lin], [x, 200, inOut]] };
  }
  return { cuts, legs: [[Math.max(0, c.from - 4.5), 340, easeOut], [c.from + 0.4, 300, easeIn], [x, 160, easeOut]] };   // creeps over its own left border
}
function animateNeedle(box, ev, pos) {
  const needle = box.querySelector('.needle'), segs = [...box.querySelectorAll('.seg')];
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!needle || pos === null || ev.outcome === undefined) return new Promise(r => setTimeout(r, 350));
  if (reduce) return new Promise(r => setTimeout(r, 200));
  const { cuts, legs } = needlePlan(ev.probs, ev.outcome, pos);
  const wrap = box.querySelector('.bar-wrap');
  if (wrap) wrap.onclick = () => { state.skipAnim = true; };
  needle.classList.add('show');
  return new Promise(done => {
    let li = 0, from = 0, t0 = performance.now();
    const step = now => {
      if (!needle.isConnected) return done();
      if (state.skipAnim) { needle.style.left = pos + '%'; return done(); }
      const [to, ms, ease] = legs[li], t = Math.min(1, (now - t0) / ms), v = from + (to - from) * ease(t);
      needle.style.left = v + '%';
      segs.forEach((sg, j) => { const on = !!cuts[j] && v >= cuts[j].from && v < cuts[j].to; if (on && !sg.classList.contains('lit')) sfx(520 + j * 60, 0.035, 0.07); sg.classList.toggle('lit', on); });
      if (t >= 1) { from = to; li++; t0 = now; if (li >= legs.length) return done(); }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

function flashHTML(ev, fresh) {
  let big, cls = '';
  if (ev.type === 'wide') { big = 'Wide'; cls = 'fx'; }
  else if (ev.type === 'noball') { big = 'No-ball'; cls = 'fx'; }
  else if (ev.type === 'wicket') { big = `Out! ${ev.how}`; cls = 'fW'; }
  else if (ev.runs === 4) { big = 'Four!'; cls = 'f4'; }
  else if (ev.runs === 6) { big = 'Six!'; cls = 'f6'; }
  else if (ev.runs === 0) big = 'Dot ball';
  else big = `${ev.runs} run${ev.runs > 1 ? 's' : ''}`;
  const extra = ev.maiden ? ' Maiden over!' : '';
  return `<div class="flash ${fresh ? (cls === 'f4' || cls === 'f6' || cls === 'fW' ? 'stamp' : 'pop') : ''}"><div class="big ${cls}">${esc(big)}</div><div class="small">${esc(ev.text + extra)}</div></div>`;
}

function plansHTML() {
  const m = state.match, i = inn();
  const canPreview = i.bowler !== null;
  const bowlT = team(i.bowl), batT = team(i.bat);
  const row = (opts, attr, current, oddsFn) => opts.map(o => {
    let sub = o.hint;
    if (canPreview) {
      const r = oddsFn(o.key);
      sub = `Out ${pct(r.legal.W)} · 4/6 ${pct(r.legal['4'] + r.legal['6'])}`;
    }
    return `<button data-${attr}="${o.key}" class="${current === o.key ? 'selected' : ''}">
      <span class="ttl">${o.title}</span><span class="sub">${sub}</span><kbd>${o.k}</kbd></button>`;
  }).join('');
  return `<div class="panel controls">
    <div class="side-label">${teamDot(bowlT)}${esc(bowlT.name)} <span class="muted">· bowling plan</span></div>
    <div class="intent">${row(BOWL_OPTS, 'bowl', state.bowl, k => E.ballProbabilities(m, state.bat, k))}</div>
    <div class="side-label">${teamDot(batT)}${esc(batT.name)} <span class="muted">· batting shot</span></div>
    <div class="intent">${row(BAT_OPTS, 'bat', state.bat, k => E.ballProbabilities(m, k, state.bowl))}</div>
  </div>`;
}

// Desktop side column: a ball is bowled by clicking its picture (or Space / Enter)
function actionsHTML() {
  return `<div class="panel controls actions">
    <div class="action-row two">
      <button class="secondary" id="btn-auto-over" data-act="auto-over" title="The computer plays the rest of this over">Auto over</button>
      <button class="secondary" id="btn-auto-inn" data-act="auto-inn" title="Simulate to the end of the innings">Sim innings</button>
    </div>
    <label class="toggle"><input type="checkbox" id="quick" class="js-quick" ${state.quick ? 'checked' : ''}> Quick mode (skip the animation)</label>
  </div>`;
}

function playersHTML(tv) {
  const i = inn();
  const bt = team(i.bat);
  const bRow = idx => {
    const b = i.batters[idx];
    return `<div class="pl-row ${idx === i.striker ? 'on-strike' : ''}"><span class="pname">${pLink(bt.players[idx])}</span>
      <span class="num">${b.runs} (${b.balls}${state.match.maxBallsPerBatter && !b.returned ? '/' + state.match.maxBallsPerBatter : ''})${b.fours || b.sixes ? ` <span class="muted">${b.fours}×4 ${b.sixes}×6</span>` : ''}</span></div>`;
  };
  const tokens = (i.overLog[i.overLog.length - 1] || []).map(t => {
    const cls = t === '4' ? 't4' : t === '6' ? 't6' : t === 'W' ? 'tW' : (t.startsWith('wd') || t.startsWith('nb')) ? 'tx' : '';
    return `<span class="tok ${cls}">${esc(t)}</span>`;
  }).join('');
  const bw = team(i.bowl);
  const bLine = (idx, label) => {
    const s = i.bowlers[idx] || { balls: 0, maidens: 0, runs: 0, wkts: 0 };
    return `<div class="pl-row"><span class="pname">${pLink(bw.players[idx])} <span class="muted bw-when">${label}</span></span>
      <span class="num">${oversFig(s.balls)}-${s.maidens || 0}-${s.runs}-${s.wkts} <span class="muted">· ${s.balls ? (s.runs * 6 / s.balls).toFixed(1) : '–'}</span></span></div>`;
  };
  const right = tv
    ? `<div><h3>Bowling</h3>${i.bowler !== null ? bLine(i.bowler, 'now') : '<div class="pl-row muted">Choose a bowler</div>'}${i.lastOverBowler !== null && i.lastOverBowler !== i.bowler ? bLine(i.lastOverBowler, 'last over') : ''}</div>`
    : `<div><h3>This over</h3><div class="this-over">${tokens || '<span class="muted" style="font-size:13px">New over</span>'}</div></div>`;
  return `<div class="panel players${tv ? ' tv-players' : ''}">
    <div><h3>At the crease</h3>${i.done ? '' : bRow(i.striker) + (i.nonStriker !== null ? bRow(i.nonStriker) : '<div class="pl-row"><span class="lastman">Last man · bats alone, always on strike</span></div>')}</div>
    ${right}
  </div>`;
}

// Full bowling figures for the fielding side, always visible
function bowlingRows(I, opts) {
  const m = state.match, bw = team(I.bowl);
  const list = bw.players.map((p, idx) => ({ p, idx, s: I.bowlers[idx] }))
    .filter(x => I.superOver ? x.s : ((x.p.type && !x.p.noBowl) || x.s))
    .sort((a, b) => {
      const ao = a.s ? a.s.order : 99, bo = b.s ? b.s.order : 99;
      return ao - bo || b.p.bowl - a.p.bowl;
    });
  return list.map(({ p, idx, s }) => {
    const balls = s ? s.balls : 0;
    const left = Math.max(0, E.capOf(m, p) - Math.floor(balls / 6));
    const isNow = !I.done && I.bowler === idx;
    const rested = !I.done && I.bowler === null && I.lastOverBowler === idx || (!I.done && I.bowler !== null && I.lastOverBowler === idx);
    let status = '';
    if (opts.live) {
      if (isNow) status = '<span class="st now">bowling</span>';
      else if (left === 0 && p.type) status = '<span class="st done">done</span>';
      else if (rested) status = '<span class="st rest">rest</span>';
      else status = `<span class="st">${left} left</span>`;
    }
    const econ = balls ? (s.runs * 6 / balls).toFixed(1) : '–';
    return `<tr class="${isNow ? 'batting' : ''}">
      <td>${pLink(p)} <span class="type-pill ${p.type || ''}">${p.type || 'part'}</span>${opts.live ? `<span class="how">Skill ${p.bowl}${m.secondOverPenalty && !I.superOver && s && s.balls >= 6 && !(m.tiredOnce && s.balls >= 12) && !I.done ? ` → ${Math.max(5, p.bowl - m.secondOverPenalty)}${opts.compact ? '' : ' in 2nd over'}` : ''}</span>` : ''}</td>
      <td>${s ? oversFig(s.balls) : '–'}</td><td>${s ? s.maidens : '–'}</td><td>${s ? s.runs : '–'}</td><td><b>${s ? s.wkts : '–'}</b></td>
      <td>${econ}</td>${opts.compact ? '' : `<td>${s ? s.dots : '–'}</td>`}${opts.live ? `${opts.compact ? '' : `<td>${s ? s.fours + '/' + s.sixes : '–'}</td>`}<td>${status}</td>` : `<td>${s ? s.wides + s.nbs : '–'}</td>`}</tr>`;
  }).join('');
}

function bowlingFiguresHTML(compact) {
  const i = inn(), bw = team(i.bowl);
  return `<div class="panel">
    <div class="inn-title"><h2>${teamDot(bw)} ${esc(bw.name)} bowling</h2><span class="muted" style="font-size:13px">Max ${state.match.maxOversPerBowler} ov each</span></div>
    <div class="table-scroll"><table class="card"><thead><tr><th>Bowler</th><th>O</th><th>M</th><th>R</th><th>W</th><th>Econ</th>${compact ? '' : '<th>Dots</th><th>4s/6s</th>'}<th></th></tr></thead>
    <tbody>${bowlingRows(i, { live: true, compact: !!compact })}</tbody></table></div>
  </div>`;
}

function tokenFor(ev) {
  if (ev.type === 'wide') return ['wd', 'tx'];
  if (ev.type === 'noball') return ['nb', 'tx'];
  if (ev.type === 'wicket') return ['W', 'tW'];
  if (ev.runs === 4) return ['4', 't4'];
  if (ev.runs === 6) return ['6', 't6'];
  return [ev.runs === 0 ? '•' : String(ev.runs), ''];
}

function feedHTML() {
  const m = state.match;
  let out = '';
  for (let k = m.innings.length - 1; k >= 0; k--) {
    const I = m.innings[k];
    const items = I.log.slice().reverse().slice(0, 150).map(ev => {
      const [t, c] = tokenFor(ev);
      return `<div class="feed-item"><span class="ov">${ev.over}.${ev.ball}</span><span class="tok ${c}">${t}</span>
        <div><div class="who">${esc(ev.bowler)} to ${esc(ev.batter)} · ${PLAN_NAME[ev.bowlPlan]} vs ${MODE_NAME[ev.batMode]}</div>${esc(ev.text)}${ev.maiden ? ' <b>Maiden!</b>' : ''}</div></div>`;
    }).join('');
    out += `<div class="feed-sep">${k === 1 ? '2nd' : '1st'} innings · ${esc(team(I.bat).name)} ${I.runs}/${I.wkts}</div>${items || '<p class="muted">No balls bowled yet.</p>'}`;
  }
  return `<div class="feed">${out}</div>`;
}

// ======================= SCORECARD =======================
function scorecardHTML(k) {
  const m = state.match, I = m.innings[k];
  const bt = team(I.bat);
  const rows = I.batters.filter(b => b.batted).map(b => {
    const p = bt.players[b.idx];
    const atCrease = !b.out && !I.done && (b.idx === I.striker || b.idx === I.nonStriker);
    const how = b.out ? b.out.text : (b.retired && !b.returned ? 'retired not out' : 'not out');
    const sr = b.balls ? (b.runs * 100 / b.balls).toFixed(0) : '–';
    return `<tr class="${atCrease ? 'batting' : ''}"><td>${pLink(p)}<span class="how">${esc(how)}</span></td>
      <td><b>${b.runs}</b></td><td>${b.balls}</td><td>${b.fours}</td><td>${b.sixes}</td><td>${sr}</td></tr>`;
  }).join('');
  const dnb = I.superOver ? [] : I.batters.filter(b => !b.batted).map(b => bt.players[b.idx]);
  const ex = I.extras.wd + I.extras.nb;
  const fow = I.fow.map(f => `${f.runs}-${f.wkt} (${esc(f.batter)}, ${f.over})`).join(', ');
  return `<div class="scorecard">
    <div class="inn-title"><h2>${I.superOver ? `<span class="so-tag">${I.superOver > 1 ? I.superOver + '. ' : ''}Super Over</span>` : ''}${esc(bt.name)}</h2><span class="num">${I.runs}/${I.wkts} (${E.oversStr(I.balls)} ov)</span></div>
    <table class="card"><thead><tr><th>Batter</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="card-meta">
      Extras ${ex} (wd ${I.extras.wd}, nb ${I.extras.nb})${dnb.length ? `<br>Did not bat: ${dnb.map(p => pLink(p)).join(', ')}` : ''}${fow ? `<br>Fall of wickets: ${fow}` : ''}
    </div>
    ${I.superOver ? '' : partsLine((I.parts || []).concat(I.partnership && (I.partnership.runs || I.partnership.balls) ? [{ pair: [I.striker, I.nonStriker].filter(x => x !== null && x !== undefined), runs: I.partnership.runs, balls: I.partnership.balls, open: true }] : []).map(x => ({ p: x.pair, r: x.runs, b: x.balls, no: !!x.open })), ix => bt.players[ix].name)}
    <div class="table-scroll"><table class="card"><thead><tr><th>Bowler</th><th>O</th><th>M</th><th>R</th><th>W</th><th>Econ</th><th>Dots</th><th>Ext</th></tr></thead>
    <tbody>${bowlingRows(I, { live: false })}</tbody></table></div>
    <div style="height:18px"></div>
  </div>`;
}

// ======================= END OF AN OVER =======================
// The over ball by ball, the bowler who just bowled, who bowls next (and his figures so far),
// the batters and the score. Continue closes it and starts the next over.
function showOverPopup(next) {
  const m = state.match, i = inn(), S = state.overSum;
  const bt = team(i.bat), bw = team(i.bowl);
  const fig = s => s ? `${oversFig(s.balls)}-${s.maidens || 0}-${s.runs}-${s.wkts}` : '';
  const econ = s => s && s.balls ? (s.runs * 6 / s.balls).toFixed(1) : '–';
  const balls = S.balls.map(b => { const [t, c] = b.tok; return `<div class="op-ball"><span class="tok ${c}">${esc(t)}</span><small>${b.ball}</small></div>`; }).join('');
  const outs = S.balls.filter(b => b.wicket).map(b => `<div class="op-out">${esc(b.wicket)}</div>`).join('');
  const last = S.bowlerIdx !== null && S.bowlerIdx !== undefined ? bw.players[S.bowlerIdx] : null, ls = last ? i.bowlers[S.bowlerIdx] : null;
  let nextHTML = '<div class="op-row muted">The captain picks the next bowler.</div>';
  if (next !== null) {
    const np = bw.players[next], ns = i.bowlers[next], skill = E.effectiveBowl(m, i, next);
    nextHTML = `<div class="op-row"><span class="pname">${pLink(np)} <span class="type-pill ${np.type || ''}">${np.type || 'part'}</span></span><span class="num">${ns ? fig(ns) + ' · econ ' + econ(ns) : 'yet to bowl'}</span></div>
      <div class="op-sub muted">Skill this over ${skill}${skill < np.bowl ? ` (tired: −${np.bowl - skill})` : ''} · over ${(ns ? Math.floor(ns.balls / 6) : 0) + 1} of ${E.capOf(m, np)}</div>`;
  }
  const bat = idx => {
    const b = i.batters[idx];
    return `<div class="op-row"><span class="pname">${pLink(bt.players[idx], idx === i.striker ? ' *' : '')}</span><span class="num">${b.runs} (${b.balls}) · ${b.fours}×4 · ${b.sixes}×6</span></div>`;
  };
  const left = (i.superOver ? 6 : m.overs * 6) - i.balls;
  const situation = i.target !== null ? `${esc(bt.name)} need <b>${i.target - i.runs}</b> from <b>${left}</b> ball${left === 1 ? '' : 's'}`
    : `Run rate ${E.runRate(i.runs, i.balls).toFixed(2)} · ${Math.floor(left / 6)} over${Math.floor(left / 6) === 1 ? '' : 's'} left`;
  modalCard.innerHTML = `<div id="over-pop">
    <div class="op-head"><span class="cc-kicker">End of over ${S.over}</span><b>${S.runs} run${S.runs === 1 ? '' : 's'}${S.wk ? ` · ${S.wk} wicket${S.wk === 1 ? '' : 's'}` : ''}${S.maiden ? ' · maiden' : ''}</b></div>
    <div class="op-score">${teamDot(bt)}${esc(bt.name)} <b>${i.runs}/${i.wkts}</b> <span class="muted">(${E.oversStr(i.balls)} ov)</span></div>
    <div class="op-sit">${situation}</div>
    <h3>This over</h3>
    <div class="op-balls">${balls}</div>${outs}
    <h3>Bowled it</h3>
    ${last ? `<div class="op-row"><span class="pname">${pLink(last)}</span><span class="num">${fig(ls)} · econ ${econ(ls)}</span></div>` : ''}
    <h3>Bowls next</h3>
    ${nextHTML}
    <h3>At the crease</h3>
    ${i.nonStriker !== null ? bat(i.striker) + bat(i.nonStriker) : bat(i.striker) + '<div class="op-sub muted">Last man · bats alone</div>'}
    <div class="btn-row"><button class="primary" id="op-continue">Continue</button></div>
  </div>`;
  modal.hidden = false;
  state.modalBack = null;
  state.overShown = true;
  // a name opens the player card; its Back comes back to this popup
  modalCard.querySelectorAll('[data-player]').forEach(b => b.onclick = () => openPlayer(b.dataset.player, { back: () => showOverPopup(next) }));
  const btn = document.getElementById('op-continue');
  btn.onclick = () => { state.overSum = null; state.overShown = false; modal.hidden = true; openBowlerPicker(); };
  try { btn.focus(); } catch (_) { /* ignore */ }
}

// ======================= BOWLER PICKER =======================
function openBowlerPicker() {
  const m = state.match, i = inn();
  // Season 5 on: the bowling order is fixed, so the bowler comes on by himself
  const planned = E.plannedBowler(m);
  // after an over: first the over in review, then Continue starts the next one
  if (state.overSum && !state.overShown) { showOverPopup(planned); return; }
  if (planned !== null) { E.setBowler(m, planned); state.overSum = null; state.overShown = false; modal.hidden = true; state.preview = true; render(); return; }
  const opts = E.eligibleBowlers(m);
  const overNo = Math.floor(i.balls / 6) + 1;
  const bt = team(i.bowl);
  modalCard.innerHTML = `${overSummaryHTML()}<h2>${teamDot(bt)} ${esc(bt.name)}: over ${overNo}</h2>
    <p class="muted" style="margin:6px 0 0;font-size:14px">Who bowls? Max ${m.maxOversPerBowler} over${m.maxOversPerBowler > 1 ? 's' : ''} each${bt.players.some(p => p.maxOvers === 1) ? ' (openers 1)' : ''}, no one bowls two in a row. Pitch: ${esc(E.PITCHES[m.pitch].label)}.</p>
    <div class="bowler-list">${opts.map(b => {
      const s = i.bowlers[b.idx];
      const fig = s ? `${oversFig(s.balls)}-${s.maidens}-${s.runs}-${s.wkts} · econ ${(s.runs * 6 / s.balls).toFixed(1)}` : 'yet to bowl';
      const pid = b.pid;
      return `<div class="bo-row"><button class="bowler-opt" data-b="${b.idx}">
        <span class="bn">${esc(b.name)}${formIcon(b.form)}${state.match.secondOverPenalty && b.overs >= 1 && !inn().superOver ? ` <span class="muted" style="font-weight:400">· 2nd over: skill ${Math.max(5, b.bowl - state.match.secondOverPenalty)}</span>` : ''}</span>
        <span class="type-pill ${b.type || ''}">${b.type || 'part-time'}</span>
        <span class="bm">Skill ${b.bowl} · ${fig} · ${E.capOf(m, b) - b.overs} over${E.capOf(m, b) - b.overs === 1 ? '' : 's'} left${b.maxOvers === 1 ? ' (opener)' : ''}</span>
      </button>${pid && pmap()[pid] ? `<button class="bo-stats" data-pstats="${pid}" aria-label="Stats of ${esc(b.name)}">Stats</button>` : ''}</div>`;
    }).join('')}</div>`;
  modal.hidden = false;
  state.modalBack = null;
  // look at a bowler's record, then come back to choosing
  modalCard.querySelectorAll('[data-pstats]').forEach(b => b.onclick = e => { e.stopPropagation(); openPlayer(b.dataset.pstats, { back: openBowlerPicker }); });
  modalCard.querySelectorAll('[data-b]').forEach(b => b.onclick = () => {
    E.setBowler(m, Number(b.dataset.b));
    modal.hidden = true;
    state.preview = true;
    render();
  });
}

// ======================= BREAK & RESULT =======================
function topPerformers(I) {
  const bt = team(I.bat), bw = team(I.bowl);
  const bats = I.batters.filter(b => b.batted).sort((a, b) => b.runs - a.runs || a.balls - b.balls).slice(0, 2)
    .map(b => `${esc(bt.players[b.idx].name)} ${b.runs}${b.out ? '' : '*'} (${b.balls})`);
  const bowls = Object.entries(I.bowlers).sort((a, b) => b[1].wkts - a[1].wkts || a[1].runs - b[1].runs).slice(0, 2)
    .map(([idx, s]) => `${esc(bw.players[idx].name)} ${s.wkts}/${s.runs}`);
  return `<p class="muted" style="margin:0">Top bat: ${bats.join(' · ')}<br>Top ball: ${bowls.join(' · ')}</p>`;
}

function renderBreak() {
  const m = state.match, I = m.innings[0];
  const chaser = team(1 - I.bat);
  app.innerHTML = `<section>
    <div class="result-hero">
      <h3>Innings break</h3>
      <h1>${esc(team(I.bat).name)} ${I.runs}/${I.wkts}</h1>
      <p class="muted" style="margin:0">${E.oversStr(I.balls)} overs · run rate ${E.runRate(I.runs, I.balls).toFixed(2)}</p>
      ${topPerformers(I)}
      <h2 style="margin-top:8px">${esc(chaser.name)} need ${I.runs + 1} to win</h2>
      <button class="primary" id="btn-next">Start the chase</button>
    </div>
    <div class="panel">${scorecardHTML(0)}</div>
  </section>`;
  document.getElementById('btn-next').onclick = () => beginInnings(1 - I.bat);
}

// Between the match and a Super Over, or between the two halves of one
function renderSuperOverBreak() {
  const m = state.match, n = m.innings.length, last = m.innings[n - 1];
  const firstHalf = m.pendingSuperOver;                   // the next innings starts a new Super Over
  const soNo = firstHalf ? (last.superOver || 0) + 1 : last.superOver;
  const nextBat = firstHalf ? team(last.bat) : team(1 - last.bat);
  const order = nextBat.players.map((p, i) => i).sort((a, b) => nextBat.players[b].bat - nextBat.players[a].bat).slice(0, 3).map(i => nextBat.players[i].name);
  const head = firstHalf
    ? (soNo === 1 ? `Scores level on ${m.innings[0].runs}!` : `Super Over tied on ${last.runs}!`)
    : `${esc(team(last.bat).name)} ${last.runs}/${last.wkts} in their Super Over`;
  const sub = firstHalf
    ? `${soNo === 1 ? 'A Super Over decides it' : 'Another Super Over decides it'}: one over each, 2 wickets and you're out. ${esc(nextBat.name)} bat first.`
    : `${esc(nextBat.name)} need ${last.runs + 1} from 6 balls.`;
  app.innerHTML = `<section>
    <div class="result-hero">
      <div class="trophy">⚡</div>
      <h3>${soNo > 1 ? soNo + '. ' : ''}Super Over</h3>
      <h1>${head}</h1>
      <p class="muted" style="margin:0">${sub}</p>
      <p class="muted" style="margin:0;font-size:14px">${esc(nextBat.short || nextBat.name)} send in: <b>${order.map(esc).join(', ')}</b></p>
      <button class="primary" id="btn-so">${firstHalf ? 'Start the Super Over' : 'Start the chase'}</button>
    </div>
    <div class="summary-grid">${m.innings.map((_, k) => `<div class="panel">${scorecardHTML(k)}</div>`).reverse().slice(0, 2).join('')}</div>
  </section>`;
  document.getElementById('btn-so').onclick = () => {
    E.startNextInnings(m);
    state.screen = 'play';
    state.bat = 'normal'; state.bowl = 'normal';
    state.last = null; state.preview = true; state.autoKey = null;
    advance();
  };
}

function awardCard(kicker, name, color, team, line, pid, big) {
  const nameHTML = pid && pmap()[pid] ? `<button class="plink" data-player="${pid}">${esc(name)}</button>` : esc(name);
  return `<div class="award ${big ? 'big' : ''}">
    <div class="award-icon">${big ? '👑' : '⭐'}</div>
    <div><div class="cc-kicker">${kicker}</div>
    <div class="award-name">${nameHTML}</div>
    <div class="muted award-line"><span class="dot" style="background:${color}"></span>${esc(team)} · ${esc(line)}</div></div>
  </div>`;
}

function awardsHTML() {
  const m = state.match;
  const pom = C.playerOfMatch(m);
  let html = awardCard('Player of the match', pom.name, pom.color, pom.team, pom.line, pom.pid, false);
  const comp = state.ctx ? compById(state.ctx.compId) : null;
  const lastOfComp = comp ? [...state.db.matches].reverse().find(x => x.compId === comp.id) : null;
  if (comp && comp.status === 'complete' && comp.summary && comp.summary.playerOfSeries && lastOfComp && lastOfComp.id === state.ctx.fixtureId) {
    html += seriesAwardHTML(comp);
  }
  return `<div class="awards">${html}</div>`;
}

function seriesAwardHTML(comp) {
  const s = comp.summary.playerOfSeries;
  const p = pmap()[s.pid];
  const t = comp.kind === 'league' ? C.teamOf(state.db, 'league', p.state) : (C.squadsFor(state.db, comp).find(x => x.players.includes(s.pid)) || C.teamOf(state.db, 'cup', p.city));
  return awardCard(`Player of the series · ${comp.name} S${comp.season}`, s.name, t ? t.color : '#999', t ? t.name : '', `${s.runs} runs · ${s.wkts} wkt${s.wkts === 1 ? '' : 's'} · ${s.mat} matches`, s.pid, true);
}

function renderResult() {
  const m = state.match, r = m.result;
  const tie = r.winner === null;
  const w = tie ? null : team(r.winner);
  app.innerHTML = `<section>
    <div class="result-hero">
      <div class="trophy">${tie ? '🤝' : '🏆'}</div>
      <h1>${tie ? 'It\'s a tie!' : `${esc(w.name)} win!`}</h1>
      <h2 class="muted">${esc(r.text)}</h2>
      ${awardsHTML()}
      ${state.ctx ? (() => { const f = fixtureById(state.ctx); const dbm = f && f.matchId ? state.db.matches.find(x => x.id === f.matchId) : null; return dbm ? `<div class="result-report">${reportHTML(dbm)}</div>` : ''; })() : ''}
      ${state.ctx ? `<p class="muted" style="margin:0">${esc(state.saveMsg)}</p>
      <div class="btn-row"><button class="primary" id="btn-back-comp">Back to ${esc(compById(state.ctx.compId).name)}</button></div>`
      : ''}
    </div>
    <div class="summary-grid">
      <div class="panel">${scorecardHTML(0)}</div>
      <div class="panel">${scorecardHTML(1)}</div>
    </div>
    ${m.innings.length > 2 ? `<div class="summary-grid" style="margin-top:16px">${m.innings.slice(2).map((_, k) => `<div class="panel">${scorecardHTML(k + 2)}</div>`).join('')}</div>` : ''}
  </section>`;
  bindPlayerLinks();
  if (state.ctx) {
    document.getElementById('btn-back-comp').onclick = () => { const k = compById(state.ctx.compId).kind; state.match = null; state.ctx = null; openComp(k); };
    return;
  }
}
