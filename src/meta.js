// Roguelite-Schleife: Job über mehrere Tage, Gehalt, Shop, Kündigung, Spielstand
import { CONFIG, GADGETS, RANKS, FRIENDS, CAREER, PROMOTION, careerStep, friendGoal } from './config.js';
import { dayResult } from './state.js';

const VERSION = 1;

export function newMeta() {
  return {
    version: VERSION,
    money: 0,
    gadgets: {}, // { jiggler: true }
    job: freshJob(1, 0),
    jobsLost: 0,
    records: { longestJob: 0, bestJobPoints: 0, bestDayPoints: 0, bestLevel: 0 },
    rankPoints: 0, // alle Zockpunkte über alle Jobs: Gaming-Rang
    totalDays: 0, // gespielte Tage insgesamt, die Freunde zocken mit
  };
}

function freshJob(number, level) {
  return {
    number,
    day: 1,
    level, // Karrierestufe, Index in CAREER
    goodDays: 0, // gute Tage auf der aktuellen Stufe
    suspicion: CONFIG.start.suspicion,
    harmony: CONFIG.start.harmony,
    points: 0, // Zockpunkte in diesem Job
    boost: false, // Motivationsschub am nächsten Morgen
  };
}

// ---- Speichern im Browser (nur an Tagesgrenzen) ----

export function loadMeta() {
  try {
    const raw = localStorage.getItem(CONFIG.saveKey);
    if (!raw) return newMeta();
    const m = JSON.parse(raw);
    if (!m || m.version !== VERSION) return newMeta();
    const base = newMeta();
    return {
      ...base,
      ...m,
      gadgets: { ...m.gadgets },
      job: { ...base.job, ...m.job },
      records: { ...base.records, ...m.records },
    };
  } catch {
    return newMeta();
  }
}

export function saveMeta(m) {
  try {
    localStorage.setItem(CONFIG.saveKey, JSON.stringify(m));
  } catch {
    // Speichern nicht möglich, z. B. im privaten Modus
  }
}

export function hasProgress(m) {
  return m.job.day > 1 || m.job.number > 1 || m.job.level > 0 || m.money > 0 || Object.keys(m.gadgets).length > 0;
}

// Startwerte für den nächsten Tag
export function dayCarry(m) {
  return {
    day: m.job.day,
    level: m.job.level,
    suspicion: m.job.suspicion,
    harmony: m.job.harmony,
    gadgets: m.gadgets,
    boost: !!m.job.boost,
  };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Feierabend: Gehalt, Werte über Nacht, nächster Tag
export function finishDay(m, s) {
  const r = dayResult(s);
  const gaming = addGamingDay(m, r.points);
  const j = m.job;
  const salary = careerStep(j.level).salary;
  const dayRecord = r.points > m.records.bestDayPoints;
  const career = advanceCareer(m, r);

  m.money += salary;
  j.points += r.points;
  j.suspicion = Math.round(clamp(s.suspicion + CONFIG.overnight.suspicion, 0, 100));
  j.harmony = Math.round(clamp(s.harmony + CONFIG.overnight.harmony, 0, 100));
  j.boost = r.loveNight;
  const finishedDay = j.day;
  j.day += 1;

  m.records.bestDayPoints = Math.max(m.records.bestDayPoints, r.points);
  m.records.longestJob = Math.max(m.records.longestJob, finishedDay);
  m.records.bestJobPoints = Math.max(m.records.bestJobPoints, j.points);
  saveMeta(m);

  return {
    ...r,
    day: finishedDay,
    salary,
    money: m.money,
    nextSuspicion: j.suspicion,
    nextHarmony: j.harmony,
    nextGoal: friendGoal(j.day),
    dayRecord,
    gaming,
    career,
  };
}

// ---- Karriereleiter ----

// Infos zur aktuellen Stufe für die Anzeige
export function careerInfo(level, goodDays = 0) {
  const step = careerStep(level);
  const top = step.goodDays == null || level >= CAREER.length - 1;
  return {
    level,
    name: step.name,
    salary: step.salary,
    goodDays,
    need: top ? null : step.goodDays,
    next: top ? null : careerStep(level + 1).name,
    top,
  };
}

// Guten Tag zählen und ggf. befördern
function advanceCareer(m, r) {
  const j = m.job;
  const good = PROMOTION.isGoodDay(r);
  const before = careerInfo(j.level, j.goodDays);
  let promoted = false;
  if (good && !before.top) {
    j.goodDays += 1;
    if (j.goodDays >= before.need) {
      j.level += 1;
      j.goodDays = 0;
      promoted = true;
      m.records.bestLevel = Math.max(m.records.bestLevel, j.level);
    }
  }
  return { good, promoted, from: before.name, ...careerInfo(j.level, j.goodDays) };
}

// Kündigung: der Job ist weg, Geld und Gadgets bleiben
export function loseJob(m, s, reason) {
  const j = m.job;
  const todayPoints = Math.floor(s.points);
  const jobPoints = j.points + todayPoints;
  const daysSurvived = j.day - 1;
  const jobRecord = jobPoints > m.records.bestJobPoints;
  const gaming = addGamingDay(m, todayPoints, reason === 'friends' ? s.goal : null);

  m.records.bestJobPoints = Math.max(m.records.bestJobPoints, jobPoints);
  m.records.bestDayPoints = Math.max(m.records.bestDayPoints, todayPoints);
  m.jobsLost += 1;
  const reached = careerStep(j.level).name;
  const startLevel = Math.min(CAREER.length - 1, PROMOTION.newJobLevel(m.records.bestLevel));

  const summary = {
    reason,
    jobNumber: j.number,
    todayPoints,
    goal: s.goal,
    day: j.day,
    daysSurvived,
    jobPoints,
    jobRecord,
    money: m.money,
    gadgets: ownedGadgets(m),
    gaming,
    reached,
    startAs: careerStep(startLevel).name,
  };

  m.job = freshJob(j.number + 1, startLevel);
  saveMeta(m);
  return summary;
}

// ---- Shop ----

export function ownedGadgets(m) {
  return Object.keys(GADGETS).filter((id) => m.gadgets[id]).map((id) => GADGETS[id].name);
}

export function shopItems(m) {
  return Object.entries(GADGETS).map(([id, g]) => ({
    id,
    ...g,
    owned: !!m.gadgets[id],
    affordable: m.money >= g.price,
  }));
}

export function buy(m, id) {
  const g = GADGETS[id];
  if (!g || m.gadgets[id] || m.money < g.price) return false;
  m.money -= g.price;
  m.gadgets[id] = true;
  saveMeta(m);
  return true;
}

// ---- Gaming-Rang und Freunde ----

export function rankOf(points) {
  let i = 0;
  while (i + 1 < RANKS.length && points >= RANKS[i + 1].from) i++;
  const next = RANKS[i + 1] || null;
  return { index: i, name: RANKS[i].name, next: next ? next.name : null, toNext: next ? next.from - points : 0 };
}

function friendPoints(f, days) {
  return f.start + f.perDay * days;
}

// Rangliste mit dir und den Freunden, beste zuerst
export function leaderboard(m) {
  const rows = FRIENDS.map((f) => {
    const pts = friendPoints(f, m.totalDays);
    return { name: f.name, points: pts, rank: rankOf(pts).name, me: false };
  });
  rows.push({ name: 'Du', points: Math.floor(m.rankPoints), rank: rankOf(m.rankPoints).name, me: true });
  return rows.sort((a, b) => b.points - a.points);
}

// Tagespunkte gutschreiben, Rangaufstieg und überholte Freunde erkennen, Kommentar wählen
// missedGoal: Tagesziel, das verfehlt wurde (dann lästern die Freunde)
function addGamingDay(m, points, missedGoal = null) {
  const before = m.rankPoints;
  const beforeRank = rankOf(before);
  const aheadBefore = FRIENDS.filter((f) => friendPoints(f, m.totalDays) > before).map((f) => f.name);
  m.rankPoints += points;
  m.totalDays += 1;
  const afterRank = rankOf(m.rankPoints);
  const overtaken = aheadBefore.filter((n) => {
    const f = FRIENDS.find((x) => x.name === n);
    return friendPoints(f, m.totalDays) <= m.rankPoints;
  });
  const rankUp = afterRank.index > beforeRank.index;
  return { points, rank: afterRank, rankUp, overtaken, comment: missedGoal != null ? missedComment(points, missedGoal) : friendComment(points, rankUp, afterRank, overtaken) };
}

function pick(list, seed) {
  return list[seed % list.length];
}

function missedComment(points, goal) {
  return pick([
    `Dennis: ${points} von ${goal}? Kündig halt, dann hast du Zeit.`,
    `Mia: Wir haben auf dich gewartet. Ganze ${goal - points} Punkte haben gefehlt.`,
    'Tobi: Arbeit oder wir. Entscheide dich.',
  ], points);
}

function friendComment(points, rankUp, rank, overtaken) {
  const seed = Math.floor(points);
  if (overtaken.length) {
    return pick([
      `${overtaken[0]}: Hä?! Seit wann bist du besser als ich?`,
      `${overtaken[0]}: Arbeitest du eigentlich noch, oder nur noch Pixel Legends?`,
    ], seed);
  }
  if (rankUp) return pick([`Mia: ${rank.name}?! Respekt.`, `Dennis: ${rank.name}, nicht schlecht. Willkommen im Club.`], seed);
  if (points < 60) return pick(['Tobi: Warst du heute überhaupt online?', 'Dennis: Wir haben ohne dich verloren. Danke für nichts.'], seed);
  if (points >= 250) return pick(['Mia: Wie hast du bitte so viel Zeit?', 'Tobi: Carry-Modus heute. Läuft bei dir.'], seed);
  return pick(['Tobi: Morgen wieder Raid um zwei?', 'Mia: Solide Runde heute.', 'Dennis: Ganz okay. Für einen Anfänger.'], seed);
}
