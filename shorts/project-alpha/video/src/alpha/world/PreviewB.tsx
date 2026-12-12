// WorldPreviewB: World B sets (PoliceRoom, Office, hero Lemon) with the recommended cameras
// from B_EXPORTS.md, translucent stand-ins at the anchors and the same bloom pass as the video.
// Segments at the real shot frames (s20-s26) use the real timing; the early frames hold extra views.
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { V3, lerp, smooth } from "./toon";
import { BloomPass } from "../Bloom";
import { PoliceRoom, POLICE_ANCHORS as POLICE } from "./PoliceRoom";
import { Office, OFFICE_ANCHORS as OFFICE } from "./Office";
import { Lemon, LemonHalf } from "./lemonProps";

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

/** Stand-in for a character: translucent box from the anchor up to height h. */
const Stand: React.FC<{ p: V3; c?: string; h?: number; w?: number }> = ({ p, c = "#e04b7a", h = 1.75, w = 0.45 }) => (
  <mesh position={[p[0], p[1] + h / 2, p[2]]}>
    <boxGeometry args={[w, h, 0.18]} />
    <meshBasicMaterial color={c} transparent opacity={0.4} depthWrite={false} />
  </mesh>
);

const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

type Seg = { from: number; to: number; label: string; render: (f: number, t: number, lf: number) => React.ReactNode };

const SEATED = 1.32; // Wheeler seated head top
const T = POLICE.tableTop;

const SEGS: Seg[] = [
  {
    from: 0,
    to: 100,
    label: "police wide (tv off, normal)",
    render: (f) => (
      <>
        <Cam pos={[0.1, 1.5, 4.4]} look={[0.1, 1.05, -0.3]} fov={45} />
        <PoliceRoom frame={f} />
        <Stand p={POLICE.suspectSeat} h={SEATED} />
        <Stand p={POLICE.detectiveStand} h={1.8} c="#4b9be0" />
      </>
    ),
  },
  {
    from: 100,
    to: 200,
    label: "police TV CU (tape playing)",
    render: (f) => (
      <>
        <Cam pos={[POLICE.tv[0] - 0.62, POLICE.tv[1] + 0.02, POLICE.tv[2] + 0.5]} look={POLICE.tv} fov={38} />
        <PoliceRoom frame={f} tvOn />
      </>
    ),
  },
  {
    from: 200,
    to: 300,
    label: "office wide (layout)",
    render: (f) => (
      <>
        <Cam pos={[0.2, 1.65, 4.6]} look={[0.2, 1.35, -1.8]} fov={50} />
        <Office frame={f} />
        <Stand p={OFFICE.boardStand1} h={1.72} c="#4be07a" />
        <Stand p={OFFICE.boardStand2} h={1.8} />
        <Stand p={OFFICE.deskSeat} h={1.25} c="#4b9be0" />
      </>
    ),
  },
  {
    from: 300,
    to: 400,
    label: "chalkboard CU (curve)",
    render: (f, t) => (
      <>
        <Cam pos={mix3([OFFICE.board[0], 1.6, 2.1], [OFFICE.board[0], 1.6, 1.85], t)} look={[OFFICE.board[0], 1.6, OFFICE.board[2]]} fov={42} />
        <Office frame={f} />
      </>
    ),
  },
  {
    from: 400,
    to: 520,
    label: "lemon turntable (spotlight)",
    render: (f, _t, lf) => {
      const a = lf * 0.03;
      return (
        <>
          <Cam pos={[T[0] + Math.sin(a) * 0.36, 0.93, T[2] + Math.cos(a) * 0.36]} look={[T[0], T[1] + 0.03, T[2]]} fov={30} />
          <PoliceRoom frame={f} spotlight />
          <Lemon p={T} rotY={0.2} glint={smooth((lf % 60) / 10) * (1 - smooth(((lf % 60) - 10) / 20))} glintSpin={lf * 0.03} />
        </>
      );
    },
  },
  {
    from: 520,
    to: 600,
    label: "lemon + halves on the police table (normal light)",
    render: (f) => (
      <>
        <Cam pos={[0.05, 1.05, 0.55]} look={[0.0, 0.8, 0.02]} fov={34} />
        <PoliceRoom frame={f} />
        <Lemon p={[T[0] - 0.06, T[1], T[2] + 0.05]} rotY={0.5} />
        <LemonHalf p={[T[0] + 0.09, T[1], T[2] + 0.02]} />
        <LemonHalf p={[T[0] + 0.03, T[1], T[2] + 0.16]} r={[0, 0, 0]} scale={0.95} />
      </>
    ),
  },
  {
    from: 1163,
    to: 1230,
    label: "s20 tape: wide (detective plays the tape)",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.1, 1.5, 4.4], [0.1, 1.45, 4.0], t)} look={[0.1, 1.05, -0.3]} fov={45} />
        <PoliceRoom frame={f} tvOn={f >= 1180} />
        <Stand p={POLICE.suspectSeat} h={SEATED} />
        <Stand p={POLICE.detectiveStand} h={1.8} c="#4b9be0" />
      </>
    ),
  },
  {
    from: 1230,
    to: 1262,
    label: "s20 jaw drop: Wheeler + TV two-shot",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-0.65, 1.25, 2.1], [-0.55, 1.22, 1.8], t)} look={[0.4, 1.08, -0.45]} fov={42} />
        <PoliceRoom frame={f} tvOn />
        <Stand p={POLICE.suspectSeat} h={SEATED} />
      </>
    ),
  },
  {
    from: 1262,
    to: 1330,
    label: "s21 CU Wheeler: 'But I wore the juice!'",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.0, 1.18, 1.75], [0.0, 1.16, 1.5], t)} look={[0.0, 1.05, -0.62]} fov={40} />
        <PoliceRoom frame={f} tvOn />
        <Stand p={POLICE.suspectSeat} h={SEATED} w={0.6} />
      </>
    ),
  },
  {
    from: 1330,
    to: 1415,
    label: "s22 office: desk (reads paper / laughs)",
    render: (f, t) => (
      <>
        <Cam pos={mix3([1.05, 1.45, 2.3], [1.05, 1.42, 2.0], t)} look={[1.1, 1.12, -1.6]} fov={42} />
        <Office frame={f} />
        <Stand p={OFFICE.deskSeat} h={1.25} c="#4b9be0" />
        <Stand p={OFFICE.readStand} h={1.8} c="#4be07a" />
      </>
    ),
  },
  {
    from: 1415,
    to: 1565,
    label: "office: board 3/4 (spare)",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.9, 1.5, 1.6], [0.7, 1.5, 1.3], t)} look={[OFFICE.board[0], 1.55, OFFICE.board[2]]} fov={42} />
        <Office frame={f} />
        <Stand p={OFFICE.boardStand1} h={1.72} c="#4be07a" />
        <Stand p={OFFICE.boardStand2} h={1.8} />
      </>
    ),
  },
  {
    from: 1565,
    to: 1628,
    label: "s24 scientists at the chalkboard",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-0.72, 1.45, 3.55], [-0.72, 1.45, 3.3], t)} look={[-0.72, 1.38, OFFICE.board[2]]} fov={47} />
        <Office frame={f} />
        <Stand p={OFFICE.boardStand1} h={1.72} c="#4be07a" />
        <Stand p={OFFICE.boardStand2} h={1.8} />
      </>
    ),
  },
  {
    from: 1628,
    to: 1695,
    label: "s25 lemon hero: spotlight push",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.0, 0.94, 0.62], [0.0, 0.89, 0.4], smooth(t))} look={[T[0], T[1] + 0.03, T[2]]} fov={30} />
        <PoliceRoom frame={f} spotlight />
        <Lemon p={T} rotY={0.2} glint={f >= 1690 ? 1 - smooth((f - 1690) / 18) : 0} glintSpin={f * 0.03} />
      </>
    ),
  },
  {
    from: 1695,
    to: 1785,
    label: "s26 end card over the lemon",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.0, 1.3, 1.05], [0.0, 1.32, 1.12], t)} look={[T[0], T[1] + 0.16, T[2]]} fov={34} />
        <PoliceRoom frame={f} spotlight />
        <Lemon p={T} rotY={0.2} glint={f < 1708 ? 1 - smooth((f - 1690) / 18) : 0} glintSpin={f * 0.03} />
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
