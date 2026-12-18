// Sounds im Chiptune-Stil, direkt im Browser erzeugt (Web Audio), keine Audiodateien.
// Browser erlauben Ton erst nach einer Berührung oder einem Klick: unlock() beim ersten Knopf.

const MUTE_KEY = 'homeoffice-simulator.muted';

let ctx = null;
let master = null;
let muted = loadMuted();

function loadMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function isMuted() {
  return muted;
}

export function setMuted(v) {
  muted = v;
  try {
    localStorage.setItem(MUTE_KEY, v ? '1' : '0');
  } catch {
    // egal
  }
  if (master) master.gain.value = muted ? 0 : 0.5;
}

// Beim ersten Klick aufrufen
export function unlock() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  } catch {
    return false;
  }
}

const ready = () => ctx && master && !muted && ctx.state === 'running';

// Für die Tagesbilanz (dayend.js): Audio-Ausgang, solange Ton an ist
export function audioOut() {
  return ready() ? { ctx, master } : null;
}

// Ein Ton mit kurzer Hüllkurve
function tone(freq, at, dur, { type = 'square', vol = 0.12, slide = 0 } = {}) {
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.linearRampToValueAtTime(freq + slide, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.setValueAtTime(vol, t + Math.max(0.01, dur - 0.04));
  g.gain.linearRampToValueAtTime(0, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

// Noten als Namen, z. B. 'C5'
const NOTES = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
function hz(note) {
  const m = /^([A-G])(#?)(\d)$/.exec(note);
  const semis = NOTES[m[1]] + (m[2] ? 1 : 0) + (Number(m[3]) - 4) * 12;
  return 440 * 2 ** (semis / 12);
}

// Melodie aus [Note, Länge in Achteln]; '-' ist Pause
function play(seq, { tempo = 0.11, type = 'square', vol = 0.1, at = 0 } = {}) {
  let t = at;
  for (const [n, len] of seq) {
    if (n !== '-') tone(hz(n), t, len * tempo * 0.92, { type, vol });
    t += len * tempo;
  }
  return t;
}

// ---- Startmelodie: kurzer, fröhlicher 90er-Jingle ----
export function startMelody() {
  if (!ready()) return;
  const lead = [
    ['C5', 1], ['E5', 1], ['G5', 1], ['C6', 2], ['G5', 1], ['A5', 1], ['B5', 1],
    ['C6', 1], ['D6', 1], ['E6', 3], ['-', 1], ['D6', 1], ['C6', 1], ['G5', 2], ['C6', 4],
  ];
  const bass = [
    ['C3', 4], ['G3', 4], ['A3', 4], ['E3', 4], ['F3', 2], ['G3', 2], ['C3', 4],
  ];
  play(lead, { type: 'square', vol: 0.09 });
  play(bass, { type: 'triangle', vol: 0.18 });
  // kleiner Trommelwirbel aus Rauschen am Ende
  noise(1.9, 0.08, 0.15);
  noise(2.12, 0.08, 0.15);
}

// ---- Kevins Klingelton: Triller wie ein altes Handy ----
export function ringtone() {
  if (!ready()) return;
  for (let i = 0; i < 6; i++) {
    tone(1320, i * 0.1, 0.05, { vol: 0.07 });
    tone(1760, i * 0.1 + 0.05, 0.05, { vol: 0.07 });
  }
  for (let i = 0; i < 6; i++) {
    tone(1320, 0.8 + i * 0.1, 0.05, { vol: 0.07 });
    tone(1760, 0.8 + i * 0.1 + 0.05, 0.05, { vol: 0.07 });
  }
}

// ---- Spülmaschine fertig: zweimal drei kurze, hohe Piepser (wie echte Geräte) ----
export function dishBeep() {
  if (!ready()) return;
  for (let g = 0; g < 2; g++) {
    for (let i = 0; i < 3; i++) tone(2637, g * 0.9 + i * 0.16, 0.08, { type: 'square', vol: 0.045 });
  }
}

// ---- Waschmaschine fertig: drei lange, tiefere Piepser ----
export function washBeep() {
  if (!ready()) return;
  for (let i = 0; i < 3; i++) tone(1760, i * 0.55, 0.32, { type: 'square', vol: 0.045 });
}

// ---- Erfolg: Ausräumen geschafft ----
export function successJingle() {
  if (!ready()) return;
  play([['C6', 1], ['E6', 1], ['G6', 1], ['C7', 3]], { tempo: 0.07, type: 'square', vol: 0.07 });
  play([['C5', 3], ['G5', 3]], { tempo: 0.07, type: 'triangle', vol: 0.12 });
}

// ---- Spülmaschine nicht ausgeräumt: die Frau meckert (zwei tiefe, abfallende Töne) ----
export function scold() {
  if (!ready()) return;
  tone(330, 0, 0.18, { type: 'square', vol: 0.07, slide: -60 });
  tone(262, 0.22, 0.32, { type: 'square', vol: 0.07, slide: -80 });
}

// ---- Türklingel: klassisches Ding-Dong ----
export function doorbell() {
  if (!ready()) return;
  tone(hz('E5'), 0, 0.5, { type: 'triangle', vol: 0.22 });
  tone(hz('C5'), 0.45, 0.8, { type: 'triangle', vol: 0.22 });
  tone(hz('E6'), 0, 0.12, { type: 'sine', vol: 0.05 });
  tone(hz('C6'), 0.45, 0.12, { type: 'sine', vol: 0.05 });
}

// ---- WLAN weg: abstürzender Fehlerton ----
export function wifiDown() {
  if (!ready()) return;
  tone(880, 0, 0.12, { type: 'square', vol: 0.06 });
  tone(660, 0.14, 0.12, { type: 'square', vol: 0.06 });
  tone(440, 0.28, 0.45, { type: 'square', vol: 0.06, slide: -260 });
}

// ---- Feierabend-Szene: sanfte, verliebte Melodie ----
export function loveMelody() {
  if (!ready()) return;
  const lead = [
    ['E5', 2], ['G5', 2], ['C6', 4], ['B5', 2], ['A5', 2], ['G5', 4],
    ['F5', 2], ['A5', 2], ['G5', 2], ['E5', 2], ['D5', 6], ['-', 2],
    ['E5', 2], ['G5', 2], ['C6', 4], ['D6', 2], ['E6', 2], ['C6', 8],
  ];
  const bass = [['C3', 8], ['F3', 8], ['D3', 8], ['G3', 8], ['C3', 8], ['G3', 4], ['C3', 8]];
  play(lead, { tempo: 0.13, type: 'triangle', vol: 0.16 });
  play(bass, { tempo: 0.13, type: 'sine', vol: 0.18 });
}

// ---- Schritt: kurzes, dumpfes Klopfen aus gefiltertem Rauschen ----
let stepFlip = false;
export function step() {
  if (!ready()) return;
  stepFlip = !stepFlip;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * 0.05);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  const src = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  src.buffer = buf;
  f.type = 'lowpass';
  f.frequency.value = stepFlip ? 700 : 550; // linker und rechter Fuß klingen leicht anders
  g.gain.value = 0.35;
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

function noise(at, dur, vol) {
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  const g = ctx.createGain();
  src.buffer = buf;
  g.gain.value = vol;
  src.connect(g).connect(master);
  src.start(ctx.currentTime + at);
}

// ---- Regie: schaut jedes Bild auf den Spielzustand und spielt passende Töne ----

const fresh = () => ({
  dish: 0, wash: 0, ring: false, ringAt: 0, dishAt: 0, washAt: 0, choresDone: 0, stepAt: 0, scolds: 0, goal: false,
  bell: false, bellAt: 0, outages: 0, fixes: 0, parcelMissed: 0,
});
const last = fresh();

export function resetSoundState() {
  Object.assign(last, fresh());
}

export function updateSound(s, nowMs) {
  const running = s.phase === 'playing' && !s.paused;
  if (!running) return;
  const p = s.player;

  // Kevin klingelt: sofort, dann alle 2,5 Sekunden, solange niemand reagiert
  const ringing = !!(s.kevin.ring && !s.kevin.ring.accepted);
  if (ringing && (!last.ring || nowMs - last.ringAt > 2500)) {
    ringtone();
    last.ringAt = nowMs;
  }
  last.ring = ringing;

  // Spülmaschine fertig: piept beim Erscheinen, dann alle 8 Sekunden
  const dishOpen = s.tasks.dish.open;
  const dishBusy = p.activity === 'chore' && (p.chore === 'dish' || p.chore === 'load');
  if (dishOpen > last.dish || (dishOpen > 0 && !dishBusy && nowMs - last.dishAt > 8000)) {
    dishBeep();
    last.dishAt = nowMs;
  }
  last.dish = dishOpen;

  // Waschmaschine fertig: piept beim Erscheinen, dann alle 6 Sekunden
  const washOpen = s.tasks.wash.open;
  const washBusy = p.activity === 'chore' && p.chore === 'wash';
  if (washOpen > last.wash || (washOpen > 0 && !washBusy && nowMs - last.washAt > 6000)) {
    washBeep();
    last.washAt = nowMs;
  }
  last.wash = washOpen;

  // Frau meckert über das Geschirr oder das verpasste Paket
  if (s.stats.dishScolds > last.scolds || s.parcel.missed > last.parcelMissed) scold();
  last.scolds = s.stats.dishScolds;
  last.parcelMissed = s.parcel.missed;

  // Paketbote klingelt: sofort, dann alle 3 Sekunden, bis du losgehst
  const bell = !!s.parcel.ring && !(p.pending === 'door' || p.fix === 'door');
  if (bell && (!last.bell || nowMs - last.bellAt > 3000)) {
    doorbell();
    last.bellAt = nowMs;
  }
  last.bell = bell;

  // WLAN fällt aus
  if (s.wifi.outages > last.outages) wifiDown();
  last.outages = s.wifi.outages;

  // Router neu gestartet oder Paket angenommen
  if (s.stats.fixes > last.fixes) successJingle();
  last.fixes = s.stats.fixes;

  // Tagesziel der Freunde geschafft
  if (s.goalReached && !last.goal) successJingle();
  last.goal = s.goalReached;

  // Ausräumen geschafft
  if (s.stats.choresDone > last.choresDone) successJingle();
  last.choresDone = s.stats.choresDone;

  // Schritte beim Laufen
  if (p.pose === 'walk' && nowMs - last.stepAt > 190) {
    step();
    last.stepAt = nowMs;
  }
}
