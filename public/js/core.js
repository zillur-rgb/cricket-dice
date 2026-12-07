/* Cricket Dice UI (1/7): Setup: shared state and helpers, new match, toss, game flow.
   The js/*.js files are plain scripts loaded in order by index.html and share one scope:
   a name declared at the top of one file can be used in the files after it. */
'use strict';
const E = window.CricketEngine;
const C = window.CricketComp;
const app = document.getElementById('app');
const modal = document.getElementById('modal');
const modalCard = document.getElementById('modal-card');
// Tap outside a popup (or press Escape) to close it. Popups that need an answer stay open:
// choosing the next bowler and the two-devices question.
function closeModalSoft() {
  if (modal.hidden || modalCard.querySelector('.bowler-list, #cf-mine')) return;
  if (state.modalBack) { const back = state.modalBack; state.modalBack = null; back(); return; }
  // record and Team of the Round pop-ups lead on to the next pop-up (and the season's award ceremony)
  const cont = modalCard.querySelector('#nr-close, #totr-close');
  if (cont) { cont.click(); return; }
  const cancel = modalCard.querySelector('#cb-cancel');
  if (cancel) cancel.click(); else modal.hidden = true;
}
modal.addEventListener('click', e => { if (e.target === modal) closeModalSoft(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModalSoft(); });

const state = {
  screen: 'home',
  homeTab: 'recent',  // home leaderboard: last 3 matches by default
  db: null,           // league/tournament history (saved to data/history.json)
  store: 'loading',   // 'server' | 'local' | 'loading'
  saveMsg: '',
  ctx: null,          // { compId, fixtureId, recorded } when the live match belongs to a competition
  compTab: { league: 'div1', liga: 'div1', cup: 'groups' },
  plFilter: 'all', plSort: 'runs', plSearch: '', plSeason: 'all',
  setup: { teamAId: 'hawks', teamBId: 'falcons', overs: 10, pitch: 'balanced' },
  match: null,
  bat: 'normal',     // batting team's shot choice
  bowl: 'normal',    // bowling team's plan
  quick: false,
  busy: false,
  tab: 'feed',
  last: null,        // { ev, pos, batMode, bowlPlan }
  preview: true,
  tossInfo: null,
};

const OUT_ORDER = ['0', '1', '2', '3', '4', '6', 'W'];
const OUT_LABEL = { 0: 'Dot', 1: '1', 2: '2', 3: '3', 4: 'Four', 6: 'Six', W: 'Out' };
const BAT_OPTS = [
  { key: 'defend', title: 'Defend', hint: 'Safe, few runs', k: '1' },
  { key: 'normal', title: 'Normal', hint: 'Balanced', k: '2' },
  { key: 'attack', title: 'Attack', hint: 'Big shots, big risk', k: '3' },
];
const BOWL_OPTS = [
  { key: 'tight', title: 'Tight line', hint: 'Dry up runs', k: 'Q' },
  { key: 'normal', title: 'Stock ball', hint: 'Balanced', k: 'W' },
  { key: 'attack', title: 'Attack', hint: 'Hunt wickets', k: 'E' },
];
const PLAN_NAME = { tight: 'Tight line', normal: 'Stock ball', attack: 'Attacking' };
const MODE_NAME = { defend: 'Defend', normal: 'Normal', attack: 'Attack' };

// ---------- helpers ----------
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = x => (x * 100 < 1 ? (x * 100).toFixed(1) : Math.round(x * 100)) + '%';
const avg = (arr, f) => Math.round(arr.reduce((s, x) => s + f(x), 0) / arr.length);
const team = i => state.match.teams[i];
const inn = () => E.cur(state.match);
const oversFig = balls => `${Math.floor(balls / 6)}${balls % 6 ? '.' + (balls % 6) : ''}`;
const teamDot = t => `<span class="dot" style="background:${t.color}"></span>`;

function render() {
  if (state.db) {
    const lb = document.querySelector('[data-nav-league]');
    const lk = C.leagueKind(state.db);
    if (lb && lb.dataset.nav !== lk) { lb.dataset.nav = lk; lb.textContent = C.COMPS[lk].name; }
  }
  document.querySelectorAll('[data-nav]').forEach(b => b.classList.toggle('active', b.dataset.nav === navKey()));
  if (state.screen !== state._lastScreen) window.scrollTo(0, 0);
  state._lastScreen = state.screen;
  if (state.screen === 'profiles') return showProfiles();
  document.querySelector('.mainnav').hidden = false;
  if (state.screen === 'home') renderHome();
  else if (state.screen === 'comp') renderComp(state.compKind);
  else if (state.screen === 'players') renderPlayers();
  else if (state.screen === 'history') renderHistory();
  else if (state.screen === 'transfers') renderTransfers();
  else if (state.screen === 'setup') renderSetup();
  else if (state.screen === 'toss') renderToss();
  else if (state.screen === 'play') renderPlay();
  else if (state.screen === 'break') renderBreak();
  else if (state.screen === 'superover') renderSuperOverBreak();
  else if (state.screen === 'result') renderResult();
}

// ======================= SETUP =======================
function teamCard(t, selectedId, disabledId, role) {
  const bat = avg(t.players.slice(0, 7), p => p.bat);
  const bowl = avg(t.players.filter(p => p.type), p => p.bowl);
  return `<button class="team-card ${t.id === selectedId ? 'selected' : ''}" data-role="${role}" data-id="${t.id}" ${t.id === disabledId ? 'disabled' : ''}>
    <span class="swatch" style="background:${t.color}"></span>
    <span class="tname">${esc(t.name)}</span>
    <span class="tstats">BAT ${bat} · BOWL ${bowl}</span>
  </button>`;
}

function chipRow(name, options, value) {
  return `<div class="chips">${options.map(o => `<button class="chip ${String(o.v) === String(value) ? 'selected' : ''}" data-set="${name}" data-v="${o.v}">${o.l}</button>`).join('')}</div>`;
}

function renderSetup() {
  const s = state.setup;
  app.innerHTML = `
    <section class="setup">
      <div class="setup-hero">
        <h1>Friendly match</h1>
        <p>A one-off match between two invented XIs. Nothing here is saved to your history. For the league and the Städtepokal, use the menu above.</p>
      </div>
      <div class="panel">
        <div class="field-label">Team 1</div>
        <div class="team-grid">${E.PRESET_TEAMS.map(t => teamCard(t, s.teamAId, s.teamBId, 'a')).join('')}</div>
      </div>
      <div class="panel">
        <div class="field-label">Team 2</div>
        <div class="team-grid">${E.PRESET_TEAMS.map(t => teamCard(t, s.teamBId, s.teamAId, 'b')).join('')}</div>
      </div>
      <div class="panel setup-row two">
        <div>
          <div class="field-label">Format</div>
          ${chipRow('overs', [{ v: 5, l: '5 overs' }, { v: 10, l: '10 overs' }, { v: 20, l: 'T20' }], s.overs)}
        </div>
        <div>
          <div class="field-label">Pitch</div>
          ${chipRow('pitch', Object.entries(E.PITCHES).map(([k, v]) => ({ v: k, l: v.label })), s.pitch)}
          <div class="pitch-note">${esc(E.PITCHES[s.pitch].note)}</div>
        </div>
      </div>
      <div><button class="primary" id="btn-start">Go to the toss →</button></div>
    </section>`;

  app.querySelectorAll('.team-card').forEach(b => b.onclick = () => {
    if (b.dataset.role === 'a') s.teamAId = b.dataset.id; else s.teamBId = b.dataset.id;
    renderSetup();
  });
  app.querySelectorAll('[data-set]').forEach(b => b.onclick = () => {
    const k = b.dataset.set;
    s[k] = k === 'overs' ? Number(b.dataset.v) : b.dataset.v;
    renderSetup();
  });
  document.getElementById('btn-start').onclick = () => {
    state.ctx = null;
    state.match = E.createMatch(s);
    state.tossInfo = null;
    state.screen = 'toss';
    render();
  };
}

// ======================= TOSS =======================
function renderToss() {
  const t = state.tossInfo;
  let body;
  if (!t) {
    body = `<h2>${esc(team(0).name)}, call the toss</h2>
      <div class="btn-row"><button class="primary" data-call="heads">Heads</button><button class="primary" data-call="tails">Tails</button></div>`;
  } else if (t.flipping) {
    body = `<h2>…</h2>`;
  } else {
    const w = team(t.winner);
    const d = E.tossDecision(state.match, t.winner);
    body = `<h2>It's ${t.coin}! ${esc(w.name)} won the toss and chose to <span class="toss-pick">${d.choice} first</span>.</h2>
      <p class="muted">${esc(d.reason)}.</p>
      <div class="btn-row"><button class="primary" data-choose="${d.choice}">Start match</button></div>
      <p class="muted toss-auto" id="toss-auto">Starting in 3…</p>`;
  }
  app.innerHTML = `<section class="toss">
    <div class="coin ${t && t.flipping ? 'flip' : ''}">${t && !t.flipping ? t.coin.toUpperCase() : '?'}</div>
    ${body}
    <p class="muted">${state.ctx ? esc(fixtureLabel(compById(state.ctx.compId), fixtureById(state.ctx))) + ' · ' : ''}${esc(team(0).name)} vs ${esc(team(1).name)} · ${state.match.overs} overs · ${esc(E.PITCHES[state.match.pitch].label)}</p>
  </section>`;

  app.querySelectorAll('[data-call]').forEach(b => b.onclick = () => {
    const res = E.doToss(state.match, b.dataset.call);
    state.tossInfo = { flipping: true };
    renderToss();
    setTimeout(() => { state.tossInfo = { coin: res.coin, winner: res.winner }; renderToss(); }, 1100);
  });
  // The toss winner's captain decides automatically; the match starts by itself after a moment
  const go = choice => {
    clearInterval(state.tossTimer); state.tossTimer = null;
    if (state.screen !== 'toss' || !state.tossInfo || state.tossInfo.flipping) return;
    const w = state.tossInfo.winner;
    beginInnings(choice === 'bat' ? w : 1 - w);
  };
  clearInterval(state.tossTimer); state.tossTimer = null;
  const startBtn = app.querySelector('[data-choose]');
  if (startBtn) {
    startBtn.onclick = () => go(startBtn.dataset.choose);
    let n = 3;
    state.tossTimer = setInterval(() => {
      const el = document.getElementById('toss-auto');
      if (!el) { clearInterval(state.tossTimer); state.tossTimer = null; return; }
      if (--n <= 0) go(startBtn.dataset.choose); else el.textContent = `Starting in ${n}…`;
    }, 1000);
  }
}

// ---------- Unfinished matches survive a reload (kept on this device) ----------
const liveKey = () => `cricket-dice-live:${state.store === 'cloud' && state.profile ? state.profile.id : 'local'}`;
function saveLive() {
  try {
    const m = state.match;
    if (m && m.innings.length && !m.result) localStorage.setItem(liveKey(), JSON.stringify({ ctx: state.ctx, match: m, savedAt: Date.now() }));
    else localStorage.removeItem(liveKey());
  } catch (_) { /* storage unavailable: nothing to keep */ }
}
function restoreLive() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(liveKey()) || 'null'); } catch (_) { saved = null; }
  if (!saved || !saved.match || saved.match.result) return;
  if (saved.ctx) {
    const comp = state.db.competitions.find(c => c.id === saved.ctx.compId);
    const f = comp && comp.fixtures.find(x => x.id === saved.ctx.fixtureId);
    if (!comp || !f || f.result) { try { localStorage.removeItem(liveKey()); } catch (_) { /* ignore */ } return; }
    saved.ctx.recorded = false;
  }
  state.match = saved.match; state.ctx = saved.ctx || null;
  state.bat = 'normal'; state.bowl = 'normal'; state.last = null; state.preview = true; state.autoKey = null;
}
function resumeLive() {
  const m = state.match, i = inn();
  state.screen = !i.done ? 'play' : m.result ? 'result' : m.innings.length === 1 ? 'break' : 'superover';
  render();
  if (state.screen === 'play' && E.needsBowler(m) && !i.done) openBowlerPicker();
}

function beginInnings(battingIdx) {
  E.startInnings(state.match, battingIdx);
  state.screen = 'play';
  state.bat = 'normal'; state.bowl = 'normal';
  state.last = null; state.preview = true; state.tab = 'feed';
  advance();
}

// ======================= GAME FLOW =======================
function advance() {
  const m = state.match, i = inn();
  saveLive();
  if (i.done) {
    state.screen = m.result ? 'result' : m.innings.length === 1 ? 'break' : 'superover';
    if (state.screen === 'result' && state.ctx && !state.ctx.recorded) {
      state.ctx.recorded = true;
      recordWithCheck(state.ctx.compId, state.ctx.fixtureId, m, 'played');
      setTimeout(showRecordPopup, 1200);
      setTimeout(flushAchievements, 700);
      state.saveMsg = 'Saving…';
      save().then(() => { if (state.screen === 'result') render(); });
    }
    render();
    return;
  }
  render();
  if (E.needsBowler(m)) openBowlerPicker();
}

function needlePos(ev) {
  if (ev.outcome === undefined) return null;
  let start = 0;
  for (const k of OUT_ORDER) {
    const w = ev.probs[k];
    if (k === ev.outcome) return (start + w * (0.15 + 0.7 * Math.random())) * 100;
    start += w;
  }
  return null;
}

function playBall() {
  if (state.busy || state.screen !== 'play') return;
  const m = state.match;
  if (inn().done || E.needsBowler(m)) return;
  const batMode = state.bat, bowlPlan = state.bowl;
  state.overSum = null;
  const I0 = inn();
  const ev = E.bowlBall(m, batMode, bowlPlan);
  const ach = ballBanners(ev, I0);
  state.last = { ev, pos: needlePos(ev), batMode, bowlPlan };
  if (ev.endOfOver && !inn().done) makeOverSummary(ev);
  state.preview = false;

  if (state.quick) { advance(); ach.forEach(pushBanner); return; }

  state.busy = true;
  const box = document.getElementById('delivery');
  box.innerHTML = deliveryInner(true);
  setButtonsDisabled(true);
  state.skipAnim = false;
  animateNeedle(box, ev, state.last.pos).then(() => {
    state.busy = false;
    state.fresh = true;            // the result's stamp, pop, shake or burst plays once, right after the ball
    advance();
    state.fresh = false;
    if (ev.outcome === '6' || ev.outcome === 'W') { try { navigator.vibrate && navigator.vibrate(ev.outcome === 'W' ? [90, 50, 90] : [40, 40, 90]); } catch (_) { /* no vibration here */ } }
    ach.forEach(pushBanner);
  });
}

// Let the computer make both captains' choices (for speeding through)
function autoPlay(untilEndOfInnings) {
  if (state.busy) return;
  const m = state.match;
  const startInn = m.currentInnings;
  let last = null, safety = 0;
  const achs = [];
  while (!inn().done && safety++ < 1000) {
    if (E.needsBowler(m)) {
      if (!untilEndOfInnings) break;
      E.setBowler(m, E.cpuChooseBowler(m));
    }
    const batMode = E.cpuBatMode(m), bowlPlan = E.cpuBowlPlan(m);
    state.overSum = null;
    const I0 = inn();
    const ev = E.bowlBall(m, batMode, bowlPlan);
    achs.push(...ballBanners(ev, I0));
    last = { ev, pos: needlePos(ev), batMode, bowlPlan };
    if (!untilEndOfInnings && ev.endOfOver) { if (!inn().done) makeOverSummary(ev); break; }
  }
  if (last) { state.last = last; state.preview = false; }
  if (m.currentInnings === startInn) advance();
  achs.forEach(pushBanner);
}

function setButtonsDisabled(d) {
  app.querySelectorAll('.controls button:not(.plink)').forEach(b => { b.disabled = d; });
}
