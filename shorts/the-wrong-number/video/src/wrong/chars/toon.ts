// Canvas2D character drawing engine. Draws one character on a 600x1000
// design canvas (rendered at RES x), soles at y=975, centred at x=300.
import {
  type GlowRect,
  INK,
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
  TORSO_LEN,
  poseRig,
} from "./poses";
import { drawProp } from "./props";
import type { FaceOv } from "./poses";
import type { Carry, CharId, EyeT, Expr, MouthT, PhotoKind, Pose } from "./types";

export const DESIGN_W = 600;
export const DESIGN_H = 1000;
export const SOLE_Y = 975;
export const CENTER_X = 300;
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
};

const OLD = { headScale: 1, blush: 0, eyeShine: false, shorts: null, skirtHem: 0.58, cuff: null, shortSleeve: false };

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
};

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
};

const beanPath = (W: number, H: number, ft: number) => {
  const p = new Path2D();
  const cx = 0.03 * W * ft;
  const chin = 0.06 * W * ft;
  p.moveTo(cx, -0.52 * H);
  p.bezierCurveTo(0.34 * W + cx * 0.5, -0.53 * H, 0.5 * W, -0.3 * H, 0.5 * W, -0.02 * H);
  p.bezierCurveTo(0.5 * W, 0.24 * H, 0.33 * W + chin, 0.5 * H, chin, 0.5 * H);
  p.bezierCurveTo(-0.33 * W + chin, 0.5 * H, -0.5 * W, 0.24 * H, -0.5 * W, -0.02 * H);
  p.bezierCurveTo(-0.5 * W, -0.3 * H, -0.34 * W + cx * 0.5, -0.53 * H, cx, -0.52 * H);
  p.closePath();
  return p;
};

const isLeo = (ch: CharId) => ch === "leo" || ch === "leokid";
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
  if (ch === "neighbor") {
    const circ: [number, number, number][] = [];
    for (let i = 0; i <= 12; i++) {
      const ang = Math.PI * (1.08 + (0.84 * i) / 12);
      circ.push([Math.cos(ang) * 0.6 * W - s * 0.04 * W * at, Math.sin(ang) * 0.6 * H - 0.02 * H, 0.15 * W]);
    }
    circ.push([-0.55 * W - s * 0.05 * W * at, 0.22 * H, 0.14 * W]);
    circ.push([0.55 * W - s * 0.05 * W * at, 0.22 * H, 0.14 * W]);
    circ.push([-0.5 * W - s * 0.06 * W * at, 0.4 * H, 0.12 * W]);
    circ.push([0.5 * W - s * 0.06 * W * at, 0.4 * H, 0.12 * W]);
    circ.push([-0.6 * W, 0.04 * H, 0.15 * W]);
    circ.push([0.6 * W, 0.04 * H, 0.15 * W]);
    pen.blob(circ, hair, { shade: hairSh, sh: W * 0.05, ink });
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
    const big = ch === "harold" ? 1.25 : 1;
    pen.shape(ellipse(x, 0.04 * H, 0.085 * W * big, 0.125 * H * big), sp.skin, {
      shade: skinSh,
      sh: 4,
      ink,
    });
    pen.quad([x - 0.02 * W * Math.sign(x), -0.02 * H], [x + 0.03 * W * Math.sign(x), 0.05 * H], [x - 0.01 * W * Math.sign(x), 0.1 * H], 2.4, rgba(INK, 0.7));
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
  const bean = beanPath(W, H, back ? -ft * 0.5 : ft);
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
  const mouthT: MouthT = ov.mouth ?? def.mouth;
  const bl: Brow = ov.brows ?? def.bl;
  const br: Brow = ov.brows ?? def.br ?? def.bl;
  const tears = !!(ov.tears || def.tears);
  const faceDy = sp.faceDy * H;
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
    drawEye(pen, ex, eY, r, eyesT, side, a.blink, gz, sp.skin, sp.eyeShine, frame);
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

  // ---- mouth
  const mX = fx + 0.025 * W * ft;
  const mY = (ch === "harold" ? 0.315 : 0.265) * H + faceDy;
  const tk = a.talking || expr === "talk";
  const open = tk ? talkOpen(frame, hashStr(ch) % 13) : 0;
  drawMouth(pen, mouthT, mX, mY, W, H, open, tk, frame, ft);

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
  } else if (isLeo(ch) && at <= 0.3) {
    pen.shape(ellipse(nX, nY + 0.015 * H, 0.05 * W, 0.034 * H), mix(sp.skin, "#6e3826", 0.14), { ink: ink * 0.72, shade: skinSh, sh: 2.5, heavy: 0.5 });
    pen.dot(nX - 0.014 * W, nY + 0.002 * H, 0.009 * W, rgba("#ffffff", 0.35));
  } else if (at > 0.3) {
    pen.quad([nX - 0.005 * W * s, nY - 0.03 * H], [nX + s * 0.05 * W, nY + 0.03 * H], [nX - s * 0.005 * W, nY + 0.045 * H], 0.017 * W);
  } else {
    pen.quad([nX - 0.028 * W, nY + 0.02 * H], [nX, nY + 0.055 * H], [nX + 0.028 * W, nY + 0.02 * H], 0.017 * W);
  }

  // ---- front hair / hats
  drawFrontHair(a, fx);

  // ---- glasses
  if (sp.glasses > 0) {
    const gr = sp.glasses * W;
    ctx.save();
    ctx.lineWidth = 0.021 * W;
    ctx.strokeStyle = ch === "martha" ? "#5a3a4a" : INK;
    for (const [ex, side] of eyes) {
      const far = side === s && at > 0.3;
      ctx.beginPath();
      ctx.ellipse(ex, eY, gr * (far ? 0.82 : 1), gr * 0.95, 0, 0, Math.PI * 2);
      ctx.fillStyle = glow > 0.01 ? rgba("#d8eeff", 0.1 + 0.3 * glow) : "rgba(255,255,255,0.10)";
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
  const browY = eY - (ch === "jake" ? 0.15 : 0.175) * H;
  for (const [ex, side] of eyes) {
    const b = side < 0 ? bl : br;
    const isFar = side === s && at > 0.3;
    const wf = isFar ? 0.85 : 1;
    const bk = ch === "jake" ? 0.7 : 1; // cap brim: keep Jake's brows below it
    const inner: Pt = [ex - side * 0.06 * W * wf, browY + b[0] * H * bk];
    const outer: Pt = [ex + side * 0.075 * W * wf, browY + b[1] * H * bk];
    const ctl: Pt = [(inner[0] + outer[0]) / 2, (inner[1] + outer[1]) / 2 - b[2] * H - 0.012 * H];
    if (ch === "harold" || ch === "oldwoman" || ch === "martha") {
      const th = ch === "harold" ? 0.05 * H : 0.028 * H;
      const pth = new Path2D();
      pth.moveTo(inner[0], inner[1] + th * 0.3);
      pth.quadraticCurveTo(ctl[0], ctl[1] - th * 0.8, outer[0] + side * 0.02 * W, outer[1] + th * 0.25);
      pth.quadraticCurveTo(ctl[0], ctl[1] + th * 0.9, inner[0], inner[1] + th * 0.3);
      pth.closePath();
      pen.shape(pth, ch === "harold" ? hair : mix(hair, "#7d7570", 0.45), { ink: ink * 0.8, heavy: 0.5 });
    } else {
      pen.quad(inner, ctl, outer, (ch === "leo" ? 0.038 : ch === "leokid" ? 0.034 : 0.032) * W);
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
    type === "dot" || type === "big" || type === "half" || type === "downcast" || type === "wet" || type === "hope";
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
  void ft;
  switch (type) {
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
  if (ch === "harold") {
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
  } else if (ch === "neighbor") {
    const circ: [number, number, number][] = [];
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      circ.push([Math.cos(ang) * 0.42 * W, Math.sin(ang) * 0.42 * H + 0.05 * H, 0.16 * W]);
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
  } else {
    pen.blob([[0, -0.15 * H, 0.45 * W], [0, -0.55 * H, 0.17 * W]], hair, { shade: hairSh, sh: W * 0.04, ink });
  }
};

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
    tableH: p.tableHeight ?? (p.char === "leokid" ? 0.6 : 0.76),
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
    } else {
      pen.tube(pts, armW, sp.sleeve);
      if (sp.cuff) pen.tube([lerpPt(pts[1], pts[2], 0.8), lerpPt(pts[1], pts[2], 0.96)], armW * 1.16, sp.cuff, 2.2);
    }
  };
  const drawHand = (a: ArmR) => {
    const h = X(a.hand);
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
    // shoe
    const f = X(l.foot);
    const shoeC = sp.shoes;
    if (l.front || (!side && !rig.back)) {
      const pth = ellipse(f[0] + sgn * 0.02 * hh, f[1] - 0.055 * hh, 0.1 * hh, 0.068 * hh);
      pen.shape(pth, shoeC, { shade: shadeOf(shoeC), sh: 3, ink: 4.6 });
      if (p.char === "jake") pen.line([[f[0] + sgn * 0.02 * hh - 0.085 * hh, f[1] - 0.02 * hh], [f[0] + sgn * 0.02 * hh + 0.085 * hh, f[1] - 0.02 * hh]], 3, "#d8473b");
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
      if (p.char === "jake") pen.line([[-0.07 * k, -0.025 * k], [0.24 * k, -0.025 * k]], 3, "#d8473b");
      c.restore();
    }
  };

  const propsOf = (layer: "back" | "mid" | "front") =>
    rig.props.filter((q: PropR) => (q.layer ?? "mid") === layer);
  const drawProps = (layer: "back" | "mid" | "front") => {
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
    });
    ctx.restore();
  }

  if (!rig.armF.behind) drawArmTube(SF, rig.armF, 1);
  if (!rig.armN.behind) drawArmTube(SN, rig.armN, -1);
  drawProps("mid");
  if (!rig.armF.behind) drawHand(rig.armF);
  if (!rig.armN.behind) drawHand(rig.armN);
  drawProps("front");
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
    p.talking ||
    p.expr === "talk" ||
    p.expr === "cry" ||
    p.expr === "laugh" ||
    p.expr === "nervous" ||
    p.expr === "teary" ||
    p.expr === "shock";
  return moving ? `f${f}` : `b${isBlinking(p.char, f) ? 1 : 0}`;
};
