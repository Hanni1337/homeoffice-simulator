// Alles, was auf den 320×200-Canvas gezeichnet wird
import { PAL, SPRITES, FONT } from './sprites.js';
import { W, H, FLOOR_Y, FIG_H, OBJECTS, UI, hoverRect, choiceOpen } from './world.js';
import { CONFIG } from './config.js';
import { choreDuration, choreProgress, boostActive, offline, fixProgress } from './activities.js';
import { KEVIN_LINES, headingToDoor } from './events.js';

const C = {
  ink: '#1c1c1c',
  white: '#fcfcfc',
  sky: ['#2c74d8', '#3c84e0', '#4c94e8', '#5ca4ec', '#6cb4f0', '#80c4f4', '#94d0f8'],
  sun: '#fce454',
  sunCore: '#fcfcb4',
  cloud: '#fcfcfc',
  cloudShade: '#c8dcf0',
  grass: '#2c9c2c',
  grassLight: '#4cbc3c',
  grassDark: '#1c7424',
  plaster: '#e0c890',
  plasterDark: '#b89c64',
  plasterLine: '#7c6034',
  roof: '#b42828',
  roofDark: '#7c1414',
  roofLight: '#d44c3c',
  attic: '#4c3018',
  atticDark: '#341c0c',
  beam: '#7c5028',
  box: '#c89c5c',
  boxDark: '#9c7038',
  paper: '#f4e4b4',
  paperStripe: '#e8d49c',
  kitchenWall: '#d4e8bc',
  tile: '#eef4f8',
  tileLine: '#a8c0cc',
  wood: '#b87838',
  woodDark: '#8c5424',
  woodLight: '#d49c5c',
  floor: '#a86c34',
  floorDark: '#7c4c20',
  floorLine: '#5c3414',
  skirting: '#ece4cc',
  slab: '#787878',
  slabDark: '#545454',
  slabLight: '#949494',
  steel: '#c8ccd0',
  steelDark: '#8c9094',
  steelLight: '#e4e8ec',
  fridge: '#e8ecf0',
  counter: '#545454',
  sofa: '#3c7cb8',
  sofaDark: '#285c8c',
  sofaLight: '#5c9cd4',
  curtain: '#c84c4c',
  curtainDark: '#943434',
  rug: '#a83c3c',
  rugLight: '#d4a44c',
  bezel: '#202020',
  red: '#fc3434',
  green: '#34fc34',
  orange: '#fca434',
  yellow: '#fcfc54',
  uiFace: '#c0c0c0',
  uiLight: '#fcfcfc',
  uiDark: '#686868',
};

const rect = (ctx, color, x, y, w, h) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
};

// ---- Sprites einmal in Offscreen-Canvas übersetzen ----

const spriteCache = new Map();

function spriteCanvas(name, flip) {
  const key = name + (flip ? ':f' : '');
  if (spriteCache.has(key)) return spriteCache.get(key);
  const rows = SPRITES[name];
  const w = rows[0].length;
  const h = rows.length;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d');
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch === '.') return;
      c.fillStyle = PAL[ch] || '#ff00ff';
      c.fillRect(flip ? w - 1 - x : x, y, 1, 1);
    });
  });
  spriteCache.set(key, cv);
  return cv;
}

export function drawSprite(ctx, name, x, y, flip = false) {
  ctx.drawImage(spriteCanvas(name, flip), Math.round(x), Math.round(y));
}

// ---- Pixel-Schrift ----

const glyph = (ch) => FONT[ch] || FONT['?'];

export function textWidth(str, scale = 1) {
  const s = String(str).toUpperCase();
  let w = 0;
  for (const ch of s) w += glyph(ch)[0].length + 1;
  return Math.max(0, w - 1) * scale;
}

export function drawText(ctx, str, x, y, color = C.white, opts = {}) {
  const scale = opts.scale || 1;
  const s = String(str).toUpperCase();
  const draw = (ox, oy, col) => {
    ctx.fillStyle = col;
    let cx = Math.round(x) + ox;
    for (const ch of s) {
      const g = glyph(ch);
      const gw = g[0].length;
      for (let gy = 0; gy < 5; gy++) {
        for (let gx = 0; gx < gw; gx++) {
          if (g[gy][gx] === '#') ctx.fillRect(cx + gx * scale, Math.round(y) + oy + gy * scale, scale, scale);
        }
      }
      cx += (gw + 1) * scale;
    }
  };
  if (opts.shadow) draw(scale, scale, opts.shadow);
  draw(0, 0, color);
}

function drawTextCentered(ctx, str, cx, y, color, opts = {}) {
  drawText(ctx, str, cx - textWidth(str, opts.scale || 1) / 2, y, color, opts);
}

// 90er-Knopf mit Kante
function bevel(ctx, r, face, pressed = false) {
  rect(ctx, C.ink, r.x - 1, r.y - 1, r.w + 2, r.h + 2);
  rect(ctx, face, r.x, r.y, r.w, r.h);
  rect(ctx, pressed ? C.uiDark : C.uiLight, r.x, r.y, r.w, 1);
  rect(ctx, pressed ? C.uiDark : C.uiLight, r.x, r.y, 1, r.h);
  rect(ctx, pressed ? C.uiLight : C.uiDark, r.x, r.y + r.h - 1, r.w, 1);
  rect(ctx, pressed ? C.uiLight : C.uiDark, r.x + r.w - 1, r.y, 1, r.h);
}

// Sprechblase mit Spitze nach unten
function bubble(ctx, r, tailX, tailLen = 3, fill = C.white) {
  rect(ctx, C.ink, r.x + 1, r.y, r.w - 2, r.h);
  rect(ctx, C.ink, r.x, r.y + 1, r.w, r.h - 2);
  rect(ctx, fill, r.x + 1, r.y + 1, r.w - 2, r.h - 2);
  for (let i = 0; i < tailLen; i++) {
    rect(ctx, C.ink, tailX - 1 - Math.max(0, 1 - i), r.y + r.h - 1 + i, 3 + Math.max(0, 1 - i) - i, 1);
    if (i < tailLen - 1) rect(ctx, fill, tailX, r.y + r.h - 1 + i, Math.max(1, 2 - i), 1);
  }
}

// ---- Hintergrund ----

// ---- Tageszeit ----

const dayT = (s) => Math.min(1, Math.max(0, s.minute / CONFIG.day.length));

function mix(a, b, f) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * f).toString(16).padStart(2, '0')).join('');
}

// Himmelsfarbe im Lauf des Tages: morgens blass, mittags kräftig, gegen fünf orange
const SKY_KEYS = [
  [0, '#a8d4f4', '#d8ecfc'],
  [0.4, '#4c9cec', '#94ccf8'],
  [0.75, '#6ca4dc', '#b4d4ec'],
  [1, '#e8945c', '#fcd08c'],
];
function skyAt(t) {
  for (let i = 0; i < SKY_KEYS.length - 1; i++) {
    const [t0, a0, b0] = SKY_KEYS[i];
    const [t1, a1, b1] = SKY_KEYS[i + 1];
    if (t <= t1) {
      const f = (t - t0) / (t1 - t0);
      return { top: mix(a0, a1, f), low: mix(b0, b1, f) };
    }
  }
  return { top: SKY_KEYS[3][1], low: SKY_KEYS[3][2] };
}

// Abendstimmung: leichter Orangeton ab ca. 15:30
const eveningAlpha = (s) => Math.max(0, dayT(s) - 0.72) * 0.6;

function drawSky(ctx, s) {
  const bandH = Math.ceil(190 / C.sky.length);
  C.sky.forEach((col, i) => rect(ctx, col, 0, i * bandH, W, bandH));
  const ev = eveningAlpha(s);
  if (ev > 0) {
    ctx.globalAlpha = ev;
    rect(ctx, '#f08c4c', 0, 0, W, 190);
    ctx.globalAlpha = 1;
  }

  // Sonne wandert von morgens links nach abends rechts
  const t = s.minute / CONFIG.day.length;
  const sx = 18 + t * 284;
  const sy = 74 - Math.sin(t * Math.PI) * 62;
  for (let dy = -6; dy <= 6; dy++) {
    const half = Math.round(Math.sqrt(36 - dy * dy));
    rect(ctx, C.sun, sx - half, sy + dy, half * 2 + 1, 1);
  }
  for (let dy = -3; dy <= 3; dy++) {
    const half = Math.round(Math.sqrt(9 - dy * dy));
    rect(ctx, C.sunCore, sx - half - 1, sy + dy - 1, half * 2 + 1, 1);
  }

  // Wolken
  const clouds = [
    { x: 20, y: 16, sp: 1.2 },
    { x: 150, y: 8, sp: 0.8 },
    { x: 250, y: 22, sp: 1.0 },
  ];
  for (const c of clouds) {
    const x = ((c.x + s.anim * c.sp) % 380) - 30;
    rect(ctx, C.cloud, x + 4, c.y, 14, 3);
    rect(ctx, C.cloud, x, c.y + 3, 26, 4);
    rect(ctx, C.cloud, x + 8, c.y - 2, 8, 2);
    rect(ctx, C.cloudShade, x + 1, c.y + 6, 24, 1);
  }
}

function drawGround(ctx) {
  rect(ctx, C.grass, 0, 184, W, 16);
  rect(ctx, C.grassLight, 0, 184, W, 1);
  for (let x = 0; x < W; x += 7) {
    rect(ctx, C.grassDark, x + ((x * 3) % 5), 188 + ((x * 7) % 9), 1, 2);
    rect(ctx, C.grassLight, x + 3, 186 + ((x * 5) % 11), 1, 1);
  }
  // Büsche links und rechts
  for (const bx of [0, 311]) {
    rect(ctx, C.grassDark, bx, 168, 9, 16);
    rect(ctx, C.grass, bx + 1, 166, 7, 14);
    rect(ctx, C.grassLight, bx + 2, 168, 2, 2);
  }
}

// ---- Haus ----

function drawHouse(ctx, s) {
  // Kamin (hinter dem Dach)
  rect(ctx, C.ink, 221, 37, 14, 26);
  rect(ctx, C.plasterDark, 222, 38, 12, 24);
  rect(ctx, C.ink, 219, 36, 18, 3);
  for (let y = 42; y < 62; y += 4) rect(ctx, C.plasterLine, 222, y, 12, 1);

  // Dach als Dreieck, Zeile für Zeile, damit die Kanten scharf bleiben
  const peakY = 30;
  const baseY = 96;
  const halfAt = (y) => Math.round(((y - peakY) * 158) / (baseY - peakY));
  for (let y = peakY; y < baseY; y++) {
    const hw = halfAt(y);
    rect(ctx, C.roof, 160 - hw, y, hw * 2, 1);
    rect(ctx, C.roofDark, 160 - hw, y, 3, 1);
    rect(ctx, C.roofDark, 160 + hw - 3, y, 3, 1);
    if ((y - peakY) % 5 === 0) rect(ctx, C.roofDark, 160 - hw + 3, y, hw * 2 - 6, 1);
    else if ((y - peakY) % 5 === 1) rect(ctx, C.roofLight, 160 - hw + 3, y, hw * 2 - 6, 1);
    else {
      const row = Math.floor((y - peakY) / 5);
      for (let x = 160 - hw + 3 + (row % 2) * 4; x < 160 + hw - 3; x += 8) rect(ctx, C.roofDark, x, y, 1, 1);
    }
  }
  rect(ctx, C.ink, 0, 95, W, 1);

  // Dachboden im Schnitt
  for (let y = 44; y < 96; y++) {
    const hw = halfAt(y) - 12;
    if (hw > 0) rect(ctx, y < 50 ? C.atticDark : C.attic, 160 - hw, y, hw * 2, 1);
  }
  rect(ctx, C.beam, 158, 46, 4, 50); // Firstpfosten
  rect(ctx, C.beam, 160 - halfAt(72) + 13, 72, (halfAt(72) - 13) * 2, 3); // Kehlbalken
  rect(ctx, C.atticDark, 160 - halfAt(75) + 13, 75, (halfAt(75) - 13) * 2, 1);
  // Kisten
  const boxes = [
    [60, 84, 16, 12],
    [78, 88, 10, 8],
    [196, 86, 14, 10],
    [212, 90, 22, 6],
  ];
  for (const [bx, by, bw, bh] of boxes) {
    rect(ctx, C.ink, bx - 1, by - 1, bw + 2, bh + 1);
    rect(ctx, C.box, bx, by, bw, bh);
    rect(ctx, C.boxDark, bx, by, bw, 1);
    rect(ctx, C.boxDark, bx + (bw >> 1), by, 1, 3);
  }
  // alter Röhrenmonitor auf der Kiste
  rect(ctx, C.ink, 63, 75, 10, 9);
  rect(ctx, '#d8d0b8', 64, 76, 8, 7);
  rect(ctx, '#304830', 65, 77, 6, 4);
  // Glühbirne
  rect(ctx, C.ink, 125, 46, 1, 12);
  rect(ctx, '#fcf0a0', 124, 58, 3, 3);

  // Außenwände und Decke
  rect(ctx, C.ink, 9, 96, 302, 89);
  rect(ctx, C.plaster, 10, 96, 300, 88);
  rect(ctx, C.plasterDark, 10, 96, 300, 1);
  // Decke/Dachboden-Boden im Schnitt
  rect(ctx, C.slab, 16, 97, 288, 5);
  rect(ctx, C.slabLight, 16, 97, 288, 1);
  rect(ctx, C.slabDark, 16, 101, 288, 1);
}

function drawInterior(ctx) {
  // Wohnbereich: gestreifte Tapete
  rect(ctx, C.paper, 16, 102, 288, 64);
  for (let x = 104; x < 304; x += 6) rect(ctx, C.paperStripe, x, 102, 2, 64);
  // Küchenwand
  rect(ctx, C.kitchenWall, 16, 102, 86, 64);
  rect(ctx, C.plasterDark, 102, 102, 1, 64);
  // Fußleiste
  rect(ctx, C.skirting, 16, 163, 288, 3);
  rect(ctx, C.plasterDark, 16, 165, 288, 1);
  // Boden (Dielen)
  rect(ctx, C.floor, 16, 166, 288, 8);
  rect(ctx, C.floorDark, 16, 166, 288, 1);
  rect(ctx, C.floorLine, 16, 170, 288, 1);
  for (let x = 16; x < 304; x += 16) {
    rect(ctx, C.floorLine, x, 167, 1, 3);
    rect(ctx, C.floorLine, x + 8, 171, 1, 3);
  }
  // Bodenplatte im Schnitt
  rect(ctx, C.slab, 10, 174, 300, 10);
  rect(ctx, C.slabDark, 10, 174, 300, 1);
  for (let x = 12; x < 308; x += 5) rect(ctx, C.slabDark, x, 177 + ((x * 3) % 5), 1, 1);
}

function drawKitchen(ctx, s) {
  const blink = Math.floor(s.anim * 2) % 2 === 0;

  // Kühlschrank
  rect(ctx, C.ink, 17, 123, 18, 44);
  rect(ctx, C.fridge, 18, 124, 16, 42);
  rect(ctx, C.steelDark, 18, 140, 16, 1);
  rect(ctx, C.steelDark, 31, 128, 1, 8);
  rect(ctx, C.steelDark, 31, 144, 1, 12);
  rect(ctx, C.yellow, 20, 145, 6, 5); // Kinderzeichnung
  rect(ctx, '#3c9c3c', 21, 148, 2, 1);
  rect(ctx, C.red, 24, 146, 1, 1);
  rect(ctx, C.red, 22, 128, 2, 2); // Magnete
  rect(ctx, C.sofa, 26, 131, 2, 2);

  drawRouter(ctx, s);

  // Oberschränke
  rect(ctx, C.ink, 35, 105, 65, 22);
  for (let i = 0; i < 3; i++) {
    const x = 36 + i * 21;
    rect(ctx, C.woodLight, x, 106, 20, 20);
    rect(ctx, C.wood, x + 2, 108, 16, 16);
    rect(ctx, C.woodDark, x + (i % 2 ? 3 : 15), 120, 2, 2);
  }

  // Fliesenspiegel
  rect(ctx, C.tile, 36, 127, 63, 21);
  for (let x = 36; x < 99; x += 6) rect(ctx, C.tileLine, x, 127, 1, 21);
  for (let y = 127; y < 148; y += 6) rect(ctx, C.tileLine, 36, y, 63, 1);

  // Kaffeemaschine und Obstschale
  rect(ctx, C.ink, 39, 135, 10, 13);
  rect(ctx, '#383838', 40, 136, 8, 11);
  rect(ctx, C.red, 41, 137, 2, 1);
  rect(ctx, '#7c4c20', 42, 143, 4, 3);
  rect(ctx, C.ink, 89, 144, 9, 1);
  rect(ctx, C.woodDark, 90, 145, 7, 3);
  rect(ctx, C.orange, 91, 142, 2, 2);
  rect(ctx, '#7cc43c', 93, 141, 2, 3);
  rect(ctx, C.red, 95, 142, 2, 2);

  // Arbeitsplatte
  rect(ctx, C.ink, 34, 147, 67, 5);
  rect(ctx, C.counter, 35, 148, 65, 3);
  rect(ctx, '#7c7c7c', 35, 148, 65, 1);

  // Spüle mit Wasserhahn
  rect(ctx, C.steelDark, 72, 148, 16, 2);
  rect(ctx, C.steel, 79, 139, 2, 9);
  rect(ctx, C.steel, 79, 139, 6, 2);
  rect(ctx, C.steelDark, 84, 141, 1, 1);

  // Unterschränke
  rect(ctx, C.ink, 35, 151, 65, 15);
  const doors = [
    [36, 16],
    [67, 15],
    [83, 16],
  ];
  for (const [x, w] of doors) {
    rect(ctx, C.woodLight, x, 152, w, 12);
    rect(ctx, C.wood, x + 1, 153, w - 2, 10);
    rect(ctx, C.woodDark, x + (w >> 1), 155, 2, 1);
  }
  rect(ctx, '#3c3c3c', 36, 164, 63, 2); // Sockel

  // Spülmaschine
  const d = s.tasks.dish;
  const chore = s.player.activity === 'chore' ? s.player.chore : null;
  const dishActive = chore === 'dish' || chore === 'load';
  rect(ctx, C.steel, 52, 152, 15, 12);
  rect(ctx, C.steelDark, 52, 152, 15, 3);
  rect(ctx, C.steelLight, 53, 156, 13, 1);
  if (dishActive) {
    // Tür offen: Geschirr sichtbar. Beim Ausräumen wird es weniger, beim Einräumen mehr.
    rect(ctx, '#2c2c2c', 52, 155, 15, 9);
    rect(ctx, C.steelDark, 53, 158, 13, 1);
    rect(ctx, C.steelDark, 53, 162, 13, 1);
    const prog = Math.min(1, choreProgress(s));
    const left = chore === 'dish' ? 1 - prog : prog;
    const plates = Math.ceil(left * 5);
    const col = chore === 'load' ? '#c8b48c' : C.white;
    for (let i = 0; i < plates; i++) rect(ctx, col, 54 + i * 2.5, 156, 1, 2);
    for (let i = 0; i < Math.ceil(left * 4); i++) rect(ctx, C.sofaLight, 55 + i * 3, 160, 2, 2);
  }
  const running = d.runEnd != null;
  if (running) {
    // läuft: kleine Dampfwölkchen am Türspalt
    for (let i = 0; i < 2; i++) {
      const ph = (s.anim * 0.7 + i / 2) % 1;
      ctx.globalAlpha = 0.7 * (1 - ph);
      rect(ctx, C.white, 55 + i * 6 + Math.round(Math.sin(s.anim * 3 + i) * 1), 151 - ph * 6, 2, 1);
      ctx.globalAlpha = 1;
    }
  }
  const dishLed = d.open > 0 ? (blink ? C.red : '#6c1c1c') : running ? (blink ? C.orange : '#7c4c1c') : C.green;
  rect(ctx, dishLed, 64, 153, 2, 1);

  drawDirtyPile(ctx, s);
}

// Router auf dem Kühlschrank: Lämpchen grün, ohne WLAN rot blinkend, beim Neustart erst aus, dann orange
function drawRouter(ctx, s) {
  const fixing = s.player.activity === 'fix' && s.player.fix === 'router';
  rect(ctx, C.ink, 19, 116, 2, 2); // Antennen
  rect(ctx, C.ink, 30, 115, 2, 3);
  rect(ctx, C.ink, 19, 113, 1, 4);
  rect(ctx, C.ink, 31, 112, 1, 4);
  rect(ctx, C.ink, 18, 118, 16, 5);
  rect(ctx, '#e8e8ec', 19, 119, 14, 3);
  rect(ctx, '#b8b8c0', 19, 121, 14, 1);
  const blink = Math.floor(s.anim * 3) % 2 === 0;
  for (let i = 0; i < 4; i++) {
    let col = C.green;
    if (fixing) {
      const prog = fixProgress(s);
      col = prog < 0.5 ? '#3c3c3c' : prog * 4 > i + 2 ? C.orange : '#3c3c3c';
    } else if (offline(s)) {
      col = i === 3 ? (blink ? C.red : '#5c1c1c') : i === 0 ? C.green : '#3c3c3c';
    } else if (i > 0 && Math.floor(s.anim * 6 + i * 1.7) % 3 === 0) {
      col = '#1c7c24'; // flackert beim Datenverkehr
    }
    rect(ctx, col, 21 + i * 3, 119, 2, 1);
  }
  // beim Neustart hängt der Stecker kurz in der Luft
  if (fixing && fixProgress(s) < 0.5) {
    rect(ctx, C.ink, 34, 119, 3, 1);
    rect(ctx, C.ink, 36, 119, 1, 4);
  }
}

// Haustür links: geschlossen, solange der Bote klingelt; offen mit Bote, während du das Paket annimmst
function drawDoor(ctx, s) {
  const pc = s.parcel;
  if (!pc.ring) return;
  const atDoor = s.player.activity === 'fix' && s.player.fix === 'door';
  if (!atDoor) {
    const shake = Math.floor(s.anim * 8) % 6 === 0 ? 1 : 0; // es klopft
    rect(ctx, C.ink, 8, 129, 10, 38);
    rect(ctx, C.woodDark, 9, 130, 8, 36);
    rect(ctx, C.wood, 10 + shake, 132, 6, 14);
    rect(ctx, C.wood, 10 + shake, 149, 6, 15);
    rect(ctx, C.yellow, 15, 148, 1, 2); // Klinke
    return;
  }
  rect(ctx, C.ink, 8, 129, 10, 38);
  rect(ctx, '#fcf0a0', 9, 130, 8, 36);
  const top = FLOOR_Y - FIG_H + 1;
  drawSprite(ctx, 'courier', 12, top, false);
  // Paket in den Händen
  rect(ctx, C.ink, 21, 148, 12, 8);
  rect(ctx, C.box, 22, 149, 10, 6);
  rect(ctx, C.boxDark, 22, 149, 10, 1);
  rect(ctx, C.paperStripe, 26, 149, 1, 6); // Klebeband
}

// Dreckiges Geschirr in der Spüle: je mehr Ladungen, desto höher der Stapel
function drawDirtyPile(ctx, s) {
  const d = s.tasks.dish;
  const loading = s.player.activity === 'chore' && s.player.chore === 'load';
  // beim Einräumen schrumpft der Stapel schon sichtbar
  const amount = d.pile - (loading ? Math.min(1, choreProgress(s)) : 0);
  if (amount <= 0) return;
  const plates = Math.max(1, Math.ceil(amount * 4)); // bis zu 8 Teller
  const dirt = '#9c6c2c';
  const base = 147;
  const top = base - plates * 2;
  // Tellerstapel mit Umriss, leicht schief
  for (let i = 0; i < plates; i++) {
    const y = base - (i + 1) * 2;
    const x = 69 + (i % 3 === 1 ? 1 : 0) - (i % 4 === 3 ? 1 : 0);
    rect(ctx, C.ink, x - 1, y, 14, 2);
    rect(ctx, '#fcfcf0', x, y, 12, 1);
    rect(ctx, '#b8b4a8', x, y + 1, 12, 1);
    rect(ctx, dirt, x + 2 + ((i * 5) % 8), y, 2, 1);
  }
  rect(ctx, C.ink, 68, top - 1, 14, 1);
  // Topf obenauf, wenn es richtig viel ist
  if (amount > 1) {
    rect(ctx, C.ink, 70, top - 6, 10, 6);
    rect(ctx, C.steelDark, 71, top - 5, 8, 4);
    rect(ctx, C.steel, 71, top - 5, 8, 1);
    rect(ctx, dirt, 72, top - 5, 4, 1);
    rect(ctx, C.ink, 80, top - 4, 3, 1); // Griff
  }
  // dreckige Tasse daneben
  rect(ctx, C.ink, 83, 141, 6, 7);
  rect(ctx, C.white, 84, 142, 4, 5);
  rect(ctx, dirt, 84, 142, 4, 1);
  rect(ctx, C.ink, 89, 143, 1, 3);
  // Fliege kreist
  const a = s.anim * 5;
  const fx = 75 + Math.round(Math.cos(a) * 7);
  const fy = top - (amount > 1 ? 10 : 4) + Math.round(Math.sin(a * 1.3) * 2);
  rect(ctx, C.ink, fx, fy, 1, 1);
  rect(ctx, '#c8dcf0', fx - 1, fy - 1, 1, 1);
}

function drawWasher(ctx, s) {
  const w = s.tasks.wash;
  const active = s.player.activity === 'chore' && s.player.chore === 'wash';
  const blink = Math.floor(s.anim * 2) % 2 === 0;

  // Waschmaschine
  rect(ctx, C.ink, 99, 146, 17, 21);
  rect(ctx, C.white, 100, 147, 15, 19);
  rect(ctx, C.steel, 100, 147, 15, 4);
  rect(ctx, C.steelDark, 102, 148, 3, 2);
  const led = w.open > 0 ? (blink ? C.orange : '#7c4c1c') : '#3c7c3c';
  rect(ctx, led, 112, 148, 1, 1);
  // Bullauge
  const cx = 107;
  const cy = 158;
  for (let dy = -5; dy <= 5; dy++) {
    const half = Math.round(Math.sqrt(25 - dy * dy));
    rect(ctx, C.steelDark, cx - half, cy + dy, half * 2 + 1, 1);
  }
  for (let dy = -3; dy <= 3; dy++) {
    const half = Math.round(Math.sqrt(10 - dy * dy));
    rect(ctx, '#3c5c7c', cx - half, cy + dy, half * 2 + 1, 1);
  }
  if (w.open > 0) {
    // fertige Wäsche in der Trommel, beim Ausräumen wird es weniger
    const left = active ? Math.max(0, 1 - w.progress / choreDuration(s, 'wash')) : 1;
    const bits = [
      [-2, -2, C.red], [0, -2, C.yellow], [-3, 0, C.white], [-1, 0, '#d45cb4'],
      [1, 0, C.red], [-2, 2, C.sofaLight], [0, 2, C.white], [2, -1, C.green],
    ];
    const n = Math.ceil(left * bits.length);
    for (let i = 0; i < n; i++) rect(ctx, w.stinky ? mix(bits[i][2], '#5c8c2c', 0.5) : bits[i][2], cx + bits[i][0], cy + bits[i][1], 2, 2);
  } else {
    // läuft: Trommel dreht sich langsam
    const a = s.anim * 3;
    rect(ctx, '#7c9cbc', cx + Math.round(Math.cos(a) * 2) - 1, cy + Math.round(Math.sin(a) * 2) - 1, 2, 2);
  }

  // Wäschekorb: füllt sich beim Ausräumen
  if (active && w.progress > 1) drawSprite(ctx, 'basketFull', 117, 152);
  else drawSprite(ctx, 'basket', 117, 156);

  // Stinkwolken
  if (w.open > 0 && w.stinky) {
    for (let i = 0; i < 3; i++) {
      const ph = (s.anim * 0.8 + i / 3) % 1;
      const y = 144 - ph * 14;
      const x = 102 + i * 5 + Math.round(Math.sin(s.anim * 4 + i) * 1.5);
      ctx.globalAlpha = 1 - ph;
      rect(ctx, '#7cbc3c', x, y, 1, 3);
      rect(ctx, '#7cbc3c', x + 1, y - 3, 1, 3);
      ctx.globalAlpha = 1;
    }
  }
}

function drawLiving(ctx, s) {
  // Fenster
  rect(ctx, C.ink, 145, 109, 43, 33);
  rect(ctx, C.white, 146, 110, 41, 31);
  // Himmel im Fenster färbt sich, die Sonne wandert von links nach rechts
  const t = dayT(s);
  const sky = skyAt(t);
  rect(ctx, sky.top, 148, 112, 37, 10);
  rect(ctx, mix(sky.top, sky.low, 0.5), 148, 122, 37, 6);
  rect(ctx, sky.low, 148, 128, 37, 11);
  const sunX = 150 + t * 33;
  const sunY = 137 - Math.sin(t * Math.PI) * 21;
  const sunCol = t > 0.85 ? '#fcb44c' : C.sun;
  for (let dy = -3; dy <= 3; dy++) {
    const half = Math.round(Math.sqrt(9 - dy * dy));
    for (let dx = -half; dx <= half; dx++) {
      const x = Math.round(sunX + dx);
      const y = Math.round(sunY + dy);
      if (x >= 148 && x < 185 && y >= 112 && y < 139) rect(ctx, sunCol, x, y, 1, 1);
    }
  }
  rect(ctx, C.grassDark, 148, 132, 37, 7);
  rect(ctx, C.grass, 152, 128, 12, 8); // Baum vor dem Fenster
  rect(ctx, C.grassLight, 154, 129, 4, 2);
  rect(ctx, C.woodDark, 157, 135, 2, 4);
  rect(ctx, C.white, 165, 110, 3, 31);
  rect(ctx, C.white, 146, 124, 41, 2);
  // Vorhänge
  rect(ctx, C.ink, 139, 106, 55, 1);
  for (const x of [140, 187]) {
    rect(ctx, C.curtain, x, 107, 7, 39);
    rect(ctx, C.curtainDark, x + 2, 107, 1, 39);
    rect(ctx, C.curtainDark, x + 5, 107, 1, 39);
  }

  // Teppich
  rect(ctx, C.rug, 134, 167, 66, 5);
  rect(ctx, C.rugLight, 136, 168, 62, 1);
  rect(ctx, C.rugLight, 136, 170, 62, 1);

  // Sofa
  rect(ctx, C.ink, 141, 147, 52, 20);
  rect(ctx, C.sofaDark, 142, 148, 50, 9);
  rect(ctx, C.sofa, 143, 149, 23, 7);
  rect(ctx, C.sofa, 168, 149, 23, 7);
  rect(ctx, C.sofaLight, 142, 157, 50, 5);
  rect(ctx, C.sofaDark, 166, 157, 1, 5);
  rect(ctx, C.sofa, 142, 162, 50, 3);
  rect(ctx, C.sofaDark, 142, 152, 6, 13);
  rect(ctx, C.sofaDark, 186, 152, 6, 13);
  rect(ctx, C.ink, 144, 165, 2, 2);
  rect(ctx, C.ink, 188, 165, 2, 2);
  rect(ctx, C.yellow, 149, 152, 6, 5); // Kissen
  rect(ctx, '#c8b43c', 149, 156, 6, 1);

  drawSunlight(ctx, s);
  drawSprite(ctx, 'plant', 198, 146);

  // Wanduhr mit Spielzeit
  const cx = 213;
  const cy = 118;
  for (let dy = -7; dy <= 7; dy++) {
    const half = Math.round(Math.sqrt(49 - dy * dy));
    rect(ctx, C.ink, cx - half, cy + dy, half * 2 + 1, 1);
  }
  for (let dy = -6; dy <= 6; dy++) {
    const half = Math.round(Math.sqrt(36 - dy * dy));
    rect(ctx, C.white, cx - half, cy + dy, half * 2 + 1, 1);
  }
  for (let i = 0; i < 12; i += 3) {
    const a = (i / 12) * Math.PI * 2;
    rect(ctx, C.ink, cx + Math.round(Math.sin(a) * 5), cy - Math.round(Math.cos(a) * 5), 1, 1);
  }
  const total = CONFIG.day.startHour * 60 + s.minute;
  const hA = ((total / 60) % 12) / 12 * Math.PI * 2;
  const mA = ((total % 60) / 60) * Math.PI * 2;
  line(ctx, cx, cy, cx + Math.sin(mA) * 5, cy - Math.cos(mA) * 5, C.ink);
  line(ctx, cx, cy, cx + Math.sin(hA) * 3, cy - Math.cos(hA) * 3, C.red);

  if (s.gadgets.monitor) {
    drawSecondMonitor(ctx, s);
    return;
  }
  // Bild über dem Schreibtisch
  rect(ctx, C.ink, 261, 107, 28, 18);
  rect(ctx, C.woodLight, 262, 108, 26, 16);
  rect(ctx, C.sky[5], 264, 110, 22, 12);
  rect(ctx, C.grass, 264, 118, 22, 4);
  rect(ctx, '#8c8c9c', 267, 114, 6, 4);
  rect(ctx, '#8c8c9c', 269, 112, 2, 2);
  rect(ctx, C.white, 269, 112, 2, 1);
  rect(ctx, C.sun, 281, 111, 3, 3);
}

// Lichtfleck durchs Fenster: wandert im Lauf des Tages von rechts nach links
function drawSunlight(ctx, s) {
  const t = dayT(s);
  const strength = 0.10 + Math.sin(t * Math.PI) * 0.10;
  const baseX = 200 - t * 76;
  const lean = (0.5 - t) * 1.4; // morgens fallen die Strahlen nach rechts, abends nach links
  ctx.globalAlpha = strength;
  for (let y = 147; y < 174; y++) {
    rect(ctx, t > 0.85 ? '#fcc87c' : '#fff4b4', baseX + (y - 147) * lean, y, 30, 1);
  }
  ctx.globalAlpha = 1;
}

function drawEvening(ctx, s) {
  const ev = eveningAlpha(s) * 0.45;
  if (ev <= 0) return;
  ctx.globalAlpha = ev;
  rect(ctx, '#f08c4c', 16, 102, 288, 72);
  ctx.globalAlpha = 1;
}

// Zweiter Monitor am Wandarm, ersetzt das Bild
function drawSecondMonitor(ctx, s) {
  rect(ctx, C.ink, 272, 124, 2, 8); // Wandarm
  rect(ctx, C.ink, 268, 131, 10, 2);
  rect(ctx, C.ink, 259, 107, 32, 19);
  rect(ctx, C.bezel, 260, 108, 30, 17);
  drawScreen(ctx, s, { x: 262, y: 110, w: 26, h: 13 }, monitorContent(s));
}

// Saugroboter fährt im Wohnzimmer hin und her
function drawRobot(ctx, s) {
  const span = 70;
  const t = (s.anim * 10) % (span * 2);
  const x = 134 + (t < span ? t : span * 2 - t);
  rect(ctx, C.ink, x, 167, 10, 4);
  rect(ctx, '#4c4c5c', x + 1, 167, 8, 2);
  rect(ctx, '#8c8c9c', x + 1, 167, 8, 1);
  rect(ctx, Math.floor(s.anim * 2) % 2 ? C.green : '#1c7c24', x + 4, 168, 2, 1);
}

// Mhm-Bot auf einem kleinen Wandregal
function drawMhmBot(ctx, s) {
  rect(ctx, C.woodDark, 290, 127, 14, 2);
  rect(ctx, C.ink, 293, 118, 9, 9);
  rect(ctx, '#d8d8e0', 294, 119, 7, 7);
  rect(ctx, C.ink, 295, 121, 1, 1);
  rect(ctx, C.ink, 299, 121, 1, 1);
  const talking = s.kevin.call && Math.floor(s.anim * 3) % 2 === 0;
  rect(ctx, talking ? C.red : C.ink, 296, 124, 3, 1);
  if (talking) rect(ctx, C.red, 296, 123, 3, 1);
  rect(ctx, C.ink, 297, 116, 1, 2); // Antenne
  rect(ctx, C.red, 297, 115, 1, 1);
}

function line(ctx, x0, y0, x1, y1, color) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i++) {
    rect(ctx, color, x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, 1, 1);
  }
}

// ---- Schreibtisch ----

function drawChair(ctx) {
  rect(ctx, C.ink, 230, 141, 5, 24);
  rect(ctx, '#383838', 231, 142, 3, 22);
  rect(ctx, C.ink, 231, 162, 17, 4);
  rect(ctx, '#383838', 232, 163, 15, 2);
  rect(ctx, C.ink, 238, 166, 2, 2);
  rect(ctx, C.ink, 232, 168, 15, 1);
  rect(ctx, C.ink, 232, 169, 2, 1);
  rect(ctx, C.ink, 245, 169, 2, 1);
}

function drawDesk(ctx, s) {
  // Tisch
  rect(ctx, C.ink, 245, 149, 55, 5);
  rect(ctx, C.wood, 246, 150, 53, 3);
  rect(ctx, C.woodLight, 246, 150, 53, 1);
  rect(ctx, C.ink, 247, 154, 3, 12);
  rect(ctx, C.woodDark, 248, 154, 1, 12);
  rect(ctx, C.ink, 278, 154, 21, 11);
  rect(ctx, C.wood, 279, 154, 19, 10);
  rect(ctx, C.woodDark, 279, 159, 19, 1);
  rect(ctx, C.woodDark, 287, 156, 3, 1);
  rect(ctx, C.woodDark, 287, 161, 3, 1);
  rect(ctx, C.ink, 295, 165, 3, 1);

  // Laptop
  rect(ctx, C.ink, 255, 131, 26, 18);
  rect(ctx, C.bezel, 256, 132, 24, 16);
  const scr = { x: 258, y: 134, w: 20, h: 12 };
  drawScreen(ctx, s, scr, laptopContent(s));
  rect(ctx, C.ink, 253, 148, 30, 2);
  rect(ctx, C.steelDark, 254, 148, 28, 1);

  // Teams-Lämpchen am Laptop
  const teamsCol = s.teams.yellow ? (Math.floor(s.anim * 3) % 2 ? C.yellow : '#c8a428') : C.green;
  rect(ctx, teamsCol, 277, 132, 2, 1);

  if (s.gadgets.jiggler) {
    // Maus-Jiggler: wackelt die Maus, solange niemand am Laptop sitzt
    drawSprite(ctx, 'jiggler', 246, 147);
    const away = s.player.pose !== 'sit';
    const dx = away ? [0, 1, 0, -1][Math.floor(s.anim * 8) % 4] : 0;
    drawSprite(ctx, 'mouse', 247 + dx, 144);
  } else {
    // Tasse mit Dampf
    drawSprite(ctx, 'mug', 248, 145);
    if (Math.floor(s.anim * 1.5) % 2 === 0) rect(ctx, '#e8e8e8', 249, 142, 1, 2);
    else rect(ctx, '#e8e8e8', 250, 141, 1, 2);
  }

  drawSprite(ctx, 'lamp', 291, 132);

  // Handy (beim Telefonat in der Hand)
  if (!s.kevin.call) {
    if (s.kevin.ring) {
      const wobble = Math.floor(s.anim * 14) % 2 === 0 ? -1 : 1;
      drawSprite(ctx, 'phoneRing', 285 + wobble, 142);
      if (Math.floor(s.anim * 4) % 2 === 0) {
        rect(ctx, C.ink, 282, 143, 1, 3);
        rect(ctx, C.ink, 292, 143, 1, 3);
        rect(ctx, C.ink, 280, 142, 1, 5);
      }
    } else {
      drawSprite(ctx, 'phone', 285, 142);
    }
  }
}

// Was zeigt der Laptop? Mit zweitem Monitor läuft das Spiel dort, der Laptop zeigt Arbeit.
function laptopContent(s) {
  const p = s.player;
  if (p.pose !== 'sit') return offline(s) ? 'offline' : 'saver';
  const gaming = p.deskMode === 'game';
  if (s.kevin.call && !(s.gadgets.mhm && gaming)) return 'call';
  if (offline(s)) return 'offline';
  if (gaming && !s.gadgets.monitor) return 'game';
  return 'work';
}

function monitorContent(s) {
  const p = s.player;
  if (p.pose !== 'sit') return 'saver';
  if (p.deskMode !== 'game') return 'off';
  if (s.kevin.call && !s.gadgets.mhm) return 'off';
  return offline(s) ? 'offline' : 'game';
}

function drawScreen(ctx, s, r, content) {
  const a = s.anim;
  if (content === 'off') {
    rect(ctx, '#101418', r.x, r.y, r.w, r.h);
    return;
  }
  if (content === 'offline') {
    // kein Netz: WLAN-Symbol mit rotem Kreuz, daneben dreht sich der Ladekreis
    rect(ctx, '#202830', r.x, r.y, r.w, r.h);
    const icon = ['.#####.', '#.....#', '..###..', '.#...#.', '...#...'];
    const ix = r.x + 2;
    const iy = r.y + 3;
    icon.forEach((row, y) => [...row].forEach((c, x) => c === '#' && rect(ctx, '#8c9cac', ix + x, iy + y, 1, 1)));
    if (Math.floor(a * 3) % 2 === 0) {
      for (let i = 0; i < 3; i++) {
        rect(ctx, C.red, ix + 4 + i, iy + 3 + i, 1, 1);
        rect(ctx, C.red, ix + 6 - i, iy + 3 + i, 1, 1);
      }
    }
    const cx = r.x + 14;
    const cy = r.y + 5;
    const pts = [[0, -2], [2, 0], [0, 2], [-2, 0]];
    const on = Math.floor(a * 6) % 4;
    pts.forEach(([dx, dy], i) => rect(ctx, i === on ? C.white : '#4c5c6c', cx + dx, cy + dy, 1, 1));
    return;
  }
  if (content === 'call') {
    rect(ctx, '#1c5c2c', r.x, r.y, r.w, r.h);
    drawText(ctx, 'KEVIN', r.x + 1, r.y + 2, C.white);
    const dots = Math.floor(a * 2) % 4;
    for (let i = 0; i < dots; i++) rect(ctx, C.green, r.x + 3 + i * 3, r.y + 9, 1, 1);
    return;
  }
  if (content === 'saver') {
    // Bildschirmschoner
    rect(ctx, '#00003c', r.x, r.y, r.w, r.h);
    const bx = Math.floor((a * 6) % ((r.w - 2) * 2));
    const by = Math.floor((a * 4) % ((r.h - 2) * 2));
    const x = bx < r.w - 2 ? bx : (r.w - 2) * 2 - bx;
    const y = by < r.h - 2 ? by : (r.h - 2) * 2 - by;
    rect(ctx, C.yellow, r.x + x, r.y + y, 2, 2);
    return;
  }
  if (content === 'work') {
    // Tabellenkalkulation
    rect(ctx, C.white, r.x, r.y, r.w, r.h);
    rect(ctx, '#2c4ca8', r.x, r.y, r.w, 2);
    for (let y = r.y + 4; y < r.y + r.h; y += 2) rect(ctx, '#c8d0dc', r.x, y, r.w, 1);
    for (let x = r.x + 4; x < r.x + r.w; x += 5) rect(ctx, '#c8d0dc', x, r.y + 2, 1, r.h - 2);
    const filled = Math.floor(a * 3) % 16;
    for (let i = 0; i < filled; i++) {
      rect(ctx, '#3c7c3c', r.x + 1 + (i % 4) * 5, r.y + 3 + Math.floor(i / 4) * 2, 3, 1);
    }
    if (Math.floor(a * 3) % 2 === 0) rect(ctx, C.ink, r.x + 1 + (filled % 4) * 5, r.y + 3 + Math.floor(filled / 4) * 2, 1, 1);
    return;
  }
  // Spiel: kleiner Weltraum-Shooter
  rect(ctx, '#000000', r.x, r.y, r.w, r.h);
  for (let i = 0; i < 7; i++) {
    const sx = (((i * 37) - a * (8 + i * 2)) % r.w + r.w) % r.w;
    rect(ctx, i % 2 ? '#7c7c7c' : C.white, r.x + sx, r.y + ((i * 5) % r.h), 1, 1);
  }
  const shipY = r.y + 5 + Math.round(Math.sin(a * 3) * 3);
  rect(ctx, '#54fcfc', r.x + 2, shipY, 3, 2);
  rect(ctx, '#54fcfc', r.x + 5, shipY + 1, 1, 1);
  if (Math.floor(a * 4) % 3 === 0) rect(ctx, C.yellow, r.x + 6, shipY + 1, 6, 1);
  for (let i = 0; i < 3; i++) {
    const ex = (((r.w + 4) - ((a * 7 + i * 9) % (r.w + 4))) | 0) - 2;
    const ey = r.y + 2 + ((i * 4 + Math.floor(a)) % (r.h - 3));
    if (ex > 7 && ex < r.w - 1) rect(ctx, i === 1 ? '#fc54fc' : C.red, r.x + ex, ey, 2, 2);
  }
  if (Math.floor(a * 5) % 9 === 0) rect(ctx, C.orange, r.x + 12, r.y + 4, 3, 3);
}

// ---- Figur ----

function drawPlayer(ctx, s) {
  const p = s.player;
  const top = FLOOR_Y - FIG_H + 1;
  const flip = p.facing < 0;
  if (p.pose === 'sit') {
    drawSprite(ctx, 'sit', p.x, top, false);
    if (s.kevin.call) {
      // Handy am Ohr
      rect(ctx, C.ink, p.x + 6, top + 10, 2, 5);
      rect(ctx, PAL.s, p.x + 6, top + 15, 2, 2);
    }
    return;
  }
  if (p.pose === 'walk') {
    const frame = ['walkA', 'stand', 'walkB', 'stand'][Math.floor(p.walkDist / 8) % 4];
    drawSprite(ctx, frame, p.x, top, flip);
    return;
  }
  const bob = (p.activity === 'chore' || p.activity === 'fix') && Math.floor(s.anim * 3) % 2 === 0 ? 1 : 0;
  drawSprite(ctx, 'stand', p.x, top + bob, flip);
}

// ---- Bedienelemente in der Spielwelt ----

function bar(ctx, x, y, w, h, frac, color) {
  rect(ctx, C.ink, x - 1, y - 1, w + 2, h + 2);
  rect(ctx, '#3c3c3c', x, y, w, h);
  rect(ctx, color, x, y, Math.max(0, Math.round(w * frac)), h);
}

function drawWorldUI(ctx, s, hover) {
  const k = s.kevin;
  const p = s.player;
  const blink = Math.floor(s.anim * 2) % 2 === 0;

  // Haushalt meldet sich
  const d = s.tasks.dish;
  const atDish = p.activity === 'chore' && (p.chore === 'dish' || p.chore === 'load');
  if (d.open > 0 && !atDish) {
    const r = UI.dishBubble;
    if (d.deadline != null) {
      bubble(ctx, r, 59, 3);
      drawTextCentered(ctx, 'PIEP!', r.x + r.w / 2, r.y + 2, blink ? C.red : C.ink);
      const left = (d.deadline - s.minute) / CONFIG.chores.dish.dirtyAfter;
      bar(ctx, r.x + 3, r.y + 9, r.w - 6, 2, left, left < 0.35 ? C.red : C.orange);
    } else if (blink) {
      bubble(ctx, { ...r, y: r.y + 5, h: 9 }, 59, 3);
      drawTextCentered(ctx, 'PIEP!', r.x + r.w / 2, r.y + 7, C.red);
    }
  } else if (d.runEnd != null) {
    const r = UI.dishBubble;
    bubble(ctx, r, 59, 3);
    drawTextCentered(ctx, 'SPÜLT', r.x + r.w / 2, r.y + 2, C.ink);
    const done = 1 - (d.runEnd - s.minute) / CONFIG.chores.dish.runTime;
    bar(ctx, r.x + 3, r.y + 9, r.w - 6, 2, done, C.sofa);
  }
  const w = s.tasks.wash;
  if (w.open > 0 && !(p.activity === 'chore' && p.chore === 'wash')) {
    const r = UI.washBubble;
    if (w.stinky) {
      if (blink) {
        bubble(ctx, r, 107, 3);
        drawTextCentered(ctx, 'STINKT!', r.x + r.w / 2, r.y + 4, '#3c8c1c');
      }
    } else {
      bubble(ctx, r, 107, 3);
      drawTextCentered(ctx, 'FERTIG!', r.x + r.w / 2, r.y + 2, C.ink);
      const left = (w.deadline - s.minute) / CONFIG.chores.wash.stinkAfter;
      bar(ctx, r.x + 3, r.y + 9, r.w - 6, 2, left, left < 0.35 ? C.red : C.orange);
    }
  }

  // Fortschritt bei Hausarbeit, Router-Neustart und Paket
  if (p.activity === 'chore' && p.chore) {
    bar(ctx, p.x - 3, 126, 20, 3, choreProgress(s), C.green);
  }
  if (p.activity === 'fix' && p.fix) {
    bar(ctx, p.x - 3, 126, 20, 3, fixProgress(s), C.green);
  }

  // WLAN weg: Router meldet sich
  if (offline(s) && !(p.activity === 'fix' && p.fix === 'router')) {
    const r = UI.routerBubble;
    bubble(ctx, r, 26, 3);
    drawTextCentered(ctx, 'WLAN WEG!', r.x + r.w / 2, r.y + 2, blink ? C.red : C.ink);
  }

  // Paketbote klingelt
  const pc = s.parcel;
  if (pc.ring && !(p.activity === 'fix' && p.fix === 'door')) {
    const r = UI.doorBubble;
    bubble(ctx, r, 18, 3);
    const ding = Math.floor(s.anim * 2) % 2 === 0;
    drawTextCentered(ctx, 'DING', r.x + r.w / 2, r.y + 2, ding ? C.red : C.ink);
    drawTextCentered(ctx, 'DONG!', r.x + r.w / 2, r.y + 8, ding ? C.ink : C.red);
    const coming = headingToDoor(s);
    const left = coming ? 1 : (pc.ring.end - s.minute) / CONFIG.parcel.waitTime;
    bar(ctx, r.x + 3, r.y + 14, r.w - 6, 1, left, coming ? C.sofa : left < 0.35 ? C.red : C.orange);
  }

  // Motivationsschub: kleines Herz über dem Kopf
  if (boostActive(s) && Math.floor(s.anim * 1.2) % 3 !== 0) {
    drawSprite(ctx, 'heartSmall', p.x + 6, FLOOR_Y - FIG_H - 4 + (p.pose === 'sit' ? 6 : 0));
  }

  // Angenommen, Kevin wartet, bis du am Schreibtisch bist
  if (k.ring && k.ring.accepted) {
    const r = UI.ringBubble;
    bubble(ctx, r, 287, 4);
    drawTextCentered(ctx, 'KEVIN', r.x + r.w / 2, r.y + 2, C.ink);
    const left = (k.ring.end - s.minute) / CONFIG.kevin.ringTime;
    bar(ctx, r.x + 3, r.y + 9, r.w - 6, 2, left, left < 0.35 ? C.red : C.sofa);
  }

  // Auswahl erscheint sofort beim Klingeln
  if (choiceOpen(s)) {
    const r = UI.choice;
    bubble(ctx, r, 287, 3, C.uiFace);
    drawText(ctx, 'KEVIN RUFT AN', r.x + 4, r.y + 3, C.ink);
    const left = (k.ring.end - s.minute) / CONFIG.kevin.ringTime;
    bar(ctx, r.x + 4, r.y + 10, r.w - 8, 2, left, left < 0.35 ? C.red : C.orange);
    bevel(ctx, UI.accept, hover === 'accept' ? '#9cf09c' : '#7cd47c');
    drawTextCentered(ctx, 'ANNEHMEN', UI.accept.x + UI.accept.w / 2, UI.accept.y + 4, C.ink);
    bevel(ctx, UI.decline, hover === 'decline' ? '#f8a0a0' : '#e07c7c');
    drawTextCentered(ctx, 'WEGDRÜCKEN', UI.decline.x + UI.decline.w / 2, UI.decline.y + 4, C.ink);
  }

  // Telefonat läuft
  if (k.call) {
    const r = UI.callBubble;
    bubble(ctx, r, 241, 6);
    drawTextCentered(ctx, KEVIN_LINES[k.call.line], r.x + r.w / 2, r.y + 3, C.ink);
    bar(ctx, r.x + 4, r.y + 11, r.w - 8, 2, k.call.remaining / k.call.total, C.sofa);
    bevel(ctx, UI.hangup, hover === 'hangup' ? '#f8a0a0' : '#e07c7c');
    drawTextCentered(ctx, 'AUFLEGEN', UI.hangup.x + UI.hangup.w / 2, UI.hangup.y + 3, C.ink);
    if (s.gadgets.mhm && Math.floor(s.anim * 1.5) % 2 === 0) {
      const b = { x: 282, y: 104, w: 22, h: 9 };
      bubble(ctx, b, 297, 3);
      drawTextCentered(ctx, 'MHM.', b.x + b.w / 2, b.y + 2, C.ink);
    }
  }
}

function drawHover(ctx, id) {
  const r = hoverRect(id);
  if (!r) return;
  const L = 4;
  const x0 = r.x - 1;
  const y0 = r.y - 1;
  const x1 = r.x + r.w;
  const y1 = r.y + r.h;
  const col = C.yellow;
  rect(ctx, col, x0, y0, L, 1);
  rect(ctx, col, x0, y0, 1, L);
  rect(ctx, col, x1 - L + 1, y0, L, 1);
  rect(ctx, col, x1, y0, 1, L);
  rect(ctx, col, x0, y1, L, 1);
  rect(ctx, col, x0, y1 - L + 1, 1, L);
  rect(ctx, col, x1 - L + 1, y1, L, 1);
  rect(ctx, col, x1, y1 - L + 1, 1, L);
}

function drawFloaters(ctx, s) {
  for (const f of s.floaters) {
    const life = 1.6;
    ctx.globalAlpha = f.age > life - 0.4 ? Math.max(0, (life - f.age) / 0.4) : 1;
    const w = textWidth(f.text);
    const x = Math.max(2, Math.min(W - w - 2, f.x - w / 2));
    drawText(ctx, f.text, x, f.y - f.age * 10, f.color, { shadow: C.ink });
  }
  ctx.globalAlpha = 1;
}

function drawPause(ctx, view) {
  const txt = 'PAUSE';
  const w = textWidth(txt, 2);
  const cx = view.x + view.w / 2;
  const y = view.y === 0 ? 4 : view.y + 22; // am Handy unter dem Anzeigen-Band
  rect(ctx, C.ink, cx - w / 2 - 6, y, w + 12, 16);
  drawText(ctx, txt, cx - w / 2, y + 3, C.yellow, { scale: 2 });
}

// ---- Logo für den Startscreen ----

const L = (s) => s.split(' ');
const LOGO_FONT = {
  H: L('#...# #...# #...# ##### #...# #...# #...#'),
  O: L('.###. #...# #...# #...# #...# #...# .###.'),
  M: L('#...# ##.## #.#.# #.#.# #...# #...# #...#'),
  E: L('##### #.... #.... ####. #.... #.... #####'),
  F: L('##### #.... #.... ####. #.... #.... #....'),
  I: L('.###. ..#.. ..#.. ..#.. ..#.. ..#.. .###.'),
  C: L('.###. #...# #.... #.... #.... #...# .###.'),
  S: L('.#### #.... #.... .###. ....# ....# ####.'),
  U: L('#...# #...# #...# #...# #...# #...# .###.'),
  L: L('#.... #.... #.... #.... #.... #.... #####'),
  A: L('.###. #...# #...# ##### #...# #...# #...#'),
  T: L('##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..'),
  R: L('####. #...# #...# ####. #.#.. #..#. #...#'),
};

export function drawLogo(cv) {
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#000';
  g.fillRect(0, 0, cv.width, cv.height);

  // Text mit Farbverlauf Zeile für Zeile, eigene 5×7-Pixelschrift fürs Logo
  const scale = 2;
  const wordWidth = (str) => (str.length * 6 - 1) * scale;
  const drawWord = (str, x, y, colorOfRow) => {
    let cx = x;
    for (const ch of str) {
      const rows = LOGO_FONT[ch];
      rows.forEach((row, ry) => {
        g.fillStyle = colorOfRow(ry);
        [...row].forEach((px, rx) => {
          if (px === '#') g.fillRect(cx + rx * scale, y + ry * scale, scale, scale);
        });
      });
      cx += 6 * scale;
    }
  };
  const gradientText = (str, y, colors, shadow) => {
    const x = Math.round((cv.width - wordWidth(str)) / 2);
    drawWord(str, x + 2, y + 2, () => shadow);
    drawWord(str, x, y, (ry) => colors[ry]);
  };
  gradientText('HOMEOFFICE', 3, ['#fcf47c', '#fce454', '#fccc3c', '#fcac34', '#fc8c2c', '#f06c2c', '#e04c2c'], '#5c1c6c');
  gradientText('SIMULATOR', 22, ['#dcfcfc', '#9cecfc', '#6cdcfc', '#3cbcf4', '#2c9cec', '#2c7cdc', '#2c5cc4'], '#1c2c6c');

  // kleine Szene: Figur am Schreibtisch, Spiel leuchtet auf dem Laptop
  const baseY = 84;
  g.fillStyle = '#3c2c1c';
  g.fillRect(28, baseY - 1, 84, 1);
  g.fillStyle = C.ink;
  g.fillRect(44, baseY - 26, 5, 24); // Stuhllehne
  g.fillStyle = '#383838';
  g.fillRect(45, baseY - 25, 3, 22);
  g.fillRect(45, baseY - 6, 15, 2);
  g.fillStyle = C.wood;
  g.fillRect(62, baseY - 18, 40, 3); // Tisch
  g.fillStyle = C.woodDark;
  g.fillRect(63, baseY - 15, 2, 14);
  g.fillRect(98, baseY - 15, 2, 14);
  g.fillStyle = C.bezel;
  g.fillRect(70, baseY - 34, 24, 16); // Laptop
  g.fillStyle = '#000';
  g.fillRect(72, baseY - 32, 20, 12);
  g.fillStyle = '#54fcfc';
  g.fillRect(74, baseY - 27, 3, 2);
  g.fillStyle = C.yellow;
  g.fillRect(78, baseY - 26, 6, 1);
  g.fillStyle = C.red;
  g.fillRect(87, baseY - 29, 2, 2);
  g.fillStyle = '#fc54fc';
  g.fillRect(86, baseY - 24, 2, 2);
  g.fillStyle = C.steelDark;
  g.fillRect(68, baseY - 19, 28, 1);
  g.drawImage(spriteCanvas('sit', false), 48, baseY - 40);
}

// ---- Feierabend-Szene: Haussegen 100, die Frau kommt nach Hause ----

const ease = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, f) => a + (b - a) * ease(f);

// ein aufsteigendes Herz; age 0–1
function floatHeart(ctx, x, y, age, big) {
  if (age < 0 || age > 1) return;
  ctx.globalAlpha = age > 0.7 ? (1 - age) / 0.3 : 1;
  drawSprite(ctx, big ? 'heart' : 'heartSmall', Math.round(x + Math.sin(age * 6) * 2), Math.round(y - age * 22));
  ctx.globalAlpha = 1;
}

function drawCutscene(ctx, s) {
  const t = s.cutscene.t;
  const top = FLOOR_Y - FIG_H + 1;

  // Haustür links geht auf
  if (t < 3) {
    rect(ctx, C.ink, 8, 129, 10, 38);
    rect(ctx, '#fcf0a0', 9, 130, 8, 36);
  }

  // sie kommt herein
  const wx = lerp(-4, 148, t / 2.6);
  const wWalk = t < 2.6 && Math.floor(t * 7) % 2 === 0;
  drawSprite(ctx, wWalk ? 'wifeWalk' : 'wifeStand', wx, top, false);

  // er steht vom Schreibtisch auf und geht ihr entgegen
  if (t < 0.8) {
    drawSprite(ctx, 'sit', 234, top, false);
  } else {
    const px = lerp(234, 164, (t - 0.8) / 1.8);
    const walking = t < 2.6;
    const frame = walking ? ['walkA', 'stand', 'walkB', 'stand'][Math.floor(t * 7) % 4] : 'stand';
    drawSprite(ctx, frame, px, top, true);
  }

  // Begrüßung
  if (t > 1.2 && t < 3.2) {
    const bw = textWidth('HALLO SCHATZ!') + 8;
    const b = { x: Math.round(wx + 7 - bw / 2), y: 118, w: bw, h: 9 };
    bubble(ctx, b, wx + 9, 3);
    drawTextCentered(ctx, 'HALLO SCHATZ!', b.x + b.w / 2, b.y + 2, C.ink);
  }

  // Herzchen zwischen den beiden
  for (let i = 0; i < 4; i++) floatHeart(ctx, 157 + (i % 2) * 4, 128, (t - 2.8 - i * 0.5) / 1.6, i % 2 === 0);

  // abblenden
  const dark = ease((t - 4.8) / 1.0) * 0.93;
  if (dark > 0) {
    ctx.globalAlpha = dark;
    rect(ctx, '#05030c', 0, 0, W, H);
    ctx.globalAlpha = 1;
  }

  // im Dunkeln: noch mehr Herzchen
  for (let i = 0; i < 16; i++) {
    const start = 5.6 + i * 0.2;
    const x = 136 + ((i * 37) % 64);
    const y = 150 + ((i * 13) % 14);
    floatHeart(ctx, x, y, (t - start) / 1.8, i % 3 !== 1);
  }

  // Bildunterschrift
  if (t < 2.4) drawTextCentered(ctx, 'FEIERABEND. SIE KOMMT NACH HAUSE …', 160, 104, C.white, { shadow: C.ink });
  if (t > 7.6) drawTextCentered(ctx, 'GUTE NACHT ♥', 160, 104, '#fc6c8c', { shadow: C.ink });
}

// ---- Gesamtbild ----

// view: sichtbarer Ausschnitt (am Handy ohne Himmel und Dach)
export function render(ctx, s, hover, view = { x: 0, y: 0, w: W, h: H }) {
  ctx.imageSmoothingEnabled = false;
  drawSky(ctx, s);
  drawGround(ctx);
  drawHouse(ctx, s);
  drawInterior(ctx);
  drawKitchen(ctx, s);
  drawWasher(ctx, s);
  drawLiving(ctx, s);
  drawDoor(ctx, s);
  if (s.gadgets.robot) drawRobot(ctx, s);
  if (s.gadgets.mhm) drawMhmBot(ctx, s);
  drawChair(ctx);
  drawDesk(ctx, s);
  if (s.cutscene) {
    drawEvening(ctx, s);
    drawCutscene(ctx, s);
    return;
  }
  drawPlayer(ctx, s);
  drawEvening(ctx, s);
  if (s.phase === 'playing' && hover && ['desk', 'dish', 'wash', 'router', 'door'].includes(hover)) drawHover(ctx, hover);
  drawWorldUI(ctx, s, hover);
  drawFloaters(ctx, s);
  if (s.phase === 'playing' && s.paused) drawPause(ctx, view);
}
