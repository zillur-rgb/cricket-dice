/* Cricket Dice — match engine
 * Each delivery is resolved from a weighted probability table instead of a
 * flat 1–6 die. The table shifts with batting intent, bowling plan, player
 * skill, how "set" the batter is, match phase and pitch.
 * Works in the browser (window.CricketEngine) and in Node (module.exports).
 */
(function (root) {
  'use strict';

  // ---------- Base tables (per legal ball, roughly percentages) ----------
  const BAT_TABLES = {
    defend: { 0: 52, 1: 35, 2: 6.5, 3: 0.5, 4: 4.5, 6: 0.5, W: 1.2 },
    normal: { 0: 37, 1: 36, 2: 7.5, 3: 0.6, 4: 11, 6: 4.2, W: 3.4 },
    attack: { 0: 31, 1: 27, 2: 7, 3: 0.5, 4: 17, 6: 10.5, W: 6.8 },
  };

  const BOWL_PLANS = {
    tight:  { mult: { 0: 1.12, 1: 1.08, 4: 0.75, 6: 0.65, W: 0.75 }, wide: 0.7, nb: 0.8 },
    normal: { mult: {}, wide: 1, nb: 1 },
    attack: { mult: { 0: 0.95, 4: 1.2, 6: 1.2, W: 1.35 }, wide: 1.4, nb: 1.5 },
  };

  // How much player ratings matter (see ballProbabilities)
  const SKILL = {
    bowlMid: 62, bowlSpread: 20, batMid: 58, batSpread: 22,
    b4: 0.42, b6: 0.55, b0: 0.18, bW: 0.45, bX: 0.35,   // bowler effects
    a4: 0.28, a6: 0.38, a0: 0.12, aW: 0.40,             // batter effects
  };

  const BASE_WIDE = 0.03;   // 3% of deliveries are wides at "normal"
  const BASE_NOBALL = 0.007;

  const PITCHES = {
    balanced: { label: 'Balanced', note: 'Fair contest between bat and ball' },
    flat:     { label: 'Flat road', note: 'Batting paradise — fewer wickets, more boundaries' },
    green:    { label: 'Green top', note: 'Seam movement — pacers take more wickets' },
    dusty:    { label: 'Dusty turner', note: 'Grip and turn — spinners rule' },
  };

  const OUTCOME_KEYS = ['0', '1', '2', '3', '4', '6', 'W'];

  // ---------- Random helpers (seedable for testing) ----------
  let rand = Math.random;
  function setRandom(fn) { rand = fn || Math.random; }
  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pickWeighted(weights) {
    const entries = Object.entries(weights);
    const total = entries.reduce((s, [, w]) => s + w, 0);
    let r = rand() * total;
    for (const [k, w] of entries) { r -= w; if (r < 0) return k; }
    return entries[entries.length - 1][0];
  }
  // Where a shot went, in degrees clockwise from straight down the ground (0) for the field view
  // and wagon wheels. Uses Math.random, so seeded games give the same results as before.
  // The commentary line picks the area where it names one (right-hander: off side is clockwise).
  const SHOT_AREAS = [[/beaten|left alone/i, 178, 182], [/back to the bowler|blocked/i, -12, 12], [/edged|third man/i, 125, 155],
    [/reverse/i, 100, 135], [/behind square/i, -130, -100], [/pads/i, -110, -70], [/deep square/i, -100, -80], [/midwicket/i, -72, -45],
    [/long-on/i, -25, -5], [/mid-on/i, -35, -15], [/mid-off/i, 12, 32], [/cover/i, 45, 80], [/driven/i, 20, 70]];
  function shotDir(r, text) {
    const R = Math.random, w = (a, b) => (a + R() * (b - a) + 360) % 360;
    const area = text && SHOT_AREAS.find(([re]) => re.test(text));
    if (area) return Math.round(w(area[1], area[2]));
    if (r === 0) return Math.round(w(-75, 75));
    if (r === 6) return Math.round(R() < 0.75 ? w(-100, 60) : w(60, 140));   // mostly straight and leg side
    if (r === 4) return Math.round(R() < 0.8 ? w(-120, 120) : w(120, 240));   // a few behind square
    return Math.round(R() < 0.88 ? w(-140, 140) : w(140, 220));
  }
  const addShot = (st, r, dir) => { if (r > 0) (st.ww || (st.ww = [])).push(r * 1000 + dir); };
  function pickOne(arr) { return arr[Math.floor(rand() * arr.length)]; }

  // ---------- Teams ----------
  // p(name, bat, bowl, type) — type: 'pace' | 'spin' | null (doesn't bowl)
  function p(name, bat, bowl, type) { return { name, bat, bowl, type }; }

  const PRESET_TEAMS = [
    {
      id: 'hawks', name: 'Harbour Hawks', short: 'HAW', color: '#e8a33d',
      players: [
        p('R. Kalani', 82, 20, null), p('D. Mercer', 78, 20, null), p('S. Haider', 85, 35, 'spin'),
        p('J. Okafor', 76, 30, null), p('T. Lindqvist', 70, 55, 'pace'), p('M. Fernando', 64, 60, 'spin'),
        p('A. Rowe (wk)', 66, 10, null), p('K. Banda', 40, 74, 'pace'), p('Imran Qadir', 28, 78, 'spin'),
        p('L. Dupree', 22, 80, 'pace'), p('N. Tawhiri', 15, 83, 'pace'),
      ],
    },
    {
      id: 'falcons', name: 'Desert Falcons', short: 'FAL', color: '#d4573b',
      players: [
        p('Z. Hamdan', 80, 20, null), p('P. Iyer', 83, 25, null), p('C. Vos', 79, 20, null),
        p('B. Achterberg', 72, 50, 'pace'), p('Y. Siddiqui', 68, 66, 'spin'), p('O. Mensah (wk)', 70, 10, null),
        p('F. Rahimi', 58, 62, 'pace'), p('E. Castell', 35, 77, 'spin'), p('H. Nakamura', 25, 79, 'pace'),
        p('G. Pillai', 20, 76, 'spin'), p('W. Dlamini', 12, 84, 'pace'),
      ],
    },
    {
      id: 'kings', name: 'Monsoon Kings', short: 'MON', color: '#3d8fd4',
      players: [
        p('A. Chowdhury', 84, 20, null), p('T. Brennan', 77, 20, null), p('V. Rao', 81, 40, 'spin'),
        p('M. Kowalczyk', 74, 20, null), p('S. Ndlovu', 69, 63, 'pace'), p('R. Saxena (wk)', 65, 10, null),
        p('J. Ferreira', 60, 58, 'spin'), p('K. Hossain', 38, 80, 'spin'), p('D. Whitfield', 30, 76, 'pace'),
        p('U. Afridi', 18, 82, 'pace'), p('L. Moana', 14, 78, 'pace'),
      ],
    },
    {
      id: 'lions', name: 'Highland Lions', short: 'LIO', color: '#57b36a',
      players: [
        p('E. Sinclair', 79, 20, null), p('N. Bhatt', 81, 20, null), p('I. Novak', 77, 30, null),
        p('C. Adeyemi', 80, 45, 'pace'), p('F. Quinlan (wk)', 67, 10, null), p('H. Tanaka', 66, 61, 'spin'),
        p('O. Reyes', 55, 64, 'pace'), p('M. Abbasi', 36, 79, 'spin'), p('P. Gallagher', 27, 80, 'pace'),
        p('S. Mahlangu', 19, 77, 'pace'), p('B. Kerr', 13, 81, 'spin'),
      ],
    },
  ];

  function cloneTeam(t, skillShift) {
    const s = skillShift || 0;
    return {
      ...t,
      players: t.players.map(pl => ({
        ...pl,
        bat: clamp(pl.bat + s, 5, 99),
        bowl: pl.type ? clamp(pl.bowl + s, 5, 99) : pl.bowl,
      })),
    };
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // ---------- Match setup ----------
  function createMatch(cfg) {
    const overs = cfg.overs || 20;
    // Two teams, both controlled by the player (hot-seat)
    // cfg.teams lets a competition pass its own squads; otherwise use presets
    const teamA = cfg.teams ? cloneTeam(cfg.teams[0], 0) : cloneTeam(PRESET_TEAMS.find(t => t.id === cfg.teamAId) || PRESET_TEAMS[0], 0);
    const teamB = cfg.teams ? cloneTeam(cfg.teams[1], 0) : cloneTeam(PRESET_TEAMS.find(t => t.id === cfg.teamBId) || PRESET_TEAMS[1], 0);
    return {
      overs,
      maxOversPerBowler: cfg.maxOversPerBowler || Math.max(1, Math.ceil(overs / 5)),
      ...(cfg.test ? { test: { days: cfg.test.days, perDay: cfg.test.perDay, stumps: 0 } } : {}),
      maxBallsPerBatter: cfg.maxBallsPerBatter || null,   // batter retires (not out) after this many balls
      lastManStands: !!cfg.lastManStands,                 // the last batter may bat on alone
      secondOverPenalty: cfg.secondOverPenalty || 0,      // rating points a bowler loses in their 2nd+ over
      wicketFactor: cfg.wicketFactor || null,             // × the chance of a wicket on every ball (null = normal)
      pitch: cfg.pitch || 'balanced',
      teams: [teamA, teamB],
      innings: [],
      currentInnings: -1,
      result: null,
      toss: null,
    };
  }

  function doToss(match, userCall) {
    const coin = rand() < 0.5 ? 'heads' : 'tails';
    const userWon = coin === userCall;
    match.toss = { coin, winner: userWon ? 0 : 1 };
    return match.toss;
  }

  // The toss winner decides from the pitch and its own squad. Returns 'bat' or 'bowl'
  // (cpuTossDecision) or { choice, reason } (tossDecision).
  function tossDecision(match, winnerIdx) {
    const w = winnerIdx === undefined ? (match.toss ? match.toss.winner : 0) : winnerIdx;
    const ps = match.teams[w].players;
    const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
    const top = (key, n, f) => avg(ps.filter(f || (() => true)).map(p => p[key]).sort((a, b) => b - a).slice(0, n));
    const nBowl = Math.min(match.maxOversPerBowler ? Math.ceil(match.overs / match.maxOversPerBowler) : 4, ps.length);
    const batQ = top('bat', 4), bowlQ = top('bowl', nBowl, p => p.type);
    const pace = ps.filter(p => p.type === 'pace').length, spin = ps.filter(p => p.type === 'spin').length;
    switch (match.pitch) {
      case 'green':
        if (pace >= 2) return { choice: 'bowl', reason: `Green top: ${pace} seamers get first use of the moisture` };
        return { choice: 'bat', reason: 'Green top, but only one seamer in the side, so they bat first' };
      case 'dusty':
        if (spin >= 2) return { choice: 'bat', reason: `Dusty turner: bat now, then let ${spin} spinners use it as it wears` };
        return { choice: 'bat', reason: 'Dusty turner: bat first before the ball starts to grip' };
      case 'flat':
        return { choice: 'bowl', reason: 'Flat road: no total is safe here, so they chase' };
      default:
        if (batQ - bowlQ > 6) return { choice: 'bat', reason: 'Good pitch and a strong batting line-up: set a big total' };
        if (bowlQ - batQ > 6) return { choice: 'bowl', reason: 'Good pitch and a strong bowling attack: bowl first and chase' };
        return { choice: 'bowl', reason: 'Good pitch, balanced side: chase and know the target' };
    }
  }
  function cpuTossDecision(match, winnerIdx) { return tossDecision(match, winnerIdx).choice; }

  // overs in this innings: 1 in a Super Over, otherwise the match length
  function ovs(match, inn) {
    if (inn && inn.superOver) return 1;
    // a Test innings has no over limit of its own: it can last until the match runs out of overs
    if (match.test) return Math.floor((testTotalBalls(match) - matchBalls(match) + (inn ? inn.balls : 0)) / 6);
    return match.overs;
  }

  // ---------- Test matches (Testliga) ----------
  // 5 days of match.test.perDay overs. Up to 4 innings; an innings ends all out, declared, or when
  // the match runs out of overs (then it's a draw). Fewer boundaries, more dots, and the pitch wears.
  const FOLLOW_ON = 60;           // a first-innings lead this big lets the side ask the others to bat again
  // Tuned for 5 days of 20 overs: about 1 wicket every 28–30 balls, innings of ~95 runs in ~22 overs,
  // most Tests reach day 4 or 5 and fewer than 1 in 5 is drawn. set/setW: a batter in after `set` balls is harder
  // to get out; pitch: how strongly the pitch type counts (0.5 = half as much as in one-day games); worn: spinners on days 4–5.
  const TEST = { six: 0.35, four: 0.8, dot: 1.3, wkt: 1.2, tiredAfter: 4, tiredPer: 5, tiredMax: 25, set: 15, setW: 0.8, pitch: 0.5, worn: 1.15,
    declRate: 4.0, declMin: 80, declLate: 30, decl1: 170 };
  const matchBalls = m => m.innings.reduce((s, I) => s + (I.superOver ? 0 : I.balls), 0);
  const testTotalBalls = m => m.test.days * m.test.perDay * 6;
  function testDay(m) { return Math.min(m.test.days, Math.floor(matchBalls(m) / (m.test.perDay * 6)) + 1); }
  function testInfo(m) {
    if (!m.test) return null;
    const b = matchBalls(m), per = m.test.perDay * 6, day = testDay(m);
    const used = b >= testTotalBalls(m) ? per : b - (day - 1) * per;
    const total = t => m.innings.filter(I => I.bat === t).reduce((s, I) => s + I.runs, 0);
    return { day, days: m.test.days, ballsLeftToday: Math.max(0, per - used), ballsLeft: Math.max(0, testTotalBalls(m) - b), totals: [total(0), total(1)], followOn: FOLLOW_ON };
  }
  // overs this bowler has bowled today (a long spell tires: −5 per over after 4, max −25)
  function testTired(match, teamIdx, idx) {
    const sp = match.spells && match.spells[teamIdx + ':' + idx];
    if (!sp || sp.day !== testDay(match)) return 0;
    return Math.min(TEST.tiredMax, Math.max(0, sp.overs - TEST.tiredAfter) * TEST.tiredPer);
  }
  function followOnPossible(match) {
    if (!match.test || match.innings.length !== 2 || match.result || match.followOn !== undefined) return false;
    const [a, b] = match.innings;
    return a.done && b.done && a.runs - b.runs >= FOLLOW_ON;
  }
  function setFollowOn(match, yes) { match.followOn = !!yes; }
  // the captain of the side in front decides: enforce when well ahead and there's time to bowl them out
  function cpuFollowOn(match) { const [a, b] = match.innings; return a.runs - b.runs >= FOLLOW_ON && testInfo(match).ballsLeft > 30 * 6; }
  function canDeclare(match) {
    if (!match.test || match.result) return false;
    const inn = cur(match);
    return !!inn && !inn.done && !inn.superOver && match.innings.length < 4 && inn.balls > 0;
  }
  function declare(match) {
    if (!canDeclare(match)) return false;
    const inn = cur(match);
    inn.declared = true; inn.done = true; inn.bowler = null;
    decideTest(match, false);
    return true;
  }
  // computer captains: declare in the 3rd innings when the lead is safe enough for the time left
  function cpuShouldDeclare(match) {
    if (!canDeclare(match)) return false;
    const inn = cur(match), n = match.innings.length, info = testInfo(match);
    const oversLeft = info.ballsLeft / 6;
    if (n === 3) {
      const lead = info.totals[inn.bat] - info.totals[1 - inn.bat];
      // set a target the other side would need TEST.declRate an over for, while there is time to bowl them out
      return lead > 0 && (lead >= 230 || (lead >= Math.max(TEST.declMin, oversLeft * TEST.declRate)) || (oversLeft <= TEST.declLate && lead >= TEST.declMin * 0.75));
    }
    // a big first innings: declare and leave time to bowl the other side out twice
    if (n === 1) return inn.runs >= TEST.decl1 || (inn.runs >= TEST.decl1 * 0.6 && oversLeft <= testTotalBalls(match) / 6 * 0.55);
    if (n === 2) { const lead = info.totals[inn.bat] - info.totals[1 - inn.bat]; return lead >= TEST.decl1 * 0.6 && oversLeft <= testTotalBalls(match) / 6 * 0.45; }
    return false;
  }
  function decideTest(match, timeUp) {
    const n = match.innings.length, inn = match.innings[n - 1], info = testInfo(match);
    const T = match.teams, tot = info.totals;
    const wk = I => maxWkts(match, I) - I.wkts;
    if (n === 4 && inn.target !== null && inn.runs >= inn.target) {
      const w = wk(inn);
      match.result = { winner: inn.bat, text: `${T[inn.bat].name} won by ${w} wicket${w === 1 ? '' : 's'}` };
    } else if (n === 4 && !timeUp && !inn.declared) {
      const m = inn.target - 1 - inn.runs;
      match.result = m === 0 ? { winner: null, tie: true, text: 'Match tied' } : { winner: 1 - inn.bat, text: `${T[1 - inn.bat].name} won by ${m} run${m === 1 ? '' : 's'}` };
    } else if (n === 3 && !timeUp && tot[inn.bat] < tot[1 - inn.bat] && !inn.declared) {
      const m = tot[1 - inn.bat] - tot[inn.bat];
      match.result = { winner: 1 - inn.bat, innings: true, text: `${T[1 - inn.bat].name} won by an innings and ${m} run${m === 1 ? '' : 's'}` };
    } else if (timeUp || matchBalls(match) >= testTotalBalls(match)) {
      match.result = { winner: null, draw: true, text: 'Match drawn' };
    }
  }


  function startInnings(match, battingTeamIdx, opts) {
    const so = (opts && opts.superOver) || 0;
    const players = match.teams[battingTeamIdx].players;
    // Batting order: normal order, or the 3 best batters in a Super Over
    const order = so
      ? players.map((p, i) => i).sort((a, b) => players[b].bat - players[a].bat).slice(0, Math.min(3, players.length))
      : players.map((p, i) => i);
    const prev = match.innings[match.innings.length - 1];
    let target = null;
    if (!so && !match.test && match.innings.length === 1) target = match.innings[0].runs + 1;
    if (!so && match.test && match.innings.length === 3) {
      const tot = t => match.innings.filter(I => I.bat === t).reduce((s, I) => s + I.runs, 0);
      target = tot(1 - battingTeamIdx) - tot(battingTeamIdx) + 1;
    }
    if (so && prev && prev.superOver === so) target = prev.runs + 1;
    const inn = {
      superOver: so, order,
      bat: battingTeamIdx,
      bowl: 1 - battingTeamIdx,
      runs: 0, wkts: 0, balls: 0,
      extras: { wd: 0, nb: 0 },
      batters: match.teams[battingTeamIdx].players.map((_, i) => ({ idx: i, runs: 0, balls: 0, fours: 0, sixes: 0, out: null, batted: false })),
      striker: order[0], nonStriker: order[1], nextIn: 2,
      bowlers: {},            // idx -> { balls, runs, wkts, dots }
      bowler: null, lastOverBowler: null,
      overLog: [],            // per over: array of short tokens
      log: [],                // commentary events
      fow: [],
      partnership: { runs: 0, balls: 0 },
      freeHit: false,
      target,
      done: false,
    };
    inn.batters[order[0]].batted = true; inn.batters[order[1]].batted = true;
    match.innings.push(inn);
    match.currentInnings = match.innings.length - 1;
    return inn;
  }

  function cur(match) { return match.innings[match.currentInnings]; }

  // ---------- Bowling selection ----------
  function eligibleBowlers(match) {
    const inn = cur(match);
    const team = match.teams[inn.bowl];
    const all = team.players
      .map((pl, i) => ({ ...pl, idx: i, overs: Math.floor(((inn.bowlers[i] || {}).balls || 0) / 6) }));
    // canBowl: openers in competition matches don't bowl
    const canBowl = b => b.type && !b.noBowl;
    const regular = all.filter(b => canBowl(b) && b.idx !== inn.lastOverBowler && b.overs < capOf(match, b));
    // Only offer bowlers that still let the innings be finished without anyone
    // bowling two overs in a row or going over their limit
    const oversLeft = ovs(match, inn) - Math.floor(inn.balls / 6);
    const caps = {};
    for (const b of all) if (canBowl(b)) caps[b.idx] = capOf(match, b) - b.overs;
    const safe = regular.filter(b => canFinish({ ...caps, [b.idx]: caps[b.idx] - 1 }, b.idx, oversLeft - 1));
    if (safe.length) return safe;
    if (regular.length) return regular;
    // Nobody left with overs: bring on part-timers so the game never gets stuck
    const part = all.filter(b => !b.type && !b.noBowl && b.idx !== inn.lastOverBowler).map(b => ({ ...b, partTime: true }));
    if (part.length) return part;
    // Last resort: anyone fit to bowl except the previous over's bowler
    return all.filter(b => b.idx !== inn.lastOverBowler).map(b => ({ ...b, extraOver: true }));
  }

  // a player's own over limit (openers from Season 5 bowl just one over), never above the match limit
  function capOf(match, p) { return p.maxOvers != null ? Math.min(p.maxOvers, match.maxOversPerBowler) : match.maxOversPerBowler; }

  // Greedy check: always give the next over to whoever has the most overs left
  // (excluding the previous bowler). This is optimal for "no two in a row".
  function canFinish(caps, last, remaining) {
    const left = { ...caps };
    let prev = last;
    for (let k = 0; k < remaining; k++) {
      let best = null;
      for (const id in left) if (String(id) !== String(prev) && left[id] > 0 && (best === null || left[id] > left[best])) best = id;
      if (best === null) return false;
      left[best]--; prev = best;
    }
    return true;
  }

  function needsBowler(match) {
    const inn = cur(match);
    return !inn.done && inn.bowler === null;
  }

  function setBowler(match, idx) {
    const inn = cur(match);
    inn.bowler = idx;
    if (!inn.bowlers[idx]) inn.bowlers[idx] = { balls: 0, runs: 0, wkts: 0, dots: 0, wides: 0, nbs: 0, maidens: 0, fours: 0, sixes: 0 };
    inn.bowlers[idx].overStartRuns = inn.bowlers[idx].runs;
    if (match.test) {
      const key = inn.bowl + ':' + idx, day = testDay(match);
      match.spells = match.spells || {};
      const sp = match.spells[key];
      match.spells[key] = sp && sp.day === day ? { day, overs: sp.overs + 1 } : { day, overs: 1 };
    }
    if (inn.bowlers[idx].order === undefined) inn.bowlers[idx].order = Object.keys(inn.bowlers).length;
    inn.overLog.push([]);
  }

  function cpuChooseBowler(match) {
    const options = eligibleBowlers(match);
    const inn = cur(match);
    const overNo = Math.floor(inn.balls / 6);
    const death = overNo >= ovs(match, inn) * 0.8;
    const pp = overNo < ovs(match, inn) * 0.3;
    // Score each bowler: skill + pitch fit + phase fit; keep best bowler overs for death
    let best = null, bestScore = -Infinity;
    for (const b of options) {
      // a tired second over counts against a bowler
      let s = (match.secondOverPenalty && b.overs >= 1 && !inn.superOver ? b.bowl - match.secondOverPenalty : b.bowl) + rand() * 10;
      if (match.test) { const sp = match.spells && match.spells[inn.bowl + ':' + b.idx]; s -= testTired(match, inn.bowl, b.idx) + (sp && sp.day === testDay(match) && sp.overs >= TEST.tiredAfter ? 6 : 0); }
      if (match.pitch === 'dusty' && b.type === 'spin') s += 8;
      if (match.pitch === 'green' && b.type === 'pace') s += 8;
      if ((pp || death) && b.type === 'pace') s += 4;
      const remaining = capOf(match, b) - b.overs;
      const oversLeft = ovs(match, inn) - overNo;
      // save top bowlers for the end unless we must use them
      if (!death && b.bowl >= 78 && remaining <= 1 && oversLeft > 3) s -= 12;
      if (s > bestScore) { bestScore = s; best = b; }
    }
    if (!best) { // fallback: anyone who isn't the last bowler
      const team = match.teams[inn.bowl];
      const i = team.players.findIndex((_, k) => k !== inn.lastOverBowler);
      return i;
    }
    return best.idx;
  }

  // ---------- Probability model ----------
  function phaseOf(match, inn) {
    if (inn.superOver) return 'death';
    if (match.test) return 'middle';
    const overNo = Math.floor(inn.balls / 6);
    if (overNo < Math.max(1, Math.round(match.overs * 0.3))) return 'powerplay';
    if (overNo >= Math.floor(match.overs * 0.8)) return 'death';
    return 'middle';
  }

  // A bowler's rating for the current ball: a second (or later) over can be bowled tired,
  // costing match.secondOverPenalty rating points (Städtepokal)
  function effectiveBowl(match, inn, idx) {
    const p = match.teams[inn.bowl].players[idx];
    const st = inn.bowlers[idx];
    const tired = match.secondOverPenalty && !inn.superOver && st && st.balls >= 6;
    return Math.max(5, p.bowl - (tired ? match.secondOverPenalty : 0) - (match.test ? testTired(match, inn.bowl, idx) : 0));
  }

  function ballProbabilities(match, batMode, bowlPlan) {
    const inn = cur(match);
    const batTeam = match.teams[inn.bat], bowlTeam = match.teams[inn.bowl];
    const batter = batTeam.players[inn.striker];
    const bstat = inn.batters[inn.striker];
    const bowler = bowlTeam.players[inn.bowler];
    const w = { ...BAT_TABLES[batMode] };
    let mul = (k, f) => { w[k] *= f; };

    // Bowling plan
    const plan = BOWL_PLANS[bowlPlan];
    for (const k in plan.mult) mul(k, plan.mult[k]);

    // Skill: the bowler's own quality and the batter's own quality each count.
    // q > 0 = better than average. Tuned so a weak bowler (~40) goes for ~12–13 an over
    // and a top one (~85) for ~7.5–8, without changing the average team score.
    const bq = (effectiveBowl(match, inn, inn.bowler) - SKILL.bowlMid) / SKILL.bowlSpread;
    const aq = (batter.bat - SKILL.batMid) / SKILL.batSpread;
    mul('4', Math.exp(-SKILL.b4 * bq + SKILL.a4 * aq));
    mul('6', Math.exp(-SKILL.b6 * bq + SKILL.a6 * aq));
    mul('0', Math.exp(SKILL.b0 * bq - SKILL.a0 * aq));
    mul('W', Math.exp(SKILL.bW * bq - SKILL.aW * aq));

    // Getting set: after 25 balls a batter is set (openers in competition matches after 12 balls).
    const opener = !!(batter.noBowl || batter.opener);
    if (match.test) { if (bstat.balls >= TEST.set) { mul('W', TEST.setW); mul('4', 1.1); mul('6', 1.1); } }
    else if (bstat.balls >= (opener ? 12 : 25)) { mul('W', 0.85); mul('4', 1.1); mul('6', 1.1); }

    // Phase
    const phase = phaseOf(match, inn);
    if (phase === 'powerplay') { mul('4', 1.15); mul('6', 1.05); }
    // a competition format can make wickets a little rarer (Season 5 on: 5 batters, so fewer all-outs)
    if (match.wicketFactor && !inn.superOver) mul('W', match.wicketFactor);
    if (match.test) {
      mul('6', TEST.six); mul('4', TEST.four); mul('0', TEST.dot); mul('W', TEST.wkt);
      const day = testDay(match), ty = bowler.type;
      if (day === 1 && ty === 'pace') mul('W', 1.1);                         // fresh pitch: a bit for the seamers
      if (day >= 4) { mul('W', ty === 'spin' ? TEST.worn : 1 + (TEST.worn - 1) / 3); mul('0', 1.05); }  // worn pitch: spinners on top
    }
    if (phase === 'death') { mul('6', 1.2); mul('4', 1.1); mul('W', 1.1); }

    // Pitch
    const pt = match.pitch, ty = bowler.type;
    if (match.test && TEST.pitch !== 1) { const raw = mul; mul = (k, f) => raw(k, Math.pow(f, TEST.pitch)); }
    if (pt === 'flat') { mul('W', 0.85); mul('4', 1.12); mul('6', 1.12); }
    if (pt === 'green') { if (ty === 'pace') { mul('W', 1.3); mul('4', 0.9); } else mul('W', 0.9); }
    if (pt === 'dusty') { if (ty === 'spin') { mul('W', 1.35); mul('0', 1.1); } else mul('W', 0.95); }

    // Free hit: can only be run out
    // Free hit: a fixed table, whoever is batting or bowling. A wicket can only be a run-out.
    if (inn.freeHit) Object.assign(w, { 0: 15, 1: 20, 2: 0, 3: 0, 4: 30, 6: 30, W: 5 });

    const total = OUTCOME_KEYS.reduce((s, k) => s + w[k], 0);
    const probs = {};
    for (const k of OUTCOME_KEYS) probs[k] = w[k] / total;

    const sloppy = Math.exp(-SKILL.bX * bq);    // weaker bowlers bowl more wides and no-balls
    const wideP = BASE_WIDE * plan.wide * (ty === 'spin' ? 0.6 : 1) * sloppy;
    const nbP = BASE_NOBALL * plan.nb * (ty === 'spin' ? 0.3 : 1) * sloppy;
    return { legal: probs, wideP, nbP, phase };
  }

  // ---------- Dismissals ----------
  function pickDismissal(match, batMode, freeHit) {
    const inn = cur(match);
    const bowler = match.teams[inn.bowl].players[inn.bowler];
    if (freeHit) return 'run out';          // a run-out happens only on a free hit
    const w = { caught: 52, bowled: 18, lbw: 15, stumped: bowler.type === 'spin' ? 7 : 0, 'caught behind': bowler.type === 'pace' ? 10 : 3 };
    if (batMode === 'attack') { w.caught *= 1.35; w.stumped *= 1.5; w.lbw *= 0.7; }
    if (batMode === 'defend') { w.caught *= 0.7; w.lbw *= 1.3; w.bowled *= 1.2; }
    return pickWeighted(w);
  }

  function fielderName(match, excludeIdx) {
    const team = match.teams[cur(match).bowl];
    const others = team.players.filter((_, i) => i !== excludeIdx);
    return pickOne(others).name;
  }

  // ---------- Commentary ----------
  const LINES = {
    '0': ['Defended solidly back to the bowler.', 'Beaten outside off! Dot ball.', 'Straight to cover. No run.', 'Left alone outside off.', 'Good length, blocked.'],
    '1': ['Worked off the pads for a single.', 'Pushed into the gap, quick single.', 'Dabbed to third man for one.', 'Tapped to mid-on and they scamper through.'],
    '2': ['Driven into the gap, they come back for two.', 'Clipped to deep square, comfortable couple.', 'Good running — two runs.'],
    '3': ['Chased down just inside the rope — three!', 'Superb running, three taken.'],
    '4': ['FOUR! Cracking cover drive.', 'FOUR! Pulled away behind square.', 'FOUR! Edged and it races to the fence.', 'FOUR! Lofted over mid-off.', 'FOUR! Flicked through midwicket.'],
    '6': ['SIX! Launched over long-on!', 'SIX! Into the stands at deep midwicket!', 'SIX! Cleared the rope with ease.', 'SIX! Reverse-swept for maximum!'],
    'WD': ['Wide, down the leg side.', 'Wide — too far outside off.'],
    'NB': ['No-ball! Overstepped. Free hit coming up.'],
  };

  function dismissalText(how, bowlerName, fielder) {
    switch (how) {
      case 'caught': return `c ${fielder} b ${bowlerName}`;
      case 'caught behind': return `c †keeper b ${bowlerName}`;
      case 'bowled': return `b ${bowlerName}`;
      case 'lbw': return `lbw b ${bowlerName}`;
      case 'stumped': return `st †keeper b ${bowlerName}`;
      case 'run out': return `run out (${fielder})`;
      default: return how;
    }
  }

  // ---------- Bowl one delivery ----------
  function bowlBall(match, batMode, bowlPlan) {
    const inn = cur(match);
    if (inn.done) throw new Error('Innings over');
    if (inn.bowler === null) throw new Error('Choose a bowler first');

    const batTeam = match.teams[inn.bat], bowlTeam = match.teams[inn.bowl];
    const bowlerP = bowlTeam.players[inn.bowler];
    const bw = inn.bowlers[inn.bowler];
    const st = inn.batters[inn.striker];
    const strikerName = batTeam.players[inn.striker].name;
    const { legal, wideP, nbP, phase } = ballProbabilities(match, batMode, bowlPlan);
    const overNum = Math.floor(inn.balls / 6);
    const ballInOver = (inn.balls % 6) + 1;
    const ev = {
      over: overNum, ball: ballInOver, batter: strikerName, bowler: bowlerP.name, batIdx: inn.striker, bowlIdx: inn.bowler,
      batMode, bowlPlan, probs: legal, phase, freeHit: inn.freeHit, roll: rand(),
    };
    const tokens = inn.overLog[inn.overLog.length - 1];

    // Extras first
    const xr = rand();
    if (xr < wideP) {
      inn.runs += 1; inn.extras.wd += 1; bw.runs += 1; bw.wides += 1; inn.partnership.runs += 1;
      ev.type = 'wide'; ev.runs = 1; ev.text = pickOne(LINES.WD); tokens.push('wd');
      inn.log.push(ev); checkEnd(match); return ev;
    }
    if (xr < wideP + nbP) {
      // No-ball: +1 and the batter can still score off it
      const off = pickWeighted({ 0: 40, 1: 35, 2: 8, 4: 12, 6: 5 });
      const r = Number(off);
      inn.runs += 1 + r; inn.extras.nb += 1; bw.runs += 1 + r; bw.nbs += 1;
      st.runs += r; if (r === 4) st.fours++; if (r === 6) st.sixes++;
      inn.partnership.runs += 1 + r;
      matchup(inn, inn.striker, inn.bowler).r += r;
      if (r % 2 === 1) swapStrike(inn);
      inn.freeHit = true;
      ev.dir = shotDir(r); addShot(st, r, ev.dir);
      ev.type = 'noball'; ev.runs = 1 + r; ev.text = pickOne(LINES.NB) + (r ? ` And ${r} off the bat!` : '');
      milestone(st, ev, strikerName);
      tokens.push(r ? `nb+${r}` : 'nb');
      inn.log.push(ev); checkEnd(match); return ev;
    }

    // Legal delivery
    const facedIdx = inn.striker;
    const out = pickWeighted(legal);
    const wasFreeHit = inn.freeHit;
    inn.freeHit = false;
    inn.balls += 1; bw.balls += 1; st.balls += 1; inn.partnership.balls += 1;
    const mu = matchup(inn, facedIdx, inn.bowler); mu.b += 1;
    ev.outcome = out;

    if (out === 'W') {
      const how = pickDismissal(match, batMode, wasFreeHit);
      const fielder = fielderName(match, how === 'run out' ? -1 : inn.bowler);
      st.out = { how, text: dismissalText(how, bowlerP.name, fielder) };
      if (how !== 'run out') {
        bw.wkts += 1; mu.o += 1;
        bw.streak = (bw.streak || 0) + 1;
        if (bw.streak === 3) { ev.hatTrick = true; bw.ht = (bw.ht || 0) + 1; }
        if (bw.wkts >= 3) ev.haul = bw.wkts;
      }
      bw.dots += 1;
      inn.wkts += 1;
      inn.fow.push({ wkt: inn.wkts, runs: inn.runs, over: oversStr(inn.balls), batter: strikerName });
      ev.type = 'wicket'; ev.runs = 0; ev.how = how;
      if (how === 'caught' || how === 'run out') ev.dir = shotDir(how === 'caught' ? 4 : 1);
      ev.text = `OUT! ${strikerName} ${st.out.text}. ${st.runs} (${st.balls})`;
      if (ev.hatTrick) ev.text += ` HAT-TRICK for ${bowlerP.name}!`;
      tokens.push('W');
      endPartnership(inn, wasPair(inn), true);
      if (inn.wkts < maxWkts(match, inn)) {
        const nb = nextBatter(match, inn, facedIdx);
        if (nb !== null) inn.striker = nb;
        else if (match.lastManStands && !inn.superOver) {
          // Last man stands: the partner bats on alone and always keeps the strike
          inn.striker = inn.nonStriker; inn.nonStriker = null; inn.alone = true;
          ev.lastMan = match.teams[inn.bat].players[inn.striker].name;
          ev.text += ` ${ev.lastMan} bats on alone.`;
        } else inn.noBatters = true;
      }
    } else {
      const r = Number(out);
      inn.runs += r; bw.runs += r; st.runs += r; inn.partnership.runs += r;
      mu.r += r; bw.streak = 0;
      if (r === 0) bw.dots += 1;
      if (r === 4) { st.fours++; bw.fours++; }
      if (r === 6) { st.sixes++; bw.sixes++; }
      ev.type = 'runs'; ev.runs = r; ev.text = pickOne(LINES[out]);
      ev.dir = shotDir(r, ev.text); addShot(st, r, ev.dir);
      milestone(st, ev, strikerName);
      tokens.push(r === 0 ? '•' : String(r));
      if (r % 2 === 1) swapStrike(inn);
    }

    // Ball limit: the batter retires not out and the next one comes in
    if (match.maxBallsPerBatter && !inn.superOver && !st.out && !st.returned && st.balls >= match.maxBallsPerBatter) {
      const nb = nextBatter(match, inn, facedIdx);
      if (nb === null) {
        st.returned = true;   // nobody else left, so they bat on
      } else {
        st.retired = true;
        st.retiredOrder = inn.retireCount = (inn.retireCount || 0) + 1;
        endPartnership(inn, wasPair(inn), false);
        if (inn.striker === facedIdx) inn.striker = nb; else inn.nonStriker = nb;
        ev.retired = strikerName;
        ev.text += ` ${strikerName} retires not out on ${st.runs} (${st.balls}).`;
      }
    }

    // End of over
    if (inn.balls % 6 === 0) {
      ev.endOfOver = true;
      if (bw.runs === bw.overStartRuns) { bw.maidens += 1; ev.maiden = true; }
      inn.lastOverBowler = inn.bowler;
      inn.bowler = null;
      swapStrike(inn);
    }
    inn.log.push(ev);
    checkEnd(match);
    if (match.test && (ev.endOfOver || inn.done) && !match.result) {
      const done = Math.floor(matchBalls(match) / (match.test.perDay * 6));
      if (done > (match.test.stumps || 0)) { match.test.stumps = done; ev.stumps = done; }
    }
    return ev;
  }

  // Batter v bowler: runs, balls and dismissals for each pair (for the head-to-head on player cards)
  function matchup(inn, bat, bowl) {
    inn.vs = inn.vs || {};
    const k = bat + '|' + bowl;
    return inn.vs[k] || (inn.vs[k] = { r: 0, b: 0, o: 0 });
  }
  // Partnerships: each one is kept when it ends (wicket or retirement); the last one stays open
  function wasPair(inn) { return [inn.striker, inn.nonStriker].filter(x => x !== null && x !== undefined); }
  function endPartnership(inn, pair, wicket) {
    inn.parts = inn.parts || [];
    if (inn.partnership.balls || inn.partnership.runs) inn.parts.push({ pair, runs: inn.partnership.runs, balls: inn.partnership.balls, wkt: wicket ? inn.wkts : null });
    inn.partnership = { runs: 0, balls: 0 };
  }

  // Remember the ball on which a batter reached 30 and 50 (for the fastest-thirty / fifty records)
  function milestone(st, ev, name) {
    for (const n of [30, 50]) {
      const k = 'b' + n;
      if (!st[k] && st.runs >= n) { st[k] = Math.max(1, st.balls); ev.milestone = n; ev.text += ` ${n === 50 ? 'FIFTY' : 'Thirty'} for ${name} off ${st[k]} balls!`; }
    }
  }

  // Next batter in: a fresh one if any are left, otherwise a retired batter comes back
  // (earliest retired first) and bats on with no ball limit.
  function nextBatter(match, inn, exclude) {
    const order = inn.order || match.teams[inn.bat].players.map((p, i) => i);
    if (inn.nextIn < order.length) { const i = order[inn.nextIn++]; inn.batters[i].batted = true; return i; }
    const back = inn.batters
      .filter(b => b.retired && !b.out && !b.returned && b.idx !== exclude && b.idx !== inn.striker && b.idx !== inn.nonStriker)
      .sort((a, b) => a.retiredOrder - b.retiredOrder)[0];
    if (back) { back.returned = true; return back.idx; }
    return null;
  }

  function maxWkts(match, inn) {
    const n = match.teams[inn.bat].players.length - 1;
    if (inn.superOver) return Math.min(2, n);
    return match.lastManStands ? n + 1 : n;   // last man stands: every batter has to be out
  }

  function swapStrike(inn) {
    if (inn.alone || inn.nonStriker === null) return;   // a lone batter keeps the strike
    const t = inn.striker; inn.striker = inn.nonStriker; inn.nonStriker = t;
  }

  function checkEnd(match) {
    const inn = cur(match);
    if (match.test) {
      const allOut = inn.wkts >= maxWkts(match, inn) || !!inn.noBatters;
      const timeUp = matchBalls(match) >= testTotalBalls(match);
      const chased = inn.target !== null && inn.runs >= inn.target;
      if (allOut || timeUp || chased) { inn.done = true; inn.bowler = null; decideTest(match, timeUp && !allOut && !chased); }
      return;
    }
    const allOut = inn.wkts >= maxWkts(match, inn) || !!inn.noBatters;
    const oversDone = inn.balls >= ovs(match, inn) * 6;
    const chased = inn.target !== null && inn.runs >= inn.target;
    if (allOut || oversDone || chased) {
      inn.done = true; inn.bowler = null;
      if (match.innings.length % 2 === 0) decideResult(match);
    }
  }

  const MAX_SUPER_OVERS = 5;
  const ordinal = n => n === 1 ? '' : `${n}${n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'} `;

  // Decides the last pair of innings (the match, or a Super Over). A tie never ends the
  // match: it sets pendingSuperOver and the next Super Over decides it.
  function decideResult(match) {
    const n = match.innings.length;
    const a = match.innings[n - 2], b = match.innings[n - 1];
    const tA = match.teams[a.bat], tB = match.teams[b.bat];
    const so = b.superOver;
    let winner = null;
    if (b.runs >= b.target) winner = b.bat;
    else if (b.runs < a.runs) winner = a.bat;

    if (winner === null) {
      if (so < MAX_SUPER_OVERS) { match.pendingSuperOver = true; return; }
      // Extremely rare: still level after 5 Super Overs. Most boundaries in the whole match wins.
      const bnd = t => match.innings.filter(I => I.bat === t).reduce((s, I) => s + I.batters.reduce((x, y) => x + y.fours + y.sixes, 0), 0);
      winner = bnd(0) !== bnd(1) ? (bnd(0) > bnd(1) ? 0 : 1) : (Math.random() < 0.5 ? 0 : 1);
      match.pendingSuperOver = false;
      match.result = { winner, superOvers: so, text: `Still level after ${so} Super Overs. ${match.teams[winner].name} win on boundary count` };
      return;
    }
    match.pendingSuperOver = false;
    if (!so) {
      if (winner === b.bat) {
        const w = maxWkts(match, b) - b.wkts, left = match.overs * 6 - b.balls;
        match.result = { winner, text: `${tB.name} won by ${w} wicket${w === 1 ? '' : 's'} (${left} ball${left === 1 ? '' : 's'} left)` };
      } else {
        const m = a.runs - b.runs;
        match.result = { winner, text: `${tA.name} won by ${m} run${m === 1 ? '' : 's'}` };
      }
      return;
    }
    const main = match.innings[0];
    match.result = {
      winner, superOvers: so,
      text: `Scores level on ${main.runs}. ${match.teams[winner].name} won the ${ordinal(so)}Super Over (${tA.short || tA.name} ${a.runs}/${a.wkts} v ${tB.short || tB.name} ${b.runs}/${b.wkts})`,
    };
  }

  // Start whatever innings comes next: the chase, a Super Over, or the second half of one.
  // Returns false when the match is over.
  function startNextInnings(match) {
    if (match.result) return false;
    if (match.test) {
      const n = match.innings.length, last = match.innings[n - 1];
      if (!last.done || n >= 4) return false;
      if (followOnPossible(match)) return false;          // the captain decides first (setFollowOn)
      let bat;
      if (n === 1) bat = 1 - last.bat;
      else if (n === 2) bat = match.followOn ? last.bat : match.innings[0].bat;
      else bat = [0, 1].find(t => match.innings.filter(I => I.bat === t).length < 2);
      startInnings(match, bat);
      return true;
    }
    const n = match.innings.length;
    const last = match.innings[n - 1];
    if (!last.done) return false;
    if (n === 1) { startInnings(match, 1 - last.bat); return true; }
    if (match.pendingSuperOver) {
      // the side that batted second in the previous pair bats first
      const so = (last.superOver || 0) + 1;
      match.pendingSuperOver = false;
      startInnings(match, last.bat, { superOver: so });
      return true;
    }
    if (last.superOver && n % 2 === 1) { startInnings(match, 1 - last.bat, { superOver: last.superOver }); return true; }
    return false;
  }

  // ---------- CPU decision making ----------
  function cpuBatMode(match) {
    const inn = cur(match);
    if (match.test && !inn.superOver) return testBatMode(match, inn);
    const ballsLeft = ovs(match, inn) * 6 - inn.balls;
    const wktsLeft = maxWkts(match, inn) - inn.wkts;
    const phase = phaseOf(match, inn);
    const batter = match.teams[inn.bat].players[inn.striker];
    if (inn.freeHit) return 'attack';
    // Short formats (10 overs or fewer): there's no time to build, so captains attack early.
    // How hard depends on the share of wickets left, since small squads have few to lose.
    if (match.overs <= 10) {
      // wickets in hand per over remaining: high = can afford risk
      const perOver = wktsLeft / Math.max(ballsLeft / 6, 1);
      const lastOver = ballsLeft <= 6;
      const attackChance = wktsLeft <= 2 && ballsLeft > 18 ? 0 : perOver >= 0.9 ? 0.8 : perOver >= 0.6 ? 0.45 : perOver >= 0.4 ? 0.12 : 0.04;
      if (inn.target !== null) {
        const need = inn.target - inn.runs;
        const rrr = (need / Math.max(ballsLeft, 1)) * 6;
        if (rrr > 10 || (lastOver && rrr > 6)) return 'attack';
        if (rrr > 7.5) return perOver >= 0.5 || ballsLeft <= 12 ? 'attack' : 'normal';
        if (rrr < 5 && wktsLeft <= 1) return 'defend';
        return rand() < attackChance * 0.5 ? 'attack' : 'normal';
      }
      if (lastOver && wktsLeft >= 1) return 'attack';
      if (wktsLeft <= 1 && ballsLeft > 12) return 'defend';
      return rand() < attackChance ? 'attack' : 'normal';
    }
    if (inn.target !== null) {
      const need = inn.target - inn.runs;
      const rrr = (need / Math.max(ballsLeft, 1)) * 6;
      if (rrr > 11) return 'attack';
      if (rrr > 8.5) return wktsLeft >= 4 || ballsLeft < 18 ? 'attack' : 'normal';
      if (rrr < 5 && wktsLeft <= 4) return 'defend';
      if (rrr < 4.5) return 'defend';
      return 'normal';
    }
    if (phase === 'death' && wktsLeft >= 3) return 'attack';
    if (wktsLeft <= 3 && ballsLeft > 24) return 'defend';
    if (phase === 'powerplay' && batter.bat >= 75 && rand() < 0.35) return 'attack';
    if (phase === 'middle' && wktsLeft >= 7 && rand() < 0.25) return 'attack';
    return 'normal';
  }

  function testBatMode(match, inn) {
    const info = testInfo(match), oversLeft = info.ballsLeft / 6, wktsLeft = maxWkts(match, inn) - inn.wkts;
    if (inn.freeHit) return 'attack';
    if (inn.target !== null) {
      const need = inn.target - inn.runs, rpo = need / Math.max(oversLeft, 0.5);
      if (rpo > 7 || (wktsLeft <= 1 && rpo > 3)) return 'defend';          // can't get there: bat out the draw
      if (rpo > 4.5 && wktsLeft >= 3) return 'attack';
      return 'normal';
    }
    if (match.innings.length === 3) {
      const lead = info.totals[inn.bat] - info.totals[1 - inn.bat];
      if (lead > 60 && oversLeft < 30) return 'attack';                      // quick runs before a declaration
      if (lead < 0 && oversLeft < 20) return 'defend';                       // save the match
    }
    if (wktsLeft <= 1) return 'defend';
    return rand() < 0.15 ? 'attack' : rand() < 0.2 ? 'defend' : 'normal';
  }
  function cpuBowlPlan(match) {
    const inn = cur(match);
    if (match.test && !inn.superOver) {
      if (inn.target !== null) { const info = testInfo(match), rpo = (inn.target - inn.runs) / Math.max(info.ballsLeft / 6, 0.5); return rpo > 5 ? 'attack' : 'tight'; }
      return inn.batters[inn.striker].balls < 6 ? 'attack' : rand() < 0.3 ? 'tight' : 'normal';
    }
    const ballsLeft = ovs(match, inn) * 6 - inn.balls;
    const phase = phaseOf(match, inn);
    if (inn.target !== null) {
      const need = inn.target - inn.runs;
      const rrr = (need / Math.max(ballsLeft, 1)) * 6;
      if (rrr < 6) return 'attack';    // need wickets to win
      // squeeze them; in short formats only now and then, otherwise the chase can't get its boundaries
      if (rrr > 10) return match.overs > 10 || rand() < (match.secondOverPenalty ? 0.3 : 0.5) ? 'tight' : 'normal';   // cup: 30%, league: 50% keeps chases ~50/50
    }
    if (inn.batters[inn.striker].balls < 4) return 'attack'; // new batter
    if (phase === 'death') return rand() < 0.6 ? 'tight' : 'normal';
    if (phase === 'powerplay') return rand() < 0.4 ? 'attack' : 'normal';
    return 'normal';
  }

  // ---------- Win probability ----------
  // Plays the rest of the match `n` times from the current ball with the computer's choices and
  // counts how often each side wins (Super Overs included).
  // Returns the chance (0..1) that teams[0] wins.
  function winProbability(match, n) {
    if (match.result) return match.result.winner === 0 ? 1 : match.result.winner === 1 ? 0 : 0.5;
    const snap = JSON.stringify(match, (k, v) => (k === 'log' ? [] : v));
    let w0 = 0;
    n = n || 200;
    for (let s = 0; s < n; s++) {
      const m = JSON.parse(snap);
      let guard = 0;
      while (!m.result && guard++ < 400) {
        const inn = cur(m);
        if (inn.done) {
          if (!startNextInnings(m)) break;
          continue;
        }
        if (needsBowler(m)) setBowler(m, cpuChooseBowler(m));
        bowlBall(m, cpuBatMode(m), cpuBowlPlan(m));
      }
      if (m.result) w0 += m.result.winner === 0 ? 1 : 0;
    }
    return w0 / n;
  }

  // ---------- Formatting helpers ----------
  function oversStr(balls) { return `${Math.floor(balls / 6)}.${balls % 6}`; }
  function runRate(runs, balls) { return balls ? (runs * 6 / balls) : 0; }

  const api = {
    BAT_TABLES, BOWL_PLANS, PITCHES, PRESET_TEAMS,
    createMatch, doToss, cpuTossDecision, tossDecision, startInnings, cur, effectiveBowl,
    eligibleBowlers, needsBowler, setBowler, cpuChooseBowler, capOf,
    testInfo, followOnPossible, setFollowOn, cpuFollowOn, canDeclare, declare, cpuShouldDeclare, testDay,
    TEST, ballProbabilities, bowlBall, cpuBatMode, cpuBowlPlan, startNextInnings,
    oversStr, runRate, setRandom, mulberry32, phaseOf, winProbability,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CricketEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
