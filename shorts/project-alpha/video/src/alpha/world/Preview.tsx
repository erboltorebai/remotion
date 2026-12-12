// WorldPreview: every world set at the shot-list frames of timing.ts, with the recommended cameras from
// README.md, translucent stand-ins at the anchors and the same bloom pass as the video. 2D-insert shots show
// spare angles instead (labelled). World B segments (study / press / stage) use the cameras from B_EXPORTS.md.
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Campus } from "./Campus";
import { Lab } from "./Lab";
import { GiantCheck } from "./propsCampusA";
import { Spoon } from "./propsLabA";
import { CAMPUS, LAB, LAB_DIMS } from "./anchors";
import { V3, lerp, smooth, clamp01 } from "./toon";
import { BloomPass } from "../Bloom";
import { EVENTS } from "../timing";
import { B_SEGS } from "./PreviewBSegsA";

export const Cam: React.FC<{ pos: V3; look: V3; fov: number }> = ({ pos, look, fov }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(...pos);
    camera.fov = fov;
    camera.near = 0.03;
    camera.far = 400;
    camera.up.set(0, 1, 0);
    camera.lookAt(...look);
    camera.updateProjectionMatrix();
  });
  return null;
};

/** Stand-in for a character: translucent box from the anchor up to height h, with a head ball. */
export const Stand: React.FC<{ p: V3; c?: string; h?: number; seat?: number }> = ({ p, c = "#e04b7a", h = 1.76, seat = 0 }) => {
  const body = seat > 0 ? h * 0.62 : h;
  const y0 = p[1] + (seat > 0 ? seat - 0.05 : 0);
  return (
    <group>
      <mesh position={[p[0], y0 + body * 0.38, p[2]]}>
        <boxGeometry args={[0.42, body * 0.76, 0.2]} />
        <meshBasicMaterial color={c} transparent opacity={0.45} depthWrite={false} />
      </mesh>
      <mesh position={[p[0], y0 + body - 0.24, p[2]]}>
        <sphereGeometry args={[0.24, 16, 12]} />
        <meshBasicMaterial color={c} transparent opacity={0.5} depthWrite={false} />
      </mesh>
    </group>
  );
};

export const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export type Seg = { from: number; to: number; label: string; render: (f: number, t: number, lf: number) => React.ReactNode };

const STEVE = "#e0b04b";
const MIKE = "#4b9be0";
const PROF = "#f4f4f4";
const SCI = "#4be07a";
const RICH = "#9a9aa8";
const SEAT = LAB_DIMS.SEAT;

const A_SEGS: Seg[] = [
  // ------------------------------------------------ campus
  {
    from: 0,
    to: 56,
    label: "s01 campus wide: limo pulls up (f6-40), door opens",
    render: (f, t) => {
      const prog = clamp01((f - EVENTS.limo) / 34);
      return (
        <>
          <Cam pos={mix3([-7.6, 1.4, 16.4], [-7.0, 1.35, 15.4], smooth(t))} look={[1.9, 3.5, -3.0]} fov={42} />
          <Campus frame={f} limo={prog} limoDoor={clamp01((f - 40) / 8)} />
          {f >= 44 ? <Stand p={CAMPUS.limoDoor} c={RICH} h={1.72} /> : null}
        </>
      );
    },
  },
  {
    from: 56,
    to: 110,
    label: "s02 check on the steps (low, arch behind), confetti f96",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.15, 0.62, 0.4], [0.15, 0.64, -0.1], smooth(t))} look={[0, 2.35, -6.6]} fov={38} />
        <Campus frame={f} confetti />
        <Stand p={CAMPUS.giver} c={RICH} h={1.72} />
        <Stand p={CAMPUS.receiver} c={PROF} />
        <GiantCheck p={[0, 2.05, -6.1]} />
      </>
    ),
  },
  {
    from: 110,
    to: 180,
    label: "(s03 insert) spare: campus low curb angle along the limo",
    render: (f) => (
      <>
        <Cam pos={[-4.4, 0.45, 4.3]} look={[1.6, 1.4, 0.4]} fov={50} />
        <Campus frame={f} limoDoor={1} />
        <Stand p={CAMPUS.limoDoor} c={RICH} h={1.72} />
      </>
    ),
  },
  // ------------------------------------------------ lab
  {
    from: 180,
    to: 252,
    label: "s04 lab wide: sign flickers on f186, proud professor",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.45, 1.3, 4.35], [0.45, 1.28, 3.9], smooth(t))} look={[0.5, 1.45, -3.0]} fov={52} />
        <Lab frame={f} variant="normal" signOn={EVENTS.signOn} />
        <Stand p={LAB.profStand} c={PROF} />
      </>
    ),
  },
  {
    from: 252,
    to: 300,
    label: "s05 low angle: door swings open f254, teens enter backlit",
    render: (f) => {
      const open = smooth((f - EVENTS.doorOpen) / 14);
      const walk = clamp01((f - 266) / 30);
      return (
        <>
          <Cam pos={[-2.15, 0.28, 0.4]} look={[-2.6, 1.3, -3.5]} fov={52} />
          <Lab frame={f} variant="normal" doorOpen={open} />
          {f >= 262 ? (
            <>
              <Stand p={mix3(add(LAB.door, [-0.15, 0, -1.0]), LAB.doorInside, walk)} c={STEVE} h={1.74} />
              <Stand p={mix3(add(LAB.door, [0.25, 0, -1.6]), add(LAB.doorInside, [0.75, 0, -0.2]), walk)} c={MIKE} h={1.78} />
            </>
          ) : null}
        </>
      );
    },
  },
  {
    from: 300,
    to: 335,
    label: "s06 CU Steve (doorInside)",
    render: (f) => (
      <>
        <Cam pos={add(LAB.doorInside, [0.2, 1.5, 1.45])} look={add(LAB.doorInside, [0, 1.45, 0])} fov={36} />
        <Lab frame={f} variant="normal" doorOpen={1} />
        <Stand p={LAB.doorInside} c={STEVE} h={1.74} />
      </>
    ),
  },
  {
    from: 335,
    to: 360,
    label: "s07 CU Mike (doorInside + 0.75 m)",
    render: (f) => (
      <>
        <Cam pos={add(LAB.doorInside, [0.95, 1.52, 1.25])} look={add(LAB.doorInside, [0.75, 1.48, -0.2])} fov={36} />
        <Lab frame={f} variant="normal" doorOpen={1} />
        <Stand p={add(LAB.doorInside, [0.75, 0, -0.2])} c={MIKE} h={1.78} />
      </>
    ),
  },
  {
    from: 360,
    to: 450,
    label: "s08 powers: mystic from f375, teen1 + teen2",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.3, 1.3, 4.3], [0.3, 1.28, 3.7], smooth(t))} look={[0.3, 1.25, 0.6]} fov={46} />
        <Lab frame={f} variant={f >= 375 ? "mystic" : "normal"} />
        <Stand p={LAB.teen1} c={STEVE} h={1.74} />
        <Stand p={LAB.teen2} c={MIKE} h={1.78} />
      </>
    ),
  },
  {
    from: 450,
    to: 515,
    label: "s09 test table: Steve seated, scientists lean in",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.5, 1.58, 2.35], [0.45, 1.55, 2.05], smooth(t))} look={[0.3, 1.0, -0.5]} fov={42} />
        <Lab frame={f} variant="normal" heroSpoon={false} />
        <Stand p={LAB.subjectSeat} c={STEVE} h={1.74} seat={SEAT} />
        <Stand p={LAB.scientist1} c={PROF} />
        <Stand p={LAB.scientist2} c={SCI} h={1.68} />
      </>
    ),
  },
  {
    from: 515,
    to: 572,
    label: "s10 macro spoon: Spoon prop bends at f525",
    render: (f) => {
      const b = smooth((f - EVENTS.spoonBend) / 14);
      const held: V3 = [0.3, 1.1, 0.32];
      return (
        <>
          <Cam pos={add(held, [-0.04, 0.03, 0.62])} look={add(held, [-0.04, -0.01, 0])} fov={38} />
          <Lab frame={f} variant="normal" heroSpoon={false} />
          <Spoon p={held} r={[0.55, 0, 0]} scale={1.5} bend={b} sparkle={f >= 528 && f < 552 ? Math.sin(((f - 528) / 24) * Math.PI) : 0} sparkleSpin={f * 0.05} />
        </>
      );
    },
  },
  {
    from: 572,
    to: 632,
    label: "s11 fuse box: POP f590, Mike handsOver at subjectStand",
    render: (f) => (
      <>
        <Cam pos={[1.1, 1.3, 1.55]} look={[0.95, 0.95, -0.2]} fov={40} />
        <Lab frame={f} variant="normal" fusePop={EVENTS.fusePop} />
        <Stand p={LAB.subjectStand} c={MIKE} h={1.78} />
      </>
    ),
  },
  {
    from: 632,
    to: 716,
    label: "(s12 insert) spare: Polaroid + tray close",
    render: (f) => (
      <>
        <Cam pos={[-0.35, 1.15, 0.95]} look={[-0.55, 0.85, 0.05]} fov={38} />
        <Lab frame={f} variant="normal" fusePop={EVENTS.fusePop} />
      </>
    ),
  },
  {
    from: 716,
    to: 776,
    label: "s13 scientists stunned (f748)",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.35, 1.45, 2.7], [0.35, 1.45, 2.4], t)} look={[0.35, 1.4, -1.0]} fov={40} />
        <Lab frame={f} variant="normal" fusePop={EVENTS.fusePop} />
        <Stand p={LAB.scientist1} c={PROF} />
        <Stand p={LAB.scientist2} c={SCI} h={1.68} />
      </>
    ),
  },
  {
    from: 776,
    to: 852,
    label: "(s14 insert) spare: lab wide from the front-left corner",
    render: (f) => (
      <>
        <Cam pos={[-2.6, 1.7, 4.0]} look={[0.9, 1.25, -2.0]} fov={50} />
        <Lab frame={f} variant="normal" />
        <Stand p={LAB.subjectSeat} c={STEVE} h={1.74} seat={SEAT} />
        <Stand p={LAB.scientist2} c={SCI} h={1.68} />
      </>
    ),
  },
  {
    from: 852,
    to: 900,
    label: "s15 hallway: teens step out, Steve winks f880",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-1.15, 1.45, -5.8], [-1.3, 1.45, -5.75], t)} look={[-2.6, 1.3, -3.6]} fov={50} />
        <Lab frame={f} variant="normal" hallway doorOpen={0.85} />
        <Stand p={LAB.hallStand1} c={STEVE} h={1.74} />
        <Stand p={LAB.hallStand2} c={MIKE} h={1.78} />
      </>
    ),
  },
];

const A_SEGS2: Seg[] = [
  {
    from: 1162,
    to: 1206,
    label: "s20 professor tosses the letter into the bin (f1176)",
    render: (f) => (
      <>
        <Cam pos={[-0.7, 1.45, 3.4]} look={[-2.6, 1.0, 0.35]} fov={48} />
        <Lab frame={f} variant="normal" />
        <Stand p={LAB.deskStand} c={PROF} />
      </>
    ),
  },
  {
    from: 1206,
    to: 1270,
    label: "s21 strict: dome lowers over the spoon (f1244), tally on",
    render: (f) => (
      <>
        <Cam pos={[2.35, 1.55, 3.1]} look={[0.3, 0.95, -0.3]} fov={44} />
        <Lab frame={f} variant="strict" dome={smooth((f - 1219) / 25)} />
        <Stand p={LAB.domeStand} c={PROF} />
      </>
    ),
  },
  {
    from: 1270,
    to: 1350,
    label: "s22 strict: Steve strains, spoon under the dome",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.3, 1.12, 1.75], [0.3, 1.1, 1.5], smooth(t))} look={[0.3, 1.0, -0.5]} fov={40} />
        <Lab frame={f} variant="strict" dome={1} />
        <Stand p={LAB.subjectSeat} c={STEVE} h={1.74} seat={SEAT} />
      </>
    ),
  },
  {
    from: 1690,
    to: 1735,
    label: "s28 empty lab, desk lamp: professor + bent spoon",
    render: (f) => (
      <>
        <Cam pos={[-0.85, 1.45, 3.05]} look={[-2.45, 1.2, 0.85]} fov={44} />
        <Lab frame={f} variant="empty" heroSpoon={false} />
        <Stand p={LAB.deskStand} c={PROF} />
        <Spoon p={add(LAB.deskStand, [0.25, 1.45, 0.3])} r={[0, 0.4, Math.PI / 2 - 0.2]} scale={1.6} bend={1} />
      </>
    ),
  },
  {
    from: 1735,
    to: 1830,
    label: "(s29 insert) spare: strict wide with the tape line + NO TOUCHING",
    render: (f) => (
      <>
        <Cam pos={[0.3, 1.6, 4.3]} look={[0.3, 1.2, -1.0]} fov={52} />
        <Lab frame={f} variant="strict" dome={1} />
        <Stand p={LAB.subjectSeat} c={STEVE} h={1.74} seat={SEAT} />
        <Stand p={LAB.scientist1} c={PROF} />
      </>
    ),
  },
];

const SEGS: Seg[] = [...A_SEGS, ...A_SEGS2, ...B_SEGS].sort((a, b) => a.from - b.from);

export const WorldPreview: React.FC = () => {
  const frame = useCurrentFrame();
  const seg = SEGS.find((s) => frame >= s.from && frame < s.to) ?? null;
  const t = seg ? (frame - seg.from) / (seg.to - seg.from) : 0;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {seg ? (
        <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: true }} camera={{ fov: 45, position: [0, 2, 10] }}>
          {seg.render(frame, t, frame - seg.from)}
          <BloomPass intensity={0.55} width={1080} height={1920} />
        </ThreeCanvas>
      ) : null}
      <div
        style={{
          position: "absolute",
          left: 30,
          top: 30,
          right: 30,
          color: "white",
          fontSize: 34,
          fontFamily: "sans-serif",
          textShadow: "0 0 6px #000",
        }}
      >
        {seg ? seg.label : "(no world shot here)"} · f{frame}
      </div>
    </AbsoluteFill>
  );
};
