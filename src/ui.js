// HTML-Oberfläche rund um den Canvas: Uhr, Geschwindigkeit, Balken, Fenster
import { CONFIG, PROMOTION, careerStep, friendGoal } from './config.js';
import { clockText } from './state.js';

const $ = (id) => document.getElementById(id);
let els = null;
const last = {};

export function initUI(handlers) {
  els = {
    day: $('day'),
    clock: $('clock'),
    money: $('money'),
    rank: $('rank'),
    career: $('career'),
    teams: $('teams'),
    pause: $('btn-pause'),
    speeds: [1, 2, 3].map((n) => $(`btn-speed-${n}`)),
    suspBar: $('susp-fill'),
    suspVal: $('susp-val'),
    suspTrend: $('susp-trend'),
    suspBox: $('susp-box'),
    harmBar: $('harm-fill'),
    harmVal: $('harm-val'),
    harmTrend: $('harm-trend'),
    harmBox: $('harm-box'),
    zockBar: $('zock-fill'),
    zockVal: $('zock-val'),
    zockGoal: $('zock-goal'),
    zockGoalC: $('zock-goal-c'),
    zockTrend: $('zock-trend'),
    zockBox: $('zock-box'),
    status: $('status'),
    overlay: $('overlay'),
  };
  els.mute = $('btn-mute');
  els.speedCycle = $('btn-speed-cycle');
  els.fs = $('btn-fs');
  els.pause.addEventListener('click', handlers.onPause);
  els.mute.addEventListener('click', handlers.onMute);
  els.speedCycle.addEventListener('click', handlers.onSpeedCycle);
  els.fs.addEventListener('click', handlers.onFullscreen);
  els.fs.hidden = !handlers.fullscreen;
  els.speeds.forEach((b, i) => b.addEventListener('click', () => handlers.onSpeed(i + 1)));
}

function set(key, el, prop, value) {
  if (last[key] === value) return;
  last[key] = value;
  if (prop === 'text') el.textContent = value;
  else if (prop === 'height') el.style.setProperty('--v', value);
  else if (prop === 'class') el.className = value;
}

const trendSymbol = (rate) => (rate > 0.05 ? '▲' : rate < -0.05 ? '▼' : '•');
const euro = (n) => `${n.toLocaleString('de-DE')} €`;

export function updateUI(s, meta, rankName, careerName, behind) {
  set('day', els.day, 'text', String(s.day));
  set('career', els.career, 'text', careerName);
  set('rank', els.rank, 'text', rankName);
  set('clock', els.clock, 'text', clockText(s.minute));
  set('money', els.money, 'text', euro(meta.money));

  const away = s.player.pose !== 'sit';
  const teamsText = s.teams.yellow ? 'Abwesend' : away && s.gadgets.jiggler ? 'Grün (Jiggler)' : 'Verfügbar';
  set('teams', els.teams, 'text', teamsText);
  set('teamsC', els.teams, 'class', 'teams ' + (s.teams.yellow ? 'yellow' : 'green'));

  const playing = s.phase === 'playing';
  set('pause', els.pause, 'class', 'btn' + (playing && s.paused ? ' pressed' : ''));
  set('speedCycle', els.speedCycle, 'text', ['▶', '▶▶', '▶▶▶'][s.speed - 1]);
  els.speeds.forEach((b, i) =>
    set(`sp${i}`, b, 'class', 'btn' + (s.speed === i + 1 && !(playing && s.paused) ? ' pressed' : '')),
  );

  const susp = Math.round(s.suspicion);
  const harm = Math.round(s.harmony);
  set('suspBar', els.suspBar, 'height', `${s.suspicion}%`);
  set('suspVal', els.suspVal, 'text', String(susp));
  set('suspTrend', els.suspTrend, 'text', trendSymbol(s.trend.suspicion));
  set('suspTrendC', els.suspTrend, 'class', 'trend ' + (s.trend.suspicion > 0.05 ? 'bad' : s.trend.suspicion < -0.05 ? 'good' : ''));
  set('suspBox', els.suspBox, 'class', 'meter' + (susp >= 80 ? ' danger' : ''));

  set('harmBar', els.harmBar, 'height', `${s.harmony}%`);
  set('harmVal', els.harmVal, 'text', String(harm));
  set('harmTrend', els.harmTrend, 'text', trendSymbol(s.trend.harmony));
  set('harmTrendC', els.harmTrend, 'class', 'trend ' + (s.trend.harmony < -0.05 ? 'bad' : s.trend.harmony > 0.05 ? 'good' : ''));
  set('harmBox', els.harmBox, 'class', 'meter' + (harm <= 20 ? ' danger' : ''));

  // Zockleiste: füllt sich bis zum Tagesziel der Freunde, sinkt nie
  const pts = Math.floor(s.points);
  const done = pts >= s.goal;
  const gaining = s.player.activity === 'game' || (s.player.activity === 'call' && s.gadgets.mhm && s.player.deskMode === 'game');
  set('zockBar', els.zockBar, 'height', `${Math.min(100, (pts / s.goal) * 100)}%`);
  set('zockVal', els.zockVal, 'text', String(pts));
  set('zockGoal', els.zockGoal, 'text', String(s.goal));
  set('zockGoalC', els.zockGoalC, 'text', String(s.goal));
  set('zockTrend', els.zockTrend, 'text', done ? '✓' : gaining && playing ? '▲' : '•');
  set('zockTrendC', els.zockTrend, 'class', 'trend ' + (done || (gaining && playing) ? 'good' : ''));
  set('zockBox', els.zockBox, 'class', 'meter' + (done ? ' done' : behind && playing ? ' danger' : ''));
}

export function setMuteButton(muted) {
  els.mute.textContent = muted ? '♪ Aus' : '♪ An';
  els.mute.title = muted ? 'Ton einschalten (M)' : 'Ton ausschalten (M)';
  els.mute.className = 'btn mute' + (muted ? ' pressed' : '');
}

export function setStatus(text) {
  set('status', els.status, 'text', text);
}

// ---- Fenster ----

// buttons: [{ text, onClick, primary }]
function showWindow({ title, body, buttons, variant = '', onShopBuy }) {
  els.overlay.innerHTML = `
    <div class="window ${variant}" role="dialog" aria-label="${title}">
      <div class="titlebar">${title}</div>
      <div class="body">${body}</div>
      <div class="actions">${buttons
        .map((b, i) => `<button class="btn big${b.primary ? '' : ' secondary'}" data-btn="${i}">${b.text}</button>`)
        .join('')}</div>
    </div>`;
  els.overlay.hidden = false;
  els.overlay.querySelectorAll('[data-btn]').forEach((el) =>
    el.addEventListener('click', () => {
      hideWindow();
      buttons[Number(el.dataset.btn)].onClick();
    }),
  );
  els.overlay.querySelectorAll('[data-buy]').forEach((el) =>
    el.addEventListener('click', () => onShopBuy && onShopBuy(el.dataset.buy)),
  );
}

export function hideWindow() {
  els.overlay.hidden = true;
  els.overlay.innerHTML = '';
}

function boardHtml(g) {
  const head = g.rank.next
    ? `Noch ${g.rank.toNext.toLocaleString('de-DE')} Zockpunkte bis ${g.rank.next}`
    : 'Höchster Rang erreicht';
  return `
    <div class="board">
      <div class="shop-head">Pixel Legends – Freunde <span>Dein Rang: <b>${g.rank.name}</b></span></div>
      ${g.board
        .map(
          (r, i) => `<div class="board-row${r.me ? ' me' : ''}"><span>${i + 1}. ${r.name}</span>
          <span class="rank-name">${r.rank}</span><span class="num">${r.points.toLocaleString('de-DE')}</span></div>`,
        )
        .join('')}
      <div class="shop-note">${head}</div>
    </div>`;
}

function commentHtml(gaming) {
  if (!gaming) return '';
  const up = gaming.rankUp ? `<div class="rankup">Aufstieg: ${gaming.rank.name}!</div>` : '';
  return `${up}<div class="chat"><span>Gruppenchat</span> ${gaming.comment}</div>`;
}

// Karriere-Fortschritt: Stufe, gute Tage bis zur nächsten Beförderung
function careerHtml(c) {
  if (!c) return '';
  const promo = c.promoted
    ? `<div class="promo">Beförderung: ${c.from} → ${c.name}! Gehalt jetzt ${euro(c.salary)} pro Tag, dafür schaut der Chef genauer hin.</div>`
    : '';
  if (c.top) return `${promo}<p class="center">Du bist <b>${c.name}</b>. Ganz oben angekommen.</p>`;
  const boxes = Array.from({ length: c.need }, (_, i) => `<span class="${i < c.goodDays ? 'done' : ''}"></span>`).join('');
  const left = c.need - c.goodDays;
  const today = c.promoted ? '' : c.good ? 'Guter Tag! ' : `Kein guter Tag (Chef-Verdacht ab ${PROMOTION.goodDayMaxSuspicion}). `;
  return `${promo}<p class="center">${today}<b>${c.name}</b>: noch ${left} ${left === 1 ? 'guter Tag' : 'gute Tage'} bis ${c.next}</p>
    <div class="ladder" aria-hidden="true">${boxes}</div>`;
}

// Haussegen 100 zum Feierabend: Motivationsschub am nächsten Morgen
function loveHtml(r) {
  if (!r.loveNight) return '';
  const L = CONFIG.love;
  const until = CONFIG.day.startHour + L.boostMinutes / 60;
  const factor = String(L.workFactor).replace('.', ',');
  return `<div class="promo love">♥ Perfekter Feierabend! Morgen von ${CONFIG.day.startHour} bis ${until} Uhr bist du hochmotiviert: Arbeiten senkt den Chef-Verdacht ${factor}-mal so schnell.</div>`;
}

const row = (label, value, cls = '') => `<tr><td>${label}</td><td class="num ${cls}">${value}</td></tr>`;

function shopHtml(items, money) {
  return `
    <div class="shop">
      <div class="shop-head">Homeoffice einrichten <span>Kontostand: <b>${euro(money)}</b></span></div>
      ${items
        .map(
          (g) => `
        <div class="shop-item${g.owned ? ' owned' : ''}">
          <div class="shop-text"><b>${g.name}</b><br><small>${g.text}</small></div>
          ${
            g.owned
              ? '<span class="tag">vorhanden</span>'
              : `<button class="btn" data-buy="${g.id}" ${g.affordable ? '' : 'disabled'}>${euro(g.price)}</button>`
          }
        </div>`,
        )
        .join('')}
      <div class="shop-note">Gadgets bleiben dir auch nach einer Kündigung.</div>
    </div>`;
}

export function showIntro(info, onStart, onReset) {
  const T = CONFIG.teams;
  const resume = info.progress
    ? `<p class="resume">Weiter geht's: <b>Job ${info.job}, Tag ${info.day}</b> als <b>${info.career}</b> · Kontostand ${euro(info.money)}${
        info.gadgets.length ? ` · Im Homeoffice: ${info.gadgets.join(', ')}` : ''
      } · Rang: ${info.rank}</p>`
    : '';
  const buttons = [{ text: info.progress ? 'Weiterspielen' : 'Arbeitstag beginnen', onClick: onStart, primary: true }];
  if (info.progress) {
    buttons.push({ text: 'Neu anfangen', onClick: onReset });
    showWindow({
      title: 'Homeoffice Simulator – Prototyp',
      body: `${resume}
       <p>Zock genug für deine Freunde, ohne aufzufliegen. Heute erwarten sie <b>${friendGoal(info.day)} Zockpunkte</b>. Teams springt nach ${T.awayAfter} Minuten
       Abwesenheit auf Gelb. Gute Tage bringen dich die Karriereleiter hoch, und je höher du stehst, desto genauer schaut der Chef hin.</p>
       ${info.touch ? '<p>Antippen: hingehen und loslegen. Laptop antippen: Arbeiten/Zocken.</p>'
         : '<p><kbd>Leertaste</kbd> Pause, <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> Geschwindigkeit, <kbd>Tab</kbd> Arbeiten/Zocken, <kbd>A</kbd>/<kbd>W</kbd>/<kbd>X</kbd> Anruf.</p>'}`,
      buttons,
    });
    return;
  }
  showWindow({
    title: 'Homeoffice Simulator – Prototyp',
    body: `
     <p>Drei Leisten, drei Fronten: Arbeiten hält den <b class="red">Chef</b> ruhig, Haushalt den <b class="pink">Haussegen</b>,
     und fürs Ansehen bei deinen Freunden musst du jeden Tag genug <b class="green">zocken</b>. Deine Zockpunkte bringen dich im Online-Spiel
     <b>Pixel Legends</b> von Bronze bis Legende und an deinen Freunden vorbei. Jeder überstandene Tag bringt
     Gehalt (als Azubi ${euro(careerStep(0).salary)}), mit dem du dein Homeoffice ausbaust.
     Bei <b class="red">Chef-Verdacht 100</b> bist du gekündigt, bei <b class="pink">Haussegen 0</b> ist das Homeoffice vorbei,
     und verfehlst du das <b class="green">Zock-Tagesziel</b>, kündigst du selbst.
     Dann suchst du dir einen neuen Job. <b>Geld und Gadgets behältst du.</b></p>
     <ul>
       <li><b>Schreibtisch</b> anklicken: hinsetzen. <b>Laptop</b> anklicken oder <kbd>Tab</kbd>: zwischen Arbeiten und Zocken wechseln.</li>
       <li>Bist du länger als ${T.awayAfter} Minuten weg vom Laptop, springt <b>Teams auf Gelb</b> und der Chef wird schneller misstrauisch.</li>
       <li><b>Spülmaschine</b> oder <b>Waschmaschine piept</b>: hinklicken und ausräumen. Bleibt die Wäsche
       länger als ${CONFIG.chores.wash.stinkAfter} Minuten liegen, <b>stinkt sie</b> (Haussegen −${CONFIG.chores.wash.stinkPenalty}).</li>
       <li><b>Kevin ruft an</b>: direkt am Handy annehmen oder wegdrücken${info.touch ? '' : ' (<kbd>A</kbd> / <kbd>W</kbd>, auflegen <kbd>X</kbd>)'}. ${CONFIG.kevin.ringTime} Spielminuten Zeit.</li>
       <li><b>Zockleiste</b>: Deine Freunde erwarten jeden Tag ein <b>Tagesziel an Zockpunkten</b> (Tag 1: ${friendGoal(1)}, danach jeden Tag 10 % mehr).
       Schaffst du es bis 17 Uhr nicht, blamierst du dich so, dass du <b>selbst kündigst</b>.</li>
       <li><b>Karriereleiter</b>: Feierabend mit Chef-Verdacht unter ${PROMOTION.goodDayMaxSuspicion} ist ein guter Tag.
       Nach ein paar guten Tagen wirst du befördert: mehr Gehalt, aber der Chef schaut genauer hin.</li>
       <li>${info.touch ? 'Pause und Geschwindigkeit oben in der Leiste.' : '<kbd>Leertaste</kbd> Pause, <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> Geschwindigkeit.'} Befehle gehen auch in der Pause.</li>
     </ul>`,
    buttons,
  });
}

export function showResetConfirm(onYes, onNo) {
  showWindow({
    title: 'Neu anfangen?',
    body: '<p class="center">Kontostand, Gadgets, Rekorde und der laufende Job werden gelöscht.</p>',
    buttons: [
      { text: 'Ja, alles löschen', onClick: onYes, primary: true },
      { text: 'Abbrechen', onClick: onNo },
    ],
    variant: 'gameover',
  });
}

export function showDayEnd(r, gaming, shop, onBuy, onNext) {
  showWindow({
    title: `Feierabend – Tag ${r.day} geschafft`,
    body: `<p class="title-award">„${r.title}“</p>
     <p class="center">${r.text}</p>
     <table class="stats">
       ${row('Zockpunkte heute', `${r.points} <small>/ Ziel ${r.goal} ✓</small>` + (r.dayRecord ? ' <span class="record">NEU!</span>' : ''), 'big')}
       ${row('Chef-Verdacht', `${r.suspicion} <small>→ morgen früh ${r.nextSuspicion}</small>`, 'red')}
       ${row('Haussegen', `${r.harmony} <small>→ morgen früh ${r.nextHarmony}</small>`, 'pink')}
       ${row('Gehalt', `+${euro(r.salary)}`)}
     </table>
     <p class="center">Morgen erwarten deine Freunde <b class="green">${r.nextGoal} Zockpunkte</b>.</p>
     ${loveHtml(r)}
     ${careerHtml(r.career)}
     ${commentHtml(r.gaming)}
     <div class="panels">${boardHtml(gaming)}${shopHtml(shop.items, shop.money)}</div>`,
    buttons: [{ text: `Weiter zu Tag ${r.day + 1}`, onClick: onNext, primary: true }],
    onShopBuy: onBuy,
  });
}

export function showJobLost(info, r, records, gaming, shop, onBuy, onNext) {
  const kept = r.gadgets.length ? r.gadgets.join(', ') : 'noch keine Gadgets';
  showWindow({
    title: info.title,
    body: `<p class="title-award red">${info.headline}</p>
     <p class="center">${info.text}</p>
     <table class="stats">
       ${row('Job', `#${r.jobNumber}`)}
       ${row('Erreichte Stufe', r.reached)}
       ${row('Durchgehalten', `${r.daysSurvived} ${r.daysSurvived === 1 ? 'Tag' : 'Tage'}`)}
       ${row('Zockpunkte in diesem Job', r.jobPoints + (r.jobRecord ? ' <span class="record">NEU!</span>' : ''), 'big')}
       ${row('Längste Anstellung', `${records.longestJob} ${records.longestJob === 1 ? 'Tag' : 'Tage'}`)}
       ${row('Rekord pro Job', records.bestJobPoints)}
     </table>
     <p class="center kept">Das bleibt dir: <b>${euro(r.money)}</b>, ${kept} und dein Rang <b>${gaming.rank.name}</b>.
     Im neuen Job fängst du als <b>${r.startAs}</b> an.</p>
     ${commentHtml(r.gaming)}
     <div class="panels">${boardHtml(gaming)}${shopHtml(shop.items, shop.money)}</div>`,
    buttons: [{ text: 'Neuen Job suchen', onClick: onNext, primary: true }],
    variant: 'gameover',
    onShopBuy: onBuy,
  });
}
