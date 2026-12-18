// Spielzustand und Fortschreiben der Spielzeit
import { CONFIG, TITLES, careerStep, friendGoal } from './config.js';
import { SPOTS } from './world.js';
import { updateMovement, updateActivity, updateTasks, updateTeams, firstTaskTime, addFloater } from './activities.js';
import { updateKevin, makeKevinSchedule, makeWifiState, updateWifi, makeParcelState, updateParcel } from './events.js';

// carry: was aus dem laufenden Job in den Tag übernommen wird
export function createState(rng = Math.random, carry = {}) {
  return {
    rng,
    phase: 'intro', // intro | playing | dayEnd | gameOver
    paused: true,
    speed: CONFIG.defaultSpeed,
    minute: 0, // Spielminuten seit Tagesbeginn
    day: carry.day ?? 1,
    level: carry.level ?? 0, // Karrierestufe, Index in CAREER
    gadgets: { ...(carry.gadgets || {}) },
    boost: !!carry.boost, // Motivationsschub nach perfektem Feierabend gestern
    afternoonShown: false,
    cutscene: null, // { t } während der Feierabend-Szene

    suspicion: carry.suspicion ?? CONFIG.start.suspicion,
    harmony: carry.harmony ?? CONFIG.start.harmony,
    points: CONFIG.start.points,
    goal: friendGoal(carry.day ?? 1), // Tagesziel der Freunde an Zockpunkten
    goalReached: false,
    goalWarned: false,
    teams: { away: 0, yellow: false },
    trend: { suspicion: 0, harmony: 0 }, // Änderung pro Spielminute, geglättet

    player: {
      x: SPOTS.desk.x,
      targetX: SPOTS.desk.x,
      facing: 1,
      targetFacing: 1,
      pose: 'sit', // sit | stand | walk
      activity: 'work', // work | game | chore | call | fix | walk | idle
      deskMode: 'work', // was am Laptop läuft
      pending: null, // Ziel-Aktion beim Ankommen
      chore: null,
      fix: null, // 'router' | 'door' während einer Störung
      walkDist: 0,
    },

    tasks: {
      // pile: Ladungen dreckiges Geschirr in der Spüle, dirty: noch nicht gespülte Ladungen,
      // runEnd: Spielminute, zu der die Maschine fertig ist (null = läuft nicht)
      dish: { open: 0, progress: 0, deadline: null, repair: false, pile: 0, dirty: 0, runEnd: null, loadProgress: 0 },
      wash: { open: 0, progress: 0, deadline: null, stinky: false },
    },
    nextTaskAt: firstTaskTime(rng),

    kevin: {
      schedule: makeKevinSchedule(rng),
      ring: null, // { start, end, accepted }
      call: null, // { total, remaining, line, lineTimer }
      answered: 0,
      declined: 0,
      missed: 0,
      hungUp: 0,
    },
    wifi: makeWifiState(rng), // { schedule, down, progress, outages }
    parcel: makeParcelState(rng), // { schedule, ring: { start, end }, progress, missed, received }

    stats: { work: 0, game: 0, chore: 0, call: 0, idle: 0, choresDone: 0, dishScolds: 0, fixes: 0 },
    floaters: [],
    anim: 0, // Echtzeit-Sekunden für Animationen, steht bei Pause
    endReason: null,
  };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Spielzeit um dt Spielminuten fortschreiben
export function advance(s, dt) {
  if (s.phase !== 'playing' || s.paused) return;
  while (dt > 0 && s.phase === 'playing') {
    const step = Math.min(dt, 0.25);
    stepOnce(s, step);
    dt -= step;
  }
}

function stepOnce(s, dt) {
  const before = { suspicion: s.suspicion, harmony: s.harmony };
  s.minute += dt;

  updateMovement(s, dt);
  updateActivity(s, dt);
  updateTasks(s, dt);
  updateTeams(s, dt);
  updateKevin(s, dt);
  updateWifi(s);
  updateParcel(s);
  updateFriends(s);

  // je höher auf der Karriereleiter, desto stärker wirkt jeder Verdachts-Zuwachs
  const gain = s.suspicion - before.suspicion;
  if (gain > 0) s.suspicion = before.suspicion + gain * careerStep(s.level).suspicionFactor;

  s.suspicion = clamp(s.suspicion, 0, 100);
  s.harmony = clamp(s.harmony, 0, 100);

  for (const key of ['suspicion', 'harmony']) {
    const rate = (s[key] - before[key]) / dt;
    // kleine Sprünge (Strafen, Boni) nicht als Trend werten
    if (Math.abs(rate * dt) < 2) s.trend[key] += (rate - s.trend[key]) * Math.min(1, dt / 2);
  }

  if (s.suspicion >= 100) return endGame(s, 'boss');
  if (s.harmony <= 0) return endGame(s, 'home');
  if (s.minute >= CONFIG.day.length) {
    s.minute = CONFIG.day.length;
    // Tagesziel verfehlt: vor den Freunden blamiert, du kündigst selbst
    if (!goalMet(s)) return endGame(s, 'friends');
    s.phase = 'dayEnd';
    s.paused = true;
  }
}

const goalMet = (s) => Math.floor(s.points) >= s.goal;

// Zockpunkte, die heute noch fehlen
export function pointsMissing(s) {
  return Math.max(0, s.goal - Math.floor(s.points));
}

// Wird es knapp? Mehr als warnShare der restlichen Zeit müsste gezockt werden.
export function friendsBehind(s) {
  if (goalMet(s)) return false;
  const left = Math.max(0, CONFIG.day.length - s.minute);
  return pointsMissing(s) > left * CONFIG.rates.game.points * CONFIG.friends.warnShare;
}

function updateFriends(s) {
  if (!s.goalReached && goalMet(s)) {
    s.goalReached = true;
    addFloater(s, 'TAGESZIEL GESCHAFFT!', 160, 140, '#54fc54');
  } else if (!s.goalWarned && friendsBehind(s)) {
    s.goalWarned = true;
    addFloater(s, 'TOBI: WO BLEIBST DU?', 160, 140, '#54fc54');
  }
}

function endGame(s, reason) {
  s.phase = 'gameOver';
  s.endReason = reason;
  s.paused = true;
}

export function dayResult(s) {
  const r = {
    points: Math.floor(s.points),
    suspicion: Math.round(s.suspicion),
    harmony: Math.round(s.harmony),
    goal: s.goal,
  };
  r.goalMet = r.points >= r.goal;
  r.loveNight = r.harmony >= CONFIG.love.harmony;
  const t = TITLES.find((x) => x.when(r));
  return { ...r, title: t.title, text: t.text };
}

export function clockText(minute) {
  const total = CONFIG.day.startHour * 60 + Math.floor(minute);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
