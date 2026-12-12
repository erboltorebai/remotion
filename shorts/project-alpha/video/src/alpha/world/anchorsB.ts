// World B anchors + tints (Study, PressRoom, Stage). Metres, Y up, floor y=0 unless noted.
// Every set is open toward +Z (put cameras at +Z looking toward -Z unless a shot says otherwise).
import type { V3 } from "./toon";
import { flashSum } from "./fxB";

/** Seat heights (pass as Character `seatHeight`). */
export const STUDY_SEAT_Y = 0.48;
export const PRESS_SEAT_Y = 0.47;
export const PRESS_TABLE_Y = 0.76;
export const STUDY_DESK_Y = 0.78;

/**
 * STUDY (James Randi's magician study, night). Back wall z=-3.0, room x -3.4..3.4, ceiling 3.1.
 * Back wall, left to right: bookcases, big "THE AMAZING" poster (centre of the reveal), "SAWN IN HALF!"
 * poster + straitjacket/handcuffs on hooks, cork board with the boys' photos above the desk, "PRESTO!" poster.
 * Left wall: moonlit window with velvet drapes + "ESCAPE!" poster.
 * - chair:      floor point of the reveal swivel chair (Study `chairAt="reveal"`, default). Seat 0.48. At yaw 0 it faces +Z.
 * - typeSeat:   floor point of the chair at the desk (Study `chairAt="desk"`; s18). Seat 0.48, faces +Z, desk top 0.78.
 * - desk:       desk top centre (y 0.78).
 * - typewriter: typewriter base centre on the desk (keyboard toward the typist at -Z, paper on the +Z side).
 * - sheet:      top edge of the paper in the typewriter (sheet=0); it slides up ~0.3 m as `sheet`→1.
 * - cork:       centre of the cork board (two photos: STEVE left, MIKE right).
 * - stand:      the top-hat stand (floor point; hat crown at y~1.62, wand leans on it).
 * - crystal:    centre of the glowing crystal ball (side table right of the reveal chair).
 * - lamp:       green banker's lamp shade (on the desk, left).
 * - poster:     centre of the big "THE AMAZING" poster behind the reveal chair.
 */
export const STUDY: Record<string, V3> = {
  chair: [-0.5, 0, -1.25],
  typeSeat: [1.95, 0, -2.22],
  desk: [1.95, STUDY_DESK_Y, -1.55],
  typewriter: [1.95, STUDY_DESK_Y, -1.5],
  sheet: [1.95, 1.17, -1.4],
  cork: [1.95, 1.78, -2.97],
  stand: [-1.35, 0, -1.5],
  crystal: [0.38, 0.98, -1.12],
  lamp: [1.38, 1.15, -1.72],
  poster: [-0.5, 2.05, -2.97],
};

/**
 * PRESS (1983 press conference, hotel function room). Blue curtain backdrop at z=-2.6, banner above the
 * table, long skirted table (top 0.76) with STEVE (left) and MIKE (right), podium screen-left.
 * Folding-chair rows face -Z (toward the table) at z = 1.0 / 1.85 / 2.7, centre aisle at x=0.
 * Rear wall z=6 (double doors, clock). TV cameras: centre aisle [0,0,4.7] and left-rear [-2.45,0,3.75]. TV lights left/right.
 * - podium:     floor point where Randi stands behind the podium (faces +Z; the boys are screen-right of him).
 * - podiumTop:  centre of the podium's mic cluster (info).
 * - seatSteve / seatMike: chair floor points behind the table, facing +Z. Seat 0.47, table 0.76.
 * - micSteve / micMike:   the mic heads (windscreens) on the table stands, just below and screen-left of each boy's mouth.
 * - cardSteve / cardMike: name-card centres (info).
 * - reporter1..6: occupied folding-chair floor points (seat 0.47, facing -Z = toward the table).
 * - photog1 / photog2:    standing photographers in the side aisles (facing the table).
 * - banner:     banner centre (2.9 x 0.56 m).
 * - tvCam:      the centre-aisle TV camera lens (info).
 */
export const PRESS: Record<string, V3> = {
  podium: [-1.2, 0, -1.42],
  podiumTop: [-1.2, 1.2, -1.0],
  seatSteve: [0.3, 0, -1.88],
  seatMike: [1.3, 0, -1.88],
  micSteve: [0.2, 0.98, -1.3],
  micMike: [1.2, 0.98, -1.3],
  cardSteve: [0.3, 0.81, -1.02],
  cardMike: [1.3, 0.81, -1.02],
  reporter1: [-0.7, 0, 1.0],
  reporter2: [0.7, 0, 1.0],
  reporter3: [1.5, 0, 1.85],
  reporter4: [-1.5, 0, 1.85],
  reporter5: [-0.7, 0, 2.7],
  reporter6: [2.3, 0, 1.0],
  photog1: [-2.95, 0, 0.55],
  photog2: [3.05, 0, 1.3],
  banner: [0.4, 2.32, -2.52],
  tvCam: [0, 1.5, 4.35],
};
/** All occupied reporter seats (seated, facing -Z). */
export const PRESS_REPORTERS: V3[] = ["reporter1", "reporter2", "reporter3", "reporter4", "reporter5", "reporter6"].map(
  (k) => PRESS[k],
);
/** All folding-chair floor points (18), for extra seated reporters. */
export const PRESS_CHAIRS: V3[] = [1.0, 1.85, 2.7].flatMap((z) => [-2.3, -1.5, -0.7, 0.7, 1.5, 2.3].map((x) => [x, 0, z] as V3));
/** Where the flashes pop (camera heights over the reporters / photographers). Flash i uses FLASH_SPOTS[(i*5+3) % n]. */
export const FLASH_SPOTS: V3[] = [
  [-2.95, 1.62, 0.6],
  [0.7, 1.28, 0.95],
  [3.05, 1.65, 1.35],
  [-1.5, 1.3, 1.8],
  [1.5, 1.32, 1.8],
  [-0.7, 1.75, 2.65],
  [2.3, 1.3, 0.95],
  [-2.2, 1.7, 2.9],
];

/**
 * STAGE (modern theatre, today). Stage deck top y=0 (z -3.2..1.8), audience floor y=-1.05 (raked rows).
 * Proscenium opening x -2.7..2.7, up to y 4.6, at z=1.2. Back curtain z=-3.0.
 * - centre:      centre-stage floor point (in the spotlight pool). Banachek stands here, faces +Z.
 * - marquee:     centre of the "BANACHEK" bulb sign (3.7 x 1.05 m), hung above the stage.
 * - audience:    floor point at the centre of the first audience row (y=-1.05). Rows every 0.95 m toward +Z,
 *                each 0.15 m higher; seated head height ~ +1.15 above each row's floor.
 * - audienceEye: a spectator's eye point just behind the last row, centre aisle (the wide from the audience).
 * - spotRig:     the spotlight source, hidden above the valance (the beam appears below y~3.8 and runs to `centre`).
 */
export const STAGE: Record<string, V3> = {
  centre: [0, 0, 0],
  marquee: [0, 3.15, -2.25],
  audience: [0, -1.05, 3.0],
  audienceEye: [0, 1.05, 9.4],
  spotRig: [0, 7.6, 0.9],
};

// ------------------------------------------------------------------ tints
/** CSS colours to multiply onto character cards (key light colour of each set/variant). */
export const B_TINTS: Record<string, string> = {
  "study:default": "#ffd7ad", // warm lamp light in a dark red room
  "study:reveal": "#ffd3b0", // at the reveal chair (picture light + crystal ball accent)
  "study:desk": "#ffe0b0", // at the desk under the banker's lamp
  "press:default": "#fff1dc", // bright TV lights + fluorescents
  "stage:dark": "#353a5c", // before the spotlight
  "stage:spot": "#fff6ee", // inside the white spotlight
  "stage:lit": "#ffe8cc", // after the marquee (warm stage wash + spot)
  "stage:audience": "#2a2638", // silhouettes in the house
};

const hex = (r: number, g: number, b: number) =>
  `#${[r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")}`;
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixHex = (a: string, b: string, t: number) => {
  const A = rgb(a);
  const B = rgb(b);
  return hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
};

/** Press tint that pops toward cold white on every flash (same envelope as PressRoom). */
export function pressTint(frame: number, flashes?: number[]): string {
  return mixHex(B_TINTS["press:default"], "#f4f8ff", flashSum(frame, flashes));
}

/** Tint for a character at centre stage, following `spot` / `marquee` (same timing as Stage). */
export function stageTint(frame: number, spot?: number, marquee?: number): string {
  const sOn = spot !== undefined && frame >= spot;
  if (!sOn) return B_TINTS["stage:dark"];
  const m = marquee !== undefined ? Math.max(0, Math.min(1, (frame - marquee) / 20)) : 0;
  return mixHex(B_TINTS["stage:spot"], B_TINTS["stage:lit"], m);
}
