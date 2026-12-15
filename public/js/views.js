/* Cricket Dice UI: the other ways to show a ball. Settings → Playing view picks one:
   the needle (play.js), two dice, or the field from above. In every view the engine rolls the
   result first from the same odds; the view only shows it. A tap on the picture bowls the next ball,
   and during a ball it skips the animation. */
'use strict';

const viewMode = () => (SETTINGS.view === 'dice' || SETTINGS.view === 'field') ? SETTINGS.view : 'needle';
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
}
function viewHTML(L, animating) {
  return viewMode() === 'dice' ? diceHTML(L, animating) : fieldHTML(L, animating);
}
function animateView(box, L) {
  return viewMode() === 'dice' ? animateDice(box, L) : animateField(box, L);
}
