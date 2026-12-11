// WorldPreviewB: World B sets (Backstage, Studio) with the recommended cameras from B_EXPORTS.md,
// translucent stand-ins at the anchors and the same bloom pass as the video.
// Segments at the real shot frames use the real timing; frames 0-830 hold extra views.
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { V3, lerp, smooth } from "./toon";
import { BloomPass } from "../Bloom";
import { Backstage, BACK_ANCHORS as BACK } from "./Backstage";
import { Studio, STUDIO_ANCHORS as STUDIO } from "./Studio";

const Cam: React.FC<{ pos: V3; look: V3; fov: number }> = ({ pos, look, fov }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(...pos);
    camera.fov = fov;
    camera.near = 0.02;
    camera.far = 200;
    camera.lookAt(...look);
    camera.updateProjectionMatrix();
  });
  return null;
};

/** Stand-in for a character: translucent box from the anchor up to height h. */
const Stand: React.FC<{ p: V3; c?: string; h?: number; w?: number }> = ({ p, c = "#e04b7a", h = 1.75, w = 0.5 }) => (
  <mesh position={[p[0], p[1] + h / 2, p[2]]}>
    <boxGeometry args={[w, h, 0.14]} />
    <meshBasicMaterial color={c} transparent opacity={0.35} depthWrite={false} />
  </mesh>
);

const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

type Seg = { from: number; to: number; label: string; render: (f: number, t: number, lf: number) => React.ReactNode };

const ELIZ_SEATED = 1.28; // Elizabeth seated, head top
const sparkleAt = (f: number) => (f < 1546 ? 0.15 : Math.max(0.15, 1 - smooth((f - 1546) / 40) * 0.6));

export const SEGS_B: Seg[] = [
  {
    from: 0,
    to: 120,
    label: "backstage wide (work)",
    render: (f) => (
      <>
        <Cam pos={[0.25, 1.6, 3.4]} look={[0.05, 1.25, -1.0]} fov={50} />
        <Backstage variant="work" frame={f} />
        <Stand p={BACK.chairSit} h={ELIZ_SEATED} />
      </>
    ),
  },
  {
    from: 120,
    to: 240,
    label: "hero table turntable",
    render: (f, _t, lf) => {
      const a = -0.5 + lf * 0.009;
      const c = BACK.tableTop;
      return (
        <>
          <Cam pos={[c[0] + Math.sin(a) * 0.75, 1.02, c[2] + Math.cos(a) * 0.75]} look={[c[0] - 0.04, c[1] + 0.08, c[2]]} fov={36} />
          <Backstage variant="hero" frame={f} onBlink />
        </>
      );
    },
  },
  {
    from: 240,
    to: 330,
    label: "transmitter CU (work)",
    render: (f) => (
      <>
        <Cam pos={[BACK.transmitter[0] + 0.12, BACK.transmitter[1] + 0.12, BACK.transmitter[2] + 0.42]} look={BACK.transmitter} fov={36} />
        <Backstage variant="work" frame={f} micInStand />
      </>
    ),
  },
  {
    from: 330,
    to: 420,
    label: "cards + mic CU (dark)",
    render: (f) => (
      <>
        <Cam pos={[0.25, 1.05, 0.45]} look={[0.12, 0.74, 0.02]} fov={40} />
        <Backstage variant="dark" frame={f} micInStand />
      </>
    ),
  },
  {
    from: 420,
    to: 540,
    label: "studio talk wide",
    render: (f) => (
      <>
        <Cam pos={[0.0, 1.7, 5.4]} look={[-0.1, 1.45, -1.0]} fov={50} />
        <Studio variant="talk" frame={f} />
        <Stand p={STUDIO.hostSeat} h={1.32} c="#4b9be0" />
        <Stand p={STUDIO.guestSeat} h={1.25} />
      </>
    ),
  },
  {
    from: 540,
    to: 660,
    label: "infomercial wide (sparkle 1)",
    render: (f) => (
      <>
        <Cam pos={[0.0, 1.5, 4.2]} look={[0.0, 1.3, -1.0]} fov={50} />
        <Studio variant="infomercial" frame={f} sparkle={1} />
        <Stand p={STUDIO.infoStand} h={1.8} />
      </>
    ),
  },
  {
    from: 660,
    to: 838,
    label: "backstage dark wide",
    render: (f) => (
      <>
        <Cam pos={[0.25, 1.6, 3.4]} look={[0.05, 1.25, -1.0]} fov={50} />
        <Backstage variant="dark" frame={f} />
        <Stand p={BACK.chairSit} h={ELIZ_SEATED} />
      </>
    ),
  },
  // ----------------------------------------------------------- real shots
  {
    from: 838,
    to: 905,
    label: "s18 reveal (work)",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.75, 1.5, 2.45], [0.42, 1.38, 2.05], smooth(t))} look={[0.08, 1.0, -0.6]} fov={44} />
        <Backstage variant="work" frame={f} />
        <Stand p={BACK.chairSit} h={ELIZ_SEATED} />
      </>
    ),
  },
  {
    from: 905,
    to: 990,
    label: "(s19 is a 2D insert) backstage work, mid",
    render: (f) => (
      <>
        <Cam pos={[0.2, 1.3, 1.5]} look={[0.05, 0.98, -0.55]} fov={42} />
        <Backstage variant="work" frame={f} />
        <Stand p={BACK.chairSit} h={ELIZ_SEATED} />
      </>
    ),
  },
  {
    from: 990,
    to: 1056,
    label: "s20 Elizabeth CU at the mic (work)",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-0.2, 1.15, 1.75], [-0.18, 1.14, 1.55], t)} look={[0.03, 1.03, -0.5]} fov={26} />
        <Backstage variant="work" frame={f} />
        <Stand p={BACK.chairSit} h={ELIZ_SEATED} />
      </>
    ),
  },
  {
    from: 1132,
    to: 1200,
    label: "s22 talk: guest chair + host desk",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.55, 1.42, 4.3], [0.5, 1.4, 4.0], t)} look={[-0.16, 1.12, -0.7]} fov={36} />
        <Studio variant="talk" frame={f} />
        <Stand p={STUDIO.hostSeat} h={1.32} c="#4b9be0" />
        <Stand p={STUDIO.guestSeat} h={1.25} />
      </>
    ),
  },
  {
    from: 1500,
    to: 1590,
    label: "s28 infomercial: Popoff behind the bottles",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.06, 1.52, 3.05], [0.06, 1.5, 2.8], t)} look={[0.02, 1.36, -0.5]} fov={40} />
        <Studio variant="infomercial" frame={f} sparkle={sparkleAt(f)} />
        <Stand p={STUDIO.infoStand} h={1.8} />
      </>
    ),
  },
  {
    from: 1686,
    to: 1782,
    label: "s30 dark whisper",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-0.36, 1.12, 1.65], [-0.33, 1.11, 1.45], t)} look={[0.0, 1.04, -0.55]} fov={24} />
        <Backstage variant="dark" frame={f} />
        <Stand p={BACK.chairSit} h={ELIZ_SEATED} />
      </>
    ),
  },
  {
    from: 1782,
    to: 1905,
    label: "s31 hero table push-in",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-0.04, 1.24, 1.5], [-0.08, 1.14, 1.2], smooth(t))} look={[-0.14, 0.86, -0.06]} fov={34} />
        <Backstage variant="hero" frame={f} onBlink />
      </>
    ),
  },
];

export const WorldPreviewB: React.FC = () => {
  const frame = useCurrentFrame();
  const seg = SEGS_B.find((s) => frame >= s.from && frame < s.to) ?? SEGS_B[0];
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
