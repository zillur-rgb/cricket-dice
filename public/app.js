/* Cricket Dice — UI layer (you control both teams) */
(function () {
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
    fieldSpeed: (() => { try { return localStorage.getItem('cd-field-speed') || 'fast'; } catch (_) { return 'fast'; } })(),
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
    animateField(box, I0, ev).then(() => { state.busy = false; advance(); ach.forEach(pushBanner); });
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

  // ======================= RULES =======================
  function openRules() {
    const T = E.BAT_TABLES;
    const rows = OUT_ORDER.map(k => `<tr><td>${OUT_LABEL[k]}</td>${['defend', 'normal', 'attack'].map(mo => {
      const tot = OUT_ORDER.reduce((s, x) => s + T[mo][x], 0);
      return `<td>${(T[mo][k] * 100 / tot).toFixed(1)}%</td>`;
    }).join('')}</tr>`).join('');
    modalCard.innerHTML = `<div class="rules">
      <h2>How you play</h2>
      <p>You captain both teams. Before each ball, pick the <b>bowling plan</b> for the fielding side and the <b>shot</b> for the batting side, then press Bowl. At the start of every over you pick who bowls. Pass the phone between two people, or play both sides yourself.</p>
      <h2>Why not a plain 1–6 die?</h2>
      <p>If a 5 means out, a batter survives only ~6 balls on average. In real T20 cricket a wicket falls roughly every 18–20 balls. So each ball is resolved from a <b>weighted table</b>. The field shows where the ball went, and the plan buttons show the chance of a wicket and of a boundary.</p>
      <h2>Base odds per legal ball (by shot)</h2>
      <table class="card"><thead><tr><th>Outcome</th><th>Defend</th><th>Normal</th><th>Attack</th></tr></thead><tbody>${rows}</tbody></table>
      <h2>What shifts the odds</h2>
      <ul>
        <li><b>Bowling plan</b>: Tight line cuts boundaries and wickets. Attack hunts wickets but leaks runs and more wides.</li>
        <li><b>Skill duel</b>: batter's batting rating vs bowler's bowling rating. Tailenders struggle against strike bowlers.</li>
        <li><b>Getting set</b>: after 25 balls a batter is set: harder to get out and scores faster. <b>Openers</b> are set after 12 balls.</li>
        <li><b>Phase</b>: the powerplay boosts fours. Death overs boost sixes and wickets.</li>
        <li><b>Pitch</b>: flat roads help batters, green tops help pacers, dusty turners help spinners.</li>
        <li><b>Super Over</b>: a match can't end tied. If the scores are level, each team bats one over with its 3 best batters (2 wickets and they're out); the team that batted second goes first. Still level? Another Super Over. Super Over figures don't count in player stats.</li>
        <li><b>Last man stands</b> (league and cup): when everyone else is out, the last batter bats on alone and always keeps the strike. The innings ends when every batter is out.</li>
        <li><b>City clubs</b>: 21 clubs of 6 players (Dresden joined as the 21st). Every club plays both competitions with the same squad: the <b>Städteliga</b> (three divisions of 7, one club rests each round; the top of each table is champion, with no semifinals or final (seasons before this change still had them); 2 up, 2 down by the table) and the <b>Städtepokal</b> (7 groups of 3; the top 2 of each group and the 2 best third-placed clubs reach the Round of 16, then quarterfinals, semifinals and the final). Both competitions are one season: the draft opens when both are finished. Seasons started before Dresden joined keep their old format (18 clubs in divisions of 6, 20 in the cup).</li>
        <li><b>Award ceremony</b>: after the last match of a season a ceremony opens before the draft. For the 1., 2. and 3. Liga and the Städtepokal: champion, runner-up, player of the competition, best batter (most runs) and best bowler (most wickets). Then promoted and relegated clubs, moments of the season (highest score, best bowling, fastest fifty, closest finish), Golden Bat and Golden Ball (all competitions together), Club of the Season (biggest climb in the club ranking), the Double, the Team of the Season (2 batters, 2 all-rounders, 2 bowlers and a captain) and the Player of the Season. Winners keep a badge on their player card; History has a Hall of Fame and every ceremony can be watched again.</li>
        <li><b>Club ranking</b>: every club started at 1000 points. After each Städteliga or Städtepokal match the winner takes points from the loser: more for beating a stronger club, a little more for a big win, more in semifinals and finals. From Season ${(state.db && state.db.clubs && state.db.clubs.rankResetFrom) || 'next'} on, every club goes back to 1000 when a new season starts; clubs on equal points keep the order they finished in last season. The ▲/▼ arrow shows how many places a club moved since the start of the current round.</li>
        <li><b>Team of the Round</b> ⭐: after every Städteliga round (all three divisions) and every Städtepokal round, the 2 best batters, 2 best all-rounders and 2 best bowlers by Player of the Match points.</li>
        <li><b>Derbies</b> 🔥: neighbouring clubs (Nordderby Hamburg v Bremen, Rheinderby Köln v Düsseldorf, Sachsenderby Leipzig v Dresden and more) get a derby tag and a head-to-head record. Only a label: the match plays the same.</li>
        <li><b>Banners</b>: thirties, fifties, hat-tricks (3 wickets in 3 balls by one bowler) and 3+ wicket hauls get a banner with the player's name and numbers.</li>
        <li><b>Openers don't bowl</b> (league and cup): the two best batters open and never bowl. The other 4 share the overs (Städteliga 5, Städtepokal 6), max 2 each, never two in a row. A bowler's second over is bowled tired: −30 bowling rating for that over.</li>
        <li><b>Form</b> 🔥 ❄️: a player's last 5 matches compared with their career average give up to ±4 rating points for the next match. It's temporary and fades as new matches are played.</li>
        <li><b>The draft</b> (between seasons): each club keeps its 2 best performers of the season (Städteliga and Städtepokal together), shown one keeper at a time; everyone else is drafted, revealed one round at a time with each player's last Städteliga and Städtepokal numbers. A draft rating (overall rating ±15 for last season's performance) decides who goes first; the weakest squad picks first, snake order. Draft ratings only count for the draft.</li>
        <li><b>Städtepokal</b>: 6 players, 6 overs. A batter retires not out after 12 balls. Retired batters come back in only when everyone else is out or retired.</li>
        <li><b>Extras</b>: wides (~3%) and no-balls (~0.7%). A no-ball gives a <b>free hit</b>: 30% four, 30% six, 20% single, 15% dot, 5% run-out (the only way to get out). Run-outs happen only on a free hit.</li>
      </ul>
      <p><b>Keys:</b> Q / W / E bowling plan · 1 / 2 / 3 shot · Space bowls.</p>
      <div style="margin-top:14px"><button class="primary" id="btn-close-rules">Got it</button></div>
    </div>`;
    modal.hidden = false;
    document.getElementById('btn-close-rules').onclick = () => {
      modal.hidden = true;
      if (state.screen === 'play' && E.needsBowler(state.match) && !inn().done) openBowlerPicker();
    };
  }
  document.getElementById('btn-rules').onclick = openRules;

  // ======================= STORAGE =======================
  const LS_KEY = 'cricket-dice-db';
  state.savedIds = new Set();   // match ids already in the online database
  state.compHash = {};          // last saved version of each competition (online mode)

  // ---------- Profiles (online mode) ----------
  const PROF_KEY = 'cricket-dice-profile';
  state.profile = null;      // { id, name, pin }
  state.profiles = [];       // [{ id, name }]
  state.legacy = false;      // history saved before profiles existed

  const authHeaders = () => state.profile ? { 'x-profile': state.profile.id, 'x-pin': state.profile.pin } : {};
  function rememberProfile(p) { try { localStorage.setItem(PROF_KEY, JSON.stringify(p)); } catch (_) { /* memory only */ } }
  function rememberedProfile() { try { return JSON.parse(localStorage.getItem(PROF_KEY) || 'null'); } catch (_) { return null; } }
  function forgetProfile() { try { localStorage.removeItem(PROF_KEY); } catch (_) { /* ignore */ } }

  async function api(path, opts) {
    const res = await fetch(path, { cache: 'no-store', ...(opts || {}), headers: { 'Content-Type': 'application/json', ...authHeaders(), ...((opts && opts.headers) || {}) } });
    let j = null;
    try { j = await res.json(); } catch (_) { j = null; }
    return { res, j };
  }

  // ---------- Offline copy (online mode) ----------
  // Every save is first written to this device (IndexedDB). If the internet is gone the game
  // carries on; the copy is marked "waiting to sync" and uploaded as soon as the connection is back.
  const IDB_NAME = 'cricket-dice', IDB_STORE = 'offline';
  let idbP = null;
  function idb() {
    if (!idbP) idbP = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) { reject(new Error('no indexedDB')); return; }
      const r = indexedDB.open(IDB_NAME, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(IDB_STORE);
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    return idbP;
  }
  async function idbGet(key) {
    try {
      const d = await idb();
      return await new Promise((res, rej) => { const q = d.transaction(IDB_STORE).objectStore(IDB_STORE).get(key); q.onsuccess = () => res(q.result || null); q.onerror = () => rej(q.error); });
    } catch (_) { return null; }
  }
  async function idbSet(key, val) {
    try {
      const d = await idb();
      await new Promise((res, rej) => { const t = d.transaction(IDB_STORE, 'readwrite'); t.objectStore(IDB_STORE).put(val, key); t.oncomplete = res; t.onerror = () => rej(t.error); });
      return true;
    } catch (_) { return false; }
  }
  const offlineKey = () => 'db:' + (state.profile ? state.profile.id : '');
  state.unsynced = false;     // results on this device that are not online yet
  state.offline = false;      // last attempt to reach the database failed

  function writeOfflineCopy(dirty) {
    if (state.store !== 'cloud' || !state.profile || !state.db) return Promise.resolve(false);
    state.unsynced = dirty;
    return idbSet(offlineKey(), {
      db: state.db, dirty, savedAt: Date.now(),
      savedIds: [...state.savedIds], compHash: state.compHash, pendingDeletes: state.pendingDeletes || [],
    });
  }
  function useOfflineCopy(copy) {
    state.db = copy.db;
    state.savedIds = new Set(copy.savedIds || []);
    state.compHash = copy.compHash || {};
    state.pendingDeletes = copy.pendingDeletes || [];
    state.unsynced = !!copy.dirty;
  }
  const unsyncedCount = () => state.db ? state.db.matches.filter(m => !state.savedIds.has(m.id)).length : 0;

  // Try to upload whatever is waiting; called when the connection comes back and every 30 s
  let syncing = false;
  async function syncNow(quiet) {
    if (syncing || state.store !== 'cloud' || !state.profile || !state.db || !state.unsynced) return;
    if (navigator.onLine === false) return;
    syncing = true;
    const n = unsyncedCount();
    try {
      const ok = await saveCloud({ quiet: true });
      if (ok && !state.unsynced) {
        showToast(n ? `Back online: ${n} match${n === 1 ? '' : 'es'} synced` : 'Back online: synced');
        if (state.screen === 'home') render();
      } else if (!quiet && state.offline) showToast('Still offline. Your results are safe on this device.', true);
    } finally { syncing = false; }
  }
  window.addEventListener('online', () => syncNow(true));
  document.addEventListener('click', e => { if (e.target && e.target.id === 'btn-sync-now') { e.preventDefault(); syncNow(false); } });
  // Keep the app's files on the device so the site also opens without internet
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) syncNow(true); });
  setInterval(() => syncNow(true), 30000);

  async function boot() {
    renderLoading();
    let db = null;
    try {
      const res = await fetch('api/db?part=profiles', { cache: 'no-store' });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('json')) throw new Error('no server');
      const j = await res.json();
      if (j && j.error) { renderLoadError(j.error); return; }
      if (!res.ok) throw new Error('no server');
      if (j && j.storage === 'mongo') {
        state.store = 'cloud';
        state.profiles = j.profiles || [];
        state.legacy = !!j.legacy;
        const saved = rememberedProfile();
        if (saved && state.profiles.some(p => p.id === saved.id)) { state.profile = saved; if (await openProfile()) return; }
        showProfiles();
        return;
      }
      state.store = 'server';
      db = j;
    } catch (e) {
      // No connection, but this device has an online profile's offline copy: play on with that
      const saved = rememberedProfile();
      if (saved) {
        state.profile = saved;
        state.store = 'cloud';
        const copy = await idbGet(offlineKey());
        if (copy && copy.db) { openOfflineCopy(copy); return; }
        state.store = 'local'; state.profile = null;
      }
      state.store = 'local';
      try { db = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (_) { db = null; }
    }
    if (!db || !db.players) { db = C.newDB(); state.db = db; await save(); }
    state.db = db;
    if (!db.stats || !Object.keys(db.stats).length) db.stats = C.computeStats(db);
    if (C.migrate(db) | C.refreshEmptyOldSeason(db) | C.upgradeLeaguePlayoffs(db)) await save();
    restoreLive();
    render();
  }

  // Load the logged-in profile's history; returns false if the PIN no longer works
  function openOfflineCopy(copy) {
    useOfflineCopy(copy);
    state.offline = true;
    if (!state.db.stats || !Object.keys(state.db.stats).length) state.db.stats = C.computeStats(state.db);
    state.match = null; state.ctx = null;
    restoreLive();
    state.screen = 'home';
    document.querySelector('.mainnav').hidden = false;
    updateProfileButton();
    render();
    showToast('Offline: playing with the copy on this device. It syncs when you are back online.');
  }

  async function openProfile() {
    renderLoading();
    const copy = await idbGet(offlineKey());
    let res, j;
    try { ({ res, j } = await api('api/db?part=core')); }
    catch (e) {
      if (copy && copy.db) { openOfflineCopy(copy); return true; }
      renderLoadError('No internet connection, and this device has no offline copy of this profile yet.'); return true;
    }
    if (res.status === 401) { forgetProfile(); state.profile = null; return false; }
    if (!res.ok || !j) {
      if (copy && copy.db) { openOfflineCopy(copy); return true; }
      renderLoadError((j && j.error) || 'The database did not answer.'); return true;
    }
    state.offline = false;
    state.savedIds = new Set(); state.compHash = {};
    let db;
    try {
      if (copy && copy.dirty && copy.db) {
        // this device has results that never reached the database: keep them and upload them now
        useOfflineCopy(copy);
        db = state.db;
        // ...but if this device's copy is missing saved matches, take them from the database too
        if (!j.empty && (j.matchCount || 0) > db.matches.filter(m => state.savedIds.has(m.id)).length) {
          const online = await fetchAllMatches(j.matchCount);
          const have = new Set(db.matches.map(m => m.id));
          const missing = online.filter(m => !have.has(m.id));
          if (missing.length) db.matches = missing.concat(db.matches).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
          for (const m of online) state.savedIds.add(m.id);
        }
      } else if (j.empty) { db = C.newDB(); state.db = db; await save(); }
      else db = await loadCloud(j);
    } catch (e) { renderLoadError(e.message); return true; }
    state.db = db;
    // career numbers are always worked out again from the scorecards, so they can never drift
    db.stats = C.computeStats(db);
    if (C.migrate(db) | C.refreshEmptyOldSeason(db) | C.upgradeLeaguePlayoffs(db)) await save();
    state.match = null; state.ctx = null;
    restoreLive();
    state.screen = 'home';
    updateProfileButton();
    render();
    if (state.unsynced) syncNow(true); else writeOfflineCopy(false);
    return true;
  }

  function updateProfileButton() {
    const b = document.getElementById('btn-profile');
    if (!b) return;
    b.hidden = !(state.store === 'cloud' && state.profile);
    if (state.profile) b.innerHTML = `<span class="avatar sm" style="background:${profileColor(state.profile.id)}">${esc(state.profile.name[0].toUpperCase())}</span>${esc(state.profile.name)} · Switch`;
  }

  function profileColor(id) {
    let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) % 360;
    return `hsl(${h} 55% 50%)`;
  }

  function switchProfile() {
    const go = () => { forgetProfile(); state.profile = null; state.db = null; state.match = null; state.ctx = null; updateProfileButton(); refreshProfiles(); };
    if (liveMatchInProgress()) {
      confirmBox({ title: 'Leave this match?', text: 'The match in progress has not finished, so it will not be saved.', ok: 'Switch profile', onOk: go });
    } else go();
  }

  async function refreshProfiles() {
    renderLoading();
    const { j } = await api('api/db?part=profiles');
    state.profiles = (j && j.profiles) || [];
    state.legacy = !!(j && j.legacy);
    showProfiles();
  }

  function showProfiles(selectedId, msg) {
    state.screen = 'profiles';
    document.querySelector('.mainnav').hidden = true;
    const sel = selectedId || (state.profiles.length ? null : 'new');
    const cards = state.profiles.map(p => `<button class="profile-card ${sel === p.id ? 'selected' : ''}" data-prof="${p.id}">
        <span class="avatar" style="background:${profileColor(p.id)}">${esc(p.name[0].toUpperCase())}</span><span class="pname-big">${esc(p.name)}</span></button>`).join('');
    let form = '';
    if (sel === 'new') {
      form = `<form id="new-prof" class="prof-form">
        <h2>New profile</h2>
        <label for="np-name">Name</label><input id="np-name" maxlength="24" autocomplete="off" placeholder="e.g. Zillur" required>
        <div class="pin-row">
          <div><label for="np-pin">PIN (4–8 digits)</label><input id="np-pin" type="password" inputmode="numeric" pattern="[0-9]{4,8}" autocomplete="new-password" required></div>
          <div><label for="np-pin2">Repeat PIN</label><input id="np-pin2" type="password" inputmode="numeric" pattern="[0-9]{4,8}" autocomplete="new-password" required></div>
        </div>
        ${state.legacy ? `<label class="check"><input type="checkbox" id="np-claim"> Move the history already saved online into this profile</label>
        <div id="np-claim-box" hidden><label for="np-old">Old passcode (SAVE_PASSCODE in Vercel)</label><input id="np-old" type="password" autocomplete="off"></div>` : ''}
        <p class="form-msg" id="prof-msg">${esc(msg || '')}</p>
        <div class="btn-row" style="justify-content:flex-start"><button class="primary" type="submit">Create profile</button>${state.profiles.length ? '<button class="secondary" type="button" id="np-cancel">Cancel</button>' : ''}</div>
        <p class="muted note">Each profile has its own seasons, history and player stats. Anyone with the website link can create a profile; only the PIN opens it.</p>
      </form>`;
    } else if (sel) {
      const p = state.profiles.find(x => x.id === sel);
      form = `<form id="login-prof" class="prof-form">
        <h2>Hi ${esc(p.name)}</h2>
        <label for="lp-pin">Your PIN</label>
        <input id="lp-pin" type="password" inputmode="numeric" autocomplete="current-password" required>
        <label class="check"><input type="checkbox" id="lp-remember" checked> Keep me logged in on this device</label>
        <p class="form-msg" id="prof-msg">${esc(msg || '')}</p>
        <div class="btn-row" style="justify-content:flex-start"><button class="primary" type="submit">Open</button></div>
      </form>`;
    }
    app.innerHTML = `<section class="profiles">
      <div class="setup-hero"><h1>Who's playing?</h1><p>Each profile keeps its own seasons, history and player stats.</p></div>
      <div class="profile-grid">${cards}<button class="profile-card add ${sel === 'new' ? 'selected' : ''}" data-prof="new"><span class="avatar add">+</span><span class="pname-big">New profile</span></button></div>
      ${form ? `<div class="panel prof-panel">${form}</div>` : ''}
    </section>`;
    app.querySelectorAll('[data-prof]').forEach(b => b.onclick = () => showProfiles(b.dataset.prof));
    const setMsg = t => { const m = document.getElementById('prof-msg'); if (m) m.textContent = t; };

    const lf = document.getElementById('login-prof');
    if (lf) {
      const pinIn = document.getElementById('lp-pin'); pinIn.focus();
      lf.onsubmit = async e => {
        e.preventDefault();
        setMsg('Checking…');
        const pin = pinIn.value.trim();
        const { res, j } = await api('api/db?action=login', { method: 'POST', body: JSON.stringify({ profile: sel, pin }) });
        if (!res.ok) { setMsg((j && j.error) || 'Could not log in.'); pinIn.value = ''; pinIn.focus(); return; }
        state.profile = { id: j.profile.id, name: j.profile.name, pin };
        if (document.getElementById('lp-remember').checked) rememberProfile(state.profile); else forgetProfile();
        await openProfile();
      };
    }

    const nf = document.getElementById('new-prof');
    if (nf) {
      document.getElementById('np-name').focus();
      const claim = document.getElementById('np-claim');
      if (claim) claim.onchange = () => { document.getElementById('np-claim-box').hidden = !claim.checked; };
      const cancel = document.getElementById('np-cancel'); if (cancel) cancel.onclick = () => showProfiles();
      nf.onsubmit = async e => {
        e.preventDefault();
        const name = document.getElementById('np-name').value.trim();
        const pin = document.getElementById('np-pin').value.trim();
        if (!/^\d{4,8}$/.test(pin)) { setMsg('The PIN must be 4 to 8 digits.'); return; }
        if (pin !== document.getElementById('np-pin2').value.trim()) { setMsg('The two PINs are different.'); return; }
        const body = { name, pin };
        if (claim && claim.checked) { body.claimLegacy = true; body.legacyPasscode = document.getElementById('np-old').value; }
        setMsg('Creating…');
        const { res, j } = await api('api/db?action=create-profile', { method: 'POST', body: JSON.stringify(body) });
        if (!res.ok) { setMsg((j && j.error) || 'Could not create the profile.'); return; }
        state.profile = { id: j.profile.id, name: j.profile.name, pin };
        rememberProfile(state.profile);
        if (j.moved) showToast(`Moved ${j.moved} saved matches into ${j.profile.name}`);
        await openProfile();
      };
    }
  }

  // All saved scorecards, in pages of 100. A page that fails is tried again; if some still can't be
  // loaded the app stops instead of carrying on with a partial history (which would show wrong
  // career numbers and save them).
  async function fetchAllMatches(count) {
    const matches = [];
    let fails = 0;
    while (matches.length < count) {
      const { res, j } = await api(`api/db?part=matches&skip=${matches.length}&limit=100`).catch(() => ({ res: { ok: false }, j: null }));
      if (!res.ok || !j || !j.matches) { if (++fails >= 4) break; await new Promise(r => setTimeout(r, 700 * fails)); continue; }
      if (!j.matches.length) break;
      matches.push(...j.matches); fails = 0;
    }
    if (matches.length < count) throw new Error(`Only ${matches.length} of your ${count} saved matches could be loaded. Nothing was changed. Please reload the page.`);
    return matches;
  }
  async function loadCloud(core) {
    const matches = await fetchAllMatches(core.matchCount);
    const db = { ...core.meta, competitions: core.competitions, matches, stats: core.stats };
    state.savedIds = new Set(matches.map(m => m.id));
    for (const comp of db.competitions) state.compHash[comp.id] = JSON.stringify(comp);
    return db;
  }

  function renderLoadError(msg) {
    app.innerHTML = `<div class="panel" style="margin-top:20px"><h2>Can't reach the database</h2>
      <p class="muted">${esc(msg)}</p>
      ${/saved matches could be loaded/.test(msg) ? '<button class="primary" onclick="location.reload()">Reload</button>' : '<p class="muted">Check MONGODB_URI in your Vercel project settings, and that Atlas Network Access allows 0.0.0.0/0. Then redeploy and reload this page.</p>'}</div>`;
  }

  function sessionExpired() {
    forgetProfile();
    state.saveMsg = 'Not saved: this profile\'s PIN was not accepted. Log in again.';
    showToast(state.saveMsg, true);
  }

  async function saveCloud(opts) {
    const db = state.db;
    const quiet = opts && opts.quiet;
    if (!state.profile) { state.saveMsg = 'Not saved: no profile is open.'; return false; }
    await writeOfflineCopy(true);           // safe on this device first, whatever happens next
    const competitions = [];
    db.competitions.forEach((comp, i) => {
      const s = JSON.stringify(comp);
      if (state.compHash[comp.id] !== s) competitions.push({ ...comp, seq: i });
    });
    const matches = [];
    db.matches.forEach((m, i) => { if (!state.savedIds.has(m.id)) matches.push({ ...m, seq: i }); });
    const meta = { app: db.app, version: db.version, cupVersion: db.cupVersion, clubs: db.clubs || null, createdAt: db.createdAt, players: db.players, teams: db.teams };
    try {
      const deleteCompetitions = (state.pendingDeletes || []).slice();
      let res, j;
      try { ({ res, j } = await api('api/db', { method: 'POST', body: JSON.stringify({ mode: 'save', baseRev: db.rev || 0, meta, competitions, matches, stats: db.stats, deleteCompetitions }) })); }
      catch (netErr) { res = null; }
      if (!res || res.status >= 500) {
        // no internet (or the database is down): keep playing, sync later
        state.offline = true;
        state.saveMsg = 'Offline: saved on this device. It will sync when you are back online.';
        if (!quiet) showToast('Offline: saved on this device, will sync later');
        return true;
      }
      state.offline = false;
      if (res.status === 401) { sessionExpired(); return false; }
      if (res.status === 409) return await resolveConflict(quiet);
      if (!res.ok) throw new Error((j && j.error) || 'save failed');
      db.rev = j.rev;
      state.pendingDeletes = (state.pendingDeletes || []).filter(id => !deleteCompetitions.includes(id));
      for (const m of matches) state.savedIds.add(m.id);
      for (const comp of db.competitions) state.compHash[comp.id] = JSON.stringify(comp);
      await writeOfflineCopy(false);
      state.saveMsg = `Saved to ${state.profile.name}'s history.`;
      if (!quiet) showToast('Saved online');
      return true;
    } catch (e) {
      state.saveMsg = 'Could not save online: ' + e.message + '. It stays on this device and will be tried again.';
      if (!quiet) showToast(state.saveMsg, true);
      return true;
    }
  }

  // Someone saved from another device since this one last synced. If the online copy has nothing
  // this device lacks, upload on top of it. Otherwise ask which version to keep.
  async function resolveConflict(quiet) {
    let core, matches = [];
    try {
      const r = await api('api/db?part=core');
      if (!r.res.ok || !r.j || r.j.empty) return true;
      core = r.j;
      while (matches.length < core.matchCount) {
        const p = await api(`api/db?part=matches&skip=${matches.length}&limit=300`);
        if (!p.res.ok || !p.j || !p.j.matches || !p.j.matches.length) break;
        matches.push(...p.j.matches);
      }
    } catch (_) { state.offline = true; return true; }
    const db = state.db;
    const localById = new Map(db.matches.map(m => [m.id, m]));
    const dropped = new Set(state.pendingDeletes || []);
    // online matches this device doesn't have, or the same fixture played differently on another device
    const onlineOnly = matches.filter(m => {
      if (dropped.has(m.compId)) return false;
      const mine = localById.get(m.id);
      return !mine || (mine.date !== m.date && !state.savedIds.has(m.id));
    });
    if (!onlineOnly.length) {
      // the online copy is older than this device: rebase and upload the difference
      state.savedIds = new Set(matches.map(m => m.id));
      state.compHash = {};
      for (const comp of core.competitions) { const { seq, ...rest } = comp; state.compHash[comp.id] = JSON.stringify(rest); }
      db.rev = core.meta.rev;
      return saveCloud({ quiet });
    }
    // both devices played different matches: the person decides
    const online = { ...core.meta, competitions: core.competitions, matches, stats: core.stats };
    const mine = unsyncedCount();
    modalCard.innerHTML = `<h2>Two versions of your history</h2>
      <p class="muted" style="font-size:14px;line-height:1.5">This device has ${mine} match${mine === 1 ? ' that is' : 'es that are'} not online yet, and another device saved ${onlineOnly.length} match${onlineOnly.length === 1 ? '' : 'es'} that this device doesn't have (or played differently). Which version should be kept?</p>
      <div class="btn-row" style="justify-content:flex-start;margin-top:14px;flex-wrap:wrap">
        <button class="primary" id="cf-mine">Keep this device's version</button>
        <button class="secondary" id="cf-online">Use the online version</button>
      </div>`;
    modal.hidden = false;
    document.getElementById('cf-online').onclick = async () => {
      modal.hidden = true;
      state.db = online; online.rev = core.meta.rev;
      if (!online.stats || !Object.keys(online.stats).length) online.stats = C.computeStats(online);
      state.savedIds = new Set(matches.map(m => m.id));
      state.compHash = {}; for (const comp of online.competitions) state.compHash[comp.id] = JSON.stringify(comp);
      state.pendingDeletes = [];
      await writeOfflineCopy(false);
      state.screen = 'home'; render(); showToast('Using the online version');
    };
    document.getElementById('cf-mine').onclick = async () => {
      modal.hidden = true;
      const d = state.db;
      const { res, j } = await api('api/db', { method: 'POST', body: JSON.stringify({ mode: 'replace',
        meta: { app: d.app, version: d.version, cupVersion: d.cupVersion, clubs: d.clubs || null, createdAt: d.createdAt, players: d.players, teams: d.teams },
        competitions: d.competitions.map((c, i) => ({ ...c, seq: i })), matches: d.matches.map((m, i) => ({ ...m, seq: i })), stats: d.stats }) }).catch(() => ({ res: null }));
      if (!res || !res.ok) { showToast('Could not upload. Your results stay on this device; try again later.', true); return; }
      d.rev = j.rev; state.pendingDeletes = [];
      state.savedIds = new Set(d.matches.map(m => m.id));
      state.compHash = {}; for (const comp of d.competitions) state.compHash[comp.id] = JSON.stringify(comp);
      await writeOfflineCopy(false);
      render(); showToast("This device's version is online now");
    };
    return true;
  }

  function confirmBox({ title, text, ok, danger, typeWord, onOk }) {
    modalCard.innerHTML = `<h2>${esc(title)}</h2>
      <p class="muted" style="font-size:14px;line-height:1.5">${esc(text)}</p>
      ${typeWord ? `<label class="muted" for="confirm-word" style="font-size:13px">Type <b>${typeWord}</b> to confirm</label><input id="confirm-word" class="confirm-word" autocomplete="off">` : ''}
      <div class="btn-row" style="justify-content:flex-start;margin-top:14px">
        <button class="primary ${danger ? 'danger' : ''}" id="cb-ok" ${typeWord ? 'disabled' : ''}>${esc(ok)}</button>
        <button class="secondary" id="cb-cancel">Cancel</button>
      </div>`;
    modal.hidden = false;
    const okBtn = document.getElementById('cb-ok');
    if (typeWord) {
      const w = document.getElementById('confirm-word');
      w.focus();
      w.oninput = () => { okBtn.disabled = w.value.trim().toUpperCase() !== typeWord; };
    }
    document.getElementById('cb-cancel').onclick = () => { modal.hidden = true; };
    okBtn.onclick = () => { modal.hidden = true; onOk(); };
  }

  async function resetHistory() {
    const old = state.db;
    const fresh = C.newDB();
    if (state.store === 'cloud') {
      try {
        const { res, j } = await api('api/db', {
          method: 'POST',
          body: JSON.stringify({ mode: 'replace', meta: { app: fresh.app, version: fresh.version, cupVersion: fresh.cupVersion, clubs: null, createdAt: fresh.createdAt, players: fresh.players, teams: fresh.teams }, competitions: [], matches: [], stats: C.computeStats(fresh) }),
        });
        if (res.status === 401) { sessionExpired(); return; }
        if (!res.ok) throw new Error((j && j.error) || 'reset failed');
        fresh.rev = j.rev;
      } catch (e) { showToast('Reset failed: ' + e.message, true); return; }
      state.savedIds = new Set(); state.compHash = {};
      state.db = fresh;
    } else {
      fresh.rev = old.rev || 0;   // local server checks the revision
      state.db = fresh;
      if (!(await save())) { state.db = old; return; }
    }
    state.db.stats = C.computeStats(state.db);
    state.match = null; state.ctx = null;
    state.screen = 'home';
    render();
    showToast('History reset. All players start from zero.');
  }

  function downloadHistory() {
    const blob = new Blob([JSON.stringify(state.db, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'history.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  async function save() {
    const db = state.db;
    if (state.store === 'cloud') return saveCloud();
    if (state.store === 'server') {
      try {
        const res = await fetch('api/db', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...db, baseRev: db.rev || 0 }) });
        if (res.status === 409) { state.saveMsg = 'Not saved: newer results were saved from another device. Reload the page to get them.'; showToast(state.saveMsg, true); return false; }
        if (!res.ok) throw new Error('save failed');
        const j = await res.json();
        db.rev = j.rev;
        state.saveMsg = 'Saved to data/history.json on your computer.';
        showToast('Saved to your computer');
        return true;
      } catch (e) {
        state.saveMsg = 'Could not reach your computer. Is npm start still running?';
        showToast(state.saveMsg, true);
        return false;
      }
    }
    try { localStorage.setItem(LS_KEY, JSON.stringify(db)); state.saveMsg = 'Saved in this browser only.'; } catch (e) { state.saveMsg = 'Could not save in this browser.'; }
    return true;
  }

  let toastTimer = null;
  function showToast(msg, bad) {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.className = 'toast show' + (bad ? ' bad' : '');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.className = 'toast'; }, bad ? 6000 : 1800);
  }

  document.getElementById('btn-profile').onclick = switchProfile;

  function renderLoading() {
    if (state.store === 'cloud' && !state.db) document.querySelector('.mainnav').hidden = true; app.innerHTML = '<div class="panel" style="margin-top:20px">Loading your history…</div>'; }

  function storeBanner() {
    if (state.store === 'server') return `<div class="store ok">● Saving to <b>data/history.json</b> on your computer</div>`;
    if (state.store === 'cloud') {
      const n = unsyncedCount(), who = esc(state.profile ? state.profile.name : '');
      if (state.unsynced) return `<div class="store warn">● ${state.offline ? 'Offline' : 'Not synced yet'} · profile <b>${who}</b> · ${n ? `${n} match${n === 1 ? '' : 'es'}` : 'changes'} saved on this device, will sync automatically <button class="link-btn" id="btn-sync-now">Sync now</button></div>`;
      return `<div class="store ok">● Saving online · profile <b>${who}</b></div>`;
    }
    return `<div class="store warn">● Not connected to your computer. Results are kept in this browser only. To save to your Mac, run <code>npm start</code> and open the address it prints.</div>`;
  }

  // ======================= NAV & LOOKUPS =======================
  function navKey() {
    if (state.screen === 'comp' || state.screen === 'transfers') return state.compKind;
    if (['setup', 'toss', 'play', 'break', 'result'].includes(state.screen)) return state.ctx ? compById(state.ctx.compId).kind : 'friendly';
    return state.screen;
  }
  document.querySelectorAll('[data-nav]').forEach(b => b.onclick = () => {
    if (!state.db) return;
    const k = b.dataset.nav;
    if (k === 'league' || k === 'cup' || k === 'liga') openComp(k);
    else if (k === 'friendly') {
      const live = state.match && !state.ctx && state.match.innings.length && !state.match.result;
      if (live) { resumeLive(); return; }
      state.screen = 'setup';
      render();
    }
    else { state.screen = k; render(); }
  });
  function openComp(kind) { state.compKind = kind; state.screen = 'comp'; render(); }
  const compById = id => state.db.competitions.find(c => c.id === id);
  const fixtureById = ctx => compById(ctx.compId).fixtures.find(f => f.id === ctx.fixtureId);
  const pmap = () => C.playerMap(state.db);
  const tname = (kind, id) => C.teamOf(state.db, kind, id).name;
  const tcolor = (kind, id) => C.teamOf(state.db, kind, id).color;
  const chipTeam = (kind, id) => `<span class="tchip" data-team="${kind}:${id}" role="button" tabindex="0"><span class="dot" style="background:${tcolor(kind, id)}"></span>${esc(tname(kind, id))}</span>`;

  // ======================= ACHIEVEMENT BANNERS =======================
  // A banner slides in at the top for every milestone: name and the numbers. Tap to open the player.
  const bannerQ = [];
  let bannerOn = false;
  function pushBanner(b) { if (!b) return; bannerQ.push(b); if (!bannerOn) nextBanner(); }
  function nextBanner() {
    let el = document.getElementById('ach');
    const b = bannerQ.shift();
    if (!b) { bannerOn = false; if (el) el.hidden = true; return; }
    bannerOn = true;
    if (!el) { el = document.createElement('div'); el.id = 'ach'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.hidden = false;
    el.className = 'ach ' + (b.cls || '');
    el.innerHTML = b.html + `<button class="ach-x" aria-label="Close">×</button>`;
    void el.offsetWidth; el.classList.add('in');
    let t = null;
    const done = () => { clearTimeout(t); el.onclick = null; el.classList.remove('in'); setTimeout(nextBanner, 320); };
    t = setTimeout(done, b.ms || 9200);
    el.onclick = e => {
      done();
      if (e.target.closest('.ach-x')) return;
      const pl = e.target.closest('[data-player]');
      if (pl && pmap()[pl.dataset.player]) openPlayer(pl.dataset.player);
      else if (b.open) b.open();
    };
  }
  function playerBanner(icon, kicker, pid, stat, sub, name) {
    const p = pid ? pmap()[pid] : null;
    const nm = p ? p.name : name || '';
    return {
      cls: 'one',
      html: `<div class="ach-icon">${icon}</div>
        <div class="ach-body"><div class="ach-kick">${esc(kicker)}</div>
        <div class="ach-name">${esc(nm)}</div>
        <div class="ach-stat">${stat}</div>${sub ? `<div class="ach-sub">${sub}</div>` : ''}</div>`,
      open: p ? () => openPlayer(pid) : null,
    };
  }
  // banners for one delivery of a match being played
  function ballBanners(ev, I) {
    const out = [], m = state.match;
    if (!ev || !I) return out;
    const bt = m.teams[I.bat], bw = m.teams[I.bowl];
    if (ev.milestone && ev.batIdx !== undefined) {
      const s = I.batters[ev.batIdx], p = bt.players[ev.batIdx];
      out.push(playerBanner(ev.milestone === 50 ? '🔥' : '⚡', ev.milestone === 50 ? 'FIFTY!' : 'THIRTY!', p.pid, `<b>${s.runs}${s.out ? '' : '*'}</b> off ${s.balls} balls · ${s.fours}×4 · ${s.sixes}×6`, `${esc(bt.name)} v ${esc(bw.name)} · reached it off ${s['b' + ev.milestone]} balls`, p.name));
    }
    if ((ev.hatTrick || ev.haul) && ev.bowlIdx !== undefined && ev.bowlIdx !== null) {
      const s = I.bowlers[ev.bowlIdx], p = bw.players[ev.bowlIdx];
      const fig = `<b>${s.wkts}/${s.runs}</b> off ${E.oversStr(s.balls)} ov`;
      if (ev.hatTrick) out.push(playerBanner('🎩', 'HAT-TRICK!', p.pid, fig, `Three wickets in three balls for ${esc(bw.name)}`, p.name));
      else out.push(playerBanner('🎯', `${ev.haul}-WICKET HAUL!`, p.pid, fig, `${esc(bw.name)} v ${esc(bt.name)}`, p.name));
    }
    return out;
  }
  // banners for a recorded match: the best performances in it
  function matchHighlights(dbm) {
    const list = [];
    if (!dbm) return list;
    const kind = dbm.comp === 'liga' ? 'cup' : dbm.comp;
    const tn = id => { const t = C.teamOf(state.db, kind, id); return t ? t.name : id; };
    for (const I of dbm.innings) {
      const opp = dbm.teams.find(t => t !== I.team);
      for (const b of I.batting) if (b.r >= 50) list.push({ score: 100 + b.r, b: playerBanner('🔥', 'FIFTY!', b.pid, `<b>${b.r}${b.out ? '' : '*'}</b> off ${b.b} balls · ${b.f4}×4 · ${b.s6}×6`, `${esc(tn(I.team))} v ${esc(tn(opp))}`) });
      for (const w of I.bowling) {
        if (w.ht) list.push({ score: 200 + w.w, b: playerBanner('🎩', 'HAT-TRICK!', w.pid, `<b>${w.w}/${w.r}</b> off ${E.oversStr(w.balls)} ov`, `${esc(tn(opp))} v ${esc(tn(I.team))}`) });
        else if (w.w >= 3) list.push({ score: 100 + w.w * 20 - w.r / 10, b: playerBanner('🎯', `${w.w}-WICKET HAUL!`, w.pid, `<b>${w.w}/${w.r}</b> off ${E.oversStr(w.balls)} ov`, `${esc(tn(opp))} v ${esc(tn(I.team))}`) });
      }
    }
    return list;
  }
  function pomBanner(dbm) {
    if (!dbm || !dbm.motm) return null;
    return playerBanner('⭐', 'PLAYER OF THE MATCH', dbm.motm, esc(C.figuresLine(dbm.innings, dbm.motm)), esc(dbm.result));
  }

  // ======================= DERBIES / TEAM OF THE ROUND =======================
  function derbyTag(a, b) { const d = C.derbyOf(a, b); return d ? `<span class="derby-tag">🔥 ${esc(d)}</span>` : ''; }
  function h2hLine(kind, a, b) {
    if (kind !== 'liga' && kind !== 'cup') return '';
    const h = C.headToHead(state.db, a, b);
    if (!h.played) return `<div class="h2h-line">Head-to-head: <b>first meeting</b> of these two clubs</div>`;
    const t = h.played - h.a - h.b;
    return `<div class="h2h-line">Head-to-head: <b>${esc(tname(kind, a))} ${h.a}</b> – <b>${h.b} ${esc(tname(kind, b))}</b>${t ? ` · ${t} tied` : ''}${h.last && h.last.result ? `<br>Last meeting: <button class="link-btn h2h-last" data-match="${h.last.id}">${esc(h.last.result)}</button>` : ''}</div>`;
  }
  const ROLE_TAG = { bat: 'BAT', ar: 'AR', bowl: 'BOWL' };
  function totrCardHTML(T, head) {
    const pm = pmap();
    const line = x => [x.balls || x.runs ? `${x.runs} (${x.balls})` : '', x.ballsBowled ? `${x.wkts}/${x.rc}` : ''].filter(Boolean).join(' · ');
    return `<div class="totr">
      ${head ? `<div class="totr-head"><b>${esc(T.round.label)}</b><span class="muted">${esc(T.comp.name)} S${T.comp.season}</span></div>` : ''}
      <ul class="totr-list">${T.players.map(x => `<li class="${x === T.star ? 'star' : ''}">
        <div class="totr-info"><button class="plink" data-player="${x.pid}">${esc(x.name)}</button>${x === T.star ? ' <span title="Best of the round">⭐</span>' : ''}
          <div class="totr-sub"><span class="role-tag">${ROLE_TAG[(pm[x.pid] || {}).role] || ''}</span>${x.club ? `<span class="dot" style="background:${tcolor('cup', x.club)}"></span>${esc(C.teamOf(state.db, 'cup', x.club).short)}` : ''} · ${line(x)}</div></div>
        <span class="totr-pts">${x.points}<small>pts</small></span></li>`).join('')}</ul>
    </div>`;
  }
  // the latest finished round of the running (or last) Städteliga / Städtepokal
  function latestTotr() {
    const db = state.db, idx = {};
    db.matches.forEach((m, i) => { idx[m.id] = i; });
    let best = null;
    for (const kind of ['liga', 'cup']) {
      const comp = C.activeComp(db, kind) || C.lastComp(db, kind);
      if (!comp) continue;
      for (const r of C.roundsOf(db, comp)) {
        if (!r.done) continue;
        const at = Math.max(...r.fx.map(f => idx[f.matchId] ?? -1));
        if (!best || at > best.at) best = { at, comp, key: r.key };
      }
    }
    return best ? C.teamOfRound(db, best.comp, best.key) : null;
  }
  function totrPanelHTML() {
    if (!C.clubEra(state.db)) return '';
    const T = latestTotr();
    if (!T) return '';
    return `<div class="panel totr-panel">
      <div class="inn-title"><h2>Team of the Round</h2><span class="muted" style="font-size:13px">${esc(T.comp.name)} · ${esc(T.round.label)}</span></div>
      ${totrCardHTML(T, false)}
      <div style="margin-top:10px"><button class="secondary" data-totr-open="${T.comp.kind}">All rounds →</button></div>
    </div>`;
  }
  function totrTabHTML(comp) {
    const rounds = C.roundsOf(state.db, comp).filter(r => r.done).reverse();
    if (!rounds.length) return `<p class="muted note">The Team of the Round is picked when every match of a round is finished: the 2 best batters, 2 best all-rounders and 2 best bowlers by Player of the Match points.</p>`;
    return `<p class="muted note" style="margin-top:0">After every round: the 2 best batters, 2 best all-rounders and 2 best bowlers by Player of the Match points. ⭐ best of the round.</p>
      <div class="totr-grid">${rounds.map(r => totrCardHTML(C.teamOfRound(state.db, comp, r.key), true)).join('')}</div>`;
  }

  // ======================= MATCH REPORT / PARTNERSHIPS =======================
  function reportHTML(dbm) {
    const R = dbm ? C.matchReport(state.db, dbm) : null;
    return R ? `<div class="report"><div class="cc-kicker">Match report</div><h3 class="rep-head">${esc(R.headline)}</h3><p>${esc(R.body)}</p></div>` : '';
  }
  function partsLine(list, nameOf) {
    if (!list || !list.length) return '';
    return `<div class="parts"><span class="parts-lbl">Partnerships</span>${list.map((p, i) => `<span class="part"><b>${p.r}${p.no ? '*' : ''}</b> (${p.b}) <span class="muted">${p.p.map(nameOf).map(esc).join(' & ')}</span></span>`).join('')}</div>`;
  }
  function fixtureLabel(comp, f) {
    if (f.label) return `${comp.name} ${f.label}`;
    if (f.stage === 'group') return `${comp.name} Group ${f.group}, match ${f.round}`;
    if (f.div) return `${comp.name} ${f.div}. Liga, round ${f.round}`;
    if (f.stage === 'R2') return `${comp.name} Second round Group ${f.group}, match ${f.round}`;
    return `${comp.name} round ${f.round}`;
  }
  function liveMatchInProgress() { return state.match && state.match.innings.length && !state.match.result; }

  // ======================= HOME =======================
  function compCardHTML(kind) {
    const cfg = C.COMPS[kind];
    const comp = C.activeComp(state.db, kind) || C.lastComp(state.db, kind);
    const blurb = kind === 'league'
      ? `16 German states in two divisions · 7 players each · ${cfg.overs} overs · last man stands · 2 up, 2 down every season`
      : kind === 'liga'
        ? (comp && comp.divisions && comp.divisions[1].length === 6
          ? `18 city clubs in three divisions of 6 · the same squads as the Städtepokal · ${cfg.overs} overs · 2 up, 2 down every season`
          : `21 city clubs in three divisions of 7 · the same squads as the Städtepokal · ${cfg.overs} overs · 2 up, 2 down every season`)
        : comp && comp.format === 'v2'
          ? `20 city clubs · 6 players each · ${cfg.overs} overs · 5 groups of 4, a second round of 2 groups, then semifinals`
          : `21 city clubs · 6 players each · ${cfg.overs} overs · 7 groups of 3, then Round of 16, quarterfinals, semifinals and final`;
    let status = kind === 'liga' && !comp ? '<span class="muted">Starts with the next season</span>' : '<span class="muted">No season played yet</span>';
    if (comp && comp.status === 'complete' && comp.kind === 'liga') status = `Season ${comp.season} champions: <b>${[1, 2, 3].map(d => comp.summary.divChampions[d] ? esc(comp.summary.divChampions[d].champion) : '–').join('</b> · <b>')}</b>`;
    else if (comp && comp.status === 'complete') status = `Season ${comp.season} champions: <b>${esc(comp.summary.champion)}</b>`;
    else if (comp) {
      const done = comp.fixtures.filter(f => f.result).length;
      status = `Season ${comp.season} · ${C.STAGE_LABEL[comp.stage]} · ${done} of ${comp.fixtures.length} matches played`;
    }
    return `<button class="comp-card ${kind}" data-open="${kind}">
      <span class="cc-kicker">${kind === 'cup' ? 'Tournament' : 'League'}</span>
      <span class="cc-name">${cfg.name}</span>
      <span class="cc-blurb">${blurb}</span>
      <span class="cc-status">${status}</span>
    </button>`;
  }

  function seasonRecordsHTML(comp, title) {
    const R = C.seasonRecords(state.db, comp.id);
    if (!R) return '';
    const pm = pmap(), kind = comp.kind;
    const who = pid => pm[pid] ? `<button class="plink" data-player="${pid}">${esc(pm[pid].name)}</button>` : '';
    const card = (label, val, sub, match) => `<div class="rec-card"><div class="cc-kicker">${label}</div><div class="rec-val">${val}</div><div class="rec-sub">${sub}</div>${match ? `<button class="plink rec-link" data-match="${match}">Scorecard</button>` : ''}</div>`;
    const cards = [];
    if (R.highTotal) cards.push(card('Highest total', `${R.highTotal.val}/${R.highTotal.wkts}`, `${chipTeam(kind, R.highTotal.team)} · ${E.oversStr(R.highTotal.balls)} ov`, R.highTotal.match));
    if (R.lowTotal) cards.push(card('Lowest total', `${R.lowTotal.val}/${R.lowTotal.wkts}`, `${chipTeam(kind, R.lowTotal.team)} · ${E.oversStr(R.lowTotal.balls)} ov`, R.lowTotal.match));
    if (R.topScore) cards.push(card('Best innings', `${R.topScore.r}${R.topScore.out ? '' : '*'} <small>(${R.topScore.b})</small>`, who(R.topScore.pid), R.topScore.match));
    if (R.bestBowl) cards.push(card('Best bowling', `${R.bestBowl.w}/${R.bestBowl.r}`, `${who(R.bestBowl.pid)} · ${E.oversStr(R.bestBowl.balls)} ov`, R.bestBowl.match));
    if (R.bigWin) cards.push(card('Biggest win', `${R.bigWin.val} <small>runs</small>`, `${chipTeam(kind, R.bigWin.team)} v ${esc(tname(kind, R.bigWin.opp))}`, R.bigWin.match));
    if (R.sixes) cards.push(card('Most sixes', R.sixes.val, who(R.sixes.pid)));
    if (R.strikeRate) cards.push(card('Best strike rate', R.strikeRate.val, `${who(R.strikeRate.pid)} · min. 30 balls`));
    if (R.economy) cards.push(card('Best economy', R.economy.val, `${who(R.economy.pid)} · min. 3 overs`));
    if (R.pom) cards.push(card('Most Player of the Match', R.pom.val, who(R.pom.pid)));
    return `<h3 class="po-h" style="margin-top:22px">${title || 'Season records'}</h3><div class="rec-grid">${cards.join('')}</div>`;
  }

  // team a player belongs to: in that season's squads (comp), or today's squads (kind)
  function playerTeamFn(kind, comp) {
    const teams = comp ? C.squadsFor(state.db, comp) : C.teamsOf(state.db, kind);
    const map = {};
    for (const t of teams) for (const pid of t.players) map[pid] = t;
    return pid => map[pid] || null;
  }
  // Länderliga seasons with two divisions: the players of 1. Liga or 2. Liga teams (by their team that season)
  function divSplit(comp) {
    if (!comp || !comp.divisions || !(comp.kind === 'liga' || (comp.kind === 'league' && comp.format === 'div'))) return null;
    const squads = C.squadsFor(state.db, comp);
    return Object.keys(comp.divisions).map(Number).map(d => {
      const ids = new Set(comp.divisions[d]);
      return { d, label: `${d}. Liga`, pids: new Set(squads.filter(t => ids.has(t.id)).flatMap(t => t.players)) };
    });
  }
  function seriesRaceHTML(race, title, tf) {
    return `<div class="lead race"><h3>${title}</h3>
        ${race.length ? `<ol>${race.slice(0, 5).map(r => `<li><span class="ln"><button class="plink" data-player="${r.pid}">${esc(r.name)}</button>${teamTag(tf(r.pid))}</span><span class="race-sub">${r.runs} runs · ${r.wkts} wkt${r.wkts === 1 ? '' : 's'} · ${r.motm} PoM</span><span class="num">${r.points} <small>pts</small></span></li>`).join('')}</ol>`
          : '<p class="muted" style="font-size:13px">No matches yet.</p>'}</div>`;
  }
  // Städteliga: the leaders of one division, shown under its table (the 1. Liga tab also gets the season records)
  function divLeadersHTML(comp, d) {
    const db = state.db;
    const x = (divSplit(comp) || []).find(z => z.d === d);
    if (!x) return '';
    const st = onlyPids(C.competitionStats(db, comp.id), x.pids);
    const tf = playerTeamFn(comp.kind, comp);
    const race = C.seriesRace(db, comp.id).filter(r => x.pids.has(r.pid));
    const pos = d === 1 && comp.summary && comp.summary.playerOfSeries;
    return `<section class="div-lead div-${d}" style="margin-top:18px"><h3 class="div-lb-h div-${d}">${d}. Liga leaders</h3>
      ${pos ? `<p class="muted note" style="margin-top:0">Player of the series (whole ${esc(comp.name)}): <button class="plink" data-player="${pos.pid}">${esc(pmap()[pos.pid] ? pmap()[pos.pid].name : pos.pid)}</button></p>` : ''}
      ${seriesRaceHTML(race, 'Points race', tf)}
      <div class="leaders" style="margin-top:14px">${leadersHTML(st, 'runs', 5, 'Most runs', tf)}${leadersHTML(st, 'wkts', 5, 'Most wickets', tf)}</div>
      <p class="muted note">Only matches in the ${d}. Liga this season. Points add up each player's match performances: runs, strike rate, wickets and economy.</p></section>
      ${d === 1 ? seasonRecordsHTML(comp, `${esc(comp.name)} season records · all divisions`) : ''}`;
  }
  const onlyPids = (st, pids) => Object.fromEntries(Object.entries(st).filter(([pid]) => pids.has(pid)));
  const teamTag = t => t ? `<span class="lt"><span class="dot" style="background:${t.color}"></span>${esc(t.name)}</span>` : '';

  function leadersHTML(statsObj, key, n, label, teamFn) {
    const pm = pmap();
    const rows = Object.entries(statsObj).filter(([, s]) => s.mat)
      .sort((a, b) => key === 'wkts' ? (b[1].wkts - a[1].wkts || a[1].runsConceded - b[1].runsConceded) : (b[1].runs - a[1].runs || a[1].balls - b[1].balls))
      .slice(0, n);
    if (!rows.length) return `<div class="lead"><h3>${label}</h3><p class="muted" style="font-size:13px">No matches yet.</p></div>`;
    return `<div class="lead"><h3>${label}</h3><ol>${rows.map(([pid, s]) => `<li><span class="ln"><button class="plink" data-player="${pid}">${esc(pm[pid].name)}</button>${teamFn ? teamTag(teamFn(pid)) : ''}</span><span class="num">${key === 'wkts' ? `${s.wkts} <small>wkts</small>` : `${s.runs} <small>runs</small>`}</span></li>`).join('')}</ol></div>`;
  }

  // ---------- Home leaderboards ----------
  const HOME_BOARDS_FOR = lk => [
    ['recent', 'Last 3 matches'],
    [`${lk}-now`, `${C.COMPS[lk].name} · current`],
    [`${lk}-all`, `${C.COMPS[lk].name} · all time`],
    ['cup-now', 'Städtepokal · current'],
    ['cup-all', 'Städtepokal · all time'],
  ];

  function homeBoardHTML(key) {
    const db = state.db;
    if (key === 'recent') return recentMatchesHTML();
    const [kind, when] = key.split('-');
    const name = C.COMPS[kind].name;
    if (when === 'all') {
      const st = Object.fromEntries(Object.entries(db.stats).map(([k, v]) => [k, v[kind]]));
      const n = db.competitions.filter(x => x.kind === kind).length;
      const tf = playerTeamFn(kind);
      return `<p class="muted lb-note">${name}, all ${n} season${n === 1 ? '' : 's'} · current teams</p>
        <div class="leaders">${leadersHTML(st, 'runs', 5, 'Most runs', tf)}${leadersHTML(st, 'wkts', 5, 'Most wickets', tf)}</div>`;
    }
    const comp = C.activeComp(db, kind) || C.lastComp(db, kind);
    if (!comp) return `<p class="muted lb-note">No ${name} season yet.</p>`;
    const st = C.competitionStats(db, comp.id);
    const tf = playerTeamFn(kind, comp);
    const head = `<p class="muted lb-note">${name} · Season ${comp.season}${comp.status === 'complete' ? ' (finished)' : ''}</p>`;
    const split = divSplit(comp);
    if (split) return head + split.map(x => { const s2 = onlyPids(st, x.pids); return `<h4 class="div-lb-h div-${x.d}">${x.label}</h4>
      <div class="leaders">${leadersHTML(s2, 'runs', 5, 'Most runs', tf)}${leadersHTML(s2, 'wkts', 5, 'Most wickets', tf)}</div>`; }).join('');
    return head + `<div class="leaders">${leadersHTML(st, 'runs', 5, 'Most runs', tf)}${leadersHTML(st, 'wkts', 5, 'Most wickets', tf)}</div>`;
  }

  function recentMatchesHTML() {
    const db = state.db, pm = pmap();
    const list = db.matches.slice().sort((a, b) => (a.date || '').localeCompare(b.date || '')).slice(-3).reverse();
    if (!list.length) return '<p class="muted lb-note">No matches played yet.</p>';
    const nm = pid => esc(pm[pid] ? pm[pid].name : pid);
    return `<div class="recent3">${list.map(m => {
      const T = id => C.teamOf(db, m.comp, id) || { name: id, short: id, color: '#888' };
      const score = I => `<div class="r3-team"><span class="dot" style="background:${T(I.team).color}"></span><span class="r3-name" data-team="${m.comp}:${I.team}" role="button" tabindex="0">${esc(T(I.team).name)}</span><span class="num">${I.runs}/${I.wkts} <small>(${E.oversStr(I.balls)})</small></span></div>`;
      let bat = null, bowl = null;
      const side = {};   // player -> team in this match
      m.innings.forEach((I, i) => {
        const other = m.innings.length > 1 ? m.innings[1 - i] && m.innings[1 - i].team : null;
        for (const b of I.batting) { side[b.pid] = I.team; if (!bat || b.r > bat.r || (b.r === bat.r && b.b < bat.b)) bat = b; }
        for (const b of I.bowling) { if (other) side[b.pid] = other; if (!bowl || b.w > bowl.w || (b.w === bowl.w && b.r < bowl.r)) bowl = b; }
      });
      const tm = pid => side[pid] ? `<span class="r3-tm">${esc(T(side[pid]).short || T(side[pid]).name)}</span>` : '';
      const stage = C.STAGE_LABEL[m.stage] || m.stage;
      return `<div class="r3" data-kind="${m.comp}">
        <div class="cc-kicker">${esc(m.compName)} · S${m.season} · ${esc(stage)}</div>
        ${m.innings.map(score).join('')}
        <div class="r3-result">${esc(m.result)}</div>
        ${m.motm ? `<div class="r3-mom"><span class="r3-lbl">Player of the match</span><button class="plink" data-player="${m.motm}">${nm(m.motm)}</button>${tm(m.motm)}<span class="num">${esc(C.figuresLine(m.innings, m.motm))}</span></div>` : ''}
        <div class="r3-best">
          ${bat ? `<div><span class="r3-lbl">Most runs</span><button class="plink" data-player="${bat.pid}">${nm(bat.pid)}</button>${tm(bat.pid)} <span class="num">${bat.r}${bat.out ? '' : '*'} (${bat.b})</span></div>` : ''}
          ${bowl ? `<div><span class="r3-lbl">Most wickets</span><button class="plink" data-player="${bowl.pid}">${nm(bowl.pid)}</button>${tm(bowl.pid)} <span class="num">${bowl.w}/${bowl.r}</span></div>` : ''}
        </div>
        <button class="plink r3-card" data-match="${m.id}">Scorecard →</button>
      </div>`;
    }).join('')}</div>`;
  }

  function bindHomeBoard(el) {
    bindPlayerLinks(el);
    el.querySelectorAll('[data-match]').forEach(b => b.onclick = () => openMatchCard(b.dataset.match));
  }

  // ---------- One season: Städteliga + Städtepokal ----------
  // fixtures a season usually has (to keep both competitions moving at the same pace)
  const EXPECTED = { liga: 54, cup: 53, league: 63 };
  function nextUpComp() {
    const db = state.db;
    const act = [C.leagueKind(db), 'cup'].map(k => C.activeComp(db, k)).filter(c => c && C.pendingFixtures(c).length);
    if (!act.length) return null;
    // A whole round at a time: finish the round you're in before switching competitions
    const roundOf = c => { const f = C.pendingFixtures(c)[0]; return { stage: f.stage, round: f.round }; };
    const inRound = (c, f, r) => f.stage === r.stage && f.round === r.round;
    const started = c => { const r = roundOf(c); return c.fixtures.some(f => f.result && inRound(c, f, r)); };
    const going = act.filter(started);
    if (going.length) return going.sort((a, b) => C.pendingFixtures(a).filter(f => inRound(a, f, roundOf(a))).length - C.pendingFixtures(b).filter(f => inRound(b, f, roundOf(b))).length)[0];
    // between rounds: the competition that's further behind goes next (league first on a tie)
    const frac = c => c.fixtures.filter(f => f.result).length / (EXPECTED[c.kind] || c.fixtures.length);
    return act.sort((a, b) => frac(a) - frac(b) || (a.kind === 'cup') - (b.kind === 'cup'))[0];
  }
  // how many matches are left in the round this fixture belongs to
  const roundLeft = (comp, f) => C.pendingFixtures(comp).filter(x => x.stage === f.stage && x.round === f.round).length;
  function nextUpHTML() {
    const comp = nextUpComp();
    if (!comp) return '';
    const f = C.pendingFixtures(comp)[0];
    const other = [C.leagueKind(state.db), 'cup'].map(k => C.activeComp(state.db, k)).filter(c => c && c !== comp && C.pendingFixtures(c).length)[0];
    return `<div class="panel nextup">
      <div class="next-info">
        <div class="cc-kicker">Next up · ${esc(fixtureLabel(comp, f))}</div>
        <div class="next-teams">${chipTeam(comp.kind, f.home)}<span class="vs">vs</span>${chipTeam(comp.kind, f.away)}${derbyTag(f.home, f.away)}</div>
        ${h2hLine(comp.kind, f.home, f.away)}
        <div class="muted" style="font-size:13px">${comp.overs} overs · ${esc(E.PITCHES[f.pitch].label)} pitch · ${roundLeft(comp, f)} match${roundLeft(comp, f) === 1 ? '' : 'es'} left in this round${other ? `, then the ${esc(other.name)}` : ''}</div>
      </div>
      <div class="next-actions"><button class="primary" data-nu-play="${f.id}">Play</button><button class="secondary" data-nu-sim="${f.id}">Quick sim</button></div>
    </div>`;
  }
  function bindNextUp(el) {
    const comp = nextUpComp();
    if (!comp) return;
    el.querySelectorAll('[data-nu-play]').forEach(b => b.onclick = () => playFixture(comp, b.dataset.nuPlay));
    el.querySelectorAll('[data-nu-sim]').forEach(b => b.onclick = () => {
      const f = comp.fixtures.find(x => x.id === b.dataset.nuSim);
      confirmBox({
        title: 'Simulate this match?',
        text: `${tname(comp.kind, f.home)} vs ${tname(comp.kind, f.away)} (${fixtureLabel(comp, f)}) will be played by the computer and the result saved. This can't be undone.`,
        ok: 'Simulate',
        onOk: async () => { await simFixtures(comp, [f.id]); state.screen = 'home'; render(); },
      });
    });
  }

  // ======================= SEASON CEREMONY =======================
  // A stage you click through after the last match of a season: every award revealed one by one.
  const ceremonyKey = n => `cricket-dice-ceremony:${state.db.createdAt}:${n}`;
  const ceremonySeen = n => { try { return localStorage.getItem(ceremonyKey(n)) === '1'; } catch (e) { return false; } };
  const markCeremonySeen = n => { try { localStorage.setItem(ceremonyKey(n), '1'); } catch (e) { /* ignore */ } };
  function ceremonySlides(A) {
    const db = state.db, pm = pmap();
    const club = id => C.teamOf(db, 'cup', id) || { name: id || '–', color: '#888' };
    const clubTag = id => { const t = club(id); return `<span class="cer-club"><span class="dot" style="background:${t.color}"></span>${esc(t.name)}</span>`; };
    const who = pid => pid ? `${esc(pm[pid] ? pm[pid].name : pid)} ${clubTag(A.clubOfPid[pid])}` : '–';
    const item = (icon, label, name, sub, big) => ({ icon, label, name, sub: sub || '', big: !!big });
    const ec = r => r.ballsBowled ? (r.rc * 6 / r.ballsBowled).toFixed(1) : '–';
    const sr = r => r.balls ? Math.round(100 * r.runs / r.balls) : 0;
    const slides = [];
    slides.push({ kind: 'intro', title: `Season ${A.n} awards`, sub: `Städteliga S${A.liga.season} · Städtepokal S${A.cup.season}`, items: [] });
    // promoted and relegated
    const mv = A.moves, names = ids => (ids || []).map(clubTag).join(' ') || '–';
    const moves = [];
    if (mv.up[1] && mv.up[1].length) moves.push(item('⬆️', 'Up to the 1. Liga', names(mv.up[1])));
    if (mv.up[2] && mv.up[2].length) moves.push(item('⬆️', 'Up to the 2. Liga', names(mv.up[2])));
    if (mv.down[2] && mv.down[2].length) moves.push(item('⬇️', 'Down to the 2. Liga', names(mv.down[2])));
    if (mv.down[3] && mv.down[3].length) moves.push(item('⬇️', 'Down to the 3. Liga', names(mv.down[3])));
    if (moves.length) slides.push({ kind: 'list', title: 'Promoted and relegated', items: moves });
    // the four competitions, champion last
    for (const k of ['l3', 'l2', 'cup', 'l1']) {
      const c = A.comp[k];
      const title = k === 'l1' ? '1. Liga · the Städteliga title' : k === 'cup' ? 'Städtepokal' : `${c.label}`;
      slides.push({ kind: 'comp', title, items: [
        item('🏏', 'Best batter', who(c.bat && c.bat.pid), c.bat ? `${c.bat.runs} runs · SR ${sr(c.bat)} · HS ${c.bat.hs}${c.bat.hsNo ? '*' : ''}` : ''),
        item('🎯', 'Best bowler', who(c.bowl && c.bowl.pid), c.bowl ? `${c.bowl.wkts} wickets · economy ${ec(c.bowl)} · best ${c.bowl.bestW}/${c.bowl.bestR}` : ''),
        item('⭐', `Player of the ${c.label}`, who(c.player && c.player.pid), c.player ? `${c.player.runs} runs · ${c.player.wkts} wickets · ${c.player.points} pts` : ''),
        item('🥈', 'Runner-up', clubTag(c.runnerUp)),
        item('🏆', k === 'l1' ? 'Städteliga champion' : k === 'cup' ? 'Städtepokal winner' : `${c.label} champion`, clubTag(c.champion), '', true),
      ] });
    }
    // moments of the season
    const M = A.moments, mom = [];
    if (M.top) mom.push(item('💥', 'Highest score', who(M.top.pid), `${M.top.val} off ${M.top.sub.replace(' balls', '')} balls${M.top.opp ? ` v ${esc(club(M.top.opp).name)}` : ''}`));
    if (M.figs) mom.push(item('🎯', 'Best bowling', who(M.figs.pid), `${M.figs.val} in ${M.figs.sub}${M.figs.opp ? ` v ${esc(club(M.figs.opp).name)}` : ''}`));
    if (M.fast) mom.push(item('⚡', M.fast.kind, who(M.fast.pid), `${M.fast.val} · ${M.fast.sub}`));
    if (M.close) mom.push(item('😮', 'Closest finish', `${clubTag(M.close.winner)} <span class="muted">v</span> ${clubTag(M.close.loser)}`, `${esc(M.close.txt)} · ${esc(M.close.comp)}${M.close.stage !== 'league' && M.close.stage !== 'group' ? ' ' + esc((C.STAGE_LABEL[M.close.stage] || '').toLowerCase()) : ''}`));
    if (mom.length) slides.push({ kind: 'list', title: 'Moments of the season', items: mom });
    // Golden Bat and Golden Ball (all competitions together)
    const gold = [];
    if (A.goldenBat) gold.push(item('🏏', 'Golden Bat · most runs', who(A.goldenBat.pid), `${A.goldenBat.runs} runs · SR ${sr(A.goldenBat)}`, true));
    if (A.goldenBall) gold.push(item('🎯', 'Golden Ball · most wickets', who(A.goldenBall.pid), `${A.goldenBall.wkts} wickets · economy ${ec(A.goldenBall)}`, true));
    if (gold.length) slides.push({ kind: 'list', title: 'Golden Bat and Golden Ball', items: gold });
    // Club of the Season, Double
    const cl = [];
    if (A.clubOfSeason) cl.push(item('📈', 'Club of the Season', clubTag(A.clubOfSeason.id), A.clubOfSeason.climb > 0 ? `climbed from #${A.clubOfSeason.from} to #${A.clubOfSeason.to} in the club ranking (+${A.clubOfSeason.gain} pts)` : `#${A.clubOfSeason.to} in the club ranking (+${A.clubOfSeason.gain} pts)`, true));
    for (const d of A.doubles) cl.push(item('🏆🏆', 'The Double', clubTag(d.id), `${d.div}. Liga title and the Städtepokal in the same season`, true));
    if (cl.length) slides.push({ kind: 'list', title: A.doubles.length ? 'Club of the Season · and a Double!' : 'Club of the Season', items: cl });
    // Team of the Season
    const roleName = { bat: 'Batter', ar: 'All-rounder', bowl: 'Bowler' };
    slides.push({ kind: 'team', title: 'Team of the Season', items: A.team.players.map(x => item(x.pid === A.team.captain ? '©️' : '🧢', `${roleName[pm[x.pid].role]}${x.pid === A.team.captain ? ' · captain' : ''}`, who(x.pid), `${x.runs} runs · ${x.wkts} wickets · ${x.points} pts`)) });
    // the finale
    const P = A.playerOfSeason;
    slides.push({ kind: 'finale', title: 'Player of the Season', items: P ? [item('👑', `Player of the Season ${A.n}`, who(P.pid), `${P.runs} runs · ${P.wkts} wickets · ${P.mat} matches · ${P.points} pts`, true)] : [] });
    slides.push({ kind: 'end', title: 'That\'s the season!', items: [] });
    return slides;
  }
  function confetti(root, n) {
    const box = document.createElement('div'); box.className = 'confetti';
    const colors = ['#f2c14e', '#e86a5c', '#5cc8e8', '#8bd16a', '#f5f1e3', '#c77ce8'];
    for (let i = 0; i < (n || 60); i++) {
      const s = document.createElement('i');
      s.style.left = Math.random() * 100 + '%';
      s.style.background = colors[i % colors.length];
      s.style.animationDelay = (Math.random() * 0.5) + 's';
      s.style.animationDuration = (1.6 + Math.random() * 1.4) + 's';
      s.style.transform = `rotate(${Math.random() * 360}deg)`;
      box.appendChild(s);
    }
    root.appendChild(box);
    setTimeout(() => box.remove(), 3500);
  }
  function openCeremony(n, opts) {
    const A = C.seasonCeremony(state.db, n);
    if (!A) return;
    const slides = ceremonySlides(A);
    let si = 0, shown = 0;
    let el = document.getElementById('ceremony');
    if (!el) { el = document.createElement('div'); el.id = 'ceremony'; document.body.appendChild(el); }
    el.hidden = false;
    document.body.classList.add('no-scroll');
    const draftNext = opts && opts.draft && C.seasonDone(state.db);
    const close = () => { el.hidden = true; el.innerHTML = ''; document.body.classList.remove('no-scroll'); document.removeEventListener('keydown', onKey); markCeremonySeen(n); render(); };
    const draw = () => {
      const S = slides[si];
      const itemsHTML = S.items.map((it, i) => i < shown
        ? `<li class="cer-item ${it.big ? 'big' : ''} on"><span class="cer-ic">${it.icon}</span><div><div class="cer-lbl">${esc(it.label)}</div><div class="cer-name">${it.name}</div>${it.sub ? `<div class="cer-sub">${it.sub}</div>` : ''}</div></li>`
        : i === shown ? `<li class="cer-item wait"><span class="cer-ic">❔</span><div><div class="cer-lbl">${esc(it.label)}</div><div class="cer-name muted">And the ${S.kind === 'team' ? 'pick' : 'winner'} is…</div></div></li>` : '').join('');
      const allShown = shown >= S.items.length;
      const last = si === slides.length - 1;
      const body = S.kind === 'intro'
        ? `<div class="cer-intro"><div class="cer-trophy">🏆</div><h1>${esc(S.title)}</h1><p>${esc(S.sub)}</p><p class="muted">Every award, one by one: the divisions, the Städtepokal, the moments of the season, the Team of the Season, and the Player of the Season.</p></div>`
        : S.kind === 'end'
          ? `<div class="cer-intro"><div class="cer-trophy">🎉</div><h1>${esc(S.title)}</h1><p class="muted">Every award is kept in History (Hall of Fame) and on the players' cards.</p></div>`
          : `<div class="cer-head"><div class="cc-kicker">Season ${A.n} awards · ${si} of ${slides.length - 2}</div><h1>${esc(S.title)}</h1></div><ul class="cer-list ${S.kind}">${itemsHTML}</ul>`;
      el.innerHTML = `<div class="cer-stage">
        <button class="cer-x" id="cer-x" aria-label="Close">✕</button>
        ${body}
        <div class="cer-btns">
          ${last ? '' : '<button class="secondary" id="cer-skip">Show all</button>'}
          ${last ? (draftNext ? '<button class="secondary" id="cer-close">Close</button><button class="primary" id="cer-draft">Continue to the draft</button>' : '<button class="primary" id="cer-close">Close</button>')
            : `<button class="primary" id="cer-next">${S.kind === 'intro' ? 'Start the ceremony' : allShown ? 'Next ▶' : 'Reveal'}</button>`}
        </div>
      </div>`;
      const q = id => el.querySelector('#' + id);
      q('cer-x').onclick = close;
      if (q('cer-close')) q('cer-close').onclick = close;
      if (q('cer-draft')) q('cer-draft').onclick = () => { close(); openTransfers('cup', { afterCeremony: true }); };
      if (q('cer-skip')) q('cer-skip').onclick = () => { si = slides.length - 1; shown = 0; draw(); };
      if (q('cer-next')) q('cer-next').onclick = next;
    };
    const next = () => {
      const S = slides[si];
      if (shown < S.items.length) {
        shown++;
        draw();
        const it = S.items[shown - 1];
        if (it.big) confetti(el.querySelector('.cer-stage'), S.kind === 'finale' ? 140 : 60);
        return;
      }
      if (si < slides.length - 1) { si++; shown = 0; draw(); if (slides[si].kind === 'end') confetti(el.querySelector('.cer-stage'), 90); }
    };
    const onKey = e => {
      if (el.hidden) return;
      if (e.key === 'Escape') close();
      else if ((e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') && document.getElementById('cer-next')) { e.preventDefault(); next(); }
    };
    document.addEventListener('keydown', onKey);
    draw();
  }
  // after the last match of a season: the ceremony opens by itself (once)
  function maybeCeremony() {
    const n = state.ceremonyDue;
    if (!n || !modal.hidden) return;
    state.ceremonyDue = null;
    if (!ceremonySeen(n)) openCeremony(n, { draft: true });
  }

  function seasonBannerHTML() {
    const db = state.db;
    const done = C.seasonDone(db);
    if (done) {
      const switching = !C.clubEra(db);
      const lastLiga = C.lastComp(db, 'liga');
      const changeoverNext = !switching && lastLiga && C.ligaChangeover(db, lastLiga);
      return `<div class="panel season-banner">
        <div><div class="cc-kicker">Season finished</div>
        <b>${switching ? 'The Länderliga and the Städtepokal are finished.' : 'The Städteliga and the Städtepokal are finished.'}</b>
        <div class="muted" style="font-size:14px">${switching
          ? 'From next season the 20 city clubs play both competitions with one squad: 18 of them in the new Städteliga (three divisions of 6), all 20 in the Städtepokal. The draft sets the squads first.'
          : changeoverNext ? 'Dresden joins as the 21st club. From next season every club plays both competitions: the Städteliga in three divisions of 7 and the Städtepokal in 7 groups of 3, then a Round of 16. The draft sets the squads: each club keeps 2, the rest are drafted.' : 'The draft sets next season\'s squads for both competitions: each club keeps 2, the rest are drafted.'}</div></div>
        <div class="btn-row">${!switching && db.clubs && C.seasonCeremony(db, db.clubs.seasons)
          ? (ceremonySeen(db.clubs.seasons) ? '<button class="secondary" id="btn-ceremony">🏆 Watch the ceremony again</button><button class="primary" id="btn-season-draft">Open the draft</button>'
            : '<button class="primary" id="btn-ceremony">🏆 Award ceremony</button><button class="secondary" id="btn-season-draft">Open the draft</button>')
          : '<button class="primary" id="btn-season-draft">Open the draft</button>'}</div>
      </div>`;
    }
    if (C.clubEra(db) && !db.competitions.some(c => c.kind === 'cup' || c.kind === 'liga')) {
      return `<div class="panel season-banner"><div><div class="cc-kicker">Season 1</div><b>Start the first season</b>
        <div class="muted" style="font-size:14px">The Städteliga and the Städtepokal start together, with the same ${C.teamsOf(db, 'cup').length} city clubs.</div></div>
        <button class="primary" id="btn-start-clubs">Start season 1</button></div>`;
    }
    const lk = C.leagueKind(db);
    const a = C.activeComp(db, lk), b = C.activeComp(db, 'cup');
    if (!!a !== !!b && (C.lastComp(db, lk) || !C.clubEra(db))) {
      const waiting = a ? C.COMPS.cup.name : C.COMPS[lk].name, running = a ? a.name : b.name;
      return `<p class="muted note season-wait">${esc(waiting)} season finished. The draft for next season opens when the ${esc(running)} is finished too.</p>`;
    }
    return '';
  }

  // Player of the Season (both competitions together), best player of each division, cup player of the series
  function clubSeasonAwards(n) {
    const db = state.db;
    const comps = C.clubSeasonComps(db, n);
    const liga = comps.find(c => c.kind === 'liga'), cup = comps.find(c => c.kind === 'cup');
    if (!liga || !cup || liga.status !== 'complete' || cup.status !== 'complete') return null;
    const overall = C.combinedRace(db, [liga, cup])[0];
    const squads = C.squadsFor(db, liga);
    const divs = {};
    const race = C.seriesRace(db, liga.id);
    for (const d of [1, 2, 3]) {
      const pids = new Set(squads.filter(t => liga.divisions[d].includes(t.id)).flatMap(t => t.players));
      divs[d] = race.find(r => pids.has(r.pid)) || null;
    }
    return { n, liga, cup, overall, divs, cupBest: C.seriesRace(db, cup.id)[0] || null };
  }
  function clubSeasonAwardsHTML(A) {
    if (!A) return '';
    const club = pid => { const t = C.squadsFor(state.db, A.cup).find(x => x.players.includes(pid)); return t || { name: '', color: '#999' }; };
    const line = r => `${r.runs} runs · ${r.wkts} wkt${r.wkts === 1 ? '' : 's'} · ${r.points} pts`;
    const card = (k, r, big) => r ? awardCard(k, r.name, club(r.pid).color, club(r.pid).name, line(r), r.pid, big) : '';
    return `<div class="season-awards">
      ${card(`Player of the Season · S${A.liga.season} Städteliga + S${A.cup.season} Städtepokal`, A.overall, true)}
      <div class="award-row">${[1, 2, 3].map(d => card(`Best in the ${d}. Liga`, A.divs[d])).join('')}${card('Best in the Städtepokal', A.cupBest)}</div>
    </div>`;
  }
  function seasonAwardsHTML() {
    const db = state.db;
    if (!db.clubs || !db.clubs.seasons || !C.seasonDone(db)) return '';
    const A = clubSeasonAwards(db.clubs.seasons);
    return A ? `<div class="panel"><h2 style="margin-top:0">Season awards</h2>${clubSeasonAwardsHTML(A)}</div>` : '';
  }

  // ---------- Season story: a news feed, newest 5 headlines ----------
  function storyHTML() {
    const S = C.seasonStory(state.db, 5);
    if (!S || !S.items.length) return '';
    const li = it => {
      const r = it.ref || {};
      const attr = r.match ? `data-match="${r.match}"` : r.pid ? `data-player="${r.pid}"` : r.team ? `data-team="${r.kind || 'cup'}:${r.team}"` : '';
      return `<li><span class="st-ic">${it.icon}</span><div><button class="story-line" ${attr}>${esc(it.text)}</button><div class="st-when">${esc(it.label)}</div></div></li>`;
    };
    return `<div class="panel story">
      <div class="inn-title"><h2>Season story</h2><span class="muted" style="font-size:13px">latest news</span></div>
      <ul class="story-list">${S.items.map(li).join('')}</ul>
    </div>`;
  }

  function renderHome() {
    const db = state.db;
    const all = Object.fromEntries(Object.entries(db.stats).map(([k, v]) => [k, v.all]));
    const played = db.matches.length;
    const HOME_BOARDS = HOME_BOARDS_FOR(C.leagueKind(db));
    if (!HOME_BOARDS.some(x => x[0] === state.homeTab)) state.homeTab = 'recent';
    app.innerHTML = `<section class="home">
      <div class="setup-hero">
        <h1>Cricket Dice</h1>
        <p>${C.clubEra(db) ? `${C.teamsOf(db, 'cup').length} city clubs, one squad each, two competitions: the Städteliga and the Städtepokal. Every run and wicket counts toward each player's career.` : 'Two competitions, one squad of 120 players. Every run and wicket counts toward each player\'s career, whichever team they\'re playing for.'}</p>
      </div>
      ${storeBanner()}
      ${liveMatchInProgress() ? `<div class="panel resume"><div><b>Match in progress</b><div class="muted">${esc(state.match.teams[0].name)} vs ${esc(state.match.teams[1].name)}</div></div><button class="primary" id="btn-resume">Resume</button></div>` : ''}
      ${seasonBannerHTML()}
      <div class="comp-grid">${compCardHTML(C.leagueKind(state.db))}${compCardHTML('cup')}</div>
      ${nextUpHTML()}
      ${storyHTML()}
      ${totrPanelHTML()}
      ${seasonAwardsHTML()}
      ${rankingPanelHTML()}
      <div class="panel">
        <div class="inn-title"><h2>Leaderboards</h2><span class="muted" style="font-size:13px">${played} match${played === 1 ? '' : 'es'} played</span></div>
        <div class="lb-tabs" role="tablist">${HOME_BOARDS.map(([k, l]) => `<button class="lb-tab ${state.homeTab === k ? 'active' : ''}" data-hb="${k}" role="tab" aria-selected="${state.homeTab === k}">${l}</button>`).join('')}</div>
        <div id="home-board" data-kind="${state.homeTab === 'recent' ? '' : state.homeTab.split('-')[0]}">${homeBoardHTML(state.homeTab)}</div>
        <div style="margin-top:12px"><button class="secondary" data-go="players">All player stats →</button></div>
      </div>
    </section>`;
    app.querySelectorAll('[data-hb]').forEach(b => b.onclick = () => {
      state.homeTab = b.dataset.hb;
      app.querySelectorAll('[data-hb]').forEach(x => { x.classList.toggle('active', x === b); x.setAttribute('aria-selected', x === b); });
      const box = document.getElementById('home-board'); box.innerHTML = homeBoardHTML(state.homeTab); box.dataset.kind = state.homeTab === 'recent' ? '' : state.homeTab.split('-')[0];
      bindHomeBoard(box);
    });
    bindHomeBoard(document.getElementById('home-board'));
    bindRankPanel();
    app.querySelectorAll('.story-line[data-match]').forEach(b => b.onclick = () => openMatchCard(b.dataset.match));
    app.querySelectorAll('.h2h-last[data-match]').forEach(b => b.onclick = () => openMatchCard(b.dataset.match));
    app.querySelectorAll('[data-totr-open]').forEach(b => b.onclick = () => { state.compTab[b.dataset.totrOpen] = 'totr'; openComp(b.dataset.totrOpen); });
    app.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openComp(b.dataset.open));
    app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { state.screen = b.dataset.go; render(); });
    const rs = document.getElementById('btn-resume'); if (rs) rs.onclick = resumeLive;
    const dr = document.getElementById('btn-season-draft'); if (dr) dr.onclick = () => openTransfers('cup');
    const cer = document.getElementById('btn-ceremony'); if (cer) cer.onclick = () => openCeremony(state.db.clubs.seasons, { draft: true });
    const sc = document.getElementById('btn-start-clubs'); if (sc) sc.onclick = () => { C.startClubSeason(state.db); save(); render(); };
    bindNextUp(app);
    bindPlayerLinks();
  }

  // ======================= COMPETITION =======================
  function renderComp(kind) {
    const db = state.db;
    const comp = C.activeComp(db, kind) || C.lastComp(db, kind);
    const cfg = C.COMPS[kind];
    if (!comp) {
      // club era: both competitions start together (after the draft, or for a brand-new profile)
      const anyClub = db.competitions.some(c => c.kind === 'cup' || c.kind === 'liga');
      const startNote = C.clubEra(db) && anyClub
        ? `<div class="panel season-banner" style="margin-top:16px"><div><b>Starts with the next season.</b><div class="muted" style="font-size:14px">${C.seasonDone(db) ? 'Everything is finished: open the draft to start the next season.' : 'When the current season is finished, the draft sets the squads and the Städteliga starts together with the Städtepokal.'}</div></div>${C.seasonDone(db) ? '<button class="primary" id="btn-open-draft">Open the draft</button>' : ''}</div>`
        : `<div style="margin-top:16px"><button class="primary" id="btn-new-season">Start season 1${C.clubEra(db) ? ' (Städteliga + Städtepokal)' : ''}</button></div>`;
      app.innerHTML = `<section>
        <div class="setup-hero"><h1>${cfg.name}</h1><p>${kind === 'liga'
          ? `All 21 city clubs, with the same squads they use in the Städtepokal, in three divisions of 7: the 1. Liga, 2. Liga and 3. Liga. Every club plays its own division once (6 matches, one club rests each round), ${cfg.overs} overs a side. No semifinals or finals: the top of each table is champion (most points, then net run rate). The 1. Liga winner is the Städteliga champion. The bottom 2 of the 1. and 2. Liga go down, the top 2 of the 2. and 3. Liga go up.`
          : kind === 'league'
          ? `All 16 German states, 7 players each, ${cfg.overs}-over matches, in two divisions of 8: the 1. Liga and the 2. Liga. Every team plays its own division once (7 matches). The top 4 of each division play semifinals and a final: the 1. Liga final crowns the Länderliga champion, the 2. Liga final the 2. Liga champion. The bottom 2 of the 1. Liga go down and the top 2 of the 2. Liga go up. The 1. Liga's 6th plays the 2. Liga's 3rd in a play-off, and the winner plays in the 1. Liga next season. Last man stands: when everyone else is out, the last batter bats on alone.`
          : `21 city clubs, 6 players each, ${cfg.overs}-over matches. The two openers don't bowl, so the other four share the overs (max 2 each), and a batter retires not out after ${cfg.maxBallsPerBatter} balls. Last man stands: when everyone else is out, the last batter bats on alone. 7 groups of 3; the top 2 of each group and the 2 best third-placed clubs reach the Round of 16, then quarterfinals, semifinals and the final.`}</p></div>
        ${storeBanner()}
        ${startNote}
        <div class="panel" style="margin-top:16px">${squadsHTML(kind)}</div>
      </section>`;
      const sb = document.getElementById('btn-new-season');
      if (sb) sb.onclick = () => { if (C.clubEra(db)) C.startClubSeason(db); else C.startCompetition(db, kind); save(); render(); };
      const od = document.getElementById('btn-open-draft'); if (od) od.onclick = () => openTransfers('cup');
      bindPlayerLinks();
      return;
    }
    const baseTabs = kind === 'liga'
      ? [['div1', '1. Liga'], ['div2', '2. Liga'], ['div3', '3. Liga'], ...(comp && comp.tableOnly ? [] : [['playoffs', 'Playoffs']]), ['fixtures', 'Fixtures'], ['squads', 'Squads']]
      : kind === 'league'
      ? comp.format === 'div'
        ? [['div1', '1. Liga'], ['div2', '2. Liga'], ['playoffs', 'Playoffs'], ['fixtures', 'Fixtures'], ['leaders', 'Leaders'], ['squads', 'Squads']]
        : [['table', 'Table'], ['playoffs', 'Playoffs'], ['fixtures', 'Fixtures'], ['leaders', 'Leaders'], ['squads', 'Squads']]
      : comp.format === 'v2'
        ? [['groups', 'Groups'], ['round2', 'Second round'], ['knockout', 'Knockout'], ['fixtures', 'Fixtures'], ['leaders', 'Leaders'], ['squads', 'Squads']]
        : [['groups', 'Groups'], ['knockout', 'Knockout'], ['fixtures', 'Fixtures'], ['leaders', 'Leaders'], ['squads', 'Squads']];
    const draftOf = comp.transfers && comp.transfers.ref ? (compById(comp.transfers.ref) || {}).transfers : comp.transfers;
    const withTotr = (kind === 'liga' || kind === 'cup') ? baseTabs.flatMap(t => (t[0] === (kind === 'liga' ? 'fixtures' : 'leaders') ? [t, ['totr', 'Team of the Round']] : [t])) : baseTabs;
    const tabs = draftOf ? withTotr.concat([['transfers', draftOf.picks ? 'Draft' : 'Transfers']]) : withTotr;
    let tab = state.compTab[kind];
    if (!tabs.some(t => t[0] === tab)) tab = tabs[0][0];
    const done = comp.fixtures.filter(f => f.result).length;
    const next = C.pendingFixtures(comp)[0];
    const inStage = f => comp.stage === 'playoffs' ? f.stage !== 'league' : f.stage === comp.stage;
    const stageLeft = C.pendingFixtures(comp).filter(inStage).length;

    let top;
    const nextBtn = () => {
      if (C.seasonDone(db)) return `<button class="primary" id="btn-new-season">Draft for next season</button>`;
      const other = [C.leagueKind(db), 'cup'].filter(k => k !== kind).map(k => C.activeComp(db, k)).find(Boolean);
      return other ? `<p class="muted" style="font-size:13px;max-width:260px">The draft for next season opens when the ${esc(other.name)} is finished too.</p>` : '';
    };
    if (comp.status === 'complete' && kind === 'liga') {
      const S = comp.summary, DC = S.divChampions || {};
      top = `<div class="champ">
        <div class="trophy">🏆</div>
        <div><div class="cc-kicker">Season ${comp.season} champions</div><h2 class="champ-name">${esc(S.champion)}</h2>
        <div class="muted">${S.final ? `${esc(S.final.result)} · Player of the final: ${esc(S.final.motm)}` : `Top of the 1. Liga table, ahead of ${esc(S.runnerUp)}`}</div>
        ${[2, 3].map(d => DC[d] ? `<div class="muted" style="font-size:14px;margin-top:4px">${d === 2 ? '🥈' : '🥉'} ${d}. Liga champions: <b>${esc(DC[d].champion)}</b> (${DC[d].final ? esc(DC[d].final.result) : `top of the table, ahead of ${esc(DC[d].runnerUp)}`})</div>` : '').join('')}
        <div class="muted" style="font-size:14px;margin-top:4px">⬆ Up: <b>${S.promoted.map(esc).join(', ')}</b> · ⬇ Down: <b>${S.relegated.map(esc).join(', ')}</b></div></div>
        ${S.playerOfSeries ? `<div class="champ-pos">${seriesAwardHTML(comp)}</div>` : ''}
        ${nextBtn()}
      </div>`;
    } else if (comp.status === 'complete') {
      top = `<div class="champ">
        <div class="trophy">🏆</div>
        <div><div class="cc-kicker">Season ${comp.season} champions</div><h2 class="champ-name">${esc(comp.summary.champion)}</h2>
        <div class="muted">${esc(comp.summary.final.result)} · Player of the final: ${esc(comp.summary.final.motm)}</div>
        ${comp.summary.div2Champion ? `<div class="muted" style="font-size:14px;margin-top:4px">🥈 2. Liga champions: <b>${esc(comp.summary.div2Champion)}</b> (${esc(comp.summary.div2Final.result)})</div>` : ''}
        ${comp.summary.promoted ? `<div class="muted" style="font-size:14px;margin-top:4px">⬆ Up: <b>${comp.summary.promoted.map(esc).join(', ')}</b> · ⬇ Down: <b>${comp.summary.relegated.map(esc).join(', ')}</b></div>` : ''}</div>
        ${comp.summary.playerOfSeries ? `<div class="champ-pos">${seriesAwardHTML(comp)}</div>` : ''}
        ${nextBtn()}
      </div>`;
    } else {
      top = `<div class="next">
        <div class="next-info">
          <div class="cc-kicker">Next match · ${esc(fixtureLabel(comp, next))}</div>
          <div class="next-teams">${chipTeam(kind, next.home)}<span class="vs">vs</span>${chipTeam(kind, next.away)}${kind !== 'league' ? derbyTag(next.home, next.away) : ''}</div>
          ${h2hLine(kind, next.home, next.away)}
          <div class="muted" style="font-size:13px">${comp.overs} overs · ${esc(E.PITCHES[next.pitch].label)} pitch</div>
          ${nextStakeHTML(comp, next)}
        </div>
        <div class="next-actions">
          <button class="primary" data-play="${next.id}">Play</button>
          <button class="secondary" data-sim="${next.id}">Quick sim</button>
          ${stageLeft > 1 ? `<button class="secondary" data-simn="8">Sim ${Math.min(8, stageLeft)}</button><button class="secondary" data-simn="stage">Sim rest of ${C.STAGE_LABEL[comp.stage].toLowerCase()}</button>` : ''}
        </div>
      </div>`;
    }

    let body = '';
    if (tab === 'table') body = leagueTableHTML(comp);
    else if (/^div[123]$/.test(tab)) body = divisionHTML(comp, +tab.slice(3));
    else if (tab === 'groups') body = groupsHTML(comp);
    else if (tab === 'round2') body = round2HTML(comp);
    else if (tab === 'playoffs' || tab === 'knockout') body = bracketHTML(comp);
    else if (tab === 'fixtures') body = fixturesHTML(comp);
    else if (tab === 'leaders') {
      const st = C.competitionStats(db, comp.id);
      const tf = playerTeamFn(kind, comp);
      const allRace = C.seriesRace(db, comp.id);
      const raceHTML = (race, title) => seriesRaceHTML(race, title, tf);
      const note = '<p class="muted note">Points add up each player\'s match performances: runs, strike rate, wickets and economy.</p>';
      const split = divSplit(comp);
      if (split) {
        const pos = comp.summary && comp.summary.playerOfSeries;
        body = (pos ? `<p class="muted note" style="margin-top:0">Player of the series (whole ${esc(comp.name)}): <button class="plink" data-player="${pos.pid}">${esc(pmap()[pos.pid] ? pmap()[pos.pid].name : pos.pid)}</button></p>` : '')
          + split.map(x => {
            const s2 = onlyPids(st, x.pids);
            return `<section class="div-lead div-${x.d}"><h3 class="div-lb-h div-${x.d}">${x.label}</h3>
              ${raceHTML(allRace.filter(r => x.pids.has(r.pid)), 'Points race')}
              <div class="leaders" style="margin-top:14px">${leadersHTML(s2, 'runs', 10, 'Most runs', tf)}${leadersHTML(s2, 'wkts', 10, 'Most wickets', tf)}</div></section>`;
          }).join('') + note + `
`;
      } else body = raceHTML(allRace, comp.status === 'complete' ? 'Player of the series' : 'Player of the series race') + note + `
        <div class="leaders" style="margin-top:18px">${leadersHTML(st, 'runs', 10, 'Most runs this season', tf)}${leadersHTML(st, 'wkts', 10, 'Most wickets this season', tf)}</div>
`;
      body += seasonRecordsHTML(comp);
    } else if (tab === 'totr') body = totrTabHTML(comp);
    else if (tab === 'transfers') body = draftHTML(kind === 'liga' ? 'cup' : kind, draftOf);
    else body = squadsHTML(kind, comp);

    app.innerHTML = `<section class="comp">
      <div class="comp-head">
        <div><div class="cc-kicker">${kind === 'cup' ? 'Tournament' : 'League'} · Season ${comp.season}</div><h1>${comp.name}</h1>
        <div class="muted">${C.STAGE_LABEL[comp.stage]}${comp.status === 'complete' ? ' · complete' : ''} · ${done} of ${comp.fixtures.length} matches played</div></div>
        ${comp.status !== 'complete' && !comp.clubSeason ? '<button class="secondary danger-ghost" id="btn-cancel-season">Cancel this season</button>' : ''}
      </div>
      ${comp.status !== 'complete' && comp.format !== cfg.format && !C.newCup(comp) ? `<div class="store warn">● This season uses the old ${esc(cfg.name)} format. Cancel it to start fresh with the new format.</div>` : ''}
      ${storeBanner()}
      <div class="panel">${top}</div>
      <div class="panel">
        <div class="tabs scroll-tabs">${tabs.map(([k, l]) => `<button class="tab ${tab === k ? 'active' : ''}" data-ctab="${k}">${l}</button>`).join('')}</div>
        ${body}
      </div>
    </section>`;

    app.querySelectorAll('[data-ctab]').forEach(b => b.onclick = () => { state.compTab[kind] = b.dataset.ctab; renderComp(kind); });
    const cs = document.getElementById('btn-cancel-season');
    if (cs) cs.onclick = () => confirmBox({
      title: `Cancel ${comp.name} season ${comp.season}?`,
      text: `This deletes season ${comp.season} and its ${done} played match${done === 1 ? '' : 'es'}. Their runs and wickets are removed from player stats. Finished seasons and the other competition are not touched${state.store === 'cloud' && state.profile ? `, and only ${state.profile.name}'s profile is affected` : ''}. It can't be undone.`,
      ok: 'Cancel season', danger: true, typeWord: 'CANCEL',
      onOk: () => cancelSeasonNow(comp),
    });
    app.querySelectorAll('[data-play]').forEach(b => b.onclick = () => playFixture(comp, b.dataset.play));
    app.querySelectorAll('[data-sim]').forEach(b => b.onclick = () => {
      const f = comp.fixtures.find(x => x.id === b.dataset.sim);
      const nm = id => (C.teamOf(state.db, comp.kind, id) || { name: id }).name;
      confirmBox({
        title: 'Simulate this match?',
        text: `${nm(f.home)} vs ${nm(f.away)} (${fixtureLabel(comp, f)}) will be played by the computer and the result saved. This can't be undone.`,
        ok: 'Simulate',
        onOk: () => simFixtures(comp, [f.id]),
      });
    });
    app.querySelectorAll('[data-simn]').forEach(b => b.onclick = () => {
      const pend = C.pendingFixtures(comp).filter(f => comp.stage === 'playoffs' ? f.stage !== 'league' : f.stage === comp.stage);
      const ids = (b.dataset.simn === 'stage' ? pend : pend.slice(0, 8)).map(f => f.id);
      confirmBox({
        title: `Simulate ${ids.length} matches?`,
        text: `The computer will play ${ids.length} ${comp.name} matches and save the results. This can't be undone.`,
        ok: `Simulate ${ids.length}`,
        onOk: () => simFixtures(comp, ids),
      });
    });
    app.querySelectorAll('[data-match]').forEach(b => b.onclick = () => openMatchCard(b.dataset.match));
    const ns = document.getElementById('btn-new-season');
    if (ns) ns.onclick = () => openTransfers(kind);
    bindPlayerLinks();
  }

  // ---------- Transfer window between seasons ----------
  function openTransfers(kind, opts) {
    // the award ceremony always comes before the draft (unless it has been watched already)
    const n = state.db.clubs && state.db.clubs.seasons;
    if (!(opts && opts.afterCeremony) && n && C.seasonDone(state.db) && !ceremonySeen(n) && C.seasonCeremony(state.db, n)) { openCeremony(n, { draft: true }); return; }
    state.compKind = 'cup';
    state.transferPlan = C.planTransfers(state.db, 'cup');
    state.draftShown = 1; stopDraftAuto();
    if (!state.transferPlan) { showToast('The draft opens when both competitions are finished'); return; }
    state.screen = 'transfers';
    render();
  }

  function transfersHTML(kind, plan, intro) {
    const pm = pmap();
    const short = id => id ? esc(C.teamOf(state.db, kind, id).short) : 'free';
    const pts = pid => (plan.points && plan.points[pid] != null) ? `${plan.points[pid]} pts` : '';
    const cards = plan.teams.map(t => `<div class="tw-team">
        <h3>${chipTeam(kind, t.id)}</h3>
        <div class="tw-label">Kept</div>
        <ul>${t.kept.map(pid => `<li><button class="plink" data-player="${pid}">${esc(pm[pid].name)}</button><span class="rt">${pts(pid)}</span></li>`).join('')}</ul>
        <div class="tw-label new">New</div>
        <ul>${t.signed.map(s => `<li><button class="plink" data-player="${s.pid}">${esc(pm[s.pid].name)}</button><span class="rt">${s.from === t.id ? 'back again' : 'from ' + short(s.from)} · bat ${pm[s.pid].bat} · bowl ${pm[s.pid].bowl}</span></li>`).join('')}</ul>
        <div class="tw-left">Left: ${t.released.map(pid => esc(pm[pid].name)).join(', ')}</div>
      </div>`).join('');
    return `${intro ? `<p class="muted note" style="margin-top:0">${intro}</p>` : ''}
      <div class="tw-grid">${cards}</div>
      ${plan.unsigned && plan.unsigned.length ? `<p class="muted note">Without a team this season: ${plan.unsigned.map(pid => `<button class="plink" data-player="${pid}">${esc(pm[pid].name)}</button>`).join(', ')}</p>` : ''}`;
  }

  // ---------- The draft ----------
  // A draft is fully worked out when the window opens (same season → same draft); the draft room
  // just reveals the picks one by one.
  const draftForm = d => d >= 5 ? ' <span class="form-ic" title="Good season: draft rating up">🔥</span>' : d <= -5 ? ' <span class="form-ic" title="Poor season: draft rating down">❄️</span>' : '';
  const draftNum = x => `<span class="dr-num" title="Draft rating ${x.draft}: overall ${x.rating} ${x.delta >= 0 ? '+' : '−'} ${Math.abs(x.delta)} for last season">${x.draft}</span>`;
  const numsLine = x => `${x.runs} run${x.runs === 1 ? '' : 's'} · ${x.wkts} wkt${x.wkts === 1 ? '' : 's'}${x.motm ? ` · ${x.motm} PoM` : ''} · ${x.mat} match${x.mat === 1 ? '' : 'es'}`;
  const COMP_NAME = { liga: 'Städteliga', cup: 'Städtepokal', league: 'Länderliga' };
  // last season, one line per competition (older saved drafts only have the combined numbers)
  function draftLine(x) {
    if (!x) return '';
    if (x.byComp && x.byComp.length) {
      const order = { liga: 0, league: 1, cup: 2 };
      return x.byComp.slice().sort((a, b) => order[a.kind] - order[b.kind])
        .map(c => `<span class="dr-comp"><b>${COMP_NAME[c.kind] || c.kind}:</b> ${c.mat ? numsLine(c) : 'did not play'}</span>`).join('');
    }
    if (!x.mat) return 'no matches last season';
    return numsLine(x).replace(/ · (\d+ match)/, ' in $1');
  }

  // The draft is revealed in stages: stage 1 = every club's 1st keeper, stage 2 = 2nd keeper,
  // stage 2 + r = pick round r. `stage` Infinity shows everything.
  function draftStages(plan) { const picks = plan.picks || []; return (plan.keep || 2) + (picks.length ? picks[picks.length - 1].round : 0); }
  function draftParts(kind, plan, stage) {
    const pm = pmap(), I = plan.info || {}, picks = plan.picks || [], keep = plan.keep || 2;
    const team = id => C.teamOf(state.db, kind, id) || { name: id, short: id, color: '#888' };
    const short = id => id ? esc(team(id).short || team(id).name) : 'no team';
    const total = draftStages(plan), rounds = total - keep;
    stage = Math.min(stage, total);
    const done = stage >= total;
    const keptShown = Math.min(stage, keep), roundShown = Math.max(0, stage - keep);
    const nextLabel = stage < keep ? `${stage + 1}${stage === 0 ? 'st' : 'nd'} keepers` : `Round ${roundShown + 1} of ${rounds}`;
    const status = done
      ? `<div class="dr-pick-no">Draft complete · ${keep * plan.teams.length} kept + ${picks.length} picks</div><div class="muted">Every squad is full. Draft ratings are gone again: from now on matches use the normal ratings.</div>`
      : stage === 0 ? `<div class="dr-pick-no">Ready</div><div class="dr-clock">First: each club shows the 1st player it keeps</div>`
      : `<div class="dr-pick-no">${stage <= keep ? `${stage === 1 ? '1st' : '2nd'} keepers shown` : `Round ${roundShown} of ${rounds} done`}</div><div class="dr-clock">Next: ${nextLabel}</div>`;
    const sub = (pid, extra) => { const p = pm[pid], d = I[pid]; return `<span class="dr-sub">${d ? `draft ${d.draft} (overall ${d.rating}) · ` : ''}bat ${p.bat} · bowl ${p.bowl}${extra || ''}</span><span class="dr-sub dr-perf">${d ? draftLine(d) : ''}</span>`; };
    const pickRow = (x, isNew) => {
      const p = pm[x.pid], d = I[x.pid];
      return `<li class="${isNew ? 'dr-new' : ''}">
        <span class="dr-n">#${x.n}</span>
        <span class="dr-main"><span class="dr-team"><span class="dot" style="background:${team(x.team).color}"></span>${esc(team(x.team).name)}</span> select
          <button class="plink" data-player="${x.pid}">${esc(p.name)}</button>${d ? draftForm(d.delta) : ''}
          ${sub(x.pid, ` · ${x.from === x.team ? 'back again' : 'from ' + short(x.from)}${x.need ? ` · needed a ${x.need === 'bat' ? 'batter' : 'bowler'}` : ''}`)}</span>
      </li>`;
    };
    const keepRow = (t, k, isNew) => {
      const pid = t.kept[k], p = pm[pid], d = I[pid];
      if (!pid) return '';
      return `<li class="${isNew ? 'dr-new' : ''}">
        <span class="dr-n">keep</span>
        <span class="dr-main"><span class="dr-team"><span class="dot" style="background:${team(t.id).color}"></span>${esc(team(t.id).name)}</span> keep
          <button class="plink" data-player="${pid}">${esc(p.name)}</button>${d ? draftForm(d.delta) : ''}${sub(pid)}</span>
      </li>`;
    };
    // newest stage first, each stage under its own heading
    const blocks = [];
    for (let r = roundShown; r >= 1; r--) {
      const rows = picks.filter(x => x.round === r).map(x => pickRow(x, r === roundShown && stage > keep)).join('');
      blocks.push(`<li class="dr-stage">Round ${r}</li>${rows}`);
    }
    for (let k = keptShown - 1; k >= 0; k--) blocks.push(`<li class="dr-stage">${k === 0 ? '1st' : '2nd'} keepers</li>${plan.teams.map(t => keepRow(t, k, stage === k + 1)).join('')}`);
    const feed = blocks.join('');
    const shownPicks = picks.filter(x => x.round <= roundShown);
    const revealed = new Set(shownPicks.map(x => x.pid).concat(plan.teams.flatMap(t => t.kept.slice(0, keptShown))));
    const left = picks.map(x => x.pid).concat(plan.unsigned || []).concat(plan.teams.flatMap(t => t.kept.slice(keptShown))).filter(pid => !revealed.has(pid))
      .sort((a, b) => ((I[b] && I[b].draft) || 0) - ((I[a] && I[a].draft) || 0));
    const pool = left.slice(0, 15).map(pid => {
      const p = pm[pid], d = I[pid];
      return `<li><span class="dr-pl"><button class="plink" data-player="${pid}">${esc(p.name)}</button>${d ? draftForm(d.delta) : ''}<span class="dr-sub">${d && d.role === 'bat' ? 'batter' : 'bowler'} · bat ${p.bat} · bowl ${p.bowl}</span><span class="dr-sub dr-perf">${draftLine(d)}</span></span>${d ? draftNum(d) : ''}</li>`;
    }).join('');
    const size = C.COMPS[kind].squad;
    const squads = plan.teams.map(t => {
      const got = shownPicks.filter(x => x.team === t.id), kept = t.kept.slice(0, keptShown);
      const row = (pid, tag) => `<li><button class="plink" data-player="${pid}">${esc(pm[pid].name)}</button><span class="rt">${tag}</span></li>`;
      const empty = Math.max(0, size - kept.length - got.length);
      return `<div class="tw-team">
        <h3>${chipTeam(kind, t.id)}</h3>
        <ul>${kept.map(pid => row(pid, 'kept')).join('')}${got.map(x => row(x.pid, `R${x.round}${I[x.pid] ? ' · ' + I[x.pid].draft : ''}`)).join('')}${'<li class="dr-empty">—</li>'.repeat(empty)}</ul>
      </div>`;
    }).join('');
    return { status, feed, pool, poolLeft: left.length, squads, done, nextLabel };
  }

  // static view of a finished draft (the season's Draft tab)
  function draftHTML(kind, plan) {
    if (!plan.picks) return transfersHTML(kind, plan, `How the squads changed after season ${plan.fromSeason}.`);
    const P = draftParts(kind, plan, Infinity);
    const pm = pmap();
    return `<p class="muted note" style="margin-top:0">The draft after season ${plan.fromSeason}: each team kept ${plan.keep || 2}, then ${plan.picks.length} picks in snake order.</p>
      <div class="dr-cols"><div><h3 class="po-h">Picks</h3><ol class="dr-feed">${P.feed.replace(/ class="dr-new"/g, '')}</ol></div>
      <div><h3 class="po-h">Squads</h3><div class="tw-grid dr-squads">${P.squads}</div>
      ${plan.unsigned && plan.unsigned.length ? `<p class="muted note">Not picked: ${plan.unsigned.map(pid => `<button class="plink" data-player="${pid}">${esc(pm[pid].name)}</button>`).join(', ')}</p>` : ''}</div></div>`;
  }

  function stopDraftAuto() { if (state.draftTimer) { clearInterval(state.draftTimer); state.draftTimer = null; } }

  function renderTransfers() {
    const plan = state.transferPlan, kind = plan.kind, cfg = C.COMPS[kind];
    if (!plan.picks) { stopDraftAuto(); return; }
    if (state.draftShown == null) state.draftShown = 1;
    app.innerHTML = `<section class="comp draft">
      <div class="comp-head"><div><div class="cc-kicker">City clubs · before the next season</div><h1>The draft</h1>
        <div class="muted dr-intro">First each club shows the ${plan.keep} players it keeps (its best performers last season, both competitions count), one at a time. Everyone else is in the draft, revealed one round at a time: every club picks one player per round, the team with the weakest squad first, snake order. Players are ranked by a <b>draft rating</b>: their overall rating (average of bat and bowl) moved up 🔥 or down ❄️ by up to 15 for how they played last season. It only counts for the draft: once the squads are full, everyone plays with their normal ratings again.</div></div></div>
      <div class="panel dr-bar">
        <div id="dr-status"></div>
        <div class="dr-btns">
          <button class="primary" id="dr-next">Pick next round</button>
          <button class="secondary" id="dr-skip">Skip to end</button>
          <button class="primary" id="tw-start" hidden>Start season ${plan.toSeason}</button>
          <button class="secondary" id="tw-cancel">Not now</button>
        </div>
      </div>
      <div class="dr-cols">
        <div class="panel"><h3 class="po-h">Picks</h3><ol class="dr-feed" id="dr-feed"></ol></div>
        <div class="panel"><h3 class="po-h">Best available <span class="muted" id="dr-left"></span></h3><ol class="dr-pool" id="dr-pool"></ol></div>
      </div>
      <div class="panel"><h3 class="po-h">Squads</h3><div class="tw-grid dr-squads" id="dr-squads"></div></div>
    </section>`;
    const $ = id => document.getElementById(id);
    const update = () => {
      const P = draftParts(kind, plan, state.draftShown);
      $('dr-status').innerHTML = P.status;
      $('dr-feed').innerHTML = P.feed || '<li class="muted dr-wait">Nothing shown yet.</li>';
      $('dr-pool').innerHTML = P.pool || '<li class="muted">Nobody left.</li>';
      $('dr-left').textContent = P.poolLeft ? `· ${P.poolLeft} left` : '';
      $('dr-squads').innerHTML = P.squads;
      for (const id of ['dr-next', 'dr-skip']) $(id).hidden = P.done;
      $('dr-next').textContent = state.draftShown < (plan.keep || 2) ? `Show ${P.nextLabel}` : 'Pick next round';
      $('tw-start').hidden = !P.done;
      $('dr-feed').scrollTop = 0;
      bindPlayerLinks(app);
    };
    $('dr-next').onclick = () => { if (state.draftShown < draftStages(plan)) state.draftShown++; update(); };
    $('dr-skip').onclick = () => { state.draftShown = draftStages(plan); update(); };
    $('tw-start').onclick = async () => {
      stopDraftAuto();
      const { liga } = C.applyTransfers(state.db, plan);
      state.transferPlan = null; state.draftShown = null;
      state.compTab.liga = 'div1'; state.compTab.cup = 'groups';
      state.compKind = 'liga';
      state.screen = 'comp';
      render();
      await save();
      showToast(`New season started: Städteliga S${liga.season} and Städtepokal S${C.activeComp(state.db, 'cup').season}`);
    };
    $('tw-cancel').onclick = () => { stopDraftAuto(); state.transferPlan = null; state.draftShown = null; state.screen = 'home'; render(); };
    update();
  }

  async function cancelSeasonNow(comp) {
    const kind = comp.kind;
    const res = C.cancelSeason(state.db, comp.id);
    if (!res) return;
    if (state.ctx && state.ctx.compId === comp.id) { state.match = null; state.ctx = null; try { localStorage.removeItem(liveKey()); } catch (_) { /* ignore */ } }
    for (const id of res.removed) state.savedIds.delete(id);
    delete state.compHash[comp.id];
    state.pendingDeletes = (state.pendingDeletes || []).concat([comp.id]);
    state.compTab[kind] = kind === 'cup' ? 'groups' : 'div1';
    openComp(kind);
    if (await save()) showToast(`Season ${comp.season} cancelled. Start it again whenever you like.`);
  }

  // ---------- Records: pop-up when one falls ----------
  function recordWithCheck(compId, fixtureId, m, mode) {
    const wasDone = !!C.seasonDone(state.db);
    const before = C.allTimeRecords(state.db);
    C.recordMatch(state.db, compId, fixtureId, m, mode);
    const comp = state.db.competitions.find(c => c.id === compId);
    const f = comp && comp.fixtures.find(x => x.id === fixtureId);
    const after = C.allTimeRecords(state.db);
    const broken = C.brokenRecords(before, after, f && f.matchId);
    if (broken.length) state.newRecords = (state.newRecords || []).concat(broken);
    if (!wasDone && C.seasonDone(state.db) && state.db.clubs && state.db.clubs.seasons) state.ceremonyDue = state.db.clubs.seasons;
    // achievement banners: Player of the Match for a played match, the best performances of simulated ones,
    // and the Team of the Round when this match finished a round
    const dbm = f && f.matchId ? state.db.matches.find(x => x.id === f.matchId) : null;
    const ach = state.achDue || (state.achDue = { perf: [], pom: null });
    if (mode === 'sim') ach.perf.push(...matchHighlights(dbm)); else ach.pom = pomBanner(dbm);
    if (comp && (comp.kind === 'liga' || comp.kind === 'cup')) {
      const r = C.roundsOf(state.db, comp).find(x => x.fx.some(y => y.id === fixtureId));
      const T = r && r.done ? C.teamOfRound(state.db, comp, r.key) : null;
      if (T) (state.totrQ = state.totrQ || []).push(T);
    }
  }
  function flushAchievements() {
    const a = state.achDue; state.achDue = null;
    if (!a) return;
    if (a.pom) pushBanner(a.pom);
    a.perf.sort((x, y) => y.score - x.score).slice(0, 3).forEach(x => pushBanner(x.b));
  }
  function recordHolder(r) {
    const pm = pmap();
    if (r.pid && r.pid2 && pm[r.pid] && pm[r.pid2]) return `<button class="plink" data-player="${r.pid}">${esc(pm[r.pid].name)}</button> & <button class="plink" data-player="${r.pid2}">${esc(pm[r.pid2].name)}</button>`;
    if (r.pid && pm[r.pid]) return `<button class="plink" data-player="${r.pid}">${esc(pm[r.pid].name)}</button>`;
    if (r.team) return chipTeam(r.kind || 'cup', r.team);
    return '';
  }
  function holderText(r) {
    const pm = pmap();
    if (r.pid && pm[r.pid]) return r.pid2 && pm[r.pid2] ? `${pm[r.pid].name} & ${pm[r.pid2].name}` : pm[r.pid].name;
    return r.team ? tname(r.kind || 'cup', r.team) : '';
  }
  // after the record pop-up: Team of the Round pop-up(s), then the season ceremony
  function afterRecords() {
    const q = state.totrQ || [];
    if (!q.length) { maybeCeremony(); return; }
    if (!modal.hidden) return;
    state.totrQ = [];
    const list = q.slice(-3).reverse();
    const kinds = [...new Set(list.map(T => T.comp.kind))];
    modalCard.dataset.kind = '';
    modalCard.innerHTML = `<div class="nr-burst">⭐</div>
      <h2 class="nr-title">Team of the Round</h2>
      <p class="muted note" style="text-align:center;margin:0 0 12px">The 2 best batters, 2 best all-rounders and 2 best bowlers by Player of the Match points. ⭐ best of the round.</p>
      <div class="totr-grid">${list.map(T => totrCardHTML(T, true)).join('')}</div>
      <div class="btn-row" style="justify-content:flex-end;margin-top:14px">${kinds.length === 1 ? '<button class="secondary" id="totr-all">All rounds</button>' : ''}<button class="primary" id="totr-close">Close</button></div>`;
    modal.hidden = false;
    bindPlayerLinks(modalCard);
    document.getElementById('totr-close').onclick = () => { modal.hidden = true; maybeCeremony(); };
    const all = document.getElementById('totr-all');
    if (all) all.onclick = () => { modal.hidden = true; state.compTab[kinds[0]] = 'totr'; openComp(kinds[0]); };
  }
  function showRecordPopup() {
    const list = state.newRecords || [];
    if (!list.length) { afterRecords(); return; }
    if (!modal.hidden) return;
    state.newRecords = [];
    const rows = list.map(r => `<li class="nr-row">
      <div class="cc-kicker">${esc(r.label)}</div>
      <div class="nr-val">${esc(String(r.val))}</div>
      <div class="nr-who">${recordHolder(r)}${r.sub ? ` <span class="muted">· ${esc(r.sub)}</span>` : ''}</div>
      <div class="muted nr-prev">Old record: ${esc(String(r.prev.val))} · ${esc(holderText(r.prev))}</div>
    </li>`).join('');
    modalCard.dataset.kind = '';
    modalCard.innerHTML = `<div class="nr-burst">🏆</div>
      <h2 class="nr-title">${list.length === 1 ? 'Record broken!' : `${list.length} records broken!`}</h2>
      <ul class="nr-list">${rows}</ul>
      <div class="btn-row" style="justify-content:flex-end;margin-top:14px"><button class="secondary" id="nr-all">All records</button><button class="primary" id="nr-close">Great</button></div>`;
    modal.hidden = false;
    bindPlayerLinks(modalCard);
    document.getElementById('nr-close').onclick = () => { modal.hidden = true; afterRecords(); };
    document.getElementById('nr-all').onclick = () => { modal.hidden = true; state.screen = 'history'; render(); setTimeout(() => { const el = document.getElementById('records-panel'); if (el) el.scrollIntoView({ behavior: 'smooth' }); }, 50); };
  }

  function playFixture(comp, fid) {
    if (liveMatchInProgress()) {
      if (state.ctx && state.ctx.fixtureId === fid) { resumeLive(); return; }
      showToast('Finish or resume the match in progress first (Home → Resume).', true); return;
    }
    const f = comp.fixtures.find(x => x.id === fid);
    state.ctx = { compId: comp.id, fixtureId: f.id, recorded: false };
    state.match = C.buildMatch(state.db, comp, f);
    state.tossInfo = null; state.screen = 'toss';
    render();
  }

  async function simFixtures(comp, ids) {
    for (const id of ids) {
      const f = comp.fixtures.find(x => x.id === id);
      if (!f || f.result) continue;
      if (state.ctx && state.ctx.fixtureId === id && liveMatchInProgress()) continue;
      recordWithCheck(comp.id, f.id, C.simulateFixture(state.db, comp, f), 'sim');
    }
    if (comp.status === 'complete') {
      state.compTab[comp.kind] = comp.kind === 'cup' ? 'knockout' : comp.tableOnly ? 'div1' : 'playoffs';
      if (comp.summary.playerOfSeries) setTimeout(() => showToast(`Player of the series: ${comp.summary.playerOfSeries.name}`), 2200);
    }
    render();
    setTimeout(showRecordPopup, 400);
    setTimeout(flushAchievements, 250);
    await save();
  }

  function standingsTable(kind, rows, qualify, rowClass) {
    return `<div class="table-scroll"><table class="card standings"><thead><tr><th>#</th><th>Team</th><th>P</th><th>W</th><th>L</th><th>T</th><th>Pts</th><th>NRR</th></tr></thead><tbody>
      ${rows.map((r, i) => `<tr class="${rowClass ? rowClass(i, rows.length) : i < qualify ? 'q' : ''}"><td>${i + 1}</td><td><span class="tchip" data-team="${kind}:${r.id}" role="button" tabindex="0"><span class="dot" style="background:${tcolor(kind, r.id)}"></span><span class="full">${esc(tname(kind, r.id))}</span><span class="abbr">${esc(C.teamOf(state.db, kind, r.id).short)}</span></span></td><td>${r.p}</td><td>${r.w}</td><td>${r.l}</td><td>${r.t}</td><td><b>${r.pts}</b></td><td>${r.p ? (r.nrr >= 0 ? '+' : '') + r.nrr.toFixed(2) : '–'}</td></tr>`).join('')}
    </tbody></table></div>`;
  }
  function leagueTableHTML(comp) {
    return standingsTable('league', C.leagueTable(state.db, comp), 4) + `<p class="muted note">Top 4 reach the semifinals. Win 2 pts, tie 1. Ties on points split by net run rate.</p>`;
  }
  // ---------- What's at stake (qualification race) ----------
  function raceScopeOf(comp, f) {
    if (f.stage === 'group') return { type: 'group', g: f.group };
    if (f.stage === 'R2') return { type: 'r2', g: f.group };
    if (f.stage === 'league' && comp.divisions) return { type: 'div', d: f.div };
    return null;
  }
  const zoneWord = (scope, comp) => scope.type === 'div' ? (comp && comp.tableOnly ? 'champions' : scope.d === 1 || (comp && comp.kind === 'liga') ? 'in the semifinals' : 'promoted') : 'through';
  const namesJoin = arr => arr.length <= 1 ? arr.join('') : arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];

  // Plain words: what a team needs (no percentages)
  function stakeNote(comp, scope, r, id) {
    const t = r.teams[id], kind = comp.kind, Z = zoneWord(scope, comp);
    if (t.status === 'in') return `✓ ${comp.tableOnly ? 'Champions' : scope.type === 'div' && scope.d >= 2 && kind !== 'liga' ? 'Promoted' : scope.type === 'div' ? 'In the semifinals' : 'Through'}`;
    if (t.status === 'out' && comp.tableOnly) return 'Can\'t win the title';
    if (t.status === 'out') return comp.format === 'v3' && scope.type === 'group' ? 'Can\'t finish top 2 · can still go through as one of the 2 best third-placed clubs' : 'Out';
    const nm = x => tname(kind, x);
    const opp = namesJoin(t.left.map(nm));
    const conds = list => namesJoin((list || []).map(q => `${nm(q.winner)} beat ${nm(q.loser)}`));          // "... if X beat Y"
    const needs = list => namesJoin((list || []).map(q => `${nm(q.winner)} to beat ${nm(q.loser)}`));     // "needs X to beat Y" 
    if (!r.exact) return t.left.length ? `${t.left.length} match${t.left.length === 1 ? '' : 'es'} left` : 'Waits for the other results';
    // how big a win they need on net run rate (one match left)
    const marginTxt = () => {
      const m = t.margin;
      if (!m) return '';                       // several matches left: no exact margin yet
      const parts = [];
      if (m.runs) parts.push(`by ${m.runs}+ run${m.runs === 1 ? '' : 's'} batting first`);
      if (m.spare === 0) parts.push('any win when chasing');
      else if (m.spare) parts.push(`with ${m.spare}+ ball${m.spare === 1 ? '' : 's'} to spare when chasing`);
      if (!parts.length) return null;
      return parts.join(', or ');
    };
    const rivalTxt = () => t.rival ? ` to finish above ${nm(t.rival)} on net run rate${t.rivalPlays ? ` (if ${nm(t.rival)}'s run rate stays as it is)` : ''}` : '';
    if (!t.left.length) {
      const need = t.needsIf && t.needsIf.length ? `needs ${needs(t.needsIf)}` : 'waits for the other results';
      return `Done · ${need}${t.nrr ? ', then net run rate decides' : ''}`;
    }
    const verb = t.loseCan ? 'Beat' : 'Must beat';
    if (t.winAllSure) return `${verb} ${opp} and they're ${Z}`;
    const mt = marginTxt();
    if (t.winSureSome) {
      // no single result needed: several combinations of other results would do
      let s = t.sureIf && t.sureIf.length ? `${verb} ${opp} and they're ${Z} if ${conds(t.sureIf)}` : `${verb} ${opp}, and with the right results elsewhere they're ${Z}`;
      if (t.rival) s += mt === '' ? `. Otherwise they need big enough wins${rivalTxt() || ' (net run rate decides)'}` : mt ? `. Otherwise they need to win ${mt}${rivalTxt()}` : `. Otherwise only a near-impossible win${rivalTxt()} would do`;
      return s;
    }
    if (t.winAllCan) {
      const help = t.tieIf && t.tieIf.length ? `, and needs ${needs(t.tieIf)}` : '';
      if (mt === '') return `Must beat ${opp} by big enough margins${rivalTxt() || ' (net run rate decides)'}${help}`;
      if (!mt) return `Needs a near-impossible win over ${opp}${rivalTxt()}`;
      return `Must beat ${opp} ${mt}${rivalTxt()}${help}`;
    }
    return 'Out';
  }

  // One line per team in the next match: what this game means for them
  function nextStakeHTML(comp, f) {
    const scope = raceScopeOf(comp, f);
    if (!scope) return '';
    const r = C.raceFor(state.db, comp, scope);
    if (!r || !r.exact) return '';
    const lines = [f.home, f.away].map(id => {
      const t = r.teams[id];
      if (t.status !== 'race') return '';
      return `<div><b>${esc(tname(comp.kind, id))}:</b> ${esc(stakeNote(comp, scope, r, id))}</div>`;
    }).filter(Boolean);
    return lines.length ? `<div class="next-stake"><span class="cc-kicker">At stake</span>${lines.join('')}</div>` : '';
  }

  function raceHTML(comp, scope) {
    const r = C.raceFor(state.db, comp, scope);
    if (!r) return '';
    const kind = comp.kind;
    const rows = r.order.map(id => {
      const t = r.teams[id];
      const cls = t.status === 'in' ? 'in' : t.status === 'out' ? 'out' : '';
      const down = r.bottom && t.down !== null ? (t.down === 'down' ? '<span class="st-down">⬇ relegated</span>' : t.down === 'safe' || !t.down ? '' : '<span class="st-down">⬇ relegation danger</span>') : '';
      return `<li class="${cls}">${chipTeam(kind, id)}<span class="st-note">${esc(stakeNote(comp, scope, r, id))}${down ? ' · ' + down : ''}</span></li>`;
    }).join('');
    const pars = Object.values(r.teams).map(t => t.margin && t.margin.par).filter(Boolean);
    return `<div class="stake">
      <h3>What's at stake <span class="muted">· ${r.matchesLeft} match${r.matchesLeft === 1 ? '' : 'es'} left</span></h3>
      <ul class="stake-list">${rows}</ul>
      ${pars.length ? `<p class="muted note">Winning margins assume the side batting first makes about ${pars[0]} (this season's average first innings).</p>` : ''}
    </div>`;
  }

  function divisionHTML(comp, d) {
    const rows = C.divTable(state.db, comp, d);
    if (comp.kind === 'liga') {
      const prev = comp.divisionsFrom ? state.db.competitions.find(c => c.kind === 'liga' && c.season === comp.divisionsFrom) : null;
      const mv = prev && prev.summary && prev.summary.moves;
      const nm = id => esc(tname('liga', id));
      const came = mv ? [...(mv.upTo[d] || []).map(id => `${nm(id)} ⬆`), ...(mv.downTo[d] || []).map(id => `${nm(id)} ⬇`)] : [];
      const fresh = d === 3 && prev ? comp.divisions[3].filter(id => !prev.divisions || ![1, 2, 3].some(k => prev.divisions[k].includes(id))) : [];
      came.push(...fresh.map(id => `${nm(id)} (new)`));
      const intro = came.length ? `<p class="muted note" style="margin-top:0">New in the ${d}. Liga this season: <b>${came.join(', ')}</b></p>`
        : comp.seededBy && d === 1 ? `<p class="muted note" style="margin-top:0">First Städteliga season: divisions set by ${comp.seededBy === 'cup' ? 'how far each club got in the last Städtepokal' : 'squad strength'}.</p>` : '';
      const ch = C.ligaChangeover(state.db, comp);
      const down = ch ? (d === 1 ? 1 : 0) : (d < 3 ? 2 : 0);
      const cls = (i, n) => [i < (comp.tableOnly ? 1 : 4) ? 'q' : '', d > 1 && i < 2 ? 'up' : '', down && i >= n - down ? 'rel' : ''].filter(Boolean).join(' ');
      const note = (comp.tableOnly ? `<span class="zone q">Top of the table</span> wins the ${d === 1 ? 'Städteliga' : `${d}. Liga title`} (no semifinals or final).` : `<span class="zone q">Top 4</span> play the semifinals for the ${d}. Liga title.`)
        + (d > 1 ? ` <span class="zone up">Top 2</span> go up to the ${d - 1}. Liga.` : '')
        + (down ? ` <span class="zone rel">${down === 1 ? 'Bottom club' : 'Bottom 2'}</span> ${down === 1 ? 'goes' : 'go'} down to the ${d + 1}. Liga.` : '')
        + (ch ? ` <b>Changeover season:</b> from next season every division has 7 clubs (Dresden joins, and all 21 clubs play the Städteliga), so this time ${d === 1 ? 'only the bottom club goes down' : d === 2 ? 'nobody goes down' : 'the 3. Liga is joined by the 2 Städtepokal-only clubs and Dresden'}.` : '');
      return intro + standingsTable('liga', rows, 0, cls) + `<p class="muted note">${note} ${comp.tableOnly ? 'The title, promotion' : 'Promotion'} and relegation go by this table. Win 2 pts. Level on points: net run rate decides.</p>` + divLeadersHTML(comp, d);
    }
    const prev = comp.divisionsFrom ? state.db.competitions.find(c => c.kind === 'league' && c.season === comp.divisionsFrom) : null;
    const moved = prev && prev.summary ? (d === 1 ? prev.summary.promoted : prev.summary.relegated) : null;
    const po = comp.playoffs, bl = po === 2;
    const cls = d === 1 ? (i, n) => i < 4 ? 'q' : i >= n - 2 ? 'rel' : (bl ? i === 5 : po && (i === 4 || i === 5)) ? 'po' : ''
      : (i) => i < 2 ? 'up' : (bl ? i === 2 : po && (i === 2 || i === 3)) ? 'po' : '';
    const note = d === 1
      ? (bl ? '<span class="zone q">Top 4</span> play the semifinals for the title. <span class="zone po">6th</span> plays the 2. Liga\'s 3rd in a play-off: the winner plays in the 1. Liga next season. <span class="zone rel">Bottom 2</span> go down to the 2. Liga.'
        : po ? '<span class="zone q">Top 4</span> play the semifinals for the title. <span class="zone po">5th v 6th</span> play a relegation play-off: the loser goes down. <span class="zone rel">Bottom 2</span> go down to the 2. Liga.'
            : '<span class="zone q">Top 4</span> play the semifinals. <span class="zone rel">Bottom 2</span> go down to the 2. Liga next season.')
      : (bl ? '<span class="zone up">Top 2</span> go up to the 1. Liga. <span class="zone po">3rd</span> plays the 1. Liga\'s 6th in a play-off: the winner plays in the 1. Liga next season. The top 4 also play semifinals and a final for the 2. Liga title.'
        : po ? '<span class="zone up">Top 2</span> go up to the 1. Liga. <span class="zone po">3rd v 4th</span> play a promotion play-off: the winner goes up too. The top 4 also play semifinals and a final for the 2. Liga title.'
            : '<span class="zone up">Top 2</span> go up to the 1. Liga next season.');
    const intro = moved && moved.length ? `<p class="muted note" style="margin-top:0">${d === 1 ? 'Promoted' : 'Relegated'} last season: <b>${moved.map(esc).join(', ')}</b></p>`
      : comp.seededBy && d === 1 ? `<p class="muted note" style="margin-top:0">First Bundesliga season: the ${comp.seededBy === 'table' ? 'top 8 of the last Länderliga table' : '8 strongest squads'} start in the 1. Liga.</p>` : '';
    return intro + standingsTable('league', rows, 0, cls) + `<p class="muted note">${note} Win 2 pts. Level on points: net run rate decides.</p>` + (comp.stage === 'league' ? raceHTML(comp, { type: 'div', d }) : '');
  }

  function groupsHTML(comp) {
    return `<div class="groups">${Object.keys(comp.groups).map(g => `<div><h3>Group ${g}</h3>${standingsTable('cup', C.groupTable(state.db, comp, g), 2)}${comp.stage === 'group' ? raceHTML(comp, { type: 'group', g }) : ''}</div>`).join('')}</div>
      ${comp.format === 'v3' ? thirdsHTML(comp) : ''}
      <p class="muted note">${comp.format === 'v2' ? 'Top 2 in each group reach the second round.' : comp.format === 'v3' ? 'Top 2 in each group and the 2 best third-placed clubs reach the Round of 16.' : 'Top 2 in each group reach the Round of 16.'}</p>`;
  }

  // Städtepokal (21 clubs): the third-placed clubs of all 7 groups; the best 2 reach the Round of 16
  function thirdsHTML(comp) {
    const rows = C.thirdPlaced(state.db, comp);
    if (!rows.length) return '';
    return `<div class="thirds"><h3>Best third-placed clubs</h3>
      ${standingsTable('cup', rows, 2)}
      <p class="muted note" style="margin-top:4px">Groups: ${rows.map(r => r.group).join(' · ')}. The top 2 of this table go through${comp.stage === 'group' ? ' (as things stand)' : ''}.</p></div>`;
  }

  function round2HTML(comp) {
    if (!comp.groups2) {
      return `<p class="muted" style="margin-top:0">The second round starts when the group stage is finished.</p>
        <div class="groups"><div><h3>Group X</h3><p class="muted note">Winners of groups A, C and E, runners-up of B and D</p></div>
        <div><h3>Group Y</h3><p class="muted note">Winners of groups B and D, runners-up of A, C and E</p></div></div>`;
    }
    return `<div class="groups">${['X', 'Y'].map(g => `<div><h3>Group ${g}</h3>${standingsTable('cup', C.round2Table(state.db, comp, g), 2)}${comp.stage === 'R2' ? raceHTML(comp, { type: 'r2', g }) : ''}</div>`).join('')}</div>
      <p class="muted note">Top 2 in each group reach the semifinals: X1 v Y2 and Y1 v X2.</p>`;
  }

  function koMatchHTML(comp, f) {
    if (!f) return `<div class="ko tbd"><span class="muted">To be decided</span></div>`;
    const kind = comp.kind;
    const side = id => {
      const won = f.result && f.result.winner === id;
      return `<div class="ko-side ${f.result ? (won ? 'won' : 'lost') : ''}">${chipTeam(kind, id)}<span class="num">${f.result ? esc(f.result.score[id]) : ''}</span></div>`;
    };
    return `<div class="ko">${side(f.home)}${side(f.away)}
      <div class="ko-foot">${f.result ? `<button class="plink" data-match="${f.id}">Scorecard</button>` : `<button class="plink" data-play="${f.id}">Play</button> · <button class="plink" data-sim="${f.id}">Sim</button>`}</div></div>`;
  }
  function bracketHTML(comp) {
    const st = s => comp.fixtures.filter(f => f.stage === s);
    if (comp.kind === 'liga') {
      const col = (s, d, label, n) => { const l = st(s).filter(f => f.div === d); return `<div class="bcol"><h3>${label}</h3><div class="bcol-list">${Array.from({ length: n }, (_, i) => koMatchHTML(comp, l[i])).join('')}</div></div>`; };
      return `${comp.stage === 'league' ? '<p class="muted note" style="margin-top:0">These matches are set when the league stage is finished.</p>' : ''}
        ${[1, 2, 3].map(d => `<h3 class="po-h">${d}. Liga · ${d === 1 ? 'Städteliga title' : 'title'}</h3>
        <div class="bracket">${col('SF', d, 'Semifinals (1st v 4th, 2nd v 3rd)', 2)}${col('F', d, 'Final', 1)}</div>`).join('')}
        <p class="muted note">A tied knockout is decided on boundary count. Promotion and relegation go by the league table, not the play-offs.</p>`;
    }
    if (comp.playoffs) {
      const col = (s, label, n) => `<div class="bcol"><h3>${label}</h3><div class="bcol-list">${Array.from({ length: n }, (_, i) => koMatchHTML(comp, st(s)[i])).join('')}</div></div>`;
      const po = k => comp.fixtures.find(f => f.stage === 'PO' && f.po === k);
      const waiting = comp.stage === 'league';
      return `${waiting ? '<p class="muted note" style="margin-top:0">These matches are set when the league stage is finished.</p>' : ''}
        <h3 class="po-h">1. Liga · title</h3>
        <p class="muted note" style="margin-top:0">Semifinals: 1st v 4th and 2nd v 3rd. The winner of the final is the Länderliga champion.</p>
        <div class="bracket">${col('SF', 'Semifinals', 2)}${col('F', 'Final', 1)}</div>
        <h3 class="po-h">2. Liga · title</h3>
        <p class="muted note" style="margin-top:0">Semifinals: 1st v 4th and 2nd v 3rd of the 2. Liga, then the 2. Liga final.</p>
        <div class="bracket">${col('SF2', 'Semifinals', 2)}${col('F2', 'Final', 1)}</div>
        <h3 class="po-h">${comp.playoffs === 2 ? 'Play-off' : 'Play-offs'}</h3>
        ${comp.playoffs === 2 ? `<div class="bracket">
          <div class="bcol"><h3>1. Liga 6th v 2. Liga 3rd</h3><p class="muted note" style="margin:0 0 6px">The winner plays in the 1. Liga next season, the loser in the 2. Liga</p><div class="bcol-list">${koMatchHTML(comp, po('x'))}</div></div>
        </div>` : `<div class="bracket">
          <div class="bcol"><h3>Relegation · 1. Liga 5th v 6th</h3><p class="muted note" style="margin:0 0 6px">Loser goes down</p><div class="bcol-list">${koMatchHTML(comp, po('rel'))}</div></div>
          <div class="bcol"><h3>Promotion · 2. Liga 3rd v 4th</h3><p class="muted note" style="margin:0 0 6px">Winner goes up</p><div class="bcol-list">${koMatchHTML(comp, po('pro'))}</div></div>
        </div>`}
        <p class="muted note">Bottom 2 of the 1. Liga go down and the top 2 of the 2. Liga go up directly. A tied knockout is decided by a Super Over.</p>`;
    }
    const stages = comp.kind === 'league' || comp.format === 'v2' ? [['SF', 'Semifinals', 2], ['F', 'Final', 1]] : [['R16', 'Round of 16', 8], ['QF', 'Quarterfinals', 4], ['SF', 'Semifinals', 2], ['F', 'Final', 1]];
    const cols = stages.map(([s, label, n]) => {
      const list = st(s);
      return `<div class="bcol"><h3>${label}</h3><div class="bcol-list">${Array.from({ length: n }, (_, i) => koMatchHTML(comp, list[i])).join('')}</div></div>`;
    }).join('');
    const intro = comp.kind === 'league' ? (comp.format === 'div' ? 'Semifinals: 1st v 4th and 2nd v 3rd of the 1. Liga.' : 'Semifinals: 1st v 4th and 2nd v 3rd after the league stage.')
      : comp.format === 'v2' ? 'Semifinals: winner of second-round Group X v runner-up of Group Y, and winner of Y v runner-up of X.'
      : comp.format === 'v3' ? 'Round of 16: the 7 group winners, 7 runners-up and 2 best third-placed clubs, seeded 1–16 (winners first, then runners-up, then thirds; by points and net run rate). 1 v 16, 2 v 15 and so on; two clubs from the same group don\'t meet in the Round of 16.'
      : 'Group winners play runners-up from the neighbouring group.';
    return `<p class="muted note" style="margin-top:0">${intro} A tied knockout is decided on boundary count.</p><div class="bracket">${cols}</div>`;
  }

  function fixturesHTML(comp) {
    const kind = comp.kind;
    const groups = [];
    for (const f of comp.fixtures) {
      const key = f.stage === 'league' ? `Round ${f.round}` : f.stage === 'group' ? `Group stage · matchday ${f.round}` : f.stage === 'R2' ? `Second round · round ${f.round}` : C.STAGE_LABEL[f.stage];
      let g = groups.find(x => x.key === key); if (!g) groups.push(g = { key, list: [] });
      g.list.push(f);
    }
    // show unfinished rounds first, newest results after
    const open = groups.filter(g => g.list.some(f => !f.result)), closed = groups.filter(g => g.list.every(f => f.result)).reverse();
    return [...open, ...closed].map(g => `<div class="fx-group"><h3>${g.key}</h3>${g.list.map(f => `<div class="fx">
        <div class="fx-teams">${f.group ? `<span class="gtag">${f.group}</span>` : f.div ? `<span class="gtag">${f.div}. Liga</span>` : ''}${chipTeam(kind, f.home)}<span class="vs">v</span>${chipTeam(kind, f.away)}${f.home && f.away && kind !== 'league' ? derbyTag(f.home, f.away) : ''}</div>
        <div class="fx-res">${f.result ? `<button class="plink" data-match="${f.id}">${esc(f.result.text)}</button>` : `<button class="mini" data-play="${f.id}">Play</button><button class="mini ghost" data-sim="${f.id}">Sim</button>`}</div>
      </div>`).join('')}</div>`).join('');
  }

  function squadsHTML(kind, comp) {
    const pm = pmap();
    const teams = comp ? C.squadsFor(state.db, comp) : kind === 'liga' ? C.ligaClubs(state.db).map(id => C.teamOf(state.db, 'cup', id)) : C.teamsOf(state.db, kind);
    const reserves = kind === 'league' ? state.db.players.filter(p => !p.state) : [];
    const card = (t) => `<div class="squad"><h3>${chipTeam(kind, t.id)}</h3><ul>${t.players.map(id => pm[id]).sort((a, b) => b.bat - a.bat).map(p => `<li><button class="plink" data-player="${p.id}">${esc(p.name)}</button>${formIconOf(p.id)}<span class="rt">BAT ${p.bat} · BOWL ${p.bowl} <span class="type-pill ${p.type}">${p.type}</span></span></li>`).join('')}</ul></div>`;
    return `<p class="muted note" style="margin-top:0">${kind === 'league'
      ? 'Each state fields 7 players: its own cities\' players first, with small states topped up from the big ones.'
      : kind === 'liga' || C.clubEra(state.db) ? `Each club fields the same ${teams[0].players.length} players in the Städteliga and the Städtepokal.` : `Each city fields its ${teams[0].players.length} players.`} The two openers (best batters) don't bowl. 🔥 in form · ❄️ out of form.</p>
      <div class="squads">${teams.map(card).join('')}</div>
      ${reserves.length ? `<p class="muted note">Not in a state squad this year (they still play in the Städtepokal): ${reserves.map(p => esc(p.name)).join(', ')}</p>` : ''}`;
  }

  // ======================= SCORECARD (saved match) =======================
  function openMatchCard(id) {
    const m = state.db.matches.find(x => x.id === id);
    if (!m) return;
    const pm = pmap(), kind = m.comp;
    modalCard.dataset.kind = kind;
    const inns = m.innings.map(I => {
      const bowlTeam = m.teams.find(t => t !== I.team);
      return `<div class="inn-title"><h2>${chipTeam(kind, I.team)}</h2><span class="num">${I.runs}/${I.wkts} (${E.oversStr(I.balls)} ov)</span></div>
      <div class="table-scroll"><table class="card"><thead><tr><th>Batter</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr></thead><tbody>
        ${I.batting.map(b => `<tr><td><button class="plink" data-player="${b.pid}">${esc(pm[b.pid].name)}</button><span class="how">${esc(b.how)}</span></td><td><b>${b.r}</b></td><td>${b.b}</td><td>${b.f4}</td><td>${b.s6}</td><td>${b.b ? (b.r * 100 / b.b).toFixed(0) : '–'}</td></tr>`).join('')}
      </tbody></table></div>
      <div class="card-meta">Extras ${I.extras}${I.dnb.length ? ` · Did not bat: ${I.dnb.map(p => `<button class="plink" data-player="${p}">${esc(pm[p].name)}</button>`).join(', ')}` : ''}</div>
      <div class="table-scroll"><table class="card"><thead><tr><th>${esc(tname(kind, bowlTeam))} bowling</th><th>O</th><th>M</th><th>R</th><th>W</th><th>Econ</th></tr></thead><tbody>
        ${I.bowling.map(b => `<tr><td><button class="plink" data-player="${b.pid}">${esc(pm[b.pid].name)}</button></td><td>${E.oversStr(b.balls).replace('.0', '')}</td><td>${b.m}</td><td>${b.r}</td><td><b>${b.w}</b></td><td>${b.balls ? (b.r * 6 / b.balls).toFixed(1) : '–'}</td></tr>`).join('')}
      </tbody></table></div>${partsLine(I.parts, pid => (pm[pid] ? pm[pid].name : pid))}<div style="height:14px"></div>`;
    }).join('');
    modalCard.innerHTML = `<div class="cc-kicker">${esc(m.compName)} S${m.season} · ${esc(C.STAGE_LABEL[m.stage])}${m.group ? ' ' + m.group : ''} · ${m.mode === 'played' ? 'played' : 'simulated'}</div>
      <h2 style="margin:4px 0 2px">${esc(m.result)}</h2>
      <p class="muted" style="margin:0 0 10px;font-size:13px">${derbyTag(m.teams[0], m.teams[1])}Player of the match: <button class="plink" data-player="${m.motm}">${esc(pm[m.motm].name)}</button> (${esc(C.figuresLine(m.innings, m.motm))}) · ${esc(E.PITCHES[m.pitch].label)} pitch</p>
      ${m.comp === 'liga' || m.comp === 'cup' ? reportHTML(m) : ''}
      ${inns}
      ${(m.superOvers || []).length ? `<h3 style="margin:4px 0 8px">Super Over${m.superOvers.length > 2 ? 's' : ''}</h3>
        <div class="so-list">${m.superOvers.map(s => `<div class="so-row"><span class="so-tag">${s.n > 1 ? s.n + '. ' : ''}Super Over</span>${chipTeam(kind, s.team)} <b class="num">${s.runs}/${s.wkts}</b>
          <span class="muted">${s.batting.map(b => `${esc(pm[b.pid].name)} ${b.r}${b.out ? '' : '*'} (${b.b})`).join(', ')} · bowled by ${s.bowling.map(b => `${esc(pm[b.pid].name)} ${b.w}/${b.r}`).join(', ')}</span></div>`).join('')}</div>
        <p class="muted note" style="margin-bottom:14px">Super Over runs and wickets don't count in player stats.</p>` : ''}
      <button class="primary" id="btn-close-modal">Close</button>`;
    modal.hidden = false;
    document.getElementById('btn-close-modal').onclick = () => { modal.hidden = true; };
    bindPlayerLinks(modalCard);
  }

  // ======================= PLAYERS =======================
  const PL_COLS = [
    ['name', 'Player'], ['mat', 'Mat'], ['runs', 'Runs'], ['balls', 'Balls'], ['hs', 'HS'], ['avg', 'Avg'], ['sr', 'SR'], ['f4', '4s'], ['s6', '6s'],
    ['wkts', 'Wkts'], ['overs', 'Ov'], ['econ', 'Econ'], ['best', 'Best'], ['motm', 'PoM'], ['pos', 'PoS'],
  ];
  // stats of one season, worked out from its scorecards (kept until a new match comes in)
  let seasonStatsCache = null;
  function seasonStatsFor(db, season) {
    const key = `${season.key}|${season.ids.join(',')}|${db.matches.length}`;
    if (!seasonStatsCache || seasonStatsCache.db !== db || seasonStatsCache.key !== key) seasonStatsCache = { db, key, st: C.computeStats(db, new Set(season.ids)) };
    return seasonStatsCache.st;
  }
  // Runs and wickets per season on the player card (oldest season first)
  const seasonAllCache = new Map();
  function seasonChartHTML(db, pid, seasons) {
    const list = seasons.slice().reverse().map(x => {
      const key = `${x.key}|${x.ids.join(',')}|${db.matches.length}`;
      if (!seasonAllCache.has(key)) seasonAllCache.set(key, C.computeStats(db, new Set(x.ids)));
      const a = (seasonAllCache.get(key)[pid] || {}).all || {};
      return { x, mat: a.mat || 0, runs: a.runs || 0, wkts: a.wkts || 0 };
    });
    if (list.filter(r => r.mat).length < 2) return '';
    const bars = (field, cls, unit) => {
      const max = Math.max(1, ...list.map(r => r[field]));
      return `<div class="sc-chart"><div class="sc-h">${unit} per season</div>${list.map(r => `<div class="sc-row">
        <span class="sc-l" title="${esc(r.x.parts)}">${r.x.key === 'early' ? 'Early' : 'S' + r.x.key.slice(1)}</span>
        <span class="sc-track"><span class="sc-bar ${cls}" style="width:${(r[field] * 100 / max).toFixed(1)}%"></span></span>
        <span class="sc-v num">${r.mat ? r[field] : '<span class="muted">–</span>'}</span></div>`).join('')}</div>`;
    };
    return `<h3 style="margin-top:14px">Season by season</h3><div class="sc-wrap">${bars('runs', 'runs', 'Runs')}${bars('wkts', 'wkts', 'Wickets')}</div>
      <p class="muted" style="font-size:12px;margin:6px 0 0">– = did not play that season. Pick a season above for the full numbers.</p>`;
  }
  function renderPlayers() {
    const db = state.db, pm = pmap();
    const q = state.plSearch.trim().toLowerCase();
    const lk = C.leagueKind(db), hasOld = db.competitions.some(c => c.kind === 'league');
    const seasons = C.statSeasons(db);
    let season = seasons.find(x => x.key === state.plSeason) || null;
    if (!season) state.plSeason = 'all';
    // a season only shows the chips of the competitions it had
    const kinds = season ? new Set(db.competitions.filter(c => season.ids.includes(c.id)).map(c => c.kind)) : null;
    const showChip = k => !kinds || kinds.has(k);
    if (!(db.stats[db.players[0].id] || {})[state.plFilter] || (state.plFilter !== 'all' && !showChip(state.plFilter))) state.plFilter = 'all';
    const f = state.plFilter;
    const stats = season ? seasonStatsFor(db, season) : db.stats;
    let rows = db.players.map(p => ({ p, s: C.fmtStats((stats[p.id] || {})[f] || stats[p.id].all) }));
    const played = rows.some(r => r.s.mat);
    if (q) rows = rows.filter(r => r.p.name.toLowerCase().includes(q) || tname('cup', r.p.city).toLowerCase().includes(q) || (r.p.state && tname('league', r.p.state).toLowerCase().includes(q)));
    const key = state.plSort;
    const num = (r) => {
      const s = r.s;
      if (key === 'avg') return s.avg === '–' ? -1 : +s.avg;
      if (key === 'sr') return s.sr === '–' ? -1 : +s.sr;
      if (key === 'econ') return s.econ === '–' ? 999 : +s.econ;
      if (key === 'overs') return s.ballsBowled;
      if (key === 'best') return s.bestW * 1000 - s.bestR;
      return s[key];
    };
    rows.sort((a, b) => key === 'name' ? a.p.name.localeCompare(b.p.name) : key === 'econ' ? num(a) - num(b) : (num(b) - num(a) || b.s.runs - a.s.runs));
    const fChip = (k, l) => `<button class="chip ${f === k ? 'selected' : ''}" data-plf="${k}">${l}</button>`;
    app.innerHTML = `<section>
      <div class="setup-hero"><h1>Player stats</h1><p>All 120 players. Career totals combine both competitions; switch to see each one alone, or pick a season to see only that season. Tap a column to sort, tap a name for the full record.</p></div>
      <div class="panel">
        <div class="pl-tools">
          <div class="chips">${fChip('all', season ? 'All' : 'Career')}${lk === 'liga' && showChip('liga') ? fChip('liga', 'Städteliga') : ''}${showChip('cup') ? fChip('cup', 'Städtepokal') : ''}${hasOld && showChip('league') ? fChip('league', lk === 'liga' ? 'Länderliga (old)' : 'Länderliga') : ''}</div>
          <div class="pl-right">
            <select id="pl-season" aria-label="Season">
              <option value="all">All seasons</option>
              ${seasons.map(x => `<option value="${x.key}" ${x.key === state.plSeason ? 'selected' : ''}>${esc(x.label)}${x.current ? ' (now)' : ''}</option>`).join('')}
            </select>
            <input id="pl-search" type="search" placeholder="Search player or club" value="${esc(state.plSearch)}">
          </div>
        </div>
        ${season ? `<p class="muted pl-scope">${esc(season.label)}: ${esc(season.parts)}${played ? '' : ' · no matches played yet'}</p>` : ''}
        <div class="table-scroll"><table class="card players-table"><thead><tr>${PL_COLS.map(([k, l]) => `<th class="${k === key ? 'sorted' : ''}"><button data-sort="${k}">${l}</button></th>`).join('')}</tr></thead><tbody>
          ${rows.map(({ p, s }) => `<tr><td><button class="plink" data-player="${p.id}">${esc(p.name)}</button><span class="how">${esc(tname('cup', p.city))}${p.state && lk === 'league' ? ' · ' + esc(C.teamOf(db, 'league', p.state).short) : ''}</span></td>
            <td>${s.mat}</td><td><b>${s.runs}</b></td><td>${s.balls}</td><td>${s.hsText}</td><td>${s.avg}</td><td>${s.sr}</td><td>${s.f4}</td><td>${s.s6}</td>
            <td><b>${s.wkts}</b></td><td>${s.overs}</td><td>${s.econ}</td><td>${s.best}</td><td>${s.motm}</td><td>${s.pos}</td></tr>`).join('')}
        </tbody></table></div>
      </div>
    </section>`;
    app.querySelectorAll('[data-plf]').forEach(b => b.onclick = () => { state.plFilter = b.dataset.plf; renderPlayers(); });
    document.getElementById('pl-season').onchange = e => { state.plSeason = e.target.value; renderPlayers(); };
    app.querySelectorAll('[data-sort]').forEach(b => b.onclick = () => { state.plSort = b.dataset.sort; renderPlayers(); });
    const s = document.getElementById('pl-search');
    s.oninput = () => { state.plSearch = s.value; const pos = s.selectionStart; renderPlayers(); const n = document.getElementById('pl-search'); n.focus(); n.setSelectionRange(pos, pos); };
    bindPlayerLinks();
  }


  // ---------- Quick look: hover (mouse) or long press (touch) on a player or team ----------
  // Which competition a name belongs to where it's shown: a marked area (match card, leaderboard),
  // the live match, or the competition page you're on.
  function hoverKind(el) {
    const mk = el.closest('[data-kind]');
    if (mk && mk.dataset.kind) return mk.dataset.kind;
    if (state.screen === 'play' && state.ctx) { const c = compById(state.ctx.compId); if (c) return c.kind; }
    if (state.screen === 'comp' && state.compKind) return state.compKind;
    return null;
  }
  const kindName = k => C.COMPS[k] ? C.COMPS[k].name : 'all competitions';

  function playerQuickHTML(pid, kind) {
    const db = state.db, p = pmap()[pid];
    if (!p) return '';
    const mine = db.matches.filter(m => (!kind || m.comp === kind) && (kind || m.comp !== 'league') && m.innings.some(I => I.batting.some(b => b.pid === pid) || I.dnb.includes(pid) || I.bowling.some(b => b.pid === pid)));
    const last = mine.slice(-3).reverse();
    const rows = last.map(m => {
      let bat = '', bowl = '', side = null;
      m.innings.forEach((I, i) => {
        const b = I.batting.find(x => x.pid === pid); if (b) bat = `${b.r}${b.out ? '' : '*'} (${b.b})`;
        if (b || I.dnb.includes(pid)) side = I.team;
        const w = I.bowling.find(x => x.pid === pid); if (w) { bowl = `${w.w}/${w.r}`; if (!side && m.innings.length > 1) side = m.innings[1 - i].team; }
      });
      const opp = m.teams.find(t => t !== side) || m.teams[1];
      const res = m.winner ? (m.winner === side ? '<span class="qk-res w">W</span>' : '<span class="qk-res l">L</span>') : '<span class="qk-res t">T</span>';
      return `<li>${res}<span class="qk-vs">v ${esc(C.teamOf(db, m.comp, opp).short)}${kind ? '' : ` <small>${m.comp === 'cup' ? 'Pokal' : 'Liga'}</small>`}</span><span class="num">${bat || 'dnb'}</span><span class="num">${bowl || '–'}</span>${m.motm === pid ? '<span class="qk-pom">PoM</span>' : ''}</li>`;
    }).join('');
    const club = C.teamOf(db, 'cup', p.city);
    return `<div class="qk-h"><b>${esc(p.name)}</b>${formIcon(quickForm(pid))}<span class="muted">${club ? esc(club.name) : ''} · BAT ${p.bat} · BOWL ${p.bowl}</span></div>
      <div class="qk-sub">Last ${last.length || 3} ${kind ? kindName(kind) + ' ' : ''}match${last.length === 1 ? '' : 'es'}${kind ? '' : ' (Liga + Pokal)'}</div>
      ${rows ? `<ul class="qk-list"><li class="qk-head"><span></span><span>v</span><span>Bat</span><span>Bowl</span></li>${rows}</ul>` : `<div class="muted qk-none">No ${kindName(kind)} matches yet.</div>`}`;
  }
  // form icon for a player id (same rule as in matches)
  const quickForm = pid => { try { return C.formOf(state.db, pid); } catch (e) { return null; } };

  // the season a team chip belongs to: the one on screen, else the running or last one
  function teamComp(kind) {
    return C.activeComp(state.db, kind) || C.lastComp(state.db, kind);
  }
  // ---------- Club ranking ----------
  let rankCache = null;
  function rankInfo() {
    const db = state.db, key = ((db.clubs && db.clubs.seasons) || 0) + ':' + db.matches.length + ':' + (db.matches.length ? db.matches[db.matches.length - 1].id : '');
    if (!rankCache || rankCache.db !== db || rankCache.key !== key) rankCache = { db, key, r: C.clubRanking(db) };
    return rankCache.r;
  }
  const isClubKind = kind => kind === 'cup' || kind === 'liga';
  function rankMove(r) {
    if (!r.change) return '<span class="rk-mv same" title="No change this round">–</span>';
    return r.change > 0 ? `<span class="rk-mv up" title="Up ${r.change} this round">▲${r.change}</span>` : `<span class="rk-mv down" title="Down ${-r.change} this round">▼${-r.change}</span>`;
  }
  function rankChip(id) {
    const r = rankInfo().byId[id];
    return r ? `<span class="rk" title="Club ranking: ${r.pts} pts">#${r.rank}${rankMove(r)}</span>` : '';
  }
  // points won or lost in the club's latest match
  function lastGameHTML(r) {
    const L = r.last;
    if (!L) return '<span class="rk-last muted">–</span>';
    const v = Math.round(L.d);
    const res = L.tie ? 'tied with' : L.won ? 'beat' : 'lost to';
    return `<span class="rk-last num ${v > 0 ? 'up' : v < 0 ? 'down' : ''}" title="Last game: ${res} ${esc(tname('cup', L.vs))} (${esc(L.comp)})">${v > 0 ? '+' : v < 0 ? '−' : '±'}${Math.abs(v)}</span>`;
  }
  function rankingRowsHTML(rows) {
    return rows.map(r => `<li><span class="rk-pos num">${r.rank}</span>${rankMove(r)}
      <span class="tchip rk-club" data-team="cup:${r.id}" role="button" tabindex="0"><span class="dot" style="background:${tcolor('cup', r.id)}"></span>${esc(tname('cup', r.id))}</span>
      <span class="num rk-pts">${r.pts}<small> pts</small></span>${lastGameHTML(r)}<span class="muted num rk-pl">${r.played}</span></li>`).join('');
  }
  function rankingPanelHTML() {
    const R = rankInfo();
    if (!R.rows.length) return '';
    const open = !!state.rankOpen, rows = open ? R.rows : R.rows.slice(0, 5);
    const since = R.round ? `Arrows: change since the start of the current round (${esc(R.round.comp)} S${R.round.season} · ${esc(C.STAGE_LABEL[R.round.stage] || R.round.stage)}${R.round.round ? ' round ' + R.round.round : ''}).` : 'No matches played yet.';
    return `<div class="panel" id="rank-panel">
      <div class="inn-title"><h2>Club ranking</h2><span class="muted" style="font-size:13px">Städteliga + Städtepokal</span></div>
      <ol class="rank-list"><li class="rk-head"><span>#</span><span></span><span>Club</span><span>Points</span><span title="Points won or lost in the last game">Last</span><span>Pl</span></li>${rankingRowsHTML(rows)}</ol>
      <p class="muted" style="font-size:12px;margin:8px 0 0">${since} Last: points won or lost in the club's latest match. Every club started at 1000. A win takes points from the loser: more against a stronger club, for a big win, and in the semifinals and finals.${state.db.clubs && state.db.clubs.rankResetFrom ? (state.db.clubs.seasons >= state.db.clubs.rankResetFrom ? ' Every club went back to 1000 at the start of this season; equal points keep last season\'s order.' : ` From Season ${state.db.clubs.rankResetFrom} on, every club goes back to 1000 at the start of each season.`) : ''}</p>
      <div style="margin-top:10px"><button class="secondary" id="btn-rank-all">${open ? 'Show top 5' : `All ${R.rows.length} clubs →`}</button></div>
    </div>`;
  }
  function bindRankPanel() {
    const b = document.getElementById('btn-rank-all');
    if (b) b.onclick = () => { state.rankOpen = !state.rankOpen; document.getElementById('rank-panel').outerHTML = rankingPanelHTML(); bindRankPanel(); };
  }

  function teamStanding(comp, id) {
    const db = state.db, ord = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
    let label = '', rows = null;
    if (comp.divisions) {
      const d = +Object.keys(comp.divisions).find(k => comp.divisions[k].includes(id));
      if (d) { rows = C.divTable(db, comp, d); label = `${d}. Liga`; }
    } else if (comp.kind === 'league') { rows = C.leagueTable(db, comp); label = 'Table'; }
    else if (comp.kind === 'cup') {
      const g2 = comp.groups2 && Object.keys(comp.groups2).find(g => comp.groups2[g].includes(id));
      const g1 = comp.groups && Object.keys(comp.groups).find(g => comp.groups[g].includes(id));
      if (g2) { rows = C.round2Table(db, comp, g2); label = `Second round · Group ${g2}`; }
      else if (g1) { rows = C.groupTable(db, comp, g1); label = `Group ${g1}`; }
    }
    if (!rows) return '';
    const i = rows.findIndex(r => r.id === id), r = rows[i];
    if (!r) return '';
    return `${label} · <b>${ord(i + 1)}</b> of ${rows.length} · ${r.pts} pts · ${r.w}W ${r.l}L · NRR ${r.p ? (r.nrr >= 0 ? '+' : '') + r.nrr.toFixed(2) : '–'}`;
  }
  function teamQuickHTML(kind, id) {
    const db = state.db, comp = teamComp(kind);
    const t = C.teamOf(db, kind, id);
    if (!t) return '';
    if (!comp) return `<div class="qk-h"><b>${esc(t.name)}</b></div><div class="muted qk-none">No ${kindName(kind)} season yet.</div>`;
    const squad = C.squadsFor(db, comp).find(x => x.id === id);
    const st = C.competitionStats(db, comp.id), pm = pmap();
    const mine = squad ? squad.players.filter(pid => st[pid]) : [];
    const bats = mine.filter(pid => st[pid].runs > 0).sort((a, b) => st[b].runs - st[a].runs || st[a].balls - st[b].balls).slice(0, 2);
    const bowls = mine.filter(pid => st[pid].wkts > 0).sort((a, b) => st[b].wkts - st[a].wkts || st[a].runsConceded - st[b].runsConceded).slice(0, 2);
    const line = teamSeasonLine(comp, kind, id);
    const sr = s => s.balls ? Math.round(s.runs * 100 / s.balls) : 0;
    const ec = s => s.ballsBowled ? (s.runsConceded * 6 / s.ballsBowled).toFixed(1) : '–';
    return `<div class="qk-h"><span class="dot" style="background:${t.color}"></span><b>${esc(t.name)}</b>${isClubKind(kind) ? rankChip(id) : ''}<span class="muted">${esc(comp.name)} · S${comp.season}</span></div>
      <div class="qk-standing">${teamStanding(comp, id) || ''}${line && line.line ? `<div class="qk-line">${esc(line.line)}</div>` : ''}</div>
      <div class="qk-cols">
        <div><div class="qk-sub">Top batters</div>${bats.length ? bats.map(pid => `<div class="qk-p"><span>${esc(pm[pid].name)}</span><span class="num">${st[pid].runs} <small>(SR ${sr(st[pid])})</small></span></div>`).join('') : '<div class="muted">–</div>'}</div>
        <div><div class="qk-sub">Top bowlers</div>${bowls.length ? bowls.map(pid => `<div class="qk-p"><span>${esc(pm[pid].name)}</span><span class="num">${st[pid].wkts} <small>(Econ ${ec(st[pid])})</small></span></div>`).join('') : '<div class="muted">–</div>'}</div>
      </div>`;
  }

  const quick = document.createElement('div');
  quick.id = 'quicklook'; quick.hidden = true; quick.setAttribute('role', 'tooltip');
  document.body.appendChild(quick);
  let qTimer = null, qEl = null, qSuppressClick = false;
  function showQuick(el) {
    if (!state.db) return;
    let html = '';
    try {
      if (el.dataset.player) html = playerQuickHTML(el.dataset.player, hoverKind(el));
      else if (el.dataset.team) { const [k, id] = el.dataset.team.split(':'); html = teamQuickHTML(k, id); }
    } catch (err) { console.warn('quick look', err); html = ''; }
    if (!html) return;
    quick.innerHTML = html; quick.hidden = false; qEl = el;
    const r = el.getBoundingClientRect(), w = Math.min(320, window.innerWidth - 16);
    quick.style.width = w + 'px';
    const left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
    const below = r.bottom + 8, h = quick.offsetHeight;
    const top = below + h > window.innerHeight - 8 && r.top - h - 8 > 8 ? r.top - h - 8 : below;
    quick.style.left = left + 'px'; quick.style.top = top + 'px';
  }
  function hideQuick() { clearTimeout(qTimer); qTimer = null; quick.hidden = true; qEl = null; }
  const qTarget = e => e.target && e.target.closest ? e.target.closest('[data-player], [data-team]') : null;
  // mouse: hover for a moment
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const el = qTarget(e);
    if (!el) return;
    if (el === qEl) return;
    clearTimeout(qTimer);
    qTimer = setTimeout(() => showQuick(el), 350);
  });
  document.addEventListener('pointerout', e => {
    if (e.pointerType !== 'mouse') return;
    const el = qTarget(e);
    if (el && (!e.relatedTarget || !el.contains(e.relatedTarget))) hideQuick();
  });
  // touch: long press shows it; the tap that ends the press doesn't open the full card
  let tStart = null;
  document.addEventListener('touchstart', e => {
    const el = qTarget(e);
    hideQuick();
    if (!el) return;
    const t = e.touches[0]; tStart = { x: t.clientX, y: t.clientY };
    qTimer = setTimeout(() => { showQuick(el); qSuppressClick = true; }, 450);
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!tStart || !qTimer) return;
    const t = e.touches[0];
    if (Math.abs(t.clientX - tStart.x) > 10 || Math.abs(t.clientY - tStart.y) > 10) { clearTimeout(qTimer); qTimer = null; }
  }, { passive: true });
  document.addEventListener('touchend', () => { if (!qSuppressClick) { clearTimeout(qTimer); qTimer = null; } tStart = null; }, { passive: true });
  document.addEventListener('click', e => { if (qSuppressClick) { qSuppressClick = false; e.preventDefault(); e.stopPropagation(); return; } hideQuick(); }, true);
  // a click (opening a card) or a page change can remove the hovered name without a pointerout: close the quick look then
  document.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && qEl && !qEl.isConnected) hideQuick(); }, { passive: true });
  document.addEventListener('contextmenu', e => { if (qTarget(e) && !quick.hidden) e.preventDefault(); });
  window.addEventListener('scroll', hideQuick, { passive: true });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hideQuick(); });

  function bindPlayerLinks(rootEl) {
    (rootEl || app).querySelectorAll('[data-player]').forEach(b => b.onclick = e => { e.stopPropagation(); openPlayer(b.dataset.player); });
  }

  function teamHistoryHTML(pid) {
    const rows = (C.clubEra(state.db) ? ['liga', 'cup'] : ['liga', 'cup', 'league']).filter(k => state.db.competitions.some(c => c.kind === k)).map(kind => {
      const list = state.db.competitions.filter(c => c.kind === kind).map(c => {
        const t = C.squadsFor(state.db, c).find(x => x.players.includes(pid));
        return `S${c.season} ${t ? esc(t.short || t.name) : '–'}`;
      });
      return list.length ? `<div class="ps-${kind}"><span class="tw-label ps-lbl"><span class="ps-dot"></span>${C.COMPS[kind].name}</span> ${list.join(' · ')}</div>` : '';
    }).join('');
    return rows ? `<div class="team-history">${rows}</div>` : '';
  }
  function seriesTitles(pid) {
    const won = state.db.competitions.filter(c => c.summary && c.summary.playerOfSeries && c.summary.playerOfSeries.pid === pid).map(c => `${c.name} S${c.season}`);
    return won.length ? ` (${esc(won.join(', '))})` : '';
  }

  // ---------- Team card: last 5 matches, season history, top batters and bowlers ----------
  const ordinal = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');

  function teamSeasonLine(c, kind, id) {
    const db = state.db;
    if (!C.squadsFor(db, c).some(t => t.id === id)) return null;
    const fx = c.fixtures.filter(f => f.home === id || f.away === id);
    const done = c.status === 'complete';
    const winnerOf = f => f.result && f.result.winner;
    const fin = c.fixtures.find(f => f.stage === 'F' && f.result);
    let line = '', cls = '';
    const fin2 = c.fixtures.find(f => f.stage === 'F2' && f.result);
    if (fin && winnerOf(fin) === id) { line = 'Champion'; cls = 'champ'; }
    else if (fin && (fin.home === id || fin.away === id)) { line = 'Runner-up'; cls = 'runner'; }
    else if (fin2 && winnerOf(fin2) === id) { line = '2. Liga champion'; cls = 'champ2'; }
    else if (fin2 && (fin2.home === id || fin2.away === id)) { line = '2. Liga runner-up'; cls = 'runner'; }
    else {
      const ko = fx.filter(f => ['R16', 'QF', 'SF', 'SF2'].includes(f.stage) && f.result && winnerOf(f) !== id).pop();
      if (ko) line = `Lost in the ${C.STAGE_LABEL[ko.stage].replace('2. Liga ', '').toLowerCase()}`;
    }
    const pof = fx.find(f => f.stage === 'PO' && f.result);
    if (pof && pof.po === 'x') line += (line ? ' · ' : '') + (winnerOf(pof) === id ? 'won the play-off' : 'lost the play-off');
    else if (pof) line += (line ? ' · ' : '') + (pof.po === 'rel' ? (winnerOf(pof) === id ? 'won relegation play-off' : 'lost relegation play-off') : (winnerOf(pof) === id ? 'won promotion play-off' : 'lost promotion play-off'));
    const pos = (rows) => { const i = rows.findIndex(r => r.id === id); return i < 0 ? null : i + 1; };
    let table = '';
    if (c.kind === 'liga') {
      const d = +Object.keys(c.divisions).find(k => c.divisions[k].includes(id));
      const f = C.ligaFinal(c, d);
      line = ''; cls = '';
      if (f && winnerOf(f) === id) { line = d === 1 ? 'Champion' : `${d}. Liga champion`; cls = d === 1 ? 'champ' : 'champ2'; }
      else if (f && (f.home === id || f.away === id)) { line = `${d}. Liga runner-up`; cls = 'runner'; }
      else if (fx.some(x => x.stage === 'SF' && x.result && winnerOf(x) !== id)) line = 'Lost in the semifinal';
      table = `${d}. Liga · ${ordinal(pos(C.divTable(db, c, d)))}`;
      const mv = done ? C.ligaMoves(db, c) : null;
      if (mv && mv.down.includes(id)) table += ' · relegated';
      if (mv && mv.up.includes(id)) table += ' · promoted';
      const played = fx.filter(x => x.result), won = played.filter(x => winnerOf(x) === id).length;
      return { season: c.season, comp: c, div: d, line, cls, table, rec: `${won}W ${played.length - won}L`, running: !done };
    }
    if (c.divisions) {
      const d = c.divisions[1].includes(id) ? 1 : 2, p = pos(C.divTable(db, c, d)), n = c.divisions[d].length;
      table = `${d}. Liga · ${ordinal(p)}`;
      const mv = done ? C.divMoves(db, c) : null;
      if (mv && mv.down.includes(id)) table += ' · relegated';
      if (mv && mv.up.includes(id)) table += ' · promoted';
    } else if (kind === 'league') {
      table = `League · ${ordinal(pos(C.leagueTable(db, c)))}`;
    } else {
      const g2 = c.groups2 && Object.keys(c.groups2).find(g => c.groups2[g].includes(id));
      const g1 = c.groups && Object.keys(c.groups).find(g => c.groups[g].includes(id));
      if (g2) table = `Second round group ${g2} · ${ordinal(pos(C.round2Table(db, c, g2)))}`;
      else if (g1) table = `Group ${g1} · ${ordinal(pos(C.groupTable(db, c, g1)))}`;
    }
    const played = fx.filter(f => f.result), won = played.filter(f => winnerOf(f) === id).length;
    return { season: c.season, comp: c, line, cls, table, rec: `${won}W ${played.length - won}L`, running: !done };
  }

  // A club's honours across the Städteliga and the Städtepokal (a Double = division title + cup in one season)
  function clubHonours(id) {
    const db = state.db;
    const h = { cup: 0, liga: { 1: 0, 2: 0, 3: 0 }, up: 0, down: 0, doubles: [] };
    const won = c => {
      const f = c.kind === 'liga' ? (c.divisions && C.ligaFinal(c, +Object.keys(c.divisions).find(k => c.divisions[k].includes(id)))) : c.fixtures.find(x => x.stage === 'F' && x.result);
      return !!(f && f.result.winner === id);
    };
    for (const c of db.competitions.filter(x => x.status === 'complete')) {
      if (c.kind === 'cup' && won(c)) h.cup++;
      if (c.kind === 'liga') {
        const d = +Object.keys(c.divisions).find(k => c.divisions[k].includes(id));
        if (!d) continue;
        if (won(c)) h.liga[d]++;
        const mv = C.ligaMoves(db, c);
        if (mv.up.includes(id)) h.up++;
        if (mv.down.includes(id)) h.down++;
      }
    }
    for (let n = 1; db.clubs && n <= (db.clubs.seasons || 0); n++) {
      const cs = C.clubSeasonComps(db, n), l = cs.find(c => c.kind === 'liga'), cp = cs.find(c => c.kind === 'cup');
      if (l && cp && l.status === 'complete' && cp.status === 'complete' && won(l) && won(cp)) {
        const d = +Object.keys(l.divisions).find(k => l.divisions[k].includes(id));
        h.doubles.push({ season: l.season, d });
      }
    }
    return h;
  }
  function honoursHTML(h) {
    const chips = [];
    if (h.doubles.length) chips.push(`<span class="hon dbl">⭐ Double ×${h.doubles.length} <small>(${h.doubles.map(x => `S${x.season}, ${x.d}. Liga`).join('; ')})</small></span>`);
    if (h.liga[1]) chips.push(`<span class="hon gold">🏆 Städteliga champion ×${h.liga[1]}</span>`);
    if (h.cup) chips.push(`<span class="hon gold">🏆 Städtepokal ×${h.cup}</span>`);
    for (const d of [2, 3]) if (h.liga[d]) chips.push(`<span class="hon">🥈 ${d}. Liga champion ×${h.liga[d]}</span>`);
    if (h.up) chips.push(`<span class="hon up">⬆ ${h.up} promotion${h.up === 1 ? '' : 's'}</span>`);
    if (h.down) chips.push(`<span class="hon down">⬇ ${h.down} relegation${h.down === 1 ? '' : 's'}</span>`);
    return chips.length ? `<div class="honours">${chips.join('')}</div>` : '<p class="muted" style="font-size:13px">No honours yet.</p>';
  }

  // Every season of the club: Städteliga place and how far it got in the Städtepokal, with won-lost
  function lastSeasonsHTML(id) {
    const db = state.db;
    const cups = db.competitions.filter(c => C.newCup(c)).sort((a, b) => (a.startedAt || '').localeCompare(b.startedAt || '')).reverse();
    const recOf = h => h.rec && h.rec !== '0W 0L' ? ` <span class="l5-rec">${h.rec}</span>` : '';
    if (!cups.length) return '';
    const tag = (c) => `<span class="l5-s">S${c.season}</span>`;
    const ligaCell = (cup) => {
      const l = cup.clubSeason && db.competitions.find(c => c.kind === 'liga' && c.clubSeason === cup.clubSeason);
      if (!l) return '<span class="muted">–</span>';
      const h = teamSeasonLine(l, 'liga', id);
      if (!h) return `${tag(l)}<span class="muted">Not in the Städteliga</span>`;
      const ic = h.cls === 'champ' ? '🏆 ' : h.cls === 'champ2' ? '🥇 ' : '';
      const mv = / · (promoted|relegated)$/.exec(h.table);
      const tbl = h.table.replace(/ · (promoted|relegated)$/, '');
      return `${tag(l)}${ic}${esc(tbl)}${h.line ? ` <span class="muted">· ${esc(h.line)}</span>` : ''}${mv ? (mv[1] === 'promoted' ? ' <span class="l5-up">⬆ promoted</span>' : ' <span class="l5-down">⬇ relegated</span>') : ''}${recOf(h)}${h.running ? ' <span class="l5-now">now</span>' : ''}`;
    };
    const cupCell = (c) => {
      const h = teamSeasonLine(c, 'cup', id);
      if (!h) return `${tag(c)}<span class="muted">${(c.squads && !c.squads[id]) ? 'Not in the Städtepokal yet' : '–'}</span>`;
      let stage = h.line || (/^Second round/.test(h.table) ? 'Second round' : 'Group stage');
      if (h.line === 'Champion') stage = '🏆 Winner'; else if (h.line === 'Runner-up') stage = 'Final';
      else if (/semifinal/.test(h.line)) stage = 'Semifinal';
      else if (/quarterfinal/.test(h.line)) stage = 'Quarterfinal';
      else if (/round of 16/i.test(h.line)) stage = 'Round of 16';
      let pos = '';
      if (c.status === 'complete') { const i = C.cupRanking(db, c).indexOf(id); if (i >= 0) pos = ` <span class="muted">· ${ordinal(i + 1)} of ${C.cupRanking(db, c).length}</span>`; }
      else pos = ` <span class="muted">· ${esc(h.table)}</span>`;
      return `${tag(c)}${stage}${pos}${recOf(h)}${h.running ? ' <span class="l5-now">now</span>' : ''}`;
    };
    return `<div class="l5"><div class="l5-head"><span class="ps-liga"><span class="ps-dot"></span>Städteliga</span><span class="ps-cup"><span class="ps-dot"></span>Städtepokal</span></div>
      ${cups.map(c => `<div class="l5-row"><div>${ligaCell(c)}</div><div>${cupCell(c)}</div></div>`).join('')}
      <p class="muted" style="font-size:12px;margin:6px 0 0">All ${cups.length} season${cups.length === 1 ? '' : 's'}, newest first, with matches won and lost. Before the city clubs there was no Städteliga.</p></div>`;
  }

  function openTeam(kind, id) {
    const db = state.db, pm = pmap();
    modalCard.dataset.kind = kind === 'league' ? 'league' : '';
    // a city club plays both the Städteliga and the Städtepokal: one card for both
    const isClub = kind === 'liga' || (kind === 'cup' && db.competitions.some(c => c.kind === 'liga'));
    if (kind === 'liga') kind = 'cup';
    const t = C.teamOf(db, kind, id);
    if (!t) return;
    const kinds = isClub ? ['liga', 'cup'] : [kind];
    const comps = db.competitions.filter(c => kinds.includes(c.kind)).sort((a, b) => (a.startedAt || '').localeCompare(b.startedAt || ''));
    const mine = db.matches.filter(m => kinds.includes(m.comp) && m.innings.some(I => I.team === id));
    // last 5 matches
    const byDate = mine.slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    const last5 = byDate.slice(-5).reverse();
    const formOf = list => list.slice().reverse().map(m => m.winner === id ? '<span class="form w">W</span>' : '<span class="form l">L</span>').join('');
    const form = formOf(last5);
    const matchRow = m => {
      const main = m.innings.filter(I => !I.superOver);
      const us = main.find(I => I.team === id), them = main.find(I => I.team !== id);
      const opp = C.teamOf(db, kind, them.team) || { name: them.team };
      const won = m.winner === id;
      return `<li><span class="form ${won ? 'w' : 'l'}">${won ? 'W' : 'L'}</span>
        <div class="tm-match"><div>vs <b>${esc(opp.name)}</b> <span class="muted">· ${isClub ? esc(m.compName) + ' ' : ''}S${m.season} ${esc(C.STAGE_LABEL[m.stage] || m.stage)}</span></div>
        <div class="num">${us.runs}/${us.wkts} (${E.oversStr(us.balls)}) · ${them.runs}/${them.wkts} (${E.oversStr(them.balls)})</div>
        <div class="muted" style="font-size:12px">${esc(m.result)}${m.motm && pm[m.motm] ? ` · PoM ${esc(pm[m.motm].name)}` : ''}</div></div>
        <button class="plink" data-match="${m.id}">Card</button></li>`;
    };
    const lastRows = last5.map(matchRow).join('');
    const lastOf = k => byDate.filter(m => m.comp === k).slice(-5).reverse();
    // season history
    const hist = comps.map(c => teamSeasonLine(c, c.kind, id)).filter(Boolean).reverse();
    const histRows = hist.map(h => `<li><span class="tm-season">${isClub ? `<span class="tm-comp ps-${h.comp.kind}">${h.comp.kind === 'liga' ? 'Liga' : 'Pokal'}</span>` : ''}S${h.season}</span>
      <span class="tm-finish ${h.cls}">${h.cls === 'champ' ? '🏆 ' : h.cls === 'champ2' ? '🥈 ' : ''}${esc(h.line || h.table || '–')}${h.line && h.table ? `<span class="muted"> · ${esc(h.table)}</span>` : ''}${h.running ? ' <span class="muted">(running)</span>' : ''}</span>
      <span class="muted num">${h.rec}</span></li>`).join('');
    const titles = hist.filter(h => h.cls === 'champ').length;
    // top batters and bowlers while playing for this team
    const bat = {}, bowl = {};
    for (const m of mine) for (const I of m.innings) {
      if (I.superOver) continue;
      if (I.team === id) for (const b of I.batting) { const s = bat[b.pid] = bat[b.pid] || { r: 0, b: 0, inn: 0, out: 0, hs: 0 }; s.r += b.r; s.b += b.b; s.inn++; if (b.out) s.out++; s.hs = Math.max(s.hs, b.r); }
      else for (const w of I.bowling) { const s = bowl[w.pid] = bowl[w.pid] || { w: 0, r: 0, balls: 0 }; s.w += w.w; s.r += w.r; s.balls += w.balls; }
    }
    const topBat = Object.entries(bat).sort((a, b) => b[1].r - a[1].r || a[1].b - b[1].b).slice(0, 5);
    const topBowl = Object.entries(bowl).sort((a, b) => b[1].w - a[1].w || a[1].r - b[1].r).slice(0, 5);
    const nm = pid => pm[pid] ? `<button class="plink" data-player="${pid}">${esc(pm[pid].name)}</button>${formIconOf(pid)}` : esc(pid);
    const batRows = topBat.map(([pid, s]) => `<li>${nm(pid)}<span class="num">${s.r} <small>runs · ${s.inn} inns · SR ${s.b ? (s.r * 100 / s.b).toFixed(0) : '–'} · HS ${s.hs}</small></span></li>`).join('');
    const bowlRows = topBowl.map(([pid, s]) => `<li>${nm(pid)}<span class="num">${s.w} <small>wkts · econ ${s.balls ? (s.r * 6 / s.balls).toFixed(1) : '–'}</small></span></li>`).join('');
    const curComp = C.activeComp(db, 'cup') && kind === 'cup' ? C.activeComp(db, 'cup') : C.activeComp(db, kind) || C.lastComp(db, kind);
    const squad = (curComp ? C.squadsFor(db, curComp) : C.teamsOf(db, kind)).find(x => x.id === id);
    const cupOnly = isClub && db.clubs && db.clubs.cupOnly && db.clubs.cupOnly.includes(id);
    const notYet = isClub && !db.competitions.some(c => (c.kind === 'cup' || c.kind === 'liga') && c.squads && c.squads[id]);
    modalCard.innerHTML = `<div class="cc-kicker">${isClub ? `City club · ${notYet ? 'new club · plays from next season' : cupOnly ? 'Städtepokal only' : 'Städteliga + Städtepokal'}` : `${esc(C.COMPS[kind].name)}${titles ? ` · ${titles} title${titles === 1 ? '' : 's'}` : ''}`}</div>
      <h2 class="tm-title"><span class="dot" style="background:${t.color}"></span>${esc(t.name)}${kind === 'cup' ? rankChip(id) : ''}</h2>
      ${kind === 'cup' && rankInfo().byId[id] ? `<div class="muted tm-rank">Club ranking: <b>#${rankInfo().byId[id].rank}</b> of ${rankInfo().rows.length} · ${rankInfo().byId[id].pts} pts</div>` : ''}
      ${form ? `<div class="tm-form">Form ${form}</div>` : ''}
      <div class="tm-accs">
      ${isClub ? acc('honours', 'Honours', honoursHint(clubHonours(id)), `${honoursHTML(clubHonours(id))}${lastSeasonsHTML(id)}`) : ''}
      ${isClub ? [['liga', 'Last 5 Städteliga matches'], ['cup', 'Last 5 Städtepokal matches']].map(([k, title]) => { const l = lastOf(k);
          return acc('last-' + k, title, formOf(l), l.length ? `<ul class="tm-list">${l.map(matchRow).join('')}</ul>` : '<p class="muted">No matches played yet.</p>'); }).join('')
        : acc('last', 'Last 5 matches', form, lastRows ? `<ul class="tm-list">${lastRows}</ul>` : '<p class="muted">No matches played yet.</p>')}
      ${isClub ? '' : acc('history', 'Season history', hist.length ? `${hist.length} season${hist.length === 1 ? '' : 's'}` : '', histRows ? `<ul class="tm-list tm-hist">${histRows}</ul>` : '<p class="muted">No seasons yet.</p>')}
      ${acc('bat', 'Top batters', topBat.length ? esc(pm[topBat[0][0]] ? pm[topBat[0][0]].name : '') + ` · ${topBat[0][1].r}` : '', `${batRows ? `<ol class="tm-top">${batRows}</ol>` : '<p class="muted">–</p>'}<p class="muted tm-note">Only matches played for ${esc(t.name)}.</p>`)}
      ${acc('bowl', 'Top bowlers', topBowl.length ? esc(pm[topBowl[0][0]] ? pm[topBowl[0][0]].name : '') + ` · ${topBowl[0][1].w}` : '', `${bowlRows ? `<ol class="tm-top">${bowlRows}</ol>` : '<p class="muted">–</p>'}<p class="muted tm-note">Only matches played for ${esc(t.name)}.</p>`)}
      ${isClub ? clubRecordsAcc(id, kind) : ''}
      ${squad ? acc('squad', 'Current squad', `${squad.players.length} players`, `<div class="tm-squad">${squad.players.map(pid => nm(pid)).join(', ')}</div>`) : ''}
      </div>
      <div class="btn-row" style="justify-content:flex-end;margin-top:14px"><button class="secondary" id="tm-close">Close</button></div>`;
    modal.hidden = false;
    bindPlayerLinks(modalCard);
    modalCard.querySelectorAll('[data-match]').forEach(b => b.onclick = () => openMatchCard(b.dataset.match));
    modalCard.querySelectorAll('details[data-acc]').forEach(d => d.ontoggle = () => { if (d.open) state.tmOpen.add(d.dataset.acc); else state.tmOpen.delete(d.dataset.acc); });
    document.getElementById('tm-close').onclick = () => { modal.hidden = true; };
  }
  // Team card sections fold open and shut; the ones you opened stay open for the next card
  function acc(key, title, hint, body) {
    if (!state.tmOpen) state.tmOpen = new Set(['honours']);
    return `<details class="tm-acc" data-acc="${key}" ${state.tmOpen.has(key) ? 'open' : ''}><summary><span class="tm-acc-t">${title}</span><span class="tm-acc-hint">${hint || ''}</span></summary><div class="tm-acc-body">${body}</div></details>`;
  }
  function honoursHint(h) {
    const big = h.liga[1] + h.cup;
    return big ? `🏆 ${big} title${big === 1 ? '' : 's'}` : (h.liga[2] + h.liga[3]) ? `${h.liga[2] + h.liga[3]} division title${h.liga[2] + h.liga[3] === 1 ? '' : 's'}` : '';
  }
  function clubRecordsAcc(id, kind) {
    const db = state.db, pm = pmap();
    const { R, rec, streak, current } = C.clubRecords(db, id);
    if (!rec.all.p) return acc('records', 'Club records', '', '<p class="muted">No matches played yet.</p>');
    const pct = r => r.p ? Math.round(r.w * 100 / r.p) + '%' : '–';
    const opp = x => { const o = x && C.teamOf(db, 'cup', x); return o ? esc(o.name) : ''; };
    const who = r => r.pid ? `<button class="plink" data-player="${r.pid}">${esc(pm[r.pid] ? pm[r.pid].name : r.pid)}</button>${r.pid2 ? ` & <button class="plink" data-player="${r.pid2}">${esc(pm[r.pid2] ? pm[r.pid2].name : r.pid2)}</button>` : ''} · ` : '';
    const rows = C.CLUB_RECORD_ORDER.filter(([k]) => R[k]).map(([k, label]) => { const r = R[k];
      return `<li><div class="cr-l">${label}</div><div class="cr-v"><b class="num">${esc(String(r.val))}</b> <span class="muted">${esc(r.sub || '')}</span></div>
        <div class="cr-m muted">${who(r)}v ${opp(r.opp)} · <span class="ps-${r.kind}">${esc(r.comp)} S${r.season}</span></div>
        <button class="plink cr-card" data-match="${r.match}">Card</button></li>`; }).join('');
    const sum = `<div class="cr-sum"><span>Played <b>${rec.all.p}</b> · Won <b>${rec.all.w}</b> · Lost <b>${rec.all.l}</b> <span class="muted">(${pct(rec.all)})</span></span>
      ${rec.liga.p ? `<span class="ps-liga">Städteliga <b>${rec.liga.w}–${rec.liga.l}</b></span>` : ''}${rec.cup.p ? `<span class="ps-cup">Städtepokal <b>${rec.cup.w}–${rec.cup.l}</b></span>` : ''}
      ${streak ? `<span>Longest winning run <b>${streak.n}</b>${current > 1 ? ` <span class="muted">(now ${current} in a row)</span>` : ''}</span>` : ''}</div>`;
    return acc('records', 'Club records', `${rec.all.w}–${rec.all.l} all time`, `${sum}<ul class="cr-list">${rows}</ul><p class="muted tm-note">Städteliga and Städtepokal matches only.</p>`);
  }
  // any team name marked with data-team opens its card
  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('[data-team]');
    if (!el || !state.db) return;
    const [kind, id] = el.dataset.team.split(':');
    e.stopPropagation();
    openTeam(kind, id);
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || !e.target.dataset || !e.target.dataset.team) return;
    const [kind, id] = e.target.dataset.team.split(':'); openTeam(kind, id);
  });

  function openPlayer(pid, opts) {
    const db = state.db, p = pmap()[pid];
    modalCard.dataset.kind = '';
    // season dropdown: All seasons, or one season (opened from Player stats it starts on the season picked there)
    const seasons = C.statSeasons(db);
    const sKey = opts && opts.season ? opts.season : state.screen === 'players' ? state.plSeason : 'all';
    const season = seasons.find(x => x.key === sKey) || null;
    const sKinds = season ? new Set(db.competitions.filter(c => season.ids.includes(c.id)).map(c => c.kind)) : null;
    const inSeason = k => !sKinds || sKinds.has(k);
    // stats saved by an older version may miss a competition: fill in empty ones
    const st0 = (season ? seasonStatsFor(db, season) : db.stats)[pid] || {};
    const st = { all: C.blankStats(), league: C.blankStats(), liga: C.blankStats(), cup: C.blankStats(), ...st0 };
    state.modalBack = opts && opts.back ? opts.back : null;
    // Career / Länderliga / Städtepokal each get their own colour
    const lbl = (label, k) => `<td class="ps-lbl"><span class="ps-dot"></span>${label}</td>`;
    const row = (label, s, k) => { s = C.fmtStats(s); return `<tr class="ps-${k}">${lbl(label, k)}<td>${s.mat}</td><td>${s.inn}</td><td><b>${s.runs}</b></td><td>${s.balls}</td><td>${s.hsText}</td><td>${s.avg}</td><td>${s.sr}</td><td>${s.f4}</td><td>${s.s6}</td><td>${s.thirties}/${s.fifties}</td></tr>`; };
    const brow = (label, s, k) => { s = C.fmtStats(s); return `<tr class="ps-${k}">${lbl(label, k)}<td>${s.overs}</td><td>${s.maidens}</td><td>${s.runsConceded}</td><td><b>${s.wkts}</b></td><td>${s.best}</td><td>${s.bowlAvg}</td><td>${s.econ}</td><td>${s.dots}</td></tr>`; };
    const played = db.matches.filter(m => (!season || season.ids.includes(m.compId)) && m.innings.some(I => I.batting.some(b => b.pid === pid) || I.dnb.includes(pid) || I.bowling.some(b => b.pid === pid)));
    // last 5 matches in each competition, newest first
    const recentHTML = (kind, label) => {
      const list = played.filter(m => m.comp === kind).slice(-5).reverse();
      const rows = list.map(m => {
        let bat = '', bowl = '', side = null;
        m.innings.forEach((I, i) => {
          const b = I.batting.find(x => x.pid === pid); if (b) bat = `${b.r}${b.out ? '' : '*'} (${b.b})`;
          if (b || I.dnb.includes(pid)) side = I.team;
          const w = I.bowling.find(x => x.pid === pid); if (w) { bowl = `${w.w}/${w.r}`; if (!side && m.innings.length > 1) side = m.innings[1 - i].team; }
        });
        const res = m.tie && !m.winner ? '<span class="ps-res t">T</span>' : side && m.winner ? (m.winner === side ? '<span class="ps-res w">W</span>' : '<span class="ps-res l">L</span>') : '';
        const vs = m.teams.map(t => C.teamOf(db, m.comp, t).short).join(' v ');
        return `<button class="recent-row" data-match="${m.id}"><span>${res}S${m.season} · ${esc(vs)}${m.motm === pid ? ' <span class="ps-mom">PoM</span>' : ''}</span><span class="num">${bat || 'dnb'}${bowl ? ' · ' + bowl : ''}</span></button>`;
      }).join('');
      return `<div class="ps-recent ps-${kind}"><h4><span class="ps-dot"></span>${label}</h4>${rows ? `<div class="recent">${rows}</div>` : '<p class="muted" style="font-size:13px;margin:4px 0">No matches yet.</p>'}</div>`;
    };
    const roleName = { bat: 'Batter', ar: 'All-rounder', bowl: 'Bowler' }[p.role];
    const fm = C.formOf(db, pid);
    const sgn = v => (v > 0 ? '+' : '') + v;
    const formLine = fm.bat || fm.bowl
      ? `<div class="form-line">${formIcon(fm) || '•'} Form (last 5 matches): batting <b>${sgn(fm.bat)}</b> · bowling <b>${sgn(fm.bowl)}</b> <span class="muted">→ plays as BAT ${p.bat + fm.bat} · BOWL ${p.bowl + fm.bowl}</span></div>`
      : '<div class="form-line muted">Form: steady (no bonus or penalty)</div>';
    // Städteliga rows once the club era started; the old Länderliga only if the player has matches in it
    const showLiga = C.clubEra(state.db) && inSeason('liga');
    const hasOld = !C.clubEra(state.db) || (season && season.key === 'early');       // in the club era the old Länderliga isn't shown on the player card
    const oldLbl = C.clubEra(state.db) ? 'Länderliga (old)' : 'Länderliga';
    const totrN = C.clubEra(db) ? (C.totrCounts(db)[pid] || 0) : 0;
    modalCard.innerHTML = `<div class="cc-kicker">${roleName} · ${p.type === 'pace' ? 'Pace' : 'Spin'} · BAT ${p.bat} · BOWL ${p.bowl}</div>
      <div class="name-row"><h2 style="margin:4px 0">${esc(p.name)}${formIcon(fm)}</h2><button class="link-btn" id="btn-rename">✏️ Rename</button></div>
      ${formLine}
      ${(() => { const aw = C.playerAwards(db)[pid]; return aw && aw.length ? `<div class="badges">${aw.slice().reverse().map(a => `<span class="badge" title="${esc(a.label)} · Season ${a.season}">${a.icon} ${esc(a.label)} · S${a.season}</span>`).join('')}</div>` : ''; })()}
      <form id="rename-form" class="rename-form" hidden>
        <label for="rename-in" class="muted" style="font-size:13px">New name${state.store === 'cloud' && state.profile ? ` (only in ${esc(state.profile.name)}'s game)` : ''}</label>
        <div class="rename-row"><input id="rename-in" maxlength="30" value="${esc(p.name)}" autocomplete="off"><button class="primary" type="submit">Save</button><button class="secondary" type="button" id="rename-cancel">Cancel</button></div>
        <p class="form-msg" id="rename-msg"></p>
      </form>
      <p class="muted" style="margin:0 0 12px;font-size:14px">${C.clubEra(state.db) ? `Club: <b>${esc(tname('cup', p.city))}</b>${hasOld ? ` · Länderliga (old): ${p.state ? esc(tname('league', p.state)) : '–'}` : ''}` : `Städtepokal: ${esc(tname('cup', p.city))} · Länderliga: ${p.state ? esc(tname('league', p.state)) : 'not in a state squad'}`}<br>
        Player of the match: <b>${(db.stats[pid] || st0).all ? (db.stats[pid] || st0).all.motm : 0}</b> · Player of the series: <b>${(db.stats[pid] || st0).all ? (db.stats[pid] || st0).all.pos : 0}</b>${seriesTitles(pid)}${C.clubEra(db) ? ` · Team of the Round: <b>${totrN}</b>` : ''}</p>
      ${teamHistoryHTML(pid)}
      <div class="ps-season"><select id="ps-season" aria-label="Season"><option value="all">All seasons</option>${seasons.map(x => `<option value="${x.key}" ${season && x.key === season.key ? 'selected' : ''}>${esc(x.label)}${x.current ? ' (now)' : ''}</option>`).join('')}</select>
        ${season ? `<span class="muted">${esc(season.parts)}</span>` : ''}</div>
      <h3>Batting</h3>
      <div class="table-scroll"><table class="card"><thead><tr><th></th><th>Mat</th><th>Inn</th><th>Runs</th><th>Balls</th><th>HS</th><th>Avg</th><th>SR</th><th>4s</th><th>6s</th><th>30/50</th></tr></thead><tbody>
        ${row(season ? season.label : 'Career', st.all, 'all')}${showLiga ? row('Städteliga', st.liga, 'liga') : ''}${inSeason('cup') ? row('Städtepokal', st.cup, 'cup') : ''}${hasOld && inSeason('league') ? row(oldLbl, st.league, 'league') : ''}</tbody></table></div>
      <h3 style="margin-top:14px">Bowling</h3>
      <div class="table-scroll"><table class="card"><thead><tr><th></th><th>Ov</th><th>M</th><th>R</th><th>W</th><th>Best</th><th>Avg</th><th>Econ</th><th>Dots</th></tr></thead><tbody>
        ${brow(season ? season.label : 'Career', st.all, 'all')}${showLiga ? brow('Städteliga', st.liga, 'liga') : ''}${inSeason('cup') ? brow('Städtepokal', st.cup, 'cup') : ''}${hasOld && inSeason('league') ? brow(oldLbl, st.league, 'league') : ''}</tbody></table></div>
      ${season ? '' : seasonChartHTML(db, pid, seasons)}
      <h3 style="margin-top:14px">Recent matches</h3>
      <div class="ps-recents">${showLiga ? recentHTML('liga', 'Städteliga') : ''}${inSeason('cup') ? recentHTML('cup', 'Städtepokal') : ''}${hasOld && inSeason('league') ? recentHTML('league', oldLbl) : ''}</div>
      <div style="margin-top:14px"><button class="primary" id="btn-close-modal">${state.modalBack ? '← Back' : 'Close'}</button></div>`;
    modal.hidden = false;
    document.getElementById('btn-close-modal').onclick = () => { if (state.modalBack) { const back = state.modalBack; state.modalBack = null; back(); } else modal.hidden = true; };
    modalCard.querySelectorAll('[data-match]').forEach(b => b.onclick = () => { state.modalBack = null; openMatchCard(b.dataset.match); });
    const back = state.modalBack;
    document.getElementById('ps-season').onchange = e => openPlayer(pid, { back, season: e.target.value });
    const form = document.getElementById('rename-form');
    document.getElementById('btn-rename').onclick = () => { form.hidden = false; const i = document.getElementById('rename-in'); i.focus(); i.select(); };
    document.getElementById('rename-cancel').onclick = () => { form.hidden = true; };
    form.onsubmit = async e => {
      e.preventDefault();
      const name = document.getElementById('rename-in').value.trim().replace(/\s+/g, ' ');
      const msg = document.getElementById('rename-msg');
      if (!name) { msg.textContent = 'Enter a name.'; return; }
      if (name === p.name) { form.hidden = true; return; }
      if (state.db.players.some(x => x.id !== pid && x.name.toLowerCase() === name.toLowerCase())) { msg.textContent = 'Another player already has that name.'; return; }
      msg.textContent = 'Saving…';
      if (await renamePlayerHere(pid, name)) openPlayer(pid);
      else msg.textContent = state.saveMsg;
    };
  }

  // Renames only in the open profile; the normal save sends the new names to its own records
  async function renamePlayerHere(pid, name) {
    const old = state.db.players.find(x => x.id === pid).name;
    const changed = C.renamePlayer(state.db, pid, name);
    const resend = changed.filter(id => state.savedIds.has(id));
    for (const id of resend) state.savedIds.delete(id);          // re-upload scorecards whose text changed
    if (!(await save())) {
      C.renamePlayer(state.db, pid, old);
      for (const id of resend) state.savedIds.add(id);
      return false;
    }
    if (state.match) for (const t of state.match.teams) for (const pl of t.players) if (pl.pid === pid) pl.name = name;
    showToast(`${old} is now ${name}`);
    render();
    return true;
  }

  // ======================= HISTORY =======================
  // ---------- All-time records and trophy cabinet ----------
  function recordsPanelHTML() {
    const R = C.allTimeRecords(state.db);
    const keys = C.RECORD_ORDER.filter(k => R[k]);
    if (!keys.length) return '';
    const card = r => `<div class="rec-card">
      <div class="cc-kicker">${esc(r.label)}</div>
      <div class="rec-val">${esc(String(r.val))}</div>
      <div class="rec-sub">${recordHolder(r)}${r.opp ? ` <span class="muted">v ${esc(tname(r.kind || 'cup', r.opp))}</span>` : ''}${r.sub ? ` <span class="muted">· ${esc(r.sub)}</span>` : ''}</div>
      ${r.match ? `<div class="rec-sub muted">${esc(r.comp || '')} S${r.season} · <button class="plink" data-match="${r.match}">Scorecard</button></div>` : ''}
    </div>`;
    const single = keys.filter(k => !R[k].career), career = keys.filter(k => R[k].career);
    return `<div class="panel" id="records-panel">
      <div class="inn-title"><h2>All-time records</h2><span class="muted" style="font-size:13px">every competition match</span></div>
      <div class="rec-grid">${single.map(k => card(R[k])).join('')}</div>
      <h3 class="po-h" style="margin-top:18px">Career</h3>
      <div class="rec-grid">${career.map(k => card(R[k])).join('')}</div>
      <p class="muted" style="font-size:12px;margin:10px 0 0">When a record falls you get a pop-up. Fastest thirty/fifty count the ball the batter got there (older matches: balls faced in the whole innings).</p>
    </div>`;
  }
  function hallOfFameHTML() {
    const db = state.db, pm = pmap();
    const rows = [];
    for (let n = ((db.clubs && db.clubs.seasons) || 0); n >= 1; n--) {
      const A = C.seasonCeremony(db, n); if (!A) continue;
      const pl = r => r ? `<button class="plink" data-player="${r.pid}">${esc(pm[r.pid] ? pm[r.pid].name : r.pid)}</button>` : '–';
      const ch = k => A.comp[k].champion ? chipTeam('cup', A.comp[k].champion) : '–';
      rows.push(`<div class="hof-season">
        <div class="hof-head"><b>Season ${n}</b><span class="muted">Städteliga S${A.liga.season} · Städtepokal S${A.cup.season}</span><button class="secondary small" data-ceremony="${n}">🏆 Watch the ceremony</button></div>
        <div class="hof-grid">
          <div><div class="cc-kicker">👑 Player of the Season</div>${pl(A.playerOfSeason)}</div>
          <div><div class="cc-kicker">🏏 Golden Bat</div>${pl(A.goldenBat)}${A.goldenBat ? ` <span class="muted">${A.goldenBat.runs}</span>` : ''}</div>
          <div><div class="cc-kicker">🎯 Golden Ball</div>${pl(A.goldenBall)}${A.goldenBall ? ` <span class="muted">${A.goldenBall.wkts}</span>` : ''}</div>
          <div><div class="cc-kicker">🏆 Städteliga</div>${ch('l1')}</div>
          <div><div class="cc-kicker">🏆 Städtepokal</div>${ch('cup')}</div>
          <div><div class="cc-kicker">🥇 2. / 3. Liga</div>${ch('l2')} ${ch('l3')}</div>
          ${A.clubOfSeason ? `<div><div class="cc-kicker">📈 Club of the Season</div>${chipTeam('cup', A.clubOfSeason.id)}</div>` : ''}
          ${A.doubles.length ? `<div><div class="cc-kicker">🏆🏆 Double</div>${A.doubles.map(d => chipTeam('cup', d.id)).join(' ')}</div>` : ''}
          <div class="hof-team"><div class="cc-kicker">🧢 Team of the Season</div>${A.team.players.map(x => pl(x) + (x.pid === A.team.captain ? ' ©️' : '')).join(' · ')}</div>
        </div></div>`);
    }
    if (!rows.length) return '';
    return `<div class="panel" id="hall-of-fame"><div class="inn-title"><h2>Hall of Fame</h2><span class="muted" style="font-size:13px">every season's award ceremony</span></div>${rows.join('')}</div>`;
  }
  function cabinetHTML() {
    const T = C.trophyCabinet(state.db);
    if (!T.length) return '';
    const big = w => w === 'Städtepokal' || w === 'Städteliga' || w === 'Länderliga';
    const row = t => {
      const tm = C.teamOf(state.db, t.kind, t.id) || { name: t.id, color: '#888' };
      const cups = t.items.map(it => `<span class="tc-cup ${big(it.what) ? 'big' : ''}" title="${esc(it.what)} · Season ${it.season}">${big(it.what) ? '🏆' : '🥇'}<small>${esc({ 'Städtepokal': 'Pokal', 'Städteliga': 'Liga', 'Länderliga': 'Länderliga' }[it.what] || it.what)} S${it.season}</small></span>`).join('');
      return `<li><span class="tchip" data-team="${t.kind}:${t.id}" role="button" tabindex="0"><span class="dot" style="background:${tm.color}"></span>${esc(tm.name)}</span><div class="tc-shelf">${cups}</div></li>`;
    };
    return `<div class="panel"><div class="inn-title"><h2>Trophy cabinet</h2><span class="muted" style="font-size:13px">🏆 main titles · 🥇 division titles</span></div>
      <ul class="tc-list">${T.map(row).join('')}</ul></div>`;
  }

  function renderHistory() {
    const db = state.db, pm = pmap();
    const comps = db.competitions.slice().reverse();
    const all = Object.entries(db.stats).map(([pid, s]) => ({ pid, s: s.all }));
    // single-match records
    let hs = null, bb = null;
    for (const m of db.matches) for (const I of m.innings) {
      for (const b of I.batting) if (!hs || b.r > hs.r) hs = { ...b, m };
      for (const b of I.bowling) if (!bb || b.w > bb.w || (b.w === bb.w && b.r < bb.r)) bb = { ...b, m };
    }
    const mostR = all.slice().sort((a, b) => b.s.runs - a.s.runs)[0], mostW = all.slice().sort((a, b) => b.s.wkts - a.s.wkts)[0];
    const champs = {};
    for (const c of db.competitions.filter(c => c.status === 'complete')) champs[c.summary.champion] = (champs[c.summary.champion] || 0) + 1;
    const rec = (label, val, sub, pid, mid) => `<div class="rec"><div class="cc-kicker">${label}</div><div class="rec-val">${val}</div><div class="muted" style="font-size:13px">${pid ? `<button class="plink" data-player="${pid}">${esc(pm[pid].name)}</button>` : ''}${sub ? ' · ' + sub : ''}${mid ? ` · <button class="plink" data-match="${mid}">scorecard</button>` : ''}</div></div>`;
    const card = c => {
      if (c.status !== 'complete') {
        const done = c.fixtures.filter(f => f.result).length;
        return `<div class="panel hist"><div class="cc-kicker">${c.kind === 'cup' ? 'Tournament' : 'League'} · in progress</div><h2>${c.name} · Season ${c.season}</h2><p class="muted">${C.STAGE_LABEL[c.stage]} · ${done} of ${c.fixtures.length} matches played</p><button class="secondary" data-open="${c.kind}">Open</button></div>`;
      }
      const S = c.summary;
      const ko = k => !k ? '' : `<div class="hk"><div class="cc-kicker">${esc(k.label)}</div><div>${esc(k.result)}</div><div class="muted" style="font-size:12px">${esc(k.score)}</div><button class="plink" data-match="${k.id}">Scorecard</button></div>`;
      const lst = (arr, key) => `<ol class="mini-list">${arr.slice(0, 3).map(x => `<li><button class="plink" data-player="${x.pid}">${esc(x.name)}</button> <span class="num">${key === 'runs' ? x.runs : x.wkts + ' wkts'}</span></li>`).join('')}</ol>`;
      return `<div class="panel hist">
        <div class="cc-kicker">${c.kind === 'cup' ? 'Tournament' : 'League'} · Season ${c.season} · finished ${new Date(c.finishedAt).toLocaleDateString()}</div>
        <h2>${c.name} · Season ${c.season}</h2>
        <div class="hist-top">
          <div class="hist-champ"><span class="trophy-s">🏆</span><div><b>${esc(S.champion)}</b> champions<div class="muted" style="font-size:13px">Runners-up: ${esc(S.runnerUp)}</div>${S.div2Champion ? `<div class="muted" style="font-size:13px">2. Liga champions: ${esc(S.div2Champion)}</div>` : ''}${S.divChampions ? [2, 3].filter(d => S.divChampions[d]).map(d => `<div class="muted" style="font-size:13px">${d}. Liga champions: ${esc(S.divChampions[d].champion)}</div>`).join('') : ''}${S.promoted ? `<div class="muted" style="font-size:13px">⬆ ${S.promoted.map(esc).join(', ')} · ⬇ ${S.relegated.map(esc).join(', ')}</div>` : ''}</div></div>
          ${S.playerOfSeries ? `<div class="hist-champ pos"><span class="trophy-s">👑</span><div><div class="cc-kicker">Player of the series</div><b><button class="plink" data-player="${S.playerOfSeries.pid}">${esc(S.playerOfSeries.name)}</button></b><div class="muted" style="font-size:13px">${S.playerOfSeries.runs} runs · ${S.playerOfSeries.wkts} wkt${S.playerOfSeries.wkts === 1 ? '' : 's'} · ${S.playerOfSeries.mat} matches</div></div></div>` : ''}
        </div>
        <div class="hist-grid">
          ${ko(S.final)}${S.semifinals.map(ko).join('')}${S.div2Final ? ko(S.div2Final) : ''}${S.divChampions ? [2, 3].filter(d => S.divChampions[d]).map(d => ko(S.divChampions[d].final)).join('') : ''}${S.relegationPlayoff ? ko(S.relegationPlayoff) : ''}${S.promotionPlayoff ? ko(S.promotionPlayoff) : ''}
          <div class="hk"><div class="cc-kicker">Top run scorers</div>${lst(S.topRuns, 'runs')}</div>
          <div class="hk"><div class="cc-kicker">Top wicket takers</div>${lst(S.topWkts, 'wkts')}</div>
        </div>
      </div>${c.kind === 'liga' && c.clubSeason ? (() => { const A = clubSeasonAwards(c.clubSeason); return A ? `<div class="panel hist"><div class="cc-kicker">Season awards · Städteliga S${A.liga.season} + Städtepokal S${A.cup.season}</div>${clubSeasonAwardsHTML(A)}</div>` : ''; })() : ''}`;
    };
    app.innerHTML = `<section>
      <div class="setup-hero"><h1>History</h1><p>Every season of both competitions, with finals, semifinals and leading players.${state.store === 'cloud' ? ' Stored in your MongoDB database.' : state.store === 'server' ? ' Stored in data/history.json.' : ''}</p>
        <div class="btn-row" style="justify-content:flex-start;margin-top:12px">
          ${state.store !== 'local' ? '<button class="secondary" id="btn-download">Download history.json</button>' : ''}
          <button class="secondary danger-ghost" id="btn-reset">Reset all history</button>
        </div></div>
      ${hallOfFameHTML()}
      ${recordsPanelHTML()}
      ${cabinetHTML()}
      ${comps.length ? comps.map(card).join('') : '<div class="panel"><p class="muted" style="margin:0">No seasons yet. Start the first season from the home page.</p></div>'}
    </section>`;
    app.querySelectorAll('[data-ceremony]').forEach(b => b.onclick = () => openCeremony(Number(b.dataset.ceremony)));
    app.querySelectorAll('[data-open]').forEach(b => b.onclick = () => openComp(b.dataset.open));
    app.querySelectorAll('[data-match]').forEach(b => b.onclick = () => openMatchCard(b.dataset.match));
    const dl = document.getElementById('btn-download'); if (dl) dl.onclick = downloadHistory;
    document.getElementById('btn-reset').onclick = () => confirmBox({
      title: 'Reset all history?',
      text: `This permanently deletes every season, scorecard and player stat (${db.matches.length} matches)${state.store === 'cloud' ? ` in ${state.profile.name}'s profile. Other profiles are not touched` : ''}. The 120 players and their teams stay. It can't be undone.`,
      ok: 'Delete everything', danger: true, typeWord: 'RESET',
      onOk: resetHistory,
    });
    bindPlayerLinks();
  }

  // ======================= KEYBOARD =======================
  document.addEventListener('keydown', e => {
    if (state.screen !== 'play' || !modal.hidden || state.busy) return;
    if (e.target.tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    const bat = BAT_OPTS.find(o => o.k === k);
    const bowl = BOWL_OPTS.find(o => o.k.toLowerCase() === k);
    if (!autoPlans() && bat) { state.bat = bat.key; state.preview = true; renderPlay(); }
    if (!autoPlans() && bowl) { state.bowl = bowl.key; state.preview = true; renderPlay(); }
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); playBall(); }
  });

  boot();
})();
