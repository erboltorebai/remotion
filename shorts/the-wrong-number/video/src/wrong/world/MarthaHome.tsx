// Martha's kitchen-diner: round table under a low pendant at the origin, window in the back
// wall (z=-2.4) behind the table, shelf + sideboard back-left, kitchen counter + fridge back-right.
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
  customGeo,
  mulberry32,
} from "./toon";
import { GlowSprite, Pool, Rain, Snow, Bush } from "./props";
import {
  rep,
  canvasTex,
  checkerTex,
  pictureTex,
  doorPanelTex,
  glowSpriteTex,
  booksTex,
} from "./paint";
import {
  homeWallpaperTex,
  beadboardTex,
  braidedRugTex,
  clothTopTex,
  clothSkirtTex,
  tileTex,
  cabinetDoorTex,
  kidDrawingTex,
  calendarTex,
  rainGlassTex,
  frostTex,
  weddingPhotoTex,
  samplerTex,
  homeOutsideTex,
} from "./paintHome";
import {
  Flame,
  CandleLight,
  Cupcake,
  Cake,
  TablePhone,
  PhotoFrame,
  dannyPhotoTex,
  DinnerPlate,
  WaterGlass,
  Cutlery,
  FlowerVase,
  flicker,
} from "./homeProps";
import { HOME } from "./anchors";

export type MarthaHomeProps = {
  variant: "night" | "golden" | "warmNight";
  season: "rain" | "snow" | "golden" | "clear";
  frame: number;
  phone?: { lit: boolean; buzz: number } | null;
  cupcake?: boolean;
  cakes?: boolean;
  candlesLit?: boolean;
  dannyPhoto?: boolean;
  dinner?: boolean;
};

const WALL_H = 2.7;
const BACK_Z = -2.4;
const SIDE_X = 3.2;
const FLOOR_Z1 = 4.6;
const WIN = { x: 0, w: 1.4, sill: 0.95, top: 2.2 };
const TABLE_Y = 0.77; // cloth surface
const SHADE_Y = 1.74; // bottom rim of the pendant shade

type Look = {
  bg: string;
  fog: string;
  fogNear: number;
  fogFar: number;
  hemiSky: string;
  hemiGround: string;
  hemiK: number;
  ambient: string;
  ambientK: number;
  pendantK: number; // 0 = off
  lampsOn: boolean; // sideboard lamp, under-cabinet strip, fairy lights, tea lights
};
const LOOKS: Record<MarthaHomeProps["variant"], Look> = {
  night: {
    bg: "#0a0d1c",
    fog: "#0e1226",
    fogNear: 7,
    fogFar: 24,
    hemiSky: "#4a5a96",
    hemiGround: "#17132a",
    hemiK: 0.55,
    ambient: "#34406e",
    ambientK: 0.16,
    pendantK: 3.2,
    lampsOn: false,
  },
  golden: {
    bg: "#2a1a10",
    fog: "#3a2418",
    fogNear: 9,
    fogFar: 30,
    hemiSky: "#ffd7a8",
    hemiGround: "#7a4a36",
    hemiK: 1.05,
    ambient: "#ffc690",
    ambientK: 0.32,
    pendantK: 0,
    lampsOn: false,
  },
  warmNight: {
    bg: "#1b120f",
    fog: "#2a1a16",
    fogNear: 8,
    fogFar: 28,
    hemiSky: "#ffd6ae",
    hemiGround: "#6a4434",
    hemiK: 0.72,
    ambient: "#ffcf9a",
    ambientK: 0.22,
    pendantK: 1.9,
    lampsOn: true,
  },
};

export const MarthaHome: React.FC<MarthaHomeProps> = ({
  variant,
  season,
  frame,
  phone = null,
  cupcake = false,
  cakes = false,
  candlesLit = true,
  dannyPhoto = false,
  dinner = false,
}) => {
  const L = LOOKS[variant];
  const wp = toon("#ffffff", rep(homeWallpaperTex(), 2, 2));
  const golden = variant === "golden";
  const pendantOn = L.pendantK > 0;
  const anyCandle = (cupcake || cakes) && candlesLit;

  return (
    <group>
      <EnableShadows />
      <color attach="background" args={[L.bg]} />
      <fog attach="fog" args={[L.fog, L.fogNear, L.fogFar]} />
      <hemisphereLight args={[L.hemiSky, L.hemiGround, L.hemiK]} />
      <ambientLight color={L.ambient} intensity={L.ambientK} />
      {golden ? <SunThroughWindow /> : null}
      {pendantOn ? <PendantSpot k={L.pendantK} /> : null}
      {variant === "night" ? (
        <>
          {/* cold moonlight spilling from the window */}
          <pointLight position={[0, 1.7, -1.9]} color="#7f95e6" intensity={2.4} distance={4.2} decay={1.3} />
          <pointLight position={[-2.2, 2.0, 1.2]} color="#5a6cb0" intensity={1.2} distance={5} decay={1.2} />
        </>
      ) : null}
      {variant === "warmNight" ? (
        <>
          <pointLight position={[-1.9, 1.35, -1.6]} color="#ffb060" intensity={3.2} distance={4.2} decay={1.4} />
          <pointLight position={[1.7, 1.45, -1.7]} color="#ffc070" intensity={1.0} distance={3.2} decay={1.4} />
          <pointLight position={[0.4, 2.2, 2.2]} color="#ffc890" intensity={1.3} distance={6} decay={1.2} />
        </>
      ) : null}
      {golden ? (
        <pointLight position={[0.3, 1.8, 1.8]} color="#ffc890" intensity={1.6} distance={6} decay={1.2} />
      ) : null}

      {/* ---------- shell ---------- */}
      <mesh
        geometry={planeUV(SIDE_X * 2, FLOOR_Z1 - BACK_Z)}
        material={toon("#ffffff", rep(checkerTex("#efe5cf", "#79a2a4", "checkerHome"), 1 / 0.6, 1 / 0.6))}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, (FLOOR_Z1 + BACK_Z) / 2]}
        receiveShadow
      />
      <BackWall wp={wp} />
      <mesh
        geometry={planeUV(FLOOR_Z1 - BACK_Z, WALL_H)}
        material={wp}
        position={[-SIDE_X, WALL_H / 2, (FLOOR_Z1 + BACK_Z) / 2]}
        rotation={[0, Math.PI / 2, 0]}
        receiveShadow
      />
      <mesh
        geometry={planeUV(FLOOR_Z1 - BACK_Z, WALL_H)}
        material={wp}
        position={[SIDE_X, WALL_H / 2, (FLOOR_Z1 + BACK_Z) / 2]}
        rotation={[0, -Math.PI / 2, 0]}
        receiveShadow
      />
      <mesh
        geometry={planeUV(SIDE_X * 2, FLOOR_Z1 - BACK_Z)}
        position={[0, WALL_H, (FLOOR_Z1 + BACK_Z) / 2]}
        rotation={[Math.PI / 2, 0, 0]}
        material={toon("#f3ead8")}
      />
      <Wainscot />
      <WindowUnit variant={variant} season={season} frame={frame} />

      {/* ---------- dining ---------- */}
      <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[2.6, 2.3, 1]} receiveShadow>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", braidedRugTex(), { key: "rug" })} attach="material" />
      </mesh>
      <RoundTable />
      <HomeChair p={[HOME.marthaSeat[0], 0, HOME.marthaSeat[2]]} rotY={0} />
      <HomeChair p={[HOME.guestSeat[0], 0, HOME.guestSeat[2]]} rotY={Math.PI} />
      <Pendant on={pendantOn} variant={variant} />

      {/* table props */}
      {phone ? (
        <TablePhone p={HOME.phoneTable} rotY={-0.32} lit={phone.lit} buzz={phone.buzz} frame={frame} />
      ) : null}
      {cupcake ? (
        <>
          <Cupcake p={HOME.cupcake} frame={frame} lit={candlesLit} />
          {candlesLit ? (
            <CandleLight p={[HOME.cupcake[0], HOME.cupcake[1] + 0.25, HOME.cupcake[2] + 0.05]} frame={frame} seed={3} k={0.35} distance={1.2} />
          ) : null}
        </>
      ) : null}
      {cakes ? (
        <>
          <Cake p={HOME.cakeA} kind="danny" frame={frame} lit={candlesLit} rotY={0.15} />
          <Cake p={HOME.cakeB} kind="leo" frame={frame} lit={candlesLit} rotY={-0.15} />
          {candlesLit ? (
            <CandleLight p={[0, TABLE_Y + 0.4, 0.1]} frame={frame} seed={11} k={0.5} distance={2.2} />
          ) : null}
        </>
      ) : null}
      {dannyPhoto ? (
        <PhotoFrame p={HOME.dannyPhotoTable} rotY={0.25} w={0.17} tex={dannyPhotoTex()} frame="#c9a24a" />
      ) : null}
      {dinner ? <Dinner withPlates={!cakes} /> : null}
      {anyCandle ? (
        <Pool p={[0, TABLE_Y + 0.003, 0]} w={1.0} d={0.9} color="#ffa24a" k={0.08 * flicker(frame, 5)} />
      ) : null}

      {/* ---------- back-left: sideboard + shelf of memories ---------- */}
      <Sideboard lampOn={L.lampsOn} frame={frame} />
      <MemoryShelf />
      <PhotoFrame p={[-1.95, 2.18, BACK_Z + 0.02]} w={0.36} aspect={0.8} tex={samplerTex()} frame="#7a4a2e" mat="#f4ecd8" wall />
      <mesh position={[-1.0, 1.52, BACK_Z + 0.012]} scale={[0.22, 0.31, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", calendarTex())} attach="material" />
      </mesh>
      <M p={[-1.0, 1.68, BACK_Z + 0.02]} g="sphere" s={0.014} c="#b8342c" ink={false} cast={false} />

      {/* ---------- back-right: kitchen ---------- */}
      <Kitchen lampOn={L.lampsOn} />
      <Fridge />

      {/* ---------- side walls ---------- */}
      <LeftWall />
      <RightWall />

      {L.lampsOn ? <FairyLights frame={frame} /> : null}
      {golden ? <Dust frame={frame} /> : null}
    </group>
  );
};

// ------------------------------------------------------------------ lights
const SunThroughWindow: React.FC = () => {
  const light = useMemo(() => {
    const l = new THREE.DirectionalLight("#ffa858", 3.0);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    const c = l.shadow.camera;
    c.left = -5;
    c.right = 5;
    c.top = 5;
    c.bottom = -5;
    c.near = 0.5;
    c.far = 30;
    l.shadow.bias = -0.0005;
    l.shadow.normalBias = 0.02;
    return l;
  }, []);
  return (
    <>
      <primitive object={light} position={[-2.6, 3.9, -9.4]} />
      <primitive object={light.target} position={[0.45, 0, 0.8]} />
    </>
  );
};

const PendantSpot: React.FC<{ k: number }> = ({ k }) => {
  const light = useMemo(() => {
    const l = new THREE.SpotLight("#ffbb6e", k, 7, 0.95, 0.8, 1.4);
    l.castShadow = true;
    l.shadow.mapSize.set(1024, 1024);
    l.shadow.bias = -0.0008;
    l.shadow.camera.near = 0.1;
    return l;
  }, [k]);
  return (
    <>
      <primitive object={light} position={[0, SHADE_Y + 0.02, 0]} />
      <primitive object={light.target} position={[0, 0, 0]} />
    </>
  );
};

// ------------------------------------------------------------------ shell
const BackWall: React.FC<{ wp: THREE.Material }> = ({ wp }) => {
  const t = 0.24;
  const z = BACK_Z - t / 2;
  const lw = SIDE_X + (WIN.x - WIN.w / 2);
  const rw = SIDE_X - (WIN.x + WIN.w / 2);
  return (
    <group>
      <M g={boxUV(lw, WALL_H, t)} p={[-SIDE_X + lw / 2, WALL_H / 2, z]} mat={wp} ink={false} />
      <M g={boxUV(rw, WALL_H, t)} p={[SIDE_X - rw / 2, WALL_H / 2, z]} mat={wp} ink={false} />
      <M g={boxUV(WIN.w, WIN.sill, t)} p={[WIN.x, WIN.sill / 2, z]} mat={wp} ink={false} />
      <M g={boxUV(WIN.w, WALL_H - WIN.top, t)} p={[WIN.x, (WALL_H + WIN.top) / 2, z]} mat={wp} ink={false} />
    </group>
  );
};

const Wainscot: React.FC = () => {
  const bb = toon("#ffffff", rep(beadboardTex(), 1, 1));
  const H = 0.95;
  const rail = "#f6efe0";
  return (
    <group>
      <mesh geometry={planeUV(SIDE_X * 2, H)} material={bb} position={[0, H / 2, BACK_Z + 0.01]} receiveShadow />
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          geometry={planeUV(FLOOR_Z1 - BACK_Z, H)}
          material={bb}
          position={[s * (SIDE_X - 0.01), H / 2, (FLOOR_Z1 + BACK_Z) / 2]}
          rotation={[0, -s * Math.PI / 2, 0]}
          receiveShadow
        />
      ))}
      <M p={[0, H, BACK_Z + 0.03]} s={[SIDE_X * 2, 0.05, 0.05]} c={rail} ink={1.5} />
      <M p={[0, 0.06, BACK_Z + 0.03]} s={[SIDE_X * 2, 0.12, 0.05]} c="#e9dcc2" ink={false} />
      <M p={[0, WALL_H - 0.05, BACK_Z + 0.04]} s={[SIDE_X * 2, 0.1, 0.08]} c={rail} ink={1.5} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <M p={[s * (SIDE_X - 0.03), H, (FLOOR_Z1 + BACK_Z) / 2]} s={[0.05, 0.05, FLOOR_Z1 - BACK_Z]} c={rail} ink={false} />
          <M p={[s * (SIDE_X - 0.03), 0.06, (FLOOR_Z1 + BACK_Z) / 2]} s={[0.05, 0.12, FLOOR_Z1 - BACK_Z]} c="#e9dcc2" ink={false} />
          <M p={[s * (SIDE_X - 0.04), WALL_H - 0.05, (FLOOR_Z1 + BACK_Z) / 2]} s={[0.08, 0.1, FLOOR_Z1 - BACK_Z]} c={rail} ink={false} />
        </group>
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ window
const WindowUnit: React.FC<{
  variant: MarthaHomeProps["variant"];
  season: MarthaHomeProps["season"];
  frame: number;
}> = ({ variant, season, frame }) => {
  const time = variant === "golden" ? "day" : "night";
  const trim = "#f6efe0";
  const cy = (WIN.sill + WIN.top) / 2;
  const wh = WIN.top - WIN.sill;
  const outsideK = time === "night" ? (variant === "night" ? 0.85 : 0.95) : 1.12;
  const lace = useMemo(() => laceTex(), []);
  const ging = toon("#ffffff", rep(ginghamTex(), 4, 1));
  return (
    <group>
      {/* the world outside */}
      <mesh position={[WIN.x, cy + 0.25, BACK_Z - 2.6]} scale={[5.6, 4.2, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={glow("#ffffff", outsideK, homeOutsideTex(time, season), { fog: false })} attach="material" />
      </mesh>
      {season === "rain" ? (
        <Rain frame={frame} center={[WIN.x, cy, BACK_Z - 1.1]} size={[2.6, 2.6, 1.6]} count={360} seed={41} opacity={0.42} thick={0.005} len={0.3} speed={0.28} />
      ) : null}
      {season === "snow" ? (
        <Snow frame={frame} center={[WIN.x, cy, BACK_Z - 1.0]} size={[2.8, 2.6, 1.4]} count={240} seed={42} />
      ) : null}
      {season === "snow" ? (
        <M p={[WIN.x, WIN.sill + 0.03, BACK_Z - 0.32]} s={[WIN.w + 0.2, 0.07, 0.2]} c="#eef3ff" ink={1.5} cast={false} />
      ) : null}
      {/* reveal */}
      <M p={[WIN.x - WIN.w / 2 - 0.02, cy, BACK_Z - 0.12]} s={[0.04, wh, 0.24]} c={trim} ink={false} />
      <M p={[WIN.x + WIN.w / 2 + 0.02, cy, BACK_Z - 0.12]} s={[0.04, wh, 0.24]} c={trim} ink={false} />
      <M p={[WIN.x, WIN.top + 0.02, BACK_Z - 0.12]} s={[WIN.w, 0.04, 0.24]} c={trim} ink={false} />
      {/* casing */}
      <M p={[WIN.x, WIN.top + 0.06, BACK_Z + 0.03]} s={[WIN.w + 0.24, 0.12, 0.07]} c={trim} ink={2} />
      <M p={[WIN.x - WIN.w / 2 - 0.06, cy, BACK_Z + 0.03]} s={[0.12, wh + 0.12, 0.07]} c={trim} ink={2} />
      <M p={[WIN.x + WIN.w / 2 + 0.06, cy, BACK_Z + 0.03]} s={[0.12, wh + 0.12, 0.07]} c={trim} ink={2} />
      {/* sash bars: two casements, 3 lites each */}
      <M p={[WIN.x, cy, BACK_Z - 0.12]} s={[0.06, wh, 0.06]} c={trim} ink={1.5} />
      {[0.42, 0.84].map((f) => (
        <M key={f} p={[WIN.x, WIN.sill + wh * f, BACK_Z - 0.12]} s={[WIN.w, 0.04, 0.045]} c={trim} ink={1} />
      ))}
      {/* glass effects */}
      <mesh position={[WIN.x, cy, BACK_Z - 0.1]} scale={[WIN.w, wh, 1]} renderOrder={4}>
        <planeGeometry args={[1, 1]} />
        <primitive object={glow("#9fb8e8", 0.1, glassStreakTex(), { additive: true })} attach="material" />
      </mesh>
      {season === "rain" ? (
        <mesh position={[WIN.x, cy, BACK_Z - 0.105]} scale={[WIN.w, wh, 1]} renderOrder={4}>
          <planeGeometry args={[1, 1]} />
          <primitive
            object={glow(time === "night" ? "#bcc8ff" : "#ffffff", 0.32, rep(rainGlassTex(), 2.2, 2), { additive: true })}
            attach="material"
          />
        </mesh>
      ) : null}
      {season === "snow" ? (
        <mesh position={[WIN.x, cy, BACK_Z - 0.105]} scale={[WIN.w, wh, 1]} renderOrder={4}>
          <planeGeometry args={[1, 1]} />
          <primitive object={glow("#dfe8ff", 0.35, frostTex(), { additive: true })} attach="material" />
        </mesh>
      ) : null}
      {/* sill + apron */}
      <M p={[WIN.x, WIN.sill - 0.03, BACK_Z + 0.07]} s={[WIN.w + 0.4, 0.06, 0.28]} c={trim} ink={2} />
      <M p={[WIN.x, WIN.sill - 0.1, BACK_Z + 0.03]} s={[WIN.w + 0.22, 0.08, 0.06]} c={trim} ink={1.5} />
      {/* geranium + tiny watering can on the sill */}
      <group position={[WIN.x + 0.42, WIN.sill, BACK_Z + 0.09]}>
        <M g="cyl8" p={[0, 0.07, 0]} s={[0.14, 0.14, 0.14]} c="#c0623c" ink={1.5} />
        <M g="cyl8" p={[0, 0.145, 0]} s={[0.16, 0.025, 0.16]} c="#c0623c" ink={1.5} />
        <Bush p={[0, 0.12, 0]} s={0.16} c="#4f8a46" flowers="#e8404a" seed={71} />
      </group>
      <group position={[WIN.x - 0.45, WIN.sill, BACK_Z + 0.1]}>
        <M g="cyl8" p={[0, 0.05, 0]} s={[0.1, 0.1, 0.1]} c="#e9e2d0" ink={1.5} />
        <M g="ico" p={[0, 0.13, 0]} s={[0.13, 0.11, 0.13]} c="#6aa84f" ink={1.5} />
      </group>
      {/* cafe curtain (lower half, sheer lace) on a brass rod */}
      <M g="cyl8" p={[WIN.x, WIN.sill + wh * 0.45, BACK_Z + 0.0]} r={[0, 0, Math.PI / 2]} s={[0.018, WIN.w + 0.08, 0.018]} c="#c9a24a" ink={1} />
      <mesh position={[WIN.x, WIN.sill + wh * 0.225, BACK_Z + 0.004]} scale={[WIN.w, wh * 0.45, 1]} renderOrder={5}>
        <planeGeometry args={[1, 1]} />
        <primitive object={glow("#fff6e6", variant === "night" ? 0.45 : 0.85, lace, { transparent: true, fog: true })} attach="material" />
      </mesh>
      {/* gingham valance + side panels */}
      <M g="cyl8" p={[WIN.x, WIN.top + 0.22, BACK_Z + 0.12]} r={[0, 0, Math.PI / 2]} s={[0.03, WIN.w + 0.9, 0.03]} c="#c9a24a" ink={1.5} />
      <M g={boxUV(WIN.w + 0.7, 0.24, 0.05)} p={[WIN.x, WIN.top + 0.12, BACK_Z + 0.15]} mat={ging} ink={2} />
      {[-0.6, -0.3, 0, 0.3, 0.6].map((dx) => (
        <M key={dx} g="sphere" p={[WIN.x + dx * (WIN.w + 0.7) / 1.3, WIN.top + 0.0, BACK_Z + 0.15]} s={[0.3, 0.09, 0.05]} mat={ging} ink={1.5} cast={false} />
      ))}
      {[-1, 1].map((s) => (
        <group key={s} position={[WIN.x + s * (WIN.w / 2 + 0.24), 0, BACK_Z + 0.13]}>
          {[-0.07, 0, 0.07].map((dx, i) => (
            <M
              key={i}
              g="cyl8"
              p={[dx, WIN.top - 0.55, 0]}
              s={[0.09, 1.3, 0.06]}
              c="#d99a9a"
              ink={i !== 1 ? 1.5 : false}
            />
          ))}
          <M g="cyl8" p={[0, WIN.top - 0.85, 0.02]} s={[0.26, 0.05, 0.09]} c="#f6efe0" ink={1} />
        </group>
      ))}
      {/* light through the window */}
      {variant === "night" ? <Shaft color="#7d93e8" k={0.11} /> : null}
      {variant === "golden" ? <Shaft color="#ffae5c" k={0.17} /> : null}
      {variant === "warmNight" ? (
        // tea lights on the sill
        [-0.22, 0, 0.22].map((dx, i) => (
          <group key={i} position={[WIN.x + dx, WIN.sill, BACK_Z + 0.12]}>
            <M g="cyl" p={[0, 0.02, 0]} s={[0.05, 0.04, 0.05]} mat={glow("#ffd9a0", 0.9, null, { opacity: 0.7 })} ink={1} cast={false} />
            <Flame p={[0, 0.04, 0]} frame={frame} seed={30 + i} size={0.7} />
          </group>
        ))
      ) : null}
    </group>
  );
};

const laceTex = () =>
  canvasTex(
    "lace",
    256,
    128,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = "rgba(255,255,255,0.55)";
      c.fillRect(0, 0, w, h);
      // gathered folds
      for (let x = 0; x < w; x += 16) {
        c.fillStyle = "rgba(255,255,255,0.35)";
        c.fillRect(x, 0, 6, h);
      }
      // lace holes + scalloped bottom
      c.globalCompositeOperation = "destination-out";
      for (let y = 18; y < h - 20; y += 22)
        for (let x = (y / 22) % 2 ? 8 : 20; x < w; x += 24) {
          c.beginPath();
          c.arc(x, y, 5, 0, 7);
          c.fill();
        }
      for (let x = 0; x < w; x += 24) {
        c.beginPath();
        c.arc(x + 12, h + 4, 12, 0, 7);
        c.fill();
      }
      c.globalCompositeOperation = "source-over";
      c.strokeStyle = "rgba(255,255,255,0.9)";
      c.lineWidth = 2;
      for (let x = 0; x < w; x += 24) {
        c.beginPath();
        c.arc(x + 12, h + 4, 14, Math.PI, 0);
        c.stroke();
      }
    },
    false,
  );

const ginghamTex = () =>
  canvasTex("gingham", 64, 64, (c, w, h) => {
    c.fillStyle = "#fbf3ea";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "rgba(201,96,104,0.5)";
    c.fillRect(0, 0, w / 2, h);
    c.fillRect(0, 0, w, h / 2);
    c.fillStyle = "rgba(201,96,104,0.4)";
    c.fillRect(0, 0, w / 2, h / 2);
  });

const glassStreakTex = () =>
  canvasTex(
    "glassstreakHome",
    128,
    128,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = "rgba(255,255,255,0.8)";
      c.beginPath();
      c.moveTo(w * 0.1, h);
      c.lineTo(w * 0.32, h);
      c.lineTo(w * 0.88, 0);
      c.lineTo(w * 0.68, 0);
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

const shaftFadeTex = () =>
  canvasTex(
    "shaftfadeHome",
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

/** Soft light sheet from the window opening down toward the table/floor. */
const Shaft: React.FC<{ color: string; k: number }> = ({ color, k }) => {
  const g = useMemo(() => {
    const top0: V3 = [WIN.x - WIN.w / 2, WIN.top, BACK_Z];
    const top1: V3 = [WIN.x + WIN.w / 2, WIN.top, BACK_Z];
    const bot0: V3 = [WIN.x - WIN.w / 2 + 0.9, 0.02, BACK_Z + 3.0];
    const bot1: V3 = [WIN.x + WIN.w / 2 + 0.9, 0.02, BACK_Z + 3.0];
    const s0: V3 = [WIN.x - WIN.w / 2, WIN.sill, BACK_Z];
    const s1: V3 = [WIN.x + WIN.w / 2, WIN.sill, BACK_Z];
    const f0: V3 = [WIN.x - WIN.w / 2 + 0.5, 0.02, BACK_Z + 1.4];
    const f1: V3 = [WIN.x + WIN.w / 2 + 0.5, 0.02, BACK_Z + 1.4];
    const pos = [...top0, ...top1, ...bot1, ...top0, ...bot1, ...bot0, ...s0, ...s1, ...f1, ...s0, ...f1, ...f0];
    const uv = [0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0];
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geom.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return geom;
  }, []);
  return (
    <mesh geometry={g} renderOrder={6}>
      <primitive object={glow(color, k, shaftFadeTex(), { additive: true, side: THREE.DoubleSide })} attach="material" />
    </mesh>
  );
};

// ------------------------------------------------------------------ table + chairs + pendant
const RoundTable: React.FC = () => {
  const wood = "#8a5634";
  const skirt = useMemo(
    () => customGeo("clothSkirt", () => new THREE.CylinderGeometry(0.62, 0.67, 0.24, 48, 1, true)),
    [],
  );
  return (
    <group>
      {/* pedestal + feet */}
      <M g="cyl" p={[0, 0.34, 0]} s={[0.12, 0.6, 0.12]} c={wood} ink={2} />
      <M g="sphere" p={[0, 0.2, 0]} s={[0.2, 0.14, 0.2]} c={wood} ink={2} />
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        return (
          <M
            key={i}
            p={[Math.cos(a) * 0.2, 0.05, Math.sin(a) * 0.2]}
            r={[0, -a, 0.2]}
            s={[0.4, 0.07, 0.08]}
            c={wood}
            ink={2}
          />
        );
      })}
      <M g="cyl" p={[0, 0.725, 0]} s={[1.1, 0.05, 1.1]} c={wood} ink={2} />
      {/* tablecloth */}
      <M g={skirt} p={[0, 0.645, 0]} mat={toon("#ffffff", rep(clothSkirtTex(), 12, 1), { side: THREE.DoubleSide })} ink={2} />
      <mesh position={[0, TABLE_Y - 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.24, 1.24, 1]} receiveShadow>
        <circleGeometry args={[0.5, 48]} />
        <primitive object={toon("#ffffff", clothTopTex())} attach="material" />
      </mesh>
    </group>
  );
};

/** Spindle-back kitchen chair with a tie-on cushion. Seat 0.47, faces +X (back on -X). */
const HomeChair: React.FC<{ p: V3; rotY: number }> = ({ p, rotY }) => {
  const c = "#a06a40";
  const cushion = toon("#ffffff", rep(ginghamTex(), 3, 3));
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {[
        [0.19, 0.19],
        [-0.19, 0.19],
        [0.19, -0.19],
        [-0.19, -0.19],
      ].map(([x, z], i) => (
        <M key={i} g="cyl8" p={[x, 0.22, z]} r={[z * 0.25, 0, -x * 0.25]} s={[0.045, 0.45, 0.045]} c={c} ink={2} />
      ))}
      <M g="cyl" p={[0, 0.45, 0]} s={[0.46, 0.045, 0.46]} c={c} ink={2} />
      <M g="cyl" p={[0, 0.49, 0]} s={[0.4, 0.045, 0.4]} mat={cushion} ink={2} />
      {/* spindle back */}
      {[-0.15, -0.075, 0, 0.075, 0.15].map((z, i) => (
        <M key={i} g="cyl8" p={[-0.2, 0.75, z]} r={[0, 0, 0.08]} s={[0.022, 0.5, 0.022]} c={c} ink={i === 0 || i === 4 ? 2 : 1} />
      ))}
      <M g="cyl8" p={[-0.22, 1.0, 0]} r={[Math.PI / 2, 0, 0.08]} s={[0.06, 0.44, 0.06]} c={c} ink={2} />
      <M g="sphere" p={[-0.22, 1.0, 0.23]} s={0.05} c={c} ink={1.5} />
      <M g="sphere" p={[-0.22, 1.0, -0.23]} s={0.05} c={c} ink={1.5} />
    </group>
  );
};

const Pendant: React.FC<{ on: boolean; variant: MarthaHomeProps["variant"] }> = ({ on, variant }) => {
  const shade = useMemo(
    () => customGeo("domeShade", () => new THREE.SphereGeometry(0.5, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
    [],
  );
  const cone = useMemo(
    () => customGeo("lightCone", () => new THREE.CylinderGeometry(0.2, 0.78, 1, 32, 1, true)),
    [],
  );
  const coneTex = useMemo(
    () =>
      canvasTex(
        "lightConeFade",
        16,
        128,
        (c, w, h) => {
          const g = c.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, "rgba(255,255,255,0.9)");
          g.addColorStop(0.7, "rgba(255,255,255,0.25)");
          g.addColorStop(1, "rgba(255,255,255,0)");
          c.fillStyle = g;
          c.fillRect(0, 0, w, h);
        },
        false,
      ),
    [],
  );
  const coneH = SHADE_Y - TABLE_Y - 0.02;
  return (
    <group>
      <M g="cyl8" p={[0, (WALL_H + SHADE_Y + 0.22) / 2, 0]} s={[0.012, WALL_H - SHADE_Y - 0.22, 0.012]} c="#2a2228" ink={false} cast={false} />
      <M g="cyl" p={[0, WALL_H - 0.02, 0]} s={[0.16, 0.04, 0.16]} c="#c9a24a" ink={1.5} cast={false} />
      <M g="cyl" p={[0, SHADE_Y + 0.22, 0]} s={[0.07, 0.06, 0.07]} c="#c9a24a" ink={1.5} cast={false} />
      {/* enamel dome: ochre outside, cream glowing inside */}
      <M g={shade} p={[0, SHADE_Y, 0]} s={[0.6, 0.42, 0.6]} c="#c8862e" ink={2} cast={false} />
      <mesh geometry={shade} position={[0, SHADE_Y, 0]} scale={[0.592, 0.412, 0.592]}>
        <primitive
          object={on ? glow("#ffe6b8", 1.35, null, { side: THREE.BackSide }) : toon("#efe2c6", null, { side: THREE.BackSide })}
          attach="material"
        />
      </mesh>
      <M g="torus" p={[0, SHADE_Y, 0]} r={[Math.PI / 2, 0, 0]} s={[0.6, 0.6, 0.3]} c="#f6efe0" ink={1.5} cast={false} />
      <M g="sphere" p={[0, SHADE_Y + 0.05, 0]} s={0.11} mat={on ? glow("#fff0c8", 3.0) : toon("#d8d0c0")} ink={false} cast={false} />
      {on ? (
        <>
          <GlowSprite p={[0, SHADE_Y + 0.02, 0]} size={1.1} color="#ffbe72" opacity={variant === "night" ? 0.55 : 0.45} />
          <mesh geometry={cone} position={[0, TABLE_Y + 0.01 + coneH / 2, 0]} scale={[1, coneH, 1]} renderOrder={6}>
            <primitive
              object={glow("#ffc27a", variant === "night" ? 0.045 : 0.03, coneTex, { additive: true, side: THREE.DoubleSide })}
              attach="material"
            />
          </mesh>
          <Pool p={[0, TABLE_Y + 0.002, 0]} w={1.5} d={1.5} color="#ffb762" k={variant === "night" ? 0.1 : 0.07} />
          <Pool p={[0, 0.01, 0]} w={3.2} d={3.0} color="#ffae5a" k={variant === "night" ? 0.06 : 0.04} />
        </>
      ) : null}
    </group>
  );
};

// ------------------------------------------------------------------ dinner
const Dinner: React.FC<{ withPlates: boolean }> = ({ withPlates }) => {
  const [mx, , mz] = HOME.marthaSeat;
  const [gx, , gz] = HOME.guestSeat;
  return (
    <group>
      {withPlates ? (
        <>
          <DinnerPlate p={[mx + 0.44, TABLE_Y, mz + 0.02]} seed={801} rotY={0} />
          <DinnerPlate p={[gx - 0.44, TABLE_Y, gz + 0.02]} seed={802} rotY={Math.PI} />
          <Cutlery p={[mx + 0.44, TABLE_Y, mz + 0.02]} rotY={0} />
          <Cutlery p={[gx - 0.44, TABLE_Y, gz + 0.02]} rotY={Math.PI} napkin="#9cc0d8" />
          {/* gravy boat + bread */}
          <group position={[0.02, TABLE_Y, 0.26]}>
            <M g="sphere" p={[0, 0.03, 0]} s={[0.12, 0.06, 0.07]} c="#f6f1e6" ink={1.5} />
            <M g="sphere" p={[0, 0.05, 0]} s={[0.1, 0.012, 0.05]} c="#7a3e20" ink={false} cast={false} />
            <M g="cone8" p={[0.065, 0.05, 0]} r={[0, 0, -1.2]} s={[0.03, 0.05, 0.03]} c="#f6f1e6" ink={1} />
          </group>
        </>
      ) : null}
      <WaterGlass p={[mx + 0.42, TABLE_Y, mz - 0.27]} fill="#f6e08a" />
      <WaterGlass p={[gx - 0.42, TABLE_Y, gz - 0.27]} fill="#f6e08a" />
      <FlowerVase p={[0, TABLE_Y, withPlates ? -0.2 : -0.36]} s={withPlates ? 1 : 0.85} />
    </group>
  );
};

// ------------------------------------------------------------------ back-left
const Sideboard: React.FC<{ lampOn: boolean; frame: number }> = ({ lampOn, frame }) => {
  const wood = "#7a4a2e";
  const door = toon("#c49064", cabinetDoorTex());
  const x = -1.95;
  const z = BACK_Z + 0.22;
  return (
    <group position={[x, 0, z]}>
      <M p={[0, 0.44, 0]} s={[1.5, 0.76, 0.42]} c={wood} />
      <M p={[0, 0.84, 0.01]} s={[1.58, 0.05, 0.46]} c="#6a3e24" ink={2} />
      {[-0.55, -0.18, 0.18, 0.55].map((dx) => (
        <mesh key={dx} position={[dx, 0.42, 0.212]} scale={[0.34, 0.6, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={door} attach="material" />
        </mesh>
      ))}
      {[-0.55, -0.18, 0.18, 0.55].map((dx) => (
        <M key={`k${dx}`} g="sphere" p={[dx + (dx < 0 ? 0.12 : -0.12), 0.5, 0.23]} s={0.03} c="#d9a640" ink={1} cast={false} />
      ))}
      {[-0.65, 0.65].map((dx) => (
        <M key={`f${dx}`} g="cone8" p={[dx, 0.03, 0.12]} r={[Math.PI, 0, 0]} s={[0.06, 0.08, 0.06]} c="#5a3620" ink={1} />
      ))}
      {/* lace runner */}
      <M p={[0, 0.868, 0.02]} s={[1.2, 0.004, 0.3]} c="#fbf6ea" ink={1} cast={false} />
      {/* table lamp */}
      <group position={[-0.55, 0.87, 0]}>
        <M g="sphere" p={[0, 0.1, 0]} s={[0.16, 0.2, 0.16]} c="#6a9aa8" ink={1.5} />
        <M g="cyl8" p={[0, 0.25, 0]} s={[0.02, 0.12, 0.02]} c="#c9a24a" ink={false} />
        <M
          g="cyl"
          p={[0, 0.38, 0]}
          s={[0.3, 0.2, 0.3]}
          mat={lampOn ? glow("#ffd59a", 1.3) : toon("#f2e2c4")}
          ink={2}
        />
        {lampOn ? <GlowSprite p={[0, 0.36, 0.05]} size={0.9} color="#ffbf70" opacity={0.55} /> : null}
      </group>
      {/* vase of dried flowers + small radio */}
      <group position={[0.55, 0.87, -0.02]}>
        <M g="cyl" p={[0, 0.1, 0]} s={[0.09, 0.2, 0.09]} c="#e9e2d0" ink={1.5} />
        {[0, 1, 2, 3, 4].map((i) => (
          <M
            key={i}
            g="sphere"
            p={[Math.sin(i * 1.3) * 0.06, 0.28 + (i % 2) * 0.04, Math.cos(i * 1.3) * 0.03]}
            s={0.05}
            c={["#d9b06a", "#c98a7a", "#efe2c4", "#b8805a", "#d99a9a"][i]}
            ink={1}
            cast={false}
          />
        ))}
      </group>
      <group position={[0.15, 0.87, 0.02]}>
        <M p={[0, 0.07, 0]} s={[0.24, 0.14, 0.1]} c="#a8423a" ink={1.5} />
        <M g="cyl" p={[-0.05, 0.075, 0.051]} r={[Math.PI / 2, 0, 0]} s={[0.08, 0.01, 0.08]} c="#e9dcc2" ink={false} />
        <M p={[0.07, 0.075, 0.051]} s={[0.06, 0.08, 0.004]} c="#f2c66a" ink={false} />
      </group>
      {/* two taper candles (lit on warm nights) */}
      {[-0.2, -0.08].map((dx, i) => (
        <group key={`t${i}`} position={[dx, 0.87, 0.05]}>
          <M g="cyl8" p={[0, 0.02, 0]} s={[0.06, 0.04, 0.06]} c="#c9a24a" ink={1} />
          <M g="cyl8" p={[0, 0.14, 0]} s={[0.022, 0.22, 0.022]} c="#f6efe0" ink={1} />
          {lampOn ? <Flame p={[0, 0.255, 0]} frame={frame} seed={40 + i} size={0.9} /> : null}
        </group>
      ))}
    </group>
  );
};

const MemoryShelf: React.FC = () => {
  const [sx, sy, sz] = HOME.shelf;
  const vines = useMemo(() => {
    const r = mulberry32(901);
    return Array.from({ length: 9 }).map((_, i) => ({
      p: [0.02 * (r() - 0.5), -0.05 - i * 0.055, 0.05 + 0.02 * Math.sin(i)] as V3,
      s: 0.05 + r() * 0.02,
    }));
  }, []);
  return (
    <group>
      <M p={[sx, sy - 0.025, sz + 0.02]} s={[1.5, 0.05, 0.24]} c="#7a4a2e" ink={2} />
      {[-0.6, 0.6].map((dx) => (
        <M key={dx} p={[sx + dx, sy - 0.11, sz - 0.05]} s={[0.04, 0.14, 0.12]} c="#6a3e24" ink={1.5} />
      ))}
      {/* Danny, big and central */}
      <PhotoFrame p={[sx, sy, sz + 0.03]} w={0.24} tex={dannyPhotoTex()} frame="#c9a24a" />
      <PhotoFrame p={[sx + 0.36, sy, sz + 0.03]} rotY={-0.18} w={0.17} tex={weddingPhotoTex()} frame="#5a3620" />
      <PhotoFrame p={[sx - 0.34, sy, sz + 0.03]} rotY={0.2} w={0.13} aspect={1.2} tex={pictureTex(1)} frame="#e9e2d0" />
      {/* books + bird + trailing plant */}
      <mesh position={[sx + 0.6, sy + 0.08, sz + 0.03]} scale={[0.18, 0.16, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", rep(booksTex(), 0.7, 1))} attach="material" />
      </mesh>
      <M p={[sx + 0.6, sy + 0.08, sz - 0.03]} s={[0.18, 0.16, 0.12]} c="#6a4a3a" ink={1.5} />
      <group position={[sx - 0.15, sy, sz + 0.06]}>
        <M g="sphere" p={[0, 0.035, 0]} s={[0.07, 0.05, 0.05]} c="#7fb0c8" ink={1} />
        <M g="sphere" p={[0.03, 0.065, 0]} s={0.035} c="#7fb0c8" ink={1} />
        <M g="cone8" p={[0.052, 0.065, 0]} r={[0, 0, -Math.PI / 2]} s={[0.012, 0.02, 0.012]} c="#f2b030" ink={false} />
      </group>
      <group position={[sx - 0.6, sy, sz + 0.03]}>
        <M g="cyl8" p={[0, 0.06, 0]} s={[0.12, 0.12, 0.12]} c="#e9e2d0" ink={1.5} />
        <M g="ico" p={[0, 0.14, 0]} s={[0.17, 0.1, 0.17]} c="#5a9a4a" ink={1.5} />
        {vines.map((v, i) => (
          <M key={i} g="ico" p={v.p} s={v.s} c={i % 2 ? "#5a9a4a" : "#6aaa52"} ink={1} cast={false} />
        ))}
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ kitchen
const Kitchen: React.FC<{ lampOn: boolean }> = ({ lampOn }) => {
  const cab = "#ecd398";
  const door = toon(cab, cabinetDoorTex());
  const x0 = 0.95;
  const x1 = 2.5;
  const cx = (x0 + x1) / 2;
  const w = x1 - x0;
  const z = BACK_Z + 0.3;
  return (
    <group>
      {/* backsplash */}
      <mesh position={[cx, 1.21, BACK_Z + 0.015]} geometry={planeUV(w, 0.6)}>
        <primitive object={toon("#ffffff", rep(tileTex(), 1 / 0.4, 1 / 0.4))} attach="material" />
      </mesh>
      {/* base cabinets */}
      <M p={[cx, 0.46, z]} s={[w, 0.82, 0.58]} c={cab} />
      <M p={[cx, 0.04, z + 0.02]} s={[w - 0.04, 0.08, 0.54]} c="#5a4636" ink={false} />
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[x0 + w * (i + 0.5) / 4, 0.47, z + 0.292]} scale={[w / 4 - 0.03, 0.66, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={door} attach="material" />
        </mesh>
      ))}
      {[0, 1, 2, 3].map((i) => (
        <M key={`h${i}`} p={[x0 + w * (i + 0.5) / 4 + (i % 2 ? -0.1 : 0.1), 0.66, z + 0.305]} s={[0.012, 0.08, 0.02]} c="#c9a24a" ink={1} cast={false} />
      ))}
      <M g={boxUV(w + 0.06, 0.045, 0.64)} p={[cx, 0.895, z + 0.02]} c="#a87448" ink={2} />
      {/* dish towel */}
      <M p={[x0 + 0.5, 0.74, z + 0.33]} s={[0.2, 0.28, 0.01]} mat={toon("#ffffff", rep(ginghamTex(), 1.5, 2))} ink={1.5} cast={false} />
      {/* upper cabinets + open shelf of mugs */}
      <M p={[cx + 0.15, 1.95, BACK_Z + 0.17]} s={[w - 0.3, 0.6, 0.34]} c={cab} />
      {[0, 1].map((i) => (
        <mesh key={`u${i}`} position={[x0 + 0.3 + (w - 0.3) * (i + 0.5) / 2, 1.95, BACK_Z + 0.342]} scale={[(w - 0.3) / 2 - 0.04, 0.52, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={door} attach="material" />
        </mesh>
      ))}
      <M p={[x0 + 0.13, 1.7, BACK_Z + 0.13]} s={[0.26, 0.03, 0.24]} c="#a87448" ink={1.5} />
      <M p={[x0 + 0.13, 2.0, BACK_Z + 0.13]} s={[0.26, 0.03, 0.24]} c="#a87448" ink={1.5} />
      {[0, 1].map((i) => (
        <group key={`m${i}`} position={[x0 + 0.07 + i * 0.12, 1.715, BACK_Z + 0.15]}>
          <M g="cyl" p={[0, 0.045, 0]} s={[0.075, 0.09, 0.075]} c={i ? "#e86a5a" : "#6a9ac8"} ink={1} />
          <M g="torus" p={[0.045, 0.045, 0]} s={[0.04, 0.04, 0.04]} c={i ? "#e86a5a" : "#6a9ac8"} ink={false} />
        </group>
      ))}
      <M g="cyl" p={[x0 + 0.13, 2.04, BACK_Z + 0.15]} s={[0.2, 0.02, 0.2]} c="#f6efe0" ink={1} />
      <M g="cyl" p={[x0 + 0.13, 2.06, BACK_Z + 0.15]} s={[0.2, 0.02, 0.2]} c="#f6efe0" ink={1} />
      {/* under-cabinet light strip */}
      <M p={[cx + 0.15, 1.645, BACK_Z + 0.27]} s={[w - 0.4, 0.015, 0.03]} mat={lampOn ? glow("#ffd59a", 1.6) : toon("#e9dcc2")} ink={false} cast={false} />
      {lampOn ? <Pool p={[cx + 0.15, 0.92, BACK_Z + 0.3]} w={w} d={0.6} color="#ffb862" k={0.3} /> : null}
      {/* red enamel kettle */}
      <group position={[x0 + 0.28, 0.917, BACK_Z + 0.32]} rotation={[0, 0.4, 0]}>
        <M g="sphere" p={[0, 0.09, 0]} s={[0.2, 0.17, 0.2]} c="#d8463a" ink={2} />
        <M g="cyl" p={[0, 0.005, 0]} s={[0.15, 0.015, 0.15]} c="#d8463a" ink={1} />
        <M g="cyl" p={[0, 0.17, 0]} s={[0.08, 0.025, 0.08]} c="#f6efe0" ink={1} />
        <M g="sphere" p={[0, 0.195, 0]} s={0.03} c="#2a2228" ink={1} />
        <M g="cone8" p={[0.12, 0.12, 0]} r={[0, 0, -0.9]} s={[0.04, 0.12, 0.04]} c="#d8463a" ink={1.5} />
        <M g="torus" p={[0, 0.2, 0]} r={[0, Math.PI / 2, 0]} s={[0.15, 0.12, 0.15]} c="#2a2228" ink={1} />
      </group>
      {/* canisters */}
      {[0, 1, 2].map((i) => (
        <group key={`c${i}`} position={[x0 + 0.62 + i * 0.15, 0.917, BACK_Z + 0.16]}>
          <M g="cyl" p={[0, (0.2 - i * 0.03) / 2, 0]} s={[0.12, 0.2 - i * 0.03, 0.12]} c="#f6efe0" ink={1.5} />
          <M g="cyl" p={[0, 0.2 - i * 0.03 + 0.012, 0]} s={[0.13, 0.025, 0.13]} c="#c9463b" ink={1} />
        </group>
      ))}
      {/* bread bin + herb pot */}
      <group position={[x0 + 1.2, 0.917, BACK_Z + 0.27]}>
        <M p={[0, 0.09, 0]} s={[0.3, 0.18, 0.22]} c="#7fa9a8" ink={2} />
        <M g="cyl" p={[0, 0.18, 0]} r={[0, 0, Math.PI / 2]} s={[0.22, 0.3, 0.12]} c="#7fa9a8" ink={1.5} />
      </group>
      <group position={[x0 + 0.95, 0.917, BACK_Z + 0.42]}>
        <M g="cyl8" p={[0, 0.05, 0]} s={[0.1, 0.1, 0.1]} c="#c0623c" ink={1.5} />
        <M g="ico" p={[0, 0.13, 0]} s={[0.14, 0.12, 0.14]} c="#6aa84f" ink={1.5} />
      </group>
    </group>
  );
};

const Fridge: React.FC = () => {
  const x = 2.84;
  const z = BACK_Z + 0.34;
  const w = 0.68;
  const d = 0.62;
  const h = 1.6;
  const col = "#b9dcc8";
  const fz = z + d / 2;
  const magnets = useMemo(() => {
    const r = mulberry32(951);
    const cols = ["#e8404a", "#f2c04f", "#4a8ae0", "#7ad85a", "#e86ab0"];
    return Array.from({ length: 9 }).map((_, i) => ({
      p: [x - w / 2 + 0.08 + r() * (w - 0.16), 0.7 + r() * 0.8, fz + 0.012] as V3,
      c: cols[i % cols.length],
      heart: i % 3 === 0,
    }));
  }, [fz]);
  return (
    <group>
      <M p={[x, h / 2, z]} s={[w, h, d]} c={col} />
      <M g="cyl" p={[x, h, z]} r={[0, 0, Math.PI / 2]} s={[0.16, w, d]} c={col} ink={2} />
      <M p={[x, 1.18, fz + 0.002]} s={[w - 0.02, 0.012, 0.01]} c="#8ab8a0" ink={false} cast={false} />
      <M p={[x - w / 2 + 0.06, 1.35, fz + 0.03]} s={[0.025, 0.2, 0.04]} c="#e4e6ee" ink={1.5} />
      <M p={[x - w / 2 + 0.06, 0.85, fz + 0.03]} s={[0.025, 0.3, 0.04]} c="#e4e6ee" ink={1.5} />
      <M p={[x, 0.04, z + 0.05]} s={[w - 0.06, 0.08, d - 0.1]} c="#4a4a52" ink={false} />
      {/* Danny's drawing, a photo strip and a list */}
      <group position={[x + 0.08, 0.98, fz + 0.008]} rotation={[0, 0, -0.06]}>
        <mesh scale={[0.26, 0.325, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", kidDrawingTex())} attach="material" />
        </mesh>
        <M g="sphere" p={[0, 0.16, 0.006]} s={[0.035, 0.035, 0.015]} c="#e8404a" ink={1} cast={false} />
      </group>
      <group position={[x - 0.14, 1.36, fz + 0.008]} rotation={[0, 0, 0.1]}>
        <mesh scale={[0.12, 0.15, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", dannyPhotoTex())} attach="material" />
        </mesh>
        <M g="sphere" p={[0, 0.075, 0.006]} s={[0.025, 0.025, 0.012]} c="#4a8ae0" ink={1} cast={false} />
      </group>
      <group position={[x + 0.16, 1.4, fz + 0.008]} rotation={[0, 0, -0.04]}>
        <mesh scale={[0.11, 0.17, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", listTex())} attach="material" />
        </mesh>
      </group>
      {magnets.map((m, i) =>
        m.heart ? (
          <M key={i} g="sphere" p={m.p} s={[0.035, 0.03, 0.014]} c={m.c} ink={1} cast={false} />
        ) : (
          <M key={i} g="cyl" p={m.p} r={[Math.PI / 2, 0, 0]} s={[0.03, 0.012, 0.03]} c={m.c} ink={1} cast={false} />
        ),
      )}
      {/* a little pot on top */}
      <M g="cyl8" p={[x + 0.1, h + 0.2, z]} s={[0.14, 0.12, 0.14]} c="#e9e2d0" ink={1.5} />
      <M g="ico" p={[x + 0.1, h + 0.3, z]} s={[0.2, 0.14, 0.2]} c="#5a9a4a" ink={1.5} />
    </group>
  );
};

const listTex = () =>
  canvasTex(
    "shopList",
    96,
    150,
    (c, w, h) => {
      c.fillStyle = "#fffbe8";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "rgba(90,130,200,0.5)";
      for (let y = 26; y < h; y += 16) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(w, y);
        c.stroke();
      }
      c.strokeStyle = "#3a3a6a";
      c.lineWidth = 2;
      const r = mulberry32(961);
      for (let y = 22; y < h - 10; y += 16) {
        c.beginPath();
        c.moveTo(10, y);
        let x = 10;
        while (x < 30 + r() * 50) {
          x += 4;
          c.lineTo(x, y - 3 * Math.abs(Math.sin(x)));
        }
        c.stroke();
      }
    },
    false,
  );

// ------------------------------------------------------------------ side walls
const LeftWall: React.FC = () => (
  <group>
    {/* tall corner plant */}
    <M g="cyl8" p={[-2.9, 0.2, 1.2]} s={[0.36, 0.4, 0.36]} c="#b5643f" />
    <M g="cyl8" p={[-2.9, 0.75, 1.2]} s={[0.04, 0.8, 0.04]} c="#5a7a3a" ink={false} />
    <M g="ico" p={[-2.9, 1.2, 1.2]} s={[0.6, 0.55, 0.6]} c="#5c9a4f" />
    <M g="ico" p={[-2.75, 0.85, 1.35]} s={[0.36, 0.3, 0.36]} c="#4f8a46" />
    {/* framed pictures */}
    {[
      [0.0, 1.75, 0, 0.42, 0.34],
      [-0.7, 1.6, 2, 0.3, 0.38],
    ].map(([zz, y, idx, w, h], i) => (
      <group key={i} position={[-SIDE_X + 0.02, y, zz]} rotation={[0, Math.PI / 2, 0]}>
        <M s={[w, h, 0.03]} c="#7a4a2e" ink={1.5} />
        <mesh position={[0, 0, 0.017]} scale={[w * 0.8, h * 0.8, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", pictureTex(idx))} attach="material" />
        </mesh>
      </group>
    ))}
    {/* wall clock */}
    <group position={[-SIDE_X + 0.03, 2.1, -1.2]} rotation={[0, Math.PI / 2, 0]}>
      <M g="cyl" r={[Math.PI / 2, 0, 0]} s={[0.36, 0.04, 0.36]} c="#f6efe0" ink={1.5} />
      <M g="torus" s={[0.36, 0.36, 0.3]} c="#c9a24a" ink={false} />
      <M p={[0, 0.04, 0.025]} s={[0.012, 0.09, 0.004]} c="#2a2025" ink={false} />
      <M p={[0.04, 0, 0.026]} r={[0, 0, -1.2]} s={[0.012, 0.12, 0.004]} c="#2a2025" ink={false} />
    </group>
  </group>
);

const RightWall: React.FC = () => {
  const tex = doorPanelTex("#f2e9d6", "doorHome");
  return (
    <group position={[SIDE_X - 0.01, 0, 0.9]}>
      <mesh position={[-0.012, 1.02, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[0.86, 2.04, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", tex)} attach="material" />
      </mesh>
      <M p={[-0.03, 2.1, 0]} s={[0.06, 0.1, 1.08]} c="#f6efe0" ink={1.5} />
      <M p={[-0.03, 1.02, 0.49]} s={[0.06, 2.04, 0.1]} c="#f6efe0" ink={1.5} />
      <M p={[-0.03, 1.02, -0.49]} s={[0.06, 2.04, 0.1]} c="#f6efe0" ink={1.5} />
      <M g="sphere" p={[-0.06, 1.0, -0.33]} s={0.06} c="#d9a640" ink={1.5} />
      {/* apron on a hook */}
      <M p={[-0.04, 1.55, 0.85]} s={[0.03, 0.06, 0.06]} c="#5a3620" ink={1} />
      <M p={[-0.05, 1.18, 0.85]} s={[0.02, 0.7, 0.34]} mat={toon("#ffffff", rep(ginghamTex(), 1.5, 3))} ink={1.5} />
    </group>
  );
};

// ------------------------------------------------------------------ warm extras
const FairyLights: React.FC<{ frame: number }> = ({ frame }) => {
  const bulbs = useMemo(() => {
    const out: { p: V3; c: string; ph: number }[] = [];
    const cols = ["#ffd08a", "#ffb870", "#fff0c0"];
    // swag across the window valance
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      out.push({
        p: [WIN.x - 1.05 + t * 2.1, WIN.top + 0.38 - 0.16 * Math.sin(Math.PI * t), BACK_Z + 0.2],
        c: cols[i % 3],
        ph: i * 1.7,
      });
    }
    // along the memory shelf
    const [sx, sy, sz] = HOME.shelf;
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      out.push({ p: [sx - 0.72 + t * 1.44, sy - 0.07 - 0.05 * Math.sin(Math.PI * t * 2) ** 2, sz + 0.14], c: cols[(i + 1) % 3], ph: i * 2.3 });
    }
    return out;
  }, []);
  const wire = glow("#3a2a22", 1);
  return (
    <group>
      {bulbs.map((b, i) => (
        <group key={i}>
          <mesh position={b.p} scale={0.022} material={glow(b.c, Math.sin(frame * 0.15 + b.ph) > 0.6 ? 2.8 : 2.3)}>
            <sphereGeometry args={[0.5, 8, 6]} />
          </mesh>
          <GlowSprite p={b.p} size={0.14} color={b.c} opacity={0.45} />
          {i > 0 && i !== 15 ? (
            <mesh
              position={[(b.p[0] + bulbs[i - 1].p[0]) / 2, (b.p[1] + bulbs[i - 1].p[1]) / 2 + 0.005, b.p[2]]}
              rotation={[0, 0, Math.atan2(b.p[1] - bulbs[i - 1].p[1], b.p[0] - bulbs[i - 1].p[0])]}
              scale={[Math.hypot(b.p[0] - bulbs[i - 1].p[0], b.p[1] - bulbs[i - 1].p[1]), 0.004, 0.004]}
              material={wire}
            >
              <boxGeometry args={[1, 1, 1]} />
            </mesh>
          ) : null}
        </group>
      ))}
    </group>
  );
};

const Dust: React.FC<{ frame: number }> = ({ frame }) => {
  const motes = useMemo(() => {
    const r = mulberry32(971);
    return Array.from({ length: 30 }).map(() => ({
      x: r() * 1.8 - 0.8,
      y: 0.6 + r() * 1.5,
      z: -2.2 + r() * 2.6,
      ph: r() * 6.28,
      s: 0.025 + r() * 0.035,
    }));
  }, []);
  const mat = glow("#ffd9a0", 1.2, glowSpriteTex(), { additive: true });
  return (
    <group>
      {motes.map((m, i) => (
        <mesh
          key={i}
          position={[m.x + Math.sin(frame * 0.02 + m.ph) * 0.1, m.y + Math.sin(frame * 0.013 + m.ph * 2) * 0.08, m.z]}
          scale={[m.s, m.s, 1]}
          material={mat}
        >
          <planeGeometry args={[1, 1]} />
        </mesh>
      ))}
    </group>
  );
};
