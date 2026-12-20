/* Cricket Dice UI (7/7): History page, keyboard shortcuts, and start-up.
   The js/*.js files are plain scripts loaded in order by index.html and share one scope:
   a name declared at the top of one file can be used in the files after it. */
'use strict';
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
        <div><div class="cc-kicker">🥇 2. / 3.${A.comp.l4 ? ' / 4.' : ''} Liga</div>${ch('l2')} ${ch('l3')}${A.comp.l4 ? ' ' + ch('l4') : ''}</div>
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
        <div class="hist-champ"><span class="trophy-s">🏆</span><div><b>${esc(S.champion)}</b> champions<div class="muted" style="font-size:13px">Runners-up: ${esc(S.runnerUp)}</div>${S.div2Champion ? `<div class="muted" style="font-size:13px">2. Liga champions: ${esc(S.div2Champion)}</div>` : ''}${S.divChampions ? [2, 3, 4].filter(d => S.divChampions[d]).map(d => `<div class="muted" style="font-size:13px">${d}. Liga champions: ${esc(S.divChampions[d].champion)}</div>`).join('') : ''}${S.promoted ? `<div class="muted" style="font-size:13px">⬆ ${S.promoted.map(esc).join(', ')} · ⬇ ${S.relegated.map(esc).join(', ')}</div>` : ''}</div></div>
        ${S.playerOfSeries ? `<div class="hist-champ pos"><span class="trophy-s">👑</span><div><div class="cc-kicker">Player of the series</div><b><button class="plink" data-player="${S.playerOfSeries.pid}">${esc(S.playerOfSeries.name)}</button></b><div class="muted" style="font-size:13px">${S.playerOfSeries.runs} runs · ${S.playerOfSeries.wkts} wkt${S.playerOfSeries.wkts === 1 ? '' : 's'} · ${S.playerOfSeries.mat} matches</div></div></div>` : ''}
      </div>
      <div class="hist-grid">
        ${ko(S.final)}${S.semifinals.map(ko).join('')}${S.div2Final ? ko(S.div2Final) : ''}${S.divChampions ? [2, 3, 4].filter(d => S.divChampions[d]).map(d => ko(S.divChampions[d].final)).join('') : ''}${S.relegationPlayoff ? ko(S.relegationPlayoff) : ''}${S.ligaPlayoffs ? S.ligaPlayoffs.map(ko).join('') : ''}${S.promotionPlayoff ? ko(S.promotionPlayoff) : ''}
        <div class="hk"><div class="cc-kicker">Top run scorers</div>${lst(S.topRuns, 'runs')}</div>
        <div class="hk"><div class="cc-kicker">Top wicket takers</div>${lst(S.topWkts, 'wkts')}</div>
      </div>
    </div>${c.kind === 'liga' && c.clubSeason ? (() => { const A = clubSeasonAwards(c.clubSeason); return A ? `<div class="panel hist"><div class="cc-kicker">Season awards · Städteliga S${A.liga.season} + Städtepokal S${A.cup.season}</div>${clubSeasonAwardsHTML(A)}</div>` : ''; })() : ''}`;
  };
  app.innerHTML = `<section>
    <div class="setup-hero"><h1>History</h1><p>Every season of both competitions, with finals, semifinals and leading players.${state.store === 'cloud' ? ' Stored in your MongoDB database.' : state.store === 'server' ? ' Stored in data/history.json.' : ''}</p>
      <div class="btn-row" style="justify-content:flex-start;margin-top:12px">
        ${state.store !== 'local' ? '<button class="secondary" id="btn-download">Download history.json</button><button class="secondary" id="btn-restore-file">Put back matches from a history.json</button>' : ''}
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
  const rf = document.getElementById('btn-restore-file'); if (rf) rf.onclick = restoreFromFile;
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
