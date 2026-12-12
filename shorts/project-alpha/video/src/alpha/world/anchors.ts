// World anchor positions (metres, Y up). Floor / ground contact points unless noted.
// "faces" = which way a character standing there looks (cards are billboards; use `facing` to match).
export type Anchors = Record<string, [number, number, number]>;

// ================================================================ CAMPUS
/**
 * CAMPUS = 1979 university quad, sunny autumn afternoon (sun from the front-right).
 * Main building facade at z=-7 facing +Z: central collegiate-Gothic tower (x -3.2..3.2, 19 m, pointed stone
 * arch entrance at x=0, carved "UNIVERSITY" band, clock) and red-brick wings to x=+-17.
 * Stone steps: landing y=1.0 (z -7..-5.9), five 0.2 m risers / four 0.42 m treads down to the plaza (y=0) at z=-4.22.
 * Plaza z -4.22..-0.6, granite curb at z=-0.6, drive (road y=-0.12) z -0.6..4.6 running along X, lawn beyond.
 * - steps:    top-step centre (landing front edge), y=1.0.
 * - giver:    millionaire for the check (screen left), on the landing, faces +Z.
 * - receiver: professor for the check (screen right), on the landing, faces +Z.
 * - limoFrom: limo centre (road level) where it enters from screen right (+X, out of shot for the s01 cams).
 * - limoTo:   limo centre when parked in front of the steps. The limo heads -X (nose screen left).
 * - limoDoor: floor point (road) beside the opened rear door on the camera (+Z) side; he steps out facing +Z.
 * - sign:     the stone "UNIVERSITY" monument sign on the lawn left of the plaza (front face centre, faces +Z).
 * - arch:     centre of the arch entrance opening (info, y=2.9). checkMid: midpoint between giver/receiver hands (info).
 * - plaza:    plaza centre at the foot of the steps (info). archDoors: floor point inside the arch (info).
 */
export const CAMPUS: Anchors = {
  steps: [0, 1.0, -6.0],
  giver: [-0.72, 1.0, -6.35],
  receiver: [0.72, 1.0, -6.35],
  limoFrom: [17, -0.12, 1.3],
  limoTo: [0.8, -0.12, 1.3],
  limoDoor: [1.95, -0.12, 2.65],
  sign: [-5.2, 0.55, -2.0],
  arch: [0, 2.9, -7.0],
  archDoors: [0, 1.0, -7.4],
  checkMid: [0, 2.1, -6.2],
  plaza: [0, 0, -2.4],
};

/** CAMPUS geometry constants used by Campus.tsx (and handy for cameras). */
export const CAMPUS_DIMS = {
  FACADE_Z: -7.0,
  LANDING_Y: 1.0,
  LANDING_Z0: -5.9, // landing front edge
  STEP_H: 0.2,
  STEP_D: 0.42,
  STEPS: 4, // treads (5 risers)
  PLAZA_Z1: -0.6, // curb line
  ROAD_Y: -0.12,
  ROAD_Z1: 4.6,
};

// ================================================================ LAB
/** LAB geometry constants used by Lab.tsx. */
export const LAB_DIMS = {
  X0: -3.6,
  X1: 3.6,
  BACK: -3.5,
  FRONT: 4.6,
  H: 3.0,
  HALL_Z: -6.0, // far wall of the hallway
  HALL_X0: -8.0,
  HALL_X1: 3.6,
  HALL_H: 2.75,
  DOOR_X: -2.6,
  DOOR_W: 1.0,
  DOOR_H: 2.15,
  TABLE_Y: 0.78,
  SEAT: 0.46, // subject chair seat height
};

/**
 * LAB = "PSYCHICAL RESEARCH LAB". Floor y=0, ceiling 3.0, back wall z=-3.5 (door left, equipment bench +
 * neon sign centre, mainframe right), left wall x=-3.6 (window, desk, bin, filing cabinet, bookshelf),
 * right wall x=3.6 (blackboard "ESP? PK?", clock), open toward +Z. Hallway behind the back wall (z -3.62..-6,
 * lockers both sides, notice board opposite the door).
 * - door:         floor point just inside the door (x=-2.6). Faces +Z when entering.
 * - doorInside:   where the teens stop after entering (Steve; put Mike ~0.75 m to his right, +X). Faces +Z.
 * - doorOutside:  floor point in the hallway right outside the door (info).
 * - table:        hero table-top centre (y=0.78). Table 1.9 x 0.85 m.
 * - spoon:        hero spoon (its neck/bend point) lying on the table, front centre. Handle toward -X.
 * - fuseBox:      base centre of the sealed glass fuse box on the table (box 0.32 x 0.24 x 0.26; meter to its right).
 * - polaroid:     foot of the little Polaroid tripod on the table (left end).
 * - subjectSeat:  floor under the orange subject chair behind the table, faces +Z. Seat height LAB_DIMS.SEAT = 0.46.
 * - subjectStand: standing spot behind the table right behind the fuse box (Mike, handsOver), faces +Z.
 * - scientist1:   stands behind-left of the table, watching (faces +Z / slightly right).
 * - scientist2:   stands behind-right of the table, watching (faces +Z / slightly left).
 * - profStand:    professor in front of the table for "proudArms" (s04), faces +Z.
 * - teen1/teen2:  Steve / Mike side by side in front of the table (s08 "powers"), face +Z.
 * - domeStand:    professor beside the table (left end) when lowering the bell jar, faces +X/+Z.
 * - desk:         professor's desk top centre (y=0.76) against the left wall.
 * - deskStand:    professor standing beside the desk (s20 letter toss / s28 lesson), faces +Z. The bin is behind him.
 * - bin:          waste-paper bin floor centre (rim y=0.41, radius 0.16).
 * - sign:         centre of the neon "PSYCHICAL RESEARCH LAB" sign (2.75 x 0.82 m) on the back wall.
 * - hallStand1/2: Steve / Mike in the hallway just outside the door (s15), facing the door (+Z). The s15 camera stands
 *                behind them further down the hallway and looks +Z at the door, so they read from behind / 3/4.
 * - videoCam:     floor point of the 70s video camera tripod (info). deskLamp: lamp bulb (info).
 * - window/blackboard: centres (info). tapeLine: strict floor tape line (z). noTouchSign: easel sign floor point.
 */
export const LAB: Anchors = {
  door: [-2.6, 0, -3.2],
  doorInside: [-2.35, 0, -1.75],
  doorOutside: [-2.6, 0, -4.3],
  table: [0.3, 0.78, 0],
  spoon: [0.32, 0.78, 0.2],
  fuseBox: [0.78, 0.78, -0.06],
  polaroid: [-0.72, 0.78, 0.2],
  subjectSeat: [0.3, 0, -0.66],
  subjectStand: [0.82, 0, -0.66],
  scientist1: [-0.85, 0, -1.05],
  scientist2: [1.55, 0, -1.05],
  profStand: [0.3, 0, 1.35],
  teen1: [-0.25, 0, 1.25],
  teen2: [0.85, 0, 1.25],
  domeStand: [-0.75, 0, 0.55],
  desk: [-3.2, 0.76, 1.1],
  deskStand: [-2.15, 0, 1.0],
  bin: [-2.98, 0, -0.05],
  sign: [0.62, 2.48, -3.45],
  hallStand1: [-2.95, 0, -4.6],
  hallStand2: [-2.2, 0, -4.65],
  videoCam: [1.75, 0, 1.15],
  deskLamp: [-2.85, 1.23, 1.47],
  window: [-3.6, 1.65, 1.1],
  blackboard: [3.6, 1.55, 0.3],
  tapeLine: [0.3, 0, 0.92],
  noTouchSign: [-1.35, 0, 0.75],
};

// World B anchors (Study, PressRoom, Stage) live in anchorsB.ts; re-exported here so one import covers all sets.
export {
  STUDY,
  PRESS,
  STAGE,
  PRESS_REPORTERS,
  PRESS_CHAIRS,
  FLASH_SPOTS,
  STUDY_SEAT_Y,
  STUDY_DESK_Y,
  PRESS_SEAT_Y,
  PRESS_TABLE_Y,
} from "./anchorsB";
