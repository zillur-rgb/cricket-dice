/* Cricket Dice UI (3/7): How it works, saving (online, offline copy, profiles), navigation and lookups.
   The js/*.js files are plain scripts loaded in order by index.html and share one scope:
   a name declared at the top of one file can be used in the files after it. */
'use strict';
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
    <p>If a 5 means out, a batter survives only ~6 balls on average. In real T20 cricket a wicket falls roughly every 18–20 balls. So each ball is resolved from a <b>weighted table</b>. The delivery bar shows the odds, and the needle shows where the roll landed.</p>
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
      <li><b>From Season 5: 24 clubs</b>: Wiesbaden, Jena and Braunschweig join after Season 4. 24 clubs of 5 players; Städteliga in four divisions of 6 (each club plays its division once; the winner goes up, the last club goes down, and the upper Liga's 5th plays the lower Liga's 2nd in a play-off for one more place), Städtepokal in 6 groups of 4 (top 2 and the 4 best thirds reach the Round of 16). Both 7 overs a side and everyone bowls, in a fixed order: the two best bowlers among the three non-openers bowl 2 overs each (the best overs 1 and 7, the other overs 3 and 6); the other three, both openers included, bowl one over each (overs 2, 4 and 5, weakest first). A main bowler's 2nd over costs 15 bowling; the other three bowl at −15 when their bowling rating is above 50. The Städtepokal scores more (an innings averages about 76) than the Städteliga (about 64); Städtepokal batters retire not out after 15 balls. With 5 batters a wicket is a bit less likely on each ball, so all-outs stay rare (about 3%). Players not drafted are reserves until a club picks them.</li>
      <li><b>Ratings every 4 seasons</b>: after Season 4, 8, 12 … each player's BAT and BOWL move by up to ±7, by how they played over those 4 seasons compared with what their rating promised.</li>
      <li><b>City clubs</b> (until Season 4): 21 clubs of 6 players (Dresden joined as the 21st). Every club plays both competitions with the same squad: the <b>Städteliga</b> (three divisions of 7, one club rests each round; the top of each table is champion, with no semifinals or final (seasons before this change still had them); 2 up, 2 down by the table) and the <b>Städtepokal</b> (7 groups of 3; the top 2 of each group and the 2 best third-placed clubs reach the Round of 16, then quarterfinals, semifinals and the final). Both competitions are one season: the draft opens when both are finished. Seasons started before Dresden joined keep their old format (18 clubs in divisions of 6, 20 in the cup).</li>
      <li><b>Award ceremony</b>: after the last match of a season a ceremony opens before the draft. For each Liga and the Städtepokal: champion, runner-up, player of the competition, best batter (most runs) and best bowler (most wickets). Then promoted and relegated clubs, moments of the season (highest score, best bowling, fastest fifty, closest finish), Golden Bat and Golden Ball (all competitions together), Club of the Season (biggest climb in the club ranking), the Double, the Team of the Season (2 batters, 2 all-rounders, 2 bowlers and a captain) and the Player of the Season. Winners keep a badge on their player card; History has a Hall of Fame and every ceremony can be watched again.</li>
      <li><b>Club ranking</b>: every club started at 1000 points. After each Städteliga or Städtepokal match the winner takes points from the loser: more for beating a stronger club, a little more for a big win, more in semifinals and finals. From Season ${(state.db && state.db.clubs && state.db.clubs.rankResetFrom) || 'next'} on, every club goes back to 1000 when a new season starts; clubs on equal points keep the order they finished in last season. The ▲/▼ arrow shows how many places a club moved since the start of the current round.</li>
      <li><b>Team of the Round</b> ⭐: after every Städteliga round (all three divisions) and every Städtepokal round, the 2 best batters, 2 best all-rounders and 2 best bowlers by Player of the Match points.</li>
      <li><b>Derbies</b> 🔥: neighbouring clubs (Nordderby Hamburg v Bremen, Rheinderby Köln v Düsseldorf, Sachsenderby Leipzig v Dresden and more) get a derby tag and a head-to-head record. Only a label: the match plays the same.</li>
      <li><b>Banners</b>: thirties, fifties, hat-tricks (3 wickets in 3 balls by one bowler) and 3+ wicket hauls get a banner with the player's name and numbers.</li>
      <li><b>Openers don't bowl</b> (in every season; from Season 5 the other three bowl in a fixed order, see above): the two best batters open and never bowl. The other 4 share the overs (Städteliga 5, Städtepokal 6), max 2 each, never two in a row. A bowler's second over is bowled tired: −30 bowling rating for that over.</li>
      <li><b>Form</b> 🔥 ❄️: a player's last 5 matches compared with their career average give up to ±4 rating points for the next match. It's temporary and fades as new matches are played.</li>
      <li><b>The draft</b> (between seasons): from Season 6 each club keeps its best performer of the season (Städteliga and Städtepokal together; until Season 4 it was 2, and the Season 5 draft had no keepers and went by the club ranking, rank 1 first); everyone else is drafted, revealed one round at a time with each player's last Städteliga and Städtepokal numbers. A draft rating (overall rating ±15 for last season's performance) decides who goes first; the weakest squad picks first, snake order. Draft ratings only count for the draft.</li>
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
  // look for a new version on start and whenever the app comes back to the front (phones keep it open for days)
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {}));
  // a new version has taken over: load it, unless a match is being played (it updates the next time the app opens)
  let hadSW = !!navigator.serviceWorker.controller, reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadSW && !reloading && !state.match) { reloading = true; location.reload(); }
    hadSW = true;
  });
}
// going to the background (or another app): put the match in progress online, so another device can carry it on
document.addEventListener('visibilitychange', () => { if (!document.hidden) { syncNow(true); pullIfNewer(); } else if (liveMatchInProgress()) shareLive(true); });
// Back in the app (a phone keeps it open in the background, a computer keeps the tab): if another device
// saved since this one loaded, load the profile again, so a match played on the other device can be resumed here
let pulling = false;
async function pullIfNewer() {
  if (pulling || state.store !== 'cloud' || !state.profile || !state.db || state.unsynced || state.busy || liveSync.busy || navigator.onLine === false) return;
  pulling = true;
  try {
    const { res, j } = await api('api/db?part=rev');
    if (!res.ok || !j || typeof j.rev !== 'number' || j.rev === (state.db.rev || 0)) return;
    const playing = ['play', 'break', 'superover'].includes(state.screen);
    modal.hidden = true;
    if (await openProfile()) {
      if (liveMatchInProgress() && playing) resumeLive();
      showToast('Up to date with your other device');
    }
  } catch (_) { /* offline: try again next time */ } finally { pulling = false; }
}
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
  if (applyFixes(db)) await save();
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
  // a device copy from before the Season 5 draft was redone is not used: the online version wins
  const redone = !!(j.meta && j.meta.clubs && j.meta.clubs.redo5) && !(copy && copy.db && copy.db.clubs && copy.db.clubs.redo5);
  try {
    if (copy && copy.dirty && copy.db && !redone) {
      // this device has results that never reached the database: keep them and upload them now
      useOfflineCopy(copy);
      db = state.db;
      // ...but a season that moved on online (results this copy doesn't have, and none of its own) is
      // taken from the database, so an old copy can't bring back an older version of it
      for (const oc of j.competitions || []) {
        const k = db.competitions.findIndex(c => c.id === oc.id);
        if (k < 0) continue;
        if ((oc.edition || 0) > (db.competitions[k].edition || 0)) {      // started again online: drop this device's old version
          const { seq, ...rest } = oc; db.competitions[k] = rest;
          db.matches = db.matches.filter(m => m.compId !== oc.id);
          continue;
        }
        const mine = resultIds(db.competitions[k]), theirs = resultIds(oc);
        if (sameSetup(db.competitions[k], oc) && [...mine].every(id => theirs.has(id)) && (theirs.size > mine.size || db.competitions[k].rules !== oc.rules)) {
          const { seq, ...rest } = oc; db.competitions[k] = rest;
        }
      }
      // ...and a match in progress saved from another device since, if it is newer than this device's
      for (const oc of j.competitions || []) {
        const mine = oc.live && db.competitions.find(c => c.id === oc.id);
        if (mine && (!mine.live || (oc.live.savedAt || 0) > (mine.live.savedAt || 0))) mine.live = oc.live;
      }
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
  if (applyFixes(db, !(copy && copy.dirty && copy.db && !redone))) await save();
  state.match = null; state.ctx = null;
  restoreLive();
  state.screen = 'home';
  updateProfileButton();
  render();
  const lost = copy && copy.db && !copy.dirty && !redone ? missingFrom(copy.db, db) : [];
  if (lost.length) { offerRestore(lost, 'This device'); return true; }      // keeps this device's copy until you choose
  if (state.unsynced) syncNow(true); else writeOfflineCopy(false);
  return true;
}

// ---------- Putting back matches that went missing online ----------
const resultIds = c => new Set((c.fixtures || []).filter(f => f.result).map(f => f.id));
const sameSetup = (a, b) => (a.edition || 0) === (b.edition || 0) && a.kind === b.kind && a.season === b.season && (a.fixtures || []).length === (b.fixtures || []).length;
// a running season that a backup (this device's saved copy, or a downloaded history.json) has further than
// the online version: every result online is in the backup too, and the backup has more
function missingFrom(backup, db) {
  const out = [];
  for (const bc of backup.competitions || []) {
    const oc = db.competitions.find(c => c.id === bc.id);
    if (!oc || oc.status === 'complete' || !sameSetup(bc, oc)) continue;
    const b = resultIds(bc), o = resultIds(oc);
    if (b.size <= o.size || [...o].some(id => !b.has(id))) continue;
    const have = new Set(db.matches.map(m => m.id));
    const matches = (backup.matches || []).filter(m => m.compId === bc.id && !have.has(m.id));
    if (matches.length) out.push({ comp: bc, matches });
  }
  return out;
}
function offerRestore(lost, from) {
  const n = lost.reduce((s, x) => s + x.matches.length, 0);
  const list = lost.map(x => `<li>${esc(x.comp.name)} S${x.comp.season}: ${x.matches.length} match${x.matches.length === 1 ? '' : 'es'}</li>`).join('');
  modalCard.innerHTML = `<div id="restore-pop"><h2>${n} match${n === 1 ? '' : 'es'} missing online</h2>
    <p class="muted" style="font-size:14px;line-height:1.5">${esc(from)} has results that are not in your online history any more:</p><ul>${list}</ul>
    <p class="muted" style="font-size:14px;line-height:1.5">Put them back? The season continues from there, on every device.</p>
    <div class="btn-row" style="justify-content:flex-start;margin-top:14px"><button class="primary" id="rs-yes">Put them back</button><button class="secondary" id="rs-no">Leave them out</button></div></div>`;
  modal.hidden = false;
  document.getElementById('rs-yes').onclick = async () => {
    modal.hidden = true;
    const db = state.db;
    for (const { comp, matches } of lost) {
      const k = db.competitions.findIndex(c => c.id === comp.id);
      const { seq, ...rest } = JSON.parse(JSON.stringify(comp));
      db.competitions[k] = { ...rest, live: null };
      db.matches.push(...matches.map(({ seq: s, ...m }) => m));
    }
    db.matches.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    db.stats = C.computeStats(db);
    if (state.ctx && lost.some(x => x.comp.id === state.ctx.compId)) { state.match = null; state.ctx = null; }
    await save();
    state.screen = 'home'; render();
    showToast(`${n} match${n === 1 ? '' : 'es'} put back`);
  };
  document.getElementById('rs-no').onclick = () => { modal.hidden = true; writeOfflineCopy(false); };
}
// History page: put back matches from a downloaded history.json
function restoreFromFile() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      let backup = null;
      try { backup = JSON.parse(r.result); } catch (_) { backup = null; }
      if (!backup || !backup.competitions || !backup.matches) { showToast('That is not a Cricket Dice history file.', true); return; }
      const lost = missingFrom(backup, state.db);
      if (!lost.length) { showToast('Nothing to put back: everything in that file is already in your history.'); return; }
      offerRestore(lost, 'The file ' + f.name);
    };
    r.readAsText(f);
  };
  inp.click();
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

// One-off fixes when a history is opened: format upgrades, fixed player renames, rating updates
function applyFixes(db, fromCloud) {
  // the Testliga is gone: its seasons (Tests, scorecards and Test numbers) are deleted from the history
  const tests = (db.competitions || []).filter(c => c.kind === 'test');
  if (tests.length) {
    for (const c of tests) db.competitions.splice(db.competitions.indexOf(c), 1);
    state.pendingDeletes = (state.pendingDeletes || []).concat(tests.map(c => c.id));
    db.stats = C.computeStats(db);
  }
  let changed = !!tests.length;
  // Städtepokal seasons counted from 0, so a club season's Städteliga and Städtepokal share one number
  if (C.renumberCup(db)) changed = true;
  changed = !!(C.migrate(db) | C.refreshEmptyOldSeason(db) | C.upgradeLeaguePlayoffs(db)) || changed;
  if (C.expandTo24(db)) changed = true;
  const r = C.applyRenames(db);
  if (r) { changed = true; if (state.savedIds) for (const id of r.matches) state.savedIds.delete(id); }
  if (ratingsAfterSeason(db)) changed = true;
  // club season 5 starts again from the draft (nobody kept, club ranking order). Only ever from the online
  // version: a device's own unsynced copy can be older than what is online, and must not restart anything.
  const rd = fromCloud ? C.redoDraft5(db) : null;
  if (rd) {
    changed = true;
    state.pendingDeletes = (state.pendingDeletes || []).concat(rd.comps);
    if (state.compHash) for (const id of rd.comps) delete state.compHash[id];
    if (state.savedIds) for (const id of rd.removed) state.savedIds.delete(id);
    if (state.ctx && rd.comps.includes(state.ctx.compId)) { state.match = null; state.ctx = null; }
    try { const k = liveKey(), L = JSON.parse(localStorage.getItem(k) || 'null'); if (L && L.ctx && rd.comps.includes(L.ctx.compId)) localStorage.removeItem(k); } catch (_) { /* ignore */ }
    setTimeout(() => showToast('Season 5 starts again from the draft: open the draft to pick the new squads'), 1500);
  }
  return changed;
}
// a finished club season (from Season 5 on) moves the ratings; say so once
function ratingsAfterSeason(db) {
  const n = C.applySeasonRatings(db);
  if (n) setTimeout(() => showToast(`Seasons ${Math.max(1, n - 3)}–${n} are over: player ratings were updated (max ±7)`), 600);
  return n;
}

async function save() {
  const db = state.db;
  ratingsAfterSeason(db);
  C.expandTo24(db);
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
  else { state.screen = k; render(); }
});
function openComp(kind) { state.compKind = kind; state.screen = 'comp'; render(); }
const compById = id => state.db.competitions.find(c => c.id === id);
const fixtureById = ctx => compById(ctx.compId).fixtures.find(f => f.id === ctx.fixtureId);
const pmap = () => C.playerMap(state.db);
const tname = (kind, id) => { const t = id && C.teamOf(state.db, kind, id); return t ? t.name : 'Reserve'; };
const tcolor = (kind, id) => C.teamOf(state.db, kind, id).color;
const chipTeam = (kind, id) => `<span class="tchip" data-team="${kind}:${id}" role="button" tabindex="0"><span class="dot" style="background:${tcolor(kind, id)}"></span>${esc(tname(kind, id))}</span>`;
