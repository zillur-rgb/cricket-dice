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
// choosing the next bowler, the end-of-over popup and the two-devices question.
function closeModalSoft() {
  if (modal.hidden || modalCard.querySelector('.bowler-list, #over-pop, #restore-pop, #cf-mine')) return;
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
  document.body.classList.toggle('tv-play', state.screen === 'play' && typeof viewMode === 'function' && viewMode() === 'tv');
  if (state.screen === 'home') renderHome();
  else if (state.screen === 'comp') renderComp(state.compKind);
  else if (state.screen === 'players') renderPlayers();
  else if (state.screen === 'history') renderHistory();
  else if (state.screen === 'transfers') renderTransfers();
  else if (state.screen === 'toss') renderToss();
  else if (state.screen === 'play') renderPlay();
  else if (state.screen === 'break') renderBreak();
  else if (state.screen === 'superover') renderSuperOverBreak();
  else if (state.screen === 'result') renderResult();
  else if (state.screen === 'settings') renderSettings();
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

// ---------- Unfinished matches survive a reload, on this device and on the others ----------
// Kept on this device after every ball, and with its competition (comp.live) online after every over
// (and when the app goes to the background), so the match can be carried on from another device.
// comp.live is removed when the match is recorded (recordMatch).
const liveKey = () => `cricket-dice-live:${state.store === 'cloud' && state.profile ? state.profile.id : 'local'}`;
function saveLive() {
  try {
    const m = state.match;
    if (m && m.innings.length && !m.result) localStorage.setItem(liveKey(), JSON.stringify({ ctx: state.ctx, match: m, savedAt: Date.now() }));
    else localStorage.removeItem(liveKey());
  } catch (_) { /* storage unavailable: nothing to keep */ }
  shareLive(false);
}
const liveSync = { key: null, busy: false, again: false };
// the copy kept online leaves out each ball's odds (only needed for the needle of the last ball)
const liveCopy = m => JSON.parse(JSON.stringify(m, (k, v) => (k === 'probs' ? undefined : v)));
function shareLive(force) {
  const m = state.match, ctx = state.ctx;
  const comp = ctx && state.db ? state.db.competitions.find(c => c.id === ctx.compId) : null;
  if (!comp) return;
  if (m && m.innings.length && !m.result) {
    const I = m.innings[m.innings.length - 1];
    const key = `${ctx.fixtureId}:${m.innings.length}:${Math.floor(I.balls / 6)}:${I.done ? 1 : 0}`;
    if (!force && key === liveSync.key) return;          // online once an over (and at each innings change)
    liveSync.key = key;
    comp.live = { fixtureId: ctx.fixtureId, match: liveCopy(m), savedAt: Date.now() };
    pushLive();
  } else if (comp.live && comp.live.fixtureId === ctx.fixtureId) { comp.live = null; liveSync.key = null; }   // goes online with the result
}
function pushLive() {
  if (state.store !== 'cloud' || !state.profile) return;
  if (liveSync.busy) { liveSync.again = true; return; }
  liveSync.busy = true;
  saveCloud({ quiet: true }).catch(() => {}).finally(() => {
    liveSync.busy = false;
    if (liveSync.again) { liveSync.again = false; pushLive(); }
  });
}
function restoreLive() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(liveKey()) || 'null'); } catch (_) { saved = null; }
  if (saved && saved.ctx) {      // this device's copy only counts while its fixture is still open
    const c0 = state.db.competitions.find(c => c.id === saved.ctx.compId), f0 = c0 && c0.fixtures.find(x => x.id === saved.ctx.fixtureId);
    if (!f0 || f0.result || !saved.match || saved.match.result || (saved.savedAt || 0) < (c0.restartedAt || 0)) { saved = null; try { localStorage.removeItem(liveKey()); } catch (_) { /* ignore */ } }
  }
  // a match carried on from another device: take whichever copy was saved last
  for (const comp of state.db.competitions) {
    const L = comp.live;
    if (!L || !L.match || comp.status === 'complete') continue;
    const f = comp.fixtures.find(x => x.id === L.fixtureId);
    if (!f || f.result || (L.savedAt || 0) < (comp.restartedAt || 0)) { comp.live = null; continue; }
    if (!saved || !saved.match || !saved.ctx || (L.savedAt || 0) > (saved.savedAt || 0)) saved = { ctx: { compId: comp.id, fixtureId: f.id }, match: L.match, savedAt: L.savedAt };
  }
  liveSync.key = null;
  if (!saved || !saved.match || saved.match.result || !saved.ctx) return;      // friendlies are gone: an old one isn't restored
  if (saved.ctx) {
    const comp = state.db.competitions.find(c => c.id === saved.ctx.compId);
    const f = comp && comp.fixtures.find(x => x.id === saved.ctx.fixtureId);
    if (!comp || !f || f.result) { try { localStorage.removeItem(liveKey()); } catch (_) { /* ignore */ } return; }
    saved.ctx.recorded = false;
  }
  state.match = saved.match; state.ctx = saved.ctx || null;
  // names may have changed since the match was saved
  const names = Object.fromEntries(state.db.players.map(p => [p.id, p.name]));
  for (const t of state.match.teams || []) for (const pl of t.players || []) if (names[pl.pid]) pl.name = names[pl.pid];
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
  // the TV view's score strip as it was before this ball: it changes only once the ball has been played out
  const bugBefore = viewMode() === 'tv' ? tvBugsNow() : null;
  const ev = E.bowlBall(m, batMode, bowlPlan);
  const ach = ballBanners(ev, I0);
  state.last = { ev, pos: needlePos(ev), batMode, bowlPlan, bugBefore };
  if (ev.endOfOver && !inn().done) makeOverSummary(ev);
  state.preview = false;
  if (viewMode() !== 'needle') prepareView(state.last);

  if (state.quick) { advance(); ach.forEach(pushBanner); return; }

  state.busy = true;
  const box = document.getElementById('delivery');
  box.innerHTML = deliveryInner(true);
  setButtonsDisabled(true);
  state.skipAnim = false;
  (viewMode() === 'needle' ? animateNeedle(box, ev, state.last.pos) : animateView(box, state.last)).then(() => {
    state.busy = false;
    state.fresh = true;            // the result's stamp, pop, shake or burst plays once, right after the ball
    advance();
    state.fresh = false;
    if (ev.outcome === '6' || ev.outcome === 'W') { try { navigator.vibrate && navigator.vibrate(ev.outcome === 'W' ? [90, 50, 90] : [40, 40, 90]); } catch (_) { /* no vibration here */ } }
    sfxResult(ev);
    // the crowd in the TV view: up for a four, louder for a six or a wicket, longest for a 30, a 50, 3 wickets or a hat-trick
    if (viewMode() === 'tv') { const k = viewKey(ev); cheer(ach.length ? 3 : k === '6' || k === 'W' ? 2 : k === '4' ? 1 : 0); }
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
  if (last) { if (viewMode() !== 'needle') prepareView(last); state.last = last; state.preview = false; }
  if (m.currentInnings === startInn) advance();
  achs.forEach(pushBanner);
}

function setButtonsDisabled(d) {
  app.querySelectorAll('.controls button:not(.plink)').forEach(b => { b.disabled = d; });
}
