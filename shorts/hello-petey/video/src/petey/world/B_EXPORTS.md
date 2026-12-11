# World B exports: PoliceRoom, Office, hero Lemon

Files (World B): `PoliceRoom.tsx`, `Office.tsx`, `lemonProps.tsx`, `paintB.ts` (textures), `PreviewB.tsx` (comp `WorldPreviewB`).
Every set lives on its own origin (floor y=0, open toward +Z). Each set sets its own background, fog and lights, and calls `EnableShadows`. Everything is a pure function of `frame`.

## Exports and props

```ts
// ./PoliceRoom
export type PoliceRoomProps = { frame: number; tvOn?: boolean; spotlight?: boolean };
export const PoliceRoom: React.FC<PoliceRoomProps>;
export const POLICE_ANCHORS: Record<string, [number, number, number]>;

// ./Office
export type OfficeProps = { frame: number };
export const Office: React.FC<OfficeProps>;
export const OFFICE_ANCHORS: Record<string, [number, number, number]>;

// ./lemonProps
export type LemonProps = {
  p: V3;            // contact point (bottom of the fruit), e.g. POLICE.tableTop
  rotY?: number;    // yaw of the long axis (0 = tip toward +X, stem + leaf toward -X). Use 0.2 for the hero shot.
  scale?: number;   // 1 = real size (9.2 cm long)
  leaf?: boolean;   // default true
  glint?: number;   // 0..1 four-point twinkle on the top highlight (the final "ting")
  glintSpin?: number; // star rotation in radians (e.g. frame * 0.03)
};
export const Lemon: React.FC<LemonProps>;
export const LemonHalf: React.FC<{ p: V3; r?: V3; scale?: number }>; // juicy cut face up
export const lemonCenter: (p: V3, scale?: number) => V3;             // camera aim point for a Lemon at p
export function glossyToon(color, opts): THREE.MeshToonMaterial;      // toon + crisp HDR specular + waxy rim (+ fake bounce)
```

Useful textures in `./paintB` for the 2D inserts: `cctvPictureTex()` (the grinning CCTV still), `newspaperTex()` ("ROBBER USED LEMON JUICE"), `chalkboardTex()`, and `dkCurvePoints(n)` (the exact curve on the board, as graph-box fractions).

### What the props do
- `PoliceRoom tvOn`: the CRT shows the CCTV tape. It is a shader with per-frame noise, tracking wobble, scanlines and a rolling tear, about 1.5x HDR. It adds a blue glow sprite, a blue point light and a blue pool on the cart. The VCR "12:00" blinks every 15 frames.
- `PoliceRoom spotlight`: the room goes near-black. A narrow hard spot (0.3 rad) lights the table centre, with a brighter volumetric cone and dust motes. Table clutter (case file, cup, recorder) is hidden; the empty suspect chair stays as a dark silhouette.
- `PoliceRoom` (normal): warm hanging lamp with a visible light cone and drifting motes, a cool fluorescent troffer with a deterministic stutter every 97 frames, a one-way mirror (faint silhouettes behind it), steel door "INTERVIEW 2", caged clock at 11:58, a NO SMOKING sign, and a water stain on the ceiling.
- `Office`: late-afternoon autumn sun through the window (with a sun patch on the carpet), falling leaves outside, coffee steam, a banker's lamp and a beige PC showing "UNSKILLED AND UNAWARE OF IT".

## Anchors (paste into `anchors.ts`)

```ts
/**
 * POLICE (floor y=0, back wall z=-2 with the one-way mirror, steel table centred on the origin, open toward +Z)
 * - tableTop:       centre of the steel table top (y=0.76). Put the hero Lemon here.
 * - suspectSeat:    floor under Wheeler's chair behind the table, facing +Z. Seat height 0.47.
 * - detectiveStand: detective at the table's left end (screen left); the TV is screen right.
 * - tv:             centre of the TV screen on the AV cart (screen right). It faces Wheeler and is angled toward +Z.
 * - lamp:           bottom rim of the hanging lamp shade (info).
 * - mirror:         centre of the one-way mirror (info).
 */
export const POLICE: Anchors = {
  tableTop: [0, 0.76, 0.04],
  suspectSeat: [0, 0, -0.62],
  detectiveStand: [-0.92, 0, 0.28],
  tv: [0.811, 1.255, -0.359],
  lamp: [0, 1.72, 0],
  mirror: [-0.35, 1.56, -1.97],
};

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
export const OFFICE: Anchors = {
  board: [-0.75, 1.62, -2.145],
  boardStand1: [-1.78, 0, -1.55],
  boardStand2: [0.32, 0, -1.55],
  deskSeat: [1.5, 0, -1.84],
  readStand: [0.62, 0, -1.15],
  desk: [1.5, 0.76, -1.2],
  window: [1.55, 1.65, -2.2],
};
```

The same values are exported as `POLICE_ANCHORS` (from `./PoliceRoom`) and `OFFICE_ANCHORS` (from `./Office`).

## setTint

| Set | Variant | Colour | Use |
|---|---|---|---|
| police | normal (default) | `#f0e2c6` | warm lamp pool over a green-grey room |
| police | spotlight | `#ffe2b0` | hard warm spot; anything outside the pool should go to ~`#4a4a58` |
| police | tv | `#d3def5` | a face lit mainly by the TV (optional) |
| office | default | `#ffe3c0` | warm autumn afternoon |

## Recommended cameras (pos → look, fov)

`a→b` means a push over the shot. The PoliceRoom table centre is the origin; the TV is screen right.

| Shot | Camera | Notes |
|---|---|---|
| s20 tape, wide (f1163-1230) | [0.1,1.5,4.4]→[0.1,1.45,4.0], look [0.1,1.05,-0.3], fov 45 | `tvOn` from `EVENTS.vcrPlay` (f1180). Detective at `detectiveStand` (pointRemote, facing 1); Wheeler at `suspectSeat` (sitWatch, facing 1). |
| s20 jaw drop, Wheeler + TV two-shot (f1230-1262) | [-0.65,1.25,2.1]→[-0.55,1.22,1.8], look [0.4,1.08,-0.45], fov 42 | Lamp shade top-left, TV picture right, Wheeler left. `tvOn`. |
| TV CU, tape playing (optional cutaway) | [0.191,1.275,0.141], look POLICE.tv, fov 38 | Screen square to the camera. |
| s21 CU "But I wore the juice!" (f1262-1330) | [0,1.18,1.75]→[0,1.16,1.5], look [0,1.05,-0.62], fov 40 | One-way mirror behind him. Kick at f1317. Raise to y 1.3 and fov 44 to include the lamp shade. |
| s25 lemon hero, spotlight push (f1628-1695) | [0,0.94,0.62]→[0,0.89,0.4] (smooth), look [0,0.79,0.04], fov 30 | `spotlight`; `<Lemon p={POLICE.tableTop} rotY={0.2} />`. The lemon fills the width by the end. `glint` from f1690: `1 - smooth((f-1690)/18)`, `glintSpin={f*0.03}`. |
| s26 end card over the lemon (f1695-1785) | [0,1.3,1.05]→[0,1.32,1.12], look [0,0.92,0.04], fov 34 | `spotlight`. The lemon sits in the lower-middle inside the oval pool; the top ~55% is dark for the end-card text. For a bigger lemon use [0,1.18,0.85]. |
| s22 office desk (f1330-1415) | [1.05,1.45,2.3]→[1.05,1.42,2.0], look [1.1,1.12,-1.6], fov 42 | Seated scientist at `deskSeat` (frontOffset 0); the reader at `readStand`. Window with autumn trees behind. |
| s24 scientists at the board (f1565-1628) | [-0.72,1.45,3.55]→[-0.72,1.45,3.3], look [-0.72,1.38,-2.145], fov 47 | Whole board plus both full-height characters (`boardStand1` facing 1, `boardStand2`). |
| Chalkboard CU (curve reads clearly) | [-0.75,1.6,2.1]→[-0.75,1.6,1.85], look [-0.75,1.6,-2.145], fov 42 | Board fills the width. |
| Board 3/4 (spare) | [0.9,1.5,1.6]→[0.7,1.5,1.3], look [-0.75,1.55,-2.145], fov 42 | |
| Office wide (layout) | [0.2,1.65,4.6], look [0.2,1.35,-1.8], fov 50 | |
| Police wide (layout, normal) | [0.1,1.5,4.4], look [0.1,1.05,-0.3], fov 45 | |

`WorldPreviewB` shows all of these at their real shot frames (f1163-1785), with stand-ins. Frames 0-600 hold extra views: police wide, TV CU, office wide, board CU, lemon turntable, and lemon plus halves.

## Caveats

**PoliceRoom**
- The shadow light is the lamp spot (2048 map).
- With a toon ramp, every light wraps to 50 % on back faces, so I did not add a point-light bounce. The lemon fakes its warm table bounce in its shader (`glossyToon` `bounceK`).
- The TV picture is a shared `ShaderMaterial` whose `uFrame` is set during render. Render one TV per frame.
- The lamp shade (y 1.72-1.92) sits in front of the mirror in centred shots. That is intentional: it gives the cop-show silhouette.

**Lemon**
- The Lemon specular is HDR (×5-9 under the spotlight), so the bloom pass gives it a sparkle. Under the normal lamp it is softer.
- `LemonHalf` (cut face up) is a bonus; the Apartment may reuse it.

**Office**
- The board text is baked into a 1400x1200 canvas: the curve, axes, "CONFIDENCE", "KNOWLEDGE", a smug lemon doodle on the peak, and "Study 1-3" notes.
- The Office newspaper on the desk and `newspaperTex` use a generic masthead ("The Daily Courier").
