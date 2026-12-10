// 1995 bank lobby in bright daylight. Floor y=0, ceiling 4.6. Teller line across the back (counter front
// z=-3.2, glass partitions, tellers at z~-4.25), front glass doors at z=4.6 with daylight outside.
// HERO: boxy security camera on a wall bracket high on the left wall near the teller line (REC light HDR).
// bank1 = "THREE RIVERS SAVINGS" (cream + forest green + mahogany + red rope);
// bank2 = "ALLEGHENY TRUST" (blush + navy + light oak + blue rope, vault/plants/columns rearranged).
import React, { useMemo } from "react";
import * as THREE from "three";
import { EnableShadows, M, V3, toon, glow, boxUV, planeUV, Inst, InstItem, customGeo } from "./toon";
import { GlowSprite, Pool } from "./props";
import { rep, glowSpriteTex } from "./paint";
import {
  marbleFloorTex,
  marbleWallTex,
  bankPlaqueTex,
  tellerSignTex,
  bankPosterTex,
  bankClockTex,
  waitSignTex,
  bankOutsideTex,
  doorHoursTex,
} from "./paintA";
import { SecurityCamera, Stanchion, VelvetRope, PottedPlant, WallClockA, SlipStand } from "./propsA";
import { BANK, CCTV_PLATE, CCTV_NORMAL, CCTV_AIM } from "./anchors";

export type BankVariant = "bank1" | "bank2";
export type BankProps = { variant: BankVariant; frame: number };

const H = 4.6;
const X0 = -5.2;
const X1 = 5.2;
const BACK_Z = -5.4;
const FRONT_Z = 4.6;
const CTR_Z = -3.2; // counter front face
const CTR_D = 0.72;
const CTR_Y = 1.12;
const GLASS_TOP = 2.55;
const FRIEZE_TOP = 3.15;
const CTR_X1 = 3.6; // counter right end (gate + wall beyond)
const DOOR_W = 1.9;
const DOOR_H = 2.7;
const WIN_Y0 = 0.55;
const WIN_Y1 = 3.7;
const WINDOWS: [number, number][] = [
  [-4.5, -1.7],
  [1.7, 4.5],
];
const TELLER_X = [-2.6, -0.4, 1.8];

type Look = {
  name: string;
  floorA: string;
  floorB: string;
  wall: string;
  wainscot: string;
  wood: string;
  woodDark: string;
  accent: string;
  metal: string;
  rope: string;
  plaque: string;
  letter: string;
  ceiling: string;
  column: string;
  vaultX: number;
  columns: number[];
};
const LOOKS: Record<BankVariant, Look> = {
  bank1: {
    name: "THREE RIVERS SAVINGS",
    floorA: "#f4ecd8",
    floorB: "#2f7a56",
    wall: "#fff3dc",
    wainscot: "#e9dcc0",
    wood: "#6a3a22",
    woodDark: "#4a2614",
    accent: "#1f6b4a",
    metal: "#dcaa3e",
    rope: "#c0142e",
    plaque: "#1f5c45",
    letter: "#f6d77a",
    ceiling: "#fbf2de",
    column: "#f3ead6",
    vaultX: 2.0,
    columns: [-1.9, 2.9],
  },
  bank2: {
    name: "ALLEGHENY TRUST",
    floorA: "#f8e6dc",
    floorB: "#2c4a8a",
    wall: "#eef3ff",
    wainscot: "#dfe3f2",
    wood: "#c08a4e",
    woodDark: "#8a5a2c",
    accent: "#27458a",
    metal: "#d9dee8",
    rope: "#1f48b8",
    plaque: "#27458a",
    letter: "#f1f4ff",
    ceiling: "#f6f7ff",
    column: "#f6e4da",
    vaultX: -2.6,
    columns: [-2.6, 1.6],
  },
};

export const Bank: React.FC<BankProps> = ({ variant, frame }) => {
  const L = LOOKS[variant];
  const b2 = variant === "bank2";
  return (
    <group>
      <EnableShadows />
      <color attach="background" args={["#cfeeff"]} />
      <fog attach="fog" args={["#eaf6ff", 25, 80]} />
      <hemisphereLight args={["#fffaf0", "#c9a77e", 1.55]} />
      <ambientLight color="#fff1dc" intensity={0.38} />
      <SunThroughFront />
      {/* fills: chandelier warmth, teller line, camera-side bounce */}
      <pointLight position={[0, 3.4, 0.2]} color="#fff0d0" intensity={3.2} distance={9} decay={1.2} />
      <pointLight position={[-0.4, 2.4, -4.3]} color="#fff4e0" intensity={2.4} distance={6} decay={1.3} />
      <pointLight position={[-3.6, 2.6, -1.2]} color="#fff2dc" intensity={1.6} distance={4.5} decay={1.3} />
      <pointLight position={[0, 2.2, 3.4]} color="#e8f4ff" intensity={2.0} distance={7} decay={1.2} />

      <Shell L={L} />
      <FrontWall L={L} variant={variant} />
      <TellerLine L={L} frame={frame} />
      <BackWall L={L} frame={frame} />
      <Lobby L={L} b2={b2} />
      <Pendants L={L} />

      {/* HERO security camera */}
      <SecurityCamera p={CCTV_PLATE} normal={CCTV_NORMAL} target={CCTV_AIM} frame={frame} body={b2 ? "#d9dce4" : "#ebe3cc"} />
      {/* "smile, you're on camera" sign right below it */}
      <group position={[X0 + 0.01, 2.95, CCTV_PLATE[2]]} rotation={[0, Math.PI / 2, 0]}>
        <M p={[0, 0, 0.01]} s={[0.5, 0.26, 0.02]} c="#ffd21f" ink={2} />
        <mesh position={[0, 0, 0.022]} scale={[0.46, 0.22, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", cctvSignTex())} attach="material" />
        </mesh>
      </group>
      <pointLight position={[-4.3, 3.3, -2.2]} color="#fff4e0" intensity={1.4} distance={2.4} decay={1.4} />
    </group>
  );
};

// ------------------------------------------------------------------ lights
const SunThroughFront: React.FC = () => {
  const light = useMemo(() => {
    const l = new THREE.DirectionalLight("#fff0c8", 2.8);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    const c = l.shadow.camera;
    c.left = -9;
    c.right = 9;
    c.top = 9;
    c.bottom = -9;
    c.near = 0.5;
    c.far = 40;
    l.shadow.bias = -0.0006;
    l.shadow.normalBias = 0.02;
    return l;
  }, []);
  return (
    <>
      <primitive object={light} position={[-6, 11, 16]} />
      <primitive object={light.target} position={[0, 0, 0]} />
    </>
  );
};

// ------------------------------------------------------------------ shell
const Shell: React.FC<{ L: Look }> = ({ L }) => {
  const floor = toon("#ffffff", rep(marbleFloorTex(L.floorA, L.floorB, `bankFloor_${L.floorB}`), 1 / 1.2, 1 / 1.2));
  const wall = toon(L.wall, rep(marbleWallTex(), 0.6, 0.6));
  const beams = useMemo(() => {
    const out: InstItem[] = [];
    for (let x = -3.9; x <= 3.9; x += 2.6) out.push({ p: [x, H - 0.12, (FRONT_Z + BACK_Z) / 2], s: [0.22, 0.24, FRONT_Z - BACK_Z] });
    for (let z = -4.0; z <= 4.0; z += 2.6) out.push({ p: [0, H - 0.12, z], s: [X1 - X0, 0.24, 0.22] });
    return out;
  }, []);
  return (
    <group>
      <mesh geometry={planeUV(X1 - X0, FRONT_Z - BACK_Z)} material={floor} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, (FRONT_Z + BACK_Z) / 2]} receiveShadow />
      {/* border band */}
      <M p={[0, 0.003, CTR_Z + 0.35]} s={[X1 - X0, 0.006, 0.3]} c={L.floorB} ink={false} cast={false} />
      {/* side walls */}
      <mesh geometry={planeUV(FRONT_Z - BACK_Z, H)} material={wall} position={[X0, H / 2, (FRONT_Z + BACK_Z) / 2]} rotation={[0, Math.PI / 2, 0]} receiveShadow />
      <mesh geometry={planeUV(FRONT_Z - BACK_Z, H)} material={wall} position={[X1, H / 2, (FRONT_Z + BACK_Z) / 2]} rotation={[0, -Math.PI / 2, 0]} receiveShadow />
      {/* wainscot + chair rail on side walls */}
      {[X0, X1].map((x, i) => (
        <group key={x}>
          <M p={[x + (i ? -0.03 : 0.03), 0.55, (FRONT_Z + BACK_Z) / 2]} s={[0.06, 1.1, FRONT_Z - BACK_Z]} c={L.wainscot} ink={1.5} />
          <M p={[x + (i ? -0.05 : 0.05), 1.12, (FRONT_Z + BACK_Z) / 2]} s={[0.08, 0.06, FRONT_Z - BACK_Z]} c={L.wood} ink={1.5} />
          <M p={[x + (i ? -0.04 : 0.04), 0.07, (FRONT_Z + BACK_Z) / 2]} s={[0.08, 0.14, FRONT_Z - BACK_Z]} c={L.woodDark} ink={1.5} cast={false} />
          {/* crown */}
          <M p={[x + (i ? -0.08 : 0.08), H - 0.1, (FRONT_Z + BACK_Z) / 2]} s={[0.16, 0.2, FRONT_Z - BACK_Z]} c="#f4ecd8" ink={1.5} />
        </group>
      ))}
      {/* coffered ceiling */}
      <mesh geometry={planeUV(X1 - X0, FRONT_Z - BACK_Z)} position={[0, H, (FRONT_Z + BACK_Z) / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <primitive object={toon(L.ceiling)} attach="material" />
      </mesh>
      <Inst items={beams} c="#efe2c4" ink={1.5} cast={false} />
      {/* pilasters on side walls */}
      {[-1.4, 1.6].map((z) =>
        [X0, X1].map((x, i) => (
          <group key={`${z}${x}`}>
            <M p={[x + (i ? -0.12 : 0.12), H / 2, z]} s={[0.24, H, 0.5]} c={L.column} ink={2} />
            <M p={[x + (i ? -0.15 : 0.15), 0.18, z]} s={[0.3, 0.36, 0.6]} c={L.wainscot} ink={2} />
            <M p={[x + (i ? -0.15 : 0.15), H - 0.35, z]} s={[0.3, 0.2, 0.6]} c={L.metal} ink={2} />
          </group>
        )),
      )}
    </group>
  );
};

/** Front wall with glass doors, transom and two big windows; painted daylight street beyond. */
const FrontWall: React.FC<{ L: Look; variant: BankVariant }> = ({ L, variant }) => {
  const wall = toon(L.wall, rep(marbleWallTex(), 0.6, 0.6));
  const t = 0.3;
  const z = FRONT_Z + t / 2;
  const seg = (x0: number, x1: number, y0: number, y1: number, k: string) => (
    <M key={k} g={boxUV(x1 - x0, y1 - y0, t)} p={[(x0 + x1) / 2, (y0 + y1) / 2, z]} mat={wall} ink={false} />
  );
  const d0 = -DOOR_W / 2;
  const d1 = DOOR_W / 2;
  const metal = L.metal;
  const glassMat = glow("#dff4ff", 1, null, { opacity: 0.14, side: THREE.DoubleSide });
  const transomTop = 3.5;
  return (
    <group>
      {seg(X0, WINDOWS[0][0], 0, H, "a")}
      {seg(WINDOWS[0][0], WINDOWS[0][1], 0, WIN_Y0, "b")}
      {seg(WINDOWS[0][0], WINDOWS[0][1], WIN_Y1, H, "c")}
      {seg(WINDOWS[0][1], d0, 0, H, "d")}
      {seg(d0, d1, transomTop, H, "e")}
      {seg(d1, WINDOWS[1][0], 0, H, "f")}
      {seg(WINDOWS[1][0], WINDOWS[1][1], 0, WIN_Y0, "g")}
      {seg(WINDOWS[1][0], WINDOWS[1][1], WIN_Y1, H, "h")}
      {seg(WINDOWS[1][1], X1, 0, H, "i")}
      {/* window frames + mullions + glass */}
      {WINDOWS.map(([a, b], i) => (
        <group key={i}>
          <M p={[(a + b) / 2, WIN_Y0 - 0.04, FRONT_Z - 0.05]} s={[b - a + 0.2, 0.08, 0.16]} c={L.wood} ink={2} />
          <M p={[(a + b) / 2, WIN_Y1, FRONT_Z]} s={[b - a, 0.08, 0.08]} c={metal} ink={1.5} />
          <M p={[(a + b) / 2, WIN_Y0 + 2.2, FRONT_Z]} s={[b - a, 0.05, 0.06]} c={metal} ink={1.5} />
          {[a, (a + b) / 2, b].map((x) => (
            <M key={x} p={[x, (WIN_Y0 + WIN_Y1) / 2, FRONT_Z]} s={[0.07, WIN_Y1 - WIN_Y0, 0.08]} c={metal} ink={1.5} />
          ))}
          <mesh position={[(a + b) / 2, (WIN_Y0 + WIN_Y1) / 2, FRONT_Z + 0.01]} scale={[b - a, WIN_Y1 - WIN_Y0, 1]} material={glassMat}>
            <planeGeometry args={[1, 1]} />
          </mesh>
          {/* half-height café curtain rod with valance */}
          <M p={[(a + b) / 2, WIN_Y1 - 0.12, FRONT_Z - 0.08]} s={[b - a + 0.1, 0.22, 0.04]} c={L.accent} ink={2} />
        </group>
      ))}
      {/* doors: bronze frames, glass, long pull bars */}
      <M p={[d0 - 0.05, transomTop / 2, FRONT_Z]} s={[0.1, transomTop, 0.14]} c={metal} ink={2} />
      <M p={[d1 + 0.05, transomTop / 2, FRONT_Z]} s={[0.1, transomTop, 0.14]} c={metal} ink={2} />
      <M p={[0, DOOR_H, FRONT_Z]} s={[DOOR_W + 0.1, 0.1, 0.14]} c={metal} ink={2} />
      <M p={[0, transomTop, FRONT_Z]} s={[DOOR_W + 0.2, 0.08, 0.14]} c={metal} ink={2} />
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <M p={[sd * (DOOR_W / 4), DOOR_H / 2, FRONT_Z]} s={[DOOR_W / 2 - 0.04, DOOR_H - 0.04, 0.04]} mat={glassMat} ink={false} />
          {/* door stiles + kick plate */}
          <M p={[sd * 0.04, DOOR_H / 2, FRONT_Z]} s={[0.08, DOOR_H, 0.06]} c={metal} ink={1.5} />
          <M p={[sd * (DOOR_W / 2 - 0.04), DOOR_H / 2, FRONT_Z]} s={[0.08, DOOR_H, 0.06]} c={metal} ink={1.5} />
          <M p={[sd * (DOOR_W / 4), 0.18, FRONT_Z]} s={[DOOR_W / 2 - 0.08, 0.32, 0.06]} c={metal} ink={1.5} />
          <M g="cyl8" p={[sd * 0.16, 1.15, FRONT_Z - 0.09]} s={[0.035, 0.9, 0.035]} c={metal} ink={1.5} />
        </group>
      ))}
      <mesh position={[0, (DOOR_H + transomTop) / 2, FRONT_Z + 0.01]} scale={[DOOR_W, transomTop - DOOR_H - 0.06, 1]} material={glassMat}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      {/* gold-leaf hours on the right door (reads mirrored from inside) */}
      <mesh position={[DOOR_W / 4, 1.6, FRONT_Z + 0.03]} rotation={[0, Math.PI, 0]} scale={[0.6, 0.6, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={glow("#ffffff", 1, doorHoursTex(L.accent), { transparent: true })} attach="material" />
      </mesh>
      {/* outside: sidewalk + painted street backdrop (unlit, bright) */}
      <mesh geometry={planeUV(30, 6)} position={[0, -0.01, FRONT_Z + 3.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <primitive object={glow("#f2ece0", 1.05)} attach="material" />
      </mesh>
      <mesh position={[0, 3.4, FRONT_Z + 6.5]} rotation={[0, Math.PI, 0]} scale={[30, 15, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={glow("#ffffff", 1.08, bankOutsideTex(variant), { fog: false })} attach="material" />
      </mesh>
      {/* daylight halo in the openings + light patches on the floor */}
      <GlowSprite p={[0, 1.8, FRONT_Z + 0.6]} size={4.5} color="#fff6dc" opacity={0.35} />
      <Pool p={[1.4, 0.006, FRONT_Z - 2.6]} w={3.2} d={4.4} color="#fff2c8" k={0.12} />
      {/* door mat */}
      <M p={[0, 0.01, FRONT_Z - 0.75]} s={[2.4, 0.02, 1.2]} c={L.accent} ink={1.5} cast={false} />
    </group>
  );
};

/** Teller counter with glass windows + brass, signs, stations behind. */
const TellerLine: React.FC<{ L: Look; frame: number }> = ({ L }) => {
  const front = toon(L.wainscot, rep(marbleWallTex(), 0.8, 0.8));
  const cx = (X0 + CTR_X1) / 2;
  const cw = CTR_X1 - X0;
  const cz = CTR_Z - CTR_D / 2;
  const glassMat = glow("#e6f6ff", 1, null, { opacity: 0.16, side: THREE.DoubleSide });
  const glassStreak = glow("#ffffff", 1, glassStreakTex(), { transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  const posts = [X0 + 0.05, ...TELLER_X.map((x, i) => (i < 2 ? (x + TELLER_X[i + 1]) / 2 : null)).filter((x): x is number => x !== null), TELLER_X[0] - 1.1, CTR_X1 - 0.05];
  return (
    <group>
      {/* counter body */}
      <M g={boxUV(cw, CTR_Y - 0.06, CTR_D)} p={[cx, (CTR_Y - 0.06) / 2, cz]} mat={front} />
      <M p={[cx, 0.08, CTR_Z + 0.02]} s={[cw, 0.16, 0.06]} c={L.woodDark} ink={1.5} cast={false} />
      <M p={[cx, 0.2, CTR_Z + 0.03]} s={[cw, 0.04, 0.05]} c={L.metal} ink={1} cast={false} />
      {/* raised panels */}
      {Array.from({ length: 8 }).map((_, i) => (
        <M key={i} p={[X0 + 0.55 + i * (cw / 8), 0.62, CTR_Z + 0.01]} s={[cw / 8 - 0.16, 0.62, 0.02]} c={L.wall} ink={1.5} />
      ))}
      {/* top: dark wood with brass nosing */}
      <M g={boxUV(cw + 0.06, 0.07, CTR_D + 0.14)} p={[cx, CTR_Y - 0.035, cz + 0.04]} c={L.wood} ink={2.5} />
      <M p={[cx, CTR_Y - 0.08, CTR_Z + 0.11]} s={[cw + 0.06, 0.03, 0.03]} c={L.metal} ink={1} />
      {/* glass partition */}
      <mesh position={[cx, (CTR_Y + GLASS_TOP) / 2, cz]} scale={[cw, GLASS_TOP - CTR_Y, 1]} material={glassMat}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      {TELLER_X.map((x, i) => (
        <group key={i}>
          <mesh position={[x - 0.35, CTR_Y + 0.9, cz + 0.005]} scale={[0.5, 0.9, 1]} material={glassStreak}>
            <planeGeometry args={[1, 1]} />
          </mesh>
          {/* window frame */}
          <M p={[x, CTR_Y + 0.04, cz]} s={[1.3, 0.08, 0.1]} c={L.metal} ink={1.5} />
          <M p={[x, GLASS_TOP - 0.2, cz]} s={[1.3, 0.06, 0.08]} c={L.metal} ink={1.5} />
          {/* speaking grille + deal tray */}
          <M g="cyl" p={[x, CTR_Y + 0.62, cz]} r={[Math.PI / 2, 0, 0]} s={[0.22, 0.02, 0.22]} c={L.metal} ink={1.5} />
          <M g="cyl" p={[x, CTR_Y + 0.62, cz + 0.012]} r={[Math.PI / 2, 0, 0]} s={[0.16, 0.01, 0.16]} c="#3a3020" ink={false} />
          <M p={[x, CTR_Y + 0.01, cz + 0.12]} s={[0.5, 0.03, 0.34]} c={L.metal} ink={1.5} />
          {/* teller sign on the frieze */}
          <mesh position={[x, GLASS_TOP + 0.27, CTR_Z - 0.18]} scale={[0.66, 0.2, 1]}>
            <planeGeometry args={[1, 1]} />
            <primitive object={toon("#ffffff", tellerSignTex(i === 2 ? "CLOSED" : `TELLER ${i + 1}`, L.accent))} attach="material" />
          </mesh>
          {/* NEXT lamp */}
          <M g="sphere" p={[x + 0.48, GLASS_TOP + 0.27, CTR_Z - 0.16]} s={0.09} mat={glow(i === 2 ? "#ff4030" : "#4dff7a", 2)} ink={1.5} />
          {/* station behind the glass: beige monitor, adding machine, cash drawer */}
          <group position={[x + 0.32, CTR_Y, cz - 0.15]}>
            <M p={[0, 0.2, 0]} s={[0.36, 0.32, 0.34]} c="#e6dcc0" ink={2} />
            <mesh position={[0, 0.21, 0.172]} scale={[0.26, 0.2, 1]}>
              <planeGeometry args={[1, 1]} />
              <primitive object={glow("#3cff8a", 0.9, termTex())} attach="material" />
            </mesh>
            <M p={[0, 0.02, 0.06]} s={[0.24, 0.04, 0.2]} c="#d8cdb0" ink={1.5} />
          </group>
          <group position={[x - 0.36, CTR_Y, cz - 0.2]}>
            <M p={[0, 0.05, 0]} s={[0.22, 0.1, 0.26]} c="#3a3a42" ink={1.5} />
            <M p={[0, 0.12, -0.08]} r={[-0.6, 0, 0]} s={[0.12, 0.004, 0.14]} c="#fbfaf2" ink={false} />
          </group>
        </group>
      ))}
      {/* brass mullions between windows */}
      {posts.map((x) => (
        <M key={x} p={[x, (CTR_Y + FRIEZE_TOP) / 2, cz]} s={[0.07, FRIEZE_TOP - CTR_Y, 0.1]} c={L.metal} ink={2} />
      ))}
      {/* frieze above the glass with the bank name */}
      <M g={boxUV(cw, FRIEZE_TOP - GLASS_TOP, 0.3)} p={[cx, (GLASS_TOP + FRIEZE_TOP) / 2, cz]} c={L.wood} ink={2.5} />
      <M p={[cx, FRIEZE_TOP + 0.03, cz]} s={[cw + 0.1, 0.06, 0.4]} c={L.metal} ink={2} />
      <mesh position={[(TELLER_X[0] + TELLER_X[1]) / 2 - 1.45, GLASS_TOP + 0.3, CTR_Z - 0.2]} scale={[1.55, 0.24, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", bankPlaqueTex({ name: L.name, plaque: L.plaque, letter: L.letter, accent: L.accent }, `bankPlaqueSm_${L.name}`))} attach="material" />
      </mesh>
      {/* right end: swinging gate + wall to the back office */}
      <M p={[CTR_X1 + 0.4, 0.5, cz]} s={[0.8, 0.9, 0.06]} c={L.wood} ink={2} />
      <M p={[(CTR_X1 + 0.8 + X1) / 2, H / 2, cz]} s={[X1 - CTR_X1 - 0.8, H, 0.3]} c={L.wall} ink={2} />
      {/* floor behind the counter */}
      <mesh geometry={planeUV(X1 - X0, Math.abs(BACK_Z - (CTR_Z - CTR_D)))} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, (BACK_Z + CTR_Z - CTR_D) / 2]} receiveShadow>
        <primitive object={toon(L.woodDark)} attach="material" />
      </mesh>
    </group>
  );
};

const BackWall: React.FC<{ L: Look; frame: number }> = ({ L, frame }) => {
  const wall = toon(L.wall, rep(marbleWallTex(), 0.6, 0.6));
  return (
    <group>
      <mesh geometry={planeUV(X1 - X0, H)} material={wall} position={[0, H / 2, BACK_Z]} receiveShadow />
      <M p={[0, 0.6, BACK_Z + 0.03]} s={[X1 - X0, 1.2, 0.06]} c={L.wainscot} ink={1.5} />
      <M p={[0, 1.22, BACK_Z + 0.05]} s={[X1 - X0, 0.06, 0.08]} c={L.wood} ink={1.5} />
      {/* big name plaque + clock up high */}
      <mesh position={[-0.4, 4.3, BACK_Z + 0.02]} scale={[3.4, 0.42, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", bankPlaqueTex({ name: L.name, plaque: L.plaque, letter: L.letter, accent: L.accent }, `bankPlaque_${L.name}`))} attach="material" />
      </mesh>
      <WallClockA p={[BANK.clock[0], BANK.clock[1] - 0.15, BACK_Z + 0.02]} r={0.48} tex={bankClockTex(L.metal, `bankClock_${L.metal}`)} minutes={10 * 60 + 9 + frame / 1800} rim={L.metal} />
      {/* vault door (round, steel, bolts + wheel), ajar */}
      <Vault p={[L.vaultX, 1.45, BACK_Z + 0.05]} metal={L.metal} />
      {/* back counters + filing cabinets */}
      {[-4.4, 3.6].map((x) => (
        <group key={x}>
          <M p={[x, 0.65, BACK_Z + 0.3]} s={[0.9, 1.3, 0.55]} c="#b8b4a8" />
          {[0.3, 0.7, 1.1].map((y) => (
            <M key={y} p={[x, y, BACK_Z + 0.58]} s={[0.8, 0.3, 0.02]} c="#c9c6bc" ink={1} />
          ))}
        </group>
      ))}
      <PottedPlant p={[-0.4 + (L.vaultX > 0 ? -2.6 : 2.4), 0, BACK_Z + 0.45]} kind={2} s={1.2} pot={L.accent} seed={11} />
    </group>
  );
};

const Vault: React.FC<{ p: V3; metal: string }> = ({ p, metal }) => {
  const bolts = useMemo(() => {
    const out: InstItem[] = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      out.push({ p: [Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0.19], s: [0.07, 0.07, 0.05] });
    }
    return out;
  }, []);
  return (
    <group position={p}>
      {/* frame ring in the wall */}
      <M g="cyl" r={[Math.PI / 2, 0, 0]} s={[2.1, 0.12, 2.1]} c="#8f96a3" ink={3} />
      <M g="cyl" p={[0, 0, 0.04]} r={[Math.PI / 2, 0, 0]} s={[1.8, 0.06, 1.8]} c="#1a1c24" ink={false} />
      {/* door, swung slightly open */}
      <group position={[0.9, 0, 0.06]} rotation={[0, 0.5, 0]}>
        <group position={[-0.9, 0, 0]}>
          <M g="cyl" p={[0, 0, 0.1]} r={[Math.PI / 2, 0, 0]} s={[1.76, 0.3, 1.76]} c="#c9ced8" ink={3} />
          <M g="cyl" p={[0, 0, 0.26]} r={[Math.PI / 2, 0, 0]} s={[1.3, 0.04, 1.3]} c="#b4bac6" ink={2} />
          <group position={[0, 0, 0.12]}>
            <Inst items={bolts} g="cyl8" c={metal} ink={1.5} />
          </group>
          {/* wheel */}
          <M g="cyl" p={[0, 0, 0.32]} r={[Math.PI / 2, 0, 0]} s={[0.16, 0.12, 0.16]} c={metal} ink={2} />
          {[0, 1, 2].map((i) => (
            <M key={i} p={[0, 0, 0.36]} r={[0, 0, (i * Math.PI) / 3]} s={[0.8, 0.05, 0.05]} c={metal} ink={1.5} />
          ))}
          <mesh position={[0, 0, 0.36]} scale={[0.4, 0.4, 0.6]}>
            <primitive object={customGeo("vaultWheelA", () => new THREE.TorusGeometry(0.5, 0.06, 8, 28))} attach="geometry" />
            <primitive object={toon(metal)} attach="material" />
          </mesh>
        </group>
      </group>
      {/* gold glint from inside (stacks of cash) */}
      <M p={[-0.25, -0.55, -0.3]} s={[0.5, 0.2, 0.3]} c="#5fae5a" ink={1.5} />
      <M p={[0.15, -0.55, -0.3]} s={[0.3, 0.16, 0.24]} mat={glow("#ffd24a", 1.4)} ink={1.5} />
    </group>
  );
};

/** Lobby furniture: stanchions + rope queue, slip stands, columns, plants, bench, posters, desk. */
const Lobby: React.FC<{ L: Look; b2: boolean }> = ({ L, b2 }) => {
  const ropeA: V3[] = [
    [-2.7, 0, -1.25],
    [-1.1, 0, -1.25],
    [0.5, 0, -1.25],
    [2.1, 0, -1.25],
  ];
  const ropeB: V3[] = [
    [-1.1, 0, -0.1],
    [0.5, 0, -0.1],
    [2.1, 0, -0.1],
  ];
  return (
    <group>
      {[...ropeA, ...ropeB].map((p, i) => (
        <Stanchion key={i} p={p} brass={L.metal} />
      ))}
      {ropeA.slice(0, -1).map((p, i) => (
        <VelvetRope key={`a${i}`} a={p} b={ropeA[i + 1]} color={L.rope} />
      ))}
      {ropeB.slice(0, -1).map((p, i) => (
        <VelvetRope key={`b${i}`} a={p} b={ropeB[i + 1]} color={L.rope} />
      ))}
      <VelvetRope a={ropeA[3]} b={ropeB[2]} color={L.rope} />
      {/* wait sign on a post */}
      <group position={[-2.7, 0, -0.4]}>
        <M g="cyl" p={[0, 0.03, 0]} s={[0.34, 0.06, 0.34]} c={L.metal} ink={2} />
        <M g="cyl8" p={[0, 0.7, 0]} s={[0.04, 1.4, 0.04]} c={L.metal} ink={1.5} />
        <M p={[0, 1.45, 0]} s={[0.56, 0.36, 0.03]} c={L.metal} ink={2} />
        <mesh position={[0, 1.45, 0.017]} scale={[0.52, 0.32, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", waitSignTex(L.accent))} attach="material" />
        </mesh>
      </group>
      {/* free-standing marble columns */}
      {L.columns.map((x) => (
        <Column key={x} p={[x, 0, 1.55]} L={L} />
      ))}
      {/* deposit slip stands */}
      <SlipStand p={b2 ? [3.4, 0, 1.0] : [0.7, 0, 1.4]} rotY={b2 ? -Math.PI / 2 : 0} wood={L.wood} brass={L.metal} accent={L.accent} />
      <SlipStand p={b2 ? [-3.8, 0, 2.2] : [-4.5, 0, 1.0]} rotY={Math.PI / 2} wood={L.wood} brass={L.metal} accent={L.accent} />
      {/* plants by the doors and in corners */}
      <PottedPlant p={[-1.45, 0, FRONT_Z - 0.5]} kind={b2 ? 1 : 0} s={1.3} pot={b2 ? "#f1f4ff" : "#c0643a"} seed={2} />
      <PottedPlant p={[1.45, 0, FRONT_Z - 0.5]} kind={b2 ? 1 : 0} s={1.3} pot={b2 ? "#f1f4ff" : "#c0643a"} seed={5} />
      <PottedPlant p={[X0 + 0.45, 0, -2.75]} kind={b2 ? 0 : 1} s={1.45} pot={L.accent} seed={7} />
      <PottedPlant p={[X1 - 0.5, 0, -2.6]} kind={2} s={1.3} pot={L.accent} seed={9} />
      {/* bench on the right wall */}
      <group position={[X1 - 0.35, 0, b2 ? 0.4 : 2.9]}>
        <M p={[0, 0.45, 0]} s={[0.5, 0.08, 1.6]} c={L.wood} ink={2} />
        <M p={[0.2, 0.8, 0]} s={[0.08, 0.6, 1.6]} c={L.wood} ink={2} />
        {[-0.7, 0.7].map((z) => (
          <M key={z} p={[0, 0.22, z]} s={[0.44, 0.44, 0.08]} c={L.woodDark} ink={1.5} />
        ))}
      </group>
      {/* posters + rates board */}
      <WallPoster p={[X1 - 0.02, 2.0, b2 ? 2.8 : 0.3]} rotY={-Math.PI / 2} idx={0} L={L} />
      <WallPoster p={[X1 - 0.02, 2.0, b2 ? -0.6 : -1.15]} rotY={-Math.PI / 2} idx={1} L={L} />
      <WallPoster p={[X0 + 0.02, 1.95, b2 ? 0.3 : 2.9]} rotY={Math.PI / 2} idx={2} L={L} />
      {/* new-accounts desk */}
      <group position={[X1 - 1.2, 0, b2 ? 2.6 : 0.2]}>
        <M p={[0, 0.38, 0]} s={[0.8, 0.76, 1.5]} c={L.wood} />
        <M p={[0, 0.78, 0]} s={[0.86, 0.05, 1.56]} c={L.woodDark} ink={2} />
        <M p={[0.1, 1.0, 0.45]} s={[0.36, 0.34, 0.34]} c="#e6dcc0" ink={2} />
        <M p={[-0.05, 0.84, -0.3]} s={[0.25, 0.06, 0.32]} c="#2a2a30" ink={1.5} />
        <M g="cyl8" p={[0, 0.92, -0.62]} s={[0.07, 0.24, 0.07]} c={L.metal} ink={1.5} />
        <M g="cone8" p={[0, 1.09, -0.62]} s={[0.22, 0.14, 0.22]} c={L.accent} ink={1.5} />
        <mesh position={[-0.42, 0.95, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[0.6, 0.14, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", tellerSignTex("NEW ACCOUNTS", L.accent))} attach="material" />
        </mesh>
      </group>
      {/* sun patches through the front windows (soft extra) */}
      <Pool p={[-3.1, 0.007, 2.5]} w={2.6} d={3.6} color="#fff2c8" k={0.09} />
      <Pool p={[3.1, 0.007, 2.5]} w={2.6} d={3.6} color="#fff2c8" k={0.09} />
    </group>
  );
};

const Column: React.FC<{ p: V3; L: Look }> = ({ p, L }) => {
  const flutes = useMemo(() => {
    const out: InstItem[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      out.push({ p: [Math.cos(a) * 0.29, 2.3, Math.sin(a) * 0.29], s: [0.03, 3.4, 0.03] });
    }
    return out;
  }, []);
  return (
    <group position={p}>
      <M p={[0, 0.15, 0]} s={[0.9, 0.3, 0.9]} c={L.wainscot} ink={2} />
      <M g="cyl" p={[0, 0.38, 0]} s={[0.78, 0.16, 0.78]} c={L.metal} ink={2} />
      <M g="cyl" p={[0, 2.3, 0]} s={[0.6, 3.6, 0.6]} c={L.column} ink={2.5} />
      <group position={[p[0] * 0, 0, 0]}>
        <Inst items={flutes} g="cyl8" c="#e2d6bc" ink={false} />
      </group>
      <M g="cyl" p={[0, 4.18, 0]} s={[0.76, 0.16, 0.76]} c={L.metal} ink={2} />
      <M p={[0, 4.4, 0]} s={[0.92, 0.3, 0.92]} c={L.wainscot} ink={2} />
    </group>
  );
};

const WallPoster: React.FC<{ p: V3; rotY: number; idx: number; L: Look }> = ({ p, rotY, idx, L }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <M p={[0, 0, 0.02]} s={[0.78, 1.0, 0.04]} c={L.metal} ink={2} />
    <mesh position={[0, 0, 0.042]} scale={[0.68, 0.9, 1]}>
      <planeGeometry args={[1, 1]} />
      <primitive object={toon("#ffffff", bankPosterTex(idx, L.accent, `bankPoster${idx}_${L.accent}`))} attach="material" />
    </mesh>
  </group>
);

/** Three big globe pendants on brass rods. */
const Pendants: React.FC<{ L: Look }> = ({ L }) => (
  <group>
    {[-2.6, 0, 2.6].map((x) => (
      <group key={x} position={[x, 0, 0.6]}>
        <M g="cyl8" p={[0, H - 0.45, 0]} s={[0.03, 0.9, 0.03]} c={L.metal} ink={1.5} />
        <M g="cyl" p={[0, H - 0.04, 0]} s={[0.24, 0.06, 0.24]} c={L.metal} ink={1.5} />
        <M g="cyl" p={[0, H - 0.95, 0]} s={[0.18, 0.1, 0.18]} c={L.metal} ink={1.5} />
        <M g="sphere" p={[0, H - 1.25, 0]} s={0.55} mat={glow("#fff6e0", 1.7)} ink={2.5} cast={false} />
        <GlowSprite p={[0, H - 1.25, 0]} size={1.8} color="#fff0c8" opacity={0.45} />
      </group>
    ))}
    <mesh position={[0, H - 0.005, 0.6]} rotation={[Math.PI / 2, 0, 0]} scale={[8, 3, 1]}>
      <planeGeometry args={[1, 1]} />
      <primitive object={glow("#fff0c8", 0.12, glowSpriteTex(), { additive: true })} attach="material" />
    </mesh>
  </group>
);

// ------------------------------------------------------------------ small textures (local)
let streakCache: THREE.CanvasTexture | null = null;
const glassStreakTex = () => {
  if (!streakCache) {
    const cv = document.createElement("canvas");
    cv.width = 64;
    cv.height = 128;
    const c = cv.getContext("2d")!;
    c.clearRect(0, 0, 64, 128);
    c.fillStyle = "rgba(255,255,255,0.8)";
    c.beginPath();
    c.moveTo(20, 0);
    c.lineTo(40, 0);
    c.lineTo(14, 128);
    c.lineTo(-6, 128);
    c.fill();
    c.fillStyle = "rgba(255,255,255,0.45)";
    c.beginPath();
    c.moveTo(48, 0);
    c.lineTo(54, 0);
    c.lineTo(28, 128);
    c.lineTo(22, 128);
    c.fill();
    streakCache = new THREE.CanvasTexture(cv);
    streakCache.colorSpace = THREE.SRGBColorSpace;
  }
  return streakCache;
};

let termCache: THREE.CanvasTexture | null = null;
const termTex = () => {
  if (!termCache) {
    const cv = document.createElement("canvas");
    cv.width = 128;
    cv.height = 96;
    const c = cv.getContext("2d")!;
    c.fillStyle = "#03140a";
    c.fillRect(0, 0, 128, 96);
    c.fillStyle = "#3cff8a";
    c.font = 'bold 11px "DejaVu Sans Mono", monospace';
    ["ACCT 0042-17", "BAL  $1,204.55", "> DEPOSIT", "> WITHDRAW", "READY_"].forEach((t, i) => c.fillText(t, 6, 16 + i * 17));
    termCache = new THREE.CanvasTexture(cv);
    termCache.colorSpace = THREE.SRGBColorSpace;
  }
  return termCache;
};

let cctvSignCache: THREE.CanvasTexture | null = null;
const cctvSignTex = () => {
  if (!cctvSignCache) {
    const cv = document.createElement("canvas");
    cv.width = 256;
    cv.height = 128;
    const c = cv.getContext("2d")!;
    c.fillStyle = "#ffd21f";
    c.fillRect(0, 0, 256, 128);
    c.fillStyle = "#151515";
    c.textAlign = "center";
    c.font = 'bold 30px "DejaVu Sans", sans-serif';
    c.fillText("SMILE!", 128, 46);
    c.font = 'bold 20px "DejaVu Sans", sans-serif';
    c.fillText("YOU'RE ON CAMERA", 128, 84);
    c.fillStyle = "#d62020";
    c.beginPath();
    c.arc(26, 30, 10, 0, 7);
    c.fill();
    cctvSignCache = new THREE.CanvasTexture(cv);
    cctvSignCache.colorSpace = THREE.SRGBColorSpace;
  }
  return cctvSignCache;
};
