// WorldPreview: cycles through the sets with typical cameras + 1.75 m stand-in boxes at anchors.
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Street } from "./Street";
import { STREET, LIVING, SHOP } from "./anchors";
import { LivingRoom } from "./LivingRoom";
import { PizzaShop } from "./PizzaShop";
import { V3, lerp, smooth } from "./toon";

const Cam: React.FC<{ pos: V3; look: V3; fov: number }> = ({
  pos,
  look,
  fov,
}) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(...pos);
    camera.fov = fov;
    camera.near = 0.1;
    camera.far = 400;
    camera.lookAt(...look);
    camera.updateProjectionMatrix();
  });
  return null;
};

const Stand: React.FC<{ p: V3; c?: string; h?: number }> = ({
  p,
  c = "#e04b7a",
  h = 1.75,
}) => (
  <mesh position={[p[0], p[1] + h / 2, p[2]]}>
    <boxGeometry args={[0.42, h, 0.22]} />
    <meshBasicMaterial color={c} transparent opacity={0.75} />
  </mesh>
);

const mix3 = (a: V3, b: V3, t: number): V3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

type Seg = {
  from: number;
  to: number;
  render: (f: number, t: number) => React.ReactNode;
  label: string;
};

const SEGS: Seg[] = [
  {
    from: 0,
    to: 100,
    label: "street nightRain wide",
    render: (f, t) => (
      <>
        <Cam pos={[2.6, 2.4, 17.5]} look={[0.6, 2.6, 2]} fov={52} />
        <Street
          variant="nightRain"
          frame={f}
          porchLight
          scooter={{
            x: lerp(-14, STREET.scooterStop[0], smooth(t * 1.6)),
            headlight: true,
          }}
        />
        <Stand p={STREET.porchTop} />
      </>
    ),
  },
  {
    from: 100,
    to: 200,
    label: "porch steps low side",
    render: (f) => (
      <>
        <Cam pos={[4.6, 1.0, 4.6]} look={[0, 1.4, 1.4]} fov={46} />
        <Street variant="nightRain" frame={f} porchLight />
        <Stand p={[0, 0.3, 2.65]} />
        <Stand p={STREET.porchTop} c="#4be07a" />
      </>
    ),
  },
  {
    from: 200,
    to: 300,
    label: "door OTS -> interior",
    render: (f, t) => (
      <>
        <Cam
          pos={mix3(
            [0.55, 2.25, 2.6],
            [0.2, 1.9, 0.4],
            smooth((t - 0.3) / 0.7),
          )}
          look={mix3([0, 1.7, -1], [0.3, 1.3, -3.3], smooth((t - 0.3) / 0.7))}
          fov={45}
        />
        <Street
          variant="nightRain"
          frame={f}
          porchLight
          doorOpen={smooth(t * 3)}
        />
        <Stand p={STREET.haroldDoor} h={1.65} c="#4be07a" />
        <Stand p={[0.45, 0.6, 1.4]} />
      </>
    ),
  },
  {
    from: 300,
    to: 400,
    label: "street dayGray FOR SALE",
    render: (f) => (
      <>
        <Cam pos={[-3.5, 1.8, 13]} look={[0, 1.8, 2.5]} fov={50} />
        <Street variant="dayGray" frame={f} forSale />
        <Stand p={STREET.yardPath} />
        <Stand p={STREET.neighborStand} c="#9b6be0" h={1.66} />
      </>
    ),
  },
  {
    from: 400,
    to: 500,
    label: "nightClear green house",
    render: (f, t) => (
      <>
        {t < 0.5 ? (
          <Cam pos={[16.0, 2.0, 7.5]} look={[14, 1.8, 0.5]} fov={48} />
        ) : (
          <Cam pos={[15.5, 2.2, 16]} look={[14, 2.6, 1]} fov={50} />
        )}
        <Street
          variant="nightClear"
          frame={f}
          greenDoorOpen={smooth(t * 2 - 0.4)}
        />
        <Stand p={STREET.greenPorchTop} />
        <Stand p={STREET.greenDoor} c="#e0c04b" h={1.55} />
      </>
    ),
  },
  {
    from: 500,
    to: 600,
    label: "steps sit dayGray",
    render: (f) => (
      <>
        <Cam pos={[1.2, 1.0, 5.6]} look={[0, 1.0, 2.2]} fov={45} />
        <Street variant="dayGray" frame={f} forSale />
        <Stand p={STREET.stepSit} h={1.2} />
      </>
    ),
  },
  {
    from: 600,
    to: 700,
    label: "nightRain from porch looking out",
    render: (f) => (
      <>
        <Cam pos={[-0.8, 2.2, 0.6]} look={[2.0, 1.0, 10]} fov={50} />
        <Street
          variant="nightRain"
          frame={f}
          porchLight
          scooter={{ x: 1.9, headlight: false }}
        />
        <Stand p={STREET.yardPath} />
      </>
    ),
  },
  {
    from: 700,
    to: 800,
    label: "living warm wide (rain)",
    render: (f, t) => (
      <>
        <Cam pos={[0, 1.45, lerp(4.8, 4.4, t)]} look={[0, 1.15, -1]} fov={50} />
        <LivingRoom variant="warm" season="rain" frame={f} slicesLeft={6} />
        <Stand p={LIVING.jakeSeat} h={1.25} />
        <Stand p={LIVING.haroldSeat} h={1.15} c="#4be07a" />
      </>
    ),
  },
  {
    from: 800,
    to: 900,
    label: "living dim: window + empty chair",
    render: (f) => (
      <>
        <Cam pos={[1.6, 1.45, 3.4]} look={[0.3, 1.3, -2.4]} fov={48} />
        <LivingRoom variant="dim" season="rain" frame={f} slicesLeft={0} />
        <Stand p={LIVING.windowStand} h={1.65} c="#4be07a" />
      </>
    ),
  },
  {
    from: 900,
    to: 1000,
    label: "living golden two-shot",
    render: (f) => (
      <>
        <Cam pos={[0.2, 1.35, 4.0]} look={[0, 1.05, -0.6]} fov={50} />
        <LivingRoom variant="golden" season="golden" frame={f} slicesLeft={4} />
        <Stand p={LIVING.jakeSeat} h={1.25} />
        <Stand p={LIVING.haroldSeat} h={1.15} c="#4be07a" />
      </>
    ),
  },
  {
    from: 1000,
    to: 1060,
    label: "living dim: phone corner",
    render: (f) => (
      <>
        <Cam pos={[-0.6, 1.5, 1.6]} look={[-2.6, 1.05, -1.6]} fov={50} />
        <LivingRoom variant="dim" season="snow" frame={f} phoneOffHook />
        <Stand p={LIVING.phoneStand} h={1.65} c="#4be07a" />
      </>
    ),
  },
  {
    from: 1060,
    to: 1120,
    label: "living warm spring wide",
    render: (f) => (
      <>
        <Cam pos={[0.3, 1.5, 4.6]} look={[0, 1.2, -1]} fov={50} />
        <LivingRoom variant="warm" season="spring" frame={f} slicesLeft={3} />
        <Stand p={LIVING.jakeSeat} h={1.25} />
        <Stand p={LIVING.haroldSeat} h={1.15} c="#4be07a" />
      </>
    ),
  },
  {
    from: 1120,
    to: 1200,
    label: "pizza shop",
    render: (f, t) => (
      <>
        <Cam pos={[1.9, 1.65, 4.4]} look={[0.7, 1.75, -2]} fov={50} />
        <PizzaShop frame={f} clockMinutes={lerp(0, 40, t)} />
        <Stand p={SHOP.jakeStand} />
      </>
    ),
  },
  {
    from: 1200,
    to: 1275,
    label: "shop clock + screen close",
    render: (f, t) => (
      <>
        <Cam pos={[1.5, 1.9, 1.3]} look={[0.6, 2.0, -3]} fov={50} />
        <PizzaShop frame={f} clockMinutes={lerp(15, 40, t)} />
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
      <ThreeCanvas
        width={1080}
        height={1920}
        gl={{ antialias: true }}
        camera={{ fov: 50, position: [0, 2, 10] }}
      >
        {seg.render(frame, t)}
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
