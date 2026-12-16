/* Cricket Dice UI: Settings — playing view, sound, colour theme and language.
   Kept on this device (localStorage), so each phone or computer can have its own. */
'use strict';
const SETTINGS_KEY = 'cricket-dice-settings';
const SETTINGS = Object.assign({ view: 'needle', sound: true, theme: 'pitch', lang: 'en', simButtons: false, quick: false },
  (() => { try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') || {}; } catch (_) { return {}; } })());
function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(SETTINGS)); } catch (_) { /* memory only */ } }

// ---------- sound: short synthesised clicks and chimes, nothing to download ----------
let audioCtx = null;
function sfx(freq, len = 0.04, vol = 0.1, type = 'triangle') {
  if (!SETTINGS.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + len);
    o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + len);
  } catch (_) { /* no sound here */ }
}
// the sound after the result shows: a chime for a four, two for a six, a low buzz for a wicket
function sfxResult(ev) {
  if (ev.outcome === '6' || (ev.type === 'noball' && ev.runs === 7)) { sfx(880, 0.18, 0.12, 'sine'); setTimeout(() => sfx(1320, 0.25, 0.1, 'sine'), 110); }
  else if (ev.outcome === '4' || (ev.type === 'noball' && ev.runs === 5)) sfx(780, 0.16, 0.1, 'sine');
  else if (ev.outcome === 'W') sfx(140, 0.3, 0.16, 'sawtooth');
}

// ---------- colour themes ----------
const THEMES = [
  { id: 'pitch', name: 'Pitch green', sw: ['#0c1a14', '#152c21', '#e8c547'] },
  { id: 'night', name: 'Floodlights', sw: ['#0b1322', '#14213a', '#f2c14e'] },
  { id: 'maroon', name: 'Test cap', sw: ['#1a0c10', '#2c151b', '#e8c547'] },
  { id: 'slate', name: 'Scoreboard', sw: ['#111315', '#1c2024', '#f0a030'] },
  { id: 'royal', name: 'Royal', sw: ['#140f22', '#221a38', '#e9b949'] },
  { id: 'ocean', name: 'Ocean', sw: ['#08171b', '#10282e', '#f4c95d'] },
];
function applyTheme() {
  const id = THEMES.some(t => t.id === SETTINGS.theme) ? SETTINGS.theme : 'pitch';
  if (id === 'pitch') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', id);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = THEMES.find(t => t.id === id).sw[0];
}

// ---------- language ----------
// The app is written in English. Other languages swap whole bits of text on screen for their
// translation (buttons, headings, labels, the usual match messages). Names of players and clubs stay as
// they are, and anything without a translation yet stays in English.
const LANGS = [{ id: 'en', name: 'English' }, { id: 'de', name: 'Deutsch' }, { id: 'bn', name: 'বাংলা' }];
const T_ORIG = new WeakMap();          // text node → its English text
let tObserver = null, tBusy = false;
function trCore(core, D, depth) {
  if (D.w[core] !== undefined) return D.w[core];
  for (const [re, f] of D.p) { const r = core.match(re); if (r) return f(...r.slice(1)); }
  if (depth > 2) return null;
  // "League · 25 of 63 matches played": translate each part on its own
  if (core.includes(' · ')) {
    let any = false;
    const parts = core.split(' · ').map(x => { const t = trCore(x, D, depth + 1); if (t !== null) any = true; return t === null ? x : t; });
    return any ? parts.join(' · ') : null;
  }
  // a label with a colon or an arrow after it
  const m = core.match(/^(.+?)(:| →)$/);
  if (m) { const t = trCore(m[1], D, depth + 1); if (t !== null) return t + m[2]; }
  return null;
}
function trText(s) {
  const L = SETTINGS.lang;
  if (L === 'en' || !s || !I18N[L]) return s;
  const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!m[2]) return s;
  const t = trCore(m[2], I18N[L], 0);
  return t === null ? s : m[1] + t + m[3];
}
function trNode(n) {
  if (n.nodeType === 3) {
    const p = n.parentNode;
    if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)) return;
    let orig = T_ORIG.get(n);
    if (orig === undefined || (n.nodeValue !== orig && n.nodeValue !== trText(orig))) { orig = n.nodeValue; T_ORIG.set(n, orig); }
    const want = trText(orig);
    if (n.nodeValue !== want) n.nodeValue = want;
    return;
  }
  if (n.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(n.nodeName) || n.closest && n.closest('svg')) return;
  for (const a of ['placeholder', 'title', 'aria-label']) {
    if (!n.hasAttribute || !n.hasAttribute(a)) continue;
    const key = 'tr' + a.replace('-', '');
    if (n.dataset[key] === undefined || (n.getAttribute(a) !== n.dataset[key] && n.getAttribute(a) !== trText(n.dataset[key]))) n.dataset[key] = n.getAttribute(a);
    const want = trText(n.dataset[key]);
    if (n.getAttribute(a) !== want) n.setAttribute(a, want);
  }
  for (const c of n.childNodes) trNode(c);
}
function translatePage() {
  if (tBusy) return;
  tBusy = true;
  try { trNode(document.body); } finally { tBusy = false; }
}
function applyLanguage() {
  document.documentElement.lang = SETTINGS.lang;
  document.documentElement.classList.toggle('lang-bn', SETTINGS.lang === 'bn');
  if (SETTINGS.lang === 'bn' && !document.getElementById('font-bn')) {
    const l = document.createElement('link'); l.id = 'font-bn'; l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;600;700&display=swap';
    document.head.appendChild(l);
  }
  translatePage();
  if (!tObserver && window.MutationObserver) {
    tObserver = new MutationObserver(muts => {
      if (tBusy) return;
      tBusy = true;
      try { for (const mu of muts) { if (mu.type === 'characterData') trNode(mu.target); else mu.addedNodes.forEach(trNode); } }
      finally { tBusy = false; }
    });
    tObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
}

// ---------- the Settings page ----------
const VIEWS = [
  { id: 'needle', name: 'Needle', text: 'The odds bar and a needle that stops on the result.' },
  { id: 'dice', name: 'Dice', text: 'Two dice roll and their total gives the ball.' },
  { id: 'field', name: 'Field', text: 'The ball played out on the field, with fielders and running.' },
  { id: 'tv', name: 'TV', text: 'The TV camera behind the bowler: run-up, delivery and where the ball goes.' },
];
const VIEW_ICON = {
  needle: '<svg viewBox="0 0 60 30"><rect x="2" y="10" width="14" height="12" rx="2" fill="var(--o-dot)"/><rect x="16" y="10" width="12" height="12" fill="var(--o-1)"/><rect x="28" y="10" width="8" height="12" fill="var(--o-2)"/><rect x="36" y="10" width="10" height="12" fill="var(--o-4)"/><rect x="46" y="10" width="6" height="12" fill="var(--o-6)"/><rect x="52" y="10" width="6" height="12" rx="2" fill="var(--o-w)"/><rect x="33" y="5" width="2" height="22" fill="#fff"/></svg>',
  dice: '<svg viewBox="0 0 60 30"><rect x="12" y="5" width="18" height="18" rx="4" fill="#f6f1e3" transform="rotate(-12 21 14)"/><circle cx="17" cy="11" r="1.8" fill="#222"/><circle cx="25" cy="17" r="1.8" fill="#222"/><rect x="32" y="8" width="18" height="18" rx="4" fill="#f6f1e3" transform="rotate(10 41 17)"/><circle cx="37" cy="13" r="1.8" fill="#222"/><circle cx="41" cy="17" r="1.8" fill="#222"/><circle cx="45" cy="21" r="1.8" fill="#222"/></svg>',
  tv: '<svg viewBox="0 0 60 30"><rect x="6" y="3" width="48" height="24" rx="3" fill="#2b6a3b"/><rect x="6" y="3" width="48" height="5" rx="2" fill="#1b2a33"/><polygon points="28,9 32,9 36,27 24,27" fill="#d6c296"/><rect x="29" y="8" width="2" height="3" fill="#f3ecd8"/><circle cx="31" cy="18" r="1.3" fill="#fff"/><rect x="38" y="19" width="4" height="8" rx="1" fill="#2e86de"/></svg>',
  field: '<svg viewBox="0 0 60 30"><circle cx="30" cy="15" r="14" fill="#1f5134"/><circle cx="30" cy="15" r="12.5" fill="none" stroke="#f3ecd8" stroke-width=".7" stroke-dasharray="1.5 1.5"/><rect x="28.8" y="10" width="2.4" height="10" fill="#c9b48a"/><circle cx="22" cy="9" r="1.4" fill="#e8efe9"/><circle cx="38" cy="10" r="1.4" fill="#e8efe9"/><circle cx="21" cy="20" r="1.4" fill="#e8efe9"/><circle cx="39" cy="21" r="1.4" fill="#e8c547"/><line x1="30" y1="19" x2="39" y2="21" stroke="var(--o-4)" stroke-width="1"/></svg>',
};
function renderSettings() {
  const opt = (group, id, inner, on, extra = '') => `<button class="set-opt ${on ? 'on' : ''}" data-set="${group}" data-v="${id}" aria-pressed="${on}" ${extra}>${inner}</button>`;
  app.innerHTML = `<section class="settings">
    <h1>Settings</h1>
    <p class="muted set-note">These settings are kept on this device.</p>
    <div class="panel set-card"><h2>Playing view</h2><p class="muted">How each ball is shown. The odds and the results are the same in every view.</p>
      <div class="set-grid">${VIEWS.map(v => opt('view', v.id, `${VIEW_ICON[v.id]}<b>${v.name}</b><span class="muted">${v.text}</span>`, viewMode() === v.id)).join('')}</div></div>
    <div class="panel set-card"><h2>Sound</h2><p class="muted">Clicks, dice and the crack of the bat, a chime for fours and sixes.</p>
      <div class="set-row">${opt('sound', 'on', '<b>On</b>', SETTINGS.sound)}${opt('sound', 'off', '<b>Off</b>', !SETTINGS.sound)}</div></div>
    <div class="panel set-card"><h2>Simulation</h2><p class="muted">With the TV view on a computer, the Auto over and Sim innings buttons are hidden unless switched on here. Quick mode plays every ball without the animation.</p>
      <div class="set-row"><span class="set-lbl">Auto over / Sim innings buttons</span>${opt('sim', 'on', '<b>On</b>', SETTINGS.simButtons)}${opt('sim', 'off', '<b>Off</b>', !SETTINGS.simButtons)}</div>
      <div class="set-row"><span class="set-lbl">Quick mode</span>${opt('quick', 'on', '<b>On</b>', SETTINGS.quick)}${opt('quick', 'off', '<b>Off</b>', !SETTINGS.quick)}</div></div>
    <div class="panel set-card"><h2>Theme</h2>
      <div class="set-grid themes">${THEMES.map(t => opt('theme', t.id, `<span class="sw">${t.sw.map(c => `<i style="background:${c}"></i>`).join('')}</span><b>${t.name}</b>`, SETTINGS.theme === t.id)).join('')}</div></div>
    <div class="panel set-card"><h2>Language</h2><p class="muted">Player and club names stay as they are.</p>
      <div class="set-row">${LANGS.map(l => opt('lang', l.id, `<b translate="no">${l.name}</b>`, SETTINGS.lang === l.id)).join('')}</div></div>
  </section>`;
  app.querySelectorAll('[data-set]').forEach(b => b.onclick = () => {
    const g = b.dataset.set, v = b.dataset.v;
    if (g === 'view') SETTINGS.view = v;
    else if (g === 'sound') { SETTINGS.sound = v === 'on'; if (SETTINGS.sound) sfx(880, 0.12, 0.1, 'sine'); }
    else if (g === 'theme') { SETTINGS.theme = v; applyTheme(); }
    else if (g === 'lang') { SETTINGS.lang = v; applyLanguage(); }
    else if (g === 'sim') SETTINGS.simButtons = v === 'on';
    else if (g === 'quick') { SETTINGS.quick = v === 'on'; state.quick = SETTINGS.quick; }
    saveSettings();
    renderSettings();
  });
}
applyTheme();
applyLanguage();
state.quick = !!SETTINGS.quick;      // quick mode is remembered on this device
