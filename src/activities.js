// Tätigkeiten, Laufen und Haushaltsaufgaben
import { CONFIG, GADGETS, randRange } from './config.js';
import { SPOTS, OBJECTS } from './world.js';

export function addFloater(s, text, x, y, color = '#fcfcfc') {
  s.floaters.push({ text, x, y, color, age: 0 });
}

// ---- Laufen ----

export function goTo(s, spot, action) {
  const p = s.player;
  const target = SPOTS[spot];
  p.pending = action;
  p.targetX = target.x;
  p.targetFacing = target.facing;
  if (Math.abs(p.x - target.x) < 0.5) {
    arrive(s);
    return;
  }
  p.pose = 'walk';
  p.activity = 'walk';
  p.chore = null;
  p.facing = target.x > p.x ? 1 : -1;
}

export function updateMovement(s, dt) {
  const p = s.player;
  if (p.pose !== 'walk') return;
  const step = CONFIG.walkPxPerMin * dt;
  const dist = p.targetX - p.x;
  if (Math.abs(dist) <= step) {
    p.walkDist += Math.abs(dist);
    p.x = p.targetX;
    arrive(s);
  } else {
    p.x += Math.sign(dist) * step;
    p.walkDist += step;
  }
}

function arrive(s) {
  const p = s.player;
  const action = p.pending;
  p.pending = null;
  p.facing = p.targetFacing ?? p.facing;

  if (action === 'desk' || action === 'phone') {
    p.pose = 'sit';
    p.chore = null;
    if (!s.kevin.call) p.activity = p.deskMode;
    // ein angenommener Anruf startet in events.js, sobald die Figur sitzt
    return;
  }

  // Haushalt
  p.pose = 'stand';
  if (s.tasks[action] && s.tasks[action].open > 0) {
    p.activity = 'chore';
    p.chore = action;
  } else {
    p.activity = 'idle';
    p.chore = null;
  }
}

// ---- Klicks auf Objekte ----

export function clickDesk(s) {
  const p = s.player;
  if (p.pose === 'sit') {
    toggleDeskMode(s);
    return;
  }
  if (p.pose === 'walk' && p.pending === 'desk') return;
  goTo(s, 'desk', 'desk');
}

// Während eines Telefonats nur mit Mhm-Bot
export function canToggleDesk(s) {
  return s.player.pose === 'sit' && (!s.kevin.call || !!s.gadgets.mhm);
}

export function toggleDeskMode(s) {
  const p = s.player;
  if (!canToggleDesk(s)) return false;
  p.deskMode = p.deskMode === 'work' ? 'game' : 'work';
  if (!s.kevin.call) p.activity = p.deskMode;
  return true;
}

// Dauer einer Haushaltsaufgabe, mit Saugroboter kürzer
export function choreDuration(s, kind) {
  const d = CONFIG.chores[kind].duration;
  return s.gadgets.robot ? d * GADGETS.robot.choreFactor : d;
}

export function clickChore(s, kind) {
  const p = s.player;
  const r = OBJECTS[kind];
  if (s.tasks[kind].open === 0) {
    addFloater(s, 'NICHTS ZU TUN', r.x + r.w / 2, r.y - 2, '#fcfcfc');
    return;
  }
  if (p.chore === kind || (p.pose === 'walk' && p.pending === kind)) return;
  goTo(s, kind, kind);
}

// ---- Tätigkeiten pro Spielminute ----

export function updateActivity(s, dt) {
  const p = s.player;
  const r = CONFIG.rates;
  switch (p.activity) {
    case 'work':
      s.suspicion += r.work.suspicion * dt;
      s.stats.work += dt;
      break;
    case 'game':
      s.suspicion += (s.gadgets.monitor ? GADGETS.monitor.gameSuspicion : r.game.suspicion) * dt;
      s.points += r.game.points * dt;
      s.stats.game += dt;
      break;
    case 'call':
      s.suspicion += r.call.suspicion * dt;
      s.stats.call += dt;
      // mit Mhm-Bot nebenher zocken
      if (s.gadgets.mhm && p.deskMode === 'game') {
        s.points += r.game.points * GADGETS.mhm.callPointsFactor * dt;
      }
      break;
    case 'chore': {
      s.suspicion += r.chore.suspicion * dt;
      s.stats.chore += dt;
      const task = s.tasks[p.chore];
      const cfg = CONFIG.chores[p.chore];
      task.progress += dt;
      if (task.progress >= choreDuration(s, p.chore)) {
        task.open -= 1;
        task.progress = 0;
        s.harmony += cfg.harmony;
        s.stats.choresDone += 1;
        addFloater(s, `+${cfg.harmony} ♥`, p.x + 7, 122, '#fc6c8c');
        if (p.chore === 'wash') {
          task.deadline = null;
          task.stinky = false;
        }
        if (task.open <= 0) {
          p.activity = 'idle';
          p.chore = null;
        }
      }
      break;
    }
    default: // idle, walk
      s.suspicion += r.idle.suspicion * dt;
      s.stats.idle += dt;
  }
}

// ---- Teams-Status ----

export function jigglerActive(s) {
  return !!s.gadgets.jiggler && s.player.pose !== 'sit';
}

export function updateTeams(s, dt) {
  const t = s.teams;
  if (s.player.pose === 'sit') {
    t.away = 0;
    t.yellow = false;
    return;
  }
  t.away += dt;
  if (s.gadgets.jiggler) {
    t.yellow = false; // die Maus wackelt, Teams bleibt grün
    return;
  }
  if (!t.yellow && t.away >= CONFIG.teams.awayAfter) {
    t.yellow = true;
    addFloater(s, 'TEAMS: GELB', 268, 126, '#fce454');
  }
  if (t.yellow) s.suspicion += CONFIG.teams.yellowSuspicion * dt;
}

// ---- Haushaltsaufgaben ----

export function firstTaskTime(rng) {
  return randRange(rng, CONFIG.tasks.firstAt);
}

export function openTaskCount(s) {
  return s.tasks.dish.open + s.tasks.wash.open;
}

export function updateTasks(s, dt) {
  s.harmony -= CONFIG.tasks.harmonyDecay * openTaskCount(s) * dt;
  updateStink(s, dt);
  if (s.minute >= s.nextTaskAt) {
    spawnTask(s);
    s.nextTaskAt += randRange(s.rng, CONFIG.tasks.interval);
  }
}

export function spawnTask(s) {
  if (openTaskCount(s) >= CONFIG.tasks.maxOpen) return false;
  const kinds = Object.keys(CONFIG.chores).filter(
    (k) => s.tasks[k].open < CONFIG.chores[k].maxOpen,
  );
  if (kinds.length === 0) return false;
  const kind = kinds[Math.floor(s.rng() * kinds.length)];
  s.tasks[kind].open += 1;
  if (kind === 'wash') {
    s.tasks.wash.deadline = s.minute + CONFIG.chores.wash.stinkAfter;
    s.tasks.wash.stinky = false;
  }
  return kind;
}

// Fertige Wäsche fängt an zu stinken, wenn sie zu lange in der Maschine liegt.
// Während du ausräumst, steht die Frist still.
function updateStink(s, dt) {
  const w = s.tasks.wash;
  if (w.open === 0 || w.stinky || w.deadline == null) return;
  const p = s.player;
  if (p.activity === 'chore' && p.chore === 'wash') {
    w.deadline += dt;
    return;
  }
  if (s.minute >= w.deadline) {
    w.stinky = true;
    const pen = CONFIG.chores.wash.stinkPenalty;
    s.harmony -= pen;
    addFloater(s, `STINKT! -${pen} ♥`, 113, 128, '#7cdc5c');
  }
}
