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
  thumb?: boolean; // fist with the thumb up
  spread?: { rot: number; s?: number } | null; // open hand, fingers spread (rot: finger direction, clockwise from up)
  point?: number | null; // fist with the index finger out (direction, clockwise from up)
  pocket?: boolean; // hand hidden in a pocket (no hand drawn)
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
  | "fork"
  // ---- "The Invisible Robber"
  | "lemon" // data 1 = with a leaf
  | "lemonHalf" // data 0 = dome / rind side (cut edge at local +y), 1 = cut face toward the viewer
  | "polaroidCam" // data 0 = front (lens toward viewer), 1 = profile (lens toward local +x); flash, eject
  | "polaroidPhoto" // data = develop 0..1 (1 = the ceiling lamp)
  | "moneyBag"
  | "newspaper" // data 0 = folded, 1 = open spread
  | "chalk"
  | "coffee"
  | "remote" // flash = IR click
  | "cash"
  | "drops" // falling juice drops: data = frame in the squeeze cycle, len = fall (HH)
  | "sparkle" // twinkles around a point: data = frame
  // ---- "The Fake Psychics"
  | "spoon" // at = handle end (hold point), bowl toward local -y; data = bend 0..1
  | "check" // novelty check: data 0 = whole (centre), 1 = left half (at = left edge, mid-height), 2 = right half (at = right edge)
  | "clipboard" // data 0 = paper side, 1 = board back
  | "typed" // typed letter sheet
  | "paperBall" // crumpled letter
  | "photos" // two small photos of the boys, fanned
  | "card" // playing card (ace), s = pop scale
  | "pressCamera" // 35 mm camera + flash gun: data 0 front (lens to viewer), 1 profile (lens toward +x); flash 0..1
  | "notepad" // spiral pad: data = frame (scribbles grow); sqy < 1 tilts
  | "pencil"
  | "microphone"; // handheld mic, head toward local -y
export type PropR = {
  kind: PropKind;
  at: Pt;
  rot?: number; // radians, clockwise on screen (unmirrored)
  s?: number;
  layer?: "back" | "body" | "mid" | "front"; // body = over the torso, under the arms
  data?: number;
  sq?: number; // horizontal squash in prop space (3/4 views), default 1
  sqy?: number; // vertical squash (tilted toward the viewer), default 1
  len?: number; // length in HH (drops: fall distance)
  flash?: number; // 0..1 camera flash / remote click
  eject?: number; // 0..1 Polaroid photo out of the slot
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
  jaw?: number; // 0..1+ jaw drop (stretches the chin and the "drop" mouth)
  lift?: number; // face features shifted up (H units): looking up in front view
  eyes2?: EyeT | null; // screen-right eye only (wink)
  brows2?: Brow | null; // screen-right brow only
  vein?: boolean; // strain "vein" mark on the forehead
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
  flexSeat: boolean; // a seatHeight was given: flex poses (outraged, jawDrop) sit
  mir: number; // 1, or -1 when the canvas is mirrored (facing -1 or mirror)
  bend: number; // spoon bend 0..1 (Character `bend`)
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
// ---- "The Invisible Robber"
export const STRUT_CYCLE = 20;
export const STRUT_HALF_STRIDE_M = 0.24;
export const STRUT_SPEED = (2 * STRUT_HALF_STRIDE_M) / (STRUT_CYCLE / 2 / 30); // 1.44 m/s
export const SKIP_CYCLE = 18;
export const SKIP_HALF_STRIDE_M = 0.3;
export const SKIP_SPEED = (2 * SKIP_HALF_STRIDE_M) / (SKIP_CYCLE / 2 / 30); // 2.0 m/s
export const SQUEEZE_CYCLE = 24; // squeeze 0-6, drops land ~7-16, release 12-22
export const RUB_CYCLE = 20;
export const SELFIE_FLASH = 50; // flash frames 50-54 (s10 starts at 560 -> EVENTS.flash 610)
export const SELFIE_EJECT = 56; // photo slides out 56-66 (EVENTS.photoEject 616)
export const JAW_DROP_END = 8; // jaw fully open (one-shot 0-8, then holds)
export const REMOTE_CLICK = 10; // remote LED + IR arcs 10-14
// ---- "The Fake Psychics"
export const COOL_CYCLE = 32;
export const COOL_HALF_STRIDE_M = 0.26;
export const COOL_SPEED = (2 * COOL_HALF_STRIDE_M) / (COOL_CYCLE / 2 / 30); // 0.975 m/s
export const STEP_OUT_END = 15; // stepOut: standing by 15, small wave 18-44
export const WINK_FRAMES: [number, number] = [2, 10]; // eye closed 2..9
export const LEAN_MIC_END = 20;
export const STUNNED_END = 8;
export const TOSS_RELEASE = 9; // tossLetter: crumple 4-9, released at 9, ball off the card by ~19
export const DOME_END = 25;
export const CARD_APPEAR = 10; // cardFlick: card pops in 10-14 (+ sparkle to 24)
export const TYPE_CYCLE = 8;
export const ASK_END = 12;
export const FLASH_AT = 12; // flashPhoto: flash 12-16
export const BOW_FRAMES: [number, number, number] = [10, 24, 34]; // down by 10, hold, up by 34
export const SPOON_RUB_CYCLE = 12;
export const SPOON_HANDLE_M = 0.14; // spoon: handle end -> neck
export const SPOON_LEN_M = 0.21;
// Giant check (metres): 1.6 x 0.7, centre CHECK_Y above the ground. checkLeft / checkRight
// holders stand CHECK_PAIR_SPACING apart (same z, facing 0) and their halves meet in the middle.
export const CHECK_W = 1.6;
export const CHECK_H = 0.7;
export const CHECK_Y = 0.74;
export const CHECK_GRIP_M = 0.26; // the held end sits this far to the holder's outer side
export const CHECK_PAIR_SPACING = CHECK_W - 2 * CHECK_GRIP_M; // 1.08 m
export const PODIUM_H = 1.05; // podiumAsk default hand height (tableHeight overrides)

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
// overshooting ease (snappy cartoon accents)
const easeBack = (x: number) => {
  const t = clamp01(x) - 1;
  return 1 + 2.70158 * t * t * t + 1.70158 * t * t;
};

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

// Spoon bend for a pose: bentSpoon carry = 1, else the Character `bend`
const spoonBend = (c: PoseCtx, dflt = 0) =>
  c.carry === "bentSpoon" ? 1 : c.carry === "spoon" ? c.bend : Math.max(dflt, c.bend);

// Giant check held toward the camera. checkLeft / checkRight: both hands on one end
// (the half is drawn in screen space so two holders line up); else the whole 1.2 m check.
const holdCheck = (r: Rig, c: PoseCtx, carry: Carry, lift: number) => {
  const H = (mm: number) => mm / c.m;
  const bob = 0.008 * Math.sin((TAU * c.f) / 50);
  if (carry === "checkLeft" || carry === "checkRight") {
    const half = carry === "checkLeft" ? 1 : 2;
    const dir = (half === 1 ? 1 : -1) * c.mir; // local x direction the check extends
    const cy = H(CHECK_Y + lift + bob);
    const edge = -dir * H(CHECK_GRIP_M);
    const outer: ArmR = { hand: [edge + dir * H(0.04), cy + H(0.12)], pref: [-dir, -0.5] };
    const inner: ArmR = { hand: [edge + dir * H(0.3), cy + H(CHECK_H / 2 - 0.02)], pref: [dir, -0.6] };
    if (c.side) {
      r.armN = { ...outer, pref: [-0.4, -1] };
      r.armF = { ...inner, behind: false };
    } else if (dir > 0) {
      r.armN = outer;
      r.armF = inner;
    } else {
      r.armF = outer;
      r.armN = inner;
    }
    r.props.push({ kind: "check", at: [edge, cy], data: half, layer: "mid" });
  } else {
    const cy = H(0.84 + lift + bob);
    const w = H(0.6);
    r.armN = { hand: [-w + H(0.04), cy + H(0.08)], pref: [-1, -0.5] };
    r.armF = { hand: [w - H(0.04), cy + H(0.08)], pref: [1, -0.5] };
    r.props.push({ kind: "check", at: [0, cy], data: 0, s: 0.75, layer: "mid" });
  }
  r.caneArm = null;
};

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
      kind: carry === "envelope" ? "envelope" : "typed",
      at: C,
      rot: c.side ? -0.25 : -0.15,
      s: carry === "letter" ? 0.85 : 1,
    });
  } else if (carry === "giantCheck" || carry === "checkLeft" || carry === "checkRight") {
    holdCheck(r, c, carry, 0);
  } else if (carry === "clipboard" || carry === "notepad") {
    const C: Pt = c.side ? add(S, [0.34, -0.6]) : add(S, [-0.3, -0.64]);
    r.armN = { hand: add(C, c.side ? [-0.02, -0.1] : [-0.1, -0.14]), pref: c.side ? [-0.4, -1] : [-1, -0.5] };
    r.props.push({ kind: carry, at: C, rot: c.side ? 0.1 : -0.2, data: 0, sq: c.side ? 0.6 : 1, layer: "mid" });
  } else if (carry === "pressCamera") {
    const C: Pt = c.side ? add(S, [0.42, -0.58]) : [0, S[1] - 0.62];
    if (c.side) {
      r.armN = { hand: add(C, [-0.06, -0.12]), pref: [-0.4, -1] };
      r.armF = { hand: add(C, [0.1, -0.1]), behind: true };
    } else {
      r.armN = { hand: add(C, [-0.24, -0.04]), pref: [-1, -0.5] };
      r.armF = { hand: add(C, [0.24, -0.04]), pref: [1, -0.5] };
    }
    r.props.push({ kind: "pressCamera", at: C, data: c.side ? 1 : 0, layer: "mid" });
  } else if (carry === "photos") {
    const C: Pt = c.side ? add(S, [0.42, -0.5]) : add(S, [-0.36, -0.6]);
    r.armN = { hand: C, pref: c.side ? [-0.4, -1] : [-1, -0.5] };
    r.props.push({ kind: "photos", at: add(C, [0.03, 0.16]), rot: c.side ? 0.1 : -0.1, sq: c.side ? 0.7 : 1 });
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
  } else if (carry === "lemonHalves") {
    if (c.side) {
      const A = add(S, [0.36, -0.62]);
      const B = add(S, [0.52, -0.58]);
      r.armN = { hand: A, pref: [-0.4, -1] };
      r.armF = { hand: B, behind: true };
      r.props.push({ kind: "lemonHalf", at: add(B, [0.02, 0.08]), rot: 0.1, data: 1, sq: 0.7, layer: "back" });
      r.props.push({ kind: "lemonHalf", at: add(A, [0.02, 0.08]), rot: 0.1, data: 1, sq: 0.7 });
    } else {
      const A = add(S, [-0.44, -0.74]);
      const B = add(S, [0.44, -0.74]);
      r.armN = { hand: A, pref: [-1, -0.5] };
      r.armF = { hand: B, pref: [1, -0.5] };
      r.props.push({ kind: "lemonHalf", at: add(A, [0, 0.09]), rot: -0.1, data: 1 });
      r.props.push({ kind: "lemonHalf", at: add(B, [0, 0.09]), rot: 0.1, data: 1 });
    }
  } else if (carry === "moneyBag") {
    // slung over the shoulder: fist at the shoulder, sack hanging behind the back
    const bob = 0.03 * Math.sin((TAU * c.f) / 24);
    if (c.side) {
      r.armN = { hand: add(S, [0.12, 0.1]), elbow: add(S, [0.36, -0.32]) };
      r.props.push({ kind: "moneyBag", at: add(S, [-0.36, -0.2 + bob]), rot: 0.55, layer: "back" });
    } else {
      r.armF = { hand: add(S, [0.3, 0.12]), elbow: add(S, [0.62, -0.3]) };
      r.props.push({ kind: "moneyBag", at: add(S, [0.58, -0.18 + bob]), rot: -0.25, layer: "back" });
    }
  } else if (carry) {
    // single small prop in the near hand
    const C: Pt = c.side ? add(S, [0.34, -0.62]) : add(S, [-0.36, -0.74]);
    r.armN = { hand: C, pref: c.side ? [-0.4, -1] : [-1, -0.5] };
    if (carry === "lemon") r.props.push({ kind: "lemon", at: add(C, [0.02, 0.1]), rot: -0.35 });
    else if (carry === "polaroidCam")
      r.props.push({ kind: "polaroidCam", at: add(C, [0.04, 0.14]), rot: 0, data: c.side ? 1 : 0, s: 0.9 });
    else if (carry === "polaroidPhoto") r.props.push({ kind: "polaroidPhoto", at: add(C, [0.04, 0.17]), rot: -0.12, data: 1 });
    else if (carry === "newspaper") r.props.push({ kind: "newspaper", at: add(C, [0.05, 0.12]), rot: c.side ? 0.25 : -0.2, data: 0 });
    else if (carry === "chalk") r.props.push({ kind: "chalk", at: add(C, [0.06, 0.04]), rot: -0.8 });
    else if (carry === "coffee") r.props.push({ kind: "coffee", at: add(C, [0.0, 0.1]) });
    else if (carry === "remote") r.props.push({ kind: "remote", at: add(C, [0.07, 0.02]), rot: -0.35 });
    else if (carry === "spoon" || carry === "bentSpoon")
      r.props.push({ kind: "spoon", at: add(C, [0.0, 0.02]), rot: c.side ? 0.25 : -0.1, data: spoonBend(c), layer: "mid" });
    else if (carry === "playingCard") r.props.push({ kind: "card", at: add(C, [0.04, 0.15]), rot: -0.2 });
    else if (carry === "microphone") r.props.push({ kind: "microphone", at: add(C, [0.0, 0.05]), rot: c.side ? 0.35 : -0.1, layer: "mid" });
  }
};

// Walk legs shared by walk / escorted / escort (side: stance + swing, front: lifts)
const walkLegs = (c: PoseCtx, p: number, L: number, liftK = 1): { legN: LegR; legF: LegR } => {
  if (c.side) {
    const leg = (q: number): LegR => {
      if (q < 0.5) {
        const s = q / 0.5;
        return { foot: [L - 2 * L * s, 0], toe: s > 0.8 ? (s - 0.8) * -1.2 : 0 };
      }
      const s = (q - 0.5) / 0.5;
      return {
        foot: [-L + 2 * L * ease(s), 0.2 * liftK * Math.sin(Math.PI * s)],
        toe: s < 0.5 ? -0.5 * Math.sin(Math.PI * s * 2) : 0.35 * Math.sin(Math.PI * (s - 0.5) * 2),
      };
    };
    return { legN: leg(p), legF: leg((p + 0.5) % 1) };
  }
  const lift = (q: number) => Math.max(0, Math.sin(TAU * q)) * 0.14 * liftK;
  return { legN: { foot: [-0.15, lift(p)], front: true }, legF: { foot: [0.15, lift(p + 0.5)], front: true } };
};

// Swinging arm with a bent elbow (side view): a = upper-arm angle from down (+ forward)
const swingArm = (S: Pt, a: number, bend: number, behind: boolean): ArmR => {
  const el: Pt = add(S, [Math.sin(a) * 0.5, -Math.cos(a) * 0.5]);
  const b = a + bend;
  return { hand: add(el, [Math.sin(b) * 0.46, -Math.cos(b) * 0.46]), elbow: el, behind };
};

// Fist on the hip (elbow out)
const fistOnHip = (c: PoseCtx, sgn: number, behind = false): ArmR =>
  c.side
    ? { hand: [0.12, HIP_Y + 0.12], elbow: [-0.3, HIP_Y + 0.5], behind }
    : { hand: [sgn * 0.35, HIP_Y + 0.1], elbow: [sgn * 0.74, HIP_Y + 0.5], behind };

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
    Object.assign(r, walkLegs(c, p, L, 1));
    if (c.side) {
      const sw = Math.cos(TAU * p);
      r.armN = { hand: add(S, [-0.38 * sw - 0.04, -0.94 + 0.08 * Math.abs(sw)]) };
      r.armF = { hand: add(S, [0.38 * sw + 0.04, -0.94 + 0.08 * Math.abs(sw)]), behind: true };
    } else {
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
  // ------------------------------------------------------------ The Invisible Robber
  strut: (c) => {
    // cocky walk: big bounce, chest out, swinging bent arms, head bob
    const p = cyc(c.f, STRUT_CYCLE);
    const L = STRUT_HALF_STRIDE_M / c.m;
    const bob = 0.1 * Math.pow(Math.abs(Math.sin(TAU * p)), 0.7);
    const r = base(c, HIP_Y - 0.07 + bob, -0.05);
    Object.assign(r, walkLegs(c, p, L, 1.5));
    if (c.side) {
      const S = S_(r);
      const sw = Math.cos(TAU * p);
      r.armN = swingArm(S, -0.8 * sw, 0.45 + 0.6 * Math.max(0, -sw), false);
      r.armF = swingArm(S, 0.8 * sw, 0.45 + 0.6 * Math.max(0, sw), true);
      r.head.tilt = -0.1 + 0.05 * Math.sin(TAU * 2 * p);
    } else {
      const sw = Math.sin(TAU * p);
      r.hip = [0.05 * sw, r.hip[1]];
      const S = S_(r);
      r.armN = { hand: add(S, [-0.56 - 0.05 * sw, -0.86 + 0.16 * sw]), pref: [-1, -0.3] };
      r.armF = { hand: add(S, [0.56 - 0.05 * sw, -0.86 - 0.16 * sw]), pref: [1, -0.3] };
      r.head.off = add(r.head.off, [0.04 * sw, 0]);
      r.head.tilt = 0.08 * sw;
    }
    applyCarry(r, c, c.carry);
    return r;
  },

  squeezeLemon: (c) => {
    // lemon half held over the upturned face; squeeze 0-6, drops fall, release
    const ph = cyc(c.f, SQUEEZE_CYCLE) * SQUEEZE_CYCLE;
    const sq = ph < 6 ? ease(ph / 6) : ph < 12 ? 1 : 1 - ease((ph - 12) / 10);
    const r = base(c, HIP_Y, -0.06);
    r.breath = Math.sin((TAU * c.f) / 96) * 0.012;
    const k = c.hk;
    if (c.side) {
      r.head.tilt = -0.34;
      r.head.off = add(r.head.off, [-0.04, -0.02]);
    } else {
      r.head.tilt = 0.04;
    }
    const Hc = headOf(r, k);
    const S = S_(r);
    const lem: Pt = c.side ? add(Hc, [0.44 * k, 0.34 * k]) : add(Hc, [-0.1 * k, 0.6 * k]);
    const hand = add(lem, [0.01, 0.06 - 0.015 * sq]);
    if (c.side) {
      r.armN = { hand, pref: [1, -0.4] };
      r.armF = { hand: add(S, [0.28, -0.78]), behind: true };
    } else {
      r.armN = { hand, pref: [-1, -0.2] };
      r.armF = { hand: add(S, [0.44, -0.86]), pref: [1, -0.5] };
      r.props.push({ kind: "lemonHalf", at: add(S, [0.46, -0.77]), rot: 0.15, data: 1, s: 0.9 });
    }
    r.props.push({ kind: "lemonHalf", at: lem, rot: c.side ? -0.34 : 0, data: 0, sq: 1 + 0.18 * sq, sqy: 1 - 0.3 * sq, layer: "mid" });
    r.props.push({ kind: "drops", at: add(lem, [0, -0.04]), data: ph, len: c.side ? 0.26 * k : 0.5 * k, layer: "front" });
    const wince = ph >= 8 && ph < 19;
    r.face = { lift: c.side ? 0 : 0.07, eyes: wince ? "sting" : null };
    return r;
  },

  rubFace: (c) => {
    // lemon halves rubbed on both cheeks in circles; eyes shut, smug
    const a = TAU * cyc(c.f, RUB_CYCLE);
    const r = base(c, HIP_Y, 0.02);
    r.breath = Math.sin((TAU * c.f) / 96) * 0.012;
    r.head.tilt = 0.05 * Math.sin(a);
    const k = c.hk;
    const Hc = headOf(r, k);
    const S = S_(r);
    const circ = (sgn: number): Pt => [0.04 * Math.cos(a * sgn), 0.045 * Math.sin(a * sgn)];
    if (c.side) {
      const hN = add(add(Hc, [0.18 * k, -0.2 * k]), circ(1));
      r.armN = { hand: hN, elbow: add(S, [0.34, -0.44]) };
      r.armF = { hand: add(add(Hc, [-0.06 * k, -0.18 * k]), circ(-1)), elbow: add(S, [0.42, -0.4]), behind: true };
      r.props.push({ kind: "lemonHalf", at: add(hN, [0.08, 0.02]), rot: Math.PI / 2, data: 0, s: 0.9 });
    } else {
      const hN = add(add(Hc, [-0.46 * k, -0.17 * k]), circ(1));
      const hF = add(add(Hc, [0.46 * k, -0.17 * k]), circ(-1));
      r.armN = { hand: hN, pref: [-1, -0.7] };
      r.armF = { hand: hF, pref: [1, -0.7] };
      r.props.push({ kind: "lemonHalf", at: add(hN, [-0.07, 0.03]), rot: -Math.PI / 2, data: 0, s: 0.9 });
      r.props.push({ kind: "lemonHalf", at: add(hF, [0.07, 0.03]), rot: Math.PI / 2, data: 0, s: 0.9 });
    }
    r.face = { eyes: "soft", mouth: "smugGrin" };
    return r;
  },

  holdUpLemon: (c) => {
    // one-shot: lemon raised 0-8 (overshoot), then held like a trophy; brow waggle 10-28
    const f = c.f;
    const up = easeBack(f / 8);
    const r = base(c, HIP_Y, -0.05);
    r.breath = Math.sin((TAU * f) / 96) * 0.012;
    const k = c.hk;
    const S = S_(r);
    const Hc = headOf(r, k);
    let hand: Pt;
    if (c.side) {
      hand = lerpP(add(S, [0.1, -0.95]), add(S, [0.44, 0.9]), up);
      r.armN = { hand, pref: [1, -0.3] };
      r.armF = fistOnHip(c, 1, true);
      r.head.tilt = -0.1 * up;
      r.head.gaze = [0.02, -0.03 * up];
    } else {
      hand = lerpP(add(S, [0.46, -1.0]), [0.62, Hc[1] + 0.28], up);
      r.armF = { hand, pref: [1, -0.2] };
      r.armN = fistOnHip(c, -1);
      r.head.tilt = 0.07 * up;
      r.head.gaze = [0.035 * up, -0.03 * up];
    }
    const lem = add(hand, [0.02, 0.15]);
    r.props.push({ kind: "lemon", at: lem, rot: -0.35, data: 1, s: 1.1 });
    if (f >= 6) r.props.push({ kind: "sparkle", at: lem, data: f, layer: "front" });
    if (f >= 10 && f < 28) {
      const w = Math.sin(((f - 10) / 18) * TAU * 2);
      r.face = { brows: [-0.13 - 0.05 * w, -0.11 - 0.05 * w, 0.06] };
    }
    return r;
  },

  selfie: (c) => {
    // arm out with the Polaroid; the LENS POINTS UP at the ceiling.
    // raise 0-10, flash SELFIE_FLASH..+4, photo ejects SELFIE_EJECT..+10
    const f = c.f;
    const up = ease(f / 10);
    const bob = 0.012 * Math.sin((TAU * f) / 40);
    const r = base(c, HIP_Y, -0.04 * up);
    r.breath = Math.sin((TAU * f) / 96) * 0.012;
    const S = S_(r);
    const flash = f >= SELFIE_FLASH && f < SELFIE_FLASH + 5 ? 1 - (f - SELFIE_FLASH) / 5 : 0;
    const eject = clamp01((f - SELFIE_EJECT) / 10);
    let hand: Pt;
    if (c.side) {
      hand = lerpP(add(S, [0.1, -0.95]), add(S, [0.98, 0.42 + bob]), up);
      r.armN = { hand, pref: [0.3, -1] };
      r.armF = fistOnHip(c, 1, true);
      r.head.tilt = -0.14 * up;
      r.head.gaze = [0.02, -0.025 * up];
    } else {
      hand = lerpP(add(S, [0.46, -1.0]), [0.9, S[1] + 0.62 + bob], up);
      r.armF = { hand, pref: [1, -0.5] };
      r.armN = fistOnHip(c, -1);
      r.head.tilt = 0.1 * up;
      r.head.gaze = [0.035 * up, -0.03 * up];
    }
    r.props.push({
      kind: "polaroidCam",
      at: add(hand, [0.0, 0.26]),
      rot: lerp(0, -Math.PI / 2 - 0.12, up),
      data: 1,
      s: 1.45,
      flash,
      eject,
    });
    if (flash > 0.5) r.face = { eyes: "sting" };
    return r;
  },

  admirePhoto: (c) => {
    // photo held up in both hands, giddy little bounces (12 f)
    const b = Math.abs(Math.sin(TAU * cyc(c.f, 24)));
    const r = base(c, HIP_Y + 0.03 * b, 0.04);
    r.breath = Math.sin((TAU * c.f) / 96) * 0.012;
    const S = S_(r);
    if (c.side) {
      const C = add(S, [0.62, 0.0 + 0.02 * b]);
      r.armN = { hand: add(C, [-0.1, -0.17]), pref: [-0.2, -1] };
      r.armF = { hand: add(C, [0.08, -0.16]), behind: true };
      r.props.push({ kind: "polaroidPhoto", at: C, rot: 0.12, data: 1, sq: 0.82 });
      r.head.tilt = 0.08;
      r.head.gaze = [0.02, 0.02];
    } else {
      const C: Pt = [0.44, S[1] - 0.1 + 0.02 * b];
      r.armN = { hand: add(C, [-0.15, -0.16]), pref: [-1, -0.6] };
      r.armF = { hand: add(C, [0.15, -0.16]), pref: [1, -0.5] };
      r.props.push({ kind: "polaroidPhoto", at: C, rot: 0.1, data: 1 });
      r.head.tilt = 0.12;
      r.head.gaze = [0.035, 0.02];
    }
    return r;
  },

  shrug: (c) => {
    // one-shot: shoulders up + palms up 0-6 (overshoot), then holds with a tiny bob
    const up = easeBack(c.f / 6);
    const hold = c.f > 6 ? 0.012 * Math.sin((TAU * (c.f - 6)) / 24) : 0;
    const r = base(c, HIP_Y, -0.03 * up);
    r.head.off = add(r.head.off, [0, -0.08 * up + hold]);
    r.head.tilt = (c.side ? -0.06 : 0.12) * up;
    const S = S_(r);
    if (c.side) {
      r.armN = {
        hand: lerpP(add(S, [-0.15, -0.95]), add(S, [0.5, -0.36 + hold]), up),
        elbow: lerpP(add(S, [-0.06, -0.5]), add(S, [0.04, -0.47]), up),
        mitt: up > 0.5 ? { rot: 1.45 } : null,
      };
      r.armF = { hand: add(S, [0.4, -0.3 + hold]), elbow: add(S, [0.1, -0.45]), mitt: up > 0.5 ? { rot: 1.4 } : null, behind: true };
    } else {
      for (const sgn of [-1, 1]) {
        const arm: ArmR = {
          hand: lerpP(add(S, [sgn * 0.46, -1.0]), add(S, [sgn * 0.86, -0.38 + hold]), up),
          elbow: lerpP(add(S, [sgn * 0.5, -0.5]), add(S, [sgn * 0.5, -0.5]), up),
          mitt: up > 0.5 ? { rot: sgn * 1.25 } : null,
        };
        if (sgn < 0) r.armN = arm;
        else r.armF = arm;
      }
    }
    return r;
  },

  lookUpCam: (c) => {
    // standing, head tilted up toward a camera above
    const sway = Math.sin((TAU * c.f) / 60);
    const r = base(c, HIP_Y, -0.06);
    r.breath = Math.sin((TAU * c.f) / 96) * 0.012;
    const S = S_(r);
    if (c.side) {
      r.head.tilt = -0.44 + 0.02 * sway;
      r.head.off = add(r.head.off, [-0.05, -0.02]);
      r.head.gaze = [0.02, -0.03];
      r.armN = { hand: add(S, [-0.12, -0.96]) };
    } else {
      r.face = { lift: 0.075 };
      r.head.gaze = [0, -0.045];
      r.head.tilt = 0.04 * sway;
      r.armN = { hand: add(S, [-0.5, -0.97]) };
      r.armF = { hand: add(S, [0.5, -0.97]) };
    }
    return r;
  },

  thumbsUp: (c) => {
    // one-shot: thumb up 0-6 (overshoot), pump 6-14, hold; face up at the camera
    const f = c.f;
    const up = easeBack(f / 6);
    const pump = f > 6 && f < 14 ? Math.sin(((f - 6) / 8) * Math.PI) * 0.07 : 0;
    const r = base(c, HIP_Y, -0.05);
    r.breath = Math.sin((TAU * f) / 96) * 0.012;
    const S = S_(r);
    if (c.side) {
      r.armN = { hand: lerpP(add(S, [0.1, -0.95]), add(S, [0.56, 0.1 + pump]), up), pref: [0.2, -1], thumb: up > 0.4 };
      r.head.tilt = -0.32;
      r.head.off = add(r.head.off, [-0.03, -0.01]);
      r.head.gaze = [0.02, -0.03];
    } else {
      r.armF = { hand: lerpP(add(S, [0.46, -1.0]), add(S, [0.64, 0.14 + pump]), up), pref: [1, -0.6], thumb: up > 0.4 };
      r.face = { lift: 0.06 };
      r.head.gaze = [0.0, -0.04];
    }
    return r;
  },

  skipBag: (c) => {
    // happy skip (hop every 9 f), money bag slung over the shoulder
    const p = cyc(c.f, SKIP_CYCLE);
    const L = SKIP_HALF_STRIDE_M / c.m;
    const hop = Math.sin(Math.PI * cyc(c.f, SKIP_CYCLE / 2));
    const lag = Math.sin(Math.PI * cyc(c.f - 3, SKIP_CYCLE / 2));
    const r = base(c, HIP_Y - 0.06 + 0.22 * hop, 0.06);
    const sup = Math.max(0, 0.22 * hop - 0.05);
    if (c.side) {
      const leg = (q: number): LegR => {
        if (q < 0.5) {
          const s = q / 0.5;
          return { foot: [L - 2 * L * s, sup], toe: -0.2 * hop };
        }
        const s = (q - 0.5) / 0.5;
        return { foot: [-L + 2 * L * ease(s), sup + 0.55 * Math.sin(Math.PI * s)], toe: 0.3 * Math.sin(Math.PI * s) };
      };
      r.legN = leg(p);
      r.legF = leg((p + 0.5) % 1);
      const S = S_(r);
      const sw = Math.cos(TAU * p);
      r.armF = swingArm(S, 1.0 * sw, 0.9, true);
      r.armN = { hand: add(S, [0.12, 0.1]), elbow: add(S, [0.36, -0.32]) };
      r.props.push({ kind: "moneyBag", at: add(S, [-0.38, -0.18 - 0.07 * lag]), rot: 0.55 + 0.12 * lag, layer: "back" });
      r.head.tilt = -0.08;
    } else {
      const lift = (q: number) => Math.max(0, Math.sin(TAU * q)) * 0.45;
      r.legN = { foot: [-0.16, sup + lift(p)], front: true };
      r.legF = { foot: [0.16, sup + lift(p + 0.5)], front: true };
      const S = S_(r);
      const sw = Math.sin(TAU * p);
      r.armN = { hand: add(S, [-0.5, -0.72 + 0.3 * sw]), pref: [-1, -0.3] };
      r.armF = { hand: add(S, [0.3, 0.12]), elbow: add(S, [0.62, -0.3]) };
      r.props.push({ kind: "moneyBag", at: add(S, [0.58, -0.16 - 0.07 * lag]), rot: -0.25 - 0.1 * lag, layer: "back" });
      r.head.tilt = 0.06 * sw;
    }
    return r;
  },

  escorted: (c) => {
    // walking (walk cycle/speed), hands behind the back, looking around confused
    const p = cyc(c.f, WALK_CYCLE);
    const bob = 0.05 * Math.cos(TAU * 2 * (p - 0.25));
    const r = base(c, HIP_Y - 0.05 + bob, 0.1);
    Object.assign(r, walkLegs(c, p, WALK_HALF_STRIDE_M / c.m, 1));
    const look = Math.sin((TAU * c.f) / 48);
    if (c.side) {
      r.armN = { hand: [-0.38, HIP_Y + 0.12], elbow: [-0.2, HIP_Y + 0.5] };
      r.armF = { hand: [-0.32, HIP_Y + 0.14], elbow: [-0.08, HIP_Y + 0.52], behind: true };
      r.head.tilt = 0.04 + 0.05 * look;
    } else {
      r.armN = { hand: [-0.06, HIP_Y + 0.14], elbow: [-0.47, HIP_Y + 0.5], behind: true };
      r.armF = { hand: [0.06, HIP_Y + 0.14], elbow: [0.47, HIP_Y + 0.5], behind: true };
      r.head.turnAdd = 0.22 * look;
      r.head.tilt = 0.05 * look;
    }
    r.head.gaze = [0.025 * look, 0];
    return r;
  },

  sitWatch: (c) => {
    // seated, leaning forward on the knees, hands clasped, eyes on the screen
    const r = seatedBase(c, 0.36);
    r.breath = Math.sin((TAU * c.f) / 90) * 0.01;
    if (c.side) {
      r.armN = { hand: [0.76, c.seatY + 0.46], elbow: [0.5, c.seatY + 0.2] };
      r.armF = { hand: [0.82, c.seatY + 0.48], elbow: [0.56, c.seatY + 0.22], behind: true };
      r.head.off = add(r.head.off, [0.04, -0.05]);
      r.head.tilt = -0.06;
      r.head.gaze = [0.02, -0.005];
    } else {
      r.armN = { hand: [-0.04, c.seatY + 0.36], elbow: [-0.38, c.seatY + 0.14] };
      r.armF = { hand: [0.04, c.seatY + 0.38], elbow: [0.38, c.seatY + 0.14] };
      r.head.off = add(r.head.off, [0, -0.1]);
    }
    return r;
  },

  outraged: (c) => {
    // "But I wore the juice!": arms thrown out 0-5, palms up, then indignant pumps (8 f)
    const f = c.f;
    const out = easeBack(f / 5);
    const pump = f > 5 ? Math.sin((TAU * (f - 5)) / 8) : 0;
    const r = c.flexSeat ? seatedBase(c, 0.12) : base(c, HIP_Y, 0.08);
    const S = S_(r);
    r.head.off = add(r.head.off, [c.side ? 0.04 : 0, -0.05 * out]);
    r.head.tilt = (c.side ? 0.02 : 0.08) * out + 0.025 * pump;
    if (c.side) {
      r.armN = {
        hand: lerpP(add(S, [-0.1, -0.95]), add(S, [0.64, -0.26 + 0.06 * pump]), out),
        pref: [-0.3, -1],
        mitt: out > 0.5 ? { rot: 1.35 } : null,
      };
      r.armF = { hand: add(S, [0.5, -0.16 - 0.06 * pump]), pref: [-0.3, -1], mitt: { rot: 1.25 }, behind: true };
    } else {
      for (const sgn of [-1, 1]) {
        const arm: ArmR = {
          hand: lerpP(add(S, [sgn * 0.46, -1.0]), add(S, [sgn * 0.96, -0.2 + sgn * 0.06 * pump]), out),
          elbow: lerpP(add(S, [sgn * 0.5, -0.5]), add(S, [sgn * 0.6, -0.55]), out),
          mitt: out > 0.5 ? { rot: sgn * 1.2 } : null,
        };
        if (sgn < 0) r.armN = arm;
        else r.armF = arm;
      }
    }
    r.breath = 0.015 * pump;
    return r;
  },

  jawDrop: (c) => {
    // one-shot 0-JAW_DROP_END: jaw drops (overshoot), eyes huge, recoil; then holds
    const f = c.f;
    const j = easeBack(f / JAW_DROP_END);
    const r = c.flexSeat ? seatedBase(c, 0.08 - 0.14 * j) : base(c, HIP_Y, -0.1 * j);
    const S = S_(r);
    r.head.off = add(r.head.off, [c.side ? -0.03 * j : 0, 0.04 * j]);
    r.head.tilt = c.side ? -0.06 * j : 0;
    if (c.flexSeat) {
      if (c.side) {
        r.armN = { hand: [0.56, c.seatY + 0.12], pref: [-0.4, -1], open: true };
        r.armF = { hand: [0.62, c.seatY + 0.14], behind: true };
      } else {
        r.armN = { hand: [-0.26, c.seatY + 0.1], pref: [-1, -0.3], open: true };
        r.armF = { hand: [0.26, c.seatY + 0.1], pref: [1, -0.3], open: true };
      }
    } else if (c.side) {
      r.armN = { hand: add(S, [-0.26, -0.92]), open: true };
    } else {
      r.armN = { hand: add(S, [-0.58, -0.92]), open: true };
      r.armF = { hand: add(S, [0.58, -0.92]), open: true };
    }
    r.face = { eyes: "huge", mouth: "drop", jaw: Math.max(0, j), brows: [-0.15, -0.12, 0.07] };
    return r;
  },

  handsUpScared: (c) => {
    // teller: one hand up, the other pushing a cash stack forward, trembling
    const jit = tremble(c.f, 0.018);
    const jitF = tremble(c.f + 11, 0.018, 1.7);
    const r = base(c, HIP_Y, -0.04);
    r.breath = Math.sin((TAU * c.f) / 20) * 0.015;
    const S = S_(r);
    if (c.side) {
      const hand = add(add(S, [0.62, -0.32]), jit);
      r.armN = { hand, pref: [-0.3, -1] };
      r.armF = { hand: add(add(S, [0.18, 0.5]), jitF), mitt: { rot: -0.25 }, behind: true };
      r.props.push({ kind: "cash", at: add(hand, [0.1, 0.03]), rot: -0.1, layer: "mid" });
      r.head.tilt = 0.06;
      r.head.off = add(r.head.off, [-0.03, -0.04]);
    } else {
      const hand = add(add(S, [0.34, -0.46]), jitF);
      r.armN = { hand: add(add(S, [-0.62, 0.42]), jit), mitt: { rot: -0.25 }, pref: [-1, -0.3] };
      r.armF = { hand, pref: [1, -0.5] };
      r.props.push({ kind: "cash", at: add(hand, [0.04, 0.06]), rot: -0.08, layer: "mid" });
      r.head.off = add(r.head.off, [0, -0.05]);
    }
    r.head.gaze = [0.035, 0];
    return r;
  },

  escort: (c) => {
    // cop: walk cycle, one hand gripping the arm of the person in front (side) / beside (front)
    const p = cyc(c.f, WALK_CYCLE);
    const bob = 0.05 * Math.cos(TAU * 2 * (p - 0.25));
    const r = base(c, HIP_Y - 0.05 + bob, 0.05);
    Object.assign(r, walkLegs(c, p, WALK_HALF_STRIDE_M / c.m, 1));
    const S = S_(r);
    const sw = Math.cos(TAU * p);
    if (c.side) {
      r.armN = { hand: add(S, [0.64, -0.6]), pref: [-0.2, -1] };
      r.armF = { hand: add(S, [0.38 * sw + 0.04, -0.94]), behind: true };
    } else {
      r.armF = { hand: add(S, [0.74, -0.7]), pref: [1, -0.4] };
      r.armN = { hand: add(S, [-0.46, -0.99 + 0.06 * sw]) };
    }
    r.head.tilt = 0.03;
    applyCarry(r, c, c.carry);
    return r;
  },

  armsCrossed: (c) => {
    const r = base(c, HIP_Y, -0.02);
    r.breath = Math.sin((TAU * c.f) / 96) * 0.014;
    const S = S_(r);
    if (c.side) {
      r.armN = { hand: add(S, [0.36, -0.37]), elbow: add(S, [0.14, -0.52]) };
      r.armF = { hand: add(S, [0.3, -0.32]), elbow: add(S, [0.3, -0.54]), behind: true };
    } else {
      r.armF = { hand: add(S, [-0.26, -0.4]), elbow: add(S, [0.42, -0.56]) };
      r.armN = { hand: add(S, [0.28, -0.36]), elbow: add(S, [-0.42, -0.56]) };
    }
    r.head.tilt = 0.03 * Math.sin((TAU * c.f) / 96);
    return r;
  },

  pointRemote: (c) => {
    // detective: remote raised 0-6 toward the TV, click at REMOTE_CLICK; coffee in the other hand
    const f = c.f;
    const up = ease(f / 6);
    const click = f >= REMOTE_CLICK && f < REMOTE_CLICK + 5 ? 1 - (f - REMOTE_CLICK) / 5 : 0;
    const r = base(c, HIP_Y, 0.02);
    r.breath = Math.sin((TAU * f) / 96) * 0.012;
    const S = S_(r);
    if (c.side) {
      const hand = lerpP(add(S, [0.1, -0.95]), add(S, [0.86, -0.02 - 0.015 * click]), up);
      r.armN = { hand, pref: [0, -1] };
      r.armF = { hand: add(S, [0.32, -0.64]), pref: [-0.5, -1] };
      r.props.push({ kind: "remote", at: add(hand, [0.06, 0.02]), rot: -0.05, flash: click });
      r.props.push({ kind: "coffee", at: add(S, [0.34, -0.55]), s: 0.95 });
    } else {
      const hand = lerpP(add(S, [0.46, -1.0]), add(S, [1.0, -0.02 - 0.015 * click]), up);
      r.armF = { hand, pref: [1, -0.6] };
      r.armN = { hand: add(S, [-0.32, -0.68]), pref: [-1, -0.5] };
      r.props.push({ kind: "remote", at: add(hand, [0.07, 0.02]), rot: 0, flash: click });
      r.props.push({ kind: "coffee", at: add(S, [-0.32, -0.58]) });
      r.head.turnAdd = 0.32 * up;
      r.head.gaze = [0.03, 0];
    }
    return r;
  },

  readPaper: (c) => {
    // open newspaper held in both hands, gentle sway (60 f); use talking for reading aloud
    const sway = Math.sin((TAU * c.f) / 60);
    const r = base(c, HIP_Y, 0.03);
    r.breath = Math.sin((TAU * c.f) / 96) * 0.012;
    const S = S_(r);
    if (c.side) {
      const C = add(S, [0.58, -0.24 + 0.012 * sway]);
      r.armN = { hand: add(C, [-0.14, -0.06]), pref: [-0.3, -1] };
      r.armF = { hand: add(C, [0.0, -0.03]), behind: true };
      r.props.push({ kind: "newspaper", at: C, rot: 0.06 + 0.02 * sway, data: 1, sq: 0.55 });
      r.head.tilt = 0.1;
      r.head.gaze = [0.02, 0.03];
    } else {
      const C: Pt = [0, S[1] - 0.43 + 0.012 * sway];
      r.armN = { hand: add(C, [-0.5, 0.06]), pref: [-1, -0.6] };
      r.armF = { hand: add(C, [0.5, 0.06]), pref: [1, -0.6] };
      r.props.push({ kind: "newspaper", at: C, rot: 0.02 * sway, data: 1 });
      r.head.tilt = 0.04 * sway;
      r.head.gaze = [0, 0.035];
    }
    return r;
  },

  laugh: (c) => {
    // standing belly laugh, 10 f bounce
    const b = Math.abs(Math.sin(Math.PI * cyc(c.f, 10)));
    const r = base(c, HIP_Y + 0.02 * b, -0.12 + 0.05 * b);
    const S = S_(r);
    r.head.tilt = c.side ? -0.18 + 0.06 * b : -0.03 + 0.06 * b;
    r.head.off = add(r.head.off, [0, 0.02 * b]);
    if (c.side) {
      r.armN = { hand: add(S, [0.3, -0.8]), elbow: add(S, [0.06, -0.5]), mitt: { rot: 0.5 } };
      r.armF = { hand: add(S, [0.18, -0.88 + 0.1 * b]), behind: true };
    } else {
      r.armN = { hand: [-0.06, HIP_Y + 0.36], elbow: add(S, [-0.52, -0.5]), mitt: { rot: 1.0 } };
      r.armF = { hand: add(S, [0.64, -0.62 + 0.14 * b]), pref: [1, -0.4], open: true };
    }
    return r;
  },

  think: (c) => {
    // hand on the chin, other arm across the chest; finger taps (20 f) for half of each 80 f
    const tap = Math.max(0, Math.sin((TAU * c.f) / 20)) * 0.02 * (cyc(c.f, 80) < 0.5 ? 1 : 0);
    const sway = Math.sin((TAU * c.f) / 80);
    const r = base(c, HIP_Y, 0.02);
    r.breath = Math.sin((TAU * c.f) / 96) * 0.012;
    const k = c.hk;
    const S = S_(r);
    r.head.tilt = (c.side ? -0.06 : 0.1) + 0.03 * sway;
    const Hc = headOf(r, k);
    if (c.side) {
      r.armN = { hand: add(Hc, [0.24 * k, -0.47 * k + tap]), elbow: add(S, [0.3, -0.62]) };
      r.armF = { hand: add(S, [0.3, -0.62]), elbow: add(S, [-0.05, -0.6]), behind: true };
    } else {
      r.armF = { hand: add(Hc, [0.1 * k, -0.5 * k + tap]), elbow: add(S, [0.3, -0.66]) };
      r.armN = { hand: add(S, [0.3, -0.68]), elbow: add(S, [-0.42, -0.6]) };
    }
    r.head.gaze = [-0.03, -0.035];
    return r;
  },

  pointBoard: (c) => {
    // chalk raised toward a board (side: forward, front: screen-right; mirror flips); tap every 30 f
    const ph = cyc(c.f, 30);
    const tapA = ph < 0.2 ? Math.sin((ph / 0.2) * Math.PI) : 0;
    const up = ease(c.f / 6);
    const r = base(c, HIP_Y, -0.02);
    r.breath = Math.sin((TAU * c.f) / 96) * 0.012;
    const S = S_(r);
    let hand: Pt;
    if (c.side) {
      hand = lerpP(add(S, [0.1, -0.95]), add(S, [0.8 + 0.05 * tapA, 0.42]), up);
      r.armN = { hand, pref: [0.4, -1] };
      r.armF = fistOnHip(c, 1, true);
      r.head.tilt = -0.08;
    } else {
      hand = lerpP(add(S, [0.46, -1.0]), add(S, [1.0 + 0.05 * tapA, 0.4]), up);
      r.armF = { hand, pref: [1, -0.6] };
      r.armN = fistOnHip(c, -1);
      r.head.turnAdd = 0.34 * up;
      r.head.gaze = [0.03, -0.02];
    }
    r.props.push({ kind: "chalk", at: add(hand, [0.08, 0.05]), rot: -0.6, layer: "mid" });
    return r;
  },

  proud: (c) => {
    // hands on hips, chest out, chin up; big chest-puff breath (90 f)
    const br = Math.sin((TAU * c.f) / 90);
    const r = base(c, HIP_Y, -0.06);
    r.breath = 0.022 * br;
    if (c.side) {
      r.armN = fistOnHip(c, 1);
      r.armF = { hand: [0.04, HIP_Y + 0.12], elbow: [0.4, HIP_Y + 0.5], behind: true };
      r.head.tilt = -0.1;
    } else {
      r.armN = fistOnHip(c, -1);
      r.armF = fistOnHip(c, 1);
      r.face = { lift: 0.03 };
    }
    return r;
  },

  // ------------------------------------------------------------ The Fake Psychics
  presentCheck: (c) => {
    // both hands on one end of the giant check (lifted 0-8 with overshoot), big proud bob
    const lift = 0.04 * easeBack(c.f / 8);
    const r = base(c, HIP_Y, -0.03);
    r.breath = Math.sin((TAU * c.f) / 90) * 0.012;
    const carry: Carry = c.carry === "checkLeft" || c.carry === "checkRight" ? c.carry : "giantCheck";
    holdCheck(r, c, carry, lift);
    r.head.tilt = c.side ? -0.04 : carry === "checkLeft" ? 0.07 * c.mir : carry === "checkRight" ? -0.07 * c.mir : 0.03;
    return r;
  },

  stepOut: (c) => {
    // one-shot: crouched in the car door -> standing by STEP_OUT_END, then a small wave 18-44
    const f = c.f;
    const k = ease(f / STEP_OUT_END);
    const hipY = lerp(HIP_Y - 0.5, HIP_Y, k);
    const r = base(c, hipY, lerp(0.55, 0, k));
    r.breath = f > STEP_OUT_END ? Math.sin((TAU * f) / 96) * 0.012 : 0;
    const S = S_(r);
    const wave = ease((f - 18) / 6) * (1 - ease((f - 38) / 6));
    const wv = 0.07 * Math.sin((TAU * (f - 18)) / 10);
    if (c.side) {
      r.legN = { foot: [lerp(0.52, 0.12, k), lerp(0.06, 0, k)] };
      r.legF = { foot: [lerp(-0.34, -0.1, k), 0.34 * (1 - ease(f / 10))], toe: 0.3 * (1 - k) };
      r.armN = { hand: lerpP(add(S, [0.52, 0.22]), add(S, [-0.12, -0.95]), ease((f - 4) / 12)), pref: [-0.4, -1] };
      r.armF =
        wave > 0.01
          ? { hand: lerpP(add(S, [0.12, -0.98]), add(S, [0.4 + wv, 0.44]), wave), pref: [0.3, -1], open: true }
          : { hand: add(S, [0.12, -0.98]), behind: true };
      r.head.tilt = lerp(-0.2, 0, k);
    } else {
      const kn = 1 - k;
      const ky = (hipY + 0.085) * 0.5;
      r.legN = { foot: [-0.22, 0], knee: [-0.18 - 0.26 * kn, ky], front: true };
      r.legF = { foot: [0.22, 0], knee: [0.18 + 0.26 * kn, ky], front: true };
      r.armN = { hand: lerpP(add(S, [-0.72, 0.08]), add(S, [-0.46, -1.0]), ease((f - 4) / 12)), pref: [-1, -0.5] };
      r.armF =
        wave > 0.01
          ? { hand: lerpP(add(S, [0.46, -1.0]), add(S, [0.6 + wv, 0.42]), wave), pref: [1, -0.6], open: true }
          : { hand: add(S, [0.46, -1.0]) };
      r.head.off = add(r.head.off, [0, -0.06 * kn]);
    }
    return r;
  },

  coolWalk: (c) => {
    // slow swagger: lean back, rolling shoulders, nod; mike keeps his hands in his pockets
    const p = cyc(c.f, COOL_CYCLE);
    const L = COOL_HALF_STRIDE_M / c.m;
    const bob = 0.045 * Math.cos(TAU * 2 * (p - 0.25));
    const r = base(c, HIP_Y - 0.04 + bob, -0.07);
    Object.assign(r, walkLegs(c, p, L, 0.75));
    const pocket = c.ch === "mike";
    if (c.side) {
      const S = S_(r);
      const sw = Math.cos(TAU * p);
      if (pocket) {
        r.armN = { hand: [0.2, HIP_Y + 0.04], elbow: add(S, [-0.2, -0.5]), pocket: true };
        r.armF = { hand: [0.14, HIP_Y + 0.06], elbow: add(S, [-0.12, -0.52]), pocket: true, behind: true };
      } else {
        r.armN = swingArm(S, -0.45 * sw, 0.3 + 0.25 * Math.max(0, -sw), false);
        r.armF = swingArm(S, 0.45 * sw, 0.3 + 0.25 * Math.max(0, sw), true);
      }
      r.head.tilt = -0.06 + 0.04 * Math.sin(TAU * 2 * p);
    } else {
      const sw = Math.sin(TAU * p);
      r.hip = [0.06 * sw, r.hip[1]];
      const S = S_(r);
      if (pocket) {
        r.armN = { hand: [-0.3 + 0.06 * sw, HIP_Y + 0.02], elbow: [-0.62 + 0.06 * sw, HIP_Y + 0.46], pocket: true };
        r.armF = { hand: [0.3 + 0.06 * sw, HIP_Y + 0.02], elbow: [0.62 + 0.06 * sw, HIP_Y + 0.46], pocket: true };
      } else {
        r.armN = { hand: add(S, [-0.5 - 0.04 * sw, -0.95 + 0.08 * sw]), pref: [-1, -0.4] };
        r.armF = { hand: add(S, [0.5 - 0.04 * sw, -0.95 - 0.08 * sw]), pref: [1, -0.4] };
      }
      r.head.off = add(r.head.off, [0.04 * sw, 0.01 * Math.cos(TAU * 2 * p)]);
      r.head.tilt = 0.07 * sw;
    }
    applyCarry(r, c, c.carry);
    return r;
  },

  mystic: (c) => {
    // hands raised forward, fingers spread (raise 0-10), narrowed eyes, hover + sway
    const f = c.f;
    const up = easeBack(f / 10);
    const hov = 0.05 + 0.035 * Math.sin((TAU * f) / 48);
    const sway = Math.sin((TAU * f) / 72);
    const r = base(c, HIP_Y + hov, -0.03);
    r.breath = Math.sin((TAU * f) / 60) * 0.015;
    r.legN = { ...r.legN, foot: [r.legN.foot[0], hov] };
    r.legF = { ...r.legF, foot: [r.legF.foot[0], hov + 0.02] };
    if (!c.side) r.hip = [0.03 * sway, r.hip[1]];
    const S = S_(r);
    const wig = 0.1 * Math.sin((TAU * f) / 16);
    if (c.side) {
      r.armN = { hand: lerpP(add(S, [0.1, -0.95]), add(S, [0.7, 0.0 + 0.03 * sway]), up), pref: [-0.2, -1], spread: { rot: 1.2 + wig } };
      r.armF = { hand: lerpP(add(S, [0.12, -0.98]), add(S, [0.62, 0.16 - 0.03 * sway]), up), pref: [-0.2, -1], spread: { rot: 1.0 - wig, s: 0.9 } };
      r.head.tilt = -0.04;
    } else {
      for (const sgn of [-1, 1]) {
        const arm: ArmR = {
          hand: lerpP(add(S, [sgn * 0.46, -1.0]), add(S, [sgn * 0.74, -0.16 + 0.03 * sway * sgn]), up),
          pref: [sgn, -0.9],
          spread: { rot: sgn * (0.3 + wig) },
        };
        if (sgn < 0) r.armN = arm;
        else r.armF = arm;
      }
      r.head.tilt = 0.04 * sway;
    }
    r.face = { eyes: "narrow" };
    return r;
  },

  stareSpoon: (c) => {
    // seated at the table: spoon upright, held by the handle end; the other finger rubs the neck
    const r = seatedBase(c, 0.24);
    r.breath = Math.sin((TAU * c.f) / 90) * 0.01;
    const ty = tableY(c);
    const rub = Math.sin((TAU * c.f) / SPOON_RUB_CYCLE);
    const hl = SPOON_HANDLE_M / c.m;
    const bend = spoonBend(c);
    if (c.side) {
      const hold: Pt = [tableX(c) + 0.06, ty + 0.2];
      const neck: Pt = add(hold, [0, hl]);
      r.armN = { hand: hold, pref: [-0.4, -1] };
      r.armF = { hand: add(neck, [0.1 + 0.02 * rub, -0.02 + 0.025 * rub]), pref: [-0.4, -1], point: -Math.PI / 2 - 0.2 };
      r.props.push({ kind: "spoon", at: hold, rot: 0, data: bend, layer: "mid" });
      r.head.off = add(r.head.off, [0.06, -0.06]);
      r.head.tilt = 0.12;
      r.head.gaze = [0.03, 0.035];
    } else {
      const hold: Pt = [-0.1, ty + 0.2];
      const neck: Pt = add(hold, [0, hl]);
      r.armN = { hand: hold, pref: [-1, -0.4] };
      r.armF = { hand: add(neck, [0.13 + 0.02 * rub, 0.012 * rub]), pref: [1, -0.4], point: -Math.PI / 2 - 0.25 };
      r.props.push({ kind: "spoon", at: hold, rot: 0, data: bend, layer: "mid" });
      r.head.off = add(r.head.off, [0, -0.08]);
      r.head.tilt = 0.06;
      r.head.gaze = [-0.02, 0.045];
    }
    r.face = { eyes: "stare" };
    return r;
  },

  handsOver: (c) => {
    // both hands hovering palms-down over a box on the table, small circles + tremble
    const r = c.flexSeat ? seatedBase(c, 0.2) : base(c, HIP_Y, 0.12);
    r.breath = Math.sin((TAU * c.f) / 70) * 0.012;
    const hy = (c.tableH + 0.36) / c.m;
    const a = (TAU * c.f) / 40;
    const jit = tremble(c.f, 0.008);
    const circ: Pt = [0.03 * Math.cos(a), 0.02 * Math.sin(a)];
    if (c.side) {
      const hx = (0.42 + 0.2) / c.m;
      r.armN = { hand: add(add([hx - 0.06, hy], circ), jit), pref: [-0.3, -1], spread: { rot: 2.2 } };
      r.armF = { hand: add([hx + 0.1, hy + 0.04], [-circ[0], -circ[1]]), pref: [-0.3, -1], spread: { rot: 2.0, s: 0.9 } };
      r.head.tilt = 0.1;
      r.head.gaze = [0.03, 0.04];
    } else {
      r.armN = { hand: add(add([-0.28, hy], circ), jit), pref: [-1, -0.4], spread: { rot: Math.PI + 0.3 } };
      r.armF = { hand: add([0.28, hy], [-circ[0], circ[1]]), pref: [1, -0.4], spread: { rot: Math.PI - 0.3 } };
      r.head.off = add(r.head.off, [0, -0.05]);
      r.head.gaze = [0, 0.05];
    }
    r.face = { eyes: "stare" };
    return r;
  },

  wink: (c) => {
    // looks to camera, eye closed WINK_FRAMES, sly grin; steve adds a finger-gun, mike keeps hands in pockets
    const f = c.f;
    const [w0, w1] = WINK_FRAMES;
    const pop = easeBack(f / 6);
    const r = base(c, HIP_Y, -0.03);
    r.breath = Math.sin((TAU * f) / 96) * 0.012;
    const S = S_(r);
    r.head.tilt = (c.side ? -0.05 : 0.09) * pop;
    if (c.side) r.head.turnAdd = -0.55 * pop;
    if (c.ch === "mike") {
      if (c.side) {
        r.armN = { hand: [0.2, HIP_Y + 0.04], elbow: add(S, [-0.2, -0.5]), pocket: true };
        r.armF = { hand: [0.14, HIP_Y + 0.06], elbow: add(S, [-0.12, -0.52]), pocket: true, behind: true };
      } else {
        r.armN = { hand: [-0.3, HIP_Y + 0.02], elbow: [-0.62, HIP_Y + 0.46], pocket: true };
        r.armF = { hand: [0.3, HIP_Y + 0.02], elbow: [0.62, HIP_Y + 0.46], pocket: true };
      }
    } else {
      const recoil = f >= 4 && f < 8 ? Math.sin(((f - 4) / 4) * Math.PI) * 0.06 : 0;
      if (c.side) {
        r.armN = { hand: lerpP(add(S, [0.1, -0.95]), add(S, [0.62, -0.3 + recoil]), pop), pref: [-0.2, -1], point: 1.2 - recoil * 3 };
        r.armF = fistOnHip(c, 1, true);
      } else {
        r.armF = { hand: lerpP(add(S, [0.46, -1.0]), add(S, [0.56, -0.46 + recoil]), pop), pref: [1, -0.6], point: 0.55 - recoil * 3 };
        r.armN = fistOnHip(c, -1);
      }
    }
    const shut = f >= w0 && f < w1;
    r.face = shut ? { eyes2: "wink", brows: [-0.06, -0.06, 0.04], brows2: [0.035, 0.02, 0.0], mouth: "smugGrin" } : { mouth: "smugGrin" };
    return r;
  },

  strain: (c) => {
    // seated, fingertips at the temples, head trembling, scrunched face (+ Character sweat)
    const r = seatedBase(c, 0.1);
    const k = c.hk;
    r.head.off = add(r.head.off, tremble(c.f, 0.012, 0.7));
    r.breath = Math.sin((TAU * c.f) / 14) * 0.01;
    const S = S_(r);
    const Hc = headOf(r, k);
    if (c.side) {
      r.armN = { hand: add(Hc, [-0.06 * k, 0.0]), elbow: add(S, [0.42, -0.3]), mitt: { rot: -0.3, s: 0.9 } };
      r.armF = { hand: add(Hc, [0.14 * k, 0.04 * k]), elbow: add(S, [0.52, -0.22]), mitt: { rot: 0.2, s: 0.85 } };
    } else {
      r.armN = { hand: add(Hc, [-0.5 * k, -0.04 * k]), elbow: add(S, [-0.64, -0.44]), mitt: { rot: 0.25, s: 0.95 } };
      r.armF = { hand: add(Hc, [0.5 * k, -0.04 * k]), elbow: add(S, [0.64, -0.44]), mitt: { rot: -0.25, s: 0.95 } };
    }
    r.face = { eyes: "squeeze", mouth: "grit", brows: [0.07, -0.03, -0.01], vein: true };
    return r;
  },

  leanMic: (c) => {
    // seated at the table, forearms on it, leaning toward the table mic (ramps 0-LEAN_MIC_END, holds)
    const k = ease(c.f / LEAN_MIC_END);
    const r = seatedBase(c, lerp(0.06, 0.4, k));
    r.breath = Math.sin((TAU * c.f) / 90) * 0.01;
    const ty = tableY(c);
    if (c.side) {
      const tx = tableX(c);
      r.armN = { hand: [tx + 0.22, ty + 0.06], elbow: [tx - 0.2, ty + 0.06] };
      r.armF = { hand: [tx + 0.28, ty + 0.07], elbow: [tx - 0.14, ty + 0.07], behind: true };
      r.head.off = add(r.head.off, [0.08 * k, -0.03 * k]);
      r.head.tilt = -0.04 * k;
    } else {
      r.armN = { hand: [-0.14, ty + 0.07], elbow: [-0.56, ty + 0.05] };
      r.armF = { hand: [0.14, ty + 0.08], elbow: [0.56, ty + 0.06] };
      r.head.off = add(r.head.off, [0, -0.1 * k]);
    }
    r.head.gaze = [0, 0.012 * k];
    return r;
  },

  deadpan: (c) => {
    // seated at the mic, flat lids, one tiny shrug 0-14 (palms flip up), then still
    const f = c.f;
    const sh = f < 14 ? Math.sin((Math.PI * f) / 14) : 0;
    const r = seatedBase(c, 0.12);
    const ty = tableY(c);
    r.head.off = add(r.head.off, [0, -0.05 * sh]);
    r.breath = 0.03 * sh + Math.sin((TAU * f) / 96) * 0.01;
    if (c.side) {
      r.armN = { hand: [tableX(c) + 0.12, ty + 0.06 + 0.1 * sh], pref: [-0.4, -1], mitt: sh > 0.3 ? { rot: 1.5, s: 0.9 } : null };
      r.armF = { hand: [tableX(c) + 0.2, ty + 0.06], behind: true };
    } else {
      r.armN = { hand: [-0.26 - 0.06 * sh, ty + 0.07 + 0.12 * sh], pref: [-1, -0.3], mitt: sh > 0.3 ? { rot: -1.3, s: 0.9 } : null };
      r.armF = { hand: [0.26 + 0.06 * sh, ty + 0.07 + 0.12 * sh], pref: [1, -0.3], mitt: sh > 0.3 ? { rot: 1.3, s: 0.9 } : null };
    }
    r.face = { eyes: "flat" };
    return r;
  },

  stunned: (c) => {
    // one-shot 0-STUNNED_END: jaw drops, eyes huge, clipboard / notepad hugged to the chest
    const j = easeBack(c.f / STUNNED_END);
    const r = c.flexSeat ? seatedBase(c, 0.06 - 0.12 * j) : base(c, HIP_Y, -0.08 * j);
    const S = S_(r);
    r.head.off = add(r.head.off, [c.side ? -0.03 * j : 0, 0.04 * j]);
    const item: "clipboard" | "notepad" | null =
      c.carry === "notepad" || c.carry === "clipboard"
        ? c.carry
        : c.ch === "professor" || c.ch === "scientist"
          ? "clipboard"
          : c.ch === "reporter" || c.ch === "reporter2"
            ? "notepad"
            : null;
    if (item) {
      const C: Pt = c.side ? add(S, [0.22, -0.5]) : add(S, [0.02, -0.52]);
      r.props.push({ kind: item, at: C, rot: c.side ? 0.05 : -0.08, data: 1, sq: c.side ? 0.45 : 1, s: item === "notepad" ? 1.1 : 1, layer: "body" });
      if (c.side) {
        r.armN = { hand: add(C, [0.04, 0.16]), elbow: add(S, [0.12, -0.52]) };
        r.armF = { hand: add(C, [0.06, -0.06]), behind: true };
      } else {
        r.armN = { hand: add(C, [0.18, 0.15]), elbow: add(S, [-0.46, -0.54]) };
        r.armF = { hand: add(C, [-0.16, -0.08]), elbow: add(S, [0.48, -0.58]) };
      }
    } else if (c.flexSeat) {
      r.armN = c.side ? { hand: [0.56, c.seatY + 0.12], pref: [-0.4, -1], open: true } : { hand: [-0.26, c.seatY + 0.1], pref: [-1, -0.3], open: true };
      r.armF = c.side ? { hand: [0.62, c.seatY + 0.14], behind: true } : { hand: [0.26, c.seatY + 0.1], pref: [1, -0.3], open: true };
    } else if (c.side) {
      r.armN = { hand: add(S, [0.3, -0.6]), pref: [-0.3, -1], open: true };
    } else {
      r.armN = { hand: add(S, [-0.56, -0.82]), open: true };
      r.armF = { hand: add(S, [0.56, -0.82]), open: true };
    }
    r.face = { eyes: "huge", mouth: "drop", jaw: Math.max(0, j), brows: [-0.15, -0.12, 0.07] };
    return r;
  },

  leanIn: (c) => {
    // leaning in with hands on the knees, peering (slow drift)
    const sway = Math.sin((TAU * c.f) / 80);
    if (c.side) {
      const r = base(c, HIP_Y - 0.24, 0.66 + 0.03 * sway);
      r.hip = [-0.2, r.hip[1]];
      r.legN = { foot: [-0.02, 0], knee: [0.24, 0.68] };
      r.legF = { foot: [0.14, 0], knee: [0.36, 0.7] };
      r.armN = { hand: [0.3, 0.86], pref: [0, -1] };
      r.armF = { hand: [0.42, 0.88], behind: true };
      r.head.off = add(r.head.off, [0.02, 0.05]);
      r.head.tilt = -0.24;
      r.head.gaze = [0.03, 0.0];
      return r;
    }
    const r = base(c, HIP_Y - 0.22, 0.6 + 0.03 * sway);
    r.legN = { foot: [-0.24, 0], knee: [-0.36, 0.64], front: true };
    r.legF = { foot: [0.24, 0], knee: [0.36, 0.64], front: true };
    r.armN = { hand: [-0.34, 0.8], pref: [-1, -0.2] };
    r.armF = { hand: [0.34, 0.8], pref: [1, -0.2] };
    r.head.off = add(r.head.off, [0.02 * sway, -0.06]);
    r.head.gaze = [0, 0.02];
    return r;
  },

  proudArms: (c) => {
    // one-shot 0-8: arms thrown wide (palms up) showing off the lab, chest out; then holds
    const f = c.f;
    const out = easeBack(f / 8);
    const br = Math.sin((TAU * f) / 90);
    const r = base(c, HIP_Y, -0.06 * out);
    r.breath = 0.02 * br;
    const S = S_(r);
    if (c.side) {
      r.armN = { hand: lerpP(add(S, [-0.1, -0.95]), add(S, [0.64, 0.34 + 0.02 * br]), out), pref: [-0.2, -1], mitt: out > 0.5 ? { rot: 1.0 } : null };
      r.armF = { hand: lerpP(add(S, [0.1, -0.98]), add(S, [-0.5, 0.3]), out), pref: [0.3, -1], mitt: out > 0.5 ? { rot: -0.6 } : null, behind: true };
      r.head.tilt = -0.08 * out;
    } else {
      for (const sgn of [-1, 1]) {
        const arm: ArmR = {
          hand: lerpP(add(S, [sgn * 0.46, -1.0]), add(S, [sgn * 0.94, 0.3 + 0.02 * br]), out),
          elbow: lerpP(add(S, [sgn * 0.5, -0.5]), add(S, [sgn * 0.7, -0.1]), out),
          mitt: out > 0.5 ? { rot: sgn * 0.75 } : null,
        };
        if (sgn < 0) r.armN = arm;
        else r.armF = arm;
      }
      r.face = { lift: 0.025 * out };
    }
    return r;
  },

  readLetter: (c) => {
    // typed letter in both hands, reading (seated if seatHeight)
    const sway = Math.sin((TAU * c.f) / 70);
    const r = c.flexSeat ? seatedBase(c, 0.1) : base(c, HIP_Y, 0.03);
    r.breath = Math.sin((TAU * c.f) / 96) * 0.012;
    const S = S_(r);
    if (c.side) {
      const C = add(S, [0.52, -0.18 + 0.01 * sway]);
      r.armN = { hand: add(C, [-0.08, -0.13]), pref: [-0.3, -1] };
      r.armF = { hand: add(C, [0.06, -0.11]), behind: true };
      r.props.push({ kind: "typed", at: C, rot: 0.08, sq: 0.6 });
      r.head.tilt = 0.12;
      r.head.gaze = [0.02, 0.03];
    } else {
      const C: Pt = [0.02, S[1] - 0.3 + 0.01 * sway];
      r.armN = { hand: add(C, [-0.18, -0.12]), pref: [-1, -0.6] };
      r.armF = { hand: add(C, [0.18, -0.12]), pref: [1, -0.6] };
      r.props.push({ kind: "typed", at: C, rot: 0.03 * sway });
      r.head.tilt = 0.04 * sway;
      r.head.gaze = [0, 0.04];
    }
    return r;
  },

  tossLetter: (c) => {
    // one-shot: shrug 0-5, crumples the letter 4-9, flicks it over the shoulder (TOSS_RELEASE), ball flies off
    const f = c.f;
    const shrug = easeBack(f / 5) * (1 - 0.6 * ease((f - 16) / 8));
    const crumple = clamp01((f - 4) / 5);
    const flick = ease((f - 6) / 3);
    const back = ease((f - 11) / 6);
    const r = c.flexSeat ? seatedBase(c, 0.06) : base(c, HIP_Y, -0.02);
    r.head.off = add(r.head.off, [0, -0.06 * shrug]);
    r.head.tilt = (c.side ? -0.05 : 0.1) * shrug;
    r.breath = 0.02 * shrug;
    const S = S_(r);
    const C: Pt = c.side ? add(S, [0.4, -0.32]) : [0.24, S[1] - 0.42];
    const over: Pt = c.side ? add(S, [-0.12, 0.62]) : add(S, [0.4, 0.62]);
    const rest: Pt = c.side ? add(S, [0.1, -0.95]) : add(S, [0.5, -0.92]);
    const hand = f < TOSS_RELEASE ? lerpP(C, over, flick) : lerpP(over, rest, back);
    if (c.side) {
      r.armN = { hand, pref: [-0.2, -1] };
      r.armF = { hand: lerpP(add(S, [0.12, -0.98]), add(S, [0.4, -0.36]), shrug), mitt: shrug > 0.5 ? { rot: 1.4 } : null, behind: true };
    } else {
      r.armF = { hand, pref: [1, -0.4] };
      r.armN = {
        hand: lerpP(add(S, [-0.46, -1.0]), add(S, [-0.8, -0.4]), shrug),
        elbow: lerpP(add(S, [-0.5, -0.5]), add(S, [-0.5, -0.5]), shrug),
        mitt: shrug > 0.5 ? { rot: -1.25 } : null,
      };
    }
    if (f < TOSS_RELEASE) {
      if (crumple < 0.6) r.props.push({ kind: "typed", at: add(hand, [0.02, 0.17 * (1 - crumple)]), rot: -0.1 + crumple, s: 1 - 0.8 * crumple, layer: "mid" });
      else r.props.push({ kind: "paperBall", at: add(hand, [0.0, 0.06]), rot: f * 0.6, layer: "front" });
    } else {
      const t = (f - TOSS_RELEASE) / 10;
      if (t < 1.2) {
        const dir = c.side ? -1 : 1;
        r.props.push({ kind: "paperBall", at: add(over, [dir * 1.4 * t, 0.12 + 0.9 * t - 1.5 * t * t]), rot: f * 0.7, s: 1 - 0.25 * t, layer: "front" });
      }
    }
    return r;
  },

  lowerDome: (c) => {
    // both hands lower a bell jar over the table 0-DOME_END (the jar is the set's)
    const k = ease(c.f / DOME_END);
    const r = base(c, HIP_Y, 0.04 + 0.22 * k);
    r.breath = Math.sin((TAU * c.f) / 96) * 0.01;
    const hy = lerp((c.tableH + 0.62) / c.m, (c.tableH + 0.3) / c.m, k);
    const hw = 0.18 / c.m;
    if (c.side) {
      const hx = (0.42 + 0.18) / c.m;
      r.armN = { hand: [hx - 0.1, hy], pref: [-0.3, -1], mitt: { rot: 0.15, s: 0.9 } };
      r.armF = { hand: [hx + 0.14, hy + 0.02], pref: [-0.3, -1], mitt: { rot: 0.3, s: 0.85 }, behind: true };
      r.head.tilt = 0.12 * k;
      r.head.gaze = [0.02, 0.02 + 0.02 * k];
    } else {
      r.armN = { hand: [-hw, hy], pref: [-1, -0.5], mitt: { rot: 0.2, s: 0.95 } };
      r.armF = { hand: [hw, hy], pref: [1, -0.5], mitt: { rot: -0.2, s: 0.95 } };
      r.head.off = add(r.head.off, [0, -0.04 * k]);
      r.head.gaze = [0, 0.02 + 0.03 * k];
    }
    return r;
  },

  sternArms: (c) => {
    // arms crossed, chin up, stern brows + tight mouth
    const r = P.armsCrossed(c);
    r.head.tilt = c.side ? -0.05 : 0.0;
    r.face = { brows: [0.06, -0.03, -0.005], mouth: "tight" };
    return r;
  },

  thinkSpoon: (c) => {
    // bent spoon held up at eye level (carry spoon = straight), other hand on the chin
    const sway = Math.sin((TAU * c.f) / 80);
    const r = base(c, HIP_Y, 0.03);
    r.breath = Math.sin((TAU * c.f) / 96) * 0.012;
    const k = c.hk;
    const S = S_(r);
    r.head.tilt = (c.side ? -0.04 : 0.08) + 0.02 * sway;
    const Hc = headOf(r, k);
    const bend = c.carry === "spoon" ? c.bend : 1;
    if (c.side) {
      const hand = add(Hc, [0.56 * k, -0.44 * k + 0.01 * sway]);
      r.armN = { hand, pref: [-0.2, -1] };
      r.armF = { hand: add(Hc, [0.24 * k, -0.47 * k]), elbow: add(S, [0.34, -0.6]) };
      r.props.push({ kind: "spoon", at: hand, rot: -0.12, data: bend, layer: "mid" });
      r.head.gaze = [0.03, 0.0];
    } else {
      const hand: Pt = [-0.6, Hc[1] - 0.3 + 0.01 * sway];
      r.armN = { hand, pref: [-1, -0.6] };
      r.armF = { hand: add(Hc, [0.1 * k, -0.5 * k]), elbow: add(S, [0.3, -0.66]) };
      r.props.push({ kind: "spoon", at: hand, rot: -0.1, data: bend, layer: "mid" });
      r.head.turnAdd = -0.22;
      r.head.gaze = [-0.035, 0.0];
    }
    return r;
  },

  sitSmirk: (c) => {
    // seated (high-back chair), fingers steepled with a slow tap; carry photos: shows two photos
    const r = seatedBase(c, -0.02);
    r.breath = Math.sin((TAU * c.f) / 100) * 0.012;
    const S = S_(r);
    const tap = Math.max(0, Math.sin((TAU * c.f) / 30)) * 0.025;
    r.head.tilt = c.side ? -0.03 : 0.05;
    if (c.carry === "photos") {
      if (c.side) {
        const h = add(S, [0.6, -0.22]);
        r.armN = { hand: h, pref: [-0.4, -1] };
        r.armF = { hand: [0.5, c.seatY + 0.24], behind: true };
        r.props.push({ kind: "photos", at: add(h, [0.04, 0.15]), rot: 0.1, sq: 0.72 });
      } else {
        const h = add(S, [-0.62, -0.2]);
        r.armN = { hand: h, pref: [-1, -0.6] };
        r.armF = { hand: [0.46, c.seatY + 0.28], elbow: [0.64, c.seatY + 0.56] };
        r.props.push({ kind: "photos", at: add(h, [0.03, 0.17]), rot: -0.12 });
      }
      return r;
    }
    if (c.side) {
      const C = add(S, [0.44, -0.5]);
      r.armN = { hand: add(C, [-0.02, tap]), elbow: [0.32, c.seatY + 0.3], mitt: { rot: 0.85, s: 0.85 } };
      r.armF = { hand: add(C, [0.06, 0]), elbow: [0.38, c.seatY + 0.32], mitt: { rot: 0.6, s: 0.8 }, behind: true };
    } else {
      const y = S[1] - 0.52;
      r.armN = { hand: [-0.085, y + tap], elbow: [-0.62, c.seatY + 0.44], mitt: { rot: 0.42, s: 0.85 } };
      r.armF = { hand: [0.085, y], elbow: [0.62, c.seatY + 0.44], mitt: { rot: -0.42, s: 0.85 } };
    }
    return r;
  },

  cardFlick: (c) => {
    // hand up beside the face 0-8, a playing card pops between the fingers at CARD_APPEAR (+ sparkle)
    const f = c.f;
    const up = easeBack(f / 8);
    const pop = easeBack((f - CARD_APPEAR) / 4);
    const r = c.flexSeat ? seatedBase(c, 0.0) : base(c, HIP_Y, -0.02);
    r.breath = Math.sin((TAU * f) / 96) * 0.012;
    const k = c.hk;
    const S = S_(r);
    const Hc = headOf(r, k);
    let hand: Pt;
    if (c.side) {
      hand = lerpP(add(S, [0.12, -0.9]), add(Hc, [0.44 * k, -0.24 * k]), up);
      r.armN = { hand, pref: [0.2, -1] };
      if (!c.flexSeat) r.armF = fistOnHip(c, 1, true);
    } else {
      hand = lerpP(add(S, [0.46, -1.0]), add(Hc, [0.66 * k, -0.26 * k]), up);
      r.armF = { hand, pref: [1, -0.6] };
      r.armN = c.flexSeat ? { hand: [-0.34, c.seatY + 0.26], elbow: [-0.62, c.seatY + 0.56] } : fistOnHip(c, -1);
    }
    if (f >= CARD_APPEAR) {
      const at = add(hand, [0.05, 0.18]);
      r.props.push({ kind: "card", at, rot: 0.28, s: Math.max(0.05, pop), layer: "mid" });
      if (f < CARD_APPEAR + 16) r.props.push({ kind: "sparkle", at, data: f, layer: "front" });
    }
    r.head.tilt = 0.05 * up;
    r.head.gaze = [0.02, 0];
    return r;
  },

  typing: (c) => {
    // seated at the typewriter, hands bouncing on the keys (TYPE_CYCLE)
    const r = seatedBase(c, 0.16);
    r.breath = Math.sin((TAU * c.f) / 90) * 0.01;
    const ty = tableY(c);
    const ph = (TAU * c.f) / TYPE_CYCLE;
    const tapN = Math.max(0, Math.sin(ph)) * 0.05;
    const tapF = Math.max(0, Math.sin(ph + Math.PI)) * 0.05;
    const ky = ty + 0.12 / c.m;
    const drift = 0.03 * Math.sin((TAU * c.f) / 37);
    if (c.side) {
      const kx = tableX(c) + 0.16 / c.m;
      r.armN = { hand: [kx + drift, ky + tapN], pref: [-0.3, -1] };
      r.armF = { hand: [kx + 0.1 - drift, ky + tapF], behind: true };
      r.head.tilt = 0.1;
      r.head.gaze = [0.02, 0.03];
    } else {
      r.armN = { hand: [-0.17 + drift, ky + tapN], pref: [-1, -0.3] };
      r.armF = { hand: [0.17 + drift, ky + tapF], pref: [1, -0.3] };
      r.head.off = add(r.head.off, [0, -0.04]);
      r.head.gaze = [0, 0.04];
    }
    return r;
  },

  podiumAsk: (c) => {
    // at the podium (hands on the top), turns + open hand toward screen-right 0-ASK_END (mirror = left)
    const f = c.f;
    const g = easeBack(f / ASK_END);
    const r = base(c, HIP_Y, 0.02);
    r.breath = Math.sin((TAU * f) / 96) * 0.012;
    const S = S_(r);
    const py = c.tableH / c.m + 0.04;
    if (c.side) {
      r.armN = { hand: lerpP([0.5, py], add(S, [0.84, -0.1]), g), pref: [-0.2, -1], mitt: g > 0.5 ? { rot: 1.45 } : null };
      r.armF = { hand: [0.56, py], behind: true };
    } else {
      r.armF = { hand: lerpP([0.26, py], add(S, [0.98, -0.16]), g), pref: [1, -0.4], mitt: g > 0.5 ? { rot: 1.35 } : null };
      r.armN = { hand: [-0.26, py], pref: [-1, -0.4] };
      r.head.turnAdd = 0.45 * g;
      r.head.gaze = [0.04 * g, 0];
    }
    r.head.tilt = 0.04 * g;
    return r;
  },

  flashPhoto: (c) => {
    // press camera raised to the eye 0-8, flash FLASH_AT..+4 (HDR glow), small kick
    const f = c.f;
    const up = ease(f / 8);
    const flash = f >= FLASH_AT && f < FLASH_AT + 5 ? 1 - (f - FLASH_AT) / 5 : 0;
    const kick = f >= FLASH_AT && f < FLASH_AT + 4 ? Math.sin(((f - FLASH_AT) / 4) * Math.PI) * 0.03 : 0;
    const r = c.flexSeat ? seatedBase(c, 0.06) : base(c, HIP_Y, 0.02);
    r.breath = Math.sin((TAU * f) / 96) * 0.01;
    const k = c.hk;
    const S = S_(r);
    const Hc = headOf(r, k);
    if (c.side) {
      const cam = lerpP(add(S, [0.42, -0.55]), add(Hc, [0.44 * k, -0.04 * k + kick]), up);
      r.armN = { hand: add(cam, [-0.08, -0.13]), pref: [-0.4, -1] };
      r.armF = { hand: add(cam, [0.1, -0.11]), behind: true };
      r.props.push({ kind: "pressCamera", at: cam, data: 1, flash, layer: "mid" });
    } else {
      const cam = lerpP([0, S[1] - 0.62], add(Hc, [0.04, -0.1 * k + kick]), up);
      r.armN = { hand: add(cam, [-0.25, -0.06]), pref: [-1, -0.6] };
      r.armF = { hand: add(cam, [0.25, -0.04]), pref: [1, -0.6] };
      r.props.push({ kind: "pressCamera", at: cam, data: 0, flash, layer: "mid" });
    }
    return r;
  },

  takeNotes: (c) => {
    // scribbling on a spiral notepad (pencil zigzags, new line every 40 f); seated if seatHeight
    const f = c.f;
    const r = c.flexSeat ? seatedBase(c, 0.12) : base(c, HIP_Y, 0.04);
    r.breath = Math.sin((TAU * f) / 96) * 0.01;
    const S = S_(r);
    const scrib = Math.sin((TAU * f) / 5) * 0.035;
    const line = cyc(f, 40);
    if (c.side) {
      const pad = add(S, [0.44, -0.52]);
      r.armN = { hand: add(pad, [-0.06, -0.13]), pref: [-0.4, -1] };
      const ph = add(pad, [-0.05 + 0.12 * line + scrib * 0.5, 0.06 + 0.02 * scrib]);
      r.armF = { hand: ph, pref: [-0.4, -1] };
      r.props.push({ kind: "notepad", at: pad, rot: 0.15, data: f, sq: 0.6, layer: "mid" });
      r.props.push({ kind: "pencil", at: ph, rot: -0.5, layer: "front" });
      r.head.tilt = 0.14;
      r.head.gaze = [0.02, 0.04];
    } else {
      const pad: Pt = [-0.12, S[1] - 0.6];
      r.armN = { hand: add(pad, [-0.13, -0.13]), pref: [-1, -0.5] };
      const ph = add(pad, [-0.06 + 0.16 * line + scrib, 0.05 + 0.025 * Math.cos((TAU * f) / 5) - 0.1 * line]);
      r.armF = { hand: ph, pref: [1, -0.5] };
      r.props.push({ kind: "notepad", at: pad, rot: -0.1, data: f, layer: "mid" });
      r.props.push({ kind: "pencil", at: ph, rot: -0.6, layer: "front" });
      r.head.tilt = 0.08;
      r.head.gaze = [-0.01, 0.045];
    }
    return r;
  },

  showSpoon: (c) => {
    // spoon held up at eye level (Character bend / carry bentSpoon), other palm presenting
    const sway = Math.sin((TAU * c.f) / 70);
    const r = base(c, HIP_Y, -0.03);
    r.breath = Math.sin((TAU * c.f) / 96) * 0.012;
    const k = c.hk;
    const S = S_(r);
    const Hc = headOf(r, k);
    const bend = spoonBend(c);
    let hand: Pt;
    if (c.side) {
      hand = add(Hc, [0.56 * k, -0.44 * k + 0.01 * sway]);
      r.armN = { hand, pref: [0, -1] };
      r.armF = { hand: add(S, [0.26, -0.62]), elbow: add(S, [-0.04, -0.55]), behind: true };
      r.head.gaze = [0.03, 0];
    } else {
      hand = [0.62, Hc[1] - 0.42 + 0.01 * sway];
      r.armF = { hand, pref: [1, -0.6] };
      r.armN = { hand: add(S, [-0.64, -0.52]), pref: [-1, -0.4], mitt: { rot: -1.15 } };
      r.head.turnAdd = 0.16;
      r.head.gaze = [0.03, -0.005];
    }
    r.props.push({ kind: "spoon", at: hand, rot: 0, data: bend, layer: "mid" });
    if (bend > 0.97) r.props.push({ kind: "sparkle", at: add(hand, [0.12, SPOON_LEN_M / c.m - 0.08]), data: c.f, layer: "front" });
    return r;
  },

  bow: (c) => {
    // showman bow: down 0-10, hold, up 24-34 while the other arm sweeps out "ta-da", then holds
    const f = c.f;
    const [b0, b1, b2] = BOW_FRAMES;
    const d = f < b1 ? ease(f / b0) : 1 - ease((f - b1) / (b2 - b1));
    const ta = ease((f - b1) / (b2 - b1));
    const r = base(c, HIP_Y - 0.04 * d, 0.85 * d);
    r.breath = f > b2 ? Math.sin((TAU * f) / 90) * 0.014 : 0;
    const S = S_(r);
    if (c.side) {
      r.armN = { hand: add(S, [0.12 + 0.2 * d, -0.62]), elbow: add(S, [0.02, -0.5]), mitt: { rot: 1.4, s: 0.9 } };
      r.armF = { hand: add(S, [-0.5 - 0.1 * d, 0.1 + 0.3 * ta]), pref: [0.3, -1], open: true, behind: true };
      r.head.tilt = 0.25 * d;
    } else {
      r.armN = { hand: [0.12, HIP_Y + 0.44 - 0.1 * d], elbow: [-0.52, HIP_Y + 0.72 - 0.1 * d], mitt: { rot: 1.25, s: 0.9 } };
      r.armF = { hand: add(S, [0.98, -0.34 + 0.6 * ta]), pref: [1, -0.3], mitt: { rot: 1.25 - 0.55 * ta } };
      r.head.off = add(r.head.off, [0, -0.32 * d]);
    }
    if (d > 0.5) r.face = { eyes: "soft" };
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
  strut: STRUT_CYCLE,
  squeezeLemon: SQUEEZE_CYCLE,
  rubFace: RUB_CYCLE,
  holdUpLemon: 0,
  selfie: 0,
  admirePhoto: 24,
  shrug: 0,
  lookUpCam: 60,
  thumbsUp: 0,
  skipBag: SKIP_CYCLE,
  escorted: WALK_CYCLE,
  sitWatch: 90,
  outraged: 0,
  jawDrop: 0,
  handsUpScared: 0,
  escort: WALK_CYCLE,
  armsCrossed: 96,
  pointRemote: 0,
  readPaper: 60,
  laugh: 10,
  think: 80,
  pointBoard: 30,
  proud: 90,
  presentCheck: 90,
  stepOut: 0,
  coolWalk: COOL_CYCLE,
  mystic: 144,
  stareSpoon: SPOON_RUB_CYCLE,
  handsOver: 40,
  wink: 0,
  strain: 0,
  leanMic: 0,
  deadpan: 0,
  stunned: 0,
  leanIn: 80,
  proudArms: 0,
  readLetter: 70,
  tossLetter: 0,
  lowerDome: 0,
  sternArms: 96,
  thinkSpoon: 80,
  sitSmirk: 30,
  cardFlick: 0,
  typing: TYPE_CYCLE,
  podiumAsk: 0,
  flashPhoto: 0,
  takeNotes: 40,
  showSpoon: 70,
  bow: 0,
};
