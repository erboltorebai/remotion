// CharsPreview: review sheet for "The Fake Psychics" cast, poses, carries,
// sweat / glow / spoon bend and close-ups (older casts still compile and draw). Frame map: CARDS (40 f unless `len`), then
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
  table?: boolean; // table in front (side: ahead of the character)
  mic?: boolean; // table mic on the table
  podium?: boolean;
  res?: number;
  mirror?: boolean;
  sheen?: number;
  sweat?: number;
  glow?: number;
  bend?: number | "anim"; // "anim" = 0..1 over the card
  drip?: number | "anim"; // "anim" = 0..1 over 60 f
  opacity?: number | "anim"; // "anim" = fades 1 -> 0.25 over 0-20
};
type Card = {
  label: string;
  len?: number;
  cam: { pos: V3; look: V3; fov: number };
  chars: C[];
  backdrop?: boolean; // striped wall behind (to judge opacity)
  night?: boolean;
};

const W10 = { pos: [0, 1.0, 15] as V3, look: [0, 0.95, 0] as V3, fov: 36 };
const W9 = { pos: [0, 1.0, 9.6] as V3, look: [0, 0.95, 0] as V3, fov: 36 };
const WIDE = { pos: [0, 1.0, 7.4] as V3, look: [0, 0.9, 0] as V3, fov: 36 };
const PAIR = { pos: [0, 1.05, 5.2] as V3, look: [0, 0.88, 0] as V3, fov: 36 };
const CU2 = { pos: [0, 1.52, 2.4] as V3, look: [0, 1.48, 0] as V3, fov: 40 };
const CU3 = { pos: [0, 1.48, 3.1] as V3, look: [0, 1.44, 0] as V3, fov: 40 };
const CUSEAT = { pos: [0, 1.22, 2.3] as V3, look: [0, 1.15, 0.26] as V3, fov: 40 };

const CARDS: Card[] = [
  {
    label: "cast A: steve mike randi banachek millionaire",
    cam: W9,
    chars: [
      { char: "steve", pose: "stand", expr: "smirk", facing: 0, x: -1.2 },
      { char: "mike", pose: "stand", expr: "deadpan", facing: 0, x: -0.6 },
      { char: "randi", pose: "stand", expr: "smile", facing: 0, x: 0 },
      { char: "banachek", pose: "stand", expr: "showman", facing: 0, x: 0.6 },
      { char: "millionaire", pose: "stand", expr: "smile", facing: 0, x: 1.2 },
    ],
  },
  {
    label: "cast B: professor scientist(clipboard) reporter(notepad) reporter2(mic) reporter3(camera)",
    cam: W9,
    chars: [
      { char: "professor", pose: "stand", expr: "smile", facing: 0, x: -1.2 },
      { char: "scientist", pose: "stand", expr: "neutral", facing: 0, x: -0.6, carry: "clipboard" },
      { char: "reporter", pose: "stand", expr: "neutral", facing: 0, x: 0, carry: "notepad" },
      { char: "reporter2", pose: "stand", expr: "smile", facing: 0, x: 0.6, carry: "microphone" },
      { char: "reporter3", pose: "stand", expr: "neutral", facing: 0, x: 1.2, carry: "pressCamera" },
    ],
  },
  {
    label: "cast side (3/4)",
    cam: W10,
    chars: (["steve", "mike", "randi", "banachek", "millionaire", "professor", "scientist", "reporter", "reporter2", "reporter3"] as CharId[]).map(
      (char, i) => ({ char, pose: "stand" as Pose, expr: "neutral" as Expr, facing: (i % 2 ? -1 : 1) as 1 | -1, x: -2.25 + i * 0.5 }),
    ),
  },
  {
    label: "CU steve smirk / mike deadpan",
    cam: CU2,
    chars: [
      { char: "steve", pose: "stand", expr: "smirk", facing: 0, x: -0.32, res: 3 },
      { char: "mike", pose: "stand", expr: "deadpan", facing: 0, x: 0.32, res: 3 },
    ],
  },
  {
    label: "CU randi front smile / side showman",
    cam: CU2,
    chars: [
      { char: "randi", pose: "stand", expr: "smile", facing: 0, x: -0.3, res: 3 },
      { char: "randi", pose: "stand", expr: "showman", facing: -1, x: 0.3, res: 3 },
    ],
  },
  {
    label: "CU banachek / millionaire / professor",
    cam: CU3,
    chars: [
      { char: "banachek", pose: "stand", expr: "showman", facing: 0, x: -0.5, res: 3 },
      { char: "millionaire", pose: "stand", expr: "smile", facing: 0, x: 0, res: 3 },
      { char: "professor", pose: "stand", expr: "smile", facing: 0, x: 0.5, res: 3 },
    ],
  },
  {
    label: "presentCheck pair: checkLeft + checkRight 1.08 m apart (lift 0-8)",
    cam: { pos: [0, 1.1, 4.6], look: [0, 1.0, 0], fov: 36 },
    chars: [
      { char: "millionaire", pose: "presentCheck", expr: "smile", facing: 0, x: -0.54, carry: "checkLeft" },
      { char: "professor", pose: "presentCheck", expr: "smile", facing: 0, x: 0.54, carry: "checkRight" },
    ],
  },
  {
    label: "presentCheck giantCheck front / side + stepOut (0-15, wave 18-44)",
    cam: W9,
    chars: [
      { char: "millionaire", pose: "presentCheck", expr: "smile", facing: 0, x: -1.0, carry: "giantCheck" },
      { char: "professor", pose: "presentCheck", expr: "smile", facing: 1, x: 0.25, carry: "giantCheck" },
      { char: "millionaire", pose: "stepOut", expr: "smile", facing: 0, x: 1.2 },
    ],
  },
  {
    label: "coolWalk (32 f) steve front / side, mike side",
    cam: WIDE,
    chars: [
      { char: "steve", pose: "coolWalk", expr: "smirk", facing: 0, x: -0.95 },
      { char: "steve", pose: "coolWalk", expr: "smirk", facing: 1, x: 0.1 },
      { char: "mike", pose: "coolWalk", expr: "deadpan", facing: -1, x: 1.05 },
    ],
  },
  {
    label: "mystic + glow 1 (night)",
    night: true,
    cam: PAIR,
    chars: [
      { char: "steve", pose: "mystic", expr: "mysterious", facing: 0, x: -0.5, glow: 1 },
      { char: "mike", pose: "mystic", expr: "mysterious", facing: 1, x: 0.4, glow: 0.7 },
    ],
  },
  {
    label: "stareSpoon (bend 0..1 over card)",
    cam: PAIR,
    chars: [
      { char: "steve", pose: "stareSpoon", expr: "strain", facing: 0, x: -0.5, seat: 0.47, table: true, bend: "anim" },
      { char: "steve", pose: "stareSpoon", expr: "mysterious", facing: 1, x: 0.05, seat: 0.47, table: true, bend: "anim" },
    ],
  },
  {
    label: "strain + sweat 1 / 0.5",
    cam: PAIR,
    chars: [
      { char: "steve", pose: "strain", expr: "strain", facing: 0, x: -0.5, seat: 0.47, table: true, sweat: 1 },
      { char: "steve", pose: "strain", expr: "strain", facing: 1, x: 0.05, seat: 0.47, table: true, sweat: 0.5 },
    ],
  },
  {
    label: "handsOver seated front / standing side",
    cam: PAIR,
    chars: [
      { char: "mike", pose: "handsOver", expr: "mysterious", facing: 0, x: -0.5, seat: 0.47, table: true },
      { char: "mike", pose: "handsOver", expr: "mysterious", facing: 1, x: -0.05, table: true },
    ],
  },
  {
    label: "wink (0-10) steve front / mike front / steve side",
    cam: WIDE,
    chars: [
      { char: "steve", pose: "wink", expr: "smirk", facing: 0, x: -0.9 },
      { char: "mike", pose: "wink", expr: "deadpan", facing: 0, x: 0 },
      { char: "steve", pose: "wink", expr: "smirk", facing: 1, x: 0.85 },
    ],
  },
  {
    label: "leanMic (0-20) front / side + deadpan front / side",
    cam: W9,
    chars: [
      { char: "mike", pose: "leanMic", expr: "deadpan", facing: 0, x: -1.25, seat: 0.47, table: true, mic: true, talking: true },
      { char: "mike", pose: "leanMic", expr: "deadpan", facing: 1, x: -0.75, seat: 0.47, table: true, mic: true },
      { char: "mike", pose: "deadpan", expr: "deadpan", facing: 0, x: 0.45, seat: 0.47, table: true, mic: true },
      { char: "steve", pose: "deadpan", expr: "smirk", facing: -1, x: 1.4, seat: 0.47, table: true, mic: true },
    ],
  },
  {
    label: "stunned (0-8): professor scientist reporter reporter2(side)",
    cam: W9,
    chars: [
      { char: "professor", pose: "stunned", expr: "stunned", facing: 0, x: -1.2 },
      { char: "scientist", pose: "stunned", expr: "stunned", facing: 0, x: -0.4, carry: "clipboard" },
      { char: "reporter", pose: "stunned", expr: "stunned", facing: 0, x: 0.4, carry: "notepad" },
      { char: "reporter2", pose: "stunned", expr: "stunned", facing: -1, x: 1.2 },
    ],
  },
  {
    label: "leanIn professor front / scientist side + proudArms",
    cam: WIDE,
    chars: [
      { char: "professor", pose: "leanIn", expr: "amazed", facing: 0, x: -1.0 },
      { char: "scientist", pose: "leanIn", expr: "amazed", facing: 1, x: -0.15 },
      { char: "professor", pose: "proudArms", expr: "smile", facing: 0, x: 0.9, talking: true },
    ],
  },
  {
    label: "readLetter / tossLetter (release 9) front + side",
    cam: WIDE,
    chars: [
      { char: "professor", pose: "readLetter", expr: "confused", facing: 0, x: -1.0 },
      { char: "professor", pose: "tossLetter", expr: "smile", facing: 0, x: 0 },
      { char: "professor", pose: "tossLetter", expr: "smile", facing: 1, x: 0.8 },
    ],
  },
  {
    label: "lowerDome (0-25) front / side, sternArms, thinkSpoon",
    cam: W9,
    chars: [
      { char: "professor", pose: "lowerDome", expr: "stern", facing: 0, x: -1.3, table: true },
      { char: "professor", pose: "lowerDome", expr: "stern", facing: 1, x: -0.85, table: true },
      { char: "professor", pose: "sternArms", expr: "stern", facing: 0, x: 0.45 },
      { char: "professor", pose: "thinkSpoon", expr: "confused", facing: 1, x: 1.1 },
    ],
  },
  {
    label: "randi sitSmirk (photos) front / side + cardFlick (10-14)",
    cam: WIDE,
    chars: [
      { char: "randi", pose: "sitSmirk", expr: "smirk", facing: 0, x: -0.95, seat: 0.47, carry: "photos" },
      { char: "randi", pose: "sitSmirk", expr: "smirk", facing: 1, x: -0.1, seat: 0.47 },
      { char: "randi", pose: "cardFlick", expr: "smirk", facing: 0, x: 0.95 },
    ],
  },
  {
    label: "randi typing (8 f) side / front + podiumAsk (0-12)",
    cam: WIDE,
    chars: [
      { char: "randi", pose: "typing", expr: "smile", facing: 1, x: -1.25, seat: 0.47, table: true },
      { char: "randi", pose: "typing", expr: "neutral", facing: 0, x: -0.1, seat: 0.47, table: true },
      { char: "randi", pose: "podiumAsk", expr: "smile", facing: 0, x: 0.95, podium: true, talking: true },
    ],
  },
  {
    label: "flashPhoto (flash 12-16) front / side + takeNotes",
    cam: W9,
    chars: [
      { char: "reporter3", pose: "flashPhoto", expr: "neutral", facing: 0, x: -1.2 },
      { char: "reporter3", pose: "flashPhoto", expr: "neutral", facing: 1, x: -0.5 },
      { char: "reporter", pose: "takeNotes", expr: "neutral", facing: 0, x: 0.45 },
      { char: "reporter2", pose: "takeNotes", expr: "smile", facing: -1, x: 1.15, talking: true },
    ],
  },
  {
    label: "banachek showSpoon (bend anim, sparkle >0.97) / side bentSpoon / bow (down 10, up 24-34)",
    cam: WIDE,
    chars: [
      { char: "banachek", pose: "showSpoon", expr: "showman", facing: 0, x: -1.0, carry: "spoon", bend: "anim" },
      { char: "banachek", pose: "showSpoon", expr: "showman", facing: 1, x: -0.1, carry: "bentSpoon" },
      { char: "banachek", pose: "bow", expr: "showman", facing: 0, x: 0.9 },
    ],
  },
  {
    label: "carries: spoon bentSpoon photos playingCard letter giantCheck",
    cam: W10,
    chars: [
      { char: "steve", pose: "stand", expr: "smirk", facing: 0, x: -2.0, carry: "spoon" },
      { char: "steve", pose: "stand", expr: "smirk", facing: 0, x: -1.4, carry: "bentSpoon" },
      { char: "mike", pose: "stand", expr: "deadpan", facing: 0, x: -0.8, carry: "photos" },
      { char: "randi", pose: "stand", expr: "smile", facing: 0, x: -0.2, carry: "playingCard" },
      { char: "professor", pose: "stand", expr: "neutral", facing: 0, x: 0.4, carry: "letter" },
      { char: "millionaire", pose: "stand", expr: "smile", facing: 0, x: 1.4, carry: "giantCheck" },
    ],
  },
  {
    label: "carries side: spoon photos card letter clipboard notepad mic camera",
    cam: W10,
    chars: [
      { char: "steve", pose: "walk", expr: "smirk", facing: 1, x: -2.2, carry: "spoon" },
      { char: "mike", pose: "stand", expr: "deadpan", facing: 1, x: -1.6, carry: "photos" },
      { char: "randi", pose: "stand", expr: "smile", facing: -1, x: -1.0, carry: "playingCard" },
      { char: "professor", pose: "stand", expr: "neutral", facing: 1, x: -0.4, carry: "letter" },
      { char: "scientist", pose: "walk", expr: "neutral", facing: 1, x: 0.2, carry: "clipboard" },
      { char: "reporter", pose: "stand", expr: "neutral", facing: -1, x: 0.8, carry: "notepad" },
      { char: "reporter2", pose: "stand", expr: "talk", facing: 1, x: 1.4, carry: "microphone", talking: true },
      { char: "reporter3", pose: "walk", expr: "neutral", facing: -1, x: 2.0, carry: "pressCamera" },
    ],
  },
  {
    label: "old poses: walk stand sitTalk shrug armsCrossed think proud laugh",
    cam: W10,
    chars: [
      { char: "steve", pose: "walk", expr: "smile", facing: 1, x: -2.2 },
      { char: "mike", pose: "sitTalk", expr: "talk", facing: 0, x: -1.6, seat: 0.47, talking: true },
      { char: "randi", pose: "shrug", expr: "smile", facing: 0, x: -0.95 },
      { char: "banachek", pose: "armsCrossed", expr: "smirk", facing: 0, x: -0.3 },
      { char: "professor", pose: "think", expr: "confused", facing: 0, x: 0.35 },
      { char: "millionaire", pose: "proud", expr: "smile", facing: 0, x: 1.0 },
      { char: "reporter2", pose: "laugh", expr: "laugh", facing: 0, x: 1.6 },
      { char: "scientist", pose: "walk", expr: "neutral", facing: -1, x: 2.2 },
    ],
  },
  {
    label: "CU stunned professor / scientist (0-8)",
    cam: CU2,
    chars: [
      { char: "professor", pose: "stunned", expr: "stunned", facing: 0, x: -0.32, res: 3 },
      { char: "scientist", pose: "stunned", expr: "stunned", facing: 0, x: 0.3, res: 3, carry: "clipboard" },
    ],
  },
  {
    label: "CU strain + sweat 1 (seated)",
    cam: CUSEAT,
    chars: [{ char: "steve", pose: "strain", expr: "strain", facing: 0, x: 0, seat: 0.47, res: 3, sweat: 1 }],
  },
  {
    label: "CU mystic + glow 1 (night)",
    night: true,
    cam: { pos: [0, 1.4, 2.6], look: [0, 1.32, 0], fov: 40 },
    chars: [{ char: "steve", pose: "mystic", expr: "mysterious", facing: 0, x: 0, res: 3, glow: 1 }],
  },
  {
    label: "CU wink (0-10) steve / mike",
    cam: CU2,
    chars: [
      { char: "steve", pose: "wink", expr: "smirk", facing: 0, x: -0.32, res: 3 },
      { char: "mike", pose: "wink", expr: "deadpan", facing: 0, x: 0.32, res: 3 },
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
      {card.chars.map((c, i) => {
        if (!c.table && !c.podium) return null;
        const h = c.podium ? 1.05 : 0.76;
        const tx = c.podium ? c.x : c.facing === 0 ? c.x : c.x + c.facing * 0.62;
        const tz = (c.z ?? 0) + (c.facing === 0 ? (c.podium ? 0.42 : 0.72) : 0);
        const w: V3 = c.podium ? [0.62, h, 0.4] : c.facing === 0 ? [0.9, 0.05, 0.6] : [0.6, 0.05, 0.8];
        return (
          <group key={`tb${i}`} position={[tx, 0, tz]}>
            {c.podium ? (
              <mesh position={[0, h / 2, 0]}>
                <boxGeometry args={w} />
                <meshStandardMaterial color="#6b4630" />
              </mesh>
            ) : (
              <>
                <mesh position={[0, h - 0.025, 0]}>
                  <boxGeometry args={w} />
                  <meshStandardMaterial color="#9b6b45" />
                </mesh>
                <mesh position={[0, (h - 0.05) / 2, 0]}>
                  <boxGeometry args={[0.08, h - 0.05, 0.08]} />
                  <meshStandardMaterial color="#6d4429" />
                </mesh>
              </>
            )}
            {c.mic ? (
              <group position={[c.facing === 0 ? 0 : -c.facing * 0.1, h, c.facing === 0 ? -0.1 : 0]}>
                <mesh position={[0, 0.12, 0]}>
                  <cylinderGeometry args={[0.008, 0.008, 0.24]} />
                  <meshStandardMaterial color="#222" />
                </mesh>
                <mesh position={[0, 0.26, 0]}>
                  <sphereGeometry args={[0.035]} />
                  <meshStandardMaterial color="#555" />
                </mesh>
              </group>
            ) : null}
          </group>
        );
      })}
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
          res={c.res ?? null}
          mirror={c.mirror}
          sheen={c.sheen ?? null}
          sweat={c.sweat ?? null}
          glow={c.glow ?? null}
          bend={c.bend === "anim" ? Math.min(1, f / ((card.len ?? CARD_LEN) - 8)) : (c.bend ?? null)}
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

// Expression sheet: head crops of one character (5 columns)
const ExprSheet: React.FC<{ char: CharId; facing: 1 | 0 | -1; sheen: number }> = ({ char, facing, sheen }) => {
  const cell = 216;
  const sp = SPECS[char];
  const headPx = ((sp.height * PPM) / headsOf(sp)) * sp.headScale;
  return (
    <AbsoluteFill
      style={{ backgroundColor: "#efe6d6", flexWrap: "wrap", flexDirection: "row", alignContent: "flex-start", paddingTop: 200 }}
    >
      <div style={{ position: "absolute", top: 90, left: 40, fontFamily: "Inter", fontSize: 50, color: "#3a2a30" }}>
        {char} {facing === 0 ? "front" : "side"}
        {sheen > 0 ? " sheen" : ""}
      </div>
      {ALL_EXPRS.map((e) => (
        <div key={e} style={{ width: cell, height: cell + 34, position: "relative" }}>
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
                sweat: 0,
                glow: 0,
                bend: 0,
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
  { char: "steve", facing: 0, sheen: 0 },
  { char: "mike", facing: 0, sheen: 0 },
  { char: "randi", facing: 0, sheen: 0 },
  { char: "randi", facing: 1, sheen: 0 },
  { char: "banachek", facing: 0, sheen: 0 },
  { char: "millionaire", facing: 0, sheen: 0 },
  { char: "professor", facing: 0, sheen: 0 },
  { char: "scientist", facing: 0, sheen: 0 },
  { char: "reporter", facing: 0, sheen: 0 },
  { char: "reporter2", facing: 0, sheen: 0 },
  { char: "reporter3", facing: 0, sheen: 0 },
  { char: "steve", facing: 1, sheen: 0 },
  { char: "mike", facing: -1, sheen: 0 },
];

export const CHARS_PREVIEW_LEN = CARDS_END + SHEETS.length * SHEET_LEN;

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
