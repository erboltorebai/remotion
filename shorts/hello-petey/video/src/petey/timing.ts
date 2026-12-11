// LOCKED picture timing for "Hello, Petey".
// Every visual + sound event is timed against these constants.
// Voice file public/audio/voice.mp3 (unprocessed) starts at VOICE_OFFSET_S.

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const VOICE_OFFSET_S = 0.2;
export const TOTAL_FRAMES = 1905; // 63.5 s

export type SetId = "stage" | "backstage" | "studio" | "insert";

export type Shot = {
  id: string;
  from: number; // first frame (inclusive)
  to: number; // last frame (exclusive)
  set: SetId;
  note: string;
};

// Shot list (frames @30fps). Seconds in notes. 1986 USA, a faith-healing "crusade" in a big hall.
export const SHOTS: Shot[] = [
  { id: "s01_stage", from: 0, to: 34, set: "stage", note: "0.0-1.13 Hero wide from the back of the crowd: huge glowing stage, spotlights, banner, Popoff tiny on stage, arms up. Push in. 'This preacher'" },
  { id: "s02_knew", from: 34, to: 62, set: "stage", note: "1.13-2.07 MCU Popoff points straight at the lens (front), knowing smile. 'knew your name'" },
  { id: "s03_lady", from: 62, to: 92, set: "stage", note: "2.07-3.07 Crowd: an older lady in a church hat gasps, hands to cheeks; follow-spot lands on her. 'your address'" },
  { id: "s04_receive", from: 92, to: 130, set: "stage", note: "3.07-4.33 CU Popoff, fingertips at the temple, eyes shut, 'receiving'; heavenly light from above. 'and your illness'" },
  { id: "s05_crowdgasp", from: 130, to: 176, set: "stage", note: "4.33-5.87 Over Popoff's shoulder to the crowd: the lady stands, stunned; people around her gasp. 'before you said a single word.'" },
  { id: "s06_name", from: 176, to: 250, set: "stage", note: "5.87-8.33 Popoff struts the stage with a corded 80s mic, preaching. Lower-third 2D name plate 'PETER POPOFF / faith healer' slides in at f196. 'His name was Peter Popoff,'" },
  { id: "s07_god", from: 250, to: 320, set: "stage", note: "8.33-10.67 Low angle: Popoff points up to heaven; a god-ray beam blasts down from the rig at f282 'God'. 'and he said, God told him.'" },
  { id: "s08_thousands", from: 320, to: 380, set: "stage", note: "10.67-12.67 Super wide of the packed hall: rows of swaying crowd with hands up, banner 'MIRACLE CRUSADE', lights. 'Thousands came to his healing shows.'" },
  { id: "s09_point", from: 380, to: 428, set: "stage", note: "12.67-14.27 Behind Popoff: he points into the crowd, a follow-spot swings out to search. 'He'd point into the crowd,'" },
  { id: "s10_stranger", from: 428, to: 466, set: "stage", note: "14.27-15.53 The spot snaps onto a grandpa with a cane (f430): he freezes, amazed. 'call out a total stranger,'" },
  { id: "s11_wild", from: 466, to: 510, set: "stage", note: "15.53-17.0 Crowd goes wild: cheering, jumping, hands up, kick at f484 'wild'." },
  { id: "s12_randi", from: 510, to: 570, set: "stage", note: "17.0-19.0 Back rows: James Randi sits among the cheering crowd, arms crossed, unimpressed. Push in. 'But a magician named James Randi'" },
  { id: "s13_noticed", from: 570, to: 600, set: "stage", note: "19.0-20.0 CU Randi raises little opera binoculars, eyes narrow. 'noticed something'" },
  { id: "s14_ear", from: 600, to: 655, set: "stage", note: "20.0-21.83 Binocular POV (2D mask over 3D): Popoff in side view, push to his ear; a tiny earpiece glints at f622; red circle draws round it. 'in his ear.'" },
  { id: "s15_1986", from: 655, to: 700, set: "stage", note: "21.83-23.33 Randi in the back row opens a briefcase: a radio scanner with an antenna. '1986' stamp slams in at f668. 'So in 1986,'" },
  { id: "s16_scanner", from: 700, to: 768, set: "insert", note: "23.33-25.6 2D insert: 80s scanner LCD, knob turns, digits scroll, 'SCANNING...' then 'SIGNAL' locks at f758 with full bars. 'Randi brought a radio scanner and tuned in.'" },
  { id: "s17_listen", from: 768, to: 838, set: "stage", note: "25.6-27.93 Randi with big headphones on, listening hard; eyebrows rise; music cuts dead at f822 'not God'. 'What he heard was not God.'" },
  { id: "s18_wife", from: 838, to: 905, set: "backstage", note: "27.93-30.17 Whip reveal backstage behind the curtain: Elizabeth Popoff at a little table with a transmitter mic, antenna, card stack, gooseneck lamp. 'It was his wife, backstage,'" },
  { id: "s19_cards", from: 905, to: 990, set: "insert", note: "30.17-33.0 2D insert: a filled-in prayer card (fictional name/address/illness), highlighter sweeps the three lines (f925, f945, f965). 'reading the prayer cards people filled out before the show.'" },
  { id: "s20_hello", from: 990, to: 1056, set: "backstage", note: "33.0-35.2 CU Elizabeth leaning into the mic, a card in hand; radio-wave rings pulse out. 'Hello, Petey. Can you hear me?'" },
  { id: "s21_trouble", from: 1056, to: 1132, set: "stage", note: "35.2-37.73 CU Popoff on stage, finger pressed to his ear, listening, then a tiny satisfied nod. 'If you can't, you're in trouble.'" },
  { id: "s22_tape", from: 1132, to: 1200, set: "studio", note: "37.73-40.0 Late-night TV studio (generic, no logos): Randi in the guest chair holds up a VHS tape at f1148; the host at the desk leans in. 'Randi played that tape on The Tonight Show.'" },
  { id: "s23_millions", from: 1200, to: 1254, set: "insert", note: "40.0-41.8 2D insert: one CRT TV showing the studio, then the grid multiplies 1 > 4 > 16 > 64 TVs (f1206, f1220, f1236). 'Millions heard it.'" },
  { id: "s24_actress", from: 1254, to: 1320, set: "stage", note: "41.8-44.0 Popoff at a podium bristling with press mics, pointing, outraged. 'Popoff said NBC hired an actress,'" },
  { id: "s25_admit", from: 1320, to: 1395, set: "stage", note: "44.0-46.5 Same podium, closer: sheepish, he holds up the tiny earpiece between finger and thumb; sweat drop; kick at f1364 'real'. 'then admitted the earpiece was real.'" },
  { id: "s26_bankrupt", from: 1395, to: 1470, set: "stage", note: "46.5-49.0 Empty hall, empty chairs; Popoff alone turns his pockets out; stage lights clunk off one by one from f1433; red 'BANKRUPT' stamp at f1433, small '1987'. 'A year later, bankrupt.'" },
  { id: "s27_then", from: 1470, to: 1500, set: "stage", note: "49.0-50.0 Black hall; one spotlight clunks on at f1476. 'And then...'" },
  { id: "s28_water", from: 1500, to: 1590, set: "studio", note: "50.0-53.0 Bright infomercial set: Popoff with a sparkling bottle 'MIRACLE SPRING WATER', big grin; sparkle burst at f1546 'miracle'; flashing 'CALL NOW!' banner at the top. 'he came back, selling miracle spring water.'" },
  { id: "s29_you", from: 1590, to: 1686, set: "stage", note: "53.0-56.2 Stage, slow push: Popoff points straight at the viewer, knowing grin. 'So when someone knows a little too much about you,'" },
  { id: "s30_whisper", from: 1686, to: 1782, set: "backstage", note: "56.2-59.4 Backstage in the dark: Elizabeth whispers into the mic (rim-lit), radio rings. 'check who's whispering in their ear.'" },
  { id: "s31_end", from: 1782, to: 1905, set: "backstage", note: "59.4-63.5 The transmitter mic alone on the table in a pool of light, red ON lamp blinks; slow push. 'Hello, Petey.' End card from f1818." },
];

// Voice phrases (seconds, already including VOICE_OFFSET_S)
export const PHRASES = [
  [0.2, 5.74, "This preacher knew your name... your address... and your illness... before you said a single word."],
  [6.4, 10.34, "His name was Peter Popoff. And he said... God told him."],
  [10.96, 12.5, "Thousands came to his healing shows."],
  [12.78, 16.58, "He'd point into the crowd, call out a total stranger... and the crowd went wild."],
  [17.18, 21.34, "But a magician named James Randi noticed something... in his ear."],
  [22.1, 25.62, "So in 1986, Randi brought a radio scanner. And tuned in."],
  [25.98, 27.94, "What he heard... was not God."],
  [27.94, 32.94, "It was his wife. Backstage. Reading the prayer cards people filled out before the show."],
  [33.52, 37.18, "Hello, Petey. Can you hear me? If you can't, you're in trouble."],
  [38.14, 41.3, "Randi played that tape on The Tonight Show. Millions heard it."],
  [41.8, 45.82, "Popoff said NBC hired an actress... then admitted the earpiece was real."],
  [46.56, 48.0, "A year later? Bankrupt."],
  [48.98, 52.9, "And then... he came back. Selling miracle spring water."],
  [53.66, 58.58, "So when someone knows a little too much about you... check who's whispering in their ear."],
  [59.48, 60.2, "Hello, Petey."],
] as const;

// Key sound/picture sync events (frames)
export const EVENTS = {
  crowdRoar: 0, // hall ambience + crowd swell from the start
  pointLens: 36, // "knew"
  spotLady: 66, // follow-spot thunk onto the lady
  receive: 100, // mystic shimmer as he touches his temple
  ladyGasp: 140,
  namePlate: 196, // "name": lower-third whoosh
  godRay: 282, // "God": choir 'aah' + beam
  thousands: 330,
  spotSwing: 392, // spot sweeps (whoosh)
  spotStranger: 430, // spot thunk onto the grandpa
  wild: 484, // crowd roar peak + kick
  randi: 516, // music turns sneaky
  binoculars: 576, // binocular raise click
  earGlint: 622, // tiny 'ting' glint on the earpiece
  redCircle: 630, // marker squeak
  stamp1986: 668, // stamp thud
  briefcase: 676, // latches clack
  knob: 710, // scanner knob clicks 710-750, static sweeps
  signalLock: 758, // static clears, beep
  headphones: 772,
  notGod: 822, // music stops dead, record-scratch-ish silence
  wife: 863, // curtain whoosh reveal
  card1: 925, // highlighter swipes
  card2: 945,
  card3: 965,
  radioHello: 1004, // radio squelch on 'Hello, Petey' (voice 33.52 s)
  earTouch: 1066,
  nod: 1112,
  tapeUp: 1148, // VHS raised + studio audience 'ooh'
  tv1: 1206, // TV pops multiply
  tv2: 1220,
  tv3: 1236,
  accuse: 1262,
  admitKick: 1364, // "real"
  bankrupt: 1433, // stamp + first light clunk; more clunks at 1441, 1449, 1457
  spotOn: 1476,
  waterSparkle: 1546, // "miracle"
  callNow: 1560, // infomercial ding
  pointYou: 1672, // "you"
  whisper: 1718, // "whispering"
  helloEnd: 1784, // last 'Hello, Petey' (voice 59.48 s)
  endCard: 1818,
} as const;
