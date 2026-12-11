// WorldPreview (World A): the crusade hall at every stage shot of timing.ts, with the recommended cameras
// from README.md, translucent stand-ins at the anchors and the same bloom pass as the video.
// Non-stage shots (backstage / studio / inserts) show spare hall angles instead (labelled "spare").
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Stage } from "./Stage";
import { Podium } from "./propsA";
import { STAGE, HALL } from "./anchors";
import { V3, lerp, smooth, clamp01 } from "./toon";
import { BloomPass } from "../Bloom";

const Cam: React.FC<{ pos: V3; look: V3; fov: number }> = ({ pos, look, fov }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(...pos);
    camera.fov = fov;
    camera.near = 0.05;
    camera.far = 400;
    camera.up.set(0, 1, 0);
    camera.lookAt(...look);
    camera.updateProjectionMatrix();
  });
  return null;
};

/** Stand-in for a character: translucent box from the anchor up to height h, with a head ball. */
const Stand: React.FC<{ p: V3; c?: string; h?: number; seat?: number }> = ({ p, c = "#e04b7a", h = 1.8, seat = 0 }) => {
  const body = seat > 0 ? h * 0.62 : h;
  const y0 = p[1] + (seat > 0 ? seat - 0.05 : 0);
  return (
    <group>
      <mesh position={[p[0], y0 + body * 0.38, p[2]]}>
        <boxGeometry args={[0.42, body * 0.76, 0.2]} />
        <meshBasicMaterial color={c} transparent opacity={0.6} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[p[0], y0 + body - 0.24, p[2]]}>
        <sphereGeometry args={[0.24, 16, 12]} />
        <meshBasicMaterial color={c} transparent opacity={0.65} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
};

const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

type Seg = { from: number; to: number; label: string; render: (f: number, t: number, lf: number) => React.ReactNode };

const POP = "#ff4fa0";
const LADY = "#4be07a";
const GRAN = "#4b9be0";
const RANDI = "#ffd23f";
const SEAT = HALL.SEAT_H;
const C = STAGE.center;

const SEGS: Seg[] = [
  {
    from: 0,
    to: 34,
    label: "s01 hero wide from the back, push",
    render: (f, t) => (
      <>
        <Cam pos={mix3([1.4, 5.2, 26.5], [1.1, 4.8, 23.5], smooth(t))} look={[0, 4.6, -4]} fov={48} />
        <Stage variant="show" frame={f} crowdCheer={0.55} />
        <Stand p={C} c={POP} />
      </>
    ),
  },
  {
    from: 34,
    to: 62,
    label: "s02 MCU Popoff front",
    render: (f) => (
      <>
        <Cam pos={[0.15, 2.55, 0.9]} look={add(C, [0, 1.45, 0])} fov={30} />
        <Stage variant="show" frame={f} crowdCheer={0.3} />
        <Stand p={C} c={POP} />
      </>
    ),
  },
  {
    from: 62,
    to: 92,
    label: "s03 over Popoff's shoulder -> lady; spot lands f66",
    render: (f) => (
      <>
        <Cam pos={[1.0, 2.75, 0.5]} look={add(STAGE.ladySeat, [0, 1.0, 0])} fov={40} />
        <Stage variant="show" frame={f} crowdCheer={0.15} spot={{ target: STAGE.ladySeat, on: clamp01((f - 66) / 3) }} />
        <Stand p={STAGE.stageFront} c={POP} />
        <Stand p={STAGE.ladySeat} c={LADY} h={1.6} seat={SEAT} />
      </>
    ),
  },
  {
    from: 92,
    to: 130,
    label: "s04 CU Popoff receiving (light from above)",
    render: (f) => (
      <>
        <Cam pos={[0.1, 2.75, -1.15]} look={add(C, [0, 1.6, 0])} fov={28} />
        <Stage variant="show" frame={f} godRay={0.35} crowdCheer={0.1} />
        <Stand p={C} c={POP} />
      </>
    ),
  },
  {
    from: 130,
    to: 176,
    label: "s05 over the shoulder: the lady stands (spot)",
    render: (f) => (
      <>
        <Cam pos={[0.75, 2.6, 0.7]} look={add(STAGE.ladyStand, [0, 1.15, 0])} fov={32} />
        <Stage variant="show" frame={f} crowdCheer={0.2} spot={{ target: STAGE.ladyStand, on: 1 }} />
        <Stand p={STAGE.stageFront} c={POP} />
        <Stand p={STAGE.ladyStand} c={LADY} h={1.6} />
      </>
    ),
  },
  {
    from: 176,
    to: 250,
    label: "s06 Popoff struts (from the front rows)",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-3.0, 2.0, 7.4], [-2.0, 2.0, 6.8], smooth(t))} look={[0, 2.3, -2]} fov={42} />
        <Stage variant="show" frame={f} crowdCheer={0.25} />
        <Stand p={[lerp(-3, 3, t), SEAT * 0 + 1.0, -1.6]} c={POP} />
      </>
    ),
  },
  {
    from: 250,
    to: 320,
    label: "s07 low angle, god-ray at f282",
    render: (f) => (
      <>
        <Cam pos={[0.7, 1.3, 1.7]} look={[0, 4.6, -2.5]} fov={50} />
        <Stage variant="show" frame={f} godRay={smooth((f - 280) / 8)} crowdCheer={0.2} />
        <Stand p={C} c={POP} />
      </>
    ),
  },
  {
    from: 320,
    to: 380,
    label: "s08 super wide from the balcony",
    render: (f, t) => (
      <>
        <Cam pos={mix3([2.5, 12.2, 33.6], [2.2, 11.8, 32.6], t)} look={[0, 1.6, 0]} fov={50} />
        <Stage variant="show" frame={f} crowdCheer={0.45} />
        <Stand p={C} c={POP} />
      </>
    ),
  },
  {
    from: 380,
    to: 428,
    label: "s09 behind Popoff, spot searches (f392)",
    render: (f, _t, lf) => {
      const target = mix3([7, 0, 16], [STAGE.grandpaStand[0] + 2, 0, STAGE.grandpaStand[2] + 2.5], smooth((lf - 12) / 36));
      return (
        <>
          <Cam pos={[-1.3, 2.9, 0.1]} look={add(STAGE.grandpaStand, [0.6, 1.0, 0])} fov={44} />
          <Stage variant="show" frame={f} crowdCheer={0.2} spot={{ target, on: 1 }} />
          <Stand p={STAGE.stageFront} c={POP} />
          <Stand p={STAGE.grandpaStand} c={GRAN} h={1.72} />
        </>
      );
    },
  },
  {
    from: 428,
    to: 466,
    label: "s10 spot snaps onto the grandpa (f430)",
    render: (f) => (
      <>
        <Cam pos={[-0.7, 2.55, 2.4]} look={add(STAGE.grandpaStand, [0, 1.1, 0])} fov={30} />
        <Stage variant="show" frame={f} crowdCheer={0.25} spot={{ target: STAGE.grandpaStand, on: 1 }} />
        <Stand p={STAGE.grandpaStand} c={GRAN} h={1.72} />
      </>
    ),
  },
  {
    from: 466,
    to: 510,
    label: "s11 crowd goes wild (cheer 1)",
    render: (f) => (
      <>
        <Cam pos={[0.3, 2.1, 3.3]} look={[0, 2.6, 14]} fov={56} />
        <Stage variant="show" frame={f} crowdCheer={1} spot={{ target: STAGE.grandpaStand, on: 1 }} />
        <Stand p={STAGE.grandpaStand} c={GRAN} h={1.72} />
      </>
    ),
  },
  {
    from: 510,
    to: 570,
    label: "s12 Randi, back row, stage behind, push",
    render: (f, t) => (
      <>
        <Cam pos={mix3([1.75, 4.75, 34.4], [1.6, 4.65, 33.6], smooth(t))} look={[0.6, 3.9, 18]} fov={40} />
        <Stage variant="show" frame={f} crowdCheer={0.8} />
        <Stand p={STAGE.randiSeat} c={RANDI} h={1.68} seat={SEAT} />
        <Stand p={C} c={POP} />
      </>
    ),
  },
  {
    from: 570,
    to: 600,
    label: "s13 CU Randi (binoculars)",
    render: (f) => (
      <>
        <Cam pos={[1.55, 4.35, 33.4]} look={add(STAGE.randiSeat, [0, 1.0, 0])} fov={30} />
        <Stage variant="show" frame={f} crowdCheer={0.5} />
        <Stand p={STAGE.randiSeat} c={RANDI} h={1.68} seat={SEAT} />
      </>
    ),
  },
  {
    from: 600,
    to: 655,
    label: "s14 binocular POV (long lens from Randi) -> ear",
    render: (f, t) => (
      <>
        <Cam pos={[1.25, 4.3, 31.0]} look={add(C, [0, 1.62, 0])} fov={lerp(4.6, 2.0, smooth(t * 1.4))} />
        <Stage variant="show" frame={f} crowdCheer={0.3} />
        <Stand p={C} c={POP} />
      </>
    ),
  },
  {
    from: 655,
    to: 700,
    label: "s15 Randi opens the briefcase",
    render: (f) => (
      <>
        <Cam pos={[1.15, 4.85, 33.8]} look={add(STAGE.randiSeat, [-0.1, 0.5, -2.6])} fov={40} />
        <Stage variant="show" frame={f} crowdCheer={0.4} />
        <Stand p={STAGE.randiSeat} c={RANDI} h={1.68} seat={SEAT} />
      </>
    ),
  },
  {
    from: 700,
    to: 768,
    label: "(s16 insert) spare: reverse from the stage to the balcony + spot",
    render: (f) => (
      <>
        <Cam pos={[0.5, 2.4, -1.5]} look={[0, 6, 26]} fov={52} />
        <Stage variant="show" frame={f} crowdCheer={0.6} spot={{ target: STAGE.center, on: 1 }} />
        <Stand p={C} c={POP} />
      </>
    ),
  },
  {
    from: 768,
    to: 838,
    label: "s17 Randi with headphones, push",
    render: (f, t) => (
      <>
        <Cam pos={[1.6, 4.45, 33.3]} look={add(STAGE.randiSeat, [-0.1, 0.95, 0])} fov={lerp(34, 27, smooth(t))} />
        <Stage variant="show" frame={f} crowdCheer={0.3} />
        <Stand p={STAGE.randiSeat} c={RANDI} h={1.68} seat={SEAT} />
      </>
    ),
  },
  {
    from: 838,
    to: 1056,
    label: "(s18-s20 backstage) spare: side of the stage",
    render: (f) => (
      <>
        <Cam pos={[-8.5, 3.2, 5.5]} look={[1, 2.4, -3]} fov={46} />
        <Stage variant="show" frame={f} crowdCheer={0.3} />
        <Stand p={C} c={POP} />
      </>
    ),
  },
  {
    from: 1056,
    to: 1132,
    label: "s21 CU Popoff, finger to the ear (3/4)",
    render: (f) => (
      <>
        <Cam pos={[-0.55, 2.75, -0.85]} look={add(C, [0, 1.6, 0])} fov={26} />
        <Stage variant="show" frame={f} crowdCheer={0.2} />
        <Stand p={C} c={POP} />
      </>
    ),
  },
  {
    from: 1132,
    to: 1254,
    label: "(s22-s23 studio / insert) spare: dark hall, spot on centre",
    render: (f) => (
      <>
        <Cam pos={[3.5, 2.6, 9]} look={[0, 2.4, -2.5]} fov={44} />
        <Stage variant="dark" frame={f} spot={{ target: STAGE.center, on: 1 }} />
        <Stand p={C} c={POP} />
      </>
    ),
  },
  {
    from: 1254,
    to: 1320,
    label: "s24 podium, press mics (flashes)",
    render: (f) => (
      <>
        <Cam pos={[0.7, 2.15, 2.7]} look={add(STAGE.podiumStand, [0, 1.35, 0])} fov={38} />
        <Stage variant="show" frame={f} crowdCheer={0} />
        <Podium p={STAGE.podium} frame={f} flashes={1} />
        <Stand p={STAGE.podiumStand} c={POP} />
      </>
    ),
  },
  {
    from: 1320,
    to: 1395,
    label: "s25 podium closer",
    render: (f) => (
      <>
        <Cam pos={[0.25, 2.5, 0.75]} look={add(STAGE.podiumStand, [0, 1.48, 0])} fov={30} />
        <Stage variant="show" frame={f} crowdCheer={0} />
        <Podium p={STAGE.podium} frame={f} flashes={0.6} />
        <Stand p={STAGE.podiumStand} c={POP} />
      </>
    ),
  },
  {
    from: 1395,
    to: 1470,
    label: "s26 empty hall, banks clunk off f1433/41/49/57",
    render: (f, t) => {
      const off = [1433, 1441, 1449, 1457].filter((k) => f >= k).length;
      return (
        <>
          <Cam pos={mix3([-0.7, 1.55, 14.5], [-0.6, 1.5, 13.5], t)} look={[0, 2.3, -2.5]} fov={40} />
          <Stage variant="empty" frame={f} lightsOff={off} />
          <Stand p={C} c={POP} />
        </>
      );
    },
  },
  {
    from: 1470,
    to: 1500,
    label: "s27 dark hall, spot clunks on f1476",
    render: (f) => (
      <>
        <Cam pos={[0, 2.3, 13]} look={[0, 2.6, -2.5]} fov={40} />
        <Stage variant="dark" frame={f} spot={f >= 1476 ? { target: C, on: 1 } : null} />
        <Stand p={C} c={POP} />
      </>
    ),
  },
  {
    from: 1500,
    to: 1590,
    label: "(s28 studio) spare: empty hall from the stage",
    render: (f) => (
      <>
        <Cam pos={[1.5, 2.8, -1]} look={[0, 2.5, 20]} fov={50} />
        <Stage variant="empty" frame={f} />
      </>
    ),
  },
  {
    from: 1590,
    to: 1686,
    label: "s29 MCU Popoff points at you, slow push",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.15, 2.55, 1.3], [0.1, 2.55, 0.5], smooth(t))} look={add(C, [0, 1.45, 0])} fov={30} />
        <Stage variant="show" frame={f} crowdCheer={0.2} />
        <Stand p={C} c={POP} />
      </>
    ),
  },
  {
    from: 1686,
    to: 1905,
    label: "(s30-s31 backstage) spare: god-ray wide",
    render: (f) => (
      <>
        <Cam pos={[0, 3.2, 9]} look={[0, 4.5, -2.5]} fov={52} />
        <Stage variant="show" frame={f} godRay={1} crowdCheer={0.7} />
        <Stand p={C} c={POP} />
      </>
    ),
  },
];

export const WorldPreview: React.FC = () => {
  const frame = useCurrentFrame();
  const seg = SEGS.find((s) => frame >= s.from && frame < s.to) ?? SEGS[0];
  const t = (frame - seg.from) / (seg.to - seg.from);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <ThreeCanvas width={1080} height={1920} gl={{ antialias: true }} camera={{ fov: 45, position: [0, 2, 10] }}>
        {seg.render(frame, t, frame - seg.from)}
        <BloomPass intensity={0.55} width={1080} height={1920} />
      </ThreeCanvas>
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
        {seg.label} · f{frame}
      </div>
    </AbsoluteFill>
  );
};
