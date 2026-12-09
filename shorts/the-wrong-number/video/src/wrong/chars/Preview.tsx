// CharsPreview: review sheet for "The Wrong Number" characters, poses,
// expressions and the Danny photo. Frame map: see CARDS (variable length),
// then expression sheets (20 f each), then the Danny photo.
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Character } from "./Character";
import { drawPhotoDanny } from "./inserts";
import { DESIGN_W, PPM, RES, SPECS, drawCharacter, headsOf } from "./toon";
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
  bed?: boolean; // draws a bed block instead of a chair
  tableHeight?: number;
  res?: number;
  mirror?: boolean;
};
type Box = [number, number, number, number, number]; // x, z, w, d, top height
type Card = {
  label: string;
  len?: number;
  cam: { pos: V3; look: V3; fov: number };
  chars: C[];
  tables?: Box[];
  night?: boolean;
};

const WIDE = { pos: [0, 1.0, 7.4] as V3, look: [0, 0.9, 0] as V3, fov: 36 };
const PAIR = { pos: [0, 1.05, 5.2] as V3, look: [0, 0.85, 0] as V3, fov: 36 };

const CARDS: Card[] = [
  {
    label: "line-up: martha, leo, leokid",
    cam: WIDE,
    chars: [
      { char: "martha", pose: "stand", expr: "smile", facing: 0, x: -0.9 },
      { char: "leo", pose: "stand", expr: "hopeful", facing: 0, x: 0.05 },
      { char: "leokid", pose: "stand", expr: "sad", facing: 0, x: 0.95 },
    ],
  },
  {
    label: "side: walk / carries phone + flowers",
    cam: WIDE,
    chars: [
      { char: "martha", pose: "walk", expr: "tender", facing: 1, x: -1.2, carry: "phone" },
      { char: "leo", pose: "walk", expr: "smile", facing: 1, x: -0.3, carry: "flowers" },
      { char: "leokid", pose: "walk", expr: "neutral", facing: -1, x: 0.55 },
      { char: "martha", pose: "stand", expr: "teary", facing: 0, x: 1.35, carry: "phone" },
    ],
  },
  {
    label: "sitPhone (typing, glow)",
    night: true,
    cam: PAIR,
    tables: [[0.15, 0.62, 0.9, 0.5, 0.76], [0.95, 0, 0.6, 0.7, 0.76]],
    chars: [
      { char: "martha", pose: "sitPhone", expr: "sad", facing: 0, x: -0.5, seat: 0.47 },
      { char: "martha", pose: "sitPhone", expr: "tender", facing: 1, x: 0.5, seat: 0.47 },
    ],
  },
  {
    label: "sitPhoneShake (raise 37-47)",
    len: 64,
    night: true,
    cam: PAIR,
    tables: [[1.0, 0, 0.6, 0.7, 0.76]],
    chars: [
      { char: "martha", pose: "sitPhoneShake", expr: "shock", facing: 0, x: -0.5, seat: 0.47 },
      { char: "martha", pose: "sitPhoneShake", expr: "teary", facing: 1, x: 0.55, seat: 0.47 },
    ],
  },
  {
    label: "sitPhoneEar martha / leo",
    cam: PAIR,
    tables: [[1.0, 0, 0.6, 0.7, 0.76]],
    chars: [
      { char: "leo", pose: "sitPhoneEar", expr: "nervous", facing: 0, x: -0.55, bed: true, seat: 0.48, talking: true },
      { char: "martha", pose: "sitPhoneEar", expr: "hopeful", facing: 1, x: 0.55, seat: 0.47 },
    ],
  },
  {
    label: "sitHandMouth (tears)",
    cam: PAIR,
    tables: [[1.0, 0, 0.6, 0.7, 0.76]],
    chars: [
      { char: "martha", pose: "sitHandMouth", expr: "teary", facing: 0, x: -0.5, seat: 0.47 },
      { char: "martha", pose: "sitHandMouth", expr: "teary", facing: 1, x: 0.55, seat: 0.47 },
    ],
  },
  {
    label: "standPhoneChest back / 3-4 back",
    night: true,
    cam: PAIR,
    chars: [
      { char: "martha", pose: "standPhoneChest", expr: "sad", facing: 0, x: -0.5 },
      { char: "martha", pose: "standPhoneChest", expr: "sad", facing: -1, x: 0.5 },
    ],
  },
  {
    label: "doorway martha",
    cam: PAIR,
    chars: [
      { char: "martha", pose: "doorway", expr: "surprised", facing: 0, x: -0.5 },
      { char: "martha", pose: "doorway", expr: "smile", facing: -1, x: 0.55, talking: true },
    ],
  },
  {
    label: "standFlowers leo",
    cam: PAIR,
    chars: [
      { char: "leo", pose: "standFlowers", expr: "hopeful", facing: 0, x: -0.5 },
      { char: "leo", pose: "standFlowers", expr: "smile", facing: 1, x: 0.55 },
    ],
  },
  {
    label: "sitBedPhone leo (rubs neck)",
    night: true,
    cam: PAIR,
    chars: [
      { char: "leo", pose: "sitBedPhone", expr: "nervous", facing: 0, x: -0.55, bed: true, seat: 0.48, talking: true },
      { char: "leo", pose: "sitBedPhone", expr: "nervous", facing: 1, x: 0.5, bed: true, seat: 0.48 },
    ],
  },
  {
    label: "sitBedPhoneCry leo",
    night: true,
    cam: PAIR,
    chars: [
      { char: "leo", pose: "sitBedPhoneCry", expr: "teary", facing: 0, x: -0.55, bed: true, seat: 0.48 },
      { char: "leo", pose: "sitBedPhoneCry", expr: "cry", facing: 1, x: 0.5, bed: true, seat: 0.48 },
    ],
  },
  {
    label: "sitAloneTable leokid",
    cam: { pos: [0, 0.95, 4.2], look: [0, 0.6, 0], fov: 36 },
    tables: [[-0.5, 0.55, 0.7, 0.5, 0.6], [0.95, 0, 0.6, 0.6, 0.6]],
    chars: [
      { char: "leokid", pose: "sitAloneTable", expr: "sad", facing: 0, x: -0.5, seat: 0.34, tableHeight: 0.6 },
      { char: "leokid", pose: "sitAloneTable", expr: "sad", facing: 1, x: 0.22, seat: 0.34, tableHeight: 0.6 },
    ],
  },
  {
    label: "blowCandles leo (blow 8-22)",
    len: 50,
    cam: PAIR,
    tables: [[1.0, 0, 0.6, 0.7, 0.76]],
    chars: [
      { char: "leo", pose: "blowCandles", expr: "smile", facing: 0, x: -0.5, seat: 0.47 },
      { char: "leo", pose: "blowCandles", expr: "smile", facing: 1, x: 0.5, seat: 0.47 },
    ],
  },
  {
    label: "sitTender martha",
    cam: PAIR,
    tables: [[1.0, 0, 0.6, 0.7, 0.76]],
    chars: [
      { char: "martha", pose: "sitTender", expr: "tender", facing: 0, x: -0.5, seat: 0.47 },
      { char: "martha", pose: "sitTender", expr: "teary", facing: 1, x: 0.5, seat: 0.47 },
    ],
  },
  {
    label: "dinner: sitEat / sitTalk",
    cam: PAIR,
    tables: [[0, 0, 0.9, 0.8, 0.76]],
    chars: [
      { char: "martha", pose: "sitEat", expr: "smile", facing: 1, x: -0.82, seat: 0.47 },
      { char: "leo", pose: "sitTalk", expr: "smile", facing: -1, x: 0.82, seat: 0.47, talking: true },
    ],
  },
  {
    label: "dinner: sitLaugh both",
    cam: PAIR,
    tables: [[0, 0, 0.9, 0.8, 0.76]],
    chars: [
      { char: "martha", pose: "sitLaugh", expr: "laugh", facing: 1, x: -0.82, seat: 0.47 },
      { char: "leo", pose: "sitLaugh", expr: "laugh", facing: -1, x: 0.82, seat: 0.47 },
    ],
  },
  {
    label: "dinner: sitListen / sitEat",
    cam: PAIR,
    tables: [[0, 0, 0.9, 0.8, 0.76]],
    chars: [
      { char: "martha", pose: "sitTalk", expr: "talk", facing: 1, x: -0.82, seat: 0.47, talking: true },
      { char: "leo", pose: "sitEat", expr: "smile", facing: -1, x: 0.82, seat: 0.47 },
    ],
  },
  {
    label: "front seated: eat / listen / talk / laugh",
    cam: WIDE,
    chars: [
      { char: "martha", pose: "sitEat", expr: "smile", facing: 0, x: -1.3, seat: 0.47 },
      { char: "leo", pose: "sitListen", expr: "tender", facing: 0, x: -0.45, seat: 0.47 },
      { char: "martha", pose: "sitListen", expr: "hopeful", facing: 0, x: 0.45, seat: 0.47 },
      { char: "leo", pose: "sitLaugh", expr: "laugh", facing: 0, x: 1.3, seat: 0.47 },
    ],
  },
  // ---- close-ups (res 3)
  {
    label: "CU martha sitPhone",
    night: true,
    cam: { pos: [0, 1.12, 1.55], look: [0, 1.04, 0.26], fov: 40 },
    chars: [{ char: "martha", pose: "sitPhone", expr: "sad", facing: 0, x: 0, seat: 0.47, res: 3 }],
  },
  {
    label: "CU martha sitPhoneShake",
    len: 64,
    night: true,
    cam: { pos: [0, 1.15, 1.6], look: [0, 1.08, 0.26], fov: 40 },
    chars: [{ char: "martha", pose: "sitPhoneShake", expr: "shock", facing: 0, x: 0, seat: 0.47, res: 3 }],
  },
  {
    label: "CU martha sitHandMouth teary",
    cam: { pos: [0.1, 1.17, 1.45], look: [0.02, 1.12, 0.26], fov: 40 },
    chars: [{ char: "martha", pose: "sitHandMouth", expr: "teary", facing: 0, x: 0, seat: 0.47, res: 3 }],
  },
  {
    label: "CU martha side sitTender",
    cam: { pos: [0.55, 1.15, 1.55], look: [0.12, 1.08, 0], fov: 40 },
    chars: [{ char: "martha", pose: "sitTender", expr: "tender", facing: 1, x: 0, seat: 0.47, res: 3 }],
  },
  {
    label: "CU leo sitBedPhone nervous talking",
    night: true,
    cam: { pos: [0, 1.12, 1.7], look: [0, 1.0, 0.26], fov: 40 },
    chars: [{ char: "leo", pose: "sitBedPhone", expr: "nervous", facing: 0, x: 0, bed: true, seat: 0.48, talking: true, res: 3 }],
  },
  {
    label: "CU leo sitBedPhoneCry",
    night: true,
    cam: { pos: [0, 1.05, 1.6], look: [0, 0.95, 0.26], fov: 40 },
    chars: [{ char: "leo", pose: "sitBedPhoneCry", expr: "teary", facing: 0, x: 0, bed: true, seat: 0.48, res: 3 }],
  },
  {
    label: "CU leo standFlowers hopeful",
    cam: { pos: [0, 1.5, 2.1], look: [0, 1.38, 0], fov: 40 },
    chars: [{ char: "leo", pose: "standFlowers", expr: "hopeful", facing: 0, x: 0, res: 3 }],
  },
  {
    label: "CU leokid sitAloneTable",
    cam: { pos: [0, 0.98, 1.55], look: [0, 0.8, 0.26], fov: 40 },
    chars: [{ char: "leokid", pose: "sitAloneTable", expr: "sad", facing: 0, x: 0, seat: 0.34, tableHeight: 0.6, res: 3 }],
  },
  {
    label: "CU leo blowCandles",
    len: 50,
    cam: { pos: [0.45, 1.2, 1.7], look: [0.1, 1.05, 0], fov: 40 },
    chars: [{ char: "leo", pose: "blowCandles", expr: "smile", facing: 1, x: 0, seat: 0.47, res: 3 }],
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
      {(card.tables ?? []).map(([x, z, w, d, h], i) => (
        <mesh key={`t${i}`} position={[x, h - 0.025, z]}>
          <boxGeometry args={[w, 0.05, d]} />
          <meshStandardMaterial color="#e9e0cc" />
        </mesh>
      ))}
      {card.chars.map((c, i) =>
        c.bed ? (
          <mesh key={`b${i}`} position={[c.x, (c.seat ?? 0.48) / 2, (c.z ?? 0) - 0.45]}>
            <boxGeometry args={[1.0, c.seat ?? 0.48, 1.0]} />
            <meshStandardMaterial color="#6f7fa6" />
          </mesh>
        ) : c.seat ? (
          <Chair key={`ch${i}`} x={c.x} z={c.z ?? 0} facing={c.facing} seat={c.seat} />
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
          tableHeight={c.tableHeight ?? null}
          res={c.res ?? null}
          mirror={c.mirror}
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

// Expression sheet: head crops of one character (4 columns)
const ExprSheet: React.FC<{ char: CharId; facing: 1 | 0 | -1 }> = ({ char, facing }) => {
  const cell = 270;
  const sp = SPECS[char];
  const headPx = ((sp.height * PPM) / headsOf(sp)) * sp.headScale;
  return (
    <AbsoluteFill
      style={{ backgroundColor: "#efe6d6", flexWrap: "wrap", flexDirection: "row", alignContent: "flex-start", paddingTop: 260 }}
    >
      <div style={{ position: "absolute", top: 120, left: 40, fontFamily: "Inter", fontSize: 50, color: "#3a2a30" }}>
        {char} {facing === 0 ? "front" : "side"}
      </div>
      {ALL_EXPRS.map((e) => (
        <div key={e} style={{ width: cell, height: cell + 50, position: "relative" }}>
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
                tableHeight: null,
                res: RES,
              });
              ctx.setTransform(1, 0, 0, 1, 0, 0);
              const box = headPx * 1.75;
              const top = 975 - sp.height * PPM - headPx * 0.38;
              ctx.drawImage(off, (300 - box / 2) * RES, top * RES, box * RES, box * RES, 0, 0, cell, cell);
            }}
          />
          <div style={{ fontFamily: "Inter", fontSize: 30, textAlign: "center", color: "#3a2a30" }}>{e}</div>
        </div>
      ))}
    </AbsoluteFill>
  );
};

const SHEETS: { char: CharId; facing: 1 | 0 | -1 }[] = [
  { char: "martha", facing: 0 },
  { char: "leo", facing: 0 },
  { char: "leokid", facing: 0 },
  { char: "martha", facing: 1 },
  { char: "leo", facing: -1 },
];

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
            fontFamily: "Inter",
            fontSize: 40,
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
  const g = frame - CARDS_END;
  const si = Math.floor(g / SHEET_LEN);
  if (si < SHEETS.length) {
    return <ExprSheet char={SHEETS[si].char} facing={SHEETS[si].facing} />;
  }
  // Danny photo: big, then small sizes (readability at 200-400 px)
  return (
    <AbsoluteFill style={{ backgroundColor: "#2a2230", alignItems: "center", paddingTop: 50, gap: 40 }}>
      <Canvas2D w={1000} h={1250} deps={[]} draw={(ctx) => drawPhotoDanny(ctx, 1000, 1250)} style={{ transform: "rotate(-1.5deg)" }} />
      <div style={{ display: "flex", gap: 40, alignItems: "flex-end" }}>
        <Canvas2D w={400} h={500} deps={[]} draw={(ctx) => drawPhotoDanny(ctx, 400, 500)} />
        <Canvas2D w={200} h={250} deps={[]} draw={(ctx) => drawPhotoDanny(ctx, 200, 250)} />
        <Canvas2D w={300} h={225} deps={[]} draw={(ctx) => drawPhotoDanny(ctx, 300, 225)} />
      </div>
    </AbsoluteFill>
  );
};
