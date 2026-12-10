// LOCKED picture timing for "The Invisible Robber".
// Every visual + sound event is timed against these constants.
// Voice file public/audio/voice.mp3 (unprocessed) starts at VOICE_OFFSET_S.

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const VOICE_OFFSET_S = 0.2;
export const TOTAL_FRAMES = 1785; // 59.5 s

export type SetId = "bank" | "bankStreet" | "apartment" | "police" | "office" | "insert";

export type Shot = {
  id: string;
  from: number; // first frame (inclusive)
  to: number; // last frame (exclusive)
  set: SetId;
  note: string;
};

// Shot list (frames @30fps). Seconds in notes.
export const SHOTS: Shot[] = [
  { id: "s01_enter", from: 0, to: 56, set: "bank", note: "0.0-1.87 1995 bank lobby, daytime. Wheeler strides in through the doors, cocky, no mask, face glistening." },
  { id: "s02_cctv", from: 56, to: 100, set: "bank", note: "1.87-3.33 CCTV POV (grainy overlay, REC, timestamp): he grins up at the camera." },
  { id: "s03_nomask", from: 100, to: 150, set: "bank", note: "3.33-5.0 CU his face, no mask, shiny with juice. 'with no mask.'" },
  { id: "s04_drip", from: 150, to: 206, set: "bank", note: "5.0-6.87 (voice pause) Same CU: a drop of lemon juice runs down his cheek, eyes sting, squints but keeps grinning." },
  { id: "s05_rub", from: 206, to: 262, set: "apartment", note: "6.87-8.73 Flashback: his kitchen. He squeezes a lemon half and rubs it on his face. 'Just lemon juice on his face.'" },
  { id: "s06_theory", from: 262, to: 340, set: "apartment", note: "8.73-11.33 Kitchen: he holds up a lemon like a genius, idea lightbulb moment. 'His name was McArthur Wheeler, and he had a theory.'" },
  { id: "s07_ink", from: 340, to: 414, set: "insert", note: "11.33-13.8 2D insert: paper held over a candle, hidden lemon-juice writing browns into view. 'invisible ink, right?'" },
  { id: "s08_mirror", from: 414, to: 523, set: "apartment", note: "13.8-17.43 Bathroom/kitchen mirror: he rubs lemon halves on both cheeks; at f482 'cameras can't see you' he imagines himself see-through (fantasy: card fades to 25% with a sparkle)." },
  { id: "s09_camera", from: 523, to: 560, set: "apartment", note: "17.43-18.67 He picks up a Polaroid camera. 'He even tested it.'" },
  { id: "s10_selfie", from: 560, to: 618, set: "apartment", note: "18.67-20.6 Selfie with arm out; FLASH at f610; photo ejects." },
  { id: "s11_polaroid", from: 618, to: 695, set: "insert", note: "20.6-23.17 2D insert: Polaroid develops: only a ceiling lamp, no face. He's amazed (hands frame it)." },
  { id: "s12_aim", from: 695, to: 770, set: "apartment", note: "23.17-25.67 Side angle replay: the camera was pointed at the ceiling. 'Bad film? Bad aim?' Push in at f746 'Bad aim?'." },
  { id: "s13_shrug", from: 770, to: 800, set: "apartment", note: "25.67-26.67 He shrugs happily, oblivious. 'Nobody knows.'" },
  { id: "s14_street", from: 800, to: 862, set: "bankStreet", note: "26.67-28.73 Pittsburgh street, yellow bridge behind, bank facade; he struts in. 'So he walked into a Pittsburgh bank'" },
  { id: "s15_lookup", from: 862, to: 925, set: "bank", note: "28.73-30.83 Inside, low angle: he stops and looks straight up at the wall security camera (both in frame)." },
  { id: "s16_smile", from: 925, to: 972, set: "bank", note: "30.83-32.4 CCTV POV: he smiles big and gives a thumbs-up. 'and smiled.'" },
  { id: "s17_second", from: 972, to: 1022, set: "bankStreet", note: "32.4-34.07 Second bank (other facade/colour): he skips out with a money bag. 'Then he robbed a second one.'" },
  { id: "s18_news", from: 1022, to: 1110, set: "insert", note: "34.07-37.0 CRT TV in a dark living room: 11 o'clock news shows the CCTV of his smiling face, lower third 'BANK ROBBERY SUSPECT'." },
  { id: "s19_police", from: 1110, to: 1163, set: "apartment", note: "37.0-38.77 Night, red/blue police lights at his apartment; two cops lead him out. 'Police caught him in less than an hour.'" },
  { id: "s20_tape", from: 1163, to: 1262, set: "police", note: "38.77-42.07 Interrogation room: detective plays the tape on a TV/VCR cart; Wheeler watches, jaw drops at f1230 ('genuinely shocked')." },
  { id: "s21_juice", from: 1262, to: 1330, set: "police", note: "42.07-44.33 CU Wheeler, arms out, outraged confusion: 'But... I wore the juice!' Kick at f1317." },
  { id: "s22_scientists", from: 1330, to: 1415, set: "office", note: "44.33-47.17 1990s university office: two scientists, one reads the story aloud from a newspaper, the other laughs then thinks." },
  { id: "s23_graph", from: 1415, to: 1565, set: "insert", note: "47.17-52.17 2D animated graph: confidence vs knowledge; curve peaks at low knowledge; little lemon-face guy on the peak. 'people who know the least often think they know the most'" },
  { id: "s24_board", from: 1565, to: 1628, set: "office", note: "52.17-54.27 Scientists proudly at the chalkboard with the curve. 'It's called the Dunning-Kruger effect,'" },
  { id: "s25_lemon", from: 1628, to: 1695, set: "police", note: "54.27-56.5 A single lemon on the interrogation table in a spotlight, slow push. 'and it started... with a lemon.'" },
  { id: "s26_end", from: 1695, to: 1785, set: "police", note: "56.5-59.5 End card over the lemon: 'Follow for more dumb-but-true stories'." },
];

// Voice phrases (seconds, already including VOICE_OFFSET_S)
export const PHRASES = [
  [0.2, 3.27, "In 1995, a man robbed two banks..."],
  [3.65, 4.79, "with no mask."],
  [6.88, 8.2, "Just lemon juice on his face."],
  [8.62, 11.13, "His name was McArthur Wheeler, and he had a theory."],
  [11.56, 13.21, "Lemon juice is invisible ink, right?"],
  [14.06, 17.19, "So if you rub it on your face... cameras can't see you."],
  [17.5, 18.34, "He even tested it."],
  [18.6, 20.17, "He took a Polaroid of himself,"],
  [20.62, 22.79, "and his face wasn't in the photo."],
  [23.23, 25.3, "Bad film? Bad aim?"],
  [25.63, 26.38, "Nobody knows."],
  [26.75, 30.61, "So he walked into a Pittsburgh bank, looked straight into the security camera,"],
  [30.96, 31.77, "and smiled."],
  [32.17, 34.1, "Then he robbed a second one."],
  [34.1, 36.73, "That night, his face was on the 11 o'clock news."],
  [37.0, 38.56, "Police caught him in less than an hour."],
  [38.89, 41.82, "When they showed him the tape, he was genuinely shocked."],
  [42.35, 44.1, "But... I wore the juice!"],
  [44.64, 47.09, "Two scientists read his story and ran a study."],
  [47.5, 51.8, "They found that people who know the least... often think they know the most."],
  [52.13, 53.94, "It's called the Dunning-Kruger effect,"],
  [54.2, 56.31, "and it started... with a lemon."],
] as const;

// Key sound/picture sync events (frames)
export const EVENTS = {
  doorChime: 8,
  cctvIn: 56,
  dripStart: 160,
  squeeze: 214,
  ideaDing: 300,
  inkReveal: 370,
  invisible: 482,
  pickCamera: 530,
  flash: 610,
  photoEject: 616,
  photoDevelop: 630,
  badAim: 746,
  shrug: 776,
  bankDoor: 850,
  cctvSmile: 932,
  thumbsUp: 940,
  moneyBag: 985,
  newsJingle: 1024,
  sirens: 1110,
  vcrPlay: 1180,
  jawDrop: 1230,
  juiceKick: 1317,
  newspaper: 1340,
  graphDraw: 1430,
  graphPeak: 1490,
  lemonPush: 1628,
  endCard: 1695,
} as const;
