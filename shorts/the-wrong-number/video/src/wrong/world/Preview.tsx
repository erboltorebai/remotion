// WorldPreview: the "Wrong Number" sets with the recommended hero cameras (see README.md),
// translucent stand-in boxes at the anchors, and the same bloom pass as the final video.
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Street } from "./Street";
import { MarthaHome } from "./MarthaHome";
import { LeoRoom } from "./LeoRoom";
import { STREET, HOME, LEO } from "./anchors";
import { V3, lerp, smooth } from "./toon";
import { BloomPass } from "../Bloom";

const Cam: React.FC<{ pos: V3; look: V3; fov: number }> = ({ pos, look, fov }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(...pos);
    camera.fov = fov;
    camera.near = 0.05;
    camera.far = 400;
    camera.lookAt(...look);
    camera.updateProjectionMatrix();
  });
  return null;
};

/** Stand-in for a character: translucent box from the anchor up to height h. */
const Stand: React.FC<{ p: V3; c?: string; h?: number; w?: number }> = ({ p, c = "#e04b7a", h = 1.75, w = 0.4 }) => (
  <mesh position={[p[0], p[1] + h / 2, p[2]]}>
    <boxGeometry args={[w, h, 0.18]} />
    <meshBasicMaterial color={c} transparent opacity={0.45} depthWrite={false} />
  </mesh>
);

const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

type Seg = { from: number; to: number; label: string; render: (f: number, t: number, lf: number) => React.ReactNode };

// Seated stand-ins: Martha 1.55 m -> ~1.2 m seated head top; Leo ~1.35 m seated.
const MARTHA_SIT = 1.2;
const LEO_SIT = 1.38;

const SEGS: Seg[] = [
  {
    from: 0,
    to: 60,
    label: "s01 home night: Martha + phone, 3/4 front",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.5, 1.3, 2.05], [0.4, 1.25, 1.65], t)} look={[-0.68, 1.0, -0.05]} fov={42} />
        <MarthaHome variant="night" season="rain" frame={f} phone={{ lit: true, buzz: 0 }} />
        <Stand p={HOME.marthaSeat} h={MARTHA_SIT} />
      </>
    ),
  },
  {
    from: 60,
    to: 120,
    label: "s04 home night: cupcake side wide",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.25, 1.38, 2.75], [0.18, 1.32, 2.35], t)} look={[-0.35, 0.95, -0.3]} fov={45} />
        <MarthaHome variant="night" season="rain" frame={f} phone={{ lit: false, buzz: 0 }} cupcake />
        <Stand p={HOME.marthaSeat} h={MARTHA_SIT} />
      </>
    ),
  },
  {
    from: 120,
    to: 180,
    label: "s06 CU phone (dark) by cupcake",
    render: (f) => (
      <>
        <Cam pos={[-0.2, 1.2, 0.76]} look={[-0.22, 0.79, 0.0]} fov={38} />
        <MarthaHome variant="night" season="rain" frame={f} phone={{ lit: false, buzz: 0 }} cupcake />
      </>
    ),
  },
  {
    from: 180,
    to: 260,
    label: "s09 CU phone BUZZ (lit at lf 30)",
    render: (f, _t, lf) => {
      const on = lf >= 30;
      const buzz = on ? Math.max(0, 1 - (lf - 30) / 40) : 0;
      return (
        <>
          <Cam pos={[-0.2, 1.2, 0.76]} look={[-0.22, 0.79, 0.0]} fov={38} />
          <MarthaHome variant="night" season="snow" frame={f} phone={{ lit: on, buzz }} cupcake />
        </>
      );
    },
  },
  {
    from: 260,
    to: 330,
    label: "s08 window from behind, snow",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.9, 1.5, 1.0], [0.75, 1.47, 0.55], t)} look={[0.08, 1.38, -2.4]} fov={45} />
        <MarthaHome variant="night" season="snow" frame={f} />
        <Stand p={HOME.windowStand} h={1.55} />
      </>
    ),
  },
  {
    from: 330,
    to: 390,
    label: "s11/s16 CU Martha at table",
    render: (f) => (
      <>
        <Cam pos={[0.38, 1.22, 1.05]} look={[-0.75, 1.05, -0.05]} fov={40} />
        <MarthaHome variant="night" season="rain" frame={f} phone={{ lit: false, buzz: 0 }} cupcake />
        <Stand p={HOME.marthaSeat} h={MARTHA_SIT} />
      </>
    ),
  },
  {
    from: 390,
    to: 460,
    label: "s18 golden dinner two-shot",
    render: (f) => (
      <>
        <Cam pos={[0, 1.45, 4.1]} look={[0, 1.0, -0.4]} fov={45} />
        <MarthaHome variant="golden" season="golden" frame={f} dinner />
        <Stand p={HOME.marthaSeat} h={MARTHA_SIT} />
        <Stand p={HOME.guestSeat} h={LEO_SIT} c="#4be07a" />
      </>
    ),
  },
  {
    from: 460,
    to: 540,
    label: "s19 CU Danny's cake + photo",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-0.22, 1.1, 1.08], [-0.25, 1.06, 0.92], t)} look={[-0.3, 0.92, -0.08]} fov={40} />
        <MarthaHome variant="warmNight" season="snow" frame={f} cakes dannyPhoto />
      </>
    ),
  },
  {
    from: 540,
    to: 600,
    label: "s19/s21 warm night wide: two cakes",
    render: (f) => (
      <>
        <Cam pos={[0, 1.5, 4.1]} look={[0, 1.02, -0.6]} fov={45} />
        <MarthaHome variant="warmNight" season="snow" frame={f} cakes dannyPhoto />
        <Stand p={HOME.marthaSeat} h={MARTHA_SIT} />
        <Stand p={HOME.guestSeat} h={LEO_SIT} c="#4be07a" />
      </>
    ),
  },
  {
    from: 600,
    to: 660,
    label: "s20 Leo's cake (blown out at lf 30)",
    render: (f, _t, lf) => (
      <>
        <Cam pos={[-0.12, 1.15, 1.3]} look={[0.38, 0.97, 0.0]} fov={40} />
        <MarthaHome variant="warmNight" season="snow" frame={f} cakes dannyPhoto candlesLit={lf < 30} />
        <Stand p={HOME.guestSeat} h={LEO_SIT} c="#4be07a" />
      </>
    ),
  },
  {
    from: 660,
    to: 760,
    label: "s12 Leo night: bed edge, window behind",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-0.15, 1.05, 1.55], [-0.25, 1.03, 1.2], t)} look={[-0.85, 1.12, -1.6]} fov={45} />
        <LeoRoom variant="night" frame={f} />
        <Stand p={LEO.bedSit} h={LEO_SIT} c="#4be07a" />
      </>
    ),
  },
  {
    from: 760,
    to: 820,
    label: "s15 CU Leo on bed",
    render: (f) => (
      <>
        <Cam pos={[-0.62, 1.12, 0.25]} look={[-0.95, 0.98, -1.4]} fov={40} />
        <LeoRoom variant="night" frame={f} />
        <Stand p={LEO.bedSit} h={LEO_SIT} c="#4be07a" />
      </>
    ),
  },
  {
    from: 820,
    to: 920,
    label: "s14 foster: kid alone, pull out",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.12, 0.95, 1.3], [0.3, 1.25, 3.0], smooth(t))} look={mix3([-0.1, 0.68, -0.8], [-0.05, 0.85, -0.9], t)} fov={42} />
        <LeoRoom variant="foster" frame={f} />
        <Stand p={LEO.kidSeat} h={0.95} c="#4b9be0" w={0.3} />
      </>
    ),
  },
  {
    from: 920,
    to: 1010,
    label: "s17 golden green porch: door opens",
    render: (f, t) => (
      <>
        <Cam pos={[16.0, 1.85, 6.6]} look={[14, 1.65, 0.6]} fov={45} />
        <Street variant="golden" frame={f} greenDoorOpen={smooth(t * 2 - 0.3)} />
        <Stand p={STREET.greenPorchTop} c="#4be07a" h={1.8} />
        <Stand p={STREET.greenDoor} h={1.55} />
      </>
    ),
  },
  {
    from: 1010,
    to: 1080,
    label: "street golden wide (green house)",
    render: (f) => (
      <>
        <Cam pos={[15.5, 2.2, 15]} look={[14, 2.4, 1]} fov={48} />
        <Street variant="golden" frame={f} greenDoorOpen={1} />
        <Stand p={STREET.greenPorchTop} c="#4be07a" h={1.8} />
      </>
    ),
  },
  {
    from: 1080,
    to: 1140,
    label: "s18 golden: Leo side 3/4",
    render: (f) => (
      <>
        <Cam pos={[-0.15, 1.25, 1.5]} look={[0.68, 1.05, -0.1]} fov={42} />
        <MarthaHome variant="golden" season="golden" frame={f} dinner />
        <Stand p={HOME.guestSeat} h={LEO_SIT} c="#4be07a" />
      </>
    ),
  },
  {
    from: 1140,
    to: 1200,
    label: "home night wide (layout)",
    render: (f) => (
      <>
        <Cam pos={[0.3, 1.6, 4.2]} look={[0, 1.2, -1]} fov={50} />
        <MarthaHome variant="night" season="rain" frame={f} phone={{ lit: true, buzz: 0 }} cupcake />
        <Stand p={HOME.marthaSeat} h={MARTHA_SIT} />
      </>
    ),
  },
  {
    from: 1200,
    to: 1260,
    label: "shelf: Danny's photos (warm night)",
    render: (f) => (
      <>
        <Cam pos={[-1.45, 1.5, -0.65]} look={[-1.95, 1.55, -2.3]} fov={40} />
        <MarthaHome variant="warmNight" season="snow" frame={f} cakes />
      </>
    ),
  },
  {
    from: 1260,
    to: 1425,
    label: "s21 end: warm table",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0, 1.5, 4.0], [0, 1.6, 4.5], t)} look={[0, 1.05, -0.6]} fov={45} />
        <MarthaHome variant="warmNight" season="clear" frame={f} cakes dannyPhoto dinner />
        <Stand p={HOME.marthaSeat} h={MARTHA_SIT} />
        <Stand p={HOME.guestSeat} h={LEO_SIT} c="#4be07a" />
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
