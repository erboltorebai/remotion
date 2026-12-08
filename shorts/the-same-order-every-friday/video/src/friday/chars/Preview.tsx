// CharsPreview: review sheet for every character / pose / expression and the inserts.
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Character } from "./Character";
import { drawLetter, drawPhotoMargaret, drawPhotoWar } from "./inserts";
import { DESIGN_W, RES, drawCharacter } from "./toon";
import type { Carry, CharId, Expr, PhotoKind, Pose } from "./types";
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
  photo?: PhotoKind;
  chair?: boolean;
  mirror?: boolean;
};
type Card = { chars: C[]; cam?: { pos: V3; look: V3; fov: number }; table?: number | null; label: string };

const WIDE = { pos: [0, 1.0, 9.6] as V3, look: [0, 0.92, 0] as V3, fov: 36 };
const PAIR = { pos: [0, 1.05, 4.6] as V3, look: [0, 0.9, 0] as V3, fov: 36 };

const CARDS: Card[] = [
  {
    label: "line-up stand smile",
    cam: WIDE,
    chars: [
      { char: "jake", pose: "stand", expr: "smile", facing: 0, x: -1.35 },
      { char: "harold", pose: "stand", expr: "smile", facing: 0, x: -0.45 },
      { char: "neighbor", pose: "stand", expr: "smile", facing: 0, x: 0.45 },
      { char: "oldwoman", pose: "stand", expr: "smile", facing: 0, x: 1.35 },
    ],
  },
  {
    label: "line-up walk side",
    cam: WIDE,
    chars: [
      { char: "jake", pose: "walk", expr: "neutral", facing: 1, x: -1.35, carry: "box" },
      { char: "harold", pose: "walk", expr: "smile", facing: 1, x: -0.45 },
      { char: "neighbor", pose: "walk", expr: "neutral", facing: -1, x: 0.45 },
      { char: "oldwoman", pose: "walk", expr: "smile", facing: -1, x: 1.35 },
    ],
  },
  {
    label: "run / walk front",
    cam: WIDE,
    chars: [
      { char: "jake", pose: "run", expr: "surprised", facing: 1, x: -1.35 },
      { char: "jake", pose: "run", expr: "sad", facing: 0, x: -0.45 },
      { char: "jake", pose: "walk", expr: "neutral", facing: 0, x: 0.45, carry: "box" },
      { char: "harold", pose: "walk", expr: "neutral", facing: 0, x: 1.35 },
    ],
  },
  {
    label: "hold boxes",
    cam: WIDE,
    chars: [
      { char: "jake", pose: "holdBox", expr: "smile", facing: 0, x: -1.35 },
      { char: "jake", pose: "holdBox", expr: "neutral", facing: 1, x: -0.45 },
      { char: "jake", pose: "holdTwoBoxes", expr: "smile", facing: 0, x: 0.45 },
      { char: "jake", pose: "holdTwoBoxes", expr: "smile", facing: -1, x: 1.35 },
    ],
  },
  {
    label: "knock / doorway",
    cam: WIDE,
    chars: [
      { char: "jake", pose: "knock", expr: "neutral", facing: 1, x: -1.35 },
      { char: "jake", pose: "knock", expr: "smile", facing: 0, x: -0.45 },
      { char: "harold", pose: "doorway", expr: "smile", facing: 0, x: 0.45, talking: true },
      { char: "harold", pose: "doorway", expr: "smile", facing: -1, x: 1.35 },
    ],
  },
  {
    label: "shake head / old woman / envelope",
    cam: WIDE,
    chars: [
      { char: "jake", pose: "shakeHead", expr: "smile", facing: 0, x: -1.35 },
      { char: "jake", pose: "shakeHead", expr: "neutral", facing: 1, x: -0.45 },
      { char: "oldwoman", pose: "doorway", expr: "surprised", facing: 0, x: 0.45, mirror: true },
      { char: "oldwoman", pose: "doorway", expr: "smile", facing: -1, x: 1.35 },
    ],
  },
  {
    label: "envelope hand-off",
    cam: PAIR,
    chars: [
      { char: "jake", pose: "holdEnvelope", expr: "sad", facing: 1, x: -0.6 },
      { char: "neighbor", pose: "holdEnvelope", expr: "sad", facing: -1, x: 0.6, talking: true },
    ],
  },
  {
    label: "table: eat / talk",
    cam: PAIR,
    table: 0,
    chars: [
      { char: "jake", pose: "sitEat", expr: "smile", facing: 1, x: -0.8, chair: true },
      { char: "harold", pose: "sitTalk", expr: "smile", facing: -1, x: 0.8, chair: true, talking: true },
    ],
  },
  {
    label: "table: laugh",
    cam: PAIR,
    table: 0,
    chars: [
      { char: "jake", pose: "sitLaugh", expr: "laugh", facing: 1, x: -0.8, chair: true },
      { char: "harold", pose: "sitLaugh", expr: "laugh", facing: -1, x: 0.8, chair: true },
    ],
  },
  {
    label: "table: listen / photo",
    cam: PAIR,
    table: 0,
    chars: [
      { char: "jake", pose: "sitListen", expr: "smile", facing: 1, x: -0.8, chair: true },
      { char: "harold", pose: "sitHoldPhoto", expr: "tender", facing: -1, x: 0.8, chair: true },
    ],
  },
  {
    label: "table: pepperoni",
    cam: PAIR,
    table: 0,
    chars: [
      { char: "jake", pose: "sitLaugh", expr: "laugh", facing: 1, x: -0.8, chair: true },
      { char: "harold", pose: "sitPickPepperoni", expr: "sly", facing: -1, x: 0.8, chair: true },
    ],
  },
  {
    label: "front seated",
    cam: WIDE,
    chars: [
      { char: "harold", pose: "sitHoldPhoto", expr: "talk", facing: 0, x: -1.35, chair: true, photo: "war" },
      { char: "harold", pose: "sitTalk", expr: "smile", facing: 0, x: -0.45, chair: true, talking: true },
      { char: "jake", pose: "sitEat", expr: "smile", facing: 0, x: 0.45, chair: true },
      { char: "jake", pose: "sitListen", expr: "neutral", facing: 0, x: 1.35, chair: true },
    ],
  },
  {
    label: "window / phone",
    cam: WIDE,
    chars: [
      { char: "harold", pose: "standWindow", expr: "sad", facing: 1, x: -1.35 },
      { char: "harold", pose: "standWindow", expr: "sad", facing: -1, x: -0.45 },
      { char: "harold", pose: "standPhone", expr: "smile", facing: 0, x: 0.45, talking: true },
      { char: "harold", pose: "standPhone", expr: "surprised", facing: 1, x: 1.35 },
    ],
  },
  {
    label: "steps",
    cam: WIDE,
    chars: [
      { char: "jake", pose: "sitSteps", expr: "sad", facing: 0, x: -1.35, chair: true },
      { char: "jake", pose: "sitStepsRead", expr: "sad", facing: 0, x: -0.45, chair: true },
      { char: "jake", pose: "sitStepsCry", expr: "cry", facing: 0, x: 0.45, chair: true },
      { char: "jake", pose: "sitStepsRead", expr: "surprised", facing: 1, x: 1.35, chair: true },
    ],
  },
  {
    label: "CU jake crying",
    cam: { pos: [0, 1.25, 1.6], look: [0, 1.15, 0], fov: 36 },
    chars: [{ char: "jake", pose: "sitStepsCry", expr: "cry", facing: 0, x: 0, chair: true }],
  },
  {
    label: "CU harold tender photo",
    cam: { pos: [0.3, 1.2, 1.7], look: [0.1, 1.0, 0], fov: 36 },
    chars: [{ char: "harold", pose: "sitHoldPhoto", expr: "tender", facing: 0, x: 0, chair: true }],
  },
  {
    label: "CU harold war photo",
    cam: { pos: [0.2, 1.15, 1.7], look: [0.05, 1.0, 0], fov: 36 },
    chars: [{ char: "harold", pose: "sitHoldPhoto", expr: "talk", facing: -1, x: 0, chair: true, photo: "war", talking: true }],
  },
];

const CARD_LEN = 40;
const CARDS_END = CARDS.length * CARD_LEN;
const SHEET_LEN = 20;

const Chair: React.FC<{ x: number; z: number; facing: number }> = ({ x, z, facing }) => (
  <group position={[x, 0, z]}>
    <mesh position={[0, 0.45, 0]}>
      <boxGeometry args={[0.44, 0.04, 0.44]} />
      <meshStandardMaterial color="#8a5a3a" />
    </mesh>
    <mesh position={[-facing * 0.21, 0.72, 0]}>
      <boxGeometry args={[0.04, 0.5, 0.44]} />
      <meshStandardMaterial color="#7a4e32" />
    </mesh>
    {[
      [-0.19, -0.19],
      [0.19, -0.19],
      [-0.19, 0.19],
      [0.19, 0.19],
    ].map(([a, b], i) => (
      <mesh key={i} position={[a, 0.22, b]}>
        <boxGeometry args={[0.04, 0.44, 0.04]} />
        <meshStandardMaterial color="#6d4429" />
      </mesh>
    ))}
  </group>
);

const Scene3D: React.FC<{ card: Card; f: number }> = ({ card, f }) => {
  const cam = card.cam ?? WIDE;
  return (
    <>
      <Cam pos={cam.pos} look={cam.look} fov={cam.fov} />
      <color attach="background" args={["#a9c3d9"]} />
      <ambientLight intensity={1.2} />
      <directionalLight position={[3, 6, 4]} intensity={1.4} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#c9b28f" />
      </mesh>
      {card.table !== undefined && card.table !== null ? (
        <mesh position={[card.table, 0.74, -0.05]}>
          <boxGeometry args={[1.0, 0.05, 0.8]} />
          <meshStandardMaterial color="#e9e0cc" />
        </mesh>
      ) : null}
      {card.chars.map((c, i) =>
        c.chair && c.pose !== "sitSteps" && c.pose !== "sitStepsRead" && c.pose !== "sitStepsCry" ? (
          <Chair key={`ch${i}`} x={c.x} z={(c.z ?? 0) - (c.facing === 0 ? 0.08 : 0)} facing={c.facing === 0 ? 0 : c.facing} />
        ) : c.chair ? (
          <mesh key={`st${i}`} position={[c.x, 0.235, (c.z ?? 0) - 0.15]}>
            <boxGeometry args={[0.7, 0.47, 0.4]} />
            <meshStandardMaterial color="#9aa3ad" />
          </mesh>
        ) : null,
      )}
      {card.chars.map((c, i) => (
        <Character
          key={i}
          char={c.char}
          pose={c.pose}
          expr={c.expr}
          facing={c.facing}
          position={[c.x, 0, c.z ?? 0]}
          frame={f}
          talking={c.talking}
          carry={c.carry ?? null}
          photo={c.photo}
          mirror={c.mirror}
          tint="#fff4e6"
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
  style?: React.CSSProperties;
  deps: unknown[];
}> = ({ w, h, draw, style, deps }) => {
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
  return <canvas ref={ref} width={w} height={h} style={style} />;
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

// Expression sheet: 3x3 head crops of one character
const ExprSheet: React.FC<{ char: CharId; facing: 1 | 0 | -1 }> = ({ char, facing }) => {
  const cell = 360;
  return (
    <AbsoluteFill style={{ backgroundColor: "#efe6d6", flexWrap: "wrap", flexDirection: "row", padding: 0, alignContent: "flex-start", paddingTop: 300 }}>
      {ALL_EXPRS.map((e) => (
        <div key={e} style={{ width: cell, height: cell + 60, position: "relative" }}>
          <Canvas2D
            w={cell}
            h={cell}
            deps={[char, e, facing]}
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
              });
              ctx.setTransform(1, 0, 0, 1, 0, 0);
              // crop the head (design y ~ 90..420)
              const sx = (300 - 175) * RES;
              const sy = (char === "oldwoman" ? 150 : char === "jake" ? 70 : 110) * RES;
              ctx.drawImage(off, sx, sy, 350 * RES, 350 * RES, 0, 0, cell, cell);
            }}
          />
          <div style={{ fontFamily: "Inter", fontSize: 34, textAlign: "center", color: "#3a2a30" }}>{e}</div>
        </div>
      ))}
    </AbsoluteFill>
  );
};

export const CharsPreview: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < CARDS_END) {
    const idx = Math.floor(frame / CARD_LEN);
    const card = CARDS[idx];
    const f = frame - idx * CARD_LEN;
    return (
      <AbsoluteFill>
        <ThreeCanvas width={1080} height={1920} camera={{ fov: 36, position: [0, 1, 7] }}>
          <Scene3D card={card} f={f} />
        </ThreeCanvas>
        <div style={{ position: "absolute", top: 40, left: 40, fontFamily: "Inter", fontSize: 40, color: "#1c1420", background: "rgba(255,255,255,0.6)", padding: "6px 14px" }}>
          {idx}: {card.label} (f{f})
        </div>
      </AbsoluteFill>
    );
  }
  const g = frame - CARDS_END;
  const sheets: { char: CharId; facing: 1 | 0 | -1 }[] = [
    { char: "jake", facing: 0 },
    { char: "harold", facing: 0 },
    { char: "neighbor", facing: 0 },
    { char: "oldwoman", facing: 0 },
    { char: "jake", facing: 1 },
    { char: "harold", facing: -1 },
  ];
  const si = Math.floor(g / SHEET_LEN);
  if (si < sheets.length) {
    return <ExprSheet char={sheets[si].char} facing={sheets[si].facing} />;
  }
  const r = g - sheets.length * SHEET_LEN;
  // inserts: letter writes on over 90 frames, then the photos
  const reveal = Math.min(1, r / 90);
  return (
    <AbsoluteFill style={{ backgroundColor: "#2a2230", alignItems: "center", justifyContent: "flex-start", paddingTop: 40, gap: 30 }}>
      <Canvas2D w={1000} h={1300} deps={[reveal]} draw={(ctx) => drawLetter(ctx, 1000, 1300, reveal)} />
      <div style={{ display: "flex", gap: 30 }}>
        <Canvas2D w={560} h={480} deps={[]} draw={(ctx) => drawPhotoMargaret(ctx, 560, 480)} style={{ transform: "rotate(-3deg)" }} />
        <Canvas2D w={360} h={460} deps={[]} draw={(ctx) => drawPhotoWar(ctx, 360, 460)} style={{ transform: "rotate(4deg)" }} />
      </div>
    </AbsoluteFill>
  );
};
