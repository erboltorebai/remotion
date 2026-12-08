// LOCKED picture timing for "The Same Order Every Friday".
// Every visual + sound event is timed against these constants.
// Voice file public/audio/voice.mp3 starts at VOICE_OFFSET.

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const VOICE_OFFSET_S = 0.2;
export const TOTAL_FRAMES = 1275; // 42.5 s

export type SetId = "street" | "living" | "shop" | "insert";

export type Shot = {
  id: string;
  from: number; // first frame (inclusive)
  to: number; // last frame (exclusive)
  set: SetId;
  note: string;
};

// Shot list (frames @30fps). Times in seconds in comments.
export const SHOTS: Shot[] = [
  { id: "s01_establish", from: 0, to: 42, set: "street", note: "0.0-1.4 Night rain wide. Scooter headlight glides in, stops at blue house." },
  { id: "s02_walk", from: 42, to: 90, set: "street", note: "1.4-3.0 Jake walks up porch steps holding pizza box. Low side tracking." },
  { id: "s03_knock", from: 90, to: 140, set: "street", note: "3.0-4.67 At the door, Jake knocks (knocks at 3.85s and 4.15s)." },
  { id: "s04_door", from: 140, to: 232, set: "street", note: "4.67-7.73 Door opens (4.70s), Harold in warm doorway. Push in past him to TWO plates on table (6.75s)." },
  { id: "s05_no", from: 232, to: 282, set: "street", note: "7.73-9.4 Week 1: Jake shakes head at door, walks away." },
  { id: "s06_oneslice", from: 282, to: 340, set: "living", note: "9.4-11.33 Table: Jake sits on chair edge eating one slice. Window: rain (autumn)." },
  { id: "s07_two", from: 340, to: 362, set: "living", note: "11.33-12.07 Jake takes second slice, smiles. Window: snow." },
  { id: "s08_war", from: 362, to: 413, set: "living", note: "12.07-13.77 CU Harold telling story, holding old army photo." },
  { id: "s09_margaret", from: 413, to: 453, set: "living", note: "13.77-15.1 Harold holds framed photo of Margaret, tender." },
  { id: "s10_laugh", from: 453, to: 500, set: "living", note: "15.1-16.67 Wide two-shot, both laughing. Window: spring sun." },
  { id: "s11_shop", from: 500, to: 590, set: "shop", note: "16.67-19.67 Pizza shop, wall clock 7:00 -> 7:40, Jake waits at order screen. Desaturate from 18.4s." },
  { id: "s12_forsale", from: 590, to: 680, set: "street", note: "19.67-22.67 Gray day. Porch light off, FOR SALE sign. Jake runs in; neighbor gives envelope." },
  { id: "s13_letter", from: 680, to: 750, set: "street", note: "22.67-25.0 Jake on porch steps opens letter. Letter insert." },
  { id: "s14_pepperoni", from: 750, to: 800, set: "living", note: "25.0-26.67 FLASHBACK warm: Harold secretly picks pepperoni off his slice while Jake laughs." },
  { id: "s15_alone", from: 800, to: 900, set: "living", note: "26.67-30.0 Dim. Harold alone at window, empty chair, silence." },
  { id: "s16_phone", from: 900, to: 1010, set: "living", note: "30.0-33.67 Harold dials rotary phone, smiles. Knock on door at 33.3s, he brightens." },
  { id: "s17_tears", from: 1010, to: 1100, set: "street", note: "33.67-36.67 Jake on steps, tears, holding letter." },
  { id: "s18_memory", from: 1100, to: 1165, set: "living", note: "36.67-38.83 Golden memory: both laughing at table, slow pull out." },
  { id: "s19_next", from: 1165, to: 1275, set: "street", note: "38.83-42.5 Next Friday night: Jake with TWO pizza boxes at a green house door, old woman opens, warm light. End text." },
];

// Voice phrases (seconds, already including VOICE_OFFSET_S)
export const PHRASES = [
  [0.2, 1.18, "Every Friday."],
  [1.38, 2.28, "7 PM."],
  [2.43, 3.3, "Same house."],
  [3.45, 4.36, "Same pizza."],
  [4.71, 6.6, "Right on time, kid. Come in..."],
  [6.75, 7.58, "have a slice."],
  [7.98, 9.31, "At first, Jake said no."],
  [9.51, 11.12, "Then he stayed for one slice."],
  [11.27, 11.89, "Then two."],
  [12.14, 13.68, "Harold told him about the war..."],
  [13.83, 15.04, "about his wife, Margaret..."],
  [15.19, 16.59, "about the little diner where they met."],
  [17.19, 18.11, "Then one Friday..."],
  [18.46, 19.51, "the order never came."],
  [20.11, 21.2, "You must be Jake."],
  [21.35, 22.26, "He left this for you."],
  [22.86, 23.43, "Jake..."],
  [23.63, 24.8, "I have a confession."],
  [25.05, 26.41, "I never liked pepperoni."],
  [26.76, 28.04, "After Margaret passed..."],
  [28.24, 29.89, "nobody knocked on my door anymore."],
  [30.24, 31.35, "So every Friday..."],
  [31.55, 33.53, "I ordered a reason for someone to knock."],
  [33.93, 36.58, "Thank you for 156 Fridays."],
  [36.88, 38.58, "They were the best years I had left."],
] as const;
