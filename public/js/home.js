/* Cricket Dice UI (4/7): Banners, derbies, Team of the Round, head-to-head, home page, season ceremony and story.
   The js/*.js files are plain scripts loaded in order by index.html and share one scope:
   a name declared at the top of one file can be used in the files after it. */
'use strict';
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
  return `<div class="h2h-line">Head-to-head: <button class="h2h-open" data-h2h="${kind}|${a}|${b}" title="All meetings of these two clubs"><b>${esc(tname(kind, a))} ${h.a}</b> – <b>${h.b} ${esc(tname(kind, b))}</b>${t ? ` · ${t} tied` : ''}</button></div>`;
}
// Every meeting of two clubs, newest first: score, result, Player of the Match and the scorecard
function openH2H(kind, a, b) {
  const db = state.db, pm = pmap(), h = C.headToHead(db, a, b);
  const self = () => openH2H(kind, a, b);
  const list = h.list.slice().sort((x, y) => (y.date || '').localeCompare(x.date || ''));
  const byComp = k => { const ms = h.list.filter(m => m.comp === k); return ms.length ? `<span class="ps-${k}">${C.COMPS[k].name} <b>${ms.filter(m => m.winner === a).length}–${ms.filter(m => m.winner === b).length}</b></span>` : ''; };
  const score = (m, id) => { const I = m.innings.filter(x => !x.superOver).find(x => x.team === id); return I ? `${I.runs}/${I.wkts} <small>(${E.oversStr(I.balls)})</small>` : '–'; };
  const rows = list.map(m => { const w = m.winner;
    return `<li class="h2h-row">
      <div class="h2h-meta"><span class="ps-${m.comp}">${esc(m.compName)} S${m.season}</span> · ${m.stage === 'league' || m.stage === 'group' ? `${m.stage === 'group' ? 'Group, matchday' : 'Round'} ${m.round || ''}` : esc(C.STAGE_LABEL[m.stage] || m.stage)}</div>
      <div class="h2h-score"><span class="${w === a ? 'win' : ''}">${esc(tname(kind, a))} <b class="num">${score(m, a)}</b></span><span class="${w === b ? 'win' : ''}">${esc(tname(kind, b))} <b class="num">${score(m, b)}</b></span></div>
      <div class="h2h-res">${esc(m.result || '')}</div>
      <div class="h2h-pom muted">Player of the match: <button class="plink" data-player="${m.motm}">${esc(pm[m.motm] ? pm[m.motm].name : m.motm)}</button> (${esc(C.figuresLine(m.innings, m.motm))})</div>
      <button class="plink h2h-card" data-match="${m.id}">Card</button></li>`; }).join('');
  modalCard.dataset.kind = kind;
  modalCard.innerHTML = `<div class="cc-kicker">Head-to-head</div>
    <h2 style="margin:4px 0 6px">${chipTeam(kind, a)} <span class="muted">v</span> ${chipTeam(kind, b)}</h2>
    <div class="h2h-sum"><span>${esc(tname(kind, a))} <b>${h.a}</b> – <b>${h.b}</b> ${esc(tname(kind, b))}${h.played - h.a - h.b ? ` · ${h.played - h.a - h.b} tied` : ''}</span>${byComp('liga')}${byComp('cup')}</div>
    ${rows ? `<ul class="h2h-list">${rows}</ul>` : '<p class="muted">They have not met yet.</p>'}
    <div class="btn-row" style="justify-content:flex-end;margin-top:14px"><button class="primary" id="h2h-close">Close</button></div>`;
  state.modalBack = null;
  modal.hidden = false;
  bindPlayerLinks(modalCard, self);
  modalCard.querySelectorAll('[data-match]').forEach(x => x.onclick = () => openMatchCard(x.dataset.match, { back: self }));
  document.getElementById('h2h-close').onclick = () => { modal.hidden = true; };
}
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-h2h]');
  if (!t) return;
  const [kind, a, b] = t.dataset.h2h.split('|');
  openH2H(kind, a, b);
});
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
      ? (comp && comp.divisions && comp.divisions[4]
        ? `24 city clubs in four divisions of 6 · 5 players each · 7 overs, everyone bowls · 1 up, 1 down and a play-off every season`
        : comp && comp.divisions && comp.divisions[1].length === 8
        ? `24 city clubs in three divisions of 8 · 5 players each · 6 overs · 2 up, 2 down every season`
        : comp && comp.divisions && comp.divisions[1].length === 6
        ? `18 city clubs in three divisions of 6 · the same squads as the Städtepokal · ${cfg.overs} overs · 2 up, 2 down every season`
        : `21 city clubs in three divisions of 7 · the same squads as the Städtepokal · ${cfg.overs} overs · 2 up, 2 down every season`)
      : comp && comp.format === 'v4'
        ? `24 city clubs · 5 players each · 7 overs, everyone bowls · 6 groups of 4, then Round of 16, quarterfinals, semifinals and final`
        : comp && comp.format === 'v2'
        ? `20 city clubs · 6 players each · ${cfg.overs} overs · 5 groups of 4, a second round of 2 groups, then semifinals`
        : `21 city clubs · 6 players each · ${cfg.overs} overs · 7 groups of 3, then Round of 16, quarterfinals, semifinals and final`;
  let status = kind === 'liga' && !comp ? '<span class="muted">Starts with the next season</span>' : '<span class="muted">No season played yet</span>';
  if (comp && comp.status === 'complete' && comp.kind === 'liga') status = `Season ${comp.season} champions: <b>${C.ligaDivs(comp).map(d => comp.summary.divChampions[d] ? esc(comp.summary.divChampions[d].champion) : '–').join('</b> · <b>')}</b>`;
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
// Colour of each competition: 1. Liga gold, 2. Liga silver, 3. Liga bronze, 4. Liga black, Städtepokal teal
function compPill(comp, f) {
  if (!comp || !f) return '';
  if (comp.kind === 'cup') return '<span class="lgp lgcup">Städtepokal</span>';
  if (comp.kind !== 'liga') return '';
  if (f.stage === 'PO') return '<span class="lgp lgpo">Play-off</span>';
  return f.div ? `<span class="lgp lg${f.div}">${f.div}. Liga</span>` : '';
}
// the next match: with 4 Ligas every round goes 4. Liga, 3. Liga, Städtepokal, 2. Liga, 1. Liga
function nextUp() {
  const x = C.nextClubFixture(state.db);
  if (x) return { comp: x.comp, f: x.f, ordered: true };
  const comp = nextUpComp();
  return comp ? { comp, f: C.pendingFixtures(comp)[0], ordered: false } : null;
}
const blockName = (comp, f) => comp.kind === 'cup' ? 'Städtepokal' : f.stage === 'PO' ? 'play-offs' : `${f.div}. Liga`;
function nextUpLeft(n) {
  if (!n.ordered) {
    const other = [C.leagueKind(state.db), 'cup'].map(k => C.activeComp(state.db, k)).filter(c => c && c !== n.comp && C.pendingFixtures(c).length)[0];
    const left = roundLeft(n.comp, n.f);
    return `${left} match${left === 1 ? '' : 'es'} left in this round${other ? `, then the ${esc(other.name)}` : ''}`;
  }
  // matches left in this block (same round, same Liga or the Städtepokal), then which block follows
  const s = C.playSlot(n.comp, n.f), same = (c, f) => { const t = C.playSlot(c, f); return t[0] === s[0] && t[1] === s[1]; };
  const comps = ['liga', 'cup'].map(k => C.activeComp(state.db, k)).filter(Boolean);
  const all = comps.flatMap(c => C.orderedPending(c).map(f => ({ c, f, t: C.playSlot(c, f) })));
  const left = all.filter(x => same(x.c, x.f)).length;
  const after = all.filter(x => !same(x.c, x.f)).sort((a, b) => a.t[0] - b.t[0] || a.t[1] - b.t[1])[0];
  return `${left} match${left === 1 ? '' : 'es'} left in the ${esc(blockName(n.comp, n.f))}${after ? `, then the ${esc(blockName(after.c, after.f))}` : ''}`;
}
function nextUpHTML() {
  const n = nextUp();
  if (!n) return '';
  const { comp, f } = n;
  return `<div class="panel nextup">
    <div class="next-info">
      <div class="cc-kicker">${compPill(comp, f)} Next up · ${esc(fixtureLabel(comp, f))}</div>
      <div class="next-teams">${chipTeam(comp.kind, f.home)}<span class="vs">vs</span>${chipTeam(comp.kind, f.away)}${derbyTag(f.home, f.away)}</div>
      ${h2hLine(comp.kind, f.home, f.away)}
      ${stakeLine(f.home, f.away)}
      <div class="muted" style="font-size:13px">${comp.overs} overs · ${esc(E.PITCHES[f.pitch].label)} pitch · ${nextUpLeft(n)}</div>
    </div>
    <div class="next-actions"><button class="primary" data-nu-play="${f.id}">Play</button><button class="secondary" data-nu-sim="${f.id}">Quick sim</button></div>
  </div>`;
}
function bindNextUp(el) {
  const n = nextUp();
  if (!n) return;
  const comp = n.comp;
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
  if (mv.up[3] && mv.up[3].length) moves.push(item('⬆️', 'Up to the 3. Liga', names(mv.up[3])));
  if (mv.down[3] && mv.down[3].length) moves.push(item('⬇️', 'Down to the 3. Liga', names(mv.down[3])));
  if (mv.down[4] && mv.down[4].length) moves.push(item('⬇️', 'Down to the 4. Liga', names(mv.down[4])));
  if (moves.length) slides.push({ kind: 'list', title: 'Promoted and relegated', items: moves });
  // the four competitions, champion last
  for (const k of ['l4', 'l3', 'l2', 'cup', 'l1'].filter(x => A.comp[x])) {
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
        : changeoverNext === 'to8' ? 'Wiesbaden, Jena and Braunschweig join: from next season there are 24 clubs of 5 players. The Städteliga has three divisions of 8, the Städtepokal 6 groups of 4 and then a Round of 16, both with 6 overs; the two openers do not bowl and the other three bowl in a fixed order. The draft sets the squads: each club keeps 2, the new clubs pick first, the rest are drafted. 6 players are left over as reserves.'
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
  for (const d of C.ligaDivs(liga)) {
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
    <div class="award-row">${Object.keys(A.divs).map(Number).map(d => card(`Best in the ${d}. Liga`, A.divs[d])).join('')}${card('Best in the Städtepokal', A.cupBest)}</div>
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
