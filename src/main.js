// Spielschleife, Zeit, Pause, Geschwindigkeit, Eingaben, Ablauf zwischen den Tagen
import { CONFIG, GAME_OVER } from './config.js';
import { createState, advance, friendsBehind } from './state.js';
import { render, drawLogo } from './render.js';
import { W, H, hitTest, hoverLabel, activityLabel } from './world.js';
import { clickDesk, clickChore, clickFix, toggleDeskMode, addFloater, canToggleDesk } from './activities.js';
import { answerCall, declineCall, hangUp } from './events.js';
import {
  loadMeta, saveMeta, newMeta, hasProgress, dayCarry, finishDay, loseJob, shopItems, buy, ownedGadgets,
  leaderboard, rankOf, careerInfo,
} from './meta.js';
import {
  initUI, updateUI, setStatus, showIntro, showResetConfirm, showJobLost, setMuteButton,
} from './ui.js';
import { playDayEnd } from './dayend.js';
import { unlock, startMelody, loveMelody, updateSound, resetSoundState, isMuted, setMuted } from './sound.js';

// Die ganze Szene wird in einen 320×200-Puffer gezeichnet,
// der sichtbare Canvas zeigt davon einen Ausschnitt (am Handy ohne Himmel und Dach).
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const buffer = document.createElement('canvas');
buffer.width = W;
buffer.height = H;
const bctx = buffer.getContext('2d');

const VIEW_FULL = { x: 0, y: 0, w: W, h: H };
// Handy: Erdgeschoss ohne Himmel. Oben bleibt ein Streifen Dachkante (y 80–96) für die Anzeigen,
// unten liegt die Statuszeile auf der Bodenplatte (y 174–185).
const VIEW_HOUSE = { x: 12, y: 80, w: 296, h: 105 };
const HUD_ROWS = 16; // Spielpixel für das Anzeigen-Band oben
const STATUS_ROWS = 11; // Spielpixel für die Statuszeile unten
let view = VIEW_FULL;

let meta = loadMeta();
let s = createState(Math.random, dayCarry(meta));
let hover = null;
let lastTime = performance.now();
let shownPhase = null;
// Touch: kein Darüberfahren, deshalb größere Trefferflächen und Erklärung nach dem Antippen
const isTouch = window.matchMedia('(pointer: coarse)').matches;
const TOUCH_PAD = 8;
let tapInfo = null; // { text, until }

// ---- Darstellung: Desktop mit ganzer Szene, Handy kompakt mit Ausschnitt ----

function isCompact() {
  return isTouch || window.innerHeight < 560 || window.innerWidth < 760;
}

// Am Handy wandern Kopfleiste, Balken und Statuszeile ins Spielbild, am Desktop zurück
const homes = ['topbar', 'side', 'status'].map((id) => {
  const el = document.getElementById(id);
  return { el, parent: el.parentNode, next: el.nextSibling };
});
let hudPlaced = false;

function placeHud(compact) {
  if (compact === hudPlaced) return;
  hudPlaced = compact;
  const hud = document.getElementById('hud');
  const stage = document.getElementById('stage');
  const [top, side, status] = homes;
  if (compact) {
    hud.append(top.el, side.el);
    stage.append(status.el);
  } else {
    for (const h of homes) h.parent.insertBefore(h.el, h.next);
  }
}

function fit() {
  const compact = isCompact();
  document.body.classList.toggle('compact', compact);
  placeHud(compact);
  const v = compact ? VIEW_HOUSE : VIEW_FULL;
  if (v !== view || canvas.width !== v.w) {
    view = v;
    canvas.width = v.w;
    canvas.height = v.h;
  }
  let scale;
  let sideW = 0;
  if (compact) {
    // ganzer Bildschirm, Anzeigen liegen im Bild
    scale = Math.min(window.innerWidth / v.w, window.innerHeight / v.h);
  } else {
    const side = document.getElementById('side').getBoundingClientRect();
    sideW = side.width + 4;
    const top = document.getElementById('topbar').offsetHeight || 40;
    const status = document.getElementById('status').offsetHeight || 26;
    const raw = Math.min((window.innerWidth - sideW - 16) / v.w, (window.innerHeight - top - status - 30) / v.h);
    scale = raw >= 2 ? Math.floor(raw) : Math.max(0.8, raw);
  }
  const cw = Math.floor(v.w * scale);
  const ch = Math.floor(v.h * scale);
  canvas.style.width = `${cw}px`;
  canvas.style.height = `${ch}px`;
  const root = document.documentElement.style;
  root.setProperty('--stage-h', `${ch}px`);
  root.setProperty('--app-w', compact ? '100vw' : `${cw + sideW + 6}px`);
  root.setProperty('--hud-h', `${Math.round(HUD_ROWS * scale)}px`);
  root.setProperty('--status-h', `${Math.round(STATUS_ROWS * scale)}px`);
}

// ---- Vollbild (am Handy): blendet Browser- und Claude-Leisten aus ----

const fsTarget = document.documentElement;
// als Web-App vom Startbildschirm gestartet: läuft schon im Vollbild, Knopf und Auto-Vollbild entfallen
const installed = window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches
  || navigator.standalone === true;
const fsSupported = !installed && !!(fsTarget.requestFullscreen || fsTarget.webkitRequestFullscreen);
const inFullscreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement);

async function enterFullscreen() {
  try {
    if (!inFullscreen()) {
      const req = fsTarget.requestFullscreen || fsTarget.webkitRequestFullscreen;
      await req.call(fsTarget);
    }
    // wo möglich gleich ins Querformat drehen
    if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape').catch(() => {});
    return true;
  } catch {
    addFloater(s, 'VOLLBILD GEHT HIER NICHT', 160, 140, '#fcfc54');
    return false;
  }
}

function toggleFullscreen() {
  if (inFullscreen()) {
    (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  } else {
    enterFullscreen();
  }
}
document.addEventListener('fullscreenchange', () => setTimeout(fit, 100));
document.addEventListener('webkitfullscreenchange', () => setTimeout(fit, 100));
window.addEventListener('resize', fit);
// Kopfleiste und Seitenleiste können ihre Größe ändern (z. B. längere Werte): neu einpassen
if (window.ResizeObserver) {
  const ro = new ResizeObserver(() => fit());
  ro.observe(document.getElementById('topbar'));
  ro.observe(document.getElementById('side'));
}
window.addEventListener('orientationchange', () => setTimeout(fit, 200));
document.getElementById('rotate-ok').addEventListener('click', () => {
  document.body.classList.add('rotate-ok');
});

// ---- Ablauf ----

function startDay() {
  resetSoundState();
  s = createState(Math.random, dayCarry(meta));
  s.phase = 'playing';
  s.paused = false;
  shownPhase = 'playing';
  lastTime = performance.now();
  if (s.boost) addFloater(s, 'HOCHMOTIVIERT! ♥', s.player.x + 9, 112, '#fc6c8c');
}

function openIntro() {
  s = createState(Math.random, dayCarry(meta));
  shownPhase = 'intro';
  showIntro(
    {
      progress: hasProgress(meta),
      job: meta.job.number,
      day: meta.job.day,
      money: meta.money,
      gadgets: ownedGadgets(meta),
      rank: rankOf(meta.rankPoints).name,
      career: careerInfo(meta.job.level).name,
      touch: isTouch,
    },
    startDay,
    () =>
      showResetConfirm(() => {
        meta = newMeta();
        saveMeta(meta);
        openIntro();
      }, openIntro),
  );
}

const shop = () => ({ items: shopItems(meta), money: meta.money });

const gamingInfo = () => ({ rank: rankOf(meta.rankPoints), points: Math.floor(meta.rankPoints), board: leaderboard(meta) });

// Tagesbilanz mit Animation, danach Auswahl: Shop oder nächster Tag
function openDayEnd(r) {
  playDayEnd(
    r,
    meta.rankPoints,
    { items: () => shopItems(meta), money: () => meta.money, buy: (id) => buy(meta, id) },
    startDay,
  );
}

function openJobLost(info, r) {
  showJobLost(
    info,
    { ...r, money: meta.money, gadgets: ownedGadgets(meta) },
    meta.records,
    gamingInfo(),
    shop(),
    (id) => {
      if (buy(meta, id)) openJobLost(info, r);
    },
    startDay,
  );
}

function handlePhaseChange() {
  if (s.phase === shownPhase) return;
  shownPhase = s.phase;
  hover = null;
  if (s.phase === 'dayEnd') {
    const r = finishDay(meta, s);
    if (r.loveNight) {
      // Haussegen 100: erst die kleine Szene, dann das Feierabend-Fenster
      s.cutscene = { t: 0, done: () => openDayEnd(r) };
      loveMelody();
    } else {
      openDayEnd(r);
    }
  } else if (s.phase === 'gameOver') {
    const info = GAME_OVER[s.endReason];
    const text = typeof info.text === 'function' ? info.text({ points: Math.floor(s.points), goal: s.goal }) : info.text;
    openJobLost({ ...info, text }, loseJob(meta, s, s.endReason));
  }
}

// ---- Steuerung ----

function togglePause() {
  if (s.phase !== 'playing') return;
  s.paused = !s.paused;
}

function setSpeed(n) {
  s.speed = n;
  if (s.phase === 'playing') s.paused = false;
}

function toggleMute() {
  unlock();
  setMuted(!isMuted());
  setMuteButton(isMuted());
}

initUI({
  onPause: togglePause,
  onSpeed: setSpeed,
  onSpeedCycle: () => setSpeed((s.speed % 3) + 1),
  onMute: toggleMute,
  onFullscreen: toggleFullscreen,
  fullscreen: fsSupported,
});
setMuteButton(isMuted());
// jede Berührung darf den Ton freischalten (Vorgabe der Browser)
window.addEventListener('pointerdown', unlock, { once: true });

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: view.x + Math.floor(((e.clientX - r.left) / r.width) * view.w),
    y: view.y + Math.floor(((e.clientY - r.top) / r.height) * view.h),
  };
}

canvas.addEventListener('mousemove', (e) => {
  if (isTouch) return;
  const { x, y } = canvasPos(e);
  hover = s.phase === 'playing' ? hitTest(s, x, y) : null;
  canvas.style.cursor = hover ? 'pointer' : 'default';
});

canvas.addEventListener('mouseleave', () => {
  hover = null;
});

// Feierabend-Szene beenden (Klick, Taste oder Zeit abgelaufen)
function endCutscene() {
  const c = s.cutscene;
  if (!c) return;
  s.cutscene = null;
  c.done();
}

canvas.addEventListener('click', (e) => {
  if (s.cutscene) {
    endCutscene();
    return;
  }
  if (s.phase !== 'playing') return;
  const { x, y } = canvasPos(e);
  const hit = hitTest(s, x, y, isTouch ? TOUCH_PAD : 0);
  if (!hit) return;
  if (isTouch) {
    // auf dem Handy: Erklärung zum angetippten Objekt kurz in der Statuszeile
    tapInfo = { text: hoverLabel(s, hit), until: performance.now() + 3500 };
  }
  act(hit);
  if (!isTouch) hover = hitTest(s, x, y);
});

function act(hit) {
  const k = s.kevin;
  if (k.call && hit !== 'hangup' && !(hit === 'desk' && canToggleDesk(s))) {
    addFloater(s, 'ERST AUFLEGEN!', s.player.x + 9, 108, '#fcfc54');
    return;
  }
  switch (hit) {
    case 'accept': answerCall(s); break;
    case 'decline': declineCall(s); break;
    case 'hangup': hangUp(s); break;
    case 'desk': clickDesk(s); break;
    case 'dish':
    case 'wash': clickChore(s, hit); break;
    case 'router':
    case 'door': clickFix(s, hit); break;
    default: break;
  }
}

window.addEventListener('keydown', (e) => {
  if (s.cutscene && [' ', 'Enter', 'Escape'].includes(e.key)) {
    e.preventDefault();
    endCutscene();
    return;
  }
  if (e.target instanceof HTMLButtonElement && (e.key === ' ' || e.key === 'Enter')) return;
  if (e.key === ' ') {
    e.preventDefault();
    togglePause();
  } else if (['1', '2', '3'].includes(e.key)) {
    setSpeed(Number(e.key));
  } else if (e.key === 'Tab') {
    e.preventDefault();
    if (s.phase === 'playing') toggleDeskMode(s);
  } else if (s.phase === 'playing' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const key = e.key.toLowerCase();
    if (key === 'a' && s.kevin.ring) act('accept');
    else if (key === 'w' && s.kevin.ring) act('decline');
    else if (key === 'x' && s.kevin.call) act('hangup');
    else if (key === 'm') toggleMute();
  }
});

// Spiel anhalten, wenn der Tab im Hintergrund ist
document.addEventListener('visibilitychange', () => {
  if (document.hidden && s.phase === 'playing') s.paused = true;
});

// ---- Spielschleife ----

function frame(now) {
  const realMs = Math.min(now - lastTime, CONFIG.maxFrameMs);
  lastTime = now;

  if (s.phase === 'playing' && !s.paused) {
    advance(s, realMs / CONFIG.speeds[s.speed]);
    s.anim += realMs / 1000;
  }
  if (s.cutscene) {
    s.cutscene.t += realMs / 1000;
    s.anim += realMs / 1000;
    if (s.cutscene.t >= CONFIG.love.sceneSeconds) endCutscene();
  }
  // Rückmeldungen laufen auch in der Pause ab
  for (const f of s.floaters) f.age += realMs / 1000;
  s.floaters = s.floaters.filter((f) => f.age < 1.6);

  // Störung vorbei (Router läuft wieder, Bote weg): Markierung entfernen
  if ((hover === 'router' && !s.wifi.down) || (hover === 'door' && !s.parcel.ring)) hover = null;
  handlePhaseChange();
  updateSound(s, now);
  render(bctx, s, hover, view);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(buffer, view.x, view.y, view.w, view.h, 0, 0, view.w, view.h);
  updateUI(s, meta, rankOf(meta.rankPoints).name, careerInfo(meta.job.level).name, friendsBehind(s));
  const tapText = tapInfo && now < tapInfo.until ? tapInfo.text : null;
  setStatus(
    s.cutscene
      ? (isTouch ? 'Tippen' : 'Klicken') + ' zum Überspringen'
      : s.phase === 'playing'
      ? (hover && hoverLabel(s, hover)) || tapText || activityLabel(s) + (s.paused ? '  (Pause)' : '')
      : '',
  );
  requestAnimationFrame(frame);
}

// Zum Ausprobieren in der Browser-Konsole: homeoffice.state, homeoffice.meta
window.homeoffice = {
  get state() { return s; },
  get meta() { return meta; },
};

// ---- Startscreen: Logo und Start-Knopf, danach das Erklärungsfenster ----

drawLogo(document.getElementById('logo'));
document.getElementById('btn-start').addEventListener('click', () => {
  // erster Klick: Ton freischalten, Startmelodie, am Handy Vollbild
  unlock();
  startMelody();
  if (isCompact() && fsSupported) enterFullscreen();
  document.getElementById('title-screen').hidden = true;
  openIntro();
});

// ---- Web-App: Service Worker für offline und automatische Updates (sw.js) ----

function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  const sw = navigator.serviceWorker;
  const hadController = !!sw.controller; // beim allerersten Besuch noch keiner da: dann nicht neu laden
  sw.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    // Web-Apps bleiben am Handy oft lange offen: beim Zurückholen nach neuer Version schauen
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') reg.update().catch(() => {});
    });
  }).catch(() => {});
  sw.addEventListener('controllerchange', () => {
    if (!hadController) return;
    // neue Version ist da: auf dem Startscreen sofort neu laden, mitten im Tag erst beim nächsten Start
    if (!document.getElementById('title-screen').hidden) location.reload();
  });
}

fit();
openIntro();
requestAnimationFrame(frame);
registerServiceWorker();
