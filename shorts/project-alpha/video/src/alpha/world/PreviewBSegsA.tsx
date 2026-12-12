// World B segments for WorldPreview (owned by World A; cameras copied from B_EXPORTS.md / WorldPreviewB).
import React from "react";
import { smooth } from "./toon";
import { EVENTS } from "../timing";
import { Cam, Stand, mix3, add } from "./Preview";
import type { Seg } from "./Preview";
import { Study } from "./Study";
import { PressRoom } from "./PressRoom";
import { Stage } from "./Stage";
import { STUDY, PRESS, STAGE, PRESS_REPORTERS, STUDY_SEAT_Y, PRESS_SEAT_Y } from "./anchorsB";

// press flashes used in the preview (the lead passes its own)
const FLASHES = [1380, 1386, 1391, 1399, 1404, 1412, 1440, 1477, 1493, 1658, 1660, 1662, 1665, 1667, 1670, 1673, 1676, 1680, 1684];

// s16: back to camera until ~f922, whips round to face camera at EVENTS.chairSpin (tiny overshoot)
const chairYawAt = (f: number) => {
  const t = (f - (EVENTS.chairSpin - 14)) / 14;
  if (t <= 0) return Math.PI;
  if (t >= 1) return -0.06 * Math.exp(-(f - EVENTS.chairSpin) / 6) * Math.cos((f - EVENTS.chairSpin) * 0.6);
  return Math.PI * (1 - smooth(t));
};

const BLUE = "#4b9be0";
const GOLD = "#e0a04b";
const GREEN = "#7ae04b";

const Reporters: React.FC = () => (
  <>
    {PRESS_REPORTERS.map((r, i) => (
      <Stand key={i} p={r} c={GREEN} seat={PRESS_SEAT_Y} />
    ))}
  </>
);

export const B_SEGS: Seg[] = [
  // ---------------- s16-s18 study
  {
    from: 900,
    to: 985,
    label: "s16 chair spins round (reveal)",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-0.42, 1.42, 2.15], [-0.45, 1.36, 1.85], t)} look={[-0.5, 1.12, -1.4]} fov={44} />
        <Study frame={f} chairYaw={chairYawAt(f)} />
        {f >= EVENTS.chairSpin - 4 ? <Stand p={STUDY.chair} c={BLUE} seat={STUDY_SEAT_Y} /> : null}
      </>
    ),
  },
  {
    from: 985,
    to: 1035,
    label: "s17 CU Randi",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-0.1, 1.28, 0.05], [-0.12, 1.27, -0.1], t)} look={[-0.42, 1.14, -1.2]} fov={36} />
        <Study frame={f} />
        <Stand p={STUDY.chair} c={BLUE} seat={STUDY_SEAT_Y} />
      </>
    ),
  },
  {
    from: 1035,
    to: 1110,
    label: "s18 Randi types, pulls the sheet",
    render: (f, t) => (
      <>
        <Cam pos={mix3([2.7, 1.5, 0.75], [2.62, 1.46, 0.5], t)} look={[1.9, 1.0, -1.9]} fov={40} />
        <Study
          frame={f}
          chairAt="desk"
          typing={f >= EVENTS.typing && f < EVENTS.letterPull - 6 ? f - EVENTS.typing : null}
          sheet={smooth((f - EVENTS.letterPull) / 8)}
        />
        <Stand p={STUDY.typeSeat} c={BLUE} seat={STUDY_SEAT_Y} />
      </>
    ),
  },
  {
    from: 1110,
    to: 1162,
    label: "s18 insert: typewriter keys",
    render: (f, _t, lf) => (
      <>
        <Cam pos={add(STUDY.typewriter, [0.42, 0.42, -0.62])} look={add(STUDY.typewriter, [0, 0.12, 0.02])} fov={40} />
        <Study frame={f} chairAt="desk" typing={lf} sheet={0} />
      </>
    ),
  },
  // ---------------- s23-s27 press
  {
    from: 1350,
    to: 1420,
    label: "s23 press wide (flashes)",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-1.95, 2.45, 4.7], [-1.8, 2.38, 4.35], t)} look={[0.35, 1.0, -1.4]} fov={52} />
        <PressRoom frame={f} flashes={FLASHES} />
        <Stand p={PRESS.podium} c={BLUE} />
        <Stand p={PRESS.seatSteve} seat={PRESS_SEAT_Y} />
        <Stand p={PRESS.seatMike} c={GOLD} seat={PRESS_SEAT_Y} />
        <Reporters />
      </>
    ),
  },
  {
    from: 1420,
    to: 1500,
    label: "s24 podium + boys",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-3.0, 1.72, 2.6], [-2.9, 1.68, 2.35], t)} look={[-0.45, 1.12, -0.9]} fov={38} />
        <PressRoom frame={f} flashes={FLASHES} />
        <Stand p={PRESS.podium} c={BLUE} />
        <Stand p={PRESS.seatSteve} seat={PRESS_SEAT_Y} />
        <Stand p={PRESS.seatMike} c={GOLD} seat={PRESS_SEAT_Y} />
      </>
    ),
  },
  {
    from: 1500,
    to: 1590,
    label: "s25 push in on Mike",
    render: (f, t) => (
      <>
        <Cam pos={mix3([1.18, 1.28, 1.7], [1.24, 1.2, 0.55], smooth(t))} look={[1.3, 1.08, -1.6]} fov={40} />
        <PressRoom frame={f} flashes={FLASHES} />
        <Stand p={PRESS.seatSteve} seat={PRESS_SEAT_Y} />
        <Stand p={PRESS.seatMike} c={GOLD} seat={PRESS_SEAT_Y} />
      </>
    ),
  },
  {
    from: 1590,
    to: 1655,
    label: "s26 CU Mike at the mic",
    render: (f, t) => (
      <>
        <Cam pos={mix3([1.18, 1.14, -0.42], [1.2, 1.13, -0.5], t)} look={[1.3, 1.1, -1.62]} fov={34} />
        <PressRoom frame={f} flashes={FLASHES} />
        <Stand p={PRESS.seatMike} c={GOLD} seat={PRESS_SEAT_Y} />
      </>
    ),
  },
  {
    from: 1655,
    to: 1690,
    label: "s27 reporters, flash storm",
    render: (f, t) => (
      <>
        <Cam pos={mix3([1.05, 1.5, -0.95], [1.0, 1.48, -0.8], t)} look={[-0.25, 1.05, 2.4]} fov={52} />
        <PressRoom frame={f} flashes={FLASHES} />
        <Reporters />
        <Stand p={PRESS.photog1} c={GREEN} />
        <Stand p={PRESS.photog2} c={GREEN} />
      </>
    ),
  },
  // ---------------- s30-s33 stage
  {
    from: 1830,
    to: 1880,
    label: "s30 dark stage, spot bangs on",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.15, 1.25, 7.4], [0.15, 1.22, 7.1], t)} look={[0, 1.9, 0]} fov={48} />
        <Stage frame={f} spot={EVENTS.spotlight} />
        {f >= EVENTS.spotlight ? <Stand p={STAGE.centre} c={GOLD} /> : null}
      </>
    ),
  },
  {
    from: 1880,
    to: 1950,
    label: "s31 Banachek in the spot",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.15, 0.5, 5.6], [0.14, 0.5, 5.3], t)} look={[0, 1.15, 0]} fov={30} />
        <Stage frame={f} spot={EVENTS.spotlight} />
        <Stand p={STAGE.centre} c={GOLD} />
      </>
    ),
  },
  {
    from: 1950,
    to: 2034,
    label: "s32 wide from the audience, marquee",
    render: (f, t) => (
      <>
        <Cam pos={mix3(STAGE.audienceEye, add(STAGE.audienceEye, [0, 0.05, -0.3]), t)} look={[0, 2.15, 0]} fov={50} />
        <Stage frame={f} spot={EVENTS.spotlight} marquee={EVENTS.marquee} />
        <Stand p={STAGE.centre} c={GOLD} />
      </>
    ),
  },
  {
    from: 2034,
    to: 2124,
    label: "s33 end card over the lit stage",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0, 1.0, 7.6], [0, 1.05, 7.3], t)} look={[0, 2.4, -0.5]} fov={50} />
        <Stage frame={f} spot={EVENTS.spotlight} marquee={EVENTS.marquee} />
        <Stand p={STAGE.centre} c={GOLD} />
      </>
    ),
  },
];
