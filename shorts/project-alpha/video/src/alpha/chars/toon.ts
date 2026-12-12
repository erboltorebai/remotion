// Canvas2D character drawing engine. Draws one character on a 600x1000
// design canvas (760x1000, rendered at RES x), soles at y=975, centred at x=380.
import {
  type GlowRect,
  INK,
  drawTwinkle,
  Pen,
  type Pt,
  ellipse,
  hashStr,
  mix,
  mulberry32,
  poly,
  rgba,
  shadeOf,
} from "./pen";
import {
  type ArmR,
  type Brow,
  type LegR,
  type PoseCtx,
  type PropR,
  type Rig,
  PODIUM_H,
  TORSO_LEN,
  poseRig,
} from "./poses";
import { drawProp } from "./props";
import type { FaceOv } from "./poses";
import type { Carry, CharId, EyeT, Expr, MouthT, PhotoKind, Pose } from "./types";

export const DESIGN_W = 760; // wide enough for arms-out poses and props
export const DESIGN_H = 1000;
export const SOLE_Y = 975;
export const CENTER_X = 380;
export const RES = 2;
export const PPM = 470; // design px per metre (same for every character)
const HEADS = 3.42; // figure height in head-heights (crown, excluding hats)

export type Spec = {
  height: number; // metres
  skin: string;
  hair: string;
  top: string;
  sleeve: string;
  legs: string;
  shoes: string;
  hunch: number;
  sh: number; // shoulder half width (HH)
  hb: number; // hem half width (HH)
  hump: number;
  belly: number;
  glasses: number; // lens radius (head widths), 0 = none
  cane: boolean;
  skirt: string | null;
  shawl: string | null;
  faceDy: number;
  armW: number; // head widths
  legW: number;
  headScale: number; // 1 adults; >1 = bigger head (kid)
  blush: number; // 0..1 rosy cheeks
  eyeShine: boolean; // white catchlights in the eyes (close-up friendly)
  shorts: string | null; // shorts colour (legs colour = bare skin below)
  skirtHem: number; // standing skirt hem height (HH)
  cuff: string | null; // sleeve cuff colour
  shortSleeve: boolean; // T-shirt: bare forearms
  stache: "thin" | "bushy" | null; // moustache
  stubble: number; // 0..1 jaw stubble
  rolled: boolean; // sleeves rolled up past the elbow
  // ---- "The Fake Psychics"
  beard: "full" | "trim" | "goatee" | null;
  beardC: string | null; // beard colour (default hair)
  glassStyle: "round" | "big" | "rimless" | "wire";
  coat: string | null; // lab / trench coat tails colour
  coatHem: number; // coat hem height (HH)
  flare: number; // bell-bottom flare 0..1
  age: number; // 0..1 soft wrinkles
  sleeveBand: string | null; // ringer tee sleeve band colour
};

const NEW = {
  stache: null,
  stubble: 0,
  rolled: false,
  beard: null,
  beardC: null,
  glassStyle: "round" as const,
  coat: null,
  coatHem: 0.6,
  flare: 0,
  age: 0,
  sleeveBand: null,
};
const OLD = { ...NEW, headScale: 1, blush: 0, eyeShine: false, shorts: null, skirtHem: 0.58, cuff: null, shortSleeve: false };
const ROBBER = { ...NEW, hunch: 0, hump: 0, cane: false, shawl: null, shorts: null, skirt: null, skirtHem: 0.58, shortSleeve: false, eyeShine: true, glasses: 0 };

export const SPECS: Record<CharId, Spec> = {
  jake: {
    ...OLD,
    height: 1.78,
    skin: "#a86a42",
    hair: "#2b1b19",
    top: "#e0453a",
    sleeve: "#e0453a",
    legs: "#4069a8",
    shoes: "#f4f0e8",
    hunch: 0,
    sh: 0.36,
    hb: 0.33,
    hump: 0,
    belly: 0,
    glasses: 0,
    cane: false,
    skirt: null,
    shawl: null,
    faceDy: 0.04,
    armW: 0.056,
    legW: 0.074,
  },
  harold: {
    ...OLD,
    height: 1.65,
    skin: "#f2c6a3",
    hair: "#f6f4ef",
    top: "#4f8b5c",
    sleeve: "#4f8b5c",
    legs: "#7d5839",
    shoes: "#8e3b46",
    hunch: 0.15,
    sh: 0.37,
    hb: 0.42,
    hump: 0.07,
    belly: 0.05,
    glasses: 0.118,
    cane: true,
    skirt: null,
    shawl: null,
    faceDy: 0,
    armW: 0.056,
    legW: 0.074,
  },
  neighbor: {
    ...OLD,
    height: 1.66,
    skin: "#d8a07a",
    hair: "#36211c",
    top: "#7e4fa5",
    sleeve: "#7e4fa5",
    legs: "#3a3f5c",
    shoes: "#2e2629",
    hunch: 0,
    sh: 0.34,
    hb: 0.35,
    hump: 0,
    belly: 0,
    glasses: 0,
    cane: false,
    skirt: null,
    shawl: null,
    faceDy: 0.01,
    armW: 0.054,
    legW: 0.07,
  },
  oldwoman: {
    ...OLD,
    height: 1.55,
    skin: "#f0caae",
    hair: "#d4d1cf",
    top: "#4d6f96",
    sleeve: "#4d6f96",
    legs: "#d9b6a0",
    shoes: "#5a3a32",
    hunch: 0.08,
    sh: 0.35,
    hb: 0.38,
    hump: 0.04,
    belly: 0.03,
    glasses: 0.1,
    cane: false,
    skirt: "#4d6f96",
    shawl: "#d4796a",
    faceDy: 0.01,
    armW: 0.054,
    legW: 0.066,
  },
  martha: {
    ...NEW,
    height: 1.55,
    skin: "#f4d0b5",
    hair: "#eeebf0",
    top: "#cf7f88",
    sleeve: "#cf7f88",
    legs: "#d8b4a0",
    shoes: "#f0a3b1",
    hunch: 0.05,
    sh: 0.35,
    hb: 0.4,
    hump: 0.03,
    belly: 0.04,
    glasses: 0.112,
    cane: false,
    skirt: "#4f7f86",
    shawl: null,
    faceDy: 0.035,
    armW: 0.056,
    legW: 0.064,
    headScale: 1.05,
    blush: 0.55,
    eyeShine: true,
    shorts: null,
    skirtHem: 0.3,
    cuff: "#b9666f",
    shortSleeve: false,
  },
  leo: {
    ...NEW,
    height: 1.8,
    skin: "#9c6244",
    hair: "#1f1519",
    top: "#76823f",
    sleeve: "#76823f",
    legs: "#4a6894",
    shoes: "#e8e1d2",
    hunch: 0.03,
    sh: 0.335,
    hb: 0.3,
    hump: 0,
    belly: 0,
    glasses: 0,
    cane: false,
    skirt: null,
    shawl: null,
    faceDy: 0.035,
    armW: 0.05,
    legW: 0.066,
    headScale: 1,
    blush: 0.3,
    eyeShine: true,
    shorts: null,
    skirtHem: 0.58,
    cuff: "#646f34",
    shortSleeve: false,
  },
  leokid: {
    ...NEW,
    height: 1.25,
    skin: "#9c6244",
    hair: "#1f1519",
    top: "#a3b3bf",
    sleeve: "#a3b3bf",
    legs: "#9c6244",
    shoes: "#c8c1b5",
    hunch: 0.04,
    sh: 0.37,
    hb: 0.42,
    hump: 0,
    belly: 0.02,
    glasses: 0,
    cane: false,
    skirt: null,
    shawl: null,
    faceDy: 0.075,
    armW: 0.06,
    legW: 0.072,
    headScale: 1.25,
    blush: 0.25,
    eyeShine: true,
    shorts: "#a8916b",
    skirtHem: 0.58,
    cuff: null,
    shortSleeve: true,
  },
  // ---------------------------------------------------- The Invisible Robber
  wheeler: {
    ...ROBBER,
    height: 1.78,
    skin: "#8d5a3b",
    hair: "#1c1416",
    top: "#22b3a4", // teal windbreaker body
    sleeve: "#7b4fc9", // purple sleeves
    legs: "#9cc0e4", // light-wash jeans
    shoes: "#f7f5f0",
    sh: 0.37,
    hb: 0.34,
    belly: 0.03,
    faceDy: 0.035,
    armW: 0.058,
    legW: 0.074,
    headScale: 1.08,
    blush: 0.3,
    cuff: "#5a36a0",
    stache: "thin",
  },
  teller: {
    ...ROBBER,
    height: 1.65,
    skin: "#ebbd98",
    hair: "#8a3a26",
    top: "#d23f6e", // fuchsia blazer
    sleeve: "#d23f6e",
    legs: "#dcae8f",
    shoes: "#2b2140",
    sh: 0.45, // shoulder pads
    hb: 0.35,
    belly: 0,
    faceDy: 0.04,
    armW: 0.054,
    legW: 0.062,
    headScale: 1.03,
    blush: 0.5,
    cuff: "#b5325c",
    skirt: "#2c3459",
    skirtHem: 0.42,
  },
  cop: {
    ...ROBBER,
    height: 1.86,
    skin: "#e7b28c",
    hair: "#5b3a26",
    top: "#26386a",
    sleeve: "#26386a",
    legs: "#1f2b4d",
    shoes: "#17151b",
    sh: 0.41,
    hb: 0.36,
    belly: 0.02,
    faceDy: 0.05,
    armW: 0.062,
    legW: 0.078,
    headScale: 1,
    blush: 0.2,
    cuff: null,
  },
  cop2: {
    ...ROBBER,
    height: 1.74,
    skin: "#a66b47",
    hair: "#1f1618",
    top: "#26386a",
    sleeve: "#26386a",
    legs: "#1f2b4d",
    shoes: "#17151b",
    sh: 0.42,
    hb: 0.45,
    belly: 0.11,
    faceDy: 0.05,
    armW: 0.066,
    legW: 0.086,
    headScale: 1.02,
    blush: 0.25,
    cuff: null,
    stache: "bushy",
  },
  detective: {
    ...ROBBER,
    height: 1.77,
    skin: "#ecbf9c",
    hair: "#6a5a52",
    top: "#c3d8ee", // pale blue shirt
    sleeve: "#c3d8ee",
    legs: "#57525e",
    shoes: "#5b3a2a",
    hunch: 0.04,
    sh: 0.37,
    hb: 0.38,
    belly: 0.07,
    faceDy: 0.035,
    armW: 0.058,
    legW: 0.076,
    headScale: 1,
    blush: 0.15,
    cuff: "#e4edf7",
    stubble: 1,
    rolled: true,
  },
  dunning: {
    ...ROBBER,
    height: 1.75,
    skin: "#f2cba9",
    hair: "#4a3123",
    top: "#c99a35", // mustard sweater vest
    sleeve: "#f4f1ea", // white shirt sleeves
    legs: "#6d5a46",
    shoes: "#4a3226",
    sh: 0.36,
    hb: 0.35,
    belly: 0.03,
    glasses: 0.112,
    faceDy: 0.035,
    armW: 0.054,
    legW: 0.07,
    headScale: 1,
    blush: 0.3,
    cuff: "#e6e1d6",
  },
  kruger: {
    ...ROBBER,
    height: 1.83,
    skin: "#f4d3b8",
    hair: "#a0784a",
    top: "#b8412f", // red flannel
    sleeve: "#b8412f",
    legs: "#4e6d9e",
    shoes: "#e9e3d6",
    sh: 0.32,
    hb: 0.29,
    belly: 0,
    glasses: 0.125,
    faceDy: 0.035,
    armW: 0.048,
    legW: 0.062,
    headScale: 1,
    blush: 0.35,
    cuff: "#8f2f22",
  },
  // ---------------------------------------------------- The Fake Psychics
  steve: {
    ...ROBBER,
    height: 1.74,
    skin: "#f3c9a5",
    hair: "#8a5228", // feathered brown
    top: "#e8ad2e", // mustard ringer tee
    sleeve: "#e8ad2e",
    legs: "#5d86c2", // flared jeans
    shoes: "#f6f2ea",
    sh: 0.34,
    hb: 0.3,
    belly: 0,
    faceDy: 0.035,
    armW: 0.05,
    legW: 0.066,
    headScale: 1.03,
    blush: 0.3,
    cuff: null,
    shortSleeve: true,
    sleeveBand: "#7a4220",
    flare: 1,
  },
  mike: {
    ...ROBBER,
    height: 1.78,
    skin: "#e2b088",
    hair: "#271a1b", // dark curls
    top: "#4f79b6", // denim jacket
    sleeve: "#4f79b6",
    legs: "#7d5436", // brown cords
    shoes: "#5a3826",
    sh: 0.37,
    hb: 0.33,
    belly: 0,
    glasses: 0.152,
    glassStyle: "big",
    faceDy: 0.04,
    armW: 0.058,
    legW: 0.07,
    headScale: 1.03,
    blush: 0.2,
    cuff: "#3e6299",
    flare: 0.75,
  },
  millionaire: {
    ...ROBBER,
    headScale: 1,
    height: 1.72,
    skin: "#f0c9ad",
    hair: "#dcd8d4", // silver
    top: "#8b9099", // grey three-piece suit
    sleeve: "#8b9099",
    legs: "#7d828b",
    shoes: "#2a2226",
    hunch: 0.05,
    sh: 0.37,
    hb: 0.37,
    belly: 0.07,
    glasses: 0.12,
    glassStyle: "rimless",
    faceDy: 0.045,
    armW: 0.056,
    legW: 0.07,
    blush: 0.5,
    cuff: "#f4f1ea",
    age: 1,
  },
  professor: {
    ...ROBBER,
    headScale: 1,
    height: 1.77,
    skin: "#f0c4a0",
    hair: "#6b4530",
    top: "#f7f7f3", // lab coat
    sleeve: "#f7f7f3",
    legs: "#5c5148",
    shoes: "#4a3226",
    sh: 0.37,
    hb: 0.37,
    belly: 0.05,
    glasses: 0.122,
    glassStyle: "round",
    faceDy: 0.035,
    armW: 0.058,
    legW: 0.072,
    blush: 0.3,
    cuff: "#e8ebee",
    beard: "trim",
    stache: "bushy",
    coat: "#f7f7f3",
    coatHem: 0.62,
    age: 0.35,
  },
  scientist: {
    ...ROBBER,
    belly: 0,
    height: 1.66,
    skin: "#f4d2b8",
    hair: "#a4532b", // auburn feathered
    top: "#f7f7f3",
    sleeve: "#f7f7f3",
    legs: "#7a5640",
    shoes: "#5a3428",
    sh: 0.33,
    hb: 0.34,
    faceDy: 0.04,
    armW: 0.05,
    legW: 0.062,
    headScale: 1.04,
    blush: 0.45,
    cuff: "#e8ebee",
    coat: "#f7f7f3",
    coatHem: 0.6,
    flare: 0.5,
  },
  randi: {
    ...ROBBER,
    headScale: 1,
    height: 1.68,
    skin: "#f1c7a7",
    hair: "#f5f3ef", // white sides
    top: "#2e3350", // dark navy suit
    sleeve: "#2e3350",
    legs: "#272b40",
    shoes: "#17151b",
    sh: 0.37,
    hb: 0.36,
    belly: 0.06,
    glasses: 0.13,
    glassStyle: "wire",
    faceDy: 0.025,
    armW: 0.056,
    legW: 0.07,
    blush: 0.5,
    cuff: "#f4f1ea",
    beard: "full",
    beardC: "#f7f5f1",
    stache: "bushy",
    age: 0.6,
  },
  reporter: {
    ...ROBBER,
    headScale: 1,
    height: 1.8,
    skin: "#e9b892",
    hair: "#4a3428",
    top: "#c9a066", // trench coat
    sleeve: "#c9a066",
    legs: "#4d4a55",
    shoes: "#3a2a22",
    sh: 0.39,
    hb: 0.38,
    belly: 0.03,
    faceDy: 0.045,
    armW: 0.06,
    legW: 0.072,
    blush: 0.2,
    cuff: "#b08a52",
    stache: "thin",
    coat: "#c9a066",
    coatHem: 0.5,
  },
  reporter2: {
    ...ROBBER,
    belly: 0,
    height: 1.68,
    skin: "#f2cdb0",
    hair: "#e9c46d", // big 80s blonde
    top: "#2f6fc4", // royal blue blazer
    sleeve: "#2f6fc4",
    legs: "#e2b89c",
    shoes: "#1d1a24",
    sh: 0.45,
    hb: 0.33,
    faceDy: 0.04,
    armW: 0.052,
    legW: 0.062,
    headScale: 1.03,
    blush: 0.55,
    cuff: "#2a62ad",
    skirt: "#262433",
    skirtHem: 0.42,
  },
  reporter3: {
    ...ROBBER,
    height: 1.75,
    skin: "#8f5a3c",
    hair: "#1d1517",
    top: "#b59a6a", // khaki photographer vest
    sleeve: "#8a3a3e", // maroon shirt
    legs: "#3f4a5e",
    shoes: "#2a2226",
    sh: 0.38,
    hb: 0.38,
    belly: 0.07,
    faceDy: 0.04,
    armW: 0.06,
    legW: 0.074,
    headScale: 1.02,
    blush: 0.25,
    cuff: "#6e2c30",
    stache: "bushy",
  },
  banachek: {
    ...ROBBER,
    height: 1.75,
    skin: "#efc4a2",
    hair: "#aaa5a8", // short grey
    top: "#26242c", // black blazer
    sleeve: "#26242c",
    legs: "#1f1d24",
    shoes: "#121015",
    sh: 0.38,
    hb: 0.34,
    belly: 0.02,
    faceDy: 0.035,
    armW: 0.056,
    legW: 0.07,
    headScale: 1.02,
    blush: 0.25,
    cuff: "#3a3644",
    beard: "goatee",
    beardC: "#9c979a",
    stache: "thin",
    age: 0.45,
  },
};

export const ALPHA_CAST: CharId[] = ["steve", "mike", "millionaire", "professor", "scientist", "randi", "reporter", "reporter2", "reporter3", "banachek"];
const ROBBER_CAST: CharId[] = ["wheeler", "teller", "cop", "cop2", "detective", "dunning", "kruger", ...ALPHA_CAST];
const isBigHair = (ch: CharId) => ch === "teller" || ch === "reporter2";
const isCop = (ch: CharId) => ch === "cop" || ch === "cop2";

// Head-heights of the whole figure (the head is scaled for the kid)
export const headsOf = (sp: Spec) => HEADS + 0.96 * (sp.headScale - 1);

// World height of the full design canvas for a character (metres)
export const canvasMetres = () => ({
  w: DESIGN_W / PPM,
  h: DESIGN_H / PPM,
  soleFromBottom: (DESIGN_H - SOLE_Y) / PPM,
});

// ---------------------------------------------------------------- timing
export const isBlinking = (char: CharId, frame: number) => {
  if (frame < 0) return false;
  const rnd = mulberry32(hashStr(char) ^ 0x9e3779b9);
  let t = 6 + Math.floor(rnd() * 30);
  while (t <= frame) {
    if (frame < t + 4) return true;
    t += 15 + Math.floor(rnd() * 55); // 0.5 .. 2.3 s
  }
  return false;
};

const talkOpen = (frame: number, seed: number) => {
  const f = Math.floor(frame / 2) * 2;
  if ((f + seed * 7) % 46 < 5) return 0;
  const a =
    Math.abs(Math.sin(f * 0.83 + seed)) *
    (0.6 + 0.4 * Math.sin(f * 0.29 + seed * 2));
  return a < 0.22 ? 0.05 : a < 0.55 ? 0.5 : 1;
};

// ---------------------------------------------------------------- faces
type FaceDef = {
  eyes: EyeT;
  bl: Brow;
  br?: Brow;
  mouth: MouthT;
  tears?: boolean;
  gaze?: Pt;
  blush?: number; // extra blush
  sweat?: boolean;
  mark?: boolean; // floating "?" (confused)
  eyes2?: EyeT; // screen-right eye (wink)
  jaw?: number; // jaw drop (stunned)
  vein?: boolean; // strain vein mark
};
const FACES: Record<Expr, FaceDef> = {
  neutral: { eyes: "dot", bl: [0, 0, 0.015], mouth: "line" },
  smile: { eyes: "dot", bl: [-0.03, -0.015, 0.03], mouth: "smile" },
  laugh: { eyes: "happy", bl: [-0.06, -0.03, 0.04], mouth: "laugh" },
  sad: { eyes: "downcast", bl: [-0.075, 0.035, -0.01], mouth: "frown", gaze: [0, 0.02] },
  surprised: { eyes: "big", bl: [-0.1, -0.085, 0.05], mouth: "o" },
  cry: { eyes: "squeeze", bl: [-0.09, 0.05, -0.015], mouth: "cry", tears: true },
  talk: { eyes: "dot", bl: [-0.025, -0.01, 0.025], mouth: "talk" },
  sly: { eyes: "half", bl: [-0.07, -0.085, 0.04], br: [0.025, 0.0, 0.0], mouth: "smirk", gaze: [-0.035, 0] },
  tender: { eyes: "soft", bl: [-0.055, 0.01, 0.02], mouth: "softSmile", blush: 0.15 },
  nervous: { eyes: "dot", bl: [-0.075, 0.0, -0.005], br: [-0.06, 0.01, 0.0], mouth: "wobble", gaze: [0.035, 0.012], sweat: true },
  teary: { eyes: "wet", bl: [-0.085, 0.03, -0.01], mouth: "pressed", blush: 0.25 },
  shock: { eyes: "shock", bl: [-0.12, -0.1, 0.06], mouth: "gasp" },
  hopeful: { eyes: "hope", bl: [-0.085, -0.03, 0.03], mouth: "shy", blush: 0.35 },
  // ---- The Invisible Robber
  smug: { eyes: "smug", bl: [-0.03, -0.02, 0.025], br: [-0.13, -0.11, 0.06], mouth: "smugGrin", gaze: [0.015, 0] },
  genius: { eyes: "spark", bl: [-0.14, -0.12, 0.06], mouth: "grin", blush: 0.1 },
  amazed: { eyes: "spark", bl: [-0.13, -0.11, 0.07], mouth: "openGrin", blush: 0.25 },
  outraged: { eyes: "wide", bl: [0.035, -0.06, 0.0], br: [-0.15, -0.12, 0.07], mouth: "yell" },
  squint: { eyes: "sting", bl: [0.04, -0.02, 0.0], mouth: "grin" },
  confused: { eyes: "dot", bl: [0.02, 0.0, 0.01], br: [-0.13, -0.11, 0.06], mouth: "skew", gaze: [0.03, -0.012], mark: true },
  // ---- The Fake Psychics
  mysterious: { eyes: "narrow", bl: [0.03, -0.02, 0.0], br: [-0.07, -0.09, 0.04], mouth: "smirk", gaze: [-0.03, 0] },
  smirk: { eyes: "dot", bl: [-0.02, -0.01, 0.02], br: [-0.12, -0.1, 0.06], mouth: "smirk", gaze: [0.012, 0] },
  stunned: { eyes: "huge", bl: [-0.15, -0.12, 0.07], mouth: "drop", jaw: 0.8 },
  strain: { eyes: "squeeze", bl: [0.07, -0.03, -0.01], mouth: "grit", vein: true },
  wink: { eyes: "dot", eyes2: "wink", bl: [-0.06, -0.06, 0.04], br: [0.035, 0.02, 0.0], mouth: "smugGrin" },
  deadpan: { eyes: "flat", bl: [0.0, 0.0, 0.004], mouth: "flat" },
  stern: { eyes: "dot", bl: [0.06, -0.03, -0.005], mouth: "tight" },
  showman: { eyes: "dot", bl: [-0.09, -0.07, 0.05], br: [-0.14, -0.12, 0.06], mouth: "grin", blush: 0.1 },
};

const MOUTH = "#5b1d2b";
const TONGUE = "#dc6b72";
const TEAR = "#7cc4ff";

type HeadArgs = {
  pen: Pen;
  sp: Spec;
  ch: CharId;
  W: number;
  H: number;
  ft: number; // face turn -1..1
  back: boolean;
  expr: Expr;
  frame: number;
  talking: boolean;
  blink: boolean;
  gaze: Pt;
  ov: FaceOv | null;
  sheen: number; // 0..1 lemon-juice glisten
  drip: number | null; // 0..1 running drop (null = a resting drop)
  sweat: number; // 0..1 sweat drops on the forehead
};

const beanPath = (W: number, H: number, ft: number, jaw = 0) => {
  const p = new Path2D();
  const cx = 0.03 * W * ft;
  const chin = 0.06 * W * ft;
  const cy = (0.5 + 0.15 * jaw) * H; // jaw drop stretches the chin
  const ly = (0.24 + 0.08 * jaw) * H;
  p.moveTo(cx, -0.52 * H);
  p.bezierCurveTo(0.34 * W + cx * 0.5, -0.53 * H, 0.5 * W, -0.3 * H, 0.5 * W, -0.02 * H);
  p.bezierCurveTo(0.5 * W, ly, 0.33 * W + chin, cy, chin, cy);
  p.bezierCurveTo(-0.33 * W + chin, cy, -0.5 * W, ly, -0.5 * W, -0.02 * H);
  p.bezierCurveTo(-0.5 * W, -0.3 * H, -0.34 * W + cx * 0.5, -0.53 * H, cx, -0.52 * H);
  p.closePath();
  return p;
};

const isLeo = (ch: CharId) => ch === "leo" || ch === "leokid";
const BROW_W: Partial<Record<CharId, number>> = {
  steve: 0.042,
  mike: 0.048,
  professor: 0.042,
  scientist: 0.03,
  reporter: 0.04,
  reporter2: 0.028,
  reporter3: 0.046,
  banachek: 0.04,
};
const NOSE_K: Partial<Record<CharId, number>> = {
  steve: 0.98,
  mike: 1.08,
  millionaire: 1.16,
  professor: 1.12,
  scientist: 0.84,
  randi: 1.22,
  reporter: 1.14,
  reporter2: 0.84,
  reporter3: 1.16,
  banachek: 1.06,
};
const lum = (hex: string) => {
  const n = parseInt(hex.replace("#", ""), 16);
  return (0.3 * ((n >> 16) & 255) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255;
};

const drawHead = (a: HeadArgs) => {
  const { pen, sp, ch, W, H, ft, back, expr, frame } = a;
  const ov: FaceOv = a.ov ?? {};
  const ctx = pen.ctx;
  const at = Math.abs(ft);
  const s = ft >= 0 ? 1 : -1;
  const skinSh = shadeOf(sp.skin);
  const hair = sp.hair;
  const hairSh = shadeOf(hair, 1.2);
  const ink = Math.max(4.4, W * 0.021);
  const fx = 0.17 * W * ft;

  // ---- back hair layer
  if (ch === "neighbor" || isBigHair(ch)) {
    const k = ch === "reporter2" ? 1.24 : ch === "teller" ? 1.14 : 1; // perm: more volume
    const circ: [number, number, number][] = [];
    for (let i = 0; i <= 12; i++) {
      const ang = Math.PI * (1.08 + (0.84 * i) / 12);
      circ.push([Math.cos(ang) * 0.6 * W * k - s * 0.04 * W * at, Math.sin(ang) * 0.6 * H * k - 0.02 * H, 0.15 * W * k]);
    }
    circ.push([-0.55 * W * k - s * 0.05 * W * at, 0.22 * H, 0.14 * W * k]);
    circ.push([0.55 * W * k - s * 0.05 * W * at, 0.22 * H, 0.14 * W * k]);
    circ.push([-0.5 * W * k - s * 0.06 * W * at, 0.4 * H, 0.12 * W * k]);
    circ.push([0.5 * W * k - s * 0.06 * W * at, 0.4 * H, 0.12 * W * k]);
    circ.push([-0.6 * W * k, 0.04 * H, 0.15 * W * k]);
    circ.push([0.6 * W * k, 0.04 * H, 0.15 * W * k]);
    pen.blob(circ, hair, { shade: hairSh, sh: W * 0.05, ink });
    if (isBigHair(ch)) {
      for (let i = 0; i < 9; i++) {
        const ang = Math.PI * (1.1 + (0.8 * i) / 8);
        const x = Math.cos(ang) * 0.62 * W * k - s * 0.04 * W * at;
        const y = Math.sin(ang) * 0.62 * H * k;
        pen.quad([x - 0.03 * W, y], [x, y + 0.04 * H], [x + 0.03 * W, y], 2.2, rgba(INK, 0.35));
      }
    }
  }
  if (ch === "oldwoman") {
    const bx = back ? 0 : -0.16 * W * ft;
    pen.blob(
      [
        [bx, -0.6 * H, 0.17 * W],
        [bx - 0.08 * W, -0.56 * H, 0.1 * W],
        [bx + 0.08 * W, -0.56 * H, 0.1 * W],
      ],
      hair,
      { shade: hairSh, sh: W * 0.04, ink },
    );
    pen.line([[bx - 0.12 * W, -0.62 * H], [bx + 0.03 * W, -0.7 * H]], 2.2, INK);
    pen.line([[bx - 0.05 * W, -0.5 * H], [bx + 0.1 * W, -0.62 * H]], 2.2, INK);
  }
  if (ch === "martha") {
    const bx = back ? 0 : -0.12 * W * ft;
    if (!back) {
      const off = -s * 0.04 * W * at;
      pen.blob(
        [
          [-0.5 * W + off, -0.2 * H, 0.14 * W],
          [0.5 * W + off, -0.2 * H, 0.14 * W],
          [-0.49 * W + off, -0.04 * H, 0.1 * W],
          [0.49 * W + off, -0.04 * H, 0.1 * W],
        ],
        hair,
        { shade: hairSh, sh: W * 0.04, ink },
      );
    }
    // soft bun on top
    pen.blob(
      [
        [bx, -0.63 * H, 0.19 * W],
        [bx - 0.11 * W, -0.57 * H, 0.12 * W],
        [bx + 0.11 * W, -0.57 * H, 0.12 * W],
      ],
      hair,
      { shade: hairSh, sh: W * 0.05, ink },
    );
    pen.quad([bx - 0.14 * W, -0.62 * H], [bx - 0.02 * W, -0.8 * H], [bx + 0.13 * W, -0.66 * H], 2.4, rgba(INK, 0.4));
    pen.quad([bx - 0.08 * W, -0.56 * H], [bx + 0.04 * W, -0.7 * H], [bx + 0.15 * W, -0.58 * H], 2.2, rgba(INK, 0.32));
    // tortoiseshell hair pin
    pen.line([[bx + 0.1 * W, -0.74 * H], [bx + 0.24 * W, -0.62 * H]], 0.03 * W, INK);
    pen.line([[bx + 0.1 * W, -0.74 * H], [bx + 0.24 * W, -0.62 * H]], 0.016 * W, "#b77a45");
  }
  if (!back && (ch === "steve" || ch === "scientist")) {
    // collar-length (steve) / shoulder-length flipped (scientist) feathered hair behind the face
    const long = ch === "scientist";
    const off = -s * 0.04 * W * at;
    const circ: [number, number, number][] = [[off, -0.28 * H, 0.5 * W]];
    for (const k of [-1, 1]) {
      const kx = k === s && at > 0.3 ? 0.78 : 1;
      circ.push([k * 0.53 * W * kx + off, -0.16 * H, 0.15 * W]);
      circ.push([k * 0.56 * W * kx + off, 0.06 * H, 0.13 * W]);
      if (long) {
        circ.push([k * 0.6 * W * kx + off, 0.28 * H, 0.13 * W]);
        circ.push([k * 0.56 * W * kx + off, 0.46 * H, 0.12 * W]);
        circ.push([k * 0.72 * W * kx + off, 0.52 * H, 0.1 * W]); // flipped-out ends
      } else {
        circ.push([k * 0.52 * W * kx + off, 0.2 * H, 0.1 * W]);
        circ.push([k * 0.6 * W * kx + off, 0.24 * H, 0.07 * W]);
      }
    }
    pen.blob(circ, hair, { shade: hairSh, sh: W * 0.045, ink });
  }
  if (!back && ch === "mike") {
    // big curly halo behind the head
    const circ: [number, number, number][] = [];
    for (let i = 0; i <= 13; i++) {
      const ang = Math.PI * (0.92 + (1.16 * i) / 13);
      circ.push([Math.cos(ang) * 0.62 * W - s * 0.04 * W * at, Math.sin(ang) * 0.6 * H - 0.12 * H, (0.15 + 0.025 * (i % 2)) * W]);
    }
    for (const k of [-1, 1]) circ.push([k * 0.62 * W - s * 0.04 * W * at, 0.12 * H, 0.12 * W]);
    pen.blob(circ, hair, { shade: hairSh, sh: W * 0.05, ink });
  }
  if (isLeo(ch) && !back) {
    const circ: [number, number, number][] = [];
    for (let i = 0; i <= 10; i++) {
      const ang = Math.PI * (1 + i / 10);
      circ.push([Math.cos(ang) * 0.5 * W - s * 0.03 * W * at, Math.sin(ang) * 0.5 * H - 0.1 * H, (0.15 + 0.02 * (i % 2)) * W]);
    }
    pen.blob(circ, hair, { shade: hairSh, sh: W * 0.04, ink });
  }

  // ---- ears
  const ear = (x: number) => {
    const big = ch === "harold" ? 1.25 : ch === "millionaire" ? 1.12 : 1;
    pen.shape(ellipse(x, 0.04 * H, 0.085 * W * big, 0.125 * H * big), sp.skin, {
      shade: skinSh,
      sh: 4,
      ink,
    });
    pen.quad([x - 0.02 * W * Math.sign(x), -0.02 * H], [x + 0.03 * W * Math.sign(x), 0.05 * H], [x - 0.01 * W * Math.sign(x), 0.1 * H], 2.4, rgba(INK, 0.7));
    if (ch === "teller" && !back) {
      // big gold hoop earrings
      ctx.save();
      ctx.lineWidth = 0.034 * W;
      ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.arc(x, 0.24 * H, 0.06 * W, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 0.016 * W;
      ctx.strokeStyle = "#f2c443";
      ctx.stroke();
      ctx.restore();
    }
  };
  if (back) {
    ear(-0.49 * W + 0.06 * W * at * s);
    ear(0.49 * W + 0.06 * W * at * s);
  } else if (at < 0.25) {
    ear(-0.5 * W);
    ear(0.5 * W);
  } else {
    ear(-s * (0.5 - 0.17 * at) * W);
  }

  // ---- head shape
  const bean = beanPath(W, H, back ? -ft * 0.5 : ft, back ? 0 : (ov.jaw ?? FACES[expr].jaw ?? 0));
  const headSkin = back ? mix(sp.skin, skinSh, 0.35) : sp.skin;
  pen.shape(bean, headSkin, { shade: shadeOf(headSkin), sh: W * 0.09, ink: ink * 1.1 });

  if (back) {
    drawBackHair(a);
    // collar at the nape (cardigan + shirt) so the fringe never reads as a beard
    const shirt = new Path2D();
    shirt.moveTo(-0.24 * W, 0.6 * H);
    shirt.quadraticCurveTo(-0.22 * W, 0.38 * H, 0, 0.37 * H);
    shirt.quadraticCurveTo(0.22 * W, 0.38 * H, 0.24 * W, 0.6 * H);
    shirt.closePath();
    const shirtC = ch === "harold" ? "#f2e8d2" : ch === "martha" ? "#f8f1e4" : ch === "leo" ? sp.top : mix(sp.top, "#ffffff", 0.3);
    pen.shape(shirt, shirtC, { ink, heavy: 0.6 });
    const col = new Path2D();
    col.moveTo(-0.3 * W, 0.66 * H);
    col.quadraticCurveTo(-0.27 * W, 0.47 * H, 0, 0.46 * H);
    col.quadraticCurveTo(0.27 * W, 0.47 * H, 0.3 * W, 0.66 * H);
    col.quadraticCurveTo(0, 0.6 * H, -0.3 * W, 0.66 * H);
    col.closePath();
    pen.shape(col, sp.top, { shade: shadeOf(sp.top), sh: 4, ink });
    return;
  }

  // ---- puffed cheeks (blowing): union with the bean silhouette
  const puff = ov.puff ?? 0;
  if (puff > 0.01) {
    const cxo = 0.4 * W * (1 - 0.3 * at);
    const cr = 0.17 * W * puff;
    const cheeks = new Path2D();
    for (const k of at > 0.3 ? [s] : [-1, 1]) {
      const e = new Path2D();
      e.ellipse(fx + k * cxo, 0.2 * H, cr, cr * 0.92, 0, 0, Math.PI * 2);
      cheeks.addPath(e);
    }
    ctx.save();
    const out = new Path2D();
    out.rect(-3 * W, -3 * H, 6 * W, 6 * H);
    out.addPath(bean);
    ctx.clip(out, "evenodd");
    pen.shape(cheeks, sp.skin, { ink: ink * 1.1 });
    ctx.restore();
    pen.fill(cheeks, sp.skin);
  }

  const def = FACES[expr];
  const eyesT: EyeT = ov.eyes ?? def.eyes;
  const eyes2T: EyeT = ov.eyes2 ?? (ov.eyes ? ov.eyes : (def.eyes2 ?? def.eyes));
  const jaw = ov.jaw ?? def.jaw ?? 0;
  const mouthT: MouthT = ov.mouth ?? def.mouth;
  const bl: Brow = ov.brows ?? def.bl;
  const br: Brow = ov.brows2 ?? ov.brows ?? def.br ?? def.bl;
  const tears = !!(ov.tears || def.tears);
  const faceDy = sp.faceDy * H - (ov.lift ?? 0) * H;
  const eY = 0.03 * H + faceDy;
  const es = 0.27 * W * (1 - 0.25 * at);
  const er = 0.043 * W;
  const gz: Pt = [
    ((def.gaze?.[0] ?? 0) + a.gaze[0]) * W * (s || 1),
    ((def.gaze?.[1] ?? 0) + a.gaze[1]) * H,
  ];
  const eyes: [number, number][] = [
    [fx - es / 2, -1],
    [fx + es / 2, 1],
  ];

  // ---- blush (soft gradient ovals)
  const blushA = Math.min(1, sp.blush + (def.blush ?? 0) + (puff > 0.3 ? 0.35 : 0) + (mouthT === "laugh" ? 0.15 : 0));
  if (blushA > 0.01) {
    const dark = lum(sp.skin) < 0.5;
    const bc = dark ? "#c8505a" : "#ff7d86";
    for (const [ex, side] of eyes) {
      if (side === s && at > 0.55) continue;
      const bx = ex + side * 0.05 * W;
      const by = eY + 0.15 * H;
      const g = ctx.createRadialGradient(bx, by, 0, bx, by, 0.1 * W);
      g.addColorStop(0, rgba(bc, (dark ? 0.5 : 0.55) * blushA));
      g.addColorStop(0.6, rgba(bc, (dark ? 0.32 : 0.35) * blushA));
      g.addColorStop(1, rgba(bc, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(bx, by, 0.1 * W, 0.065 * H, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- age: soft forehead lines, crow's feet, smile lines (kind, never harsh)
  if (sp.age > 0.01) {
    const al = 0.2 + 0.16 * sp.age;
    const lw = 0.011 * W;
    for (let i = 0; i < 2; i++) {
      const y = eY - (0.28 + 0.065 * i) * H;
      const w = (0.17 - 0.03 * i) * W;
      pen.quad([fx - w, y + 0.012 * H], [fx, y - 0.018 * H], [fx + w, y + 0.012 * H], lw, rgba(INK, al * (1 - 0.3 * i)));
    }
    for (const [ex, side] of eyes) {
      if (side === s && at > 0.55) continue;
      const ox = ex + side * 0.115 * W;
      pen.line([[ox, eY - 0.012 * H], [ox + side * 0.045 * W, eY - 0.03 * H]], lw, rgba(INK, al));
      pen.line([[ox, eY + 0.01 * H], [ox + side * 0.045 * W, eY + 0.024 * H]], lw, rgba(INK, al));
    }
    if (sp.age > 0.5 && !sp.beard) {
      for (const side of [-1, 1]) {
        if (side === s && at > 0.55) continue;
        const x0 = fx + side * 0.09 * W;
        pen.quad([x0, 0.16 * H + faceDy], [x0 + side * 0.05 * W, 0.24 * H + faceDy], [x0 + side * 0.03 * W, 0.31 * H + faceDy], lw, rgba(INK, al * 0.9));
      }
    }
  }

  // ---- lemon-juice sheen: yellow wash + glossy highlights (cheeks, forehead)
  const sheen = a.sheen;
  if (sheen > 0.01) {
    ctx.save();
    ctx.clip(bean);
    ctx.fillStyle = rgba("#ffe95a", 0.12 * sheen);
    ctx.fillRect(-W, -H, 2 * W, 2 * H);
    const gloss = (x: number, y: number, rx: number, ry: number, rot: number, al: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, rgba("#fffbe6", al));
      g.addColorStop(0.55, rgba("#fffbe6", al * 0.45));
      g.addColorStop(1, rgba("#fffbe6", 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    for (const [ex, side] of eyes) {
      if (side === s && at > 0.55) continue;
      const cxh = ex + side * 0.07 * W;
      const cyh = eY + 0.13 * H;
      gloss(cxh, cyh, 0.1 * W, 0.055 * H, -0.35 * side, 0.75 * sheen);
      // crisp specular streak
      ctx.fillStyle = rgba("#ffffff", 0.95 * sheen);
      ctx.beginPath();
      ctx.ellipse(cxh - side * 0.025 * W, cyh - 0.012 * H, 0.04 * W, 0.013 * H, -0.45 * side, 0, Math.PI * 2);
      ctx.fill();
      pen.dot(cxh + side * 0.035 * W, cyh + 0.012 * H, 0.009 * W, rgba("#ffffff", 0.9 * sheen));
    }
    // forehead
    const fy = eY - 0.25 * H;
    gloss(fx - 0.04 * W, fy, 0.2 * W, 0.05 * H, -0.12, 0.6 * sheen);
    ctx.lineCap = "round";
    ctx.strokeStyle = rgba("#ffffff", 0.9 * sheen);
    ctx.lineWidth = 0.028 * W;
    ctx.beginPath();
    ctx.moveTo(fx - 0.19 * W, fy + 0.025 * H);
    ctx.quadraticCurveTo(fx - 0.06 * W, fy - 0.03 * H, fx + 0.1 * W, fy - 0.005 * H);
    ctx.stroke();
    // chin
    gloss(fx + 0.06 * W * ft, (0.42 + 0.12 * (ov.jaw ?? 0)) * H + faceDy * 0.3, 0.07 * W, 0.03 * H, 0, 0.5 * sheen);
    ctx.restore();
  }

  // ---- cool phone light from below
  const glow = ov.glow ?? 0;
  if (glow > 0.01) {
    ctx.save();
    ctx.clip(bean);
    ctx.globalCompositeOperation = "screen";
    const g = ctx.createRadialGradient(fx, 0.8 * H, 0, fx, 0.8 * H, 1.0 * H);
    g.addColorStop(0, rgba("#b9dcff", 0.55 * glow));
    g.addColorStop(0.55, rgba("#9cc8f5", 0.22 * glow));
    g.addColorStop(1, rgba("#9cc8f5", 0));
    ctx.fillStyle = g;
    ctx.fillRect(-W, -H, 2 * W, 2 * H);
    ctx.restore();
  }

  // ---- eyes
  for (const [ex, side] of eyes) {
    const far = side === s && at > 0.3;
    const r = er * (far ? 0.9 : 1);
    drawEye(pen, ex, eY, r, side > 0 ? eyes2T : eyesT, side, a.blink, gz, sp.skin, sp.eyeShine, frame);
  }

  // ---- tears (behind glasses, over face)
  if (tears) {
    for (const [ex, side] of eyes) {
      if (side === s && at > 0.55) continue;
      const sx = ex + side * 0.01 * W;
      const top = eY + 0.06 * H;
      const bot = 0.42 * H + faceDy;
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = rgba(TEAR, 0.8);
      ctx.lineWidth = 0.062 * W;
      ctx.beginPath();
      ctx.moveTo(sx, top);
      ctx.quadraticCurveTo(sx + side * 0.04 * W, (top + bot) / 2, sx + side * 0.03 * W, bot);
      ctx.stroke();
      ctx.strokeStyle = rgba("#e4f5ff", 0.9);
      ctx.lineWidth = 0.016 * W;
      ctx.beginPath();
      ctx.moveTo(sx - side * 0.008 * W, top + 0.02 * H);
      ctx.quadraticCurveTo(sx + side * 0.03 * W, (top + bot) / 2, sx + side * 0.022 * W, bot - 0.03 * H);
      ctx.stroke();
      ctx.restore();
      // pooled tear on the lower lid
      const pool = new Path2D();
      pool.moveTo(ex - 0.07 * W, eY + 0.04 * H);
      pool.quadraticCurveTo(ex, eY + 0.12 * H, ex + 0.07 * W, eY + 0.04 * H);
      pool.quadraticCurveTo(ex, eY + 0.075 * H, ex - 0.07 * W, eY + 0.04 * H);
      pool.closePath();
      pen.shape(pool, TEAR, { ink: 2.6, heavy: 0.3 });
      // falling drops
      for (let k = 0; k < 2; k++) {
        const ph = (((frame + k * 11 + (side > 0 ? 5 : 0)) % 22) + 22) % 22 / 22;
        const dx = sx + side * 0.035 * W + side * ph * 0.03 * W;
        const dy = bot + ph * ph * 0.55 * H;
        const rr = 0.026 * W * (1 - ph * 0.3);
        ctx.save();
        ctx.globalAlpha = 1 - Math.max(0, ph - 0.7) / 0.3;
        const d = new Path2D();
        d.moveTo(dx, dy - rr * 2.1);
        d.quadraticCurveTo(dx + rr * 1.1, dy - rr * 0.2, dx, dy + rr);
        d.quadraticCurveTo(dx - rr * 1.1, dy - rr * 0.2, dx, dy - rr * 2.1);
        pen.shape(d, TEAR, { ink: 2.4, heavy: 0.4 });
        ctx.restore();
      }
    }
  }

  // ---- stubble (detective)
  if (sp.stubble > 0) {
    ctx.save();
    ctx.clip(bean);
    const jy = 0.36 * H + faceDy * 0.5;
    const g = ctx.createRadialGradient(fx + 0.04 * W * ft, jy + 0.08 * H, 0.05 * W, fx, jy, 0.5 * W);
    g.addColorStop(0, rgba("#4a3a48", 0.2 * sp.stubble));
    g.addColorStop(0.7, rgba("#4a3a48", 0.12 * sp.stubble));
    g.addColorStop(1, rgba("#4a3a48", 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(fx + 0.04 * W * ft, jy + 0.06 * H, 0.5 * W, 0.24 * H, 0, 0, Math.PI * 2);
    ctx.fill();
    const rnd = mulberry32(77);
    for (let i = 0; i < 70; i++) {
      const u = rnd() * 2 - 1;
      const v = rnd();
      const x = fx + u * 0.4 * W;
      const y = jy - 0.02 * H + v * 0.2 * H + Math.abs(u) * -0.06 * H;
      pen.dot(x, y, 0.0045 * W, rgba(INK, 0.32 * sp.stubble));
    }
    ctx.restore();
  }

  // ---- beard (full / trim / goatee): fluffy blob along the jaw; the mouth sits on top
  if (sp.beard) {
    const bc = sp.beardC ?? sp.hair;
    const jy = 0.15 * jaw * H;
    const bx = fx * 0.55;
    const circ: [number, number, number][] = [];
    if (sp.beard === "goatee") {
      circ.push([fx * 0.95, 0.44 * H + faceDy * 0.5 + jy, 0.085 * W]);
      circ.push([fx * 0.95 - 0.055 * W, 0.41 * H + faceDy * 0.5 + jy, 0.06 * W]);
      circ.push([fx * 0.95 + 0.055 * W, 0.41 * H + faceDy * 0.5 + jy, 0.06 * W]);
      circ.push([fx * 0.95, 0.52 * H + faceDy * 0.5 + jy, 0.06 * W]);
    } else {
      const full = sp.beard === "full";
      const n = 12;
      for (let i = 0; i <= n; i++) {
        const an = (Math.PI * i) / n;
        const cx0 = Math.cos(an);
        const far = cx0 * s > 0 && at > 0.3 ? 1 - 0.35 * at : 1;
        const rx = (full ? 0.47 : 0.45) * W * far;
        const y0 = full ? 0.0 : 0.08;
        const depth = (full ? 0.5 : 0.44) * H + jy;
        const rr = (full ? 0.1 + 0.07 * Math.sin(an) : 0.06 + 0.035 * Math.sin(an)) * W;
        circ.push([bx + cx0 * rx, y0 * H + Math.sin(an) * depth + faceDy * 0.4, rr]);
      }
      circ.push([fx * 0.8, (full ? 0.4 : 0.38) * H + jy * 0.8 + faceDy * 0.4, (full ? 0.22 : 0.15) * W]);
      if (full) circ.push([fx * 0.85, 0.56 * H + jy + faceDy * 0.4, 0.17 * W]);
    }
    pen.blob(circ, bc, { shade: shadeOf(bc, 0.9), sh: W * 0.035, ink: ink * 0.9 });
    // a few soft strands
    const tex = rgba(mix(bc, INK, 0.5), 0.45);
    for (let i = 0; i < (sp.beard === "goatee" ? 2 : 6); i++) {
      const u = sp.beard === "goatee" ? (i - 0.5) * 0.05 : (i - 2.5) * 0.11;
      const x = fx * 0.85 + u * W;
      const y = (sp.beard === "goatee" ? 0.47 : 0.45 + 0.04 * Math.cos(i)) * H + jy + faceDy * 0.4;
      pen.quad([x - 0.012 * W, y - 0.03 * H], [x + 0.014 * W, y], [x - 0.004 * W, y + 0.035 * H], 1.8, tex);
    }
  }

  // ---- mouth
  const mX = fx + 0.025 * W * ft;
  const mY = (ch === "harold" ? 0.315 : 0.265) * H + faceDy;
  const tk = a.talking || expr === "talk";
  const open = tk ? talkOpen(frame, hashStr(ch) % 13) : 0;
  drawMouth(pen, mouthT, mX, mY, W, H, open, tk, frame, ft, jaw);

  // ---- moustache (sits under the nose; lifts with a grin)
  if (sp.stache) {
    const wide = mouthT === "grin" || mouthT === "smugGrin" || mouthT === "openGrin" || mouthT === "laugh" ? 1 : 0;
    const mw = 0.11 * W * (1 - 0.25 * at);
    const lift = -0.016 * H * wide;
    if (sp.stache === "thin") {
      const my = mY - 0.062 * H;
      const pth = new Path2D();
      pth.moveTo(mX - mw, my + 0.022 * H + lift);
      pth.quadraticCurveTo(mX - mw * 0.55, my - 0.024 * H, mX, my - 0.012 * H);
      pth.quadraticCurveTo(mX + mw * 0.55, my - 0.024 * H, mX + mw, my + 0.022 * H + lift);
      pth.quadraticCurveTo(mX + mw * 0.5, my + 0.014 * H, mX, my + 0.018 * H);
      pth.quadraticCurveTo(mX - mw * 0.5, my + 0.014 * H, mX - mw, my + 0.022 * H + lift);
      pth.closePath();
      pen.shape(pth, hair, { ink: ink * 0.55, heavy: 0.3 });
    } else {
      const my = mY - 0.045 * H + lift * 0.5;
      const k = 1.18;
      pen.blob(
        [
          [mX - 0.13 * W * k * (1 - 0.25 * at), my + 0.03 * H, 0.055 * W],
          [mX - 0.075 * W * k * (1 - 0.25 * at), my + 0.004 * H, 0.068 * W],
          [mX, my - 0.008 * H, 0.06 * W],
          [mX + 0.075 * W * k * (1 - 0.25 * at), my + 0.004 * H, 0.068 * W],
          [mX + 0.13 * W * k * (1 - 0.25 * at), my + 0.03 * H, 0.055 * W],
        ],
        hair,
        { shade: hairSh, sh: 3.5, ink },
      );
      pen.quad([mX - 0.1 * W, my + 0.0 * H], [mX - 0.05 * W, my + 0.03 * H], [mX - 0.01 * W, my + 0.01 * H], 1.8, rgba("#6b5a62", 0.8));
      pen.quad([mX + 0.1 * W, my + 0.0 * H], [mX + 0.05 * W, my + 0.03 * H], [mX + 0.01 * W, my + 0.01 * H], 1.8, rgba("#6b5a62", 0.8));
    }
  }

  // ---- nose
  const nX = fx + 0.045 * W * ft;
  const nY = 0.14 * H + faceDy;
  if (ch === "harold") {
    // moustache first, then nose sits on it
    const lift = expr === "laugh" ? -0.025 * H : expr === "sad" || expr === "cry" ? 0.012 * H : 0;
    const my = 0.225 * H + lift;
    const mw = 1 - 0.25 * at;
    pen.blob(
      [
        [mX - 0.13 * W * mw, my + 0.025 * H, 0.055 * W],
        [mX - 0.075 * W * mw, my, 0.068 * W],
        [mX, my - 0.012 * H, 0.06 * W],
        [mX + 0.075 * W * mw, my, 0.068 * W],
        [mX + 0.13 * W * mw, my + 0.025 * H, 0.055 * W],
      ],
      hair,
      { shade: hairSh, sh: 3.5, ink },
    );
    pen.shape(ellipse(nX + 0.01 * W * ft, nY + 0.01 * H, 0.068 * W, 0.058 * H), mix(sp.skin, "#e58c78", 0.35), {
      shade: shadeOf(sp.skin),
      sh: 4,
      ink,
    });
  } else if (ch === "oldwoman" || ch === "martha") {
    const nw = ch === "martha" ? 0.046 : 0.042;
    pen.shape(ellipse(nX + 0.01 * W * ft, nY, nw * W, nw * 0.86 * W), mix(sp.skin, "#e8957f", 0.32), { ink: ink * 0.85, shade: skinSh, sh: 3 });
    pen.dot(nX - 0.012 * W + 0.01 * W * ft, nY - 0.012 * H, 0.011 * W, rgba("#ffffff", 0.7));
  } else if (ROBBER_CAST.includes(ch) && at <= 0.3) {
    const nk = NOSE_K[ch] ?? (ch === "detective" ? 1.3 : ch === "cop" || ch === "kruger" ? 1.12 : ch === "teller" ? 0.85 : 1.08);
    pen.shape(ellipse(nX, nY + 0.015 * H, 0.05 * W * nk, 0.036 * H * nk), mix(sp.skin, ch === "detective" ? "#d0605a" : "#6e3826", 0.16), { ink: ink * 0.72, shade: skinSh, sh: 2.5, heavy: 0.5 });
    pen.dot(nX - 0.014 * W, nY + 0.002 * H, 0.009 * W, rgba("#ffffff", 0.4));
  } else if (ROBBER_CAST.includes(ch)) {
    const nk = NOSE_K[ch] ?? (ch === "detective" ? 1.3 : ch === "teller" ? 0.85 : 1.1);
    const pth = new Path2D();
    pth.moveTo(nX - s * 0.01 * W, nY - 0.04 * H);
    pth.quadraticCurveTo(nX + s * 0.075 * W * nk, nY + 0.03 * H, nX + s * 0.05 * W * nk, nY + 0.05 * H);
    pth.quadraticCurveTo(nX + s * 0.01 * W, nY + 0.06 * H, nX - s * 0.02 * W, nY + 0.045 * H);
    pth.closePath();
    pen.shape(pth, mix(sp.skin, ch === "detective" ? "#d0605a" : "#6e3826", 0.12), { ink: ink * 0.7, heavy: 0.5 });
  } else if (isLeo(ch) && at <= 0.3) {
    pen.shape(ellipse(nX, nY + 0.015 * H, 0.05 * W, 0.034 * H), mix(sp.skin, "#6e3826", 0.14), { ink: ink * 0.72, shade: skinSh, sh: 2.5, heavy: 0.5 });
    pen.dot(nX - 0.014 * W, nY + 0.002 * H, 0.009 * W, rgba("#ffffff", 0.35));
  } else if (at > 0.3) {
    pen.quad([nX - 0.005 * W * s, nY - 0.03 * H], [nX + s * 0.05 * W, nY + 0.03 * H], [nX - s * 0.005 * W, nY + 0.045 * H], 0.017 * W);
  } else {
    pen.quad([nX - 0.028 * W, nY + 0.02 * H], [nX, nY + 0.055 * H], [nX + 0.028 * W, nY + 0.02 * H], 0.017 * W);
  }

  // ---- lemon-juice drop, nose shine and twinkles
  if (sheen > 0.01) {
    pen.dot(nX - 0.012 * W + 0.02 * W * ft, nY + 0.0 * H, 0.014 * W, rgba("#ffffff", 0.95 * sheen));
    const ds = at > 0.3 ? -s : -1; // near cheek
    const sx = fx + ds * 0.36 * W;
    const sy = eY - 0.02 * H;
    const exx = fx + ds * 0.27 * W;
    const eyy = (0.4 + 0.12 * (ov.jaw ?? 0)) * H;
    const t = a.drip ?? 0.62;
    const u = Math.min(1, t / 0.85);
    let dx = sx + (exx - sx) * u + ds * 0.035 * W * Math.sin(Math.PI * u);
    let dy = sy + (eyy - sy) * u;
    let al = sheen;
    if (t > 0.85) {
      const v = (t - 0.85) / 0.15;
      dy = eyy + v * v * 0.35 * H;
      dx = exx + ds * 0.01 * W * v;
      al = sheen * (1 - v * 0.8);
    }
    // wet trail
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = rgba("#ffffff", 0.5 * sheen);
    ctx.lineWidth = 0.018 * W;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    const steps = 10;
    for (let i = 1; i <= steps; i++) {
      const uu = (Math.min(u, 1) * i) / steps;
      ctx.lineTo(sx + (exx - sx) * uu + ds * 0.035 * W * Math.sin(Math.PI * uu), sy + (eyy - sy) * uu);
    }
    ctx.stroke();
    ctx.globalAlpha = Math.max(0, al);
    const rr = 0.034 * W;
    const d = new Path2D();
    d.moveTo(dx, dy - rr * 2.2);
    d.quadraticCurveTo(dx + rr * 1.15, dy - rr * 0.1, dx, dy + rr);
    d.quadraticCurveTo(dx - rr * 1.15, dy - rr * 0.1, dx, dy - rr * 2.2);
    pen.shape(d, "#fff6a8", { ink: 2.6, heavy: 0.3 });
    pen.dot(dx - rr * 0.32, dy - rr * 0.35, rr * 0.28, "#ffffff");
    ctx.restore();
    // twinkles
    const tw: [number, number, number][] = [
      [fx + 0.3 * W, eY - 0.3 * H, 0],
      [fx - 0.36 * W, eY + 0.2 * H, 2.2],
      [fx + 0.22 * W, eY + 0.24 * H, 4.1],
    ];
    for (const [x, y, ph] of tw) {
      const k = Math.max(0, Math.sin(frame * 0.33 + ph)) * sheen;
      if (k > 0.05) drawTwinkle(pen, x, y, 0.07 * W * k);
    }
  }

  // ---- front hair / hats
  drawFrontHair(a, fx);

  // ---- glasses
  if (sp.glasses > 0) {
    const gr = sp.glasses * W;
    const gs = sp.glassStyle;
    ctx.save();
    ctx.lineWidth = gs === "big" ? 0.026 * W : gs === "wire" ? 0.014 * W : gs === "rimless" ? 0.009 * W : 0.021 * W;
    ctx.strokeStyle = ch === "martha" ? "#5a3a4a" : gs === "big" ? "#3a2418" : gs === "wire" ? "#6b5a3a" : gs === "rimless" ? rgba("#6a6a78", 0.7) : INK;
    for (const [ex, side] of eyes) {
      const far = side === s && at > 0.3;
      ctx.beginPath();
      if (gs === "big") {
        // 70s oversized frames: rounded square, slightly deeper at the outer-bottom
        const gw = gr * (far ? 0.82 : 1);
        ctx.roundRect(ex - gw, eY - gr * 0.86, 2 * gw, gr * 1.86, gr * 0.55);
      } else {
        ctx.ellipse(ex, eY, gr * (far ? 0.82 : 1), gr * 0.95, 0, 0, Math.PI * 2);
      }
      ctx.fillStyle = glow > 0.01 ? rgba("#d8eeff", 0.1 + 0.3 * glow) : gs === "big" ? "rgba(225,240,255,0.16)" : "rgba(255,255,255,0.10)";
      ctx.fill();
      ctx.stroke();
      // lens sheen
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = rgba("#ffffff", 0.55 + 0.3 * glow);
      ctx.lineWidth = 0.014 * W;
      ctx.beginPath();
      ctx.arc(ex, eY, gr * (far ? 0.68 : 0.8), Math.PI * 1.1, Math.PI * 1.38);
      ctx.stroke();
      ctx.restore();
    }
    const l = eyes[0][0] + gr * (eyes[0][1] === s && at > 0.3 ? 0.82 : 1);
    const r = eyes[1][0] - gr * (eyes[1][1] === s && at > 0.3 ? 0.82 : 1);
    pen.quad([l, eY], [(l + r) / 2, eY - 0.04 * H], [r, eY], 0.018 * W, ctx.strokeStyle as string);
    // temple arm toward the visible ear
    if (at >= 0.25) {
      const ex = eyes[s > 0 ? 0 : 1][0] - s * gr;
      pen.line([[ex, eY - 0.01 * H], [-s * (0.44 - 0.17 * at) * W, 0.0]], 0.016 * W, ctx.strokeStyle as string);
    }
    ctx.restore();
  }

  // ---- brows (over glasses)
  const browY = eY - (ch === "jake" ? 0.15 : isCop(ch) ? 0.16 : 0.175) * H;
  for (const [ex, side] of eyes) {
    const b = side < 0 ? bl : br;
    const isFar = side === s && at > 0.3;
    const wf = isFar ? 0.85 : 1;
    const bk = ch === "jake" ? 0.7 : 1; // cap brim: keep Jake's brows below it
    const inner: Pt = [ex - side * 0.06 * W * wf, browY + b[0] * H * bk];
    const outer: Pt = [ex + side * 0.075 * W * wf, browY + b[1] * H * bk];
    const ctl: Pt = [(inner[0] + outer[0]) / 2, (inner[1] + outer[1]) / 2 - b[2] * H - 0.012 * H];
    if (ch === "harold" || ch === "oldwoman" || ch === "martha" || ch === "randi" || ch === "millionaire") {
      const th = ch === "harold" ? 0.05 * H : ch === "randi" ? 0.042 * H : ch === "millionaire" ? 0.032 * H : 0.028 * H;
      const pth = new Path2D();
      pth.moveTo(inner[0], inner[1] + th * 0.3);
      pth.quadraticCurveTo(ctl[0], ctl[1] - th * 0.8, outer[0] + side * 0.02 * W, outer[1] + th * 0.25);
      pth.quadraticCurveTo(ctl[0], ctl[1] + th * 0.9, inner[0], inner[1] + th * 0.3);
      pth.closePath();
      const bcol = ch === "harold" || ch === "randi" ? hair : ch === "millionaire" ? mix(hair, "#8d8580", 0.35) : mix(hair, "#7d7570", 0.45);
      pen.shape(pth, bcol, { ink: ink * (ch === "randi" ? 0.7 : 0.8), heavy: 0.5 });
    } else {
      const bw = BROW_W[ch] ??
        (ch === "wheeler" ? 0.046 : ch === "cop2" ? 0.044 : ch === "teller" ? 0.026 : ch === "leo" ? 0.038 : ch === "leokid" ? 0.034 : ROBBER_CAST.includes(ch) ? 0.036 : 0.032);
      const dark = ch === "wheeler" || ch === "cop2" || ch === "mike" || ch === "reporter3";
      const bcol = ch === "banachek" ? mix(hair, INK, 0.62) : ch === "reporter2" ? mix(hair, "#7a4a2a", 0.55) : ROBBER_CAST.includes(ch) && !dark ? mix(hair, INK, 0.5) : INK;
      pen.quad(inner, ctl, outer, bw * W, bcol);
    }
  }
  if (tears || expr === "sad" || expr === "teary" || expr === "nervous") {
    // worry crease
    pen.quad([fx - 0.012 * W, browY - 0.06 * H], [fx - 0.02 * W, browY - 0.035 * H], [fx - 0.008 * W, browY - 0.01 * H], 1.8, rgba(INK, 0.55));
  }

  // ---- nervous sweat drop
  if (def.sweat) {
    const sx = fx + 0.36 * W * (at > 0.3 ? -s : 1);
    const sy = -0.2 * H + 0.006 * H * Math.sin(frame * 0.3);
    const rr = 0.03 * W;
    const d = new Path2D();
    d.moveTo(sx, sy - rr * 2.3);
    d.quadraticCurveTo(sx + rr * 1.2, sy - rr * 0.1, sx, sy + rr);
    d.quadraticCurveTo(sx - rr * 1.2, sy - rr * 0.1, sx, sy - rr * 2.3);
    pen.shape(d, "#bfe6ff", { ink: 2.6, heavy: 0.3 });
    pen.dot(sx - rr * 0.3, sy - rr * 0.3, rr * 0.25, "#ffffff");
  }

  // ---- strain vein (cartoon cross mark on the forehead)
  if (ov.vein || def.vein) {
    const vx = fx + (at > 0.3 ? -s : 1) * 0.27 * W;
    const vy = -0.33 * H;
    const vr = 0.05 * W * (1 + 0.12 * Math.sin(frame * 1.1));
    ctx.save();
    ctx.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      const an = (i * Math.PI) / 2 + Math.PI / 4;
      const cx0 = vx + Math.cos(an) * vr * 0.95;
      const cy0 = vy + Math.sin(an) * vr * 0.95;
      ctx.beginPath();
      ctx.arc(cx0, cy0, vr * 0.62, an + Math.PI * 0.6, an + Math.PI * 1.4);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.034 * W;
      ctx.stroke();
      ctx.strokeStyle = "#e2384a";
      ctx.lineWidth = 0.018 * W;
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- sweat drops (Character sweat 0..1): beads slide down the forehead, two fly off the temples
  if (a.sweat > 0.01) {
    const n = Math.max(1, Math.round(a.sweat * 4));
    const spots: Pt[] = [
      [-0.16, -0.3],
      [0.2, -0.27],
      [-0.33, -0.12],
      [0.36, -0.1],
    ];
    for (let i = 0; i < n; i++) {
      const ph = (((frame * 0.9 + i * 13) % 34) + 34) % 34 / 34;
      const [ux, uy] = spots[i];
      const sx = fx * 0.8 + ux * W * (1 - 0.3 * at);
      const sy = uy * H + ph * 0.13 * H;
      const rr = (0.024 + 0.008 * a.sweat) * W * (0.75 + 0.3 * Math.sin(Math.PI * ph));
      const d = new Path2D();
      d.moveTo(sx, sy - rr * 2.3);
      d.quadraticCurveTo(sx + rr * 1.2, sy - rr * 0.1, sx, sy + rr);
      d.quadraticCurveTo(sx - rr * 1.2, sy - rr * 0.1, sx, sy - rr * 2.3);
      pen.shape(d, "#bfe6ff", { ink: 2.4, heavy: 0.3 });
      pen.dot(sx - rr * 0.3, sy - rr * 0.3, rr * 0.28, "#ffffff");
    }
    if (a.sweat > 0.5) {
      for (const k of [-1, 1]) {
        const ph = (((frame + (k > 0 ? 7 : 0)) % 14) + 14) % 14 / 14;
        const x = fx + k * (0.55 + 0.25 * ph) * W;
        const y = -0.38 * H - 0.16 * H * Math.sin(Math.PI * ph) + 0.1 * H * ph;
        const rr = 0.022 * W;
        const d = new Path2D();
        d.moveTo(x - k * rr * 2, y - rr * 1.2);
        d.quadraticCurveTo(x + k * rr * 0.2, y - rr * 1.2, x + k * rr, y);
        d.quadraticCurveTo(x, y + rr * 1.1, x - k * rr * 0.6, y + rr * 0.5);
        d.closePath();
        pen.shape(d, "#bfe6ff", { ink: 2.2, heavy: 0.3 });
        pen.line([[x - k * 0.06 * W, y - 0.05 * H], [x - k * 0.11 * W, y - 0.09 * H]], 2.2, rgba(INK, 0.6));
      }
    }
  }

  // ---- blowing: expanding puff arcs (+ short streams in side view)
  const blow = ov.blow ?? 0;
  if (blow > 0 && at > 0.3) {
    const fade = blow > 0.75 ? 1 - (blow - 0.75) / 0.25 : 1;
    ctx.save();
    ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      const ph = (blow * 2.2 + i / 3) % 1; // each arc travels outward and fades
      const rad = (0.1 + 0.32 * ph) * H;
      const al = fade * Math.sin(Math.PI * ph);
      ctx.globalAlpha = al;
      ctx.beginPath();
      if (at > 0.3) {
        const cx0 = mX + s * 0.04 * W;
        ctx.arc(cx0, mY + 0.02 * H, rad, s > 0 ? -0.55 : Math.PI - 0.55, s > 0 ? 0.55 : Math.PI + 0.55);
      } else {
        ctx.ellipse(mX, mY + 0.03 * H, rad, rad * 0.55, 0, Math.PI * 0.18, Math.PI * 0.82);
      }
      ctx.strokeStyle = rgba(INK, 0.55);
      ctx.lineWidth = 0.032 * W;
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 0.017 * W;
      ctx.stroke();
    }
    if (at > 0.3) {
      ctx.globalAlpha = 0.85 * fade;
      for (let i = 0; i < 2; i++) {
        const pts: Pt[] = [];
        for (let k = 0; k <= 8; k++) {
          const t = k / 8;
          pts.push([mX + s * (0.07 * W + t * 0.42 * W), mY + 0.02 * H + (i - 0.5) * 0.05 * H * (0.5 + t) + Math.sin(t * 8 - frame * 1.3 + i * 2) * 0.012 * H]);
        }
        pen.line(pts, 0.028 * W, rgba(INK, 0.5), true);
        pen.line(pts, 0.014 * W, "#ffffff", true);
      }
    }
    ctx.restore();
  }

  // ---- floating "?" (confused)
  if (def.mark) {
    const qx = fx + 0.62 * W * (at > 0.3 ? -s : 1);
    const qy = -0.66 * H + 0.02 * H * Math.sin(frame * 0.25);
    ctx.save();
    ctx.translate(qx, qy);
    ctx.rotate(0.18 * (at > 0.3 ? -s : 1));
    pen.text("?", 0, 0, `900 ${Math.round(0.42 * H)}px "Arial Black", Arial, sans-serif`, "#ffffff", { stroke: INK, lw: 0.05 * H });
    ctx.restore();
  }
};

const drawEye = (
  pen: Pen,
  x: number,
  y: number,
  r: number,
  type: EyeT,
  side: number,
  blink: boolean,
  gz: Pt,
  skin: string,
  shine: boolean,
  frame: number,
) => {
  const ctx = pen.ctx;
  const openType =
    type === "dot" ||
    type === "big" ||
    type === "half" ||
    type === "downcast" ||
    type === "wet" ||
    type === "hope" ||
    type === "spark" ||
    type === "wide" ||
    type === "smug" ||
    type === "narrow" ||
    type === "flat" ||
    type === "stare";
  if (blink && openType) {
    pen.quad([x - 1.35 * r, y + 0.1 * r], [x, y + 0.85 * r], [x + 1.35 * r, y + 0.1 * r], 0.55 * r);
    return;
  }
  const cl = (cx: number, cy: number, R: number, k = 1, wob = 0) => {
    pen.dot(cx - 0.34 * R + wob, cy - 0.36 * R, 0.33 * R * k, "#ffffff");
    pen.dot(cx + 0.32 * R, cy + 0.3 * R, 0.13 * R * k, "#ffffff");
  };
  const cx = x + gz[0];
  const cy = y + gz[1];
  switch (type) {
    case "dot": {
      const R = r * (shine ? 1.15 : 1);
      pen.dot(cx, cy, R);
      if (shine) cl(cx, cy, R);
      return;
    }
    case "big": {
      const R = r * 1.28 * (shine ? 1.06 : 1);
      pen.dot(cx, cy, R);
      if (shine) cl(cx, cy, R);
      return;
    }
    case "wet": {
      const R = r * 1.32;
      pen.dot(cx, cy, R);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = rgba("#6fb6ee", 0.5);
      ctx.beginPath();
      ctx.ellipse(cx, cy + 0.82 * R, R * 1.1, R * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      const wob = 0.07 * R * Math.sin(frame * 0.7 + side);
      pen.dot(cx - 0.3 * R + wob, cy - 0.34 * R, 0.38 * R, "#ffffff");
      pen.dot(cx + 0.36 * R, cy + 0.08 * R, 0.16 * R, "#ffffff");
      pen.dot(cx - 0.12 * R - wob, cy + 0.56 * R, 0.1 * R, "#ffffff");
      // brimming lower lid
      pen.quad([cx - 1.18 * R, cy + 0.8 * R], [cx, cy + 1.42 * R], [cx + 1.18 * R, cy + 0.8 * R], 0.36 * R, rgba(TEAR, 0.95));
      pen.quad([cx - 0.7 * R, cy + 1.02 * R], [cx - 0.2 * R, cy + 1.2 * R], [cx + 0.2 * R, cy + 1.16 * R], 0.1 * R, rgba("#ffffff", 0.9));
      return;
    }
    case "hope": {
      const R = r * 1.34;
      pen.dot(cx, cy, R);
      pen.dot(cx - 0.3 * R, cy - 0.34 * R, 0.4 * R, "#ffffff");
      pen.dot(cx + 0.36 * R, cy + 0.3 * R, 0.17 * R, "#ffffff");
      pen.dot(cx + 0.3 * R, cy - 0.5 * R, 0.08 * R, "#ffffff");
      return;
    }
    case "shock": {
      const rx = r * 1.5;
      const ry = r * 1.75;
      pen.shape(ellipse(x, y - 0.1 * r, rx, ry), "#fffaf2", { ink: 0.42 * r, heavy: 0.35 });
      const j = 0.07 * r * Math.sin(frame * 3.1 + side);
      const px = x + gz[0] * 0.5 + j;
      const py = y + gz[1] * 0.5;
      pen.dot(px, py, r * 0.62);
      pen.dot(px - 0.22 * r, py - 0.22 * r, 0.17 * r, "#ffffff");
      return;
    }
    case "sting": {
      // > <  squeezed shut, a bead of a tear and stress ticks at the outer corner
      const tip = x - side * 1.0 * r;
      pen.line([[x + side * 1.35 * r, y - 0.95 * r], [tip, y + 0.05 * r], [x + side * 1.35 * r, y + 0.95 * r]], 0.52 * r);
      const tx = x + side * 1.7 * r;
      const ty = y + 1.0 * r + 0.25 * r * Math.abs(Math.sin(frame * 0.4 + side));
      const d = new Path2D();
      d.moveTo(tx, ty - 0.75 * r);
      d.quadraticCurveTo(tx + 0.42 * r, ty - 0.05 * r, tx, ty + 0.36 * r);
      d.quadraticCurveTo(tx - 0.42 * r, ty - 0.05 * r, tx, ty - 0.75 * r);
      pen.shape(d, TEAR, { ink: 0.2 * r, heavy: 0.3 });
      pen.line([[x + side * 1.55 * r, y - 1.55 * r], [x + side * 2.05 * r, y - 2.05 * r]], 0.22 * r, rgba(INK, 0.7));
      pen.line([[x + side * 1.95 * r, y - 1.0 * r], [x + side * 2.55 * r, y - 1.15 * r]], 0.22 * r, rgba(INK, 0.7));
      return;
    }
    case "huge": {
      const rx = r * 1.95;
      const ry = r * 2.3;
      pen.shape(ellipse(x, y - 0.25 * r, rx, ry), "#fffaf2", { ink: 0.42 * r, heavy: 0.35 });
      const j = 0.06 * r * Math.sin(frame * 2.7 + side);
      const px = x + gz[0] * 0.3 + j - side * 0.12 * r;
      const py = y + gz[1] * 0.3;
      pen.dot(px, py, r * 0.5);
      pen.dot(px - 0.2 * r, py - 0.2 * r, 0.15 * r, "#ffffff");
      return;
    }
    case "wide": {
      pen.shape(ellipse(x, y - 0.15 * r, r * 1.45, r * 1.7), "#fffaf2", { ink: 0.42 * r, heavy: 0.35 });
      const px = x + gz[0] * 0.5;
      const py = y + gz[1] * 0.5 + 0.05 * r;
      pen.dot(px, py, r * 0.8);
      pen.dot(px - 0.28 * r, py - 0.3 * r, 0.24 * r, "#ffffff");
      pen.dot(px + 0.25 * r, py + 0.25 * r, 0.1 * r, "#ffffff");
      return;
    }
    case "smug": {
      // heavy, half-closed lids + cheeks pushed up: pleased with himself
      const R = r * 1.12;
      pen.dot(cx, cy + 0.15 * r, R);
      pen.dot(cx - 0.3 * R, cy + 0.1 * r, 0.24 * R, "#ffffff");
      const ly = y - 0.12 * r;
      const sl = -side * 0.12 * r;
      ctx.fillStyle = skin;
      ctx.fill(poly([[x - 1.8 * r, ly - sl - 2.4 * r], [x + 1.8 * r, ly + sl - 2.4 * r], [x + 1.8 * r, ly + sl], [x - 1.8 * r, ly - sl]]));
      const low = new Path2D();
      low.moveTo(x - 1.8 * r, y + 2.6 * r);
      low.lineTo(x - 1.8 * r, y + 1.15 * r);
      low.quadraticCurveTo(x, y + 0.55 * r, x + 1.8 * r, y + 1.15 * r);
      low.lineTo(x + 1.8 * r, y + 2.6 * r);
      low.closePath();
      ctx.fill(low);
      pen.line([[x - 1.5 * r, ly - sl * 0.85], [x + 1.5 * r, ly + sl * 0.85]], 0.55 * r);
      pen.quad([x - 1.25 * r, y + 1.1 * r], [x, y + 0.6 * r], [x + 1.25 * r, y + 1.1 * r], 0.3 * r);
      return;
    }
    case "spark": {
      // big eyes with a star catchlight (bright idea!)
      const R = r * 1.34;
      pen.dot(cx, cy, R);
      const sx0 = cx - 0.3 * R;
      const sy0 = cy - 0.3 * R;
      const k = 0.5 * R;
      const st = new Path2D();
      st.moveTo(sx0, sy0 - k);
      st.quadraticCurveTo(sx0 + k * 0.2, sy0 - k * 0.2, sx0 + k, sy0);
      st.quadraticCurveTo(sx0 + k * 0.2, sy0 + k * 0.2, sx0, sy0 + k);
      st.quadraticCurveTo(sx0 - k * 0.2, sy0 + k * 0.2, sx0 - k, sy0);
      st.quadraticCurveTo(sx0 - k * 0.2, sy0 - k * 0.2, sx0, sy0 - k);
      ctx.fillStyle = "#ffffff";
      ctx.fill(st);
      pen.dot(cx + 0.38 * R, cy + 0.32 * R, 0.15 * R, "#ffffff");
      return;
    }
    case "narrow": {
      // narrowed slit: lid slopes down toward the nose, lower lid pushed up (mysterious / sly)
      const R = r * 1.05;
      pen.dot(cx, cy + 0.12 * r, R);
      if (shine) pen.dot(cx - 0.3 * R, cy - 0.05 * r, 0.24 * R, "#ffffff");
      const ly = y - 0.28 * r;
      const d = 0.42 * r;
      const yl = ly + side * d; // at x - 1.8r
      const yr = ly - side * d; // at x + 1.8r
      ctx.fillStyle = skin;
      ctx.fill(poly([[x - 1.9 * r, yl - 2.6 * r], [x + 1.9 * r, yr - 2.6 * r], [x + 1.9 * r, yr], [x - 1.9 * r, yl]]));
      const low = new Path2D();
      low.moveTo(x - 1.9 * r, y + 2.6 * r);
      low.lineTo(x - 1.9 * r, y + 0.95 * r);
      low.quadraticCurveTo(x, y + 0.5 * r, x + 1.9 * r, y + 0.95 * r);
      low.lineTo(x + 1.9 * r, y + 2.6 * r);
      low.closePath();
      ctx.fill(low);
      pen.line([[x - 1.55 * r, yl - side * 0.05 * r], [x + 1.55 * r, yr + side * 0.05 * r]], 0.58 * r);
      pen.quad([x - 1.2 * r, y + 0.9 * r], [x, y + 0.52 * r], [x + 1.2 * r, y + 0.9 * r], 0.28 * r);
      return;
    }
    case "flat": {
      // deadpan: heavy flat lids over the top half, pupils dead ahead, faint bags
      const R = r * 1.08;
      pen.dot(cx, cy + 0.2 * r, R);
      if (shine) pen.dot(cx - 0.32 * R, cy + 0.12 * r, 0.22 * R, "#ffffff");
      const ly = y + 0.02 * r;
      ctx.fillStyle = skin;
      ctx.fill(poly([[x - 1.8 * r, ly - 2.6 * r], [x + 1.8 * r, ly - 2.6 * r], [x + 1.8 * r, ly], [x - 1.8 * r, ly]]));
      pen.line([[x - 1.5 * r, ly], [x + 1.5 * r, ly]], 0.56 * r);
      pen.quad([x - 1.0 * r, y + 1.45 * r], [x, y + 1.7 * r], [x + 1.0 * r, y + 1.45 * r], 0.2 * r, rgba(INK, 0.45));
      return;
    }
    case "stare": {
      // staring hard: whites + focused pupils, heavy brow-side lid pressing down at the nose
      pen.shape(ellipse(x, y - 0.05 * r, r * 1.38, r * 1.4), "#fffaf2", { ink: 0.4 * r, heavy: 0.35 });
      const px = x + gz[0] * 0.55;
      const py = y + gz[1] * 0.55 + 0.1 * r;
      pen.dot(px, py, r * 0.66);
      pen.dot(px - 0.22 * r, py - 0.22 * r, 0.18 * r, "#ffffff");
      const ly = y - 0.75 * r;
      const d = 0.4 * r;
      ctx.fillStyle = skin;
      ctx.fill(poly([[x - 2 * r, ly + side * d - 2.5 * r], [x + 2 * r, ly - side * d - 2.5 * r], [x + 2 * r, ly - side * d], [x - 2 * r, ly + side * d]]));
      pen.line([[x - 1.45 * r, ly + side * d * 0.75], [x + 1.45 * r, ly - side * d * 0.75]], 0.5 * r);
      return;
    }
    case "wink":
      // closed, cheek pushed up, a little lash at the outer corner
      pen.quad([x - 1.45 * r, y + 0.35 * r], [x, y - 1.15 * r], [x + 1.45 * r, y + 0.35 * r], 0.6 * r);
      pen.line([[x + side * 1.35 * r, y + 0.25 * r], [x + side * 1.9 * r, y - 0.15 * r]], 0.34 * r);
      pen.quad([x - 1.0 * r, y + 1.05 * r], [x, y + 0.7 * r], [x + 1.0 * r, y + 1.05 * r], 0.26 * r, rgba(INK, 0.6));
      return;
    case "shut":
      pen.quad([x - 1.35 * r, y - 0.05 * r], [x, y + 0.95 * r], [x + 1.35 * r, y - 0.05 * r], 0.5 * r);
      pen.quad([x + side * 1.15 * r, y + 0.05 * r], [x + side * 1.55 * r, y + 0.08 * r], [x + side * 1.75 * r, y - 0.22 * r], 0.26 * r);
      return;
    case "happy":
      pen.quad([x - 1.45 * r, y + 0.55 * r], [x, y - 1.55 * r], [x + 1.45 * r, y + 0.55 * r], 0.58 * r);
      return;
    case "soft":
      // gently closed, content eyes (warm memory)
      pen.quad([x - 1.4 * r, y + 0.35 * r], [x, y - 0.75 * r], [x + 1.4 * r, y + 0.35 * r], 0.5 * r);
      pen.quad([x + side * 1.1 * r, y + 0.25 * r], [x + side * 1.5 * r, y + 0.35 * r], [x + side * 1.7 * r, y + 0.15 * r], 0.3 * r);
      return;
    case "squeeze":
      pen.quad([x - side * 1.6 * r, y - 0.7 * r], [x + side * 0.1 * r, y + 1.05 * r], [x + side * 1.65 * r, y + 0.1 * r], 0.8 * r);
      pen.quad([x - side * 1.2 * r, y - 1.05 * r], [x + side * 0.2 * r, y - 0.55 * r], [x + side * 1.3 * r, y - 0.35 * r], 0.3 * r, rgba(INK, 0.55));
      return;
    case "half":
    case "downcast": {
      const dy = type === "downcast" ? 0.35 * r : 0.25 * r;
      const R = r * (shine ? 1.1 : 1);
      pen.dot(cx, cy + dy, R);
      if (shine) cl(cx, cy + dy + 0.15 * R, R, 0.9);
      // lid: skin over the top of the dot, then the lid line
      const slope = type === "downcast" ? side * 0.5 * r : 0.15 * r * side;
      const ly = y + (type === "half" ? 0.05 * r : -0.25 * r) + gz[1] * 0.5;
      const lid = poly([
        [x - 1.7 * r, ly - slope - 2.2 * r],
        [x + 1.7 * r, ly + slope - 2.2 * r],
        [x + 1.7 * r, ly + slope],
        [x - 1.7 * r, ly - slope],
      ]);
      ctx.fillStyle = skin;
      ctx.fill(lid);
      pen.line([[x - 1.45 * r, ly - slope * 0.85], [x + 1.45 * r, ly + slope * 0.85]], 0.5 * r);
      return;
    }
  }
};

const drawMouth = (
  pen: Pen,
  type: MouthT,
  x: number,
  y: number,
  W: number,
  H: number,
  open: number,
  talking: boolean,
  frame: number,
  ft: number,
  jaw: number,
) => {
  const lw = 0.024 * W;
  const filled = (p: Path2D, tongue: number) => {
    pen.shape(p, MOUTH, { ink: lw * 1.5, heavy: 0.4 });
    if (tongue > 0) {
      const c = pen.ctx;
      c.save();
      c.clip(p);
      pen.dot(x + 0.01 * W, y + tongue, 0.065 * W, TONGUE);
      c.restore();
    }
  };
  const openSmile = (o: number, curve: number) => {
    const w = 0.085 * W;
    const p = new Path2D();
    p.moveTo(x - w, y - 0.012 * H - curve);
    p.quadraticCurveTo(x, y + 0.012 * H, x + w, y - 0.012 * H - curve);
    p.quadraticCurveTo(x, y + (0.04 + 0.13 * o) * H, x - w, y - 0.012 * H - curve);
    p.closePath();
    filled(p, (0.05 + 0.12 * o) * H);
  };
  const openFrown = (o: number, wobble: number) => {
    const w = 0.08 * W;
    const p = new Path2D();
    const top = y - 0.005 * H;
    p.moveTo(x - w, top + 0.04 * H);
    const n = 6;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const px = x - w + 2 * w * t;
      const py = top - Math.sin(Math.PI * t) * 0.045 * H + (i % 2 ? wobble : -wobble);
      p.lineTo(px, py + (i === n ? 0.04 * H : 0));
    }
    p.quadraticCurveTo(x, top + (0.08 + 0.07 * o) * H, x - w, top + 0.04 * H);
    p.closePath();
    filled(p, (0.07 + 0.05 * o) * H);
  };
  // white top-teeth band inside an open mouth path
  const teeth = (p: Path2D, top: number, h: number) => {
    const c = pen.ctx;
    c.save();
    c.clip(p);
    c.fillStyle = "#fffaf0";
    c.fillRect(x - 0.2 * W, top - 0.05 * H, 0.4 * W, h + 0.05 * H);
    c.strokeStyle = rgba(INK, 0.5);
    c.lineWidth = lw * 0.4;
    c.beginPath();
    c.moveTo(x - 0.2 * W, top + h);
    c.lineTo(x + 0.2 * W, top + h);
    c.stroke();
    c.restore();
    c.lineJoin = "round";
    c.strokeStyle = INK;
    c.lineWidth = lw * 1.3;
    c.stroke(p);
  };
  const openGrin = (o: number) => {
    const w = 0.115 * W;
    const p = new Path2D();
    p.moveTo(x - w, y - 0.03 * H);
    p.quadraticCurveTo(x, y + 0.0 * H, x + w, y - 0.03 * H);
    p.quadraticCurveTo(x + w * 0.92, y + (0.09 + 0.1 * o) * H, x, y + (0.1 + 0.1 * o) * H);
    p.quadraticCurveTo(x - w * 0.92, y + (0.09 + 0.1 * o) * H, x - w, y - 0.03 * H);
    p.closePath();
    filled(p, (0.08 + 0.1 * o) * H);
    teeth(p, y - 0.03 * H, 0.04 * H);
  };
  const cornerCrease = (cx0: number, cy0: number, dir: number) =>
    pen.quad([cx0 + dir * 0.005 * W, cy0 - 0.035 * H], [cx0 + dir * 0.03 * W, cy0 - 0.005 * H], [cx0 + dir * 0.012 * W, cy0 + 0.025 * H], lw * 0.65);
  void ft;
  switch (type) {
    case "grin": {
      // big confident closed toothy grin
      if (talking && open > 0.1) return openGrin(open);
      const w = 0.135 * W;
      const p = new Path2D();
      p.moveTo(x - w, y - 0.035 * H);
      p.quadraticCurveTo(x, y + 0.0 * H, x + w, y - 0.035 * H);
      p.quadraticCurveTo(x + w * 0.88, y + 0.1 * H, x, y + 0.11 * H);
      p.quadraticCurveTo(x - w * 0.88, y + 0.1 * H, x - w, y - 0.035 * H);
      p.closePath();
      pen.shape(p, "#fffaf0", { ink: lw * 1.4, heavy: 0.4 });
      pen.quad([x - w * 0.8, y + 0.006 * H], [x, y + 0.07 * H], [x + w * 0.8, y + 0.006 * H], lw * 0.45, rgba(INK, 0.55));
      for (let i = -2; i <= 2; i++) {
        const tx = x + i * w * 0.3;
        pen.line([[tx, y + 0.0 * H + Math.abs(i) * -0.006 * H], [tx, y + 0.03 * H - Math.abs(i) * 0.012 * H]], lw * 0.3, rgba(INK, 0.3));
      }
      cornerCrease(x - w, y - 0.035 * H, -1);
      cornerCrease(x + w, y - 0.035 * H, 1);
      return;
    }
    case "smugGrin": {
      // lopsided: the right corner hikes up
      if (talking && open > 0.1) return openGrin(open * 0.7);
      const w = 0.11 * W;
      const L: Pt = [x - w, y - 0.005 * H];
      const R: Pt = [x + w * 1.08, y - 0.06 * H];
      const p = new Path2D();
      p.moveTo(L[0], L[1]);
      p.quadraticCurveTo(x, y + 0.0 * H, R[0], R[1]);
      p.quadraticCurveTo(x + w * 0.6, y + 0.085 * H, x - w * 0.05, y + 0.075 * H);
      p.quadraticCurveTo(x - w * 0.75, y + 0.06 * H, L[0], L[1]);
      p.closePath();
      pen.shape(p, "#fffaf0", { ink: lw * 1.35, heavy: 0.4 });
      pen.quad([x - w * 0.75, y + 0.02 * H], [x + w * 0.1, y + 0.045 * H], [x + w * 0.9, y - 0.02 * H], lw * 0.42, rgba(INK, 0.5));
      cornerCrease(R[0], R[1], 1);
      return;
    }
    case "openGrin":
      return openGrin(0.55 + (talking ? 0.45 * open : 0.15 * Math.sin(frame * 0.5)));
    case "yell": {
      const o = talking ? 0.7 + 0.3 * open : 1;
      const wob = 0.008 * H * Math.sin(frame * 1.3);
      const w = 0.1 * W;
      const p = new Path2D();
      p.moveTo(x - w, y - 0.03 * H);
      p.quadraticCurveTo(x, y - 0.06 * H + wob, x + w, y - 0.03 * H);
      p.quadraticCurveTo(x + w * 1.08, y + 0.17 * H * o, x, y + 0.19 * H * o + wob);
      p.quadraticCurveTo(x - w * 1.08, y + 0.17 * H * o, x - w, y - 0.03 * H);
      p.closePath();
      filled(p, 0.17 * H * o);
      teeth(p, y - 0.05 * H, 0.035 * H);
      return;
    }
    case "drop": {
      const h = (0.08 + 0.24 * jaw) * H;
      const w = (0.07 - 0.008 * jaw) * W;
      const p = ellipse(x, y - 0.012 * H + h / 2, w, h / 2);
      filled(p, h * 0.85);
      teeth(p, y - 0.02 * H, 0.025 * H);
      return;
    }
    case "skew": {
      if (talking && open > 0.1) return openSmile(open * 0.5, -0.004 * H);
      const pts: Pt[] = [];
      for (let i = 0; i <= 6; i++) {
        const t = i / 6;
        pts.push([x - 0.045 * W + 0.12 * W * t, y + 0.022 * H - 0.045 * H * t + Math.sin(t * Math.PI * 2) * 0.008 * H]);
      }
      pen.line(pts, lw, INK, true);
      return;
    }
    case "grit": {
      // clenched teeth: wide box of teeth, pulled corners
      if (talking && open > 0.1) return openGrin(open * 0.6);
      const w = 0.12 * W;
      const h = 0.065 * H;
      const p = new Path2D();
      p.moveTo(x - w, y - h * 0.35);
      p.quadraticCurveTo(x, y - h * 0.75, x + w, y - h * 0.35);
      p.lineTo(x + w * 0.92, y + h * 0.65);
      p.quadraticCurveTo(x, y + h * 0.95, x - w * 0.92, y + h * 0.65);
      p.closePath();
      pen.shape(p, "#fffaf0", { ink: lw * 1.4, heavy: 0.4 });
      pen.line([[x - w * 0.9, y + h * 0.12], [x + w * 0.9, y + h * 0.12]], lw * 0.45, rgba(INK, 0.6));
      for (let i = -3; i <= 3; i++) {
        const tx = x + i * w * 0.27;
        pen.line([[tx, y - h * 0.45 + Math.abs(i) * 0.04 * h], [tx, y + h * 0.7 - Math.abs(i) * 0.05 * h]], lw * 0.35, rgba(INK, 0.45));
      }
      cornerCrease(x - w, y, -1);
      cornerCrease(x + w, y, 1);
      return;
    }
    case "flat":
      if (talking && open > 0.1) return openSmile(open * 0.45, -0.006 * H);
      pen.line([[x - 0.062 * W, y + 0.004 * H], [x + 0.062 * W, y + 0.004 * H]], lw);
      return;
    case "tight":
      if (talking && open > 0.1) return openFrown(open * 0.5, 0);
      pen.quad([x - 0.058 * W, y + 0.018 * H], [x, y - 0.008 * H], [x + 0.058 * W, y + 0.018 * H], lw * 1.1);
      pen.quad([x - 0.03 * W, y + 0.075 * H], [x, y + 0.062 * H], [x + 0.03 * W, y + 0.075 * H], lw * 0.45, rgba(INK, 0.4));
      return;
    case "line":
      if (talking && open > 0.1) return openSmile(open * 0.7, 0);
      pen.quad([x - 0.065 * W, y], [x, y + 0.012 * H], [x + 0.065 * W, y], lw);
      return;
    case "smile":
      if (talking && open > 0.1) return openSmile(open, 0.02 * H);
      pen.quad([x - 0.095 * W, y - 0.025 * H], [x, y + 0.075 * H], [x + 0.095 * W, y - 0.025 * H], lw);
      return;
    case "softSmile":
      if (talking && open > 0.1) return openSmile(open * 0.6, 0.01 * H);
      pen.quad([x - 0.065 * W, y - 0.012 * H], [x, y + 0.045 * H], [x + 0.065 * W, y - 0.012 * H], lw);
      return;
    case "talk":
      if (open > 0.1) return openSmile(open, 0.012 * H);
      pen.quad([x - 0.07 * W, y - 0.01 * H], [x, y + 0.035 * H], [x + 0.07 * W, y - 0.01 * H], lw);
      return;
    case "laugh": {
      const o = 0.78 + 0.22 * Math.abs(Math.sin((frame * Math.PI) / 5)) * (talking ? open : 1);
      const w = 0.115 * W;
      const p = new Path2D();
      p.moveTo(x - w, y - 0.04 * H);
      p.quadraticCurveTo(x, y - 0.005 * H, x + w, y - 0.04 * H);
      p.quadraticCurveTo(x + w * 0.9, y + 0.2 * H * o, x, y + 0.2 * H * o);
      p.quadraticCurveTo(x - w * 0.9, y + 0.2 * H * o, x - w, y - 0.04 * H);
      p.closePath();
      filled(p, 0.17 * H * o);
      return;
    }
    case "frown":
      if (talking && open > 0.1) return openFrown(open * 0.6, 0);
      pen.quad([x - 0.075 * W, y + 0.03 * H], [x, y - 0.035 * H], [x + 0.075 * W, y + 0.03 * H], lw);
      return;
    case "o": {
      const o = talking ? 0.7 + 0.3 * open : 1;
      pen.shape(ellipse(x, y + 0.015 * H, 0.04 * W, 0.058 * H * o), MOUTH, { ink: lw * 1.5, heavy: 0.4 });
      return;
    }
    case "cry": {
      const wob = Math.sin(frame * 2.1) * 0.006 * H;
      const o = talking ? open : 0.55 + 0.45 * Math.abs(Math.sin(frame * 0.37));
      return openFrown(o, wob);
    }
    case "smirk": {
      if (talking && open > 0.1) return openSmile(open * 0.6, 0.01 * H);
      pen.quad([x - 0.07 * W, y + 0.012 * H], [x + 0.02 * W, y + 0.05 * H], [x + 0.095 * W, y - 0.035 * H], lw);
      pen.quad([x + 0.085 * W, y - 0.06 * H], [x + 0.105 * W, y - 0.04 * H], [x + 0.11 * W, y - 0.015 * H], lw * 0.6);
      return;
    }
    case "wobble": {
      if (talking && open > 0.1) return openSmile(open * 0.55, -0.006 * H);
      const pts: Pt[] = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        pts.push([x - 0.065 * W + 0.13 * W * t, y + 0.01 * H + Math.sin(i * 1.9 + frame * 0.9) * 0.011 * H - Math.sin(Math.PI * t) * 0.006 * H]);
      }
      pen.line(pts, lw, INK, true);
      return;
    }
    case "pressed": {
      const q = 0.006 * H * Math.sin(frame * 1.6);
      if (talking && open > 0.1) return openFrown(open * 0.5, q);
      pen.quad([x - 0.058 * W, y + 0.016 * H + q], [x, y - 0.012 * H], [x + 0.058 * W, y + 0.016 * H - q], lw);
      // trembling chin
      pen.quad([x - 0.035 * W, y + 0.08 * H], [x, y + 0.064 * H + q], [x + 0.035 * W, y + 0.08 * H], lw * 0.45, rgba(INK, 0.45));
      return;
    }
    case "gasp": {
      const o = 1 + 0.08 * Math.sin(frame * 0.8);
      const p = ellipse(x, y + 0.035 * H, 0.055 * W, 0.08 * H * o);
      filled(p, 0.1 * H);
      return;
    }
    case "softOpen":
      return openSmile(0.32 + (talking ? 0.4 * open : 0), 0.014 * H);
    case "shy": {
      if (talking && open > 0.1) return openSmile(open * 0.5, 0.012 * H);
      pen.quad([x - 0.06 * W, y - 0.008 * H], [x + 0.004 * W, y + 0.045 * H], [x + 0.072 * W, y - 0.022 * H], lw);
      pen.quad([x + 0.066 * W, y - 0.04 * H], [x + 0.082 * W, y - 0.026 * H], [x + 0.08 * W, y - 0.008 * H], lw * 0.55);
      return;
    }
    case "puff": {
      pen.shape(ellipse(x, y + 0.02 * H, 0.03 * W, 0.032 * H), MOUTH, { ink: lw * 1.3, heavy: 0.4 });
      pen.quad([x - 0.05 * W, y + 0.0 * H], [x - 0.058 * W, y + 0.02 * H], [x - 0.05 * W, y + 0.04 * H], lw * 0.45, rgba(INK, 0.55));
      pen.quad([x + 0.05 * W, y + 0.0 * H], [x + 0.058 * W, y + 0.02 * H], [x + 0.05 * W, y + 0.04 * H], lw * 0.45, rgba(INK, 0.55));
      return;
    }
  }
};

const drawFrontHair = (a: HeadArgs, fx: number) => {
  const { pen, sp, ch, W, H, ft } = a;
  const at = Math.abs(ft);
  const s = ft >= 0 ? 1 : -1;
  const hair = sp.hair;
  const hairSh = shadeOf(hair, 1.2);
  const ink = Math.max(4.4, W * 0.021);
  if (ch === "jake") {
    // tufts under the cap
    const tuft = (x: number, dir: number, big: number) => {
      const p = poly([
        [x - dir * 0.02 * W, -0.26 * H],
        [x + dir * 0.06 * W * big, -0.25 * H],
        [x + dir * 0.075 * W * big, -0.14 * H],
        [x + dir * 0.035 * W * big, -0.16 * H],
        [x + dir * 0.05 * W * big, -0.04 * H],
        [x + dir * 0.0, -0.1 * H],
        [x - dir * 0.03 * W, -0.02 * H],
      ]);
      pen.shape(p, hair, { ink: ink * 0.9, heavy: 0.6 });
    };
    if (at < 0.25) {
      tuft(-0.47 * W, -1, 1);
      tuft(0.47 * W, 1, 1);
    } else {
      tuft(-s * (0.44 - 0.05 * at) * W, -s, 1.6);
      tuft(s * 0.44 * W, s, 0.6);
    }
    // cap dome (sits a little high so the brows stay readable)
    pen.ctx.save();
    pen.ctx.translate(0, -0.035 * H);
    const red = sp.top;
    const redSh = shadeOf(red);
    const dome = new Path2D();
    const L = -0.54 * W - (at > 0.25 ? s * 0.02 * W : 0);
    const R = 0.54 * W - (at > 0.25 ? s * 0.02 * W : 0);
    dome.moveTo(L, -0.19 * H);
    dome.bezierCurveTo(L + 0.02 * W, -0.72 * H, R - 0.02 * W, -0.72 * H, R, -0.19 * H);
    dome.quadraticCurveTo(0.1 * W * ft, -0.25 * H, L, -0.19 * H);
    dome.closePath();
    pen.shape(dome, red, { shade: redSh, sh: W * 0.06, ink });
    // seam + button
    pen.quad([fx * 0.6, -0.62 * H], [fx * 0.9 + 0.02 * W, -0.42 * H], [fx * 1.1, -0.24 * H], 2.4, rgba(INK, 0.6));
    pen.shape(ellipse(fx * 0.4, -0.64 * H, 0.03 * W, 0.018 * H), redSh, { ink: 3 });
    // white slice emblem
    const ex = fx * 1.05;
    const em = poly([
      [ex - 0.06 * W, -0.47 * H],
      [ex + 0.06 * W, -0.47 * H],
      [ex, -0.31 * H],
    ]);
    pen.shape(em, "#fbf3e4", { ink: 3, heavy: 0.4 });
    pen.dot(ex - 0.012 * W, -0.43 * H, 0.012 * W, red);
    pen.dot(ex + 0.016 * W, -0.4 * H, 0.01 * W, red);
    // brim
    if (at < 0.3) {
      const b = new Path2D();
      b.moveTo(-0.46 * W + fx * 0.3, -0.2 * H);
      b.quadraticCurveTo(fx, -0.27 * H, 0.46 * W + fx * 0.3, -0.2 * H);
      b.quadraticCurveTo(fx * 1.2, -0.06 * H, -0.46 * W + fx * 0.3, -0.2 * H);
      b.closePath();
      pen.shape(b, mix(red, "#7a1c1c", 0.25), { ink });
    } else {
      const b = new Path2D();
      const x0 = s * 0.12 * W;
      b.moveTo(x0, -0.24 * H);
      b.quadraticCurveTo(s * 0.62 * W, -0.27 * H, s * 0.82 * W, -0.17 * H);
      b.quadraticCurveTo(s * 0.62 * W, -0.1 * H, x0, -0.17 * H);
      b.closePath();
      pen.shape(b, mix(red, "#7a1c1c", 0.25), { ink });
    }
    pen.ctx.restore();
  } else if (ch === "harold") {
    const tuft = (x: number, dir: number, k: number) => {
      pen.blob(
        [
          [x, -0.16 * H, 0.085 * W * k],
          [x + dir * 0.04 * W, -0.05 * H, 0.09 * W * k],
          [x + dir * 0.01 * W, 0.04 * H, 0.07 * W * k],
          [x - dir * 0.04 * W, -0.25 * H, 0.07 * W * k],
        ],
        hair,
        { shade: hairSh, sh: 4, ink },
      );
    };
    if (at < 0.25) {
      tuft(-0.48 * W, -1, 1);
      tuft(0.48 * W, 1, 1);
    } else {
      tuft(-s * (0.46 - 0.04 * at) * W, -s, 1.25);
      tuft(s * 0.47 * W, s, 0.75);
    }
    // a couple of brave wisps on top
    pen.quad([-0.02 * W, -0.5 * H], [0.06 * W, -0.62 * H], [0.13 * W, -0.56 * H], 2.6);
    pen.quad([0.04 * W, -0.51 * H], [0.1 * W, -0.6 * H], [0.18 * W, -0.53 * H], 2.2);
  } else if (ch === "neighbor") {
    const circ: [number, number, number][] = [];
    const n = 7;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const x = (-0.42 + 0.84 * t) * W + fx * 0.35 - s * 0.05 * W * at;
      const y = -0.36 * H - Math.sin(Math.PI * t) * 0.1 * H + (i % 2) * 0.03 * H;
      circ.push([x, y, (0.1 + 0.02 * (i % 2)) * W]);
    }
    circ.push([-0.5 * W - s * 0.03 * W * at, -0.18 * H, 0.1 * W]);
    circ.push([0.5 * W - s * 0.03 * W * at, -0.18 * H, 0.1 * W]);
    pen.blob(circ, hair, { shade: hairSh, sh: W * 0.04, ink });
    // curl marks
    for (let i = 0; i < 4; i++) {
      const x = (-0.3 + 0.2 * i) * W + fx * 0.35;
      pen.quad([x - 0.03 * W, -0.42 * H], [x, -0.36 * H], [x + 0.03 * W, -0.41 * H], 2, rgba("#7a5446", 0.9));
    }
  } else if (ch === "oldwoman") {
    const cap = new Path2D();
    const off = -s * 0.03 * W * at;
    cap.moveTo(-0.53 * W + off, 0.02 * H);
    cap.bezierCurveTo(-0.6 * W + off, -0.7 * H, 0.6 * W + off, -0.7 * H, 0.53 * W + off, 0.02 * H);
    cap.quadraticCurveTo(0.45 * W, -0.2 * H, 0.3 * W + fx * 0.4, -0.3 * H);
    cap.quadraticCurveTo(fx * 0.6 + 0.08 * W, -0.38 * H, fx * 0.6, -0.33 * H);
    cap.quadraticCurveTo(fx * 0.6 - 0.08 * W, -0.38 * H, -0.3 * W + fx * 0.4, -0.3 * H);
    cap.quadraticCurveTo(-0.45 * W, -0.2 * H, -0.53 * W + off, 0.02 * H);
    cap.closePath();
    pen.shape(cap, hair, { shade: hairSh, sh: W * 0.05, ink });
    for (const k of [-1, 1]) {
      pen.quad([fx * 0.6 + k * 0.05 * W, -0.42 * H], [k * 0.3 * W, -0.45 * H], [k * 0.44 * W, -0.15 * H], 2.2, rgba(INK, 0.5));
    }
  } else if (ch === "martha") {
    // soft silver waves, side part, swept back to the bun
    const off = -s * 0.035 * W * at;
    const part = fx * 0.6 - 0.11 * W;
    const cap = new Path2D();
    cap.moveTo(-0.545 * W + off, 0.0);
    cap.bezierCurveTo(-0.62 * W + off, -0.74 * H, 0.62 * W + off, -0.74 * H, 0.545 * W + off, 0.0);
    cap.quadraticCurveTo(0.5 * W, -0.2 * H, 0.32 * W + fx * 0.4, -0.27 * H);
    cap.bezierCurveTo(0.16 * W + fx * 0.4, -0.22 * H, part + 0.16 * W, -0.42 * H, part, -0.37 * H);
    cap.bezierCurveTo(part - 0.08 * W, -0.29 * H, -0.2 * W + fx * 0.3, -0.3 * H, -0.32 * W + fx * 0.4, -0.25 * H);
    cap.quadraticCurveTo(-0.5 * W, -0.19 * H, -0.545 * W + off, 0.0);
    cap.closePath();
    pen.shape(cap, hair, { shade: hairSh, sh: W * 0.055, ink });
    pen.quad([part, -0.43 * H], [part + 0.24 * W, -0.5 * H], [0.43 * W + off, -0.18 * H], 2.4, rgba(INK, 0.38));
    pen.quad([part + 0.05 * W, -0.52 * H], [part + 0.26 * W, -0.58 * H], [0.38 * W + off, -0.38 * H], 2.1, rgba(INK, 0.3));
    pen.quad([part, -0.43 * H], [part - 0.2 * W, -0.47 * H], [-0.43 * W + off, -0.17 * H], 2.4, rgba(INK, 0.38));
    pen.quad([-0.32 * W + off, -0.4 * H], [-0.12 * W, -0.52 * H], [0.08 * W, -0.5 * H], 0.026 * W, rgba("#ffffff", 0.7));
  } else if (ch === "wheeler" || ch === "banachek" || ch === "reporter3") {
    // short crop: rounded hairline with a high forehead, short sideburns
    const off = -s * 0.035 * W * at;
    const sb = (k: number) => (k === s && at > 0.3 ? -0.2 : -0.03) * H;
    const cap = new Path2D();
    cap.moveTo(-0.53 * W + off, -0.08 * H);
    cap.bezierCurveTo(-0.58 * W + off, -0.75 * H, 0.58 * W + off, -0.75 * H, 0.53 * W + off, -0.08 * H);
    cap.lineTo(0.515 * W + off, sb(1));
    cap.lineTo(0.46 * W + off, sb(1));
    cap.quadraticCurveTo(0.45 * W + off * 0.5, -0.27 * H, 0.35 * W + fx * 0.4, -0.35 * H);
    cap.quadraticCurveTo(fx * 0.6, -0.43 * H, -0.35 * W + fx * 0.4, -0.35 * H);
    cap.quadraticCurveTo(-0.45 * W + off * 0.5, -0.27 * H, -0.46 * W + off, sb(-1));
    cap.lineTo(-0.515 * W + off, sb(-1));
    cap.closePath();
    pen.shape(cap, hair, { shade: hairSh, sh: W * 0.035, ink });
    const tex = mix(hair, "#9a8a9a", 0.35);
    const marks: Pt[] = [
      [-0.33, -0.41],
      [-0.12, -0.46],
      [0.1, -0.47],
      [0.31, -0.42],
      [-0.2, -0.53],
      [0.02, -0.55],
      [0.22, -0.52],
    ];
    for (const [mx, my] of marks) {
      const x = mx * W + fx * 0.3 + off;
      const y = my * H;
      pen.quad([x - 0.022 * W, y + 0.004 * H], [x, y + 0.026 * H], [x + 0.022 * W, y + 0.004 * H], 2, tex);
    }
    pen.quad([-0.36 * W + off, -0.4 * H], [-0.14 * W + off, -0.56 * H], [0.1 * W + off, -0.55 * H], 0.022 * W, rgba("#ffffff", 0.2));
  } else if (isBigHair(ch)) {
    // big permed hair: curly fringe + side puffs over the back halo
    const circ: [number, number, number][] = [];
    const sx = -s * 0.05 * W * at;
    const n = 8;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      circ.push([(-0.46 + 0.92 * t) * W + fx * 0.35 + sx, -0.34 * H - Math.sin(Math.PI * t) * 0.08 * H + (i % 2) * 0.035 * H, (0.11 + 0.025 * (i % 2)) * W]);
    }
    for (let i = 0; i < 4; i++) circ.push([(-0.3 + 0.2 * i) * W + fx * 0.25 + sx, -0.55 * H - (i % 2) * 0.04 * H, 0.16 * W]);
    for (const k of at > 0.3 ? [-s] : [-1, 1]) circ.push([k * 0.57 * W + sx, -0.12 * H, 0.12 * W]);
    pen.blob(circ, hair, { shade: hairSh, sh: W * 0.05, ink });
    const curl = mix(hair, "#e8a07a", 0.35);
    for (let i = 0; i < 7; i++) {
      const x = (-0.36 + 0.12 * i) * W + fx * 0.35 + sx;
      const y = (-0.38 - 0.1 * Math.sin((Math.PI * i) / 6) + 0.05 * (i % 2)) * H;
      pen.quad([x - 0.03 * W, y], [x, y + 0.04 * H], [x + 0.03 * W, y + 0.004 * H], 2.2, curl);
    }
  } else if (isCop(ch)) {
    // police peaked cap: navy crown, black band with gold cord, badge, glossy visor
    const off = -s * 0.03 * W * at;
    for (const k of at > 0.3 ? [-s] : [-1, 1]) {
      pen.blob([[k * 0.47 * W + off, -0.17 * H, 0.075 * W], [k * 0.5 * W + off, -0.07 * H, 0.06 * W]], hair, { ink });
    }
    const navy = "#22325f";
    const bk = -s * 0.04 * W * at; // crown leans back in 3/4
    const crown = new Path2D();
    crown.moveTo(-0.51 * W + off, -0.37 * H);
    crown.lineTo(-0.67 * W + off + bk, -0.67 * H);
    crown.quadraticCurveTo(off + bk, -0.82 * H, 0.67 * W + off + bk, -0.67 * H);
    crown.lineTo(0.51 * W + off, -0.37 * H);
    crown.closePath();
    pen.shape(crown, navy, { shade: shadeOf(navy), sh: W * 0.05, ink });
    pen.quad([-0.58 * W + off + bk, -0.67 * H], [off + bk, -0.78 * H], [0.58 * W + off + bk, -0.67 * H], 0.02 * W, rgba("#ffffff", 0.2));
    const band = new Path2D();
    band.moveTo(-0.53 * W + off, -0.4 * H);
    band.quadraticCurveTo(off, -0.44 * H, 0.53 * W + off, -0.4 * H);
    band.lineTo(0.52 * W + off, -0.28 * H);
    band.quadraticCurveTo(off, -0.32 * H, -0.52 * W + off, -0.28 * H);
    band.closePath();
    pen.shape(band, "#15141a", { ink });
    pen.quad([-0.48 * W + off, -0.31 * H], [off, -0.36 * H], [0.48 * W + off, -0.31 * H], 0.016 * W, "#d9b54a");
    pen.shape(shieldPath(fx * 0.9 + off, -0.55 * H, 0.1 * W), "#f2c94c", { ink: ink * 0.7, heavy: 0.3 });
    pen.dot(fx * 0.9 + off, -0.56 * H, 0.022 * W, "#b88a1e");
    const v = new Path2D();
    if (at < 0.3) {
      v.moveTo(-0.47 * W + fx * 0.3, -0.3 * H);
      v.quadraticCurveTo(fx, -0.34 * H, 0.47 * W + fx * 0.3, -0.3 * H);
      v.quadraticCurveTo(fx * 1.2, -0.12 * H, -0.47 * W + fx * 0.3, -0.3 * H);
    } else {
      const x0 = s * 0.1 * W;
      v.moveTo(x0, -0.33 * H);
      v.quadraticCurveTo(s * 0.62 * W, -0.37 * H, s * 0.84 * W, -0.25 * H);
      v.quadraticCurveTo(s * 0.62 * W, -0.19 * H, x0, -0.26 * H);
    }
    v.closePath();
    pen.shape(v, "#111015", { ink });
    pen.quad([-0.28 * W + fx * 0.5, -0.255 * H], [fx, -0.21 * H], [0.24 * W + fx * 0.5, -0.25 * H], 0.016 * W, rgba("#ffffff", 0.35));
  } else if (ch === "detective") {
    // receding: side tufts + a few combed-over strands
    const tuft = (x: number, dir: number, k: number) => {
      pen.blob(
        [
          [x, -0.17 * H, 0.08 * W * k],
          [x + dir * 0.035 * W, -0.06 * H, 0.085 * W * k],
          [x - dir * 0.04 * W, -0.27 * H, 0.07 * W * k],
        ],
        hair,
        { shade: hairSh, sh: 4, ink },
      );
    };
    if (at < 0.25) {
      tuft(-0.48 * W, -1, 1);
      tuft(0.48 * W, 1, 1);
    } else {
      tuft(-s * (0.46 - 0.04 * at) * W, -s, 1.25);
      tuft(s * 0.47 * W, s, 0.7);
    }
    for (let i = 0; i < 3; i++) {
      const y = -0.4 - i * 0.055;
      pen.quad([-0.32 * W + fx * 0.3, (y + 0.04) * H], [0.0 + fx * 0.3, (y - 0.1) * H], [0.3 * W + fx * 0.3, (y + 0.02) * H], 3, hair);
    }
  } else if (ch === "dunning" || ch === "professor") {
    // neat side part, greying temples
    const off = -s * 0.035 * W * at;
    const part = fx * 0.6 - 0.16 * W;
    const cap = new Path2D();
    cap.moveTo(-0.545 * W + off, -0.06 * H);
    cap.bezierCurveTo(-0.62 * W + off, -0.76 * H, 0.62 * W + off, -0.76 * H, 0.545 * W + off, -0.06 * H);
    cap.quadraticCurveTo(0.5 * W, -0.22 * H, 0.32 * W + fx * 0.4, -0.3 * H);
    cap.bezierCurveTo(0.14 * W + fx * 0.4, -0.26 * H, part + 0.18 * W, -0.42 * H, part, -0.38 * H);
    cap.bezierCurveTo(part - 0.06 * W, -0.31 * H, -0.24 * W + fx * 0.3, -0.29 * H, -0.36 * W + fx * 0.4, -0.25 * H);
    cap.quadraticCurveTo(-0.5 * W, -0.18 * H, -0.545 * W + off, -0.06 * H);
    cap.closePath();
    pen.shape(cap, hair, { shade: hairSh, sh: W * 0.05, ink });
    pen.ctx.save();
    pen.ctx.clip(cap);
    for (const k of [-1, 1]) {
      pen.ctx.fillStyle = rgba("#cfc8c4", 0.75);
      pen.ctx.beginPath();
      pen.ctx.ellipse(k * 0.52 * W + off, -0.16 * H, 0.1 * W, 0.14 * H, 0, 0, Math.PI * 2);
      pen.ctx.fill();
    }
    pen.ctx.restore();
    pen.quad([part, -0.44 * H], [part + 0.26 * W, -0.52 * H], [0.44 * W + off, -0.2 * H], 2.4, rgba(INK, 0.4));
    pen.quad([part + 0.06 * W, -0.53 * H], [part + 0.3 * W, -0.6 * H], [0.38 * W + off, -0.4 * H], 2.1, rgba(INK, 0.32));
    pen.quad([-0.3 * W + off, -0.42 * H], [-0.1 * W, -0.54 * H], [0.1 * W, -0.52 * H], 0.022 * W, rgba("#ffffff", 0.25));
  } else if (ch === "kruger") {
    // 90s "curtains": middle part, floppy flaps down to the brows
    const off = -s * 0.035 * W * at;
    const pm = fx * 0.6;
    const cap = new Path2D();
    cap.moveTo(-0.56 * W + off, -0.02 * H);
    cap.bezierCurveTo(-0.63 * W + off, -0.78 * H, 0.63 * W + off, -0.78 * H, 0.56 * W + off, -0.02 * H);
    cap.quadraticCurveTo(0.5 * W, -0.2 * H, 0.36 * W + fx * 0.4, -0.15 * H);
    cap.quadraticCurveTo(0.18 * W + pm * 0.6, -0.22 * H, pm + 0.025 * W, -0.43 * H);
    cap.lineTo(pm - 0.025 * W, -0.43 * H);
    cap.quadraticCurveTo(-0.18 * W + pm * 0.6, -0.22 * H, -0.36 * W + fx * 0.4, -0.15 * H);
    cap.quadraticCurveTo(-0.5 * W, -0.2 * H, -0.56 * W + off, -0.02 * H);
    cap.closePath();
    pen.shape(cap, hair, { shade: hairSh, sh: W * 0.05, ink });
    for (const k of [-1, 1]) {
      pen.quad([pm + k * 0.03 * W, -0.47 * H], [k * 0.3 * W + pm * 0.5, -0.36 * H], [k * 0.4 * W + fx * 0.4, -0.2 * H], 2.2, rgba(INK, 0.38));
      pen.quad([pm + k * 0.05 * W, -0.56 * H], [k * 0.38 * W + pm * 0.4, -0.48 * H], [k * 0.5 * W + off, -0.26 * H], 2, rgba(INK, 0.3));
    }
    pen.quad([-0.3 * W + off, -0.5 * H], [-0.1 * W, -0.62 * H], [0.08 * W, -0.6 * H], 0.024 * W, rgba("#ffffff", 0.3));

  } else if (ch === "steve" || ch === "scientist") {
    // late-70s feathered hair: centre part, wings swept back, flicked ends over the ears
    const long = ch === "scientist";
    const off = -s * 0.035 * W * at;
    const part = fx * 0.6;
    const v = long ? 1.06 : 1;
    const sb = (long ? 0.3 : 0.08) * H;
    const cap = new Path2D();
    cap.moveTo(-0.58 * W * v + off, sb);
    cap.bezierCurveTo(-0.7 * W * v + off, -0.84 * H * v, 0.7 * W * v + off, -0.84 * H * v, 0.58 * W * v + off, sb);
    cap.quadraticCurveTo(0.5 * W + off * 0.5, -0.02 * H, 0.4 * W + fx * 0.4, -0.2 * H);
    cap.quadraticCurveTo(0.2 * W + fx * 0.5, -0.33 * H, part + 0.025 * W, -0.42 * H);
    cap.lineTo(part - 0.025 * W, -0.42 * H);
    cap.quadraticCurveTo(-0.2 * W + fx * 0.5, -0.33 * H, -0.4 * W + fx * 0.4, -0.2 * H);
    cap.quadraticCurveTo(-0.5 * W + off * 0.5, -0.02 * H, -0.58 * W * v + off, sb);
    cap.closePath();
    pen.shape(cap, hair, { shade: hairSh, sh: W * 0.05, ink });
    pen.line([[part, -0.43 * H], [part * 0.85, -0.66 * H]], 2.2, rgba(INK, 0.45));
    for (const k of [-1, 1]) {
      pen.quad([part + k * 0.03 * W, -0.5 * H], [k * 0.3 * W + fx * 0.4, -0.47 * H], [k * 0.5 * W + off, -0.14 * H], 2.4, rgba(INK, 0.38));
      pen.quad([part + k * 0.05 * W, -0.63 * H], [k * 0.42 * W + fx * 0.3, -0.62 * H], [k * 0.62 * W * v + off, -0.26 * H], 2.2, rgba(INK, 0.3));
      pen.quad([k * 0.46 * W + off, sb - 0.16 * H], [k * 0.6 * W * v + off, sb - 0.04 * H], [k * 0.66 * W * v + off, sb - 0.16 * H], 0.02 * W, rgba(mix(hair, INK, 0.5), 0.8));
    }
    pen.quad([-0.34 * W + off, -0.56 * H], [-0.14 * W, -0.7 * H], [0.06 * W, -0.68 * H], 0.026 * W, rgba("#ffffff", 0.3));
  } else if (ch === "mike") {
    // big dark curls, low over the forehead and the ears
    const circ: [number, number, number][] = [];
    const sx = -s * 0.04 * W * at;
    const n = 9;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      circ.push([(-0.52 + 1.04 * t) * W + fx * 0.3 + sx, -0.34 * H - Math.sin(Math.PI * t) * 0.14 * H + (i % 2) * 0.04 * H, (0.12 + 0.025 * (i % 2)) * W]);
    }
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      circ.push([(-0.38 + 0.76 * t) * W + fx * 0.25 + sx, -0.6 * H - Math.sin(Math.PI * t) * 0.08 * H, (0.15 + 0.02 * (i % 2)) * W]);
    }
    for (const k of at > 0.3 ? [-s] : [-1, 1]) {
      circ.push([k * 0.56 * W + sx, -0.18 * H, 0.11 * W]);
      circ.push([k * 0.59 * W + sx, -0.02 * H, 0.085 * W]);
    }
    pen.blob(circ, hair, { shade: hairSh, sh: W * 0.05, ink });
    const curl = mix(hair, "#a88a94", 0.4);
    const rnd = mulberry32(31);
    for (let i = 0; i < 16; i++) {
      const x = (-0.46 + 0.92 * rnd()) * W + fx * 0.3 + sx;
      const y = (-0.72 + 0.34 * rnd()) * H;
      const r0 = 0.028 * W;
      pen.ctx.beginPath();
      pen.ctx.arc(x, y, r0, Math.PI * 0.1, Math.PI * 1.3);
      pen.ctx.lineWidth = 2.2;
      pen.ctx.strokeStyle = curl;
      pen.ctx.stroke();
    }
  } else if (ch === "millionaire") {
    // neat silver hair, high hairline, combed to the side
    const off = -s * 0.035 * W * at;
    const part = fx * 0.6 - 0.2 * W;
    const cap = new Path2D();
    cap.moveTo(-0.54 * W + off, -0.04 * H);
    cap.bezierCurveTo(-0.6 * W + off, -0.74 * H, 0.6 * W + off, -0.74 * H, 0.54 * W + off, -0.04 * H);
    cap.quadraticCurveTo(0.5 * W, -0.26 * H, 0.36 * W + fx * 0.4, -0.38 * H);
    cap.bezierCurveTo(0.2 * W + fx * 0.4, -0.43 * H, part + 0.22 * W, -0.53 * H, part, -0.49 * H);
    cap.bezierCurveTo(part - 0.06 * W, -0.43 * H, -0.3 * W + fx * 0.3, -0.36 * H, -0.42 * W + fx * 0.4, -0.3 * H);
    cap.quadraticCurveTo(-0.5 * W, -0.2 * H, -0.54 * W + off, -0.04 * H);
    cap.closePath();
    pen.shape(cap, hair, { shade: hairSh, sh: W * 0.04, ink });
    for (let i = 0; i < 3; i++) {
      pen.quad([part + 0.04 * W, (-0.54 - 0.05 * i) * H], [part + 0.3 * W, (-0.6 - 0.04 * i) * H], [0.46 * W + off, (-0.24 - 0.1 * i) * H], 2, rgba(INK, 0.26));
    }
    pen.quad([-0.3 * W + off, -0.48 * H], [-0.1 * W, -0.6 * H], [0.1 * W, -0.58 * H], 0.022 * W, rgba("#ffffff", 0.45));
  } else if (ch === "randi") {
    // bald dome with a shine, fluffy white hair at the sides (runs into the beard)
    pen.quad([-0.3 * W + fx * 0.3, -0.4 * H], [-0.12 * W + fx * 0.3, -0.51 * H], [0.06 * W + fx * 0.3, -0.49 * H], 0.032 * W, rgba("#ffffff", 0.65));
    pen.dot(0.13 * W + fx * 0.3, -0.46 * H, 0.018 * W, rgba("#ffffff", 0.65));
    const tuft = (x: number, dir: number, k: number) => {
      pen.blob(
        [
          [x - dir * 0.02 * W, -0.21 * H, 0.09 * W * k],
          [x + dir * 0.05 * W, -0.09 * H, 0.105 * W * k],
          [x + dir * 0.03 * W, 0.04 * H, 0.09 * W * k],
          [x - dir * 0.04 * W, -0.31 * H, 0.065 * W * k],
        ],
        hair,
        { shade: hairSh, sh: 4, ink },
      );
      pen.quad([x + dir * 0.0 * W, -0.25 * H], [x + dir * 0.07 * W, -0.16 * H], [x + dir * 0.04 * W, -0.06 * H], 1.8, rgba(INK, 0.3));
    };
    if (at < 0.25) {
      tuft(-0.5 * W, -1, 1);
      tuft(0.5 * W, 1, 1);
    } else {
      tuft(-s * (0.47 - 0.04 * at) * W, -s, 1.25);
      tuft(s * 0.47 * W, s, 0.72);
    }
  } else if (ch === "reporter") {
    // 1983 fedora with a PRESS card in the band
    const off = -s * 0.03 * W * at;
    for (const k of at > 0.3 ? [-s] : [-1, 1]) {
      pen.blob([[k * 0.48 * W + off, -0.15 * H, 0.075 * W], [k * 0.5 * W + off, -0.05 * H, 0.06 * W]], hair, { ink });
    }
    const felt = "#7a5b3e";
    const bk = -s * 0.04 * W * at;
    const crown = new Path2D();
    crown.moveTo(-0.5 * W + off, -0.36 * H);
    crown.lineTo(-0.45 * W + off + bk, -0.8 * H);
    crown.quadraticCurveTo(-0.2 * W + off + bk, -0.92 * H, off + bk, -0.8 * H);
    crown.quadraticCurveTo(0.2 * W + off + bk, -0.92 * H, 0.45 * W + off + bk, -0.8 * H);
    crown.lineTo(0.5 * W + off, -0.36 * H);
    crown.closePath();
    pen.shape(crown, felt, { shade: shadeOf(felt), sh: W * 0.05, ink });
    pen.quad([off + bk, -0.8 * H], [off + bk * 0.5 + 0.02 * W, -0.7 * H], [off, -0.56 * H], 2.2, rgba(INK, 0.45));
    const band = new Path2D();
    band.moveTo(-0.51 * W + off, -0.47 * H);
    band.quadraticCurveTo(off, -0.5 * H, 0.51 * W + off, -0.47 * H);
    band.lineTo(0.5 * W + off, -0.37 * H);
    band.quadraticCurveTo(off, -0.4 * H, -0.5 * W + off, -0.37 * H);
    band.closePath();
    pen.shape(band, "#2a1e1a", { ink });
    pen.ctx.save();
    pen.ctx.translate(0.27 * W + off + fx * 0.3, -0.52 * H);
    pen.ctx.rotate(-0.22);
    pen.shape(poly([[-0.09 * W, -0.06 * H], [0.09 * W, -0.06 * H], [0.09 * W, 0.06 * H], [-0.09 * W, 0.06 * H]]), "#fbf8ee", { ink: 2.4, heavy: 0.3 });
    pen.text("PRESS", 0, 0.004 * H, `900 ${Math.round(0.055 * H)}px Arial, sans-serif`, "#c0302a");
    pen.ctx.restore();
    const b = new Path2D();
    if (at < 0.3) {
      b.moveTo(-0.8 * W + fx * 0.3, -0.34 * H);
      b.quadraticCurveTo(fx, -0.43 * H, 0.8 * W + fx * 0.3, -0.34 * H);
      b.quadraticCurveTo(fx * 1.2, -0.21 * H, -0.8 * W + fx * 0.3, -0.34 * H);
    } else {
      b.moveTo(-s * 0.72 * W, -0.36 * H);
      b.quadraticCurveTo(s * 0.1 * W, -0.44 * H, s * 0.9 * W, -0.33 * H);
      b.quadraticCurveTo(s * 0.2 * W, -0.22 * H, -s * 0.72 * W, -0.36 * H);
    }
    b.closePath();
    pen.shape(b, mix(felt, "#4a3424", 0.3), { ink });
  } else if (isLeo(ch)) {
    // soft dark curls on top, short sides
    const circ: [number, number, number][] = [];
    const n = 8;
    const sx = -s * 0.04 * W * at;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      circ.push([(-0.45 + 0.9 * t) * W + fx * 0.3 + sx, -0.33 * H - Math.sin(Math.PI * t) * 0.13 * H + (i % 2) * 0.035 * H, (0.1 + 0.025 * (i % 2)) * W]);
    }
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      circ.push([(-0.3 + 0.6 * t) * W + fx * 0.25 + sx, -0.5 * H - Math.sin(Math.PI * t) * 0.07 * H, (0.12 + 0.015 * (i % 2)) * W]);
    }
    circ.push([-0.5 * W + sx * 0.6, -0.2 * H, 0.08 * W]);
    circ.push([0.5 * W + sx * 0.6, -0.2 * H, 0.08 * W]);
    pen.blob(circ, hair, { shade: hairSh, sh: W * 0.045, ink });
    const curl = mix(hair, "#a07a84", 0.35);
    const marks: Pt[] = [
      [-0.32, -0.36],
      [-0.12, -0.44],
      [0.1, -0.45],
      [0.3, -0.37],
      [-0.2, -0.56],
      [0.02, -0.6],
      [0.22, -0.55],
    ];
    for (const [mx, my] of marks) {
      const x = mx * W + fx * 0.3 + sx;
      const y = my * H;
      pen.quad([x - 0.03 * W, y + 0.004 * H], [x - 0.005 * W, y + 0.045 * H], [x + 0.03 * W, y + 0.006 * H], 2.2, curl);
    }
  }
};

const drawBackHair = (a: HeadArgs) => {
  const { pen, sp, ch, W, H, ft } = a;
  const hair = sp.hair;
  const hairSh = shadeOf(hair, 1.2);
  const ink = Math.max(4.4, W * 0.021);
  const s = ft >= 0 ? 1 : -1;
  const at = Math.abs(ft);
  if (ch === "harold" || ch === "randi") {
    // horseshoe fringe at ear level, bald dome above
    const circ: [number, number, number][] = [];
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI * (i / 12);
      circ.push([-Math.cos(a) * 0.45 * W, -0.1 * H + Math.sin(a) * 0.26 * H, (0.07 + 0.012 * Math.sin(a * 3)) * W]);
    }
    pen.blob(circ, hair, { shade: hairSh, sh: 4, ink });
    for (let i = 0; i < 5; i++) {
      const x = (-0.24 + 0.12 * i) * W;
      pen.quad([x, 0.08 * H], [x + 0.03 * W, 0.14 * H], [x + 0.01 * W, 0.19 * H], 2, rgba(INK, 0.35));
    }
    // glasses temples over the ears
    pen.line([[-0.5 * W, -0.04 * H], [-0.4 * W, -0.06 * H]], 0.016 * W);
    pen.line([[0.5 * W, -0.04 * H], [0.4 * W, -0.06 * H]], 0.016 * W);
    if (at > 0.25) {
      // a peek of the moustache and glasses rim past the cheek
      pen.blob([[s * 0.52 * W, 0.2 * H, 0.055 * W], [s * 0.47 * W, 0.22 * H, 0.05 * W]], hair, { ink });
      pen.line([[s * 0.47 * W, -0.12 * H], [s * 0.54 * W, -0.02 * H]], 0.02 * W);
    }
  } else if (ch === "jake") {
    const cap = new Path2D();
    cap.moveTo(-0.54 * W, -0.15 * H);
    cap.bezierCurveTo(-0.52 * W, -0.72 * H, 0.52 * W, -0.72 * H, 0.54 * W, -0.15 * H);
    cap.quadraticCurveTo(0, -0.08 * H, -0.54 * W, -0.15 * H);
    pen.blob([[-0.3 * W, 0.1 * H, 0.14 * W], [0, 0.14 * H, 0.15 * W], [0.3 * W, 0.1 * H, 0.14 * W], [0, -0.1 * H, 0.35 * W]], hair, { ink });
    pen.shape(cap, sp.top, { shade: shadeOf(sp.top), sh: W * 0.06, ink });
  } else if (ch === "neighbor" || ch === "teller") {
    const k = ch === "teller" ? 1.16 : 1;
    const circ: [number, number, number][] = [];
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      circ.push([Math.cos(ang) * 0.42 * W * k, Math.sin(ang) * 0.42 * H * k + 0.05 * H, 0.16 * W * k]);
    }
    pen.blob(circ, hair, { shade: hairSh, sh: W * 0.04, ink });
  } else if (ch === "martha") {
    pen.blob([[0, -0.13 * H, 0.47 * W], [0, 0.12 * H, 0.36 * W]], hair, { shade: hairSh, sh: W * 0.05, ink });
    // strands sweeping up to the bun
    for (const k of [-0.36, -0.18, 0, 0.18, 0.36]) {
      pen.quad([k * W, 0.3 * H], [k * 0.7 * W, -0.1 * H], [k * 0.25 * W, -0.5 * H], 2.2, rgba(INK, 0.3));
    }
    pen.blob([[0, -0.62 * H, 0.19 * W], [-0.1 * W, -0.56 * H, 0.12 * W], [0.1 * W, -0.56 * H, 0.12 * W]], hair, { shade: hairSh, sh: W * 0.05, ink });
    pen.quad([-0.13 * W, -0.62 * H], [0, -0.78 * H], [0.13 * W, -0.64 * H], 2.4, rgba(INK, 0.4));
    pen.quad([-0.06 * W, -0.55 * H], [0.05 * W, -0.68 * H], [0.14 * W, -0.57 * H], 2.2, rgba(INK, 0.32));
    pen.line([[0.08 * W, -0.74 * H], [0.24 * W, -0.62 * H]], 0.03 * W, INK);
    pen.line([[0.08 * W, -0.74 * H], [0.24 * W, -0.62 * H]], 0.016 * W, "#b77a45");
    pen.quad([-0.25 * W, -0.42 * H], [-0.05 * W, -0.55 * H], [0.15 * W, -0.5 * H], 0.026 * W, rgba("#ffffff", 0.7));
  } else if (isLeo(ch)) {
    const circ: [number, number, number][] = [];
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      if (Math.sin(ang) > 0.5) continue;
      circ.push([Math.cos(ang) * 0.44 * W, Math.sin(ang) * 0.46 * H - 0.06 * H, (0.13 + 0.02 * (i % 2)) * W]);
    }
    circ.push([0, -0.1 * H, 0.42 * W]);
    pen.blob(circ, hair, { shade: hairSh, sh: W * 0.04, ink });
    const curl = mix(hair, "#a07a84", 0.35);
    for (let i = 0; i < 9; i++) {
      const x = (-0.3 + 0.075 * i) * W;
      const y = (-0.35 + 0.22 * Math.sin(i * 1.7)) * H;
      pen.quad([x - 0.03 * W, y], [x, y + 0.04 * H], [x + 0.03 * W, y], 2.2, curl);
    }
  } else if (isCop(ch)) {
    pen.blob([[0, -0.1 * H, 0.47 * W], [0, 0.12 * H, 0.38 * W]], hair, { shade: hairSh, sh: W * 0.04, ink });
    const navy = "#22325f";
    const crown = new Path2D();
    crown.moveTo(-0.52 * W, -0.3 * H);
    crown.lineTo(-0.66 * W, -0.64 * H);
    crown.quadraticCurveTo(0, -0.8 * H, 0.66 * W, -0.64 * H);
    crown.lineTo(0.52 * W, -0.3 * H);
    crown.closePath();
    pen.shape(crown, navy, { shade: shadeOf(navy), sh: W * 0.05, ink });
    const band = new Path2D();
    band.moveTo(-0.53 * W, -0.36 * H);
    band.quadraticCurveTo(0, -0.4 * H, 0.53 * W, -0.36 * H);
    band.lineTo(0.52 * W, -0.25 * H);
    band.quadraticCurveTo(0, -0.29 * H, -0.52 * W, -0.25 * H);
    band.closePath();
    pen.shape(band, "#15141a", { ink });
  } else if (ch === "detective") {
    const circ: [number, number, number][] = [];
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI * (i / 12);
      circ.push([-Math.cos(a) * 0.45 * W, -0.1 * H + Math.sin(a) * 0.26 * H, (0.07 + 0.012 * Math.sin(a * 3)) * W]);
    }
    pen.blob(circ, hair, { shade: hairSh, sh: 4, ink });
  } else if (ROBBER_CAST.includes(ch)) {
    pen.blob([[0, -0.13 * H, 0.49 * W], [0, 0.1 * H, 0.4 * W]], hair, { shade: hairSh, sh: W * 0.04, ink });
    if (ch === "kruger") pen.blob([[-0.3 * W, 0.3 * H, 0.14 * W], [0, 0.34 * H, 0.15 * W], [0.3 * W, 0.3 * H, 0.14 * W]], hair, { ink });
  } else {
    pen.blob([[0, -0.15 * H, 0.45 * W], [0, -0.55 * H, 0.17 * W]], hair, { shade: hairSh, sh: W * 0.04, ink });
  }
};

// Police / detective badge shield centred at (x, y), width w
const shieldPath = (x: number, y: number, w: number) =>
  poly([
    [x - 0.5 * w, y - 0.55 * w],
    [x - 0.2 * w, y - 0.45 * w],
    [x, y - 0.62 * w],
    [x + 0.2 * w, y - 0.45 * w],
    [x + 0.5 * w, y - 0.55 * w],
    [x + 0.45 * w, y + 0.15 * w],
    [x, y + 0.6 * w],
    [x - 0.45 * w, y + 0.15 * w],
  ]);

// ---------------------------------------------------------------- body
const ik = (root: Pt, target: Pt, a: number, b: number, pref: Pt): Pt => {
  let dx = target[0] - root[0];
  let dy = target[1] - root[1];
  let d = Math.hypot(dx, dy);
  if (d < 1e-6) {
    dx = 0;
    dy = -1;
    d = 1;
  }
  const dd = Math.min((a + b) * 0.999, Math.max(Math.abs(a - b) * 1.001 + 1e-4, d));
  const ux = dx / d;
  const uy = dy / d;
  const x = (a * a - b * b + dd * dd) / (2 * dd);
  const h = Math.sqrt(Math.max(0, a * a - x * x));
  const mx = root[0] + ux * x;
  const my = root[1] + uy * x;
  const c1: Pt = [mx - uy * h, my + ux * h];
  const c2: Pt = [mx + uy * h, my - ux * h];
  const s1 = (c1[0] - mx) * pref[0] + (c1[1] - my) * pref[1];
  return s1 >= 0 ? c1 : c2;
};

export type DrawParams = {
  char: CharId;
  pose: Pose;
  expr: Expr;
  frame: number;
  facing: 1 | -1 | 0;
  talking: boolean;
  carry: Carry;
  photo: PhotoKind;
  seatHeight: number | null;
  mirror: boolean;
  tableHeight: number | null; // metres; null = 0.76 (0.6 for leokid)
  res: number; // canvas px per design px (RES = 2 default)
  sheen: number; // 0..1 lemon-juice glisten on the face
  drip: number | null; // 0..1 running juice drop (null = resting drop when sheen > 0)
  sweat: number; // 0..1 sweat drops
  glow: number; // 0..1 mystic aura around the hands
  bend: number; // 0..1 spoon bend (spoon props)
};

// Draws the character; returns the lit phone screens (for HDR glow quads).
export const drawCharacter = (ctx: CanvasRenderingContext2D, p: DrawParams): GlowRect[] => {
  const sp = SPECS[p.char];
  const heads = headsOf(sp);
  const hh = (sp.height * PPM) / heads; // px per head-height
  const W = hh / 0.93;
  const m = sp.height / heads; // metres per HH
  const hk = sp.headScale;
  const res = p.res;
  const side = p.facing !== 0;
  const mir = p.facing === -1 || (p.facing === 0 && p.mirror) ? -1 : 1;
  const frame = Math.max(0, Math.floor(p.frame));

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.setTransform(res * mir, 0, 0, res, mir < 0 ? DESIGN_W * res : 0, 0);
  const pen = new Pen(ctx, mir, res);

  const pc: PoseCtx = {
    f: frame,
    side,
    t: side ? 0.72 : 0,
    ch: p.char,
    seatY: (p.seatHeight ?? 0.47) / m,
    m,
    carry: p.carry,
    photo: p.photo,
    hunch: sp.hunch,
    hk,
    tableH: p.tableHeight ?? (p.pose === "podiumAsk" ? PODIUM_H : p.char === "leokid" ? 0.6 : 0.76),
    flexSeat: p.seatHeight != null,
    mir,
    bend: Math.max(0, Math.min(1, p.bend)),
  };
  const rig: Rig = poseRig(p.pose, pc);
  const t = rig.turn;
  const breath = rig.breath ?? 0;

  // Cane (harold, standing poses): plant it in front, hand on the crook
  let cane: { hand: Pt; tip: Pt } | null = null;
  if (sp.cane && rig.caneArm && !rig.seated) {
    const sgn = rig.caneArm === "n" ? -1 : 1;
    const hand: Pt = side
      ? rig.back
        ? [0.6, 1.24]
        : [0.46 + rig.hip[0], 1.24]
      : [sgn * 0.62 + rig.hip[0], 1.22];
    const arm: ArmR = { hand, pref: side && !rig.back ? [-0.4, -1] : [rig.back ? 1 : sgn, -0.6], behind: false };
    if (rig.caneArm === "n") rig.armN = arm;
    else rig.armF = arm;
    cane = { hand, tip: [hand[0] + (side ? 0.07 : sgn * 0.04), 0] };
  }

  const X = (q: Pt): Pt => [CENTER_X + q[0] * hh, SOLE_Y - q[1] * hh];
  // front view: lean foreshortens the torso instead of tilting it sideways
  const L = side ? rig.lean : 0;
  const fk = side ? 1 : Math.cos(rig.lean);
  const ax: Pt = [Math.sin(L) * fk, Math.cos(L) * fk];
  const ux: Pt = [Math.cos(L), -Math.sin(L)];
  const T = (u: number, v: number): Pt => [
    rig.hip[0] + ux[0] * u + ax[0] * v,
    rig.hip[1] + ux[1] * u + ax[1] * v + (v > 0.5 ? breath : 0),
  ];
  const TX = (u: number, v: number) => X(T(u, v));

  const hs = sp.sh * (1 - 0.3 * t);
  const hb = sp.hb * (1 - 0.3 * t);
  // front view: shoulders sit on the torso outline (the round tube cap reads as
  // a shoulder); side view: inside the torso so arms can swing across it
  const SN = side && !rig.back ? T(-(hs - 0.06) * 0.62, 0.86) : T(-(hs - 0.05), 0.84);
  const SF = side && !rig.back ? T((hs - 0.1) * 0.35, 0.86) : T(hs - 0.05, 0.84);
  const HN = T(-0.15 * (1 - 0.7 * t), 0.04);
  const HF = T(0.15 * (1 - 0.7 * t), 0.04);
  const armW = sp.armW * W;
  const legW = sp.legW * W;
  const handR = 0.05 * W;

  const armPts = (sh: Pt, a: ArmR, sgn: number): Pt[] => {
    const pref: Pt = a.pref ?? (side ? [-0.5, -1] : [sgn, -0.6]);
    let el = a.elbow ?? ik(sh, a.hand, 0.5, 0.48, pref);
    if (!a.elbow && !side && a.hand[1] < sh[1]) {
      // front holds: keep elbows dropped instead of flaring out sideways
      const ang = Math.atan2(Math.abs(el[0] - sh[0]), sh[1] - el[1]);
      if (ang > 0.75) el = [sh[0] + sgn * Math.sin(0.55) * 0.5, sh[1] - Math.cos(0.55) * 0.5];
    }
    return [X(sh), X(el), X(a.hand)];
  };
  const drawArmTube = (sh: Pt, a: ArmR, sgn: number) => {
    const pts = armPts(sh, a, sgn);
    if (sp.shortSleeve) {
      pen.tube(pts, armW * 0.86, sp.skin);
      pen.tube([pts[0], lerpPt(pts[0], pts[1], 0.78)], armW * 1.75, sp.sleeve);
      if (sp.sleeveBand) pen.tube([lerpPt(pts[0], pts[1], 0.66), lerpPt(pts[0], pts[1], 0.78)], armW * 1.78, sp.sleeveBand, 2.2);
    } else if (sp.rolled) {
      const end = lerpPt(pts[1], pts[2], 0.3);
      pen.tube(pts, armW * 0.86, sp.skin);
      pen.tube([pts[0], pts[1], end], armW * 1.1, sp.sleeve);
      pen.tube([lerpPt(pts[1], pts[2], 0.2), end], armW * 1.32, sp.cuff ?? sp.sleeve, 2.2);
    } else {
      pen.tube(pts, armW, sp.sleeve);
      if (sp.cuff) pen.tube([lerpPt(pts[1], pts[2], 0.8), lerpPt(pts[1], pts[2], 0.96)], armW * 1.16, sp.cuff, 2.2);
    }
  };
  const drawHand = (a: ArmR) => {
    const h = X(a.hand);
    if (a.pocket) return;
    const hs0 = hh * (sp.headScale > 1.1 ? 0.85 : 1);
    if (a.spread) {
      // open hand, fingers spread (mystic / hovering)
      const ms = (a.spread.s ?? 1) * hs0;
      ctx.save();
      ctx.translate(h[0], h[1]);
      ctx.rotate(a.spread.rot);
      const skin = sp.skin;
      for (let i = 0; i < 4; i++) {
        const an = -0.5 + 0.33 * i;
        const len = (0.15 - 0.018 * Math.abs(i - 1.5)) * ms;
        pen.tube([[Math.sin(an) * 0.05 * ms, -0.04 * ms], [Math.sin(an) * (0.05 * ms + len), -0.04 * ms - Math.cos(an) * len]], 0.042 * ms, skin, 2.4);
      }
      pen.tube([[0.04 * ms, 0.02 * ms], [0.15 * ms, -0.03 * ms]], 0.045 * ms, skin, 2.4);
      pen.shape(ellipse(0, 0, 0.085 * ms, 0.08 * ms), skin, { shade: shadeOf(skin), sh: 0.02 * ms, ink: 4.2, heavy: 0.5 });
      ctx.restore();
      return;
    }
    if (a.point != null) {
      // fist with the index finger out
      const ms = hs0;
      ctx.save();
      ctx.translate(h[0], h[1]);
      ctx.rotate(a.point);
      pen.tube([[0, -0.02 * ms], [0, -0.19 * ms]], 0.044 * ms, sp.skin, 2.4);
      pen.shape(ellipse(0, 0.01 * ms, 0.075 * ms, 0.07 * ms), sp.skin, { shade: shadeOf(sp.skin), sh: 0.02 * ms, ink: 4.2, heavy: 0.5 });
      pen.line([[-0.04 * ms, -0.02 * ms], [-0.06 * ms, 0.03 * ms]], 2, rgba(INK, 0.5));
      ctx.restore();
      return;
    }
    if (a.mitt) {
      // flat hand (fingers toward local -y): over a mouth, on a heart, on a forehead
      const ms = (a.mitt.s ?? 1) * hh * (sp.headScale > 1.1 ? 0.85 : 1);
      ctx.save();
      ctx.translate(h[0], h[1]);
      ctx.rotate(a.mitt.rot);
      const palm = new Path2D();
      palm.roundRect(-0.095 * ms, -0.15 * ms, 0.19 * ms, 0.24 * ms, 0.09 * ms);
      const thumb = ellipse(0.095 * ms, 0.005 * ms, 0.04 * ms, 0.075 * ms, 0.55);
      const skin = sp.skin;
      pen.shape(thumb, skin, { ink: 4.2, heavy: 0.5 });
      pen.shape(palm, skin, { shade: shadeOf(skin), sh: 0.03 * ms, ink: 4.6, heavy: 0.6 });
      for (let i = 1; i < 4; i++) {
        const x = -0.095 * ms + 0.0475 * ms * i;
        pen.line([[x, -0.145 * ms], [x, -0.075 * ms]], 2.2, rgba(INK, 0.6));
      }
      ctx.restore();
      return;
    }
    if (a.thumb) {
      // fist with the thumb up (ink, like the dot hands)
      const r0 = handR * 1.3;
      const th = new Path2D();
      th.roundRect(h[0] - 0.034 * hh, h[1] - r0 - 0.12 * hh, 0.068 * hh, 0.16 * hh, 0.034 * hh);
      pen.fill(th, INK);
      pen.shape(ellipse(h[0], h[1], r0 * 1.08, r0 * 0.94), INK, { ink: 0 });
      for (let i = 0; i < 3; i++) {
        const y = h[1] - r0 * 0.35 + i * r0 * 0.36;
        pen.line([[h[0] - r0 * 0.75, y], [h[0] - r0 * 0.15, y]], 1.8, rgba("#ffffff", 0.35));
      }
      return;
    }
    pen.dot(h[0], h[1], handR * (a.open ? 1.15 : 1));
  };

  const drawLeg = (hip: Pt, l: LegR, sgn: number) => {
    const ankle: Pt = [l.foot[0], l.foot[1] + 0.085];
    const pref: Pt = side ? [1, 0.12] : [sgn * 0.35, 0.1];
    // front view standing legs stay straight (a lifted foot reads as foreshortening)
    const knee =
      l.knee ?? (!side && !rig.seated ? lerpPt(hip, ankle, 0.52) : ik(hip, ankle, 0.68, 0.62, pref));
    if (rig.seated && !side) {
      // front-seated: thigh comes toward camera -> short fat tube + knee cap
      pen.tube([X(knee), X(ankle)], legW, sp.legs);
      const k = X(knee);
      const h0 = X([hip[0] * 0.7 + knee[0] * 0.3, hip[1] - 0.02]);
      pen.tube([h0, k], legW * 2.5, sp.shorts ?? sp.legs);
      pen.shape(ellipse(k[0], k[1], legW * 1.6, legW * 1.35), sp.legs, { shade: shadeOf(sp.legs), sh: 4, ink: 4.6 });
    } else {
      pen.tube([X(hip), X(knee), X(ankle)], legW, sp.legs);
      if (sp.shorts) pen.tube([X(hip), X(lerpPt(hip, knee, 0.82))], legW * 1.9, sp.shorts);
    }
    // bell-bottom flare over the top of the shoe
    if (sp.flare > 0) {
      const A = X(ankle);
      const K = X(knee);
      const dx = A[0] - K[0];
      const dy = A[1] - K[1];
      const dl = Math.hypot(dx, dy) || 1;
      const ux0 = dx / dl;
      const uy0 = dy / dl;
      const nx = -uy0;
      const ny = ux0;
      const top = lerpPt(K, A, 0.5);
      const bot: Pt = [A[0] + ux0 * 0.05 * hh, A[1] + uy0 * 0.05 * hh];
      const w0 = legW * 0.5;
      const w1 = legW * (0.62 + 0.5 * sp.flare);
      const fl = poly([
        [top[0] + nx * w0, top[1] + ny * w0],
        [bot[0] + nx * w1, bot[1] + ny * w1],
        [bot[0] - nx * w1, bot[1] - ny * w1],
        [top[0] - nx * w0, top[1] - ny * w0],
      ]);
      pen.shape(fl, sp.legs, { shade: shadeOf(sp.legs), sh: 3, ink: 4.4 });
    }
    // shoe
    const f = X(l.foot);
    const shoeC = sp.shoes;
    if (l.front || (!side && !rig.back)) {
      const pth = ellipse(f[0] + sgn * 0.02 * hh, f[1] - 0.055 * hh, 0.1 * hh, 0.068 * hh);
      pen.shape(pth, shoeC, { shade: shadeOf(shoeC), sh: 3, ink: 4.6 });
      if (p.char === "jake" || p.char === "steve") pen.line([[f[0] + sgn * 0.02 * hh - 0.085 * hh, f[1] - 0.02 * hh], [f[0] + sgn * 0.02 * hh + 0.085 * hh, f[1] - 0.02 * hh]], 3, p.char === "steve" ? "#c0622a" : "#d8473b");
    } else if (rig.back) {
      const pth = ellipse(f[0], f[1] - 0.055 * hh, 0.09 * hh, 0.065 * hh);
      pen.shape(pth, shoeC, { shade: shadeOf(shoeC), sh: 3, ink: 4.6 });
    } else {
      const c = ctx;
      c.save();
      c.translate(f[0], f[1]);
      c.rotate(-(l.toe ?? 0));
      const k = hh;
      const pth = new Path2D();
      pth.moveTo(-0.08 * k, 0);
      pth.lineTo(0.18 * k, 0);
      pth.quadraticCurveTo(0.28 * k, 0, 0.26 * k, -0.065 * k);
      pth.quadraticCurveTo(0.22 * k, -0.13 * k, 0.06 * k, -0.125 * k);
      pth.lineTo(-0.06 * k, -0.125 * k);
      pth.quadraticCurveTo(-0.11 * k, -0.06 * k, -0.08 * k, 0);
      pth.closePath();
      pen.shape(pth, shoeC, { shade: shadeOf(shoeC), sh: 3, ink: 4.6 });
      if (p.char === "jake" || p.char === "steve") pen.line([[-0.07 * k, -0.025 * k], [0.24 * k, -0.025 * k]], 3, p.char === "steve" ? "#c0622a" : "#d8473b");
      c.restore();
    }
  };

  const propsOf = (layer: "back" | "body" | "mid" | "front") =>
    rig.props.filter((q: PropR) => (q.layer ?? "mid") === layer);
  const drawProps = (layer: "back" | "body" | "mid" | "front") => {
    for (const q of propsOf(layer)) {
      drawProp(pen, q, X(q.at), hh, p.char, frame);
    }
  };

  // ---- layers
  drawProps("back");
  if (rig.armF.behind) {
    drawArmTube(SF, rig.armF, 1);
    drawHand(rig.armF);
  }
  if (rig.armN.behind) {
    drawArmTube(SN, rig.armN, -1);
    drawHand(rig.armN);
  }
  // front-seated legs come toward the camera: draw them over the torso hem
  const legsLate = !!rig.seated && !side && !sp.skirt;
  if (!legsLate) {
    drawLeg(HF, rig.legF, 1);
    drawLeg(HN, rig.legN, -1);
    if (sp.shorts && !rig.seated && !side) {
      // front standing shorts read as one garment
      const kN = rig.legN.knee ?? lerpPt(HN, [rig.legN.foot[0], rig.legN.foot[1] + 0.085], 0.52);
      const kF = rig.legF.knee ?? lerpPt(HF, [rig.legF.foot[0], rig.legF.foot[1] + 0.085], 0.52);
      const lN = lerpPt(HN, kN, 0.8);
      const lF = lerpPt(HF, kF, 0.8);
      const sh = poly([
        X([HN[0] - 0.17, HN[1] + 0.06]),
        X([HF[0] + 0.17, HF[1] + 0.06]),
        X([lF[0] + 0.14, lF[1]]),
        X([lF[0] - 0.1, lF[1] - 0.01]),
        X([(HN[0] + HF[0]) / 2, HN[1] - 0.28]),
        X([lN[0] + 0.1, lN[1] - 0.01]),
        X([lN[0] - 0.14, lN[1]]),
      ]);
      pen.shape(sh, sp.shorts, { shade: shadeOf(sp.shorts), sh: 0.05 * hh, ink: 5 });
    }
  }

  // skirt
  if (sp.skirt) {
    let pth: Path2D;
    if (rig.seated) {
      const kN = rig.legN.knee ?? [0.6, pc.seatY];
      const kF = rig.legF.knee ?? [0.6, pc.seatY];
      if (side) {
        const kx = Math.max(kN[0], kF[0]);
        const ky = Math.max(kN[1], kF[1]);
        pth = poly([
          TX(-hb - 0.04, 0.16),
          TX(hb * 0.6, 0.18),
          X([kx + 0.06, ky + 0.1]),
          X([kx + 0.12, ky - 0.04]),
          X([kx + 0.08, ky - 0.24]),
          X([kx - 0.12, ky - 0.2]),
          X([-hb - 0.06, pc.seatY - 0.04]),
        ]);
      } else {
        pth = poly([
          TX(-hb - 0.02, 0.16),
          TX(hb + 0.02, 0.16),
          X([kF[0] + 0.14, kF[1] - 0.18]),
          X([kN[0] - 0.14, kN[1] - 0.18]),
        ]);
      }
    } else {
      const hemY = sp.skirtHem;
      const pts: Pt[] = [TX(-hb + 0.02, 0.16), TX(hb - 0.02, 0.16)];
      pts.push(X([rig.hip[0] + 0.44 + 0.04 * t, hemY]));
      for (let i = 1; i < 6; i++) {
        const k = i / 6;
        pts.push(X([rig.hip[0] + 0.44 - 0.88 * k, hemY + (i % 2 ? -0.025 : 0)]));
      }
      pts.push(X([rig.hip[0] - 0.44, hemY]));
      pth = poly(pts);
    }
    pen.shape(pth, sp.skirt, { shade: shadeOf(sp.skirt), sh: 0.06 * hh, ink: 5.4 });
  }

  // lab / trench coat tails (open in front)
  if (sp.coat) {
    const cc = sp.coat;
    const hem = sp.coatHem;
    const h0 = rig.hip[0];
    const panels: Path2D[] = [];
    if (rig.seated) {
      if (side) {
        const kx = Math.max((rig.legN.knee ?? [0.6, pc.seatY])[0], (rig.legF.knee ?? [0.6, pc.seatY])[0]);
        panels.push(poly([TX(-hb - 0.04, 0.12), TX(hb * 0.5, 0.12), X([kx - 0.2, pc.seatY + 0.12]), X([kx - 0.14, pc.seatY - 0.04]), X([h0 - hb - 0.12, pc.seatY - 0.12])]));
      } else {
        for (const k of [-1, 1]) {
          panels.push(poly([TX(k * hb * 0.3, 0.1), TX(k * (hb + 0.05), 0.12), X([h0 + k * (hb + 0.14), pc.seatY - 0.16]), X([h0 + k * (hb - 0.08), pc.seatY - 0.2])]));
        }
      }
    } else if (side) {
      panels.push(poly([TX(-hb - 0.02, 0.12), TX(hb * 0.62, 0.12), X([h0 + 0.36, hem + 0.02]), X([h0 + 0.05, hem - 0.01]), X([h0 - 0.44, hem + 0.03])]));
    } else {
      for (const k of [-1, 1]) {
        panels.push(poly([TX(k * 0.03, 0.12), TX(k * (hb + 0.03), 0.12), X([h0 + k * (hb + 0.2), hem]), X([h0 + k * 0.08, hem + 0.06])]));
      }
    }
    for (const pnl of panels) pen.shape(pnl, cc, { shade: shadeOf(cc), sh: 0.05 * hh, ink: 5.2 });
  }

  // torso
  const torso = new Path2D();
  {
    const bot = -0.14;
    const top = 1.04;
    const chest = 0.06 * t + sp.belly * 0.5;
    const hump = sp.hump;
    const bk = rig.back ? -1 : 1;
    const back = bk > 0 ? hump : 0;
    const front = bk > 0 ? chest : hump;
    const p0 = TX(-hb, bot);
    torso.moveTo(p0[0], p0[1]);
    const c1 = TX(-hb - 0.03 - back * 0.4, 0.35);
    const c2 = TX(-hs - back, 0.78);
    const p1 = TX(-hs + 0.04, 0.95);
    torso.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], p1[0], p1[1]);
    const q1 = TX(-hs + 0.1, top);
    const p2 = TX(-hs + 0.25, top);
    torso.quadraticCurveTo(q1[0], q1[1], p2[0], p2[1]);
    const p3 = TX(hs - 0.25, top);
    torso.lineTo(p3[0], p3[1]);
    const q2 = TX(hs - 0.1, top);
    const p4 = TX(hs - 0.04, 0.95);
    torso.quadraticCurveTo(q2[0], q2[1], p4[0], p4[1]);
    const c3 = TX(hs + front, 0.72);
    const c4 = TX(hb + 0.03 + sp.belly + front * 0.5, 0.3);
    const p5 = TX(hb, bot);
    torso.bezierCurveTo(c3[0], c3[1], c4[0], c4[1], p5[0], p5[1]);
    const q3 = TX(0, bot - 0.05);
    torso.quadraticCurveTo(q3[0], q3[1], p0[0], p0[1]);
    torso.closePath();
  }
  pen.shape(torso, sp.top, { shade: shadeOf(sp.top), sh: 0.085 * hh, ink: 5.6 });
  drawTorsoDetails(pen, p.char, sp, TX, hs, hb, t, !!rig.back, hh, torso);

  if (legsLate) {
    drawLeg(HF, rig.legF, 1);
    drawLeg(HN, rig.legN, -1);
  }
  drawProps("body");

  // cane (behind the hand, in front of the body)
  if (cane) {
    const h = X(cane.hand);
    const tip = X(cane.tip);
    const wood = "#8d5c34";
    const dir = side ? 1 : cane.hand[0] > 0 ? 1 : -1;
    const hookPts: Pt[] = [];
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * (i / 10);
      hookPts.push([h[0] - dir * (0.055 * hh - Math.cos(a) * 0.055 * hh), h[1] - 0.03 * hh - Math.sin(a) * 0.065 * hh]);
    }
    hookPts.push([h[0] - dir * 0.11 * hh, h[1] + 0.01 * hh]);
    pen.tube([...hookPts.slice().reverse(), [h[0], h[1] + 0.02 * hh], tip], 0.04 * W, wood, 2.4);
    pen.dot(tip[0], tip[1] - 0.012 * hh, 0.026 * W, INK);
  }

  // head
  {
    const neck = T(0, TORSO_LEN);
    const laughBob = p.expr === "laugh" && !rig.seated ? 0.02 * Math.abs(Math.sin((frame * Math.PI) / 5)) : 0;
    const hc = X([neck[0] + rig.head.off[0], neck[1] + 0.44 * hk + rig.head.off[1] + laughBob]);
    const ft = Math.max(-1, Math.min(1, t + (rig.head.turnAdd ?? 0)));
    ctx.save();
    ctx.translate(hc[0], hc[1]);
    ctx.rotate(rig.head.tilt);
    drawHead({
      pen,
      sp,
      ch: p.char,
      W: W * hk,
      H: hh * hk,
      ft,
      back: !!rig.back,
      expr: p.expr,
      frame,
      talking: p.talking,
      blink: isBlinking(p.char, frame),
      gaze: rig.head.gaze ?? [0, 0],
      ov: rig.face ?? null,
      sheen: Math.max(0, Math.min(1, p.sheen)),
      drip: p.drip,
      sweat: Math.max(0, Math.min(1, p.sweat)),
    });
    ctx.restore();
  }

  if (!rig.armF.behind) drawArmTube(SF, rig.armF, 1);
  if (!rig.armN.behind) drawArmTube(SN, rig.armN, -1);
  drawProps("mid");
  if (!rig.armF.behind) drawHand(rig.armF);
  if (!rig.armN.behind) drawHand(rig.armN);
  drawProps("front");

  // mystic aura around both hands: swirling purple / cyan energy rings + twinkles;
  // the soft HDR halo itself is an additive quad in Character.tsx (recorded as kind "aura")
  const g = Math.max(0, Math.min(1, p.glow));
  if (g > 0.01) {
    for (const [arm, ph0] of [
      [rig.armN, 0],
      [rig.armF, 2.4],
    ] as [ArmR, number][]) {
      const h = X(arm.hand);
      const R = (0.17 + 0.03 * Math.sin(frame * 0.35 + ph0)) * hh * (0.6 + 0.4 * g);
      ctx.save();
      ctx.lineCap = "round";
      for (let i = 0; i < 3; i++) {
        const rot = frame * (0.09 + 0.03 * i) * (i % 2 ? -1 : 1) + ph0 + i * 1.1;
        const rr = R * (0.7 + 0.22 * i);
        const col = i % 2 ? "#6ff3ff" : "#c88cff";
        ctx.beginPath();
        ctx.ellipse(h[0], h[1], rr, rr * 0.62, rot, 0.2, 0.2 + Math.PI * (0.9 + 0.3 * g));
        ctx.strokeStyle = rgba(INK, 0.55);
        ctx.lineWidth = 0.038 * hh * g + 2;
        ctx.stroke();
        ctx.strokeStyle = col;
        ctx.lineWidth = 0.022 * hh * g + 1;
        ctx.stroke();
      }
      ctx.restore();
      for (let i = 0; i < 4; i++) {
        const an = frame * 0.12 + ph0 + (i * Math.PI) / 2;
        const k = Math.max(0, Math.sin(frame * 0.3 + i * 1.7 + ph0));
        if (k * g > 0.08) drawTwinkle(pen, h[0] + Math.cos(an) * R * 1.25, h[1] + Math.sin(an) * R * 0.95, 0.06 * hh * k * g);
      }
      pen.recordGlow(h[0], h[1], R * 3.2, R * 3.2, "aura");
    }
  }
  return pen.glows;
};

const drawTorsoDetails = (
  pen: Pen,
  ch: CharId,
  sp: Spec,
  TX: (u: number, v: number) => Pt,
  hs: number,
  hb: number,
  t: number,
  back: boolean,
  hh: number,
  torso: Path2D,
) => {
  const ctx = pen.ctx;
  const cu = back ? 0 : 0.5 * t * hs;
  ctx.save();
  ctx.clip(torso);
  if (ch === "jake") {
    // hem band
    const band = poly([TX(-hb - 0.1, -0.2), TX(hb + 0.1, -0.2), TX(hb + 0.1, -0.04), TX(-hb - 0.1, -0.04)]);
    pen.fill(band, shadeOf(sp.top, 1.3));
    pen.line([TX(-hb - 0.1, -0.04), TX(hb + 0.1, -0.04)], 2.6, rgba(INK, 0.7));
    if (!back) {
      pen.line([TX(cu, 1.0), TX(cu, -0.16)], 2.6, rgba(INK, 0.75));
      // collar
      const col = poly([TX(cu - 0.2, 1.06), TX(cu, 0.84), TX(cu + 0.2, 1.06)]);
      pen.shape(col, "#f6f1e6", { ink: 3.4, heavy: 0.3 });
      pen.line([TX(cu, 0.84), TX(cu, 1.06)], 2.2, rgba(INK, 0.7));
    }
  } else if (ch === "harold") {
    if (!back) {
      const v = poly([TX(cu - 0.17, 1.06), TX(cu + 0.17, 1.06), TX(cu + 0.02, 0.42)]);
      pen.shape(v, "#f2e8d2", { ink: 3.6, heavy: 0.3 });
      const colL = poly([TX(cu - 0.15, 1.05), TX(cu - 0.02, 0.92), TX(cu - 0.1, 0.86)]);
      const colR = poly([TX(cu + 0.15, 1.05), TX(cu + 0.04, 0.92), TX(cu + 0.12, 0.86)]);
      pen.shape(colL, "#fbf6ea", { ink: 3, heavy: 0.3 });
      pen.shape(colR, "#fbf6ea", { ink: 3, heavy: 0.3 });
      pen.line([TX(cu + 0.02, 0.42), TX(cu + 0.02, -0.16)], 2.4, rgba(INK, 0.7));
      for (let i = 0; i < 3; i++) {
        const b = TX(cu + 0.06, 0.32 - i * 0.16);
        pen.dot(b[0], b[1], 0.022 * hh, "#e8d9b8");
        pen.dot(b[0], b[1], 0.008 * hh, rgba(INK, 0.6));
      }
      const pk = TX(cu - 0.2 - 0.06 * (1 - t), 0.2);
      pen.line([[pk[0] - 0.08 * hh, pk[1]], [pk[0] + 0.08 * hh, pk[1]]], 2.4, rgba(INK, 0.6));
    }
    const rib = poly([TX(-hb - 0.1, -0.2), TX(hb + 0.1, -0.2), TX(hb + 0.1, -0.06), TX(-hb - 0.1, -0.06)]);
    pen.fill(rib, shadeOf(sp.top, 1.2));
  } else if (ch === "neighbor") {
    if (!back) {
      const col = new Path2D();
      const a = TX(cu - 0.16, 1.06);
      const b = TX(cu + 0.16, 1.06);
      const c = TX(cu, 0.9);
      col.moveTo(a[0], a[1]);
      col.quadraticCurveTo(c[0], c[1] + 0.05 * hh, b[0], b[1]);
      pen.ctx.lineWidth = 0.05 * hh;
      pen.ctx.strokeStyle = shadeOf(sp.top, 1.3);
      pen.ctx.stroke(col);
    }
    const rib = poly([TX(-hb - 0.1, -0.2), TX(hb + 0.1, -0.2), TX(hb + 0.1, -0.05), TX(-hb - 0.1, -0.05)]);
    pen.fill(rib, shadeOf(sp.top, 1.25));
    for (let i = -3; i <= 3; i++) pen.line([TX(i * 0.09, -0.2), TX(i * 0.09, -0.06)], 1.6, rgba(INK, 0.3));
  } else if (ch === "martha") {
    // cosy cardigan: faint knit, blouse V with a round collar, buttons, pockets
    const shd = shadeOf(sp.top, 1.15);
    for (let r = 0; r < 10; r++) {
      for (let c = -5; c <= 5; c++) {
        const q = TX(c * 0.08 + (r % 2) * 0.04, 0.95 - r * 0.11);
        pen.quad([q[0] - 0.018 * hh, q[1] - 0.016 * hh], [q[0], q[1] + 0.01 * hh], [q[0] + 0.018 * hh, q[1] - 0.016 * hh], 1.5, rgba(INK, 0.14));
      }
    }
    const band = poly([TX(-hb - 0.1, -0.2), TX(hb + 0.1, -0.2), TX(hb + 0.1, -0.05), TX(-hb - 0.1, -0.05)]);
    pen.fill(band, shd);
    for (let i = -5; i <= 5; i++) pen.line([TX(i * 0.07, -0.2), TX(i * 0.07, -0.06)], 1.5, rgba(INK, 0.22));
    if (!back) {
      const blouse = poly([TX(cu - 0.2, 1.08), TX(cu + 0.2, 1.08), TX(cu + 0.02, 0.38)]);
      pen.shape(blouse, "#f8f1e4", { ink: 3.6, heavy: 0.3 });
      for (const k of [-1, 1]) {
        const cp = TX(cu + k * 0.09, 0.99);
        pen.shape(ellipse(cp[0], cp[1], 0.1 * hh, 0.06 * hh, k * 0.45), "#fffaf2", { ink: 3, heavy: 0.3 });
      }
      pen.line([TX(cu + 0.02, 0.38), TX(cu + 0.02, -0.17)], 2.6, rgba(INK, 0.65));
      for (const v of [0.26, 0.1, -0.04]) {
        const b = TX(cu + 0.07, v);
        pen.shape(ellipse(b[0], b[1], 0.026 * hh, 0.026 * hh), "#f6ead6", { ink: 2.4, heavy: 0.3 });
      }
      for (const k of [-1, 1]) {
        const x = cu + k * 0.24;
        const pk = poly([TX(x - 0.085, 0.2), TX(x + 0.085, 0.2), TX(x + 0.08, 0.02), TX(x - 0.08, 0.02)]);
        pen.shape(pk, mix(sp.top, shd, 0.35), { ink: 2.8, heavy: 0.3 });
        if (k < 0) {
          // a tissue tucked in the pocket
          const tp = TX(x - 0.02, 0.22);
          pen.blob([[tp[0], tp[1], 0.032 * hh], [tp[0] + 0.03 * hh, tp[1] + 0.008 * hh, 0.026 * hh]], "#ffffff", { ink: 3 });
        }
      }
    }
  } else if (ch === "leo") {
    const shd = shadeOf(sp.top, 1.2);
    const band = poly([TX(-hb - 0.1, -0.2), TX(hb + 0.1, -0.2), TX(hb + 0.1, -0.05), TX(-hb - 0.1, -0.05)]);
    pen.fill(band, shd);
    for (let i = -4; i <= 4; i++) pen.line([TX(i * 0.07, -0.2), TX(i * 0.07, -0.06)], 1.5, rgba(INK, 0.22));
    if (!back) {
      const pk = new Path2D();
      const a = TX(cu - 0.24, 0.36);
      const b = TX(cu + 0.24, 0.36);
      const c2 = TX(cu + 0.32, -0.02);
      const d = TX(cu - 0.32, -0.02);
      const q1 = TX(cu + 0.24, 0.12);
      const q2 = TX(cu - 0.24, 0.12);
      pk.moveTo(a[0], a[1]);
      pk.lineTo(b[0], b[1]);
      pk.quadraticCurveTo(q1[0], q1[1], c2[0], c2[1]);
      pk.lineTo(d[0], d[1]);
      pk.quadraticCurveTo(q2[0], q2[1], a[0], a[1]);
      pk.closePath();
      pen.shape(pk, mix(sp.top, shd, 0.22), { ink: 3.2, heavy: 0.3 });
      // hood roll around the neck
      const hood = new Path2D();
      const h1 = TX(cu - 0.33, 1.1);
      const h2 = TX(cu - 0.31, 0.76);
      const h3 = TX(cu, 0.76);
      const h4 = TX(cu + 0.31, 0.76);
      const h5 = TX(cu + 0.33, 1.1);
      const i1 = TX(cu + 0.16, 1.1);
      const i2 = TX(cu + 0.15, 0.92);
      const i3 = TX(cu, 0.92);
      const i4 = TX(cu - 0.15, 0.92);
      const i5 = TX(cu - 0.16, 1.1);
      hood.moveTo(h1[0], h1[1]);
      hood.quadraticCurveTo(h2[0], h2[1], h3[0], h3[1]);
      hood.quadraticCurveTo(h4[0], h4[1], h5[0], h5[1]);
      hood.lineTo(i1[0], i1[1]);
      hood.quadraticCurveTo(i2[0], i2[1], i3[0], i3[1]);
      hood.quadraticCurveTo(i4[0], i4[1], i5[0], i5[1]);
      hood.closePath();
      pen.shape(hood, mix(sp.top, "#ffffff", 0.07), { shade: shd, sh: 4, ink: 3.6 });
      for (const k of t > 0.5 ? [] : [-1, 1]) {
        const s0 = TX(cu + k * 0.075, 0.86);
        const s1 = TX(cu + k * 0.09 + 0.01, 0.5);
        pen.line([s0, s1], 4.6, INK);
        pen.line([s0, s1], 2.4, "#efe6d2");
        pen.dot(s1[0], s1[1] + 2, 3.2, INK);
      }
    } else {
      const hood = new Path2D();
      const h1 = TX(-0.31, 1.08);
      const h2 = TX(-0.33, 0.6);
      const h3 = TX(0, 0.52);
      const h4 = TX(0.33, 0.6);
      const h5 = TX(0.31, 1.08);
      hood.moveTo(h1[0], h1[1]);
      hood.quadraticCurveTo(h2[0], h2[1], h3[0], h3[1]);
      hood.quadraticCurveTo(h4[0], h4[1], h5[0], h5[1]);
      hood.closePath();
      pen.shape(hood, mix(sp.top, "#ffffff", 0.06), { shade: shd, sh: 5, ink: 3.6 });
      pen.line([TX(0, 1.0), TX(0, 0.56)], 2, rgba(INK, 0.4));
    }
  } else if (ch === "leokid") {
    // oversized faded tee: crew neck, washed-out star print, hem line
    pen.line([TX(-hb - 0.1, -0.08), TX(hb + 0.1, -0.08)], 1.8, rgba(INK, 0.35));
    if (!back) {
      const a = TX(cu - 0.17, 1.07);
      const c2 = TX(cu, 0.86);
      const b = TX(cu + 0.17, 1.07);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.quadraticCurveTo(c2[0], c2[1] + 0.03 * hh, b[0], b[1]);
      ctx.lineWidth = 0.05 * hh;
      ctx.strokeStyle = shadeOf(sp.top, 1.2);
      ctx.stroke();
      const st = TX(cu, 0.46);
      const star = new Path2D();
      for (let i = 0; i < 10; i++) {
        const ang = -Math.PI / 2 + (i * Math.PI) / 5;
        const rr = (i % 2 ? 0.07 : 0.16) * hh;
        const px = st[0] + Math.cos(ang) * rr;
        const py = st[1] + Math.sin(ang) * rr;
        if (i === 0) star.moveTo(px, py);
        else star.lineTo(px, py);
      }
      star.closePath();
      pen.fill(star, rgba("#f2e2b8", 0.55));
      pen.quad(TX(cu - 0.3, 0.2), TX(cu - 0.18, 0.1), TX(cu - 0.08, 0.16), 1.6, rgba(INK, 0.25));
      pen.quad(TX(cu + 0.12, 0.05), TX(cu + 0.22, 0.12), TX(cu + 0.32, 0.04), 1.6, rgba(INK, 0.25));
    }
  } else if (ch === "wheeler") {
    // 90s windbreaker: teal body, purple yoke with a pink zigzag, zipper, stand collar
    const purple = sp.sleeve;
    const zig: Pt[] = [];
    const n = 10;
    for (let i = 0; i <= n; i++) zig.push(TX(-0.8 + (1.6 * i) / n, 0.6 + (i % 2 ? 0.075 : -0.005)));
    pen.fill(poly([TX(-0.9, 1.4), TX(0.9, 1.4), ...zig.slice().reverse()]), purple);
    pen.line(zig, 0.055 * hh, INK);
    pen.line(zig, 0.034 * hh, "#ff5fa2");
    const band = poly([TX(-hb - 0.1, -0.2), TX(hb + 0.1, -0.2), TX(hb + 0.1, -0.04), TX(-hb - 0.1, -0.04)]);
    pen.fill(band, shadeOf(purple, 1.1));
    pen.line([TX(-hb - 0.1, -0.04), TX(hb + 0.1, -0.04)], 2.4, rgba(INK, 0.6));
    for (let i = -4; i <= 4; i++) pen.line([TX(i * 0.08, -0.2), TX(i * 0.08, -0.06)], 1.4, rgba(INK, 0.22));
    if (!back) {
      const col = poly([TX(cu - 0.25, 1.1), TX(cu + 0.25, 1.1), TX(cu + 0.21, 0.93), TX(cu - 0.21, 0.93)]);
      pen.shape(col, purple, { shade: shadeOf(purple), sh: 3, ink: 3.6 });
      pen.line([TX(cu, 0.93), TX(cu, -0.18)], 3, rgba(INK, 0.75));
      const zp = TX(cu + 0.03, 0.8);
      pen.shape(poly([[zp[0] - 0.022 * hh, zp[1] - 0.04 * hh], [zp[0] + 0.022 * hh, zp[1] - 0.04 * hh], [zp[0] + 0.03 * hh, zp[1] + 0.05 * hh], [zp[0] - 0.03 * hh, zp[1] + 0.05 * hh]]), "#d9dde6", { ink: 2.4, heavy: 0.3 });
      pen.line([TX(cu - 0.34, 0.36), TX(cu - 0.15, 0.2)], 2.6, rgba(INK, 0.55));
      // chest logo: white + pink chevrons
      const lg = TX(cu + 0.22, 0.4);
      pen.line([[lg[0] - 0.06 * hh, lg[1] - 0.03 * hh], [lg[0], lg[1] + 0.03 * hh], [lg[0] + 0.06 * hh, lg[1] - 0.03 * hh]], 0.03 * hh, "#ffffff");
      pen.line([[lg[0] - 0.06 * hh, lg[1] + 0.03 * hh], [lg[0], lg[1] + 0.09 * hh], [lg[0] + 0.06 * hh, lg[1] + 0.03 * hh]], 0.03 * hh, "#ff5fa2");
    }
  } else if (ch === "teller") {
    // blazer (shoulder pads in the spec), blouse with a bow, gold buttons, name tag
    if (!back) {
      pen.shape(poly([TX(cu - 0.2, 1.08), TX(cu + 0.2, 1.08), TX(cu + 0.01, 0.5)]), "#fbf6ee", { ink: 3.4, heavy: 0.3 });
      const lapL = poly([TX(cu - 0.22, 1.08), TX(cu + 0.0, 0.5), TX(cu - 0.1, 0.56), TX(cu - 0.36, 0.86)]);
      const lapR = poly([TX(cu + 0.22, 1.08), TX(cu + 0.02, 0.5), TX(cu + 0.12, 0.56), TX(cu + 0.38, 0.86)]);
      pen.shape(lapL, shadeOf(sp.top, 0.7), { ink: 3.4, heavy: 0.3 });
      pen.shape(lapR, shadeOf(sp.top, 0.7), { ink: 3.4, heavy: 0.3 });
      const bw = TX(cu, 0.98);
      pen.shape(ellipse(bw[0] - 0.075 * hh, bw[1] + 0.01 * hh, 0.08 * hh, 0.045 * hh, -0.35), "#fbf6ee", { ink: 3 });
      pen.shape(ellipse(bw[0] + 0.075 * hh, bw[1] + 0.01 * hh, 0.08 * hh, 0.045 * hh, 0.35), "#fbf6ee", { ink: 3 });
      pen.shape(ellipse(bw[0], bw[1] + 0.01 * hh, 0.032 * hh, 0.036 * hh), "#efe6d8", { ink: 3 });
      for (const v of [0.36, 0.16]) {
        const b = TX(cu + 0.03, v);
        pen.shape(ellipse(b[0], b[1], 0.03 * hh, 0.03 * hh), "#f2c443", { ink: 2.4, heavy: 0.3 });
      }
      const nt = TX(cu + 0.27, 0.7);
      const tag = new Path2D();
      tag.roundRect(nt[0] - 0.12 * hh, nt[1] - 0.05 * hh, 0.24 * hh, 0.1 * hh, 0.02 * hh);
      pen.shape(tag, "#fbfbf6", { ink: 2.6, heavy: 0.3 });
      pen.text("PAM", nt[0], nt[1] + 0.004 * hh, `bold ${Math.round(0.07 * hh)}px Arial, sans-serif`, "#2c3459");
      for (const k of [-1, 1]) pen.line([TX(cu + k * 0.22 - 0.09, 0.12), TX(cu + k * 0.22 + 0.09, 0.12)], 2.6, rgba(INK, 0.55));
    }
  } else if (isCop(ch)) {
    // 1995 navy uniform: belt (radio, no gun), pockets, badge, name plate, collar + tie
    pen.fill(poly([TX(-hb - 0.12, -0.17), TX(hb + 0.12, -0.17), TX(hb + 0.12, -0.03), TX(-hb - 0.12, -0.03)]), "#16151b");
    pen.line([TX(-hb - 0.12, -0.04), TX(hb + 0.12, -0.04)], 2, rgba("#ffffff", 0.18));
    if (!back) {
      const bk = TX(cu, -0.1);
      pen.shape(poly([[bk[0] - 0.065 * hh, bk[1] - 0.05 * hh], [bk[0] + 0.065 * hh, bk[1] - 0.05 * hh], [bk[0] + 0.065 * hh, bk[1] + 0.05 * hh], [bk[0] - 0.065 * hh, bk[1] + 0.05 * hh]]), "#c9ccd6", { ink: 2.6, heavy: 0.3 });
      const rd = TX(cu - 0.36 + 0.12 * t, 0.02);
      const radio = new Path2D();
      radio.roundRect(rd[0] - 0.05 * hh, rd[1] - 0.1 * hh, 0.1 * hh, 0.15 * hh, 0.02 * hh);
      pen.shape(radio, "#24232a", { ink: 2.6 });
      pen.line([[rd[0] + 0.025 * hh, rd[1] - 0.1 * hh], [rd[0] + 0.025 * hh, rd[1] - 0.2 * hh]], 3.2, INK);
      pen.line([TX(cu + 0.02, 0.98), TX(cu + 0.02, -0.03)], 2.2, rgba(INK, 0.45));
      for (const k of [-1, 1]) {
        const x = cu + k * 0.22;
        pen.shape(poly([TX(x - 0.1, 0.7), TX(x + 0.1, 0.7), TX(x + 0.1, 0.44), TX(x - 0.1, 0.44)]), shadeOf(sp.top, 0.6), { ink: 2.4, heavy: 0.3 });
        pen.line([TX(x - 0.1, 0.63), TX(x + 0.1, 0.63)], 2.2, rgba(INK, 0.6));
        const b = TX(x, 0.6);
        pen.dot(b[0], b[1], 0.016 * hh, "#c9ccd6");
      }
      const colC = mix(sp.top, "#ffffff", 0.12);
      pen.shape(poly([TX(cu - 0.22, 1.08), TX(cu - 0.02, 0.9), TX(cu - 0.17, 0.84)]), colC, { ink: 3, heavy: 0.3 });
      pen.shape(poly([TX(cu + 0.22, 1.08), TX(cu + 0.04, 0.9), TX(cu + 0.19, 0.84)]), colC, { ink: 3, heavy: 0.3 });
      pen.shape(poly([TX(cu - 0.035, 0.93), TX(cu + 0.045, 0.93), TX(cu + 0.07, 0.33), TX(cu + 0.01, 0.25), TX(cu - 0.05, 0.33)]), "#12151f", { ink: 2.8, heavy: 0.3 });
      const kn = TX(cu + 0.005, 0.95);
      pen.shape(ellipse(kn[0], kn[1], 0.04 * hh, 0.035 * hh), "#12151f", { ink: 2.6 });
      const bd = TX(cu + 0.22, 0.81);
      pen.shape(shieldPath(bd[0], bd[1], 0.13 * hh), "#f2c94c", { ink: 3, heavy: 0.3 });
      pen.dot(bd[0], bd[1] - 0.005 * hh, 0.025 * hh, "#b88a1e");
      const np = TX(cu - 0.22, 0.79);
      pen.shape(poly([[np[0] - 0.08 * hh, np[1] - 0.022 * hh], [np[0] + 0.08 * hh, np[1] - 0.022 * hh], [np[0] + 0.08 * hh, np[1] + 0.022 * hh], [np[0] - 0.08 * hh, np[1] + 0.022 * hh]]), "#e2c15a", { ink: 2.2, heavy: 0.3 });
    }
  } else if (ch === "detective") {
    // pale blue shirt, open collar, loosened maroon tie, pens, badge on the belt
    pen.fill(poly([TX(-hb - 0.12, -0.16), TX(hb + 0.12, -0.16), TX(hb + 0.12, -0.04), TX(-hb - 0.12, -0.04)]), "#4a3022");
    if (!back) {
      pen.line([TX(cu + 0.02, 0.86), TX(cu + 0.02, -0.04)], 2.2, rgba(INK, 0.4));
      pen.shape(poly([TX(cu - 0.13, 1.08), TX(cu + 0.13, 1.08), TX(cu, 0.84)]), sp.skin, { ink: 3, heavy: 0.3 });
      const colC = mix(sp.top, "#ffffff", 0.45);
      pen.shape(poly([TX(cu - 0.25, 1.08), TX(cu - 0.03, 0.86), TX(cu - 0.22, 0.78)]), colC, { ink: 3, heavy: 0.3 });
      pen.shape(poly([TX(cu + 0.25, 1.08), TX(cu + 0.05, 0.86), TX(cu + 0.24, 0.78)]), colC, { ink: 3, heavy: 0.3 });
      const tieC = "#9b2c3a";
      pen.quad(TX(cu - 0.17, 1.02), TX(cu - 0.1, 0.86), TX(cu - 0.01, 0.84), 0.035 * hh, INK);
      pen.quad(TX(cu - 0.17, 1.02), TX(cu - 0.1, 0.86), TX(cu - 0.01, 0.84), 0.02 * hh, tieC);
      const tie = poly([TX(cu - 0.035, 0.82), TX(cu + 0.055, 0.82), TX(cu + 0.11, 0.24), TX(cu + 0.05, 0.16), TX(cu - 0.0, 0.25)]);
      pen.shape(tie, tieC, { shade: shadeOf(tieC), sh: 3, ink: 3 });
      ctx.save();
      ctx.clip(tie);
      for (let i = 0; i < 7; i++) pen.line([TX(cu - 0.1, 0.8 - i * 0.1), TX(cu + 0.2, 0.92 - i * 0.1)], 2.6, rgba("#e8c25a", 0.7));
      ctx.restore();
      const kn = TX(cu + 0.01, 0.83);
      pen.shape(ellipse(kn[0], kn[1], 0.045 * hh, 0.038 * hh), tieC, { ink: 2.6 });
      const pk = cu - 0.24;
      pen.line([TX(pk - 0.03, 0.66), TX(pk - 0.03, 0.78)], 0.03 * hh, "#2f5fb8");
      pen.line([TX(pk + 0.04, 0.66), TX(pk + 0.04, 0.76)], 0.03 * hh, "#d23a30");
      pen.shape(poly([TX(pk - 0.1, 0.68), TX(pk + 0.1, 0.68), TX(pk + 0.1, 0.44), TX(pk - 0.1, 0.44)]), mix(sp.top, "#ffffff", 0.2), { ink: 2.4, heavy: 0.3 });
      const bd = TX(cu + 0.28, -0.1);
      pen.shape(shieldPath(bd[0], bd[1], 0.12 * hh), "#f2c94c", { ink: 2.8, heavy: 0.3 });
      // tired sweat crease under the arm
      pen.quad(TX(-hs + 0.12, 0.7), TX(-hs + 0.2, 0.55), TX(-hs + 0.14, 0.42), 1.8, rgba(INK, 0.3));
    }
  } else if (ch === "dunning") {
    // argyle sweater vest over a white shirt with a knit tie
    const wine = "#8c2d3c";
    for (let r = 0; r < 8; r++) {
      for (let c = -4; c <= 4; c++) {
        const cx = c * 0.24 + (r % 2) * 0.12;
        const v = 1.0 - r * 0.18;
        const d = poly([TX(cx - 0.12, v), TX(cx, v + 0.09), TX(cx + 0.12, v), TX(cx, v - 0.09)]);
        pen.fill(d, (r + c) % 2 ? rgba(wine, 0.7) : rgba(shadeOf(sp.top, 1.1), 0.7));
      }
    }
    for (let i = -8; i <= 8; i++) {
      pen.line([TX(i * 0.12 - 0.8, 1.27), TX(i * 0.12 + 0.8, -0.17)], 1.3, rgba("#f6e7bd", 0.6));
      pen.line([TX(i * 0.12 + 0.8, 1.27), TX(i * 0.12 - 0.8, -0.17)], 1.3, rgba("#f6e7bd", 0.6));
    }
    pen.fill(poly([TX(-hb - 0.1, -0.2), TX(hb + 0.1, -0.2), TX(hb + 0.1, -0.04), TX(-hb - 0.1, -0.04)]), shadeOf(sp.top, 1.15));
    for (let i = -5; i <= 5; i++) pen.line([TX(i * 0.07, -0.2), TX(i * 0.07, -0.06)], 1.4, rgba(INK, 0.25));
    if (!back) {
      pen.shape(poly([TX(cu - 0.21, 1.1), TX(cu + 0.21, 1.1), TX(cu + 0.01, 0.5)]), "#f4f1ea", { ink: 3.4, heavy: 0.3 });
      pen.shape(poly([TX(cu - 0.2, 1.08), TX(cu - 0.02, 0.96), TX(cu - 0.1, 0.9)]), "#ffffff", { ink: 2.6, heavy: 0.3 });
      pen.shape(poly([TX(cu + 0.2, 1.08), TX(cu + 0.04, 0.96), TX(cu + 0.12, 0.9)]), "#ffffff", { ink: 2.6, heavy: 0.3 });
      pen.shape(poly([TX(cu - 0.03, 0.97), TX(cu + 0.045, 0.97), TX(cu + 0.05, 0.56), TX(cu - 0.025, 0.56)]), "#2f5b46", { ink: 2.6, heavy: 0.3 });
      pen.line([TX(cu - 0.22, 1.12), TX(cu + 0.01, 0.48), TX(cu + 0.23, 1.12)], 0.05 * hh, shadeOf(sp.top, 1.25));
    }
  } else if (ch === "kruger") {
    // red flannel (plaid) worn open over a grey tee
    const dk = shadeOf(sp.top, 1.4);
    for (let i = -7; i <= 7; i++) pen.line([TX(i * 0.16, 1.3), TX(i * 0.16, -0.3)], 0.06 * hh, rgba(dk, 0.55));
    for (let j = 0; j < 10; j++) pen.line([TX(-1.2, 1.12 - j * 0.16), TX(1.2, 1.12 - j * 0.16)], 0.06 * hh, rgba(dk, 0.45));
    for (let i = -7; i <= 7; i++) pen.line([TX(i * 0.16 + 0.08, 1.3), TX(i * 0.16 + 0.08, -0.3)], 1.5, rgba("#f0c96a", 0.45));
    for (let j = 0; j < 10; j++) pen.line([TX(-1.2, 1.04 - j * 0.16), TX(1.2, 1.04 - j * 0.16)], 1.5, rgba("#f0c96a", 0.4));
    if (!back) {
      const tee = "#8d929c";
      pen.shape(poly([TX(cu - 0.14, 1.12), TX(cu + 0.14, 1.12), TX(cu + 0.12, -0.25), TX(cu - 0.12, -0.25)]), tee, { ink: 3.2, heavy: 0.3 });
      pen.quad(TX(cu - 0.12, 1.06), TX(cu, 0.9), TX(cu + 0.12, 1.06), 0.035 * hh, shadeOf(tee, 1.2));
      pen.shape(poly([TX(cu - 0.28, 1.1), TX(cu - 0.12, 1.1), TX(cu - 0.15, 0.76)]), sp.top, { ink: 3, heavy: 0.3 });
      pen.shape(poly([TX(cu + 0.28, 1.1), TX(cu + 0.12, 1.1), TX(cu + 0.15, 0.76)]), sp.top, { ink: 3, heavy: 0.3 });
      for (const v of [0.7, 0.45, 0.2, -0.05]) {
        const b = TX(cu + 0.18, v);
        pen.dot(b[0], b[1], 0.016 * hh, "#f2ece0");
      }
    }
  } else if (ch === "steve") {
    // mustard ringer tee: chunky brown horizontal stripes + brown ringer collar
    const br = "#7a4220";
    for (const v of [0.72, 0.5, 0.28, 0.06]) {
      pen.fill(poly([TX(-1.3, v), TX(1.3, v), TX(1.3, v - 0.09), TX(-1.3, v - 0.09)]), rgba(br, 0.85));
    }
    pen.fill(poly([TX(-hb - 0.1, -0.2), TX(hb + 0.1, -0.2), TX(hb + 0.1, -0.08), TX(-hb - 0.1, -0.08)]), shadeOf(sp.top, 1.12));
    if (!back) {
      const a = TX(cu - 0.17, 1.08);
      const b = TX(cu + 0.17, 1.08);
      const c = TX(cu, 0.88);
      const col = new Path2D();
      col.moveTo(a[0], a[1]);
      col.quadraticCurveTo(c[0], c[1] - 0.02 * hh, b[0], b[1]);
      ctx.lineCap = "round";
      ctx.lineWidth = 0.075 * hh;
      ctx.strokeStyle = INK;
      ctx.stroke(col);
      ctx.lineWidth = 0.05 * hh;
      ctx.strokeStyle = br;
      ctx.stroke(col);
    }
  } else if (ch === "mike") {
    // open denim jacket over a cream tee: seams, chest pockets, stitching, copper buttons
    const dk = shadeOf(sp.top, 1.25);
    pen.fill(poly([TX(-hb - 0.12, -0.2), TX(hb + 0.12, -0.2), TX(hb + 0.12, -0.04), TX(-hb - 0.12, -0.04)]), dk);
    pen.line([TX(-hb - 0.12, -0.05), TX(hb + 0.12, -0.05)], 1.6, rgba("#f0c474", 0.7));
    if (!back) {
      const tee = "#f3e7cc";
      pen.shape(poly([TX(cu - 0.17, 1.12), TX(cu + 0.17, 1.12), TX(cu + 0.13, -0.25), TX(cu - 0.13, -0.25)]), tee, { ink: 3.2, heavy: 0.3 });
      pen.quad(TX(cu - 0.13, 1.07), TX(cu, 0.93), TX(cu + 0.13, 1.07), 0.03 * hh, shadeOf(tee, 1.15));
      for (const k of [-1, 1]) {
        const x = cu + k * 0.3;
        pen.shape(poly([TX(cu + k * 0.34, 1.12), TX(cu + k * 0.15, 1.12), TX(cu + k * 0.17, 0.78)]), shadeOf(sp.top, 1.1), { ink: 3, heavy: 0.3 });
        const pk = poly([TX(x - 0.12, 0.72), TX(x + 0.12, 0.72), TX(x + 0.12, 0.5), TX(x, 0.46), TX(x - 0.12, 0.5)]);
        pen.shape(pk, sp.top, { ink: 2.6, heavy: 0.3 });
        pen.line([TX(x - 0.1, 0.7), TX(x + 0.1, 0.7)], 1.4, rgba("#f0c474", 0.8));
        const bt = TX(x, 0.6);
        pen.dot(bt[0], bt[1], 0.018 * hh, "#c27a3a");
        pen.line([TX(cu + k * 0.15, 0.78), TX(cu + k * 0.14, -0.04)], 1.4, rgba("#f0c474", 0.7));
      }
    }
  } else if (ch === "millionaire") {
    // three-piece suit: vest, white shirt, burgundy tie, watch chain, pocket square
    if (!back) {
      pen.shape(poly([TX(cu - 0.21, 1.08), TX(cu + 0.21, 1.08), TX(cu + 0.01, 0.4)]), "#fbf8f0", { ink: 3.2, heavy: 0.3 });
      const vest = poly([TX(cu - 0.17, 0.9), TX(cu + 0.01, 0.48), TX(cu + 0.19, 0.9), TX(cu + 0.24, -0.1), TX(cu - 0.22, -0.1)]);
      pen.shape(vest, shadeOf(sp.top, 1.15), { ink: 3, heavy: 0.3 });
      const tie = poly([TX(cu - 0.03, 0.96), TX(cu + 0.05, 0.96), TX(cu + 0.06, 0.56), TX(cu + 0.01, 0.5), TX(cu - 0.04, 0.56)]);
      pen.shape(tie, "#7d2433", { ink: 2.6, heavy: 0.3 });
      const kn = TX(cu + 0.01, 0.98);
      pen.shape(ellipse(kn[0], kn[1], 0.035 * hh, 0.03 * hh), "#7d2433", { ink: 2.4 });
      for (const v of [0.38, 0.22, 0.06]) {
        const b = TX(cu + 0.02, v);
        pen.dot(b[0], b[1], 0.016 * hh, "#4c5058");
      }
      pen.quad(TX(cu + 0.02, 0.18), TX(cu + 0.12, 0.06), TX(cu + 0.2, 0.16), 2.4, "#e7c55a");
      const lapL = poly([TX(cu - 0.23, 1.08), TX(cu - 0.02, 0.4), TX(cu - 0.14, 0.42), TX(cu - 0.38, 0.84)]);
      const lapR = poly([TX(cu + 0.23, 1.08), TX(cu + 0.04, 0.4), TX(cu + 0.16, 0.42), TX(cu + 0.4, 0.84)]);
      pen.shape(lapL, shadeOf(sp.top, 0.82), { ink: 3, heavy: 0.3 });
      pen.shape(lapR, shadeOf(sp.top, 0.82), { ink: 3, heavy: 0.3 });
      const ps = TX(cu + 0.32, 0.66);
      pen.shape(poly([[ps[0] - 0.06 * hh, ps[1]], [ps[0] - 0.02 * hh, ps[1] - 0.06 * hh], [ps[0] + 0.02 * hh, ps[1] - 0.02 * hh], [ps[0] + 0.06 * hh, ps[1] - 0.06 * hh], [ps[0] + 0.07 * hh, ps[1]]]), "#e9d9a8", { ink: 2.4, heavy: 0.3 });
      pen.line([[ps[0] - 0.09 * hh, ps[1]], [ps[0] + 0.09 * hh, ps[1]]], 2.2, rgba(INK, 0.6));
    }
  } else if (ch === "professor" || ch === "scientist") {
    // open lab coat: shirt / turtleneck underneath, lapels, pocket with pens
    if (!back) {
      const prof = ch === "professor";
      const under = prof ? "#d9c8a0" : "#2f8f8a";
      pen.shape(poly([TX(cu - 0.17, 1.12), TX(cu + 0.17, 1.12), TX(cu + 0.12, -0.25), TX(cu - 0.12, -0.25)]), under, { shade: shadeOf(under), sh: 3, ink: 3.2, heavy: 0.3 });
      if (prof) {
        pen.shape(poly([TX(cu - 0.15, 1.08), TX(cu - 0.01, 0.94), TX(cu - 0.11, 0.86)]), "#efe4c4", { ink: 2.6, heavy: 0.3 });
        pen.shape(poly([TX(cu + 0.15, 1.08), TX(cu + 0.03, 0.94), TX(cu + 0.13, 0.86)]), "#efe4c4", { ink: 2.6, heavy: 0.3 });
        const tie = poly([TX(cu - 0.045, 0.93), TX(cu + 0.055, 0.93), TX(cu + 0.1, 0.3), TX(cu + 0.01, 0.2), TX(cu - 0.08, 0.3)]);
        pen.shape(tie, "#b5662a", { ink: 2.6, heavy: 0.3 });
        ctx.save();
        ctx.clip(tie);
        for (let i = 0; i < 6; i++) pen.line([TX(cu - 0.12, 0.85 - i * 0.12), TX(cu + 0.14, 0.92 - i * 0.12)], 0.025 * hh, rgba("#6b3a1d", 0.7));
        ctx.restore();
      } else {
        pen.quad(TX(cu - 0.15, 1.06), TX(cu, 1.0), TX(cu + 0.15, 1.06), 0.06 * hh, shadeOf(under, 1.15));
        for (let i = 0; i < 3; i++) pen.quad(TX(cu - 0.15, 1.04 - i * 0.04), TX(cu, 0.98 - i * 0.04), TX(cu + 0.15, 1.04 - i * 0.04), 1.4, rgba(INK, 0.3));
      }
      for (const k of [-1, 1]) {
        pen.shape(poly([TX(cu + k * 0.36, 1.12), TX(cu + k * 0.16, 1.12), TX(cu + k * 0.14, 0.42), TX(cu + k * 0.24, 0.56)]), mix(sp.top, "#d8dde0", 0.35), { ink: 3, heavy: 0.3 });
      }
      const pk = cu - 0.3;
      pen.line([TX(pk - 0.04, 0.6), TX(pk - 0.04, 0.74)], 0.028 * hh, "#2f5fb8");
      pen.line([TX(pk + 0.03, 0.6), TX(pk + 0.03, 0.72)], 0.028 * hh, "#d23a30");
      pen.shape(poly([TX(pk - 0.11, 0.64), TX(pk + 0.11, 0.64), TX(pk + 0.11, 0.42), TX(pk - 0.11, 0.42)]), shadeOf(sp.top, 1.05), { ink: 2.4, heavy: 0.3 });
      for (const k of [-1, 1]) pen.shape(poly([TX(cu + k * 0.3 - 0.12, 0.12), TX(cu + k * 0.3 + 0.12, 0.12), TX(cu + k * 0.3 + 0.12, -0.12), TX(cu + k * 0.3 - 0.12, -0.12)]), shadeOf(sp.top, 1.05), { ink: 2.4, heavy: 0.3 });
      if (!prof) {
        const tg = TX(cu + 0.3, 0.6);
        const tag = new Path2D();
        tag.roundRect(tg[0] - 0.08 * hh, tg[1] - 0.05 * hh, 0.16 * hh, 0.1 * hh, 0.015 * hh);
        pen.shape(tag, "#5fa8e0", { ink: 2.4, heavy: 0.3 });
      }
    }
  } else if (ch === "randi") {
    // navy suit, white shirt, red tie
    if (!back) {
      pen.shape(poly([TX(cu - 0.2, 1.08), TX(cu + 0.2, 1.08), TX(cu + 0.01, 0.38)]), "#fbfaf6", { ink: 3.2, heavy: 0.3 });
      const tie = poly([TX(cu - 0.035, 0.94), TX(cu + 0.05, 0.94), TX(cu + 0.075, 0.44), TX(cu + 0.01, 0.36), TX(cu - 0.055, 0.44)]);
      pen.shape(tie, "#c23a36", { shade: shadeOf("#c23a36"), sh: 2, ink: 2.6, heavy: 0.3 });
      const kn = TX(cu + 0.008, 0.96);
      pen.shape(ellipse(kn[0], kn[1], 0.035 * hh, 0.03 * hh), "#c23a36", { ink: 2.4 });
      const lapL = poly([TX(cu - 0.22, 1.08), TX(cu - 0.02, 0.38), TX(cu - 0.14, 0.4), TX(cu - 0.38, 0.84)]);
      const lapR = poly([TX(cu + 0.22, 1.08), TX(cu + 0.04, 0.38), TX(cu + 0.16, 0.4), TX(cu + 0.4, 0.84)]);
      pen.shape(lapL, shadeOf(sp.top, 0.8), { ink: 3, heavy: 0.3 });
      pen.shape(lapR, shadeOf(sp.top, 0.8), { ink: 3, heavy: 0.3 });
      for (const v of [0.26, 0.08]) {
        const b = TX(cu + 0.04, v);
        pen.dot(b[0], b[1], 0.018 * hh, shadeOf(sp.top, 0.6));
      }
      for (const k of [-1, 1]) pen.line([TX(cu + k * 0.24 - 0.09, 0.12), TX(cu + k * 0.24 + 0.09, 0.12)], 2.4, rgba("#ffffff", 0.35));
    }
  } else if (ch === "reporter") {
    // trench coat: lapels, belt with buckle, double buttons, shirt + tie
    pen.fill(poly([TX(-hb - 0.12, 0.14), TX(hb + 0.12, 0.14), TX(hb + 0.12, 0.02), TX(-hb - 0.12, 0.02)]), shadeOf(sp.top, 1.2));
    if (!back) {
      pen.shape(poly([TX(cu - 0.18, 1.08), TX(cu + 0.18, 1.08), TX(cu + 0.01, 0.52)]), "#eef0ea", { ink: 3, heavy: 0.3 });
      pen.shape(poly([TX(cu - 0.03, 0.96), TX(cu + 0.045, 0.96), TX(cu + 0.05, 0.58), TX(cu - 0.025, 0.58)]), "#3b4a6b", { ink: 2.4, heavy: 0.3 });
      const lapL = poly([TX(cu - 0.24, 1.1), TX(cu - 0.02, 0.5), TX(cu - 0.18, 0.52), TX(cu - 0.44, 0.9)]);
      const lapR = poly([TX(cu + 0.24, 1.1), TX(cu + 0.04, 0.5), TX(cu + 0.2, 0.52), TX(cu + 0.46, 0.9)]);
      pen.shape(lapL, shadeOf(sp.top, 0.85), { ink: 3, heavy: 0.3 });
      pen.shape(lapR, shadeOf(sp.top, 0.85), { ink: 3, heavy: 0.3 });
      for (const v of [0.42, 0.26]) {
        for (const k of [-1, 1]) {
          const b = TX(cu + k * 0.12, v);
          pen.dot(b[0], b[1], 0.018 * hh, "#6b4c2a");
        }
      }
      const bk = TX(cu + 0.02, 0.08);
      pen.shape(poly([[bk[0] - 0.05 * hh, bk[1] - 0.045 * hh], [bk[0] + 0.05 * hh, bk[1] - 0.045 * hh], [bk[0] + 0.05 * hh, bk[1] + 0.045 * hh], [bk[0] - 0.05 * hh, bk[1] + 0.045 * hh]]), "#6b4c2a", { ink: 2.4, heavy: 0.3 });
    }
  } else if (ch === "reporter2") {
    // royal blue blazer over a white blouse, PRESS badge on a lanyard
    if (!back) {
      pen.shape(poly([TX(cu - 0.2, 1.08), TX(cu + 0.2, 1.08), TX(cu + 0.01, 0.46)]), "#fbf7f0", { ink: 3.2, heavy: 0.3 });
      const lapL = poly([TX(cu - 0.22, 1.08), TX(cu + 0.0, 0.46), TX(cu - 0.1, 0.5), TX(cu - 0.36, 0.84)]);
      const lapR = poly([TX(cu + 0.22, 1.08), TX(cu + 0.02, 0.46), TX(cu + 0.12, 0.5), TX(cu + 0.38, 0.84)]);
      pen.shape(lapL, shadeOf(sp.top, 0.75), { ink: 3.2, heavy: 0.3 });
      pen.shape(lapR, shadeOf(sp.top, 0.75), { ink: 3.2, heavy: 0.3 });
      pen.quad(TX(cu - 0.14, 1.04), TX(cu - 0.02, 0.6), TX(cu + 0.01, 0.52), 2.2, "#d13a3a");
      pen.quad(TX(cu + 0.14, 1.04), TX(cu + 0.04, 0.6), TX(cu + 0.01, 0.52), 2.2, "#d13a3a");
      const bd = TX(cu + 0.01, 0.42);
      const tag = new Path2D();
      tag.roundRect(bd[0] - 0.11 * hh, bd[1] - 0.07 * hh, 0.22 * hh, 0.14 * hh, 0.02 * hh);
      pen.shape(tag, "#fbfbf6", { ink: 2.6, heavy: 0.3 });
      pen.text("PRESS", bd[0], bd[1] + 0.006 * hh, `bold ${Math.round(0.06 * hh)}px Arial, sans-serif`, "#c62c2c");
      for (const v of [0.26, 0.1]) {
        const b = TX(cu + 0.03, v);
        pen.dot(b[0], b[1], 0.02 * hh, "#f2c443");
      }
    }
  } else if (ch === "reporter3") {
    // photographer vest with many pockets over a maroon shirt; camera strap across
    if (!back) {
      pen.shape(poly([TX(cu - 0.16, 1.12), TX(cu + 0.16, 1.12), TX(cu + 0.12, -0.25), TX(cu - 0.12, -0.25)]), "#8a3a3e", { shade: shadeOf("#8a3a3e"), sh: 3, ink: 3.2, heavy: 0.3 });
      pen.shape(poly([TX(cu - 0.15, 1.1), TX(cu, 0.94), TX(cu + 0.15, 1.1)]), sp.skin, { ink: 2.6, heavy: 0.3 });
      for (const k of [-1, 1]) {
        for (const v of [0.66, 0.3]) {
          const x = cu + k * 0.3;
          pen.shape(poly([TX(x - 0.11, v), TX(x + 0.11, v), TX(x + 0.11, v - 0.22), TX(x - 0.11, v - 0.22)]), shadeOf(sp.top, 1.08), { ink: 2.4, heavy: 0.3 });
          pen.line([TX(x - 0.11, v - 0.06), TX(x + 0.11, v - 0.06)], 2, rgba(INK, 0.55));
        }
      }
    }
    pen.line([TX(-hs + 0.1, 1.05), TX(hs - 0.2, 0.0)], 0.05 * hh, "#1d1b22");
  } else if (ch === "banachek") {
    // black blazer, charcoal shirt, purple pocket square
    if (!back) {
      pen.shape(poly([TX(cu - 0.2, 1.08), TX(cu + 0.2, 1.08), TX(cu + 0.01, 0.4)]), "#45434d", { ink: 3.2, heavy: 0.3 });
      pen.shape(poly([TX(cu - 0.16, 1.08), TX(cu - 0.01, 0.94), TX(cu - 0.12, 0.86)]), "#55535d", { ink: 2.6, heavy: 0.3 });
      pen.shape(poly([TX(cu + 0.16, 1.08), TX(cu + 0.03, 0.94), TX(cu + 0.14, 0.86)]), "#55535d", { ink: 2.6, heavy: 0.3 });
      const lapL = poly([TX(cu - 0.22, 1.08), TX(cu - 0.02, 0.4), TX(cu - 0.14, 0.42), TX(cu - 0.38, 0.84)]);
      const lapR = poly([TX(cu + 0.22, 1.08), TX(cu + 0.04, 0.4), TX(cu + 0.16, 0.42), TX(cu + 0.4, 0.84)]);
      pen.shape(lapL, "#34323b", { ink: 3, heavy: 0.3 });
      pen.shape(lapR, "#34323b", { ink: 3, heavy: 0.3 });
      const ps = TX(cu + 0.3, 0.66);
      pen.shape(poly([[ps[0] - 0.06 * hh, ps[1]], [ps[0] - 0.02 * hh, ps[1] - 0.07 * hh], [ps[0] + 0.02 * hh, ps[1] - 0.02 * hh], [ps[0] + 0.06 * hh, ps[1] - 0.07 * hh], [ps[0] + 0.07 * hh, ps[1]]]), "#9a5ad8", { ink: 2.4, heavy: 0.3 });
      pen.line([[ps[0] - 0.09 * hh, ps[1]], [ps[0] + 0.09 * hh, ps[1]]], 2.2, rgba("#ffffff", 0.4));
      const b = TX(cu + 0.04, 0.2);
      pen.dot(b[0], b[1], 0.018 * hh, "#15141a");
    }
  }
  ctx.restore();
  if (ch === "oldwoman" && sp.shawl) {
    const sh = sp.shawl;
    const tip = back ? TX(0, 0.25) : TX(cu * 0.8, 0.3);
    const pth = new Path2D();
    const a = TX(-hs - 0.06, 0.82);
    const b = TX(hs + 0.06, 0.82);
    const top1 = TX(-hs + 0.1, 1.1);
    const top2 = TX(hs - 0.1, 1.1);
    pth.moveTo(a[0], a[1]);
    pth.quadraticCurveTo(top1[0], top1[1], TX(0, 1.08)[0], TX(0, 1.08)[1]);
    pth.quadraticCurveTo(top2[0], top2[1], b[0], b[1]);
    pth.lineTo(tip[0], tip[1]);
    pth.closePath();
    pen.shape(pth, sh, { shade: shadeOf(sh), sh: 0.06 * hh, ink: 5 });
    // knit marks
    ctx.save();
    ctx.clip(pth);
    for (let r = 0; r < 6; r++) {
      for (let c = -5; c <= 5; c++) {
        const q = TX(c * 0.075 + (r % 2) * 0.037, 1.0 - r * 0.11);
        pen.quad([q[0] - 0.02 * hh, q[1] - 0.02 * hh], [q[0], q[1] + 0.012 * hh], [q[0] + 0.02 * hh, q[1] - 0.02 * hh], 1.8, rgba(INK, 0.35));
      }
    }
    ctx.restore();
    // fringe
    const n = 9;
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const from: Pt = k < 0.5 ? lerpPt(a, tip, k * 2) : lerpPt(tip, b, (k - 0.5) * 2);
      pen.line([from, [from[0], from[1] + 0.06 * hh]], 2.2, mix(sh, INK, 0.4));
    }
    if (!back) {
      const br = TX(cu * 0.8, 0.86);
      pen.shape(ellipse(br[0], br[1], 0.04 * hh, 0.04 * hh), "#f1d27a", { ink: 3 });
    }
  }
};

const lerpPt = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// All "Invisible Robber" poses animate (cycles, one-shots or holds with a bob)
const ROBBER_POSES: Pose[] = [
  "strut",
  "squeezeLemon",
  "rubFace",
  "holdUpLemon",
  "selfie",
  "admirePhoto",
  "shrug",
  "lookUpCam",
  "thumbsUp",
  "skipBag",
  "escorted",
  "sitWatch",
  "outraged",
  "jawDrop",
  "handsUpScared",
  "escort",
  "armsCrossed",
  "pointRemote",
  "readPaper",
  "laugh",
  "think",
  "pointBoard",
  "proud",
  // "Fake Psychics" poses
  "presentCheck",
  "stepOut",
  "coolWalk",
  "mystic",
  "stareSpoon",
  "handsOver",
  "wink",
  "strain",
  "leanMic",
  "deadpan",
  "stunned",
  "leanIn",
  "proudArms",
  "readLetter",
  "tossLetter",
  "lowerDome",
  "sternArms",
  "thinkSpoon",
  "sitSmirk",
  "cardFlick",
  "typing",
  "podiumAsk",
  "flashPhoto",
  "takeNotes",
  "showSpoon",
  "bow",
];

// Effective animation key: when this changes the texture needs a redraw
export const animKey = (p: DrawParams) => {
  const animated = [
    "walk",
    "run",
    "knock",
    "shakeHead",
    "doorway",
    "sitEat",
    "sitTalk",
    "sitLaugh",
    "sitListen",
    "sitPickPepperoni",
    "standWindow",
    "standPhone",
    "stand",
    "holdBox",
    "holdTwoBoxes",
    "holdEnvelope",
    "sitHoldPhoto",
    "sitSteps",
    "sitStepsRead",
    "sitStepsCry",
    "sitPhone",
    "sitPhoneShake",
    "sitPhoneEar",
    "sitHandMouth",
    "standPhoneChest",
    "standFlowers",
    "sitBedPhone",
    "sitBedPhoneCry",
    "sitAloneTable",
    "blowCandles",
    "sitTender",
  ];
  const f = Math.max(0, Math.floor(p.frame));
  const moving =
    animated.includes(p.pose) ||
    ROBBER_POSES.includes(p.pose) ||
    p.sheen > 0 ||
    p.sweat > 0 ||
    p.glow > 0 ||
    p.expr === "strain" ||
    p.expr === "stunned" ||
    p.expr === "squint" ||
    p.expr === "confused" ||
    p.expr === "outraged" ||
    p.expr === "amazed" ||
    p.talking ||
    p.expr === "talk" ||
    p.expr === "cry" ||
    p.expr === "laugh" ||
    p.expr === "nervous" ||
    p.expr === "teary" ||
    p.expr === "shock";
  return moving ? `f${f}` : `b${isBlinking(p.char, f) ? 1 : 0}`;
};
