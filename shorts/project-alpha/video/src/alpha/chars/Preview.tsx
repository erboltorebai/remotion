// CharsPreview: review sheet for "The Invisible Robber" cast, poses, carries,
// sheen / opacity and close-ups. Frame map: CARDS (40 f unless `len`), then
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
  res?: number;
  mirror?: boolean;
  sheen?: number;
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

const W7 = { pos: [0, 1.0, 13] as V3, look: [0, 0.95, 0] as V3, fov: 36 };
const WIDE = { pos: [0, 1.0, 7.4] as V3, look: [0, 0.9, 0] as V3, fov: 36 };
const PAIR = { pos: [0, 1.05, 5.2] as V3, look: [0, 0.88, 0] as V3, fov: 36 };
// wheeler head centre is ~1.46 m (head 0.55 m tall)
const CU = { pos: [0, 1.5, 1.65] as V3, look: [0, 1.45, 0] as V3, fov: 40 };

const CAST: CharId[] = ["wheeler", "teller", "cop", "cop2", "detective", "dunning", "kruger"];
const CAST_EXPR: Expr[] = ["smug", "nervous", "neutral", "smile", "talk", "smile", "laugh"];

const CARDS: Card[] = [
  {
    label: "cast front: wheeler teller cop cop2 detective dunning kruger",
    cam: W7,
    chars: CAST.map((char, i) => ({ char, pose: "stand", expr: CAST_EXPR[i], facing: 0, x: -1.68 + i * 0.56 })),
  },
  {
    label: "cast side (3/4)",
    cam: W7,
    chars: CAST.map((char, i) => ({ char, pose: "stand", expr: "neutral", facing: i % 2 ? -1 : 1, x: -1.68 + i * 0.56 })),
  },
  {
    label: "strut front / side, walk side",
    cam: WIDE,
    chars: [
      { char: "wheeler", pose: "strut", expr: "smug", facing: 0, x: -0.95 },
      { char: "wheeler", pose: "strut", expr: "smug", facing: 1, x: 0.1 },
      { char: "wheeler", pose: "walk", expr: "smile", facing: -1, x: 1.05 },
    ],
  },
  {
    label: "squeezeLemon (24 f, wince 8-19)",
    len: 48,
    cam: PAIR,
    chars: [
      { char: "wheeler", pose: "squeezeLemon", expr: "smug", facing: 0, x: -0.5, sheen: 0.6 },
      { char: "wheeler", pose: "squeezeLemon", expr: "smug", facing: 1, x: 0.45, sheen: 0.6 },
    ],
  },
  {
    label: "rubFace (20 f) sheen 1",
    cam: PAIR,
    chars: [
      { char: "wheeler", pose: "rubFace", expr: "smug", facing: 0, x: -0.5, sheen: 1 },
      { char: "wheeler", pose: "rubFace", expr: "smug", facing: 1, x: 0.45, sheen: 1 },
    ],
  },
  {
    label: "holdUpLemon (up 0-8, brows 10-28)",
    cam: PAIR,
    chars: [
      { char: "wheeler", pose: "holdUpLemon", expr: "genius", facing: 0, x: -0.5 },
      { char: "wheeler", pose: "holdUpLemon", expr: "genius", facing: 1, x: 0.4 },
    ],
  },
  {
    label: "selfie: lens UP, flash 50, eject 56",
    len: 72,
    cam: PAIR,
    chars: [
      { char: "wheeler", pose: "selfie", expr: "genius", facing: 0, x: -0.55 },
      { char: "wheeler", pose: "selfie", expr: "smug", facing: 1, x: 0.3 },
    ],
  },
  {
    label: "admirePhoto (giddy 24 f)",
    cam: PAIR,
    chars: [
      { char: "wheeler", pose: "admirePhoto", expr: "amazed", facing: 0, x: -0.55 },
      { char: "wheeler", pose: "admirePhoto", expr: "amazed", facing: 1, x: 0.35 },
    ],
  },
  {
    label: "shrug (0-6) / lookUpCam / thumbsUp (0-6)",
    cam: W7,
    chars: [
      { char: "wheeler", pose: "shrug", expr: "smile", facing: 0, x: -1.6 },
      { char: "wheeler", pose: "shrug", expr: "smug", facing: 1, x: -0.95 },
      { char: "wheeler", pose: "lookUpCam", expr: "genius", facing: 0, x: -0.25 },
      { char: "wheeler", pose: "lookUpCam", expr: "genius", facing: 1, x: 0.35 },
      { char: "wheeler", pose: "thumbsUp", expr: "genius", facing: 0, x: 1.0 },
      { char: "wheeler", pose: "thumbsUp", expr: "smug", facing: 1, x: 1.55 },
    ],
  },
  {
    label: "skipBag (18 f)",
    cam: PAIR,
    chars: [
      { char: "wheeler", pose: "skipBag", expr: "genius", facing: 0, x: -0.55 },
      { char: "wheeler", pose: "skipBag", expr: "smile", facing: 1, x: 0.4 },
    ],
  },
  {
    label: "escort (cop) + escorted side",
    cam: PAIR,
    night: true,
    chars: [
      { char: "cop", pose: "escort", expr: "neutral", facing: 1, x: -0.62, z: -0.15 },
      { char: "wheeler", pose: "escorted", expr: "confused", facing: 1, x: 0.0 },
    ],
  },
  {
    label: "escorted front + cop2 escort (mirror) + cop armsCrossed",
    cam: WIDE,
    night: true,
    chars: [
      { char: "wheeler", pose: "escorted", expr: "confused", facing: 0, x: -0.6 },
      { char: "cop2", pose: "escort", expr: "neutral", facing: 0, x: 0.05, mirror: true },
      { char: "cop", pose: "armsCrossed", expr: "neutral", facing: 0, x: 0.8 },
      { char: "cop2", pose: "armsCrossed", expr: "smile", facing: -1, x: 1.4 },
    ],
  },
  {
    label: "sitWatch (seat 0.47)",
    cam: PAIR,
    chars: [
      { char: "wheeler", pose: "sitWatch", expr: "neutral", facing: 0, x: -0.5, seat: 0.47 },
      { char: "wheeler", pose: "sitWatch", expr: "smile", facing: 1, x: 0.4, seat: 0.47 },
    ],
  },
  {
    label: "outraged seated front / standing side (0-5, pumps 8 f)",
    cam: PAIR,
    chars: [
      { char: "wheeler", pose: "outraged", expr: "outraged", facing: 0, x: -0.5, seat: 0.47, talking: true },
      { char: "wheeler", pose: "outraged", expr: "outraged", facing: 1, x: 0.45 },
    ],
  },
  {
    label: "jawDrop seated front / standing side (0-8)",
    cam: PAIR,
    chars: [
      { char: "wheeler", pose: "jawDrop", expr: "neutral", facing: 0, x: -0.5, seat: 0.47 },
      { char: "wheeler", pose: "jawDrop", expr: "neutral", facing: -1, x: 0.5 },
    ],
  },
  {
    label: "teller handsUpScared",
    cam: PAIR,
    chars: [
      { char: "teller", pose: "handsUpScared", expr: "nervous", facing: 0, x: -0.5 },
      { char: "teller", pose: "handsUpScared", expr: "shock", facing: 1, x: 0.45 },
    ],
  },
  {
    label: "detective pointRemote (click 10)",
    cam: PAIR,
    night: true,
    chars: [
      { char: "detective", pose: "pointRemote", expr: "neutral", facing: 0, x: -0.65 },
      { char: "detective", pose: "pointRemote", expr: "sly", facing: 1, x: 0.25 },
    ],
  },
  {
    label: "readPaper dunning / kruger",
    cam: PAIR,
    chars: [
      { char: "dunning", pose: "readPaper", expr: "talk", facing: 0, x: -0.5, talking: true },
      { char: "kruger", pose: "readPaper", expr: "smile", facing: 1, x: 0.45 },
    ],
  },
  {
    label: "laugh / think",
    cam: WIDE,
    chars: [
      { char: "dunning", pose: "laugh", expr: "laugh", facing: 0, x: -1.05 },
      { char: "kruger", pose: "laugh", expr: "laugh", facing: 1, x: -0.35 },
      { char: "dunning", pose: "think", expr: "neutral", facing: 0, x: 0.4 },
      { char: "kruger", pose: "think", expr: "confused", facing: -1, x: 1.1 },
    ],
  },
  {
    label: "pointBoard (tap 30 f) / proud",
    cam: WIDE,
    chars: [
      { char: "dunning", pose: "pointBoard", expr: "talk", facing: 1, x: -1.15, talking: true },
      { char: "kruger", pose: "pointBoard", expr: "smile", facing: 0, x: -0.45 },
      { char: "dunning", pose: "proud", expr: "smile", facing: 0, x: 0.55 },
      { char: "kruger", pose: "proud", expr: "smug", facing: 1, x: 1.2 },
    ],
  },
  {
    label: "carries: lemon lemonHalves polaroidCam polaroidPhoto moneyBag",
    cam: { pos: [0, 1.0, 9.6], look: [0, 0.95, 0], fov: 36 },
    chars: [
      { char: "wheeler", pose: "stand", expr: "genius", facing: 0, x: -1.2, carry: "lemon" },
      { char: "wheeler", pose: "stand", expr: "smug", facing: 0, x: -0.6, carry: "lemonHalves" },
      { char: "wheeler", pose: "stand", expr: "smile", facing: 0, x: 0.0, carry: "polaroidCam" },
      { char: "wheeler", pose: "stand", expr: "amazed", facing: 0, x: 0.6, carry: "polaroidPhoto" },
      { char: "wheeler", pose: "strut", expr: "smug", facing: 0, x: 1.2, carry: "moneyBag" },
    ],
  },
  {
    label: "carries side: newspaper chalk coffee remote / lemonHalves polaroidCam moneyBag",
    cam: W7,
    chars: [
      { char: "dunning", pose: "walk", expr: "smile", facing: 1, x: -1.7, carry: "newspaper" },
      { char: "kruger", pose: "stand", expr: "neutral", facing: 1, x: -1.15, carry: "chalk" },
      { char: "detective", pose: "stand", expr: "neutral", facing: 1, x: -0.6, carry: "coffee" },
      { char: "detective", pose: "stand", expr: "sly", facing: -1, x: 0.0, carry: "remote" },
      { char: "wheeler", pose: "stand", expr: "smug", facing: 1, x: 0.55, carry: "lemonHalves" },
      { char: "wheeler", pose: "walk", expr: "smile", facing: 1, x: 1.1, carry: "polaroidCam" },
      { char: "wheeler", pose: "strut", expr: "genius", facing: 1, x: 1.65, carry: "moneyBag" },
    ],
  },
  {
    label: "sheen 0 / 0.5 / 1 (drip anim) + opacity 0.25",
    len: 60,
    backdrop: true,
    cam: { pos: [0, 1.4, 4.4], look: [0, 1.3, 0], fov: 36 },
    chars: [
      { char: "wheeler", pose: "stand", expr: "smug", facing: 0, x: -0.72, sheen: 0 },
      { char: "wheeler", pose: "stand", expr: "smug", facing: 0, x: -0.24, sheen: 0.5 },
      { char: "wheeler", pose: "stand", expr: "squint", facing: 0, x: 0.24, sheen: 1, drip: "anim" },
      { char: "wheeler", pose: "strut", expr: "smug", facing: 0, x: 0.72, opacity: 0.25, sheen: 1 },
    ],
  },
  {
    label: "invisible fantasy: opacity 1 -> 0.25 (0-20)",
    backdrop: true,
    cam: PAIR,
    chars: [
      { char: "wheeler", pose: "rubFace", expr: "smug", facing: 0, x: -0.45, opacity: "anim", sheen: 1 },
      { char: "wheeler", pose: "strut", expr: "genius", facing: 1, x: 0.45, opacity: "anim" },
    ],
  },
  // ---- close-ups (res 3)
  {
    label: "CU smug, sheen 1, drip 0..1 over 60 f",
    len: 60,
    cam: CU,
    chars: [{ char: "wheeler", pose: "stand", expr: "smug", facing: 0, x: 0, res: 3, sheen: 1, drip: "anim" }],
  },
  {
    label: "CU squint (stinging juice), sheen 1, drip",
    len: 60,
    cam: CU,
    chars: [{ char: "wheeler", pose: "stand", expr: "squint", facing: 0, x: 0, res: 3, sheen: 1, drip: "anim" }],
  },
  {
    label: "CU jawDrop seated (0-8)",
    cam: { pos: [0, 1.08, 1.45], look: [0, 1.02, 0.26], fov: 40 },
    chars: [{ char: "wheeler", pose: "jawDrop", expr: "neutral", facing: 0, x: 0, seat: 0.47, res: 3 }],
  },
  {
    label: "CU outraged 'But I wore the juice!' (talking)",
    cam: { pos: [0, 1.38, 1.9], look: [0, 1.32, 0], fov: 40 },
    chars: [{ char: "wheeler", pose: "outraged", expr: "outraged", facing: 0, x: 0, res: 3, talking: true }],
  },
  {
    label: "CU holdUpLemon genius",
    cam: { pos: [0.15, 1.55, 1.9], look: [0.12, 1.5, 0], fov: 40 },
    chars: [{ char: "wheeler", pose: "holdUpLemon", expr: "genius", facing: 0, x: 0, res: 3 }],
  },
  {
    label: "CU selfie side (lens up; flash 50)",
    len: 72,
    cam: { pos: [0.35, 1.55, 2.0], look: [0.3, 1.55, 0], fov: 40 },
    chars: [{ char: "wheeler", pose: "selfie", expr: "genius", facing: 1, x: 0, res: 3 }],
  },
  {
    label: "CU admirePhoto amazed",
    cam: { pos: [0.12, 1.4, 1.6], look: [0.1, 1.35, 0], fov: 40 },
    chars: [{ char: "wheeler", pose: "admirePhoto", expr: "amazed", facing: 0, x: 0, res: 3 }],
  },
  {
    label: "CU confused / side smug",
    cam: { pos: [0, 1.48, 2.0], look: [0, 1.42, 0], fov: 40 },
    chars: [
      { char: "wheeler", pose: "stand", expr: "confused", facing: 0, x: -0.2, res: 3 },
      { char: "wheeler", pose: "lookUpCam", expr: "smug", facing: 1, x: 0.25, res: 3, sheen: 1 },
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
  const cell = 270;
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
              });
              ctx.setTransform(1, 0, 0, 1, 0, 0);
              const box = headPx * 1.8;
              const top = SOLE_Y - sp.height * PPM - headPx * 0.45;
              ctx.drawImage(off, (CENTER_X - box / 2) * RES, top * RES, box * RES, box * RES, 0, 0, cell, cell);
            }}
          />
          <div style={{ fontFamily: "Inter", fontSize: 28, textAlign: "center", color: "#3a2a30" }}>{e}</div>
        </div>
      ))}
    </AbsoluteFill>
  );
};

const SHEETS: { char: CharId; facing: 1 | 0 | -1; sheen: number }[] = [
  { char: "wheeler", facing: 0, sheen: 0 },
  { char: "wheeler", facing: 1, sheen: 0 },
  { char: "wheeler", facing: 0, sheen: 1 },
  { char: "teller", facing: 0, sheen: 0 },
  { char: "cop", facing: 0, sheen: 0 },
  { char: "cop2", facing: 0, sheen: 0 },
  { char: "detective", facing: 0, sheen: 0 },
  { char: "dunning", facing: 0, sheen: 0 },
  { char: "kruger", facing: 0, sheen: 0 },
  { char: "cop", facing: -1, sheen: 0 },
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
