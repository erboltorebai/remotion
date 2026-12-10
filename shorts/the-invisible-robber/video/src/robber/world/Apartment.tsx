// Wheeler's 1995 ground-floor apartment ("1B"/"2B" style motel block).
// Floor y=0, ceiling 2.6, back wall z=-2.6 (front door + blinds window, opens to an outside walkway
// and parking lot), left wall x=-3.6 (sink + mirror), right wall x=3.6 (couch). Open toward +Z.
// Kitchen on the left (L counter + island with lemons), living area on the right.
import React, { useMemo } from "react";
import * as THREE from "three";
import { EnableShadows, M, V3, toon, glow, boxUV, planeUV, customGeo, Inst, InstItem, NoCast } from "./toon";
import { GlowSprite, Pool, SkyDome, Stars, StreetLamp, Tree, PizzaBox } from "./props";
import { rep, brickTex, asphaltTex, grassTex, plankTex, glowSpriteTex } from "./paint";
import { plaidTex } from "./paintHome";
import {
  aptTileTex,
  woodPanelTex,
  shagTex,
  linoTex,
  aptPosterTex,
  aptNumberTex,
  lemonNoteTex,
  calendar95Tex,
} from "./paintA";
import {
  CRT,
  VCR,
  VHS,
  LavaLamp,
  LemonA,
  LemonHalf,
  LemonBowl,
  CuttingBoard,
  Juicer,
  PoliceCar,
  Sedan90,
  PottedPlant,
  Cumulus,
  policeFlash,
} from "./propsA";
import { APT } from "./anchors";

export type ApartmentProps = {
  variant: "day" | "night";
  frame: number;
  /** Red/blue strobes from outside (deterministic) + police cars in the lot. */
  policeLights?: boolean;
  /** Hide the mirror cabinet so a camera can sit at the mirror looking out at the character. */
  mirrorCam?: boolean;
  /** Front door swing 0..1. Default: 1 when policeLights, else 0. */
  doorOpen?: number;
};

const H = 2.6;
const BACK_Z = -2.6;
const SIDE_X = 3.6;
const FRONT_Z = 4.2;
const EXT_Z = -2.95; // exterior face of the back wall
const DOOR = { x0: -0.1, x1: 0.8, top: 2.05 };
const WIN = { x0: 2.45, x1: 3.35, sill: 0.9, top: 2.1 };
const COUNTER_Y = 0.92;
const LOT_Y = -0.15;
const LAMP: V3 = [0.9, H, -0.4];

type Look = {
  bg: string;
  skyTop: string;
  skyHor: string;
  fog: string;
  hemiSky: string;
  hemiGround: string;
  hemiK: number;
  ambient: string;
  ambientK: number;
  lampK: number;
  night: boolean;
};
const LOOKS: Record<ApartmentProps["variant"], Look> = {
  day: {
    bg: "#9fd6ff",
    skyTop: "#3f9bff",
    skyHor: "#c9ecff",
    fog: "#cfe9ff",
    hemiSky: "#fff4dc",
    hemiGround: "#9a6c48",
    hemiK: 1.35,
    ambient: "#ffe7c4",
    ambientK: 0.32,
    lampK: 1.4,
    night: false,
  },
  night: {
    bg: "#0b1030",
    skyTop: "#070b26",
    skyHor: "#263a78",
    fog: "#141c44",
    hemiSky: "#6070b8",
    hemiGround: "#2a1c2a",
    hemiK: 0.42,
    ambient: "#4a4a8a",
    ambientK: 0.1,
    lampK: 1.7,
    night: true,
  },
};

export const Apartment: React.FC<ApartmentProps> = ({ variant, frame, policeLights = false, mirrorCam = false, doorOpen }) => {
  const L = LOOKS[variant];
  const open = doorOpen ?? (policeLights ? 1 : 0);
  const pf = policeFlash(frame);
  const red = policeLights ? pf.red : 0;
  const blue = policeLights ? pf.blue : 0;
  return (
    <group>
      <EnableShadows />
      <color attach="background" args={[L.bg]} />
      <fog attach="fog" args={[L.fog, 18, 70]} />
      <SkyDome top={L.skyTop} horizon={L.skyHor} />
      {L.night ? <Stars count={260} /> : <Cumulus seed={4} count={10} y={30} dist={110} />}
      <hemisphereLight args={[L.hemiSky, L.hemiGround, L.hemiK]} />
      <ambientLight color={L.ambient} intensity={L.ambientK} />

      {/* ---------- lights ---------- */}
      <LampLight k={L.lampK} shadow={L.night} />
      {!L.night ? <SunThroughBlinds /> : null}
      {!L.night ? (
        // soft daylight bounce from the camera side + kitchen fill
        <>
          <pointLight position={[0.5, 2.2, 2.8]} color="#fff0d8" intensity={2.2} distance={8} decay={1.2} />
          <pointLight position={[-2.2, 2.2, -0.2]} color="#fff4dc" intensity={1.4} distance={4.5} decay={1.3} />
        </>
      ) : (
        <>
          <pointLight position={[-2.2, 2.0, -0.6]} color="#ffd9a0" intensity={0.6} distance={4.2} decay={1.4} />
          <pointLight position={[0.8, 1.8, 2.4]} color="#8a94d8" intensity={0.9} distance={7} decay={1.2} />
          {/* TV glow */}
          <pointLight position={[2.0, 0.95, -1.7]} color="#9fb6ff" intensity={1.4} distance={2.6} decay={1.5} />
        </>
      )}
      {policeLights ? (
        <>
          {/* outside: wash the facade + spill through the door and blinds */}
          <pointLight position={[0.2, 1.7, -6.6]} color="#ff2a2a" intensity={14 * red} distance={14} decay={1.2} />
          <pointLight position={[0.9, 1.7, -6.6]} color="#2a5bff" intensity={14 * blue} distance={14} decay={1.2} />
          {/* inside wash */}
          <pointLight position={[0.35, 1.9, -2.0]} color="#ff3030" intensity={2.2 * red} distance={6} decay={1.2} />
          <pointLight position={[2.9, 1.7, -2.1]} color="#3060ff" intensity={2.2 * blue} distance={6} decay={1.2} />
          <pointLight position={[0.35, 1.2, -1.2]} color="#3060ff" intensity={1.1 * blue} distance={5} decay={1.3} />
          <pointLight position={[2.9, 1.2, -1.5]} color="#ff3030" intensity={1.1 * red} distance={5} decay={1.3} />
        </>
      ) : null}

      {/* ---------- shell ---------- */}
      <Floors />
      <mesh geometry={planeUV(SIDE_X * 2, FRONT_Z - BACK_Z)} position={[0, H, (FRONT_Z + BACK_Z) / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <primitive object={toon("#f6f1e6")} attach="material" />
      </mesh>
      <InteriorWalls />
      <Baseboards />
      <BackWallStructure night={L.night} />
      <FrontDoor open={open} />
      <Blinds />
      <CeilingLamp night={L.night} />

      {/* ---------- kitchen ---------- */}
      <KitchenBack frame={frame} />
      <SinkCounter mirrorCam={mirrorCam} night={L.night} />
      <Fridge />
      <Island />

      {/* ---------- living ---------- */}
      <Couch />
      <CoffeeTable />
      <TvCorner frame={frame} screen={L.night ? "static" : "show"} />
      <EndTableLava frame={frame} />
      <PottedPlant p={[3.2, 0, 0.75]} kind={1} s={1.05} pot="#e8d6b0" seed={3} />
      <WallDecor />

      {/* ---------- outside ---------- */}
      <Exterior night={L.night} police={policeLights} frame={frame} red={red} blue={blue} />
    </group>
  );
};

// ------------------------------------------------------------------ lights
const LampLight: React.FC<{ k: number; shadow: boolean }> = ({ k, shadow }) => {
  const light = useMemo(() => {
    const l = new THREE.PointLight("#ffd79a", k, 9, 1.25);
    l.castShadow = shadow;
    if (shadow) {
      l.shadow.mapSize.set(1024, 1024);
      l.shadow.bias = -0.002;
      l.shadow.camera.near = 0.1;
    }
    return l;
  }, [k, shadow]);
  return <primitive object={light} position={[LAMP[0], LAMP[1] - 0.42, LAMP[2]]} />;
};

/** Low afternoon sun through the blinds window: striped light on the carpet and couch. */
const SunThroughBlinds: React.FC = () => {
  const light = useMemo(() => {
    const l = new THREE.DirectionalLight("#ffd896", 3.2);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    const c = l.shadow.camera;
    c.left = -6;
    c.right = 6;
    c.top = 6;
    c.bottom = -6;
    c.near = 0.5;
    c.far = 30;
    l.shadow.bias = -0.0006;
    l.shadow.normalBias = 0.02;
    return l;
  }, []);
  return (
    <>
      <primitive object={light} position={[1.6, 5.6, -10.5]} />
      <primitive object={light.target} position={[2.6, 0, 0.2]} />
    </>
  );
};

// ------------------------------------------------------------------ shell
const Floors: React.FC = () => {
  const lino = toon("#ffffff", rep(linoTex(), 1 / 0.6, 1 / 0.6));
  const shag = toon("#ffffff", rep(shagTex(), 1, 1));
  const split = 1.0;
  return (
    <group>
      <mesh
        geometry={planeUV(split + SIDE_X, FRONT_Z - BACK_Z)}
        material={lino}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[(-SIDE_X + split) / 2, 0, (FRONT_Z + BACK_Z) / 2]}
        receiveShadow
      />
      <mesh
        geometry={planeUV(SIDE_X - split, FRONT_Z - BACK_Z)}
        material={shag}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[(SIDE_X + split) / 2, 0, (FRONT_Z + BACK_Z) / 2]}
        receiveShadow
      />
      {/* brass carpet edge strip */}
      <M p={[split, 0.005, (FRONT_Z + BACK_Z) / 2]} s={[0.04, 0.01, FRONT_Z - BACK_Z]} c="#c9a24a" ink={false} cast={false} />
    </group>
  );
};

const wallPlane = (key: string, w: number, h: number, p: V3, rotY: number, mat: THREE.Material) => (
  <mesh key={key} geometry={planeUV(w, h)} material={mat} position={p} rotation={[0, rotY, 0]} receiveShadow />
);

const InteriorWalls: React.FC = () => {
  const paint = toon("#f7cf9a");
  const panel = toon("#ffffff", rep(woodPanelTex(), 1 / 1.2, 1 / 1.2));
  const z = BACK_Z + 0.001;
  const kx1 = DOOR.x0; // kitchen paint until the door
  return (
    <group>
      {/* back wall (holes for door + window) */}
      {wallPlane("bk", kx1 + SIDE_X, H, [(-SIDE_X + kx1) / 2, H / 2, z], 0, paint)}
      {wallPlane("bdt", DOOR.x1 - DOOR.x0, H - DOOR.top, [(DOOR.x0 + DOOR.x1) / 2, (H + DOOR.top) / 2, z], 0, panel)}
      {wallPlane("bm", WIN.x0 - DOOR.x1, H, [(DOOR.x1 + WIN.x0) / 2, H / 2, z], 0, panel)}
      {wallPlane("bwb", WIN.x1 - WIN.x0, WIN.sill, [(WIN.x0 + WIN.x1) / 2, WIN.sill / 2, z], 0, panel)}
      {wallPlane("bwt", WIN.x1 - WIN.x0, H - WIN.top, [(WIN.x0 + WIN.x1) / 2, (H + WIN.top) / 2, z], 0, panel)}
      {wallPlane("br", SIDE_X - WIN.x1, H, [(SIDE_X + WIN.x1) / 2, H / 2, z], 0, panel)}
      {/* side walls */}
      {wallPlane("l", FRONT_Z - BACK_Z, H, [-SIDE_X, H / 2, (FRONT_Z + BACK_Z) / 2], Math.PI / 2, paint)}
      {wallPlane("r", FRONT_Z - BACK_Z, H, [SIDE_X, H / 2, (FRONT_Z + BACK_Z) / 2], -Math.PI / 2, panel)}
      {/* ceiling cove trim */}
      <M p={[0, H - 0.04, BACK_Z + 0.03]} s={[SIDE_X * 2, 0.08, 0.06]} c="#e9dcc2" ink={1.5} />
      <M p={[SIDE_X - 0.03, H - 0.04, (FRONT_Z + BACK_Z) / 2]} s={[0.06, 0.08, FRONT_Z - BACK_Z]} c="#e9dcc2" ink={1.5} />
      <M p={[-SIDE_X + 0.03, H - 0.04, (FRONT_Z + BACK_Z) / 2]} s={[0.06, 0.08, FRONT_Z - BACK_Z]} c="#e9dcc2" ink={1.5} />
    </group>
  );
};

const Baseboards: React.FC = () => (
  <group>
    <M p={[(DOOR.x1 + SIDE_X) / 2, 0.05, BACK_Z + 0.015]} s={[SIDE_X - DOOR.x1, 0.1, 0.03]} c="#6b3f22" ink={1.5} cast={false} />
    <M p={[SIDE_X - 0.015, 0.05, (FRONT_Z + BACK_Z) / 2]} s={[0.03, 0.1, FRONT_Z - BACK_Z]} c="#6b3f22" ink={1.5} cast={false} />
    <M p={[-SIDE_X + 0.015, 0.05, 1.8]} s={[0.03, 0.1, 4.8]} c="#a46a3c" ink={1.5} cast={false} />
  </group>
);

/** Exterior brick wall segments around the door + window, jambs and casings. */
const BackWallStructure: React.FC<{ night: boolean }> = ({ night }) => {
  const brick = toon("#ffffff", rep(brickTex(), 1, 1));
  const t = EXT_Z - BACK_Z; // negative
  const zc = BACK_Z + t / 2 - 0.004;
  const d = Math.abs(t) - 0.008;
  const X0 = -14;
  const X1 = 14;
  const TOP = 6.4;
  const seg = (x0: number, x1: number, y0: number, y1: number, k: string) => (
    <M key={k} g={boxUV(x1 - x0, y1 - y0, d)} p={[(x0 + x1) / 2, (y0 + y1) / 2, zc]} mat={brick} ink={false} />
  );
  const trim = "#f1e6cc";
  return (
    <group>
      {seg(X0, DOOR.x0, 0, TOP, "a")}
      {seg(DOOR.x0, DOOR.x1, DOOR.top, TOP, "b")}
      {seg(DOOR.x1, WIN.x0, 0, TOP, "c")}
      {seg(WIN.x0, WIN.x1, 0, WIN.sill, "d")}
      {seg(WIN.x0, WIN.x1, WIN.top, TOP, "e")}
      {seg(WIN.x1, X1, 0, TOP, "f")}
      {/* interior door casing */}
      <M p={[DOOR.x0 - 0.04, DOOR.top / 2, BACK_Z + 0.015]} s={[0.08, DOOR.top + 0.08, 0.04]} c="#7a4a26" ink={1.5} />
      <M p={[DOOR.x1 + 0.04, DOOR.top / 2, BACK_Z + 0.015]} s={[0.08, DOOR.top + 0.08, 0.04]} c="#7a4a26" ink={1.5} />
      <M p={[(DOOR.x0 + DOOR.x1) / 2, DOOR.top + 0.04, BACK_Z + 0.015]} s={[DOOR.x1 - DOOR.x0 + 0.16, 0.08, 0.04]} c="#7a4a26" ink={1.5} />
      {/* exterior door frame (painted) */}
      <M p={[DOOR.x0 - 0.05, DOOR.top / 2, EXT_Z - 0.02]} s={[0.1, DOOR.top + 0.1, 0.05]} c={trim} ink={2} />
      <M p={[DOOR.x1 + 0.05, DOOR.top / 2, EXT_Z - 0.02]} s={[0.1, DOOR.top + 0.1, 0.05]} c={trim} ink={2} />
      <M p={[(DOOR.x0 + DOOR.x1) / 2, DOOR.top + 0.05, EXT_Z - 0.02]} s={[DOOR.x1 - DOOR.x0 + 0.2, 0.1, 0.05]} c={trim} ink={2} />
      {/* window frame inside + out */}
      {[BACK_Z + 0.02, EXT_Z - 0.02].map((z, i) => (
        <group key={i}>
          <M p={[(WIN.x0 + WIN.x1) / 2, WIN.sill - 0.03, z + (i ? -0.02 : 0.03)]} s={[WIN.x1 - WIN.x0 + 0.16, 0.06, 0.1]} c={i ? trim : "#7a4a26"} ink={1.5} />
          <M p={[(WIN.x0 + WIN.x1) / 2, WIN.top + 0.03, z]} s={[WIN.x1 - WIN.x0 + 0.12, 0.06, 0.05]} c={i ? trim : "#7a4a26"} ink={1.5} />
          <M p={[WIN.x0 - 0.03, (WIN.sill + WIN.top) / 2, z]} s={[0.06, WIN.top - WIN.sill, 0.05]} c={i ? trim : "#7a4a26"} ink={1.5} />
          <M p={[WIN.x1 + 0.03, (WIN.sill + WIN.top) / 2, z]} s={[0.06, WIN.top - WIN.sill, 0.05]} c={i ? trim : "#7a4a26"} ink={1.5} />
        </group>
      ))}
      {/* window glass (very faint) + aluminium mullion */}
      <mesh position={[(WIN.x0 + WIN.x1) / 2, (WIN.sill + WIN.top) / 2, (BACK_Z + EXT_Z) / 2]} scale={[WIN.x1 - WIN.x0, WIN.top - WIN.sill, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={glow(night ? "#3a4a8a" : "#dff3ff", 1, null, { opacity: 0.12, side: THREE.DoubleSide })} attach="material" />
      </mesh>
      <M p={[(WIN.x0 + WIN.x1) / 2, (WIN.sill + WIN.top) / 2, (BACK_Z + EXT_Z) / 2]} s={[0.03, WIN.top - WIN.sill, 0.03]} c="#c9ccd6" ink={1} />
      {/* threshold */}
      <M p={[(DOOR.x0 + DOOR.x1) / 2, 0.01, (BACK_Z + EXT_Z) / 2]} s={[DOOR.x1 - DOOR.x0, 0.02, Math.abs(t)]} c="#c9a24a" ink={1} />
    </group>
  );
};

/** Cheap hollow-core door with peephole, brass knob, chain and "2B" plaque. Hinge at DOOR.x1. */
const FrontDoor: React.FC<{ open: number }> = ({ open }) => {
  const a = open * 1.55;
  const w = DOOR.x1 - DOOR.x0 - 0.02;
  const zc = (BACK_Z + EXT_Z) / 2;
  return (
    <group position={[DOOR.x1 - 0.01, 0, zc]} rotation={[0, a, 0]}>
      <group position={[-w / 2, 0, 0]}>
        <M p={[0, DOOR.top / 2 - 0.01, 0]} s={[w, DOOR.top - 0.03, 0.045]} c="#b9824e" ink={2.5} />
        {/* two shallow panels per side */}
        {[0.24, -0.24].map((zs, i) =>
          [0.62, 1.45].map((y) => (
            <M key={`${i}${y}`} p={[0, y, zs * 0.1]} s={[w * 0.72, y < 1 ? 0.75 : 0.62, 0.006]} c="#a86f3e" ink={1} cast={false} />
          )),
        )}
        {/* knob + deadbolt (both sides) */}
        {[1, -1].map((sd) => (
          <group key={sd}>
            <M g="sphere" p={[-w / 2 + 0.09, 0.98, sd * 0.05]} s={0.065} c="#e0b13a" ink={1.5} />
            <M g="cyl8" p={[-w / 2 + 0.09, 1.2, sd * 0.03]} r={[Math.PI / 2, 0, 0]} s={[0.05, 0.02, 0.05]} c="#e0b13a" ink={1.5} />
            <M g="cyl8" p={[0, 1.58, sd * 0.025]} r={[Math.PI / 2, 0, 0]} s={[0.025, 0.01, 0.025]} c="#2a2a30" ink={1} />
          </group>
        ))}
        {/* security chain (inside) */}
        <M p={[-w / 2 + 0.16, 1.38, 0.03]} s={[0.12, 0.012, 0.008]} c="#c9ccd6" ink={1} />
        {/* number plaque (outside) */}
        <mesh position={[0, 1.78, -0.026]} rotation={[0, Math.PI, 0]} scale={[0.16, 0.12, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", aptNumberTex())} attach="material" />
        </mesh>
      </group>
    </group>
  );
};

/** Venetian blinds inside the window, slats tilted half open. */
const Blinds: React.FC = () => {
  const items = useMemo(() => {
    const out: InstItem[] = [];
    for (let y = WIN.sill + 0.08; y < WIN.top - 0.02; y += 0.055)
      out.push({ p: [(WIN.x0 + WIN.x1) / 2, y, BACK_Z + 0.06], s: [WIN.x1 - WIN.x0 - 0.02, 0.004, 0.05], r: [0.55, 0, 0] });
    return out;
  }, []);
  return (
    <group>
      <Inst items={items} c="#f2ead2" ink={1} />
      <M p={[(WIN.x0 + WIN.x1) / 2, WIN.top - 0.02, BACK_Z + 0.06]} s={[WIN.x1 - WIN.x0 + 0.04, 0.05, 0.06]} c="#efe6cc" ink={1.5} />
      <M p={[(WIN.x0 + WIN.x1) / 2, WIN.sill + 0.05, BACK_Z + 0.06]} s={[WIN.x1 - WIN.x0, 0.02, 0.05]} c="#efe6cc" ink={1.5} />
      <M p={[WIN.x1 - 0.08, WIN.sill + 0.5, BACK_Z + 0.1]} s={[0.006, 1.1, 0.006]} c="#efe6cc" ink={false} />
      <M g="cyl8" p={[WIN.x1 - 0.08, WIN.sill - 0.08, BACK_Z + 0.1]} s={[0.025, 0.06, 0.025]} c="#efe6cc" ink={1} />
    </group>
  );
};

/** HERO: semi-flush 70s ceiling lamp, frosted glass bowl with etched band, brass canopy + finial. */
const CeilingLamp: React.FC<{ night: boolean }> = ({ night }) => {
  const bowl = customGeo("lampBowlA", () => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const a = (t * Math.PI) / 2;
      pts.push(new THREE.Vector2(Math.sin(a) * 0.5 + 0.0001, -Math.cos(a) * 0.5));
    }
    pts.push(new THREE.Vector2(0.52, 0.0));
    return new THREE.LatheGeometry(pts, 28);
  });
  const k = night ? 1.45 : 1.35;
  const brass = "#d6a23a";
  const [x, y, z] = LAMP;
  return (
    <group position={[x, y, z]}>
      {/* canopy + rods */}
      <M g="cyl" p={[0, -0.025, 0]} s={[0.26, 0.05, 0.26]} c={brass} ink={2} />
      <M g="sphere" p={[0, -0.05, 0]} s={[0.14, 0.06, 0.14]} c={brass} ink={2} />
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2;
        return <M key={i} g="cyl8" p={[Math.cos(a) * 0.15, -0.14, Math.sin(a) * 0.15]} s={[0.015, 0.2, 0.015]} c={brass} ink={1.5} />;
      })}
      {/* brass ring holding the bowl */}
      <mesh position={[0, -0.24, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.42, 0.42, 0.7]}>
        <primitive object={customGeo("lampRingA", () => new THREE.TorusGeometry(0.5, 0.05, 8, 32))} attach="geometry" />
        <primitive object={toon(brass)} attach="material" />
      </mesh>
      {/* frosted bowl (HDR glow) */}
      <M g={bowl} p={[0, -0.24, 0]} s={[0.82, 0.5, 0.82]} mat={glow("#fff3d2", k)} ink={3} cast={false} />
      {/* etched band */}
      <mesh position={[0, -0.33, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.37, 0.37, 0.4]}>
        <primitive object={customGeo("lampBandA", () => new THREE.TorusGeometry(0.5, 0.025, 6, 32))} attach="geometry" />
        <primitive object={glow("#e8c89a", 1.1)} attach="material" />
      </mesh>
      {/* a couple of dead bugs in the bowl (classic) */}
      <M g="sphere" p={[0.08, -0.43, 0.06]} s={[0.025, 0.01, 0.014]} c="#3a2a20" ink={false} cast={false} />
      <M g="sphere" p={[-0.1, -0.41, -0.04]} s={[0.02, 0.01, 0.012]} c="#3a2a20" ink={false} cast={false} />
      {/* finial */}
      <M g="sphere" p={[0, -0.5, 0]} s={0.06} c={brass} ink={2} />
      <M g="cone8" p={[0, -0.55, 0]} s={[0.04, 0.06, 0.04]} r={[Math.PI, 0, 0]} c={brass} ink={1.5} />
      <GlowSprite p={[0, -0.36, 0]} size={night ? 1.3 : 1.0} color="#ffd890" opacity={night ? 0.5 : 0.4} />
      {/* warm spill on the ceiling */}
      <mesh position={[0, -0.003, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[2.4, 2.4, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={glow("#ffcf80", night ? 0.2 : 0.12, glowSpriteTex(), { additive: true })} attach="material" />
      </mesh>
    </group>
  );
};

// ------------------------------------------------------------------ kitchen
const WOOD = "#a8703c";
const TOP = "#e2a93b";

const BaseCab: React.FC<{ x0: number; x1: number; z0: number; z1: number; front: "z" | "x"; doors?: number }> = ({
  x0,
  x1,
  z0,
  z1,
  front,
  doors = 2,
}) => {
  const w = x1 - x0;
  const d = z1 - z0;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const span = front === "z" ? w : d;
  return (
    <group>
      <M p={[cx, 0.06, cz]} s={[w - 0.04, 0.12, d - 0.04]} c="#4a2e1c" ink={1.5} />
      <M p={[cx, 0.5, cz]} s={[w, 0.78, d]} c={WOOD} />
      <M g={boxUV(w + 0.03, 0.04, d + 0.03)} p={[cx, COUNTER_Y - 0.02, cz]} c={TOP} ink={2} />
      <M p={[cx, COUNTER_Y - 0.045, front === "z" ? z1 + 0.016 : cz]} s={[front === "z" ? w + 0.03 : 0.004, 0.012, front === "z" ? 0.004 : d + 0.03]} c="#d8dbe4" ink={false} />
      {Array.from({ length: doors }).map((_, i) => {
        const off = -span / 2 + (span / doors) * (i + 0.5);
        const pos: V3 = front === "z" ? [cx + off, 0.5, z1 + 0.012] : [x1 + 0.012, 0.5, cz + off];
        const sz: V3 = front === "z" ? [span / doors - 0.05, 0.62, 0.02] : [0.02, 0.62, span / doors - 0.05];
        const knob: V3 = front === "z" ? [pos[0] + (i % 2 ? -1 : 1) * (span / doors / 2 - 0.08), 0.7, z1 + 0.03] : [x1 + 0.03, 0.7, pos[2] + (i % 2 ? -1 : 1) * (span / doors / 2 - 0.08)];
        return (
          <group key={i}>
            <M p={pos} s={sz} c="#b97d46" ink={1.5} />
            <M g="sphere" p={knob} s={0.035} c="#e0b13a" ink={1} />
          </group>
        );
      })}
    </group>
  );
};

const UpperCab: React.FC<{ x0: number; x1: number }> = ({ x0, x1 }) => {
  const w = x1 - x0;
  const cx = (x0 + x1) / 2;
  const z = BACK_Z + 0.18;
  return (
    <group>
      <M p={[cx, 1.95, z]} s={[w, 0.7, 0.36]} c={WOOD} />
      {[0, 1].map((i) => (
        <group key={i}>
          <M p={[cx + (i - 0.5) * (w / 2), 1.95, z + 0.185]} s={[w / 2 - 0.05, 0.6, 0.02]} c="#b97d46" ink={1.5} />
          <M g="sphere" p={[cx + (i ? 0.05 : -0.05), 1.72, z + 0.2]} s={0.03} c="#e0b13a" ink={1} />
        </group>
      ))}
    </group>
  );
};

const KitchenBack: React.FC<{ frame: number }> = () => {
  const tile = toon("#ffffff", rep(aptTileTex(), 1 / 0.6, 1 / 0.6));
  const z1 = BACK_Z + 0.62;
  return (
    <group>
      {/* tiled backsplash (back + left wall) */}
      <mesh geometry={planeUV(2.4, 0.68)} material={tile} position={[-2.4, COUNTER_Y + 0.34, BACK_Z + 0.004]} receiveShadow />
      <mesh geometry={planeUV(2.0, 1.25)} material={tile} position={[-SIDE_X + 0.004, COUNTER_Y + 0.62, -1.6]} rotation={[0, Math.PI / 2, 0]} receiveShadow />
      {/* base cabinets */}
      <BaseCab x0={-3.6} x1={-2.55} z0={BACK_Z} z1={z1} front="z" />
      <BaseCab x0={-1.95} x1={-1.2} z0={BACK_Z} z1={z1} front="z" />
      {/* range */}
      <group position={[-2.25, 0, BACK_Z + 0.32]}>
        <M p={[0, 0.46, 0]} s={[0.6, 0.92, 0.64]} c="#f4efe2" />
        <M p={[0, 0.46, 0.325]} s={[0.48, 0.42, 0.01]} c="#2a2a30" ink={1.5} />
        <mesh position={[0, 0.48, 0.332]} scale={[0.36, 0.22, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={glow("#5a4030", 1)} attach="material" />
        </mesh>
        <M p={[0, 0.8, 0.33]} s={[0.5, 0.04, 0.02]} c="#c9ccd6" ink={1} />
        <M p={[0, 1.07, -0.28]} s={[0.6, 0.32, 0.06]} c="#f4efe2" ink={2} />
        {[-0.2, -0.07, 0.07, 0.2].map((x) => (
          <M key={x} g="cyl8" p={[x, 1.07, -0.24]} r={[Math.PI / 2, 0, 0]} s={[0.05, 0.03, 0.05]} c="#2a2a30" ink={1} />
        ))}
        {[
          [-0.14, -0.12],
          [0.14, -0.12],
          [-0.14, 0.14],
          [0.14, 0.14],
        ].map(([x, zz], i) => (
          <mesh key={i} position={[x, 0.925, zz]} rotation={[Math.PI / 2, 0, 0]} scale={[0.1, 0.1, 0.6]}>
            <primitive object={customGeo("coilA", () => new THREE.TorusGeometry(0.8, 0.12, 5, 20))} attach="geometry" />
            <primitive object={toon("#2a2a30")} attach="material" />
          </mesh>
        ))}
        {/* red kettle */}
        <group position={[0.14, 0.93, 0.14]}>
          <M g="sphere" p={[0, 0.1, 0]} s={[0.22, 0.2, 0.22]} c="#e23d2e" ink={2} />
          <M g="cyl8" p={[0.12, 0.12, 0]} r={[0, 0, -0.9]} s={[0.03, 0.12, 0.03]} c="#e23d2e" ink={1.5} />
          <mesh position={[0, 0.2, 0]} rotation={[0, 0, 0]} scale={[0.08, 0.08, 0.08]}>
            <primitive object={customGeo("kettleHandleA", () => new THREE.TorusGeometry(0.8, 0.15, 6, 16, Math.PI))} attach="geometry" />
            <primitive object={toon("#2a2a30")} attach="material" />
          </mesh>
        </group>
      </group>
      {/* hood */}
      <M p={[-2.25, 1.72, BACK_Z + 0.24]} s={[0.66, 0.22, 0.48]} c="#efe6cc" />
      {/* upper cabinets */}
      <UpperCab x0={-3.6} x1={-2.6} />
      <UpperCab x0={-1.9} x1={-1.2} />
      {/* counter clutter */}
      <group position={[-1.75, COUNTER_Y, BACK_Z + 0.3]}>
        {/* toaster */}
        <M p={[0, 0.1, 0]} s={[0.26, 0.2, 0.16]} c="#dfe3ea" ink={2} />
        <M p={[-0.04, 0.205, 0]} s={[0.14, 0.01, 0.03]} c="#2a2a30" ink={false} />
        <M p={[0.135, 0.1, 0]} s={[0.012, 0.04, 0.03]} c="#2a2a30" ink={1} />
      </group>
      <group position={[-1.38, COUNTER_Y, BACK_Z + 0.28]}>
        {/* coffee maker */}
        <M p={[0, 0.16, -0.04]} s={[0.2, 0.32, 0.14]} c="#2a2a30" ink={2} />
        <M p={[0, 0.3, 0.04]} s={[0.2, 0.06, 0.2]} c="#2a2a30" ink={2} />
        <M g="cyl" p={[0, 0.09, 0.06]} s={[0.13, 0.15, 0.13]} mat={glow("#7a4a26", 0.9, null, { transparent: true, opacity: 0.85 })} ink={1.5} />
        <M p={[0.06, 0.02, 0.11]} s={[0.03, 0.02, 0.01]} mat={glow("#ff3020", 2)} ink={false} />
      </group>
      <group position={[-3.15, COUNTER_Y, BACK_Z + 0.25]}>
        {/* cookie jar (lemon shaped) + paper towels */}
        <M g="sphere" p={[0, 0.12, 0]} s={[0.2, 0.22, 0.2]} c="#ffd21f" ink={2} />
        <M g="cyl8" p={[0, 0.24, 0]} s={[0.08, 0.04, 0.08]} c="#3cb371" ink={1.5} />
        <M g="cyl" p={[0.36, 0.15, 0.02]} s={[0.12, 0.28, 0.12]} c="#fbfaf2" ink={2} />
        <M g="cyl8" p={[0.36, 0.15, 0.02]} s={[0.03, 0.3, 0.03]} c="#c9ccd6" ink={false} />
      </group>
      {/* spice rack */}
      <group position={[-1.55, 1.38, BACK_Z + 0.06]}>
        <M p={[0, 0, 0]} s={[0.5, 0.025, 0.1]} c="#7a4a26" ink={1.5} />
        {[-0.18, -0.09, 0, 0.09, 0.18].map((x, i) => (
          <M key={x} g="cyl8" p={[x, 0.06, 0]} s={[0.05, 0.1, 0.05]} c={["#c0392b", "#e67e22", "#27ae60", "#8e44ad", "#f1c40f"][i]} ink={1} />
        ))}
      </group>
    </group>
  );
};

/** L-return counter on the left wall with the sink, faucet and the big mirror cabinet above. */
const SinkCounter: React.FC<{ mirrorCam: boolean; night: boolean }> = ({ mirrorCam }) => {
  const mz = APT.mirror[2];
  return (
    <group>
      <BaseCab x0={-3.6} x1={-2.98} z0={BACK_Z + 0.62} z1={-0.55} front="x" doors={2} />
      {/* sink basin (dark inset) + faucet */}
      <M p={[-3.29, COUNTER_Y + 0.003, mz]} s={[0.4, 0.004, 0.55]} c="#b9bec9" ink={1.5} cast={false} />
      <M p={[-3.29, COUNTER_Y + 0.006, mz]} s={[0.34, 0.004, 0.48]} c="#5d6470" ink={false} cast={false} />
      <M g="cyl8" p={[-3.53, COUNTER_Y + 0.1, mz]} s={[0.04, 0.2, 0.04]} c="#dfe3ea" ink={1.5} />
      <M g="cyl8" p={[-3.44, COUNTER_Y + 0.2, mz]} r={[0, 0, Math.PI / 2]} s={[0.03, 0.2, 0.03]} c="#dfe3ea" ink={1.5} />
      {[-0.1, 0.1].map((dz) => (
        <M key={dz} g="cyl8" p={[-3.53, COUNTER_Y + 0.05, mz + dz]} s={[0.05, 0.05, 0.05]} c="#dfe3ea" ink={1} />
      ))}
      {/* dish soap + sponge */}
      <M g="cyl8" p={[-3.45, COUNTER_Y + 0.1, mz + 0.38]} s={[0.06, 0.2, 0.06]} c="#2ecc71" ink={1.5} />
      <M p={[-3.4, COUNTER_Y + 0.02, mz - 0.38]} s={[0.1, 0.04, 0.07]} c="#ffd21f" ink={1} />
      {/* mirror cabinet + vanity light bar */}
      {!mirrorCam ? (
        <group position={[-SIDE_X, APT.mirror[1], mz]}>
          <M p={[0.05, 0, 0]} s={[0.1, 0.9, 0.72]} c="#dfe3ea" ink={2.5} />
          <mesh position={[0.103, 0, 0]} rotation={[0, Math.PI / 2, 0]} scale={[0.64, 0.82, 1]}>
            <planeGeometry args={[1, 1]} />
            <primitive object={glow("#ffffff", 1.15, mirrorTex())} attach="material" />
          </mesh>
          {/* bar with three globe bulbs */}
          <M p={[0.06, 0.56, 0]} s={[0.08, 0.08, 0.8]} c="#dfe3ea" ink={2} />
          {[-0.27, 0, 0.27].map((dz) => (
            <group key={dz}>
              <M g="sphere" p={[0.13, 0.56, dz]} s={0.11} mat={glow("#fff4d6", 2.2)} ink={1.5} cast={false} />
              <GlowSprite p={[0.16, 0.56, dz]} size={0.45} color="#ffe2a0" opacity={0.55} />
            </group>
          ))}
        </group>
      ) : null}
      <pointLight position={[-3.3, APT.mirror[1] + 0.5, mz]} color="#ffe8c0" intensity={1.6} distance={2.4} decay={1.5} />
    </group>
  );
};

/** Bright mirror glass: pale blue-white with two diagonal sheen streaks. */
const mirrorTex = () => mirrorCanvas();
let mirrorCache: THREE.CanvasTexture | null = null;
const mirrorCanvas = () => {
  if (!mirrorCache) {
    const cv = document.createElement("canvas");
    cv.width = 128;
    cv.height = 160;
    const c = cv.getContext("2d")!;
    const g = c.createLinearGradient(0, 0, 128, 160);
    g.addColorStop(0, "#f4fbff");
    g.addColorStop(0.5, "#cfe6f4");
    g.addColorStop(1, "#e8f4fb");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 160);
    c.fillStyle = "rgba(255,255,255,0.9)";
    c.beginPath();
    c.moveTo(20, 0);
    c.lineTo(52, 0);
    c.lineTo(0, 70);
    c.lineTo(0, 30);
    c.fill();
    c.beginPath();
    c.moveTo(70, 0);
    c.lineTo(80, 0);
    c.lineTo(10, 100);
    c.lineTo(0, 100);
    c.fill();
    mirrorCache = new THREE.CanvasTexture(cv);
    mirrorCache.colorSpace = THREE.SRGBColorSpace;
  }
  return mirrorCache;
};

const Fridge: React.FC = () => (
  <group position={[-0.78, 0, BACK_Z + 0.36]}>
    <M p={[0, 0.88, 0]} s={[0.72, 1.76, 0.68]} c="#efe2c0" />
    <M p={[0, 1.2, 0.345]} s={[0.7, 0.012, 0.01]} c="#8a7a5a" ink={false} />
    <M p={[-0.3, 1.45, 0.37]} s={[0.04, 0.4, 0.04]} c="#7a5a3a" ink={1.5} />
    <M p={[-0.3, 0.85, 0.37]} s={[0.04, 0.5, 0.04]} c="#7a5a3a" ink={1.5} />
    {/* magnets + note */}
    <mesh position={[0.08, 1.38, 0.346]} rotation={[0, 0, -0.06]} scale={[0.2, 0.25, 1]}>
      <planeGeometry args={[1, 1]} />
      <primitive object={toon("#ffffff", lemonNoteTex())} attach="material" />
    </mesh>
    <M g="sphere" p={[0.08, 1.5, 0.35]} s={[0.04, 0.04, 0.02]} c="#e23d2e" ink={1} />
    <M g="sphere" p={[0.22, 1.05, 0.35]} s={[0.05, 0.035, 0.02]} c="#ffd21f" ink={1} />
    <M g="sphere" p={[-0.1, 0.95, 0.35]} s={[0.04, 0.04, 0.02]} c="#2e86de" ink={1} />
    {/* cereal box on top */}
    <M p={[0.1, 1.94, 0]} s={[0.22, 0.32, 0.08]} c="#ff7f00" ink={2} />
    <M p={[0.1, 1.96, 0.042]} s={[0.15, 0.08, 0.004]} c="#ffe14d" ink={false} />
  </group>
);

/** Island with the lemon station: cutting board, halves, juicer, bowl of lemons; two bar stools. */
const Island: React.FC = () => {
  const [cx, , cz] = APT.counter;
  const w = 1.5;
  const d = 0.6;
  return (
    <group>
      <M p={[cx, 0.06, cz]} s={[w - 0.06, 0.12, d - 0.06]} c="#4a2e1c" ink={1.5} />
      <M p={[cx, 0.5, cz]} s={[w, 0.78, d]} c={WOOD} />
      {/* front panelling (faces the camera) */}
      {[-0.5, 0, 0.5].map((dx) => (
        <M key={dx} p={[cx + dx, 0.5, cz + d / 2 + 0.01]} s={[0.42, 0.6, 0.02]} c="#b97d46" ink={1.5} />
      ))}
      <M g={boxUV(w + 0.1, 0.045, d + 0.1)} p={[cx, COUNTER_Y - 0.022, cz]} c={TOP} ink={2.5} />
      <M p={[cx, COUNTER_Y - 0.05, cz + d / 2 + 0.051]} s={[w + 0.1, 0.012, 0.004]} c="#d8dbe4" ink={false} />
      {/* the lemon station */}
      <CuttingBoard p={[cx + 0.05, COUNTER_Y, cz + 0.02]} rotY={0.08} />
      <LemonHalf p={[cx - 0.05, COUNTER_Y + 0.03, cz - 0.02]} r={[0, 0.3, 0]} s={1.15} />
      <LemonHalf p={[cx + 0.12, COUNTER_Y + 0.03, cz + 0.06]} r={[0, 1.2, 0]} s={1.15} />
      <LemonA p={[cx + 0.2, COUNTER_Y + 0.07, cz - 0.08]} r={[0, 0.6, 0]} s={1.2} />
      <LemonBowl p={[cx - 0.5, COUNTER_Y, cz - 0.02]} />
      <Juicer p={[cx + 0.52, COUNTER_Y, cz + 0.02]} />
      <LemonHalf p={[cx + 0.52, COUNTER_Y + 0.08, cz + 0.02]} r={[Math.PI, 0, 0]} s={0.9} />
      <LemonA p={[cx - 0.24, COUNTER_Y + 0.04, cz + 0.18]} r={[0, -0.4, 0]} s={1.1} />
      {/* juice glass */}
      <M g="cyl" p={[cx + 0.34, COUNTER_Y + 0.08, cz + 0.17]} s={[0.07, 0.16, 0.07]} mat={glow("#fff0a0", 1.05, null, { transparent: true, opacity: 0.85 })} ink={1.5} />
      {/* dish towel */}
      <M p={[cx - 0.73, COUNTER_Y - 0.15, cz + 0.2]} s={[0.02, 0.32, 0.2]} c="#e23d2e" ink={1.5} />
      {/* stools */}
      {[cx - 0.62, cx + 0.62].map((x) => (
        <group key={x} position={[x, 0, cz + 0.62]}>
          <M g="cyl8" p={[0, 0.36, 0]} s={[0.05, 0.72, 0.05]} c="#c9ccd6" ink={1.5} />
          <M g="cyl" p={[0, 0.02, 0]} s={[0.38, 0.03, 0.38]} c="#c9ccd6" ink={1.5} />
          <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.32, 0.32, 0.4]}>
            <primitive object={customGeo("stoolRingA", () => new THREE.TorusGeometry(0.5, 0.05, 6, 20))} attach="geometry" />
            <primitive object={toon("#c9ccd6")} attach="material" />
          </mesh>
          <M g="cyl" p={[0, 0.76, 0]} s={[0.38, 0.09, 0.38]} c="#d6312c" ink={2} />
        </group>
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ living
const Couch: React.FC = () => {
  const fab = toon("#ffffff", rep(plaidTex("#b5652a", "#6b3f22", "#f2c14e", "couchPlaidA"), 2.5, 2.5));
  const [, , cz] = APT.couchSit;
  const x = SIDE_X - 0.45;
  const L = 2.1;
  return (
    <group position={[x, 0, cz]}>
      {/* base */}
      <M p={[0, 0.2, 0]} s={[0.86, 0.3, L]} mat={fab} />
      {/* sagging seat cushions (middle sags most) */}
      {[-0.66, 0, 0.66].map((dz, i) => (
        <M key={dz} g="sphere" p={[-0.06, 0.39 - (i === 1 ? 0.04 : 0.015), dz]} s={[0.72, 0.17, 0.66]} mat={fab} ink={2} />
      ))}
      {/* back cushions */}
      {[-0.66, 0, 0.66].map((dz) => (
        <M key={dz} g="sphere" p={[0.32, 0.72, dz]} s={[0.28, 0.55, 0.66]} r={[0, 0, 0.12]} mat={fab} ink={2} />
      ))}
      <M p={[0.38, 0.5, 0]} s={[0.18, 0.55, L]} mat={fab} />
      {/* rolled arms */}
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <M p={[0, 0.4, sd * (L / 2 - 0.06)]} s={[0.86, 0.36, 0.16]} mat={fab} />
          <M g="cyl" p={[0, 0.6, sd * (L / 2 - 0.06)]} r={[0, 0, Math.PI / 2]} s={[0.22, 0.88, 0.22]} mat={fab} ink={2} />
        </group>
      ))}
      {/* legs */}
      {[-0.35, 0.35].map((dx) =>
        [-0.95, 0.95].map((dz) => <M key={`${dx}${dz}`} g="cyl8" p={[dx, 0.03, dz]} s={[0.05, 0.06, 0.05]} c="#3a2414" ink={1} />),
      )}
      {/* teal throw pillow + afghan */}
      <M g="sphere" p={[0.18, 0.62, -0.85]} r={[0.2, 0.3, 0.3]} s={[0.12, 0.34, 0.34]} c="#1b9aaa" ink={2} />
      <M p={[0.3, 0.98, 0.45]} r={[0, 0, 0.25]} s={[0.36, 0.05, 0.8]} c="#7b2cbf" ink={1.5} />
    </group>
  );
};

const CoffeeTable: React.FC = () => {
  const cz = APT.couchSit[2];
  return (
    <group position={[2.0, 0, cz]}>
      <M g={boxUV(0.6, 0.05, 1.1)} p={[0, 0.42, 0]} mat={toon("#ffffff", rep(plankTex("#8a5634", "coffeeTopA"), 1, 1))} ink={2} />
      {[-0.25, 0.25].map((dx) => [-0.48, 0.48].map((dz) => <M key={`${dx}${dz}`} p={[dx, 0.2, dz]} s={[0.05, 0.4, 0.05]} c="#5a3a20" ink={1.5} />))}
      <PizzaBox p={[0.02, 0.445, -0.22]} rotY={0.3} slices={3} size={0.4} />
      {/* soda cans + remote + magazine */}
      <M g="cyl" p={[-0.12, 0.505, 0.26]} s={[0.065, 0.12, 0.065]} c="#d62828" ink={1.5} />
      <M g="cyl" p={[0.1, 0.505, 0.34]} s={[0.065, 0.12, 0.065]} c="#2a9d8f" ink={1.5} />
      <M p={[0.05, 0.455, 0.12]} r={[0, 0.5, 0]} s={[0.05, 0.022, 0.18]} c="#1f1f25" ink={1.5} />
      <M p={[-0.1, 0.45, 0.02]} r={[0, -0.2, 0]} s={[0.22, 0.012, 0.28]} c="#ffd21f" ink={1.5} />
    </group>
  );
};

const TvCorner: React.FC<{ frame: number; screen: "show" | "static" }> = ({ frame, screen }) => {
  const [tx, , tz] = APT.tvBase;
  const rot = 0.55;
  return (
    <group position={[tx, 0, tz]} rotation={[0, rot, 0]}>
      {/* stand: wood cabinet, open shelf with VCR + tapes */}
      <M p={[0, 0.27, 0]} s={[1.0, 0.5, 0.5]} c="#6b3f22" />
      <M p={[0, 0.3, 0.2]} s={[0.92, 0.36, 0.14]} c="#2a1a10" ink={false} />
      <M p={[0, 0.03, 0]} s={[1.02, 0.06, 0.52]} c="#4a2a14" ink={1.5} />
      <M p={[0, 0.525, 0]} s={[1.04, 0.05, 0.54]} c="#7a4a26" ink={2} />
      <VCR p={[-0.18, 0.31, 0.12]} frame={frame} />
      <VHS p={[0.25, 0.18, 0.2]} c="#2e86de" />
      <VHS p={[0.25, 0.29, 0.2]} c="#ffd21f" />
      <VHS p={[0.25, 0.4, 0.2]} r={[0, 0, 0.1]} c="#d62828" />
      <CRT p={[0, 0.55, 0.0]} screen={screen} frame={frame} />
    </group>
  );
};

const EndTableLava: React.FC<{ frame: number }> = ({ frame }) => (
  <group position={[SIDE_X - 0.35, 0, BACK_Z + 0.4]}>
    <M p={[0, 0.27, 0]} s={[0.5, 0.54, 0.5]} c="#7a4a26" />
    <M p={[0, 0.55, 0]} s={[0.54, 0.04, 0.54]} c="#8a5634" ink={2} />
    <LavaLamp p={[0, 0.57, 0]} frame={frame} />
    <M p={[0.14, 0.6, 0.14]} r={[0, 0.4, 0]} s={[0.16, 0.06, 0.12]} c="#2a2a30" ink={1.5} />
  </group>
);

const PosterFrame: React.FC<{ p: V3; rotY: number; idx: number; w: number }> = ({ p, rotY, idx, w }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0, 0.005]} scale={[w, w * 1.375, 1]} rotation={[0, 0, idx % 2 ? 0.02 : -0.015]}>
      <planeGeometry args={[1, 1]} />
      <primitive object={toon("#ffffff", aptPosterTex(idx))} attach="material" />
    </mesh>
    {/* tape / tacks */}
    {[-1, 1].map((sx) => (
      <M key={sx} g="sphere" p={[(sx * w) / 2.3, w * 0.64, 0.01]} s={[0.025, 0.025, 0.01]} c="#e23d2e" ink={false} cast={false} />
    ))}
  </group>
);

const WallDecor: React.FC = () => (
  <group>
    {/* right wall, above the couch */}
    <PosterFrame p={[SIDE_X - 0.006, 1.72, APT.couchSit[2] - 0.58]} rotY={-Math.PI / 2} idx={2} w={0.62} />
    <PosterFrame p={[SIDE_X - 0.006, 1.68, APT.couchSit[2] + 0.55]} rotY={-Math.PI / 2} idx={1} w={0.56} />
    <PosterFrame p={[SIDE_X - 0.006, 1.6, 1.55]} rotY={-Math.PI / 2} idx={0} w={0.6} />
    {/* back wall: band poster above the TV */}
    <PosterFrame p={[1.65, 1.92, BACK_Z + 0.004]} rotY={0} idx={3} w={0.42} />
    {/* kitchen: calendar + wall phone on the left wall */}
    <mesh position={[-SIDE_X + 0.006, 1.55, 0.35]} rotation={[0, Math.PI / 2, 0]} scale={[0.3, 0.39, 1]}>
      <planeGeometry args={[1, 1]} />
      <primitive object={toon("#ffffff", calendar95Tex())} attach="material" />
    </mesh>
    <group position={[-SIDE_X + 0.05, 1.35, 1.0]}>
      <M p={[0, 0, 0]} s={[0.08, 0.24, 0.14]} c="#e8dcc0" ink={2} />
      <M p={[0.06, 0.02, 0]} s={[0.05, 0.22, 0.06]} c="#e8dcc0" ink={2} />
      <M g="cyl8" p={[0.07, -0.35, 0]} s={[0.012, 0.5, 0.012]} c="#d8ccb0" ink={false} />
    </group>
    {/* clock above the door */}
    <group position={[(DOOR.x0 + DOOR.x1) / 2, 2.35, BACK_Z + 0.02]}>
      <M g="cyl" r={[Math.PI / 2, 0, 0]} s={[0.26, 0.04, 0.26]} c="#ff7f00" ink={2} />
      <M g="cyl" p={[0, 0, 0.022]} r={[Math.PI / 2, 0, 0]} s={[0.21, 0.004, 0.21]} c="#fff8e8" ink={false} />
      <M p={[0.03, 0.02, 0.03]} r={[0, 0, -0.9]} s={[0.012, 0.08, 0.004]} c="#1a1418" ink={false} />
      <M p={[-0.01, 0.04, 0.032]} r={[0, 0, 0.2]} s={[0.008, 0.1, 0.004]} c="#1a1418" ink={false} />
    </group>
    {/* coat hook with windbreaker colours */}
    <group position={[-0.25, 1.65, BACK_Z + 0.05]}>
      <M g="cyl8" p={[0, 0, 0]} r={[Math.PI / 2, 0, 0]} s={[0.03, 0.08, 0.03]} c="#e0b13a" ink={1} />
    </group>
  </group>
);

// ------------------------------------------------------------------ exterior
const Exterior: React.FC<{ night: boolean; police: boolean; frame: number; red: number; blue: number }> = ({ night, police, frame }) => {
  const concrete = toon(night ? "#a9a8b8" : "#d9d4c8", rep(asphaltTex("walkA", "#e2ddd2"), 0.5, 0.5));
  const lot = toon(night ? "#4a4e62" : "#7a7d88", rep(asphaltTex(), 0.2, 0.2));
  const rail = "#2a8a8a";
  const W0 = -14;
  const W1 = 14;
  const walkZ0 = EXT_Z;
  const walkZ1 = -4.7;
  const rails = useMemo(() => {
    const out: InstItem[] = [];
    for (let x = W0 + 0.2; x < W1; x += 0.14) out.push({ p: [x, 3.55, walkZ1 + 0.08], s: [0.02, 0.85, 0.02] });
    return out;
  }, []);
  const stripes = useMemo(() => {
    const out: InstItem[] = [];
    for (let x = -12; x <= 12; x += 2.8) out.push({ p: [x, LOT_Y + 0.006, -8.4], s: [0.1, 0.01, 4.6] });
    return out;
  }, []);
  return (
    <group>
      {/* walkway slab + curb */}
      <mesh geometry={planeUV(W1 - W0, Math.abs(walkZ1 - walkZ0))} material={concrete} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, (walkZ0 + walkZ1) / 2]} receiveShadow />
      <M p={[0, LOT_Y / 2 - 0.01, walkZ1 - 0.05]} s={[W1 - W0, Math.abs(LOT_Y) + 0.02, 0.12]} c={night ? "#a9a8b8" : "#e0dbd0"} ink={1.5} cast={false} />
      {/* doormat */}
      <M p={[(DOOR.x0 + DOOR.x1) / 2, 0.01, EXT_Z - 0.4]} s={[0.8, 0.02, 0.5]} c="#7a4a26" ink={1.5} cast={false} />
      {/* upper-floor walkway (roof over ours): slab, posts, railing */}
      <M p={[0, 3.0, (walkZ0 + walkZ1) / 2]} s={[W1 - W0, 0.18, Math.abs(walkZ1 - walkZ0)]} c={night ? "#b8b4c4" : "#ece6d8"} ink={2} />
      {[-12, -8, -4, 0, 4, 8, 12].map((x) => (
        <M key={x} p={[x + 2, 1.5, walkZ1 + 0.12]} s={[0.14, 3.0, 0.14]} c={rail} ink={2} />
      ))}
      <M p={[0, 3.98, walkZ1 + 0.08]} s={[W1 - W0, 0.06, 0.08]} c={rail} ink={2} />
      <M p={[0, 3.15, walkZ1 + 0.08]} s={[W1 - W0, 0.05, 0.06]} c={rail} ink={false} />
      <Inst items={rails} c={rail} ink={false} />
      {/* our porch light */}
      <group position={[DOOR.x0 - 0.35, 1.95, EXT_Z - 0.06]}>
        <M p={[0, 0, 0]} s={[0.16, 0.24, 0.1]} mat={night ? glow("#ffd27a", 1.8) : toon("#f4e3b0")} ink={2} />
        <M p={[0, 0.15, -0.02]} s={[0.2, 0.05, 0.14]} c="#2a2a30" ink={1.5} />
        {night ? <GlowSprite p={[0, 0, -0.1]} size={1.1} color="#ffc060" opacity={0.7} /> : null}
      </group>
      {night ? <pointLight position={[DOOR.x0 - 0.35, 1.9, EXT_Z - 0.6]} color="#ffbb60" intensity={3} distance={4} decay={1.5} /> : null}
      {/* neighbours: doors + windows */}
      {[-6.2, -3.4, 5.2, 8.0].map((x, i) => (
        <group key={x}>
          {i % 2 === 0 ? (
            <>
              <M p={[x, 1.02, EXT_Z - 0.03]} s={[0.9, 2.04, 0.05]} c={["#2e86de", "#b9824e", "#c0392b", "#27ae60"][i]} ink={2} />
              <M g="sphere" p={[x + 0.33, 0.98, EXT_Z - 0.07]} s={0.06} c="#e0b13a" ink={1} />
            </>
          ) : (
            <>
              <mesh position={[x, 1.5, EXT_Z - 0.02]} rotation={[0, Math.PI, 0]} scale={[1.0, 1.1, 1]}>
                <planeGeometry args={[1, 1]} />
                <primitive object={night ? glow(i === 1 ? "#ffcf7a" : "#9fd0ff", 1.15) : toon("#6f95b8")} attach="material" />
              </mesh>
              <M p={[x, 0.93, EXT_Z - 0.06]} s={[1.1, 0.06, 0.12]} c="#f1e6cc" ink={1.5} />
            </>
          )}
        </group>
      ))}
      {/* upper floor windows */}
      {[-6, -2, 2, 6].map((x, i) => (
        <mesh key={x} position={[x, 4.6, EXT_Z - 0.02]} rotation={[0, Math.PI, 0]} scale={[1.1, 1.1, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={night ? glow(i % 2 ? "#ffcf7a" : "#33406e", 1.1) : toon("#6f95b8")} attach="material" />
        </mesh>
      ))}
      {/* roof edge */}
      <M p={[0, 6.45, EXT_Z - 0.3]} s={[W1 - W0 + 0.4, 0.2, 0.7]} c="#7a4a3a" ink={2} />

      {/* parking lot */}
      <mesh geometry={planeUV(80, 40)} material={lot} rotation={[-Math.PI / 2, 0, 0]} position={[0, LOT_Y, -24.7]} receiveShadow />
      <Inst items={stripes} mat={glow(night ? "#c9c6b0" : "#f4f1e0", 1)} ink={false} cast={false} />
      {police ? (
        <>
          <PoliceCar p={[0.6, LOT_Y, -7.6]} rotY={0} frame={frame} />
          <PoliceCar p={[-5.2, LOT_Y, -9.0]} rotY={-0.45} frame={frame + 5} />
        </>
      ) : (
        <Sedan90 p={[0.9, LOT_Y, -7.8]} c="#2a9d8f" />
      )}
      <Sedan90 p={[6.4, LOT_Y, -8.2]} rotY={Math.PI} c="#c0392b" />
      <NoCast>
        <StreetLamp p={[-2.8, LOT_Y, -11.5]} on={night} />
        {/* grass strip + trees + far block */}
        <mesh geometry={planeUV(80, 12)} material={toon(night ? "#2f5a3c" : "#6bb24f", rep(grassTex(), 0.5, 0.5))} rotation={[-Math.PI / 2, 0, 0]} position={[0, LOT_Y + 0.01, -20]} />
        <Tree p={[-8, LOT_Y, -19]} s={1.1} seed={3} />
        <Tree p={[4, LOT_Y, -20]} s={1.25} seed={8} />
        <Tree p={[12, LOT_Y, -18.5]} s={0.95} seed={12} />
        <FarBlock night={night} />
      </NoCast>
      {night ? <pointLight position={[-2.8, 4.2, -11.5]} color="#ffb565" intensity={18} distance={12} decay={1.4} /> : null}
      {night ? <Pool p={[-2.8, LOT_Y + 0.02, -11.5]} w={6} d={6} color="#ffb565" k={0.25} /> : null}
    </group>
  );
};

const FarBlock: React.FC<{ night: boolean }> = ({ night }) => {
  const wins = useMemo(() => {
    const lit: InstItem[] = [];
    const dark: InstItem[] = [];
    let i = 0;
    for (let x = -16; x <= 16; x += 2.2)
      for (let y = 1.5; y < 9; y += 2.6) {
        const it: InstItem = { p: [x, y, -27.9], s: [1.0, 1.1, 0.02] };
        (i * 7) % 5 < 2 ? lit.push(it) : dark.push(it);
        i++;
      }
    return { lit, dark };
  }, []);
  return (
    <group>
      <M p={[0, 5, -29]} s={[36, 10, 2]} c={night ? "#4a3a5e" : "#e3b98a"} ink={false} />
      <M p={[0, 10.2, -29]} s={[37, 0.4, 2.4]} c={night ? "#2a2238" : "#9a5a44"} ink={false} />
      <Inst items={wins.lit} mat={night ? glow("#ffd27a", 1.3) : toon("#7fa6c8")} ink={false} cast={false} />
      <Inst items={wins.dark} mat={night ? glow("#262c52", 1) : toon("#6f95b8")} ink={false} cast={false} />
    </group>
  );
};
