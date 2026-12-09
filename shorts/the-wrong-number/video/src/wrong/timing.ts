// LOCKED picture timing for "The Wrong Number".
// Every visual + sound event is timed against these constants.
// Voice file public/audio/voice.mp3 starts at VOICE_OFFSET_S.

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const VOICE_OFFSET_S = 0.2;
export const TOTAL_FRAMES = 1425; // 47.5 s

export type SetId = "home" | "leo" | "street" | "phone" | "insert";

export type Shot = {
  id: string;
  from: number; // first frame (inclusive)
  to: number; // last frame (exclusive)
  set: SetId;
  note: string;
};

// Shot list (frames @30fps). Seconds in notes.
export const SHOTS: Shot[] = [
  { id: "s01_hook", from: 0, to: 90, set: "home", note: "0.0-3.0 Night, rain. Martha alone at kitchen table under lamp, phone glow on her face, typing. Push in." },
  { id: "s02_dots", from: 90, to: 155, set: "phone", note: "3.0-5.17 Phone insert: old 'Happy birthday' bubbles; at 'someone texted back' (4.0s/f121) typing dots appear on incoming side. Flash at 155." },
  { id: "s03_danny", from: 155, to: 232, set: "insert", note: "5.17-7.73 Framed photo of Danny (19, smiling, cap), faded, Ken Burns." },
  { id: "s04_cupcake", from: 232, to: 330, set: "home", note: "7.73-11.0 Martha at table, cupcake with one lit candle, phone in hands. Side wide, slow push." },
  { id: "s05_typing", from: 330, to: 412, set: "phone", note: "11.0-13.73 Phone insert: types 'Happy birthday, sweetheart.' (11.15-12.37) send; 'I miss you.' (12.57-13.28) send; Delivered." },
  { id: "s06_year1", from: 412, to: 463, set: "home", note: "13.73-15.43 Year one: CU phone face-up on table beside cupcake, screen dark. Rain window." },
  { id: "s07_year2", from: 463, to: 505, set: "phone", note: "15.43-16.83 Year two: phone thread of stacked yearly messages, all Delivered, no reply." },
  { id: "s08_year3", from: 505, to: 616, set: "home", note: "16.83-20.53 Year three: Martha at the window, back 3/4, phone held to her chest. Snow. Slow push." },
  { id: "s09_buzz", from: 616, to: 692, set: "home", note: "20.53-23.07 Year four: phone lying on table by the cupcake. BUZZ at f675 (22.5s): screen lights, phone vibrates. Kick." },
  { id: "s10_thanks", from: 692, to: 745, set: "phone", note: "23.07-24.83 Phone insert: incoming grey bubble 'Thank you, Mom.' pops in at f707." },
  { id: "s11_shake", from: 745, to: 810, set: "home", note: "24.83-27.0 CU Martha, shaking hands holding phone (24.93); raises phone to ear at f782 (26.05 'She called')." },
  { id: "s12_leo", from: 810, to: 901, set: "leo", note: "27.0-30.03 Reveal Leo (~20, hoodie) on his bed edge, small apartment at night, city lights, phone at ear, nervous." },
  { id: "s13_scroll", from: 901, to: 945, set: "phone", note: "30.03-31.5 Leo's phone: scrolling up through years of her grey incoming birthday messages." },
  { id: "s14_foster", from: 945, to: 1042, set: "leo", note: "31.5-34.73 Memory, cold & faded: little Leo (~8) alone at a small table in a bare foster room. Slow pull out." },
  { id: "s15_leocry", from: 1042, to: 1088, set: "leo", note: "34.73-36.27 CU Leo, head bowed, tear, phone at ear ('I just...')." },
  { id: "s16_marthacry", from: 1088, to: 1135, set: "home", note: "36.27-37.83 CU Martha listening, hand over mouth, tears ('wanted to know how it felt'). Flash to warm at 1135." },
  { id: "s17_door", from: 1135, to: 1172, set: "street", note: "37.83-39.07 Golden Sunday: Martha opens her green door, Leo on porch holding flowers." },
  { id: "s18_dinner", from: 1172, to: 1205, set: "home", note: "39.07-40.17 Golden: Martha and Leo at table, dinner for two, talking/laughing." },
  { id: "s19_cakes", from: 1205, to: 1298, set: "home", note: "40.17-43.27 Warm night, two cakes with candles on table. 'One for Danny' (42.33): CU cake beside Danny's framed photo." },
  { id: "s20_leocake", from: 1298, to: 1335, set: "home", note: "43.27-44.5 'And one for Leo': Leo smiling at his cake, blows candles; Martha beside him, tender." },
  { id: "s21_end", from: 1335, to: 1425, set: "home", note: "44.5-47.5 End card over warm table scene: 'Text someone you love today. <3' + follow line." },
];

// Voice phrases (seconds, already including VOICE_OFFSET_S)
export const PHRASES = [
  [0.2, 2.88, "For four years, she texted her dead son."],
  [3.23, 3.82, "This year..."],
  [4.02, 5.13, "someone texted back."],
  [5.63, 7.4, "Danny was nineteen when the accident happened."],
  [7.65, 10.85, "Every year on his birthday, Martha sent the same message to his old number."],
  [11.15, 12.37, "Happy birthday, sweetheart."],
  [12.57, 13.28, "I miss you."],
  [13.73, 14.39, "Year one."],
  [14.54, 15.23, "No reply."],
  [15.48, 16.2, "Year two."],
  [16.35, 16.83, "Nothing."],
  [17.08, 20.52, "Year three. She knew no one would answer. She just needed to say it."],
  [21.02, 21.85, "Year four..."],
  [22.2, 23.12, "her phone buzzed."],
  [23.57, 24.33, "Thank you, Mom."],
  [24.93, 25.9, "Her hands were shaking."],
  [26.05, 26.93, "She called the number."],
  [27.33, 29.82, "I'm so sorry. I got this number two years ago."],
  [30.02, 31.27, "I read every message."],
  [31.57, 32.82, "I grew up in foster care."],
  [33.02, 34.69, "Nobody ever said happy birthday to me."],
  [34.99, 35.54, "I just..."],
  [35.89, 37.15, "wanted to know how it felt."],
  [37.85, 39.76, "That Sunday, Martha made dinner for two."],
  [40.16, 42.13, "Now every year, she bakes two cakes."],
  [42.33, 43.13, "One for Danny,"],
  [43.38, 44.11, "and one for Leo."],
] as const;

// Key sound/picture sync events (frames)
export const EVENTS = {
  dotsAppear: 121,
  flash1: 155,
  typeStart: 335,
  send1: 368,
  send2: 400,
  buzz: 675,
  thanksPop: 707,
  raiseToEar: 782,
  ringStart: 790,
  flashWarm: 1135,
  doorOpen: 1140,
  candlesBlow: 1312,
} as const;
