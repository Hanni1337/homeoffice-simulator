// Störung: Kevin ruft an
import { CONFIG, randRange } from './config.js';
import { addFloater, goTo } from './activities.js';

const K = CONFIG.kevin;

export const KEVIN_LINES = [
  'BLA BLA BLA …',
  'ALSO, PASS AUF:',
  'DAS EXCEL …',
  'UND DANN MEINTE',
  'DER CHEF SO …',
  'WEISST DU WAS?',
  'JA GENAU!',
  'KURZE FRAGE NOCH',
  'WO WAR ICH?',
  'NA JEDENFALLS …',
];

// Zeitpunkte für eine Störung an einem Tag, mit Mindestabstand
export function makeSchedule(rng, count, { earliest, latest, minGap }) {
  if (count <= 0) return [];
  for (let attempt = 0; attempt < 500; attempt++) {
    const times = Array.from({ length: count }, () =>
      Math.round(earliest + rng() * (latest - earliest)),
    ).sort((a, b) => a - b);
    if (times.every((t, i) => i === 0 || t - times[i - 1] >= minGap)) return times;
  }
  // Rückfall: gleichmäßig verteilt
  const step = (latest - earliest) / count;
  return Array.from({ length: count }, (_, i) => Math.round(earliest + step * (i + 0.5)));
}

// Kommt die Störung an diesem Tag im Job schon vor?
export const eventActive = (cfg, day) => day >= (cfg.fromDay ?? 1);

// Zeitplan für einen Tag: leer, solange die Störung noch nicht dran ist
function scheduleFor(rng, cfg, count, day) {
  return eventActive(cfg, day) ? makeSchedule(rng, randRange(rng, count), cfg) : [];
}

// ---- Kevin ruft an ----

export function makeKevinState(rng, day) {
  return {
    schedule: scheduleFor(rng, K, K.calls, day),
    ring: null, // { start, end, accepted }
    call: null, // { total, remaining, line, lineTimer }
    answered: 0,
    declined: 0,
    missed: 0,
    hungUp: 0,
  };
}

// ---- WLAN fällt aus ----

const WF = CONFIG.wifi;

export function makeWifiState(rng, day) {
  return { schedule: scheduleFor(rng, WF, WF.count, day), down: false, progress: 0, outages: 0 };
}

export function updateWifi(s) {
  const w = s.wifi;
  if (!w.down && w.schedule.length > 0 && s.minute >= w.schedule[0]) {
    w.schedule.shift();
    w.down = true;
    w.progress = 0;
    w.outages += 1;
    addFloater(s, 'WLAN WEG!', 160, 124, '#fc5454');
  }
}

// ---- Paketbote klingelt ----

const PC = CONFIG.parcel;

export function makeParcelState(rng, day) {
  return { schedule: scheduleFor(rng, PC, PC.count, day), ring: null, progress: 0, missed: 0, received: 0 };
}

// Ist die Figur auf dem Weg zur Tür oder schon dort? Dann wartet der Bote.
export const headingToDoor = (s) =>
  (s.player.pose === 'walk' && s.player.pending === 'door') ||
  (s.player.activity === 'fix' && s.player.fix === 'door');

export function updateParcel(s) {
  const pc = s.parcel;
  if (pc.ring) {
    if (!headingToDoor(s) && s.minute >= pc.ring.end) {
      pc.ring = null;
      pc.progress = 0;
      pc.missed += 1;
      s.harmony -= PC.missPenalty;
      addFloater(s, `PAKET VERPASST! -${PC.missPenalty} ♥`, 60, 124, '#fc6c8c');
    }
    return;
  }
  if (pc.schedule.length > 0 && s.minute >= pc.schedule[0]) {
    pc.schedule.shift();
    pc.ring = { start: s.minute, end: s.minute + PC.waitTime };
    pc.progress = 0;
  }
}

export function updateKevin(s, dt) {
  const k = s.kevin;
  const p = s.player;

  if (k.call) {
    k.call.remaining -= dt;
    k.call.lineTimer += dt;
    if (k.call.lineTimer >= K.lineEvery) {
      k.call.lineTimer = 0;
      k.call.line = (k.call.line + 1 + Math.floor(s.rng() * 3)) % KEVIN_LINES.length;
    }
    if (k.call.remaining <= 0) {
      endCall(s);
      addFloater(s, 'TSCHÜSS!', p.x + 9, 118, '#fcfcfc');
    }
    return;
  }

  if (k.ring) {
    // angenommen: das Gespräch beginnt, sobald die Figur am Schreibtisch sitzt
    if (k.ring.accepted && p.pose === 'sit') {
      startCall(s);
      return;
    }
    if (s.minute >= k.ring.end) {
      // verpasst
      k.ring = null;
      k.missed += 1;
      s.suspicion += K.declinePenalty;
      addFloater(s, `VERPASST! +${K.declinePenalty}`, 284, 130, '#fc5454');
      if (p.pending === 'phone') p.pending = 'desk';
    }
    return;
  }

  if (k.schedule.length > 0 && s.minute >= k.schedule[0]) {
    k.schedule.shift();
    k.ring = { start: s.minute, end: s.minute + K.ringTime, accepted: false };
  }
}

// Annehmen geht von überall: sitzt die Figur nicht, läuft sie zum Schreibtisch
export function answerCall(s) {
  const k = s.kevin;
  if (!k.ring || k.ring.accepted) return;
  k.answered += 1;
  if (s.player.pose === 'sit') {
    startCall(s);
    return;
  }
  k.ring.accepted = true;
  k.ring.end = s.minute + K.ringTime; // Kevin wartet, aber nicht ewig
  goTo(s, 'desk', 'phone');
  addFloater(s, 'BIN GLEICH DA!', s.player.x + 7, 118, '#fcfcfc');
}

function startCall(s) {
  const k = s.kevin;
  const talk = randRange(s.rng, K.talk);
  k.call = { total: talk, remaining: talk, line: 0, lineTimer: 0 };
  k.ring = null;
  s.player.pose = 'sit';
  s.player.activity = 'call';
}

export function declineCall(s) {
  const k = s.kevin;
  if (!k.ring || k.ring.accepted) return;
  k.ring = null;
  k.declined += 1;
  s.suspicion += K.declinePenalty;
  addFloater(s, `+${K.declinePenalty} VERDACHT`, 276, 112, '#fc5454');
}

export function hangUp(s) {
  const k = s.kevin;
  if (!k.call) return;
  const penalty = Math.round(k.call.remaining * K.hangupPenaltyPerMin * 10) / 10;
  s.suspicion += penalty;
  k.hungUp += 1;
  endCall(s);
  const txt = String(penalty).replace('.', ',');
  addFloater(s, `+${txt} VERDACHT`, s.player.x + 9, 118, '#fc5454');
}

function endCall(s) {
  s.kevin.call = null;
  s.player.activity = s.player.deskMode;
}

// ---- Liste aller Störungen ----
// Neue Störung: Werte in config.js (mit fromDay), hier eine Zeile ergänzen.
// key = Name im Spielzustand (s.kevin, s.wifi, …). Der Zustand existiert immer,
// auch vor fromDay, nur mit leerem Zeitplan. So muss sonst niemand prüfen, ob die Störung aktiv ist.
export const EVENTS = [
  { key: 'kevin', create: makeKevinState, update: updateKevin },
  { key: 'wifi', create: makeWifiState, update: updateWifi },
  { key: 'parcel', create: makeParcelState, update: updateParcel },
];

export function createEvents(rng, day) {
  return Object.fromEntries(EVENTS.map((e) => [e.key, e.create(rng, day)]));
}

export function updateEvents(s, dt) {
  for (const e of EVENTS) e.update(s, dt);
}
