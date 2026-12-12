// LOCKED picture timing for "The Fake Psychics" (Project Alpha).
// Every visual + sound event is timed against these constants.
// Voice file public/audio/voice.mp3 (unprocessed) starts at VOICE_OFFSET_S.

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const VOICE_OFFSET_S = 0.2;
export const TOTAL_FRAMES = 2124; // 70.8 s (voice ends 67.67 s + end card)

export type SetId = "campus" | "lab" | "study" | "press" | "stage" | "insert";

export type Shot = {
  id: string;
  from: number; // first frame (inclusive)
  to: number; // last frame (exclusive)
  set: SetId;
  note: string;
};

// Shot list (frames @30fps). Seconds in notes.
export const SHOTS: Shot[] = [
  { id: "s01_limo", from: 0, to: 56, set: "campus", note: "0.0-1.87 1979, red-brick university quad, sunny autumn. A long black limo pulls up; the old millionaire steps out. Big '1979' title. 'In 1979,'" },
  { id: "s02_check", from: 56, to: 110, set: "campus", note: "1.87-3.67 On the steps: millionaire hands a GIANT novelty check '$500,000' to the professor (Phillips). Confetti. 'a millionaire gave half a million dollars'" },
  { id: "s03_paper", from: 110, to: 180, set: "insert", note: "3.67-6.0 2D insert: 1979 newspaper spins in: '$500,000 TO HUNT FOR PSYCHICS'. 'to a university...'" },
  { id: "s04_lab", from: 180, to: 252, set: "lab", note: "6.0-8.4 The new lab: sign 'PSYCHICAL RESEARCH LAB' flickers on; professor proudly spreads arms among the gadgets. 'to find real psychics.'" },
  { id: "s05_teens", from: 252, to: 300, set: "lab", note: "8.4-10.0 Lab door swings open: two teenagers walk in, backlit, cool. 'Two teenagers showed up.'" },
  { id: "s06_steve", from: 300, to: 335, set: "lab", note: "10.0-11.17 CU Steve, freeze + 2D name tag 'STEVE, 17'. 'Steve was seventeen.'" },
  { id: "s07_mike", from: 335, to: 360, set: "lab", note: "11.17-12.0 CU Mike, freeze + 2D name tag 'MIKE, 18'. 'Mike was eighteen.'" },
  { id: "s08_powers", from: 360, to: 450, set: "lab", note: "12.0-15.0 Both teens side by side, lab lights dim, mystic purple glow + sparkles from their hands at 'powers' f389. 'And they had... powers.'" },
  { id: "s09_stare", from: 450, to: 515, set: "lab", note: "15.0-17.17 At the test table: Steve strokes a spoon, staring at it; scientists lean in behind. 'They could bend spoons...'" },
  { id: "s10_bend", from: 515, to: 572, set: "lab", note: "17.17-19.07 Macro CU of the spoon: it droops and bends at f525 'with their minds.' Sparkle." },
  { id: "s11_fuse", from: 572, to: 632, set: "lab", note: "19.07-21.07 Mike holds his hands over a sealed glass box with a fuse; POP + flash + smoke at f590. 'They blew up fuses without touching them.'" },
  { id: "s12_ghost", from: 632, to: 716, set: "insert", note: "21.07-23.87 2D insert: a Polaroid develops, a spooky ghost face appears at f653. 'They put ghosts in photos.'" },
  { id: "s13_stunned", from: 716, to: 776, set: "lab", note: "23.87-25.87 Two scientists, jaws drop at f748, clipboards up. 'The scientists were stunned.'" },
  { id: "s14_years", from: 776, to: 852, set: "insert", note: "25.87-28.4 2D insert: lab report with year counter 1979 → 1982, stamps 'CONFIRMED ✓' piling up. 'For years, the lab believed them.'" },
  { id: "s15_wink", from: 852, to: 900, set: "lab", note: "28.4-30.0 Hallway outside the lab door: the two teens step out, look at each other, Steve winks to camera at f880. Music stops. 'But here's the thing...'" },
  { id: "s16_randi", from: 900, to: 985, set: "study", note: "30.0-32.83 Magician's study, warm lamp light: a high-back chair spins round revealing James Randi (white beard) at f935, holding photos of the two boys. 'A magician named James Randi had sent them.'" },
  { id: "s17_purpose", from: 985, to: 1035, set: "study", note: "32.83-34.5 CU Randi smirks, a playing card appears in his fingers at f998. 'On purpose.'" },
  { id: "s18_type", from: 1035, to: 1110, set: "study", note: "34.5-37.0 Randi types a letter on a typewriter, keys clacking, pulls the sheet at f1100. 'He even wrote to the lab...'" },
  { id: "s19_letter", from: 1110, to: 1162, set: "insert", note: "37.0-38.73 2D insert: the typed letter 'HOW NOT TO GET FOOLED' with a numbered list. 'with tips on how not to get fooled.'" },
  { id: "s20_trash", from: 1162, to: 1206, set: "lab", note: "38.73-40.2 Lab: professor glances at the letter, shrugs, tosses it over his shoulder into a bin at f1176. 'Nobody followed them.'" },
  { id: "s21_strict", from: 1206, to: 1270, set: "lab", note: "40.2-42.33 Professor puts on stern face; lowers a glass dome over the spoon at f1244 'strict'. Camera on tripod. 'And when the lab finally got strict?'" },
  { id: "s22_fizzle", from: 1270, to: 1350, set: "lab", note: "42.33-45.0 Steve strains at the spoon under the dome, sweating... nothing. Sparkles fizzle at f1300; spoon stays straight. 'The powers... disappeared.'" },
  { id: "s23_press", from: 1350, to: 1420, set: "press", note: "45.0-47.33 1983 press conference wide: banner, reporters, camera flashes; '1983' title at f1371. 'In 1983, Randi called a press conference.'" },
  { id: "s24_ask", from: 1420, to: 1500, set: "press", note: "47.33-50.0 Randi at the podium turns to the boys at the table, gestures at f1463. 'He asked the boys, \"How do you do it?\"'" },
  { id: "s25_lean", from: 1500, to: 1590, set: "press", note: "50.0-53.0 Slow push in on Mike, he leans into the microphone, reporters hush. 'Mike leaned into the microphone...'" },
  { id: "s26_cheat", from: 1590, to: 1655, set: "press", note: "53.0-55.17 CU Mike deadpan at the mic: 'To be quite honest... we cheat.' Kick at f1655." },
  { id: "s27_flashes", from: 1655, to: 1690, set: "press", note: "55.17-56.33 Reporters' jaws drop, flash storm, notepads fly." },
  { id: "s28_lesson", from: 1690, to: 1735, set: "lab", note: "56.33-57.83 Professor in the empty lab, holds the bent spoon, thinking. 'The lesson?'" },
  { id: "s29_diploma", from: 1735, to: 1830, set: "insert", note: "57.83-61.0 2D insert: a framed Ph.D. diploma; 'FOOL-PROOF' badge; a big red 'FOOLED' stamp slams on it at f1750; speech bubble 'I can't be fooled.' 'Smart people are easy to fool... because they're sure they can't be.'" },
  { id: "s30_spot", from: 1830, to: 1880, set: "stage", note: "61.0-62.67 Dark theatre stage, a single spotlight bangs on at f1851. 'And Steve?'" },
  { id: "s31_mentalist", from: 1880, to: 1950, set: "stage", note: "62.67-65.0 Adult Steve (Banachek) in the spotlight, holds up a spoon that bends at f1910, audience silhouettes. 'He became a famous mentalist.'" },
  { id: "s32_name", from: 1950, to: 2034, set: "stage", note: "65.0-67.8 Wide from the audience: marquee bulbs light up 'BANACHEK' at f2008, he bows. 'Today, he's known as Banachek.'" },
  { id: "s33_end", from: 2034, to: 2124, set: "stage", note: "67.8-70.8 End card over the lit stage: 'Follow for more dumb-but-true stories 🥄'." },
];

// Voice phrases (seconds, already including VOICE_OFFSET_S)
export const PHRASES = [
  [0.2, 4.76, "In 1979, a millionaire gave half a million dollars to a university..."],
  [6.18, 7.72, "to find real psychics."],
  [8.56, 9.72, "Two teenagers showed up."],
  [10.08, 10.84, "Steve was seventeen."],
  [11.24, 11.8, "Mike was eighteen."],
  [12.12, 14.08, "And they had... powers."],
  [15.12, 18.18, "They could bend spoons... with their minds."],
  [19.08, 21.0, "They blew up fuses without touching them."],
  [21.32, 23.08, "They put ghosts in photos."],
  [23.88, 25.48, "The scientists were stunned."],
  [26.02, 27.9, "For years, the lab believed them."],
  [28.42, 29.4, "But here's the thing..."],
  [30.08, 32.64, "A magician named James Randi had sent them."],
  [33.28, 33.88, "On purpose."],
  [34.58, 38.2, "He even wrote to the lab... with tips on how not to get fooled."],
  [38.86, 39.86, "Nobody followed them."],
  [40.3, 41.88, "And when the lab finally got strict?"],
  [42.54, 44.42, "The powers... disappeared."],
  [45.7, 48.32, "In 1983, Randi called a press conference."],
  [48.7, 50.44, "He asked the boys, \"How do you do it?\""],
  [50.96, 52.38, "Mike leaned into the microphone..."],
  [53.1, 55.4, "\"To be quite honest... we cheat.\""],
  [56.38, 56.78, "The lesson?"],
  [57.36, 60.92, "Smart people are easy to fool... because they're sure they can't be."],
  [61.7, 62.12, "And Steve?"],
  [62.82, 64.58, "He became a famous mentalist."],
  [65.12, 67.58, "Today, he's known as Banachek."],
] as const;

// Key sound/picture sync events (frames)
export const EVENTS = {
  limo: 6,
  yearTitle: 14,
  checkHandover: 80,
  confetti: 96,
  paperSpin: 112,
  signOn: 186,
  doorOpen: 254,
  steveTag: 303,
  mikeTag: 338,
  powers: 389,
  spoonBend: 525,
  fusePop: 590,
  ghost: 653,
  stunned: 748,
  stamps: 790,
  wink: 880,
  chairSpin: 935,
  card: 998,
  typing: 1040,
  letterPull: 1100,
  trashToss: 1176,
  domeDown: 1244,
  fizzle: 1300,
  pressYear: 1371,
  flashes: 1380,
  askGesture: 1463,
  leanMic: 1529,
  cheatKick: 1655,
  flashStorm: 1658,
  foolStamp: 1750,
  spotlight: 1851,
  stageSpoon: 1910,
  marquee: 2008,
  endCard: 2034,
} as const;
