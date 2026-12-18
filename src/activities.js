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
  p.fix = null;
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

  p.pose = 'stand';

  // Störungen: Router neu starten, Paket an der Tür annehmen
  if (action === 'router' || action === 'door') {
    const todo = action === 'router' ? s.wifi.down : !!s.parcel.ring;
    p.chore = null;
    p.fix = todo ? action : null;
    p.activity = todo ? 'fix' : 'idle';
    return;
  }

  // Haushalt
  const kind = action === 'dish' ? dishChore(s) : s.tasks[action] && s.tasks[action].open > 0 ? action : null;
  if (kind) {
    p.activity = 'chore';
    p.chore = kind;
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

// Dauer einer Haushaltsaufgabe, mit Saugroboter kürzer.
// 'load' ist das Einräumen von dreckigem Geschirr in die Spülmaschine.
export function choreDuration(s, kind) {
  const d = kind === 'load' ? CONFIG.chores.dish.loadDuration : CONFIG.chores[kind].duration;
  return s.gadgets.robot ? d * GADGETS.robot.choreFactor : d;
}

// Fortschritt der laufenden Haushaltsaufgabe 0–1
export function choreProgress(s) {
  const c = s.player.chore;
  if (!c) return 0;
  const done = c === 'load' ? s.tasks.dish.loadProgress : s.tasks[c].progress;
  return done / choreDuration(s, c);
}

// Darf dreckiges Geschirr in die Maschine? Nur wenn sie leer ist und nicht läuft.
export function canLoadDish(s) {
  const d = s.tasks.dish;
  return d.pile > 0 && d.open === 0 && d.runEnd == null;
}

// Was gibt es an der Spülmaschine zu tun? 'dish' (ausräumen), 'load' (einräumen) oder nichts
export function dishChore(s) {
  if (s.tasks.dish.open > 0) return 'dish';
  if (canLoadDish(s)) return 'load';
  return null;
}

export function clickChore(s, kind) {
  const p = s.player;
  const r = OBJECTS[kind];
  const todo = kind === 'dish' ? dishChore(s) : s.tasks[kind].open > 0 ? kind : null;
  if (!todo) {
    const busy = kind === 'dish' && s.tasks.dish.runEnd != null;
    addFloater(s, busy ? 'LÄUFT NOCH' : 'NICHTS ZU TUN', r.x + r.w / 2, r.y - 2, '#fcfcfc');
    return;
  }
  if (p.chore === todo || (p.pose === 'walk' && p.pending === kind)) return;
  goTo(s, kind, kind);
}

// ---- Störungen: Router und Haustür ----

export const offline = (s) => !!(s.wifi && s.wifi.down);

export function fixDuration(kind) {
  return kind === 'router' ? CONFIG.wifi.fixTime : CONFIG.parcel.signTime;
}

// Fortschritt beim Router-Neustart oder Paket-Annehmen 0–1
export function fixProgress(s) {
  const f = s.player.fix;
  if (!f) return 0;
  return (f === 'router' ? s.wifi.progress : s.parcel.progress) / fixDuration(f);
}

export function clickFix(s, kind) {
  const p = s.player;
  if ((p.activity === 'fix' && p.fix === kind) || (p.pose === 'walk' && p.pending === kind)) return;
  goTo(s, kind, kind);
  if (kind === 'door') addFloater(s, 'KOMME SCHON!', p.x + 7, 118, '#fcfcfc');
}

function updateFix(s, dt) {
  const p = s.player;
  if (p.fix === 'router') {
    const w = s.wifi;
    w.progress += dt;
    if (w.progress < fixDuration('router')) return;
    w.down = false;
    w.progress = 0;
    addFloater(s, 'WLAN IST ZURÜCK!', p.x + 7, 116, '#54fc54');
  } else {
    const pc = s.parcel;
    pc.progress += dt;
    if (pc.progress < fixDuration('door')) return;
    pc.ring = null;
    pc.progress = 0;
    pc.received += 1;
    addFloater(s, 'PAKET DA!', p.x + 7, 116, '#fcfcfc');
  }
  s.stats.fixes += 1;
  p.activity = 'idle';
  p.fix = null;
}

// ---- Tätigkeiten pro Spielminute ----

export function updateActivity(s, dt) {
  const p = s.player;
  const r = CONFIG.rates;
  switch (p.activity) {
    case 'work':
      if (offline(s)) {
        // ohne WLAN geht am Laptop nichts, du sitzt nur herum
        s.suspicion += r.idle.suspicion * dt;
        s.stats.idle += dt;
        break;
      }
      s.suspicion += r.work.suspicion * (boostActive(s) ? CONFIG.love.workFactor : 1) * dt;
      s.stats.work += dt;
      break;
    case 'game':
      if (offline(s)) {
        s.suspicion += r.idle.suspicion * dt;
        s.stats.idle += dt;
        break;
      }
      s.suspicion += (s.gadgets.monitor ? GADGETS.monitor.gameSuspicion : r.game.suspicion) * dt;
      s.points += r.game.points * dt;
      s.stats.game += dt;
      break;
    case 'call':
      s.suspicion += r.call.suspicion * dt;
      s.stats.call += dt;
      // mit Mhm-Bot nebenher zocken
      if (s.gadgets.mhm && p.deskMode === 'game' && !offline(s)) {
        s.points += r.game.points * GADGETS.mhm.callPointsFactor * dt;
      }
      break;
    case 'fix':
      s.suspicion += r.chore.suspicion * dt;
      s.stats.chore += dt;
      updateFix(s, dt);
      break;
    case 'chore': {
      s.suspicion += r.chore.suspicion * dt;
      s.stats.chore += dt;
      if (p.chore === 'load') {
        updateLoading(s, dt);
        break;
      }
      const task = s.tasks[p.chore];
      const cfg = CONFIG.chores[p.chore];
      task.progress += dt;
      if (task.progress >= choreDuration(s, p.chore)) {
        task.open -= 1;
        task.progress = 0;
        s.stats.choresDone += 1;
        // Ausräumen nach dem Nachspülen bringt keinen Bonus, das war nur Schadensbegrenzung
        const bonus = p.chore === 'dish' && task.repair ? 0 : cfg.harmony;
        s.harmony += bonus;
        addFloater(s, bonus ? `+${bonus} ♥` : 'SAUBER', p.x + 7, 122, bonus ? '#fc6c8c' : '#fcfcfc');
        task.deadline = null;
        if (p.chore === 'wash') task.stinky = false;
        if (p.chore === 'dish') task.repair = false;
        if (task.open <= 0) {
          // dreckiges Geschirr wartet: gleich weiter einräumen
          if (p.chore === 'dish' && canLoadDish(s)) {
            p.chore = 'load';
            task.loadProgress = 0;
          } else {
            p.activity = 'idle';
            p.chore = null;
          }
        }
      }
      break;
    }
    default: // idle, walk
      s.suspicion += r.idle.suspicion * dt;
      s.stats.idle += dt;
  }
}

// Eine Ladung dreckiges Geschirr einräumen, danach läuft die Spülmaschine
function updateLoading(s, dt) {
  const p = s.player;
  const d = s.tasks.dish;
  d.loadProgress += dt;
  if (d.loadProgress < choreDuration(s, 'load')) return;
  d.loadProgress = 0;
  d.pile -= 1;
  d.runEnd = s.minute + CONFIG.chores.dish.runTime;
  addFloater(s, 'LÄUFT!', p.x + 7, 122, '#fcfcfc');
  p.activity = 'idle';
  p.chore = null;
}

// Motivationsschub nach einem perfekten Feierabend: gilt am Morgen
export function boostActive(s) {
  return !!s.boost && s.minute < CONFIG.love.boostMinutes;
}

// ---- Teams-Status ----

export function jigglerActive(s) {
  return !!s.gadgets.jiggler && s.player.pose !== 'sit';
}

export function updateTeams(s, dt) {
  const t = s.teams;
  if (offline(s)) {
    // ohne WLAN zeigt Teams dich als offline, da hilft auch kein Maus-Jiggler
    if (!t.yellow) addFloater(s, 'TEAMS: OFFLINE', 268, 126, '#fce454');
    t.yellow = true;
    t.away += dt;
    s.suspicion += CONFIG.teams.yellowSuspicion * dt;
    return;
  }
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
  updateAfternoon(s, dt);
  updateStink(s, dt);
  updateDirtyDishes(s, dt);
  if (s.minute >= s.nextTaskAt) {
    spawnTask(s);
    s.nextTaskAt += randRange(s.rng, CONFIG.tasks.interval);
  }
}

export function spawnTask(s) {
  if (openTaskCount(s) >= CONFIG.tasks.maxOpen) return false;
  const kinds = Object.keys(CONFIG.chores).filter(
    (k) => s.tasks[k].open < CONFIG.chores[k].maxOpen && !(k === 'dish' && dishBusy(s)),
  );
  if (kinds.length === 0) return false;
  const kind = kinds[Math.floor(s.rng() * kinds.length)];
  s.tasks[kind].open += 1;
  if (kind === 'wash') {
    s.tasks.wash.deadline = s.minute + CONFIG.chores.wash.stinkAfter;
    s.tasks.wash.stinky = false;
  }
  if (kind === 'dish') {
    s.tasks.dish.deadline = s.minute + CONFIG.chores.dish.dirtyAfter;
    s.tasks.dish.repair = false;
  }
  return kind;
}

// Solange Geschirr in der Spüle steht oder die Maschine nachspült, kommt keine neue Spülmaschinen-Aufgabe
function dishBusy(s) {
  const d = s.tasks.dish;
  return d.dirty > 0 || d.runEnd != null;
}

// Ab dem Nachmittag sinkt der Haussegen langsam, du musst aktiv etwas für die Familie tun
function updateAfternoon(s, dt) {
  const a = CONFIG.afternoon;
  if (s.minute < a.from) return;
  if (!s.afternoonShown) {
    s.afternoonShown = true;
    addFloater(s, 'NACHMITTAG: FAMILIE WARTET ♥', 160, 140, '#fc6c8c');
  }
  s.harmony -= a.harmonyPerMin * dt;
}

// Spülmaschine nicht rechtzeitig ausgeräumt: dreckiges Geschirr stapelt sich in der Spüle.
// Erst wenn alle Ladungen durchgespült sind, hört der Haussegen auf zu sinken.
function updateDirtyDishes(s, dt) {
  const d = s.tasks.dish;
  const cfg = CONFIG.chores.dish;
  const p = s.player;

  if (d.open > 0 && d.deadline != null && d.dirty === 0) {
    if (p.activity === 'chore' && p.chore === 'dish') {
      d.deadline += dt; // während du ausräumst, steht die Frist still
    } else if (s.minute >= d.deadline) {
      d.deadline = null;
      d.pile = cfg.stackLoads;
      d.dirty = cfg.stackLoads;
      s.harmony -= cfg.dirtyPenalty;
      s.stats.dishScolds += 1;
      addFloater(s, `SCHATZ! DIE SPÜLE! -${cfg.dirtyPenalty} ♥`, 80, 124, '#fc6c8c');
    }
  }

  if (d.runEnd != null && s.minute >= d.runEnd) {
    // eine Ladung ist durch: ausräumen, ohne Frist
    d.runEnd = null;
    d.dirty -= 1;
    d.open += 1;
    d.repair = true;
    if (d.dirty <= 0) addFloater(s, 'SPÜLE LEER!', 80, 124, '#7cdc5c');
  }

  if (d.dirty > 0) s.harmony -= cfg.stackDecay * dt;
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
