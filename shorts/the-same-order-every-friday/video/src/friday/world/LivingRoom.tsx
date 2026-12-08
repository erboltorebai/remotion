// Harold's living room: table at the origin, window in the back wall (z=-3), front door on the left wall.
import React, { useMemo } from "react";
import * as THREE from "three";
import {
  EnableShadows,
  M,
  V3,
  toon,
  glow,
  boxUV,
  planeUV,
  mulberry32,
} from "./toon";
import {
  Chair,
  Table,
  Plate,
  PizzaBox,
  GlowSprite,
  Pool,
  Rain,
  Snow,
  Bush,
} from "./props";
import {
  rep,
  canvasTex,
  wallpaperTex,
  plankTex,
  rugTex,
  tableclothTex,
  clockFaceTex,
  pictureTex,
  booksTex,
  doorPanelTex,
  glowSpriteTex,
} from "./paint";

export type LivingProps = {
  variant: "warm" | "dim" | "golden";
  season: "rain" | "snow" | "spring" | "golden";
  frame: number;
  slicesLeft?: number;
  phoneOffHook?: boolean;
};

const WALL_H = 2.9;
const BACK_Z = -3;
const WIN = { x: 0, w: 1.7, sill: 0.88, top: 2.38 };

type Look = {
  hemiSky: string;
  hemiGround: string;
  hemiK: number;
  ambient: string;
  ambientK: number;
  lampsOn: boolean;
  fog: string;
  bg: string;
};
const LOOKS: Record<LivingProps["variant"], Look> = {
  warm: {
    hemiSky: "#ffe1bd",
    hemiGround: "#6e4a3c",
    hemiK: 0.85,
    ambient: "#ffd6a8",
    ambientK: 0.25,
    lampsOn: true,
    fog: "#2a1c1a",
    bg: "#1b1312",
  },
  dim: {
    hemiSky: "#56659e",
    hemiGround: "#1c1a2c",
    hemiK: 0.55,
    ambient: "#4a5585",
    ambientK: 0.2,
    lampsOn: false,
    fog: "#121528",
    bg: "#0c0e1a",
  },
  golden: {
    hemiSky: "#ffd49c",
    hemiGround: "#7a4636",
    hemiK: 1.0,
    ambient: "#ffc68a",
    ambientK: 0.35,
    lampsOn: true,
    fog: "#3a2418",
    bg: "#24160f",
  },
};

export const LivingRoom: React.FC<LivingProps> = ({
  variant,
  season,
  frame,
  slicesLeft = 6,
  phoneOffHook = false,
}) => {
  const L = LOOKS[variant];
  const wp = toon("#ffffff", rep(wallpaperTex(), 2, 2));
  const floorMat = toon(
    "#ffffff",
    rep(plankTex("#8c6142", "plankLiving"), 1, 1),
  );
  // light through the window, by variant/season
  const winLight: { color: string; k: number; from: V3 } | null =
    variant === "dim"
      ? { color: "#8fa6ff", k: 1.6, from: [-1.6, 5.2, -9] }
      : variant === "golden" || season === "golden"
        ? { color: "#ffa552", k: 2.6, from: [-2.2, 3.6, -9] }
        : season === "spring"
          ? { color: "#fff0d2", k: 2.0, from: [-2.4, 6, -9] }
          : null;

  return (
    <group>
      <EnableShadows />
      <color attach="background" args={[L.bg]} />
      <fog attach="fog" args={[L.fog, 9, 32]} />
      <hemisphereLight args={[L.hemiSky, L.hemiGround, L.hemiK]} />
      <ambientLight color={L.ambient} intensity={L.ambientK} />
      {winLight ? <WindowSun {...winLight} /> : null}
      {L.lampsOn ? (
        <>
          <PendantLight shadow={!winLight} k={variant === "golden" ? 10 : 22} />
          <pointLight
            position={[-3.35, 1.55, -2.25]}
            color="#ffb764"
            intensity={variant === "golden" ? 2 : 4.5}
            distance={4.5}
            decay={1.5}
          />
        </>
      ) : null}
      {variant === "dim" ? (
        <>
          <pointLight
            position={[0, 1.6, -2.2]}
            color="#7f95e6"
            intensity={2.2}
            distance={5}
            decay={1.4}
          />
          <pointLight
            position={[-2.0, 1.7, -0.7]}
            color="#8aa0f0"
            intensity={4}
            distance={3.2}
            decay={1.3}
          />
        </>
      ) : null}

      {/* ---------- room shell ---------- */}
      <mesh
        geometry={planeUV(8, 8.5)}
        material={floorMat}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 1.25]}
        receiveShadow
      />
      {/* back wall around window */}
      <BackWall wp={wp} />
      {/* side walls */}
      <mesh
        geometry={planeUV(8.5, WALL_H)}
        material={wp}
        position={[-4, WALL_H / 2, 1.25]}
        rotation={[0, Math.PI / 2, 0]}
        receiveShadow
      />
      <mesh
        geometry={planeUV(8.5, WALL_H)}
        material={wp}
        position={[4, WALL_H / 2, 1.25]}
        rotation={[0, -Math.PI / 2, 0]}
        receiveShadow
      />
      <mesh
        geometry={planeUV(8, 8.5)}
        position={[0, WALL_H, 1.25]}
        rotation={[Math.PI / 2, 0, 0]}
        material={toon("#efe2c6")}
      />
      <Wainscot />
      {/* ---------- window + outside ---------- */}
      <WindowUnit season={season} variant={variant} frame={frame} />
      {/* ---------- rug, table, chairs ---------- */}
      <mesh
        position={[0, 0.004, 0.1]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[3.0, 2.1, 1]}
        receiveShadow
      >
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", rugTex())} attach="material" />
      </mesh>
      <Table
        p={[0, 0, 0]}
        w={1.2}
        d={0.8}
        cloth={toon("#ffffff", rep(tableclothTex(), 2.2, 2.2))}
      />
      <Plate p={[-0.42, 0.775, 0.06]} />
      <Plate p={[0.42, 0.775, 0.06]} />
      {/* forks */}
      <M
        p={[-0.42, 0.78, 0.29]}
        s={[0.16, 0.006, 0.022]}
        c="#c9ccd6"
        ink={1}
        cast={false}
      />
      <M
        p={[0.42, 0.78, 0.29]}
        s={[0.16, 0.006, 0.022]}
        c="#c9ccd6"
        ink={1}
        cast={false}
      />
      {/* glasses */}
      <Glass p={[-0.48, 0.775, -0.25]} />
      <Glass p={[0.48, 0.775, -0.25]} />
      <PizzaBox
        p={[0, 0.778, -0.06]}
        slices={Math.max(0, Math.min(8, Math.round(slicesLeft)))}
        size={0.42}
      />
      <Chair p={[-0.85, 0, 0]} rotY={0} />
      <Chair p={[0.85, 0, 0]} rotY={Math.PI} />
      {/* pendant lamp */}
      <M
        p={[0, 2.62, 0]}
        s={[0.02, 0.56, 0.02]}
        c="#2c2f3b"
        ink={false}
        cast={false}
      />
      <M
        g="cone"
        p={[0, 2.25, 0]}
        s={[0.6, 0.3, 0.6]}
        c="#2f6a5a"
        ink={2}
        cast={false}
      />
      <M
        g="sphere"
        p={[0, 2.08, 0]}
        s={0.15}
        mat={L.lampsOn ? glow("#ffe2a8", 2.2) : toon("#c9c4b6")}
        ink={false}
        cast={false}
      />
      {L.lampsOn ? (
        <GlowSprite
          p={[0, 2.05, 0]}
          size={1.3}
          color="#ffbf70"
          opacity={variant === "golden" ? 0.35 : 0.6}
        />
      ) : null}
      {L.lampsOn ? (
        <Pool
          p={[0, 0.79, 0]}
          w={1.9}
          d={1.5}
          color="#ffb862"
          k={variant === "golden" ? 0.12 : 0.22}
        />
      ) : null}
      {/* ---------- left corner: armchair, floor lamp, side table + phone ---------- */}
      <Armchair p={[-2.9, 0, -0.55]} rotY={0.65} />
      <FloorLamp p={[-3.4, 0, -2.3]} on={L.lampsOn} />
      <SideTable p={[-2.75, 0, -1.75]} offHook={phoneOffHook} />
      <FrontDoor />
      {/* ---------- back wall right: bookcase with frames, wall clock left ---------- */}
      <Bookcase p={[2.5, 0, -2.78]} />
      <WallClock p={[-1.9, 2.15, BACK_Z + 0.04]} frame={frame} />
      <WallFrames />
      <Radiator p={[0, 0.42, BACK_Z + 0.12]} />
      {/* plant in the right corner */}
      <M g="cyl8" p={[3.55, 0.22, -2.55]} s={[0.4, 0.44, 0.4]} c="#b5643f" />
      <Bush p={[3.55, 0.35, -2.55]} s={0.55} c="#4f8a46" seed={41} />
      <M
        g="cyl8"
        p={[3.55, 0.9, -2.55]}
        s={[0.04, 0.8, 0.04]}
        c="#4f8a46"
        ink={false}
      />
      <M g="ico" p={[3.55, 1.35, -2.55]} s={[0.6, 0.5, 0.6]} c="#5c9a4f" />
      {variant === "golden" ? <Dust frame={frame} /> : null}
    </group>
  );
};

// ------------------------------------------------------------------ lights
const WindowSun: React.FC<{ color: string; k: number; from: V3 }> = ({
  color,
  k,
  from,
}) => {
  const light = useMemo(() => {
    const l = new THREE.DirectionalLight(color, k);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    const c = l.shadow.camera;
    c.left = -6;
    c.right = 6;
    c.top = 6;
    c.bottom = -6;
    c.near = 0.5;
    c.far = 30;
    l.shadow.bias = -0.0005;
    l.shadow.normalBias = 0.02;
    return l;
  }, [color, k]);
  return (
    <>
      <primitive object={light} position={from} />
      <primitive object={light.target} position={[0.6, 0, 1.2]} />
    </>
  );
};

const PendantLight: React.FC<{ shadow: boolean; k: number }> = ({
  shadow,
  k,
}) => {
  const light = useMemo(() => {
    const l = new THREE.SpotLight("#ffbf76", k, 9, 1.05, 0.85, 1.3);
    l.castShadow = shadow;
    l.shadow.mapSize.set(1024, 1024);
    l.shadow.bias = -0.0008;
    l.shadow.camera.near = 0.2;
    return l;
  }, [shadow, k]);
  return (
    <>
      <primitive object={light} position={[0, 2.05, 0]} />
      <primitive object={light.target} position={[0, 0, 0]} />
    </>
  );
};

// ------------------------------------------------------------------ shell pieces
const BackWall: React.FC<{ wp: THREE.Material }> = ({ wp }) => {
  const t = 0.24;
  const z = BACK_Z - t / 2;
  const lw = 4 + (WIN.x - WIN.w / 2);
  const rw = 4 - (WIN.x + WIN.w / 2);
  return (
    <group>
      <M
        g={boxUV(lw, WALL_H, t)}
        p={[-4 + lw / 2, WALL_H / 2, z]}
        mat={wp}
        ink={false}
      />
      <M
        g={boxUV(rw, WALL_H, t)}
        p={[4 - rw / 2, WALL_H / 2, z]}
        mat={wp}
        ink={false}
      />
      <M
        g={boxUV(WIN.w, WIN.sill, t)}
        p={[WIN.x, WIN.sill / 2, z]}
        mat={wp}
        ink={false}
      />
      <M
        g={boxUV(WIN.w, WALL_H - WIN.top, t)}
        p={[WIN.x, (WALL_H + WIN.top) / 2, z]}
        mat={wp}
        ink={false}
      />
    </group>
  );
};

const Wainscot: React.FC = () => {
  const wood = "#7a4a2e";
  return (
    <group>
      {/* back wall (split around radiator is fine: panel sits behind it) */}
      <M
        p={[-2.42, 0.45, BACK_Z + 0.02]}
        s={[3.16, 0.9, 0.04]}
        c={wood}
        ink={false}
      />
      <M
        p={[2.42, 0.45, BACK_Z + 0.02]}
        s={[3.16, 0.9, 0.04]}
        c={wood}
        ink={false}
      />
      <M
        p={[0, 0.44, BACK_Z + 0.02]}
        s={[1.7, 0.88, 0.03]}
        c={wood}
        ink={false}
      />
      <M
        p={[0, 0.92, BACK_Z + 0.04]}
        s={[8, 0.06, 0.08]}
        c="#5e3820"
        ink={1.5}
      />
      <M
        p={[0, 0.06, BACK_Z + 0.04]}
        s={[8, 0.12, 0.06]}
        c="#5e3820"
        ink={false}
      />
      <M
        p={[0, WALL_H - 0.06, BACK_Z + 0.05]}
        s={[8, 0.12, 0.1]}
        c="#f3e8d2"
        ink={1.5}
      />
      {/* side walls */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <M
            p={[s * 3.98, 0.45, 1.25]}
            s={[0.04, 0.9, 8.5]}
            c={wood}
            ink={false}
          />
          <M
            p={[s * 3.96, 0.92, 1.25]}
            s={[0.08, 0.06, 8.5]}
            c="#5e3820"
            ink={false}
          />
          <M
            p={[s * 3.95, WALL_H - 0.06, 1.25]}
            s={[0.1, 0.12, 8.5]}
            c="#f3e8d2"
            ink={false}
          />
        </group>
      ))}
      {/* panel mouldings on back wall */}
      {[-3.4, -2.6, -1.8, -1.0, 1.0, 1.8, 2.6, 3.4].map((x) => (
        <M
          key={x}
          p={[x, 0.47, BACK_Z + 0.045]}
          s={[0.62, 0.6, 0.02]}
          c="#8a5634"
          ink={1}
          cast={false}
        />
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ window
const seasonTex = (season: LivingProps["season"]) =>
  canvasTex(
    `season_${season}`,
    1024,
    768,
    (c, w, h) => {
      const horizon = h * 0.62;
      const sky = c.createLinearGradient(0, 0, 0, horizon);
      const cols: Record<string, [string, string, string]> = {
        rain: ["#1c2448", "#3d4a78", "#2a3355"],
        snow: ["#1a2552", "#4a5f9a", "#dfe8f8"],
        spring: ["#6fb3ea", "#cfe9f7", "#7fbf62"],
        golden: ["#ff9a5a", "#ffd58a", "#8a5a6a"],
      };
      const [top, hor, ground] = cols[season];
      sky.addColorStop(0, top);
      sky.addColorStop(1, hor);
      c.fillStyle = sky;
      c.fillRect(0, 0, w, horizon + 4);
      c.fillStyle = ground;
      c.fillRect(0, horizon, w, h - horizon);
      const rnd = mulberry32(season.length * 13);
      if (season === "spring") {
        c.fillStyle = "rgba(255,255,255,0.9)";
        for (const [x, y, s] of [
          [180, 120, 1],
          [640, 90, 1.3],
          [880, 200, 0.8],
        ]) {
          for (let k = 0; k < 5; k++) {
            c.beginPath();
            c.arc(
              x + (k - 2) * 40 * s,
              y + Math.abs(k - 2) * 10 * s,
              45 * s,
              0,
              Math.PI * 2,
            );
            c.fill();
          }
        }
        c.fillStyle = "#fff4c2";
        c.beginPath();
        c.arc(820, 110, 50, 0, Math.PI * 2);
        c.fill();
      }
      if (season === "golden") {
        const g = c.createRadialGradient(
          330,
          horizon - 40,
          10,
          330,
          horizon - 40,
          420,
        );
        g.addColorStop(0, "rgba(255,250,210,1)");
        g.addColorStop(0.15, "rgba(255,220,140,0.8)");
        g.addColorStop(1, "rgba(255,160,90,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, w, horizon);
        c.fillStyle = "#fff6d6";
        c.beginPath();
        c.arc(330, horizon - 40, 55, 0, Math.PI * 2);
        c.fill();
      }
      if (season === "snow" || season === "rain") {
        // moon glow
        c.fillStyle = "rgba(220,230,255,0.25)";
        c.beginPath();
        c.arc(790, 130, 90, 0, Math.PI * 2);
        c.fill();
        if (season === "snow") {
          c.fillStyle = "#f4f1e0";
          c.beginPath();
          c.arc(790, 130, 38, 0, Math.PI * 2);
          c.fill();
        }
      }
      // distant tree line
      const treeCol: Record<string, string> = {
        rain: "#1d2646",
        snow: "#2b3b6a",
        spring: "#5a9a58",
        golden: "#7a4a62",
      };
      c.fillStyle = treeCol[season];
      for (let x = -20; x < w + 40; x += 38) {
        const r = 30 + rnd() * 30;
        c.beginPath();
        c.arc(x, horizon - r * 0.4, r, 0, Math.PI * 2);
        c.fill();
      }
      // houses across the street
      const houseCols: Record<string, string[]> = {
        rain: ["#2c355e", "#343c66", "#283058"],
        snow: ["#3a4a7a", "#44527e", "#334470"],
        spring: ["#e8c77d", "#d9907a", "#8fb0cf"],
        golden: ["#9a5a6a", "#a8656a", "#8a5068"],
      };
      const roofCols: Record<string, string> = {
        rain: "#1a1f3a",
        snow: "#f2f5fb",
        spring: "#7a4636",
        golden: "#5a3048",
      };
      for (let i = 0; i < 4; i++) {
        const hx = 40 + i * 270;
        const hw = 200;
        const hh = 150;
        const by = horizon + 20;
        c.fillStyle = houseCols[season][i % 3];
        c.fillRect(hx, by - hh, hw, hh);
        c.fillStyle = roofCols[season];
        c.beginPath();
        c.moveTo(hx - 20, by - hh);
        c.lineTo(hx + hw / 2, by - hh - 90);
        c.lineTo(hx + hw + 20, by - hh);
        c.fill();
        // windows
        const lit = season === "rain" || season === "snow";
        c.fillStyle = lit
          ? "#ffc66e"
          : season === "golden"
            ? "#ffd27a"
            : "#5b6e8a";
        c.fillRect(hx + 30, by - hh + 40, 46, 56);
        c.fillRect(hx + hw - 76, by - hh + 40, 46, 56);
        c.fillStyle = "rgba(40,30,40,0.6)";
        c.fillRect(hx + 85, by - 80, 34, 80);
        c.strokeStyle = "rgba(20,15,30,0.7)";
        c.lineWidth = 4;
        c.strokeRect(hx, by - hh, hw, hh);
      }
      // street lamp glow (night)
      if (season === "rain" || season === "snow") {
        const g = c.createRadialGradient(
          520,
          horizon - 60,
          4,
          520,
          horizon - 60,
          120,
        );
        g.addColorStop(0, "rgba(255,210,140,0.9)");
        g.addColorStop(1, "rgba(255,180,100,0)");
        c.fillStyle = g;
        c.fillRect(380, horizon - 200, 280, 280);
        c.fillStyle = "#14182c";
        c.fillRect(516, horizon - 60, 8, 200);
      }
      // foreground: fence + bush / blossom tree
      if (season === "spring") {
        c.fillStyle = "#6e4a34";
        c.fillRect(150, h * 0.35, 26, h * 0.5);
        c.fillStyle = "#f6b7c8";
        for (let k = 0; k < 14; k++) {
          c.beginPath();
          c.arc(
            163 + (rnd() - 0.5) * 260,
            h * 0.3 + (rnd() - 0.5) * 160,
            50 + rnd() * 30,
            0,
            Math.PI * 2,
          );
          c.fill();
        }
        c.fillStyle = "#fbd7e0";
        for (let k = 0; k < 40; k++) {
          c.beginPath();
          c.arc(
            163 + (rnd() - 0.5) * 300,
            h * 0.3 + (rnd() - 0.5) * 200,
            8,
            0,
            Math.PI * 2,
          );
          c.fill();
        }
      }
      if (season === "snow") {
        c.fillStyle = "#e9eef9";
        c.fillRect(0, h * 0.86, w, h * 0.14);
      }
      const fenceCol: Record<string, string> = {
        rain: "#3b4468",
        snow: "#c9d3ea",
        spring: "#f6f2e6",
        golden: "#b47a6a",
      };
      c.fillStyle = fenceCol[season];
      for (let x = 0; x < w; x += 36) {
        c.fillRect(x, h * 0.78, 20, h * 0.22);
        c.beginPath();
        c.moveTo(x, h * 0.78);
        c.lineTo(x + 10, h * 0.76);
        c.lineTo(x + 20, h * 0.78);
        c.fill();
      }
      c.fillRect(0, h * 0.82, w, 10);
      c.fillRect(0, h * 0.92, w, 10);
      if (season === "snow") {
        c.fillStyle = "#ffffff";
        for (let x = 0; x < w; x += 36) c.fillRect(x - 2, h * 0.765, 24, 8);
      }
      if (season === "rain") {
        // wet street sheen
        c.fillStyle = "rgba(255,200,120,0.25)";
        c.fillRect(505, horizon + 30, 30, h * 0.2);
      }
    },
    false,
  );

const WindowUnit: React.FC<{
  season: LivingProps["season"];
  variant: LivingProps["variant"];
  frame: number;
}> = ({ season, variant, frame }) => {
  const trim = "#f4ead6";
  const cy = (WIN.sill + WIN.top) / 2;
  const wh = WIN.top - WIN.sill;
  const outsideK =
    variant === "dim"
      ? 0.55
      : season === "rain" || season === "snow"
        ? 0.9
        : 1.05;
  const curtain = "#b8473d";
  return (
    <group>
      {/* the world outside: painted backdrop well behind the glass */}
      <mesh position={[WIN.x, cy + 0.2, BACK_Z - 3.2]} scale={[7.2, 5.4, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive
          object={glow("#ffffff", outsideK, seasonTex(season), { fog: false })}
          attach="material"
        />
      </mesh>
      {season === "rain" ? (
        <Rain
          frame={frame}
          center={[WIN.x, cy, BACK_Z - 1.4]}
          size={[3.2, 3.0, 2.0]}
          count={420}
          seed={31}
          opacity={0.4}
          thick={0.006}
          len={0.35}
          speed={0.3}
        />
      ) : null}
      {season === "snow" ? (
        <Snow
          frame={frame}
          center={[WIN.x, cy, BACK_Z - 1.2]}
          size={[3.4, 3.0, 1.8]}
          count={260}
        />
      ) : null}
      {/* window reveal (inside the wall thickness) */}
      <M
        p={[WIN.x - WIN.w / 2 - 0.02, cy, BACK_Z - 0.12]}
        s={[0.04, wh, 0.24]}
        c={trim}
        ink={false}
      />
      <M
        p={[WIN.x + WIN.w / 2 + 0.02, cy, BACK_Z - 0.12]}
        s={[0.04, wh, 0.24]}
        c={trim}
        ink={false}
      />
      <M
        p={[WIN.x, WIN.top + 0.02, BACK_Z - 0.12]}
        s={[WIN.w, 0.04, 0.24]}
        c={trim}
        ink={false}
      />
      {/* frame + muntins (casement) */}
      <M
        p={[WIN.x, WIN.top + 0.06, BACK_Z + 0.03]}
        s={[WIN.w + 0.24, 0.12, 0.08]}
        c={trim}
        ink={2}
      />
      <M
        p={[WIN.x - WIN.w / 2 - 0.06, cy, BACK_Z + 0.03]}
        s={[0.12, wh + 0.12, 0.08]}
        c={trim}
        ink={2}
      />
      <M
        p={[WIN.x + WIN.w / 2 + 0.06, cy, BACK_Z + 0.03]}
        s={[0.12, wh + 0.12, 0.08]}
        c={trim}
        ink={2}
      />
      <M
        p={[WIN.x, cy, BACK_Z - 0.12]}
        s={[0.06, wh, 0.06]}
        c={trim}
        ink={1.5}
      />
      <M
        p={[WIN.x, cy + 0.2, BACK_Z - 0.12]}
        s={[WIN.w, 0.05, 0.05]}
        c={trim}
        ink={1.5}
      />
      {[-0.43, 0.43].map((dx) => (
        <M
          key={dx}
          p={[WIN.x + dx, cy, BACK_Z - 0.12]}
          s={[0.035, wh, 0.035]}
          c={trim}
          ink={false}
        />
      ))}
      {/* faint glass reflection */}
      <mesh
        position={[WIN.x, cy, BACK_Z - 0.1]}
        scale={[WIN.w, wh, 1]}
        renderOrder={4}
      >
        <planeGeometry args={[1, 1]} />
        <primitive
          object={glow("#9fb8e8", 0.12, glassStreakTex(), { additive: true })}
          attach="material"
        />
      </mesh>
      {/* sill */}
      <M
        p={[WIN.x, WIN.sill - 0.03, BACK_Z + 0.06]}
        s={[WIN.w + 0.4, 0.06, 0.26]}
        c={trim}
        ink={2}
      />
      <M
        p={[WIN.x, WIN.sill - 0.1, BACK_Z + 0.03]}
        s={[WIN.w + 0.2, 0.08, 0.06]}
        c={trim}
        ink={1.5}
      />
      {/* little pot on sill */}
      <M
        g="cyl8"
        p={[WIN.x + 0.55, WIN.sill + 0.08, BACK_Z + 0.08]}
        s={[0.14, 0.16, 0.14]}
        c="#b5643f"
        ink={1.5}
      />
      <M
        g="ico"
        p={[WIN.x + 0.55, WIN.sill + 0.22, BACK_Z + 0.08]}
        s={[0.2, 0.18, 0.2]}
        c="#5c9a4f"
        ink={1.5}
      />
      {/* curtains: rod, valance, tied-back drapes */}
      <M
        g="cyl8"
        p={[WIN.x, WIN.top + 0.3, BACK_Z + 0.16]}
        r={[0, 0, Math.PI / 2]}
        s={[0.04, WIN.w + 1.3, 0.04]}
        c="#5a3620"
        ink={1.5}
      />
      {[-1, 1].map((s) => (
        <group key={s}>
          <M
            g="sphere"
            p={[WIN.x + s * (WIN.w / 2 + 0.66), WIN.top + 0.3, BACK_Z + 0.16]}
            s={0.08}
            c="#5a3620"
            ink={1.5}
          />
          <Drape
            p={[WIN.x + s * (WIN.w / 2 + 0.22), 0, BACK_Z + 0.2]}
            side={s}
            color={curtain}
          />
        </group>
      ))}
      <M
        p={[WIN.x, WIN.top + 0.2, BACK_Z + 0.22]}
        s={[WIN.w + 0.9, 0.26, 0.06]}
        c={curtain}
        ink={2}
      />
      {[-0.7, -0.35, 0, 0.35, 0.7].map((dx) => (
        <M
          key={dx}
          g="sphere"
          p={[
            WIN.x + (dx * (WIN.w + 0.9)) / 1.6,
            WIN.top + 0.07,
            BACK_Z + 0.22,
          ]}
          s={[0.36, 0.12, 0.06]}
          c={curtain}
          ink={1.5}
          cast={false}
        />
      ))}
      {/* moonlight shaft (dim) / sun shaft (golden) */}
      {variant === "dim" ? <Shaft color="#7d93e8" k={0.13} /> : null}
      {variant === "golden" || season === "golden" ? (
        <Shaft color="#ffae5c" k={0.16} />
      ) : null}
      {season === "spring" && variant === "warm" ? (
        <Shaft color="#fff2d0" k={0.08} />
      ) : null}
    </group>
  );
};

const glassStreakTex = () =>
  canvasTex(
    "glassstreak",
    128,
    128,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = "rgba(255,255,255,0.8)";
      c.beginPath();
      c.moveTo(w * 0.1, h);
      c.lineTo(w * 0.35, h);
      c.lineTo(w * 0.9, 0);
      c.lineTo(w * 0.7, 0);
      c.fill();
      c.fillStyle = "rgba(255,255,255,0.4)";
      c.beginPath();
      c.moveTo(w * 0.45, h);
      c.lineTo(w * 0.52, h);
      c.lineTo(w * 1.0, h * 0.1);
      c.lineTo(w * 0.96, h * 0.05);
      c.fill();
    },
    false,
  );

/** Light shaft volume from the window down onto the floor (additive, soft). */
const Shaft: React.FC<{ color: string; k: number }> = ({ color, k }) => {
  const g = useMemo(() => {
    // quad strip from window opening to a floor patch toward +Z
    const top0: V3 = [WIN.x - WIN.w / 2, WIN.top, BACK_Z];
    const top1: V3 = [WIN.x + WIN.w / 2, WIN.top, BACK_Z];
    const bot0: V3 = [WIN.x - WIN.w / 2 + 0.5, 0.02, BACK_Z + 2.6];
    const bot1: V3 = [WIN.x + WIN.w / 2 + 0.5, 0.02, BACK_Z + 2.6];
    const s0: V3 = [WIN.x - WIN.w / 2, WIN.sill, BACK_Z];
    const s1: V3 = [WIN.x + WIN.w / 2, WIN.sill, BACK_Z];
    const f0: V3 = [WIN.x - WIN.w / 2 + 0.5, 0.02, BACK_Z + 1.2];
    const f1: V3 = [WIN.x + WIN.w / 2 + 0.5, 0.02, BACK_Z + 1.2];
    const pos = [
      // upper sheet
      ...top0,
      ...top1,
      ...bot1,
      ...top0,
      ...bot1,
      ...bot0,
      // lower sheet
      ...s0,
      ...s1,
      ...f1,
      ...s0,
      ...f1,
      ...f0,
    ];
    const uv = [
      0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0,
    ];
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geom.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return geom;
  }, []);
  const tex = useMemo(
    () =>
      canvasTex(
        "shaftfade",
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
      ),
    [],
  );
  return (
    <mesh geometry={g} renderOrder={6}>
      <primitive
        object={glow(color, k, tex, { additive: true, side: THREE.DoubleSide })}
        attach="material"
      />
    </mesh>
  );
};

const Drape: React.FC<{ p: V3; side: number; color: string }> = ({
  p,
  side,
  color,
}) => {
  // gathered curtain: folds hang from the rod, pinched by a tie-back at 1.15 m, flaring to the floor
  const folds = [-0.15, -0.05, 0.05, 0.15];
  return (
    <group position={p}>
      {folds.map((dx, i) => (
        <group key={i}>
          <M
            g="cyl8"
            p={[side * (0.1 + dx * 0.9), 1.9, 0]}
            r={[0, 0, side * dx * 0.25]}
            s={[0.12, 1.5, 0.1]}
            c={color}
            ink={i === 0 || i === 3 ? 2 : false}
          />
          <M
            g="cone8"
            p={[side * (0.1 + dx * 1.4), 0.58, 0]}
            r={[Math.PI, 0, -side * dx * 0.4]}
            s={[0.16, 1.16, 0.12]}
            c={color}
            ink={i === 0 || i === 3 ? 2 : false}
          />
        </group>
      ))}
      <M
        g="cyl8"
        p={[side * 0.1, 1.17, 0]}
        s={[0.3, 0.07, 0.16]}
        c="#e9c27a"
        ink={1.5}
      />
    </group>
  );
};

// ------------------------------------------------------------------ props
const Glass: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <M
      g="cyl"
      p={[0, 0.06, 0]}
      s={[0.07, 0.12, 0.07]}
      mat={glow("#d8ecf4", 0.75, null, { opacity: 0.55 })}
      ink={1}
      cast={false}
    />
    <M
      g="cyl"
      p={[0, 0.04, 0]}
      s={[0.06, 0.07, 0.06]}
      c="#e6b84a"
      ink={false}
      cast={false}
    />
  </group>
);

const Armchair: React.FC<{ p: V3; rotY: number }> = ({ p, rotY }) => {
  const c = "#3f6e78";
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {/* faces +X */}
      <M p={[0, 0.25, 0]} s={[0.8, 0.3, 0.85]} c={c} />
      <M p={[0.04, 0.45, 0]} s={[0.72, 0.14, 0.7]} c="#4a7d86" />
      <M p={[-0.36, 0.72, 0]} r={[0, 0, 0.12]} s={[0.2, 0.9, 0.86]} c={c} />
      <M g="sphere" p={[-0.38, 1.12, 0]} s={[0.24, 0.24, 0.86]} c={c} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <M p={[0, 0.48, s * 0.4]} s={[0.78, 0.38, 0.14]} c={c} />
          <M
            g="cyl8"
            p={[0, 0.68, s * 0.4]}
            r={[0, 0, Math.PI / 2]}
            s={[0.18, 0.8, 0.18]}
            c={c}
          />
        </group>
      ))}
      {[
        [0.32, 0.36],
        [-0.32, 0.36],
        [0.32, -0.36],
        [-0.32, -0.36],
      ].map(([x, z], i) => (
        <M
          key={i}
          g="cone8"
          p={[x, 0.05, z]}
          r={[Math.PI, 0, 0]}
          s={[0.07, 0.12, 0.07]}
          c="#3a2418"
          ink={1.5}
        />
      ))}
      {/* knitted throw + cushion */}
      <M
        p={[-0.22, 0.85, 0.05]}
        r={[0, 0, 0.12]}
        s={[0.06, 0.6, 0.6]}
        c="#e0a64a"
        ink={1.5}
      />
      <M
        g="sphere"
        p={[-0.12, 0.66, -0.15]}
        r={[0, 0, 0.3]}
        s={[0.16, 0.34, 0.34]}
        c="#c96a4a"
        ink={1.5}
      />
    </group>
  );
};

const FloorLamp: React.FC<{ p: V3; on: boolean }> = ({ p, on }) => (
  <group position={p}>
    <M g="cyl8" p={[0, 0.02, 0]} s={[0.36, 0.04, 0.36]} c="#3a3030" ink={1.5} />
    <M
      g="cyl8"
      p={[0, 0.78, 0]}
      s={[0.035, 1.5, 0.035]}
      c="#c9a24a"
      ink={1.5}
    />
    <M
      g="cyl8"
      p={[0, 1.62, 0]}
      s={[0.5, 0.34, 0.5]}
      mat={on ? glow("#ffd59a", 1.25) : toon("#e8dcc0")}
      ink={2}
    />
    {on ? (
      <GlowSprite p={[0, 1.55, 0]} size={1.6} color="#ffbf70" opacity={0.6} />
    ) : null}
  </group>
);

const SideTable: React.FC<{ p: V3; offHook: boolean }> = ({ p, offHook }) => (
  <group position={p}>
    <M g="cyl" p={[0, 0.6, 0]} s={[0.55, 0.04, 0.55]} c="#7a4a2e" />
    <M g="cyl8" p={[0, 0.3, 0]} s={[0.06, 0.58, 0.06]} c="#6b4129" ink={1.5} />
    <M g="cyl8" p={[0, 0.03, 0]} s={[0.36, 0.05, 0.36]} c="#6b4129" ink={1.5} />
    <M
      g="cyl"
      p={[0, 0.623, 0]}
      s={[0.4, 0.006, 0.4]}
      c="#f2ead6"
      ink={false}
      cast={false}
    />
    <RotaryPhone p={[0, 0.62, 0]} offHook={offHook} />
  </group>
);

const RotaryPhone: React.FC<{ p: V3; offHook: boolean }> = ({ p, offHook }) => {
  const body = "#b8342c";
  const dialTex = useMemo(
    () =>
      canvasTex(
        "dial",
        128,
        128,
        (c, w, h) => {
          c.fillStyle = "#f3ead8";
          c.beginPath();
          c.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = "#2a2025";
          for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 3 - (i / 12) * Math.PI * 2;
            c.beginPath();
            c.arc(
              w / 2 + Math.cos(a) * w * 0.34,
              h / 2 + Math.sin(a) * h * 0.34,
              9,
              0,
              Math.PI * 2,
            );
            c.fill();
          }
          c.fillStyle = "#b8342c";
          c.beginPath();
          c.arc(w / 2, h / 2, 16, 0, Math.PI * 2);
          c.fill();
        },
        false,
      ),
    [],
  );
  return (
    <group position={p} rotation={[0, 0.5, 0]} scale={1.3}>
      <M p={[0, 0.05, 0]} s={[0.24, 0.1, 0.2]} c={body} />
      <M
        p={[0, 0.115, -0.01]}
        r={[-0.35, 0, 0]}
        s={[0.2, 0.04, 0.16]}
        c={body}
      />
      <mesh
        position={[0, 0.12, 0.03]}
        rotation={[-Math.PI / 2 + 0.35, 0, 0]}
        scale={[0.12, 0.12, 1]}
      >
        <circleGeometry args={[0.5, 24]} />
        <primitive object={toon("#ffffff", dialTex)} attach="material" />
      </mesh>
      {/* cradle prongs */}
      <M p={[-0.09, 0.16, -0.06]} s={[0.03, 0.05, 0.03]} c={body} ink={1} />
      <M p={[0.09, 0.16, -0.06]} s={[0.03, 0.05, 0.03]} c={body} ink={1} />
      {!offHook ? (
        <group position={[0, 0.2, -0.06]}>
          <M
            g="cyl8"
            r={[0, 0, Math.PI / 2]}
            s={[0.04, 0.2, 0.04]}
            c={body}
            ink={1.5}
          />
          <M
            g="sphere"
            p={[-0.11, -0.01, 0]}
            s={[0.07, 0.05, 0.08]}
            c={body}
            ink={1.5}
          />
          <M
            g="sphere"
            p={[0.11, -0.01, 0]}
            s={[0.07, 0.05, 0.08]}
            c={body}
            ink={1.5}
          />
        </group>
      ) : null}
      {/* coiled cord hint */}
      <M
        g="cyl8"
        p={[-0.13, 0.04, 0.04]}
        r={[0, 0, 0.6]}
        s={[0.025, 0.12, 0.025]}
        c="#8f2a24"
        ink={false}
      />
    </group>
  );
};

const FrontDoor: React.FC = () => {
  const tex = doorPanelTex("#8a4a2e", "doorInterior");
  const z = 1.6;
  return (
    <group position={[-3.99, 0, z]}>
      <mesh
        position={[0.012, 1.05, 0]}
        rotation={[0, Math.PI / 2, 0]}
        scale={[0.95, 2.1, 1]}
      >
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", tex)} attach="material" />
      </mesh>
      <M p={[0.03, 2.16, 0]} s={[0.07, 0.12, 1.2]} c="#f3e8d2" ink={1.5} />
      <M p={[0.03, 1.05, 0.535]} s={[0.07, 2.1, 0.12]} c="#f3e8d2" ink={1.5} />
      <M p={[0.03, 1.05, -0.535]} s={[0.07, 2.1, 0.12]} c="#f3e8d2" ink={1.5} />
      <M g="sphere" p={[0.07, 1.0, 0.36]} s={0.07} c="#d9a640" ink={1.5} />
      <mesh
        position={[0.02, 1.7, 0]}
        rotation={[0, Math.PI / 2, 0]}
        scale={[0.45, 0.28, 1]}
      >
        <planeGeometry args={[1, 1]} />
        <primitive object={glow("#3a4a78", 1)} attach="material" />
      </mesh>
      {/* coat hooks + hat */}
      <M p={[0.04, 1.75, 1.1]} s={[0.04, 0.1, 0.6]} c="#5a3620" ink={1.5} />
      <M
        g="cyl"
        p={[0.16, 1.68, 1.0]}
        s={[0.3, 0.1, 0.3]}
        c="#3a3a44"
        ink={1.5}
      />
      <M
        g="sphere"
        p={[0.12, 1.35, 1.25]}
        s={[0.12, 0.55, 0.3]}
        c="#5c6b46"
        ink={1.5}
      />
      {/* doormat */}
      <M
        p={[0.5, 0.006, 0]}
        s={[0.55, 0.012, 0.85]}
        c="#8a3d2e"
        ink={1}
        cast={false}
      />
    </group>
  );
};

const Bookcase: React.FC<{ p: V3 }> = ({ p }) => {
  const wood = "#6e4429";
  const books = toon("#ffffff", booksTex());
  return (
    <group position={p}>
      <M p={[0, 0.6, 0]} s={[1.5, 1.2, 0.4]} c={wood} />
      {[0.33, 0.73].map((y) => (
        <mesh key={y} position={[0, y, 0.205]} scale={[1.36, 0.32, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={books} attach="material" />
        </mesh>
      ))}
      <M p={[0, 1.22, 0.01]} s={[1.6, 0.05, 0.46]} c="#5a3620" ink={2} />
      {/* framed photos on top */}
      {[
        [-0.5, 0.2, 0, 0.32, 0.4],
        [-0.05, 0.16, 1, 0.26, 0.32],
        [0.42, 0.24, 2, 0.36, 0.28],
      ].map(([x, rot, idx, w, h], i) => (
        <group
          key={i}
          position={[x, 1.25 + h / 2, 0.02]}
          rotation={[-0.12, rot - 0.2, 0]}
        >
          <M s={[w, h, 0.03]} c={i === 1 ? "#c9a24a" : "#5a3620"} ink={1.5} />
          <mesh position={[0, 0, 0.017]} scale={[w * 0.8, h * 0.8, 1]}>
            <planeGeometry args={[1, 1]} />
            <primitive
              object={toon("#ffffff", pictureTex(idx))}
              attach="material"
            />
          </mesh>
        </group>
      ))}
      {/* wall shelf above with more frames */}
      <M p={[0, 2.05, -0.06]} s={[1.3, 0.05, 0.24]} c="#5a3620" ink={2} />
      {[
        [-0.4, 3, 0.26, 0.32],
        [0.05, 1, 0.22, 0.28],
        [0.45, 0, 0.28, 0.24],
      ].map(([x, idx, w, h], i) => (
        <group
          key={i}
          position={[x, 2.08 + h / 2, -0.06]}
          rotation={[-0.1, 0, 0]}
        >
          <M s={[w, h, 0.025]} c="#7a4a2e" ink={1.5} />
          <mesh position={[0, 0, 0.014]} scale={[w * 0.78, h * 0.78, 1]}>
            <planeGeometry args={[1, 1]} />
            <primitive
              object={toon("#ffffff", pictureTex(idx))}
              attach="material"
            />
          </mesh>
        </group>
      ))}
      <M
        g="cyl8"
        p={[0.6, 1.33, 0.05]}
        s={[0.12, 0.16, 0.12]}
        c="#4f7aa8"
        ink={1.5}
      />
      <M g="ico" p={[0.6, 1.47, 0.05]} s={0.16} c="#f2c04f" ink={1.5} />
    </group>
  );
};

const WallClock: React.FC<{ p: V3; frame: number }> = ({ p, frame }) => {
  const face = toon(
    "#ffffff",
    clockFaceTex("clockLiving", "#6e4429", "#fbf4e2"),
  );
  const sec = frame / 30;
  const minutes = 5 + sec / 60;
  return (
    <group position={p}>
      <M g="cyl" r={[Math.PI / 2, 0, 0]} s={[0.5, 0.06, 0.5]} c="#6e4429" />
      <mesh position={[0, 0, 0.032]} scale={[0.46, 0.46, 1]}>
        <circleGeometry args={[0.5, 32]} />
        <primitive object={face} attach="material" />
      </mesh>
      <Hand
        angle={-((7 + minutes / 60) / 12) * Math.PI * 2}
        len={0.12}
        w={0.022}
        z={0.04}
      />
      <Hand
        angle={-(minutes / 60) * Math.PI * 2}
        len={0.18}
        w={0.016}
        z={0.045}
      />
      <Hand
        angle={-((sec % 60) / 60) * Math.PI * 2}
        len={0.19}
        w={0.006}
        z={0.05}
        c="#b8342c"
      />
      <M
        g="cyl8"
        p={[0, 0, 0.05]}
        r={[Math.PI / 2, 0, 0]}
        s={[0.025, 0.02, 0.025]}
        c="#2a2025"
        ink={false}
      />
      {/* pendulum box hint */}
      <M p={[0, -0.34, 0]} s={[0.12, 0.2, 0.04]} c="#6e4429" ink={1.5} />
    </group>
  );
};

export const Hand: React.FC<{
  angle: number;
  len: number;
  w: number;
  z: number;
  c?: string;
}> = ({ angle, len, w, z, c = "#2a2025" }) => (
  <group rotation={[0, 0, angle]} position={[0, 0, z]}>
    <M
      p={[0, len / 2 - len * 0.12, 0]}
      s={[w, len, 0.006]}
      c={c}
      ink={false}
      cast={false}
    />
  </group>
);

const WallFrames: React.FC = () => (
  <group>
    {/* above the armchair on the left wall */}
    {[
      [-0.4, 1.85, 0, 0.5, 0.4],
      [-1.1, 1.75, 2, 0.36, 0.46],
    ].map(([z, y, idx, w, h], i) => (
      <group key={i} position={[-3.97, y, z]} rotation={[0, Math.PI / 2, 0]}>
        <M s={[w, h, 0.04]} c="#7a4a2e" ink={1.5} />
        <mesh position={[0, 0, 0.022]} scale={[w * 0.8, h * 0.8, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive
            object={toon("#ffffff", pictureTex(idx))}
            attach="material"
          />
        </mesh>
      </group>
    ))}
    {/* sconce on right wall */}
    <group position={[3.95, 1.75, -0.6]}>
      <M p={[0, 0, 0]} s={[0.05, 0.16, 0.1]} c="#c9a24a" ink={1.5} />
      <M
        g="cone8"
        p={[-0.12, 0.12, 0]}
        s={[0.18, 0.18, 0.18]}
        c="#efe2c6"
        ink={1.5}
      />
    </group>
  </group>
);

const Radiator: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    {Array.from({ length: 9 }).map((_, i) => (
      <M
        key={i}
        p={[-0.56 + i * 0.14, 0, 0]}
        s={[0.1, 0.6, 0.12]}
        c="#e6e0d2"
        ink={1.5}
      />
    ))}
    <M p={[0, -0.3, 0]} s={[1.3, 0.05, 0.08]} c="#cfc8b8" ink={1} />
  </group>
);

const Dust: React.FC<{ frame: number }> = ({ frame }) => {
  const motes = useMemo(() => {
    const r = mulberry32(61);
    return Array.from({ length: 26 }).map(() => ({
      x: r() * 2.2 - 0.6,
      y: 0.5 + r() * 1.8,
      z: -2.7 + r() * 2.4,
      ph: r() * 6.28,
      s: 0.03 + r() * 0.04,
    }));
  }, []);
  const mat = glow("#ffd9a0", 1.2, glowSpriteTex(), { additive: true });
  return (
    <group>
      {motes.map((m, i) => (
        <mesh
          key={i}
          position={[
            m.x + Math.sin(frame * 0.02 + m.ph) * 0.12,
            m.y + Math.sin(frame * 0.013 + m.ph * 2) * 0.1,
            m.z,
          ]}
          scale={[m.s, m.s, 1]}
          material={mat}
        >
          <planeGeometry args={[1, 1]} />
        </mesh>
      ))}
    </group>
  );
};
