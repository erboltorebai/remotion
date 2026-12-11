// CharsPreview: review sheet for the "Hello, Petey" cast: lineups, every new pose,
// carries, headphones, earpiece close-ups (res 3) and expression sheets. Frame map: CARDS (40 f unless `len`), then
// one expression sheet per SHEETS entry (20 f each). The card label shows
// "index: label (f<frame in card>)".
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Character } from "./Character";
import { CENTER_X, DESIGN_W, PPM, RES, SOLE_Y, SPECS, drawCharacter, headsOf } from "./toon";
import type { Carry, CharId, Expr, Pose } from "./types";
import { ALL_EXPRS } from "./types";

type V3 = [number, number, number];

const Cam: React.FC<{ pos: V3; look: V3; fov: number }> = ({ pos, look, fov }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(...pos);
    camera.fov = fov;
    camera.near = 0.1;
    camera.far = 200;
    camera.lookAt(...look);
    camera.updateProjectionMatrix();
  });
  return null;
};

type C = {
  char: CharId;
  pose: Pose;
  expr: Expr;
  facing: 1 | -1 | 0;
  x: number;
  z?: number;
  talking?: boolean;
  carry?: Carry;
  seat?: number | null; // chair seat height (draws a chair)
  table?: number | null; // table / desk / podium top height (draws a box in front)
  res?: number;
  mirror?: boolean;
  sheen?: number;
  drip?: number | "anim"; // "anim" = 0..1 over 60 f
  opacity?: number | "anim"; // "anim" = fades 1 -> 0.25 over 0-20
  earpiece?: number | "anim"; // "anim" = 0 -> 1 over 0-40 (glint from 0.5)
  headphones?: boolean;
};
type Card = {
  label: string;
  len?: number;
  cam: { pos: V3; look: V3; fov: number };
  chars: C[];
  backdrop?: boolean; // striped wall behind (to judge opacity)
  night?: boolean;
};

const W8 = { pos: [0, 1.0, 14.5] as V3, look: [0, 0.95, 0] as V3, fov: 36 };
const WIDE = { pos: [0, 1.0, 7.4] as V3, look: [0, 0.9, 0] as V3, fov: 36 };
const PAIR = { pos: [0, 1.05, 5.4] as V3, look: [0, 0.9, 0] as V3, fov: 36 };
const SEATP = { pos: [0, 0.95, 4.6] as V3, look: [0, 0.78, 0] as V3, fov: 36 };
const SEAT4 = { pos: [0, 0.95, 8.0] as V3, look: [0, 0.8, 0] as V3, fov: 36 };
// popoff head centre ~1.66 m
const CUP = (x: number, y: number) => ({ pos: [x, y, 1.9] as V3, look: [x, y - 0.02, 0] as V3, fov: 40 });

const NEW: CharId[] = ["popoff", "elizabeth", "randi", "host", "lady", "grandpa", "fan1", "fan2"];
const NEW_EXPR: Expr[] = ["smile", "smile", "skeptical", "smile", "neutral", "smile", "smile", "neutral"];
const row8 = (i: number) => -2.1 + i * 0.6;

const CARDS: Card[] = [
  {
    label: "cast front: popoff elizabeth randi host lady grandpa fan1 fan2",
    cam: W8,
    chars: NEW.map((char, i) => ({ char, pose: "stand", expr: NEW_EXPR[i], facing: 0, x: row8(i) })),
  },
  {
    label: "cast side",
    cam: W8,
    chars: NEW.map((char, i) => ({ char, pose: "stand", expr: "neutral", facing: i % 2 ? -1 : 1, x: row8(i) })),
  },
  {
    label: "existing poses: walk sitTalk laugh armsCrossed (+ old cast check)",
    cam: W8,
    chars: [
      { char: "popoff", pose: "walk", expr: "smile", facing: 1, x: row8(0) },
      { char: "elizabeth", pose: "sitTalk", expr: "talk", facing: 0, x: row8(1), seat: 0.47, talking: true },
      { char: "randi", pose: "laugh", expr: "laugh", facing: 0, x: row8(2) },
      { char: "host", pose: "armsCrossed", expr: "smile", facing: 0, x: row8(3) },
      { char: "grandpa", pose: "walk", expr: "neutral", facing: -1, x: row8(4) },
      { char: "fan2", pose: "sitTalk", expr: "talk", facing: 1, x: row8(5), seat: 0.47 },
      { char: "jake", pose: "walk", expr: "smile", facing: 1, x: row8(6) },
      { char: "wheeler", pose: "strut", expr: "smug", facing: 0, x: row8(7) },
    ],
  },
  {
    label: "preach (40 f cycle) talking",
    len: 80,
    cam: PAIR,
    chars: [
      { char: "popoff", pose: "preach", expr: "smile", facing: 0, x: -0.5, talking: true },
      { char: "popoff", pose: "preach", expr: "smile", facing: 1, x: 0.4, talking: true },
    ],
  },
  {
    label: "preachWalk (24 f, 1.1 m/s)",
    len: 48,
    cam: PAIR,
    chars: [
      { char: "popoff", pose: "preachWalk", expr: "smile", facing: 0, x: -0.5 },
      { char: "popoff", pose: "preachWalk", expr: "talk", facing: 1, x: 0.4, talking: true },
    ],
  },
  {
    label: "armsUp (30 f): mic front / side / no mic",
    cam: WIDE,
    chars: [
      { char: "popoff", pose: "armsUp", expr: "laugh", facing: 0, x: -0.9, carry: "mic" },
      { char: "popoff", pose: "armsUp", expr: "smile", facing: 1, x: 0.0, carry: "mic" },
      { char: "popoff", pose: "armsUp", expr: "smile", facing: 0, x: 0.9 },
    ],
  },
  {
    label: "pointLens (raise 0-6, jab 10+) / pointCrowd side",
    len: 48,
    cam: WIDE,
    chars: [
      { char: "popoff", pose: "pointLens", expr: "knowing", facing: 0, x: -0.8 },
      { char: "popoff", pose: "pointCrowd", expr: "smile", facing: 1, x: 0.05, carry: "mic", talking: true },
      { char: "popoff", pose: "pointCrowd", expr: "knowing", facing: -1, x: 0.9 },
    ],
  },
  {
    label: "pointUp (raise 0-8) front / side",
    cam: PAIR,
    chars: [
      { char: "popoff", pose: "pointUp", expr: "mystic", facing: 0, x: -0.5 },
      { char: "popoff", pose: "pointUp", expr: "smile", facing: 1, x: 0.4, carry: "mic" },
    ],
  },
  {
    label: "receive (60 f sway) mystic",
    len: 60,
    cam: PAIR,
    chars: [
      { char: "popoff", pose: "receive", expr: "mystic", facing: 0, x: -0.5 },
      { char: "popoff", pose: "receive", expr: "mystic", facing: 1, x: 0.4 },
    ],
  },
  {
    label: "touchEar (nod 40-52) earpiece 0.4",
    len: 60,
    cam: PAIR,
    chars: [
      { char: "popoff", pose: "touchEar", expr: "listening", facing: 0, x: -0.5, earpiece: 0.4 },
      { char: "popoff", pose: "touchEar", expr: "listening", facing: 1, x: 0.4, earpiece: 0.4 },
    ],
  },
  {
    label: "accuse at podium 1.08 (snap 0-5, jabs 10 f)",
    cam: PAIR,
    chars: [
      { char: "popoff", pose: "accuse", expr: "outraged", facing: 0, x: -0.5, talking: true, table: 1.08 },
      { char: "popoff", pose: "accuse", expr: "outraged", facing: 1, x: 0.3, talking: true, table: 1.08 },
    ],
  },
  {
    label: "showEarpiece (0-8, glint 10-24)",
    len: 48,
    cam: PAIR,
    chars: [
      { char: "popoff", pose: "showEarpiece", expr: "sheepish", facing: 0, x: -0.5 },
      { char: "popoff", pose: "showEarpiece", expr: "sheepish", facing: 1, x: 0.4 },
    ],
  },
  {
    label: "pocketsOut (pull 0-8, moth 10-80)",
    len: 80,
    cam: PAIR,
    chars: [
      { char: "popoff", pose: "pocketsOut", expr: "sheepish", facing: 0, x: -0.5 },
      { char: "popoff", pose: "pocketsOut", expr: "sheepish", facing: 1, x: 0.4 },
    ],
  },
  {
    label: "sellWater (30 f)",
    cam: PAIR,
    chars: [
      { char: "popoff", pose: "sellWater", expr: "smile", facing: 0, x: -0.5, talking: true },
      { char: "popoff", pose: "sellWater", expr: "smile", facing: 1, x: 0.4 },
    ],
  },
  {
    label: "elizabeth sitMic (talking) / whisperMic",
    cam: SEAT4,
    chars: [
      { char: "elizabeth", pose: "sitMic", expr: "talk", facing: 0, x: -0.95, seat: 0.47, talking: true },
      { char: "elizabeth", pose: "sitMic", expr: "talk", facing: 1, x: -0.25, seat: 0.47, talking: true },
      { char: "elizabeth", pose: "whisperMic", expr: "whisper", facing: 0, x: 0.45, seat: 0.47, talking: true },
      { char: "elizabeth", pose: "whisperMic", expr: "whisper", facing: -1, x: 1.1, seat: 0.47 },
    ],
  },
  {
    label: "randi sitArmsCrossed / operaGlasses (0-8)",
    cam: SEAT4,
    chars: [
      { char: "randi", pose: "sitArmsCrossed", expr: "skeptical", facing: 0, x: -0.95, seat: 0.47 },
      { char: "randi", pose: "sitArmsCrossed", expr: "skeptical", facing: 1, x: -0.25, seat: 0.47 },
      { char: "randi", pose: "operaGlasses", expr: "neutral", facing: 0, x: 0.45, seat: 0.47 },
      { char: "randi", pose: "operaGlasses", expr: "skeptical", facing: 1, x: 1.1, seat: 0.47 },
    ],
  },
  {
    label: "randi openBriefcase (latches 0-3, lid 2-10, antenna 8-14)",
    len: 48,
    cam: SEATP,
    chars: [
      { char: "randi", pose: "openBriefcase", expr: "listening", facing: 0, x: -0.5, seat: 0.47 },
      { char: "randi", pose: "openBriefcase", expr: "listening", facing: 1, x: 0.35, seat: 0.47 },
    ],
  },
  {
    label: "randi listenHeadphones / holdTape (0-8)",
    cam: SEAT4,
    chars: [
      { char: "randi", pose: "listenHeadphones", expr: "listening", facing: 0, x: -0.95, seat: 0.47 },
      { char: "randi", pose: "listenHeadphones", expr: "listening", facing: 1, x: -0.25, seat: 0.47 },
      { char: "randi", pose: "holdTape", expr: "smile", facing: 0, x: 0.45, seat: 0.47, talking: true },
      { char: "randi", pose: "holdTape", expr: "knowing", facing: -1, x: 1.1, seat: 0.47 },
    ],
  },
  {
    label: "host sitDesk (desk 0.76) front / side",
    len: 80,
    cam: SEATP,
    chars: [
      { char: "host", pose: "sitDesk", expr: "listening", facing: 0, x: -0.5, seat: 0.47, table: 0.76 },
      { char: "host", pose: "sitDesk", expr: "smile", facing: 1, x: 0.25, seat: 0.47, table: 0.76 },
    ],
  },
  {
    label: "lady handsCheeks stand / seated, grandpa frozenAmazed (pop 0-14)",
    cam: WIDE,
    chars: [
      { char: "lady", pose: "handsCheeks", expr: "gasp", facing: 0, x: -1.1 },
      { char: "lady", pose: "handsCheeks", expr: "gasp", facing: 1, x: -0.45, seat: 0.47 },
      { char: "grandpa", pose: "frozenAmazed", expr: "gasp", facing: 0, x: 0.35 },
      { char: "grandpa", pose: "frozenAmazed", expr: "gasp", facing: -1, x: 1.1 },
    ],
  },
  {
    label: "cheer (16 f): fan1 fan2 lady grandpa",
    len: 32,
    cam: WIDE,
    chars: [
      { char: "fan1", pose: "cheer", expr: "laugh", facing: 0, x: -1.2 },
      { char: "fan2", pose: "cheer", expr: "laugh", facing: 1, x: -0.4 },
      { char: "lady", pose: "cheer", expr: "smile", facing: 0, x: 0.4 },
      { char: "grandpa", pose: "cheer", expr: "laugh", facing: -1, x: 1.2 },
    ],
  },
  {
    label: "sitClap (10 f) fans",
    cam: SEAT4,
    chars: [
      { char: "fan1", pose: "sitClap", expr: "laugh", facing: 0, x: -0.95, seat: 0.47 },
      { char: "fan2", pose: "sitClap", expr: "smile", facing: 1, x: -0.25, seat: 0.47 },
      { char: "fan2", pose: "sitClap", expr: "laugh", facing: 0, x: 0.45, seat: 0.47 },
      { char: "fan1", pose: "sitClap", expr: "smile", facing: -1, x: 1.1, seat: 0.47 },
    ],
  },
  {
    label: "carries front: mic handMic operaGlasses briefcaseScanner vhsTape waterBottle earpieceHeld cane prayerCard",
    cam: { pos: [0, 1.0, 15.5], look: [0, 0.95, 0], fov: 36 },
    chars: [
      { char: "popoff", pose: "stand", expr: "smile", facing: 0, x: -2.4, carry: "mic" },
      { char: "elizabeth", pose: "stand", expr: "smile", facing: 0, x: -1.8, carry: "handMic" },
      { char: "randi", pose: "stand", expr: "skeptical", facing: 0, x: -1.2, carry: "operaGlasses" },
      { char: "randi", pose: "walk", expr: "neutral", facing: 0, x: -0.6, carry: "briefcaseScanner" },
      { char: "randi", pose: "stand", expr: "smile", facing: 0, x: 0.0, carry: "vhsTape" },
      { char: "popoff", pose: "stand", expr: "smile", facing: 0, x: 0.6, carry: "waterBottle" },
      { char: "popoff", pose: "stand", expr: "sheepish", facing: 0, x: 1.2, carry: "earpieceHeld" },
      { char: "host", pose: "stand", expr: "neutral", facing: 0, x: 1.8, carry: "cane" },
      { char: "lady", pose: "stand", expr: "smile", facing: 0, x: 2.4, carry: "prayerCard" },
    ],
  },
  {
    label: "carries side (same order)",
    cam: { pos: [0, 1.0, 15.5], look: [0, 0.95, 0], fov: 36 },
    chars: [
      { char: "popoff", pose: "walk", expr: "smile", facing: 1, x: -2.4, carry: "mic" },
      { char: "elizabeth", pose: "stand", expr: "smile", facing: 1, x: -1.8, carry: "handMic" },
      { char: "randi", pose: "stand", expr: "skeptical", facing: 1, x: -1.2, carry: "operaGlasses" },
      { char: "randi", pose: "walk", expr: "neutral", facing: 1, x: -0.6, carry: "briefcaseScanner" },
      { char: "randi", pose: "stand", expr: "smile", facing: -1, x: 0.0, carry: "vhsTape" },
      { char: "popoff", pose: "stand", expr: "smile", facing: 1, x: 0.6, carry: "waterBottle" },
      { char: "popoff", pose: "stand", expr: "sheepish", facing: 1, x: 1.2, carry: "earpieceHeld" },
      { char: "host", pose: "walk", expr: "neutral", facing: -1, x: 1.8, carry: "cane" },
      { char: "lady", pose: "stand", expr: "smile", facing: -1, x: 2.4, carry: "prayerCard" },
    ],
  },
  {
    label: "headphones on everyone (front / side)",
    cam: W8,
    chars: NEW.map((char, i) => ({ char, pose: "stand", expr: "listening", facing: i < 4 ? 0 : i % 2 ? 1 : -1, x: row8(i), headphones: true })),
  },
  // ---- close-ups (res 3)
  {
    label: "CU earpiece side (facing 1): 0 -> 1 over 0-40, glint > 0.5",
    len: 60,
    cam: CUP(-0.06, 1.66),
    chars: [{ char: "popoff", pose: "stand", expr: "knowing", facing: 1, x: 0, res: 3, earpiece: "anim" }],
  },
  {
    label: "CU earpiece side (facing -1) 1.0, touchEar",
    len: 60,
    cam: CUP(0.06, 1.66),
    chars: [{ char: "popoff", pose: "touchEar", expr: "listening", facing: -1, x: 0, res: 3, earpiece: 1 }],
  },
  {
    label: "CU earpiece front 0.4 + showEarpiece glint (side)",
    len: 48,
    cam: { pos: [0.2, 1.62, 2.0], look: [0.2, 1.6, 0], fov: 40 },
    chars: [
      { char: "popoff", pose: "stand", expr: "knowing", facing: 0, x: -0.12, res: 3, earpiece: 0.4 },
      { char: "popoff", pose: "showEarpiece", expr: "sheepish", facing: -1, x: 0.5, res: 3 },
    ],
  },
  {
    label: "CU popoff preach / receive",
    cam: { pos: [0, 1.6, 2.2], look: [0, 1.55, 0], fov: 40 },
    chars: [
      { char: "popoff", pose: "preach", expr: "smile", facing: 0, x: -0.3, res: 3, talking: true },
      { char: "popoff", pose: "receive", expr: "mystic", facing: 1, x: 0.35, res: 3 },
    ],
  },
  {
    label: "CU elizabeth sitMic / whisperMic side",
    cam: { pos: [0, 1.1, 2.6], look: [0, 1.05, 0], fov: 40 },
    chars: [
      { char: "elizabeth", pose: "sitMic", expr: "talk", facing: 0, x: -0.32, seat: 0.47, res: 3, talking: true },
      { char: "elizabeth", pose: "whisperMic", expr: "whisper", facing: 1, x: 0.3, seat: 0.47, res: 3, talking: true },
    ],
  },
  {
    label: "CU randi listenHeadphones / operaGlasses side",
    cam: { pos: [0, 1.08, 2.7], look: [0, 1.02, 0], fov: 40 },
    chars: [
      { char: "randi", pose: "listenHeadphones", expr: "listening", facing: 0, x: -0.36, seat: 0.47, res: 3 },
      { char: "randi", pose: "operaGlasses", expr: "skeptical", facing: 1, x: 0.12, seat: 0.47, res: 3 },
    ],
  },
  {
    label: "CU randi openBriefcase (lid 2-10)",
    len: 30,
    cam: { pos: [0, 0.95, 2.1], look: [0, 0.9, 0], fov: 40 },
    chars: [{ char: "randi", pose: "openBriefcase", expr: "listening", facing: 0, x: 0, seat: 0.47, res: 3 }],
  },
  {
    label: "CU host sitDesk / lady handsCheeks",
    cam: { pos: [0, 1.25, 2.8], look: [0, 1.2, 0], fov: 40 },
    chars: [
      { char: "host", pose: "sitDesk", expr: "listening", facing: 0, x: -0.4, seat: 0.47, table: 0.76, res: 3 },
      { char: "lady", pose: "handsCheeks", expr: "gasp", facing: 0, x: 0.42, res: 3 },
    ],
  },
  {
    label: "CU grandpa frozenAmazed / fan1 / fan2",
    cam: { pos: [0, 1.5, 2.6], look: [0, 1.45, 0], fov: 40 },
    chars: [
      { char: "grandpa", pose: "frozenAmazed", expr: "gasp", facing: 0, x: -0.45, res: 3 },
      { char: "fan1", pose: "stand", expr: "smile", facing: 1, x: 0.05, res: 3 },
      { char: "fan2", pose: "stand", expr: "smile", facing: -1, x: 0.5, res: 3 },
    ],
  },
];

const CARD_LEN = 40;
const STARTS: number[] = [];
{
  let t = 0;
  for (const c of CARDS) {
    STARTS.push(t);
    t += c.len ?? CARD_LEN;
  }
  STARTS.push(t);
}
const CARDS_END = STARTS[STARTS.length - 1];
const SHEET_LEN = 20;

const Chair: React.FC<{ x: number; z: number; facing: number; seat: number }> = ({ x, z, facing, seat }) => (
  <group position={[x, 0, z]} rotation={[0, facing === 0 ? -Math.PI / 2 : facing > 0 ? 0 : Math.PI, 0]}>
    <mesh position={[0, seat - 0.02, 0]}>
      <boxGeometry args={[0.44, 0.04, 0.44]} />
      <meshStandardMaterial color="#8a5a3a" />
    </mesh>
    <mesh position={[-0.21, seat + 0.27, 0]}>
      <boxGeometry args={[0.04, 0.5, 0.44]} />
      <meshStandardMaterial color="#7a4e32" />
    </mesh>
    {[
      [-0.19, -0.19],
      [0.19, -0.19],
      [-0.19, 0.19],
      [0.19, 0.19],
    ].map(([a, b], i) => (
      <mesh key={i} position={[a, (seat - 0.04) / 2, b]}>
        <boxGeometry args={[0.04, seat - 0.04, 0.04]} />
        <meshStandardMaterial color="#6d4429" />
      </mesh>
    ))}
  </group>
);

const STRIPES = ["#e85d75", "#f2b134", "#3fb0a8", "#5b6ee1"];

const Scene3D: React.FC<{ card: Card; f: number }> = ({ card, f }) => {
  const cam = card.cam;
  const night = !!card.night;
  return (
    <>
      <Cam pos={cam.pos} look={cam.look} fov={cam.fov} />
      <color attach="background" args={[night ? "#283653" : "#a9c3d9"]} />
      <ambientLight intensity={night ? 0.7 : 1.2} />
      <directionalLight position={[3, 6, 4]} intensity={night ? 0.6 : 1.4} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color={night ? "#5b5068" : "#c9b28f"} />
      </mesh>
      {card.backdrop
        ? Array.from({ length: 12 }, (_, i) => (
            <mesh key={`s${i}`} position={[-2.75 + i * 0.5, 1.5, -0.7]}>
              <boxGeometry args={[0.5, 3, 0.05]} />
              <meshStandardMaterial color={STRIPES[i % 4]} />
            </mesh>
          ))
        : null}
      {card.chars.map((c, i) =>
        c.seat ? <Chair key={`ch${i}`} x={c.x} z={c.z ?? 0} facing={c.facing} seat={c.seat} /> : null,
      )}
      {card.chars.map((c, i) =>
        c.table ? (
          <mesh
            key={`tb${i}`}
            position={[c.x + (c.facing === 0 ? 0 : c.facing * (c.seat ? 0.45 : 0.42)), c.table / 2, (c.z ?? 0) + (c.facing === 0 ? (c.seat ? 0.5 : 0.3) : -0.05)]}
          >
            <boxGeometry args={[c.facing === 0 ? (c.seat ? 0.9 : 0.55) : 0.4, c.table, c.facing === 0 ? 0.25 : 0.6]} />
            <meshStandardMaterial color="#7a4e32" />
          </mesh>
        ) : null,
      )}
      {card.chars.map((c, i) => (
        <Character
          key={`${i}-${c.char}-${c.res ?? 2}`}
          char={c.char}
          pose={c.pose}
          expr={c.expr}
          facing={c.facing}
          position={[c.x, 0, c.z ?? 0]}
          frame={f}
          talking={c.talking}
          carry={c.carry ?? null}
          seatHeight={c.seat ?? undefined}
          tableHeight={c.table ?? null}
          earpiece={c.earpiece === "anim" ? Math.min(1, f / 40) : (c.earpiece ?? null)}
          headphones={!!c.headphones}
          res={c.res ?? null}
          mirror={c.mirror}
          sheen={c.sheen ?? null}
          drip={c.drip === "anim" ? (f % 60) / 60 : (c.drip ?? null)}
          opacity={c.opacity === "anim" ? 1 - 0.75 * Math.min(1, f / 20) : (c.opacity ?? null)}
          tint={night ? "#c9cbe8" : "#fff4e6"}
        />
      ))}
    </>
  );
};

// 2D canvas helper (drawn synchronously in a layout effect)
const Canvas2D: React.FC<{
  w: number;
  h: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
  deps: unknown[];
}> = ({ w, h, draw, deps }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d") as CanvasRenderingContext2D;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    draw(ctx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return <canvas ref={ref} width={w} height={h} />;
};

const offscreen = (() => {
  let c: HTMLCanvasElement | null = null;
  return () => {
    if (!c) {
      c = document.createElement("canvas");
      c.width = DESIGN_W * RES;
      c.height = 1000 * RES;
    }
    return c;
  };
})();

// Expression sheet: head crops of one character (4 columns)
const ExprSheet: React.FC<{ char: CharId; facing: 1 | 0 | -1; sheen: number }> = ({ char, facing, sheen }) => {
  const cell = 216;
  const sp = SPECS[char];
  const headPx = ((sp.height * PPM) / headsOf(sp)) * sp.headScale;
  return (
    <AbsoluteFill
      style={{ backgroundColor: "#efe6d6", flexWrap: "wrap", flexDirection: "row", alignContent: "flex-start", paddingTop: 230 }}
    >
      <div style={{ position: "absolute", top: 110, left: 40, fontFamily: "Inter", fontSize: 50, color: "#3a2a30" }}>
        {char} {facing === 0 ? "front" : "side"}
        {sheen > 0 ? " sheen" : ""}
      </div>
      {ALL_EXPRS.map((e) => (
        <div key={e} style={{ width: cell, height: cell + 44, position: "relative" }}>
          <Canvas2D
            w={cell}
            h={cell}
            deps={[char, e, facing, sheen]}
            draw={(ctx) => {
              const off = offscreen();
              const octx = off.getContext("2d") as CanvasRenderingContext2D;
              drawCharacter(octx, {
                char,
                pose: "stand",
                expr: e,
                frame: 3,
                facing,
                talking: false,
                carry: null,
                photo: "margaret",
                seatHeight: null,
                mirror: false,
                tableHeight: null,
                res: RES,
                sheen,
                drip: null,
                earpiece: null,
                headphones: false,
              });
              ctx.setTransform(1, 0, 0, 1, 0, 0);
              const box = headPx * 1.8;
              const top = SOLE_Y - sp.height * PPM - headPx * 0.45;
              ctx.drawImage(off, (CENTER_X - box / 2) * RES, top * RES, box * RES, box * RES, 0, 0, cell, cell);
            }}
          />
          <div style={{ fontFamily: "Inter", fontSize: 26, textAlign: "center", color: "#3a2a30" }}>{e}</div>
        </div>
      ))}
    </AbsoluteFill>
  );
};

const SHEETS: { char: CharId; facing: 1 | 0 | -1; sheen: number }[] = [
  { char: "popoff", facing: 0, sheen: 0 },
  { char: "popoff", facing: 1, sheen: 0 },
  { char: "elizabeth", facing: 0, sheen: 0 },
  { char: "randi", facing: 0, sheen: 0 },
  { char: "randi", facing: -1, sheen: 0 },
  { char: "host", facing: 0, sheen: 0 },
  { char: "lady", facing: 0, sheen: 0 },
  { char: "grandpa", facing: 0, sheen: 0 },
  { char: "fan1", facing: 0, sheen: 0 },
  { char: "fan2", facing: 0, sheen: 0 },
];

// The composition is 1905 frames; the last sheet holds to the end.
export const CHARS_PREVIEW_LEN = Math.max(1905, CARDS_END + SHEETS.length * SHEET_LEN);

export const CharsPreview: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < CARDS_END) {
    let idx = 0;
    while (STARTS[idx + 1] <= frame) idx++;
    const card = CARDS[idx];
    const f = frame - STARTS[idx];
    return (
      <AbsoluteFill>
        <ThreeCanvas width={1080} height={1920} camera={{ fov: 36, position: [0, 1, 7] }}>
          <Scene3D card={card} f={f} />
        </ThreeCanvas>
        <div
          style={{
            position: "absolute",
            top: 40,
            left: 40,
            right: 40,
            fontFamily: "Inter",
            fontSize: 38,
            color: "#1c1420",
            background: "rgba(255,255,255,0.6)",
            padding: "6px 14px",
          }}
        >
          {idx}: {card.label} (f{f})
        </div>
      </AbsoluteFill>
    );
  }
  const si = Math.min(SHEETS.length - 1, Math.floor((frame - CARDS_END) / SHEET_LEN));
  return <ExprSheet char={SHEETS[si].char} facing={SHEETS[si].facing} sheen={SHEETS[si].sheen} />;
};
