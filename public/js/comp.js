/* Cricket Dice UI (5/7): Competition pages: tables, fixtures, draft, records pop-ups, division leaders.
   The js/*.js files are plain scripts loaded in order by index.html and share one scope:
   a name declared at the top of one file can be used in the files after it. */
'use strict';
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
      <div class="setup-hero"><h1>${cfg.name}</h1><p>${kind === 'liga' && C.big24(db)
        ? `All 24 city clubs, 5 players each, with the same squads they use in the Städtepokal, in four divisions of 6: the 1. to the 4. Liga. Every club plays its own division once (5 matches). 7 overs a side and everyone bowls, in a fixed order: the two best bowlers among the three non-openers bowl 2 overs each (the best overs 1 and 7, the other overs 3 and 6); the other three, both openers included, bowl one over each (overs 2, 4 and 5, weakest first). A main bowler's 2nd over costs 15 bowling; the other three bowl at −15 when their bowling rating is above 50. Innings average about 64 runs. The top of each table is champion (most points, then net run rate). The winner of each lower Liga goes up and the last club of each upper Liga goes down; then the 5th of the upper Liga plays the 2nd of the lower Liga in a play-off, and the winner plays in the upper Liga next season.`
        : kind === 'cup' && C.big24(db)
        ? `24 city clubs, 5 players each. 7 overs a side and everyone bowls, in a fixed order: the two best bowlers among the three non-openers bowl 2 overs each (the best overs 1 and 7, the other overs 3 and 6); the other three, both openers included, bowl one over each (overs 2, 4 and 5, weakest first). A main bowler's 2nd over costs 15 bowling; the other three bowl at −15 when their bowling rating is above 50. Innings average about 76 runs, more than in the Städteliga. A batter retires not out after 15 balls. Last man stands: when everyone else is out, the last batter bats on alone. 6 groups of 4; the top 2 of each group and the 4 best third-placed clubs reach the Round of 16, then quarterfinals, semifinals and the final.`
        : kind === 'liga'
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
    ? [['div1', '1. Liga'], ['div2', '2. Liga'], ['div3', '3. Liga'], ...(comp && comp.divisions && comp.divisions[4] ? [['div4', '4. Liga'], ['playoffs', 'Play-offs']] : comp && comp.tableOnly ? [] : [['playoffs', 'Playoffs']]), ['fixtures', 'Fixtures'], ['squads', 'Squads']]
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
  const next = C.orderedPending(comp)[0] || C.pendingFixtures(comp)[0];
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
        <div class="cc-kicker">${compPill(comp, next)} Next match · ${esc(fixtureLabel(comp, next))}</div>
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
  else if (/^div[1234]$/.test(tab)) body = divisionHTML(comp, +tab.slice(3));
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
      <div class="tabs scroll-tabs">${tabs.map(([k, l]) => `<button class="tab ${tab === k ? 'active' : ''}${kind === 'liga' && /^div[1-4]$/.test(k) ? ` lg${k.slice(3)}` : ''}" data-ctab="${k}">${kind === 'liga' && /^div[1-4]$/.test(k) ? '<span class="lgdot"></span>' : ''}${l}</button>`).join('')}</div>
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
    const ord = C.orderedPending(comp).filter(f => pend.includes(f)).concat(pend.filter(f => !C.orderedPending(comp).includes(f)));
    const ids = (b.dataset.simn === 'stage' ? ord : ord.slice(0, 8)).map(f => f.id);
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
  state.draftShown = state.transferPlan && state.transferPlan.keep === 0 ? 0 : 1; stopDraftAuto();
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
function draftStages(plan) { const picks = plan.picks || []; return (plan.keep ?? 2) + (picks.length ? picks[picks.length - 1].round : 0); }
function draftParts(kind, plan, stage) {
  const pm = pmap(), I = plan.info || {}, picks = plan.picks || [], keep = plan.keep ?? 2;
  const team = id => C.teamOf(state.db, kind, id) || { name: id, short: id, color: '#888' };
  const short = id => id ? esc(team(id).short || team(id).name) : 'no team';
  const total = draftStages(plan), rounds = total - keep;
  stage = Math.min(stage, total);
  const done = stage >= total;
  const keptShown = Math.min(stage, keep), roundShown = Math.max(0, stage - keep);
  const nextLabel = stage < keep ? (keep === 1 ? 'keepers' : `${stage + 1}${stage === 0 ? 'st' : 'nd'} keepers`) : `Round ${roundShown + 1} of ${rounds}`;
  const status = done
    ? `<div class="dr-pick-no">Draft complete · ${plan.teams.reduce((n, t) => n + t.kept.length, 0)} kept + ${picks.length} picks</div><div class="muted">Every squad is full. Draft ratings are gone again: from now on matches use the normal ratings.</div>`
    : stage === 0 ? `<div class="dr-pick-no">Ready</div><div class="dr-clock">${keep ? 'First: each club shows the player it keeps' : `Nobody is kept: round 1 starts${plan.order === 'ranking' ? ', club ranking 1 picks first' : ''}`}</div>`
    : `<div class="dr-pick-no">${stage <= keep ? (keep === 1 ? 'Keepers shown' : `${stage === 1 ? '1st' : '2nd'} keepers shown`) : `Round ${roundShown} of ${rounds} done`}</div><div class="dr-clock">Next: ${nextLabel}</div>`;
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
  for (let k = keptShown - 1; k >= 0; k--) blocks.push(`<li class="dr-stage">${keep === 1 ? 'Keepers' : k === 0 ? '1st keepers' : '2nd keepers'}</li>${plan.teams.map(t => keepRow(t, k, stage === k + 1)).join('')}`);
  const feed = blocks.join('');
  const shownPicks = picks.filter(x => x.round <= roundShown);
  const revealed = new Set(shownPicks.map(x => x.pid).concat(plan.teams.flatMap(t => t.kept.slice(0, keptShown))));
  const left = picks.map(x => x.pid).concat(plan.unsigned || []).concat(plan.teams.flatMap(t => t.kept.slice(keptShown))).filter(pid => !revealed.has(pid))
    .sort((a, b) => ((I[b] && I[b].draft) || 0) - ((I[a] && I[a].draft) || 0));
  const pool = left.slice(0, 15).map(pid => {
    const p = pm[pid], d = I[pid];
    return `<li><span class="dr-pl"><button class="plink" data-player="${pid}">${esc(p.name)}</button>${d ? draftForm(d.delta) : ''}<span class="dr-sub">${d && d.role === 'bat' ? 'batter' : 'bowler'} · bat ${p.bat} · bowl ${p.bowl}</span><span class="dr-sub dr-perf">${draftLine(d)}</span></span>${d ? draftNum(d) : ''}</li>`;
  }).join('');
  const size = Math.max(...plan.teams.map(t => t.kept.length + t.signed.length));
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
  return `<p class="muted note" style="margin-top:0">The draft after season ${plan.fromSeason}: ${(plan.keep ?? 2) ? `each team kept ${plan.keep ?? 2}, then` : 'nobody was kept;'} ${plan.picks.length} picks in snake order${plan.order === 'ranking' ? ' by the club ranking (rank 1 picked first in round 1)' : ''}.</p>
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
    $('dr-next').textContent = state.draftShown < (plan.keep ?? 2) ? `Show ${P.nextLabel}` : 'Pick next round';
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
  if (!f) return;
  if (!orderOk(comp, f)) return;
  state.ctx = { compId: comp.id, fixtureId: f.id, recorded: false };
  state.match = C.buildMatch(state.db, comp, f);
  state.tossInfo = null; state.screen = 'toss';
  render();
}

// the strict order of play: 4. Liga, 3. Liga, half the Städtepokal matchday, 2. Liga, 1. Liga, the other half
function orderOk(comp, f) {
  if (C.canPlayNow(state.db, comp, f)) return true;
  const n = C.nextClubFixture(state.db);
  const left = ['liga', 'cup'].map(k => C.activeComp(state.db, k)).filter(Boolean)
    .flatMap(c => C.orderedPending(c).filter(g => C.canPlayNow(state.db, c, g))).length;
  showToast(`First the ${blockName(n.comp, n.f)}: ${left} match${left === 1 ? '' : 'es'} to play before this one (Home → Next up).`, true);
  return false;
}

async function simFixtures(comp, ids) {
  let stopped = false;
  for (const id of ids) {
    const f = comp.fixtures.find(x => x.id === id);
    if (!f || f.result) continue;
    if (!C.canPlayNow(state.db, comp, f)) { if (!stopped && ids.length === 1) orderOk(comp, f); stopped = true; continue; }
    if (state.ctx && state.ctx.fixtureId === id && liveMatchInProgress()) continue;
    recordWithCheck(comp.id, f.id, C.simulateFixture(state.db, comp, f), 'sim');
  }
  if (stopped && ids.length > 1) setTimeout(() => { const n = C.nextClubFixture(state.db); if (n) showToast(`Stopped here: next come the ${blockName(n.comp, n.f)} matches.`); }, 300);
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
  if (t.status === 'out') return (comp.format === 'v3' || comp.format === 'v4') && scope.type === 'group' ? `Can't finish top 2 · can still go through as one of the ${comp.format === 'v4' ? 4 : 2} best third-placed clubs` : 'Out';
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
    const fresh = d === 3 && prev && !comp.divisions[4] ? comp.divisions[3].filter(id => !prev.divisions || ![1, 2, 3].some(k => prev.divisions[k].includes(id))) : [];
    came.push(...fresh.map(id => `${nm(id)} (new)`));
    if (comp.seededBy === 'regrouped') came.length = 0;
    const intro = comp.seededBy === 'regrouped' && d === 1 ? `<p class="muted note" style="margin-top:0">First season with 4 Ligas of 6: the 24 clubs are placed by last season's divisions and tables.</p>`
      : came.length ? `<p class="muted note" style="margin-top:0">New in the ${d}. Liga this season: <b>${came.join(', ')}</b></p>`
      : comp.seededBy && d === 1 ? `<p class="muted note" style="margin-top:0">First Städteliga season: divisions set by ${comp.seededBy === 'cup' ? 'how far each club got in the last Städtepokal' : 'squad strength'}.</p>` : '';
    if (comp.divisions[4]) {
      const n4 = 4;
      const cls4 = (i, n) => [i < 1 ? 'q' : '', d > 1 && i === 0 ? 'up' : '', (d > 1 && i === 1) || (d < n4 && i === n - 2) ? 'po' : '', d < n4 && i === n - 1 ? 'rel' : ''].filter(Boolean).join(' ');
      const note4 = `<span class="zone q">Top of the table</span> wins the ${d === 1 ? 'Städteliga' : `${d}. Liga title`}.`
        + (d > 1 ? ` <span class="zone up">The winner</span> goes up to the ${d - 1}. Liga; <span class="zone po">2nd</span> plays the ${d - 1}. Liga's 5th in a play-off.` : '')
        + (d < n4 ? ` <span class="zone po">5th</span> plays the ${d + 1}. Liga's 2nd in a play-off; <span class="zone rel">the last club</span> goes down to the ${d + 1}. Liga.` : '');
      return `<div class="lg-head"><span class="lgp lg${d}">${d}. Liga</span></div>` + intro + standingsTable('liga', rows, 0, cls4) + `<p class="muted note">${note4} The title, promotion and relegation go by this table; the play-off winner plays in the upper Liga next season. Win 2 pts. Level on points: net run rate decides.</p>` + divLeadersHTML(comp, d);
    }
    const ch = C.ligaChangeover(state.db, comp);
    const down = ch === 'to8' ? 0 : ch ? (d === 1 ? 1 : 0) : (d < 3 ? 2 : 0);
    const upN = ch === 'to8' && d === 2 ? 1 : 2;
    const cls = (i, n) => [i < (comp.tableOnly ? 1 : 4) ? 'q' : '', d > 1 && i < upN ? 'up' : '', down && i >= n - down ? 'rel' : ''].filter(Boolean).join(' ');
    const note = (comp.tableOnly ? `<span class="zone q">Top of the table</span> wins the ${d === 1 ? 'Städteliga' : `${d}. Liga title`} (no semifinals or final).` : `<span class="zone q">Top 4</span> play the semifinals for the ${d}. Liga title.`)
      + (d > 1 ? (upN === 1 ? ` <span class="zone up">The winner</span> goes up to the ${d - 1}. Liga.` : ` <span class="zone up">Top 2</span> go up to the ${d - 1}. Liga.`) : '')
      + (down ? ` <span class="zone rel">${down === 1 ? 'Bottom club' : 'Bottom 2'}</span> ${down === 1 ? 'goes' : 'go'} down to the ${d + 1}. Liga.` : '')
      + (ch === 'to8' ? ` <b>Changeover season:</b> from next season there are 24 clubs and every division has 8 (Wiesbaden, Jena and Braunschweig join the 3. Liga), so this time nobody goes down${d === 2 ? ' and only the winner goes up' : ''}.` : ch ? ` <b>Changeover season:</b> from next season every division has 7 clubs (Dresden joins, and all 21 clubs play the Städteliga), so this time ${d === 1 ? 'only the bottom club goes down' : d === 2 ? 'nobody goes down' : 'the 3. Liga is joined by the 2 Städtepokal-only clubs and Dresden'}.` : '');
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
    ${comp.format === 'v3' || comp.format === 'v4' ? thirdsHTML(comp) : ''}
    <p class="muted note">${comp.format === 'v2' ? 'Top 2 in each group reach the second round.' : comp.format === 'v4' ? 'Top 2 in each group and the 4 best third-placed clubs reach the Round of 16.' : comp.format === 'v3' ? 'Top 2 in each group and the 2 best third-placed clubs reach the Round of 16.' : 'Top 2 in each group reach the Round of 16.'}</p>`;
}

// Städtepokal (21 clubs): the third-placed clubs of all 7 groups; the best 2 reach the Round of 16
function thirdsHTML(comp) {
  const rows = C.thirdPlaced(state.db, comp);
  if (!rows.length) return '';
  return `<div class="thirds"><h3>Best third-placed clubs</h3>
    ${standingsTable('cup', rows, comp.format === 'v4' ? 4 : 2)}
    <p class="muted note" style="margin-top:4px">Groups: ${rows.map(r => r.group).join(' · ')}. The top ${comp.format === 'v4' ? 4 : 2} of this table go through${comp.stage === 'group' ? ' (as things stand)' : ''}.</p></div>`;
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
  if (comp.kind === 'liga' && comp.divisions && comp.divisions[4]) {
    const po = k => comp.fixtures.find(f => f.stage === 'PO' && f.po === k);
    return `${comp.stage === 'league' ? '<p class="muted note" style="margin-top:0">These matches are set when the league stage is finished.</p>' : ''}
      <div class="bracket">${[1, 2, 3].map(k => `<div class="bcol"><h3>${k}. Liga 5th v ${k + 1}. Liga 2nd</h3><p class="muted note" style="margin:0 0 6px">The winner plays in the ${k}. Liga next season, the loser in the ${k + 1}. Liga</p><div class="bcol-list">${koMatchHTML(comp, po(k))}</div></div>`).join('')}</div>
      <p class="muted note">The winner of each lower Liga goes up and the last club of each upper Liga goes down directly. A tied play-off is decided on boundary count.</p>`;
  }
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
    : comp.format === 'v4' ? 'Round of 16: the 6 group winners, 6 runners-up and 4 best third-placed clubs, seeded 1–16 (winners first, then runners-up, then thirds; by points and net run rate). 1 v 16, 2 v 15 and so on; two clubs from the same group never meet in the Round of 16.'
    : comp.format === 'v3' ? 'Round of 16: the 7 group winners, 7 runners-up and 2 best third-placed clubs, seeded 1–16 (winners first, then runners-up, then thirds; by points and net run rate). 1 v 16, 2 v 15 and so on; two clubs from the same group don\'t meet in the Round of 16.'
    : 'Group winners play runners-up from the neighbouring group.';
  return `<p class="muted note" style="margin-top:0">${intro} A tied knockout is decided on boundary count.</p><div class="bracket">${cols}</div>`;
}

function fixturesHTML(comp) {
  const kind = comp.kind;
  const groups = [];
  const four = comp.kind === 'liga' && comp.divisions && comp.divisions[4];
  const order = four ? comp.fixtures.map((f, i) => ({ f, i, s: C.playSlot(comp, f) })).sort((a, b) => a.s[0] - b.s[0] || a.s[1] - b.s[1] || a.i - b.i).map(x => x.f) : comp.fixtures;
  for (const f of order) {
    const key = f.stage === 'league' ? `Round ${f.round}` : f.stage === 'group' ? `Group stage · matchday ${f.round}` : f.stage === 'R2' ? `Second round · round ${f.round}` : C.STAGE_LABEL[f.stage];
    let g = groups.find(x => x.key === key); if (!g) groups.push(g = { key, list: [] });
    g.list.push(f);
  }
  // show unfinished rounds first, newest results after
  const open = groups.filter(g => g.list.some(f => !f.result)), closed = groups.filter(g => g.list.every(f => f.result)).reverse();
  return [...open, ...closed].map(g => `<div class="fx-group"><h3>${g.key}</h3>${g.list.map(f => `<div class="fx">
      <div class="fx-teams">${f.group ? `<span class="gtag">${f.group}</span>` : f.div && comp.kind === 'liga' ? `<span class="lgp lg${f.div}">${f.div}. Liga</span>` : f.div ? `<span class="gtag">${f.div}. Liga</span>` : f.stage === 'PO' && comp.kind === 'liga' ? '<span class="lgp lgpo">Play-off</span>' : ''}${chipTeam(kind, f.home)}<span class="vs">v</span>${chipTeam(kind, f.away)}${f.home && f.away && kind !== 'league' ? derbyTag(f.home, f.away) : ''}</div>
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
