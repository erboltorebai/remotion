// Leo's tiny rented studio at night (bed under a big rainy city window, desk + lamp + laptop),
// and the "foster" memory bedroom (bare walls, metal bed, one small table, one child chair).
// Same coordinate frame for both: floor y=0, back wall z=-2.2, side walls x=+-2.4, open toward +Z.
import React, { useMemo } from "react";
import * as THREE from "three";
import { EnableShadows, M, V3, toon, glow, boxUV, planeUV, mulberry32 } from "./toon";
import { GlowSprite, Pool, Rain } from "./props";
import { rep, canvasTex, plankTex, booksTex } from "./paint";
import {
  cityTex,
  leoWallTex,
  posterTex,
  laptopTex,
  plaidTex,
  fosterOutsideTex,
  rainGlassTex,
} from "./paintHome";
import { LEO } from "./anchors";

export type LeoRoomProps = {
  variant: "night" | "foster";
  frame: number;
};

const WALL_H = 2.6;
const BACK_Z = -2.2;
const SIDE_X = 2.4;
const FLOOR_Z1 = 3.6;

type Win = { x: number; w: number; sill: number; top: number };
const BIG: Win = { x: -0.75, w: 2.3, sill: 0.75, top: 2.35 };
const SMALL: Win = { x: -0.6, w: 0.8, sill: 1.05, top: 1.9 };

export const LeoRoom: React.FC<LeoRoomProps> = ({ variant, frame }) =>
  variant === "night" ? <Studio frame={frame} /> : <FosterRoom />;

// ================================================================== shared shell
const Shell: React.FC<{ win: Win; wall: THREE.Material; floor: THREE.Material; ceiling: string; trim: string }> = ({
  win,
  wall,
  floor,
  ceiling,
  trim,
}) => {
  const t = 0.22;
  const z = BACK_Z - t / 2;
  const lw = SIDE_X + (win.x - win.w / 2);
  const rw = SIDE_X - (win.x + win.w / 2);
  return (
    <group>
      <mesh
        geometry={planeUV(SIDE_X * 2, FLOOR_Z1 - BACK_Z)}
        material={floor}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, (FLOOR_Z1 + BACK_Z) / 2]}
        receiveShadow
      />
      <M g={boxUV(lw, WALL_H, t)} p={[-SIDE_X + lw / 2, WALL_H / 2, z]} mat={wall} ink={false} />
      <M g={boxUV(rw, WALL_H, t)} p={[SIDE_X - rw / 2, WALL_H / 2, z]} mat={wall} ink={false} />
      <M g={boxUV(win.w, win.sill, t)} p={[win.x, win.sill / 2, z]} mat={wall} ink={false} />
      <M g={boxUV(win.w, WALL_H - win.top, t)} p={[win.x, (WALL_H + win.top) / 2, z]} mat={wall} ink={false} />
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          geometry={planeUV(FLOOR_Z1 - BACK_Z, WALL_H)}
          material={wall}
          position={[s * SIDE_X, WALL_H / 2, (FLOOR_Z1 + BACK_Z) / 2]}
          rotation={[0, -s * Math.PI / 2, 0]}
          receiveShadow
        />
      ))}
      <mesh
        geometry={planeUV(SIDE_X * 2, FLOOR_Z1 - BACK_Z)}
        position={[0, WALL_H, (FLOOR_Z1 + BACK_Z) / 2]}
        rotation={[Math.PI / 2, 0, 0]}
        material={toon(ceiling)}
      />
      {/* skirting */}
      <M p={[0, 0.05, BACK_Z + 0.015]} s={[SIDE_X * 2, 0.1, 0.03]} c={trim} ink={false} />
      {[-1, 1].map((s) => (
        <M key={s} p={[s * (SIDE_X - 0.015), 0.05, (FLOOR_Z1 + BACK_Z) / 2]} s={[0.03, 0.1, FLOOR_Z1 - BACK_Z]} c={trim} ink={false} />
      ))}
    </group>
  );
};

const shaftTex = () =>
  canvasTex(
    "shaftfadeLeo",
    64,
    128,
    (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, "rgba(255,255,255,0)");
      gr.addColorStop(1, "rgba(255,255,255,1)");
      c.fillStyle = gr;
      c.fillRect(0, 0, w, h);
      const gx = c.createLinearGradient(0, 0, w, 0);
      gx.addColorStop(0, "rgba(0,0,0,1)");
      gx.addColorStop(0.2, "rgba(0,0,0,0)");
      gx.addColorStop(0.8, "rgba(0,0,0,0)");
      gx.addColorStop(1, "rgba(0,0,0,1)");
      c.globalCompositeOperation = "destination-out";
      c.fillStyle = gx;
      c.fillRect(0, 0, w, h);
    },
    false,
  );

const Shaft: React.FC<{ win: Win; color: string; k: number; reach: number; dx: number }> = ({ win, color, k, reach, dx }) => {
  const g = useMemo(() => {
    const a0: V3 = [win.x - win.w / 2, win.top, BACK_Z];
    const a1: V3 = [win.x + win.w / 2, win.top, BACK_Z];
    const b0: V3 = [win.x - win.w / 2 + dx, 0.02, BACK_Z + reach];
    const b1: V3 = [win.x + win.w / 2 + dx, 0.02, BACK_Z + reach];
    const pos = [...a0, ...a1, ...b1, ...a0, ...b1, ...b0];
    const uv = [0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0];
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geom.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return geom;
  }, [win, reach, dx]);
  return (
    <mesh geometry={g} renderOrder={6}>
      <primitive object={glow(color, k, shaftTex(), { additive: true, side: THREE.DoubleSide })} attach="material" />
    </mesh>
  );
};

const WindowLight: React.FC<{ color: string; k: number; from: V3; target: V3 }> = ({ color, k, from, target }) => {
  const light = useMemo(() => {
    const l = new THREE.DirectionalLight(color, k);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    const c = l.shadow.camera;
    c.left = -4.5;
    c.right = 4.5;
    c.top = 4.5;
    c.bottom = -4.5;
    c.near = 0.5;
    c.far = 30;
    l.shadow.bias = -0.0005;
    l.shadow.normalBias = 0.02;
    return l;
  }, [color, k]);
  return (
    <>
      <primitive object={light} position={from} />
      <primitive object={light.target} position={target} />
    </>
  );
};

// ================================================================== night studio
const Studio: React.FC<{ frame: number }> = ({ frame }) => {
  const wall = toon("#8d97ab", rep(leoWallTex("leoWall", "#ffffff", 231), 1, 1));
  const floor = toon("#ffffff", rep(plankTex("#6e4c38", "plankLeo"), 1, 1));
  const W = BIG;
  const cy = (W.sill + W.top) / 2;
  const wh = W.top - W.sill;
  const bokeh = useMemo(() => {
    const r = mulberry32(241);
    const cols = ["#ffb45a", "#ff6aa8", "#5ad0ff", "#ffd88a", "#ff7a5a", "#b48aff"];
    return Array.from({ length: 34 }).map((_, i) => ({
      p: [W.x + (r() - 0.5) * 3.6, 0.6 + r() * 2.2, BACK_Z - 1.2 - r() * 2.4] as V3,
      s: 0.12 + r() * 0.3,
      c: cols[i % cols.length],
      o: 0.25 + r() * 0.35,
    }));
  }, [W.x]);
  const metal = "#2c3040";
  return (
    <group>
      <EnableShadows />
      <color attach="background" args={["#070a16"]} />
      <fog attach="fog" args={["#0b0f22", 6, 22]} />
      <hemisphereLight args={["#4a5c9c", "#16122a", 0.55]} />
      <ambientLight color="#2c3866" intensity={0.18} />
      <WindowLight color="#7f9cff" k={0.9} from={[-1.6, 4.4, -9]} target={[-0.4, 0, 0.6]} />
      <pointLight position={[-0.4, 1.4, -1.7]} color="#6f86e8" intensity={2.2} distance={4} decay={1.3} />
      <pointLight position={[0.3, 1.0, -1.9]} color="#ff5aa8" intensity={0.9} distance={2.6} decay={1.4} />
      {/* desk lamp + laptop */}
      <pointLight position={[1.15, 1.18, -1.75]} color="#ffb060" intensity={3.6} distance={3.4} decay={1.5} />
      <pointLight position={[1.55, 0.98, -1.55]} color="#9cc0ff" intensity={0.9} distance={1.6} decay={1.5} />

      <Shell win={W} wall={wall} floor={floor} ceiling="#6a7288" trim="#c9ccd4" />

      {/* ---------- window + city ---------- */}
      <mesh position={[W.x, cy + 0.3, BACK_Z - 4]} scale={[8.2, 6.2, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={glow("#ffffff", 1.45, cityTex(), { fog: false })} attach="material" />
      </mesh>
      {bokeh.map((b, i) => (
        <GlowSprite key={i} p={b.p} size={b.s} color={b.c} opacity={b.o} />
      ))}
      <Rain frame={frame} center={[W.x, cy, BACK_Z - 1.2]} size={[3.4, 2.8, 1.8]} count={460} seed={51} opacity={0.4} thick={0.005} len={0.3} speed={0.3} />
      <mesh position={[W.x, cy, BACK_Z - 0.1]} scale={[W.w, wh, 1]} renderOrder={4}>
        <planeGeometry args={[1, 1]} />
        <primitive object={glow("#b8c4ff", 0.34, rep(rainGlassTex(), 3.2, 2.2), { additive: true })} attach="material" />
      </mesh>
      {/* black metal frame: 3 lites + transom */}
      <M p={[W.x, W.top + 0.03, BACK_Z - 0.08]} s={[W.w + 0.08, 0.06, 0.08]} c={metal} ink={1.5} />
      <M p={[W.x, W.sill - 0.03, BACK_Z - 0.08]} s={[W.w + 0.08, 0.06, 0.08]} c={metal} ink={1.5} />
      <M p={[W.x - W.w / 2 - 0.03, cy, BACK_Z - 0.08]} s={[0.06, wh + 0.1, 0.08]} c={metal} ink={1.5} />
      <M p={[W.x + W.w / 2 + 0.03, cy, BACK_Z - 0.08]} s={[0.06, wh + 0.1, 0.08]} c={metal} ink={1.5} />
      {[-1, 1].map((s) => (
        <M key={s} p={[W.x + (s * W.w) / 6, cy, BACK_Z - 0.1]} s={[0.04, wh, 0.05]} c={metal} ink={1} />
      ))}
      <M p={[W.x, W.sill + wh * 0.78, BACK_Z - 0.1]} s={[W.w, 0.04, 0.05]} c={metal} ink={1} />
      {/* deep sill + cactus + mug */}
      <M p={[W.x, W.sill - 0.02, BACK_Z + 0.05]} s={[W.w + 0.2, 0.05, 0.22]} c="#c9ccd4" ink={2} />
      <group position={[W.x + 0.85, W.sill, BACK_Z + 0.06]}>
        <M g="cyl8" p={[0, 0.05, 0]} s={[0.1, 0.1, 0.1]} c="#c0623c" ink={1.5} />
        <M g="sphere" p={[0, 0.15, 0]} s={[0.07, 0.14, 0.07]} c="#5a9a5a" ink={1.5} />
        <M g="sphere" p={[0.04, 0.17, 0]} s={[0.035, 0.07, 0.035]} c="#5a9a5a" ink={1} />
      </group>
      <group position={[W.x + 0.6, W.sill, BACK_Z + 0.08]}>
        <M g="cyl" p={[0, 0.05, 0]} s={[0.08, 0.1, 0.08]} c="#e9e2d0" ink={1.5} />
        <M g="torus" p={[0.045, 0.05, 0]} s={[0.045, 0.045, 0.045]} c="#e9e2d0" ink={false} />
      </group>
      {/* roller blind, rolled up */}
      <M g="cyl" p={[W.x, W.top + 0.12, BACK_Z + 0.06]} r={[0, 0, Math.PI / 2]} s={[0.09, W.w + 0.1, 0.09]} c="#d9d4c4" ink={1.5} />
      <Shaft win={W} color="#6f88e8" k={0.1} reach={3.0} dx={0.4} />
      <Pool p={[-0.5, 0.012, -0.6]} w={2.6} d={1.6} color="#5f78d8" k={0.12} />

      {/* ---------- bed (head against the left wall, under the window) ---------- */}
      <Bed frame={frame} />

      {/* ---------- desk corner ---------- */}
      <Desk />
      <DeskChair />
      <MiniFridge />
      {/* posters + cork board */}
      {[
        [0.95, 1.72, 0, 0.42, 0.59, -0.04],
        [1.72, 1.6, 2, 0.34, 0.48, 0.05],
      ].map(([x, y, idx, w, h, rot], i) => (
        <group key={i} position={[x, y, BACK_Z + 0.01]} rotation={[0, 0, rot]}>
          <mesh scale={[w, h, 1]}>
            <planeGeometry args={[1, 1]} />
            <primitive object={toon("#ffffff", posterTex(idx))} attach="material" />
          </mesh>
          <M g="sphere" p={[0, h / 2 - 0.03, 0.005]} s={[0.02, 0.02, 0.008]} c="#e8404a" ink={false} cast={false} />
        </group>
      ))}
      <group position={[SIDE_X - 0.01, 1.62, -0.4]} rotation={[0, -Math.PI / 2, 0.03]}>
        <mesh scale={[0.5, 0.7, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", posterTex(1))} attach="material" />
        </mesh>
      </group>
      <group position={[-SIDE_X + 0.02, 1.55, -0.55]} rotation={[0, Math.PI / 2, 0]}>
        <M s={[0.6, 0.42, 0.025]} c="#c49a6a" ink={1.5} />
        {[
          [-0.16, 0.08, "#fff6a0"],
          [0.05, 0.1, "#a0e0ff"],
          [0.18, -0.06, "#ffffff"],
          [-0.08, -0.1, "#ffb0c0"],
        ].map(([x, y, c], i) => (
          <M key={i} p={[x as number, y as number, 0.016]} r={[0, 0, (i - 1.5) * 0.12]} s={[0.12, 0.1, 0.004]} c={c as string} ink={false} cast={false} />
        ))}
      </group>
      {/* floor clutter: rug, sneakers, backpack, laundry */}
      <mesh position={[0.1, 0.006, -0.2]} rotation={[-Math.PI / 2, 0, 0.05]} scale={[1.6, 1.0, 1]} receiveShadow>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", rep(plaidTex("#4a5a7a", "#7a8aa8", "#c9a24a", "plaidRug"), 2, 1.3))} attach="material" />
      </mesh>
      {[0, 1].map((i) => (
        <group key={i} position={[-0.2 + i * 0.16, 0, -0.75 + i * 0.05]} rotation={[0, 0.4 + i * 0.3, 0]}>
          <M g="sphere" p={[0, 0.045, 0]} s={[0.12, 0.09, 0.28]} c="#e9e6e0" ink={1.5} />
          <M p={[0, 0.012, 0]} s={[0.11, 0.024, 0.29]} c="#c9463b" ink={1} />
        </group>
      ))}
      <group position={[0.55, 0, -1.6]} rotation={[0, -0.4, 0.05]}>
        <M g="sphere" p={[0, 0.22, 0]} s={[0.36, 0.44, 0.22]} c="#3a4a6a" ink={2} />
        <M g="sphere" p={[0, 0.16, 0.1]} s={[0.24, 0.2, 0.08]} c="#2e3b56" ink={1.5} />
      </group>
    </group>
  );
};

const Bed: React.FC<{ frame: number }> = () => {
  const x0 = -SIDE_X + 0.05;
  const L = 2.0;
  const Wd = 0.95;
  const cx = x0 + L / 2;
  const cz = BACK_Z + 0.03 + Wd / 2;
  const top = 0.5;
  const blanket = toon("#ffffff", rep(plaidTex("#d9a441", "#3a4a78", "#f6efe0", "plaidBlanket"), 2.5, 2.5));
  return (
    <group>
      {/* low wooden frame + mattress */}
      <M p={[cx, 0.16, cz]} s={[L, 0.2, Wd]} c="#8a6448" />
      {[
        [x0 + 0.06, cz - Wd / 2 + 0.06],
        [x0 + L - 0.06, cz - Wd / 2 + 0.06],
        [x0 + 0.06, cz + Wd / 2 - 0.06],
        [x0 + L - 0.06, cz + Wd / 2 - 0.06],
      ].map(([x, z], i) => (
        <M key={i} p={[x, 0.04, z]} s={[0.07, 0.08, 0.07]} c="#6a4a34" ink={1.5} />
      ))}
      <M p={[cx, 0.37, cz]} s={[L - 0.04, 0.22, Wd - 0.04]} c="#e8e6ee" ink={2} />
      {/* headboard on the left wall */}
      <M p={[x0 + 0.02, 0.62, cz]} s={[0.05, 0.75, Wd + 0.04]} c="#8a6448" ink={2} />
      {/* pillow */}
      <M g="sphere" p={[x0 + 0.26, top + 0.08, cz - 0.08]} r={[0.2, 0, 0.15]} s={[0.32, 0.17, 0.58]} c="#dfe4f2" ink={2} />
      {/* rumpled blanket: covers the back half, bunched toward the foot */}
      <M g={boxUV(1.25, 0.06, Wd - 0.02)} p={[x0 + 1.25, top + 0.02, cz - 0.02]} r={[0.03, 0, 0.02]} mat={blanket} ink={2} />
      <M g="sphere" p={[x0 + 1.5, top + 0.1, cz - 0.15]} r={[0.2, 0.3, 0.1]} s={[0.6, 0.2, 0.55]} mat={blanket} ink={2} />
      <M g="sphere" p={[x0 + 1.05, top + 0.07, cz - 0.25]} r={[0, -0.4, 0.1]} s={[0.5, 0.14, 0.4]} mat={blanket} ink={2} />
      <M g={boxUV(0.9, 0.04, 0.32)} p={[x0 + 1.3, top - 0.08, cz + Wd / 2 - 0.02]} r={[Math.PI / 2 - 0.15, 0, 0]} mat={blanket} ink={1.5} />
      {/* phone charger cable + a book on the bed */}
      <M p={[x0 + 0.62, top + 0.015, cz + 0.15]} r={[0, 0.5, 0]} s={[0.16, 0.03, 0.22]} c="#c9463b" ink={1.5} cast={false} />
    </group>
  );
};

const Desk: React.FC = () => {
  const [dx, dy, dz] = LEO.desk;
  const wood = "#b08458";
  const lap = laptopTex();
  return (
    <group>
      <M g={boxUV(1.1, 0.04, 0.6)} p={[dx, dy - 0.02, dz]} c={wood} ink={2} />
      {[
        [-0.5, -0.24],
        [0.5, -0.24],
        [-0.5, 0.24],
        [0.5, 0.24],
      ].map(([x, z], i) => (
        <M key={i} p={[dx + x, (dy - 0.04) / 2, dz + z]} s={[0.04, dy - 0.04, 0.04]} c="#2c3040" ink={1.5} />
      ))}
      {/* laptop */}
      <group position={[dx + 0.12, dy, dz + 0.04]} rotation={[0, -0.2, 0]}>
        <M p={[0, 0.008, 0.05]} s={[0.34, 0.016, 0.24]} c="#9aa0ac" ink={1.5} />
        <group position={[0, 0.016, -0.07]} rotation={[-0.32, 0, 0]}>
          <M p={[0, 0.11, 0]} s={[0.34, 0.22, 0.012]} c="#9aa0ac" ink={1.5} />
          <mesh position={[0, 0.11, 0.0065]} scale={[0.31, 0.19, 1]}>
            <planeGeometry args={[1, 1]} />
            <primitive object={glow("#ffffff", 1.35, lap)} attach="material" />
          </mesh>
        </group>
        <GlowSprite p={[0, 0.14, 0.02]} size={0.5} color="#8ab4ff" opacity={0.3} />
      </group>
      <Pool p={[dx + 0.12, dy + 0.002, dz + 0.12]} w={0.6} d={0.5} color="#8ab4ff" k={0.22} />
      {/* anglepoise lamp */}
      <group position={[dx - 0.38, dy, dz - 0.12]}>
        <M g="cyl" p={[0, 0.012, 0]} s={[0.14, 0.024, 0.14]} c="#d8463a" ink={1.5} />
        <M p={[0.04, 0.17, 0]} r={[0, 0, -0.25]} s={[0.022, 0.32, 0.022]} c="#d8463a" ink={1.5} />
        <M p={[0.14, 0.38, 0]} r={[0, 0, 1.0]} s={[0.022, 0.26, 0.022]} c="#d8463a" ink={1.5} />
        <group position={[0.25, 0.44, 0]} rotation={[0, 0, -2.3]}>
          <M g="cone" p={[0, 0.03, 0]} s={[0.15, 0.12, 0.15]} c="#d8463a" ink={2} />
          <M g="sphere" p={[0, -0.02, 0]} s={0.06} mat={glow("#fff0c8", 3.0)} ink={false} cast={false} />
        </group>
        <GlowSprite p={[0.27, 0.4, 0]} size={0.7} color="#ffb768" opacity={0.6} />
      </group>
      <Pool p={[dx - 0.1, dy + 0.003, dz]} w={0.9} d={0.7} color="#ffae5a" k={0.35} />
      {/* mug, books, headphones */}
      <group position={[dx + 0.42, dy, dz - 0.12]}>
        <M g="cyl" p={[0, 0.05, 0]} s={[0.08, 0.1, 0.08]} c="#4a8a7a" ink={1.5} />
        <M g="torus" p={[0.045, 0.05, 0]} s={[0.045, 0.045, 0.045]} c="#4a8a7a" ink={false} />
      </group>
      <group position={[dx - 0.1, dy, dz - 0.2]}>
        {[0, 1, 2].map((i) => (
          <M key={i} p={[0, 0.02 + i * 0.04, 0]} r={[0, i * 0.15, 0]} s={[0.24, 0.038, 0.17]} c={["#5a7aa8", "#c9463b", "#e8c06a"][i]} ink={1.5} />
        ))}
      </group>
      <M g="torus" p={[dx + 0.38, dy + 0.02, dz + 0.16]} r={[Math.PI / 2, 0, 0.3]} s={[0.16, 0.16, 0.3]} c="#2a2c34" ink={1} />
      {/* shelf above the desk with books */}
      <M p={[dx, 2.05, BACK_Z + 0.12]} s={[1.0, 0.03, 0.22]} c={wood} ink={1.5} />
      <mesh position={[dx - 0.15, 2.15, BACK_Z + 0.2]} scale={[0.6, 0.17, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", rep(booksTex(), 0.5, 1))} attach="material" />
      </mesh>
      <M p={[dx - 0.15, 2.15, BACK_Z + 0.13]} s={[0.6, 0.17, 0.14]} c="#3a3040" ink={1.5} />
    </group>
  );
};

const DeskChair: React.FC = () => {
  const [dx, , dz] = LEO.desk;
  const c = "#3a3e4c";
  return (
    <group position={[dx - 0.05, 0, dz + 0.62]} rotation={[0, Math.PI / 2 + 0.35, 0]}>
      <M g="cyl8" p={[0, 0.22, 0]} s={[0.05, 0.4, 0.05]} c="#8a8e98" ink={1.5} />
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return <M key={i} p={[Math.cos(a) * 0.15, 0.03, Math.sin(a) * 0.15]} r={[0, -a, 0]} s={[0.3, 0.03, 0.04]} c="#5a5e68" ink={1} />;
      })}
      <M p={[0, 0.46, 0]} s={[0.46, 0.07, 0.46]} c={c} ink={2} />
      <M p={[-0.22, 0.78, 0]} r={[0, 0, 0.08]} s={[0.06, 0.55, 0.44]} c={c} ink={2} />
      {/* olive hoodie + jeans tossed over the back */}
      <M g="sphere" p={[-0.2, 0.9, 0.02]} r={[0.2, 0, 0.2]} s={[0.2, 0.28, 0.5]} c="#6b7a3e" ink={2} />
      <M p={[-0.12, 0.64, 0.18]} r={[0.4, 0, 0.3]} s={[0.1, 0.36, 0.12]} c="#6b7a3e" ink={1.5} />
      <M p={[0.05, 0.5, -0.05]} r={[0, 0.4, 0]} s={[0.36, 0.05, 0.22]} c="#4a6a9a" ink={1.5} />
    </group>
  );
};

const MiniFridge: React.FC = () => (
  <group position={[2.13, 0, BACK_Z + 0.3]}>
    <M p={[0, 0.42, 0]} s={[0.46, 0.84, 0.5]} c="#e9ebef" />
    <M p={[-0.18, 0.62, 0.26]} s={[0.025, 0.22, 0.03]} c="#9aa0ac" ink={1} />
    {[
      [0.05, 0.6, "#e8404a"],
      [0.1, 0.4, "#4ac0e8"],
      [-0.05, 0.3, "#f2c04f"],
    ].map(([x, y, c], i) => (
      <M key={i} g="cyl" p={[x as number, y as number, 0.256]} r={[Math.PI / 2, 0, 0]} s={[0.07, 0.006, 0.07]} c={c as string} ink={false} cast={false} />
    ))}
    {/* microwave on top */}
    <M p={[0, 0.98, -0.02]} s={[0.44, 0.27, 0.36]} c="#2c3040" ink={2} />
    <M p={[-0.05, 0.98, 0.162]} s={[0.26, 0.17, 0.005]} c="#151820" ink={false} />
    <M p={[0.15, 0.98, 0.162]} s={[0.05, 0.03, 0.005]} mat={glow("#5aff9a", 1.2)} ink={false} cast={false} />
  </group>
);

// ================================================================== foster memory
const FosterRoom: React.FC = () => {
  const wall = toon("#c4c9c0", rep(leoWallTex("fosterWall", "#ffffff", 251), 1, 1));
  const floor = toon("#ffffff", rep(fosterFloorTex(), 1 / 0.5, 1 / 0.5));
  const W = SMALL;
  const cy = (W.sill + W.top) / 2;
  const wh = W.top - W.sill;
  const [tx, ty, tz] = LEO.fosterTable;
  const [kx, , kz] = LEO.kidSeat;
  const wood = "#a68a6a";
  return (
    <group>
      <EnableShadows />
      <color attach="background" args={["#b9bec1"]} />
      <fog attach="fog" args={["#b3b9bc", 5, 20]} />
      <hemisphereLight args={["#dfe5ea", "#8a8c86", 1.35]} />
      <ambientLight color="#c8ccd0" intensity={0.25} />
      <WindowLight color="#e6ecf2" k={1.5} from={[-1.8, 4.2, -9]} target={[0.2, 0, 0.2]} />

      <Shell win={W} wall={wall} floor={floor} ceiling="#d4d6d2" trim="#b4b6ae" />
      {/* gray day outside */}
      <mesh position={[W.x, cy + 0.2, BACK_Z - 2.2]} scale={[3.4, 3.0, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={glow("#ffffff", 1.05, fosterOutsideTex(), { fog: false })} attach="material" />
      </mesh>
      {/* plain white frame */}
      <M p={[W.x, W.top + 0.04, BACK_Z + 0.02]} s={[W.w + 0.16, 0.08, 0.06]} c="#e8e8e2" ink={1.5} />
      <M p={[W.x - W.w / 2 - 0.04, cy, BACK_Z + 0.02]} s={[0.08, wh + 0.08, 0.06]} c="#e8e8e2" ink={1.5} />
      <M p={[W.x + W.w / 2 + 0.04, cy, BACK_Z + 0.02]} s={[0.08, wh + 0.08, 0.06]} c="#e8e8e2" ink={1.5} />
      <M p={[W.x, cy, BACK_Z - 0.1]} s={[0.04, wh, 0.04]} c="#e8e8e2" ink={1} />
      <M p={[W.x, W.sill - 0.02, BACK_Z + 0.04]} s={[W.w + 0.22, 0.05, 0.16]} c="#e8e8e2" ink={1.5} />
      <Shaft win={W} color="#eef2f6" k={0.12} reach={2.6} dx={0.6} />
      <Pool p={[W.x + 0.55, 0.01, -0.9]} w={1.3} d={1.6} color="#ffffff" k={0.12} />
      {/* radiator under the window */}
      {Array.from({ length: 6 }).map((_, i) => (
        <M key={i} p={[W.x - 0.3 + i * 0.12, 0.45, BACK_Z + 0.08]} s={[0.08, 0.5, 0.1]} c="#d6d6d0" ink={1.5} />
      ))}
      {/* bare bulb on a cord (off) */}
      <M g="cyl8" p={[0.2, WALL_H - 0.3, -0.6]} s={[0.01, 0.6, 0.01]} c="#3a3a3a" ink={false} cast={false} />
      <M g="sphere" p={[0.2, WALL_H - 0.64, -0.6]} s={[0.08, 0.1, 0.08]} c="#e6e6de" ink={1.5} cast={false} />

      {/* the small table — nothing on it */}
      <M p={[tx, ty - 0.02, tz]} s={[0.62, 0.04, 0.5]} c={wood} ink={2} />
      {[
        [-0.27, -0.21],
        [0.27, -0.21],
        [-0.27, 0.21],
        [0.27, 0.21],
      ].map(([x, z], i) => (
        <M key={i} p={[tx + x, (ty - 0.04) / 2, tz + z]} s={[0.04, ty - 0.04, 0.04]} c="#8a7050" ink={1.5} />
      ))}
      {/* ONE child chair (faces +X toward the table) */}
      <group position={[kx, 0, kz]}>
        {[
          [0.13, 0.13],
          [-0.13, 0.13],
          [0.13, -0.13],
          [-0.13, -0.13],
        ].map(([x, z], i) => (
          <M key={i} p={[x, 0.15, z]} s={[0.03, 0.3, 0.03]} c="#8a7050" ink={1.5} />
        ))}
        <M p={[0, 0.305, 0]} s={[0.32, 0.03, 0.32]} c={wood} ink={2} />
        <M p={[-0.145, 0.5, 0.13]} s={[0.03, 0.4, 0.03]} c="#8a7050" ink={1.5} />
        <M p={[-0.145, 0.5, -0.13]} s={[0.03, 0.4, 0.03]} c="#8a7050" ink={1.5} />
        <M p={[-0.145, 0.62, 0]} s={[0.03, 0.12, 0.3]} c={wood} ink={1.5} />
      </group>

      {/* metal-frame bed against the right wall, made up tight */}
      <FosterBed />
      {/* one hook with a small jacket, scuffed skirting */}
      <M p={[-SIDE_X + 0.03, 1.35, 0.4]} s={[0.04, 0.04, 0.06]} c="#6a6a6a" ink={1} />
      <M g="sphere" p={[-SIDE_X + 0.08, 1.12, 0.4]} s={[0.1, 0.4, 0.26]} c="#7a8a9a" ink={1.5} />
    </group>
  );
};

const FosterBed: React.FC = () => {
  const [bx, , bz] = LEO.fosterBed;
  const L = 1.8;
  const Wd = 0.85;
  const x = SIDE_X - Wd / 2 - 0.05;
  const enamel = "#e2e4e0";
  void bx;
  return (
    <group position={[x, 0, bz + 0.3]}>
      {[-1, 1].map((ez) => (
        <group key={ez} position={[0, 0, (ez * L) / 2]}>
          {[-1, 1].map((ex) => (
            <M key={ex} g="cyl8" p={[(ex * Wd) / 2, ez > 0 ? 0.35 : 0.5, 0]} s={[0.035, ez > 0 ? 0.7 : 1.0, 0.035]} c={enamel} ink={1.5} />
          ))}
          <M g="cyl8" p={[0, ez > 0 ? 0.68 : 0.98, 0]} r={[0, 0, Math.PI / 2]} s={[0.035, Wd, 0.035]} c={enamel} ink={1.5} />
          {[-0.2, 0, 0.2].map((sx) => (
            <M key={sx} g="cyl8" p={[sx, ez > 0 ? 0.52 : 0.72, 0]} s={[0.02, ez > 0 ? 0.32 : 0.52, 0.02]} c={enamel} ink={1} />
          ))}
        </group>
      ))}
      {[-1, 1].map((ex) => (
        <M key={ex} g="cyl8" p={[(ex * Wd) / 2, 0.3, 0]} r={[Math.PI / 2, 0, 0]} s={[0.03, L, 0.03]} c={enamel} ink={1.5} />
      ))}
      <M p={[0, 0.36, 0]} s={[Wd - 0.06, 0.12, L - 0.08]} c="#d8d8d4" ink={1.5} />
      <M p={[0, 0.43, 0.15]} s={[Wd - 0.04, 0.03, L - 0.45]} c="#8a9096" ink={1.5} />
      <M g="sphere" p={[0, 0.47, -L / 2 + 0.22]} s={[0.55, 0.08, 0.26]} c="#ecece8" ink={1.5} />
    </group>
  );
};

const fosterFloorTex = () =>
  canvasTex("fosterFloor", 128, 128, (c, w, h) => {
    c.fillStyle = "#a9aba4";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#9c9e96";
    c.fillRect(0, 0, w / 2, h / 2);
    c.fillRect(w / 2, h / 2, w / 2, h / 2);
    c.strokeStyle = "rgba(60,60,60,0.25)";
    c.strokeRect(0, 0, w, h);
    const r = mulberry32(261);
    for (let i = 0; i < 400; i++) {
      c.fillStyle = `rgba(40,40,40,${r() * 0.08})`;
      c.fillRect(r() * w, r() * h, 2, 2);
    }
  });
