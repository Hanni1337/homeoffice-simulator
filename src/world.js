// Raum, Objekte, Laufziele und Klickflächen. Reine Daten und Logik, kein Zeichnen.
import { CONFIG, GADGETS } from './config.js';
import { boostActive, offline, fixDuration } from './activities.js';

export const W = 320;
export const H = 200;
export const FLOOR_Y = 170; // unterste Pixelzeile der Figur
export const FIG_H = 40;

// Wo die Figur für eine Tätigkeit steht (x = linke Sprite-Kante)
export const SPOTS = {
  desk: { x: 234, facing: 1 },
  dish: { x: 70, facing: -1 },
  wash: { x: 134, facing: -1 },
  router: { x: 30, facing: -1 }, // Router steht auf dem Kühlschrank
  door: { x: 30, facing: -1 }, // Haustür ganz links, der Bote tritt herein
};

// Klickbare Objekte im Raum
export const OBJECTS = {
  phone: { x: 282, y: 138, w: 11, h: 15 },
  desk: { x: 230, y: 128, w: 70, h: 42 },
  dish: { x: 48, y: 140, w: 22, h: 30 },
  wash: { x: 98, y: 140, w: 36, h: 30 },
  router: { x: 18, y: 112, w: 16, h: 12 },
  door: { x: 8, y: 128, w: 10, h: 40 },
};

// Bedienelemente in der Spielwelt (Sprechblasen, Auswahl am Handy)
export const UI = {
  ringBubble: { x: 270, y: 121, w: 29, h: 15 },
  choice: { x: 242, y: 98, w: 64, h: 42 },
  accept: { x: 245, y: 112, w: 58, h: 12 },
  decline: { x: 245, y: 126, w: 58, h: 12 },
  callBubble: { x: 194, y: 99, w: 74, h: 31 },
  hangup: { x: 207, y: 116, w: 48, h: 11 },
  dishBubble: { x: 38, y: 130, w: 30, h: 14 },
  washBubble: { x: 92, y: 130, w: 34, h: 14 },
  routerBubble: { x: 15, y: 102, w: 42, h: 9 },
  doorBubble: { x: 14, y: 124, w: 24, h: 17 },
};

// pad vergrößert die Klickflächen, z. B. für Finger auf dem Handy
const inside = (r, x, y, pad = 0) =>
  x >= r.x - pad && x < r.x + r.w + pad && y >= r.y - pad && y < r.y + r.h + pad;

// Auswahl am Handy ist offen, solange es klingelt und noch nicht angenommen wurde
export const choiceOpen = (s) => !!(s.kevin.ring && !s.kevin.ring.accepted);

// Was liegt unter Mauszeiger oder Finger? Bedienelemente vor Objekten.
export function hitTest(s, x, y, pad = 0) {
  const k = s.kevin;
  if (k.call && inside(UI.callBubble, x, y, pad / 2)) return 'hangup';
  if (choiceOpen(s)) {
    if (inside(UI.choice, x, y, pad / 2)) {
      // obere Hälfte annehmen, untere wegdrücken: großzügige Flächen
      return y < UI.decline.y - 1 ? 'accept' : 'decline';
    }
    if (inside(OBJECTS.phone, x, y, pad)) return 'accept';
  }
  // Störungen: nur anklickbar, solange es etwas zu tun gibt
  if (offline(s) && (inside(UI.routerBubble, x, y, pad / 2) || inside(OBJECTS.router, x, y, pad))) return 'router';
  if (s.parcel.ring && (inside(UI.doorBubble, x, y, pad / 2) || inside(OBJECTS.door, x, y, pad))) return 'door';
  for (const id of ['desk', 'dish', 'wash']) {
    if (inside(OBJECTS[id], x, y, pad)) return id;
  }
  return null;
}

// Rahmen für die Hover-Markierung
export function hoverRect(id) {
  return OBJECTS[id] || null;
}

const dur = (s, kind) =>
  Math.round((kind === 'load' ? CONFIG.chores.dish.loadDuration : CONFIG.chores[kind].duration) *
    (s.gadgets.robot ? GADGETS.robot.choreFactor : 1));

const fmt = (n) => String(Math.round(n * 10) / 10).replace('.', ',');

// Text für die Statuszeile
export function hoverLabel(s, id) {
  const p = s.player;
  const t = s.tasks;
  const c = CONFIG.chores;
  switch (id) {
    case 'router':
      if (!offline(s)) return null;
      return `Router neu starten: aus- und wieder einstecken, ${fixDuration('router')} Min. Bis dahin geht am Laptop nichts und Teams zeigt dich offline.`;
    case 'door': {
      if (!s.parcel.ring) return null;
      const left = Math.max(0, Math.ceil(s.parcel.ring.end - s.minute));
      return `Paketbote an der Tür: annehmen, ${fixDuration('door')} Min. Er wartet noch ${left} Min, sonst Haussegen -${CONFIG.parcel.missPenalty}.`;
    }
    case 'desk':
      if (s.kevin.call && !s.gadgets.mhm) return 'Erst auflegen, dann geht es am Laptop weiter.';
      if (s.kevin.call) {
        return s.player.deskMode === 'work'
          ? 'Laptop: nebenher zocken, der Mhm-Bot hört Kevin zu (Tab)'
          : 'Laptop: zurück zur Arbeit (Tab)';
      }
      if (p.pose === 'sit') {
        return p.deskMode === 'work'
          ? 'Laptop: zum Spiel wechseln (Tab)'
          : 'Laptop: zurück zur Arbeit (Tab)';
      }
      return offline(s)
        ? 'Schreibtisch: Ohne WLAN geht am Laptop nichts. Erst den Router neu starten!'
        : 'Schreibtisch: hinsetzen und weitermachen';
    case 'accept':
      return `Annehmen (A): Kevin redet ${CONFIG.kevin.talk[0]}–${CONFIG.kevin.talk[1]} Minuten. Sieht nach Arbeit aus.` +
        (s.player.pose === 'sit' ? '' : ' Du gehst zum Schreibtisch.');
    case 'decline':
      return `Wegdrücken (W): Chef-Verdacht +${CONFIG.kevin.declinePenalty}. Kevin petzt.`;
    case 'hangup': {
      const pen = s.kevin.call ? s.kevin.call.remaining * CONFIG.kevin.hangupPenaltyPerMin : 0;
      return `Auflegen (X): Chef-Verdacht +${fmt(pen)} (0,5 pro restlicher Minute)`;
    }
    case 'dish': {
      const d = t.dish;
      const pile = d.dirty > 0 ? ` Noch ${d.dirty} ${d.dirty === 1 ? 'Ladung' : 'Ladungen'} dreckiges Geschirr, der Haussegen sinkt.` : '';
      if (d.open > 0) {
        if (d.repair) return `${c.dish.name}: ${dur(s, 'dish')} Min.${pile}`;
        if (d.deadline == null) return `${c.dish.name}: ${dur(s, 'dish')} Min, Haussegen +${c.dish.harmony}.${pile}`;
        const left = Math.max(0, Math.ceil(d.deadline - s.minute));
        return `${c.dish.name}: ${dur(s, 'dish')} Min, Haussegen +${c.dish.harmony}. In ${left} Min stapelt sich das Geschirr (-${c.dish.dirtyPenalty} ♥)`;
      }
      if (d.runEnd != null) return `Spülmaschine läuft noch ${Math.max(0, Math.ceil(d.runEnd - s.minute))} Min.${pile}`;
      if (d.pile > 0) return `${c.dish.loadName}: ${dur(s, 'load')} Min, dann läuft sie ${c.dish.runTime} Min.${pile}`;
      return 'Spülmaschine: gerade nichts zu tun';
    }
    case 'wash': {
      if (t.wash.open === 0) return 'Waschmaschine: läuft noch, nichts zu tun';
      if (t.wash.stinky) return `${c.wash.name}: Die Wäsche stinkt schon. ${dur(s, 'wash')} Min, Haussegen +${c.wash.harmony}`;
      const left = Math.max(0, Math.ceil(t.wash.deadline - s.minute));
      return `${c.wash.name}: ${dur(s, 'wash')} Min, Haussegen +${c.wash.harmony}. In ${left} Min stinkt die Wäsche (-${c.wash.stinkPenalty} ♥)`;
    }
    default:
      return null;
  }
}

// Text für die Statuszeile, wenn die Maus nirgends drauf ist
export function activityLabel(s) {
  const base = activityText(s);
  if (offline(s)) {
    return s.player.activity === 'fix' && s.player.fix === 'router'
      ? base
      : `WLAN weg! ${base} Router auf dem Kühlschrank neu starten.`;
  }
  if (s.player.pose === 'sit') return base;
  if (s.gadgets.jiggler) return `${base} Der Maus-Jiggler hält Teams grün.`;
  if (s.teams.yellow) return `${base} Teams zeigt dich als abwesend!`;
  const left = Math.max(0, Math.ceil(CONFIG.teams.awayAfter - s.teams.away));
  return `${base} Teams wird in ${left} Min gelb.`;
}

function activityText(s) {
  const p = s.player;
  switch (p.activity) {
    case 'work':
      if (offline(s)) return 'Am Laptop dreht sich nur der Ladekreis.';
      return boostActive(s)
        ? `Du arbeitest hochmotiviert. Der Chef-Verdacht sinkt schneller (bis ${CONFIG.day.startHour + CONFIG.love.boostMinutes / 60} Uhr).`
        : 'Du arbeitest. Der Chef-Verdacht sinkt.';
    case 'game':
      if (offline(s)) return 'Verbindung zum Server verloren. Keine Zockpunkte.';
      return 'Du zockst. Zockpunkte steigen, der Chef-Verdacht auch.';
    case 'call':
      if (s.gadgets.mhm && p.deskMode === 'game') return 'Kevin redet, der Mhm-Bot nickt, du zockst nebenher.';
      return 'Kevin redet und redet. Sieht wenigstens nach Arbeit aus.';
    case 'chore':
      if (p.chore === 'load') return 'Du räumst das dreckige Geschirr ein …';
      return p.chore === 'dish' ? 'Du räumst die Spülmaschine aus …' : 'Du räumst die Waschmaschine aus …';
    case 'fix':
      return p.fix === 'router' ? 'Router aus, bis zehn zählen, Router an …' : 'Du nimmst das Paket an und unterschreibst …';
    case 'walk': return 'Unterwegs …';
    default: return 'Du stehst herum. Das fällt auf.';
  }
}
