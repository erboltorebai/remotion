// WorldPreviewB: World B sets (Study, PressRoom, Stage) with the recommended cameras from B_EXPORTS.md,
// translucent stand-ins at the anchors and the same bloom pass as the video.
// Segments at the real shot frames (s16-s18, s23-s27, s30-s33) use the real timing and events;
// frames 0-900 hold extra layout views so a few stills cover everything.
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { V3, lerp, smooth } from "./toon";
import { BloomPass } from "../Bloom";
import { EVENTS } from "../timing";
import { Study, SwivelChair, Typewriter } from "./Study";
import { PressRoom } from "./PressRoom";
import { Stage } from "./Stage";
import { PRESS, STAGE, STUDY, PRESS_REPORTERS, STUDY_DESK_Y } from "./anchorsB";

const Cam: React.FC<{ pos: V3; look: V3; fov: number }> = ({ pos, look, fov }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(...pos);
    camera.fov = fov;
    camera.near = 0.02;
    camera.far = 400;
    camera.lookAt(...look);
    camera.updateProjectionMatrix();
  });
  return null;
};

/** Stand-in for a character: translucent box from the anchor up to height h (pushed `fwd` toward +Z). */
const Stand: React.FC<{ p: V3; c?: string; h?: number; w?: number; fwd?: number; y0?: number }> = ({
  p,
  c = "#e04b7a",
  h = 1.75,
  w = 0.45,
  fwd = 0,
  y0 = 0,
}) => (
  <mesh position={[p[0], p[1] + y0 + (h - y0) / 2, p[2] + fwd]}>
    <boxGeometry args={[w, h - y0, 0.18]} />
    <meshBasicMaterial color={c} transparent opacity={0.38} depthWrite={false} />
  </mesh>
);
/** Seated stand-in: from the seat (0.47) to the head top (~1.32), pushed forward like a seated card. */
const Seated: React.FC<{ p: V3; c?: string; back?: boolean }> = ({ p, c = "#e04b7a", back = false }) => (
  <Stand p={p} c={c} h={1.3} y0={0.2} w={0.5} fwd={back ? -0.26 : 0.26} />
);

const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

type Seg = { from: number; to: number; label: string; render: (f: number, t: number, lf: number) => React.ReactNode };

// press flashes used in the preview (the lead passes its own)
const FLASHES = [1380, 1386, 1391, 1399, 1404, 1412, 1440, 1477, 1493, 1658, 1660, 1662, 1665, 1667, 1670, 1673, 1676, 1680, 1684];

// chair spin for s16: back to camera until ~f922, whips round to face camera at f935 (with a tiny overshoot)
const chairYawAt = (f: number) => {
  const a = EVENTS.chairSpin - 14;
  const t = (f - a) / 14;
  if (t <= 0) return Math.PI;
  if (t >= 1) return -0.06 * Math.exp(-(f - EVENTS.chairSpin) / 6) * Math.cos((f - EVENTS.chairSpin) * 0.6);
  return Math.PI * (1 - smooth(t));
};

const SEGS: Seg[] = [
  // ------------------------------------------------ extra views (layout)
  {
    from: 0,
    to: 90,
    label: "study wide (layout)",
    render: (f) => (
      <>
        <Cam pos={[0.55, 1.75, 3.6]} look={[0.55, 1.25, -1.6]} fov={56} />
        <Study frame={f} chairYaw={0.5} />
      </>
    ),
  },
  {
    from: 90,
    to: 180,
    label: "study desk + cork board (layout)",
    render: (f) => (
      <>
        <Cam pos={[2.5, 1.6, 0.9]} look={[1.95, 1.2, -2.4]} fov={48} />
        <Study frame={f} chairAt="desk" />
      </>
    ),
  },
  {
    from: 180,
    to: 270,
    label: "props: SwivelChair yaw sweep + Typewriter typing",
    render: (f, t, lf) => (
      <>
        <Cam pos={[0.85, 1.25, 2.7]} look={[0.85, 0.75, 0.2]} fov={45} />
        <Study frame={f} chair={false} typewriter={false} />
        <SwivelChair p={[0.4, 0, 0.1]} yaw={t * Math.PI * 2} />
        <Typewriter p={[1.45, 0.4, 0.35]} rotY={-0.3} typing={lf} sheet={0} />
        <mesh position={[1.45, 0.2, 0.35]}>
          <boxGeometry args={[0.5, 0.4, 0.4]} />
          <meshToonMaterial color="#5a2c1a" />
        </mesh>
      </>
    ),
  },
  {
    from: 270,
    to: 360,
    label: "press wide (layout)",
    render: (f) => (
      <>
        <Cam pos={[1.3, 2.6, 5.7]} look={[0.3, 1.0, -1.3]} fov={58} />
        <PressRoom frame={f} flashes={[300, 318, 330]} />
        <Stand p={PRESS.podium} h={1.75} c="#4b9be0" />
        <Seated p={PRESS.seatSteve} />
        <Seated p={PRESS.seatMike} c="#e0a04b" />
        {PRESS_REPORTERS.map((r, i) => (
          <Seated key={i} p={r} c="#7ae04b" back />
        ))}
      </>
    ),
  },
  {
    from: 360,
    to: 450,
    label: "press: reverse (from the table to the reporters)",
    render: (f) => (
      <>
        <Cam pos={[0.6, 1.5, -0.7]} look={[0.2, 1.05, 2.6]} fov={56} />
        <PressRoom frame={f} flashes={[380, 384, 398, 410]} />
        {PRESS_REPORTERS.map((r, i) => (
          <Seated key={i} p={r} c="#7ae04b" back />
        ))}
        <Stand p={PRESS.photog1} h={1.75} c="#7ae04b" />
        <Stand p={PRESS.photog2} h={1.75} c="#7ae04b" />
      </>
    ),
  },
  {
    from: 450,
    to: 540,
    label: "stage dark, before the spot",
    render: (f) => (
      <>
        <Cam pos={STAGE.audienceEye} look={[0, 2.1, 0]} fov={50} />
        <Stage frame={f} spot={99999} />
      </>
    ),
  },
  {
    from: 540,
    to: 630,
    label: "stage: marquee pops on (spot already on)",
    render: (f) => (
      <>
        <Cam pos={[0.0, 1.2, 6.6]} look={[0, 2.8, -1.5]} fov={44} />
        <Stage frame={f} spot={0} marquee={560} />
        <Stand p={STAGE.centre} h={1.8} c="#e0a04b" />
      </>
    ),
  },
  {
    from: 630,
    to: 720,
    label: "stage: side angle from the wings",
    render: (f) => (
      <>
        <Cam pos={[3.6, 1.7, 1.0]} look={[-0.6, 1.3, 1.2]} fov={52} />
        <Stage frame={f} spot={0} marquee={0} />
        <Stand p={STAGE.centre} h={1.8} c="#e0a04b" />
      </>
    ),
  },
  {
    from: 720,
    to: 900,
    label: "study: typewriter keys CU (insert)",
    render: (f, _t, lf) => (
      <>
        <Cam pos={add(STUDY.typewriter, [0.42, 0.42, -0.62])} look={add(STUDY.typewriter, [0, 0.12, 0.02])} fov={40} />
        <Study frame={f} chairAt="desk" typing={lf} sheet={0} />
      </>
    ),
  },
  // ------------------------------------------------ s16-s18 study
  {
    from: 900,
    to: 985,
    label: "s16 chair spins round (reveal) f935",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-0.42, 1.42, 2.15], [-0.45, 1.36, 1.85], t)} look={[-0.5, 1.12, -1.4]} fov={44} />
        <Study frame={f} chairYaw={chairYawAt(f)} />
        {f >= EVENTS.chairSpin - 4 ? <Seated p={STUDY.chair} c="#4b9be0" /> : null}
      </>
    ),
  },
  {
    from: 985,
    to: 1035,
    label: "s17 CU Randi smirk (card f998)",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-0.1, 1.28, 0.05], [-0.12, 1.27, -0.1], t)} look={[-0.42, 1.14, -1.2]} fov={36} />
        <Study frame={f} />
        <Seated p={STUDY.chair} c="#4b9be0" />
      </>
    ),
  },
  {
    from: 1035,
    to: 1110,
    label: "s18 Randi types, pulls the sheet f1100",
    render: (f, t) => (
      <>
        <Cam pos={mix3([2.7, 1.5, 0.75], [2.62, 1.46, 0.5], t)} look={[1.9, 1.0, -1.9]} fov={40} />
        <Study
          frame={f}
          chairAt="desk"
          typing={f >= EVENTS.typing && f < EVENTS.letterPull - 6 ? f - EVENTS.typing : null}
          sheet={smooth((f - EVENTS.letterPull) / 8)}
        />
        <Seated p={STUDY.typeSeat} c="#4b9be0" />
      </>
    ),
  },
  {
    from: 1110,
    to: 1350,
    label: "study: desk top-down (spare)",
    render: (f, _t, lf) => (
      <>
        <Cam pos={[STUDY.desk[0] + 0.3, 1.9, STUDY.desk[2] + 0.9]} look={[STUDY.desk[0], STUDY_DESK_Y, STUDY.desk[2] - 0.15]} fov={44} />
        <Study frame={f} chairAt="desk" typing={lf} />
      </>
    ),
  },
  // ------------------------------------------------ s23-s27 press
  {
    from: 1350,
    to: 1420,
    label: "s23 press wide (flashes)",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-1.95, 2.45, 4.7], [-1.8, 2.38, 4.35], t)} look={[0.35, 1.0, -1.4]} fov={52} />
        <PressRoom frame={f} flashes={FLASHES} />
        <Stand p={PRESS.podium} h={1.75} c="#4b9be0" />
        <Seated p={PRESS.seatSteve} />
        <Seated p={PRESS.seatMike} c="#e0a04b" />
        {PRESS_REPORTERS.map((r, i) => (
          <Seated key={i} p={r} c="#7ae04b" back />
        ))}
      </>
    ),
  },
  {
    from: 1420,
    to: 1500,
    label: "s24 Randi at the podium turns to the boys f1463",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-3.0, 1.72, 2.6], [-2.9, 1.68, 2.35], t)} look={[-0.45, 1.12, -0.9]} fov={38} />
        <PressRoom frame={f} flashes={FLASHES} />
        <Stand p={PRESS.podium} h={1.75} c="#4b9be0" />
        <Seated p={PRESS.seatSteve} />
        <Seated p={PRESS.seatMike} c="#e0a04b" />
      </>
    ),
  },
  {
    from: 1500,
    to: 1590,
    label: "s25 slow push in on Mike (lean f1529)",
    render: (f, t) => (
      <>
        <Cam pos={mix3([1.18, 1.28, 1.7], [1.24, 1.2, 0.55], smooth(t))} look={[1.3, 1.08, -1.6]} fov={40} />
        <PressRoom frame={f} flashes={FLASHES} />
        <Seated p={PRESS.seatSteve} />
        <Seated p={PRESS.seatMike} c="#e0a04b" />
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
        <Seated p={PRESS.seatMike} c="#e0a04b" />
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
        {PRESS_REPORTERS.map((r, i) => (
          <Seated key={i} p={r} c="#7ae04b" back />
        ))}
        <Stand p={PRESS.photog1} h={1.75} c="#7ae04b" />
        <Stand p={PRESS.photog2} h={1.75} c="#7ae04b" />
      </>
    ),
  },
  {
    from: 1690,
    to: 1830,
    label: "press: Mike + Steve two-shot (spare)",
    render: (f) => (
      <>
        <Cam pos={[0.8, 1.25, 0.9]} look={[0.8, 1.05, -1.6]} fov={40} />
        <PressRoom frame={f} flashes={[1700, 1720, 1745, 1790]} />
        <Seated p={PRESS.seatSteve} />
        <Seated p={PRESS.seatMike} c="#e0a04b" />
      </>
    ),
  },
  // ------------------------------------------------ s30-s33 stage
  {
    from: 1830,
    to: 1880,
    label: "s30 dark stage, spot bangs on f1851",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.15, 1.25, 7.4], [0.15, 1.22, 7.1], t)} look={[0, 1.9, 0]} fov={48} />
        <Stage frame={f} spot={EVENTS.spotlight} />
        {f >= EVENTS.spotlight ? <Stand p={STAGE.centre} h={1.8} c="#e0a04b" /> : null}
      </>
    ),
  },
  {
    from: 1880,
    to: 1950,
    label: "s31 Banachek in the spot (spoon f1910)",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.15, 0.5, 5.6], [0.14, 0.5, 5.3], t)} look={[0, 1.15, 0]} fov={30} />
        <Stage frame={f} spot={EVENTS.spotlight} />
        <Stand p={STAGE.centre} h={1.8} c="#e0a04b" />
      </>
    ),
  },
  {
    from: 1950,
    to: 2034,
    label: "s32 wide from the audience, marquee f2008",
    render: (f, t) => (
      <>
        <Cam pos={mix3(STAGE.audienceEye, add(STAGE.audienceEye, [0, 0.05, -0.3]), t)} look={[0, 2.15, 0]} fov={50} />
        <Stage frame={f} spot={EVENTS.spotlight} marquee={EVENTS.marquee} />
        <Stand p={STAGE.centre} h={1.8} c="#e0a04b" />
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
        <Stand p={STAGE.centre} h={1.8} c="#e0a04b" />
      </>
    ),
  },
];

export const WorldPreviewB: React.FC = () => {
  const frame = useCurrentFrame();
  const seg = SEGS.find((s) => frame >= s.from && frame < s.to) ?? SEGS[0];
  const t = (frame - seg.from) / (seg.to - seg.from);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: true }} camera={{ fov: 45, position: [0, 2, 10] }}>
        {seg.render(frame, t, frame - seg.from)}
        <BloomPass intensity={0.55} width={1080} height={1920} />
      </ThreeCanvas>
      <div
        style={{
          position: "absolute",
          left: 30,
          top: 30,
          color: "white",
          fontSize: 34,
          fontFamily: "sans-serif",
          textShadow: "0 0 6px #000",
        }}
      >
        {seg.label} · f{frame}
      </div>
    </AbsoluteFill>
  );
};
