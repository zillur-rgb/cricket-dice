/* Cricket Dice UI (2/7): The live match: play screen, the field, scorecard, bowler picker, innings break and result.
   The js/*.js files are plain scripts loaded in order by index.html and share one scope:
   a name declared at the top of one file can be used in the files after it. */
'use strict';
// ======================= PLAY SCREEN =======================
// In Länderliga/Städtepokal matches both captains' plans are decided automatically
const autoPlans = () => !!state.ctx;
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
  app.innerHTML = `<section class="match">
    <div class="col col-main">
      <div class="o-1">${scoreboardHTML()}</div>
      <div class="o-live">${mobileLiveHTML()}</div>
      <div class="o-2 panel delivery" id="delivery">${deliveryInner(false)}</div>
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
  // the Bowl / Auto over / Sim innings buttons exist twice: side column (desktop) and quick panel (phone)
  app.querySelectorAll('[data-act=bowl]').forEach(b => b.onclick = playBall);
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
  app.querySelectorAll('.js-quick').forEach(q => q.onchange = () => { state.quick = q.checked; app.querySelectorAll('.js-quick').forEach(x => { x.checked = q.checked; }); });
  app.querySelectorAll('.js-speed').forEach(q => q.onchange = () => { state.fieldSpeed = q.value; try { localStorage.setItem('cd-field-speed', q.value); } catch (_) { /* this session only */ } app.querySelectorAll('.js-speed').forEach(x => { x.value = q.value; }); });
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

// Phone layout: Bowl button on the left, batters and current bowler on the right
function mobileLiveHTML() {
  const m = state.match, i = inn();
  const bt = team(i.bat), bw = team(i.bowl);
  const L = state.last ? state.last.ev : null;
  let last = '<span class="muted">First ball coming up</span>';
  if (L) {
    const [tok, cls] = tokenFor(L);
    const word = L.type === 'wicket' ? 'Out!' : L.type === 'wide' ? 'Wide' : L.type === 'noball' ? 'No-ball' : L.runs === 4 ? 'Four!' : L.runs === 6 ? 'Six!' : L.runs === 0 ? 'Dot ball' : `${L.runs} run${L.runs > 1 ? 's' : ''}`;
    last = `<span class="tok ${cls}">${esc(tok)}</span><span class="ml-word ${cls}">${esc(word)}</span>`;
  }
  const plans = autoPlans() && i.bowler !== null
    ? `<div class="ml-plans">${esc(bw.short)} <b>${PLAN_NAME[state.bowl]}</b> · ${esc(bt.short)} <b>${MODE_NAME[state.bat]}</b></div>` : '';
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
  return `<div class="panel controls mlive">
    <div class="ml-left">
      ${plans}
      <button class="primary bowl-btn" data-act="bowl">Bowl</button>
      <div class="ml-last">${last}</div>
      <div class="ml-small"><button class="secondary" data-act="auto-over">Auto over</button><button class="secondary" data-act="auto-inn">Sim inns</button></div>
      <label class="ml-speed">Speed <select class="js-speed" aria-label="Animation speed">${speedOptions()}</select></label>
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

function barHTML(probs, pos, hitKey, animate) {
  const segs = OUT_ORDER.map(k => {
    const w = probs[k] * 100;
    const label = w >= 7 ? `<span>${OUT_LABEL[k]}<small>${pct(probs[k])}</small></span>` : w >= 3.2 ? `<span>${k === 'W' ? 'W' : k}</span>` : '';
    return `<div class="seg seg-${k} ${k === hitKey ? 'hit' : ''}" style="flex:0 0 ${w}%" title="${OUT_LABEL[k]}: ${pct(probs[k])}">${label}</div>`;
  }).join('');
  const showNeedle = pos !== null && pos !== undefined;
  return `<div class="bar-wrap"><div class="bar">${segs}</div>
    <div class="needle ${showNeedle && !animate ? 'show' : ''}" style="left:${showNeedle && !animate ? pos : 0}%"></div></div>`;
}

function deliveryInner(animating) {
  const m = state.match, i = inn();
  // the last ball of this innings (if any), drawn where it ended; while animating the ball starts at the bat
  const L = state.last && i.log.length && i.log[i.log.length - 1] === state.last.ev ? state.last : null;
  let caption, card = '', below = '';
  if (L && !state.preview) {
    const ev = L.ev;
    caption = `<span>${esc(ev.bowler)} to ${esc(ev.batter)} · ${ev.over}.${ev.ball}</span><span>Ball: <b>${PLAN_NAME[L.bowlPlan]}</b> · Shot: <b>${MODE_NAME[L.batMode]}</b>${ev.freeHit ? ' · Free hit' : ''}</span>`;
    if (!animating) card = `<div class="fres-card fade">${flashHTML(ev)}</div>`;
    if (!animating && state.overSum && i.bowler === null) below = overSummaryHTML();
  } else if (i.bowler !== null) {
    caption = `<span>${esc(team(i.bowl).players[i.bowler].name)} to ${esc(team(i.bat).players[i.striker].name)}</span><span>Ball: <b>${PLAN_NAME[state.bowl]}</b> · Shot: <b>${MODE_NAME[state.bat]}</b></span>`;
    card = `<div class="fres-card quiet"><div class="small">${autoPlans() ? 'The captains have set their plans. Press Bowl.' : 'Set both captains\' plans, then bowl.'}</div></div>`;
  } else {
    caption = `<span>${i.log.length ? 'End of over' : ''}</span><span></span>`;
    card = `<div class="fres-card quiet"><div class="small">Choose a bowler to start the over.</div></div>`;
  }
  return `<div class="fieldwrap" title="Tap to skip the animation">${fieldSVG(i, L && !state.preview ? L.ev : null, animating)}<div class="fres">${card}</div></div>
    <div class="bar-caption">${caption}</div>${below}`;
}

// ---------- The field: where each ball went ----------
// Top-down ground in SVG units: batter at (0, 12), bowler up the pitch, rope at radius 108.
// A shot's direction (ev.dir, degrees clockwise from straight down the ground) comes from the engine.
const FIELDERS = [[0, -40], [-36, -62], [42, -64], [-80, -20], [84, -12], [-64, 50], [68, 54], [-20, 88], [26, 92]];
const FIELD_SPEED = { normal: 1, fast: 1.6, vfast: 2.6 };
const SHOT_DIST = { 0: 22, 1: 46, 2: 74, 3: 96, 4: 113, 6: 132 };
const outColor = ev => ev.type === 'wicket' ? 'var(--o-w)' : ev.type === 'wide' ? 'var(--muted)' : { 0: 'var(--o-dot)', 1: 'var(--o-1)', 2: 'var(--o-2)', 3: 'var(--o-3)', 4: 'var(--o-4)', 6: 'var(--o-6)' }[offBat(ev)] || 'var(--o-1)';
const offBat = ev => ev.type === 'noball' ? ev.runs - 1 : ev.type === 'runs' ? ev.runs : 0;
const polar = (dir, d) => { const a = dir * Math.PI / 180; return [Math.sin(a) * d, 12 - Math.cos(a) * d]; };
// what the picture shows for one ball: where it ends, how high it flies, who fields it
function shotPlan(ev) {
  const r = offBat(ev);
  if (ev.type === 'wide') return { end: [/leg side/i.test(ev.text || '') ? -20 : 20, 40], h: 0, fielder: -1, keeper: true };
  if (ev.type === 'wicket') {
    if (ev.how === 'bowled' || ev.how === 'lbw') return { end: [0, 14], h: 0, fielder: -1, stumps: true, short: true };
    if (ev.how === 'caught behind' || ev.how === 'stumped') return { end: [0, 34], h: ev.how === 'stumped' ? 0 : 6, fielder: -1, keeper: true, stumps: ev.how === 'stumped' };
    const end = polar(ev.dir || 0, ev.how === 'run out' ? 50 : 72);
    const fi = nearestFielder(end);
    return { end: ev.how === 'caught' ? FIELDERS[fi].slice() : end, h: ev.how === 'caught' ? 18 : 0, fielder: fi, stumps: ev.how === 'run out', catchIt: ev.how === 'caught' };
  }
  if (r === 0 && ev.dir >= 170 && ev.dir <= 190) return { end: [0, 34], h: 0, fielder: -1, keeper: true };   // left alone or beaten: to the keeper
  const end = polar(ev.dir || 0, SHOT_DIST[r]);
  return { end, h: r === 6 ? 34 : 0, fielder: r === 4 || r === 6 ? -1 : nearestFielder(end), r };
}
const nearestFielder = p => FIELDERS.map((f, i) => [Math.hypot(f[0] - p[0], f[1] - p[1]), i]).sort((a, b) => a[0] - b[0])[0][1];
function fieldSVG(I, ev, animating) {
  const lines = I.log.filter(e => e.dir !== undefined && offBat(e) > 0).map(e => { const [x, y] = polar(e.dir, SHOT_DIST[offBat(e)]); return `<line class="fw" x1="0" y1="12" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" style="stroke:${outColor(e)}"/>`; }).join('');
  const P = ev ? shotPlan(ev) : null;
  const fpos = FIELDERS.map((f, i) => P && !animating && P.fielder === i ? [P.end[0] + (P.catchIt ? 0 : 4), P.end[1] + (P.catchIt ? 0 : 4)] : f);
  const b = P && !animating ? P.end : [0, 12];
  return `<svg class="field" viewBox="-125 -125 250 250" aria-label="The field: where the ball went">
    <circle class="fd" r="118"/><circle class="fd2" r="58"/><circle class="rope" r="108"/><circle class="ring" r="58"/>
    <rect class="pitch" x="-5" y="-18" width="10" height="36" rx="1.5"/>
    <g>${lines}</g>
    ${fpos.map((f, i) => `<circle class="fdr ${P && P.fielder === i ? 'go' : ''}" data-f="${i}" cx="${f[0].toFixed(1)}" cy="${f[1].toFixed(1)}" r="4.2"/>`).join('')}
    <circle class="fdr keep ${P && P.keeper ? 'go' : ''}" cx="0" cy="34" r="3.8"/>
    <rect class="stumps ${P && P.stumps && !animating ? 'down' : ''}" x="-3" y="13" width="6" height="2"/>
    ${P && !animating && !P.short && !P.keeper ? `<line class="trail" x1="0" y1="12" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" style="stroke:${outColor(ev)}"/>` : ''}
    <circle class="ball" cx="${b[0].toFixed(1)}" cy="${b[1].toFixed(1)}" r="3.2" ${ev ? '' : 'opacity="0"'}/>
  </svg>`;
}
// the ball's flight, then the fielder's chase; a tap on the field skips to the end
function animateField(box, I0, ev) {
  const svg = box.querySelector('svg.field');
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!svg || reduce) return Promise.resolve();
  box.querySelector('.fieldwrap').onclick = () => { state.skipAnim = true; };
  const P = shotPlan(ev), sp = FIELD_SPEED[state.fieldSpeed] || 1.6;
  const ball = svg.querySelector('.ball'), r = offBat(ev);
  ball.removeAttribute('opacity');
  const NS = 'http://www.w3.org/2000/svg';
  const trail = document.createElementNS(NS, 'line');
  trail.setAttribute('class', 'trail'); trail.setAttribute('x1', 0); trail.setAttribute('y1', 12); trail.setAttribute('x2', 0); trail.setAttribute('y2', 12);
  trail.style.stroke = outColor(ev);
  if (!P.short && !P.keeper) svg.insertBefore(trail, ball);
  const shadow = document.createElementNS(NS, 'ellipse'); shadow.setAttribute('class', 'shadow'); svg.insertBefore(shadow, ball);
  const fe = P.fielder >= 0 ? svg.querySelector(`[data-f="${P.fielder}"]`) : null, fs = P.fielder >= 0 ? FIELDERS[P.fielder] : null;
  const ms = (P.short ? 320 : P.keeper ? 360 : r === 6 ? 1100 : r === 4 ? 850 : r === 0 && ev.type !== 'wicket' ? 480 : 760) / sp;
  return new Promise(done => {
    const t0 = performance.now();
    const step = now => {
      if (!svg.isConnected) return done();
      const t = state.skipAnim ? 1 : Math.min(1, (now - t0) / ms);
      const e = 1 - Math.pow(1 - t, 2.4);
      const x = P.end[0] * e, y = 12 + (P.end[1] - 12) * e, h = P.h * Math.sin(Math.PI * t);
      ball.setAttribute('cx', x); ball.setAttribute('cy', y - h); ball.setAttribute('r', 3.2 + h * 0.09);
      shadow.setAttribute('cx', x); shadow.setAttribute('cy', y + 1); shadow.setAttribute('rx', h ? 3 : 0); shadow.setAttribute('ry', h ? 1.6 : 0);
      trail.setAttribute('x2', x); trail.setAttribute('y2', y);
      if (fe && t > 0.35) { const u = (t - 0.35) / 0.65 * 0.8, tx = P.end[0] + (P.catchIt ? 0 : 4), ty = P.end[1] + (P.catchIt ? 0 : 4);
        fe.setAttribute('cx', fs[0] + (tx - fs[0]) * u); fe.setAttribute('cy', fs[1] + (ty - fs[1]) * u); }
      if (t >= 1) return done();
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

function flashHTML(ev) {
  let big, cls = '';
  if (ev.type === 'wide') { big = 'Wide'; cls = 'fx'; }
  else if (ev.type === 'noball') { big = 'No-ball'; cls = 'fx'; }
  else if (ev.type === 'wicket') { big = `Out! ${ev.how}`; cls = 'fW'; }
  else if (ev.runs === 4) { big = 'Four!'; cls = 'f4'; }
  else if (ev.runs === 6) { big = 'Six!'; cls = 'f6'; }
  else if (ev.runs === 0) big = 'Dot ball';
  else big = `${ev.runs} run${ev.runs > 1 ? 's' : ''}`;
  const extra = ev.maiden ? ' Maiden over!' : '';
  return `<div class="flash pop"><div class="big ${cls}">${esc(big)}</div><div class="small">${esc(ev.text + extra)}</div></div>`;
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

const speedOptions = () => [['normal', 'Normal'], ['fast', 'Fast'], ['vfast', 'Very fast']].map(([k, l]) => `<option value="${k}" ${state.fieldSpeed === k ? 'selected' : ''}>${l}</option>`).join('');
function actionsHTML() {
  const i = inn();
  const auto = autoPlans() && i.bowler !== null
    ? `<div class="auto-plans"><span>${teamDot(team(i.bowl))}${esc(team(i.bowl).short)} <b>${PLAN_NAME[state.bowl]}</b></span><span>${teamDot(team(i.bat))}${esc(team(i.bat).short)} <b>${MODE_NAME[state.bat]}</b></span></div>`
    : '';
  return `<div class="panel controls actions">
    ${auto}
    <button class="primary bowl-btn" id="btn-bowl" data-act="bowl">Bowl <small class="key-hint">␣</small></button>
    <div class="action-row two">
      <button class="secondary" id="btn-auto-over" data-act="auto-over" title="The computer plays the rest of this over">Auto over</button>
      <button class="secondary" id="btn-auto-inn" data-act="auto-inn" title="Simulate to the end of the innings">Sim innings</button>
    </div>
    <label class="toggle"><input type="checkbox" id="quick" class="js-quick" ${state.quick ? 'checked' : ''}> Quick mode (skip the animation)</label>
    <label class="toggle speed-pick">Animation speed <select class="js-speed">${speedOptions()}</select></label>
  </div>`;
}

function playersHTML() {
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
  return `<div class="panel players">
    <div><h3>At the crease</h3>${i.done ? '' : bRow(i.striker) + (i.nonStriker !== null ? bRow(i.nonStriker) : '<div class="pl-row"><span class="lastman">Last man · bats alone, always on strike</span></div>')}</div>
    <div><h3>This over</h3><div class="this-over">${tokens || '<span class="muted" style="font-size:13px">New over</span>'}</div></div>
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
    const left = Math.max(0, m.maxOversPerBowler - Math.floor(balls / 6));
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
      <td>${pLink(p)} <span class="type-pill ${p.type || ''}">${p.type || 'part'}</span>${opts.live ? `<span class="how">Skill ${p.bowl}${m.secondOverPenalty && !I.superOver && s && s.balls >= 6 && !I.done ? ` → ${Math.max(5, p.bowl - m.secondOverPenalty)} in 2nd over` : ''}</span>` : ''}</td>
      <td>${s ? oversFig(s.balls) : '–'}</td><td>${s ? s.maidens : '–'}</td><td>${s ? s.runs : '–'}</td><td><b>${s ? s.wkts : '–'}</b></td>
      <td>${econ}</td><td>${s ? s.dots : '–'}</td>${opts.live ? `<td>${s ? s.fours + '/' + s.sixes : '–'}</td><td>${status}</td>` : `<td>${s ? s.wides + s.nbs : '–'}</td>`}</tr>`;
  }).join('');
}

function bowlingFiguresHTML() {
  const i = inn(), bw = team(i.bowl);
  return `<div class="panel">
    <div class="inn-title"><h2>${teamDot(bw)} ${esc(bw.name)} bowling</h2><span class="muted" style="font-size:13px">Max ${state.match.maxOversPerBowler} ov each</span></div>
    <div class="table-scroll"><table class="card"><thead><tr><th>Bowler</th><th>O</th><th>M</th><th>R</th><th>W</th><th>Econ</th><th>Dots</th><th>4s/6s</th><th></th></tr></thead>
    <tbody>${bowlingRows(i, { live: true })}</tbody></table></div>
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

// ======================= BOWLER PICKER =======================
function openBowlerPicker() {
  const m = state.match, i = inn();
  const opts = E.eligibleBowlers(m);
  const suggested = E.cpuChooseBowler(m);
  const overNo = Math.floor(i.balls / 6) + 1;
  const bt = team(i.bowl);
  modalCard.innerHTML = `${overSummaryHTML()}<h2>${teamDot(bt)} ${esc(bt.name)}: over ${overNo}</h2>
    <p class="muted" style="margin:6px 0 0;font-size:14px">Who bowls? Max ${m.maxOversPerBowler} over${m.maxOversPerBowler > 1 ? 's' : ''} each, no one bowls two in a row. Pitch: ${esc(E.PITCHES[m.pitch].label)}.</p>
    <div class="bowler-list">${opts.map(b => {
      const s = i.bowlers[b.idx];
      const fig = s ? `${oversFig(s.balls)}-${s.maidens}-${s.runs}-${s.wkts} · econ ${(s.runs * 6 / s.balls).toFixed(1)}` : 'yet to bowl';
      const pid = b.pid;
      return `<div class="bo-row"><button class="bowler-opt" data-b="${b.idx}">
        <span class="bn">${esc(b.name)}${formIcon(b.form)}${state.match.secondOverPenalty && b.overs >= 1 && !inn().superOver ? ` <span class="muted" style="font-weight:400">· 2nd over: skill ${Math.max(5, b.bowl - state.match.secondOverPenalty)}</span>` : ''}${b.idx === suggested ? ' <span class="muted" style="font-weight:400">· suggested</span>' : ''}</span>
        <span class="type-pill ${b.type || ''}">${b.type || 'part-time'}</span>
        <span class="bm">Skill ${b.bowl} · ${fig} · ${m.maxOversPerBowler - b.overs} over${m.maxOversPerBowler - b.overs === 1 ? '' : 's'} left</span>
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
      : `<div class="btn-row"><button class="primary" id="btn-again">Rematch</button><button class="secondary" id="btn-new">New setup</button></div>`}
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
  document.getElementById('btn-again').onclick = () => {
    state.match = E.createMatch(state.setup); state.tossInfo = null; state.screen = 'toss'; render();
  };
  document.getElementById('btn-new').onclick = () => { state.screen = 'setup'; render(); };
}
