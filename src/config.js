// Alle Balancing-Werte an einem Ort.
// Raten gelten pro Spielminute, Dauern sind in Spielminuten.
// Zum Nachjustieren reicht es, hier Zahlen zu ändern.

export const CONFIG = {
  day: {
    startHour: 8,
    endHour: 17,
    length: 540, // 8:00 bis 17:00
  },

  // Echtzeit-Millisekunden pro Spielminute für die Tasten 1, 2, 3
  speeds: { 1: 333, 2: 222, 3: 133 },
  speedNames: { 1: 'Langsam', 2: 'Normal', 3: 'Schnell' },
  defaultSpeed: 2, // "Normal": ein Tag dauert ca. 2 Minuten
  maxFrameMs: 100, // größere Sprünge (z. B. Tab im Hintergrund) werden gekappt

  walkPxPerMin: 36, // Laufen kostet Spielzeit: quer durch den Raum ca. 5 Min

  start: {
    suspicion: 20, // Chef-Verdacht 0–100, bei 100 Game Over
    harmony: 70, // Haussegen 0–100, bei 0 Game Over
    points: 0, // Zockpunkte
  },

  rates: {
    work: { suspicion: -0.5 },
    game: { suspicion: +0.6, points: 0.8 }, // Vorschlag (vorher +0,5 Verdacht und 1 Zockpunkt pro Minute)
    chore: { suspicion: +0.2 },
    idle: { suspicion: +0.375 }, // nichts tun oder laufen (Vorschlag, vorher +0,3)
    call: { suspicion: -0.3 }, // Telefonat mit Kevin sieht nach Arbeit aus
  },

  chores: {
    // Spülmaschine ist fertig. Wird sie nicht rechtzeitig ausgeräumt, stapelt sich dreckiges Geschirr in der Spüle.
    dish: {
      name: 'Spülmaschine ausräumen',
      duration: 10,
      harmony: 5,
      maxOpen: 1,
      dirtyAfter: 60, // Vorschlag: Spielminuten bis die Frau den Stapel in der Spüle sieht
      dirtyPenalty: 5, // Vorschlag: Haussegen-Verlust, wenn sie meckert
      stackLoads: 2, // so viele Ladungen dreckiges Geschirr stehen dann in der Spüle
      stackDecay: 0.1, // Vorschlag: Haussegen-Verlust pro Minute, bis alles gespült ist
      loadName: 'Spülmaschine einräumen',
      loadDuration: 8, // Vorschlag: Einräumen einer Ladung
      runTime: 30, // Vorschlag: so lange läuft die Spülmaschine
    },
    // Waschmaschine ist fertig und muss ausgeräumt werden, sonst stinkt die Wäsche
    wash: {
      name: 'Waschmaschine ausräumen',
      duration: 15,
      harmony: 5,
      maxOpen: 1,
      stinkAfter: 40, // Spielminuten bis die Wäsche stinkt (ca. 9 s auf Normal)
      stinkPenalty: 10, // Haussegen-Verlust, wenn sie stinkt
    },
  },

  tasks: {
    firstAt: [30, 60], // erste Aufgabe etwas früher, damit der Einstieg nicht leer ist
    interval: [60, 90], // danach alle 60–90 Spielminuten eine neue Aufgabe
    maxOpen: 3, // höchstens 3 gleichzeitig
    harmonyDecay: 0.1, // Haussegen-Verlust pro Minute und offener Aufgabe
  },

  // Störungen: Jede Störung hat "fromDay" = ab welchem Tag im Job sie vorkommt.
  // Die Liste aller Störungen steht als EVENTS in events.js.
  kevin: {
    fromDay: 1, // ab Tag 1
    calls: [2, 3], // Anrufe pro Tag
    earliest: 40, // frühestens 8:40
    latest: 480, // spätestens 16:00
    minGap: 80, // Mindestabstand zwischen zwei Anrufen
    ringTime: 30, // so lange klingelt das Handy (ca. 7 s auf Normal) (nach dem Annehmen wartet Kevin, bis du am Platz bist)
    talk: [15, 25], // so lange will Kevin reden
    declinePenalty: 10, // Wegdrücken oder verpassen
    hangupPenaltyPerMin: 0.5, // früher auflegen, pro restlicher Gesprächsminute
    lineEvery: 3, // alle 3 Spielminuten ein neuer Satz in der Sprechblase
  },

  // Störung: Das WLAN fällt aus (Vorschlag). Am Laptop geht weder Arbeiten noch Zocken,
  // Teams zeigt dich offline. Abhilfe: zum Router auf dem Kühlschrank laufen, aus- und einstecken.
  wifi: {
    fromDay: 3, // ab Tag 3 (Vorschlag)
    count: [0, 2], // Ausfälle pro Tag
    earliest: 60, // frühestens 9:00
    latest: 450, // spätestens 15:30
    minGap: 120, // Mindestabstand zwischen zwei Ausfällen
    fixTime: 4, // Router aus- und wieder einstecken
  },

  // Störung: Der Paketbote klingelt (Vorschlag). Wer nicht rechtzeitig an der Tür ist, bekommt Ärger.
  parcel: {
    fromDay: 2, // ab Tag 2 (Vorschlag)
    count: [1, 2], // Pakete pro Tag
    earliest: 30, // frühestens 8:30
    latest: 480, // spätestens 16:00
    minGap: 90,
    waitTime: 15, // so lange wartet der Bote vor der Tür (auf dem Weg zur Tür wartet er länger)
    signTime: 3, // Paket annehmen und unterschreiben
    missPenalty: 10, // Haussegen-Verlust, wenn er wieder fährt
  },

  // Ab dem Nachmittag vermisst dich die Familie: der Haussegen sinkt langsam (Vorschlag)
  afternoon: {
    from: 240, // ab 12:00 (Vorschlag, vorher 14:00)
    harmonyPerMin: 2 / 60, // 2 Punkte pro Spielstunde (Vorschlag, vorher 1,5)
  },

  // Feierabend mit Haussegen 100: kleine Szene, am nächsten Morgen Motivationsschub (Vorschlag)
  love: {
    harmony: 100, // so viel Haussegen braucht es um 17 Uhr
    boostMinutes: 120, // Schub gilt 8:00 bis 10:00
    workFactor: 1.5, // Arbeiten senkt den Chef-Verdacht 1,5-mal so schnell
    sceneSeconds: 9, // Länge der Szene in Echtzeit
  },

  // Freunde in Pixel Legends: Tagesziel an Zockpunkten (Vorschlag).
  // Wer es um 17 Uhr nicht geschafft hat, kündigt selbst, um mehr zocken zu können.
  friends: {
    goalBase: 120, // Tagesziel am ersten Tag eines Jobs (Vorschlag, vorher 100)
    goalGrowth: 1.25, // jeden Tag 25 % mehr (Vorschlag, vorher 10 %)
    goalRound: 5, // auf 5 Punkte gerundet
    warnShare: 0.5, // Warnung, sobald du mehr als die Hälfte der restlichen Zeit zocken müsstest
  },

  // Teams-Status: wer zu lange nicht am Laptop sitzt, wird gelb
  teams: {
    awayAfter: 5, // nach 5 Spielminuten weg vom Laptop springt Teams auf Gelb
    yellowSuspicion: 0.2, // zusätzlicher Chef-Verdacht pro Minute, solange gelb
  },

  // Roguelite: ein Job besteht aus vielen Tagen, bis zur Kündigung
  overnight: {
    suspicion: -25, // über Nacht beruhigt sich der Chef etwas
    harmony: +10, // Feierabend mit der Familie
  },

  saveKey: 'homeoffice-simulator.save',
};

// Karriereleiter (Vorschlag, MVP). Weitere Stufen einfach in die Liste einfügen.
// salary: Gehalt pro überstandenem Tag in €
// suspicionFactor: so stark wirkt jeder Verdachts-Zuwachs (je höher, desto genauer schaut der Chef hin)
// goodDays: so viele gute Tage auf dieser Stufe bis zur nächsten Beförderung (null = Endstufe)
export const CAREER = [
  { name: 'Azubi', salary: 100, suspicionFactor: 1.0, goodDays: 2 },
  { name: 'Junior', salary: 150, suspicionFactor: 1.1, goodDays: 2 },
  { name: 'Sachbearbeiter', salary: 220, suspicionFactor: 1.2, goodDays: 3 },
  { name: 'Senior', salary: 300, suspicionFactor: 1.35, goodDays: 3 },
  { name: 'Teamleiter', salary: 400, suspicionFactor: 1.5, goodDays: 4 },
  { name: 'Abteilungsleiter', salary: 550, suspicionFactor: 1.7, goodDays: 5 },
  { name: 'Vorstand', salary: 800, suspicionFactor: 2.0, goodDays: null },
];

// Tagesziel der Freunde für einen Tag im Job (Tag 1 = goalBase, danach jeweils um goalGrowth mehr)
export function friendGoal(day) {
  const f = CONFIG.friends;
  const raw = f.goalBase * f.goalGrowth ** Math.max(0, day - 1);
  return Math.round(raw / f.goalRound) * f.goalRound;
}

// Stufe sicher nachschlagen (auch wenn die Liste später kürzer oder länger wird)
export function careerStep(level) {
  return CAREER[Math.max(0, Math.min(CAREER.length - 1, level))];
}

// Regeln für den Aufstieg. Hier austauschen, wenn das Aufstiegssystem später anders funktionieren soll.
export const PROMOTION = {
  goodDayMaxSuspicion: 50, // guter Tag: Chef-Verdacht zum Feierabend unter diesem Wert
  isGoodDay: (r) => r.suspicion < PROMOTION.goodDayMaxSuspicion,
  // Einstiegsstufe im neuen Job: eine unter der höchsten bisher erreichten
  newJobLevel: (bestLevel) => Math.max(0, bestLevel - 1),
};

// Gadgets fürs Homeoffice. Bleiben nach einer Kündigung erhalten.
export const GADGETS = {
  jiggler: {
    name: 'Maus-Jiggler',
    price: 250,
    text: 'Wackelt die Maus, solange du weg bist. Teams bleibt grün.',
  },
  mhm: {
    name: 'Mhm-Bot',
    price: 400,
    text: 'Sagt im Telefonat „Mhm“ für dich. Während Kevin redet, kannst du zocken (halbe Zockpunkte).',
    callPointsFactor: 0.5,
  },
  monitor: {
    name: 'Zweiter Monitor',
    price: 500,
    text: 'Das Spiel läuft auf dem zweiten Bildschirm. Zocken fällt weniger auf.',
    gameSuspicion: 0.3, // statt rates.game.suspicion
  },
  robot: {
    name: 'Saugroboter',
    price: 600,
    text: 'Hilft im Haushalt mit. Spülmaschine und Wäsche gehen ein Drittel schneller.',
    choreFactor: 2 / 3, // Dauer der Haushaltsaufgaben
  },
};

// Gaming-Rang im Online-Spiel „Pixel Legends“: Zockpunkte sammeln sich über alle Jobs
export const RANKS = [
  { name: 'Bronze', from: 0 },
  { name: 'Silber', from: 500 },
  { name: 'Gold', from: 1500 },
  { name: 'Platin', from: 3000 },
  { name: 'Diamant', from: 5000 },
  { name: 'Legende', from: 8000 },
];

// Freunde in der Rangliste: Startwert und Zuwachs pro gespieltem Tag
export const FRIENDS = [
  { name: 'Tobi', start: 300, perDay: 70 },
  { name: 'Mia', start: 1200, perDay: 110 },
  { name: 'Dennis', start: 4200, perDay: 60 },
];

// Titel für die Tagesauswertung, von oben nach unten geprüft
export const TITLES = [
  {
    title: 'Zock-Legende',
    when: (r) => r.points >= 320,
    text: 'Mehr gezockt als gearbeitet, und keiner hat es gemerkt.',
  },
  {
    title: 'Faulpelz-Profi',
    when: (r) => r.points >= 200 && r.suspicion < 50,
    text: 'Viel gezockt, kaum aufgefallen. So geht Homeoffice.',
  },
  {
    title: 'Auf Messers Schneide',
    when: (r) => r.points >= 200,
    text: 'Viel gezockt, aber der Chef schaut schon genauer hin.',
  },
  {
    title: 'Verdächtig fleißig',
    when: (r) => r.points < 60,
    text: 'So viel gearbeitet? Kevin fragt sich, ob alles okay ist.',
  },
  {
    title: 'Hausmann des Monats',
    when: (r) => r.harmony >= 85,
    text: 'Zuhause läuft es rund. Beim Zocken ist noch Luft nach oben.',
  },
  {
    title: 'Solider Drückeberger',
    when: () => true,
    text: 'Nicht schlecht für den Anfang.',
  },
];

// Ende eines Jobs: Arbeitszeugnis (Texte und Noten sind Vorschläge).
// Zeilen: [Bereich, Text, Note]. Note 'zock' wird aus den Zockpunkten pro Tag berechnet,
// Note null bekommt einen Strich. Texte dürfen Funktionen von r sein (r = Ergebnis von loseJob()).
export const GAME_OVER = {
  boss: {
    stamp: 'GEKÜNDIGT!',
    color: '#e0403a',
    lines: [
      ['Arbeitsleistung', 'Er erweckte stets den Anschein, beschäftigt zu sein.', 5],
      ['Zuverlässigkeit', 'Dem Chef-Verdacht entkam er nur knapp. Nicht knapp genug.', 6],
      ['Zockleistung', null, 'zock'],
      ['Verhalten gegenüber Kollegen', 'Kevin vermisst ihn nicht.', 4],
    ],
    sign: ['Der Chef', 'i. A. Teams-Admin'],
  },
  home: {
    stamp: 'KRACH!',
    color: '#d0459a',
    lines: [
      ['Haushalt', 'Wäsche und Geschirr blieben regelmäßig liegen.', 6],
      ['Familienleben', 'Der Familienrat tagte und entschied einstimmig: ab ins Büro.', 6],
      ['Zockleistung', null, 'zock'],
      ['Arbeitsleistung', 'Im Büro wird er sich umgewöhnen müssen.', 3],
    ],
    sign: ['Der Familienrat', 'i. A. deine Frau'],
  },
  friends: {
    stamp: 'DU KÜNDIGST!',
    color: '#1f8a3a',
    // Vorher kommt der Game-Over-Schirm
    gameOver: ['Genug mit Arbeit. Zocken geht vor.', 'Du kündigst deinen Job und widmest dich voll deiner Gamer-Karriere.'],
    lines: [
      ['Arbeitsleistung', 'Der Chef hatte nie Grund zur Klage.', 2],
      ['Zockleistung', (r) => `Nur ${r.todayPoints} von ${r.goal} Punkten. Das Tagesziel wurde klar verfehlt.`, 6],
      ['Ansehen bei den Freunden', 'Er wurde im Gruppenchat zunehmend vermisst.', 5],
      ['Beendigungsgrund', 'Er schied auf eigenen Wunsch aus, um mehr zu zocken.', null],
    ],
    sign: ['Gez. Tobi, Mia, Dennis', 'i. A. Gruppenchat'],
  },
};

// Note für die Zockleistung: durchschnittliche Zockpunkte pro Tag im Job (Vorschlag)
export const ZOCK_GRADES = [
  [200, 1, 'Hier zeigte er außergewöhnlichen Einsatz.'],
  [150, 2, 'Hier zeigte er großen Einsatz.'],
  [110, 3, 'Hier war er stets bemüht.'],
  [70, 4, 'Hier ist noch Luft nach oben.'],
  [0, 5, 'Selbst hier enttäuschte er.'],
];

// Zufallszahl aus einem Bereich [min, max] der Config
export function randRange(rng, [min, max], integer = true) {
  const v = min + rng() * (max - min + (integer ? 1 : 0));
  return integer ? Math.floor(v) : v;
}
