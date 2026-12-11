// 1995 police interrogation room (World B). Comedic cop-show look: grey-green cinder block,
// steel table under a low hanging lamp with a visible light cone, a big one-way mirror,
// a TV/VCR on a rolling AV cart (blinking 12:00!). `spotlight` = dark room + hard pool on the table.
// Floor y=0, back wall z=-2, table centred on the origin (top y=0.76). Open toward +Z.
import React, { useMemo } from "react";
import * as THREE from "three";
import { EnableShadows, M, V3, toon, glow, planeUV, boxUV, mulberry32, customGeo, inkMat } from "./toon";
import { GlowSprite, Pool } from "./props";
import { canvasTex, clockFaceTex, rep } from "./paint";
import {
  cinderTex,
  vctTex,
  acousticTex,
  waterStainTex,
  oneWayTex,
  signTex,
  noSmokingTex,
  caseFileTex,
  cctvPictureTex,
  blindStripeTex,
  vcrClockTex,
  brushedSteelTex,
} from "./paintB";

export type PoliceRoomProps = { frame: number; tvOn?: boolean; spotlight?: boolean };

const WALL_H = 2.75;
const BACK_Z = -2.0;
const SIDE_X = 2.5;
const FRONT_Z = 4.6;
const TABLE_Y = 0.76;
const TABLE_W = 1.3;
const TABLE_D = 0.8;
const SHADE_Y = 1.72; // bottom rim of the lamp shade
const MIRROR = { x: -0.35, w: 2.1, y0: 1.0, y1: 2.12 };
const DOOR_X = 1.78;
const CART = { p: [1.0, 0, -0.5] as V3, rotY: -0.93 };
const TV_SCREEN_LOCAL: V3 = [0, 1.255, 0.236];

const tvWorld = (): V3 => {
  const [x, y, z] = TV_SCREEN_LOCAL;
  const c = Math.cos(CART.rotY);
  const s = Math.sin(CART.rotY);
  return [CART.p[0] + x * c + z * s, y, CART.p[2] - x * s + z * c].map((v) => Math.round(v * 1000) / 1000) as V3;
};

/**
 * POLICE anchors (metres, floor y=0, back wall z=-2, room open toward +Z):
 * - tableTop:       centre of the steel table top (y=0.76). Put the Lemon here.
 * - suspectSeat:    floor point under Wheeler's chair, behind the table, facing +Z (camera). Seat height 0.47.
 * - detectiveStand: detective standing at the table's left end (screen left), pointing the remote toward the TV (screen right).
 * - tv:             centre of the TV screen (on the AV cart, screen right; it faces Wheeler and is angled toward +Z).
 * - lamp:           bottom of the hanging lamp shade (info).
 * - mirror:         centre of the one-way mirror on the back wall (info).
 */
export const POLICE_ANCHORS: Record<string, V3> = {
  tableTop: [0, TABLE_Y, 0.04],
  suspectSeat: [0, 0, -0.62],
  detectiveStand: [-0.92, 0, 0.28],
  tv: tvWorld(),
  lamp: [0, SHADE_Y, 0],
  mirror: [MIRROR.x, (MIRROR.y0 + MIRROR.y1) / 2, BACK_Z + 0.03],
};

const C = {
  wallUp: "#c3d3bb",
  wallLow: "#7d9a80",
  stripe: "#3f5a48",
  floor: "#d8dbd2",
  ceil: "#f1efe8",
  steel: "#88959c",
  steelDark: "#6e7a82",
  door: "#8a9aa2",
};

// ------------------------------------------------------------------ main
export const PoliceRoom: React.FC<PoliceRoomProps> = ({ frame, tvOn = false, spotlight = false }) => {
  const dark = spotlight;
  // fluorescent flicker: mostly steady, a stutter every ~3 s (deterministic)
  const fl = (() => {
    const ph = frame % 97;
    if (ph < 6) return ph % 2 === 0 ? 0.35 : 1;
    return 1;
  })();
  const tvK = tvOn ? 1 + 0.06 * Math.sin(frame * 1.7) + 0.04 * Math.sin(frame * 4.3) : 0;
  const tvP = POLICE_ANCHORS.tv;
  return (
    <group>
      <EnableShadows />
      <color attach="background" args={[dark ? "#040405" : "#11161a"]} />
      <fog attach="fog" args={[dark ? "#040405" : "#1a2224", dark ? 3.2 : 8, dark ? 9 : 22]} />
      <hemisphereLight args={[dark ? "#3a4a66" : "#dbe8dc", dark ? "#0a0a0c" : "#4b4f44", dark ? 0.07 : 0.85]} />
      <ambientLight color={dark ? "#20283a" : "#a9c0b0"} intensity={dark ? 0.03 : 0.22} />
      <LampSpot spotlight={dark} />
      {!dark ? (
        <>
          {/* fluorescent troffer fill (cool) + warm bounce from the table pool */}
          <pointLight position={[-0.9, 2.55, -0.9]} color="#e6f5e8" intensity={2.2 * fl} distance={6} decay={1.2} />
          <pointLight position={[0.4, 1.3, 2.6]} color="#ffe7c4" intensity={1.0} distance={6} decay={1.2} />
        </>
      ) : (
        // the faintest cool rim so the dark room keeps its shape
        <>
          <pointLight position={[1.7, 1.9, -1.3]} color="#4a5a88" intensity={0.4} distance={3} decay={1.4} />
        </>
      )}
      {tvOn && !dark ? (
        <pointLight position={[tvP[0] - 0.35, tvP[1], tvP[2] + 0.25]} color="#bcd4ff" intensity={1.6 * tvK} distance={2.6} decay={1.3} />
      ) : null}

      <Shell dark={dark} frame={frame} fl={fl} />
      <SteelTable dark={dark} />
      <MetalChair p={[POLICE_ANCHORS.suspectSeat[0], 0, POLICE_ANCHORS.suspectSeat[2] - 0.04]} rotY={0} />
      <MetalChair p={[-0.6, 0, 0.82]} rotY={2.45} />
      {!dark ? <TableClutter /> : null}
      <HangingLamp frame={frame} spotlight={dark} />
      <AVCart frame={frame} tvOn={tvOn && !dark} tvK={tvK} dark={dark} />
    </group>
  );
};

// ------------------------------------------------------------------ lights
const LampSpot: React.FC<{ spotlight: boolean }> = ({ spotlight }) => {
  const light = useMemo(() => {
    const l = spotlight
      ? new THREE.SpotLight("#fff0cf", 5.5, 5, 0.3, 0.22, 1.0)
      : new THREE.SpotLight("#ffe0a6", 3.6, 7, 0.95, 0.55, 1.2);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.004;
    l.shadow.camera.near = 0.1;
    return l;
  }, [spotlight]);
  return (
    <>
      <primitive object={light} position={[0, SHADE_Y + 0.05, 0]} />
      <primitive object={light.target} position={[0, 0, 0.02]} />
    </>
  );
};

// ------------------------------------------------------------------ shell
const Shell: React.FC<{ dark: boolean; frame: number; fl: number }> = ({ dark, fl }) => {
  const upT = rep(cinderTex(), 1 / 0.8, 1 / 0.8);
  const up = toon(C.wallUp, upT);
  const low = toon(C.wallLow, upT);
  const LOW_H = 1.05;
  const depth = FRONT_Z - BACK_Z;
  const midZ = (FRONT_Z + BACK_Z) / 2;
  const mirrorK = dark ? 0.22 : 1;
  return (
    <group>
      {/* floor */}
      <mesh
        geometry={planeUV(SIDE_X * 2, depth)}
        material={toon(C.floor, rep(vctTex(), 1 / 0.6, 1 / 0.6))}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, midZ]}
        receiveShadow
      />
      {/* back wall: upper paint, lower darker band, stripe */}
      <mesh geometry={planeUV(SIDE_X * 2, WALL_H - LOW_H)} material={up} position={[0, (WALL_H + LOW_H) / 2, BACK_Z]} receiveShadow />
      <mesh geometry={planeUV(SIDE_X * 2, LOW_H)} material={low} position={[0, LOW_H / 2, BACK_Z]} receiveShadow />
      <M p={[0, LOW_H, BACK_Z + 0.012]} s={[SIDE_X * 2, 0.06, 0.024]} c={C.stripe} ink={1} cast={false} />
      <M p={[0, 0.05, BACK_Z + 0.015]} s={[SIDE_X * 2, 0.1, 0.03]} c="#2c3430" ink={false} cast={false} />
      {/* side walls */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh
            geometry={planeUV(depth, WALL_H - LOW_H)}
            material={up}
            position={[s * SIDE_X, (WALL_H + LOW_H) / 2, midZ]}
            rotation={[0, -s * (Math.PI / 2), 0]}
            receiveShadow
          />
          <mesh
            geometry={planeUV(depth, LOW_H)}
            material={low}
            position={[s * SIDE_X, LOW_H / 2, midZ]}
            rotation={[0, -s * (Math.PI / 2), 0]}
            receiveShadow
          />
          <M p={[s * (SIDE_X - 0.012), LOW_H, midZ]} s={[0.024, 0.06, depth]} c={C.stripe} ink={false} cast={false} />
          <M p={[s * (SIDE_X - 0.015), 0.05, midZ]} s={[0.03, 0.1, depth]} c="#2c3430" ink={false} cast={false} />
        </group>
      ))}
      {/* ceiling */}
      <mesh
        geometry={planeUV(SIDE_X * 2, depth)}
        material={toon(C.ceil, rep(acousticTex(), 1 / 1.2, 1 / 1.2))}
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, WALL_H, midZ]}
      />
      <mesh position={[0.9, WALL_H - 0.004, 0.6]} rotation={[Math.PI / 2, 0, 0.4]} scale={[0.9, 0.7, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={stainMat()} attach="material" />
      </mesh>
      {/* fluorescent troffer */}
      <group position={[-0.9, WALL_H - 0.02, -0.9]}>
        <M p={[0, 0, 0]} s={[0.62, 0.04, 1.22]} c="#e9e9e2" ink={1.5} cast={false} />
        <mesh position={[0, -0.022, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.56, 1.16, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={glow("#eefaf0", dark ? 0.08 : 1.25 * fl)} attach="material" />
        </mesh>
        {[-0.14, 0, 0.14].map((x) => (
          <M key={x} p={[x, -0.026, 0]} s={[0.008, 0.006, 1.16]} c="#bfc6c0" ink={false} cast={false} />
        ))}
      </group>

      {/* ---- one-way mirror ---- */}
      <group position={[MIRROR.x, (MIRROR.y0 + MIRROR.y1) / 2, BACK_Z]}>
        <mesh position={[0, 0, 0.02]} scale={[MIRROR.w, MIRROR.y1 - MIRROR.y0, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={glow("#ffffff", mirrorK, oneWayTex())} attach="material" />
        </mesh>
        {/* aluminium frame */}
        {[-1, 1].map((s) => (
          <group key={s}>
            <M p={[0, s * ((MIRROR.y1 - MIRROR.y0) / 2 + 0.03), 0.04]} s={[MIRROR.w + 0.12, 0.06, 0.06]} c="#b8bfc2" ink={2} />
            <M p={[s * (MIRROR.w / 2 + 0.03), 0, 0.04]} s={[0.06, MIRROR.y1 - MIRROR.y0 + 0.12, 0.06]} c="#b8bfc2" ink={2} />
          </group>
        ))}
        <M p={[0, -(MIRROR.y1 - MIRROR.y0) / 2 - 0.08, 0.07]} s={[MIRROR.w + 0.16, 0.03, 0.12]} c="#9aa3a7" ink={1.5} />
      </group>

      {/* ---- steel door (back wall, right) ---- */}
      <group position={[DOOR_X, 0, BACK_Z]}>
        <M p={[0, 1.04, 0.025]} s={[0.92, 2.08, 0.05]} c={C.door} ink={2} />
        <M p={[-0.49, 1.08, 0.04]} s={[0.07, 2.16, 0.08]} c="#5f6d74" ink={1.5} />
        <M p={[0.49, 1.08, 0.04]} s={[0.07, 2.16, 0.08]} c="#5f6d74" ink={1.5} />
        <M p={[0, 2.16, 0.04]} s={[1.05, 0.07, 0.08]} c="#5f6d74" ink={1.5} />
        {/* wired-glass window */}
        <mesh position={[0, 1.55, 0.052]} scale={[0.26, 0.36, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={glow("#b8d0d8", dark ? 0.12 : 0.95, wireGlassTex())} attach="material" />
        </mesh>
        <M p={[0, 1.55, 0.055]} s={[0.3, 0.4, 0.01]} c="#4a565c" ink={1.5} cast={false} visible />
        {/* knob + kick plate */}
        <M g="sphere" p={[-0.36, 1.0, 0.08]} s={0.06} c="#c9b066" ink={1.5} cast={false} />
        <M p={[0, 0.14, 0.052]} s={[0.86, 0.26, 0.006]} c="#9fa8ac" ink={1} cast={false} />
        <mesh position={[0, 1.95, 0.052]} scale={[0.56, 0.13, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", signTex("interview", ["INTERVIEW 2"], "#1e2a30", "#f2efe4", 512, 120))} attach="material" />
        </mesh>
      </group>

      {/* ---- wall details ---- */}
      <mesh position={[-1.95, 1.58, BACK_Z + 0.012]} scale={[0.42, 0.28, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", noSmokingTex())} attach="material" />
      </mesh>
      <CagedClock p={[-1.95, 2.24, BACK_Z + 0.04]} />
      {/* vent grille */}
      <group position={[1.05, 2.42, BACK_Z + 0.01]}>
        <M p={[0, 0, 0]} s={[0.46, 0.24, 0.02]} c="#9aa4a8" ink={1.5} cast={false} />
        {[-0.08, -0.04, 0, 0.04, 0.08].map((y) => (
          <M key={y} p={[0, y, 0.012]} s={[0.42, 0.012, 0.01]} c="#4c565a" ink={false} cast={false} />
        ))}
      </group>
      {/* thermostat + light switch */}
      <M p={[1.2, 1.45, BACK_Z + 0.02]} s={[0.1, 0.13, 0.03]} c="#e6e1d2" ink={1.2} cast={false} />
      <M p={[1.2, 1.12, BACK_Z + 0.015]} s={[0.07, 0.11, 0.02]} c="#efeadb" ink={1} cast={false} />
      {/* noir venetian-blind light stripes on the left wall area (not in the dark variant) */}
      {!dark ? (
        <mesh position={[-1.95, 1.55, BACK_Z + 0.008]} rotation={[0, 0, -0.32]} scale={[0.9, 1.5, 1]} renderOrder={3}>
          <planeGeometry args={[1, 1]} />
          <primitive object={glow("#fff0d0", 0.1, blindStripeTex(), { additive: true })} attach="material" />
        </mesh>
      ) : null}
    </group>
  );
};

let stainM: THREE.MeshToonMaterial | null = null;
const stainMat = () => {
  if (!stainM) {
    stainM = toon("#ffffff", waterStainTex(), { key: "stain" }).clone();
    stainM.transparent = true;
    stainM.depthWrite = false;
  }
  return stainM;
};

const wireGlassTex = () =>
  // diamond wire mesh over a pale corridor glow
  canvasTex(
    "b_wireglass",
    128,
    176,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#e9f3f2");
      g.addColorStop(1, "#9fb6ba");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "rgba(60,70,75,0.55)";
      c.lineWidth = 1.5;
      for (let k = -10; k < 20; k++) {
        c.beginPath();
        c.moveTo(k * 16, 0);
        c.lineTo(k * 16 + h, h);
        c.stroke();
        c.beginPath();
        c.moveTo(k * 16, 0);
        c.lineTo(k * 16 - h, h);
        c.stroke();
      }
    },
    false,
  );

const CagedClock: React.FC<{ p: V3 }> = ({ p }) => {
  // 11:58 pm: caught within the hour
  const hA = ((11 + 58 / 60) / 12) * Math.PI * 2;
  const mA = (58 / 60) * Math.PI * 2;
  return (
    <group position={p}>
      <M g="cyl" r={[Math.PI / 2, 0, 0]} p={[0, 0, 0]} s={[0.34, 0.05, 0.34]} c="#2a2d30" ink={2} />
      <mesh position={[0, 0, 0.027]} scale={[0.3, 0.3, 1]}>
        <circleGeometry args={[0.5, 32]} />
        <primitive object={toon("#ffffff", clockFaceTex("b_policeclock", "#2a2d30", "#f6f4ec"))} attach="material" />
      </mesh>
      <M p={[Math.sin(hA) * 0.04, Math.cos(hA) * 0.04, 0.032]} r={[0, 0, -hA]} s={[0.012, 0.085, 0.004]} c="#151515" ink={false} cast={false} />
      <M p={[Math.sin(mA) * 0.06, Math.cos(mA) * 0.06, 0.034]} r={[0, 0, -mA]} s={[0.008, 0.125, 0.004]} c="#151515" ink={false} cast={false} />
      {/* wire cage */}
      <M g="torus" r={[0, 0, 0]} p={[0, 0, 0.06]} s={[0.36, 0.36, 0.3]} c="#3a3d40" ink={1} cast={false} />
      {[-0.08, 0, 0.08].map((x) => (
        <M key={x} p={[x, 0, 0.075]} s={[0.008, 0.34 - Math.abs(x) * 1.2, 0.008]} c="#3a3d40" ink={false} cast={false} />
      ))}
      {[-0.08, 0, 0.08].map((y) => (
        <M key={y} p={[0, y, 0.078]} s={[0.34 - Math.abs(y) * 1.2, 0.008, 0.008]} c="#3a3d40" ink={false} cast={false} />
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ furniture
const SteelTable: React.FC<{ dark: boolean }> = () => (
  <group>
    <M g={boxUV(TABLE_W, 0.04, TABLE_D)} p={[0, TABLE_Y - 0.02, 0]} mat={toon(C.steel, brushedSteelTex())} ink={2.5} />
    {/* apron */}
    <M p={[0, TABLE_Y - 0.08, TABLE_D / 2 - 0.03]} s={[TABLE_W - 0.08, 0.08, 0.02]} c={C.steelDark} ink={1.5} />
    <M p={[0, TABLE_Y - 0.08, -TABLE_D / 2 + 0.03]} s={[TABLE_W - 0.08, 0.08, 0.02]} c={C.steelDark} ink={1.5} />
    {[
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ].map(([sx, sz], i) => (
      <group key={i}>
        <M p={[sx * (TABLE_W / 2 - 0.06), (TABLE_Y - 0.04) / 2, sz * (TABLE_D / 2 - 0.06)]} s={[0.045, TABLE_Y - 0.04, 0.045]} c={C.steelDark} ink={2} />
        <M p={[sx * (TABLE_W / 2 - 0.06), 0.01, sz * (TABLE_D / 2 - 0.06)]} s={[0.07, 0.02, 0.07]} c="#3a4044" ink={1} cast={false} />
      </group>
    ))}
    {/* welded cuff bar on the suspect side */}
    <group position={[-0.42, TABLE_Y, -0.27]}>
      <M p={[-0.07, 0.02, 0]} s={[0.015, 0.04, 0.015]} c="#8c969c" ink={1} cast={false} />
      <M p={[0.07, 0.02, 0]} s={[0.015, 0.04, 0.015]} c="#8c969c" ink={1} cast={false} />
      <M g="cyl8" p={[0, 0.04, 0]} r={[0, 0, Math.PI / 2]} s={[0.014, 0.16, 0.014]} c="#8c969c" ink={1} cast={false} />
    </group>
  </group>
);

/** Tubular steel chair with a vinyl seat; faces +Z (backrest on -Z). Seat height 0.47. */
const MetalChair: React.FC<{ p: V3; rotY: number }> = ({ p, rotY }) => {
  const tube = "#5c666c";
  const vinyl = "#3e4f5a";
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {[
        [0.19, 0.19],
        [-0.19, 0.19],
        [0.19, -0.19],
        [-0.19, -0.19],
      ].map(([x, z], i) => (
        <M key={i} g="cyl8" p={[x, 0.22, z]} s={[0.024, 0.44, 0.024]} c={tube} ink={1.5} />
      ))}
      <M p={[0, 0.45, 0]} s={[0.44, 0.03, 0.42]} c={tube} ink={1.5} />
      <M p={[0, 0.48, 0.01]} s={[0.42, 0.04, 0.4]} c={vinyl} ink={2} />
      {[-0.19, 0.19].map((x) => (
        <M key={x} g="cyl8" p={[x, 0.68, -0.2]} s={[0.022, 0.42, 0.022]} c={tube} ink={1.5} />
      ))}
      <M p={[0, 0.8, -0.205]} s={[0.42, 0.18, 0.035]} c={vinyl} ink={2} />
    </group>
  );
};

const TableClutter: React.FC = () => (
  <group>
    {/* case file */}
    <group position={[-0.34, TABLE_Y, 0.12]} rotation={[0, 0.22, 0]}>
      <M p={[0, 0.006, 0]} s={[0.24, 0.012, 0.31]} c="#f4efe2" ink={1.2} cast={false} />
      <mesh position={[0, 0.0125, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} scale={[0.32, 0.25, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", caseFileTex())} attach="material" />
      </mesh>
    </group>
    {/* styrofoam coffee cup */}
    <group position={[0.42, TABLE_Y, 0.2]}>
      <mesh geometry={cupGeo()} material={toon("#f7f5ee")} castShadow receiveShadow>
        <mesh geometry={cupGeo()} material={inkMat(1.5)} />
      </mesh>
      <M g="cyl" p={[0, 0.088, 0]} s={[0.066, 0.004, 0.066]} c="#4a2a18" ink={false} cast={false} />
    </group>
    {/* cassette recorder */}
    <group position={[0.2, TABLE_Y, -0.16]} rotation={[0, -0.25, 0]}>
      <M p={[0, 0.025, 0]} s={[0.2, 0.05, 0.12]} c="#2f3236" ink={1.5} />
      <M p={[-0.03, 0.051, 0.0]} s={[0.1, 0.004, 0.065]} c="#8fa0aa" ink={1} cast={false} />
      {[0.04, 0.06, 0.08].map((x, i) => (
        <M key={x} p={[x, 0.056, 0.03]} s={[0.014, 0.01, 0.022]} c={i === 2 ? "#c03a30" : "#a7acb0"} ink={false} cast={false} />
      ))}
      <M g="sphere" p={[0.07, 0.052, -0.03]} s={[0.006, 0.006, 0.006]} mat={glow("#ff3a2a", 2.2)} ink={false} cast={false} />
    </group>
    {/* pencil */}
    <M g="cyl8" p={[-0.1, TABLE_Y + 0.004, 0.28]} r={[0, 0.6, Math.PI / 2]} s={[0.007, 0.17, 0.007]} c="#f2c230" ink={1} cast={false} />
  </group>
);

const cupGeo = () =>
  customGeo("b_cup", () => {
    const pts = [new THREE.Vector2(0.0001, 0), new THREE.Vector2(0.026, 0), new THREE.Vector2(0.036, 0.09), new THREE.Vector2(0.034, 0.09)];
    return new THREE.LatheGeometry(pts, 20);
  });


// ------------------------------------------------------------------ hanging lamp + light cone
const coneMatCache = new Map<string, THREE.ShaderMaterial>();
function coneMat(color: string, k: number) {
  const key = `${color}|${k}`;
  let m = coneMatCache.get(key);
  if (!m) {
    m = new THREE.ShaderMaterial({
      uniforms: { uCol: { value: new THREE.Color(color).multiplyScalar(k) } },
      vertexShader: `
        varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform vec3 uCol; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main() {
          float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);
          float along = pow(vUv.y, 1.3) * (0.35 + 0.65 * smoothstep(0.0, 0.25, vUv.y));
          gl_FragColor = vec4(uCol * edge * along, 1.0);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    coneMatCache.set(key, m);
  }
  return m;
}

const HangingLamp: React.FC<{ frame: number; spotlight: boolean }> = ({ frame, spotlight }) => {
  const shadeH = 0.2;
  const shadeR = 0.21;
  const coneTop = SHADE_Y + 0.02;
  const coneH = coneTop - TABLE_Y;
  const coneR = spotlight ? 0.36 : 0.62;
  const sway = 0.006 * Math.sin(frame * 0.05);
  const motes = useMemo(() => {
    const r = mulberry32(5150);
    return Array.from({ length: 34 }).map(() => ({
      a: r() * Math.PI * 2,
      rad: Math.sqrt(r()),
      y: r(),
      sp: 0.0012 + r() * 0.002,
      ph: r() * 6,
    }));
  }, []);
  return (
    <group>
      {/* cord + canopy */}
      <M p={[0, WALL_H - 0.02, 0]} g="cyl" s={[0.12, 0.04, 0.12]} c="#e9e9e2" ink={1.5} cast={false} />
      <M g="cyl8" p={[sway * 4, (WALL_H + SHADE_Y + shadeH) / 2, 0]} s={[0.012, WALL_H - SHADE_Y - shadeH, 0.012]} c="#1d1d1f" ink={false} cast={false} />
      <group position={[sway * 2, SHADE_Y, 0]}>
        {/* enamel shade: outside green, inside white */}
        <mesh position={[0, shadeH / 2, 0]} geometry={shadeGeo()} material={toon("#2f5c48", null, { side: THREE.FrontSide, key: "shadeOut" })} castShadow>
          <mesh geometry={shadeGeo()} material={inkMat(2.5)} />
        </mesh>
        <mesh position={[0, shadeH / 2 - 0.002, 0]} geometry={shadeGeo()} material={glow("#fff6e0", spotlight ? 1.4 : 1.1, null, { side: THREE.BackSide })} />
        <M g="cyl" p={[0, shadeH + 0.03, 0]} s={[0.07, 0.07, 0.07]} c="#2a4a3a" ink={1.5} cast={false} />
        {/* bulb */}
        <mesh position={[0, 0.06, 0]} scale={[0.075, 0.09, 0.075]}>
          <sphereGeometry args={[0.5, 16, 12]} />
          <primitive object={glow("#fff3cf", 3.2)} attach="material" />
        </mesh>
        <GlowSprite p={[0, 0.02, 0]} size={spotlight ? 0.55 : 0.7} color="#ffd890" opacity={0.5} />
      </group>
      {/* volumetric cone */}
      <mesh position={[0, coneTop - coneH / 2, 0.01]} renderOrder={6}>
        <cylinderGeometry args={[shadeR * 0.85, coneR, coneH, 40, 1, true]} />
        <primitive object={coneMat(spotlight ? "#ffe6b0" : "#ffe3a8", spotlight ? 0.2 : 0.12)} attach="material" />
      </mesh>
      {/* pool on the table + soft pool on the floor around */}
      <Pool p={[0, TABLE_Y + 0.002, 0.02]} w={spotlight ? 0.85 : 1.4} d={spotlight ? 0.85 : 1.2} color="#ffd890" k={spotlight ? 0.07 : 0.05} />
      {/* dust motes drifting in the beam */}
      {motes.map((m, i) => {
        const y = TABLE_Y + 0.05 + ((m.y + frame * m.sp) % 1) * (coneH - 0.1);
        const rr = (coneR * 0.75 * m.rad * (y - TABLE_Y)) / coneH + 0.03;
        const a = m.a + frame * 0.004 + Math.sin(frame * 0.03 + m.ph) * 0.2;
        const tw = 0.5 + 0.5 * Math.sin(frame * 0.11 + m.ph * 3);
        return (
          <GlowSprite
            key={i}
            p={[Math.cos(a) * rr, y, Math.sin(a) * rr]}
            size={0.008 + 0.006 * tw}
            color="#fff2cc"
            opacity={spotlight ? 0.55 : 0.5}
          />
        );
      })}
    </group>
  );
};

const shadeGeo = () =>
  customGeo("b_shade", () => {
    // open conical industrial shade with a rolled rim
    const pts: THREE.Vector2[] = [];
    pts.push(new THREE.Vector2(0.215, -0.1));
    pts.push(new THREE.Vector2(0.205, -0.085));
    pts.push(new THREE.Vector2(0.15, 0.0));
    pts.push(new THREE.Vector2(0.08, 0.07));
    pts.push(new THREE.Vector2(0.045, 0.1));
    return new THREE.LatheGeometry(pts, 32);
  });

// ------------------------------------------------------------------ AV cart, TV, VCR
const cctvMatCache: { m: THREE.ShaderMaterial | null } = { m: null };
function cctvMat(): THREE.ShaderMaterial {
  if (!cctvMatCache.m) {
    cctvMatCache.m = new THREE.ShaderMaterial({
      uniforms: { map: { value: cctvPictureTex() }, uFrame: { value: 0 }, uK: { value: 1.6 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform sampler2D map; uniform float uFrame; uniform float uK; varying vec2 vUv;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
        void main(){
          vec2 uv = vUv;
          // CRT bulge
          vec2 cc = uv - 0.5;
          uv = 0.5 + cc * (1.0 + 0.06 * dot(cc, cc));
          // tracking wobble
          float line = floor(uv.y * 160.0);
          uv.x += (hash(vec2(line, floor(uFrame))) - 0.5) * 0.006;
          float tear = smoothstep(0.03, 0.0, abs(fract(uv.y - uFrame * 0.011) - 0.5) - 0.44);
          uv.x += tear * 0.02;
          vec3 c = texture2D(map, uv).rgb;
          float g = dot(c, vec3(0.3, 0.59, 0.11));
          c = mix(vec3(g), c, 0.35);
          float n = hash(floor(uv * vec2(260.0, 200.0)) + floor(uFrame) * 1.37);
          c = mix(c, vec3(n), 0.24);
          c *= 0.82 + 0.18 * sin(uv.y * 600.0);
          c *= 1.0 - tear * 0.35;
          float vig = smoothstep(0.75, 0.25, length(cc * vec2(1.0, 1.15)));
          c *= 0.35 + 0.65 * vig;
          c *= vec3(0.86, 0.96, 1.08);
          gl_FragColor = vec4(c * uK, 1.0);
        }`,
      toneMapped: false,
    });
  }
  return cctvMatCache.m;
}

const AVCart: React.FC<{ frame: number; tvOn: boolean; tvK: number; dark: boolean }> = ({ frame, tvOn, tvK }) => {
  const frameC = "#2a2d31";
  const shelfC = "#3a3f44";
  const W = 0.62;
  const D = 0.46;
  const shelves = [0.16, 0.6, 1.0];
  const mat = cctvMat();
  mat.uniforms.uFrame.value = frame;
  mat.uniforms.uK.value = 1.55 * tvK;
  const blink = Math.floor(frame / 15) % 2 === 0;
  return (
    <group position={CART.p} rotation={[0, CART.rotY, 0]}>
      {/* frame + shelves */}
      {[
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ].map(([sx, sz], i) => (
        <group key={i}>
          <M p={[sx * (W / 2 - 0.02), 0.56, sz * (D / 2 - 0.02)]} s={[0.03, 0.94, 0.03]} c={frameC} ink={1.5} />
          <M g="sphere" p={[sx * (W / 2 - 0.03), 0.04, sz * (D / 2 - 0.03)]} s={0.06} c="#151515" ink={1} cast={false} />
          <M p={[sx * (W / 2 - 0.03), 0.08, sz * (D / 2 - 0.03)]} s={[0.03, 0.03, 0.03]} c="#7a7f84" ink={false} cast={false} />
        </group>
      ))}
      {shelves.map((y) => (
        <group key={y}>
          <M p={[0, y, 0]} s={[W, 0.03, D]} c={shelfC} ink={2} />
          <M p={[0, y + 0.03, D / 2 - 0.005]} s={[W, 0.035, 0.01]} c={frameC} ink={1} cast={false} />
        </group>
      ))}
      {/* VCR on the middle shelf */}
      <group position={[0, shelves[1] + 0.015, 0.02]}>
        <M p={[0, 0.045, 0]} s={[0.44, 0.09, 0.32]} c="#202226" ink={1.8} />
        <M p={[-0.07, 0.055, 0.161]} s={[0.2, 0.026, 0.004]} c="#0a0a0c" ink={false} cast={false} />
        <mesh position={[0.13, 0.05, 0.1615]} scale={[0.11, 0.028, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={glow("#ffffff", blink ? 1.8 : 0.25, vcrClockTex())} attach="material" />
        </mesh>
        {[-0.18, -0.15].map((x) => (
          <M key={x} p={[x, 0.025, 0.162]} s={[0.018, 0.01, 0.004]} c="#8a8f94" ink={false} cast={false} />
        ))}
        {/* a VHS tape sticking out on top: "EVIDENCE" */}
        <M p={[0.05, 0.103, -0.02]} s={[0.19, 0.025, 0.105]} c="#121214" ink={1.2} cast={false} />
        <mesh position={[0.05, 0.1165, -0.02]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.15, 0.06, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", signTex("evid", ["EVIDENCE"], "#f2efe4", "#b02a22", 256, 96))} attach="material" />
        </mesh>
      </group>
      {/* TV on top */}
      <group position={[0, shelves[2] + 0.015, -0.01]}>
        <M p={[0, 0.215, 0]} s={[0.54, 0.43, 0.42]} c="#cfc8b6" ink={2.5} />
        <M p={[0, 0.2, -0.27]} s={[0.36, 0.3, 0.14]} c="#bdb6a4" ink={2} />
        {/* bezel + screen */}
        <M p={[0, 0.24, 0.212]} s={[0.46, 0.35, 0.01]} c="#2a2a2c" ink={false} cast={false} />
        <mesh position={[0, TV_SCREEN_LOCAL[1] - (shelves[2] + 0.015), TV_SCREEN_LOCAL[2] - 0.0 + 0.01]} scale={[0.4, 0.3, 1]}>
          <planeGeometry args={[1, 1]} />
          {tvOn ? (
            <primitive object={mat} attach="material" />
          ) : (
            <primitive object={glow("#2b3534", 0.55, offScreenTex())} attach="material" />
          )}
        </mesh>
        {tvOn ? <GlowSprite p={[0, 0.24, 0.32]} size={0.95} color="#9ab8ff" opacity={0.35 * tvK} /> : null}
        {/* control strip */}
        {[0.06, 0.1, 0.14].map((x) => (
          <M key={x} g="cyl8" r={[Math.PI / 2, 0, 0]} p={[0.2 - x * 0.2, 0.035, 0.215]} s={[0.022, 0.01, 0.022]} c="#5a5650" ink={false} cast={false} />
        ))}
        <M g="sphere" p={[-0.21, 0.035, 0.213]} s={0.012} mat={glow("#ff4a3a", tvOn ? 2.2 : 0.4)} ink={false} cast={false} />
        {/* rabbit ears */}
        <M g="sphere" p={[0, 0.44, -0.05]} s={[0.07, 0.035, 0.07]} c="#222" ink={1} cast={false} />
        <M g="cyl8" p={[-0.09, 0.6, -0.05]} r={[0, 0, 0.55]} s={[0.006, 0.36, 0.006]} c="#b8bcc0" ink={1} cast={false} />
        <M g="cyl8" p={[0.11, 0.59, -0.05]} r={[0, 0, -0.65]} s={[0.006, 0.34, 0.006]} c="#b8bcc0" ink={1} cast={false} />
      </group>
      {/* dangling cable */}
      <M g="cyl8" p={[0.2, 0.55, -D / 2 - 0.02]} r={[0.1, 0, 0.05]} s={[0.012, 0.95, 0.012]} c="#141414" ink={false} cast={false} />
      {tvOn ? <Pool p={[0, shelves[1] + 0.017, 0.3]} w={0.6} d={0.4} color="#9ab8ff" k={0.12} /> : null}
    </group>
  );
};

const offScreenTex = () =>
  canvasTex(
    "b_offscreen",
    128,
    96,
    (c, w, h) => {
      const g = c.createRadialGradient(w * 0.4, h * 0.35, 4, w / 2, h / 2, w * 0.7);
      g.addColorStop(0, "#5c6c6a");
      g.addColorStop(1, "#1a2120");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "rgba(255,255,255,0.18)";
      c.beginPath();
      c.moveTo(w * 0.1, h * 0.9);
      c.lineTo(w * 0.25, h * 0.9);
      c.lineTo(w * 0.55, h * 0.1);
      c.lineTo(w * 0.42, h * 0.1);
      c.fill();
    },
    false,
  );
