// Tagesbilanz nach dem Feierabend: Werte fliegen nacheinander ein, Balken füllen sich,
// Finale mit Rangaufstieg und Beförderung (Karriereleiter mit Truhe). Mit „Fertig“ weiter
// zur Auswahl: Homeoffice einrichten (Shop) oder direkt weiter zum nächsten Tag.
// Jobende (playJobLost): bei verfehltem Zockziel erst „GAME OVER“, dann das Arbeitszeugnis,
// mit „Fertig“ zur Auswahl Shop oder neuer Job.
// Antippen oder Leertaste: einmal schneller (×3), zweimal überspringen.
import { CONFIG, CAREER, RANKS, GAME_OVER, ZOCK_GRADES } from './config.js';
import { audioOut } from './sound.js';

// ---------- Grundgrößen ----------
const SW = 640; // logische Breite der Bühne, wird auf den Bildschirm skaliert
const SH = 360;
const FAST = 3; // Tempo nach dem ersten Antippen
const FRIEND_COLOR = { Tobi: '#3a78e0', Mia: '#d0459a', Dennis: '#2f9a4a' };
const RANK_COLOR = ['#d08a4c', '#d5dce8', '#ffcc33', '#7fe3d6', '#8ab4ff', '#ff6bd6'];
const SHY = { Sachbearbeiter: 'Sach&shy;bearbeiter', Abteilungsleiter: 'Abteilungs&shy;leiter' };
const euro = (v) => `${v.toLocaleString('de-DE')} €`;

// ---------- Pixel-Sprites ----------
const PAL = {
  K: '#1a1020', Y: '#ffcc33', O: '#c27c12', W: '#fff4d0', B: '#a4582a', D: '#6a3216', L: '#d08a4c', G: '#f0c040',
  H: '#3b2416', S: '#f1b088', T: '#3a78e0', U: '#2a55a8', P: '#2a2c44', C: '#f4f1ff', c: '#c9c3e8', R: '#e02c2c',
  N: '#fc6c8c', g: '#9a9cc0', M: '#d08a4c', Q: '#8a4a12',
};
function spr(rows, px, cls = '', pal = {}) {
  const P = { ...PAL, ...pal };
  const w = Math.max(...rows.map((r) => r.length));
  let r = '';
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.') { x++; continue; }
      let e = x;
      while (e < row.length && row[e] === ch) e++;
      r += `<rect x="${x}" y="${y}" width="${e - x}" height="1" fill="${P[ch]}"/>`;
      x = e;
    }
  });
  return `<svg class="${cls}" width="${w * px}" height="${rows.length * px}" viewBox="0 0 ${w} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
}
const KEY = ['.OYYO........', 'OYWWYO.......', 'YW..YYYYYYYYO', 'YY..YYOOOOYYO', 'OY..YO...Y.Y.', '.OYYO....O.O.', '..OO.........'];
const LID = ['.KKKKKKKKKKKKKK.', 'KLLLLLKGGKLLLLLK', 'KBBBBBKGGKBBBBBK', 'KBBBBBKGGKBBBBBK', 'KDDDDDKGGKDDDDDK', 'KKKKKKKKKKKKKKKK'];
const LIDO = ['.KKKKKKKKKKKKKK.', 'KLLLLLLLLLLLLLLK', 'KDDDDDDDDDDDDDDK', 'KDDDDDDDDDDDDDDK', 'KKKKKKKKKKKKKKKK'];
const CB = ['KBBBBBYYYYBBBBBK', 'KBBBBBYKKYBBBBBK', 'KLLLLLYYYYLLLLLK', 'KBBBBBKGGKBBBBBK', 'KBBBBBKGGKBBBBBK', 'KDDDDDKGGKDDDDDK', 'KKKKKKKKKKKKKKKK'];
const HERO = ['S....HHHH...', 'S...HHHHHH..', 'T...HHHHHH..', 'T...HHHHHH..', 'TT...SSSS...', '.TTTTTTTTT..', '..TUTTTTUT..', '..TUTTTTUTT.', '..TUTTTTUT.S', '..PPPPPPPP.S', '..PPP..PPP..', '..PPP..PPP..', '..PPP...PP..', '..KKK...PP..', '........KKK.'];
const HERO_B = HERO.map((r) => [...r].reverse().join(''));
const COIN = ['..YYYY..', '.YWYYYO.', 'YWYOOYYO', 'YYYOYYYO', 'YYYOYYYO', 'YYYOOYYO', '.YYYYYO.', '..OOOO..'];
const PAD = ['.KKKKKKKKK.', 'KgggggggggK', 'KgWgggggRgK', 'KWWWgggRgRK', 'KgWgggggRgK', 'KggKKKKKggK', '.KK.....KK.'];
const EYE = ['..KKKKK..', '.KWWWWWK.', 'KWWRRRWWK', 'KWRKKKRWK', 'KWWRRRWWK', '.KWWWWWK.', '..KKKKK..'];
const HEART = ['.NN.NN.', 'NWNNNNN', 'NNNNNNN', 'NNNNNNN', '.NNNNN.', '..NNN..', '...N...'];
const HOUSE = ['...KK...', '..KNNK..', '.KNNNNK.', 'KNNNNNNK', '.KWWKWK.', '.KWWKWK.', '.KKKKKK.'];
const MEDAL = ['..TT....TT..', '..TTU..UTT..', '...TTUUTT...', '....TTTT....', '...KKKKKK...', '..KMMMMMMK..', '.KMWWMMMMQK.', '.KMWMMMMMQK.', '.KMMMMMMMQK.', '.KMMMMMMQQK.', '..KMMMMQQK..', '...KKKKKK...'];
const CLOUD = ['....CCC.....', '..CCCCCCC...', '.CCCCCCCCCC.', 'CCCCCCCCCCCC', '.cccccccccc.'];
const SUN = ['...YYYY...', '.YYWWYYYY.', '.YWWYYYYY.', 'YYWYYYYYYO', 'YYYYYYYYYO', 'YYYYYYYYYO', 'YYYYYYYYOO', '.YYYYYYOO.', '.YYYYYOOO.', '...OOOO...'];
const MOUSE = ['.KKKKK.', 'KgWKggK', 'KgWKggK', 'KgggggK', 'KgggggK', 'KgggggK', '.KgggK.', '..KKK..'];
const BUB = ['.KKKKKKK.', 'KWWWWWWWK', 'KWKWKWKWK', 'KWWWWWWWK', '.KKKKKKK.', '..KK.....', '.K.......'];
const MON = ['KKKKKKKKKK', 'KTTTTTTTTK', 'KTWTTTTTTK', 'KTTTTTTTTK', 'KTTTTTTTTK', 'KKKKKKKKKK', '....KK....', '..KKKKKK..'];
const ROBO = ['..KKKKKK..', '.KgggggRK.', 'KggKKKKggK', 'KgKCCCCKgK', 'KggKKKKggK', '.KggggggK.', '..KKKKKK..'];
const GADGET_ICON = { jiggler: MOUSE, mhm: BUB, monitor: MON, robot: ROBO };
function shade(h) {
  const n = parseInt(h.slice(1), 16);
  const f = (v) => Math.round(v * 0.62).toString(16).padStart(2, '0');
  return '#' + f(n >> 16) + f((n >> 8) & 255) + f(n & 255);
}
const medal = (ri, px) => spr(MEDAL, px, '', { M: RANK_COLOR[ri], Q: shade(RANK_COLOR[ri]) });
const SPARK = (c) => `<svg width="6" height="6"><rect width="6" height="6" fill="${c}"/></svg>`;

// ---------- Ton ----------
let out = null;
let bus = null;
function newBus() {
  if (bus) {
    const b = bus;
    try {
      b.gain.setTargetAtTime(0, out.ctx.currentTime, 0.02);
      setTimeout(() => b.disconnect(), 500);
    } catch {
      // egal
    }
  }
  bus = null;
  out = audioOut();
  if (!out) return;
  bus = out.ctx.createGain();
  bus.connect(out.master);
}
function tone(f, at, dur, { type = 'square', vol = 0.1, slide = 0 } = {}) {
  const ac = out.ctx;
  const t = ac.currentTime + at;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.linearRampToValueAtTime(f + slide, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.008);
  g.gain.setValueAtTime(vol, t + Math.max(0.01, dur - 0.03));
  g.gain.linearRampToValueAtTime(0, t + dur);
  o.connect(g).connect(bus);
  o.start(t);
  o.stop(t + dur + 0.02);
}
function noise(at, dur, vol, hp = 0) {
  const ac = out.ctx;
  const len = Math.ceil(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = ac.createBufferSource();
  const g = ac.createGain();
  s.buffer = buf;
  g.gain.value = vol;
  let n = s;
  if (hp) {
    const f = ac.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = hp;
    s.connect(f);
    n = f;
  }
  n.connect(g).connect(bus);
  s.start(ac.currentTime + at);
}
const NT = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
const hz = (n) => {
  const m = /^([A-G])(#?)(\d)$/.exec(n);
  return 440 * 2 ** ((NT[m[1]] + (m[2] ? 1 : 0) + (m[3] - 4) * 12) / 12);
};
function play(seq, { tempo = 0.1, type = 'square', vol = 0.08, at = 0 } = {}) {
  let t = at;
  tempo /= rate;
  for (const [n, l] of seq) {
    if (n !== '-') tone(hz(n), t, l * tempo * 0.92, { type, vol });
    t += l * tempo;
  }
}
const COMBO = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6', 'G6', 'A6', 'C7'];
const SFX = {
  slam() {
    noise(0, 0.3, 0.22);
    tone(130, 0, 0.35, { vol: 0.16, slide: -70 });
    play([['C5', 1], ['E5', 1], ['G5', 1], ['C6', 3]], { tempo: 0.07, at: 0.12, vol: 0.08 });
    play([['C3', 3], ['G3', 3]], { tempo: 0.07, at: 0.12, type: 'triangle', vol: 0.18 });
  },
  stamp() { noise(0, 0.09, 0.25, 300); tone(180, 0, 0.09, { vol: 0.14, slide: -60 }); },
  combo(i) {
    const n = hz(COMBO[Math.min(i, COMBO.length - 1)]);
    noise(0, 0.06, 0.05, 2000);
    tone(n, 0, 0.09, { vol: 0.08 });
    tone(n * 2, 0.07, 0.14, { type: 'triangle', vol: 0.1 });
  },
  tick(i) { tone(1200 + i * 40, 0, 0.025, { vol: 0.03 }); },
  coin() { tone(988, 0, 0.07, { vol: 0.08 }); tone(1319, 0.07, 0.2, { vol: 0.08 }); },
  pling() { tone(1568, 0, 0.08, { type: 'triangle', vol: 0.16 }); tone(2093, 0.08, 0.22, { type: 'triangle', vol: 0.14 }); },
  sweep(d) { tone(260, 0, d / 1000 / rate, { type: 'triangle', vol: 0.07, slide: 700 }); },
  record() { play([['G6', 1], ['C7', 2]], { tempo: 0.06, vol: 0.06 }); },
  heart() { play([['E6', 1], ['G6', 1], ['E7', 3]], { tempo: 0.08, type: 'triangle', vol: 0.12 }); },
  chat() { tone(880, 0, 0.05, { vol: 0.06 }); tone(1175, 0.06, 0.08, { vol: 0.06 }); },
  step(i) { tone(330 + i * 55, 0, 0.05, { type: 'triangle', vol: 0.14 }); noise(0, 0.03, 0.05, 1500); },
  key() { play([['E6', 1], ['B6', 1], ['E7', 2]], { tempo: 0.05, type: 'triangle', vol: 0.12 }); },
  clack() { noise(0, 0.05, 0.25, 800); tone(150, 0, 0.06, { vol: 0.12 }); },
  chest() { noise(0, 0.3, 0.08, 1200); tone(220, 0, 0.18, { type: 'triangle', vol: 0.14, slide: -60 }); },
  fanfare() {
    play([['G4', 1], ['C5', 1], ['E5', 1], ['G5', 2], ['E5', 1], ['G5', 1], ['C6', 4]], { tempo: 0.09, vol: 0.09 });
    play([['C3', 3], ['G3', 3], ['C4', 4]], { tempo: 0.09, type: 'triangle', vol: 0.2 });
    [0, 0.36, 0.54].forEach((a) => noise(a / rate, 0.08, 0.12));
  },
  rankup() {
    play([['E5', 1], ['G#5', 1], ['B5', 1], ['E6', 2], ['-', 1], ['E6', 1], ['F#6', 1], ['G#6', 4]], { tempo: 0.08, vol: 0.08 });
    play([['E3', 4], ['B3', 4], ['E4', 4]], { tempo: 0.08, type: 'triangle', vol: 0.2 });
  },
};
function sfx(n, ...a) {
  if (!bus || skipping) return;
  try {
    SFX[n](...a);
  } catch {
    // Ton ist nicht wichtig
  }
}

// ---------- Ablaufsteuerung: Tempo, Beschleunigen, Überspringen ----------
let rate = 1;
let skipping = false;
let running = false;
let runId = 0;
let taps = 0;
const live = new Set();

function wait(ms) {
  if (skipping) return Promise.resolve();
  const my = runId;
  return new Promise((res) => {
    let acc = 0;
    let last = performance.now();
    const f = (now) => {
      if (my !== runId) return;
      acc += (now - last) * rate;
      last = now;
      if (skipping || acc >= ms) res();
      else requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
}
function anim(el, kf, o) {
  const a = el.animate(kf, { fill: 'both', easing: 'ease-out', ...o });
  a.playbackRate = rate;
  live.add(a);
  const p = a.finished.catch(() => {}).then(() => live.delete(a));
  if (skipping) a.finish();
  return p;
}
function count(el, from, to, ms, fmt, tick) {
  if (skipping) {
    el.textContent = fmt(to);
    return Promise.resolve();
  }
  const my = runId;
  let acc = 0;
  let last = performance.now();
  let lastStep = -1;
  return new Promise((res) => {
    const f = (now) => {
      if (my !== runId) return;
      acc += (now - last) * rate;
      last = now;
      const p = skipping ? 1 : Math.min(1, acc / ms);
      el.textContent = fmt(Math.round(from + (to - from) * (1 - (1 - p) ** 2)));
      const st = Math.floor(p * 8);
      if (tick && st !== lastStep && p < 1) {
        lastStep = st;
        sfx('tick', st);
      }
      if (p < 1) requestAnimationFrame(f);
      else res();
    };
    requestAnimationFrame(f);
  });
}
function speedUp() {
  rate = FAST;
  live.forEach((a) => (a.playbackRate = FAST));
  hint('»» 3× schneller · nochmal: überspringen');
}
function skip() {
  skipping = true;
  newBus();
  live.forEach((a) => {
    try {
      a.finish();
    } catch {
      // schon fertig
    }
  });
}
function tap() {
  taps++;
  if (taps === 1) speedUp();
  else skip();
}

// ---------- Bühne ----------
let root = null; // Container über dem Spielbild
let stage = null; // 640×360, skaliert
let dim = null;
let K = 1;
let hintEl = null;

function ensureRoot() {
  if (root) return;
  root = document.createElement('div');
  root.id = 'dayend';
  root.hidden = true;
  root.innerHTML = '<div class="d-dim"></div><div class="d-stage"></div>';
  document.getElementById('stage').append(root);
  dim = root.firstChild;
  stage = root.lastChild;
  new ResizeObserver(fit).observe(root);
  root.addEventListener('pointerdown', (e) => {
    if (running && !e.target.closest('button')) tap();
  });
  // Leertaste/Enter: schneller bzw. überspringen; nicht an die Spielsteuerung weitergeben
  window.addEventListener(
    'keydown',
    (e) => {
      if (root.hidden) return;
      if (e.key !== ' ' && e.key !== 'Enter') return;
      if (!running && e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (running) tap();
    },
    true,
  );
}
function fit() {
  const W = root.clientWidth;
  const H = root.clientHeight;
  if (!W || !H) return;
  K = Math.min(W / SW, H / SH);
  stage.style.transform = `translate(${(W - SW * K) / 2}px,${(H - SH * K) / 2}px) scale(${K})`;
}
function el(cls, html, css = {}) {
  const e = document.createElement('div');
  e.className = cls;
  e.innerHTML = html;
  Object.assign(e.style, css);
  return e;
}
const put = (e, parent = stage) => (parent.append(e), e);
const q = (sel) => stage.querySelector(sel);
function pos(e) {
  const r = e.getBoundingClientRect();
  const s = stage.getBoundingClientRect();
  return { x: (r.left - s.left) / K, y: (r.top - s.top) / K, w: r.width / K, h: r.height / K };
}
const ctr = (e) => {
  const p = pos(e);
  return { x: p.x + p.w / 2, y: p.y + p.h / 2 };
};
function hint(t) {
  if (hintEl) hintEl.textContent = t;
}

function shake(n = 6) {
  return anim(stage, [0, -n, n, -n * 0.7, n * 0.6, -n * 0.3, 0].map((x, i) => ({ translate: `${x}px ${i % 2 ? n / 2 : -n / 2}px` })), { duration: 380, easing: 'linear', fill: 'none' });
}
function burst(x, y, n, html, spread, rise) {
  for (let i = 0; i < n; i++) {
    const e = put(el('d-fx', html));
    const dx = (Math.random() - 0.5) * spread;
    const up = rise * (0.5 + Math.random() * 0.7);
    anim(e, [
      { transform: `translate(${x}px,${y}px) scale(.6)`, opacity: 1 },
      { transform: `translate(${x + dx * 0.6}px,${y - up}px) scale(1)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${x + dx}px,${y + 40}px) scale(.8)`, opacity: 0 },
    ], { duration: 800 + Math.random() * 400, easing: 'cubic-bezier(.2,.6,.4,1)' }).then(() => e.remove());
  }
}
function confetti(n = 46) {
  const cols = ['#ffcc33', '#fc6c8c', '#5fe07a', '#7fe3d6', '#fff4d0', '#8ab4ff'];
  for (let i = 0; i < n; i++) {
    const c = cols[i % cols.length];
    const w = 4 + Math.round(Math.random() * 4);
    const e = put(el('d-fx', `<svg width="${w}" height="${w + 2}"><rect width="${w}" height="${w + 2}" fill="${c}"/></svg>`));
    const x = Math.random() * SW;
    const dx = (Math.random() - 0.5) * 120;
    const r = (Math.random() - 0.5) * 900;
    anim(e, [{ transform: `translate(${x}px,-20px) rotate(0)` }, { transform: `translate(${x + dx}px,${SH + 20}px) rotate(${r}deg)` }], { duration: 1500 + Math.random() * 1200, delay: Math.random() * 300, easing: 'cubic-bezier(.3,.1,.6,1)' }).then(() => e.remove());
  }
}
function fly(html, from, to, dur, s0 = 1, s1 = 1) {
  const e = put(el('d-fx', html));
  const w = e.offsetWidth;
  const h = e.offsetHeight;
  const x0 = from.x - w / 2;
  const y0 = from.y - h / 2;
  const x1 = to.x - w / 2;
  const y1 = to.y - h / 2;
  const cx = (x0 + x1) / 2;
  const cy = Math.min(y0, y1) - 90;
  const kf = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const u = 1 - t;
    const sn = Math.sin(Math.PI * t);
    kf.push({ transform: `translate(${u * u * x0 + 2 * u * t * cx + t * t * x1}px,${u * u * y0 + 2 * u * t * cy + t * t * y1}px) scale(${s0 + (s1 - s0) * t + sn * 0.15}) rotate(${-sn * 20}deg)` });
  }
  return anim(e, kf, { duration: dur, easing: 'ease-in-out' }).then(() => e.remove());
}
const slideIn = (e, dx = 60, dur = 360) =>
  anim(e, [{ transform: `translateX(${dx}px)`, opacity: 0 }, { transform: 'translateX(-6px)', opacity: 1, offset: 0.75 }, { transform: 'translateX(0)', opacity: 1 }], { duration: dur, easing: 'cubic-bezier(.2,.8,.3,1)' });
const popIn = (e, dur = 320) =>
  anim(e, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)', opacity: 1 }], { duration: dur });
const stampIn = (e) =>
  anim(e, [{ transform: 'scale(2.4) rotate(-6deg)', opacity: 0 }, { transform: 'scale(.95) rotate(0)', opacity: 1, offset: 0.75 }, { transform: 'scale(1)', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.5,0,.6,1)' });

// ---------- Daten aus finishDay() aufbereiten ----------
function prepare(r, rankPoints) {
  const c = r.career;
  const lvl = c.promoted ? c.level - 1 : c.level;
  const need = CAREER[lvl].goodDays;
  let goodBefore = c.goodDays;
  if (c.promoted) goodBefore = need - 1;
  else if (c.good && !c.top) goodBefore = c.goodDays - 1;
  return {
    ...r,
    lvl,
    need,
    goodBefore,
    rp: [rankPoints - r.points, rankPoints],
    over: (r.gaming.overtaken || [])[0] || null,
    comment: r.gaming.comment || '',
  };
}

// ---------- Hauptablauf ----------
// r: Ergebnis von finishDay(); rankPoints: Zockpunkte gesamt nach dem Tag
// shop: { items(), money(), buy(id) }; onNext: nächster Tag
export function playDayEnd(r, rankPoints, shop, onNext) {
  ensureRoot();
  root.hidden = false;
  fit();
  run(prepare(r, rankPoints), shop, onNext);
}

function close() {
  runId++;
  running = false;
  skipping = false;
  rate = 1;
  root.hidden = true;
  stage.innerHTML = '';
  dim.getAnimations().forEach((a) => a.cancel());
}

async function run(sc, shop, onNext) {
  const my = ++runId;
  rate = 1;
  skipping = false;
  taps = 0;
  running = true;
  live.clear();
  newBus();
  stage.style.translate = '';
  stage.innerHTML = '';
  const alive = () => my === runId;
  const { lvl, need } = sc;
  const promoted = sc.career.promoted;
  const r0 = RANKS.findLastIndex((x) => sc.rp[0] >= x.from);
  const r1 = RANKS.findLastIndex((x) => sc.rp[1] >= x.from);
  const rankUp = r1 > r0;
  let combo = 0;
  hintEl = put(el('d-hint', 'Tippen: schneller · zweimal: überspringen'));
  const lc = put(el('d-lc', ''));
  const rc = put(el('d-rc', ''));

  // 1. Feierabend!
  anim(dim, [{ opacity: 0 }, { opacity: 1 }], { duration: 450 });
  const hd = put(el('d-hd', '<b class="d-fb">FEIERABEND!</b><span class="d-dl"></span>'));
  const fb = hd.firstChild;
  const p = pos(fb);
  const dx = SW / 2 - (p.x + p.w / 2);
  const dy = 150 - (p.y + p.h / 2);
  const at = (s) => `translate(${dx}px,${dy}px) scale(${s})`;
  sfx('slam');
  await anim(fb, [
    { transform: at(6), opacity: 0 },
    { transform: at(2.2), opacity: 1, offset: 0.35 },
    { transform: at(2.5), offset: 0.5 },
    { transform: at(2.4), offset: 0.75 },
    { transform: 'translate(0,0) scale(1)' },
  ], { duration: 1050, easing: 'cubic-bezier(.3,0,.3,1)' });
  if (!alive()) return;
  shake(5);
  hd.lastChild.textContent = `Tag ${sc.day} geschafft`;
  slideIn(hd.lastChild, -20, 300);
  await wait(200);

  // 2. Tagestitel
  const aw = put(el('d-award', `<b>„${sc.title}“</b><span>${sc.text}</span>`), lc);
  sfx('stamp');
  await stampIn(aw.firstChild);
  anim(aw.lastChild, [{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
  await wait(220);
  if (!alive()) return;

  // 3. Werte nacheinander, Töne steigen wie eine Combo
  const row = (icon, lab, sub, val, color = '') =>
    put(el('d-row d-panel', `<div class="d-ic">${icon}</div><div class="d-lb">${lab}${sub}</div><div class="d-val" style="color:${color}">${val}</div>`), lc);
  let e = row(spr(PAD, 2), 'Zockpunkte', `<span class="d-sub">Ziel ${sc.goal} ✓</span>`, '0');
  sfx('combo', combo++);
  slideIn(e);
  await wait(150);
  await count(e.querySelector('.d-val'), 0, sc.points, 650, (v) => v, true);
  if (sc.dayRecord) {
    const b = el('d-badge', 'NEU!');
    e.querySelector('.d-val').append(b);
    sfx('record');
    popIn(b);
  }
  await wait(120);
  if (!alive()) return;

  const bar = (v, color) => `<span class="d-bar"><i style="background:${color}"></i></span>`;
  const sCol = sc.suspicion < 50 ? '#5fe07a' : sc.suspicion < 75 ? '#ffb347' : '#ff5a4e';
  e = row(spr(EYE, 3), 'Chef-Verdacht', `<span class="d-sub">morgen früh ${sc.nextSuspicion}</span>${bar(sc.suspicion, sCol)}`, '0', sCol);
  sfx('combo', combo++);
  slideIn(e);
  anim(e.querySelector('.d-bar i'), [{ width: '0%' }, { width: sc.suspicion + '%' }], { duration: 500 });
  await count(e.querySelector('.d-val'), 0, sc.suspicion, 500, (v) => v);
  await wait(60);
  if (!alive()) return;

  e = row(spr(HOUSE, 3), 'Haussegen', `<span class="d-sub">morgen früh ${sc.nextHarmony}</span>${bar(sc.harmony, '#fc6c8c')}`, '0', '#fc6c8c');
  sfx('combo', combo++);
  slideIn(e);
  anim(e.querySelector('.d-bar i'), [{ width: '0%' }, { width: sc.harmony + '%' }], { duration: 500 });
  await count(e.querySelector('.d-val'), 0, sc.harmony, 500, (v) => v);
  await wait(60);
  if (!alive()) return;

  const before = sc.money - sc.salary;
  e = row(spr(COIN, 3), 'Gehalt', `<span class="d-sub">Konto: <span class="d-acct">${euro(before)}</span></span>`, '+0 €', '#ffcc33');
  sfx('combo', combo++);
  await slideIn(e);
  const c = ctr(e.querySelector('.d-ic'));
  burst(c.x, c.y, 10, spr(COIN, 2), 120, 70);
  const coins = [0, 1, 2, 3].map((i) => wait(i * 120).then(() => sfx('coin')));
  await Promise.all([
    count(e.querySelector('.d-val'), 0, sc.salary, 520, (v) => '+' + euro(v)),
    count(e.querySelector('.d-acct'), before, sc.money, 520, euro),
    ...coins,
  ]);
  if (!alive()) return;

  if (sc.loveNight) {
    const f = String(CONFIG.love.workFactor).replace('.', ',');
    e = row(spr(HEART, 3), '<span style="color:#fc6c8c">Perfekter Abend</span>', '<span class="d-sub">morgen hochmotiviert</span>', `×${f}`, '#fc6c8c');
    sfx('heart');
    await popIn(e);
    const h = ctr(e.querySelector('.d-ic'));
    burst(h.x, h.y, 8, spr(HEART, 2), 90, 60);
  }
  await wait(150);
  if (!alive()) return;

  // 4. Karriere
  const cb = put(el('d-blk d-panel', `<div class="d-lbl"><span>KARRIERE</span><span class="d-cbadge"></span></div><div class="d-nm d-cnm">${CAREER[lvl].name}</div><div class="d-boxes"></div><div class="d-tx d-ctx"></div>`), rc);
  const bx = cb.querySelector('.d-boxes');
  const ctx = cb.querySelector('.d-ctx');
  const drawBoxes = (n, f) => (bx.innerHTML = Array.from({ length: n || 0 }, (_, i) => `<span class="${i < f ? 'f' : ''}"></span>`).join(''));
  drawBoxes(need, sc.goodBefore);
  sfx('combo', combo++);
  await slideIn(cb, 40);
  if (need == null) {
    ctx.textContent = 'Ganz oben angekommen.';
  } else if (sc.career.good) {
    const b = bx.children[sc.goodBefore];
    b.className = 'f';
    sfx('pling');
    await stampIn(b);
    const bc = ctr(b);
    burst(bc.x, bc.y, 8, SPARK('#fff4d0'), 70, 40);
    if (promoted) {
      ctx.innerHTML = '<b style="color:#ffcc33">Alle Kästchen voll!</b>';
      anim(bx, [{ filter: 'brightness(1)' }, { filter: 'brightness(1.8)' }, { filter: 'brightness(1)' }], { duration: 500, iterations: 2, fill: 'none' });
    } else {
      const left = need - sc.goodBefore - 1;
      ctx.textContent = `Guter Tag! Noch ${left} ${left === 1 ? 'guter Tag' : 'gute Tage'} bis ${CAREER[lvl + 1].name}`;
    }
  } else {
    ctx.classList.add('m');
    ctx.textContent = 'Kein guter Tag (Chef-Verdacht ab 50)';
  }
  anim(ctx, [{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
  await wait(250);
  if (!alive()) return;

  // 5. Pixel Legends
  const nextFrom = (i) => (RANKS[i + 1] ? RANKS[i + 1].from : RANKS[i].from + 3000);
  const pct = (pt, i) => Math.min(100, ((pt - RANKS[i].from) / (nextFrom(i) - RANKS[i].from)) * 100);
  const nextLabel = (i) => (RANKS[i + 1] ? `${RANKS[i + 1].name} ab ${RANKS[i + 1].from}` : 'Höchster Rang');
  const rb = put(el('d-blk d-panel', `<div class="d-lbl"><span>PIXEL LEGENDS</span><span>Ziel morgen ${sc.nextGoal}</span></div><div class="d-nm"><span class="d-rmd">${medal(r0, 2)}</span><span class="d-rnm">${RANKS[r0].name}</span></div><div class="d-rbar"><i style="width:${pct(sc.rp[0], r0)}%"></i></div><div class="d-rnum"><span><span class="d-rpt">${sc.rp[0]}</span> Punkte</span><span class="d-rnx">${nextLabel(r0)}</span></div>`), rc);
  const rbi = rb.querySelector('.d-rbar i');
  sfx('combo', combo++);
  await slideIn(rb, 40);
  sfx('sweep', 600);
  anim(rbi, [{ width: pct(sc.rp[0], r0) + '%' }, { width: (rankUp ? 100 : pct(sc.rp[1], r0)) + '%' }], { duration: 600 });
  await count(rb.querySelector('.d-rpt'), sc.rp[0], rankUp ? nextFrom(r0) : sc.rp[1], 600, (v) => v);
  if (sc.over) {
    const o = el('d-badge', `${sc.over.toUpperCase()} ÜBERHOLT`);
    o.style.cssText = 'background:#1f8a3a;font:15px/1 VT323,monospace;padding:1px 5px'; // Press Start 2P hat kein großes Ü
    rb.querySelector('.d-rnm').after(o);
    sfx('pling');
    popIn(o);
  }
  await wait(200);
  if (!alive()) return;

  // 6. Finale: erst Rangaufstieg, dann Beförderung als großes Highlight
  if (rankUp) {
    await rankFinale(r0, r1, sc, rb);
    if (!alive()) return;
  }
  if (promoted) {
    await promoFinale(lvl);
    if (!alive()) return;
    const ns = CAREER[lvl + 1];
    const nm = cb.querySelector('.d-cnm');
    nm.textContent = ns.name;
    cb.querySelector('.d-cbadge').innerHTML = '<span class="d-badge" style="background:#1f8a3a;margin:0;font:15px/1 VT323,monospace;padding:1px 5px">BEFÖRDERT</span>';
    drawBoxes(ns.goodDays, 0);
    ctx.className = 'd-tx d-ctx';
    ctx.textContent = ns.goodDays && CAREER[lvl + 2] ? `${ns.goodDays} gute Tage bis ${CAREER[lvl + 2].name}` : 'Ganz oben angekommen.';
    popIn(nm);
  }

  // 7. Gruppenchat
  if (sc.comment) {
    const [who, ...msg] = sc.comment.split(': ');
    const ch = put(el('d-chat', `<div class="d-av" style="background:${FRIEND_COLOR[who] || '#555'}">${who[0]}</div><div class="d-bub"><b>${who} · Gruppenchat</b>${msg.join(': ')}</div>`), rc);
    sfx('chat');
    await popIn(ch.lastChild, 300);
    anim(ch.firstChild, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    await wait(250);
    if (!alive()) return;
  }

  // 8. Fertig: weiter zur Auswahl
  hintEl.remove();
  hintEl = null;
  const bt = put(el('d-btns', '<button class="d-pbtn">Fertig</button>'));
  anim(bt, [{ transform: 'translateY(30px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 260 });
  running = false;
  skipping = false;
  rate = 1;
  bt.firstChild.focus({ preventScroll: true });
  bt.firstChild.onclick = () => choice(sc, shop, onNext);
}

async function rankFinale(r0, r1, sc, rb) {
  const ov = put(el('d-ov', ''));
  await anim(ov, [{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
  const rays = put(el('d-rays', '', { left: '200px', top: '50px', width: '240px', height: '240px' }), ov);
  anim(rays, [{ transform: 'rotate(0)' }, { transform: 'rotate(90deg)' }], { duration: 4000, easing: 'linear' });
  const t = put(el('d-ttl', 'AUFSTIEG!', { top: '34px' }), ov);
  const m = put(el('', medal(r1, 8), { left: '272px', top: '122px' }), ov);
  const s = put(el('d-sub2', `Pixel Legends: ${RANKS[r0].name} → <b style="color:${RANK_COLOR[r1]}">${RANKS[r1].name}</b>`, { top: '252px' }), ov);
  sfx('rankup');
  shake(4);
  anim(t, [{ transform: 'scale(3)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 300 });
  await anim(m, [{ transform: 'scale(0) rotate(-200deg)' }, { transform: 'scale(1.2) rotate(10deg)', offset: 0.7 }, { transform: 'scale(1) rotate(0)' }], { duration: 600 });
  confetti(40);
  const mc = ctr(m);
  burst(mc.x, mc.y, 14, SPARK('#fff4d0'), 220, 110);
  anim(s, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 250 });
  await wait(1300);
  m.style.visibility = 'hidden';
  anim(ov, [{ opacity: 1 }, { opacity: 0 }], { duration: 350 });
  await fly(medal(r1, 8), ctr(m), ctr(rb.querySelector('.d-rmd')), 550, 1, 0.25);
  ov.remove();
  rb.querySelector('.d-rmd').innerHTML = medal(r1, 2);
  const nm = rb.querySelector('.d-rnm');
  nm.textContent = RANKS[r1].name;
  nm.style.color = RANK_COLOR[r1];
  rb.querySelector('.d-rnx').textContent = RANKS[r1 + 1] ? `${RANKS[r1 + 1].name} ab ${RANKS[r1 + 1].from}` : 'Höchster Rang';
  popIn(nm);
  sfx('pling');
  const nf = RANKS[r1 + 1] ? RANKS[r1 + 1].from : RANKS[r1].from + 3000;
  anim(rb.querySelector('.d-rbar i'), [{ width: '0%' }, { width: ((sc.rp[1] - RANKS[r1].from) / (nf - RANKS[r1].from)) * 100 + '%' }], { duration: 400 });
  await count(rb.querySelector('.d-rpt'), RANKS[r1].from, sc.rp[1], 400, (v) => v);
  await wait(200);
}

// Karriereleiter im Querformat: Leiter links, Beförderung rechts.
// Die Truhen sind vorerst leer; Belohnungen kommen später.
const S = 96;
const BASE = 56;
const ST = 24;
const VH = 320;
const yOf = (i) => BASE + i * S;
async function promoFinale(lvl) {
  const N = CAREER.length;
  const worldH = BASE + (N - 1) * S + 150;
  const ov = put(el('d-ov', ''));
  const lv = put(el('d-lview', ''), ov);
  const w = put(el('d-lworld', ''), lv);
  w.style.height = worldH + 'px';
  let seed = 7;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  let h = '';
  for (let i = 0; i < 30; i++) h += `<i class="d-star" style="left:${(rnd() * 100).toFixed(1)}%;bottom:${Math.round(BASE + rnd() * worldH * 0.4)}px"></i>`;
  for (let i = 0; i < 5; i++) h += `<div style="left:${(rnd() * 70).toFixed(1)}%;bottom:${Math.round(worldH * 0.4 + rnd() * worldH * 0.5)}px;opacity:.9">${spr(CLOUD, 4)}</div>`;
  h += `<div style="right:8%;bottom:${worldH - 110}px">${spr(SUN, 5)}</div>`;
  [[2, 40, 110], [14, 34, 150], [78, 46, 130], [90, 30, 90]].forEach(([l, ww, hh]) => (h += `<div class="d-bld" style="left:${l}%;width:${ww}px;height:${hh}px;bottom:${BASE - 12}px"></div>`));
  h += `<div class="d-ground" style="height:${BASE - 8}px"></div><div class="d-ladder" style="bottom:${BASE - ST}px;height:${(N - 1) * S + ST + 60}px"></div>`;
  for (let i = 0; i < N; i++) {
    const y = yOf(i);
    h += `<div class="d-lrung" style="bottom:${y - 8}px"></div><div class="d-plate${i === lvl ? ' on' : ''}" data-pl="${i}" style="bottom:${y + 4}px">${SHY[CAREER[i].name] || CAREER[i].name}</div>`;
    if (i > 0) h += `<div class="d-ledge" style="bottom:${y - 10}px"></div><div class="d-chest${i <= lvl ? ' open' : ''}" data-ch="${i}" style="bottom:${y}px"><div class="d-glow" style="opacity:0"></div>${spr(LIDO, 3, 'lido')}${spr(LID, 3, 'lid')}${spr(CB, 3, 'base')}<div class="d-lock"></div></div>`;
  }
  h += `<div class="d-hero" style="bottom:${BASE}px;transform:translateY(${-(yOf(lvl) - BASE)}px)">${spr(HERO, 3, 'fa')}${spr(HERO_B, 3, 'fb2')}</div>`;
  w.innerHTML = h;
  const off = (y) => Math.max(0, Math.min(worldH - VH, y - VH * 0.28));
  w.style.transform = `translateY(${off(yOf(lvl))}px)`;
  const hero = w.querySelector('.d-hero');
  const chest = w.querySelector(`[data-ch="${lvl + 1}"]`);

  await anim(ov, [{ opacity: 0 }, { opacity: 1 }], { duration: 280 });
  // VT323, weil Press Start 2P kein großes Ö hat
  const t = put(el('d-ttl', 'BEFÖRDERUNG!', { left: '330px', width: '300px', top: '26px', font: '40px/1 VT323, monospace' }), ov);
  sfx('slam');
  shake(4);
  anim(t, [{ transform: 'scale(3)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 320 });

  // Schlüssel erscheint
  const k = put(el('', spr(KEY, 5), { left: '448px', top: '150px' }), ov);
  sfx('key');
  await anim(k, [{ transform: 'scale(0) rotate(-220deg)' }, { transform: 'scale(1.2) rotate(10deg)', offset: 0.7 }, { transform: 'scale(1) rotate(0)' }], { duration: 480 });
  const kc = ctr(k);
  burst(kc.x, kc.y, 10, SPARK('#fff4d0'), 160, 70);
  anim(k, [{ transform: 'translateY(0)' }, { transform: 'translateY(-6px)' }, { transform: 'translateY(0)' }], { duration: 600, iterations: 3, easing: 'ease-in-out', fill: 'none' });

  // Eine Sprosse hochklettern, Kamera fährt mit
  const from = yOf(lvl);
  const steps = S / ST;
  const sm = 220;
  anim(w, [{ transform: `translateY(${off(from)}px)` }, { transform: `translateY(${off(yOf(lvl + 1))}px)` }], { duration: steps * sm + 120, easing: 'cubic-bezier(.45,0,.25,1)' });
  anim(chest.querySelector('.d-glow'), [{ opacity: 0.3, transform: 'scale(.8)' }, { opacity: 1, transform: 'scale(1.1)' }], { duration: 500, iterations: 6, direction: 'alternate', fill: 'none' });
  for (let s = 1; s <= steps; s++) {
    hero.classList.toggle('f2');
    sfx('step', s);
    const a = from + (s - 1) * ST - BASE;
    const b = from + s * ST - BASE;
    await anim(hero, [{ transform: `translateY(${-a}px)` }, { transform: `translateY(${-b - 6}px)`, offset: 0.7 }, { transform: `translateY(${-b}px)` }], { duration: sm });
  }
  hero.classList.remove('f2');
  w.querySelector(`[data-pl="${lvl}"]`).classList.remove('on');
  const pl = w.querySelector(`[data-pl="${lvl + 1}"]`);
  pl.classList.add('on');
  sfx('pling');
  popIn(pl, 260);
  await wait(120);

  // Schlüssel ins Schloss, Truhe springt auf
  k.style.visibility = 'hidden';
  await fly(spr(KEY, 5), ctr(k), ctr(chest.querySelector('.d-lock')), 420, 1, 0.4);
  k.remove();
  const ki = el('', spr(KEY, 2), { left: '-6px', top: '14px', transformOrigin: '92% 50%' });
  chest.append(ki);
  sfx('clack');
  await anim(ki, [{ transform: 'rotate(0)' }, { transform: 'rotate(-90deg)' }], { duration: 240, easing: 'cubic-bezier(.6,0,.3,1.4)' });
  await anim(chest, [0, -3, 3, -3, 3, -2, 0].map((x) => ({ translate: `${x}px 0` })), { duration: 300, fill: 'none' });
  ki.remove();
  chest.classList.add('open');
  sfx('chest');
  anim(chest.querySelector('.lido'), [{ transform: 'translateY(-12px)' }, { transform: 'translateY(0)' }], { duration: 240, easing: 'cubic-bezier(.3,1.6,.5,1)' });
  // noch keine Belohnungen: nur eine Staubwolke
  const cc = ctr(chest);
  burst(cc.x, cc.y - 6, 8, SPARK('#9a8fb8'), 70, 30);
  const empty = put(el('d-empty', 'Noch leer', { left: cc.x - 40 + 'px', top: cc.y - 40 + 'px' }), ov);
  anim(empty, [{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'translateY(-4px)', opacity: 1, offset: 0.3 }, { transform: 'translateY(-14px)', opacity: 0 }], { duration: 1600 });
  await wait(250);

  // Beförderungskarte
  const old = CAREER[lvl];
  const ns = CAREER[lvl + 1];
  const card = put(el('d-pcard', `<small>NEUE STUFE</small><h3>${(SHY[ns.name] || ns.name).toUpperCase()}</h3><div class="d-fr">vorher: ${old.name}</div><div class="d-sal">Gehalt <b>${euro(old.salary)}</b> → <b class="d-nw">${euro(old.salary)}</b> pro Tag</div><p>Dafür schaut der Chef genauer hin.</p>`), ov);
  sfx('fanfare');
  confetti(50);
  await anim(card, [{ transform: 'translateX(90px) scale(.9)', opacity: 0 }, { transform: 'translateX(-8px) scale(1.04)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.2,.8,.3,1)' });
  await count(card.querySelector('.d-nw'), old.salary, ns.salary, 500, euro, true);
  await wait(1300);
  await anim(ov, [{ opacity: 1 }, { opacity: 0 }], { duration: 320 });
  ov.remove();
}

// ---------- Danach: Auswahl und Shop ----------
let scr = null;
function newScr() {
  if (scr) scr.remove();
  scr = put(el('d-ov', ''));
  anim(scr, [{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
  return scr;
}
function choice(sc, shop, onNext) {
  const o = newScr();
  const items = shop.items();
  const left = items.filter((g) => !g.owned);
  const can = left.filter((g) => g.affordable).length;
  const L = sc.choice || {
    sub: `Tag ${sc.day} geschafft`,
    go: `WEITER ZU<br>TAG ${sc.day + 1}`,
    goSub: `Deine Freunde erwarten ${sc.nextGoal} Zockpunkte`,
  };
  put(el('d-ttl', 'WIE GEHT\'S WEITER?', { top: '30px', fontSize: '16px' }), o);
  put(el('d-sub2', `${L.sub} · Kontostand <b style="color:#ffcc33">${euro(shop.money())}</b>`, { top: '60px', fontSize: '21px' }), o);
  const a = put(el('', '<button class="d-choice"></button>', { left: '50px', top: '108px' }), o);
  const b = put(el('', '<button class="d-choice go"></button>', { left: '335px', top: '108px' }), o);
  a.firstChild.innerHTML = `${spr(MON, 5)}HOMEOFFICE<br>EINRICHTEN<span>${left.length ? `${can} von ${left.length} neuen Gadgets bezahlbar` : 'Alles schon gekauft'}</span>`;
  b.firstChild.innerHTML = `${spr(SUN, 5)}${L.go}<span>${L.goSub}</span>`;
  sfx('pling');
  popIn(a.firstChild, 300);
  wait(90).then(() => popIn(b.firstChild, 300));
  b.firstChild.focus({ preventScroll: true });
  a.firstChild.onclick = () => shopScreen(sc, shop, onNext);
  b.firstChild.onclick = () => {
    scr = null;
    close();
    onNext();
  };
}
function shopScreen(sc, shop, onNext) {
  const o = newScr();
  put(el('d-shead', `<b>HOMEOFFICE EINRICHTEN</b><span class="d-konto">${spr(COIN, 2)}<span class="d-kto">${euro(shop.money())}</span></span>`), o);
  const g = put(el('d-sgrid', shop.items().map((x) => `<div class="d-gcard${x.owned ? ' own' : ''}" data-g="${x.id}"><div class="d-gi">${spr(GADGET_ICON[x.id] || MON, 4)}</div><div><div class="d-gn"><span>${x.name}</span>${x.owned ? '<span class="d-badge" style="background:#1f8a3a;margin:0">VORHANDEN</span>' : `<button data-buy="${x.id}">${euro(x.price)}</button>`}</div><p>${x.text}</p></div></div>`).join('')), o);
  put(el('d-sfoot', 'Gadgets bleiben dir auch nach einer Kündigung.'), o);
  const back = put(el('d-btns', '<button class="d-sbtn">◀ Zurück</button>'), o).firstChild;
  const refresh = () => {
    const money = shop.money();
    const price = Object.fromEntries(shop.items().map((x) => [x.id, x.price]));
    g.querySelectorAll('[data-buy]').forEach((b) => (b.disabled = price[b.dataset.buy] > money));
  };
  refresh();
  [...g.children].forEach((c, i) => anim(c, [{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, delay: i * 60 }));
  g.addEventListener('click', (e) => {
    const b = e.target.closest('[data-buy]');
    if (!b || b.disabled) return;
    const id = b.dataset.buy;
    const before = shop.money();
    if (!shop.buy(id)) return;
    const bc = ctr(b);
    burst(bc.x, bc.y, 10, spr(COIN, 2), 110, 60);
    sfx('coin');
    wait(110).then(() => sfx('coin'));
    wait(260).then(() => sfx('pling'));
    count(o.querySelector('.d-kto'), before, shop.money(), 420, euro);
    const s = el('d-badge', 'GEKAUFT');
    s.style.background = '#1f8a3a';
    s.style.margin = '0';
    b.replaceWith(s);
    stampIn(s);
    g.querySelector(`[data-g="${id}"]`).classList.add('own');
    refresh();
  });
  back.onclick = () => choice(sc, shop, onNext);
}

// ---------- Jobende: Game Over und Arbeitszeugnis ----------
// r: Ergebnis von loseJob(); shop: { items(), money(), buy(id) }; onNext: neuer Job
export function playJobLost(r, shop, onNext) {
  ensureRoot();
  root.hidden = false;
  fit();
  runJobLost(r, shop, onNext);
}

const txt = (v, r) => (typeof v === 'function' ? v(r) : v);
const days = (n) => `${n} ${n === 1 ? 'TAG' : 'TAGE'}`;
const GRADE_COLOR = ['', '#1f8a3a', '#1f8a3a', '#a0780a', '#e08a1a', '#c0392b', '#c0392b'];

// Zeugniszeilen mit Noten, Gesamtnote als Schnitt
function report(r) {
  const info = GAME_OVER[r.reason];
  const avg = r.jobPoints / Math.max(1, r.day);
  const zg = ZOCK_GRADES.find(([min]) => avg >= min);
  const lines = info.lines.map(([area, text, grade]) => {
    if (grade === 'zock') return { area, text: `${r.jobPoints.toLocaleString('de-DE')} Punkte, Rang ${r.gaming.rank.name}. ${zg[2]}`, grade: zg[1] };
    return { area, text: txt(text, r), grade };
  });
  const gs = lines.filter((l) => l.grade != null).map((l) => l.grade);
  const mean = gs.reduce((a, b) => a + b, 0) / gs.length;
  const g = Math.min(6, Math.max(1, Math.round(mean)));
  const mod = mean - g > 0.15 ? '-' : g - mean > 0.15 ? '+' : '';
  return { info, lines, total: g + mod, totalGrade: g };
}

function gameOverSfx() {
  noise(0, 0.35, 0.2);
  tone(110, 0, 0.5, { vol: 0.16, slide: -50 });
  play([['G4', 2], ['F#4', 2], ['F4', 2], ['E4', 6]], { tempo: 0.13, at: 0.2, vol: 0.08 });
  play([['C3', 6], ['B2', 6]], { tempo: 0.13, at: 0.2, type: 'triangle', vol: 0.2 });
}

// Buchstaben nacheinander eintippen
async function typeIn(e, str, ms) {
  for (let i = 0; i < str.length; i++) {
    if (skipping) break;
    e.textContent = str.slice(0, i + 1);
    if (str[i] !== ' ') sfx('tick', i % 8);
    await wait(ms);
  }
  e.textContent = str;
}

async function runJobLost(r, shop, onNext) {
  const my = ++runId;
  rate = 1;
  skipping = false;
  taps = 0;
  running = true;
  live.clear();
  newBus();
  stage.style.translate = '';
  stage.innerHTML = '';
  scr = null;
  const alive = () => my === runId;
  const rep = report(r);
  const sc = {
    choice: {
      sub: `Job #${r.jobNumber} ist vorbei`,
      go: 'NEUEN JOB<br>SUCHEN',
      goSub: `Du fängst als ${r.startAs} an`,
    },
  };
  anim(dim, [{ opacity: 0 }, { opacity: 1 }], { duration: 450 });

  // 1. Zockziel verfehlt: GAME OVER
  if (rep.info.gameOver) {
    const ov = put(el('d-ov d-govr', ''));
    hintEl = put(el('d-hint', 'Tippen: schneller · zweimal: überspringen'), ov);
    const t = put(el('d-go', ''), ov);
    const letters = [...'GAME OVER'].map((c) => put(el('d-gol', c === ' ' ? '&nbsp;' : c), t));
    const l1 = put(el('d-go1', ''), ov);
    const l2 = put(el('d-go2', ''), ov);
    const [s1, s2] = rep.info.gameOver;
    for (const [i, l] of letters.entries()) {
      anim(l, [{ transform: 'translateY(-70px)', opacity: 0 }, { transform: 'translateY(6px)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 360, easing: 'cubic-bezier(.3,1.4,.5,1)' });
      if (l.textContent.trim()) sfx('step', i % 8);
      await wait(110);
    }
    if (!alive()) return;
    sfx('slam');
    gameOverSfx();
    await shake(7);
    await wait(250);
    await typeIn(l1, s1, 45);
    await wait(450);
    await typeIn(l2, s2, 26);
    if (!alive()) return;
    hintEl.remove();
    hintEl = null;
    running = false;
    skipping = false;
    rate = 1;
    const bt = put(el('d-gobt', '<button class="d-pbtn">Weiter ▶</button>'), ov);
    anim(bt, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
    bt.firstChild.focus({ preventScroll: true });
    await new Promise((res) => (bt.firstChild.onclick = res));
    if (!alive()) return;
    await anim(ov, [{ opacity: 1 }, { opacity: 0 }], { duration: 250 });
    ov.remove();
    taps = 0;
    running = true;
  }

  // 2. Arbeitszeugnis
  hintEl = put(el('d-hint', 'Tippen: schneller · zweimal: überspringen'));
  const paper = put(el('d-paper', `<small>PIXEL-GMBH · ${days(r.day)} BEI UNS</small><h3>ARBEITSZEUGNIS</h3><div class="d-glines"></div>
    <div class="d-pfoot"><div>${rep.info.sign[0]}<br><span>${rep.info.sign[1]}</span></div><div class="d-ptot">GESAMTNOTE<br><b></b></div></div>`));
  sfx('pling');
  await anim(paper, [{ transform: 'translateY(380px) rotate(4deg)' }, { transform: 'translateY(-6px) rotate(-1.5deg)', offset: 0.8 }, { transform: 'rotate(-1deg)' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.3,1)' });
  const gl = paper.querySelector('.d-glines');
  for (const [i, l] of rep.lines.entries()) {
    const row = put(el('d-gline', `<div><b>${l.area}:</b> ${l.text}</div><div class="d-gr" style="color:${l.grade ? GRADE_COLOR[l.grade] : '#6b5a7e'}">${l.grade ?? '–'}</div>`), gl);
    anim(row, [{ opacity: 0, transform: 'translateX(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 220 });
    await wait(260);
    sfx('stamp');
    stampIn(row.lastChild);
    await wait(380);
    if (!alive()) return;
  }
  const tot = paper.querySelector('.d-ptot b');
  tot.textContent = rep.total;
  tot.style.color = GRADE_COLOR[rep.totalGrade];
  sfx('combo', 0);
  await popIn(tot, 320);
  await wait(250);
  const st = put(el('d-stmp', rep.info.stamp, { color: rep.info.color, borderColor: rep.info.color }), paper);
  sfx('stamp');
  sfx('clack');
  anim(st, [{ transform: 'scale(3) rotate(-4deg)', opacity: 0 }, { transform: 'scale(.95) rotate(-7deg)', opacity: 1, offset: 0.75 }, { transform: 'rotate(-7deg)', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.5,0,.6,1)' });
  await shake(5);
  if (!alive()) return;

  // 3. Rechte Spalte: Konto, Karriere, Gruppenchat
  const rc = put(el('d-zrc', ''));
  const kept = r.gadgets.length;
  const k = put(el('d-panel d-blk', `<div class="d-lbl"><span>KONTO</span></div><div class="d-nm">${spr(COIN, 2)}${euro(r.money)}</div><div class="d-tx m">${kept ? `Gadgets bleiben dir: ${kept}` : 'Noch keine Gadgets'}</div>`), rc);
  sfx('coin');
  await slideIn(k);
  const ca = put(el('d-panel d-blk', `<div class="d-lbl"><span>KARRIERE</span></div><div class="d-nm" style="font-size:10px">${r.reached.toUpperCase()}</div><div class="d-tx m">Neustart als ${r.startAs}</div>`), rc);
  sfx('combo', 2);
  await slideIn(ca);
  const cm = r.gaming.comment || '';
  if (cm) {
    const [who, ...msg] = cm.split(': ');
    const ch = put(el('d-chat', `<div class="d-av" style="background:${FRIEND_COLOR[who] || '#555'}">${who[0]}</div><div class="d-bub"><b>${who} · Gruppenchat</b>${msg.join(': ')}</div>`), rc);
    sfx('chat');
    await popIn(ch.lastChild, 300);
  }
  if (!alive()) return;

  // 4. Fertig: Auswahl Shop oder neuer Job
  hintEl.remove();
  hintEl = null;
  const bt = put(el('d-btns', '<button class="d-pbtn">Fertig</button>'));
  anim(bt, [{ transform: 'translateY(30px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 260 });
  running = false;
  skipping = false;
  rate = 1;
  bt.firstChild.focus({ preventScroll: true });
  bt.firstChild.onclick = () => choice(sc, shop, onNext);
}
