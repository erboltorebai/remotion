// 1990s university psychology office (World B). Back wall (z=-2.2): bookcase, big green
// chalkboard with the Dunning-Kruger curve, diploma + clock, window with autumn trees and
// half-raised venetian blinds; desk with a beige 90s computer, paper piles, banker's lamp, mug.
// Floor y=0, open toward +Z. Warm late-afternoon autumn light through the window.
import React, { useMemo } from "react";
import * as THREE from "three";
import { EnableShadows, M, V3, toon, glow, planeUV, boxUV, mulberry32, Inst, InstItem } from "./toon";
import { Bush, GlowSprite, Pool } from "./props";
import { rep, booksTex, clockFaceTex, glowSpriteTex } from "./paint";
import {
  acousticTex,
  autumnOutsideTex,
  brainPosterTex,
  calendarBTex,
  carpetTex,
  chalkboardTex,
  diplomaTex,
  laminateTex,
  mugTex,
  newspaperTex,
  plasterTex,
  wpScreenTex,
} from "./paintB";

export type OfficeProps = { frame: number };

const WALL_H = 3.0;
const BACK_Z = -2.2;
const LEFT_X = -2.6;
const RIGHT_X = 2.8;
const FRONT_Z = 4.6;
const BOARD = { x: -0.75, y: 1.62, w: 1.75, h: 1.45 };
const WIN = { x: 1.55, w: 1.15, sill: 0.95, top: 2.35 };
const DESK = { x: 1.5, z: -1.2, w: 1.25, d: 0.65, h: 0.76 };

/**
 * OFFICE anchors (metres, floor y=0, back wall z=-2.2, open toward +Z):
 * - board:       centre of the chalkboard surface (y=1.62; board 1.75 x 1.45 m, bottom edge y=0.895).
 * - boardStand1: left of the board (screen left), a scientist pointing at the curve's peak (face screen-right, facing 1).
 * - boardStand2: right of the board (screen right), the other scientist (facing -1 or 0).
 * - deskSeat:    floor point under the desk chair, behind the desk, facing +Z. Seat 0.5. The desk hides the legs (use frontOffset 0).
 * - readStand:   standing at the desk's left end (screen left of the desk), reading the newspaper.
 * - desk:        desk top centre (y=0.76).
 * - window:      centre of the window glass (info).
 */
export const OFFICE_ANCHORS: Record<string, V3> = {
  board: [BOARD.x, BOARD.y, BACK_Z + 0.055],
  boardStand1: [-1.78, 0, -1.55],
  boardStand2: [0.32, 0, -1.55],
  deskSeat: [DESK.x, 0, -1.84],
  readStand: [0.62, 0, -1.15],
  desk: [DESK.x, DESK.h, DESK.z],
  window: [WIN.x, (WIN.sill + WIN.top) / 2, BACK_Z],
};

export const Office: React.FC<OfficeProps> = ({ frame }) => {
  const wall = toon("#efe3c8", rep(plasterTex(), 1, 1));
  return (
    <group>
      <EnableShadows />
      <color attach="background" args={["#2a1d14"]} />
      <fog attach="fog" args={["#3a2a1e", 10, 30]} />
      <hemisphereLight args={["#fff0d8", "#7a5a40", 0.95]} />
      <ambientLight color="#ffd9b0" intensity={0.22} />
      <Sun />
      {/* warm fill from the front (off-screen hallway) + banker's lamp */}
      <pointLight position={[0.2, 2.2, 2.6]} color="#ffe2bc" intensity={1.6} distance={8} decay={1.1} />
      <pointLight position={[2.0, 1.15, -1.25]} color="#ffc070" intensity={0.9} distance={2.2} decay={1.4} />

      {/* ---------- shell ---------- */}
      <mesh
        geometry={planeUV(RIGHT_X - LEFT_X, FRONT_Z - BACK_Z)}
        material={toon("#8a7a68", rep(carpetTex(), 1, 1))}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[(LEFT_X + RIGHT_X) / 2, 0, (FRONT_Z + BACK_Z) / 2]}
        receiveShadow
      />
      <BackWall wall={wall} />
      {[LEFT_X, RIGHT_X].map((x, i) => (
        <mesh
          key={i}
          geometry={planeUV(FRONT_Z - BACK_Z, WALL_H)}
          material={wall}
          position={[x, WALL_H / 2, (FRONT_Z + BACK_Z) / 2]}
          rotation={[0, i === 0 ? Math.PI / 2 : -Math.PI / 2, 0]}
          receiveShadow
        />
      ))}
      <mesh
        geometry={planeUV(RIGHT_X - LEFT_X, FRONT_Z - BACK_Z)}
        material={toon("#f2efe6", rep(acousticTex(), 1 / 1.2, 1 / 1.2))}
        rotation={[Math.PI / 2, 0, 0]}
        position={[(LEFT_X + RIGHT_X) / 2, WALL_H, (FRONT_Z + BACK_Z) / 2]}
      />
      {/* baseboard + picture rail */}
      <M p={[(LEFT_X + RIGHT_X) / 2, 0.06, BACK_Z + 0.015]} s={[RIGHT_X - LEFT_X, 0.12, 0.03]} c="#6e4a2e" ink={1} cast={false} />
      <M p={[(LEFT_X + RIGHT_X) / 2, 2.62, BACK_Z + 0.012]} s={[RIGHT_X - LEFT_X, 0.04, 0.024]} c="#8a5e3a" ink={1} cast={false} />
      {[LEFT_X, RIGHT_X].map((x, i) => (
        <M key={i} p={[x + (i === 0 ? 0.015 : -0.015), 0.06, (FRONT_Z + BACK_Z) / 2]} s={[0.03, 0.12, FRONT_Z - BACK_Z]} c="#6e4a2e" ink={false} cast={false} />
      ))}

      <Chalkboard />
      <WindowUnit frame={frame} />
      <Bookcase p={[-2.17, 0, BACK_Z + 0.17]} rotY={0} w={0.8} seed={1} />
      <Bookcase p={[LEFT_X + 0.17, 0, -0.9]} rotY={Math.PI / 2} w={1.0} seed={2} />

      {/* wall decor between the board and the window */}
      <WallFrame p={[0.55, 1.78, BACK_Z]} w={0.42} h={0.32} tex={diplomaTex()} frameC="#3a2a1c" />
      <WallFrame p={[0.55, 1.33, BACK_Z]} w={0.3} h={0.4} tex={brainPosterTex()} frameC="#2a2a2a" />
      <WallClock p={[0.55, 2.33, BACK_Z + 0.03]} />
      <mesh position={[2.47, 1.9, BACK_Z + 0.012]} scale={[0.3, 0.41, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", calendarBTex())} attach="material" />
      </mesh>
      <WallFrame p={[LEFT_X, 1.75, 0.55]} rotY={Math.PI / 2} w={0.55} h={0.72} tex={brainPosterTex()} frameC="#2a2a2a" />
      <FilingCabinet p={[2.45, 0, BACK_Z + 0.26]} />

      <Desk frame={frame} />
      <OfficeChair p={OFFICE_ANCHORS.deskSeat} />
      {/* wastebasket with crumpled drafts */}
      <group position={[0.75, 0, -1.65]}>
        <M g="cyl" p={[0, 0.16, 0]} s={[0.26, 0.32, 0.26]} c="#4a5a6a" ink={1.5} />
        {[
          [0.03, 0.31, 0.02],
          [-0.05, 0.33, -0.02],
          [0.01, 0.36, -0.04],
        ].map((q, i) => (
          <M key={i} g="ico" p={q as V3} s={0.08} c="#f4f1e8" ink={1.2} cast={false} />
        ))}
        <M g="ico" p={[0.2, 0.04, 0.12]} s={0.08} c="#f4f1e8" ink={1.2} cast={false} />
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ light
const Sun: React.FC = () => {
  const light = useMemo(() => {
    const l = new THREE.DirectionalLight("#ffc77e", 2.6);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    const c = l.shadow.camera;
    c.left = -4;
    c.right = 4;
    c.top = 4;
    c.bottom = -4;
    c.near = 0.5;
    c.far = 25;
    l.shadow.bias = -0.0005;
    l.shadow.normalBias = 0.02;
    return l;
  }, []);
  return (
    <>
      <primitive object={light} position={[4.6, 4.4, -7.6]} />
      <primitive object={light.target} position={[0.4, 0, 0.2]} />
    </>
  );
};

// ------------------------------------------------------------------ shell
const BackWall: React.FC<{ wall: THREE.Material }> = ({ wall }) => {
  const t = 0.2;
  const z = BACK_Z - t / 2;
  const x0 = WIN.x - WIN.w / 2;
  const x1 = WIN.x + WIN.w / 2;
  const lw = x0 - LEFT_X;
  const rw = RIGHT_X - x1;
  return (
    <group>
      <M g={boxUV(lw, WALL_H, t)} p={[LEFT_X + lw / 2, WALL_H / 2, z]} mat={wall} ink={false} />
      <M g={boxUV(rw, WALL_H, t)} p={[RIGHT_X - rw / 2, WALL_H / 2, z]} mat={wall} ink={false} />
      <M g={boxUV(WIN.w, WIN.sill, t)} p={[WIN.x, WIN.sill / 2, z]} mat={wall} ink={false} />
      <M g={boxUV(WIN.w, WALL_H - WIN.top, t)} p={[WIN.x, (WALL_H + WIN.top) / 2, z]} mat={wall} ink={false} />
    </group>
  );
};

const Chalkboard: React.FC = () => {
  const z = BACK_Z;
  const oak = "#a8723e";
  const { x, y, w, h } = BOARD;
  return (
    <group position={[x, y, z]}>
      <M p={[0, 0, 0.02]} s={[w + 0.12, h + 0.12, 0.04]} c={oak} ink={2.5} />
      <mesh position={[0, 0, 0.043]} scale={[w, h, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", chalkboardTex(), { key: "board" })} attach="material" />
      </mesh>
      {/* frame lips */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <M p={[0, s * (h / 2 + 0.03), 0.05]} s={[w + 0.12, 0.06, 0.03]} c={oak} ink={1.5} cast={false} />
          <M p={[s * (w / 2 + 0.03), 0, 0.05]} s={[0.06, h + 0.12, 0.03]} c={oak} ink={1.5} cast={false} />
        </group>
      ))}
      {/* chalk tray with chalk + felt eraser + dust */}
      <group position={[0, -h / 2 - 0.05, 0.09]}>
        <M p={[0, 0, 0]} s={[w + 0.1, 0.03, 0.1]} c={oak} ink={2} />
        <M p={[0, 0.025, 0.045]} s={[w + 0.1, 0.03, 0.012]} c={oak} ink={1} cast={false} />
        <M p={[-0.45, 0.04, -0.005]} s={[0.15, 0.05, 0.06]} c="#5a3a26" ink={1.5} cast={false} />
        <M p={[-0.45, 0.018, -0.005]} s={[0.15, 0.012, 0.06]} c="#e9e4d8" ink={false} cast={false} />
        {[
          [0.1, "#fbf8ef"],
          [0.19, "#f6e27a"],
          [0.26, "#fbf8ef"],
          [0.55, "#f6b0b0"],
        ].map(([px, col], i) => (
          <M key={i} g="cyl8" p={[px as number, 0.022, 0]} r={[0, 0.3 * i, Math.PI / 2]} s={[0.012, 0.07 - i * 0.008, 0.012]} c={col as string} ink={1} cast={false} />
        ))}
        <Pool p={[0, 0.0155, 0]} w={w} d={0.09} color="#ffffff" k={0.08} />
      </group>
      {/* pull-down map roll above */}
      <M g="cyl8" p={[0, h / 2 + 0.14, 0.08]} r={[0, 0, Math.PI / 2]} s={[0.06, w + 0.2, 0.06]} c="#d8cfb0" ink={1.5} cast={false} />
      <M g="sphere" p={[0, h / 2 + 0.08, 0.1]} s={[0.04, 0.02, 0.02]} c="#3a2a1a" ink={1} cast={false} />
    </group>
  );
};

const WindowUnit: React.FC<{ frame: number }> = ({ frame }) => {
  const trim = "#f3ead6";
  const cy = (WIN.sill + WIN.top) / 2;
  const wh = WIN.top - WIN.sill;
  const blindsBottom = WIN.top - wh * 0.32;
  const slats: InstItem[] = [];
  for (let y = WIN.top - 0.03; y > blindsBottom; y -= 0.032) slats.push({ p: [WIN.x, y, BACK_Z + 0.05], s: [WIN.w + 0.04, 0.006, 0.05], r: [0.5, 0, 0] });
  const leaves = useMemo(() => {
    const r = mulberry32(5555);
    return Array.from({ length: 9 }).map(() => ({
      x: (r() - 0.5) * WIN.w * 1.6,
      z: -0.6 - r() * 1.2,
      sp: 0.006 + r() * 0.006,
      ph: r(),
      sw: r() * 6,
      c: ["#e0662a", "#f2b33a", "#c94a22"][Math.floor(r() * 3)],
    }));
  }, []);
  return (
    <group>
      <mesh position={[WIN.x - 0.2, cy + 0.2, BACK_Z - 3.2]} scale={[5.0, 5.0, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={glow("#ffffff", 1.08, autumnOutsideTex(), { fog: false })} attach="material" />
      </mesh>
      {/* falling leaves outside */}
      {leaves.map((l, i) => {
        const yy = WIN.top + 0.4 - ((l.ph + frame * l.sp) % 1) * (wh + 1.0);
        return (
          <M
            key={i}
            g="sphere"
            p={[WIN.x + l.x + Math.sin(frame * 0.06 + l.sw) * 0.12, yy, BACK_Z + l.z]}
            r={[frame * 0.05 + l.sw, l.sw, frame * 0.07]}
            s={[0.05, 0.008, 0.035]}
            c={l.c}
            ink={1}
            cast={false}
          />
        );
      })}
      {/* reveal + casing */}
      <M p={[WIN.x - WIN.w / 2 - 0.02, cy, BACK_Z - 0.1]} s={[0.04, wh, 0.2]} c={trim} ink={false} />
      <M p={[WIN.x + WIN.w / 2 + 0.02, cy, BACK_Z - 0.1]} s={[0.04, wh, 0.2]} c={trim} ink={false} />
      <M p={[WIN.x, WIN.top + 0.06, BACK_Z + 0.03]} s={[WIN.w + 0.24, 0.12, 0.07]} c={trim} ink={2} />
      <M p={[WIN.x - WIN.w / 2 - 0.06, cy, BACK_Z + 0.03]} s={[0.12, wh + 0.12, 0.07]} c={trim} ink={2} />
      <M p={[WIN.x + WIN.w / 2 + 0.06, cy, BACK_Z + 0.03]} s={[0.12, wh + 0.12, 0.07]} c={trim} ink={2} />
      <M p={[WIN.x, cy, BACK_Z - 0.1]} s={[0.05, wh, 0.05]} c={trim} ink={1.5} />
      <M p={[WIN.x, WIN.sill + wh * 0.5, BACK_Z - 0.1]} s={[WIN.w, 0.04, 0.05]} c={trim} ink={1.5} />
      <M p={[WIN.x, WIN.sill - 0.03, BACK_Z + 0.07]} s={[WIN.w + 0.36, 0.05, 0.26]} c={trim} ink={2} />
      {/* glass sheen */}
      <mesh position={[WIN.x, cy, BACK_Z - 0.08]} scale={[WIN.w, wh, 1]} renderOrder={4}>
        <planeGeometry args={[1, 1]} />
        <primitive object={glow("#fff0d8", 0.06, glowSpriteTex(), { additive: true })} attach="material" />
      </mesh>
      {/* venetian blinds (top third) */}
      <M p={[WIN.x, WIN.top + 0.0, BACK_Z + 0.06]} s={[WIN.w + 0.08, 0.04, 0.07]} c="#e8e2d0" ink={1.5} cast={false} />
      <Inst items={slats} c="#efe8d6" ink={1} />
      <M p={[WIN.x, blindsBottom - 0.01, BACK_Z + 0.05]} s={[WIN.w + 0.06, 0.02, 0.06]} c="#e0d8c4" ink={1.2} />
      <M p={[WIN.x + WIN.w / 2 - 0.08, (blindsBottom + WIN.sill) / 2 + 0.25, BACK_Z + 0.08]} s={[0.004, 0.7, 0.004]} c="#d8d0bc" ink={false} cast={false} />
      {/* spider plant on the sill + a stack of journals */}
      <group position={[WIN.x - 0.36, WIN.sill, BACK_Z + 0.1]}>
        <M g="cyl8" p={[0, 0.06, 0]} s={[0.13, 0.12, 0.13]} c="#c0623c" ink={1.5} />
        <Bush p={[0, 0.14, 0]} s={0.2} c="#5f9a48" seed={77} />
      </group>
      {[0, 1, 2].map((i) => (
        <M key={i} p={[WIN.x + 0.3, WIN.sill + 0.015 + i * 0.03, BACK_Z + 0.1]} r={[0, i * 0.15 - 0.1, 0]} s={[0.22, 0.028, 0.16]} c={["#8f3b33", "#2f5470", "#c99a3f"][i]} ink={1.2} cast={false} />
      ))}
      {/* sun shaft through the window */}
      <mesh position={[WIN.x - 0.55, 1.05, BACK_Z + 0.9]} rotation={[-0.75, -0.55, 0]} scale={[1.0, 2.2, 1]} renderOrder={5}>
        <planeGeometry args={[1, 1]} />
        <primitive object={glow("#ffc880", 0.07, shaftTex(), { additive: true, side: THREE.DoubleSide })} attach="material" />
      </mesh>
    </group>
  );
};

const shaftTex = () => glowSpriteTex();

const Bookcase: React.FC<{ p: V3; rotY: number; w: number; seed: number }> = ({ p, rotY, w, seed }) => {
  const wood = "#7a4e2e";
  const H = 2.2;
  const D = 0.32;
  const shelves = [0.08, 0.5, 0.92, 1.34, 1.76, 2.18];
  const books = booksTex();
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <M p={[0, H / 2, -D / 2 + 0.01]} s={[w, H, 0.02]} c="#5a3820" ink={false} />
      <M p={[-w / 2 + 0.015, H / 2, 0]} s={[0.03, H, D]} c={wood} ink={2} />
      <M p={[w / 2 - 0.015, H / 2, 0]} s={[0.03, H, D]} c={wood} ink={2} />
      {shelves.map((y) => (
        <M key={y} p={[0, y, 0]} s={[w, 0.03, D]} c={wood} ink={1.5} />
      ))}
      {shelves.slice(0, 5).map((y, i) => {
        const r = mulberry32(seed * 50 + i);
        const gap = r() * 0.3;
        const bw = w - 0.06 - gap;
        const off = (r() - 0.5) * gap;
        return (
          <group key={i}>
            <mesh position={[off, y + 0.015 + 0.17, 0.03]} scale={[bw, 0.34, 1]}>
              <planeGeometry args={[1, 1]} />
              <primitive object={toon("#ffffff", rep(books, bw * 1.3, 1, r(), 0), { key: `bk${seed}${i}` })} attach="material" />
            </mesh>
            <M p={[off, y + 0.015 + 0.15, -0.06]} s={[bw, 0.3, 0.17]} c="#4a2e20" ink={false} cast={false} />
            {i === 1 ? (
              // a few books leaning
              <M p={[off + bw / 2 + gap / 2 - 0.05, y + 0.16, 0.0]} r={[0, 0, 0.35]} s={[0.04, 0.3, 0.22]} c="#2f5470" ink={1.5} cast={false} />
            ) : null}
            {i === 3 ? (
              // a brain model on a shelf
              <M g="sphere" p={[off + bw / 2 + 0.02, y + 0.09, 0.02]} s={[0.14, 0.11, 0.12]} c="#e9a19a" ink={1.5} cast={false} />
            ) : null}
          </group>
        );
      })}
    </group>
  );
};

const WallFrame: React.FC<{ p: V3; w: number; h: number; tex: THREE.Texture; frameC: string; rotY?: number }> = ({ p, w, h, tex, frameC, rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <M p={[0, 0, 0.015]} s={[w + 0.05, h + 0.05, 0.03]} c={frameC} ink={2} cast={false} />
    <mesh position={[0, 0, 0.032]} scale={[w, h, 1]}>
      <planeGeometry args={[1, 1]} />
      <primitive object={toon("#ffffff", tex)} attach="material" />
    </mesh>
  </group>
);

const WallClock: React.FC<{ p: V3 }> = ({ p }) => {
  // 4:20 pm, autumn afternoon
  const hA = ((4 + 20 / 60) / 12) * Math.PI * 2;
  const mA = (20 / 60) * Math.PI * 2;
  return (
    <group position={p}>
      <M g="cyl" r={[Math.PI / 2, 0, 0]} s={[0.3, 0.04, 0.3]} c="#1f1f22" ink={2} cast={false} />
      <mesh position={[0, 0, 0.021]} scale={[0.27, 0.27, 1]}>
        <circleGeometry args={[0.5, 32]} />
        <primitive object={toon("#ffffff", clockFaceTex("b_officeclock", "#1f1f22", "#fbf6e8"))} attach="material" />
      </mesh>
      <M p={[Math.sin(hA) * 0.035, Math.cos(hA) * 0.035, 0.026]} r={[0, 0, -hA]} s={[0.01, 0.075, 0.004]} c="#151515" ink={false} cast={false} />
      <M p={[Math.sin(mA) * 0.05, Math.cos(mA) * 0.05, 0.028]} r={[0, 0, -mA]} s={[0.007, 0.11, 0.004]} c="#151515" ink={false} cast={false} />
    </group>
  );
};

const FilingCabinet: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <M p={[0, 0.66, 0]} s={[0.46, 1.32, 0.5]} c="#cfc6ae" ink={2} />
    {[0, 1, 2, 3].map((i) => (
      <group key={i}>
        <M p={[0, 0.17 + i * 0.32, 0.252]} s={[0.4, 0.28, 0.01]} c="#ddd5be" ink={1} cast={false} />
        <M p={[0, 0.25 + i * 0.32, 0.262]} s={[0.12, 0.02, 0.02]} c="#8a8478" ink={false} cast={false} />
        <M p={[0, 0.215 + i * 0.32, 0.258]} s={[0.07, 0.035, 0.004]} c="#fbf8f0" ink={false} cast={false} />
      </group>
    ))}
    {/* top: plant + coffee maker */}
    <group position={[-0.1, 1.32, 0]}>
      <M g="cyl8" p={[0, 0.07, 0]} s={[0.15, 0.14, 0.15]} c="#e8e0cc" ink={1.5} />
      <Bush p={[0, 0.18, 0]} s={0.24} c="#4f8a46" seed={88} />
    </group>
    <group position={[0.12, 1.32, 0.02]}>
      <M p={[0, 0.14, -0.04]} s={[0.16, 0.28, 0.12]} c="#2a2a2c" ink={1.5} />
      <M p={[0, 0.02, 0.04]} s={[0.16, 0.04, 0.16]} c="#2a2a2c" ink={1.2} />
      <M g="cyl" p={[0, 0.09, 0.05]} s={[0.1, 0.1, 0.1]} mat={glow("#5a3420", 0.6, null, { opacity: 0.85 })} ink={1.2} cast={false} />
      <M g="sphere" p={[0.05, 0.25, 0.025]} s={0.012} mat={glow("#ff4a2a", 2)} ink={false} cast={false} />
    </group>
  </group>
);

// ------------------------------------------------------------------ desk
const Desk: React.FC<{ frame: number }> = ({ frame }) => {
  const wood = toon("#ffffff", laminateTex("b_deskwood", "#9a643a", 461));
  const { x, z, w, d, h } = DESK;
  const top = h;
  return (
    <group>
      <group position={[x, 0, z]}>
        <M g={boxUV(w, 0.04, d)} p={[0, h - 0.02, 0]} mat={wood} ink={2.5} />
        {/* pedestal with drawers (right), panel leg (left), modesty panel */}
        <M g={boxUV(0.4, h - 0.04, d - 0.04)} p={[w / 2 - 0.22, (h - 0.04) / 2, 0]} mat={wood} ink={2} />
        {[0, 1, 2].map((i) => (
          <group key={i}>
            <M p={[w / 2 - 0.22, 0.14 + i * 0.22, d / 2 - 0.015]} s={[0.36, 0.19, 0.01]} c="#8a5532" ink={1} cast={false} />
            <M p={[w / 2 - 0.22, 0.2 + i * 0.22, d / 2 - 0.005]} s={[0.1, 0.015, 0.015]} c="#c9a24a" ink={false} cast={false} />
          </group>
        ))}
        <M g={boxUV(0.04, h - 0.04, d - 0.04)} p={[-w / 2 + 0.03, (h - 0.04) / 2, 0]} mat={wood} ink={2} />
        <M g={boxUV(w - 0.1, 0.45, 0.02)} p={[0, h - 0.27, -d / 2 + 0.1]} mat={wood} ink={1.5} />
      </group>

      {/* beige 90s computer: desktop case + CRT monitor + keyboard + mouse */}
      <group position={[x - 0.33, top, z - 0.1]} rotation={[0, 0.32, 0]}>
        <M p={[0, 0.06, 0]} s={[0.42, 0.12, 0.38]} c="#ded6c0" ink={2} />
        <M p={[0.1, 0.075, 0.191]} s={[0.12, 0.012, 0.004]} c="#3a3a3a" ink={false} cast={false} />
        <M p={[0.1, 0.045, 0.191]} s={[0.12, 0.012, 0.004]} c="#3a3a3a" ink={false} cast={false} />
        <M g="sphere" p={[-0.15, 0.06, 0.19]} s={0.012} mat={glow("#5aff7a", 1.8)} ink={false} cast={false} />
        <M p={[-0.08, 0.06, 0.191]} s={[0.05, 0.03, 0.004]} c="#cfc6ae" ink={false} cast={false} />
        <group position={[0, 0.12, -0.01]}>
          <M p={[0, 0.02, 0]} s={[0.22, 0.04, 0.2]} c="#d2caB4" ink={1.5} />
          <M p={[0, 0.2, 0.02]} s={[0.4, 0.34, 0.12]} c="#e2dbc6" ink={2.2} />
          <M p={[0, 0.2, -0.1]} s={[0.32, 0.27, 0.2]} c="#d6ceb8" ink={2} />
          <M p={[0, 0.21, 0.082]} s={[0.33, 0.255, 0.004]} c="#2a2a2c" ink={false} cast={false} />
          <mesh position={[0, 0.212, 0.085]} scale={[0.3, 0.225, 1]}>
            <planeGeometry args={[1, 1]} />
            <primitive object={glow("#ffffff", 1.25, wpScreenTex())} attach="material" />
          </mesh>
          <GlowSprite p={[0, 0.21, 0.14]} size={0.42} color="#6a7aff" opacity={0.18} />
        </group>
      </group>
      <group position={[x - 0.2, top, z + 0.16]} rotation={[0, 0.28, 0]}>
        <M p={[0, 0.015, 0]} s={[0.42, 0.03, 0.15]} c="#e2dbc6" ink={1.8} />
        <M p={[0, 0.032, 0.005]} s={[0.38, 0.006, 0.12]} c="#c9c1aa" ink={false} cast={false} />
        <M g="sphere" p={[0.3, 0.015, 0.03]} s={[0.05, 0.03, 0.08]} c="#e2dbc6" ink={1.5} cast={false} />
      </group>

      {/* paper piles + journals (right) */}
      {[
        [0.28, -0.12, 9, 0.1],
        [0.48, -0.05, 14, -0.15],
        [0.4, 0.17, 5, 0.3],
      ].map(([dx, dz, n, rot], k) => (
        <group key={k} position={[x + (dx as number), top, z + (dz as number)]} rotation={[0, rot as number, 0]}>
          {Array.from({ length: n as number }).map((_, i) => {
            const r = mulberry32(700 + k * 31 + i);
            return (
              <M
                key={i}
                p={[(r() - 0.5) * 0.02, 0.006 + i * 0.012, (r() - 0.5) * 0.02]}
                r={[0, (r() - 0.5) * 0.18, 0]}
                s={[0.22, 0.012, 0.29]}
                c={i % 4 === 3 ? "#e9c77e" : "#f6f3ea"}
                ink={1}
                cast={i === (n as number) - 1}
              />
            );
          })}
        </group>
      ))}
      {/* newspaper with the lemon story */}
      <group position={[x - 0.02, top + 0.003, z + 0.2]} rotation={[0, -0.25, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[0.24, 0.3, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", newspaperTex())} attach="material" />
        </mesh>
      </group>
      {/* mug + steam */}
      <group position={[x + 0.12, top, z + 0.22]} rotation={[0, -0.6, 0]}>
        <M g="cyl" p={[0, 0.05, 0]} s={[0.08, 0.1, 0.08]} mat={toon("#ffffff", mugTex(), { key: "mug" })} ink={1.5} />
        <M g="torus" p={[0.045, 0.05, 0]} r={[0, 0, 0]} s={[0.05, 0.05, 0.12]} c="#f6f1e6" ink={1} cast={false} />
        <M g="cyl" p={[0, 0.093, 0]} s={[0.068, 0.004, 0.068]} c="#3a2214" ink={false} cast={false} />
        <Steam frame={frame} />
      </group>
      {/* banker's lamp */}
      <group position={[x + 0.42, top, z - 0.2]} rotation={[0, -0.3, 0]}>
        <M g="cyl" p={[0, 0.012, 0]} s={[0.14, 0.024, 0.1]} c="#b8923e" ink={1.5} />
        <M g="cyl8" p={[0, 0.17, 0]} s={[0.014, 0.3, 0.014]} c="#c9a24a" ink={1} />
        <group position={[0, 0.33, 0.04]}>
          <mesh rotation={[0, 0, Math.PI / 2]} scale={[0.09, 0.3, 0.09]}>
            <cylinderGeometry args={[0.5, 0.5, 1, 16, 1, false, 0, Math.PI]} />
            <primitive object={glow("#2f8a52", 0.9, null, { side: THREE.DoubleSide })} attach="material" />
          </mesh>
          <GlowSprite p={[0, -0.05, 0]} size={0.35} color="#ffc070" opacity={0.45} />
        </group>
        <Pool p={[0, 0.003, 0.08]} w={0.55} d={0.4} color="#ffb860" k={0.12} />
      </group>
      {/* pencil cup + rolodex */}
      <group position={[x + 0.04, top, z - 0.22]}>
        <M g="cyl8" p={[0, 0.055, 0]} s={[0.06, 0.11, 0.06]} c="#2f5470" ink={1.2} />
        {[0, 1, 2].map((i) => (
          <M key={i} g="cyl8" p={[(i - 1) * 0.012, 0.13, (i % 2) * 0.01]} r={[0.1 * (i - 1), 0, 0.12 * (i - 1)]} s={[0.006, 0.15, 0.006]} c={["#f2c230", "#c03a30", "#2a2a2a"][i]} ink={false} cast={false} />
        ))}
      </group>
      <group position={[x - 0.1, top, z - 0.24]} rotation={[0, 0.2, 0]}>
        <M p={[0, 0.02, 0]} s={[0.12, 0.04, 0.1]} c="#2a2a2c" ink={1.2} />
        <M g="cyl" p={[0, 0.08, 0]} r={[0, 0, Math.PI / 2]} s={[0.1, 0.1, 0.1]} c="#f4f1e6" ink={1.2} cast={false} />
      </group>
    </group>
  );
};

const Steam: React.FC<{ frame: number }> = ({ frame }) => (
  <group>
    {[0, 1, 2, 3].map((i) => {
      const t = ((frame * 0.012 + i * 0.25) % 1 + 1) % 1;
      return (
        <GlowSprite
          key={i}
          p={[Math.sin(frame * 0.05 + i * 2) * 0.015 * (1 + t * 2), 0.11 + t * 0.2, 0]}
          size={0.05 + t * 0.07}
          color="#ffffff"
          opacity={0.18 * Math.sin(Math.PI * t)}
        />
      );
    })}
  </group>
);

/** Swivel office chair, faces +Z. Seat 0.5. */
const OfficeChair: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={[p[0], 0, p[2]]}>
    {Array.from({ length: 5 }).map((_, i) => {
      const a = (i / 5) * Math.PI * 2;
      return (
        <group key={i}>
          <M p={[Math.cos(a) * 0.15, 0.06, Math.sin(a) * 0.15]} r={[0, -a, 0]} s={[0.3, 0.03, 0.04]} c="#2a2a2c" ink={1.2} />
          <M g="sphere" p={[Math.cos(a) * 0.29, 0.03, Math.sin(a) * 0.29]} s={0.05} c="#1a1a1a" ink={1} cast={false} />
        </group>
      );
    })}
    <M g="cyl8" p={[0, 0.27, 0]} s={[0.05, 0.4, 0.05]} c="#4a4a4e" ink={1.2} />
    <M p={[0, 0.49, 0]} s={[0.48, 0.08, 0.46]} c="#7a2e2a" ink={2} />
    <M p={[0, 0.85, -0.22]} r={[-0.08, 0, 0]} s={[0.44, 0.56, 0.08]} c="#7a2e2a" ink={2} />
    <M p={[0, 0.6, -0.2]} s={[0.06, 0.2, 0.04]} c="#2a2a2c" ink={1} cast={false} />
  </group>
);
