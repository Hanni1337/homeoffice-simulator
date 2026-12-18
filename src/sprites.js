// Pixel-Art als Zeichen-Arrays. Jedes Zeichen ist ein Pixel, '.' ist durchsichtig.
// Die Farben stehen in PAL. Keine Bilddateien.

export const PAL = {
  k: '#1c1c1c', // fast schwarz
  w: '#fcfcfc',
  g: '#a8a8a8',
  G: '#686868',
  s: '#f4c08c', // Haut
  S: '#d0905c',
  h: '#5c3414', // Haare
  t: '#2c6cd0', // Hemd
  T: '#1c4c9c',
  p: '#40406c', // Hose
  P: '#28284a',
  o: '#24180c', // Schuhe
  r: '#e02c2c',
  R: '#9c1c1c',
  y: '#fce454',
  e: '#34b434',
  E: '#1c7c24',
  b: '#7cc4fc',
  B: '#3c84d4',
  m: '#d45cb4',
  n: '#c89048', // Korbgeflecht
  N: '#8c5c24',
  x: '#d4743c', // Terrakotta
  X: '#9c4c1c',
  c: '#ece4cc',
  H: '#a8441c', // Haare der Frau
  L: '#fc6c8c', // Herz
  l: '#c83c64',
  d: '#8c3ca8', // Kleid der Frau
  D: '#5c2478',
};

// ---- Spielfigur (schaut nach rechts, wird für links gespiegelt) ----

const HEAD = [
  '.....hhhhh....',
  '...hhhhhhhhh..',
  '..hhhhhhhhhhh.',
  '..hhhhhhhssss.',
  '..hhhhhssssss.',
  '..hhhhSssskss.',
  '..hhhhSsssssss',
  '...hhhsssssss.',
  '....hssssssS..',
  '.....ssssss...',
  '......SSS.....',
];

const TORSO = [
  '.....tttttt...',
  '....tttttttt..',
  '....tttttttt..',
  '....ttTTtttt..',
  '....ttTTtttt..',
  '....ttTTtttt..',
  '....ttTTtttt..',
  '....ttTTtttt..',
  '....ttTTtttt..',
  '....ttTTtttt..',
  '....ttTTtttt..',
  '....ttSStttt..',
  '....PPSSPPPP..',
];

const LEGS_STAND = [
  '....pppppppp..',
  '....pppppppp..',
  ...Array(12).fill('.....ppppPp...'),
  '.....ooooooo..',
  '.....oooooooo.',
];

const LEGS_WALK = [
  '....pppppppp..',
  '....pppppppp..',
  '....pppppPPp..',
  '....pppp.PPP..',
  '...pppp..PPP..',
  '...ppp....PPP.',
  '...ppp....PPP.',
  '..ppp.....PPP.',
  '..ppp......PPP',
  '..ppp......PPP',
  '.ppp.......PPP',
  '.ppp.......PPP',
  '.ppp.......PPP',
  'ppp........PPP',
  'ooo........ooo',
  'oooo.......ooo',
];

// zweiter Lauf-Frame: das andere Bein ist vorne (Schattierung getauscht)
const swapLegs = (rows) =>
  rows.map((r) => r.replace(/[pP]/g, (c) => (c === 'p' ? 'P' : 'p')));

const pad = (rows, width) => rows.map((r) => r.padEnd(width, '.'));

const SIT_W = 18;
const SIT = [
  ...Array(6).fill('.'.repeat(SIT_W)),
  ...pad(HEAD, SIT_W),
  '.....tttttt.......',
  '....tttttttt......',
  '....tttttttt......',
  '....ttTTtttt......',
  '....ttTTtttt......',
  '....ttTTtttt......',
  '....ttTTTTTTTTTss.',
  '....tttTTTTTTTTss.',
  '....tttttttt......',
  '....tttttttt......',
  '....tttttttt......',
  '....tttttttt......',
  '....PPPPPPPP......',
  '....pppppppppppp..',
  '....ppppppppppPp..',
  ...Array(6).fill('............pPp...'.slice(0, SIT_W)),
  '............oooo..',
  '............ooooo.',
];

// ---- Ehefrau (schaut nach rechts, lange Haare, Kleid) ----

const W_HEAD = [
  '.....HHHHH....',
  '...HHHHHHHHH..',
  '..HHHHHHHHHHH.',
  '..HHHHHHHssss.',
  '..HHHHHssssss.',
  '..HHHHSssskss.',
  '..HHHHSsssssss',
  '..HHHHsssssrs.',
  '..HHHHsssssS..',
  '..HHH.ssssss..',
  '..HHH..SSS....',
];

const W_TORSO = [
  '..HHHddddd....',
  '..HHdddddddd..',
  '..HHdddddddd..',
  '..HH.dDDdddd..',
  '.....dDDdddd..',
  '.....dDDdddd..',
  '.....dDDdddd..',
  '.....dDDdddd..',
  '.....dDDdddd..',
  '....ddDDdddd..',
  '....ddSSdddd..',
  '....ddSSdddd..',
  '...dddddddddd.',
];

const W_SKIRT = [
  '...dddddddddd.',
  '...ddddDdddddd',
  '..dddddDdddddd',
  '..ddddddDddddd',
  '..dddddddDdddd',
  '..DDDDDDDDDDDD',
];

const W_LEGS_STAND = [...Array(8).fill('......ss.ss...'), '.....ooo.ooo..', '.....ooo.oooo.'];
const W_LEGS_WALK = [
  '......ss..ss..',
  '.....ss...ss..',
  '.....ss....ss.',
  '....ss.....ss.',
  '....ss......ss',
  '...ss.......ss',
  '...ss.......ss',
  '..ss........ss',
  '.ooo.......ooo',
  'oooo.......ooo',
];

// Herzchen für die Feierabend-Szene
const HEART = ['.LL.LL.', 'LLLLLLL', 'LLLLLlL', '.LLLll.', '..Ll...', '...l...'];
const HEART_SMALL = ['L.L', 'LLL', '.L.'];

// ---- Gegenstände ----

const PHONE = [
  'kkkkk',
  'kGGGk',
  'kGGGk',
  'kGGGk',
  'kGGGk',
  'kGGGk',
  'kkgkk',
  'kkkkk',
];

const PHONE_RING = [
  'kkkkk',
  'keeek',
  'kewek',
  'keeek',
  'kewek',
  'keeek',
  'kkgkk',
  'kkkkk',
];

const BASKET = [
  'kkkkkkkkkkkkkk',
  'knNnNnNnNnNnNk',
  'kNnNnNnNnNnNnk',
  '.knNnNnNnNnNk.',
  '.kNnNnNnNnNnk.',
  '.knNnNnNnNnNk.',
  '.kNnNnNnNnNnk.',
  '..knNnNnNnNk..',
  '..kNnNnNnNnk..',
  '..kkkkkkkkkk..',
];

const BASKET_FULL = [
  '....rr.bb.....',
  '..rrrrbbbby...',
  '.wwrrbbbbyyy..',
  'mmwwwbbyyyyee.',
  ...BASKET,
];

const LAUNDRY_PILE = [
  '....ttt.rr......',
  '..eetttrrrr.....',
  '.eeeewwwrrmmm...',
  'yyeewwwwbbmmmm..',
  'yyyywwwbbbbbmmm.',
];

const PLANT = [
  '.....e......',
  '....eEe..e..',
  '.e..eEe.eEe.',
  'eEe.eEeeEe..',
  '.eEeeEeEe...',
  '..eEeEEe..e.',
  'e..eEEeeeEe.',
  'Ee..eEEEe...',
  '.eEe.eEe....',
  '..eEeeE.....',
  '....eE......',
  '.....E......',
  '.xxxxxxxxxx.',
  '.XXXXXXXXXX.',
  '..xxxxxxxx..',
  '..xxxxxxxx..',
  '..xxxxxxxx..',
  '..xxxxxxxx..',
  '...xxxxxx...',
  '...xxxxxx...',
  '...XXXXXX...',
];

const LAMP = [
  '....kkk.',
  '...krrrk',
  '..krrrrk',
  '.kRRRRk.',
  '.yyy.kk.',
  '......k.',
  '.....k..',
  '.....k..',
  '....k...',
  '....k...',
  '...k....',
  '...k....',
  '....k...',
  '.....k..',
  '......k.',
  '......k.',
  '..kkkkkk',
  '.kGGGGGk',
];

const MUG = ['cccc.', 'cRRcc', 'cRRck', 'cRRcc', 'cccc.'];

// Maus-Jiggler: Sockel mit Drehteller, die Maus liegt obendrauf
const JIGGLER = ['kkkkkkk', 'kGrGGGk', 'kkkkkkk'];
const MOUSE = ['.kkk.', 'kgggk', 'kgwgk'];

// Paketbote: gleiche Figur, rote Kappe mit Schirm, braune Uniform
const recolor = (rows, map) => rows.map((r) => [...r].map((c) => map[c] || c).join(''));
const COURIER_HEAD = [
  '.....rrrrr....',
  '...rrrrrrrrr..',
  '..RRRRRRRRRRRR',
  ...HEAD.slice(3),
];
const UNIFORM = { t: 'n', T: 'N', P: 'X', p: 'N' };
const COURIER = [...COURIER_HEAD, ...recolor(TORSO, UNIFORM), ...recolor(LEGS_STAND, UNIFORM)];

export const SPRITES = {
  courier: COURIER,
  stand: [...HEAD, ...TORSO, ...LEGS_STAND],
  walkA: [...HEAD, ...TORSO, ...LEGS_WALK],
  walkB: [...HEAD, ...TORSO, ...swapLegs(LEGS_WALK)],
  sit: SIT,
  wifeStand: [...W_HEAD, ...W_TORSO, ...W_SKIRT, ...W_LEGS_STAND],
  wifeWalk: [...W_HEAD, ...W_TORSO, ...W_SKIRT, ...W_LEGS_WALK],
  heart: HEART,
  heartSmall: HEART_SMALL,
  phone: PHONE,
  phoneRing: PHONE_RING,
  basket: BASKET,
  basketFull: BASKET_FULL,
  pile: LAUNDRY_PILE,
  plant: PLANT,
  lamp: LAMP,
  mug: MUG,
  jiggler: JIGGLER,
  mouse: MOUSE,
};

// ---- Pixel-Schrift 3×5 für Beschriftungen in der Spielwelt (M, N, W breiter) ----

const G = (s) => s.split(' ');
export const FONT = {
  A: G('.#. #.# ### #.# #.#'),
  B: G('##. #.# ##. #.# ##.'),
  C: G('.## #.. #.. #.. .##'),
  D: G('##. #.# #.# #.# ##.'),
  E: G('### #.. ##. #.. ###'),
  F: G('### #.. ##. #.. #..'),
  G: G('.## #.. #.# #.# .##'),
  H: G('#.# #.# ### #.# #.#'),
  I: G('### .#. .#. .#. ###'),
  J: G('..# ..# ..# #.# .#.'),
  K: G('#.# #.# ##. #.# #.#'),
  L: G('#.. #.. #.. #.. ###'),
  M: G('#...# ##.## #.#.# #...# #...#'),
  N: G('#..# ##.# #.## #..# #..#'),
  O: G('.#. #.# #.# #.# .#.'),
  P: G('##. #.# ##. #.. #..'),
  Q: G('.#. #.# #.# ##. .##'),
  R: G('##. #.# ##. #.# #.#'),
  S: G('.## #.. .#. ..# ##.'),
  T: G('### .#. .#. .#. .#.'),
  U: G('#.# #.# #.# #.# ###'),
  V: G('#.# #.# #.# #.# .#.'),
  W: G('#...# #...# #.#.# ##.## #...#'),
  X: G('#.# #.# .#. #.# #.#'),
  Y: G('#.# #.# .#. .#. .#.'),
  Z: G('### ..# .#. #.. ###'),
  Ä: G('#.# ... .#. ### #.#'),
  Ö: G('#.# ... ### #.# ###'),
  Ü: G('#.# ... #.# #.# ###'),
  0: G('### #.# #.# #.# ###'),
  1: G('.#. ##. .#. .#. ###'),
  2: G('##. ..# .#. #.. ###'),
  3: G('##. ..# .#. ..# ##.'),
  4: G('#.# #.# ### ..# ..#'),
  5: G('### #.. ##. ..# ##.'),
  6: G('.## #.. ### #.# ###'),
  7: G('### ..# .#. .#. .#.'),
  8: G('### #.# ### #.# ###'),
  9: G('### #.# ### ..# ##.'),
  ' ': G('... ... ... ... ...'),
  '.': G('... ... ... ... .#.'),
  ',': G('... ... ... .#. #..'),
  '!': G('.#. .#. .#. ... .#.'),
  '?': G('##. ..# .#. ... .#.'),
  ':': G('... .#. ... .#. ...'),
  '-': G('... ... ### ... ...'),
  '+': G('... .#. ### .#. ...'),
  '%': G('#.# ..# .#. #.. #.#'),
  '/': G('..# ..# .#. #.. #..'),
  '(': G('.#. #.. #.. #.. .#.'),
  ')': G('.#. ..# ..# ..# .#.'),
  "'": G('.#. .#. ... ... ...'),
  '♥': G('#.# ### ### .#. ...'),
  '…': G('... ... ... ... #.#'),
};
