// Pose rigs. All values are in head-height units (HH), x = forward (toward
// the facing direction), y = up from the soles. Pure functions of the frame.
import type { Pt } from "./pen";
import type { Carry, CharId, EyeT, MouthT, PhotoKind, Pose } from "./types";

export type ArmR = {
  hand: Pt;
  elbow?: Pt | null; // explicit elbow (else 2-bone IK)
  pref?: Pt | null; // preferred elbow direction for IK
  behind?: boolean; // drawn behind the torso
  open?: boolean; // open palm (slightly bigger hand)
  mitt?: { rot: number; s?: number } | null; // flat hand shape (fingers toward local -y, rotated clockwise)
};
export type LegR = {
  foot: Pt; // sole point under the ankle
  knee?: Pt | null;
  toe?: number; // shoe rotation (rad, + = toe up)
  front?: boolean; // shoe pointing toward camera (front view)
};
export type PropKind =
  | "box"
  | "boxes2"
  | "envelope"
  | "letter"
  | "letterOpen"
  | "frame"
  | "warPhoto"
  | "slice"
  | "pepperoni"
  | "receiver"
  | "phone" // data: 0 back/case, 1 lit screen, 2 dark screen
  | "flowers"
  | "fork";
export type PropR = {
  kind: PropKind;
  at: Pt;
  rot?: number; // radians, clockwise on screen (unmirrored)
  s?: number;
  layer?: "back" | "mid" | "front";
  data?: number;
  sq?: number; // horizontal squash in prop space (3/4 views), default 1
  sqy?: number; // vertical squash (tilted toward the viewer), default 1
};
export type Brow = [number, number, number]; // inner dy, outer dy, arch (H units; - = up)
// Pose-driven face override (wins over the expression)
export type FaceOv = {
  eyes?: EyeT | null;
  mouth?: MouthT | null;
  brows?: Brow | null;
  tears?: boolean; // falling tears
  puff?: number; // 0..1 puffed cheeks
  blow?: number; // 0..1 air stream phase (blowing), 0 = none
  glow?: number; // 0..1 cool screen light on the face from below
};
export type Rig = {
  turn: number; // 0 front .. 1 profile
  back?: boolean; // seen from behind (3/4 back)
  hip: Pt;
  lean: number; // torso lean, + = forward
  head: { tilt: number; off: Pt; turnAdd?: number; gaze?: Pt | null };
  armN: ArmR;
  armF: ArmR;
  legN: LegR;
  legF: LegR;
  props: PropR[];
  seated?: boolean;
  caneArm?: "n" | "f" | null;
  breath?: number;
  face?: FaceOv | null;
};

export type PoseCtx = {
  f: number;
  side: boolean;
  t: number; // turn
  ch: CharId;
  seatY: number; // seat height in HH
  m: number; // metres per HH for this character
  carry: Carry;
  photo: PhotoKind;
  hunch: number;
  hk: number; // head scale (1 adults, bigger for the kid)
  tableH: number; // table height in metres (side/front table poses)
};

export const WALK_CYCLE = 24;
export const WALK_HALF_STRIDE_M = 0.21;
export const WALK_SPEED = (2 * WALK_HALF_STRIDE_M) / (WALK_CYCLE / 2 / 30); // ~1.05 m/s
export const RUN_CYCLE = 16;
export const RUN_HALF_STRIDE_M = 0.42;
const RUN_STANCE = 0.35;
export const RUN_SPEED =
  (1.5 * RUN_HALF_STRIDE_M) / ((RUN_STANCE * RUN_CYCLE) / 30); // ~3.4 m/s
export const KNOCK_HIT_FRAMES = [12, 21];
// sitPhoneShake: the phone starts rising to the ear at [0], reaches it at [1]
export const SHAKE_RAISE: [number, number] = [37, 47];
// blowCandles: wind-up 0..[0], blow [0]..[1], then sits back laughing (settled by [1]+10)
export const BLOW_FRAMES: [number, number] = [8, 22];
export const HANDOFF_FRAME = 16;

const TAU = Math.PI * 2;
export const cyc = (f: number, n: number) => (((f % n) + n) % n) / n;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const ease = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpP = (a: Pt, b: Pt, t: number): Pt => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
];
const add = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]];

export const HIP_Y = 1.38;
export const TORSO_LEN = 1.02;

// Shoulder-line centre for a hip and lean
// In front view (side=false) a forward lean foreshortens instead of tilting.
export const shoulderOf = (hip: Pt, lean: number, side = true): Pt => [
  hip[0] + (side ? Math.sin(lean) : 0) * TORSO_LEN * 0.9,
  hip[1] + Math.cos(lean) * TORSO_LEN * 0.9,
];
// Approximate head centre (same formula as the renderer)
export const headOf = (rig: { hip: Pt; lean: number; turn: number; head: { off: Pt } }, k = 1): Pt => {
  const n: Pt = [
    rig.hip[0] + (rig.turn > 0 ? Math.sin(rig.lean) : 0) * TORSO_LEN,
    rig.hip[1] + Math.cos(rig.lean) * TORSO_LEN,
  ];
  return [n[0] + rig.head.off[0], n[1] + 0.44 * k + rig.head.off[1]];
};
// Neck point (head.off = target - neck - [0, 0.44k] puts the head centre on target)
const neckOf = (rig: Rig): Pt => [
  rig.hip[0] + (rig.turn > 0 ? Math.sin(rig.lean) : 0) * TORSO_LEN,
  rig.hip[1] + Math.cos(rig.lean) * TORSO_LEN,
];

const standLegs = (c: PoseCtx): { legN: LegR; legF: LegR } =>
  c.side
    ? { legN: { foot: [-0.1, 0] }, legF: { foot: [0.12, 0] } }
    : {
        legN: { foot: [-0.2, 0], front: true },
        legF: { foot: [0.2, 0], front: true },
      };

const restArms = (c: PoseCtx, S: Pt): { armN: ArmR; armF: ArmR } =>
  c.side
    ? {
        armN: { hand: add(S, [-0.2, -0.95]) },
        armF: { hand: add(S, [0.12, -0.98]), behind: true },
      }
    : {
        armN: { hand: add(S, [-0.46, -1.0]) },
        armF: { hand: add(S, [0.46, -1.0]) },
      };

const base = (c: PoseCtx, hipY = HIP_Y, lean = 0): Rig => {
  const hip: Pt = [0, hipY];
  const L = lean + c.hunch;
  const S = shoulderOf(hip, L, c.side);
  return {
    turn: c.t,
    hip,
    lean: L,
    head: { tilt: 0, off: c.side ? [c.hunch * 0.9, -c.hunch * 0.5] : [0, -c.hunch * 0.9] },
    ...restArms(c, S),
    ...standLegs(c),
    props: [],
    caneArm: null,
  };
};

const S_ = (r: Rig) => shoulderOf(r.hip, r.lean, r.turn > 0);

// Hold props in front of the body (carry overlay)
const applyCarry = (r: Rig, c: PoseCtx, carry: Carry) => {
  if (!carry) return;
  const S = S_(r);
  if (carry === "box" || carry === "twoBoxes") {
    const two = carry === "twoBoxes";
    const C: Pt = c.side ? add(S, [0.5, -0.66]) : add(S, [0, -0.66]);
    if (c.side) {
      r.armN = { hand: add(C, [-0.22, -0.04]) };
      r.armF = { hand: add(C, [0.12, -0.03]), behind: true };
    } else {
      r.armN = { hand: add(C, [-0.4, 0.0]) };
      r.armF = { hand: add(C, [0.4, 0.0]) };
    }
    r.props.push({ kind: two ? "boxes2" : "box", at: C, rot: 0 });
    r.caneArm = null;
  } else if (carry === "envelope" || carry === "letter") {
    const C: Pt = c.side ? add(S, [0.38, -0.62]) : add(S, [-0.12, -0.6]);
    r.armN = { hand: add(C, [-0.06, -0.08]) };
    r.props.push({
      kind: carry === "envelope" ? "envelope" : "letter",
      at: C,
      rot: c.side ? -0.25 : -0.15,
    });
  } else if (carry === "phone") {
    // held in the near hand, lit screen toward the character
    const C: Pt = c.side ? add(S, [0.4, -0.5]) : add(S, [-0.16, -0.56]);
    r.armN = { hand: add(C, c.side ? [-0.04, -0.12] : [-0.02, -0.14]), pref: c.side ? [-0.4, -1] : [-1, -0.5] };
    r.props.push({ kind: "phone", at: C, rot: c.side ? 0.55 : -0.08, data: 1, sq: c.side ? 0.6 : 1 });
    r.face = { ...(r.face ?? {}), glow: 0.6 };
    r.caneArm = "f";
  } else if (carry === "flowers") {
    const C: Pt = c.side ? add(S, [0.4, -0.55]) : add(S, [-0.2, -0.6]);
    r.armN = { hand: add(C, c.side ? [-0.02, -0.2] : [0.0, -0.2]), pref: c.side ? [-0.4, -1] : [-1, -0.4] };
    r.props.push({ kind: "flowers", at: C, rot: c.side ? 0.2 : -0.12 });
    r.caneArm = "f";
  }
};

// Deterministic tremble (HH): sums of incommensurate sines sampled per frame
const tremble = (f: number, amp: number, seed = 0): Pt => [
  amp * (0.55 * Math.sin(f * 2.9 + seed) + 0.45 * Math.sin(f * 5.3 + 1.3 + seed * 2.1)),
  amp * (0.55 * Math.sin(f * 3.7 + 0.7 + seed * 1.7) + 0.45 * Math.sin(f * 6.1 + 2.1 + seed)),
];

// Phone at the ear (near hand). Returns hand point and the phone prop.
const phoneAtEar = (c: PoseCtx, Hc: Pt, jit: Pt = [0, 0]): { hand: Pt; prop: PropR } => {
  const k = c.hk;
  if (c.side) {
    const E = add(add(Hc, [-0.3 * k, -0.12 * k]), jit);
    return { hand: add(E, [0.07, -0.17]), prop: { kind: "phone", at: E, rot: -0.35, data: 0, sq: 0.55 } };
  }
  const E = add(add(Hc, [-0.52 * k, -0.14 * k]), jit);
  return { hand: add(E, [0.05, -0.17]), prop: { kind: "phone", at: E, rot: -0.22, data: 0, sq: 0.62 } };
};

const seatedBase = (c: PoseCtx, lean = 0.04): Rig => {
  const hip: Pt = [0, c.seatY + 0.06];
  const L = lean + c.hunch * 0.6;
  const S = shoulderOf(hip, L, c.side);
  const r: Rig = {
    turn: c.t,
    hip,
    lean: L,
    head: { tilt: 0, off: c.side ? [c.hunch * 0.6, -c.hunch * 0.3] : [0, -c.hunch * 0.6] },
    ...restArms(c, S),
    legN: c.side
      ? { knee: [0.6, c.seatY + 0.02], foot: [0.68, 0] }
      : { knee: [-0.22, c.seatY - 0.1], foot: [-0.25, 0], front: true },
    legF: c.side
      ? { knee: [0.66, c.seatY + 0.04], foot: [0.76, 0] }
      : { knee: [0.22, c.seatY - 0.1], foot: [0.25, 0], front: true },
    props: [],
    seated: true,
  };
  return r;
};

type PoseFn = (c: PoseCtx) => Rig;

const tableY = (c: PoseCtx) => c.tableH / c.m;
const tableX = (c: PoseCtx) => 0.42 / c.m;

const P: Record<Pose, PoseFn> = {
  stand: (c) => {
    const r = base(c);
    r.breath = Math.sin((TAU * c.f) / 96) * 0.012;
    r.caneArm = c.side ? "f" : "f";
    applyCarry(r, c, c.carry);
    return r;
  },

  walk: (c) => {
    const p = cyc(c.f, WALK_CYCLE);
    const L = WALK_HALF_STRIDE_M / c.m;
    const bob = 0.05 * Math.cos(TAU * 2 * (p - 0.25));
    const r = base(c, HIP_Y - 0.05 + bob, 0.07);
    const S = S_(r);
    if (c.side) {
      const leg = (q: number): LegR => {
        if (q < 0.5) {
          const s = q / 0.5;
          return { foot: [L - 2 * L * s, 0], toe: s > 0.8 ? (s - 0.8) * -1.2 : 0 };
        }
        const s = (q - 0.5) / 0.5;
        return {
          foot: [-L + 2 * L * ease(s), 0.2 * Math.sin(Math.PI * s)],
          toe: s < 0.5 ? -0.5 * Math.sin(Math.PI * s * 2) : 0.35 * Math.sin(Math.PI * (s - 0.5) * 2),
        };
      };
      r.legN = leg(p);
      r.legF = leg((p + 0.5) % 1);
      const sw = Math.cos(TAU * p);
      r.armN = { hand: add(S, [-0.38 * sw - 0.04, -0.94 + 0.08 * Math.abs(sw)]) };
      r.armF = { hand: add(S, [0.38 * sw + 0.04, -0.94 + 0.08 * Math.abs(sw)]), behind: true };
    } else {
      const lift = (q: number) => Math.max(0, Math.sin(TAU * q)) * 0.14;
      r.legN = { foot: [-0.15, lift(p)], front: true };
      r.legF = { foot: [0.15, lift(p + 0.5)], front: true };
      r.hip = [0.025 * Math.sin(TAU * p), r.hip[1]];
      const S2 = S_(r);
      const sw = Math.sin(TAU * p);
      r.armN = { hand: add(S2, [-0.46, -0.99 + 0.06 * sw]) };
      r.armF = { hand: add(S2, [0.46, -0.99 - 0.06 * sw]) };
    }
    r.caneArm = "f";
    applyCarry(r, c, c.carry);
    return r;
  },

  run: (c) => {
    const p = cyc(c.f, RUN_CYCLE);
    const L = RUN_HALF_STRIDE_M / c.m;
    const bob = 0.07 * Math.abs(Math.sin(TAU * p));
    const r = base(c, HIP_Y - 0.08 + bob, 0.24);
    if (c.side) {
      const leg = (q: number): LegR => {
        if (q < RUN_STANCE) {
          const s = q / RUN_STANCE;
          return { foot: [0.6 * L - 1.5 * L * s, 0], toe: s > 0.7 ? -(s - 0.7) * 1.4 : 0 };
        }
        const s = (q - RUN_STANCE) / (1 - RUN_STANCE);
        return {
          foot: [-0.9 * L + 1.5 * L * ease(s), 0.62 * Math.pow(Math.sin(Math.PI * s), 0.9) + 0.12 * Math.sin(Math.PI * s * 2) * (s < 0.5 ? 1 : 0)],
          toe: -0.6 * Math.sin(Math.PI * s) + 0.25,
        };
      };
      r.legN = leg(p);
      r.legF = leg((p + 0.5) % 1);
    } else {
      const lift = (q: number) => Math.max(0, Math.sin(TAU * q)) * 0.3;
      r.legN = { foot: [-0.16, lift(p)], front: true };
      r.legF = { foot: [0.16, lift(p + 0.5)], front: true };
    }
    const S = S_(r);
    const armAt = (a: number, sign: number): ArmR => {
      // upper arm swing a (rad from straight down, + forward), forearm bent ~95deg
      const el: Pt = add(S, [Math.sin(a) * 0.5, -Math.cos(a) * 0.5]);
      const b = a + 1.65;
      const hand: Pt = add(el, [Math.sin(b) * 0.46, -Math.cos(b) * 0.46]);
      return c.side
        ? { hand, elbow: el, behind: sign > 0 }
        : { hand: add(S, [sign * 0.3, -0.52 + 0.16 * Math.sin(a)]), pref: [sign * 0.6, -1] };
    };
    const sw = Math.cos(TAU * p);
    r.armN = armAt(-0.9 * sw, -1);
    r.armF = armAt(0.9 * sw, 1);
    r.head.tilt = -0.12;
    applyCarry(r, c, c.carry);
    return r;
  },

  holdBox: (c) => {
    const r = base(c);
    r.breath = Math.sin((TAU * c.f) / 96) * 0.012;
    applyCarry(r, c, "box");
    return r;
  },

  holdTwoBoxes: (c) => {
    const r = base(c);
    r.breath = Math.sin((TAU * c.f) / 96) * 0.012;
    applyCarry(r, c, "twoBoxes");
    return r;
  },

  knock: (c) => {
    const r = base(c, HIP_Y, 0.03);
    const S = S_(r);
    const f = c.f;
    // knock arm: raise 0-8, hits at KNOCK_HIT_FRAMES, lower 27-35
    const [h1, h2] = KNOCK_HIT_FRAMES;
    const raise = ease(f / 8) * (1 - ease((f - (h2 + 6)) / 8));
    const d = Math.min(Math.abs(f - h1), Math.abs(f - h2));
    const retract = f < h1 ? 1 : f > h2 ? 1 : Math.min(1, d / 4.5);
    if (c.side) {
      const rest = add(S, [0.1, -0.98]);
      const hit = add(S, [0.72 - 0.16 * retract, 0.0]);
      r.armF = { hand: lerpP(rest, hit, raise), pref: [0, -1] };
      const C = add(S, [0.3, -0.7]);
      r.armN = { hand: add(C, [-0.12, -0.04]) };
      r.props.push({ kind: "box", at: C, rot: 0.04, s: 0.92 });
    } else {
      const rest = add(S, [0.5, -0.92]);
      const hit = add(S, [0.34, 0.08 + 0.1 * retract]);
      r.armF = { hand: lerpP(rest, hit, raise), open: false };
      const C = add(S, [-0.25, -0.7]);
      r.armN = { hand: add(C, [-0.3, 0]) };
      r.props.push({ kind: "box", at: C, rot: 0.05, s: 0.9 });
    }
    r.head.tilt = 0.02;
    return r;
  },

  shakeHead: (c) => {
    const r = base(c);
    const a = Math.sin((TAU * c.f) / 16) * ease(c.f / 4);
    r.head.off = add(r.head.off, [0.05 * a, 0]);
    r.head.turnAdd = 0.38 * a;
    r.head.tilt = 0.04 * a;
    const S = S_(r);
    const wave = Math.sin((TAU * c.f) / 16 + 0.6) * 0.04;
    if (c.side) {
      r.armN = { hand: add(S, [0.34 + wave, -0.32]), pref: [-0.2, -1], open: true };
    } else {
      r.armF = { hand: add(S, [0.3 + wave, -0.4]), pref: [0.4, -1], open: true };
    }
    r.caneArm = c.side ? "f" : "n";
    applyCarry(r, c, c.carry);
    return r;
  },

  doorway: (c) => {
    const r = base(c);
    const S = S_(r);
    const sway = Math.sin((TAU * c.f) / 44) * 0.05;
    const reach = ease(c.f / 10);
    if (c.side) {
      r.armN = {
        hand: lerpP(add(S, [-0.1, -0.95]), add(S, [0.62, -0.42 + sway]), reach),
        pref: [-0.2, -1],
        open: true,
      };
      r.caneArm = "f";
    } else {
      r.armF = {
        hand: lerpP(add(S, [0.5, -0.92]), add(S, [0.82, -0.3 + sway]), reach),
        pref: [0.3, -1],
        open: true,
      };
      r.caneArm = "n";
      if (c.ch === "martha") {
        // touched: the other hand goes to her heart
        const heart = ease((c.f - 4) / 12);
        r.armN = {
          hand: lerpP(add(S, [-0.46, -1.0]), add(S, [0.06, -0.36]), heart),
          elbow: lerpP(add(S, [-0.5, -0.5]), add(S, [-0.36, -0.5]), heart),
          mitt: heart > 0.5 ? { rot: 0.75, s: 0.9 } : null,
        };
      }
    }
    r.head.tilt = 0.06;
    r.breath = Math.sin((TAU * c.f) / 96) * 0.012;
    return r;
  },

  holdEnvelope: (c) => {
    const r = base(c);
    const S = S_(r);
    const f = c.f;
    const giver = c.ch !== "jake";
    if (c.carry === "envelope" && !giver) {
      applyCarry(r, c, "envelope");
      r.head.tilt = 0.1;
      return r;
    }
    const out: Pt = c.side ? add(S, [0.72, -0.38]) : add(S, [0.3, -0.25]);
    const restF: Pt = c.side ? add(S, [0.1, -0.98]) : add(S, [0.5, -0.92]);
    const chest: Pt = c.side ? add(S, [0.36, -0.58]) : add(S, [0.0, -0.58]);
    if (giver) {
      const k = ease((f - HANDOFF_FRAME) / 10);
      const reach = ease(f / 8);
      const hand = lerpP(lerpP(restF, out, reach), restF, k);
      r.armF = { hand, pref: [-0.3, -1], behind: false };
      if (f < HANDOFF_FRAME + 2)
        r.props.push({ kind: "envelope", at: add(hand, [0.12, 0.04]), rot: -0.15 });
      r.head.tilt = 0.05;
    } else {
      const reach = ease(f / 10);
      const k = ease((f - HANDOFF_FRAME) / 10);
      const hand = lerpP(lerpP(restF, add(out, [-0.04, 0]), reach), chest, k);
      r.armF = { hand, pref: [-0.3, -1], behind: false };
      if (f >= HANDOFF_FRAME)
        r.props.push({ kind: "envelope", at: add(hand, [0.12, 0.04]), rot: lerp(-0.15, -0.3, k) });
      r.head.tilt = 0.04 + 0.1 * k;
      r.head.gaze = [0, 0.02 * k];
    }
    r.caneArm = "n";
    return r;
  },

  sitEat: (c) => {
    const r = seatedBase(c, 0.08);
    const S = S_(r);
    const p = cyc(c.f, 48) * 48;
    const H = headOf(r);
    const mouth: Pt = c.side ? add(H, [0.33, -0.44]) : add(H, [-0.1, -0.5]);
    const low: Pt = c.side ? [tableX(c) * 0.9, tableY(c) + 0.18] : add(S, [-0.25, -0.62]);
    const mid: Pt = c.side ? add(S, [0.4, -0.4]) : add(S, [-0.25, -0.42]);
    let hand: Pt;
    if (p < 12) hand = lerpP(low, mouth, ease(p / 12));
    else if (p < 18) hand = mouth;
    else if (p < 30) hand = lerpP(mouth, mid, ease((p - 18) / 12));
    else hand = lerpP(mid, low, ease((p - 30) / 18));
    const bite = p >= 12 && p < 18 ? Math.sin(((p - 12) / 6) * Math.PI) : 0;
    r.head.off = add(r.head.off, [0.05 * bite, -0.02 * bite]);
    r.head.tilt = 0.06 * bite;
    const bitten = c.f >= 14 ? 1 : 0;
    const pizza = c.ch === "jake" || c.ch === "harold" || c.ch === "neighbor" || c.ch === "oldwoman";
    // fork: carries a bite only on the way up (data 1), empty on the way down
    const fork = (rot: number, at: Pt): PropR => ({ kind: "fork", at, rot, data: p < 15 || p >= 40 ? 1 : 0 });
    if (c.side) {
      r.armN = { hand, pref: [-0.4, -1] };
      r.armF = { hand: [tableX(c), tableY(c) + 0.04], behind: true };
      r.props.push(pizza ? { kind: "slice", at: add(hand, [0.02, 0.03]), rot: -2.45, data: bitten } : fork(-2.7, add(hand, [0.02, -0.01])));
    } else {
      r.armN = { hand, pref: [-0.45, -1] };
      r.armF = { hand: add(S, [0.42, -0.78]), pref: [0.45, -1] };
      r.props.push(pizza ? { kind: "slice", at: add(hand, [0.02, 0.04]), rot: -1.25, data: bitten } : fork(-1.0, add(hand, [0.05, 0.06])));
    }
    return r;
  },

  sitTalk: (c) => {
    const r = seatedBase(c, 0.06);
    const S = S_(r);
    const p = cyc(c.f, 64);
    r.head.tilt = 0.04 * Math.sin(TAU * 2 * p);
    if (c.side) {
      r.armN = {
        hand: add(S, [0.42 + 0.12 * Math.sin(TAU * p), -0.42 + 0.14 * Math.sin(TAU * 2 * p + 1)]),
        pref: [-0.3, -1],
        open: true,
      };
      r.armF = {
        hand: [tableX(c) + 0.06 * Math.sin(TAU * p + 2), tableY(c) + 0.05 + 0.08 * Math.max(0, Math.sin(TAU * p + 2))],
        behind: true,
      };
    } else {
      r.armN = {
        hand: add(S, [-0.42 - 0.08 * Math.sin(TAU * p), -0.5 + 0.14 * Math.sin(TAU * 2 * p + 1)]),
        pref: [-0.45, -1],
        open: true,
      };
      r.armF = { hand: add(S, [0.4, -0.8 + 0.06 * Math.sin(TAU * p + 2)]), pref: [0.45, -1] };
    }
    return r;
  },

  sitLaugh: (c) => {
    const ph = cyc(c.f, 10);
    const bounce = Math.abs(Math.sin(Math.PI * ph));
    const r = seatedBase(c, -0.1 + 0.04 * bounce);
    r.hip = [r.hip[0], r.hip[1] + 0.035 * bounce];
    const S = S_(r);
    r.head.tilt = -0.14 + 0.05 * bounce;
    r.head.off = add(r.head.off, [-0.02, 0.02 * bounce]);
    if (c.side) {
      r.armN = { hand: add(S, [0.18, -0.72]), pref: [-0.5, -1] };
      r.armF = { hand: [tableX(c) - 0.04, tableY(c) + 0.06 + 0.12 * bounce], behind: true };
    } else {
      r.armN = { hand: add(S, [-0.1, -0.72]), pref: [-0.45, -1] };
      r.armF = { hand: add(S, [0.5, -0.5 + 0.12 * bounce]), pref: [0.45, -1], open: true };
    }
    return r;
  },

  sitListen: (c) => {
    const r = seatedBase(c, 0.14);
    const nod = Math.sin((TAU * c.f) / 50);
    r.head.tilt = 0.06 + 0.04 * nod;
    const S = S_(r);
    if (c.side) {
      r.armN = { hand: [tableX(c) - 0.02, tableY(c) + 0.04], pref: [-0.3, -1] };
      r.armF = { hand: [tableX(c) + 0.12, tableY(c) + 0.05], behind: true };
    } else {
      r.armN = { hand: add(S, [-0.22, -0.72]), pref: [-1, -0.4] };
      r.armF = { hand: add(S, [0.22, -0.72]), pref: [1, -0.4] };
    }
    r.breath = Math.sin((TAU * c.f) / 96) * 0.01;
    return r;
  },

  sitHoldPhoto: (c) => {
    const r = seatedBase(c, 0.08);
    const S = S_(r);
    const breathe = Math.sin((TAU * c.f) / 90) * 0.015;
    const kind = c.photo === "war" ? "warPhoto" : "frame";
    if (c.side) {
      const C = add(S, [0.55, -0.32 + breathe]);
      r.armN = { hand: add(C, [-0.2, -0.16]), pref: [-0.4, -1] };
      r.armF = { hand: add(C, [0.06, -0.18]), behind: true };
      r.props.push({ kind, at: C, rot: 0.1 });
    } else {
      const C = add(S, [0.02, -0.4 + breathe]);
      r.armN = { hand: add(C, [-0.22, -0.14]), pref: [-0.45, -1] };
      r.armF = { hand: add(C, [0.22, -0.14]), pref: [0.45, -1] };
      r.props.push({ kind, at: C, rot: -0.06 });
    }
    r.head.tilt = 0.08;
    return r;
  },

  sitPickPepperoni: (c) => {
    const r = seatedBase(c, 0.1);
    const S = S_(r);
    const p = cyc(c.f, 50) * 50;
    const loops = Math.floor(c.f / 50);
    const missing = Math.min(3, loops + (p >= 15 ? 1 : 0));
    const slice: Pt = c.side ? [tableX(c) * 0.95, tableY(c) + 0.1] : add(S, [-0.2, -0.66]);
    const pep: Pt = add(slice, c.side ? [0.12, 0.05] : [0.1, 0.05]);
    const rest: Pt = c.side ? [tableX(c) + 0.08, tableY(c) + 0.05] : add(S, [0.4, -0.78]);
    const hide: Pt = c.side ? [0.28, tableY(c) - 0.14] : add(S, [0.42, -0.95]);
    let hand: Pt;
    if (p < 12) hand = lerpP(rest, pep, ease(p / 12));
    else if (p < 18) hand = add(pep, [0, 0.02 * Math.sin(((p - 12) / 6) * Math.PI)]);
    else if (p < 32) hand = lerpP(pep, hide, ease((p - 18) / 14));
    else if (p < 38) hand = hide;
    else hand = lerpP(hide, rest, ease((p - 38) / 12));
    if (c.side) {
      r.armN = { hand: add(slice, [-0.14, -0.02]), pref: [-0.4, -1] };
      r.armF = { hand, pref: [-0.2, -1], behind: false };
      r.props.push({ kind: "slice", at: slice, rot: 0.15, data: 10 + missing, layer: "back" });
    } else {
      r.armN = { hand: add(slice, [-0.14, 0]), pref: [-0.45, -1] };
      r.armF = { hand, pref: [0.45, -1] };
      r.props.push({ kind: "slice", at: slice, rot: 0.3, data: 10 + missing, layer: "back" });
    }
    if (p >= 15 && p < 34) r.props.push({ kind: "pepperoni", at: add(hand, [0.02, 0.04]), layer: "front" });
    r.head.tilt = -0.04;
    r.head.gaze = null;
    return r;
  },

  standWindow: (c) => {
    const r = base(c, HIP_Y - 0.02, 0.04);
    r.back = true;
    r.turn = c.side ? 0.3 : 0;
    r.breath = Math.sin((TAU * c.f) / 110) * 0.014;
    r.legN = { foot: [-0.14, 0] };
    r.legF = { foot: [0.14, 0] };
    // one hand resting on the small of the back, the other on the cane
    r.armN = { hand: [0.05, 1.5], pref: [-1, -0.3] };
    r.caneArm = "f";
    r.head.tilt = 0.08;
    r.head.off = add(r.head.off, [0, -0.03]);
    return r;
  },

  standPhone: (c) => {
    const r = base(c);
    const H = headOf(r);
    r.head.tilt = c.side ? -0.06 : -0.08;
    if (c.side) {
      const hand = add(H, [-0.36, -0.14]);
      r.armN = { hand, pref: [-0.4, -1] };
      r.props.push({ kind: "receiver", at: add(H, [-0.34, -0.12]), rot: 0.42, layer: "mid" });
      r.caneArm = "f";
    } else {
      const hand = add(H, [-0.44, -0.16]);
      r.armN = { hand, pref: [-1, -1] };
      r.props.push({ kind: "receiver", at: add(H, [-0.42, -0.12]), rot: 0.38, layer: "mid" });
      r.caneArm = "f";
    }
    r.breath = Math.sin((TAU * c.f) / 96) * 0.012;
    return r;
  },

  sitSteps: (c) => {
    const r = seatedBase(c, 0.2);
    const S = S_(r);
    if (c.side) {
      r.armN = { hand: add(r.legN.knee as Pt, [0.08, 0.02]), pref: [-0.2, -1] };
      r.armF = { hand: add(r.legF.knee as Pt, [0.12, 0.0]), behind: true };
    } else {
      r.legN = { knee: [-0.22, c.seatY - 0.06], foot: [-0.25, 0], front: true };
      r.legF = { knee: [0.22, c.seatY - 0.06], foot: [0.25, 0], front: true };
      r.armN = { hand: [-0.04, c.seatY + 0.1], pref: [-1, -0.2] };
      r.armF = { hand: [0.04, c.seatY + 0.1], pref: [1, -0.2] };
    }
    void S;
    r.head.tilt = 0.08;
    r.head.gaze = [0, 0.015];
    r.breath = Math.sin((TAU * c.f) / 100) * 0.012;
    return r;
  },

  sitStepsRead: (c) => {
    const r = seatedBase(c, 0.14);
    const S = S_(r);
    const br = Math.sin((TAU * c.f) / 90) * 0.012;
    if (c.side) {
      const C = add(S, [0.52, -0.42 + br]);
      r.armN = { hand: add(C, [-0.18, -0.2]), pref: [-0.3, -1] };
      r.armF = { hand: add(C, [0.08, -0.22]), behind: true };
      r.props.push({ kind: "letterOpen", at: C, rot: 0.25 });
    } else {
      r.legN = { knee: [-0.22, c.seatY - 0.06], foot: [-0.25, 0], front: true };
      r.legF = { knee: [0.22, c.seatY - 0.06], foot: [0.25, 0], front: true };
      const C = add(S, [0, -0.52 + br]);
      r.armN = { hand: add(C, [-0.24, -0.12]), pref: [-0.45, -1] };
      r.armF = { hand: add(C, [0.24, -0.12]), pref: [0.45, -1] };
      r.props.push({ kind: "letterOpen", at: C, rot: 0 });
    }
    r.head.tilt = 0.14;
    r.head.gaze = [0, 0.03];
    return r;
  },

  sitStepsCry: (c) => {
    // sob: quick lift every 22 frames, then settle
    const sp = cyc(c.f, 22);
    const sob = sp < 0.25 ? Math.sin((sp / 0.25) * Math.PI * 0.5) : Math.exp(-(sp - 0.25) * 6);
    const r = seatedBase(c, 0.2 - 0.05 * sob);
    r.hip = [r.hip[0], r.hip[1] + 0.012 * sob];
    const S = S_(r);
    if (c.side) {
      const C = add(S, [0.32, -0.5 + 0.03 * sob]);
      r.armN = { hand: add(C, [-0.12, -0.12]), pref: [-0.3, -1] };
      r.armF = { hand: add(C, [0.08, -0.1]), behind: true };
      r.props.push({ kind: "letterOpen", at: C, rot: 0.5, s: 0.95 });
    } else {
      r.legN = { knee: [-0.22, c.seatY - 0.06], foot: [-0.25, 0], front: true };
      r.legF = { knee: [0.22, c.seatY - 0.06], foot: [0.25, 0], front: true };
      const C = add(S, [0.04, -0.6 + 0.03 * sob]);
      r.armN = { hand: add(C, [-0.2, 0.0]), pref: [-0.45, -1] };
      r.armF = { hand: add(C, [0.22, 0.04]), pref: [0.45, -1] };
      r.props.push({ kind: "letterOpen", at: C, rot: -0.12, s: 0.95 });
    }
    r.head.tilt = 0.04 + 0.04 * sob;
    r.head.off = add(r.head.off, [0, -0.02 * sob]);
    return r;
  },
  // ------------------------------------------------------------ The Wrong Number
  sitPhone: (c) => {
    const r = seatedBase(c, 0.1);
    const S = S_(r);
    const ph = cyc(c.f, 56);
    const typing = ph < 0.75 ? 1 : 0; // types 42 f, pauses (reads) 14 f
    const tapN = typing * Math.max(0, Math.sin((TAU * c.f) / 7));
    const tapF = typing * Math.max(0, Math.sin((TAU * c.f) / 7 + Math.PI));
    if (c.side) {
      const C: Pt = [0.66, tableY(c) + 0.2];
      r.armN = { hand: add(C, [-0.08, -0.14 + 0.025 * tapN]), pref: [-0.4, -1] };
      r.armF = { hand: add(C, [0.05, -0.1 + 0.025 * tapF]), behind: true };
      r.props.push({ kind: "phone", at: C, rot: 0.62, data: 1, sq: 0.55 });
      r.head.tilt = 0.16;
      r.head.gaze = [0.02, 0.05];
    } else {
      const C: Pt = [0, Math.max(tableY(c) + 0.1, S[1] - 0.72)];
      r.armN = { hand: add(C, [-0.14, -0.06 + 0.025 * tapN]), pref: [-1, -0.5] };
      r.armF = { hand: add(C, [0.14, -0.06 + 0.025 * tapF]), pref: [1, -0.5] };
      r.props.push({ kind: "phone", at: C, rot: -0.04, data: 1, sqy: 0.74 });
      r.head.off = add(r.head.off, [0, -0.04]);
      r.head.tilt = 0.04;
      r.head.gaze = [0, 0.05];
    }
    r.face = { glow: 1 };
    r.breath = Math.sin((TAU * c.f) / 96) * 0.01;
    return r;
  },

  sitPhoneShake: (c) => {
    // trembling phone held up; raise to the ear SHAKE_RAISE[0]..[1], then hold
    const [r0, r1] = SHAKE_RAISE;
    const k = ease((c.f - r0) / (r1 - r0));
    const r = seatedBase(c, 0.04 - 0.04 * (1 - k));
    const S = S_(r);
    const Hc = headOf(r, c.hk);
    const jit = tremble(c.f, 0.024 * (1 - k) + 0.008 * k);
    const jitF = tremble(c.f + 17, 0.02 * (1 - k) + 0.008 * k, 2.3);
    const ear = phoneAtEar(c, Hc, jit);
    const atEar = c.f >= r0 + (r1 - r0) / 2;
    if (c.side) {
      const up: Pt = add(add(Hc, [0.46, -0.6]), jit);
      const P = lerpP(up, ear.prop.at, k);
      r.armN = { hand: lerpP(add(up, [-0.06, -0.16]), ear.hand, k), pref: [-0.4, -1] };
      r.armF = {
        hand: lerpP(add(add(up, [0.05, -0.14]), jitF), [tableX(c), tableY(c) + 0.04], k),
        behind: true,
      };
      r.props.push(
        atEar ? { ...ear.prop, at: P } : { kind: "phone", at: P, rot: lerp(0.4, -0.35, k), data: 1, sq: lerp(0.62, 0.55, k) },
      );
      r.head.tilt = lerp(0.02, -0.04, k);
      r.head.gaze = [0.01 * (1 - k), 0.035 * (1 - k)];
    } else {
      const up: Pt = add([0, S[1] - 0.3], jit);
      const P = lerpP(up, ear.prop.at, k);
      r.armN = { hand: lerpP(add(up, [-0.14, -0.1]), ear.hand, k), pref: [-1, -0.6] };
      r.armF = {
        hand: lerpP(add(add(up, [0.14, -0.1]), jitF), add(add(S, [0.08, -0.4]), jitF), k),
        pref: [1, -0.5],
        mitt: k > 0.6 ? { rot: 0.7, s: 0.85 } : null,
      };
      r.props.push(
        atEar ? { ...ear.prop, at: P } : { kind: "phone", at: P, rot: lerp(-0.04, -0.22, k), data: 1, sq: lerp(1, 0.62, k) },
      );
      r.head.tilt = lerp(0, -0.07, k);
      r.head.gaze = [0.03 * k, 0.04 * (1 - k)];
    }
    r.face = { glow: atEar ? 0 : 1 };
    r.breath = Math.sin((TAU * c.f) / 40) * 0.014;
    return r;
  },

  sitPhoneEar: (c) => {
    const r = seatedBase(c, 0.06);
    const S = S_(r);
    const nod = Math.sin((TAU * c.f) / 60);
    r.head.tilt = (c.side ? -0.03 : -0.07) + 0.02 * nod;
    const Hc = headOf(r, c.hk);
    const ear = phoneAtEar(c, Hc);
    const bed = c.ch === "leo" || c.ch === "leokid";
    if (c.side) {
      r.armN = { hand: ear.hand, pref: [-0.4, -1] };
      r.armF = bed ? { hand: add(r.legF.knee as Pt, [0.04, 0.06]), behind: true } : { hand: [tableX(c), tableY(c) + 0.04], behind: true };
    } else {
      r.armN = { hand: ear.hand, pref: [-1, -0.6] };
      r.armF = bed ? { hand: [0.24, c.seatY + 0.05], pref: [1, -0.3] } : { hand: add(S, [0.34, -0.8]), pref: [1, -0.4] };
    }
    r.props.push(ear.prop);
    r.head.gaze = [0.025, 0.01];
    r.breath = Math.sin((TAU * c.f) / 90) * 0.012;
    return r;
  },

  sitHandMouth: (c) => {
    // phone at ear, other hand over the mouth, quiet sob every 30 f, tears fall
    const sp = cyc(c.f, 30);
    const sob = sp < 0.2 ? Math.sin((sp / 0.2) * Math.PI * 0.5) : Math.exp(-(sp - 0.2) * 5);
    const r = seatedBase(c, 0.08 + 0.03 * sob);
    r.hip = [r.hip[0], r.hip[1] + 0.012 * sob];
    const S = S_(r);
    r.head.tilt = c.side ? 0.05 : -0.05;
    r.head.off = add(r.head.off, [0, -0.015 * sob]);
    const Hc = headOf(r, c.hk);
    const ear = phoneAtEar(c, Hc);
    const k = c.hk;
    if (c.side) {
      const mouth = add(Hc, [0.2 * k, -0.27 * k]);
      r.armN = { hand: ear.hand, pref: [-0.4, -1] };
      r.armF = { hand: mouth, elbow: add(S, [0.3, -0.46]), mitt: { rot: -0.25 } };
    } else {
      const mouth = add(Hc, [0.03 * k, -0.33 * k]);
      r.armN = { hand: ear.hand, pref: [-1, -0.6] };
      r.armF = { hand: mouth, elbow: add(S, [0.12, -0.5]), mitt: { rot: -0.15 } };
    }
    r.props.push(ear.prop);
    r.face = { tears: true };
    r.head.gaze = [0.0, 0.02];
    return r;
  },

  standPhoneChest: (c) => {
    const r = base(c, HIP_Y - 0.02, 0.07);
    r.back = true;
    r.turn = c.side ? 0.3 : 0;
    r.breath = Math.sin((TAU * c.f) / 100) * 0.024;
    r.legN = { foot: [-0.14, 0] };
    r.legF = { foot: [0.14, 0] };
    const S = S_(r);
    // hands clasp the phone against the chest (hidden by the body), elbows out
    const lift = r.breath;
    r.armN = { hand: [-0.04, S[1] - 0.36], elbow: [-0.54, S[1] - 0.5 + lift], behind: true };
    r.armF = { hand: [0.04, S[1] - 0.36], elbow: [0.54, S[1] - 0.5 + lift], behind: true };
    r.head.tilt = 0.05;
    r.head.off = add(r.head.off, [0, -0.12]);
    return r;
  },

  standFlowers: (c) => {
    const sway = Math.sin((TAU * c.f) / 60);
    const r = base(c, HIP_Y, 0.03);
    r.hip = [0.02 * sway, HIP_Y];
    r.breath = Math.sin((TAU * c.f) / 96) * 0.012;
    const S = S_(r);
    if (c.side) {
      const C = add(S, [0.42, -0.62]);
      r.armN = { hand: add(C, [-0.04, -0.2]), pref: [-0.4, -1] };
      r.armF = { hand: add(C, [0.05, -0.18]), behind: true };
      r.props.push({ kind: "flowers", at: C, rot: 0.18 });
      r.head.tilt = 0.06 + 0.02 * sway;
    } else {
      const C = add(S, [0, -0.66]);
      r.armN = { hand: add(C, [-0.05, -0.2]), pref: [-1, -0.5] };
      r.armF = { hand: add(C, [0.05, -0.22]), pref: [1, -0.5] };
      r.props.push({ kind: "flowers", at: C, rot: -0.04 + 0.03 * sway });
      r.legF = { foot: [0.2, 0.025 * Math.max(0, sway)], front: true };
      r.head.tilt = 0.08 + 0.03 * sway;
    }
    r.head.gaze = [0.0, 0.02];
    return r;
  },

  sitBedPhone: (c) => {
    const rub = Math.sin((TAU * c.f) / 40);
    const r = seatedBase(c, 0.5);
    r.head.off = add(r.head.off, [0, -0.08]);
    r.head.tilt = c.side ? 0.12 : -0.06;
    r.head.gaze = [0.02, 0.035];
    const Hc = headOf(r, c.hk);
    const ear = phoneAtEar(c, Hc);
    if (c.side) {
      r.legN = { knee: [0.6, c.seatY + 0.02], foot: [0.62, 0] };
      r.legF = { knee: [0.66, c.seatY + 0.04], foot: [0.7, 0] };
      r.armN = { hand: ear.hand, elbow: [0.56, c.seatY + 0.14] };
      r.armF = { hand: add(Hc, [-0.4, -0.42 + 0.06 * rub]), elbow: add(Hc, [0.56, -0.18 + 0.05 * rub]), behind: true };
    } else {
      r.legN = { knee: [-0.24, c.seatY - 0.04], foot: [-0.3, 0], front: true };
      r.legF = { knee: [0.24, c.seatY - 0.04], foot: [0.3, 0], front: true };
      r.armN = { hand: ear.hand, elbow: [-0.3, c.seatY + 0.2] };
      r.armF = { hand: [0.3, Hc[1] - 0.36 + 0.06 * rub], elbow: [0.72, Hc[1] - 0.12 + 0.05 * rub], behind: true };
    }
    r.props.push(ear.prop);
    r.breath = Math.sin((TAU * c.f) / 70) * 0.012;
    return r;
  },

  sitBedPhoneCry: (c) => {
    const sp = cyc(c.f, 26);
    const sob = sp < 0.22 ? Math.sin((sp / 0.22) * Math.PI * 0.5) : Math.exp(-(sp - 0.22) * 5);
    const r = seatedBase(c, 0.62 + 0.04 * sob);
    r.hip = [r.hip[0], r.hip[1] + 0.01 * sob];
    r.head.off = add(r.head.off, [0, -0.16 - 0.02 * sob]);
    r.head.tilt = c.side ? 0.2 : 0.05;
    const S = S_(r);
    const Hc = headOf(r, c.hk);
    const ear = phoneAtEar(c, Hc);
    const k = c.hk;
    if (c.side) {
      r.legN = { knee: [0.6, c.seatY + 0.02], foot: [0.62, 0] };
      r.legF = { knee: [0.66, c.seatY + 0.04], foot: [0.7, 0] };
      r.armN = { hand: ear.hand, elbow: [0.54, c.seatY + 0.14] };
      r.armF = { hand: add(Hc, [0.3 * k, 0.2 * k]), elbow: [0.7, c.seatY + 0.16], mitt: { rot: -2.2 } };
    } else {
      r.legN = { knee: [-0.24, c.seatY - 0.04], foot: [-0.3, 0], front: true };
      r.legF = { knee: [0.24, c.seatY - 0.04], foot: [0.3, 0], front: true };
      r.armN = { hand: ear.hand, elbow: [-0.3, c.seatY + 0.2] };
      r.armF = { hand: add(Hc, [0.22 * k, 0.24 * k]), elbow: [0.36, c.seatY + 0.24], mitt: { rot: -1.25 } };
    }
    void S;
    r.props.push(ear.prop);
    r.face = { eyes: "shut", tears: true };
    return r;
  },

  sitAloneTable: (c) => {
    // chin on folded arms on the table; only breathing + blinks move
    const k = c.hk;
    const r = seatedBase(c, c.side ? 0.7 : 0.35);
    r.breath = Math.sin((TAU * c.f) / 90) * 0.012;
    const ty = tableY(c);
    const neck = neckOf(r);
    if (c.side) {
      const tx = tableX(c);
      r.armN = { hand: [tx + 0.34, ty + 0.08], elbow: [tx - 0.12, ty + 0.06] };
      r.armF = { hand: [tx + 0.38, ty + 0.1], elbow: [tx - 0.06, ty + 0.08], behind: true };
      const target: Pt = [tx - 0.02, ty + 0.1 + 0.5 * k * 0.93];
      r.head.off = [target[0] - neck[0], target[1] - neck[1] - 0.44 * k];
      r.head.tilt = 0.1;
    } else {
      const ay = ty + 0.07;
      r.armN = { hand: [0.22, ay], elbow: [-0.46, ay - 0.02] };
      r.armF = { hand: [-0.22, ay + 0.03], elbow: [0.46, ay + 0.01] };
      const target: Pt = [0, ay + 0.5 * k * 0.93 + 0.05];
      r.head.off = [target[0] - neck[0], target[1] - neck[1] - 0.44 * k];
      r.head.tilt = 0.06;
    }
    r.head.gaze = [0.01, 0.03];
    return r;
  },

  blowCandles: (c) => {
    const f = c.f;
    const [b0, b1] = BLOW_FRAMES;
    const wind = ease(f / b0);
    const lunge = ease((f - b0) / 4);
    const settle = ease((f - b1) / 10);
    const bounce = f >= b1 ? Math.abs(Math.sin(Math.PI * cyc(f - b1, 10))) * settle : 0;
    let lean: number;
    if (f < b0) lean = 0.06 - 0.12 * wind;
    else if (f < b1) lean = -0.06 + 0.42 * lunge;
    else lean = lerp(0.36, -0.1 + 0.04 * bounce, settle);
    const r = seatedBase(c, lean);
    r.hip = [r.hip[0], r.hip[1] + 0.035 * bounce];
    r.breath = f < b0 ? 0.045 * wind : f < b1 ? 0.045 * (1 - lunge) : 0;
    const S = S_(r);
    const blowing = f >= b0 && f < b1;
    if (!c.side) r.head.off = add(r.head.off, [0, blowing ? -0.1 * lunge : -0.1 * (1 - settle)]);
    r.head.tilt = f >= b1 ? lerp(0.1, -0.12 + 0.05 * bounce, settle) : c.side ? 0.1 * lunge : 0;
    if (c.side) {
      r.armN = { hand: [tableX(c) - 0.02 + 0.08 * (blowing ? lunge : 1 - settle), tableY(c) + 0.04], pref: [-0.3, -1] };
      r.armF = { hand: [tableX(c) + 0.12, tableY(c) + 0.04 + 0.12 * bounce], behind: true };
    } else {
      r.armN = { hand: add(S, [-0.4, -0.78]), pref: [-1, -0.4] };
      r.armF = { hand: add(S, [0.4 + 0.08 * settle, -0.78 + 0.3 * settle + 0.1 * bounce]), pref: [1, -0.5], open: settle > 0.5 };
    }
    if (f < b0) r.face = { mouth: "o", puff: 0.35 * wind, eyes: "dot" };
    else if (blowing) r.face = { mouth: "puff", puff: 1, eyes: "happy", blow: (f - b0) / (b1 - b0) };
    else r.face = { mouth: "laugh", eyes: "happy", brows: [-0.06, -0.03, 0.04] };
    r.head.gaze = f < b1 ? [0.02, 0.04] : null;
    return r;
  },

  sitTender: (c) => {
    const r = seatedBase(c, 0.06);
    const S = S_(r);
    r.breath = Math.sin((TAU * c.f) / 100) * 0.014;
    const sway = Math.sin((TAU * c.f) / 100);
    if (c.side) {
      r.armN = { hand: add(S, [0.2, -0.34]), elbow: add(S, [0.06, -0.52]), mitt: { rot: 0.25, s: 0.9 } };
      r.armF = { hand: [tableX(c), tableY(c) + 0.04], behind: true };
      r.head.tilt = 0.06 + 0.02 * sway;
    } else {
      r.armN = { hand: add(S, [0.12, -0.34]), elbow: add(S, [-0.32, -0.52]), mitt: { rot: 0.8, s: 0.9 } };
      r.armF = { hand: add(S, [0.34, -0.8]), pref: [1, -0.4] };
      r.head.tilt = 0.1 + 0.02 * sway;
    }
    return r;
  },
};

export const poseRig = (pose: Pose, c: PoseCtx): Rig => P[pose](c);

// Which poses animate over `frame`, with their cycle lengths (0 = one-shot)
export const POSE_CYCLES: Partial<Record<Pose, number>> = {
  walk: WALK_CYCLE,
  run: RUN_CYCLE,
  knock: 0,
  shakeHead: 16,
  doorway: 44,
  sitEat: 48,
  sitTalk: 64,
  sitLaugh: 10,
  sitListen: 50,
  sitPickPepperoni: 50,
  sitStepsCry: 22,
  holdEnvelope: 0,
  sitPhone: 56,
  sitPhoneShake: 0,
  sitPhoneEar: 60,
  sitHandMouth: 30,
  standPhoneChest: 100,
  standFlowers: 60,
  sitBedPhone: 40,
  sitBedPhoneCry: 26,
  sitAloneTable: 90,
  blowCandles: 0,
  sitTender: 100,
};
