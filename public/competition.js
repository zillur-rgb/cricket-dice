/* Cricket Dice — competitions, squads, history and career stats.
 * Pure logic (no DOM). Works in the browser (window.CricketComp) and Node.
 */
(function (root) {
  'use strict';
  const E = root.CricketEngine || (typeof require !== 'undefined' ? require('./engine.js') : null);

  // ---------------- Player names (120) ----------------
  const GIVEN_NAMES = [
    'Alexa Bliss', 'Aliyah', 'Asuka', 'Raquel', 'Iyo Sky', 'Dakota Kai', 'Doudrop', 'Nikki ASH', 'Natalya', 'Sonya Devil',
    'Liv Morgan', 'Bianca Belair', 'Rhea Ripley', 'Becky Lynch', 'Lana', 'Bayley', 'Sasha Banks', 'Charlotte', 'Lyra Valkyria', 'Ronda Rousey',
    'Naomi', 'Carmella', 'Sonakshi Sinha', 'Deepika Padukone', 'Sonam Kapoor', 'Alia Bhatt', 'Bhumi Pednekar', 'Sara Ali Khan', 'Hina Khan', 'Urvashi Rautela',
    'Kangana Ranaut', 'Esha Gupta', 'Janhvi Kapoor', 'Sakshi Malik', 'Huma Qureshi', 'Ananya Pandey', 'Disha Patani', 'Neha Sharma', 'Tamanna Bhatia', 'Amyra Dastur',
    'Shraddha Das', 'Shraddha Kapoor', 'Zarine Khan', 'Sonalli Seygal', 'Anushka Sharma', 'Kriti Shannon', 'Nushrat Barucha', 'Jacqueline Fernandez', 'Nargis Fakhri', 'Tapsee Pannu',
    'Alba Fyre', 'Xia Li', 'Lacey Evans', 'Shayna Baszler', 'Shotzi', 'Nikkita Lyons', 'Toni Storm', 'Jamie Heyter', 'Saray', 'Mandy Rose',
    'Gigi Dollin', 'Katana Chance', 'Mouni Roy', 'Nusrat Faria', 'Pori Moni', 'Sabila Nur', 'Xefer', 'Nazifa Tushi',
  ];
  const WRESTLERS = [
    // WWE & NXT
    'Roman Reigns', 'Cody Rhodes', 'Seth Rollins', 'CM Punk', 'Gunther', 'Drew McIntyre', 'Jey Uso', 'Jimmy Uso', 'Solo Sikoa', 'Jacob Fatu',
    'Bron Breakker', 'Wren Sinclair', 'LA Knight', 'Sami Zayn', 'Randy Orton', 'Dominik Mysterio', 'Rey Mysterio', 'Finn Balor', 'Damian Priest', 'Logan Paul',
    'Carmelo Hayes', 'Tiffany Stratton', 'Sheamus', 'Rusev', 'Oba Femi', 'Jade Cargill', 'Ethan Page', 'Joe Hendry', 'Ricky Saints', 'Tavion Heights',
    'Myles Borne', 'Christian Cage',
    // AEW
    'Kenny Omega', 'Will Ospreay', 'MJF', 'Kendal Gray', 'Hangman Adam Page', 'Swerve Strickland', 'Darby Allin', 'Orange Cassidy', 'Kazuchika Okada', 'Konosuke Takeshita',
    'Kyle Fletcher', 'Ricochet', 'Claudio Castagnoli', 'Samoa Joe', 'Adam Cole', 'Jay White', 'Mark Briscoe', 'Brody King', 'Mike Bailey', 'Kevin Knight',
  ];

  // ---------------- Places ----------------
  const STATES = [
    { id: 'bw', name: 'Baden-Württemberg', short: 'BW' },
    { id: 'by', name: 'Bayern', short: 'BAY' },
    { id: 'be', name: 'Berlin', short: 'BER' },
    { id: 'bb', name: 'Brandenburg', short: 'BRB' },
    { id: 'hb', name: 'Bremen', short: 'BRE' },
    { id: 'hh', name: 'Hamburg', short: 'HAM' },
    { id: 'he', name: 'Hessen', short: 'HES' },
    { id: 'mv', name: 'Mecklenburg-Vorpommern', short: 'MV' },
    { id: 'ni', name: 'Niedersachsen', short: 'NDS' },
    { id: 'nw', name: 'Nordrhein-Westfalen', short: 'NRW' },
    { id: 'rp', name: 'Rheinland-Pfalz', short: 'RLP' },
    { id: 'sl', name: 'Saarland', short: 'SAA' },
    { id: 'sn', name: 'Sachsen', short: 'SAC' },
    { id: 'st', name: 'Sachsen-Anhalt', short: 'SAN' },
    { id: 'sh', name: 'Schleswig-Holstein', short: 'SH' },
    { id: 'th', name: 'Thüringen', short: 'THÜ' },
  ];
  const CITIES = [
    { id: 'stuttgart', name: 'Stuttgart', short: 'STR', state: 'bw' },
    { id: 'mannheim', name: 'Mannheim', short: 'MAN', state: 'bw' },
    { id: 'karlsruhe', name: 'Karlsruhe', short: 'KAR', state: 'bw' },
    { id: 'muenchen', name: 'München', short: 'MUC', state: 'by' },
    { id: 'nuernberg', name: 'Nürnberg', short: 'NUE', state: 'by' },
    { id: 'augsburg', name: 'Augsburg', short: 'AUG', state: 'by' },
    { id: 'berlin', name: 'Berlin', short: 'BER', state: 'be' },
    { id: 'potsdam', name: 'Potsdam', short: 'POT', state: 'bb' },
    { id: 'bremen', name: 'Bremen', short: 'BRE', state: 'hb' },
    { id: 'hamburg', name: 'Hamburg', short: 'HAM', state: 'hh' },
    { id: 'frankfurt', name: 'Frankfurt', short: 'FRA', state: 'he' },
    { id: 'rostock', name: 'Rostock', short: 'ROS', state: 'mv' },
    { id: 'hannover', name: 'Hannover', short: 'HAN', state: 'ni' },
    { id: 'koeln', name: 'Köln', short: 'KÖL', state: 'nw' },
    { id: 'duesseldorf', name: 'Düsseldorf', short: 'DÜS', state: 'nw' },
    { id: 'dortmund', name: 'Dortmund', short: 'DOR', state: 'nw' },
    { id: 'essen', name: 'Essen', short: 'ESS', state: 'nw' },
    { id: 'bonn', name: 'Bonn', short: 'BON', state: 'nw' },
    { id: 'mainz', name: 'Mainz', short: 'MAI', state: 'rp' },
    { id: 'saarbruecken', name: 'Saarbrücken', short: 'SAA', state: 'sl' },
    { id: 'leipzig', name: 'Leipzig', short: 'LEI', state: 'sn' },
    { id: 'magdeburg', name: 'Magdeburg', short: 'MAG', state: 'st' },
    { id: 'kiel', name: 'Kiel', short: 'KIE', state: 'sh' },
    { id: 'erfurt', name: 'Erfurt', short: 'ERF', state: 'th' },
  ];

  // Länderliga (16 states) is the old league: its seasons stay in the history, no new ones start.
  // Städteliga + Städtepokal are played by the same city clubs (one squad of 6 for both).
  const COMPS = {
    league: { name: 'Länderliga', overs: 5, maxOversPerBowler: 1, squad: 7, kind: 'league', format: 'div', legacy: true },
    liga: { name: 'Städteliga', overs: 5, maxOversPerBowler: 2, squad: 6, kind: 'liga', format: 'd3', teams: 'cup', divs: 3, divSize: 6 },
    cup: { name: 'Städtepokal', overs: 6, maxOversPerBowler: 1, maxBallsPerBatter: 12, squad: 6, kind: 'cup', format: 'v2' },
  };
  const LIGA_CLUBS = 18;   // before Dresden joined: the other 2 clubs played only the Städtepokal
  // cupVersion 3: Dresden joins as the 21st club. From the next season every club plays both
  // competitions: Städteliga 3 divisions of 7, Städtepokal 7 groups of 3 → Round of 16.
  const NEW_CLUB = { id: 'dresden', name: 'Dresden', short: 'DRE', state: 'sn', color: 'hsl(46 85% 52%)' };
  const NEW_PLAYERS = [
    { name: 'Jordynne Grace', role: 'bat', bat: 80, bowl: 45, type: 'pace' },
    { name: 'Austin Theorie', role: 'bat', bat: 77, bowl: 43, type: 'spin' },
    { name: 'El Grande Americano', role: 'ar', bat: 69, bowl: 66, type: 'pace' },
    { name: 'Johnny Gargano', role: 'ar', bat: 65, bowl: 67, type: 'spin' },
    { name: 'Tatum Paxley', role: 'bowl', bat: 33, bowl: 79, type: 'spin' },
    { name: 'Ivy Nile', role: 'bowl', bat: 30, bowl: 82, type: 'pace' },
  ];
  // From club season 5: 24 clubs of 5 players. Three new clubs join at the draft after Season 4.
  // Städteliga 3 divisions of 8, Städtepokal 6 groups of 4 → Round of 16 (12 + 4 best thirds).
  // First played with 8 overs (v4): all 5 bowl, the two openers 1 over each, the other three 2 overs each
  // (their 2nd over 35 rating points weaker), a Städtepokal batter retires after 16 balls. Replaced by v5 below.
  const V4_SEASON = 5;
  const V4_CLUBS = [
    { id: 'wiesbaden', name: 'Wiesbaden', short: 'WIE', state: 'he', color: 'hsl(205 70% 55%)' },
    { id: 'jena', name: 'Jena', short: 'JEN', state: 'th', color: 'hsl(330 60% 58%)' },
    { id: 'braunschweig', name: 'Braunschweig', short: 'BRA', state: 'ni', color: 'hsl(150 55% 45%)' },
  ];
  const WF = 0.72;     // tuned so about 3% of innings end all out, as with 6 batters before
  const V4 = { overs: 8, maxOversPerBowler: 2, squad: 5, maxBallsPerBatter: 16, secondOverPenalty: 35, divSize: 8, wicketFactor: WF };
  const expanded = db => teamsOf(db, 'cup').length >= 21;
  const big24 = db => teamsOf(db, 'cup').length >= 24;
  const v4Comp = c => !!(c && c.rules === 'v4');
  // From the restart of Season 5 (v5): 6 overs in both. The two openers don't bowl; the other three bowl in a
  // fixed order by bowling rating: overs 1-6 go to 3rd, best, 2nd, best, 2nd, best (1 + 3 + 2 overs).
  // A bowler's 2nd over is 35 rating points weaker, the 3rd is fresh again. The Städtepokal scores more than the
  // Städteliga (an innings about 65 against 55); a Städtepokal batter retires not out after 14 balls.
  // From the re-drafted club season 5: 7 overs and everyone bowls. The two best bowlers among the three non-openers
  // bowl 2 overs each, the other three (incl. both openers) 1 each, in the order main 1, 5th, main 2, 4th, 3rd, main 1, main 2.
  // Bowling second with an asking rate under 8 before the 4th over: main 1, 5th, main 2, main 1, main 2, 3rd, 4th. A main bowler's 2nd
  // over costs 15 bowling; the other three bowl at -15 when their bowling rating is above 50 (50 or less: as it is).
  const V5 = {
    overs: 7, maxOversPerBowler: 2, secondOverPenalty: 15, tiredOnce: true, pattern: [0, 4, 1, 3, 2, 0, 1], patternLow: [0, 4, 1, 0, 1, 2, 3], lowRate: 8,
    partTime: { over: 50, cut: 15 },
    // tuned by simulation to the same rate per over as the 6-over seasons: Städtepokal innings about 76,
    // Städteliga about 64, both about 1.5 wickets an innings
    cup: { maxBallsPerBatter: 15, scoring: 0.92, wicketFactor: 0.7 },
    liga: { maxBallsPerBatter: null, scoring: 0.72, wicketFactor: 0.76 },
  };
  const v5Comp = c => !!(c && c.rules === 'v5');
  // the fixed bowling order of one side: the bowlers ranked by bowling rating (best first) laid on the pattern
  function v5BowlOrder(team, pattern = V5.pattern) {
    const ranked = v5Ranked(team);
    if (!ranked.length) return null;
    return pattern.map(k => ranked[Math.min(k, ranked.length - 1)]);
  }
  // the 5 bowlers in pattern order: the two main bowlers (2 overs each) are the best two of the three non-openers;
  // then the other three by bowling rating (the third non-opener and both openers, 1 over each)
  const v5Ranked = team => {
    const byBowl = list => list.sort((a, b) => b.p.bowl - a.p.bowl || a.i - b.i).map(x => x.i);
    const all = team.players.map((p, i) => ({ p, i })).filter(x => !x.p.noBowl);
    const rest = byBowl(all.filter(x => !x.p.opener));
    const main = rest.slice(0, 2);
    return main.concat(byBowl(all.filter(x => !main.includes(x.i))));
  };
  // Club season 5 starts again from the draft (15 Dec 2026): both competitions of club season 5 are deleted, the
  // squads go back to how Season 4 ended, and the draft runs again with nobody kept and the club ranking deciding
  // the order (rank 1 first, snake). db.clubs.redo5 marks it done, so it can't repeat.
  function redoDraft5(db) {
    if (!db.clubs || db.clubs.redo5 || db.clubs.seasons !== 5) return null;
    const s5 = db.competitions.filter(c => c.clubSeason === 5);
    const cup4 = db.competitions.find(c => c.kind === 'cup' && c.clubSeason === 4);
    if (!s5.length || !cup4 || s5.some(c => c.status === 'complete')) return null;
    const removed = [], comps = [];
    for (const c of s5) { const r = cancelSeason(db, c.id); if (r) { removed.push(...r.removed); comps.push(c.id); } }
    const old = squadsFor(db, cup4);
    for (const t of teamsOf(db, 'cup')) { const o = old.find(x => x.id === t.id); t.players = o ? o.players.slice() : []; }
    for (const p of db.players) { const t = teamsOf(db, 'cup').find(x => x.players.includes(p.id)); p.city = t ? t.id : null; }
    db.clubs.seasons = 4;
    db.clubs.redo5 = true;
    return { comps, removed };
  }
  // The Städtepokal began one season before the Städteliga, so club season n was Städteliga Sn + Städtepokal S(n+1).
  // From 15 Dec 2026 the Städtepokal counts from 0 (its first season is Season 0), so both share one number.
  // Each renumbered season carries season0, so it is never shifted twice; scorecards always take their season's number.
  function renumberCup(db) {
    const cups = db.competitions.filter(c => c.kind === 'cup');
    const offset = cups.some(c => c.clubSeason && db.competitions.some(l => l.kind === 'liga' && l.clubSeason === c.clubSeason && l.season === c.season - 1));
    let changed = false;
    if (offset || cups.some(c => c.season0)) for (const c of cups) {
      if (c.season0) continue;
      c.season -= 1; c.season0 = true; changed = true;
      if (c.transfers && c.transfers.fromSeason != null) c.transfers.fromSeason -= 1;
      if (c.transfers && c.transfers.toSeason != null) c.transfers.toSeason -= 1;
    }
    const sOf = {}; for (const c of db.competitions) sOf[c.id] = c.season;
    for (const m of db.matches) if (m.compId && sOf[m.compId] != null && m.season !== sOf[m.compId]) m.season = sOf[m.compId];
    return changed;
  }
  const squadSizeOf = db => (big24(db) ? V4.squad : COMPS.cup.squad);
  // the three new clubs join once Season 4 (or a later one) is over, before the draft
  function expandTo24(db) {
    if (big24(db) || !db.clubs || (db.clubs.seasons || 0) < V4_SEASON - 1) return false;
    const comps = clubSeasonComps(db, db.clubs.seasons);
    if (!comps.length || comps.some(c => c.status !== 'complete')) return false;
    for (const c of V4_CLUBS) if (!db.teams.cup.some(t => t.id === c.id)) db.teams.cup.push({ ...c, players: [], since: new Date().toISOString() });
    db.cupVersion = 4;
    return true;
  }
  const ligaDivSize = db => (big24(db) ? V4.divSize : expanded(db) ? 7 : COMPS.liga.divSize);
  const newCup = c => c && c.kind === 'cup' && (c.format === 'v2' || c.format === 'v3' || c.format === 'v4');   // 20/21-club Städtepokal (not the old 24 cities)
  const STAGE_LABEL = { league: 'League', group: 'Group stage', R2: 'Second round', R16: 'Round of 16', QF: 'Quarterfinal', SF: 'Semifinal', F: 'Final',
    SF2: '2. Liga semifinal', F2: '2. Liga final', PO: 'Play-off', playoffs: 'Playoffs' };
  // Städtepokal v2: 20 cities × 6 players. These four left the competition; their players moved.
  const RETIRED_CITIES = ['bonn', 'essen', 'augsburg', 'karlsruhe'];

  function color(i, n) { return `hsl(${Math.round((i * 360) / n + 15) % 360} 62% 58%)`; }

  // ---------------- Seeded helpers ----------------
  function rng(seed) { return E.mulberry32(seed); }
  function shuffle(arr, r) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const between = (r, a, b) => Math.round(a + r() * (b - a));

  // ---------------- Build the world ----------------
  function buildWorld(seed) {
    seed = seed || 20261111;
    const r = rng(seed);
    const names = [...new Set([...GIVEN_NAMES, ...WRESTLERS])];
    if (names.length !== 120) throw new Error('Need 120 unique names, have ' + names.length);
    const pool = shuffle(names, r);

    // 24 cities × 5 players, each city: 2 batters, 1 all-rounder, 2 bowlers
    const players = [];
    CITIES.forEach((c, ci) => {
      const roles = shuffle(['bat', 'bat', 'ar', 'bowl', 'bowl'], r);
      roles.forEach((role, k) => {
        const name = pool[ci * 5 + k];
        let bat, bowl;
        if (role === 'bat') { bat = between(r, 70, 90); bowl = between(r, 38, 58); }
        else if (role === 'ar') { bat = between(r, 60, 76); bowl = between(r, 60, 76); }
        else { bat = between(r, 22, 46); bowl = between(r, 70, 90); }
        players.push({
          id: 'p' + String(players.length + 1).padStart(3, '0'), name, role, bat, bowl,
          type: r() < 0.55 ? 'pace' : 'spin', city: c.id, state: null,
        });
      });
    });

    // State squads of 7: home players first (spread across strength), shortfall filled by draft
    const ovr = p => p.bat + p.bowl;
    const leftovers = [];
    const squads = {};
    for (const s of STATES) {
      const home = players.filter(p => CITIES.find(c => c.id === p.city).state === s.id).sort((a, b) => ovr(b) - ovr(a));
      if (home.length <= 7) { squads[s.id] = home; continue; }
      // pick 7 evenly spread through the strength list so big states aren't stacked
      const pick = [];
      for (let k = 0; k < 7; k++) pick.push(home[Math.round(k * (home.length - 1) / 6)]);
      squads[s.id] = pick;
      leftovers.push(...home.filter(p => !pick.includes(p)));
    }
    leftovers.sort((a, b) => ovr(b) - ovr(a));
    // snake draft: weakest short squad picks first
    let short = STATES.filter(s => squads[s.id].length < 7);
    let dir = 1;
    while (short.length) {
      short.sort((a, b) => squads[a.id].reduce((t, p) => t + ovr(p), 0) - squads[b.id].reduce((t, p) => t + ovr(p), 0));
      if (dir < 0) short.reverse();
      for (const s of short) {
        // prefer the role the squad lacks
        const need = squads[s.id].filter(p => p.role === 'bowl').length < 2 ? 'bowl' : squads[s.id].filter(p => p.role === 'bat').length < 3 ? 'bat' : null;
        let idx = need ? leftovers.findIndex(p => p.role === need) : 0;
        if (idx < 0) idx = 0;
        squads[s.id].push(leftovers.splice(idx, 1)[0]);
      }
      dir = -dir;
      short = STATES.filter(s => squads[s.id].length < 7);
    }
    for (const s of STATES) for (const p of squads[s.id]) p.state = s.id;

    const leagueTeams = STATES.map((s, i) => ({ id: s.id, name: s.name, short: s.short, color: color(i, 16), players: squads[s.id].map(p => p.id) }));
    const cupTeams = CITIES.map((c, i) => ({ id: c.id, name: c.name, short: c.short, color: color(i * 7, 24), state: c.state, players: players.filter(p => p.city === c.id).map(p => p.id) }));
    return { seed, players, teams: { league: leagueTeams, cup: cupTeams } };
  }

  function newDB() {
    const world = buildWorld();
    const now = new Date().toISOString();
    const db = { app: 'Cricket Dice', version: 1, rev: 0, createdAt: now, updatedAt: now, players: world.players, teams: world.teams, competitions: [], matches: [], stats: {} };
    migrate(db);
    return db;
  }

  // Bring an older history up to date. Returns true if anything changed (so it should be saved).
  //   cupVersion 2: Städtepokal goes from 24 cities × 5 players to 20 cities × 6 players.
  //   Players, ratings and Länderliga squads stay exactly the same.
  function migrate(db) {
    let changed = false;
    if ((db.cupVersion || 1) < 2) { migrateV2(db); changed = true; }
    if (db.cupVersion < 3) { addNewClub(db); db.cupVersion = 3; changed = true; }
    // A Städtepokal started on its own (not together with the Städteliga) belongs to the running
    // club season, otherwise that season's ceremony and story can't find it.
    const n = db.clubs && db.clubs.seasons;
    // club ranking: every club goes back to 1000 at the start of each season after this one
    if (n && db.clubs.rankResetFrom == null) { db.clubs.rankResetFrom = n + 1; changed = true; }
    if (n && !db.competitions.some(c => c.kind === 'cup' && c.clubSeason === n)) {
      const cup = lastComp(db, 'cup');
      if (cup && cup.clubSeason == null && db.competitions.some(c => c.kind === 'liga' && c.clubSeason === n)) { cup.clubSeason = n; changed = true; }
    }
    return changed;
  }
  // Dresden + its 6 players. They play from the next season (running seasons keep their squads).
  function addNewClub(db) {
    if (db.teams.cup.some(t => t.id === NEW_CLUB.id)) return;
    let next = Math.max(...db.players.map(p => Number(p.id.slice(1)) || 0)) + 1;
    const ids = [];
    for (const np of NEW_PLAYERS) {
      const id = 'p' + String(next++).padStart(3, '0');
      db.players.push({ id, name: np.name, role: np.role, bat: np.bat, bowl: np.bowl, type: np.type, city: NEW_CLUB.id, state: null });
      ids.push(id);
    }
    db.teams.cup.push({ id: NEW_CLUB.id, name: NEW_CLUB.name, short: NEW_CLUB.short, color: NEW_CLUB.color, state: NEW_CLUB.state, players: ids, since: new Date().toISOString() });
  }
  function migrateV2(db) {
    const pm = playerMap(db);
    const old = db.teams.cup;
    db.teams.cupV1 = JSON.parse(JSON.stringify(old));          // kept for older seasons and scorecards
    const active = old.filter(t => !RETIRED_CITIES.includes(t.id)).map(t => ({ ...t, players: t.players.slice() }));
    const ovr = pid => pm[pid].bat + pm[pid].bowl;
    const strength = t => t.players.reduce((s, pid) => s + ovr(pid), 0);
    let moving = old.filter(t => RETIRED_CITIES.includes(t.id)).flatMap(t => t.players.map(pid => ({ pid, state: t.state })));
    moving.sort((a, b) => ovr(b.pid) - ovr(a.pid));
    // 1) a city in the same state takes one player each
    for (const t of active) {
      const i = moving.findIndex(m => m.state === t.state);
      if (i >= 0 && RETIRED_CITIES.some(id => (old.find(o => o.id === id) || {}).state === t.state)) t.players.push(moving.splice(i, 1)[0].pid);
    }
    // 2) the rest go to the weakest cities that still have 5
    for (const m of moving) {
      const t = active.filter(x => x.players.length < 6).sort((a, b) => strength(a) - strength(b))[0];
      t.players.push(m.pid);
    }
    for (const t of active) for (const pid of t.players) pm[pid].city = t.id;
    db.teams.cup = active;
    db.cupVersion = 2;
  }

  // A Städtepokal season started in the old format with no finished matches is simply
  // started again in the new format (same season number, nothing is lost).
  function refreshEmptyOldSeason(db) {
    let changed = false;
    for (const kind of ['cup', 'league']) {
      const comp = db.competitions.find(c => c.kind === kind && c.status !== 'complete');
      if (!comp || comp.format === COMPS[kind].format || newCup(comp) || comp.fixtures.some(f => f.result)) continue;   // the 21-club Städtepokal (v3) is current, not old
      db.competitions = db.competitions.filter(c => c !== comp);
      startCompetition(db, kind);
      changed = true;
    }
    return changed;
  }

  // A season that is still running in an old format can be cancelled: the season and its
  // matches are deleted and the player stats are recalculated without them.
  function cancelSeason(db, compId) {
    const comp = db.competitions.find(c => c.id === compId);
    if (!comp || comp.status === 'complete') return null;
    const removed = db.matches.filter(m => m.compId === compId).map(m => m.id);
    db.competitions = db.competitions.filter(c => c !== comp);
    db.matches = db.matches.filter(m => m.compId !== compId);
    db.stats = computeStats(db);
    return { compId, removed };
  }

  // ---------------- Länderliga divisions ----------------
  // Two divisions of 8. First season: the top 8 of a finished old-format Länderliga, or else the
  // 8 strongest squads, start in the 1. Liga. After that: bottom 2 down, top 2 up.
  function divisionsFor(db) {
    const done = db.competitions.filter(c => c.kind === 'league' && c.status === 'complete');
    const last = done[done.length - 1];
    if (last && last.format === 'div') {
      const d1 = divTable(db, last, 1).map(r => r.id), d2 = divTable(db, last, 2).map(r => r.id);
      const mv = divMoves(db, last);
      return { 1: d1.filter(x => !mv.down.includes(x)).concat(mv.up), 2: d2.filter(x => !mv.up.includes(x)).concat(mv.down), from: last.season };
    }
    let order;
    if (last) order = leagueTable(db, last).map(r => r.id);
    else {
      const pm = playerMap(db);
      const str = t => t.players.reduce((s, pid) => s + pm[pid].bat + pm[pid].bowl, 0) / t.players.length;
      order = db.teams.league.slice().sort((a, b) => str(b) - str(a)).map(t => t.id);
    }
    return { 1: order.slice(0, 8), 2: order.slice(8, 16), from: null, seededBy: last ? 'table' : 'strength' };
  }

  // Who goes up and down at the end of a Bundesliga season.
  //   With play-offs: 1. Liga 7th + 8th + loser of 5th v 6th go down; 2. Liga 1st + 2nd + winner of 3rd v 4th go up.
  //   Older seasons: bottom 2 down, top 2 up.
  function divMoves(db, comp) {
    const d1 = divTable(db, comp, 1).map(r => r.id), d2 = divTable(db, comp, 2).map(r => r.id);
    if (!comp.playoffs) return { up: d2.slice(0, 2), down: d1.slice(6) };
    if (comp.playoffs === 2) {
      // Bundesliga style: 1. Liga 6th v 2. Liga 3rd, the winner plays in the 1. Liga next season
      const x = comp.fixtures.find(f => f.stage === 'PO' && f.po === 'x' && f.result);
      const climbs = x && winnerOf(x) === x.away;   // away = the 2. Liga team
      return { up: d2.slice(0, 2).concat(climbs ? [x.away] : []), down: d1.slice(6).concat(climbs ? [x.home] : []) };
    }
    const rel = comp.fixtures.find(f => f.stage === 'PO' && f.po === 'rel' && f.result);
    const pro = comp.fixtures.find(f => f.stage === 'PO' && f.po === 'pro' && f.result);
    return {
      up: d2.slice(0, 2).concat(pro ? [winnerOf(pro)] : []),
      down: d1.slice(6).concat(rel ? [loserOf(rel)] : []),
    };
  }

  // The running season switches to the current play-off format (2. Liga semifinals and final,
  // Bundesliga-style play-off 1. Liga 6th v 2. Liga 3rd). Returns true if anything changed.
  //   playoffs: true = this morning's version (5th v 6th, 3rd v 4th), 2 = Bundesliga style
  function upgradeLeaguePlayoffs(db) {
    let changed = false;
    for (const comp of db.competitions) {
      if (comp.kind !== 'league' || comp.format !== 'div' || comp.status === 'complete' || comp.playoffs === 2) continue;
      if (comp.playoffs === true) {
        // an old play-off already played: this season keeps the old rule
        if (comp.fixtures.some(f => f.stage === 'PO' && f.result)) continue;
        comp.fixtures = comp.fixtures.filter(f => f.stage !== 'PO');
        comp.playoffs = 2; changed = true;
        if (comp.stage !== 'league') { addCrossPlayoff(db, comp); advanceStages(db, comp); }
        continue;
      }
      comp.playoffs = 2; changed = true;
      if (comp.stage !== 'league') {          // league stage already over: add the new matches now
        addDivPlayoffs(db, comp);
        comp.stage = 'playoffs';
        advanceStages(db, comp);
      }
    }
    return changed;
  }

  function addCrossPlayoff(db, comp) {
    const d1 = divTable(db, comp, 1).map(r => r.id), d2 = divTable(db, comp, 2).map(r => r.id);
    addFixture(comp, 'PO', 1, d1[5], d2[2], { po: 'x', label: 'Play-off: 1. Liga 6th v 2. Liga 3rd (winner plays in the 1. Liga)' });
  }

  function addDivPlayoffs(db, comp) {
    const d2 = divTable(db, comp, 2).map(r => r.id);
    addFixture(comp, 'SF2', 1, d2[0], d2[3], { div: 2, label: '2. Liga semifinal 1 (1st v 4th)' });
    addFixture(comp, 'SF2', 1, d2[1], d2[2], { div: 2, label: '2. Liga semifinal 2 (2nd v 3rd)' });
    addCrossPlayoff(db, comp);
  }


  // ---------------- Städteliga (club era) ----------------
  // How far each club got in a finished Städtepokal: champion, runner-up, semifinalists, second round
  // (by place, points, NRR), then the group stage (by place, points, NRR).
  function cupRanking(db, comp) {
    const out = [], seen = new Set();
    const push = id => { if (id && !seen.has(id)) { seen.add(id); out.push(id); } };
    const fin = comp.fixtures.find(f => f.stage === 'F' && f.result);
    if (fin) { push(winnerOf(fin)); push(loserOf(fin)); }
    const byTable = (rowsList) => rowsList.flatMap(rows => rows.map((r, i) => ({ ...r, place: i })))
      .sort((a, b) => a.place - b.place || b.pts - a.pts || b.nrr - a.nrr).forEach(r => push(r.id));
    const sfLosers = comp.fixtures.filter(f => f.stage === 'SF' && f.result).map(loserOf);
    if ((comp.format === 'v3' || comp.format === 'v4') && comp.seeds) {
      for (const st of ['SF', 'QF', 'R16']) comp.fixtures.filter(f => f.stage === st && f.result).map(loserOf)
        .sort((a, b) => comp.seeds.indexOf(a) - comp.seeds.indexOf(b)).forEach(push);
    }
    if (comp.groups2) {
      const r2 = Object.keys(comp.groups2).map(g => round2Table(db, comp, g));
      byTable(r2.map(rows => rows.filter(r => sfLosers.includes(r.id))));
      byTable(r2);
    }
    if (comp.groups) byTable(Object.keys(comp.groups).map(g => groupTable(db, comp, g)));
    for (const t of teamsOf(db, 'cup')) push(t.id);
    return out.filter(id => teamsOf(db, 'cup').some(t => t.id === id));
  }

  // ---------------- Club ranking (Elo) ----------------
  // Every city club starts at 1000 points. After each Städteliga or Städtepokal match the winner takes
  // points from the loser: more for beating a stronger club, a little more for a big win, and more in
  // the knockouts (semifinal, final). Up to db.clubs.rankResetFrom points carried over from season to
  // season; from that club season on every club goes back to 1000 when a season starts, and clubs on
  // equal points stay in the order they finished the season before.
  // The arrow compares each club's place with its place at the start of the current round.
  const RANK_START = 1000;
  const RANK_K = { SF: 36, F: 40 };      // everything else (league, group, second round): 30
  function matchMargin(m) {
    const main = m.innings.filter(I => !I.superOver);
    if (!m.winner || main.length < 2 || (m.superOvers && m.superOvers.length)) return 1;
    const [a, b] = main;
    if (a.team === m.winner) return 1 + Math.min(0.5, Math.max(0, a.runs - b.runs) / 30);     // won defending
    const left = Math.max(0, (m.overs || 5) * 6 - b.balls);
    return 1 + Math.min(0.5, left / 24);                                                       // won chasing
  }
  function clubRanking(db, opts) {
    const before = opts && opts.before;
    const clubs = teamsOf(db, 'cup').map(t => t.id);
    const pts = Object.fromEntries(clubs.map(id => [id, RANK_START]));
    const played = Object.fromEntries(clubs.map(id => [id, 0]));
    const lastGame = {};                                          // points won or lost in each club's latest match
    let prev = {};                                                // place at the last reset (tie-break)
    const order = () => clubs.slice().sort((a, b) => pts[b] - pts[a] || ((prev[a] || 99) - (prev[b] || 99)) || played[b] - played[a] || a.localeCompare(b));
    const resetFrom = db.clubs && db.clubs.rankResetFrom;
    const seasonOf = Object.fromEntries((db.competitions || []).map(c => [c.id, c.clubSeason]));
    let curSeason = null;
    const resetTo = n => {
      if (!resetFrom || n == null || n < resetFrom || n === curSeason) { if (n != null && n > (curSeason || 0)) curSeason = n; return; }
      curSeason = n;
      const o = order(); prev = Object.fromEntries(o.map((id, i) => [id, i + 1]));
      for (const id of clubs) pts[id] = RANK_START;
    };
    const ms = db.matches.filter(m => (m.comp === 'cup' || m.comp === 'liga') && !m.friendly && (!before || (m.date || '') < before))
      .slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    let blockKey = null, startOrder = order(), last = null;
    for (const m of ms) {
      resetTo(seasonOf[m.compId]);
      const key = `${m.compId}|${m.stage}|${m.round || ''}`;
      if (key !== blockKey) { blockKey = key; startOrder = order(); }
      const [x, y] = m.teams;
      if (!(x in pts) || !(y in pts)) continue;          // a club that left the Städtepokal
      const ex = 1 / (1 + Math.pow(10, (pts[y] - pts[x]) / 400));
      const sx = m.winner === x ? 1 : m.winner === y ? 0 : 0.5;
      const d = (RANK_K[m.stage] || 30) * (sx === 0.5 ? 1 : matchMargin(m)) * (sx - ex);
      pts[x] += d; pts[y] -= d; played[x]++; played[y]++;
      lastGame[x] = { d, won: sx === 1, tie: sx === 0.5, vs: y, comp: m.compName };
      lastGame[y] = { d: -d, won: sx === 0, tie: sx === 0.5, vs: x, comp: m.compName };
      last = m;
    }
    // a new season with no matches yet already starts from 1000
    if (!before && db.clubs && db.clubs.seasons) { const o = order(); resetTo(db.clubs.seasons); if (curSeason === db.clubs.seasons && !ms.some(m => seasonOf[m.compId] === curSeason)) startOrder = o; }
    const now = order();
    const rows = now.map((id, i) => {
      const was = startOrder.indexOf(id) + 1;
      return { id, rank: i + 1, pts: Math.round(pts[id]), played: played[id], was, change: was - (i + 1), last: lastGame[id] || null };
    });
    const round = last ? { comp: last.compName, season: last.season, stage: last.stage, round: last.round } : null;
    return { rows, byId: Object.fromEntries(rows.map(r => [r.id, r])), round };
  }

  // club ranking used when there is no Städteliga yet: last Städtepokal, else squad strength
  function clubOrder(db) {
    const lastCup = db.competitions.filter(c => c.status === 'complete' && newCup(c)).pop();
    if (lastCup) return cupRanking(db, lastCup);
    const pm = playerMap(db);
    const str = t => t.players.reduce((x, pid) => x + pm[pid].bat + pm[pid].bowl, 0);
    return teamsOf(db, 'cup').slice().sort((a, b) => str(b) - str(a)).map(t => t.id);
  }

  // the 18 clubs that play the Städteliga (the other 2 are Städtepokal-only)
  function ligaClubs(db) {
    if (expanded(db)) return teamsOf(db, 'cup').map(t => t.id);          // 21 clubs: everyone plays
    const cupOnly = db.clubs && db.clubs.cupOnly ? db.clubs.cupOnly : clubOrder(db).slice(LIGA_CLUBS);
    return teamsOf(db, 'cup').map(t => t.id).filter(id => !cupOnly.includes(id));
  }

  // the division numbers of a Städteliga season (1-3, or 1-4 from the 4 Ligas of 6)
  const ligaDivs = c => Object.keys(c.divisions || {}).map(Number).sort((a, b) => a - b);
  // 24 clubs: 4 Ligas of 6. The first such season ranks the clubs by last season's 3 divisions (after promotion
  // and relegation) and cuts them into 6s; after that: the winner goes up, the last club goes down, and the
  // play-off (5th of the upper Liga v 2nd of the lower) decides one more place.
  function ligaDivisions(db) {
    if (!big24(db)) return ligaDivisions3(db);
    const last = db.competitions.filter(c => c.kind === 'liga' && c.status === 'complete').pop();
    if (last && last.divisions && last.divisions[4]) {
      const mv = ligaMoves(db, last);
      const d = {};
      for (const k of [1, 2, 3, 4]) d[k] = divTable(db, last, k).map(r => r.id).filter(id => !mv.up.includes(id) && !mv.down.includes(id)).concat(mv.downTo[k] || [], mv.upTo[k] || []);
      return { ...d, from: last.season, seededBy: 'table' };
    }
    const d3 = ligaDivisions3(db);
    const order = [1, 2, 3].flatMap(k => d3[k] || []);
    return { 1: order.slice(0, 6), 2: order.slice(6, 12), 3: order.slice(12, 18), 4: order.slice(18, 24), from: d3.from, seededBy: d3.from ? 'regrouped' : d3.seededBy };
  }
  // Three divisions of 6. First season: seeded by the last Städtepokal. Then 2 up, 2 down.
  function ligaDivisions3(db) {
    const last = db.competitions.filter(c => c.kind === 'liga' && c.status === 'complete').pop();
    const n = ligaDivSize(db);
    if (last) {
      const mv = ligaMoves(db, last);
      const d = {};
      for (const k of [1, 2, 3]) d[k] = divTable(db, last, k).map(r => r.id).filter(id => !mv.up.includes(id) && !mv.down.includes(id));
      d[1] = d[1].concat(mv.upTo[1]); d[2] = d[2].concat(mv.downTo[2], mv.upTo[2]); d[3] = d[3].concat(mv.downTo[3]);
      // clubs that didn't play last season's Städteliga (cup-only clubs, Dresden) start in the 3. Liga
      const all = ligaClubs(db), placed = new Set([...d[1], ...d[2], ...d[3]]);
      const newcomers = all.filter(id => !placed.has(id));
      d[3] = d[3].concat(newcomers);
      return { ...d, from: last.season, seededBy: 'table', newcomers };
    }
    const clubs = ligaClubs(db);
    const order = clubOrder(db).filter(id => clubs.includes(id));
    return { 1: order.slice(0, n), 2: order.slice(n, 2 * n), 3: order.slice(2 * n, 3 * n), from: null, seededBy: db.competitions.some(c => c.kind === 'cup' && c.status === 'complete') ? 'cup' : 'strength' };
  }

  // Städteliga: top 2 of the 2. and 3. Liga go up, bottom 2 of the 1. and 2. Liga go down (by the table)
  // The last season of 6 per division before the move to 7 is a changeover season:
  // only the bottom club of the 1. Liga goes down and nobody goes down from the 2. Liga.
  // 'to7': the last season of 6 per division (Dresden joins). 'to8': the last season of 7 (Season 4):
  // nobody goes down, the 2. Liga winner and the top 2 of the 3. Liga go up, the 3 new clubs start in the 3. Liga.
  function ligaChangeover(db, comp) {
    if (!comp || comp.kind !== 'liga' || !comp.divisions || comp.divisions[4]) return false;
    const n = comp.divisions[1].length;
    const next = db.competitions.some(c => c.kind === 'liga' && c.season === comp.season + 1 && c.divisions && c.divisions[1].length === n);
    if (n === 6 && expanded(db) && !next) return 'to7';
    if (n === 7 && (comp.clubSeason || 0) >= V4_SEASON - 1 && !next) return 'to8';
    return false;
  }
  function ligaMoves(db, comp) {
    const t = k => divTable(db, comp, k).map(r => r.id);
    if (comp.divisions && comp.divisions[4]) {
      // 4 Ligas of 6: the winner of each lower Liga goes up, the last club of each upper Liga goes down; the
      // play-off between the upper Liga's 5th (home) and the lower Liga's 2nd (away) decides one more place
      const upTo = {}, downTo = {};
      for (const k of [1, 2, 3]) {
        const upper = t(k), lower = t(k + 1);
        const po = comp.fixtures.find(f => f.stage === 'PO' && f.po === k && f.result);
        const climbs = !!po && winnerOf(po) === po.away;
        upTo[k] = [lower[0]].concat(climbs ? [po.away] : []);
        downTo[k + 1] = [upper[upper.length - 1]].concat(climbs ? [po.home] : []);
      }
      return { upTo, downTo, up: [1, 2, 3].flatMap(k => upTo[k]), down: [2, 3, 4].flatMap(k => downTo[k]), changeover: false };
    }
    const d1 = t(1), d2 = t(2), d3 = t(3);
    const ch = ligaChangeover(db, comp);
    const upTo = { 1: d2.slice(0, ch === 'to8' ? 1 : 2), 2: d3.slice(0, 2) };
    const downTo = ch === 'to8' ? { 2: [], 3: [] } : ch ? { 2: d1.slice(-1), 3: [] } : { 2: d1.slice(-2), 3: d2.slice(-2) };
    return { upTo, downTo, up: upTo[1].concat(upTo[2]), down: downTo[2].concat(downTo[3]), changeover: ch };
  }

  // Start a new club season: Städteliga and Städtepokal together (same squads)
  function startClubSeason(db) {
    if (!db.clubs) db.clubs = { cupOnly: expanded(db) ? [] : clubOrder(db).slice(LIGA_CLUBS), since: new Date().toISOString() };
    if (expanded(db)) db.clubs.cupOnly = [];
    const n = (db.clubs.seasons || 0) + 1;
    const cup = activeComp(db, 'cup') || startCompetition(db, 'cup');
    const liga = startCompetition(db, 'liga');
    liga.tableOnly = true;     // from now on: no semifinals or finals, the table decides each division
    cup.clubSeason = liga.clubSeason = n;
    db.clubs.seasons = n;
    return { cup, liga };
  }
  // the Städteliga and Städtepokal seasons that were played together
  function clubSeasonComps(db, n) { return db.competitions.filter(c => c.clubSeason === n); }

  // Rename a player in ONE profile's history: squads, stats labels, season summaries and the
  // dismissal text on scorecards ("c Name b Name"). Returns the ids of scorecards that changed.
  function renamePlayer(db, pid, name) {
    const p = db.players.find(x => x.id === pid);
    if (!p) return [];
    const old = p.name;
    p.name = name;
    const changedMatches = [];
    if (old !== name) {
      const re = new RegExp(`(^|[^\\w])${old.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[^\\w])`, 'g');
      for (const m of db.matches) {
        let hit = false;
        for (const I of m.innings.concat(m.superOvers || [])) for (const b of I.batting) {
          if (b.how && re.test(b.how)) { re.lastIndex = 0; b.how = b.how.replace(re, (all, pre) => pre + name); hit = true; }
          re.lastIndex = 0;
        }
        if (hit) changedMatches.push(m.id);
      }
    }
    if (db.stats && db.stats[pid]) db.stats[pid].name = name;
    for (const comp of db.competitions) {
      const S = comp.summary; if (!S) continue;
      for (const x of (S.topRuns || []).concat(S.topWkts || [])) if (x.pid === pid) x.name = name;
      if (S.playerOfSeries && S.playerOfSeries.pid === pid) S.playerOfSeries.name = name;
      for (const k of [S.final, ...(S.semifinals || [])].filter(Boolean)) {
        const m = db.matches.find(x => x.id === k.id);
        if (m && m.motm === pid) k.motm = name;
      }
    }
    return changedMatches;
  }

  // Fixed renames for every profile (old name → new name). Returns the scorecards whose text changed.
  const FIXED_RENAMES = [['Bronson Reed', 'Wren Sinclair'], ['Jon Moxley', 'Kendal Gray'], ['John Moxley', 'Kendal Gray'],
    ['Penta', 'Tiffany Stratton'], ["Je'Von Evans", 'Jade Cargill'], ['Nia Jax', 'Lyra Valkyria']];
  function applyRenames(db) {
    const matches = [];
    let changed = false;
    for (const [from, to] of FIXED_RENAMES) {
      const p = db.players.find(x => x.name === from);
      if (!p || db.players.some(x => x.name === to)) continue;
      matches.push(...renamePlayer(db, p.id, to));
      changed = true;
    }
    return changed ? { matches } : null;
  }

  // ---------------- Ratings after each club season ----------------
  // Every 4 club seasons (after Season 4, 8, 12 …), every player's BAT and BOWL move by at most ±7,
  // by how they played in those 4 seasons compared with what their rating promised:
  //   batting: (runs + 0.4 × (runs − balls)) per innings, so quick runs count a bit more
  //   bowling: (20 × wickets − runs conceded) per over
  // For each skill the season's players are compared with a straight line fitted through
  // "rating → performance"; doing better than the line moves the rating up, worse moves it down
  // (3 points per standard deviation). Fewer than 8 innings / 8 overs count for less; under
  // 3 innings or 3 overs there is no change. The changes are kept in db.clubs.rated[last season].
  const RATE_EVERY = 4, RATE_CAP = 7;
  function seasonRatingChanges(db, n) {
    const ids = new Set();
    for (let k = Math.max(1, n - RATE_EVERY + 1); k <= n; k++) for (const c of clubSeasonComps(db, k)) ids.add(c.id);
    const by = {};
    const get = pid => by[pid] = by[pid] || { inn: 0, runs: 0, balls: 0, overs: 0, bb: 0, rc: 0, w: 0 };
    for (const m of db.matches) {
      if (!ids.has(m.compId)) continue;
      for (const I of m.innings) {
        if (I.superOver) continue;
        for (const b of I.batting) { const x = get(b.pid); x.inn++; x.runs += b.r; x.balls += b.b; }
        for (const b of I.bowling) { const x = get(b.pid); x.bb += b.balls; x.rc += b.r; x.w += b.w; }
      }
    }
    const pm = playerMap(db);
    const fit = (rows) => {          // least squares: perf = a + b × rating
      if (rows.length < 5) return null;
      const n = rows.length, mx = rows.reduce((s, r) => s + r.x, 0) / n, my = rows.reduce((s, r) => s + r.y, 0) / n;
      const sxx = rows.reduce((s, r) => s + (r.x - mx) ** 2, 0), sxy = rows.reduce((s, r) => s + (r.x - mx) * (r.y - my), 0);
      const b = sxx ? sxy / sxx : 0, a = my - b * mx;
      const res = rows.map(r => r.y - (a + b * r.x));
      const sd = Math.sqrt(res.reduce((s, v) => s + v * v, 0) / n) || 1;
      return { a, b, sd };
    };
    const batRows = [], bowlRows = [];
    for (const pid in by) {
      const x = by[pid], p = pm[pid]; if (!p) continue;
      if (x.inn >= 3) batRows.push({ pid, x: p.bat, y: (x.runs + 0.4 * (x.runs - x.balls)) / x.inn, wt: Math.min(1, x.inn / 8) });
      if (x.bb >= 18) bowlRows.push({ pid, x: p.bowl, y: (20 * x.w - x.rc) * 6 / x.bb, wt: Math.min(1, x.bb / 48) });
    }
    const out = {};
    const apply = (rows, key) => {
      const f = fit(rows); if (!f) return;
      for (const r of rows) {
        const z = (r.y - (f.a + f.b * r.x)) / f.sd;
        const d = Math.max(-RATE_CAP, Math.min(RATE_CAP, Math.round(z * 3 * r.wt)));
        if (d) (out[r.pid] = out[r.pid] || [0, 0])[key] = d;
      }
    };
    apply(batRows, 0); apply(bowlRows, 1);
    return out;
  }
  function applySeasonRatings(db) {
    if (!db.clubs || !db.clubs.seasons) return null;
    let done = null;
    for (let n = RATE_EVERY; n <= db.clubs.seasons; n += RATE_EVERY) {
      if (db.clubs.rated && db.clubs.rated[n]) continue;
      const comps = clubSeasonComps(db, n);
      if (!comps.length || comps.some(c => c.status !== 'complete')) continue;
      const ch = seasonRatingChanges(db, n);
      const pm = playerMap(db);
      for (const pid in ch) {
        const p = pm[pid];
        p.bat = Math.max(5, Math.min(99, p.bat + ch[pid][0]));
        p.bowl = Math.max(5, Math.min(99, p.bowl + ch[pid][1]));
      }
      (db.clubs.rated = db.clubs.rated || {})[n] = ch;
      done = n;
    }
    return done;
  }
  // the last season's rating change for one player: { season, bat, bowl } or null
  function lastRatingChange(db, pid) {
    const r = db.clubs && db.clubs.rated; if (!r) return null;
    const n = Math.max(...Object.keys(r).map(Number));
    if (!isFinite(n)) return null;
    const c = r[n][pid] || [0, 0];
    return { season: n, bat: c[0], bowl: c[1] };
  }

  // ---------------- Lookups ----------------
  const playerMap = db => { const m = {}; for (const p of db.players) m[p.id] = p; return m; };
  // team list a competition uses: the Städteliga plays with the city clubs
  const teamKey = kind => (COMPS[kind] && COMPS[kind].teams) || kind;
  const teamsOf = (db, kind) => db.teams[teamKey(kind)];
  function teamOf(db, kind, id) {
    const key = teamKey(kind);
    return db.teams[key].find(t => t.id === id) || (key === 'cup' && db.teams.cupV1 ? db.teams.cupV1.find(t => t.id === id) : undefined);
  }
  // Club era: Städteliga + Städtepokal with shared squads. A profile without Länderliga seasons starts in it.
  const clubEra = db => !!db.clubs || !db.competitions.some(c => c.kind === 'league');
  const leagueKind = db => clubEra(db) ? 'liga' : 'league';
  // Squads a season was played with: seasons started before v2 keep the old 24-city squads
  function squadsFor(db, comp) {
    if (comp && comp.squads) {
      // each season remembers the squads it was played with
      const base = comp.kind === 'cup' && !newCup(comp) && db.teams.cupV1 ? db.teams.cupV1 : teamsOf(db, comp.kind);
      return base.filter(t => comp.squads[t.id]).map(t => ({ ...t, players: comp.squads[t.id].slice() }));
    }
    if (comp && comp.kind === 'liga') return ligaClubs(db).map(id => teamOf(db, 'cup', id));
    return comp && comp.kind === 'cup' && !newCup(comp) && db.teams.cupV1 ? db.teams.cupV1 : teamsOf(db, comp ? comp.kind : 'league');
  }
  const snapshotSquads = teams => Object.fromEntries(teams.map(t => [t.id, t.players.slice()]));

  // ---------------- Transfers between seasons: the draft ----------------
  // Every team keeps its 2 best performers of last season (by Player of the Series points);
  // everyone else goes into the pool. Each pool player gets a temporary DRAFT RATING: their overall
  // rating (average of bat and bowl) moved up or down by how well they played last season
  // (points per match vs the season average, weighted by matches played, capped at ±15).
  // Teams then pick in snake order, the side with the weakest real squad first, always taking the
  // best draft rating left unless they still need batters or bowlers to make a playable side. The draft rating is only
  // used here: once squads are full, matches use the normal ratings again.
  const KEEP = 2;
  const DRAFT_CAP = 15;
  // same finished season → same draft (so leaving and coming back shows the same picks)
  const draftSeed = (kind, compId) => { let h = 2166136261; for (const ch of kind + ':' + compId) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return h || 7; };

  // one season's points across its competitions (club era: Städteliga + Städtepokal together)
  function combinedRace(db, comps) {
    const by = {};
    for (const c of comps) for (const x of seriesRace(db, c.id)) {
      const y = by[x.pid] = by[x.pid] || { pid: x.pid, name: x.name, points: 0, mat: 0, runs: 0, wkts: 0, motm: 0 };
      y.points += x.points; y.mat += x.mat; y.runs += x.runs; y.wkts += x.wkts; y.motm += x.motm;
    }
    return Object.values(by).sort((a, b) => b.points - a.points);
  }

  function draftRatings(db, last) {
    const pm = playerMap(db);
    const race = combinedRace(db, Array.isArray(last) ? last : [last]);
    const per = race.filter(x => x.mat).map(x => x.points / x.mat);
    const mean = per.length ? per.reduce((a, b) => a + b, 0) / per.length : 0;
    const sd = per.length > 1 ? Math.sqrt(per.reduce((a, b) => a + (b - mean) ** 2, 0) / per.length) || 1 : 1;
    const full = Math.max(1, ...race.map(x => x.mat));
    const byPid = Object.fromEntries(race.map(x => [x.pid, x]));
    // last season's numbers per competition (shown separately in the draft)
    const perComp = (Array.isArray(last) ? last : [last]).map(c => ({ kind: c.kind, by: Object.fromEntries(seriesRace(db, c.id).map(x => [x.pid, x])) }));
    const out = {};
    for (const p of db.players) {
      const x = byPid[p.id];
      let delta = 0;
      if (x && x.mat) {
        const z = (x.points / x.mat - mean) / sd;
        const weight = Math.min(1, x.mat / Math.min(4, full));      // 1–2 matches count for less
        delta = (z * 8 + (x.motm || 0)) * weight;                    // half performance, half real rating
        delta = Math.max(-DRAFT_CAP, Math.min(DRAFT_CAP, delta));
      }
      out[p.id] = {
        // shown as one number: overall (average of bat and bowl) plus form; the ranking uses the same
        rating: Math.round((p.bat + p.bowl) / 2), delta: Math.round(delta), draft: Math.round((p.bat + p.bowl) / 2 + Math.round(delta)),
        real: p.bat + p.bowl,                            // true strength: decides who picks first
        value: p.bat + p.bowl + Math.round(delta) * 2,   // draft value: who gets picked first (both skills + form)
        role: p.bat >= p.bowl ? 'bat' : 'bowl',
        mat: x ? x.mat : 0, runs: x ? x.runs : 0, wkts: x ? x.wkts : 0, motm: x ? x.motm : 0, points: x ? x.points : 0,
        byComp: perComp.map(({ kind, by }) => { const y = by[p.id]; return { kind, mat: y ? y.mat : 0, runs: y ? y.runs : 0, wkts: y ? y.wkts : 0, motm: y ? y.motm : 0 }; }),
      };
    }
    return out;
  }

  // The season just finished: the last Städtepokal plus the last league (Städteliga, or the
  // last Länderliga at the switch). The draft opens only when all of them are finished.
  function seasonDone(db) {
    const comps = [lastComp(db, 'cup'), lastComp(db, leagueKind(db)) || (clubEra(db) ? null : lastComp(db, 'league'))].filter(Boolean);
    if (!comps.length || comps.some(c => c.status !== 'complete')) return null;
    return comps;
  }

  // One draft for the city clubs (they play both competitions). `kind` is kept for older callers.
  function planTransfers(db, kind, seed) {
    kind = 'cup';
    const comps = seasonDone(db);
    if (!comps) return null;
    const last = comps.find(c => c.kind === 'cup') || comps[0];
    const r = rng(seed || draftSeed(kind, comps.map(c => c.id).join('+')));
    const info = draftRatings(db, comps);
    const points = {};
    for (const x of combinedRace(db, comps)) points[x.pid] = x.points;
    expandTo24(db);
    const teams = teamsOf(db, kind);
    const squadSize = squadSizeOf(db);
    // club season 5 again (redoDraft5): nobody is kept and the club ranking sets the order (rank 1 first, snake).
    // From club season 6: every club keeps 1, then the normal draft (weakest squad first, snake).
    const nextSeason = ((db.clubs && db.clubs.seasons) || 0) + 1;
    const redo = !!(db.clubs && db.clubs.redo5) && nextSeason === 5;
    const keep = redo ? 0 : nextSeason >= 6 ? 1 : KEEP;
    const rank = redo ? clubRanking(db).byId : null;
    // every side needs two real openers and at least three real bowlers; the rest is best available
    const wantBat = 2, wantBowl = 3;
    const plan = teams.map(t => {
      const ranked = t.players.slice().sort((a, b) => (points[b] || 0) - (points[a] || 0) || (info[b] ? info[b].value : 0) - (info[a] ? info[a].value : 0));
      return { id: t.id, kept: ranked.slice(0, keep), released: ranked.slice(keep), signed: [] };
    });
    const taken = new Set(plan.flatMap(t => t.kept));
    // a little luck so the order isn't fully predictable
    const pool = shuffle(db.players.map(p => p.id).filter(pid => !taken.has(pid)), r)
      .map(pid => ({ pid, score: info[pid].value + (r() - 0.5) * 10 }))
      .sort((a, b) => b.score - a.score);
    const squad = t => t.kept.concat(t.signed.map(s => s.pid));
    // pick order goes by real strength, so a hot streak can't make a side stronger than it looks
    const strength = t => squad(t).reduce((s, pid) => s + info[pid].real, 0);
    const picks = [];
    const was = {};
    for (const t of teams) for (const pid of t.players) was[pid] = t.id;
    // new clubs keep nobody, so they pick in every round until their squad is full
    const rounds = squadSize;
    for (let round = 0; round < rounds; round++) {
      const order = rank
        ? plan.slice().sort((a, b) => ((rank[a.id] && rank[a.id].rank) || 99) - ((rank[b.id] && rank[b.id].rank) || 99))
        : plan.slice().sort((a, b) => strength(a) - strength(b));
      if (round % 2) order.reverse();
      for (const t of order) {
        if (!pool.length) break;
        const have = squad(t);
        if (have.length >= squadSize) continue;
        const bats = have.filter(pid => info[pid].role === 'bat').length;
        const bowls = have.length - bats;
        const slots = squadSize - have.length;
        let need = null;                                   // must fill a role with the spots left?
        if (wantBat - bats >= slots) need = 'bat';
        else if (wantBowl - bowls >= slots) need = 'bowl';
        let i = need ? pool.findIndex(x => info[x.pid].role === need) : 0;
        if (i < 0) i = 0;
        const pick = pool.splice(i, 1)[0];
        t.signed.push({ pid: pick.pid, from: was[pick.pid] || null });
        picks.push({ n: picks.length + 1, round: round + 1, team: t.id, pid: pick.pid, from: was[pick.pid] || null, need });
      }
    }
    return {
      kind, club: true, fromSeason: last.season, toSeason: last.season + 1, fromComps: comps.map(c => c.id), points, keep,
      order: redo ? 'ranking' : 'strength', ...(redo ? { redo5: true, rankOrder: plan.map(t => t.id).sort((a, b) => ((rank[a] && rank[a].rank) || 99) - ((rank[b] && rank[b].rank) || 99)) } : {}),
      teams: plan, picks, info,
      unsigned: pool.map(x => x.pid),
    };
  }

  function applyTransfers(db, plan) {
    const kind = 'cup';
    // seasons played before squads were remembered keep the squads they used
    for (const c of db.competitions) if ((c.kind === 'cup' || c.kind === 'liga') && !c.squads && !(c.kind === 'cup' && !newCup(c))) c.squads = snapshotSquads(teamsOf(db, c.kind));
    for (const t of plan.teams) {
      const team = teamsOf(db, kind).find(x => x.id === t.id);
      team.players = t.kept.concat(t.signed.map(s => s.pid));
    }
    for (const p of db.players) {
      const t = teamsOf(db, kind).find(x => x.players.includes(p.id));
      p.city = t ? t.id : null;           // not drafted: a reserve until a club picks them
    }
    const { cup, liga } = startClubSeason(db);
    // the draft is kept with the season so it can be watched again later (only the players involved)
    const used = new Set(plan.picks ? plan.picks.map(x => x.pid).concat(plan.teams.flatMap(t => t.kept)) : []);
    const info = plan.info ? Object.fromEntries(Object.entries(plan.info).filter(([pid]) => used.has(pid))) : undefined;
    cup.transfers = { fromSeason: plan.fromSeason, fromComps: plan.fromComps, teams: plan.teams, unsigned: plan.unsigned, keep: plan.keep, picks: plan.picks, info, order: plan.order || 'strength' };
    // the re-drafted club season 5: marked so an older copy on another device can't bring back the first version
    if (plan.redo5) { const at = Date.now(); for (const x of [cup, liga]) { x.edition = 4; x.restartedAt = at; } }
    liga.transfers = { ref: cup.id };      // same draft, shown from the Städtepokal season
    return { cup, liga };
  }
  function activeComp(db, kind) { return db.competitions.find(c => c.kind === kind && c.status !== 'complete'); }
  function lastComp(db, kind) { const l = db.competitions.filter(c => c.kind === kind); return l[l.length - 1]; }

  // Squad in batting order, shaped for the engine
  function engineTeam(db, kind, id, comp) {
    const t = (comp ? squadsFor(db, comp).find(x => x.id === id) : null) || teamOf(db, kind, id), pm = playerMap(db);
    const fm = formMap(db);
    const players = t.players.map(pid => pm[pid]).sort((a, b) => b.bat - a.bat)
      .map((p, i) => {
        const f = fm[p.id] || { bat: 0, bowl: 0 };
        return {
          pid: p.id, name: p.name, type: p.type,
          bat: Math.max(5, Math.min(99, p.bat + f.bat)), bowl: Math.max(5, Math.min(99, p.bowl + f.bowl)),
          baseBat: p.bat, baseBowl: p.bowl, form: f,
          // the two openers don't bowl; from Season 5 (v4) they bowl one over each
          ...(v5Comp(comp) ? { opener: i < 2 } : v4Comp(comp) ? { opener: i < 2, ...(i < 2 ? { maxOvers: 1 } : {}) } : { noBowl: i < 2 }),
        };
      });
    return { id: t.id, name: t.name, short: t.short, color: t.color, players };
  }

  // ---------------- Form ----------------
  // Last 5 matches compared with the player's own career average gives a small temporary
  // bonus or penalty (-4 … +4 rating points). Nothing permanent: it fades as new matches come in.
  const FORM_MATCHES = 5, FORM_MAX = 4;
  let formCache = { key: null, map: {} };
  function formMap(db) {
    const key = db.matches.length + ':' + (db.matches.length ? db.matches[db.matches.length - 1].id : '');
    if (formCache.key === key && formCache.db === db) return formCache.map;
    const recent = {};   // pid -> { inn, runs, n, balls, rc, w }
    const seen = {};
    // newest first (matches are stored in the order they were played)
    for (let k = db.matches.length - 1, n = 0; k >= 0 && n < 400; k--, n++) {
      const m = db.matches[k];
      const here = new Set();
      for (const I of m.innings) {
        if (I.superOver) continue;
        for (const b of I.batting) here.add(b.pid);
        for (const b of I.bowling) here.add(b.pid);
      }
      for (const pid of here) {
        if ((seen[pid] = (seen[pid] || 0) + 1) > FORM_MATCHES) continue;
        const r = recent[pid] = recent[pid] || { inn: 0, runs: 0, balls: 0, rc: 0, w: 0 };
        for (const I of m.innings) {
          if (I.superOver) continue;
          const b = I.batting.find(x => x.pid === pid); if (b) { r.inn++; r.runs += b.r; }
          const w = I.bowling.find(x => x.pid === pid); if (w) { r.balls += w.balls; r.rc += w.r; r.w += w.w; }
        }
      }
    }
    const clampF = v => Math.max(-FORM_MAX, Math.min(FORM_MAX, Math.round(v)));
    const map = {};
    for (const pid in recent) {
      const r = recent[pid], s = db.stats[pid] && db.stats[pid].all;
      if (!s) continue;
      let bat = 0, bowl = 0;
      // batting: runs per innings, recent vs career (3 runs = 1 point)
      if (r.inn >= 3 && s.inn >= 5) bat = clampF((r.runs / r.inn - s.runs / s.inn) / 3);
      // bowling: value per over = 20 per wicket minus runs conceded, recent vs career (5 = 1 point)
      if (r.balls >= 18 && s.ballsBowled >= 30) {
        const val = (w, rc, balls) => (20 * w - rc) * 6 / balls;
        bowl = clampF((val(r.w, r.rc, r.balls) - val(s.wkts, s.runsConceded, s.ballsBowled)) / 5);
      }
      if (bat || bowl) map[pid] = { bat, bowl };
    }
    formCache = { key, db, map };
    return map;
  }
  function formOf(db, pid) { return formMap(db)[pid] || { bat: 0, bowl: 0 }; }

  // ---------------- Fixtures ----------------
  function roundRobin(ids) {
    const arr = ids.slice();
    if (arr.length % 2) arr.push(null);          // odd number of teams: one sits out each round
    const n = arr.length, rounds = [];
    for (let r = 0; r < n - 1; r++) {
      const games = [];
      for (let i = 0; i < n / 2; i++) {
        const a = arr[i], b = arr[n - 1 - i];
        if (a === null || b === null) continue;
        games.push(r % 2 ? [b, a] : [a, b]);
      }
      rounds.push(games);
      arr.splice(1, 0, arr.pop());
    }
    return rounds;
  }

  function pickPitch(r) { const x = r(); return x < 0.45 ? 'balanced' : x < 0.65 ? 'flat' : x < 0.83 ? 'green' : 'dusty'; }

  function startCompetition(db, kind) {
    if (activeComp(db, kind)) throw new Error('Finish the current season first');
    const cfg = COMPS[kind];
    const num = db.competitions.filter(c => c.kind === kind).length + 1;
    // the Städtepokal is numbered from 0 once its seasons were renumbered (renumberCup): same number as its Städteliga
    const shifted = kind === 'cup' && db.competitions.some(c => c.kind === 'cup' && c.season0);
    const season = shifted ? num - 1 : num;
    const seed = (Date.now() % 100000) + season * 7;
    const r = rng(seed);
    const comp = {
      id: `${kind}-s${num}`, kind, name: cfg.name, season, ...(shifted ? { season0: true } : {}), status: 'active', stage: kind === 'cup' ? 'group' : 'league',
      overs: cfg.overs, maxOversPerBowler: cfg.maxOversPerBowler, maxBallsPerBatter: cfg.maxBallsPerBatter || null,
      format: kind === 'cup' && big24(db) ? 'v4' : kind === 'cup' && expanded(db) ? 'v3' : cfg.format || null, startedAt: new Date().toISOString(),
      fixtures: [], groups: null, summary: null,
      squads: snapshotSquads(kind === 'liga' ? teamsOf(db, 'cup').filter(t => ligaClubs(db).includes(t.id)) : kind === 'cup' && cfg.format !== 'v2' && db.teams.cupV1 ? db.teams.cupV1 : teamsOf(db, kind)),
    };
    if ((kind === 'cup' || kind === 'liga') && big24(db)) {
      const k = V5[kind];
      Object.assign(comp, { rules: 'v5', overs: V5.overs, maxOversPerBowler: V5.maxOversPerBowler, secondOverPenalty: V5.secondOverPenalty, tiredOnce: true,
        wicketFactor: k.wicketFactor, scoring: k.scoring, maxBallsPerBatter: k.maxBallsPerBatter });
    }
    let n = 0;
    const fx = (stage, round, home, away, extra) => ({ id: `${comp.id}-m${++n}`, stage, round, home, away, pitch: pickPitch(r), matchId: null, result: null, ...(extra || {}) });
    if (kind === 'liga') {
      const dv = ligaDivisions(db);
      comp.divisions = { 1: dv[1], 2: dv[2], 3: dv[3] };
      comp.divisionsFrom = dv.from;
      comp.seededBy = dv.seededBy || null;
      const ds = dv[4] ? [1, 2, 3, 4] : [1, 2, 3];
      if (dv[4]) comp.divisions[4] = dv[4];
      const rr = {}; for (const d of ds) rr[d] = roundRobin(shuffle(dv[d], r));
      for (let rd = 0; rd < rr[1].length; rd++) for (const d of ds) for (const [a, b] of rr[d][rd]) comp.fixtures.push(fx('league', rd + 1, a, b, { div: d }));
    } else if (kind === 'league' && cfg.format === 'div') {
      const dv = divisionsFor(db);
      comp.divisions = { 1: dv[1], 2: dv[2] };
      comp.playoffs = 2;
      comp.divisionsFrom = dv.from;
      comp.seededBy = dv.seededBy || null;
      const rr = { 1: roundRobin(shuffle(dv[1], r)), 2: roundRobin(shuffle(dv[2], r)) };
      for (let rd = 0; rd < 7; rd++) for (const d of [1, 2]) for (const [a, b] of rr[d][rd]) comp.fixtures.push(fx('league', rd + 1, a, b, { div: d }));
    } else if (kind === 'league') {
      const ids = shuffle(db.teams.league.map(t => t.id), r);
      roundRobin(ids).forEach((games, ri) => games.forEach(([a, b]) => comp.fixtures.push(fx('league', ri + 1, a, b))));
    } else if (comp.format === 'v3' || comp.format === 'v4') {
      // v3: 7 groups of 3 (one club rests each matchday). v4: 6 groups of 4. Everyone plays everyone in the group.
      const ids = shuffle(teamsOf(db, 'cup').map(t => t.id), r);
      const [letters, size] = comp.format === 'v4' ? ['ABCDEF', 4] : ['ABCDEFG', 3];
      comp.groups = {};
      letters.split('').forEach((g, gi) => { comp.groups[g] = ids.slice(gi * size, gi * size + size); });
      const perGroup = Object.fromEntries(Object.entries(comp.groups).map(([g, t]) => [g, roundRobin(t)]));
      for (let md = 0; md < 3; md++) {
        for (const g of Object.keys(comp.groups)) for (const [a, b] of perGroup[g][md]) comp.fixtures.push(fx('group', md + 1, a, b, { group: g }));
      }
    } else {
      // 5 groups of 4, everyone plays everyone in the group (6 matches per group)
      const ids = shuffle(teamsOf(db, 'cup').map(t => t.id), r);
      comp.groups = {};
      'ABCDE'.split('').forEach((g, gi) => { comp.groups[g] = ids.slice(gi * 4, gi * 4 + 4); });
      const perGroup = Object.fromEntries(Object.entries(comp.groups).map(([g, t]) => [g, roundRobin(t)]));
      for (let md = 0; md < 3; md++) {
        for (const g of Object.keys(comp.groups)) for (const [a, b] of perGroup[g][md]) comp.fixtures.push(fx('group', md + 1, a, b, { group: g }));
      }
    }
    comp._n = n;
    db.competitions.push(comp);
    return comp;
  }

  function addFixture(comp, stage, round, home, away, extra) {
    comp._n = (comp._n || comp.fixtures.length) + 1;
    const pitches = ['balanced', 'flat', 'green', 'dusty', 'balanced'];
    const f = { id: `${comp.id}-m${comp._n}`, stage, round, home, away, pitch: pitches[comp._n % pitches.length], matchId: null, result: null, ...(extra || {}) };
    comp.fixtures.push(f);
    return f;
  }

  // ---------------- Standings ----------------
  function table(db, comp, teamIds, filterFn) {
    const rows = {};
    for (const id of teamIds) rows[id] = { id, p: 0, w: 0, l: 0, t: 0, pts: 0, rf: 0, bf: 0, ra: 0, ba: 0, nrr: 0 };
    for (const f of comp.fixtures) {
      if (!f.result || !filterFn(f)) continue;
      const R = f.result;
      for (const side of [f.home, f.away]) {
        const me = rows[side]; if (!me) continue;
        const opp = side === f.home ? f.away : f.home;
        me.p++;
        if (R.winner === side && !R.superOverTie) { me.w++; me.pts += 2; }
        else if (R.tie) { me.t++; me.pts += 1; }
        else me.l++;
        me.rf += R.runs[side]; me.bf += R.ballsNRR[side];
        me.ra += R.runs[opp]; me.ba += R.ballsNRR[opp];
      }
    }
    const list = Object.values(rows);
    for (const x of list) x.nrr = (x.bf ? x.rf * 6 / x.bf : 0) - (x.ba ? x.ra * 6 / x.ba : 0);
    list.sort((a, b) => b.pts - a.pts || b.nrr - a.nrr || b.w - a.w || a.id.localeCompare(b.id));
    return list;
  }
  const leagueTable = (db, comp) => table(db, comp, db.teams.league.map(t => t.id), f => f.stage === 'league');
  const divTable = (db, comp, d) => table(db, comp, comp.divisions[d], f => f.stage === 'league' && f.div === d);
  const groupTable = (db, comp, g) => table(db, comp, comp.groups[g], f => f.stage === 'group' && f.group === g);
  const round2Table = (db, comp, g) => table(db, comp, comp.groups2[g], f => f.stage === 'R2' && f.group === g);

  // ---------------- Qualification race ----------------
  // Every way the remaining matches of a group / division can end (each match 50/50; with more than
  // 14 matches left, 6000 random runs). Teams level on points are split by their current net run rate.
  //   zone: { top: K } (finish in the top K) — returns per team: chance %, status, what they need.
  function race(rows, remaining, top, bottom) {
    const ids = rows.map(r => r.id), n = ids.length;
    const base = Object.fromEntries(rows.map(r => [r.id, r.pts]));
    const nrr = Object.fromEntries(rows.map(r => [r.id, r.nrr]));
    const k = remaining.length;
    const out = Object.fromEntries(ids.map(id => [id, { in: 0, down: 0, total: 0, sureIn: true, canIn: false, sureDown: true, canDown: false,
      winAll: { total: 0, sureIn: true, canIn: false }, loseCan: false, nrrTie: false, rivals: new Set(), rivalNrr: -Infinity, winSureSome: false,
      sureMasks: [], tieMasks: [], canMasks: [] }]));
    const mine = Object.fromEntries(ids.map(id => [id, remaining.filter(f => f.home === id || f.away === id)]));
    const evalOutcome = (winners, mask) => {
      const pts = { ...base };
      winners.forEach(w => { pts[w] += 2; });
      for (const id of ids) {
        const o = out[id];
        const above = ids.filter(x => x !== id && pts[x] > pts[id]).length;       // ahead whatever the NRR
        const level = ids.filter(x => x !== id && pts[x] === pts[id]).length;
        const sureInHere = above + level < top, canInHere = above < top;
        // level on points at the cut-off: the spots left are shared (net run rate decides)
        o.total++; o.in += sureInHere ? 1 : canInHere ? (top - above) / (level + 1) : 0;
        if (!sureInHere) o.sureIn = false;
        if (canInHere) o.canIn = true;
        if (canInHere && !sureInHere) o.nrrTie = true;
        if (bottom) {
          const below = ids.filter(x => x !== id && pts[x] < pts[id]).length;
          o.down += below + level < bottom ? 1 : below < bottom ? (bottom - below) / (level + 1) : 0;
          if (below + level >= bottom) o.sureDown = false;          // could finish above the drop zone
          if (below < bottom) o.canDown = true;
        }
        const wonAll = mine[id].every(f => winners[remaining.indexOf(f)] === id);
        if (wonAll) {
          o.winAll.total++; if (!sureInHere) o.winAll.sureIn = false; if (canInHere) o.winAll.canIn = true;
          if (sureInHere) o.winSureSome = true;
          if (mask !== undefined) { if (sureInHere) o.sureMasks.push(mask); else if (canInHere) o.tieMasks.push(mask); }
          // won, but level on points at the cut-off: who would they have to beat on net run rate?
          if (canInHere && !sureInHere) {
            // level with these teams for (top - above) spots: they must finish above the team in the last of those spots
            const lv = ids.filter(x => x !== id && pts[x] === pts[id]).sort((a, b) => nrr[b] - nrr[a]);
            const thr = lv[top - above - 1];
            if (thr && (o.needNrr === undefined || nrr[thr] < o.needNrr)) { o.needNrr = nrr[thr]; o.needRival = thr; }
            lv.forEach(x => o.rivals.add(x));
          }
        }
        else if (canInHere) o.loseCan = true;
        if (mask !== undefined && canInHere) o.canMasks.push(mask);
      }
    };
    if (k <= 14) {
      for (let mask = 0; mask < (1 << k); mask++) evalOutcome(remaining.map((f, i) => (mask >> i) & 1 ? f.home : f.away), mask);
    } else {
      for (let s = 0; s < 6000; s++) evalOutcome(remaining.map(f => Math.random() < 0.5 ? f.home : f.away));
      // with sampling, "sure" and "can't" only from points that are mathematically out of reach
      for (const id of ids) {
        const maxPts = base[id] + 2 * mine[id].length;
        const o = out[id];
        o.sureIn = false; o.sureDown = false;
        o.canIn = ids.filter(x => x !== id && base[x] > maxPts).length < top;
        o.winAll.sureIn = false;
      }
    }
    // other matches that end the same way in every one of these outcomes = results the team needs
    const fixed = (masks, id) => {
      if (!masks.length) return null;
      const need = [];
      remaining.forEach((f, i) => {
        if (f.home === id || f.away === id) return;
        const bit = (masks[0] >> i) & 1;
        if (masks.every(m => ((m >> i) & 1) === bit)) need.push({ winner: bit ? f.home : f.away, loser: bit ? f.away : f.home });
      });
      return need;
    };
    const res = {};
    for (const id of ids) {
      const o = out[id];
      const left = mine[id];
      res[id] = {
        chance: Math.round(100 * o.in / o.total),
        status: o.sureIn ? 'in' : !o.canIn ? 'out' : 'race',
        down: bottom ? (o.sureDown ? 'down' : !o.canDown ? 'safe' : Math.round(100 * o.down / o.total)) : null,
        left: left.map(f => f.home === id ? f.away : f.home),
        winAllSure: left.length && o.winAll.sureIn,
        winAllCan: left.length && o.winAll.canIn,
        loseCan: o.loseCan,
        nrr: o.nrrTie,
        rivals: [...o.rivals], rivalNrr: o.needNrr, rival: o.needRival, winSureSome: o.winSureSome,
        sureIf: fixed(o.sureMasks, id),    // winning their own matches + these results = through for sure
        tieIf: fixed(o.tieMasks, id),      // ... or these results = level on points, net run rate decides
        needsIf: fixed(o.canMasks, id),    // results needed in every way they can still go through
      };
    }
    return { teams: res, matchesLeft: k, exact: k <= 14 };
  }

  // Smallest win that takes a team's net run rate above `target` in its last match.
  //   Batting first: they score `par` in full overs, the opponents fall short by R runs (full overs).
  //   Chasing: the opponents score `par`, they reach par+1 with balls to spare.
  function nrrMargin(row, B, par, target) {
    const after = (rf, bf, ra, ba) => rf * 6 / bf - ra * 6 / ba;
    // batting first: NRR grows by R / (overs bowled) for every run the opponents fall short
    const base = after(row.rf + par, row.bf + B, row.ra + par, row.ba + B);
    const perRun = 6 / (row.ba + B);
    let runs = Math.floor((target - base) / perRun) + 1;
    if (runs < 1) runs = 1;
    const runsOk = runs < par;
    // chasing: fewer balls used = higher NRR
    let spare = null;
    for (let s = 0; s < B; s++) {
      if (after(row.rf + par + 1, row.bf + (B - s), row.ra + par, row.ba + B) > target) { spare = s; break; }
    }
    return { runs: runsOk ? runs : null, spare };
  }

  function raceFor(db, comp, scope) {
    let rows, remaining, top, bottom = 0;
    if (scope.type === 'group') { rows = groupTable(db, comp, scope.g); remaining = comp.fixtures.filter(f => f.stage === 'group' && f.group === scope.g && !f.result); top = 2; }
    else if (scope.type === 'thirds') return null;
    else if (scope.type === 'r2') { rows = round2Table(db, comp, scope.g); remaining = comp.fixtures.filter(f => f.stage === 'R2' && f.group === scope.g && !f.result); top = 2; }
    else {
      rows = divTable(db, comp, scope.d); remaining = comp.fixtures.filter(f => f.stage === 'league' && f.div === scope.d && !f.result);
      if (comp.kind === 'liga') {
        // Städteliga: the title race (table-only seasons) or the race for the semifinals, plus the relegation fight
        top = comp.tableOnly ? 1 : 4;
        const ch = ligaChangeover(db, comp);
        bottom = comp.divisions[4] ? (scope.d < 4 ? 1 : 0) : ch === 'to8' ? 0 : ch ? (scope.d === 1 ? 1 : 0) : (scope.d < 3 ? 2 : 0);
      }
      else { top = scope.d === 1 ? 4 : 2; bottom = scope.d === 1 ? 2 : 0; }
    }
    if (!remaining.length) return null;
    const r = { ...race(rows, remaining, top, bottom), top, bottom, order: rows.map(x => x.id) };
    // How big a win lifts a team above its rivals on net run rate (only with one match left)
    const played = db.matches.filter(m => m.compId === comp.id);
    const firsts = played.map(m => m.innings[0] && m.innings[0].runs).filter(x => x != null);
    const par = firsts.length ? Math.round(firsts.reduce((a, b) => a + b, 0) / firsts.length) : comp.overs * 10;
    for (const row of rows) {
      const t = r.teams[row.id];
      if (!r.exact || t.left.length !== 1 || !t.rivals.length) continue;
      if (t.rival === undefined) continue;
      t.margin = nrrMargin(row, comp.overs * 6, par, t.rivalNrr);
      t.margin.par = par;
      t.rivalPlays = remaining.some(f => f.home === t.rival || f.away === t.rival);
    }
    return r;
  }

  // ---------------- All-time records ----------------
  // Single-match records from every competition match, plus career records.
  // Each record has a `score` (higher = better) so a new record is simply a higher score.
  function allTimeRecords(db) {
    const pm = playerMap(db);
    const R = {};
    const put = (key, label, score, data) => { if (!R[key] || score > R[key].score) R[key] = { key, label, score, ...data }; };
    const kindOf = m => (m.comp === 'liga' ? 'cup' : m.comp);
    for (const m of db.matches) {
      if (!m.compId) continue;
      const main = m.innings.filter(I => !I.superOver);
      const base = { match: m.id, comp: m.compName, season: m.season, kind: kindOf(m) };
      main.forEach((I, k) => {
        put('highTotal', 'Highest total', I.runs * 1000 - I.balls, { ...base, val: `${I.runs}/${I.wkts}`, team: I.team, sub: `${E.oversStr(I.balls)} ov` });
        const lost = k === 0 || m.winner !== I.team;
        if (lost && (k === 0 ? I.balls >= (m.overs || 5) * 6 || I.wkts >= I.batting.length + I.dnb.length : true))
          put('lowTotal', 'Lowest total', -I.runs * 1000 + I.balls, { ...base, val: `${I.runs}/${I.wkts}`, team: I.team, sub: `${E.oversStr(I.balls)} ov` });
        for (const b of I.batting) {
          put('topScore', 'Highest score', b.r * 1000 - b.b, { ...base, val: `${b.r}${b.out ? '' : '*'}`, pid: b.pid, team: I.team, sub: `${b.b} balls` });
          for (const n of [30, 50]) {
            const balls = b['b' + n] || (b.r >= n ? b.b : null);
            if (balls) put('fast' + n, n === 50 ? 'Fastest fifty' : 'Fastest thirty', -balls * 1000 + b.r, { ...base, val: `${balls} balls`, pid: b.pid, team: I.team, sub: `${b.r}${b.out ? '' : '*'} in the innings` });
          }
          if (b.s6) put('sixesInn', 'Most sixes in an innings', b.s6 * 1000 + b.r, { ...base, val: b.s6, pid: b.pid, team: I.team, sub: `${b.r}${b.out ? '' : '*'} (${b.b})` });
        }
        for (const p of I.parts || []) if (p.p.length === 2) {
          put('partnership', 'Highest partnership', p.r * 1000 - p.b, { ...base, val: `${p.r}${p.no ? '*' : ''} (${p.b})`, pid: p.p[0], pid2: p.p[1], team: I.team });
        }
        const opp = main[1 - k];
        for (const w of I.bowling) put('bestBowl', 'Best bowling', w.w * 1000 - w.r, { ...base, val: `${w.w}/${w.r}`, pid: w.pid, team: opp ? opp.team : null, sub: `${E.oversStr(w.balls)} ov` });
      });
      if (main.length === 2 && m.winner && !(m.superOvers && m.superOvers.length)) {
        const [a, b] = main;
        if (m.winner === b.team) {
          put('highChase', 'Highest chase', b.runs * 1000 - b.balls, { ...base, val: `${b.runs}/${b.wkts}`, team: b.team, sub: `chasing ${a.runs + 1}`, opp: a.team });
          const left = (m.overs || 5) * 6 - b.balls;
          put('winBalls', 'Biggest win (balls left)', left * 100 - b.wkts, { ...base, val: `${left} balls`, team: b.team, opp: a.team, sub: `${b.runs}/${b.wkts} chasing ${a.runs + 1}` });
        } else put('winRuns', 'Biggest win (runs)', (a.runs - b.runs) * 1000, { ...base, val: `${a.runs - b.runs} runs`, team: a.team, opp: b.team, sub: `${a.runs}/${a.wkts} v ${b.runs}/${b.wkts}` });
      }
    }
    // career records
    for (const [pid, st] of Object.entries(db.stats || {})) {
      const a = st.all; if (!a) continue;
      if (a.runs) put('careerRuns', 'Most career runs', a.runs * 1000 - a.inn, { val: a.runs, pid, sub: `${a.mat} matches`, career: true });
      if (a.wkts) put('careerWkts', 'Most career wickets', a.wkts * 1000 - a.mat, { val: a.wkts, pid, sub: `${a.mat} matches`, career: true });
      if (a.s6) put('careerSixes', 'Most career sixes', a.s6 * 1000 - a.mat, { val: a.s6, pid, sub: `${a.mat} matches`, career: true });
      if (a.motm) put('careerPom', 'Most Player of the Match', a.motm * 1000 - a.mat, { val: a.motm, pid, sub: `${a.mat} matches`, career: true });
    }
    return R;
  }
  // Records of one city club: its best and worst moments in the Städteliga and the Städtepokal.
  // Each entry carries the match so the card can open its scorecard.
  function clubRecords(db, id) {
    const R = {};
    const put = (key, score, data) => { if (!R[key] || score > R[key].score) R[key] = { key, score, ...data }; };
    const rec = { all: { p: 0, w: 0, l: 0 }, liga: { p: 0, w: 0, l: 0 }, cup: { p: 0, w: 0, l: 0 } };
    let streak = 0, best = null, cur = null;
    const ms = db.matches.filter(m => (m.comp === 'liga' || m.comp === 'cup') && m.innings.some(I => I.team === id))
      .sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    for (const m of ms) {
      const main = m.innings.filter(I => !I.superOver);
      const k = main.findIndex(I => I.team === id);
      const us = main[k], them = main[1 - k];
      if (!us) continue;
      const base = { match: m.id, comp: m.compName, kind: m.comp, season: m.season, opp: them ? them.team : null };
      const won = m.winner === id;
      for (const r of [rec.all, rec[m.comp]]) { r.p++; if (won) r.w++; else if (m.winner) r.l++; }
      if (won) { streak++; if (!cur) cur = { from: m }; cur.to = m; if (!best || streak > best.n) best = { n: streak, from: cur.from, to: m }; }
      else { streak = 0; cur = null; }
      put('highTotal', us.runs * 1000 - us.balls, { ...base, val: `${us.runs}/${us.wkts}`, sub: `${E.oversStr(us.balls)} ov` });
      const lostOrFirst = k === 0 || !won;
      if (lostOrFirst && (k === 0 ? us.balls >= (m.overs || 5) * 6 || us.wkts >= us.batting.length + us.dnb.length : true))
        put('lowTotal', -us.runs * 1000 + us.balls, { ...base, val: `${us.runs}/${us.wkts}`, sub: `${E.oversStr(us.balls)} ov` });
      for (const b of us.batting) {
        put('topScore', b.r * 1000 - b.b, { ...base, val: `${b.r}${b.out ? '' : '*'}`, pid: b.pid, sub: `${b.b} balls` });
        if (b.s6) put('sixesInn', b.s6 * 1000 + b.r, { ...base, val: `${b.s6} sixes`, pid: b.pid, sub: `${b.r}${b.out ? '' : '*'} (${b.b})` });
      }
      for (const pt of us.parts || []) if (pt.p.length === 2) put('partnership', pt.r * 1000 - pt.b, { ...base, val: `${pt.r}${pt.no ? '*' : ''} (${pt.b})`, pid: pt.p[0], pid2: pt.p[1] });
      if (them) for (const w of them.bowling) put('bestBowl', w.w * 1000 - w.r, { ...base, val: `${w.w}/${w.r}`, pid: w.pid, sub: `${E.oversStr(w.balls)} ov` });
      if (main.length === 2 && m.winner && !(m.superOvers && m.superOvers.length)) {
        const [a, b] = main;
        if (m.winner === b.team) {
          const left = (m.overs || 5) * 6 - b.balls;
          if (won) {
            put('highChase', b.runs * 1000 - b.balls, { ...base, val: `${b.runs}/${b.wkts}`, sub: `chasing ${a.runs + 1}` });
            put('winBalls', left * 100 - b.wkts, { ...base, val: `${left} balls left`, sub: `${b.runs}/${b.wkts} chasing ${a.runs + 1}` });
          } else put('lossBalls', left * 100 - b.wkts, { ...base, val: `${left} balls left`, sub: `${b.runs}/${b.wkts} chasing ${a.runs + 1}` });
        } else if (won) put('winRuns', (a.runs - b.runs) * 1000, { ...base, val: `${a.runs - b.runs} runs`, sub: `${a.runs}/${a.wkts} v ${b.runs}/${b.wkts}` });
        else put('lossRuns', (a.runs - b.runs) * 1000, { ...base, val: `${a.runs - b.runs} runs`, sub: `${a.runs}/${a.wkts} v ${b.runs}/${b.wkts}` });
      }
    }
    return { R, rec, streak: best, current: streak };
  }
  const CLUB_RECORD_ORDER = [['highTotal', 'Highest total'], ['lowTotal', 'Lowest total'], ['highChase', 'Highest chase'], ['winRuns', 'Biggest win (runs)'], ['winBalls', 'Biggest win (balls left)'], ['lossRuns', 'Heaviest defeat (runs)'], ['lossBalls', 'Heaviest defeat (balls left)'], ['topScore', 'Highest score'], ['bestBowl', 'Best bowling'], ['partnership', 'Highest partnership'], ['sixesInn', 'Most sixes in an innings']];

  const RECORD_ORDER = ['highTotal', 'highChase', 'lowTotal', 'winRuns', 'winBalls', 'topScore', 'partnership', 'fast50', 'fast30', 'sixesInn', 'bestBowl', 'careerRuns', 'careerWkts', 'careerSixes', 'careerPom'];
  // Records that a new match broke: a single-match record now held by that match, or a career record with a new holder
  function brokenRecords(before, after, matchId) {
    const out = [];
    for (const k of RECORD_ORDER) {
      const a = after[k], b = before[k];
      if (!a || !b || a.score <= b.score) continue;
      if (a.career ? a.pid !== b.pid : a.match === matchId) out.push({ ...a, prev: b });
    }
    return out;
  }

  // Titles won by each club (and by the states in the old Länderliga)
  function trophyCabinet(db) {
    const T = {};
    const add = (kind, id, what, season) => { const k = `${kind}:${id}`; (T[k] = T[k] || { kind, id, items: [] }).items.push({ what, season }); };
    const win = f => f && f.result && f.result.winner;
    for (const c of db.competitions.filter(x => x.status === 'complete')) {
      if (c.kind === 'cup') { const w = win(c.fixtures.find(f => f.stage === 'F')); if (w) add('cup', w, 'Städtepokal', c.season); }
      else if (c.kind === 'liga') {
        for (const d of ligaDivs(c)) { const f = ligaFinal(c, d); if (win(f)) add('cup', win(f), d === 1 ? 'Städteliga' : `${d}. Liga`, c.season); }
      } else if (c.kind === 'league') {
        const w = win(c.fixtures.find(f => f.stage === 'F')); if (w) add('league', w, 'Länderliga', c.season);
        const w2 = win(c.fixtures.find(f => f.stage === 'F2')); if (w2) add('league', w2, '2. Liga', c.season);
      }
    }
    const weight = it => (it.what === 'Städtepokal' || it.what === 'Städteliga' || it.what === 'Länderliga' ? 10 : 3);
    return Object.values(T).map(t => ({ ...t, score: t.items.reduce((s, it) => s + weight(it), 0) })).sort((a, b) => b.score - a.score || b.items.length - a.items.length);
  }

  // ---------------- Derbies ----------------
  const DERBIES = [
    ['hamburg', 'bremen', 'Nordderby'], ['koeln', 'duesseldorf', 'Rheinderby'], ['dortmund', 'koeln', 'NRW-Derby'],
    ['muenchen', 'nuernberg', 'Bayern-Derby'], ['leipzig', 'dresden', 'Sachsenderby'], ['frankfurt', 'mainz', 'Rhein-Main-Derby'],
    ['stuttgart', 'mannheim', 'Südwest-Derby'], ['berlin', 'potsdam', 'Hauptstadtderby'], ['rostock', 'kiel', 'Ostseederby'],
    ['magdeburg', 'erfurt', 'Mitteldeutsches Derby'], ['hannover', 'bremen', 'Niedersachsen-Derby'], ['saarbruecken', 'mainz', 'Saar-Pfalz-Derby'],
    ['wiesbaden', 'mainz', 'Landeshauptstadt-Derby'], ['jena', 'erfurt', 'Thüringen-Derby'], ['braunschweig', 'hannover', 'Niedersachsen-Derby'],
  ];
  function derbyOf(a, b) {
    const d = DERBIES.find(([x, y]) => (x === a && y === b) || (x === b && y === a));
    return d ? d[2] : null;
  }
  // all Städteliga/Städtepokal matches between two clubs
  function headToHead(db, a, b) {
    const ms = db.matches.filter(m => (m.comp === 'cup' || m.comp === 'liga') && m.teams.includes(a) && m.teams.includes(b));
    return { played: ms.length, a: ms.filter(m => m.winner === a).length, b: ms.filter(m => m.winner === b).length, last: ms[ms.length - 1] || null, list: ms };
  }

  // ---------------- Team of the Round ----------------
  // After each round of the Städteliga (all three divisions) and each Städtepokal round:
  // the best 6 by Player of the Match points: 2 batters, 2 all-rounders, 2 bowlers.
  function roundsOf(db, comp) {
    const out = [];
    const key = f => (['league', 'group', 'R2'].includes(f.stage) ? `${f.stage}|${f.round}` : f.stage);
    for (const f of comp.fixtures) { const k = key(f); let r = out.find(x => x.key === k); if (!r) out.push(r = { key: k, stage: f.stage, round: f.round, fx: [] }); r.fx.push(f); }
    const lbl = r => r.stage === 'league' ? `Round ${r.round}` : r.stage === 'group' ? `Group matchday ${r.round}` : r.stage === 'R2' ? `Second round, round ${r.round}` : (STAGE_LABEL[r.stage] || r.stage);
    return out.map(r => ({ ...r, done: r.fx.every(f => f.result), label: lbl(r) }));
  }
  function pickSix(db, race) {
    const pm = playerMap(db), team = [];
    for (const role of ['bat', 'ar', 'bowl']) team.push(...race.filter(x => pm[x.pid] && pm[x.pid].role === role).slice(0, 2));
    for (const x of race) { if (team.length >= 6) break; if (!team.includes(x)) team.push(x); }
    const ro = { bat: 0, ar: 1, bowl: 2 };
    return team.sort((a, b) => ro[pm[a.pid].role] - ro[pm[b.pid].role] || b.points - a.points);
  }
  let totrCache = { db: null, n: -1, map: {} };
  function teamOfRound(db, comp, roundKey) {
    const ck = db.matches.length + ':' + comp.id + ':' + roundKey;
    if (totrCache.db !== db || totrCache.n !== db.matches.length) totrCache = { db, n: db.matches.length, map: {} };
    if (ck in totrCache.map) return totrCache.map[ck];
    const r = roundsOf(db, comp).find(x => x.key === roundKey);
    if (!r || !r.done) return (totrCache.map[ck] = null);
    const ids = new Set(r.fx.map(f => f.matchId));
    const ms = db.matches.filter(m => ids.has(m.id));
    const clubOf = {};
    for (const t of squadsFor(db, comp)) for (const pid of t.players) clubOf[pid] = t.id;
    const players = pickSix(db, raceOf(db, ms)).map(x => ({ ...x, club: clubOf[x.pid] }));
    return (totrCache.map[ck] = { comp, round: r, players, star: players.slice().sort((a, b) => b.points - a.points)[0] || null });
  }
  // how often each player made a Team of the Round
  function totrCounts(db) {
    const out = {};
    for (const c of db.competitions.filter(x => x.kind === 'liga' || x.kind === 'cup')) for (const r of roundsOf(db, c)) {
      if (!r.done) continue;
      const T = teamOfRound(db, c, r.key); if (!T) continue;
      for (const p of T.players) out[p.pid] = (out[p.pid] || 0) + 1;
    }
    return out;
  }

  // ---------------- Match report ----------------
  // A short newspaper-style report written from the scorecard.
  function matchReport(db, m) {
    const pm = playerMap(db), kind = m.comp === 'liga' ? 'cup' : m.comp;
    const tn = id => { const t = teamOf(db, kind, id); return t ? t.name : id; };
    const pn = pid => (pm[pid] ? pm[pid].name : pid);
    const main = m.innings.filter(I => !I.superOver);
    if (main.length < 2) return null;
    const [a, b] = main;
    const derby = derbyOf(m.teams[0], m.teams[1]);
    const pick = (arr, seed) => arr[Math.abs([...String(m.id + seed)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)) % arr.length];
    const topBat = I => I.batting.slice().sort((x, y) => y.r - x.r || x.b - y.b)[0];
    const topBowl = I => I.bowling.slice().sort((x, y) => y.w - x.w || x.r - y.r)[0];
    const fig = w => `${w.w}/${w.r}`;
    const sc = (bb) => `${bb.r}${bb.out ? '' : '*'} off ${bb.b}`;
    if (!m.winner) {
      return { headline: `${derby ? derby + ': ' : ''}${tn(a.team)} and ${tn(b.team)} can't be separated`, body: `Both sides finished on ${a.runs}. ${pn(topBat(a).pid)} top-scored with ${sc(topBat(a))} for ${tn(a.team)}.` };
    }
    const W = m.winner, L = m.teams.find(t => t !== W);
    const wInn = main.find(I => I.team === W), lInn = main.find(I => I.team === L);
    const so = m.superOvers && m.superOvers.length;
    let how, margin;
    if (so) { how = 'super'; margin = 'in a Super Over'; }
    else if (a.runs === b.runs) { how = 'super'; margin = 'on the tie-break'; }
    else if (a.team === W) { const d = a.runs - b.runs; how = d >= 25 ? 'big' : d <= 5 ? 'close' : 'normal'; margin = `by ${d} run${d === 1 ? '' : 's'}`; }
    else { const left = (m.overs || 5) * 6 - b.balls; how = left >= 10 ? 'big' : left <= 1 ? 'close' : 'normal'; margin = left === 0 ? 'off the last ball' : `with ${left} ball${left === 1 ? '' : 's'} to spare`; }
    const hero = m.motm, heroBat = [a, b].flatMap(I => I.batting).find(x => x.pid === hero), heroBowl = [a, b].flatMap(I => I.bowling).find(x => x.pid === hero);
    const hb = heroBat && heroBat.r >= 20 ? `${heroBat.r}${heroBat.out ? '' : '*'}` : '', hw = heroBowl && heroBowl.w >= 2 ? fig(heroBowl) : '';
    const heroLine = hb && hw ? `${pn(hero)}'s ${hb} and ${hw}` : hb || hw ? `${pn(hero)}'s ${hb || hw}` : pn(hero);
    const verb = { big: ['thrash', 'crush', 'cruise past', 'brush aside'], close: ['edge', 'squeeze past', 'pip', 'survive against'], normal: ['beat', 'see off', 'get the better of', 'defeat'], super: ['beat', 'edge'] }[how];
    const headline = `${derby ? derby + ': ' : ''}${heroLine} ${how === 'close' || how === 'super' ? 'decides it as' : 'leads the way as'} ${tn(W)} ${pick(verb, 'v')} ${tn(L)}`;
    const s = [];
    const tb = topBat(a), tw = topBowl(b);
    s.push(`${tn(a.team)} made ${a.runs}/${a.wkts}${tb && tb.r >= 15 ? `, ${pn(tb.pid)} top-scoring with ${sc(tb)}` : ''}${tw && tw.w >= 2 ? ` while ${pn(tw.pid)} took ${fig(tw)}` : ''}.`);
    const cb = topBat(b), cw = topBowl(a);
    if (b.team === W && a.runs !== b.runs && !so) s.push(`${tn(b.team)} chased it down ${margin}${cb && cb.r >= 15 ? `, led by ${pn(cb.pid)} (${sc(cb)})` : ''}.`);
    else if (b.team === W) s.push(`${tn(b.team)} finished level on ${b.runs} and won ${margin}.`);
    else s.push(`In reply ${tn(b.team)} ${so || a.runs === b.runs ? `finished level and lost ${margin}` : `reached ${b.runs}/${b.wkts}`}${cb && cb.r >= 15 ? ` despite ${pn(cb.pid)}'s ${cb.r}${cb.out ? '' : '*'}` : ''}${cw && cw.w >= 2 ? `, with ${pn(cw.pid)} taking ${fig(cw)}` : ''}.`);
    const best = (wInn.parts || []).slice().sort((x, y) => y.r - x.r)[0];
    if (best && best.r >= 25 && best.p.length === 2) s.push(`The key stand: ${pn(best.p[0])} and ${pn(best.p[1])} put on ${best.r} in ${best.b} balls.`);
    if (derby) {
      const h = headToHead(db, W, L);
      s.push(h.a === h.b ? `The ${derby} is level at ${h.a}–${h.b}.` : `${tn(h.a > h.b ? W : L)} lead the ${derby} ${Math.max(h.a, h.b)}–${Math.min(h.a, h.b)}.`);
    }
    return { headline, body: s.join(' ') };
  }

  // ---------------- Batter v bowler ----------------
  function playerHeadToHead(db, pid) {
    const asBat = {}, asBowl = {};
    let n = 0;
    for (const m of db.matches) for (const I of m.innings) for (const [bat, bowl, r, b, o] of I.vs || []) {
      if (bat === pid) { const x = asBat[bowl] || (asBat[bowl] = { r: 0, b: 0, o: 0 }); x.r += r; x.b += b; x.o += o; n++; }
      if (bowl === pid) { const x = asBowl[bat] || (asBowl[bat] = { r: 0, b: 0, o: 0 }); x.r += r; x.b += b; x.o += o; n++; }
    }
    const list = o => Object.entries(o).map(([id, v]) => ({ id, ...v })).sort((x, y) => y.b - x.b || y.o - x.o);
    return { asBat: list(asBat), asBowl: list(asBowl), any: n > 0 };
  }


  // ---------------- Titles and feuds ----------------
  // Wrestling-style belts, worked out from every Städteliga and Städtepokal match in the order they were played
  // (nothing is stored, so every device agrees). A belt is only on the line when its holder's club plays.
  //   bat:  the holder loses it to an opponent who scores more runs than him in that match
  //   bowl: ... to an opponent who takes more wickets (same wickets: fewer runs given)
  //   club: ... to any club that beats the holders
  //   tag:  the two batters hold it together; a bigger partnership by the opponents in that match takes it
  // Feud: a bowler gets the same batter out twice. It ends when the batter takes 20 runs off him (batter wins)
  // or is out to him twice more (bowler wins).
  const BELTS = [['bat', 'Batting Title'], ['bowl', 'Bowling Title'], ['club', 'Club Title'], ['tag', 'Tag Team Titles']];
  const FEUD = { start: 2, runs: 20, outs: 2 };
  let titlesCache = null;
  function titlesOf(db) {
    const ms = (db.matches || []).filter(m => (m.comp === 'liga' || m.comp === 'cup') && m.teams && m.innings && m.innings.length >= 2);
    const key = ms.length + ':' + (ms.length ? ms[ms.length - 1].id : '');
    if (titlesCache && titlesCache.db === db && titlesCache.key === key) return titlesCache.val;
    const belts = {}; for (const [k, name] of BELTS) belts[k] = { key: k, name, cur: null, reigns: [] };
    const events = {}, pairs = {}, feuds = [];
    const ev = (m, e) => (events[m.id] = events[m.id] || []).push(e);
    for (const m of ms) {
      const meta = { id: m.id, date: m.date, compName: m.compName, season: m.season, stage: m.stage };
      const side = {}, runs = {}, wk = {}, best = {};
      for (const I of m.innings) {
        const other = m.teams.find(t => t !== I.team);
        for (const b of I.batting) { side[b.pid] = I.team; runs[b.pid] = (runs[b.pid] || 0) + b.r; }
        for (const x of I.dnb || []) side[x] = I.team;
        for (const b of I.bowling) { side[b.pid] = other; const w = wk[b.pid] || (wk[b.pid] = { w: 0, r: 0 }); w.w += b.w; w.r += b.r; }
        for (const pt of I.parts || []) if (pt.p && pt.p.length === 2 && (!best[I.team] || pt.r > best[I.team].r)) best[I.team] = { p: pt.p.slice(), r: pt.r };
      }
      const take = (k, holder, info) => {
        const B = belts[k], prev = B.cur;
        if (prev) prev.to = meta;
        B.cur = { holder, from: meta, to: null, defences: 0, wonFrom: prev ? prev.holder : null, ...info };
        B.reigns.push(B.cur);
        ev(m, { type: 'won', belt: k, holder, wonFrom: B.cur.wonFrom, info });
      };
      const keep = k => { belts[k].cur.defences++; ev(m, { type: 'kept', belt: k, holder: belts[k].cur.holder }); };
      // batting title
      const topRuns = t => Object.keys(runs).filter(p => side[p] === t).sort((a, b) => runs[b] - runs[a])[0];
      { const B = belts.bat, h = B.cur && B.cur.holder;
        if (!h) { const p = Object.keys(runs).sort((a, b) => runs[b] - runs[a])[0]; if (p) take('bat', p, { team: side[p], score: `${runs[p]}` }); }
        else if (side[h] !== undefined) {
          const o = topRuns(m.teams.find(t => t !== side[h])), mine = runs[h] || 0;
          if (o && runs[o] > mine) take('bat', o, { team: side[o], score: `${runs[o]} to ${mine}` }); else keep('bat');
        } }
      // bowling title
      const better = (a, b) => a.w > b.w || (a.w === b.w && a.w > 0 && a.r < b.r);
      const topBowl = t => Object.keys(wk).filter(p => side[p] === t).sort((a, b) => (wk[b].w - wk[a].w) || (wk[a].r - wk[b].r))[0];
      { const B = belts.bowl, h = B.cur && B.cur.holder;
        if (!h) { const p = Object.keys(wk).sort((a, b) => (wk[b].w - wk[a].w) || (wk[a].r - wk[b].r))[0]; if (p && wk[p].w > 0) take('bowl', p, { team: side[p], score: `${wk[p].w}/${wk[p].r}` }); }
        else if (side[h] !== undefined) {
          const o = topBowl(m.teams.find(t => t !== side[h])), mine = wk[h] || { w: 0, r: 0 };
          if (o && better(wk[o], mine)) take('bowl', o, { team: side[o], score: `${wk[o].w}/${wk[o].r} to ${mine.w}/${mine.r}` }); else keep('bowl');
        } }
      // club title
      { const B = belts.club, h = B.cur && B.cur.holder;
        if (!h) { if (m.winner) take('club', m.winner, {}); }
        else if (m.teams.includes(h)) { if (m.winner && m.winner !== h) take('club', m.winner, { score: m.result }); else keep('club'); } }
      // tag team titles
      { const B = belts.tag, h = B.cur && B.cur.holder;
        const pairRuns = (t, pr) => { let r = 0; for (const I of m.innings) if (I.team === t) for (const pt of I.parts || []) if (pt.p && pt.p.length === 2 && pt.p.includes(pr[0]) && pt.p.includes(pr[1])) r = Math.max(r, pt.r); return r; };
        if (!h) { const b = Object.values(best).sort((x, y) => y.r - x.r)[0]; if (b) take('tag', b.p, { team: side[b.p[0]], score: `${b.r}` }); }
        else {
          const s0 = side[h[0]], s1 = side[h[1]];
          if (s0 !== undefined && s1 !== undefined && s0 !== s1) {
            // the champions now play for different clubs: the titles are vacated, the best partnership of this match takes them
            ev(m, { type: 'vacated', belt: 'tag', holder: h }); B.cur.to = meta; B.cur.vacated = true; B.cur = null;
            const b = Object.values(best).sort((x, y) => y.r - x.r)[0]; if (b) take('tag', b.p, { team: side[b.p[0]], score: `${b.r}` });
          } else if (s0 !== undefined && s0 === s1) {
            const mine = pairRuns(s0, h), o = best[m.teams.find(t => t !== s0)];
            if (o && o.r > mine) take('tag', o.p, { team: side[o.p[0]], score: `${o.r} to ${mine}` }); else keep('tag');
          }
        } }
      // feuds
      const seen = new Set();
      for (const I of m.innings) for (const [bat, bowl, r, b, o] of I.vs || []) {
        const k = bowl + '|' + bat, P = pairs[k] || (pairs[k] = { outs: 0, feud: null });
        const F = P.feud;
        if (F) {
          F.runs += r; F.outs += o; if (!seen.has(k)) { F.matches++; seen.add(k); }
          if (F.runs >= FEUD.runs || F.outs >= FEUD.outs) {
            F.end = meta; F.winner = F.runs >= FEUD.runs ? 'bat' : 'bowl'; P.feud = null;
            ev(m, { type: 'feud-end', feud: F });
          }
        } else if (o) {
          P.outs += o;
          if (P.outs >= FEUD.start) {
            P.outs = 0;
            const nf = { bat, bowl, start: meta, end: null, winner: null, runs: 0, outs: 0, matches: 0, batTeam: side[bat], bowlTeam: side[bowl] };
            P.feud = nf; feuds.push(nf); seen.add(k);
            ev(m, { type: 'feud-start', feud: nf });
          }
        }
      }
    }
    const val = { belts, events, feuds, active: feuds.filter(f => !f.end), BELTS };
    titlesCache = { db, key, val };
    return val;
  }
  // what is on the line when these two clubs meet: belts held by either club's players (by their club now) and feuds between them
  function titlesAtStake(db, a, b) {
    const T = titlesOf(db), club = pid => { const p = db.players.find(x => x.id === pid); return p ? p.city : null; };
    const belts = [];
    for (const [k] of BELTS) {
      const c = T.belts[k].cur; if (!c) continue;
      const h = c.holder;
      const at = k === 'club' ? h : k === 'tag' ? (club(h[0]) === club(h[1]) ? club(h[0]) : null) : club(h);
      if (at === a || at === b) belts.push({ belt: k, holder: h, club: at });
    }
    const feuds = T.active.filter(f => { const x = club(f.bat), y = club(f.bowl); return (x === a && y === b) || (x === b && y === a); });
    return { belts, feuds };
  }

  // ---------------- Season ceremony ----------------
  // Everything handed out after the last match of a club season (Städteliga + Städtepokal).
  function statsOf(db, ms) {
    const out = {};
    for (const m of ms) {
      const pids = new Set();
      for (const I of m.innings) { I.batting.forEach(b => pids.add(b.pid)); I.dnb.forEach(x => pids.add(x)); I.bowling.forEach(b => pids.add(b.pid)); }
      for (const pid of pids) { out[pid] = out[pid] || blank(); addMatch(out[pid], m, pid); }
    }
    return out;
  }
  function raceOf(db, ms) {
    const total = {}, mats = {};
    for (const m of ms) {
      const { score } = impactScores(m.innings, m.winner);
      for (const pid in score) { total[pid] = (total[pid] || 0) + score[pid]; mats[pid] = (mats[pid] || 0) + 1; }
    }
    const st = statsOf(db, ms), pm = playerMap(db);
    return Object.entries(total).sort((a, b) => b[1] - a[1]).map(([pid, pts]) => {
      const s = st[pid] || blank();
      return { pid, name: pm[pid] ? pm[pid].name : pid, points: Math.round(pts), mat: mats[pid], runs: s.runs, balls: s.balls, hs: s.hs, hsNo: s.hsNo,
        wkts: s.wkts, ballsBowled: s.ballsBowled, rc: s.runsConceded, bestW: s.bestW, bestR: s.bestR, motm: s.motm, s6: s.s6 };
    });
  }
  const bestBatOf = race => race.filter(x => x.runs > 0).sort((a, b) => b.runs - a.runs || (b.runs / Math.max(1, b.balls)) - (a.runs / Math.max(1, a.balls)))[0] || null;
  const bestBowlOf = race => race.filter(x => x.wkts > 0).sort((a, b) => b.wkts - a.wkts || (a.rc / Math.max(1, a.ballsBowled)) - (b.rc / Math.max(1, b.ballsBowled)))[0] || null;
  const winnerOfF = f => f && f.result ? f.result.winner : null;
  const loserOfF = f => f && f.result ? (f.result.winner === f.home ? f.away : f.home) : null;

  let ceremonyCache = { key: null, map: {} };
  function seasonCeremony(db, n) {
    const key = db.matches.length + ':' + (db.matches.length ? db.matches[db.matches.length - 1].id : '');
    if (ceremonyCache.db !== db || ceremonyCache.key !== key) ceremonyCache = { db, key, map: {} };
    if (n in ceremonyCache.map) return ceremonyCache.map[n];
    const comps = clubSeasonComps(db, n);
    const liga = comps.find(c => c.kind === 'liga'), cup = comps.find(c => c.kind === 'cup');
    if (!liga || !cup || liga.status !== 'complete' || cup.status !== 'complete') return (ceremonyCache.map[n] = null);
    const pm = playerMap(db);
    const clubOfPid = {};
    for (const c of [liga, cup]) for (const t of squadsFor(db, c)) for (const pid of t.players) clubOfPid[pid] = t.id;
    const ligaMs = db.matches.filter(m => m.compId === liga.id), cupMs = db.matches.filter(m => m.compId === cup.id);
    const divOf = {};
    for (const f of liga.fixtures) if (f.matchId) divOf[f.matchId] = f.div;
    const scope = (key, label, ms, fin) => {
      const race = raceOf(db, ms);
      return { key, label, champion: winnerOfF(fin), runnerUp: loserOfF(fin), final: fin ? fin.matchId : null,
        player: race[0] || null, bat: bestBatOf(race), bowl: bestBowlOf(race) };
    };
    const comp = {};
    for (const d of ligaDivs(liga)) comp['l' + d] = scope('l' + d, d === 1 ? '1. Liga' : `${d}. Liga`, ligaMs.filter(m => divOf[m.id] === d), ligaFinal(liga, d));
    comp.cup = scope('cup', 'Städtepokal', cupMs, cup.fixtures.find(f => f.stage === 'F'));
    const all = ligaMs.concat(cupMs);
    const race = raceOf(db, all);
    // Team of the Season: 2 batters, 2 all-rounders, 2 bowlers (by season points), the best of them captain
    const team = [];
    for (const role of ['bat', 'ar', 'bowl']) team.push(...race.filter(x => pm[x.pid] && pm[x.pid].role === role).slice(0, 2));
    for (const x of race) { if (team.length >= 6) break; if (!team.includes(x)) team.push(x); }
    const roleOrder = { bat: 0, ar: 1, bowl: 2 };
    team.sort((a, b) => roleOrder[pm[a.pid].role] - roleOrder[pm[b.pid].role] || b.points - a.points);
    const captain = team.slice().sort((a, b) => b.points - a.points)[0] || null;
    // Moments of the season
    const main = m => m.innings.filter(I => !I.superOver);
    let top = null, figs = null, f50 = null, f30 = null, close = null;
    for (const m of all) main(m).forEach((I, k) => {
      const opp = main(m)[1 - k];
      for (const b of I.batting) {
        if (!top || b.r > top.b.r || (b.r === top.b.r && b.b < top.b.b)) top = { b, m, team: I.team, opp: opp && opp.team };
        const b50 = b.b50 || (b.r >= 50 ? b.b : null), b30 = b.b30 || (b.r >= 30 ? b.b : null);
        if (b50 && (!f50 || b50 < f50.balls)) f50 = { b, balls: b50, m, team: I.team };
        if (b30 && (!f30 || b30 < f30.balls)) f30 = { b, balls: b30, m, team: I.team };
      }
      if (opp) for (const w of I.bowling) if (!figs || w.w > figs.w.w || (w.w === figs.w.w && w.r < figs.w.r)) figs = { w, m, team: opp.team, opp: I.team };
    });
    for (const m of all) {
      const [a, b] = main(m); if (!m.winner || !b) continue;
      let gap, txt;
      if (m.superOvers && m.superOvers.length) { gap = -1; txt = 'won in a Super Over'; }
      else if (m.winner === a.team) { gap = a.runs - b.runs; txt = `won by ${gap} run${gap === 1 ? '' : 's'}`; }
      else { gap = (m.overs || 5) * 6 - b.balls; txt = gap === 0 ? 'won off the last ball' : `won with ${gap} ball${gap === 1 ? '' : 's'} to spare`; }
      if (!close || gap < close.gap) close = { m, gap, txt, winner: m.winner, loser: m.teams.find(t => t !== m.winner) };
    }
    const fast = f50 ? { kind: 'Fastest fifty', ...f50 } : f30 ? { kind: 'Fastest thirty', ...f30 } : null;
    // Club of the Season: biggest climb in the club ranking over the season
    const dates = all.map(m => m.date || '').sort();
    let clubOfSeason = null;
    if (dates.length) {
      const start = clubRanking(db, { before: dates[0] }).byId, end = clubRanking(db, { before: dates[dates.length - 1] + '~' }).byId;
      const fresh = Object.values(start).every(r => !r.played);      // nobody had played yet: go by points gained
      for (const id of Object.keys(end)) {
        if (!start[id]) continue;
        const climb = start[id].rank - end[id].rank, gain = end[id].pts - start[id].pts;
        if (!clubOfSeason || (fresh ? gain > clubOfSeason.gain : climb > clubOfSeason.climb || (climb === clubOfSeason.climb && gain > clubOfSeason.gain))) clubOfSeason = { id, climb, gain, from: start[id].rank, to: end[id].rank, pts: end[id].pts };
      }
    }
    // Doubles: a division title and the Städtepokal in the same season
    const doubles = ligaDivs(liga).filter(d => comp['l' + d].champion && comp['l' + d].champion === comp.cup.champion).map(d => ({ id: comp.cup.champion, div: d }));
    const mv = ligaMoves(db, liga);
    const out = {
      n, liga, cup, comp, clubOfPid,
      playerOfSeason: race[0] || null,
      goldenBat: bestBatOf(race), goldenBall: bestBowlOf(race),
      team: { players: team, captain: captain ? captain.pid : null },
      moments: {
        top: top ? { pid: top.b.pid, val: `${top.b.r}${top.b.out ? '' : '*'}`, sub: `${top.b.b} balls`, match: top.m.id, team: top.team, opp: top.opp } : null,
        figs: figs ? { pid: figs.w.pid, val: `${figs.w.w}/${figs.w.r}`, sub: `${E.oversStr(figs.w.balls)} overs`, match: figs.m.id, team: figs.team, opp: figs.opp } : null,
        fast: fast ? { kind: fast.kind, pid: fast.b.pid, val: `${fast.balls} balls`, sub: `${fast.b.r}${fast.b.out ? '' : '*'} in the innings`, match: fast.m.id, team: fast.team } : null,
        close: close ? { match: close.m.id, winner: close.winner, loser: close.loser, txt: close.txt, comp: close.m.compName, stage: close.m.stage } : null,
      },
      moves: { up: mv.upTo, down: mv.downTo },
      clubOfSeason, doubles,
    };
    return (ceremonyCache.map[n] = out);
  }
  // Every award a player has won at the season ceremonies (for badges and the Hall of Fame)
  function playerAwards(db) {
    const out = {};
    const add = (pid, icon, label, n) => { if (pid) (out[pid] = out[pid] || []).push({ icon, label, season: n }); };
    for (let n = 1; n <= ((db.clubs && db.clubs.seasons) || 0); n++) {
      const A = seasonCeremony(db, n); if (!A) continue;
      add(A.playerOfSeason && A.playerOfSeason.pid, '👑', 'Player of the Season', n);
      add(A.goldenBat && A.goldenBat.pid, '🏏', 'Golden Bat', n);
      add(A.goldenBall && A.goldenBall.pid, '🎯', 'Golden Ball', n);
      for (const k of ['l1', 'l2', 'l3', 'cup']) {
        const c = A.comp[k];
        add(c.player && c.player.pid, '⭐', `Player of the ${c.label}`, n);
        add(c.bat && c.bat.pid, '🏏', `Best batter · ${c.label}`, n);
        add(c.bowl && c.bowl.pid, '🎯', `Best bowler · ${c.label}`, n);
      }
      for (const x of A.team.players) add(x.pid, x.pid === A.team.captain ? '©️' : '🧢', x.pid === A.team.captain ? 'Team of the Season (captain)' : 'Team of the Season', n);
    }
    return out;
  }

  // ---------------- Season story ----------------
  // A news feed for the current season: every round (one round of one competition) adds its best
  // 3 headlines; the same story (e.g. a club's unbeaten run) is only kept in its newest version.
  // The feed shows the newest 5.
  let storyCache = { key: null };
  function seasonStory(db, limit) {
    let comps;
    if (db.clubs && db.clubs.seasons) comps = clubSeasonComps(db, db.clubs.seasons);
    else comps = ['league', 'liga', 'cup'].map(k => activeComp(db, k) || lastComp(db, k)).filter(Boolean);
    const ids = new Set(comps.map(c => c.id));
    const ms = db.matches.filter(m => ids.has(m.compId)).slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    if (!ms.length) return null;
    const key = db.matches.length + ':' + ms[ms.length - 1].id + ':' + (limit || 5);
    if (storyCache.db === db && storyCache.key === key) return storyCache.out;
    const blockKey = m => `${m.compId}|${m.stage}|${m.round || ''}`;
    const blocks = [];
    for (const m of ms) { const k = blockKey(m); let b = blocks.find(x => x.key === k); if (!b) blocks.push(b = { key: k, ms: [] }); b.ms.push(m); }
    blocks.sort((a, b) => a.ms[a.ms.length - 1].date.localeCompare(b.ms[b.ms.length - 1].date));
    const feed = new Map();     // story key -> item (newest wins)
    let order = 0;
    for (const b of blocks) {
      const lastDate = b.ms[b.ms.length - 1].date || '';
      const view = Object.assign({}, db, { matches: db.matches.filter(m => (m.date || '') <= lastDate) });
      const items = storyItems(view, comps, ms.filter(m => (m.date || '') <= lastDate), b.ms).sort((x, y) => y.w - x.w).slice(0, limit || 5);
      const m0 = b.ms[0];
      const label = `${m0.compName} · ${STAGE_LABEL[m0.stage] || m0.stage}${m0.round && ['league', 'group', 'R2'].includes(m0.stage) ? ' round ' + m0.round : ''}`;
      for (const it of items.slice().reverse()) { feed.delete(it.key); feed.set(it.key, { ...it, label, order: order++ }); }   // strongest of the round ends up first
    }
    const items = [...feed.values()].sort((a, b) => b.order - a.order).slice(0, limit || 5);
    const lastM = ms[ms.length - 1];
    const out = { items, after: { comp: lastM.compName, season: lastM.season, stage: lastM.stage, round: lastM.round } };
    storyCache = { db, key, out };
    return out;
  }
  // Headlines for one round (`block`), seen as things stood right after it (`db` holds only the matches up to then)
  function storyItems(db, comps, ms, block) {
    const kind = m => (m.comp === 'liga' ? 'cup' : m.comp);
    const tn = (m, id) => { const t = teamOf(db, kind(m), id); return t ? t.name : id; };
    const pm = playerMap(db);
    const pn = pid => (pm[pid] ? pm[pid].name : pid);
    const H = [];
    const add = (w, key, icon, text, ref) => H.push({ w, key, icon, text, ref: ref || null });
    const main = m => m.innings.filter(I => !I.superOver);
    const loser = m => m.teams.find(t => t !== m.winner);
    const fixOf = m => { const c = comps.find(x => x.id === m.compId); return c && c.fixtures.find(f => f.matchId === m.id || f.id === m.id); };

    // table-only Städteliga: the division titles are decided by the last league match
    for (const c of comps.filter(x => x.kind === 'liga' && x.tableOnly && x.status === 'complete' && x.tableChamps)) {
      const last = db.matches.filter(m => m.compId === c.id).pop();
      if (!last || !block.some(m => m.id === last.id)) continue;
      for (const d of ligaDivs(c)) {
        const tc = c.tableChamps[d], nm = id => { const t = teamOf(db, 'cup', id); return t ? t.name : id; };
        add(d === 1 ? 100 : 90, `title:${c.id}:${d}`, '🏆', `${nm(tc.champion)} win ${d === 1 ? 'the Städteliga' : `the ${d}. Liga title`}, top of the table ahead of ${nm(tc.runnerUp)}`, { match: last.id });
      }
    }
    // Städteliga play-offs: one club goes up, the other down
    for (const m of block) {
      if (!m.winner || m.comp !== 'liga' || m.stage !== 'PO') continue;
      const f = fixOf(m); if (!f || !f.po) continue;
      const up = f.result.winner === f.away;
      add(85, 'po:' + m.id, up ? '⬆️' : '🛡️', up ? `${tn(m, f.away)} win the play-off and go up to the ${f.po}. Liga; ${tn(m, f.home)} go down` : `${tn(m, f.home)} win the play-off and stay in the ${f.po}. Liga`, { match: m.id });
    }
    // finals and semifinals
    for (const m of block) {
      if (!m.winner || !['F', 'SF', 'F2', 'SF2'].includes(m.stage)) continue;
      const f = fixOf(m), d = f && f.div;
      const title = m.comp === 'cup' ? 'the Städtepokal' : m.comp === 'liga' ? (d === 1 ? 'the Städteliga' : `the ${d}. Liga title`) : d === 2 || m.stage === 'F2' ? 'the 2. Liga title' : 'the Länderliga';
      if (m.stage === 'F' || m.stage === 'F2') add(100, 'ko:' + m.id, '🏆', `${tn(m, m.winner)} win ${title}, beating ${tn(m, loser(m))} in the final`, { match: m.id });
      else add(80, 'ko:' + m.id, '🎟️', `${tn(m, m.winner)} beat ${tn(m, loser(m))} to reach the ${m.comp === 'liga' && d && d > 1 ? d + '. Liga ' : ''}final`, { match: m.id });
    }
    // records that fell in this round
    const recs = allTimeRecords(db), blockIds = new Set(block.map(m => m.id));
    for (const k of RECORD_ORDER) {
      const r = recs[k];
      if (!r || r.career || !blockIds.has(r.match)) continue;
      const who = r.pid && r.pid2 ? `${pn(r.pid)} & ${pn(r.pid2)}` : r.pid ? pn(r.pid) : r.team ? tn({ comp: r.kind === 'cup' ? 'cup' : r.kind }, r.team) : '';
      add(90, 'rec:' + k + ':' + r.match, '📜', `New record · ${r.label.toLowerCase()}: ${who} (${r.val})`, { match: r.match });
    }
    // standout performances of the round
    let bat = null, bowl = null;
    for (const m of block) for (const [k, I] of main(m).entries()) {
      const opp = main(m)[1 - k];
      for (const b of I.batting) if (!bat || b.r > bat.b.r || (b.r === bat.b.r && b.b < bat.b.b)) bat = { b, m, opp: opp && opp.team };
      if (opp) for (const w of I.bowling) if (!bowl || w.w > bowl.w.w || (w.w === bowl.w.w && w.r < bowl.w.r)) bowl = { w, m, opp: I.team };
    }
    if (bat && bat.b.r >= 30) add(65, 'bat:' + bat.m.id, '💥', `${pn(bat.b.pid)} smashes ${bat.b.r}${bat.b.out ? '' : '*'} off ${bat.b.b} balls against ${tn(bat.m, bat.opp)}`, { pid: bat.b.pid });
    if (bowl && bowl.w.w >= 3) add(64, 'bowl:' + bowl.m.id, '🎯', `${pn(bowl.w.pid)} takes ${bowl.w.w}/${bowl.w.r} against ${tn(bowl.m, bowl.opp)}`, { pid: bowl.w.pid });
    // closest finish and biggest win of the round
    const margin = m => {
      const [a, b] = main(m);
      if (!m.winner || !b) return null;
      if (m.superOvers && m.superOvers.length) return { close: 0, big: 0, txt: 'in a Super Over' };
      if (m.winner === a.team) return { close: a.runs - b.runs, big: a.runs - b.runs, txt: `by ${a.runs - b.runs} run${a.runs - b.runs === 1 ? '' : 's'}` };
      const left = (m.overs || 5) * 6 - b.balls;
      return { close: left, big: left * 1.5, txt: left === 0 ? 'off the last ball' : `with ${left} ball${left === 1 ? '' : 's'} to spare` };
    };
    const withM = block.map(m => ({ m, g: margin(m) })).filter(x => x.g);
    const close = withM.slice().sort((x, y) => x.g.close - y.g.close)[0];
    if (close && close.g.close <= 3) add(70, 'close:' + close.m.id, '😮', `Thriller: ${tn(close.m, close.m.winner)} edge ${tn(close.m, loser(close.m))} ${close.g.txt}`, { match: close.m.id });
    const big = withM.slice().sort((x, y) => y.g.big - x.g.big)[0];
    if (big && big !== close && big.g.big >= 20) add(50, 'big:' + big.m.id, '🔨', `${tn(big.m, big.m.winner)} thrash ${tn(big.m, loser(big.m))} ${big.g.txt}`, { match: big.m.id });
    // streaks over the season so far (both competitions), for clubs that played in this round
    const res = {};
    for (const m of ms) for (const t of m.teams) (res[t] = res[t] || []).push({ w: m.winner === t, m });
    const inBlock = new Set(block.flatMap(m => m.teams));
    for (const [t, list] of Object.entries(res)) {
      if (!inBlock.has(t)) continue;
      const m = list[list.length - 1].m, w = list.filter(x => x.w).length, l = list.length - w;
      let run = 0; const lastW = list[list.length - 1].w;
      for (let k = list.length - 1; k >= 0 && list[k].w === lastW; k--) run++;
      if (list.length >= 3 && l === 0) add(52 + w, 'streak:' + t, '🛡️', `${tn(m, t)} stay unbeaten (${w}–0)`, { team: t, kind: kind(m) });
      else if (list.length >= 4 && w === 0) add(44 + l, 'streak:' + t, '🥶', `${tn(m, t)} still without a win (0–${l})`, { team: t, kind: kind(m) });
      else if (lastW && run >= 3) add(44 + run, 'streak:' + t, '📈', `${tn(m, t)} win ${run} in a row`, { team: t, kind: kind(m) });
      else if (!lastW && run >= 3) add(42 + run, 'streak:' + t, '📉', `${tn(m, t)} lose again: ${run} defeats in a row`, { team: t, kind: kind(m) });
    }
    // collapses
    const collapsed = I => I.wkts >= 5 || (I.runs <= 30 && I.wkts >= 4);
    let col = null;
    for (const m of block) for (const I of main(m)) if (collapsed(I) && (!col || I.runs < col.I.runs)) col = { I, m };
    if (col) {
      const prev = ms.filter(x => x.date < col.m.date && x.teams.includes(col.I.team)).pop();
      const again = prev && main(prev).some(I => I.team === col.I.team && collapsed(I));
      add(again ? 58 : 48, 'col:' + col.m.id, '💀', `${tn(col.m, col.I.team)} collapse${again ? ' again' : ''}: ${col.I.runs}/${col.I.wkts}`, { match: col.m.id });
    }
    // players on a run: judged on exactly the 3 innings that are shown
    const blockPlayers = new Set(block.flatMap(m => main(m).flatMap(I => I.batting.map(b => b.pid).concat(I.bowling.map(b => b.pid)))));
    const comp = db.matches.filter(m => m.compId);
    const last3 = (pid, f) => {
      const out = [];
      for (let k = comp.length - 1; k >= 0 && out.length < 3; k--) for (const I of main(comp[k])) { const x = f(I).find(y => y.pid === pid); if (x) { out.unshift(x); break; } }
      return out;
    };
    const hot = [], hotBowl = [], cold = [];
    for (const pid of blockPlayers) {
      const b3 = last3(pid, I => I.batting);
      if (b3.length === 3) {
        const sum = b3.reduce((x, y) => x + y.r, 0);
        if (sum >= 70 && b3.every(x => x.r >= 15)) hot.push({ pid, sum, b3 });
        else if (pm[pid] && pm[pid].role === 'bat' && b3.every(x => x.r <= 5 && x.out)) cold.push({ pid, b3 });
      }
      const w3 = last3(pid, I => I.bowling);
      if (w3.length === 3 && w3.reduce((x, y) => x + y.w, 0) >= 6 && w3.every(x => x.w >= 1)) hotBowl.push({ pid, w: w3.reduce((x, y) => x + y.w, 0), w3 });
    }
    hot.sort((a, b) => b.sum - a.sum).slice(0, 2).forEach(x => add(56 + Math.min(10, (x.sum - 70) / 5), 'hot:' + x.pid, '🔥', `${pn(x.pid)} on a hot streak: ${x.b3.map(b => b.r + (b.out ? '' : '*')).join(', ')}`, { pid: x.pid }));
    hotBowl.sort((a, b) => b.w - a.w).slice(0, 1).forEach(x => add(55 + x.w, 'hotb:' + x.pid, '🔥', `${pn(x.pid)} in red-hot bowling form: ${x.w3.map(w => `${w.w}/${w.r}`).join(', ')}`, { pid: x.pid }));
    cold.slice(0, 1).forEach(x => add(36, 'cold:' + x.pid, '❄️', `${pn(x.pid)} out of touch: ${x.b3.map(b => b.r).join(', ')}`, { pid: x.pid }));
    // club ranking movers in this round
    if (clubEra(db)) {
      const rk = clubRanking(db).rows;
      const up = rk.slice().sort((a, b) => b.change - a.change)[0], down = rk.slice().sort((a, b) => a.change - b.change)[0];
      const cn = id => { const t = teamOf(db, 'cup', id); return t ? t.name : id; };
      if (up && up.change >= 3) add(40, 'rank:' + up.id, '⬆️', `${cn(up.id)} climb ${up.change} places to #${up.rank} in the club ranking`, { team: up.id, kind: 'cup' });
      if (down && down.change <= -3) add(38, 'rank:' + down.id, '⬇️', `${cn(down.id)} drop ${-down.change} places to #${down.rank} in the club ranking`, { team: down.id, kind: 'cup' });
    }
    return H;
  }

  // ---------------- Season records ----------------
  function seasonRecords(db, compId) {
    const ms = db.matches.filter(m => m.compId === compId);
    if (!ms.length) return null;
    const rec = {};
    const better = (key, val, cmp, data) => { if (!rec[key] || cmp(val, rec[key].val)) rec[key] = { val, ...data }; };
    const st = {};
    for (const m of ms) {
      const main = m.innings.filter(I => !I.superOver);
      for (const I of main) {
        better('highTotal', I.runs, (a, b) => a > b, { team: I.team, wkts: I.wkts, balls: I.balls, match: m.id });
        if (main.indexOf(I) === 0 || I.wkts >= (I.batting.length + I.dnb.length) - 1) better('lowTotal', I.runs, (a, b) => a < b, { team: I.team, wkts: I.wkts, balls: I.balls, match: m.id });
        for (const b of I.batting) {
          better('topScore', b.r * 1000 - b.b, (a, b2) => a > b2, { pid: b.pid, r: b.r, b: b.b, out: b.out, match: m.id });
          const s = st[b.pid] = st[b.pid] || { r: 0, b: 0, s6: 0, f4: 0, balls: 0, rc: 0, w: 0 };
          s.r += b.r; s.b += b.b; s.s6 += b.s6; s.f4 += b.f4;
        }
        for (const w of I.bowling) {
          better('bestBowl', w.w * 1000 - w.r, (a, b2) => a > b2, { pid: w.pid, w: w.w, r: w.r, balls: w.balls, match: m.id });
          const s = st[w.pid] = st[w.pid] || { r: 0, b: 0, s6: 0, f4: 0, balls: 0, rc: 0, w: 0 };
          s.balls += w.balls; s.rc += w.r; s.w += w.w;
        }
      }
      if (main.length === 2) {
        const [a, b] = main;
        const margin = b.runs < a.runs && m.winner === a.team ? a.runs - b.runs : 0;
        if (margin) better('bigWin', margin, (x, y) => x > y, { team: a.team, opp: b.team, match: m.id });
      }
    }
    const max = (fn, filter) => Object.entries(st).filter(([, s]) => !filter || filter(s)).sort((x, y) => fn(y[1]) - fn(x[1]))[0];
    const six = max(s => s.s6); if (six && six[1].s6) rec.sixes = { pid: six[0], val: six[1].s6 };
    const sr = max(s => s.r / s.b, s => s.b >= 30); if (sr) rec.strikeRate = { pid: sr[0], val: Math.round(100 * sr[1].r / sr[1].b), balls: sr[1].b };
    const ec = max(s => -s.rc / s.balls, s => s.balls >= 18); if (ec) rec.economy = { pid: ec[0], val: (ec[1].rc * 6 / ec[1].balls).toFixed(1), balls: ec[1].balls };
    const pom = {}; for (const m of ms) if (m.motm) pom[m.motm] = (pom[m.motm] || 0) + 1;
    const pm = Object.entries(pom).sort((a, b) => b[1] - a[1])[0]; if (pm) rec.pom = { pid: pm[0], val: pm[1] };
    return rec;
  }

  // ---------------- Recording a finished match ----------------
  function summarize(db, comp, fixture, match, mode) {
    const kind = comp.kind;
    const sides = match.teams.map(t => t.id);
    // Super Overs are kept apart: like real cricket they don't count in career stats or NRR
    const superOvers = match.innings.filter(I => I.superOver).map(I => {
      const bt = match.teams[I.bat], bw = match.teams[I.bowl];
      return {
        n: I.superOver, team: bt.id, runs: I.runs, wkts: I.wkts, balls: I.balls,
        batting: I.batters.filter(b => b.batted).map(b => ({ pid: bt.players[b.idx].pid, r: b.runs, b: b.balls, f4: b.fours, s6: b.sixes, out: !!b.out, how: b.out ? b.out.text : 'not out' })),
        bowling: Object.entries(I.bowlers).map(([idx, s]) => ({ pid: bw.players[idx].pid, balls: s.balls, r: s.runs, w: s.wkts })),
      };
    });
    const innings = match.innings.filter(I => !I.superOver).map(I => {
      const bt = match.teams[I.bat], bw = match.teams[I.bowl];
      return {
        team: bt.id, runs: I.runs, wkts: I.wkts, balls: I.balls, extras: I.extras.wd + I.extras.nb,
        batting: I.batters.filter(b => b.batted).map(b => ({
          pid: bt.players[b.idx].pid, r: b.runs, b: b.balls, f4: b.fours, s6: b.sixes, out: !!b.out, how: b.out ? b.out.text : (b.retired && !b.returned ? 'retired not out' : 'not out'),
          ...(b.b30 ? { b30: b.b30 } : {}), ...(b.b50 ? { b50: b.b50 } : {}),
          ...(b.ww && b.ww.length ? { ww: b.ww } : {}),   // scoring shots: runs * 1000 + direction in degrees
        })),
        dnb: I.batters.filter(b => !b.batted).map(b => bt.players[b.idx].pid),
        bowling: Object.entries(I.bowlers).sort((a, b) => a[1].order - b[1].order).map(([idx, s]) => ({
          pid: bw.players[idx].pid, balls: s.balls, r: s.runs, w: s.wkts, m: s.maidens || 0, dots: s.dots, wd: s.wides, nb: s.nbs, ...(s.ht ? { ht: s.ht } : {}),
        })),
        fow: I.fow.map(f => ({ w: f.wkt, r: f.runs, ov: f.over })),
        // partnerships (the last one may be unbroken) and batter v bowler
        parts: (I.parts || []).concat(I.partnership && (I.partnership.runs || I.partnership.balls) ? [{ pair: [I.striker, I.nonStriker].filter(x => x !== null && x !== undefined), runs: I.partnership.runs, balls: I.partnership.balls, wkt: null, open: true }] : [])
          .map(p => ({ p: p.pair.map(ix => bt.players[ix].pid), r: p.runs, b: p.balls, w: p.wkt, ...(p.open ? { no: true } : {}) })),
        vs: Object.entries(I.vs || {}).map(([k, v]) => { const [a, b] = k.split('|').map(Number); return [bt.players[a].pid, bw.players[b].pid, v.r, v.b, v.o]; }),
      };
    });
    let winner = match.result.winner === null ? null : sides[match.result.winner];
    let text = match.result.text;
    let tie = winner === null, superOverTie = false;
    // Knockouts can't end level: tie-break on boundaries, then wickets lost, then a coin toss
    if (tie && fixture.stage !== 'league' && fixture.stage !== 'group') {
      const bnd = I => I.batting.reduce((s, b) => s + b.f4 + b.s6, 0);
      const [i1, i2] = innings;
      let w;
      if (bnd(i1) !== bnd(i2)) { w = bnd(i1) > bnd(i2) ? i1.team : i2.team; text = `Scores level. ${teamOf(db, kind, w).name} win on boundary count`; }
      else if (i1.wkts !== i2.wkts) { w = i1.wkts < i2.wkts ? i1.team : i2.team; text = `Scores level. ${teamOf(db, kind, w).name} win on fewer wickets lost`; }
      else { w = Math.random() < 0.5 ? i1.team : i2.team; text = `Scores level. ${teamOf(db, kind, w).name} win the bowl-out`; }
      winner = w; superOverTie = true; tie = false;
    }
    const motm = bestOf(winnersOnly(impactScores(innings, winner), winner)).pid;

    const runs = {}, ballsNRR = {};
    for (const I of innings) {
      runs[I.team] = I.runs;
      const allOut = I.wkts >= match.teams.find(t => t.id === I.team).players.length - 1;
      ballsNRR[I.team] = allOut ? comp.overs * 6 : I.balls;
    }
    return {
      summary: {
        id: fixture.id, comp: kind, compId: comp.id, compName: comp.name, season: comp.season, stage: fixture.stage, round: fixture.round, group: fixture.group || null,
        date: new Date().toISOString(), mode, pitch: match.pitch, overs: comp.overs,
        teams: sides, toss: match.toss ? sides[match.toss.winner] : null, innings, superOvers, winner, tie, result: text, motm,
        ...(comp.rules ? { rules: comp.rules } : {}),
      },
      result: { winner, tie, superOverTie, text, runs, ballsNRR, score: Object.fromEntries(innings.map(I => [I.team, `${I.runs}/${I.wkts} (${E.oversStr(I.balls)})`])) },
    };
  }

  function recordMatch(db, compId, fixtureId, match, mode) {
    const comp = db.competitions.find(c => c.id === compId);
    const f = comp.fixtures.find(x => x.id === fixtureId);
    if (f.result) throw new Error('Match already recorded');
    const { summary, result } = summarize(db, comp, f, match, mode);
    db.matches.push(summary);
    f.matchId = summary.id; f.result = result;
    if (comp.live && comp.live.fixtureId === fixtureId) comp.live = null;      // the match in progress kept for other devices
    advanceStages(db, comp);
    db.stats = computeStats(db);
    return summary;
  }

  // ---------------- Stage progression ----------------
  const stageDone = (comp, stage) => comp.fixtures.filter(f => f.stage === stage).every(f => f.result);
  const has = (comp, stage) => comp.fixtures.some(f => f.stage === stage);
  const winnerOf = f => f.result.winner;
  const loserOf = f => (f.result.winner === f.home ? f.away : f.home);
  // A Städteliga division's title decider: its final, or (table-only seasons) the table's 1st and 2nd
  // shaped like a final so honours, ceremony and history can treat both the same way.
  function ligaFinal(comp, d) {
    const f = comp.fixtures.find(x => x.stage === 'F' && x.div === d && x.result);
    if (f) return f;
    const tc = comp.tableChamps && comp.tableChamps[d];
    return tc ? { stage: 'F', div: d, home: tc.champion, away: tc.runnerUp, result: { winner: tc.champion }, pseudo: true, id: null, matchId: null } : null;
  }

  // Städtepokal (21 clubs): the 7 group winners, 7 runners-up and the 2 best third-placed clubs,
  // seeded 1–16 (winners, then runners-up, then thirds; each by points and net run rate).
  // Round of 16 in bracket order: 1v16, 8v9, 4v13, 5v12, 2v15, 7v10, 3v14, 6v11 (no rematch from the same group).
  function rankRows(list) { return list.sort((a, b) => b.pts - a.pts || b.nrr - a.nrr || b.w - a.w || a.id.localeCompare(b.id)); }
  function thirdPlaced(db, comp) {
    return rankRows(Object.keys(comp.groups).map(g => { const t = groupTable(db, comp, g); return t[2] ? { ...t[2], group: g } : null; }).filter(Boolean));
  }
  function cupV3Qualifiers(db, comp) {
    const by = pos => rankRows(Object.keys(comp.groups).map(g => ({ ...groupTable(db, comp, g)[pos], group: g, tag: `${g}${pos + 1}` })));
    const thirdsAll = thirdPlaced(db, comp).map(x => ({ ...x, tag: `${x.group}3` }));
    const seeds = [...by(0), ...by(1), ...thirdsAll.slice(0, 16 - 2 * Object.keys(comp.groups).length)];
    const order = [[1, 16], [8, 9], [4, 13], [5, 12], [2, 15], [7, 10], [3, 14], [6, 11]];
    const pairs = order.map(([a, b]) => [seeds[a - 1], seeds[b - 1]]);
    // a group's winner and runner-up shouldn't meet straight away: swap with the next tie
    for (let i = 0; i < pairs.length; i++) {
      if (pairs[i][0].group !== pairs[i][1].group) continue;
      for (let k = 1; k < pairs.length; k++) {
        const j = (i + k) % pairs.length;
        if (pairs[j][1].group !== pairs[i][0].group && pairs[i][1].group !== pairs[j][0].group) { [pairs[i][1], pairs[j][1]] = [pairs[j][1], pairs[i][1]]; break; }
      }
    }
    return { seeds, thirds: thirdsAll, pairs };
  }

  function advanceStages(db, comp) {
    if (comp.kind === 'liga') {
      // table-only seasons: the table decides each division (most points, then net run rate)
      if (comp.tableOnly && comp.divisions && comp.divisions[4]) {
        // 4 Ligas of 6: after the league stage, three play-offs (upper Liga 5th v lower Liga 2nd), then done
        if (comp.stage === 'league' && stageDone(comp, 'league')) {
          for (const k of [1, 2, 3]) {
            const up = divTable(db, comp, k), lo = divTable(db, comp, k + 1);
            addFixture(comp, 'PO', 1, up[4].id, lo[1].id, { po: k, label: `Play-off: ${k}. Liga 5th v ${k + 1}. Liga 2nd` });
          }
          comp.stage = 'playoffs';
        }
        if (comp.stage === 'playoffs' && comp.status !== 'complete' && stageDone(comp, 'PO')) {
          comp.tableChamps = {};
          for (const d of [1, 2, 3, 4]) { const t = divTable(db, comp, d); comp.tableChamps[d] = { champion: t[0].id, runnerUp: t[1].id }; }
          comp.status = 'complete';
          comp.finishedAt = new Date().toISOString();
          comp.summary = seasonSummary(db, comp, ligaFinal(comp, 1));
        }
        return;
      }
      if (comp.tableOnly) {
        if (comp.stage === 'league' && stageDone(comp, 'league') && comp.status !== 'complete') {
          comp.tableChamps = {};
          for (const d of [1, 2, 3]) { const t = divTable(db, comp, d); comp.tableChamps[d] = { champion: t[0].id, runnerUp: t[1].id }; }
          comp.status = 'complete';
          comp.finishedAt = new Date().toISOString();
          comp.summary = seasonSummary(db, comp, ligaFinal(comp, 1));
        }
        return;
      }
      // every division: league stage → semifinals (1st v 4th, 2nd v 3rd) → final → division champion
      if (comp.stage === 'league' && stageDone(comp, 'league')) {
        for (const d of [1, 2, 3]) {
          const t = divTable(db, comp, d).map(r => r.id);
          addFixture(comp, 'SF', 1, t[0], t[3], { div: d, label: `${d}. Liga semifinal 1 (1st v 4th)` });
          addFixture(comp, 'SF', 1, t[1], t[2], { div: d, label: `${d}. Liga semifinal 2 (2nd v 3rd)` });
        }
        comp.stage = 'playoffs';
      }
      if (comp.stage === 'playoffs') {
        for (const d of [1, 2, 3]) {
          const s = comp.fixtures.filter(f => f.stage === 'SF' && f.div === d);
          if (s.length && s.every(f => f.result) && !comp.fixtures.some(f => f.stage === 'F' && f.div === d))
            addFixture(comp, 'F', 1, winnerOf(s[0]), winnerOf(s[1]), { div: d, label: d === 1 ? 'Final (1. Liga)' : `${d}. Liga final` });
        }
        const finals = comp.fixtures.filter(f => f.stage === 'F');
        if (finals.length === 3 && finals.every(f => f.result) && comp.fixtures.every(f => f.result)) {
          comp.status = 'complete';
          comp.finishedAt = new Date().toISOString();
          comp.summary = seasonSummary(db, comp, finals.find(f => f.div === 1));
        }
      }
      return;
    }
    if (comp.kind === 'league') {
      if (comp.stage === 'league' && stageDone(comp, 'league')) {
        const t = comp.format === 'div' ? divTable(db, comp, 1) : leagueTable(db, comp);
        addFixture(comp, 'SF', 1, t[0].id, t[3].id, { label: 'Semifinal 1 (1st v 4th)', ...(comp.playoffs ? { div: 1 } : {}) });
        addFixture(comp, 'SF', 1, t[1].id, t[2].id, { label: 'Semifinal 2 (2nd v 3rd)', ...(comp.playoffs ? { div: 1 } : {}) });
        comp.stage = 'SF';
        if (comp.playoffs) { addDivPlayoffs(db, comp); comp.stage = 'playoffs'; }
      }
      if (comp.playoffs && comp.stage !== 'league') {
        // 1. Liga final, 2. Liga final and both play-offs run side by side
        if (stageDone(comp, 'SF') && !has(comp, 'F')) {
          const s = comp.fixtures.filter(f => f.stage === 'SF');
          addFixture(comp, 'F', 1, winnerOf(s[0]), winnerOf(s[1]), { label: 'Final', div: 1 });
        }
        if (stageDone(comp, 'SF2') && !has(comp, 'F2')) {
          const s = comp.fixtures.filter(f => f.stage === 'SF2');
          addFixture(comp, 'F2', 1, winnerOf(s[0]), winnerOf(s[1]), { label: '2. Liga final', div: 2 });
        }
        if (['SF', 'F', 'SF2', 'F2', 'PO'].every(s => has(comp, s) && stageDone(comp, s))) {
          const fin = comp.fixtures.find(f => f.stage === 'F');
          comp.status = 'complete';
          comp.finishedAt = new Date().toISOString();
          comp.summary = seasonSummary(db, comp, fin);
        }
        return;
      }
    } else if (comp.format === 'v2') {
      if (comp.stage === 'group' && stageDone(comp, 'group')) {
        // Second round: winners of A, C, E + runners-up of B, D in Group X; the rest in Group Y
        const pos = {};
        for (const g of Object.keys(comp.groups)) pos[g] = groupTable(db, comp, g).map(r => r.id);
        comp.groups2 = {
          X: [pos.A[0], pos.C[0], pos.E[0], pos.B[1], pos.D[1]],
          Y: [pos.B[0], pos.D[0], pos.A[1], pos.C[1], pos.E[1]],
        };
        const rr = { X: roundRobin(comp.groups2.X), Y: roundRobin(comp.groups2.Y) };
        for (let rd = 0; rd < rr.X.length; rd++) for (const g of ['X', 'Y']) for (const [a, b] of rr[g][rd]) addFixture(comp, 'R2', rd + 1, a, b, { group: g });
        comp.stage = 'R2';
      } else if (comp.stage === 'R2' && stageDone(comp, 'R2')) {
        const x = round2Table(db, comp, 'X').map(r => r.id), y = round2Table(db, comp, 'Y').map(r => r.id);
        addFixture(comp, 'SF', 1, x[0], y[1], { label: 'Semifinal 1 (X1 v Y2)' });
        addFixture(comp, 'SF', 1, y[0], x[1], { label: 'Semifinal 2 (Y1 v X2)' });
        comp.stage = 'SF';
      }
    } else {
      if (comp.stage === 'group' && stageDone(comp, 'group') && (comp.format === 'v3' || comp.format === 'v4')) {
        const q = cupV3Qualifiers(db, comp);
        comp.seeds = q.seeds.map(x => x.id);
        comp.thirds = q.thirds.map(x => x.id);
        for (const [a, b] of q.pairs) addFixture(comp, 'R16', 1, a.id, b.id, { label: `Round of 16 (${a.tag} v ${b.tag})` });
        comp.stage = 'R16';
      } else if (comp.stage === 'group' && stageDone(comp, 'group')) {
        const pos = {};
        for (const g of Object.keys(comp.groups)) pos[g] = groupTable(db, comp, g).map(r => r.id);
        const pairs = [['A', 'B'], ['B', 'A'], ['C', 'D'], ['D', 'C'], ['E', 'F'], ['F', 'E'], ['G', 'H'], ['H', 'G']];
        pairs.forEach(([x, y], i) => addFixture(comp, 'R16', 1, pos[x][0], pos[y][1], { label: `R16 ${i + 1}: ${x}1 v ${y}2` }));
        comp.stage = 'R16';
      } else if (comp.stage === 'R16' && stageDone(comp, 'R16')) {
        const r = comp.fixtures.filter(f => f.stage === 'R16');
        for (let i = 0; i < 4; i++) addFixture(comp, 'QF', 1, winnerOf(r[i * 2]), winnerOf(r[i * 2 + 1]), { label: `Quarterfinal ${i + 1}` });
        comp.stage = 'QF';
      } else if (comp.stage === 'QF' && stageDone(comp, 'QF')) {
        const r = comp.fixtures.filter(f => f.stage === 'QF');
        addFixture(comp, 'SF', 1, winnerOf(r[0]), winnerOf(r[1]), { label: 'Semifinal 1' });
        addFixture(comp, 'SF', 1, winnerOf(r[2]), winnerOf(r[3]), { label: 'Semifinal 2' });
        comp.stage = 'SF';
      }
    }
    if (comp.stage === 'SF' && stageDone(comp, 'SF') && !has(comp, 'F')) {
      const s = comp.fixtures.filter(f => f.stage === 'SF');
      addFixture(comp, 'F', 1, winnerOf(s[0]), winnerOf(s[1]), { label: 'Final' });
      comp.stage = 'F';
    }
    if (comp.stage === 'F' && stageDone(comp, 'F')) {
      const fin = comp.fixtures.find(f => f.stage === 'F');
      comp.status = 'complete';
      comp.finishedAt = new Date().toISOString();
      comp.summary = seasonSummary(db, comp, fin);
    }
  }

  // ---------------- Player of the match / series ----------------
  // Impact score per player for one match (works on saved scorecards)
  //   batting: runs, plus a bonus/penalty for strike rate (par = 7.5 runs an over)
  //   bowling: 22 per wicket, plus a bonus/penalty for economy (par = 8 an over), 4 per maiden
  //   +5 for every player on the winning side (only a tie-breaker; a big losing performance still wins)
  // Player of the Match: runs and wickets (22 each) plus how far a batter's strike rate and a bowler's economy
  // are from a fixed par (strike rate 125, economy 8)
  const POM = { wkt: 22 };
  function impactScores(innings, winner) {
    const score = {}, team = {};
    const add = (pid, v) => { score[pid] = (score[pid] || 0) + v; };
    const parBat = 1.25, parBowl = 8 / 6;
    for (const I of innings) {
      for (const b of I.batting) { team[b.pid] = I.team; add(b.pid, b.r + Math.max(-10, Math.min(15, (b.r - b.b * parBat) * 0.5))); }
      for (const x of I.dnb) { team[x] = I.team; add(x, 0); }
    }
    for (const I of innings) {
      const bowlTeam = innings.map(J => J.team).find(t => t !== I.team) || null;
      for (const w of I.bowling) {
        if (bowlTeam) team[w.pid] = team[w.pid] || bowlTeam;
        add(w.pid, w.w * POM.wkt + (w.balls * parBowl - w.r) * 0.6 + (w.m || 0) * 4);
      }
    }
    if (winner) for (const pid in team) if (team[pid] === winner) add(pid, 5);
    return { score, team };
  }

  // Player of the match always comes from the winning team
  function winnersOnly(imp, winner) {
    if (!winner) return imp;
    const score = {};
    for (const pid in imp.score) if (imp.team[pid] === winner) score[pid] = imp.score[pid];
    return Object.keys(score).length ? { score, team: imp.team } : imp;
  }

  function bestOf({ score, team }) {
    const [pid, val] = Object.entries(score).sort((a, b) => b[1] - a[1])[0] || [];
    return { pid, team: team[pid], score: val };
  }

  // "54 (31) & 2/14 (2)" style figures for one player in one match
  function figuresLine(innings, pid) {
    const parts = [];
    for (const I of innings) {
      const b = I.batting.find(x => x.pid === pid);
      if (b) parts.push(`${b.r}${b.out ? '' : '*'} (${b.b})`);
    }
    for (const I of innings) {
      const w = I.bowling.find(x => x.pid === pid);
      if (w) parts.push(`${w.w}/${w.r} (${oversOf(w.balls)} ov)`);
    }
    return parts.join(' & ') || 'did not bat or bowl';
  }
  const oversOf = balls => `${Math.floor(balls / 6)}${balls % 6 ? '.' + (balls % 6) : ''}`;

  // Same shape as a saved scorecard, built from a live engine match (used for friendlies)
  function inningsOf(match) {
    return match.innings.filter(I => !I.superOver).map(I => {
      const bt = match.teams[I.bat], bw = match.teams[I.bowl];
      const key = (t, i) => t.players[i].pid || `${t.id}:${i}`;
      return {
        team: bt.id,
        batting: I.batters.filter(b => b.batted).map(b => ({ pid: key(bt, b.idx), r: b.runs, b: b.balls, out: !!b.out })),
        dnb: I.batters.filter(b => !b.batted).map(b => key(bt, b.idx)),
        bowling: Object.entries(I.bowlers).map(([i, s]) => ({ pid: key(bw, i), balls: s.balls, r: s.runs, w: s.wkts, m: s.maidens || 0 })),
      };
    });
  }

  // Player of the match for any live match (competition or friendly)
  function playerOfMatch(match) {
    const innings = inningsOf(match);
    const winner = match.result && match.result.winner !== null ? match.teams[match.result.winner].id : null;
    const best = bestOf(winnersOnly(impactScores(innings, winner), winner));
    const t = match.teams.find(x => x.id === best.team);
    const p = t.players.find((pl, i) => (pl.pid || `${t.id}:${i}`) === best.pid);
    return { pid: best.pid, name: p.name, team: t.name, color: t.color, line: figuresLine(innings, best.pid) };
  }

  // Player of the series: highest total impact over the season
  function seriesRace(db, compId) {
    const total = {}, mats = {};
    for (const m of db.matches.filter(x => x.compId === compId)) {
      const { score } = impactScores(m.innings, m.winner);
      for (const pid in score) { total[pid] = (total[pid] || 0) + score[pid]; mats[pid] = (mats[pid] || 0) + 1; }
    }
    const st = competitionStats(db, compId), pm = playerMap(db);
    return Object.entries(total).sort((a, b) => b[1] - a[1]).map(([pid, pts]) => ({
      pid, name: pm[pid] ? pm[pid].name : pid, points: Math.round(pts), mat: mats[pid],
      runs: st[pid] ? st[pid].runs : 0, wkts: st[pid] ? st[pid].wkts : 0, motm: st[pid] ? st[pid].motm : 0,
    }));
  }

  function seasonSummary(db, comp, fin) {
    const pm = playerMap(db);
    const st = competitionStats(db, comp.id);
    const name = id => teamOf(db, comp.kind, id).name;
    const ko = f => (!f || f.pseudo ? null : { id: f.id, label: f.label, home: name(f.home), away: name(f.away), result: f.result.text, score: `${name(f.home)} ${f.result.score[f.home]} · ${name(f.away)} ${f.result.score[f.away]}`, motm: pm[db.matches.find(m => m.id === f.id).motm].name });
    const top = (key, n) => Object.entries(st).sort((a, b) => b[1][key] - a[1][key] || (key === 'wkts' ? a[1].runsConceded - b[1].runsConceded : a[1].balls - b[1].balls)).slice(0, n)
      .map(([pid, s]) => ({ pid, name: pm[pid].name, runs: s.runs, balls: s.balls, wkts: s.wkts, runsConceded: s.runsConceded, mat: s.mat }));
    return {
      champion: name(winnerOf(fin)), runnerUp: name(loserOf(fin)),
      final: ko(fin), semifinals: comp.fixtures.filter(f => f.stage === 'SF').map(ko),
      topRuns: top('runs', 5), topWkts: top('wkts', 5),
      playerOfSeries: seriesRace(db, comp.id)[0] || null,
      ...(comp.kind === 'liga' ? (() => {
        const mv = ligaMoves(db, comp);
        const champs = {};
        for (const d of ligaDivs(comp)) {
          const f = ligaFinal(comp, d);
          if (f) champs[d] = { champion: name(winnerOf(f)), championId: winnerOf(f), runnerUp: name(loserOf(f)), final: ko(f), tableWinner: name(divTable(db, comp, d)[0].id), byTable: !!f.pseudo };
        }
        const pos = comp.fixtures.filter(f => f.stage === 'PO' && f.result).map(ko);
        return { divChampions: champs, promoted: mv.up.map(name), relegated: mv.down.map(name), moves: mv, tableOnly: !!comp.tableOnly, ...(pos.length ? { ligaPlayoffs: pos } : {}),
          semifinals: comp.fixtures.filter(f => f.stage === 'SF' && f.div === 1).map(ko) };
      })() : {}),
      ...(comp.format === 'div' ? (() => {
        const d1 = divTable(db, comp, 1).map(r => r.id), d2 = divTable(db, comp, 2).map(r => r.id);
        const mv = divMoves(db, comp);
        const f2 = comp.fixtures.find(f => f.stage === 'F2' && f.result);
        const po = k => { const f = comp.fixtures.find(x => x.stage === 'PO' && x.po === k && x.result); return f ? ko(f) : null; };
        return { promoted: mv.up.map(name), relegated: mv.down.map(name), div2Winner: name(d2[0]), div1TableWinner: name(d1[0]),
          ...(f2 ? { div2Champion: name(winnerOf(f2)), div2RunnerUp: name(loserOf(f2)), div2Final: ko(f2),
            relegationPlayoff: po('x') || po('rel'), promotionPlayoff: po('pro') } : {}) };
      })() : {}),
    };
  }

  // ---------------- Career stats ----------------
  function blank() {
    return { mat: 0, inn: 0, no: 0, runs: 0, balls: 0, f4: 0, s6: 0, hs: 0, hsNo: false, thirties: 0, fifties: 0, hundreds: 0, ducks: 0,
      ballsBowled: 0, runsConceded: 0, wkts: 0, maidens: 0, dots: 0, bestW: 0, bestR: 0, fourW: 0, motm: 0, pos: 0 };
  }
  function addMatch(stats, m, pid) {
    let played = false;
    for (const I of m.innings) {
      const b = I.batting.find(x => x.pid === pid);
      if (b) {
        played = true;
        stats.inn++; stats.runs += b.r; stats.balls += b.b; stats.f4 += b.f4; stats.s6 += b.s6;
        if (!b.out) stats.no++;
        if (b.r > stats.hs || (b.r === stats.hs && !b.out)) { stats.hs = b.r; stats.hsNo = !b.out; }
        if (b.r >= 100) stats.hundreds++; else if (b.r >= 50) stats.fifties++; else if (b.r >= 30) stats.thirties++;
        if (b.r === 0 && b.out) stats.ducks++;
      }
      if (I.dnb.includes(pid)) played = true;
      const w = I.bowling.find(x => x.pid === pid);
      if (w) {
        played = true;
        stats.ballsBowled += w.balls; stats.runsConceded += w.r; stats.wkts += w.w; stats.maidens += w.m; stats.dots += w.dots;
        if (w.w > stats.bestW || (w.w === stats.bestW && w.r < stats.bestR)) { stats.bestW = w.w; stats.bestR = w.r; }
        if (w.w >= 4) stats.fourW++;
      }
    }
    if (played) { stats.mat++; if (m.motm === pid) stats.motm++; }
  }

  // compIds (optional): only count matches and Player of the series awards from these competitions
  function computeStats(db, compIds) {
    const out = {};
    const inScope = id => !compIds || compIds.has(id);
    for (const p of db.players) out[p.id] = { name: p.name, all: blank(), league: blank(), liga: blank(), cup: blank() };
    for (const m of db.matches) {
      if (!inScope(m.compId)) continue;
      const pids = new Set();
      for (const I of m.innings) { I.batting.forEach(b => pids.add(b.pid)); I.dnb.forEach(x => pids.add(x)); I.bowling.forEach(b => pids.add(b.pid)); }
      for (const pid of pids) { if (!out[pid]) continue; addMatch(out[pid].all, m, pid); if (out[pid][m.comp]) addMatch(out[pid][m.comp], m, pid); }
    }
    // Player of the series awards
    for (const comp of db.competitions || []) {
      if (!inScope(comp.id)) continue;
      const pos = comp.summary && comp.summary.playerOfSeries;
      if (pos && out[pos.pid]) { out[pos.pid].all.pos++; if (out[pos.pid][comp.kind]) out[pos.pid][comp.kind].pos++; }
    }
    return out;
  }

  // Seasons for the Player stats dropdown, newest first. A club season is the Städteliga and the
  // Städtepokal played together; the competitions from before the Städteliga form one more entry.
  function statSeasons(db) {
    const comps = db.competitions || [];
    const out = [];
    for (let n = (db.clubs && db.clubs.seasons) || 0; n >= 1; n--) {
      const cs = comps.filter(c => c.clubSeason === n);
      if (!cs.length) continue;
      const liga = cs.find(c => c.kind === 'liga'), cup = cs.find(c => c.kind === 'cup');
      out.push({ key: 's' + n, label: `Season ${n}`, current: cs.some(c => c.status !== 'complete') || n === db.clubs.seasons,
        parts: [liga && `Städteliga S${liga.season}`, cup && `Städtepokal S${cup.season}`].filter(Boolean).join(' + '), ids: cs.map(c => c.id) });
    }
    const early = comps.filter(c => c.clubSeason == null && !out.some(o => o.ids.includes(c.id)));
    if (early.length) out.push({ key: 'early', label: 'Early days', parts: early.map(c => `${c.name} S${c.season}`).join(' + '), ids: early.map(c => c.id) });
    return out;
  }

  function competitionStats(db, compId) {
    const out = {};
    for (const m of db.matches.filter(x => x.compId === compId)) {
      const pids = new Set();
      for (const I of m.innings) { I.batting.forEach(b => pids.add(b.pid)); I.dnb.forEach(x => pids.add(x)); I.bowling.forEach(b => pids.add(b.pid)); }
      for (const pid of pids) { out[pid] = out[pid] || blank(); addMatch(out[pid], m, pid); }
    }
    return out;
  }

  // ---------------- Simulation ----------------
  // A bowler's 2nd over costs this many rating points (tuned so Städtepokal scores stay around 61–65)
  const SECOND_OVER_PENALTY = 30;

  function buildMatch(db, comp, f) {
    const teams = [engineTeam(db, comp.kind, f.home, comp), engineTeam(db, comp.kind, f.away, comp)];
    if (v5Comp(comp)) {
      return E.createMatch({
        overs: comp.overs, maxOversPerBowler: comp.maxOversPerBowler, maxBallsPerBatter: comp.maxBallsPerBatter || null, pitch: f.pitch,
        lastManStands: true, secondOverPenalty: comp.secondOverPenalty, tiredOnce: true,
        wicketFactor: comp.wicketFactor || null, scoring: comp.scoring || null,
        bowlOrder: teams.map(t => v5BowlOrder(t)), bowlOrderLow: teams.map(t => v5BowlOrder(t, V5.patternLow)), lowRate: V5.lowRate, teams,
        // the two main bowlers of each side; everyone else bowls at -15 above a bowling rating of 50
        bowlCut: { main: teams.map(t => v5Ranked(t).slice(0, 2)), over: V5.partTime.over, by: V5.partTime.cut },
      });
    }
    // openers don't bowl, so the other players may need a second over (Städtepokal: 4 bowlers, 6 overs)
    const bowlers = Math.min(...teams.map(t => t.players.filter(p => !p.noBowl).length));
    const maxOv = Math.max(comp.maxOversPerBowler || 1, Math.ceil(comp.overs / Math.max(2, bowlers)));
    return E.createMatch({
      overs: comp.overs, maxOversPerBowler: maxOv, maxBallsPerBatter: comp.maxBallsPerBatter || null, pitch: f.pitch,
      lastManStands: true,   // competitions: the last batter bats on alone
      secondOverPenalty: maxOv > 1 ? (comp.secondOverPenalty || SECOND_OVER_PENALTY) : 0,   // a 2nd over is bowled tired
      wicketFactor: comp.wicketFactor || null,
      teams,
    });
  }

  function simulateFixture(db, comp, f) {
    const m = buildMatch(db, comp, f);
    const toss = E.doToss(m, Math.random() < 0.5 ? 'heads' : 'tails');
    const choice = E.cpuTossDecision(m, toss.winner);
    E.startInnings(m, choice === 'bat' ? toss.winner : 1 - toss.winner);
    // both innings, plus Super Overs if the scores are level
    do {
      const inn = E.cur(m);
      let guard = 0;
      while (!inn.done && guard++ < 1000) {
        if (E.needsBowler(m)) E.setBowler(m, E.cpuChooseBowler(m));
        E.bowlBall(m, E.cpuBatMode(m), E.cpuBowlPlan(m));
      }
    } while (E.startNextInnings(m));
    return m;
  }

  function pendingFixtures(comp) { return comp.fixtures.filter(f => !f.result); }
  // Order of play when the Städteliga has 4 Ligas: every round goes 4. Liga, 3. Liga, first half of the Städtepokal matchday,
  // 2. Liga, 1. Liga, second half of the Städtepokal matchday. The order is strict (canPlayNow).
  // A Städtepokal matchday counts as a round (knockouts are rounds 4-7); the Liga play-offs are round 6
  // (3./4. Liga play-off first, then 2./3., then the 1./2. Liga one in the 2. Liga's place).
  const CUP_ROUND = { R16: 4, QF: 5, SF: 6, F: 7 };
  function playSlot(comp, f) {
    if (comp.kind === 'cup') {
      const key = g => g.stage === 'group' ? 'g' + g.round : g.stage;
      const same = comp.fixtures.filter(g => key(g) === key(f));
      return [f.stage === 'group' ? f.round : (CUP_ROUND[f.stage] || 8), same.indexOf(f) < Math.ceil(same.length / 2) ? 2 : 5];
    }
    if (f.stage === 'PO') return [6, ({ 3: 0, 2: 1, 1: 3 })[f.po] ?? 4];
    return [f.round || 0, ({ 4: 0, 3: 1, 2: 3, 1: 4 })[f.div] ?? 4];
  }
  const cmpSlot = (a, b) => a[0] - b[0] || a[1] - b[1];
  function orderedPending(comp) {
    const list = pendingFixtures(comp).filter(f => f.home && f.away);
    if (!(comp.kind === 'liga' && comp.divisions && comp.divisions[4])) return list;
    return list.map((f, i) => ({ f, i, s: playSlot(comp, f) })).sort((a, b) => cmpSlot(a.s, b.s) || a.i - b.i).map(x => x.f);
  }
  // the next match of the club season in that order, or null when the Städteliga doesn't have 4 Ligas
  function nextClubFixture(db) {
    const liga = activeComp(db, 'liga');
    if (!liga || !liga.divisions || !liga.divisions[4]) return null;
    let best = null;
    for (const comp of [liga, activeComp(db, 'cup')].filter(Boolean)) {
      const f = orderedPending(comp)[0];
      if (!f) continue;
      const s = playSlot(comp, f);
      if (!best || cmpSlot(s, best.s) < 0) best = { comp, f, s };
    }
    return best;
  }

  // may this match be played (or simulated) now? Only the matches of the block that is next in the order of play.
  function canPlayNow(db, comp, f) {
    const n = nextClubFixture(db);
    if (!n || f.result) return true;
    if (n.comp.id !== comp.id) return false;
    const a = playSlot(comp, f);
    return a[0] === n.s[0] && a[1] === n.s[1];
  }

  function fmtStats(s) {
    const avg = s.inn - s.no > 0 ? s.runs / (s.inn - s.no) : null;
    return {
      ...s,
      avg: avg === null ? '–' : avg.toFixed(1),
      sr: s.balls ? (s.runs * 100 / s.balls).toFixed(1) : '–',
      econ: s.ballsBowled ? (s.runsConceded * 6 / s.ballsBowled).toFixed(2) : '–',
      overs: `${Math.floor(s.ballsBowled / 6)}${s.ballsBowled % 6 ? '.' + (s.ballsBowled % 6) : ''}`,
      best: s.ballsBowled ? `${s.bestW}/${s.bestR}` : '–',
      hsText: s.inn ? `${s.hs}${s.hsNo ? '*' : ''}` : '–',
      bowlAvg: s.wkts ? (s.runsConceded / s.wkts).toFixed(1) : '–',
    };
  }

  const api = {
    GIVEN_NAMES, WRESTLERS, STATES, CITIES, COMPS, STAGE_LABEL,
    buildWorld, newDB, playerMap, teamOf, activeComp, lastComp, engineTeam,
    startCompetition, POM, redoDraft5, ligaDivs, renumberCup,
    restartSeason5: () => null, regroupLiga5: () => null,     // retired one-time fixes (kept so an older page still loads)
    V5, v5Comp, leagueTable, divTable, divisionsFor, divMoves, upgradeLeaguePlayoffs, cancelSeason, groupTable, round2Table, recordMatch, computeStats, competitionStats, migrate, refreshEmptyOldSeason, squadsFor, RETIRED_CITIES, planTransfers, applyTransfers, draftRatings, renamePlayer, applyRenames, applySeasonRatings, expandTo24, big24, v4Comp, V4, V4_CLUBS, V4_SEASON, seasonRatingChanges, lastRatingChange,
    teamsOf, clubEra, leagueKind, ligaClubs, ligaDivisions, ligaMoves, ligaChangeover, expanded, newCup, thirdPlaced, cupRanking, clubRanking, clubOrder, startClubSeason, clubSeasonComps, combinedRace, seasonDone, LIGA_CLUBS,
    buildMatch, simulateFixture, pendingFixtures, orderedPending, nextClubFixture, playSlot, canPlayNow, fmtStats, blankStats: blank, statSeasons, clubRecords, CLUB_RECORD_ORDER,
    impactScores, playerOfMatch, seriesRace, figuresLine, formMap, formOf, raceFor, seasonRecords,
    ligaFinal, allTimeRecords, brokenRecords, trophyCabinet, seasonStory, RECORD_ORDER, seasonCeremony, playerAwards,
    DERBIES, derbyOf, headToHead, titlesOf, titlesAtStake, BELTS, FEUD_RULES: FEUD, roundsOf, teamOfRound, totrCounts, matchReport, playerHeadToHead,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CricketComp = api;
})(typeof window !== 'undefined' ? window : globalThis);
