/* Cricket Dice UI: the Testliga. Test matches between the 8 best-ranked clubs (quarterfinals,
   semifinals, final), 5 days of 16 overs. A Test in progress is saved with the Testliga after every over,
   so it can be left at any time and continued on any device. Nothing here counts for the one-day
   stats, records, form, club ranking or History: Test numbers are kept and shown on their own. */
'use strict';

const isTest = () => !!(state.match && state.match.test);
const testComp = () => state.ctx && compById(state.ctx.compId);

// ---------- saving a Test in progress (with the profile, so any device can continue it) ----------
let testSaving = false, testSaveAgain = false;
function liveCopy(m) {
  // the ball-by-ball log is only needed for the last few balls on screen
  const c = JSON.parse(JSON.stringify(m));
  for (const I of c.innings) I.log = (I.log || []).slice(-12).map(ev => { const { probs, ...rest } = ev; return rest; });
  return c;
}
function persistTest(now) {
  const comp = testComp();
  if (!comp || !isTest() || state.match.result) return;
  comp.live = { fixtureId: state.ctx.fixtureId, match: liveCopy(state.match), savedAt: new Date().toISOString() };
  if (!now) return;
  if (testSaving) { testSaveAgain = true; return; }
  testSaving = true;
  (state.store === 'cloud' ? saveCloud({ quiet: true }) : save()).finally(() => {
    testSaving = false;
    if (testSaveAgain) { testSaveAgain = false; persistTest(true); }
  });
}
// leaving the match screen (menu, Back): keep it and let other matches be played meanwhile
function leaveTest() {
  if (!isTest()) return;
  persistTest(true);
  state.match = null; state.ctx = null; state.last = null;
}

// ---------- the Testliga page ----------
function renderTestliga() {
  const db = state.db;
  let comp = C.activeComp(db, 'test') || C.lastComp(db, 'test');
  if (!comp) { comp = C.startTestliga(db); save(); }
  const nm = id => esc(C.teamOf(db, 'cup', id).name);
  const rankOf = id => comp.seeds.indexOf(id) + 1;
  const fx = f => {
    const live = comp.live && comp.live.fixtureId === f.id ? comp.live.match : null;
    const info = live ? E.testInfo(live) : null;
    const lines = f.result
      ? `<div class="tl-res">${esc(f.result.text)}</div>`
      : live ? `<div class="tl-res muted">In progress · Day ${info.day} · ${live.innings.map(I => `${esc(live.teams[I.bat].short)} ${I.runs}/${I.wkts}${I.declared ? 'd' : ''}`).join(' · ')}</div>` : '';
    const sc = f.result && f.result.score ? Object.entries(f.result.score) : null;
    const btn = f.result ? `<button class="secondary" data-tcard="${f.matchId}">Scorecard</button>`
      : f.home && f.away ? `<button class="primary" data-tplay="${f.id}">${live ? 'Resume' : 'Play'}</button>` : '';
    const side = id => `<span class="tl-team ${f.result && f.result.winner === id ? 'won' : ''}">${id ? `<button class="plink" data-team="${id}">${nm(id)}</button><span class="muted tl-seed">#${rankOf(id)}</span>` : '<span class="muted">To be decided</span>'}</span>`;
    return `<div class="tl-fx panel"><div class="tl-head"><span class="cc-kicker">${esc(f.label || f.stage)}</span><span class="muted">${esc(E.PITCHES[f.pitch] ? E.PITCHES[f.pitch].label : '')}</span></div>
      <div class="tl-teams">${side(f.home)}<span class="muted">v</span>${side(f.away)}</div>${lines}<div class="btn-row">${btn}</div></div>`;
  };
  const stage = (st, title) => {
    const list = comp.fixtures.filter(f => f.stage === st);
    const n = st === 'SF' ? 2 : 1;
    const sfLabel = ['Semifinal 1 (A1 v B2)', 'Semifinal 2 (B1 v A2)'];
    const shown = list.concat(Array.from({ length: n - list.length }, (_, i) => ({ id: st + i, stage: st, label: st === 'SF' ? sfLabel[list.length + i] : 'Final', home: null, away: null, pitch: 'balanced', result: null })));
    return `<div class="tl-col"><h3>${title}</h3>${shown.map(fx).join('')}</div>`;
  };
  // the two groups: table, then the six Tests by round
  const group = g => {
    const rows = C.testGroupTable(db, comp, g);
    const table = `<div class="table-scroll"><table class="card standings"><thead><tr><th>#</th><th>Club</th><th>P</th><th>W</th><th>D</th><th>L</th><th>Pts</th><th title="Runs per wicket scored ÷ runs per wicket conceded">RQ</th></tr></thead><tbody>
      ${rows.map((r, i) => `<tr class="${i < 2 ? 'q' : ''}"><td>${i + 1}</td><td><button class="plink" data-team="${r.id}">${nm(r.id)}</button></td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td><b>${r.pts}</b></td><td>${r.p ? r.q.toFixed(2) : '–'}</td></tr>`).join('')}
    </tbody></table></div>`;
    return `<div class="tl-col panel tl-group"><h3>Group ${g}</h3>${table}<div class="tl-gfx">${comp.fixtures.filter(f => f.stage === 'group' && f.group === g).map(fx).join('')}</div></div>`;
  };
  const S = comp.summary;
  const champ = comp.status === 'complete' && S ? `<div class="panel season-banner"><div><div class="cc-kicker">Testliga ${comp.season} champions</div><b>🏆 ${nm(S.champion)}</b>
      <div class="muted" style="font-size:14px">Runners-up: ${nm(S.runnerUp)}${S.topRuns && S.topRuns[0] ? ` · Most runs: ${esc(S.topRuns[0].name)} ${S.topRuns[0].v}` : ''}${S.topWkts && S.topWkts[0] ? ` · Most wickets: ${esc(S.topWkts[0].name)} ${S.topWkts[0].v}` : ''}</div></div>
      <button class="primary" id="btn-new-test">Start Testliga ${comp.season + 1}</button></div>` : '';
  const past = db.competitions.filter(c => c.kind === 'test' && c.status === 'complete' && c !== comp).reverse()
    .map(c => `<li>Testliga ${c.season}: <b>${nm(c.summary.champion)}</b> <span class="muted">beat ${nm(c.summary.runnerUp)} in the final</span></li>`).join('');
  app.innerHTML = `<section class="comp testliga">
    <div class="setup-hero"><h1>Testliga ${comp.season}</h1><p>Test matches between the 8 best clubs in the club ranking when it started, in two groups of four (seeds 1, 4, 5, 8 and 2, 3, 6, 7).
      Everyone plays everyone in the group once: a win is 2 points, a draw 1; level on points, more wins and then the runs-per-wicket quotient (RQ) decide.
      The top 2 of each group reach the semifinals (A1 v B2, B1 v A2), then the final.
      Five days of ${comp.perDay} overs (${comp.overs} in all), up to four innings. An innings ends when the side is all out, declares, or the match runs out of overs; then it's a draw.
      A drawn group Test stays a draw; a drawn semifinal or final goes to the side with the first-innings lead. Follow-on: a first-innings lead of 60 or more. The pitch wears: pace on day 1, spin from day 4.
      You can leave a Test at any time and continue it later, on any device. Tests don't count for the one-day stats, records, form or club ranking.</p></div>
    ${champ}
    <div class="tl-groups">${group('A')}${group('B')}</div>
    <div class="tl-grid tl-ko">${stage('SF', 'Semifinals')}${stage('F', 'Final')}</div>
    ${past ? `<div class="panel" style="margin-top:16px"><h3>Past Testligas</h3><ul class="tl-past">${past}</ul></div>` : ''}
  </section>`;
  app.querySelectorAll('[data-tplay]').forEach(b => b.onclick = () => openTestFixture(comp, b.dataset.tplay));
  app.querySelectorAll('[data-tcard]').forEach(b => b.onclick = () => openMatchCard(b.dataset.tcard));
  const nb = document.getElementById('btn-new-test');
  if (nb) nb.onclick = () => { C.startTestliga(state.db); save(); renderTestliga(); };
  bindPlayerLinks(app);
}

function openTestFixture(comp, fid) {
  if (liveMatchInProgress() && !isTest()) { showToast('Finish or resume the match in progress first (Home → Resume).', true); return; }
  if (isTest()) leaveTest();
  const f = comp.fixtures.find(x => x.id === fid);
  state.ctx = { compId: comp.id, fixtureId: f.id, recorded: false, test: true };
  state.last = null; state.preview = true; state.overSum = null;
  if (comp.live && comp.live.fixtureId === f.id) {
    state.match = comp.live.match;
    const m = state.match, i = inn();
    state.screen = i.done ? 'testbreak' : 'play';
    state.bat = 'normal'; state.bowl = 'normal'; state.autoKey = null;
    render();
    if (state.screen === 'play' && E.needsBowler(m)) openBowlerPicker();
    return;
  }
  state.match = C.buildTestMatch(state.db, comp, f);
  state.tossInfo = null; state.screen = 'toss';
  render();
}

// ---------- on the play screen ----------
function testScoreboardHTML() {
  const m = state.match, i = inn(), t = team(i.bat), bt = team(i.bowl), info = E.testInfo(m);
  const n = m.innings.length, ord = ['1st', '2nd', '3rd', '4th'][n - 1];
  const lead = info.totals[i.bat] - info.totals[i.bowl];
  let state2 = '';
  if (i.target !== null) {
    const need = i.target - i.runs;
    state2 = `<div class="sb-target">${esc(t.name)} need <b>${need}</b> run${need === 1 ? '' : 's'} to win · <b>${Math.floor(info.ballsLeft / 6)}.${info.ballsLeft % 6}</b> overs left in the match</div>`;
  } else if (n > 1) state2 = `<div class="sb-target">${esc(t.name)} ${lead > 0 ? `lead by <b>${lead}</b>` : lead < 0 ? `trail by <b>${-lead}</b>` : 'are level'}</div>`;
  const prev = m.innings.slice(0, -1).map(I => `${esc(team(I.bat).short)} ${I.runs}/${I.wkts}${I.declared ? 'd' : ''}`).join(' · ');
  const left = info.ballsLeftToday;
  return `<div class="scoreboard">
    <div class="sb-top">
      <div class="sb-team">${teamDot(t)}${esc(t.name)}</div>
      <div class="badges">${i.freeHit ? '<span class="badge fh">Free hit</span>' : ''}<span class="badge">Day ${info.day} of ${info.days}</span><span class="badge">${ord} innings</span></div>
    </div>
    <div class="sb-main"><div class="sb-score">${i.runs}/${i.wkts}</div><div class="sb-overs">${E.oversStr(i.balls)} ov</div></div>
    <div class="sb-sub"><span>Today <b>${Math.floor(left / 6)}.${left % 6}</b> ov left</span><span>RR <b>${E.runRate(i.runs, i.balls).toFixed(2)}</b></span><span>Partnership <b>${i.partnership.runs} (${i.partnership.balls})</b></span></div>
    <div class="sb-vs">${derbyTag(m.teams[0].id, m.teams[1].id)}Test v ${esc(bt.name)}${prev ? ` · ${prev}` : ''}</div>
    ${state2}
  </div>`;
}
function testButtonsHTML(mobile) {
  const m = state.match;
  const dec = E.canDeclare(m) ? `<button class="secondary" data-act="declare">Declare</button>` : '';
  return mobile
    ? `<div class="ml-small"><button class="secondary" data-act="auto-over">Auto over</button><button class="secondary" data-act="auto-inn">To stumps</button>${dec}</div>`
    : `<div class="action-row two">
      <button class="secondary" data-act="auto-over" title="The computer plays the rest of this over">Auto over</button>
      <button class="secondary" data-act="auto-inn" title="Play on to the end of the day">To stumps</button>
    </div>${dec ? `<div class="action-row">${dec}</div>` : ''}<p class="muted" style="font-size:12px;margin:0">Leave any time: the Test is saved after every over.</p>`;
}
function bindTestButtons() {
  app.querySelectorAll('[data-act=declare]').forEach(b => b.onclick = () => {
    const i = inn(), t = team(i.bat);
    confirmBox({ title: `${t.name} declare?`, text: `${t.name} end their innings at ${i.runs}/${i.wkts}. This can't be undone.`, ok: 'Declare', onOk: () => {
      E.declare(state.match); showToast(`${t.name} declare at ${i.runs}/${i.wkts}`); state.last = null; afterTestInnings();
    } });
  });
  app.querySelectorAll('[data-act=auto-inn]').forEach(b => b.onclick = () => simToStumps());
}
// the computer plays on until the end of the day (or the end of the match)
function simToStumps() {
  if (state.busy) return;
  const m = state.match;
  const before = E.testInfo(m).day;
  const r = C.playTestOn(m, Infinity, { untilStumps: true, askFollowOn: true });
  state.last = null; state.preview = true; state.overSum = null;
  if (r === 'stumps') { persistTest(true); render(); showStumps(before); return; }
  afterTestInnings();
}
// after a ball in a Test: the computer captain may declare; the day may end
function afterTestBall(ev) {
  const m = state.match, i = inn();
  if (!m.result && !i.done && ev.endOfOver && E.cpuShouldDeclare(m)) {
    const t = team(i.bat);
    E.declare(m);
    showToast(`${t.name} declare at ${i.runs}/${i.wkts}`);
  }
  if (ev.endOfOver || inn().done) persistTest(true);
  if (ev.stumps && !m.result) state.stumpsDue = ev.stumps;
}
function showStumps(day) {
  const m = state.match, info = E.testInfo(m);
  modalCard.innerHTML = `<div class="cc-kicker">Stumps</div><h2>End of day ${day}</h2>
    <p>${m.innings.map(I => `${esc(team(I.bat).name)} ${I.runs}/${I.wkts}${I.declared ? 'd' : ''} (${E.oversStr(I.balls)} ov)`).join('<br>')}</p>
    <p class="muted">${esc(testSituation(m))}</p>
    <p class="muted" style="font-size:13px">Saved. You can stop here and continue later, on any device.</p>
    <div class="btn-row"><button class="primary" id="btn-next-day">Start day ${Math.min(info.days, day + 1)}</button><button class="secondary" id="btn-stop-test">Stop for now</button></div>`;
  modal.hidden = false;
  document.getElementById('btn-next-day').onclick = () => { modal.hidden = true; if (inn().done) afterTestInnings(); else { render(); if (E.needsBowler(state.match)) openBowlerPicker(); } };
  document.getElementById('btn-stop-test').onclick = () => { modal.hidden = true; leaveTest(); state.screen = 'test'; render(); };
}
function testSituation(m) {
  const info = E.testInfo(m), i = m.innings[m.innings.length - 1], n = m.innings.length;
  if (m.result) return m.result.text;
  if (i.target !== null && !i.done) return `${team(i.bat).name} need ${i.target - i.runs} more to win, with ${maxWk(i) - i.wkts} wicket${maxWk(i) - i.wkts === 1 ? '' : 's'} left`;
  const a = i.bat, lead = info.totals[a] - info.totals[1 - a];
  if (n === 1) return `${team(a).name} batting first`;
  return lead > 0 ? `${team(a).name} lead by ${lead}` : lead < 0 ? `${team(a).name} trail by ${-lead}` : 'Scores level';
}
const maxWk = I => state.match.teams[I.bat].players.length;
// an innings has ended: the result, the follow-on decision or the next innings
function afterTestInnings() {
  const m = state.match;
  if (m.result) { finishTest(); return; }
  persistTest(true);
  state.screen = 'testbreak';
  render();
}
function renderTestBreak() {
  const m = state.match, n = m.innings.length, I = m.innings[n - 1], info = E.testInfo(m);
  const fo = E.followOnPossible(m);
  const nextBat = fo ? null : (() => { const c = JSON.parse(JSON.stringify(m)); E.startNextInnings(c); return c.innings[c.innings.length - 1].bat; })();
  const lead = m.innings[0].runs - (m.innings[1] ? m.innings[1].runs : 0);
  const cpu = fo ? E.cpuFollowOn(m) : null;
  app.innerHTML = `<section>
    <div class="result-hero">
      <h3>${I.declared ? 'Declared' : I.wkts >= maxWk(I) ? 'All out' : 'Innings over'} · Day ${info.day}</h3>
      <h1>${esc(team(I.bat).name)} ${I.runs}/${I.wkts}${I.declared ? 'd' : ''}</h1>
      <p class="muted" style="margin:0">${E.oversStr(I.balls)} overs · ${esc(testSituation(m))}</p>
      ${topPerformers(I)}
      ${fo ? `<h2 style="margin-top:8px">${esc(team(m.innings[0].bat).name)} lead by ${lead}: enforce the follow-on?</h2>
        <p class="muted">${esc(team(I.bat).name)} would bat again straight away. The captain's choice: ${cpu ? 'enforce it' : 'bat again'}.</p>
        <div class="btn-row"><button class="primary" data-fo="1">Enforce the follow-on</button><button class="secondary" data-fo="0">${esc(team(m.innings[0].bat).name)} bat again</button></div>`
      : `<h2 style="margin-top:8px">${esc(team(nextBat).name)} bat next${n === 3 ? `: ${E.testInfo(m).totals[1 - nextBat] - E.testInfo(m).totals[nextBat] + 1} to win` : ''}</h2>
        <div class="btn-row"><button class="primary" id="btn-next-inn">Start the ${['2nd', '3rd', '4th'][n - 1]} innings</button></div>`}
      <div class="btn-row"><button class="secondary" id="btn-leave-test">Back to the Testliga</button></div>
    </div>
    <div class="panel">${scorecardHTML(n - 1)}</div>
  </section>`;
  const go = () => { E.startNextInnings(m); state.screen = 'play'; state.last = null; state.preview = true; state.bat = 'normal'; state.bowl = 'normal'; state.autoKey = null; persistTest(true); render(); if (E.needsBowler(m)) openBowlerPicker(); };
  app.querySelectorAll('[data-fo]').forEach(b => b.onclick = () => { E.setFollowOn(m, b.dataset.fo === '1'); go(); });
  const nb = document.getElementById('btn-next-inn'); if (nb) nb.onclick = go;
  document.getElementById('btn-leave-test').onclick = () => { leaveTest(); state.screen = 'test'; render(); };
  bindPlayerLinks(app);
}
function finishTest() {
  const ctx = state.ctx, m = state.match;
  if (!ctx.recorded) {
    ctx.recorded = true;
    C.recordTest(state.db, ctx.compId, ctx.fixtureId, m, 'played');
    state.saveMsg = 'Saving…';
    save().then(() => { if (state.screen === 'result') render(); });
  }
  state.screen = 'result';
  render();
}
// the Testliga result screen: who goes through and all four innings
function testResultExtra() {
  const f = fixtureById(state.ctx);
  return f && f.result ? `<h2 class="muted">${esc(f.result.text)}</h2>` : '';
}

// ---------- Test numbers on the player card (kept apart from the one-day numbers) ----------
function testStatsHTML(pid) {
  const all = C.testStats(state.db)[pid];
  const s = all && all.all;
  if (!s || !s.mat) return '<p class="muted" style="font-size:14px;margin:4px 0">No Tests yet.</p>';
  const f = C.fmtStats(s);
  return `<div class="table-scroll"><table class="card"><thead><tr><th>Batting</th><th>Mat</th><th>Inn</th><th>Runs</th><th>Balls</th><th>HS</th><th>Avg</th><th>SR</th><th>4s</th><th>6s</th><th>50/100</th></tr></thead>
    <tbody><tr><td>Test</td><td>${s.mat}</td><td>${s.inn}</td><td>${s.runs}</td><td>${s.balls}</td><td>${f.hsText}</td><td>${f.avg}</td><td>${f.sr}</td><td>${s.f4}</td><td>${s.s6}</td><td>${s.fifties}/${s.hundreds}</td></tr></tbody></table></div>
    <div class="table-scroll"><table class="card"><thead><tr><th>Bowling</th><th>Ov</th><th>R</th><th>W</th><th>Best</th><th>Avg</th><th>Econ</th></tr></thead>
    <tbody><tr><td>Test</td><td>${f.overs}</td><td>${s.runsConceded}</td><td>${s.wkts}</td><td>${f.best}</td><td>${f.bowlAvg}</td><td>${f.econ}</td></tr></tbody></table></div>`;
}
