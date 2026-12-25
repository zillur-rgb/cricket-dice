/* Cricket Dice UI: the other ways to show a ball. Settings → Playing view picks one:
   the needle (play.js), two dice, the field from above, or the TV camera behind the bowler. In every view the engine rolls the
   result first from the same odds; the view only shows it. A tap on the picture bowls the next ball,
   and during a ball it skips the animation. */
'use strict';

const viewMode = () => (SETTINGS.view === 'dice' || SETTINGS.view === 'field' || SETTINGS.view === 'tv') ? SETTINGS.view : 'needle';
const VBIG = { 4: true, 6: true, W: true };
const vrnd = (a, b) => a + Math.random() * (b - a);
const vlerp = (a, b, t) => a + (b - a) * t;
const vpick = a => a[Math.floor(Math.random() * a.length)];
const VEASE = { lin: t => t, out: t => 1 - Math.pow(1 - t, 2.2), out3: t => 1 - Math.pow(1 - t, 3), io: t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2 };
const reducedMotion = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

// what the view shows for one ball: a legal ball's outcome, or the runs off the bat on a no-ball
function viewKey(ev) {
  if (ev.outcome !== undefined) return ev.outcome;
  if (ev.type === 'noball') return String(Math.max(0, ev.runs - 1));
  return null;                       // wide
}

// ======================= DICE =======================
// The two dice add up and the total gives the ball: snake eyes (2) is out, double six (12) a six.
const DICE_SUMS = { W: [2], 3: [3], 2: [4, 10], 1: [5, 9], 0: [6, 7, 8], 4: [11], 6: [12] };
const DICE_ORDER = ['W', '3', '2', '1', '0', '4', '6'];
const DICE_PIPS = { 1: [5], 2: [3, 7], 3: [3, 5, 7], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
const DICE_ROT = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 2: [-90, 0], 5: [90, 0] };
function diceFor(k) {
  const opts = [];
  for (const s of DICE_SUMS[k] || []) for (let a = 1; a <= 6; a++) { const b = s - a; if (b >= 1 && b <= 6) opts.push([a, b]); }
  return opts.length ? vpick(opts) : null;
}
const cubeHTML = v => `<div class="cube" style="transform:rotateX(${DICE_ROT[v][0]}deg) rotateY(${DICE_ROT[v][1]}deg)">${[1, 2, 3, 4, 5, 6].map(n =>
  `<div class="face f${n}">${DICE_PIPS[n].map(c => `<i style="grid-area:${Math.ceil(c / 3)}/${(c - 1) % 3 + 1}"></i>`).join('')}</div>`).join('')}</div>`;
// only the table with the two dice (and the result of the ball after a roll): no legend or captions under it
function diceHTML(L, animating) {
  const pair = (L && L.dice) || state.lastDice || [3, 4];
  const k = L && !animating && L.dice ? viewKey(L.ev) : null;
  const pos = (L && L.dicePos) || [{ x: 36, y: 34 }, { x: 58, y: 40 }];
  const dice = [0, 1].map(i => `<div class="die" id="die${i}" style="left:${pos[i].x}%;top:${pos[i].y}%"><div class="dshadow"></div>${cubeHTML(pair[i])}</div>`).join('');
  // the result of the ball on the table (not the sum: the dice show that already)
  const res = k === null ? '' : k === 'W' ? 'OUT' : L.ev.type === 'noball' ? `No-ball +${k}` : k;
  const sum = k !== null && !animating ? `<div class="dsum dres-${k}">${res}</div>` : '';
  const shake = state.fresh && k === 'W' ? ' shake' : '';
  return `<div class="view-wrap dice-view${shake}" title="${animating ? 'Tap to skip' : 'Tap to bowl'}"><div class="dtable${L && !L.dice && !animating && L.ev ? ' idle' : ''}">${dice}${sum}</div></div>`;
}
function animateDice(box, L) {
  const pair = L.dice;
  if (!pair || reducedMotion()) return new Promise(r => setTimeout(r, pair ? 200 : 350));
  const table = box.querySelector('.dtable'), wrap = box.querySelector('.view-wrap');
  if (!table) return Promise.resolve();
  const W = table.clientWidth, H = table.clientHeight;
  const big = VBIG[viewKey(L.ev)];
  const durs = big ? [600, 950] : [520, 660];
  const anims = [];
  [0, 1].forEach(i => {
    const d = box.querySelector('#die' + i), cube = d.querySelector('.cube');
    const ex = L.dicePos[i].x / 100 * W, ey = L.dicePos[i].y / 100 * H;
    d.style.left = '0px'; d.style.top = '0px';
    const sx = -70 - i * 30, sy = H * vrnd(0.05, 0.5);
    const at = (x, y, o) => ({ transform: `translate(${x}px,${y}px)`, offset: o });
    anims.push(d.animate([at(sx, sy, 0), at(vlerp(sx, ex, 0.45), ey - 34, 0.35), at(vlerp(sx, ex, 0.75), ey, 0.6), at(vlerp(sx, ex, 0.9), ey - 10, 0.8), at(ex, ey, 1)],
      { duration: durs[i], easing: 'cubic-bezier(.25,.6,.3,1)', fill: 'forwards' }));
    const [rx, ry] = DICE_ROT[pair[i]];
    const nx = 360 * (2 + i + Math.floor(Math.random() * 2)), ny = 360 * (1 + Math.floor(Math.random() * 2));
    anims.push(cube.animate([{ transform: `rotateX(${vrnd(0, 90)}deg) rotateY(${vrnd(0, 90)}deg)` }, { transform: `rotateX(${nx + rx}deg) rotateY(${ny + ry}deg)` }],
      { duration: durs[i], easing: 'cubic-bezier(.2,.7,.25,1)', fill: 'forwards' }));
    [0.6, 0.8, 1].forEach((o, j) => setTimeout(() => { if (!state.skipAnim) sfx(180 + j * 40 + i * 30, 0.05, 0.08, 'square'); }, durs[i] * o));
  });
  if (wrap) wrap.onclick = () => { state.skipAnim = true; anims.forEach(a => a.finish()); };
  return Promise.all(anims.map(a => a.finished.catch(() => {})));
}

// ======================= FIELD =======================
// The field from above: the batter at the bottom facing up, off side on the right. Nine fielders,
// the keeper and the bowler. The fielding side sets the field by how the batter plays.
const FIELD_SETS = {
  defend: [['1st slip', 12, 34], ['2nd slip', 18, 33], ['gully', 30, 27], ['point', 48, 12], ['cover', 44, -28], ['mid-off', 16, -60], ['mid-on', -16, -60], ['midwicket', -46, -22], ['fine leg', -62, 88]],
  normal: [['slip', 13, 34], ['point', 50, 14], ['cover', 46, -26], ['mid-off', 18, -62], ['mid-on', -18, -62], ['midwicket', -48, -24], ['square leg', -50, 18], ['fine leg', -62, 90], ['third man', 66, 86]],
  attack: [['point', 50, 14], ['cover', 46, -26], ['long-off', 32, -102], ['long-on', -32, -102], ['midwicket', -46, -24], ['deep midwicket', -86, -50], ['square leg', -50, 18], ['fine leg', -62, 90], ['third man', 66, 86]],
};
const FHOME = { bowler: [4, -60], ns: [5, -20], st: [-5, 19.5], keeper: [0, 33] };
const FSPEED = 1.6;
const atDir = (deg, r) => { const a = deg * Math.PI / 180; return [Math.sin(a) * r, 18 - Math.cos(a) * r]; };
const dirOf = (x, y) => Math.atan2(x, -(y - 18)) * 180 / Math.PI;
function nearestF(fs, x, y) { let bi = 0, bd = 1e9; fs.forEach((f, i) => { const d = Math.hypot(f[1] - x, f[2] - y); if (d < bd) { bd = d; bi = i; } }); return bi; }
const toward = (ax, ay, bx, by, stop) => { const d = Math.hypot(bx - ax, by - ay) || 1; return [bx - (bx - ax) / d * stop, by - (by - ay) / d * stop]; };

// One ball as a timeline: keys for the ball and every player, sounds at set times
function fieldPlan(ev, batMode) {
  const fs = FIELD_SETS[batMode] || FIELD_SETS.normal;
  const T = { fs: batMode, ball: [], pl: {}, snd: [], go: [], bails: null, hit: null, end: 0 };
  const key = (t, x, y, h = 0, p = 0, e = 'lin') => T.ball.push({ t, x, y, h, p, e });
  const pl = (id, t, x, y, e = 'io') => (T.pl[id] = T.pl[id] || []).push({ t, x, y, e });
  const home = id => id[0] === 'f' ? [fs[+id.slice(1)][1], fs[+id.slice(1)][2]] : FHOME[id];
  ['bowler', 'ns', 'st', 'keeper', ...fs.map((_, i) => 'f' + i)].forEach(id => pl(id, 0, ...home(id)));
  const snd = (t, f, len, vol, type) => T.snd.push([t, f, len, vol, type || 'triangle']);
  const chase = id => T.go.push(id);
  const R = 300, B = 405, H = 455, bx = vrnd(-1.2, 1.2);
  pl('bowler', R, 3, -27, 'lin'); pl('bowler', H + 120, 6.5, -12, 'out');
  key(0, 6, -60, 7); key(R, 5.2, -27, 7);
  pl('st', H - 80, -5, 19.5); pl('st', H, -3.5, 17.5, 'out');
  pl('keeper', H - 60, 0, 33);
  const crack = () => { snd(H, 1250, 0.04, 0.12, 'square'); snd(H, 620, 0.08, 0.08); };
  const k = viewKey(ev);

  if (ev.type === 'wide') {
    const side = Math.random() < 0.5 ? -1 : 1;
    key(B, side * 6, vrnd(7, 10), 0, 1.2); snd(B, 300, 0.03, 0.06);
    key(H + 170, side * 6.5, 31, 3);
    pl('keeper', H + 170, side * 6, 33, 'out');
    T.end = H + 400; return T;
  }
  key(B, bx, vrnd(6, 10), 0, 1.2); snd(B, 300, 0.03, 0.06);
  pl('keeper', H + 60, bx * 0.6, 31.5);

  if (k === 'W') {
    const how = ev.how || 'bowled';
    if (how === 'bowled') {
      key(H + 40, 0, 21.8, 0.8); key(H + 90, 0, 23, 0.4);
      snd(H + 40, 160, 0.25, 0.14, 'sawtooth');
      T.bails = { t: H + 40, y: 22 };
      T.end = H + 520; return T;
    }
    if (how === 'lbw') {
      key(H, -3, 17.4, 2.2); key(H + 180, -2.2, 12.5, 0, 1.4, 'out');
      snd(H, 260, 0.06, 0.1, 'square'); snd(H + 260, 900, 0.12, 0.1, 'sine');
      pl('bowler', H + 260, 4, -14, 'out');
      T.end = H + 650; return T;
    }
    if (how === 'stumped') {
      key(H + 140, 0.4, 31, 2.5);
      pl('st', H + 100, -4, 12, 'out'); pl('keeper', H + 140, 0.5, 31.5);
      pl('keeper', H + 260, 0.5, 24.5, 'out'); key(H + 260, 0.4, 22.2, 1);
      T.bails = { t: H + 260, y: 22 }; snd(H + 260, 200, 0.2, 0.12, 'sawtooth');
      chase('keeper'); T.end = H + 650; return T;
    }
    if (how === 'run out') {
      const E = atDir(ev.dir != null ? ev.dir : vrnd(-60, 60), vrnd(30, 44));
      const fi = nearestF(fs, ...E), f = fs[fi];
      crack(); T.hit = H; chase('f' + fi);
      const dur = 200 + Math.hypot(E[0], E[1] - 17) * 6.2;
      key(H, -3, 17, 2.2); key(H + dur, E[0], E[1], 0, 0.8, 'out3');
      pl('f' + fi, H + 100, f[1], f[2]); pl('f' + fi, H + dur + 40, E[0], E[1], 'out');
      // the non-striker runs to the keeper's end and is short of the crease
      pl('st', H + 120, -5, 17); pl('st', H + 480, -5, -4, 'io');
      pl('ns', H + 120, 5, -20); pl('ns', H + 520, 5, 11, 'io');
      const t0 = H + dur + 90, td = 140 + Math.hypot(E[0], E[1] - 21) * 2.6;
      key(t0, E[0], E[1] - 0.5, 0.8); key(t0 + td, 0.6, 22.4, 1.2, Math.hypot(E[0], E[1] - 21) * 0.12);
      pl('keeper', t0 + td - 80, 1.5, 24.5, 'out');
      T.bails = { t: t0 + td, y: 22 }; snd(t0 + td, 200, 0.2, 0.12, 'sawtooth');
      T.end = t0 + td + 380; return T;
    }
    // caught: behind the wicket (keeper or slips) or in the field in the shot's direction
    let fid, cx, cy, behind = how === 'caught behind';
    if (behind) { fid = 'keeper'; cx = vrnd(-1.5, 1.5); cy = 31; }
    else {
      const d = ev.dir != null ? ev.dir : vrnd(-90, 90);
      const slips = fs.map((f, i) => [f, i]).filter(([f]) => /slip|gully/.test(f[0]));
      if (d > 115 && d < 170 && slips.length) { const [f, i] = vpick(slips); fid = 'f' + i; cx = f[1] + vrnd(-1.5, 1.5); cy = f[2] + vrnd(-1.5, 1.5); behind = true; }
      else {
        const E = atDir(d, vrnd(45, 95));
        const fi = nearestF(fs, ...E), f = fs[fi];
        const P = toward(f[1], f[2], E[0], E[1], Math.max(0, Math.hypot(f[1] - E[0], f[2] - E[1]) - 9));
        fid = 'f' + fi; cx = P[0]; cy = P[1];
      }
    }
    chase(fid); crack(); T.hit = H;
    const dur = behind ? 150 : Math.min(950, 520 + Math.hypot(cx, cy - 18) * 4);
    key(H, -3, 17.2, 2.5); key(H + dur, cx, cy, 2.2, behind ? 1.5 : 30, 'lin');
    pl(fid, H + (behind ? 0 : 150), ...home(fid)); pl(fid, H + dur, cx, cy + 1.6, 'out');
    snd(H + dur, 520, 0.06, 0.12, 'square');
    T.catchAt = { id: fid, t: H + dur };
    T.end = H + dur + 380; return T;
  }

  if (k === '0' || k === null) {
    const d = ev.dir != null ? ev.dir : vrnd(-60, 60);
    if (Math.abs(d) > 150) {                     // left alone or beaten: through to the keeper
      key(H + 30, -1, 17, 3); key(H + 150, bx * 0.6, 31, 3.5);
      snd(H + 150, 380, 0.05, 0.08, 'square');
      T.end = H + 380; return T;
    }
    const E = atDir(d, vrnd(7, 15));
    snd(H, 500, 0.04, 0.08, 'square');
    key(H, -3, 17, 1.5); key(H + 380, E[0], E[1], 0, 0.6, 'out3');
    const fi = nearestF(fs, ...E), near = Math.hypot(fs[fi][1] - E[0], fs[fi][2] - E[1]);
    const who = near < 18 ? 'f' + fi : 'bowler';
    chase(who);
    pl(who, H + 120, ...(who === 'bowler' ? [6.5, -12] : home(who))); pl(who, H + 400, E[0] + 1.5, E[1] - 1.5, 'out');
    key(H + 430, E[0] + 0.8, E[1] - 1, 1.2);
    T.end = H + 600; return T;
  }

  const n = +k;
  const r = { 1: vrnd(36, 52), 2: vrnd(84, 96), 3: vrnd(99, 105), 4: vrnd(113, 116), 6: vrnd(120, 123), 5: vrnd(99, 105) }[n] || 50;
  const E = atDir(ev.dir != null ? ev.dir : vrnd(-120, 120), r);
  const dist = Math.hypot(E[0], E[1] - 17);
  crack(); T.hit = H;
  key(H, -3, 17, 2.2);
  const fi = nearestF(fs, ...E), f = fs[fi];
  chase('f' + fi);
  if (n === 6) {
    const dur = 900; key(H + dur, E[0], E[1], 0, 46, 'lin');
    const go = toward(f[1], f[2], E[0], E[1], Math.max(8, Math.hypot(f[1] - E[0], f[2] - E[1]) * 0.55));
    pl('f' + fi, H + 150, f[1], f[2]); pl('f' + fi, H + dur - 80, ...go, 'out');
    snd(H + dur, 220, 0.1, 0.1, 'square');
    pl('st', H + 300, -4, 8); pl('ns', H + 300, 4, -8);
    T.end = H + dur + 300; return T;
  }
  const dur = n === 4 ? 260 + dist * 5.2 : 200 + dist * 6.2;
  key(H + dur, E[0], E[1], 0, n === 1 ? 0.8 : 2, n === 4 ? 'out' : 'out3');
  if (n === 4) {
    const go = toward(f[1], f[2], E[0], E[1], Math.max(10, Math.hypot(f[1] - E[0], f[2] - E[1]) * 0.35));
    pl('f' + fi, H + 120, f[1], f[2]); pl('f' + fi, H + dur, ...go, 'out');
    snd(H + dur * 0.88, 820, 0.12, 0.1, 'sine');
    pl('st', H + 380, -4, 4, 'out'); pl('ns', H + 380, 4, -4, 'out'); pl('st', H + 760, -4, 8); pl('ns', H + 760, 4, -8);
    T.end = H + dur + 250; return T;
  }
  // 1, 2, 3: the fielder cuts it off and throws to the end the batters run to
  const RUN = 330, rs = H + 110, re = rs + n * RUN;
  pl('f' + fi, H + 100, f[1], f[2]); pl('f' + fi, H + dur + 40, E[0], E[1], 'out');
  for (let j = 1; j <= n; j++) { pl('st', rs + j * RUN, -5, j % 2 ? -19.5 : 19.5); pl('ns', rs + j * RUN, 5, j % 2 ? 19.5 : -20); snd(rs + j * RUN, 260 + j * 60, 0.03, 0.06); }
  const endY = n % 2 ? -21 : 21, keeperEnd = endY > 0;
  const tdist = Math.hypot(E[0], E[1] - endY), td = 140 + tdist * 2.6;
  const ts = Math.max(H + dur + 90, re + 60 - td);
  key(H + dur + 90, E[0], E[1] - 0.5, 0.8); key(ts, E[0], E[1] - 0.5, 1.6); key(ts + td, 0.6, endY + (keeperEnd ? 1.5 : -1.5), 1.2, tdist * 0.12);
  const catcher = keeperEnd ? 'keeper' : 'bowler';
  pl(catcher, Math.min(ts, rs + 150), ...(keeperEnd ? FHOME.keeper : [6.5, -12])); pl(catcher, ts + td - 60, 1.5, endY + (keeperEnd ? 3 : -3), 'out');
  snd(H + dur + 40, 340, 0.04, 0.07, 'square'); snd(ts + td, 420, 0.05, 0.08, 'square');
  T.end = ts + td + 260;
  return T;
}

function tsample(keys, t) {
  if (!keys || !keys.length) return { x: 0, y: 0, h: 0 };
  if (t <= keys[0].t) return { x: keys[0].x, y: keys[0].y, h: keys[0].h || 0 };
  for (let i = 1; i < keys.length; i++) {
    const b = keys[i];
    if (t <= b.t) { const a = keys[i - 1], u = (t - a.t) / ((b.t - a.t) || 1), e = VEASE[b.e || 'lin'](u);
      return { x: vlerp(a.x, b.x, e), y: vlerp(a.y, b.y, e), h: vlerp(a.h || 0, b.h || 0, u) + (b.p || 0) * 4 * u * (1 - u) }; }
  }
  const z = keys[keys.length - 1]; return { x: z.x, y: z.y, h: z.h || 0 };
}
const f2 = v => v.toFixed(2);
// the ground (everything that doesn't move), built once
let FV_GROUND = null;
function fvGround() {
  if (FV_GROUND) return FV_GROUND;
  let crowd = '';
  // the crowd: three rows of spectators in mixed colours
  const shirts = ['#d9d4c7', '#c0504d', '#4f81bd', '#e8c547', '#9bbb59', '#f2f2f2', '#8064a2', '#e67e22'];
  for (let row = 0; row < 3; row++) {
    const r = 119.8 + row * 2.4, n = 150 + row * 12;
    for (let i = 0; i < n; i++) {
      const a = (i + row * 0.5) / n * Math.PI * 2;
      crowd += `<circle cx="${f2(Math.sin(a) * r)}" cy="${f2(-Math.cos(a) * r)}" r="1.05" fill="${shirts[(i * 5 + row * 3) % shirts.length]}" opacity="${(0.55 + ((i * 13) % 5) * 0.09).toFixed(2)}"/>`;
    }
  }
  let stripes = '';
  for (let x = -120; x < 120; x += 15) stripes += `<rect x="${x}" y="-120" width="7.5" height="240" class="fv-stripe"/>`;
  FV_GROUND = `<defs>
      <radialGradient id="fv-grass" r="0.5"><stop offset="0" stop-color="#3f8a4f"/><stop offset=".6" stop-color="#2f7440"/><stop offset="1" stop-color="#215a31"/></radialGradient>
      <linearGradient id="fv-strip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b59a68"/><stop offset=".18" stop-color="#d6c296"/><stop offset=".5" stop-color="#dccb9f"/><stop offset=".82" stop-color="#d6c296"/><stop offset="1" stop-color="#b59a68"/></linearGradient>
      <clipPath id="fv-clip"><circle r="118"/></clipPath>
    </defs>
    <circle class="fv-stand" r="126"/>${crowd}
    <circle r="118" fill="url(#fv-grass)"/>
    <g clip-path="url(#fv-clip)">${stripes}</g>
    <circle class="fv-rope" r="110"/><circle class="fv-ring" r="60"/>
    <rect class="fv-square" x="-14" y="-30" width="28" height="60" rx="3"/>
    <rect class="fv-pitch" x="-4.5" y="-26" width="9" height="52" rx="1" fill="url(#fv-strip)"/>
    <ellipse class="fv-worn" cx="0" cy="-17" rx="2.6" ry="4"/><ellipse class="fv-worn" cx="0" cy="17" rx="2.6" ry="4"/>
    <path class="fv-crease" d="M-6 -19.3H6M-6 19.3H6M-2.9 -22H2.9M-2.9 22H2.9M-2.9 -24V-19.3M2.9 -24V-19.3M-2.9 24V19.3M2.9 24V19.3"/>
`;
  return FV_GROUND;
}
function fieldHTML(L, animating) {
  const T = L && L.field;
  const bm = T ? T.fs : (state.bat || 'normal');
  const fs = FIELD_SETS[bm] || FIELD_SETS.normal;
  const t = T ? (animating ? 0 : T.end) : 0;
  const P = id => { const k = T && T.pl[id]; if (k) { const s = tsample(k, t); return [s.x, s.y]; } return id[0] === 'f' ? [fs[+id.slice(1)][1], fs[+id.slice(1)][2]] : FHOME[id]; };
  // team colours: the fielding side and the batting side of the innings being played
  const M = state.match, I = M && M.innings && M.innings[M.currentInnings];
  const fCol = I ? M.teams[I.bowl].color : '#e8efe9', bCol = I ? M.teams[I.bat].color : '#f2c94c';
  const fig = (id, cls, r) => {
    const [x, y] = P(id), bat = cls === 'fv-b';
    const go = T && !animating && T.go.includes(id) ? ' go' : '';
    const extra = id === 'keeper' ? `<circle class="fv-glove" cx="-2.6" cy="-2.6" r="1.2"/><circle class="fv-glove" cx="2.6" cy="-2.6" r="1.2"/>` : '';
    return `<g id="fv-${id}" transform="translate(${f2(x)} ${f2(y)})"><ellipse class="fv-pshadow" cx="1.4" cy="1.6" rx="${r}" ry="${f2(r * 0.8)}"/><ellipse class="fv-body ${cls}${go}" rx="${r}" ry="${f2(r * 0.78)}" style="--tc:${bat ? bCol : fCol}"/>${extra}<circle class="${bat ? 'fv-helmet' : 'fv-head'}" r="${f2(r * 0.45)}"/></g>`;
  };
  const k = L && L.ev ? viewKey(L.ev) : null;
  const b = T ? tsample(T.ball, t) : null;
  const showBall = T && !animating;
  const trail = T && T.hit != null && !animating && b ? `<line class="fv-trail seg-stroke-${k}" x1="-3" y1="17" x2="${f2(b.x)}" y2="${f2(b.y)}"/>` : `<line class="fv-trail seg-stroke-${k}" id="fv-trail" x1="-3" y1="17" x2="-3" y2="17" opacity="0"/>`;
  const bailsOff = T && T.bails && !animating;
  const shake = state.fresh && k === 'W' ? ' shake' : '';
  return `<div class="view-wrap field-view${shake}" title="${animating ? 'Tap to skip' : 'Tap to bowl'}" style="cursor:pointer"><svg class="fv" viewBox="-127 -127 254 254" aria-label="The field from above">
    ${fvGround()}
    <rect class="fv-stump" x="-2.6" y="-22.8" width="5.2" height="1.6"/><rect class="fv-stump${bailsOff ? ' down' : ''}" x="-2.6" y="21.2" width="5.2" height="1.6"/>
    <rect class="fv-bail" id="fv-bail0" x="-2.6" y="21.4" width="2.6" height="1.2" ${bailsOff ? 'transform="translate(-8 9) rotate(-200 -1.3 22)"' : 'opacity="0"'}/>
    <rect class="fv-bail" id="fv-bail1" x="0" y="21.4" width="2.6" height="1.2" ${bailsOff ? 'transform="translate(7 10) rotate(240 1.3 22)"' : 'opacity="0"'}/>
    ${trail}
    ${fs.map((_, i) => fig('f' + i, 'fv-f', 4.8)).join('')}${fig('keeper', 'fv-f', 4.8)}${fig('bowler', 'fv-f', 4.8)}${fig('ns', 'fv-b', 3.8)}${fig('st', 'fv-b', 3.8)}
    <ellipse class="fv-shadow" id="fv-shadow" cx="${b ? f2(b.x) : 0}" cy="${b ? f2(b.y + 0.6) : 0}" rx="3" ry="1.6" opacity="${showBall && b.h > 0.5 ? 0.6 : 0}"/>
    <circle class="fv-ball" id="fv-ball" cx="${b ? f2(b.x) : 0}" cy="${b ? f2(b.y - b.h * 0.55) : 0}" r="3" opacity="${showBall ? 1 : 0}"/>
  </svg></div>`;
}
function animateField(box, L) {
  const T = L.field;
  if (!T || reducedMotion()) return new Promise(r => setTimeout(r, 200));
  const q = id => box.querySelector('#fv-' + id);
  const ball = q('ball'), sh = q('shadow'), tr = q('trail');
  const wrap = box.querySelector('.view-wrap');
  if (wrap) wrap.onclick = () => { state.skipAnim = true; };
  ball.setAttribute('opacity', 1);
  const fired = new Set();
  const t0 = performance.now();
  return new Promise(done => {
    const frame = now => {
      if (!ball.isConnected) return done();
      let t = (now - t0) * FSPEED;
      if (state.skipAnim) t = T.end;
      const b = tsample(T.ball, t);
      ball.setAttribute('cx', f2(b.x)); ball.setAttribute('cy', f2(b.y - b.h * 0.55)); ball.setAttribute('r', f2(3 + b.h * 0.06));
      sh.setAttribute('cx', f2(b.x)); sh.setAttribute('cy', f2(b.y + 0.6)); sh.setAttribute('opacity', b.h > 0.5 ? Math.max(0.3, 1 - b.h * 0.015) : 0);
      if (T.hit != null && t >= T.hit) { tr.setAttribute('opacity', 0.9); tr.setAttribute('x2', f2(b.x)); tr.setAttribute('y2', f2(b.y)); }
      for (const id in T.pl) { const p = tsample(T.pl[id], t), e = q(id); if (e) e.setAttribute('transform', `translate(${f2(p.x)} ${f2(p.y)})`); }
      if (T.hit != null && t >= T.hit) for (const id of T.go) { const e = q(id); if (e) e.querySelector('.fv-body').classList.add('go'); }
      if (T.bails && t >= T.bails.t) {
        const u = Math.min(1, (t - T.bails.t) / 380), e = VEASE.out(u);
        q('bail0').setAttribute('opacity', 1); q('bail1').setAttribute('opacity', 1);
        q('bail0').setAttribute('transform', `translate(${-8 * e} ${9 * e}) rotate(${-200 * e} -1.3 22)`);
        q('bail1').setAttribute('transform', `translate(${7 * e} ${10 * e}) rotate(${240 * e} 1.3 22)`);
      }
      if (T.catchAt && t >= T.catchAt.t && !fired.has('catch')) { fired.add('catch'); const e = q(T.catchAt.id); if (e) { const c = e.querySelector('.fv-body'); c.classList.remove('pop'); void c.getBBox(); c.classList.add('pop'); } }
      T.snd.forEach((s, i) => { if (t >= s[0] && !fired.has(i)) { fired.add(i); if (!state.skipAnim) sfx(s[1], s[2], s[3], s[4]); } });
      if (t >= T.end) return done();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}


// ======================= TV =======================
const TV_BAT = [164, 72];
const tvScale = y => 0.32 + Math.max(0, y - 40) / 160 * 0.78;      // perspective: things further away are smaller
// the batters' ends: the striker on the right of the pitch at the far end, the non-striker on the left at the near end;
// when they run, each keeps to their own side of the pitch
const TV_ENDS = { str: [[169, 79], [176, 187]], ns: [[126, 186], [154, 80]] };
const tvBatScale = y => 0.78 + (y - 79) / 107 * 0.17;
// the stroke the batter plays, from where the ball goes: its name and the bat's angle at the end of the swing
// (0 = bat hanging straight down, + = turned to the off side, which is the screen's left in this view)
function tvShot(k, how, d, wide) {
  if (wide) return { name: '', pose: 10 };
  if (k === 'W' && (how === 'bowled' || how === 'lbw')) return { name: 'played and missed', pose: 35 };
  if (k === 'W' && how === 'stumped') return { name: 'down the pitch and missed', pose: 120 };
  if (k === 'W' && how === 'caught behind') return { name: 'edged', pose: 40 };
  if (k === '0' && Math.abs(d) > 150) return { name: 'beaten', pose: 30 };
  if (k === '0') return { name: 'defended', pose: 4 };
  const a = Math.abs(d), off = d > 0;
  if (a < 20) return { name: 'straight drive', pose: 168 };
  if (a < 60) return { name: off ? 'cover drive' : 'on drive', pose: off ? 150 : -150 };
  if (a < 110) return { name: off ? 'cut' : 'pull', pose: off ? 95 : -95 };
  if (a < 150) return { name: off ? 'late cut' : 'flick', pose: off ? 60 : -60 };
  return { name: off ? 'edge to third man' : 'fine glance', pose: off ? 35 : -35 };
}
const tvClamp = (x, y) => [Math.max(26, Math.min(294, x)), Math.max(52, Math.min(192, y))];
// a fielder who comes into the picture: starts beside or behind where the ball goes and runs to it
function tvFielder(T, ex, ey, t0, t1, opts = {}) {
  const dx = ex - TV_BAT[0], dy = ey - TV_BAT[1], len = Math.hypot(dx, dy) || 1;
  const back = opts.back != null ? opts.back : 22, side = opts.side != null ? opts.side : (ex < 160 ? -14 : 14);
  const from = tvClamp(ex + dx / len * back + side, ey + dy / len * back * 0.6);
  const stop = opts.stop || 0;
  const to = tvClamp(ex - dx / len * stop, ey - dy / len * stop * 0.6);
  T.fielder = { from, to, t0, t1 };
}
// the crowd: a swell of noise through a band filter, louder and longer for bigger moments
function roar(level) {
  try {
    if (!SETTINGS.sound) return;
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const len = [0, 1.8, 2.8, 4.2][level], n = Math.floor(audioCtx.sampleRate * len), buf = audioCtx.createBuffer(1, n, audioCtx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (0.7 + 0.3 * Math.sin(i / audioCtx.sampleRate * 9 * Math.PI));
    const src = audioCtx.createBufferSource(), f = audioCtx.createBiquadFilter(), g = audioCtx.createGain(), t = audioCtx.currentTime, v = [0, 0.05, 0.09, 0.12][level];
    src.buffer = buf; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.6;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.25); g.gain.setValueAtTime(v, t + len * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(f).connect(g).connect(audioCtx.destination); src.start(); src.stop(t + len);
  } catch (_) { /* no sound here */ }
}
let cheerT = null;
function cheer(level) {
  if (reducedMotion()) return;
  const svg = document.querySelector('#delivery svg.tv'); if (!svg || !level) return;
  svg.classList.remove('cheer-1', 'cheer-2', 'cheer-3'); svg.classList.add('cheer-' + level);
  roar(level);
  clearTimeout(cheerT); cheerT = setTimeout(() => svg.classList.remove('cheer-' + level), [0, 1800, 2800, 4200][level]);
}
function tvPlan(ev) {
  const T = { ball: [], end: 0, snd: [], stumps: null, keeper: null, bowler: 380, hit: null, label: '', tone: '', bat: 760,
    shot: { name: '', pose: 10 }, runs: null, fielder: null };
  const key = (t, x, y, h = 0, p = 0, e = 'lin') => T.ball.push({ t, x, y, h, p, e });
  const snd = (t, f, len, vol, type) => T.snd.push([t, f, len, vol, type || 'triangle']);
  const k = viewKey(ev), REL = 380, PITCH = 610, BAT = 760, RUN = 560, RUN0 = BAT + 180;
  const wide = ev.type === 'wide';
  const sx = wide ? vrnd(176, 182) : vrnd(158, 166);
  key(0, 172, 186, 0); key(REL, 170, 150, 0);
  key(PITCH, sx - (wide ? 0 : 1), 104, 0, 0, 'lin'); snd(PITCH, 300, 0.03, 0.06);
  if (wide) {
    key(BAT + 40, sx + 8, 70, 3); key(BAT + 220, 177, 60, 5);
    T.keeper = { t: BAT + 40, x: 175 }; T.shot = tvShot(k, null, 0, true); T.label = 'WIDE'; T.tone = 'x'; T.end = BAT + 520; return T;
  }
  const bat = [...TV_BAT], crack = t => { snd(t, 1250, 0.04, 0.12, 'square'); snd(t, 620, 0.08, 0.08); };
  const noball = ev.type === 'noball' ? 'NO-BALL · ' : '';
  // the ball thrown back from where it was picked up to the far end's keeper
  const throwBack = (ex, ey, tPick) => { const d = Math.hypot(ex - 160, ey - 64), td = 220 + d * 2.2; key(tPick, ex, ey, 1); key(tPick + td, 160, 64, 5, d * 0.25); snd(tPick + td, 420, 0.05, 0.08, 'square'); return tPick + td; };
  if (k === 'W') {
    const how = ev.how || 'bowled';
    T.tone = 'W';
    T.shot = tvShot(k, how, ev.dir != null ? ev.dir : 0);
    if (how === 'bowled') {
      key(BAT, 160.5, 73, 1.5); key(BAT + 60, 160, 73, 1);
      T.stumps = BAT; snd(BAT, 160, 0.25, 0.14, 'sawtooth'); T.label = 'OUT · BOWLED'; T.end = BAT + 700; return T;
    }
    if (how === 'lbw') {
      key(BAT, 166, 74, 3); key(BAT + 260, 170, 88, 0, 1, 'out');
      snd(BAT, 260, 0.06, 0.1, 'square'); snd(BAT + 300, 900, 0.12, 0.1, 'sine'); T.label = 'OUT · LBW'; T.end = BAT + 760; return T;
    }
    if (how === 'stumped' || how === 'caught behind') {
      if (how === 'caught behind') crack(BAT);
      key(BAT, bat[0], bat[1], 3); key(BAT + 170, 160, 60, 5);
      T.keeper = { t: BAT + 100, x: 160 };
      if (how === 'stumped') { T.stumps = BAT + 300; snd(BAT + 300, 200, 0.2, 0.12, 'sawtooth'); }
      T.label = how === 'stumped' ? 'OUT · STUMPED' : 'OUT · CAUGHT BEHIND'; T.end = BAT + 760; return T;
    }
    const d = ev.dir != null ? ev.dir : vrnd(-90, 90), a = d * Math.PI / 180;
    T.shot = tvShot('1', how, d);
    crack(BAT); T.hit = BAT;
    if (how === 'run out') {
      // one run is made, the second is short: the fielder throws down the stumps at the far end
      const [ex, ey] = tvClamp(bat[0] - Math.sin(a) * 45 * 1.5, Math.max(52, bat[1] + Math.cos(a) * 45 * 1.05));
      key(BAT, bat[0], bat[1], 3); key(BAT + 560, ex, ey, 0, 4, 'out3');
      tvFielder(T, ex, ey, BAT + 80, BAT + 600);
      T.runs = { n: 2, t0: RUN0, d: RUN, short: 0.7 };
      const hitAt = RUN0 + RUN + RUN * 0.7;
      const d2 = Math.hypot(ex - 160, ey - 70);
      key(Math.max(BAT + 640, hitAt - 220 - d2 * 2.2), ex, ey, 1); key(hitAt, 160, 70, 2, d2 * 0.2);
      T.stumps = hitAt; snd(hitAt, 200, 0.2, 0.12, 'sawtooth');
      T.label = 'OUT · RUN OUT'; T.end = hitAt + 450; return T;
    }
    // caught: the ball goes up and a fielder runs in and takes it
    const [ex, ey] = tvClamp(bat[0] - Math.sin(a) * 70 * 1.5, Math.max(52, bat[1] + Math.cos(a) * 70 * 1.05));
    key(BAT, bat[0], bat[1], 3); key(BAT + 760, ex, ey, 6, 46, 'lin');
    tvFielder(T, ex, ey, BAT + 120, BAT + 740, { back: 0, side: ex < 160 ? -26 : 26 });
    snd(BAT + 760, 520, 0.06, 0.12, 'square');
    T.label = 'OUT · CAUGHT'; T.end = BAT + 1200; return T;
  }
  const n = k === null ? 0 : +k;
  const d = ev.dir != null ? ev.dir : vrnd(-80, 80), a = d * Math.PI / 180;
  T.shot = tvShot(String(n), null, d);
  if (n === 0 && Math.abs(d) > 150) {
    key(BAT, bat[0] - 1, bat[1], 3); key(BAT + 160, 160, 60, 5);
    snd(BAT + 160, 380, 0.05, 0.08, 'square'); T.keeper = { t: BAT + 80, x: 160 };
    T.label = noball + 'DOT BALL'; T.tone = '0'; T.end = BAT + 520; return T;
  }
  const far = { 0: 8, 1: 38, 2: 64, 3: 78, 4: 112, 5: 80, 6: 190 }[n] || 40;
  let ex = bat[0] - Math.sin(a) * far * 1.6, ey = bat[1] + Math.cos(a) * far * 1.0;
  if (ey < 44) ey = 44;
  crack(BAT); T.hit = BAT;
  key(BAT, bat[0], bat[1], 3);
  const dur = n === 6 ? 1100 : n === 4 ? 700 + far * 2 : 420 + far * 5;
  T.label = noball + (n === 6 ? 'SIX' : n === 4 ? 'FOUR' : n === 0 ? 'DOT BALL' : n + (n === 1 ? ' RUN' : ' RUNS'));
  T.tone = String(n);
  if (n >= 1 && n <= 3) {
    // the batters run, a fielder picks the ball up and throws it back to the keeper
    [ex, ey] = tvClamp(ex, ey);
    key(BAT + dur, ex, ey, 0, 3, 'out3');
    T.runs = { n, t0: RUN0, d: RUN };
    const runsEnd = RUN0 + n * RUN;
    const pick = Math.max(BAT + dur + 90, runsEnd - 260);
    tvFielder(T, ex, ey, BAT + 100, pick - 30);
    const back = throwBack(ex, ey, pick);
    T.end = Math.max(back, runsEnd) + 320;
    return T;
  }
  key(BAT + dur, ex, ey, 0, n === 6 ? 110 : n === 0 ? 1 : 3, n === 6 ? 'lin' : 'out3');
  if (n === 4) {
    snd(BAT + dur * 0.9, 820, 0.12, 0.1, 'sine');
    // a fielder chases it to the rope but can't get there
    const [cx, cy] = tvClamp(ex, ey);
    tvFielder(T, cx, cy, BAT + 100, BAT + dur, { back: -34, side: ex < 160 ? 18 : -18, stop: 14 });
  }
  if (n === 6) {
    snd(BAT + dur, 220, 0.1, 0.1, 'square');
    const [cx, cy] = tvClamp(ex, ey);
    tvFielder(T, cx, cy, BAT + 100, BAT + dur, { back: -10, side: ex < 160 ? 16 : -16, stop: 6 });
  }
  T.end = BAT + dur + 300;
  return T;
}
// where a batter is at time t: 'str' starts at the far end, 'ns' at the near end; they swap ends on each run
function tvRunPos(T, who, t) {
  const E = TV_ENDS[who], R = T && T.runs;
  if (!R || t <= R.t0) return E[0];
  let j = Math.floor((t - R.t0) / R.d), u = (t - R.t0 - j * R.d) / R.d;
  if (j >= R.n) { j = R.n - 1; u = 1; }
  if (R.short && j === R.n - 1) u = Math.min(u, R.short);
  const a = E[j % 2], b = E[(j + 1) % 2], e = VEASE.io(u);
  return [vlerp(a[0], b[0], e), vlerp(a[1], b[1], e)];
}
function tvFielderPos(T, t) {
  const F = T && T.fielder; if (!F) return null;
  const u = Math.max(0, Math.min(1, (t - F.t0) / ((F.t1 - F.t0) || 1))), e = VEASE.out(u);
  return [vlerp(F.from[0], F.to[0], e), vlerp(F.from[1], F.to[1], e)];
}
// a figure placed with its feet at (x, y), its size set by how far away it is
const tvPlace = (x, y, s) => `translate(${f2(x)} ${f2(y)}) scale(${f2(s)})`;
let TV_GROUND = null, TV_CAM = '';
function tvGround() {
  if (TV_GROUND) return TV_GROUND;
  // the stands: three tiers of spectators under a roof
  const shirts = ['#e8e3d6', '#c0504d', '#4f81bd', '#e8c547', '#9bbb59', '#f2f2f2', '#8064a2', '#e67e22', '#2f2f2f'];
  // the crowd in blocks, so a cheer can ripple along the stand; each fan has arms that only show when they cheer
  const fans = (iFrom, iTo, per) => {
    const SEC = Math.ceil((iTo - iFrom) / per), body = Array(SEC).fill(''), armA = Array(SEC).fill(''), armB = Array(SEC).fill('');
    for (let row = 0; row < 7; row++) {
      const y = 7 + row * 3.4, sx = 3.1 - row * 0.05;
      for (let i = iFrom; i < iTo; i++) {
        const x = i * sx + (row % 2) * 1.5 - 4, c = shirts[(((i * 7 + row * 3 + (i * i) % 5) % shirts.length) + shirts.length) % shirts.length];
        const k = Math.min(SEC - 1, Math.floor((i - iFrom) / per));
        body[k] += `<rect x="${f2(x)}" y="${f2(y)}" width="2.2" height="2.3" rx=".5" fill="${c}"/><circle cx="${f2(x + 1.1)}" cy="${f2(y - .5)}" r=".75" fill="#d9a77f"/>`;
        armA[k] += `M${f2(x + .2)} ${f2(y + .4)}l-.7 -2.2M${f2(x + 2)} ${f2(y + .4)}l.7 -2.2`;
        armB[k] += `M${f2(x + .2)} ${f2(y + .4)}l-1.3 -1.6M${f2(x + 2)} ${f2(y + .4)}l1.3 -1.6`;
      }
    }
    return body.map((b, k) => `<g class="tv-sec${k % 2 ? ' odd' : ''}" style="--d:${((k * 0.137) % 0.5).toFixed(2)}s">${b}<path class="tv-arm a" d="${armA[k]}"/><path class="tv-arm b" d="${armB[k]}"/></g>`).join('');
  };
  const crowd = fans(-40, 150, 16);
  // the close-up for the crowd camera: the fans behind the sight screen's left, in smaller blocks
  TV_CAM = fans(40, 64, 3);
  // flags and camera flashes in the stands, seen only when the crowd goes up
  const flagCols = [['#c0392b', '#fff'], ['#2e86de', '#fff'], ['#f2c94c', '#111'], ['#00796b', '#f2c94c'], ['#111', '#e8c547']];
  let flags = '', flashes = '';
  for (let i = 0; i < 16; i++) {
    const x = -100 + i * 33 + (i % 3) * 7, y = 9 + (i % 4) * 4.2, [a, b] = flagCols[i % flagCols.length];
    flags += `<g class="tv-flag" style="--d:${(i * 0.11 % 0.6).toFixed(2)}s"><path d="M${x} ${y + 7}V${y}" stroke="#ddd" stroke-width=".45"/><g class="tv-cloth"><rect x="${x}" y="${y}" width="6" height="2" fill="${a}"/><rect x="${x}" y="${y + 2}" width="6" height="2" fill="${b}"/></g></g>`;
  }
  for (let i = 0; i < 26; i++) flashes += `<circle class="tv-flash" cx="${f2(-110 + ((i * 97) % 540))}" cy="${f2(8 + (i * 13) % 21)}" r="1.1" style="--d:${(i * 0.23 % 2.4).toFixed(2)}s"/>`;
  // sponsor boards (made-up names)
  const ads = [['RUHRPOWER', '#0b3d91', '#fff'], ['DICE BANK', '#c62828', '#fff'], ['STÄDTE TV', '#111', '#f2c94c'], ['KÖLSCH 24', '#f2c94c', '#111'], ['SIX AIR', '#00796b', '#fff'], ['PITCH+', '#6a1b9a', '#fff']];
  let boards = '';
  for (let i = 0; i < 14; i++) { const [t, bg, fg] = ads[i % ads.length], x = -120 + i * 40; boards += `<rect x="${x}" y="31" width="40" height="7" fill="${bg}"/><text x="${x + 20}" y="36.4" class="tv-ad" fill="${fg}">${t}</text>`; }
  // grass mown across the ground: bands get wider towards the camera
  let stripes = '', y = 40;
  for (let i = 0; y < 216; i++) { const h = 3 + (y - 40) * 0.11; if (i % 2) stripes += `<rect x="-120" y="${f2(y)}" width="560" height="${f2(h)}" class="tv-band"/>`; y += h; }
  TV_GROUND = `<defs><linearGradient id="tv-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb2e0"/><stop offset="1" stop-color="#c9def0"/></linearGradient>
      <linearGradient id="tv-grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b8a3f"/><stop offset="1" stop-color="#55a24c"/></linearGradient>
      <linearGradient id="tv-strip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cdb98b"/><stop offset="1" stop-color="#e2d3a8"/></linearGradient>
      <pattern id="tv-grain" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="none"/><circle cx="1" cy="1" r=".35" fill="rgba(120,95,55,.35)"/><circle cx="4" cy="3.5" r=".3" fill="rgba(255,245,215,.5)"/><circle cx="2.5" cy="5" r=".25" fill="rgba(120,95,55,.3)"/></pattern>
      <linearGradient id="tv-wear" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(150,115,70,0)"/><stop offset=".5" stop-color="rgba(150,115,70,.45)"/><stop offset="1" stop-color="rgba(150,115,70,0)"/></linearGradient></defs>
    <rect x="-120" width="560" height="31" fill="url(#tv-sky)"/>
    <rect x="-120" y="2" width="560" height="29" fill="#2b3138"/><g class="tv-crowd">${crowd}${flags}${flashes}</g>
    <rect x="-120" y="0" width="560" height="3" fill="#cfd5dc"/>
    <rect x="146" y="20" width="28" height="11" fill="#f2f2ee"/>
    ${boards}
    <rect x="-120" y="38" width="560" height="178" fill="url(#tv-grass)"/>${stripes}
    <path class="tv-rope" d="M-120 44 Q160 39 440 44"/>
    <polygon points="143,56 177,56 203.7,216 116.3,216" fill="url(#tv-strip)" class="tv-pitch"/>
    <polygon points="143,56 177,56 203.7,216 116.3,216" fill="url(#tv-grain)"/>
    <polygon points="147,78 173,78 174.6,96 145.4,96" fill="url(#tv-wear)"/><polygon points="139,150 181,150 184,180 136,180" fill="url(#tv-wear)"/>
    <path class="tv-crease" d="M138 80H182M132 178H188M149 73.5H171M128.5 190H191.5M149 73.5V82M171 73.5V82M141 190V174M179 190V174"/>`;
  return TV_GROUND;
}
const tvStumps = (cx, base, h, w, cls, id) => `<g class="${cls}" id="${id}">${[-1, 0, 1].map(i => `<rect x="${f2(cx + i * w - w * 0.22)}" y="${f2(base - h)}" width="${f2(w * 0.44)}" height="${f2(h)}" rx="${f2(w * 0.2)}"/>`).join('')}<rect class="tv-bails" x="${f2(cx - w * 1.2)}" y="${f2(base - h - w * 0.35)}" width="${f2(w * 2.4)}" height="${f2(w * 0.35)}"/></g>`;
// a player seen from behind or in front: legs, shirt in the team colour, head or helmet
function tvPlayer(x, y, s, col, opts = {}) {
  const w = 7 * s, h = 22 * s;
  const head = opts.helmet ? `<circle cx="${f2(x)}" cy="${f2(y - h - 2.6 * s)}" r="${f2(3 * s)}" fill="#1d2b4a"/><rect x="${f2(x - 2.6 * s)}" y="${f2(y - h - 2 * s)}" width="${f2(5.2 * s)}" height="${f2(1.3 * s)}" fill="#c9ced6"/>`
    : `<circle cx="${f2(x)}" cy="${f2(y - h - 2.6 * s)}" r="${f2(2.8 * s)}" fill="#e7c3a0"/>`;
  const px = f2(x + w * 0.45), py = f2(y - h * 0.55);
  const bat = opts.bat ? `<rect ${opts.batId ? `id="${opts.batId}" data-px="${px}" data-py="${py}"` : ''} x="${px}" y="${py}" width="${f2(1.8 * s)}" height="${f2(h * 0.6)}" rx=".4" fill="#d8b46a" transform="rotate(${opts.swing == null ? 14 : opts.swing} ${px} ${py})"/>` : '';
  const gloves = opts.gloves ? `<circle cx="${f2(x - w * 0.7)}" cy="${f2(y - h * 0.45)}" r="${f2(1.6 * s)}" fill="#f2f2f2"/><circle cx="${f2(x + w * 0.7)}" cy="${f2(y - h * 0.45)}" r="${f2(1.6 * s)}" fill="#f2f2f2"/>` : '';
  return `<g class="tv-pl"><ellipse cx="${f2(x + 1.5 * s)}" cy="${f2(y)}" rx="${f2(w * 0.75)}" ry="${f2(1.6 * s)}" class="tv-pshadow"/>
    <rect x="${f2(x - w * 0.42)}" y="${f2(y - h * 0.45)}" width="${f2(w * 0.36)}" height="${f2(h * 0.45)}" fill="#ecebe4"/><rect x="${f2(x + w * 0.06)}" y="${f2(y - h * 0.45)}" width="${f2(w * 0.36)}" height="${f2(h * 0.45)}" fill="#ecebe4"/>
    <rect x="${f2(x - w / 2)}" y="${f2(y - h)}" width="${f2(w)}" height="${f2(h * 0.58)}" rx="${f2(2 * s)}" fill="${col}"/>${head}${bat}${gloves}</g>`;
}
// the balls of this over as coloured dots
const tvTok = t => { const c = t === '4' ? 't4' : t === '6' ? 't6' : t === 'W' ? 'tW' : /^(wd|nb)/i.test(t) ? 'tx' : ''; return c; };
// the score strip across the top, like on TV: batting side, score, overs (and what is needed), striker, bowler;
// under it on the right, this over ball by ball
// on an upright phone the menu button sits at the left of the score strip (the bar above the picture is gone)
const tvMenuOn = () => !!(window.matchMedia && matchMedia('(max-width: 760px)').matches && document.body.classList.contains('tv-play'));
const TV_MENU = 18;
const tvMenu = x0 => `<g class="tv-menu" role="button" aria-label="Menu"><rect x="${x0}" y="0" width="${TV_MENU}" height="30" class="tv-menu-bg"/>
    <path d="M${x0 + 4.5} 10.5h9M${x0 + 4.5} 15h9M${x0 + 4.5} 19.5h9" class="tv-menu-ic"/><rect x="${x0 - 4}" y="0" width="${TV_MENU + 8}" height="34" fill="transparent"/></g>`;
function tvBug(x0 = 16, x1 = 304) {
  const M = state.match, I = M && M.innings && M.innings[M.currentInnings];
  if (!I || !M.teams || !M.teams[I.bat].players) return '';
  const bt = M.teams[I.bat], bw = M.teams[I.bowl];
  // last names, shortened so the strip never runs into itself on a phone
  const last = p => { if (!p) return ''; const n = p.name.split(' ').slice(-1)[0]; return esc(n.length > 9 ? n.slice(0, 8) + '.' : n); };
  const st = I.batters && I.batters[I.striker], sp = bt.players[I.striker];
  const bi = I.bowler != null ? I.bowler : I.lastOverBowler, bs = bi != null ? (I.bowlers[bi] || { wkts: 0, runs: 0 }) : null, bp = bi != null ? bw.players[bi] : null;
  const ov = `${Math.floor(I.balls / 6)}.${I.balls % 6}`;
  const need = I.target ? ` · ${Math.max(0, I.target - I.runs)} off ${Math.max(0, M.overs * 6 - I.balls)}` : '';
  const toks = (I.overLog && I.overLog.length ? I.overLog[I.overLog.length - 1] : []) || [];
  const m = tvMenuOn() ? TV_MENU : 0;
  const w = 14 + toks.length * 11, mid = (x0 + x1) / 2 + m / 2;
  const over = toks.length ? `<g class="tv-over"><rect x="${f2(x1 - w)}" y="31" width="${f2(w)}" height="13" rx="3"/>${toks.map((t, i) => {
    const cx = x1 - w + 9 + i * 11 + 2;
    return `<circle cx="${f2(cx)}" cy="37.5" r="4.6" class="tv-tok ${tvTok(String(t))}"/><text x="${f2(cx)}" y="39.6" class="tv-tok-t">${esc(/^nb/.test(String(t)) ? 'nb' : String(t))}</text>`;
  }).join('')}</g>` : '';
  // across the picture as shown
  return `<g class="tv-bug"><rect x="${x0}" y="0" width="${x1 - x0}" height="16"/><rect x="${x0 + m}" y="0" width="34" height="16" fill="${bt.color}"/>
    <text x="${x0 + m + 17}" y="11.3" class="tv-bug-team">${esc(bt.short || '')}</text>
    <text x="${x0 + m + 38}" y="11.3" class="tv-bug-score">${I.runs}/${I.wkts}</text><text x="${x0 + m + 62}" y="11.3" class="tv-bug-dim">${ov}${need}</text>
    ${sp && st ? `<text x="${f2(mid - 2)}" y="11.3" class="tv-bug-name">${last(sp)} <tspan class="tv-bug-score">${st.runs}*</tspan><tspan class="tv-bug-dim"> (${st.balls})</tspan></text>` : ''}
    ${bp && bs ? `<text x="${x1 - 3}" y="11.3" class="tv-bug-name" text-anchor="end">${last(bp)} <tspan class="tv-bug-score">${bs.wkts}-${bs.runs}</tspan></text>` : ''}</g>${over}`;
}
// the line under the score strip: what the scoreboard card shows (run rates, target, partnership, the opponent)
function tvLower(x0 = 16, x1 = 304) {
  const M = state.match, I = M && M.innings && M.innings[M.currentInnings];
  if (!I || !M.teams) return '';
  const crr = I.balls ? I.runs * 6 / I.balls : 0, left = M.overs * 6 - I.balls;
  const items = [['CRR', crr.toFixed(2)]];
  if (I.target) { items.push(['RRR', left > 0 ? (Math.max(0, I.target - I.runs) * 6 / left).toFixed(2) : '–'], ['Target', I.target]); }
  else items.push(['Proj', I.balls ? Math.round(crr * M.overs) : '–']);
  if (I.partnership) items.push(["P'ship", `${I.partnership.runs} (${I.partnership.balls})`]);
  const narrow = x1 - x0 < 330, ot = M.teams[I.bowl];
  const opp = ot && (narrow ? ot.short || ot.name : ot.name);
  const pp = typeof E !== 'undefined' && E.phaseOf && !I.superOver && E.phaseOf(M, I) === 'powerplay';
  return `<g class="tv-lower"><rect x="${x0}" y="16" width="${x1 - x0}" height="14"/>
    <text x="${x0 + 6 + (tvMenuOn() ? TV_MENU : 0)}" y="26">${items.map(([k, v]) => `<tspan class="tv-low-k">${k} </tspan><tspan class="tv-low-v">${esc(v)}</tspan>`).join('<tspan class="tv-low-k">  ·  </tspan>')}</text>
    <text x="${x1 - 6}" y="26" text-anchor="end">${pp ? `<tspan class="tv-low-pp">${narrow ? 'PP' : 'POWERPLAY'}  </tspan>` : ''}<tspan class="tv-low-k">vs </tspan><tspan class="tv-low-v">${esc(opp || '')}</tspan></text></g>`;
}
const tvBanner = T => `<g class="tv-banner tv-${T.tone}" id="tv-banner"><rect x="80" y="140" width="160" height="${T.shot.name ? 34 : 24}" rx="4"/><text x="160" y="157">${esc(T.label)}</text>${T.shot.name ? `<text x="160" y="169" class="tv-shot">${esc(T.shot.name)}</text>` : ''}</g>`;
// a phone held sideways shows more of the ground on each side
const tvWide = () => !!(window.matchMedia && matchMedia('(orientation: landscape) and (max-height: 520px)').matches);
// the screen height with the browser's bars showing (stays the same while the page scrolls)
let tvProbe = null;
const tvScreenH = () => {
  try {
    if (!tvProbe) { tvProbe = document.createElement('div'); tvProbe.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:100vh;height:100svh;visibility:hidden;pointer-events:none'; document.body.appendChild(tvProbe); }
    return tvProbe.offsetHeight || window.innerHeight;
  } catch (_) { return window.innerHeight; }
};
const tvSpan = () => {
  // a computer gets the 16:9 TV shape; an upright phone a closer camera, so the picture is taller
  if (!tvWide()) {
    if (!window.matchMedia) return [16, 304];
    if (matchMedia('(min-width: 861px)').matches) return [-32, 352];
    if (!matchMedia('(max-width: 560px)').matches) return [16, 304];
    // an upright phone: the picture takes the height that the menu bar and the two cards under it leave free
    const W = document.documentElement.clientWidth || window.innerWidth;
    const free = tvScreenH() - 128 - 24 - (SETTINGS.simButtons ? 46 : 0);
    const w = Math.max(176, Math.min(288, 216 * W / Math.max(200, free)));
    return [Math.round(160 - w / 2), Math.round(160 + w / 2)];
  }
  const de = document.documentElement, w = Math.max(288, Math.min(540, 216 * (de.clientWidth || window.innerWidth) / Math.max(1, window.innerHeight)));
  return [Math.round(160 - w / 2), Math.round(160 + w / 2)];
};
// the score strip and the lower third as they are now (kept from before a ball until it has been played out)
// the menu button, placed and scaled like the strips
const tvMenuFit = () => {
  const [x0, x1] = tvSpan();
  if (x1 - x0 >= 288) return tvMenu(x0);
  return `<g transform="translate(${x0} 0) scale(${((x1 - x0) / 288).toFixed(4)}) translate(-16 0)">${tvMenu(16)}</g>`;
};
const tvBugsNow = () => {
  const [x0, x1] = tvSpan();
  if (x1 - x0 >= 288) return { top: tvBug(x0, x1), low: tvLower(x0, x1) };
  // closer camera on an upright phone: the strips keep their size on screen (drawn 288 wide, then scaled to fit)
  const k = (x1 - x0) / 288, fit = g => `<g transform="translate(${x0} 0) scale(${k.toFixed(4)}) translate(-16 0)">${g}</g>`;
  return { top: fit(tvBug(16, 304)), low: fit(tvLower(16, 304)) };
};
// the umpire at the bowler's end, seen from behind: white coat, dark trousers, wide hat
function tvUmpire(x, y, s) {
  const w = 7.4 * s, h = 23 * s;
  return `<ellipse cx="${f2(x + 1.5 * s)}" cy="${f2(y)}" rx="${f2(w * 0.8)}" ry="${f2(1.6 * s)}" class="tv-pshadow"/>
    <rect x="${f2(x - w * 0.4)}" y="${f2(y - h * 0.46)}" width="${f2(w * 0.36)}" height="${f2(h * 0.46)}" fill="#2b2f36"/><rect x="${f2(x + w * 0.04)}" y="${f2(y - h * 0.46)}" width="${f2(w * 0.36)}" height="${f2(h * 0.46)}" fill="#2b2f36"/>
    <rect x="${f2(x - w / 2)}" y="${f2(y - h)}" width="${f2(w)}" height="${f2(h * 0.6)}" rx="${f2(2 * s)}" fill="#f4f2ea"/>
    <circle cx="${f2(x)}" cy="${f2(y - h - 2.4 * s)}" r="${f2(2.6 * s)}" fill="#3b2a20"/>
    <ellipse cx="${f2(x)}" cy="${f2(y - h - 3.6 * s)}" rx="${f2(4.2 * s)}" ry="${f2(1.1 * s)}" fill="#f4f2ea"/><rect x="${f2(x - 2.4 * s)}" y="${f2(y - h - 6.2 * s)}" width="${f2(4.8 * s)}" height="${f2(2.8 * s)}" rx="${f2(1.2 * s)}" fill="#f4f2ea"/>`;
}
function tvHTML(L, animating) {
  const T = L && L.tv;
  const M = state.match, I = M && M.innings && M.innings[M.currentInnings];
  const fCol = I ? M.teams[I.bowl].color : '#2e86de', bCol = I ? M.teams[I.bat].color : '#c0392b';
  const t = T ? (animating ? 0 : T.end) : 0;
  const b = T ? tsample(T.ball, t) : null;
  const down = T && T.stumps != null && !animating;
  const kx = T && T.keeper && !animating ? T.keeper.x : 160;
  const showBall = T && !animating && b;
  const r = b ? (1.4 + (b.y - 40) / 160 * 2.4) * (1 + b.h * 0.004) : 2;
  const banner = T && !animating && T.label ? tvBanner(T) : `<g class="tv-banner" id="tv-banner" opacity="0"></g>`;
  const shake = state.fresh && T && T.tone === 'W' ? ' shake' : '';
  const sp = tvRunPos(T, 'str', t), np = tvRunPos(T, 'ns', t), fp = T ? tvFielderPos(T, t) : null;
  const [x0, x1] = tvSpan();
  const bug = animating && L && L.bugBefore != null ? L.bugBefore : tvBugsNow();
  return `<div class="view-wrap tv-view${shake}" title="${animating ? 'Tap to skip' : 'Tap to bowl'}"><svg class="tv" viewBox="${x0} 0 ${x1 - x0} 216" aria-label="The match on TV, from behind the bowler">
    ${tvGround()}
    <g id="tv-keeper" transform="translate(${f2(kx - 160)} 0)">${tvPlayer(160, 62, 0.62, fCol, { gloves: true, helmet: true })}</g>
    ${tvStumps(160, 74, 13, 3.4, 'tv-stumps far' + (down ? ' down' : ''), 'tv-far')}
    <g id="tv-fielder" transform="${fp ? tvPlace(fp[0], fp[1], tvScale(fp[1])) : 'translate(0 0)'}" opacity="${fp && !animating ? 1 : 0}">${tvPlayer(0, 0, 1, fCol)}</g>
    <g id="tv-str" transform="${tvPlace(sp[0], sp[1], tvBatScale(sp[1]))}">${tvPlayer(0, 0, 1, bCol, { helmet: true, bat: true, batId: 'tv-batter', swing: T && !animating ? T.shot.pose : 14 })}</g>
    ${tvStumps(160, 190, 18, 5, 'tv-stumps near', 'tv-near')}
    <g id="tv-ns" transform="${tvPlace(np[0], np[1], tvBatScale(np[1]))}">${tvPlayer(0, 0, 1, bCol, { helmet: true, bat: true, swing: 30 })}</g>
    ${[[62, 70], [258, 66], [34, 112], [292, 128], [98, 56]].map(([x, y]) => `<g transform="${tvPlace(x, y, tvScale(y) * 0.9)}">${tvPlayer(0, 0, 1, fCol)}</g>`).join('')}
    <g class="tv-ump">${tvUmpire(149, 214, 1.2)}</g>
    <g id="tv-bowler" transform="translate(0 ${T && !animating ? 0 : 26})">${tvPlayer(178, 198, 1.15, fCol)}</g>
    <ellipse class="tv-shadow" id="tv-shadow" cx="${b ? f2(b.x) : 0}" cy="${b ? f2(b.y) : 0}" rx="${f2(r)}" ry="${f2(r * 0.45)}" opacity="${showBall && b.h > 0.5 ? 0.5 : 0}"/>
    <circle class="tv-ball" id="tv-ball" cx="${b ? f2(b.x) : 0}" cy="${b ? f2(b.y - b.h * 0.6) : 0}" r="${f2(r)}" opacity="${showBall ? 1 : 0}"/>
    <g class="tv-cam" clip-path="url(#tv-camclip)"><clipPath id="tv-camclip"><rect x="98" y="47" width="124" height="52" rx="2"/></clipPath>
      <rect x="98" y="47" width="124" height="52" fill="#2b3138"/><g transform="translate(${f2(160 - 3.3 * 150)} ${f2(47 - 3.3 * 9)}) scale(3.3)">${TV_CAM}<g class="tv-flag" style="--d:.1s"><path d="M146 22V13" stroke="#ddd" stroke-width=".3"/><g class="tv-cloth"><rect x="146" y="13" width="5" height="1.6" fill="#c0392b"/><rect x="146" y="14.6" width="5" height="1.6" fill="#fff"/></g></g><g class="tv-flag" style="--d:.3s"><path d="M168 25V16" stroke="#ddd" stroke-width=".3"/><g class="tv-cloth"><rect x="168" y="16" width="5" height="1.6" fill="#2e86de"/><rect x="168" y="17.6" width="5" height="1.6" fill="#fff"/></g></g></g></g>
    <g class="tv-cam"><rect x="98" y="47" width="124" height="52" rx="2" fill="none" stroke="#fff" stroke-width="1"/><rect x="101" y="50" width="30" height="7" rx="1" fill="#c62828"/><text x="116" y="55.3" class="tv-ad" fill="#fff">CROWD</text></g>
    ${bug.top}${bug.low}${tvMenuOn() ? tvMenuFit() : ''}
    <g transform="translate(160 155) scale(${Math.min(1, (x1 - x0) / 288 * 1.25).toFixed(3)}) translate(-160 -155)">${banner}</g>
  </svg></div>`;
}
function animateTv(box, L) {
  const T = L.tv;
  if (!T || reducedMotion()) return new Promise(r => setTimeout(r, 200));
  const q = id => box.querySelector('#tv-' + id);
  const ball = q('ball'), sh = q('shadow'), bowler = q('bowler'), keeper = q('keeper'), far = q('far'), ban = q('banner'), bat = q('batter');
  const str = q('str'), ns = q('ns'), fld = q('fielder');
  const wrap = box.querySelector('.view-wrap');
  if (wrap) wrap.onclick = () => { state.skipAnim = true; };
  const fired = new Set(), t0 = performance.now();
  return new Promise(done => {
    const frame = now => {
      if (!ball.isConnected) return done();
      let t = (now - t0) * 1.15;
      if (state.skipAnim) t = T.end;
      const run = Math.min(1, t / T.bowler);
      bowler.setAttribute('transform', `translate(${f2(-4 * run)} ${f2(26 * (1 - run) - (t > T.bowler ? Math.min(6, (t - T.bowler) / 60) : 0))})`);
      const b = tsample(T.ball, t), live = t >= 300;
      const r = (1.4 + (b.y - 40) / 160 * 2.4) * (1 + b.h * 0.004);
      ball.setAttribute('opacity', live ? 1 : 0);
      ball.setAttribute('cx', f2(b.x)); ball.setAttribute('cy', f2(b.y - b.h * 0.6)); ball.setAttribute('r', f2(r));
      sh.setAttribute('cx', f2(b.x)); sh.setAttribute('cy', f2(b.y)); sh.setAttribute('rx', f2(r)); sh.setAttribute('ry', f2(r * 0.45)); sh.setAttribute('opacity', live && b.h > 0.5 ? 0.45 : 0);
      // the batter's stroke: from the stance into the shot around the moment the ball arrives
      if (bat) { const u = Math.max(0, Math.min(1, (t - (T.bat - 110)) / 230)), e = VEASE.out(u), ang = 14 + (T.shot.pose - 14) * e;
        bat.setAttribute('transform', `rotate(${f2(ang)} ${bat.dataset.px} ${bat.dataset.py})`); }
      // running between the wickets
      if (T.runs) for (const [el, who] of [[str, 'str'], [ns, 'ns']]) { const p = tvRunPos(T, who, t); el.setAttribute('transform', tvPlace(p[0], p[1], tvBatScale(p[1]))); }
      // the fielder coming into the picture
      if (T.fielder) { const p = tvFielderPos(T, t); fld.setAttribute('opacity', t >= T.fielder.t0 ? 1 : 0); fld.setAttribute('transform', tvPlace(p[0], p[1], tvScale(p[1]))); }
      if (T.keeper && t >= T.keeper.t) keeper.setAttribute('transform', `translate(${f2((T.keeper.x - 160) * Math.min(1, (t - T.keeper.t) / 160))} 0)`);
      if (T.stumps != null && t >= T.stumps && !fired.has('st')) { fired.add('st'); far.classList.add('down'); }
      T.snd.forEach((s, i) => { if (t >= s[0] && !fired.has(i)) { fired.add(i); if (!state.skipAnim) sfx(s[1], s[2], s[3], s[4]); } });
      if (t >= T.end) {
        if (T.label) ban.outerHTML = tvBanner(T);
        return done();
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}

let tvResizeT = null;
window.addEventListener('resize', () => {
  clearTimeout(tvResizeT);
  tvResizeT = setTimeout(() => {
    if (viewMode() !== 'tv' || state.screen !== 'play' || state.busy) return;
    const box = document.getElementById('delivery');
    if (box) box.innerHTML = deliveryInner(false);
  }, 150);
});

// ======================= hooks used by play.js / core.js =======================
// called once per ball, before the animation: decides the dice faces or the field plan
function prepareView(L) {
  const v = viewMode();
  if (v === 'dice') {
    const k = viewKey(L.ev);
    L.dice = k === null ? null : diceFor(k);
    L.dicePos = [{ x: vrnd(18, 34), y: vrnd(18, 42) }, { x: vrnd(52, 66), y: vrnd(22, 48) }];
    if (L.dice) state.lastDice = L.dice;
  } else if (v === 'field') L.field = fieldPlan(L.ev, L.batMode);
  else if (v === 'tv') L.tv = tvPlan(L.ev);
}
function viewHTML(L, animating) {
  return viewMode() === 'dice' ? diceHTML(L, animating) : viewMode() === 'tv' ? tvHTML(L, animating) : fieldHTML(L, animating);
}
function animateView(box, L) {
  return viewMode() === 'dice' ? animateDice(box, L) : viewMode() === 'tv' ? animateTv(box, L) : animateField(box, L);
}
