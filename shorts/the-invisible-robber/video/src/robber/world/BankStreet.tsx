// Sunny 1995 Pittsburgh street with the stone bank facade (z=0, facing +Z, x -5.6..5.6).
// Street runs along X (road z 5.4..12.4). West: brick shops. East: a small riverfront plaza, then the
// river, the yellow steel arch bridge and green hills (see BridgeA.tsx). Hero camera looks east (+X).
// bank1 "THREE RIVERS SAVINGS": cream limestone, fluted columns, pediment.
// bank2 "ALLEGHENY TRUST": rosy granite, square pilasters, flat attic with a clock, navy awning.
import React, { useMemo } from "react";
import * as THREE from "three";
import { EnableShadows, M, toon, glow, boxUV, planeUV, gableGeo, Inst, InstItem, NoCast, mulberry32 } from "./toon";
import { SkyDome, StreetLamp, Tree, Hydrant, TrashBin, GlowSprite } from "./props";
import { rep, asphaltTex, slabTex, brickTex, grassTex, clockFaceTex, canvasTex } from "./paint";
import { ashlarTex, friezeTex, doorHoursTex, shopSignTex, shopWindowTex, upperWindowTex } from "./paintA";
import { NewsBox, Sedan90, Cumulus, PottedPlant } from "./propsA";
import { Bridge, RiverVista, RIVER_Y } from "./BridgeA";
import { BANKST } from "./anchors";

export type BankStreetProps = { variant: "bank1" | "bank2"; frame: number };

const ROAD_Y = -0.14;
const ROAD_Z0 = 5.4;
const ROAD_Z1 = 12.4;
const WALK_Z1 = 5.25;
const BANK_X = 5.6;
const BANK_H = 8.6;
const LAND_Y = 0.45;
const PLAZA_X1 = 36;

type Look = {
  name: string;
  stone: string;
  stoneDark: string;
  trim: string;
  door: string;
  accent: string;
  pilasters: boolean;
};
const LOOKS: Record<BankStreetProps["variant"], Look> = {
  bank1: {
    name: "THREE RIVERS SAVINGS",
    stone: "#efe4cc",
    stoneDark: "#b9ab92",
    trim: "#fbf3e2",
    door: "#8a5a22",
    accent: "#1f6b4a",
    pilasters: false,
  },
  bank2: {
    name: "ALLEGHENY TRUST",
    stone: "#e9b9a4",
    stoneDark: "#a8766a",
    trim: "#f6e6dc",
    door: "#2b3f7a",
    accent: "#27458a",
    pilasters: true,
  },
};

export const BankStreet: React.FC<BankStreetProps> = ({ variant, frame }) => {
  const L = LOOKS[variant];
  return (
    <group>
      <EnableShadows />
      <SkyDome top="#2f8cff" horizon="#cdeeff" radius={170} />
      <color attach="background" args={["#cdeeff"]} />
      <fog attach="fog" args={["#d4ecff", 70, 380]} />
      <Cumulus seed={21} count={16} y={38} dist={150} />
      <hemisphereLight args={["#f4f8ff", "#a8946e", 1.7]} />
      <SunLight />
      <pointLight position={[0, 4, 6]} color="#fff2dc" intensity={2.2} distance={10} decay={1.2} />

      <Ground />
      <BankFacade L={L} frame={frame} />
      <WestBlocks variant={variant} />
      <AcrossStreet />
      <Plaza />
      <StreetProps variant={variant} />
      <Bridge />
      <RiverVista frame={frame} />
    </group>
  );
};

// ------------------------------------------------------------------ lights
const SunLight: React.FC = () => {
  const light = useMemo(() => {
    const l = new THREE.DirectionalLight("#fff2d6", 2.6);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    const c = l.shadow.camera;
    c.left = -22;
    c.right = 22;
    c.top = 20;
    c.bottom = -20;
    c.near = 1;
    c.far = 90;
    l.shadow.bias = -0.0006;
    l.shadow.normalBias = 0.03;
    return l;
  }, []);
  return (
    <>
      <primitive object={light} position={[-22, 34, 30]} />
      <primitive object={light.target} position={[2, 0, 3]} />
    </>
  );
};

// ------------------------------------------------------------------ ground
const Ground: React.FC = () => {
  const walk = toon("#e6dfd2", rep(slabTex(), 1 / 1.5, 1 / 1.5));
  const road = toon("#7c7f8a", rep(asphaltTex(), 0.25, 0.25));
  const curb = toon("#d6cfc2");
  const dashes = useMemo(() => {
    const out: InstItem[] = [];
    for (let x = -60; x < PLAZA_X1 - 4; x += 3.2) {
      out.push({ p: [x, ROAD_Y + 0.006, (ROAD_Z0 + ROAD_Z1) / 2 - 0.12], s: [1.8, 0.01, 0.12] });
      out.push({ p: [x, ROAD_Y + 0.006, (ROAD_Z0 + ROAD_Z1) / 2 + 0.12], s: [1.8, 0.01, 0.12] });
    }
    return out;
  }, []);
  const cross = useMemo(() => {
    const out: InstItem[] = [];
    for (let z = ROAD_Z0 + 0.4; z < ROAD_Z1; z += 0.9) out.push({ p: [-7.2, ROAD_Y + 0.007, z], s: [2.4, 0.01, 0.5] });
    return out;
  }, []);
  return (
    <group>
      <mesh geometry={planeUV(100, WALK_Z1 + 20)} material={walk} rotation={[-Math.PI / 2, 0, 0]} position={[-14, 0, (WALK_Z1 - 20) / 2]} receiveShadow />
      <M g={boxUV(100, 0.2, 0.2)} p={[-14, -0.07, WALK_Z1 + 0.05]} mat={curb} ink={false} />
      <mesh geometry={planeUV(100, ROAD_Z1 - ROAD_Z0 + 0.6)} material={road} rotation={[-Math.PI / 2, 0, 0]} position={[-14, ROAD_Y, (ROAD_Z0 + ROAD_Z1) / 2]} receiveShadow />
      <Inst items={dashes} mat={glow("#ffd21f", 1)} ink={false} cast={false} />
      <Inst items={cross} mat={glow("#f4f1e8", 1)} ink={false} cast={false} />
      {/* far sidewalk */}
      <mesh geometry={planeUV(100, 4)} material={walk} rotation={[-Math.PI / 2, 0, 0]} position={[-14, 0, ROAD_Z1 + 2.2]} receiveShadow />
      <M g={boxUV(100, 0.2, 0.2)} p={[-14, -0.07, ROAD_Z1 + 0.15]} mat={curb} ink={false} />
    </group>
  );
};

// ------------------------------------------------------------------ the bank
const BankFacade: React.FC<{ L: Look; frame: number }> = ({ L }) => {
  const stone = toon(L.stone, rep(ashlarTex(), 0.5, 1));
  const stoneDark = toon(L.stoneDark, rep(ashlarTex(), 0.5, 1));
  const trim = L.trim;
  const cols = L.pilasters ? [-4.6, -2.0, 2.0, 4.6] : [-3.6, -1.25, 1.25, 3.6];
  const colZ = L.pilasters ? 0.18 : 0.62;
  const colH = 6.7;
  const entTop = LAND_Y + colH;
  return (
    <group>
      {/* body */}
      <M g={boxUV(BANK_X * 2, BANK_H, 14)} p={[0, BANK_H / 2, -7]} mat={stone} ink={2.5} />
      <M g={boxUV(BANK_X * 2 + 0.1, 1.1, 14.1)} p={[0, 0.55, -7]} mat={stoneDark} ink={2} />
      {/* steps + landing */}
      <M g={boxUV(9.6, LAND_Y, 1.05)} p={[0, LAND_Y / 2, 0.52]} mat={stoneDark} ink={2} />
      <M g={boxUV(9.6, 0.3, 0.42)} p={[0, 0.15, 1.25]} mat={stone} ink={2} />
      <M g={boxUV(9.6, 0.15, 0.42)} p={[0, 0.075, 1.67]} mat={stone} ink={2} />
      {/* cheek blocks with brass lamp posts */}
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <M g={boxUV(0.6, 0.9, 1.9)} p={[sd * 5.1, 0.45, 0.95]} mat={stoneDark} ink={2} />
          <M g="cyl8" p={[sd * 5.1, 1.6, 1.4]} s={[0.12, 1.4, 0.12]} c="#2a2a30" ink={1.5} />
          <M g="sphere" p={[sd * 5.1, 2.45, 1.4]} s={0.42} mat={glow("#fff4dc", 1.05)} ink={2} />
          <M g="cone8" p={[sd * 5.1, 2.72, 1.4]} s={[0.3, 0.16, 0.3]} c="#2a2a30" ink={1.5} />
        </group>
      ))}
      {/* doors: bronze frame, glass with warm interior, transom grille */}
      <group position={[0, LAND_Y, 0.02]}>
        <M p={[0, 1.75, 0.02]} s={[2.5, 3.6, 0.12]} c={L.door} ink={2.5} />
        {[-0.5, 0.5].map((x) => (
          <group key={x}>
            <mesh position={[x, 1.45, 0.09]} scale={[0.82, 2.5, 1]}>
              <planeGeometry args={[1, 1]} />
              <primitive object={glow("#ffd9a0", 0.95, interiorTex())} attach="material" />
            </mesh>
            <M g="cyl8" p={[x * 0.55, 1.4, 0.18]} s={[0.05, 0.8, 0.05]} c="#e0b13a" ink={1.5} />
          </group>
        ))}
        <M p={[0, 1.45, 0.1]} s={[0.08, 2.6, 0.04]} c={L.door} ink={1.5} />
        <mesh position={[0.5, 1.75, 0.1]} scale={[0.62, 0.62, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={glow("#ffffff", 1, doorHoursTex(L.accent), { transparent: true })} attach="material" />
        </mesh>
        <M p={[0, 3.12, 0.1]} s={[2.2, 0.5, 0.04]} c="#e0b13a" ink={1.5} />
        {/* door surround */}
        <M p={[0, 3.75, 0.06]} s={[3.1, 0.35, 0.3]} c={trim} ink={2} />
        <M p={[-1.4, 1.75, 0.06]} s={[0.3, 3.6, 0.24]} c={trim} ink={2} />
        <M p={[1.4, 1.75, 0.06]} s={[0.3, 3.6, 0.24]} c={trim} ink={2} />
      </group>
      {/* tall windows with bronze grilles */}
      {(L.pilasters ? [-3.3, 3.3] : [-2.42, 2.42, -4.75, 4.75]).map((x) => (
        <group key={x} position={[x, 0, 0.02]}>
          <M p={[0, 4.0, 0.03]} s={[1.3, 4.6, 0.08]} c={trim} ink={2} />
          <mesh position={[0, 4.0, 0.08]} scale={[1.05, 4.3, 1]}>
            <planeGeometry args={[1, 1]} />
            <primitive object={toon("#ffffff", upperWindowTex(Math.round(x * 10) + 50))} attach="material" />
          </mesh>
          {[-0.26, 0, 0.26].map((dx) => (
            <M key={dx} p={[dx, 4.0, 0.1]} s={[0.04, 4.3, 0.03]} c="#5a4a2a" ink={false} />
          ))}
          <M p={[0, 6.45, 0.12]} s={[0.3, 0.4, 0.18]} c={trim} ink={2} />
          <M p={[0, 1.65, 0.12]} s={[1.5, 0.12, 0.25]} c={trim} ink={2} />
        </group>
      ))}
      {/* columns / pilasters */}
      {cols.map((x) => (
        <group key={x} position={[x, LAND_Y, colZ]}>
          <M p={[0, 0.2, 0]} s={[1.0, 0.4, 1.0]} c={trim} ink={2} />
          {L.pilasters ? (
            <M p={[0, colH / 2, 0]} s={[0.8, colH - 0.6, 0.36]} c={trim} ink={2.5} />
          ) : (
            <>
              <M g="cyl" p={[0, colH / 2, 0]} s={[0.78, colH - 0.6, 0.78]} c={trim} ink={2.5} />
              <Flutes h={colH - 0.8} />
            </>
          )}
          {/* capital with volutes */}
          <M p={[0, colH - 0.2, 0]} s={[1.05, 0.35, 1.05]} c={trim} ink={2} />
          {!L.pilasters
            ? [-1, 1].map((sd) => <M key={sd} g="cyl8" p={[sd * 0.48, colH - 0.35, 0]} r={[Math.PI / 2, 0, 0]} s={[0.26, 0.9, 0.26]} c={trim} ink={1.5} />)
            : null}
        </group>
      ))}
      {/* entablature with the carved name */}
      <M p={[0, entTop + 0.25, 0.55]} s={[10.2, 0.5, 1.2]} c={trim} ink={2.5} />
      <M p={[0, entTop + 0.95, 0.55]} s={[10.2, 0.9, 1.15]} mat={stone} ink={2} />
      <mesh position={[0, entTop + 0.95, 1.13]} scale={[8.6, 0.72, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", friezeTex(L.name, L.stone, `frieze_${L.name}`))} attach="material" />
      </mesh>
      <M p={[0, entTop + 1.55, 0.6]} s={[10.8, 0.3, 1.45]} c={trim} ink={2.5} />
      {/* portico ceiling */}
      <M p={[0, entTop + 0.02, 0.55]} s={[10, 0.04, 1.1]} c={L.stoneDark} ink={false} />
      {/* crown: pediment (bank1) or attic with clock (bank2) */}
      {!L.pilasters ? (
        <group position={[0, entTop + 1.7, 1.25]}>
          <M g={gableGeo(10.8, 2.3, 1.5)} p={[0, 0, 0]} c={trim} ink={2.5} />
          <M g={gableGeo(9.2, 1.75, 1.4)} p={[0, 0.2, 0.05]} c={L.stone} ink={1.5} />
          {/* eagle-ish medallion */}
          <M g="cyl" p={[0, 0.8, 0.12]} r={[Math.PI / 2, 0, 0]} s={[0.9, 0.12, 0.9]} c="#e0b13a" ink={2} />
          <M g="cyl" p={[0, 0.8, 0.19]} r={[Math.PI / 2, 0, 0]} s={[0.6, 0.04, 0.6]} c={L.accent} ink={1} />
        </group>
      ) : (
        <group position={[0, entTop + 1.7, 0.4]}>
          <M p={[0, 0.9, 0]} s={[10.6, 1.8, 0.9]} mat={stone} ink={2.5} />
          <M p={[0, 1.85, 0.05]} s={[10.9, 0.18, 1.05]} c={trim} ink={2} />
          <M g="cyl" p={[0, 0.95, 0.48]} r={[Math.PI / 2, 0, 0]} s={[1.5, 0.12, 1.5]} c="#e0b13a" ink={2.5} />
          <mesh position={[0, 0.95, 0.55]}>
            <circleGeometry args={[0.66, 32]} />
            <primitive object={toon("#ffffff", clockFaceTex("bank2ExtClock", "#27458a", "#fbf6ea"))} attach="material" />
          </mesh>
          <M p={[0.12, 1.05, 0.57]} r={[0, 0, -0.9]} s={[0.04, 0.4, 0.01]} c="#1a1418" ink={false} />
          <M p={[-0.06, 1.12, 0.58]} r={[0, 0, 0.3]} s={[0.03, 0.5, 0.01]} c="#1a1418" ink={false} />
        </group>
      )}
      {/* main cornice */}
      <M p={[0, BANK_H + 0.12, -6.8]} s={[BANK_X * 2 + 0.5, 0.25, 14.6]} c={trim} ink={2.5} />
      {/* bank2: navy awning band over the door */}
      {L.pilasters ? <M p={[0, LAND_Y + 4.25, 0.6]} r={[0.35, 0, 0]} s={[3.0, 0.08, 1.2]} c={L.accent} ink={2} /> : null}
      {/* flag on an angled pole */}
      <group position={[BANK_X - 0.4, 6.0, 0.05]} rotation={[0.75, 0, 0]}>
        <M g="cyl8" p={[0, 1.4, 0]} s={[0.07, 2.8, 0.07]} c="#d9dce4" ink={1.5} />
        <M g="sphere" p={[0, 2.82, 0]} s={0.14} c="#e0b13a" ink={1.5} />
        <mesh position={[0.82, 2.25, 0]} rotation={[0, 0, 0]} scale={[1.6, 1.0, 1]}>
          <planeGeometry args={[1, 1, 8, 1]} />
          <primitive object={toon("#ffffff", flagTex(), { side: THREE.DoubleSide })} attach="material" />
        </mesh>
      </group>
      {/* planters on the landing */}
      <PottedPlant p={[-2.4, LAND_Y, 0.55]} kind={0} s={1.1} pot={L.stoneDark} seed={31} />
      <PottedPlant p={[2.4, LAND_Y, 0.55]} kind={0} s={1.1} pot={L.stoneDark} seed={32} />
    </group>
  );
};

const Flutes: React.FC<{ h: number }> = ({ h }) => {
  const items = useMemo(() => {
    const out: InstItem[] = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3;
      out.push({ p: [Math.cos(a) * 0.38, 3.35, Math.sin(a) * 0.38], s: [0.035, h, 0.035] });
    }
    return out;
  }, [h]);
  return <Inst items={items} g="cyl8" c="#e4d8c0" ink={false} />;
};

// ------------------------------------------------------------------ neighbours
type Shop = { x0: number; x1: number; h: number; wall: string; brick: boolean; sign: string; signBg: string; signFg: string; awning: string; floors: number };

const ShopBlock: React.FC<{ s: Shop; seed: number }> = ({ s, seed }) => {
  const w = s.x1 - s.x0;
  const cx = (s.x0 + s.x1) / 2;
  const mat = s.brick ? toon("#ffffff", rep(brickTex(), 1, 1)) : toon(s.wall, rep(slabTex(), 0.5, 0.5));
  const wins = useMemo(() => {
    const out: { x: number; y: number; k: number }[] = [];
    const n = Math.max(2, Math.floor(w / 2.1));
    for (let f = 1; f < s.floors; f++)
      for (let i = 0; i < n; i++) out.push({ x: s.x0 + (w / n) * (i + 0.5), y: 3.9 + (f - 1) * 3.0, k: seed * 10 + f * 3 + i });
    return out;
  }, [s, seed, w]);
  return (
    <group>
      <M g={boxUV(w, s.h, 12)} p={[cx, s.h / 2, -6 + 0.25]} mat={mat} ink={2} />
      <M p={[cx, s.h + 0.15, 0.35]} s={[w + 0.2, 0.3, 0.5]} c="#f1e6cc" ink={2} />
      {/* storefront */}
      <M p={[cx, 1.5, 0.28]} s={[w - 0.4, 3.0, 0.06]} c="#2a2a30" ink={2} />
      <mesh position={[cx - w * 0.18, 1.35, 0.32]} scale={[w * 0.5, 2.1, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", shopWindowTex(seed))} attach="material" />
      </mesh>
      <M p={[cx + w * 0.28, 1.15, 0.32]} s={[1.0, 2.2, 0.04]} c="#7a4a26" ink={1.5} />
      <mesh position={[cx, 2.75, 0.34]} scale={[w - 0.8, 0.55, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", shopSignTex(s.sign, s.signBg, s.signFg))} attach="material" />
      </mesh>
      {/* awning */}
      <M p={[cx, 3.25, 0.85]} r={[0.45, 0, 0]} s={[w - 0.3, 0.06, 1.3]} c={s.awning} ink={2} />
      {wins.map((wv, i) => (
        <group key={i} position={[wv.x, wv.y, 0.26]}>
          <M p={[0, 0, 0]} s={[1.1, 1.75, 0.06]} c="#f1e6cc" ink={1.5} />
          <mesh position={[0, 0, 0.04]} scale={[0.9, 1.55, 1]}>
            <planeGeometry args={[1, 1]} />
            <primitive object={toon("#ffffff", upperWindowTex(wv.k))} attach="material" />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const WestBlocks: React.FC<{ variant: "bank1" | "bank2" }> = ({ variant }) => {
  const b2 = variant === "bank2";
  const shops: Shop[] = [
    { x0: -14.4, x1: -6.0, h: 12.2, wall: "#c86a4a", brick: true, sign: b2 ? "PHARMACY" : "VIDEO RENTAL", signBg: b2 ? "#2e7d32" : "#1e5aa8", signFg: "#ffe14d", awning: b2 ? "#2e7d32" : "#1e88e5", floors: 4 },
    { x0: -23.5, x1: -14.6, h: 9.2, wall: "#e9c27a", brick: false, sign: b2 ? "BAKERY" : "DINER", signBg: b2 ? "#8e3b9a" : "#d62828", signFg: "#ffffff", awning: b2 ? "#f48fb1" : "#e53935", floors: 3 },
    { x0: -34, x1: -23.7, h: 13.5, wall: "#9ab8d8", brick: false, sign: "HARDWARE", signBg: "#ff8f00", signFg: "#1a1a1a", awning: "#ff8f00", floors: 4 },
  ];
  return (
    <group>
      {/* alley gap filler */}
      <M p={[-5.8, 4, -6]} s={[0.4, 8, 12]} c="#7a6a5a" ink={false} />
      {shops.map((s, i) => (
        <ShopBlock key={i} s={s} seed={i + (b2 ? 10 : 0)} />
      ))}
    </group>
  );
};

const AcrossStreet: React.FC = () => {
  const blocks = useMemo(() => {
    const r = mulberry32(919);
    const cols = ["#d9a184", "#c8664a", "#e9d39a", "#8fb38a", "#b8b0d8", "#e7a77b"];
    const out: { x: number; w: number; h: number; c: string }[] = [];
    let x = -40;
    while (x < 26) {
      const w = 7 + r() * 6;
      out.push({ x: x + w / 2, w, h: 7 + r() * 9, c: cols[Math.floor(r() * cols.length)] });
      x += w + 0.3;
    }
    return out;
  }, []);
  return (
    <NoCast>
      {blocks.map((b, i) => (
        <group key={i}>
          <M p={[b.x, b.h / 2, ROAD_Z1 + 10]} s={[b.w, b.h, 12]} c={b.c} ink={2} />
          {[2.2, 5.2, 8.2].filter((y) => y < b.h - 1).map((y) =>
            [-0.3, 0, 0.3].map((k) => (
              <M key={`${y}${k}`} p={[b.x + k * b.w, y, ROAD_Z1 + 3.95]} s={[1.0, 1.4, 0.05]} c="#5d88b0" ink={1} />
            )),
          )}
        </group>
      ))}
    </NoCast>
  );
};

/** Riverfront plaza east of the bank: grass beds, trees, bench, railing and retaining wall. */
const Plaza: React.FC = () => {
  const grass = toon("#6fb64e", rep(grassTex("#6fb64e", "plazaGrass"), 0.5, 0.5));
  const rails = useMemo(() => {
    const out: InstItem[] = [];
    for (let z = -14; z <= 26; z += 0.5) out.push({ p: [PLAZA_X1, 0.55, z], s: [0.05, 1.1, 0.05] });
    return out;
  }, []);
  return (
    <group>
      {/* plaza paving east of the bank, behind the sidewalk */}
      <mesh geometry={planeUV(PLAZA_X1 - BANK_X, 22)} rotation={[-Math.PI / 2, 0, 0]} position={[(PLAZA_X1 + BANK_X) / 2, 0.001, -11 + 0.0]} receiveShadow>
        <primitive object={toon("#e6dfd2", rep(slabTex(), 1 / 1.5, 1 / 1.5))} attach="material" />
      </mesh>
      {/* road end: plaza continues across */}
      <mesh geometry={planeUV(4, ROAD_Z1 - ROAD_Z0 + 12)} rotation={[-Math.PI / 2, 0, 0]} position={[PLAZA_X1 - 2, 0.002, (ROAD_Z0 + ROAD_Z1) / 2 + 2]} receiveShadow>
        <primitive object={toon("#e6dfd2", rep(slabTex(), 1 / 1.5, 1 / 1.5))} attach="material" />
      </mesh>
      <M p={[PLAZA_X1 - 4.1, -0.05, (ROAD_Z0 + ROAD_Z1) / 2]} s={[0.2, 0.2, ROAD_Z1 - ROAD_Z0 + 0.4]} c="#d6cfc2" ink={false} />
      <M p={[14, 0.15, -5.5]} s={[10, 0.3, 4]} mat={grass} ink={1.5} />
      <M p={[26, 0.15, -6.5]} s={[8, 0.3, 5]} mat={grass} ink={1.5} />
      <NoCast>
        <Tree p={[12, 0.3, -6.2]} s={0.9} seed={21} colors={["#4fa34a", "#6cbf55", "#3f8f45"]} />
        <Tree p={[27, 0.3, -7.2]} s={1.0} seed={23} colors={["#4fa34a", "#6cbf55", "#3f8f45"]} />
      </NoCast>
      {/* bench facing the river */}
      <group position={[31, 0, 1.5]} rotation={[0, -Math.PI / 2, 0]}>
        <M p={[0, 0.45, 0]} s={[1.8, 0.08, 0.45]} c="#2e7d32" ink={2} />
        <M p={[0, 0.8, -0.2]} s={[1.8, 0.4, 0.06]} c="#2e7d32" ink={2} />
        {[-0.75, 0.75].map((x) => (
          <M key={x} p={[x, 0.22, 0]} s={[0.08, 0.44, 0.4]} c="#2a2a30" ink={1.5} />
        ))}
      </group>
      {/* railing + top rail */}
      <Inst items={rails} c="#2a2a30" ink={false} />
      <M p={[PLAZA_X1, 1.1, 6]} s={[0.1, 0.1, 40]} c="#2a2a30" ink={1.5} />
      {/* retaining wall down to the river */}
      <M p={[PLAZA_X1 + 0.5, (RIVER_Y + 0) / 2 - 0.2, 6]} s={[1, Math.abs(RIVER_Y) + 0.4, 160]} c="#cbbfa8" ink={1.5} cast={false} />
      <mesh position={[PLAZA_X1 - 10, -0.02, -40]} rotation={[-Math.PI / 2, 0, 0]} scale={[60, 50, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#6fb64e", rep(grassTex("#6fb64e", "plazaGrass"), 0.25, 0.25))} attach="material" />
      </mesh>
    </group>
  );
};

const StreetProps: React.FC<{ variant: "bank1" | "bank2" }> = ({ variant }) => {
  const b2 = variant === "bank2";
  return (
    <group>
      <NewsBox p={BANKST.newsBox} rotY={0.15} />
      <StreetLamp p={BANKST.lamp} on={false} color="#fff2c8" />
      <StreetLamp p={[-11, 0, 4.7]} on={false} color="#fff2c8" />
      <StreetLamp p={[20, 0, 4.7]} on={false} color="#fff2c8" />
      <Hydrant p={[6.4, 0, 4.7]} />
      <TrashBin p={[-5.0, 0, 4.6]} c="#2e7d32" />
      {/* blue mailbox */}
      <group position={[-6.4, 0, 4.5]}>
        <M p={[0, 0.5, 0]} s={[0.5, 1.0, 0.5]} c="#1d4fa8" ink={2} />
        <M g="cyl" p={[0, 1.0, 0]} r={[0, 0, Math.PI / 2]} s={[0.5, 0.5, 0.5]} c="#1d4fa8" ink={2} />
        <M p={[0, 0.85, 0.26]} s={[0.3, 0.06, 0.02]} c="#c9ccd6" ink={false} />
      </group>
      {/* payphone (1995!) */}
      <group position={[-8.6, 0, 4.6]}>
        <M p={[0, 1.2, 0]} s={[0.1, 2.4, 0.1]} c="#c9ccd6" ink={1.5} />
        <M p={[0, 1.55, 0.12]} s={[0.55, 0.75, 0.25]} c="#c9ccd6" ink={2} />
        <M p={[0, 1.55, 0.25]} s={[0.36, 0.5, 0.02]} c="#2a2a30" ink={1} />
        <M p={[0, 2.25, 0.12]} s={[0.6, 0.18, 0.3]} c="#1e5aa8" ink={2} />
      </group>
      {/* street trees in grates */}
      <NoCast>
        <Tree p={[-9.8, 0, 4.4]} s={0.75} seed={41} colors={["#5fae4a", "#77c057", "#4d9743"]} />
        <Tree p={[11.5, 0, 4.4]} s={0.8} seed={43} colors={["#5fae4a", "#77c057", "#4d9743"]} />
      </NoCast>
      {/* parked 90s cars */}
      <Sedan90 p={[-8.2, ROAD_Y, ROAD_Z0 + 1.15]} rotY={0} c={b2 ? "#f4a261" : "#c0392b"} />
      <Sedan90 p={[9.8, ROAD_Y, ROAD_Z0 + 1.15]} rotY={0} c={b2 ? "#6c5ce7" : "#2a9d8f"} />
      <Sedan90 p={[-2, ROAD_Y, ROAD_Z1 - 1.3]} rotY={Math.PI} c={b2 ? "#e9c46a" : "#264653"} />
      {/* sunlit halos on the brass lamp globes */}
      <GlowSprite p={[-5.1, 2.45, 1.45]} size={0.6} color="#fff6dc" opacity={0.25} />
      <GlowSprite p={[5.1, 2.45, 1.45]} size={0.6} color="#fff6dc" opacity={0.25} />
    </group>
  );
};

// ------------------------------------------------------------------ local textures
const interiorTex = () =>
  canvasTex(
    "bankInteriorThroughDoor",
    128,
    256,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#5a3a20");
      g.addColorStop(0.6, "#b8865a");
      g.addColorStop(1, "#e9d2a8");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "rgba(255,240,200,0.9)";
      c.beginPath();
      c.arc(w * 0.5, h * 0.2, 14, 0, 7);
      c.fill();
      c.fillStyle = "rgba(40,20,10,0.5)";
      c.fillRect(0, h * 0.55, w, 10);
      c.fillStyle = "rgba(255,255,255,0.35)";
      c.beginPath();
      c.moveTo(w * 0.1, 0);
      c.lineTo(w * 0.35, 0);
      c.lineTo(w * 0.05, h);
      c.lineTo(-w * 0.2, h);
      c.fill();
    },
    false,
  );

const flagTex = () =>
  canvasTex(
    "usFlagA",
    256,
    160,
    (c, w, h) => {
      for (let i = 0; i < 13; i++) {
        c.fillStyle = i % 2 ? "#ffffff" : "#c8102e";
        c.fillRect(0, (i * h) / 13, w, h / 13 + 1);
      }
      c.fillStyle = "#1f3a8a";
      c.fillRect(0, 0, w * 0.42, (h * 7) / 13);
      c.fillStyle = "#ffffff";
      for (let r = 0; r < 5; r++)
        for (let k = 0; k < 6; k++) {
          c.beginPath();
          c.arc(10 + k * 17 + (r % 2) * 8, 9 + r * 16, 2.6, 0, 7);
          c.fill();
        }
    },
    false,
  );
