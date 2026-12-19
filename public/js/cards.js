/* Cricket Dice UI (6/7): Cards: saved scorecards, player stats and player card, quick look, club ranking, club card.
   The js/*.js files are plain scripts loaded in order by index.html and share one scope:
   a name declared at the top of one file can be used in the files after it. */
'use strict';
// ======================= SCORECARD (saved match) =======================
function openMatchCard(id, opts) {
  const m = state.db.matches.find(x => x.id === id);
  if (!m) return;
  const back = opts && opts.back ? opts.back : null;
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
    ${m.comp === 'liga' || m.comp === 'cup' ? titleEventsHTML(m) + reportHTML(m) : ''}
    ${inns}
    ${(m.superOvers || []).length ? `<h3 style="margin:4px 0 8px">Super Over${m.superOvers.length > 2 ? 's' : ''}</h3>
      <div class="so-list">${m.superOvers.map(s => `<div class="so-row"><span class="so-tag">${s.n > 1 ? s.n + '. ' : ''}Super Over</span>${chipTeam(kind, s.team)} <b class="num">${s.runs}/${s.wkts}</b>
        <span class="muted">${s.batting.map(b => `${esc(pm[b.pid].name)} ${b.r}${b.out ? '' : '*'} (${b.b})`).join(', ')} · bowled by ${s.bowling.map(b => `${esc(pm[b.pid].name)} ${b.w}/${b.r}`).join(', ')}</span></div>`).join('')}</div>
      <p class="muted note" style="margin-bottom:14px">Super Over runs and wickets don't count in player stats.</p>` : ''}
    <button class="primary" id="btn-close-modal">${back ? '← Back' : 'Close'}</button>`;
  state.modalBack = back;
  modal.hidden = false;
  document.getElementById('btn-close-modal').onclick = () => { state.modalBack = null; if (back) back(); else modal.hidden = true; };
  bindPlayerLinks(modalCard, () => openMatchCard(id, opts));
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
// Season by season: one row per season the player played, newest first (batting, then bowling)
function seasonTablesHTML(db, pid, seasons) {
  const list = seasons.map(x => {
    const key = `${x.key}|${x.ids.join(',')}|${db.matches.length}`;
    if (!seasonAllCache.has(key)) seasonAllCache.set(key, C.computeStats(db, new Set(x.ids)));
    return { x, s: (seasonAllCache.get(key)[pid] || {}).all };
  }).filter(r => r.s && r.s.mat);
  if (!list.length) return { n: 0, html: '<p class="muted" style="font-size:13px;margin:4px 0">No matches yet.</p>' };
  // the club (or clubs, in the early days) the player played for that season
  const teamsIn = x => {
    const seen = new Map();
    for (const comp of db.competitions.filter(k => x.ids.includes(k.id))) {
      const t = C.squadsFor(db, comp).find(y => y.players.includes(pid));
      if (t && !seen.has(t.name)) seen.set(t.name, { color: t.color, short: t.short || t.name });
    }
    // the club's short name keeps the first column narrow (the full name shows on hover)
    return [...seen].map(([name, v]) => `<span class="ps-team" title="${esc(name)}"><span class="dot" style="background:${v.color}"></span>${esc(v.short)}</span>`).join(' ');
  };
  const lab = r => `<td class="ps-lbl" title="${esc(r.x.parts)}">${r.x.key === 'early' ? 'Early' : 'S' + r.x.key.slice(1)}${r.x.current ? ' <span class="muted">(now)</span>' : ''} ${teamsIn(r.x)}</td>`;
  const bat = list.map(r => { const f = C.fmtStats(r.s); return `<tr>${lab(r)}<td>${f.mat}</td><td>${f.inn}</td><td><b>${f.runs}</b></td><td>${f.balls}</td><td>${f.hsText}</td><td>${f.avg}</td><td>${f.sr}</td><td>${f.thirties}/${f.fifties}</td><td>${f.f4}</td><td>${f.s6}</td></tr>`; }).join('');
  const bowl = list.map(r => { const f = C.fmtStats(r.s); return `<tr>${lab(r)}<td>${f.overs}</td><td>${f.maidens}</td><td>${f.runsConceded}</td><td><b>${f.wkts}</b></td><td>${f.best}</td><td>${f.bowlAvg}</td><td>${f.econ}</td><td>${f.dots}</td></tr>`; }).join('');
  return { n: list.length, html: `<h4 class="ps-sub">Batting</h4>
    <div class="table-scroll"><table class="card ps-seasons"><thead><tr><th>Season</th><th>Mat</th><th>Inn</th><th>Runs</th><th>Balls</th><th>HS</th><th>Avg</th><th>SR</th><th>30/50</th><th>4s</th><th>6s</th></tr></thead><tbody>${bat}</tbody></table></div>
    <h4 class="ps-sub">Bowling</h4>
    <div class="table-scroll"><table class="card ps-seasons"><thead><tr><th>Season</th><th>Ov</th><th>M</th><th>R</th><th>W</th><th>Best</th><th>Avg</th><th>Econ</th><th>Dots</th></tr></thead><tbody>${bowl}</tbody></table></div>` };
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

// back (optional): reopens the card these links sit in, so the player card gets a Back button
function bindPlayerLinks(rootEl, back) {
  (rootEl || app).querySelectorAll('[data-player]').forEach(b => b.onclick = e => { e.stopPropagation(); openPlayer(b.dataset.player, back ? { back } : undefined); });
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
    const lpo = fx.find(x => x.stage === 'PO' && x.po && x.result);
    if (lpo) line += (line ? ' · ' : '') + (winnerOf(lpo) === id ? 'won the play-off' : 'lost the play-off');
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
  const h = { cup: 0, liga: { 1: 0, 2: 0, 3: 0, 4: 0 }, up: 0, down: 0, doubles: [] };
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
const LIGA_MEDAL = { 1: '🏆', 2: '🥈', 3: '🥉', 4: '🏅' };
function honoursHTML(h) {
  const chips = [];
  if (h.doubles.length) chips.push(`<span class="hon dbl">⭐ Double ×${h.doubles.length} <small>(${h.doubles.map(x => `S${x.season}, ${x.d}. Liga`).join('; ')})</small></span>`);
  if (h.liga[1]) chips.push(`<span class="hon lgc lg1">🏆 Städteliga champion ×${h.liga[1]}</span>`);
  if (h.cup) chips.push(`<span class="hon lgc lgcup">🏆 Städtepokal ×${h.cup}</span>`);
  for (const d of [2, 3, 4]) if (h.liga[d]) chips.push(`<span class="hon lgc lg${d}">${LIGA_MEDAL[d]} ${d}. Liga champion ×${h.liga[d]}</span>`);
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
    const ic = h.cls === 'champ' || h.cls === 'champ2' ? (LIGA_MEDAL[h.div] || '🏆') + ' ' : '';
    const mv = / · (promoted|relegated)$/.exec(h.table);
    const tbl = h.table.replace(/ · (promoted|relegated)$/, '');
    // the Liga in its colour (gold, silver, bronze, black), then the place
    const lg = /^(\d)\. Liga(.*)$/.exec(tbl);
    const tblHTML = lg ? `<span class="lgp lg${lg[1]}">${lg[1]}. Liga</span>${esc(lg[2])}` : esc(tbl);
    return `${tag(l)}${ic}${tblHTML}${h.line ? ` <span class="muted">· ${esc(h.line)}</span>` : ''}${mv ? (mv[1] === 'promoted' ? ' <span class="l5-up">⬆ promoted</span>' : ' <span class="l5-down">⬇ relegated</span>') : ''}${recOf(h)}${h.running ? ' <span class="l5-now">now</span>' : ''}`;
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
    return `${tag(c)}<span class="l5-cup">${stage}</span>${pos}${recOf(h)}${h.running ? ' <span class="l5-now">now</span>' : ''}`;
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
  state.modalBack = null;
  modal.hidden = false;
  const self = () => openTeam(kind, id);
  bindPlayerLinks(modalCard, self);
  modalCard.querySelectorAll('[data-match]').forEach(b => b.onclick = () => openMatchCard(b.dataset.match, { back: self }));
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
  const dt = h.liga[2] + h.liga[3] + h.liga[4];
  return big ? `🏆 ${big} title${big === 1 ? '' : 's'}` : dt ? `${dt} division title${dt === 1 ? '' : 's'}` : '';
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
  const rc = C.lastRatingChange(db, pid);
  const rateLine = rc ? `<div class="form-line muted">Rating change after Seasons ${Math.max(1, rc.season - 3)}–${rc.season}: BAT <b class="${rc.bat > 0 ? 'up' : rc.bat < 0 ? 'down' : ''}">${sgn(rc.bat)}</b> · BOWL <b class="${rc.bowl > 0 ? 'up' : rc.bowl < 0 ? 'down' : ''}">${sgn(rc.bowl)}</b></div>` : '';
  // Städteliga rows once the club era started; the old Länderliga only if the player has matches in it
  const showLiga = C.clubEra(state.db) && inSeason('liga');
  const hasOld = !C.clubEra(state.db) || (season && season.key === 'early');       // in the club era the old Länderliga isn't shown on the player card
  const oldLbl = C.clubEra(state.db) ? 'Länderliga (old)' : 'Länderliga';
  const totrN = C.clubEra(db) ? (C.totrCounts(db)[pid] || 0) : 0;
  // the sections are accordions; Batting and Bowling start open
  if (!state.tmOpen) state.tmOpen = new Set(['honours']);
  if (!state.pcOpened) { state.pcOpened = true; state.tmOpen.add('pc-bat'); state.tmOpen.add('pc-bowl'); }
  modalCard.innerHTML = `<div class="cc-kicker">${roleName} · ${p.type === 'pace' ? 'Pace' : 'Spin'} · BAT ${p.bat} · BOWL ${p.bowl}</div>
    <div class="name-row"><h2 style="margin:4px 0">${esc(p.name)}${formIcon(fm)}</h2>${p.edited ? '' : '<button class="link-btn" id="btn-rename">✏️ Edit (once)</button>'}</div>
    ${formLine}
    ${rateLine}
    ${playerTitlesHTML(pid)}
    ${(() => { const aw = C.playerAwards(db)[pid]; return aw && aw.length ? `<div class="badges">${aw.slice().reverse().map(a => `<span class="badge" title="${esc(a.label)} · Season ${a.season}">${a.icon} ${esc(a.label)} · S${a.season}</span>`).join('')}</div>` : ''; })()}
    ${p.edited ? '' : `<form id="rename-form" class="rename-form" hidden>
      <p class="muted" style="font-size:13px;margin:0">Each player can be edited only once${state.store === 'cloud' && state.profile ? ` (only in ${esc(state.profile.name)}'s game)` : ''}. After saving, the Edit button is gone for this player.</p>
      <label for="rename-in" class="muted" style="font-size:13px">Name</label>
      <input id="rename-in" maxlength="30" value="${esc(p.name)}" autocomplete="off">
      <div class="rate-row"><label class="muted" style="font-size:13px">Batting (1–99)<input id="edit-bat" type="number" inputmode="numeric" min="1" max="99" value="${p.bat}"></label>
        <label class="muted" style="font-size:13px">Bowling (1–99)<input id="edit-bowl" type="number" inputmode="numeric" min="1" max="99" value="${p.bowl}"></label></div>
      <div class="rename-row"><button class="primary" type="submit" id="edit-save">Save</button><button class="secondary" type="button" id="rename-cancel">Cancel</button></div>
      <p class="form-msg" id="rename-msg"></p>
    </form>`}
    <p class="muted" style="margin:0 0 12px;font-size:14px">${C.clubEra(state.db) ? `Club: <b>${esc(tname('cup', p.city))}</b>${hasOld ? ` · Länderliga (old): ${p.state ? esc(tname('league', p.state)) : '–'}` : ''}` : `Städtepokal: ${esc(tname('cup', p.city))} · Länderliga: ${p.state ? esc(tname('league', p.state)) : 'not in a state squad'}`}<br>
      Player of the match: <b>${(db.stats[pid] || st0).all ? (db.stats[pid] || st0).all.motm : 0}</b> · Player of the series: <b>${(db.stats[pid] || st0).all ? (db.stats[pid] || st0).all.pos : 0}</b>${seriesTitles(pid)}${C.clubEra(db) ? ` · Team of the Round: <b>${totrN}</b>` : ''}</p>
    ${teamHistoryHTML(pid)}
    <div class="ps-season"><select id="ps-season" aria-label="Season"><option value="all">All seasons</option>${seasons.map(x => `<option value="${x.key}" ${season && x.key === season.key ? 'selected' : ''}>${esc(x.label)}${x.current ? ' (now)' : ''}</option>`).join('')}</select>
      ${season ? `<span class="muted">${esc(season.parts)}</span>` : ''}</div>
    ${acc('pc-bat', 'Batting', `${st.all.runs} runs · avg ${C.fmtStats(st.all).avg}`, `<div class="table-scroll"><table class="card"><thead><tr><th></th><th>Mat</th><th>Inn</th><th>Runs</th><th>Balls</th><th>HS</th><th>Avg</th><th>SR</th><th>4s</th><th>6s</th><th>30/50</th></tr></thead><tbody>
      ${row(season ? season.label : 'Career', st.all, 'all')}${showLiga ? row('Städteliga', st.liga, 'liga') : ''}${inSeason('cup') ? row('Städtepokal', st.cup, 'cup') : ''}${hasOld && inSeason('league') ? row(oldLbl, st.league, 'league') : ''}</tbody></table></div>`)}
    ${acc('pc-bowl', 'Bowling', `${st.all.wkts} wkt${st.all.wkts === 1 ? '' : 's'} · econ ${C.fmtStats(st.all).econ}`, `<div class="table-scroll"><table class="card"><thead><tr><th></th><th>Ov</th><th>M</th><th>R</th><th>W</th><th>Best</th><th>Avg</th><th>Econ</th><th>Dots</th></tr></thead><tbody>
      ${brow(season ? season.label : 'Career', st.all, 'all')}${showLiga ? brow('Städteliga', st.liga, 'liga') : ''}${inSeason('cup') ? brow('Städtepokal', st.cup, 'cup') : ''}${hasOld && inSeason('league') ? brow(oldLbl, st.league, 'league') : ''}</tbody></table></div>`)}
    ${season ? '' : (() => { const sb = seasonTablesHTML(db, pid, seasons); return acc('pc-seasons', 'Season by season', sb.n ? `${sb.n} season${sb.n === 1 ? '' : 's'}` : '', sb.html); })()}
    ${acc('pc-recent', 'Recent matches', played.length ? `${played.length} match${played.length === 1 ? '' : 'es'}` : '', `<div class="ps-recents">${showLiga ? recentHTML('liga', 'Städteliga') : ''}${inSeason('cup') ? recentHTML('cup', 'Städtepokal') : ''}${hasOld && inSeason('league') ? recentHTML('league', oldLbl) : ''}</div>`)}
    <div style="margin-top:14px"><button class="primary" id="btn-close-modal">${state.modalBack ? '← Back' : 'Close'}</button></div>`;
  modal.hidden = false;
  modalCard.querySelectorAll('details[data-acc]').forEach(d => d.ontoggle = () => { if (d.open) state.tmOpen.add(d.dataset.acc); else state.tmOpen.delete(d.dataset.acc); });
  document.getElementById('btn-close-modal').onclick = () => { if (state.modalBack) { const back = state.modalBack; state.modalBack = null; back(); } else modal.hidden = true; };
  const back = state.modalBack;
  modalCard.querySelectorAll('[data-match]').forEach(b => b.onclick = () => { state.modalBack = null; openMatchCard(b.dataset.match, { back: () => openPlayer(pid, { ...(opts || {}), back }) }); });
  document.getElementById('ps-season').onchange = e => openPlayer(pid, { back, season: e.target.value });
  const form = document.getElementById('rename-form');
  if (form) {
    let armed = false;
    document.getElementById('btn-rename').onclick = () => { form.hidden = false; const i = document.getElementById('rename-in'); i.focus(); i.select(); };
    document.getElementById('rename-cancel').onclick = () => { form.hidden = true; armed = false; document.getElementById('edit-save').textContent = 'Save'; document.getElementById('rename-msg').textContent = ''; };
    form.oninput = () => { armed = false; document.getElementById('edit-save').textContent = 'Save'; document.getElementById('rename-msg').textContent = ''; };
    form.onsubmit = async e => {
      e.preventDefault();
      const name = document.getElementById('rename-in').value.trim().replace(/\s+/g, ' ');
      const bat = Number(document.getElementById('edit-bat').value), bowl = Number(document.getElementById('edit-bowl').value);
      const msg = document.getElementById('rename-msg');
      if (!name) { msg.textContent = 'Enter a name.'; return; }
      if (![bat, bowl].every(v => Number.isInteger(v) && v >= 1 && v <= 99)) { msg.textContent = 'Ratings must be whole numbers from 1 to 99.'; return; }
      if (name === p.name && bat === p.bat && bowl === p.bowl) { form.hidden = true; return; }
      if (state.db.players.some(x => x.id !== pid && x.name.toLowerCase() === name.toLowerCase())) { msg.textContent = 'Another player already has that name.'; return; }
      // the only edit this player gets: a second press of Save confirms it
      if (!armed) { armed = true; document.getElementById('edit-save').textContent = 'Yes, save'; msg.textContent = 'This is the only edit for this player. Press "Yes, save" to confirm.'; return; }
      msg.textContent = 'Saving…';
      if (await editPlayerHere(pid, name, bat, bowl)) openPlayer(pid);
      else msg.textContent = state.saveMsg;
    };
  }
}

// One edit per player (name, batting and bowling rating), only in the open profile; the normal save sends it
async function editPlayerHere(pid, name, bat, bowl) {
  const p = state.db.players.find(x => x.id === pid);
  const old = { name: p.name, bat: p.bat, bowl: p.bowl };
  const changed = name !== p.name ? C.renamePlayer(state.db, pid, name) : [];
  const resend = changed.filter(id => state.savedIds.has(id));
  for (const id of resend) state.savedIds.delete(id);          // re-upload scorecards whose text changed
  p.bat = bat; p.bowl = bowl; p.edited = true;
  if (!(await save())) {
    if (name !== old.name) C.renamePlayer(state.db, pid, old.name);
    p.bat = old.bat; p.bowl = old.bowl; delete p.edited;
    for (const id of resend) state.savedIds.add(id);
    return false;
  }
  if (state.match) for (const t of state.match.teams) for (const pl of t.players) if (pl.pid === pid) pl.name = name;
  const parts = [];
  if (name !== old.name) parts.push(`${old.name} is now ${name}`);
  if (bat !== old.bat || bowl !== old.bowl) parts.push(`BAT ${old.bat} → ${bat} · BOWL ${old.bowl} → ${bowl}`);
  showToast(parts.join(' · '));
  render();
  return true;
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
