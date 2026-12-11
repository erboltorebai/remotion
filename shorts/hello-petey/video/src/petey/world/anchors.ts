// World anchor positions (metres, Y up). Floor / ground contact points unless noted.
// Cards are Y billboards; "faces" tells which `facing` reads right for a typical camera.
export type Anchors = Record<string, [number, number, number]>;
type V3 = [number, number, number];

/**
 * Crusade hall layout (World A, `Stage`). The stage is at the -Z end; the audience faces -Z.
 * - Stage deck: x -10..10, z -8..0, top y = STAGE_Y (1.0). Backdrop (tinsel + sunburst) at z = -8.
 * - Runway (thrust, red carpet): x -1.6..1.6, z 0..2.6 at y 1.0; 4 steps down to the floor z 2.6..3.8.
 * - Floor seating: row r (1..18) at z = 3.6 + r, y = 0. Raked risers: rows 19..28 at z = 3.6 + r,
 *   y = 0.3 * (r - 18) (row 28: z 31.6, y 3.0). Centre aisle |x| < 1.0, side aisles |x| 8.3..9.5.
 *   Seat x: inner blocks |x| = 1.3 + 0.56 i (i 0..12), outer blocks |x| = 9.8 + 0.56 i (i 0..9).
 * - Balcony: parapet at z = 26, tiers b 1..8 at z = 26.8 + 0.95 (b - 1), y = 6.6 + 0.42 (b - 1).
 * - Walls: x = +-17.4, back wall z = 35, ceiling y = 17. Proscenium pillars at x = +-11.
 */
export const HALL = {
  STAGE_Y: 1.0,
  SEAT_H: 0.45, // folding chair seat height above its floor point
  DECK_X: 10,
  DECK_Z0: -8,
  DECK_Z1: 0,
  RUNWAY_X: 1.6,
  RUNWAY_Z: 2.6,
  STEPS_Z: 3.8,
  ROWS: 28,
  FLAT_ROWS: 18,
  RISE: 0.3,
  AISLE_X: 1.0,
  INNER_X0: 1.3,
  INNER_N: 13,
  OUTER_X0: 9.8,
  OUTER_N: 10,
  SEAT_DX: 0.56,
  BALC_Z: 26,
  BALC_Y: 6.6,
  BALC_ROWS: 8,
  BALC_DZ: 0.95,
  BALC_DY: 0.42,
  WALL_X: 17.4,
  BACK_Z: 35,
  CEIL_Y: 17,
} as const;

export const rowZ = (r: number) => 3.6 + r;
export const rowY = (r: number) => (r <= HALL.FLAT_ROWS ? 0 : HALL.RISE * (r - HALL.FLAT_ROWS));
export const balcZ = (b: number) => HALL.BALC_Z + 0.8 + HALL.BALC_DZ * (b - 1);
export const balcY = (b: number) => HALL.BALC_Y + HALL.BALC_DY * (b - 1);

/**
 * STAGE = the crusade hall.
 * - center:        Popoff's mark on stage (y = stage floor 1.0). The banner, sunburst and god-ray are centred on x = 0.
 * - stageFront:    tip of the carpeted runway (y 1.0), closest stage point to the crowd; steps lead down from here.
 * - apron:         front edge of the main deck on the centre line (y 1.0).
 * - podium:        floor point for <Podium p={STAGE.podium} /> (front centre of the deck).
 * - podiumStand:   where the speaker stands behind the podium (faces +Z, toward the crowd).
 * - ladySeat:      row 3, left aisle seat (floor point, chair seat at +SEAT_H = 0.45). Faces -Z (stage).
 * - ladyStand:     the centre aisle right next to ladySeat (she stands up into the aisle).
 * - grandpaStand:  row 5, standing in the centre aisle (right side); his empty chair is grandpaSeat.
 * - grandpaSeat:   row 5 right aisle seat (empty chair behind him).
 * - randiSeat:     back row (28, on the raked risers, y 3.0) right aisle seat; seat height +0.45.
 *                  The stage is visible over the crowd from here (rows in front sit lower).
 * - randiNeighbor: the seat next to Randi (kept empty; put a fan here if wanted).
 * - spotOrigin:    lens of the follow-spot on the balcony front (aim it with Stage `spot`).
 * - rig:           centre of the overhead light rig above stage centre (god-ray source).
 * - aisle:         centre aisle floor point between rows 1 and 2 (walk-down / crowd-side camera base).
 * - randiFront:    the seat right in front of Randi (row 27), kept empty so cameras behind him see the stage.
 */
export const STAGE: Anchors = {
  center: [0, 1.0, -2.5],
  stageFront: [0, 1.0, 2.3],
  apron: [0, 1.0, -0.15],
  podium: [0, 1.0, -0.9],
  podiumStand: [0, 1.0, -1.48],
  ladySeat: [-1.3, 0, rowZ(3)],
  ladyStand: [-0.66, 0, rowZ(3)],
  grandpaStand: [0.62, 0, rowZ(5)],
  grandpaSeat: [1.3, 0, rowZ(5)],
  randiSeat: [1.3, rowY(28), rowZ(28)],
  randiNeighbor: [1.86, rowY(28), rowZ(28)],
  spotOrigin: [-4.0, 7.9, 26.4],
  rig: [0, 10.4, -2.5],
  aisle: [0, 0, rowZ(1) + 0.5],
  randiFront: [1.3, rowY(27), rowZ(27)],
};

/** Floor points that must stay free of crowd cards (0.55 m radius) plus the seats next to the heroes. */
export const HERO_SEATS: V3[] = [STAGE.ladySeat, STAGE.ladyStand, STAGE.grandpaStand, STAGE.grandpaSeat, STAGE.randiSeat, STAGE.randiNeighbor, STAGE.randiFront];

// ---------------------------------------------------------------- World B sets (values owned by World B,
// re-exported from its files so they never drift; docs copied from B_EXPORTS.md).
/**
 * BACK = Backstage (floor y=0; folding table centred on the origin; curtain plane z~-1.55 behind, stage beyond; open toward +Z).
 * - chairSit:    floor under Elizabeth's folding chair behind the table, facing +Z. Seat height 0.46. The table (top 0.72) hides her legs: frontOffset 0.
 * - tableTop:    centre of the table top (y=0.72).
 * - mic:         centre of the mic's ball grille when it sits in the desk stand (hero aim point).
 * - transmitter: centre of the transmitter front panel. onAir: the ON AIR lamp lens. antennaTip: antenna tip (radio rings).
 * - cards:       top of the prayer-card stack.
 * - lamp:        gooseneck shade mouth (info; keep cameras at x <= 0 or it intrudes from the right).
 * - curtainGap:  centre of the glowing gap at y=1.6, on the curtain plane.
 * - chairHero:   floor point of the pushed-back empty chair in "hero" (info).
 */
export { BACK_ANCHORS as BACK } from "./Backstage";
/**
 * STUDIO (floor y=0, open toward +Z). talk: desk screen-left, guest chair screen-right, skyline behind.
 * - hostSeat:   floor under the host chair behind the desk. Seat 0.5. Desk (top 0.78) hides his legs: frontOffset 0. facing 1.
 * - guestSeat:  floor under the guest armchair, angled toward the host. Seat 0.46. facing -1.
 * - desk:       desk top centre (y=0.78).  onAir: ON AIR lightbox centre (info).
 * infomercial:
 * - infoStand:  floor where Popoff stands behind the counter (faces +Z; the 0.88 m counter hides his legs).
 * - heroBottle: base of the big hero bottle on its pedestal (bottle 0.36 m tall).
 * - counterTop: counter top centre (y=0.88).  phone / callNow: info.
 */
export { STUDIO_ANCHORS as STUDIO } from "./Studio";
