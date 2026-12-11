// World anchor positions (metres, Y up). Floor / ground contact points unless noted.
// "faces" = which way a character standing there looks (cards are billboards; use `facing` to match).
export type Anchors = Record<string, [number, number, number]>;

/**
 * APT = Apartment (floor y=0, ceiling 2.6, back wall z=-2.6 with the front door + blinds window,
 * left wall x=-3.6 with sink + mirror, right wall x=3.6 with the couch; open toward +Z).
 * - counter:     centre of the kitchen ISLAND top (y=0.92): cutting board, lemon halves, juicer, bowl of lemons.
 * - cookStand:   floor point behind the island; Wheeler faces +Z (camera), island + lemons in the foreground.
 * - mirrorStand: floor point in front of the sink; faces -X toward the mirror on the left wall.
 * - mirror:      centre of the mirror glass (0.64 x 0.82 m, faces +X). Use `mirrorCam` to hide it for a mirror-POV camera.
 * - couchSit:    floor point under the middle seat of the couch (faces -X). Seat height 0.44 (saggy).
 * - tv:          centre of the CRT screen (turned 0.55 rad from +Z toward +X, i.e. toward the couch).
 * - tvBase:      floor point of the TV stand (info).
 * - door:        floor point just inside the front door (door in the back wall, x -0.1..0.8, 2.05 high).
 * - doorOutside: floor point on the outside walkway in front of the door (faces -Z = away from the door).
 * - ceilingLamp: centre of the glowing glass bowl of the hero ceiling lamp (bottom finial at y~2.05).
 * - selfieStand: floor point under/beside the lamp for the selfie (face +X; the lamp is ~0.55 m ahead, above).
 * - window:      centre of the blinds window (info). policeCar: centre of the lot police car (y = lot -0.15).
 */
export const APT: Anchors = {
  counter: [-1.65, 0.92, -0.45],
  cookStand: [-1.65, 0, -1.3],
  mirrorStand: [-2.6, 0, -1.15],
  mirror: [-3.5, 1.6, -1.15],
  couchSit: [2.95, 0, -1.0],
  tv: [1.82, 0.85, -1.86],
  tvBase: [1.75, 0, -2.1],
  door: [0.35, 0, -2.2],
  doorOutside: [0.35, 0, -3.7],
  ceilingLamp: [0.9, 2.25, -0.4],
  selfieStand: [0.35, 0, -0.4],
  window: [2.9, 1.5, -2.6],
  policeCar: [0.6, -0.15, -7.6],
};

// Security camera geometry (shared by Bank.tsx and the anchors below).
export const CCTV_PLATE: [number, number, number] = [-5.2, 3.6, -2.6]; // wall plate on the left wall
export const CCTV_NORMAL: [number, number, number] = [1, 0, 0];
export const CCTV_AIM: [number, number, number] = [-3.33, 1.3, -0.51]; // where the housing points
const cctvLens = (): [number, number, number] => {
  const head = [CCTV_PLATE[0] + 0.5, CCTV_PLATE[1] - 0.06, CCTV_PLATE[2]];
  const d = [CCTV_AIM[0] - head[0], CCTV_AIM[1] - head[1], CCTV_AIM[2] - head[2]];
  const l = Math.hypot(d[0], d[1], d[2]);
  const k = 0.42 / l;
  return [
    +(head[0] + d[0] * k).toFixed(3),
    +(head[1] + d[1] * k - 0.03).toFixed(3),
    +(head[2] + d[2] * k).toFixed(3),
  ];
};

/**
 * BANK = Bank lobby (both variants share the layout). Floor y=0, ceiling 4.6, left wall x=-5.2,
 * right wall x=5.2, front wall z=4.6 (glass doors at x -0.95..0.95), teller counter front z=-3.2
 * (counter top y=1.12, glass partition up to 2.55), back wall z=-5.4 behind the tellers.
 * - entrance:   floor point just inside the front doors (faces -Z into the lobby).
 * - lobbyStand: floor point where he stops below the security camera (2.5 m away horizontally, 3.5 m up,
 *               toward the left-back corner; CCTV pitch ~38 deg so the POV does not squash the card).
 * - cctv:       the security camera LENS (POV camera position). cctvMount: wall plate. cctvAim: where it points.
 * - teller:     floor point of the teller behind window 2 (faces +Z).
 * - tellerFront: customer floor point in front of window 2 (faces -Z).
 * - counterTop: deal-tray point on the counter at window 2 (y=1.12).
 * - clock:      centre of the big wall clock (back wall, r=0.55).
 * - doorsOutside: floor point just outside the doors (info).
 */
export const BANK: Anchors = {
  entrance: [0, 0, 3.9],
  lobbyStand: [-3.33, 0, -0.51],
  cctv: cctvLens(),
  cctvMount: CCTV_PLATE,
  cctvAim: CCTV_AIM,
  teller: [-0.4, 0, -4.25],
  tellerFront: [-0.4, 0, -2.7],
  counterTop: [-0.4, 1.12, -3.55],
  clock: [-0.4, 3.75, -5.35],
  doorsOutside: [0, 0, 5.4],
};

/**
 * BANKST = BankStreet (Pittsburgh, sunny). Bank facade at z=0 facing +Z, x -5.6..5.6. Steps from the
 * sidewalk (y=0) up to a landing (y=0.45) at z 0..0.9; doors in the facade at x=0. Sidewalk z 0..5.2,
 * road z 5.4..12.4 (y=-0.14). East of the bank (x>7) the street opens to the riverfront: river,
 * the yellow arch bridge and green hills (look toward +X/-Z).
 * - door:     landing floor point right in front of the doors (y=0.45). Faces +Z when coming out.
 * - walkFrom: sidewalk point EAST of the bank (riverfront side) where the strut starts; he walks toward -X,
 *             i.e. toward a camera that looks east, with the bridge behind him.
 * - walkTo:   sidewalk point at the foot of the steps (then up to `door`).
 * - steps:    foot of the steps (y=0, centre). stepTop: top step edge (y=0.45).
 * - bridge:   apex of the bridge arch (far away, world position, for look-at).
 * - newsBox / lamp: props (info).
 */
export const BANKST: Anchors = {
  door: [0, 0.45, 0.45],
  walkFrom: [8.5, 0, 3.4],
  walkTo: [0.6, 0, 2.6],
  steps: [0, 0, 2.15],
  stepTop: [0, 0.45, 0.95],
  bridge: [128, 33, -25],
  newsBox: [-3.3, 0, 4.4],
  lamp: [3.6, 0, 4.7],
};

// ---------------------------------------------------------------- World B sets (values owned by World B,
// re-exported from its files so they never drift; docs copied from B_EXPORTS.md).
/**
 * POLICE (floor y=0, back wall z=-2 with the one-way mirror, steel table centred on the origin, open toward +Z)
 * - tableTop:       centre of the steel table top (y=0.76). Put the hero Lemon here.
 * - suspectSeat:    floor under Wheeler's chair behind the table, facing +Z. Seat height 0.47.
 * - detectiveStand: detective at the table's left end (screen left); the TV is screen right.
 * - tv:             centre of the TV screen on the AV cart (screen right). It faces Wheeler and is angled toward +Z.
 * - lamp:           bottom rim of the hanging lamp shade (info).
 * - mirror:         centre of the one-way mirror (info).
 */
export { POLICE_ANCHORS as POLICE } from "./PoliceRoom";

/**
 * OFFICE (floor y=0, back wall z=-2.2, open toward +Z). Back wall, left to right: bookcase, chalkboard,
 * diploma/poster/clock, window + desk, filing cabinet.
 * - board:       centre of the chalkboard surface (board 1.75 x 1.45 m, y 0.895..2.345).
 * - boardStand1: just left of the board (screen left); points at the peak (facing 1).
 * - boardStand2: just right of the board (screen right); keeps the curve's tail clear (facing -1 or 0).
 * - deskSeat:    floor under the desk chair, behind the desk, facing +Z. Seat 0.5. The desk hides the legs (frontOffset 0).
 * - readStand:   standing at the desk's left end, reading the newspaper.
 * - desk:        desk top centre (y=0.76).
 * - window:      centre of the window glass (info).
 */
export { OFFICE_ANCHORS as OFFICE } from "./Office";
