// WorldPreview: every set (World A + World B) at the shot-list frames of timing.ts, with the recommended
// cameras from README.md, translucent stand-ins at the anchors and the same bloom pass as the video.
// 2D-insert shots (s07, s11, s18, s23) show spare angles instead (labelled).
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Apartment } from "./Apartment";
import { Bank } from "./Bank";
import { BankStreet } from "./BankStreet";
import { PoliceRoom } from "./PoliceRoom";
import { Office } from "./Office";
import { Lemon } from "./lemonProps";
import { APT, BANK, BANKST, POLICE, OFFICE } from "./anchors";
import { V3, lerp, smooth } from "./toon";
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
const Stand: React.FC<{ p: V3; c?: string; h?: number; seat?: number }> = ({ p, c = "#e04b7a", h = 1.78, seat = 0 }) => {
  const body = seat > 0 ? h * 0.62 : h;
  const y0 = p[1] + (seat > 0 ? seat - 0.05 : 0);
  return (
    <group>
      <mesh position={[p[0], y0 + body * 0.38, p[2]]}>
        <boxGeometry args={[0.42, body * 0.76, 0.2]} />
        <meshBasicMaterial color={c} transparent opacity={0.5} depthWrite={false} />
      </mesh>
      <mesh position={[p[0], y0 + body - 0.24, p[2]]}>
        <sphereGeometry args={[0.24, 16, 12]} />
        <meshBasicMaterial color={c} transparent opacity={0.55} depthWrite={false} />
      </mesh>
    </group>
  );
};

const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

type Seg = { from: number; to: number; label: string; render: (f: number, t: number, lf: number) => React.ReactNode };

const WHEELER = "#e04b7a";
const OTHER = "#4be07a";

const SEGS: Seg[] = [
  // ------------------------------------------------ bank
  {
    from: 0,
    to: 56,
    label: "s01 bank1: strides in from the doors",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-1.7, 1.45, -0.9], [-1.5, 1.42, -0.5], smooth(t))} look={[-0.2, 1.3, 4.6]} fov={45} />
        <Bank variant="bank1" frame={f} />
        <Stand p={mix3(BANK.entrance, [-0.9, 0, 1.6], t)} c={WHEELER} />
      </>
    ),
  },
  {
    from: 56,
    to: 100,
    label: "s02 CCTV POV (from the lens) -> lobbyStand",
    render: (f) => (
      <>
        <Cam pos={BANK.cctv} look={add(BANK.lobbyStand, [0, 1.2, 0])} fov={60} />
        <Bank variant="bank1" frame={f} />
        <Stand p={BANK.lobbyStand} c={WHEELER} />
      </>
    ),
  },
  {
    from: 100,
    to: 206,
    label: "s03/s04 CU face in the lobby (teller line behind)",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-3.05, 1.52, 1.25], [-3.12, 1.52, 1.0], t)} look={add(BANK.lobbyStand, [0, 1.45, 0])} fov={34} />
        <Bank variant="bank1" frame={f} />
        <Stand p={BANK.lobbyStand} c={WHEELER} />
      </>
    ),
  },
  // ------------------------------------------------ apartment (day)
  {
    from: 206,
    to: 262,
    label: "s05 kitchen: behind the island (lemons in front)",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-1.5, 1.5, 1.35], [-1.55, 1.48, 1.1], t)} look={[-1.65, 1.2, -1.1]} fov={40} />
        <Apartment variant="day" frame={f} />
        <Stand p={APT.cookStand} c={WHEELER} />
      </>
    ),
  },
  {
    from: 262,
    to: 340,
    label: "s06 kitchen: genius lemon, push in",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-1.55, 1.48, 1.0], [-1.6, 1.46, 0.55], smooth(t))} look={[-1.65, 1.35, -1.3]} fov={40} />
        <Apartment variant="day" frame={f} />
        <Stand p={APT.cookStand} c={WHEELER} />
      </>
    ),
  },
  {
    from: 340,
    to: 414,
    label: "(s07 insert) spare: kitchen wide",
    render: (f) => (
      <>
        <Cam pos={[-0.6, 1.65, 3.6]} look={[-1.6, 1.25, -1.4]} fov={48} />
        <Apartment variant="day" frame={f} />
        <Stand p={APT.cookStand} c={WHEELER} />
      </>
    ),
  },
  {
    from: 414,
    to: 470,
    label: "s08a mirror POV (mirrorCam)",
    render: (f) => (
      <>
        <Cam pos={[-3.45, 1.58, -1.15]} look={[-2.6, 1.48, -1.15]} fov={50} />
        <Apartment variant="day" frame={f} mirrorCam />
        <Stand p={APT.mirrorStand} c={WHEELER} />
      </>
    ),
  },
  {
    from: 470,
    to: 523,
    label: "s08b mirror 3/4 (he faces -1, mirror on the left wall)",
    render: (f) => (
      <>
        <Cam pos={[-1.15, 1.55, 0.95]} look={[-3.0, 1.42, -1.3]} fov={42} />
        <Apartment variant="day" frame={f} />
        <Stand p={APT.mirrorStand} c={WHEELER} />
      </>
    ),
  },
  {
    from: 523,
    to: 560,
    label: "s09 picks up the Polaroid (selfieStand, medium)",
    render: (f) => (
      <>
        <Cam pos={[0.25, 1.45, 2.3]} look={[0.4, 1.3, -0.4]} fov={42} />
        <Apartment variant="day" frame={f} />
        <Stand p={APT.selfieStand} c={WHEELER} />
      </>
    ),
  },
  {
    from: 560,
    to: 618,
    label: "s10 selfie, front (lamp at top of frame)",
    render: (f) => (
      <>
        <Cam pos={[0.45, 1.25, 1.75]} look={[0.55, 1.6, -0.4]} fov={50} />
        <Apartment variant="day" frame={f} />
        <Stand p={APT.selfieStand} c={WHEELER} />
      </>
    ),
  },
  {
    from: 618,
    to: 695,
    label: "(s11 insert) spare: the ceiling lamp from below (Polaroid view)",
    render: (f) => (
      <>
        <Cam pos={[0.55, 1.45, -0.25]} look={APT.ceilingLamp} fov={40} />
        <Apartment variant="day" frame={f} />
      </>
    ),
  },
  {
    from: 695,
    to: 770,
    label: "s12 side angle: camera aimed at the lamp; push at f746",
    render: (f, _t, lf) => {
      const k = smooth((lf - 51) / 14);
      return (
        <>
          <Cam pos={mix3([0.75, 1.3, 2.7], [0.7, 1.45, 1.7], k)} look={mix3([0.7, 1.62, -0.4], [0.62, 1.75, -0.4], k)} fov={lerp(48, 42, k)} />
          <Apartment variant="day" frame={f} />
          <Stand p={APT.selfieStand} c={WHEELER} />
        </>
      );
    },
  },
  {
    from: 770,
    to: 800,
    label: "s13 happy shrug (medium)",
    render: (f) => (
      <>
        <Cam pos={[0.45, 1.42, 1.95]} look={[0.35, 1.22, -0.4]} fov={40} />
        <Apartment variant="day" frame={f} />
        <Stand p={APT.selfieStand} c={WHEELER} />
      </>
    ),
  },
  // ------------------------------------------------ street + bank
  {
    from: 800,
    to: 862,
    label: "s14 street bank1: struts in, bridge behind",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-3.6, 1.35, 4.7], [-3.3, 1.35, 4.5], t)} look={[9, 3.2, -1.5]} fov={46} />
        <BankStreet variant="bank1" frame={f} />
        <Stand p={mix3(BANKST.walkFrom, BANKST.walkTo, t)} c={WHEELER} />
      </>
    ),
  },
  {
    from: 862,
    to: 925,
    label: "s15 low angle: looks up at the security camera",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-3.4, 0.32, 2.05], [-3.38, 0.34, 1.9], t)} look={[-3.8, 1.55, -1.05]} fov={52} />
        <Bank variant="bank1" frame={f} />
        <Stand p={BANK.lobbyStand} c={WHEELER} />
      </>
    ),
  },
  {
    from: 925,
    to: 972,
    label: "s16 CCTV POV: smile + thumbs up",
    render: (f) => (
      <>
        <Cam pos={BANK.cctv} look={add(BANK.lobbyStand, [0, 1.2, 0])} fov={58} />
        <Bank variant="bank1" frame={f} />
        <Stand p={BANK.lobbyStand} c={WHEELER} />
      </>
    ),
  },
  {
    from: 972,
    to: 1022,
    label: "s17 street bank2: skips out with the bag",
    render: (f, t) => (
      <>
        <Cam pos={[-3.2, 1.3, 5.6]} look={[4, 2.6, 0.6]} fov={46} />
        <BankStreet variant="bank2" frame={f} />
        <Stand p={mix3(BANKST.door, [-1.6, 0, 3.4], t)} c={WHEELER} />
      </>
    ),
  },
  {
    from: 1022,
    to: 1066,
    label: "(s18 insert) spare: bridge establishing",
    render: (f) => (
      <>
        <Cam pos={[24, 2.2, 4]} look={[128, 16, -25]} fov={40} />
        <BankStreet variant="bank1" frame={f} />
      </>
    ),
  },
  {
    from: 1066,
    to: 1110,
    label: "(s18 insert) spare: bank2 lobby wide toward the tellers",
    render: (f) => (
      <>
        <Cam pos={[1.2, 1.7, 4.0]} look={[-0.6, 1.7, -4.5]} fov={50} />
        <Bank variant="bank2" frame={f} />
        <Stand p={BANK.teller} c={OTHER} h={1.7} />
        <Stand p={BANK.tellerFront} c={WHEELER} />
      </>
    ),
  },
  // ------------------------------------------------ apartment night
  {
    from: 1110,
    to: 1137,
    label: "s19a night arrest, inside -> open door, police lights",
    render: (f) => (
      <>
        <Cam pos={[1.7, 1.5, 2.3]} look={[0.3, 1.15, -3.0]} fov={45} />
        <Apartment variant="night" frame={f} policeLights />
        <Stand p={APT.door} c={WHEELER} />
        <Stand p={add(APT.door, [-0.55, 0, 0.3])} c={OTHER} h={1.82} />
        <Stand p={add(APT.door, [0.6, 0, 0.35])} c={OTHER} h={1.75} />
      </>
    ),
  },
  {
    from: 1137,
    to: 1163,
    label: "s19b night arrest, from the lot behind the cruiser",
    render: (f) => (
      <>
        <Cam pos={[-2.4, 1.75, -11.6]} look={[0.35, 1.25, -3.3]} fov={40} />
        <Apartment variant="night" frame={f} policeLights />
        <Stand p={APT.doorOutside} c={WHEELER} />
        <Stand p={add(APT.doorOutside, [-0.6, 0, 0.1])} c={OTHER} h={1.82} />
        <Stand p={add(APT.doorOutside, [0.6, 0, 0.1])} c={OTHER} h={1.75} />
      </>
    ),
  },
  // ------------------------------------------------ World B (cameras from B_EXPORTS.md)
  {
    from: 1163,
    to: 1230,
    label: "s20 police tape wide (tvOn from f1180)",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0.1, 1.5, 4.4], [0.1, 1.45, 4.0], t)} look={[0.1, 1.05, -0.3]} fov={45} />
        <PoliceRoom frame={f} tvOn={f >= 1180} />
        <Stand p={POLICE.detectiveStand} c={OTHER} />
        <Stand p={POLICE.suspectSeat} c={WHEELER} seat={0.47} />
      </>
    ),
  },
  {
    from: 1230,
    to: 1262,
    label: "s20 jaw drop two-shot",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-0.65, 1.25, 2.1], [-0.55, 1.22, 1.8], t)} look={[0.4, 1.08, -0.45]} fov={42} />
        <PoliceRoom frame={f} tvOn />
        <Stand p={POLICE.suspectSeat} c={WHEELER} seat={0.47} />
      </>
    ),
  },
  {
    from: 1262,
    to: 1330,
    label: "s21 CU 'But I wore the juice!'",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0, 1.18, 1.75], [0, 1.16, 1.5], t)} look={[0, 1.05, -0.62]} fov={40} />
        <PoliceRoom frame={f} />
        <Stand p={POLICE.suspectSeat} c={WHEELER} seat={0.47} />
      </>
    ),
  },
  {
    from: 1330,
    to: 1415,
    label: "s22 office desk",
    render: (f, t) => (
      <>
        <Cam pos={mix3([1.05, 1.45, 2.3], [1.05, 1.42, 2.0], t)} look={[1.1, 1.12, -1.6]} fov={42} />
        <Office frame={f} />
        <Stand p={OFFICE.deskSeat} c={OTHER} seat={0.5} />
        <Stand p={OFFICE.readStand} c="#4b9be0" />
      </>
    ),
  },
  {
    from: 1415,
    to: 1565,
    label: "(s23 insert) spare: chalkboard CU",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-0.75, 1.6, 2.1], [-0.75, 1.6, 1.85], t)} look={[-0.75, 1.6, -2.145]} fov={42} />
        <Office frame={f} />
      </>
    ),
  },
  {
    from: 1565,
    to: 1628,
    label: "s24 scientists at the board",
    render: (f, t) => (
      <>
        <Cam pos={mix3([-0.72, 1.45, 3.55], [-0.72, 1.45, 3.3], t)} look={[-0.72, 1.38, -2.145]} fov={47} />
        <Office frame={f} />
        <Stand p={OFFICE.boardStand1} c={OTHER} />
        <Stand p={OFFICE.boardStand2} c="#4b9be0" />
      </>
    ),
  },
  {
    from: 1628,
    to: 1695,
    label: "s25 lemon hero, spotlight push",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0, 0.94, 0.62], [0, 0.89, 0.4], smooth(t))} look={[0, 0.79, 0.04]} fov={30} />
        <PoliceRoom frame={f} spotlight />
        <Lemon p={POLICE.tableTop} rotY={0.2} glint={f >= 1690 ? 1 - smooth((f - 1690) / 18) : 0} glintSpin={f * 0.03} />
      </>
    ),
  },
  {
    from: 1695,
    to: 1785,
    label: "s26 end card over the lemon",
    render: (f, t) => (
      <>
        <Cam pos={mix3([0, 1.3, 1.05], [0, 1.32, 1.12], t)} look={[0, 0.92, 0.04]} fov={34} />
        <PoliceRoom frame={f} spotlight />
        <Lemon p={POLICE.tableTop} rotY={0.2} />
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
