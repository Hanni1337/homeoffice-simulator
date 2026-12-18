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

// Anrufzeiten für einen Tag, mit Mindestabstand
export function makeKevinSchedule(rng) {
  const count = randRange(rng, K.calls);
  for (let attempt = 0; attempt < 500; attempt++) {
    const times = Array.from({ length: count }, () =>
      Math.round(K.earliest + rng() * (K.latest - K.earliest)),
    ).sort((a, b) => a - b);
    if (times.every((t, i) => i === 0 || t - times[i - 1] >= K.minGap)) return times;
  }
  // Rückfall: gleichmäßig verteilt
  const step = (K.latest - K.earliest) / count;
  return Array.from({ length: count }, (_, i) => Math.round(K.earliest + step * (i + 0.5)));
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
