// Backstage behind the crusade curtain (World B). Elizabeth's little radio desk: a folding table with
// an 80s transmitter (VU meter, LED channel digits, HDR ON AIR lamp, telescopic antenna), a handheld mic on
// a desk stand with its cord to the transmitter, prayer cards, a brass gooseneck lamp and a coffee mug.
// Around it: the back of heavy wine velvet curtains with a glowing gap onto the hot stage, fly ropes and
// sandbags, CRUSADE AUDIO road cases, cable coils, a coat rack and a blue work light.
// Floor y=0, curtain plane z≈-1.55 (stage beyond, -Z), table centred on the origin, open toward +Z.
import React, { useMemo } from "react";
import * as THREE from "three";
import { EnableShadows, M, V3, toon, glow, planeUV, customGeo, lerp, smooth } from "./toon";
import { GlowSprite, Pool } from "./props";
import { rep } from "./paint";
import { velvetTex, stageFloorTex, stageGlowTex, fanTex, edgeGlowTex } from "./texB";
import {
  Transmitter,
  TX_LOCAL,
  TX_ANTENNA_DIR,
  TX_ANTENNA_LEN,
  MicStand,
  micHeadLocal,
  micTailLocal,
  CardStack,
  CardFan,
  GooseneckLamp,
  Mug,
  FoldingTable,
  FoldingChair,
  RoadCase,
  Sandbag,
  Rope,
  CableCoil,
  Beam,
  Motes,
  tubeGeo,
  useLiveGlow,
  setGlow,
} from "./propsB";

export type BackstageVariant = "work" | "dark" | "hero";
export type BackstageProps = {
  variant: BackstageVariant;
  frame: number;
  /** ON AIR lamp blinks (on 14 f / off 10 f). Otherwise it is steadily lit. */
  onBlink?: boolean;
  /** The handheld mic sits in its desk stand. Default: only in "hero" (Elizabeth holds it in the other shots). */
  micInStand?: boolean;
};

// ------------------------------------------------------------------ layout
const TABLE = { w: 0.86, d: 0.56, h: 0.72 };
const TOP = TABLE.h;
const CURTAIN_Z = -1.55;
const GAP_X = 0.42; // centre of the curtain gap (screen right of Elizabeth)
const GAP_W0 = 0.2; // width at the floor
const GAP_W1 = 0.05; // width at the top (y = 5)
const CURTAIN_TOP = 5.2;
const CHAIR_WORK: { p: V3; rotY: number } = { p: [0, 0, -0.55], rotY: 0 };
const CHAIR_HERO: { p: V3; rotY: number } = { p: [0.2, 0, -1.02], rotY: 0.42 };

const TX_POS: V3 = [-0.25, TOP, -0.05];
const TX_ROT = 0.2;
const STAND_POS: V3 = [0.0, TOP, -0.1];
const MIC_SCALE = 1.2; // the stand + mic read better a little bigger than life next to the big-headed cards
const STACK_POS: V3 = [0.25, TOP, -0.07];
const LAMP_BASE: V3 = [0.35, TOP, -0.2];
const LAMP_HEAD: V3 = [0.19, 0.985, 0.03]; // world, centre of the shade mouth
const LAMP_AIM: V3 = [0.05, TOP, 0.05]; // world
const MUG_POS: V3 = [0.16, TOP, -0.215];

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const rotY = (v: V3, a: number): V3 => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)];
const r3 = (v: V3): V3 => v.map((x) => Math.round(x * 1000) / 1000) as V3;

/**
 * BACK anchors (metres; floor y=0; table centred on the origin; curtain behind at z≈-1.55; open toward +Z):
 * - chairSit:   floor point under Elizabeth's folding chair, behind the table, facing +Z (camera). Seat height 0.46.
 *               The table (top 0.72) hides her legs; use frontOffset 0.
 * - tableTop:   centre of the table top (y=0.72).
 * - mic:        centre of the handheld mic's ball grille when it sits in the desk stand (hero shot aim point).
 * - transmitter: centre of the transmitter's front panel (VU meter left, LED digits centre, ON AIR lamp right).
 * - onAir:      the red ON AIR lamp lens (info).
 * - antennaTip: tip of the telescopic antenna (info, for radio rings).
 * - cards:      top of the prayer-card stack.
 * - lamp:       centre of the gooseneck lamp shade mouth (info).
 * - curtainGap: centre of the glowing curtain gap at head height (y=1.6), on the curtain plane.
 * - chairHero:  floor point of the pushed-back empty chair in "hero" (info).
 */
export const BACK_ANCHORS: Record<string, V3> = {
  chairSit: CHAIR_WORK.p,
  tableTop: [0, TOP, 0],
  mic: r3(add(STAND_POS, micHeadLocal().map((v) => v * MIC_SCALE) as V3)),
  transmitter: r3(add(TX_POS, rotY(TX_LOCAL.panel, TX_ROT))),
  onAir: r3(add(TX_POS, rotY(TX_LOCAL.onAir, TX_ROT))),
  antennaTip: r3(
    add(
      TX_POS,
      rotY(
        add(
          TX_LOCAL.antennaBase,
          new THREE.Vector3(...TX_ANTENNA_DIR).normalize().multiplyScalar(TX_ANTENNA_LEN + 0.014).toArray() as V3,
        ),
        TX_ROT,
      ),
    ),
  ),
  cards: [STACK_POS[0], TOP + 0.045, STACK_POS[2]],
  lamp: LAMP_HEAD,
  curtainGap: [GAP_X, 1.6, CURTAIN_Z],
  chairHero: CHAIR_HERO.p,
};

// ------------------------------------------------------------------ main
export const Backstage: React.FC<BackstageProps> = ({ variant, frame, onBlink = false, micInStand }) => {
  const hero = variant === "hero";
  const dark = variant === "dark";
  const work = variant === "work";
  const inStand = micInStand ?? hero;
  // ON AIR lamp: blink with a soft incandescent ramp, else steady
  const ph = frame % 24;
  const onAir = onBlink ? (ph < 14 ? Math.min(1, (ph + 1) / 2.5) : Math.max(0, 1 - (ph - 14) / 3)) : 1;
  // stage lights beyond the curtain: slow colour drift + flicker
  const stageK = (hero ? 0.55 : 1) * (1 + 0.1 * Math.sin(frame * 0.21) + 0.06 * Math.sin(frame * 0.57 + 1));
  const warmMix = 0.5 + 0.5 * Math.sin(frame * 0.035);
  const gapCol = new THREE.Color("#ff3d9a").lerp(new THREE.Color("#ffb347"), warmMix * 0.6);
  const gapHex = `#${gapCol.getHexString()}`;
  const lampK = hero ? 0.85 : 1;
  const fog = hero ? { c: "#020103", n: 1.6, f: 4.6 } : dark ? { c: "#040206", n: 2.2, f: 7.5 } : { c: "#0a0610", n: 3.0, f: 11 };
  return (
    <group>
      <EnableShadows />
      <color attach="background" args={[fog.c]} />
      <fog attach="fog" args={[fog.c, fog.n, fog.f]} />
      <hemisphereLight args={["#6a4868", "#180c08", hero ? 0.03 : dark ? 0.07 : 0.32]} />
      <ambientLight color="#3a2030" intensity={hero ? 0.02 : dark ? 0.04 : 0.12} />
      {/* gooseneck lamp (key, warm amber) */}
      <ShadowSpot p={LAMP_HEAD} target={LAMP_AIM} color={hero ? "#ffd29a" : "#ffbe78"} intensity={hero ? 1.4 : 4.0} angle={0.82} penumbra={0.65} decay={1.5} distance={3} shadow={!hero} />
      {/* stage spill through the gap (rim on the chair / Elizabeth's back, curtain edges, floor) */}
      <ShadowSpot
        p={[GAP_X, 2.3, CURTAIN_Z + 0.12]}
        target={[0.05, 0.4, -0.7]}
        color={gapHex}
        intensity={(hero ? 1.5 : dark ? 9 : 6) * stageK}
        angle={0.5}
        penumbra={0.75}
        decay={1.3}
        distance={6}
        shadow={false}
      />
      {work ? (
        <>
          <pointLight position={[0.35, 1.7, 1.1]} color="#ff9e5a" intensity={0.9} distance={4} decay={1.4} />
          {/* blue backstage work light on the fly rail */}
          <pointLight position={[-0.95, 2.05, -1.05]} color="#6f86ff" intensity={1.4} distance={3.6} decay={1.3} />
        </>
      ) : null}
      {dark ? <pointLight position={[0.3, 1.3, 0.9]} color="#ff9e5a" intensity={0.18} distance={2.5} decay={1.5} /> : null}
      {hero ? (
        <ShadowSpot p={[0.02, 2.35, 0.3]} target={[-0.04, TOP, -0.03]} color="#fff0dc" intensity={3.6} angle={0.27} penumbra={0.5} decay={1.2} distance={5} shadow />
      ) : null}

      <Floor dark={!work} />
      <Curtains frame={frame} stageK={stageK} gapHex={gapHex} variant={variant} />
      {!hero ? <Wings frame={frame} work={work} /> : null}

      {/* the radio desk */}
      <FoldingTable w={TABLE.w} d={TABLE.d} h={TABLE.h} />
      <group position={hero ? CHAIR_HERO.p : CHAIR_WORK.p} rotation={[0, hero ? CHAIR_HERO.rotY : CHAIR_WORK.rotY, 0]}>
        <FoldingChair />
      </group>
      <group position={TX_POS} rotation={[0, TX_ROT, 0]}>
        <Transmitter frame={frame} onAir={onAir} vu={hero ? 0.55 : 1} dark={!work} />
      </group>
      <group position={STAND_POS} scale={MIC_SCALE}>
        <MicStand withMic={inStand} />
      </group>
      <MicCord inStand={inStand} />
      <group position={STACK_POS} rotation={[0, -0.14, 0]}>
        <CardStack h={0.045} seed={9} topVariant={0} />
      </group>
      <CardFan
        items={[
          { p: [0.27, TOP, 0.14], rotY: 0.32, v: 3 },
          { p: [0.2, TOP, 0.16], rotY: -0.1, v: 1 },
          { p: [0.08, TOP, 0.17], rotY: 0.18, v: 2 },
          { p: [0.12, TOP, 0.12], rotY: -0.42, v: 4 },
        ]}
      />
      {/* yellow highlighter + pencil */}
      <group position={[-0.05, TOP + 0.009, 0.2]} rotation={[0, 0.5, Math.PI / 2]}>
        <M g="cyl" p={[0, 0, 0]} s={[0.018, 0.11, 0.018]} c="#ffe02a" ink={1} cast />
        <M g="cyl" p={[0, 0.07, 0]} s={[0.019, 0.035, 0.019]} c="#2a2a2a" ink={1} cast={false} />
      </group>
      <M g="cyl8" p={[0.4, TOP + 0.004, 0.05]} r={[0, -0.9, Math.PI / 2]} s={[0.007, 0.16, 0.007]} c="#f2c230" ink={1} cast={false} />
      <group position={LAMP_BASE}>
        <GooseneckLamp
          head={[LAMP_HEAD[0] - LAMP_BASE[0], LAMP_HEAD[1] - LAMP_BASE[1], LAMP_HEAD[2] - LAMP_BASE[2]]}
          aim={[LAMP_AIM[0] - LAMP_BASE[0], LAMP_AIM[1] - LAMP_BASE[1], LAMP_AIM[2] - LAMP_BASE[2]]}
          k={lampK}
        />
      </group>
      <group position={MUG_POS}>
        <Mug frame={frame} handleYaw={-2.3} steam={hero ? 0.8 : 1} />
      </group>
      {/* warm pool + lamp haze */}
      <Pool p={[LAMP_AIM[0], TOP + 0.002, LAMP_AIM[2]]} w={0.7} d={0.6} color="#ffb060" k={hero ? 0.05 : 0.07} />
      <Beam from={LAMP_HEAD} to={[LAMP_AIM[0] - 0.02, TOP + 0.01, LAMP_AIM[2] + 0.02]} r0={0.06} r1={0.24} color="#ffc27a" k={hero ? 0.07 : dark ? 0.1 : 0.06} />
      {hero ? (
        <>
          <Beam from={[0.02, 2.35, 0.3]} to={[-0.04, TOP - 0.02, -0.03]} r0={0.03} r1={0.52} color="#ffe2b4" k={0.075} />
          <Motes frame={frame} from={[0.02, 2.3, 0.3]} to={[-0.04, TOP + 0.02, -0.03]} r0={0.03} r1={0.42} n={46} seed={31} color="#fff0d0" opacity={0.42} />
          <Pool p={[-0.04, TOP + 0.003, -0.03]} w={1.1} d={0.95} color="#ffe2b4" k={0.05} />
          <Pool p={[0, 0.003, 0.0]} w={1.9} d={1.6} color="#ffd8a0" k={0.035} />
        </>
      ) : null}
      {dark ? <Motes frame={frame} from={LAMP_HEAD} to={[LAMP_AIM[0], TOP + 0.02, LAMP_AIM[2]]} r0={0.05} r1={0.2} n={22} seed={7} color="#ffe0b0" opacity={0.55} /> : null}
    </group>
  );
};

// ------------------------------------------------------------------ lights
const ShadowSpot: React.FC<{
  p: V3;
  target: V3;
  color: string;
  intensity: number;
  angle: number;
  penumbra: number;
  decay: number;
  distance: number;
  shadow: boolean;
}> = ({ p, target, color, intensity, angle, penumbra, decay, distance, shadow }) => {
  const light = useMemo(() => {
    const l = new THREE.SpotLight("#ffffff", 1, distance, angle, penumbra, decay);
    l.castShadow = shadow;
    if (shadow) {
      l.shadow.mapSize.set(2048, 2048);
      l.shadow.bias = -0.0004;
      l.shadow.normalBias = 0.003;
      l.shadow.camera.near = 0.05;
      l.shadow.camera.far = 6;
    }
    return l;
  }, [distance, angle, penumbra, decay, shadow]);
  light.color.set(color);
  light.intensity = intensity;
  return (
    <>
      <primitive object={light} position={p} />
      <primitive object={light.target} position={target} />
    </>
  );
};

// ------------------------------------------------------------------ cord from the mic to the transmitter
const MicCord: React.FC<{ inStand: boolean }> = ({ inStand }) => {
  const jack = add(TX_POS, rotY(add(TX_LOCAL.jack, [0.03, 0, 0]), TX_ROT));
  const tail = add(STAND_POS, micTailLocal().map((v) => v * MIC_SCALE) as V3);
  const pts: V3[] = inStand
    ? [
        tail,
        [tail[0] + 0.012, tail[1] - 0.03, tail[2] + 0.035],
        [0.03, TOP + 0.008, 0.02],
        [-0.02, TOP + 0.006, 0.09],
        [-0.08, TOP + 0.006, 0.07],
        [jack[0] + 0.03, TOP + 0.01, jack[2] + 0.03],
        jack,
      ]
    : [
        jack,
        [jack[0] + 0.04, TOP + 0.008, jack[2] + 0.02],
        [0.0, TOP + 0.006, 0.0],
        [-0.05, TOP + 0.006, -0.2],
        [-0.03, TOP + 0.004, -TABLE.d / 2 + 0.02],
        [-0.02, TOP - 0.03, -TABLE.d / 2 - 0.03],
        [0.02, 0.5, -0.42],
      ];
  const key = inStand ? "in" : "out";
  const g = tubeGeo(`miccord_${key}`, pts, 0.0042, 80, 6);
  return <mesh geometry={g} material={toon("#141416")} castShadow receiveShadow />;
};

// ------------------------------------------------------------------ floor
const Floor: React.FC<{ dark: boolean }> = () => (
  <mesh
    geometry={planeUV(10, 9)}
    material={toon("#ffffff", rep(stageFloorTex(), 0.5, 0.5))}
    rotation={[-Math.PI / 2, 0, 0]}
    position={[0, 0, 1.2]}
    receiveShadow
  />
);

// ------------------------------------------------------------------ curtains
/**
 * A hanging velvet panel with vertical folds. Left/right edges are given at the floor (x0b, x1b) and at
 * the top (x0t, x1t); `curl` pulls the edge on the gap side toward +Z like a drape held open.
 */
function curtainGeo(key: string, x0b: number, x1b: number, x0t: number, x1t: number, y1: number, foldW: number, amp: number, curlSide: -1 | 0 | 1) {
  return customGeo(`b_curtain_${key}`, () => {
    const nFolds = Math.max(2, Math.round((x1b - x0b) / foldW));
    const nx = nFolds * 10;
    const ny = 30;
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let j = 0; j <= ny; j++) {
      const v = j / ny;
      const y = -0.02 + v * (y1 + 0.02);
      const xa = lerp(x0b, x0t, v);
      const xb = lerp(x1b, x1t, v);
      for (let i = 0; i <= nx; i++) {
        const u = i / nx;
        const x = lerp(xa, xb, u);
        const s = u * nFolds;
        const vary = 0.8 + 0.2 * Math.sin(s * 1.7 + 0.6) * Math.sin(s * 0.53);
        let z = amp * vary * Math.sin(2 * Math.PI * s) * (0.75 + 0.25 * (1 - v));
        // hem puddle: the bottom flares toward +Z a little
        z += 0.03 * Math.pow(1 - smooth(y / 0.25), 2);
        if (curlSide !== 0) {
          const e = curlSide === 1 ? u : 1 - u; // 1 at the gap edge
          z += 0.12 * Math.pow(e, 6) * (1 - v * 0.7);
        }
        pos.push(x, y, z);
        uv.push(s + 0.2, (y * 0.5));
      }
    }
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i;
        const b = a + 1;
        const c = a + nx + 1;
        const d = c + 1;
        idx.push(a, b, c, b, d, c);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });
}

const Curtains: React.FC<{ frame: number; stageK: number; gapHex: string; variant: BackstageVariant }> = ({ frame, stageK, gapHex, variant }) => {
  const hero = variant === "hero";
  const dark = variant === "dark";
  const velvet = useMemo(() => {
    const m = toon("#86162c", rep(velvetTex(), 1, 1), { key: "velvet", side: THREE.DoubleSide });
    return m;
  }, []);
  const glowM = useLiveGlow({ map: stageGlowTex() });
  setGlow(glowM, "#ffffff", (hero ? 0.5 : dark ? 0.72 : 1.0) * stageK);
  const edgeM = useLiveGlow({ additive: true, map: edgeGlowTex() });
  setGlow(edgeM, gapHex, (hero ? 0.15 : dark ? 0.6 : 0.55) * stageK);
  const floorM = useLiveGlow({ additive: true, map: fanTex() });
  setGlow(floorM, gapHex, (hero ? 0.05 : dark ? 0.42 : 0.3) * stageK);
  const gl0 = GAP_X - GAP_W0 / 2;
  const gr0 = GAP_X + GAP_W0 / 2;
  const gl1 = GAP_X - GAP_W1 / 2;
  const gr1 = GAP_X + GAP_W1 / 2;
  // a soft breathing billow of the curtain near the gap (stage air): tiny rotation of the edge panels
  const breathe = 0.006 * Math.sin(frame * 0.045);
  return (
    <group>
      <group position={[0, 0, CURTAIN_Z]}>
        <mesh geometry={curtainGeo("L", -4.6, gl0, -4.6, gl1, CURTAIN_TOP, 0.3, 0.075, 1)} material={velvet} rotation={[breathe, 0, 0]} castShadow receiveShadow />
        <mesh geometry={curtainGeo("R", gr0, 4.2, gr1, 4.2, CURTAIN_TOP, 0.3, 0.075, -1)} material={velvet} rotation={[-breathe, 0, 0]} castShadow receiveShadow />
        {/* black void above the curtain (fly loft) */}
        <mesh position={[0, CURTAIN_TOP + 2, -0.1]} scale={[10, 4, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#050405")} attach="material" />
        </mesh>
      </group>
      {/* the hot stage beyond the gap */}
      <mesh position={[GAP_X, 2.5, CURTAIN_Z - 0.45]} scale={[1.3, 5.2, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={glowM} attach="material" />
      </mesh>
      <GlowSprite p={[GAP_X, 1.3, CURTAIN_Z - 0.2]} size={hero ? 0.9 : 1.6} color={gapHex} opacity={(hero ? 0.12 : 0.32) * stageK} />
      <GlowSprite p={[GAP_X, 2.6, CURTAIN_Z - 0.2]} size={hero ? 0.7 : 1.2} color="#ffc46a" opacity={(hero ? 0.08 : 0.22) * stageK} />
      {/* light catching the inner edges of the drapes */}
      {[
        [gl0, gl1],
        [gr0, gr1],
      ].map(([xb, xt], i) => {
        const ang = Math.atan2(xt - xb, CURTAIN_TOP);
        return (
          <mesh key={i} position={[(xb + xt) / 2, CURTAIN_TOP / 2, CURTAIN_Z + 0.09]} rotation={[0, 0, -ang]} scale={[0.05, CURTAIN_TOP * 1.0, 1]} renderOrder={5}>
            <planeGeometry args={[1, 1]} />
            <primitive object={edgeM} attach="material" />
          </mesh>
        );
      })}
      {/* spill on the floor through the gap */}
      <mesh position={[GAP_X - 0.25, 0.004, CURTAIN_Z + 1.25]} rotation={[-Math.PI / 2, 0, -0.18]} scale={[1.3, 2.6, 1]} renderOrder={3}>
        <planeGeometry args={[1, 1]} />
        <primitive object={floorM} attach="material" />
      </mesh>
      {/* haze shaft through the gap */}
      {!hero ? (
        <>
          <Beam from={[GAP_X, 2.4, CURTAIN_Z + 0.05]} to={[GAP_X - 0.3, 0.05, 0.2]} r0={0.08} r1={0.6} color={gapHex} k={(dark ? 0.16 : 0.09) * stageK} />
          <Motes frame={frame} from={[GAP_X, 2.3, CURTAIN_Z + 0.05]} to={[GAP_X - 0.3, 0.1, 0.2]} r0={0.08} r1={0.5} n={dark ? 40 : 26} seed={19} color="#ffd0e6" opacity={0.5} />
        </>
      ) : null}
    </group>
  );
};

// ------------------------------------------------------------------ wings: ropes, sandbags, road cases, coat rack
const Wings: React.FC<{ frame: number; work: boolean }> = ({ frame, work }) => {
  const sway = 0.01 * Math.sin(frame * 0.04);
  return (
    <group>
      {/* fly rail: ropes from the loft down to a pin rail */}
      <group position={[-0.82, 0, CURTAIN_Z + 0.32]}>
        <M p={[0, 0.98, 0]} s={[0.5, 0.06, 0.08]} c="#3a2a1e" ink={1.8} />
        <M p={[-0.27, 0.49, 0]} s={[0.07, 0.98, 0.07]} c="#3a2a1e" ink={1.8} />
        <M p={[0.27, 0.49, 0]} s={[0.07, 0.98, 0.07]} c="#3a2a1e" ink={1.8} />
        {[-0.18, -0.09, 0, 0.09, 0.18].map((x, i) => (
          <group key={x}>
            <Rope x={x + (i === 2 ? sway : 0)} z={0.02} y0={0.98} y1={7} />
            {/* belaying pin + a hanging coil */}
            <M g="cyl8" p={[x, 1.04, 0.05]} s={[0.018, 0.14, 0.018]} c="#c9b08a" ink={1} cast={false} />
            {i % 2 === 0
              ? [0, 1, 2].map((k) => (
                  <M key={k} g="torus" p={[x + (k - 1) * 0.006, 0.82 - k * 0.012, 0.07 + k * 0.012]} r={[0.25, 0, (k - 1) * 0.12]} s={[0.1, 0.34, 0.4]} c="#b8955e" ink={1} cast={false} />
                ))
              : null}
          </group>
        ))}
        {/* counterweight sandbags hanging off their own lines (the line ends at the bag) */}
        <Rope x={-0.135 + sway * 0.5} z={0.1} y0={1.82} y1={7} r={0.009} />
        <Sandbag p={[-0.135 + sway * 0.5, 1.5, 0.1]} r={[0, 0.3, 0.05]} s={1.15} />
        <Rope x={0.135} z={0.1} y0={2.5} y1={7} r={0.009} />
        <Sandbag p={[0.135, 2.18, 0.1]} r={[0, -0.5, -0.04]} s={1.05} />
        <Sandbag p={[-0.33, 0, 0.18]} r={[0, 0.4, 0.15]} s={1.15} />
        <Sandbag p={[-0.12, 0, 0.3]} r={[1.35, 0.3, 0]} s={1.05} />
        {/* blue clip work light on the post */}
        <group position={[0.27, 2.05, 0.05]}>
          <M g="cyl" r={[0.5, 0, 0]} p={[0, 0, 0.05]} s={[0.09, 0.11, 0.09]} c="#2a2a2e" ink={1.5} cast={false} />
          <M g="disc" p={[0, -0.03, 0.08]} r={[Math.PI / 2 + 0.5, 0, 0]} s={0.075} mat={glow("#7f97ff", work ? 2.6 : 0.4)} ink={false} cast={false} />
          {work ? <GlowSprite p={[0, -0.05, 0.1]} size={0.45} color="#6f86ff" opacity={0.35} /> : null}
        </group>
        <M g="cyl8" p={[0.27, 1.5, 0.06]} s={[0.012, 1.1, 0.012]} c="#101012" ink={false} cast={false} />
      </group>

      {/* coat rack with a tan trench coat and a hat */}
      <group position={[-1.45, 0, -0.95]}>
        <M g="cyl8" p={[0, 0.88, 0]} s={[0.035, 1.76, 0.035]} c="#4a2e1c" ink={1.5} />
        {[0, 2.1, 4.2].map((a) => (
          <M key={a} g="cyl8" p={[Math.cos(a) * 0.14, 0.05, Math.sin(a) * 0.14]} r={[Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2]} s={[0.025, 0.32, 0.025]} c="#4a2e1c" ink={1.2} />
        ))}
        <M g="sphere" p={[0, 1.78, 0]} s={0.06} c="#4a2e1c" ink={1.2} />
        <group position={[0.05, 1.62, 0.06]} rotation={[0, 0.3, 0.04]}>
          <M p={[0, -0.45, 0]} s={[0.34, 0.9, 0.08]} c="#b58a5a" ink={2} />
          <M p={[0, -0.02, 0.02]} s={[0.38, 0.08, 0.1]} c="#a27a4e" ink={1.5} />
          <M p={[-0.05, -0.3, 0.045]} r={[0, 0, 0.2]} s={[0.06, 0.4, 0.01]} c="#8e6a42" ink={1} cast={false} />
          <M p={[0, -0.55, 0.045]} s={[0.36, 0.04, 0.01]} c="#8e6a42" ink={1} cast={false} />
        </group>
        <group position={[-0.02, 1.8, -0.02]} rotation={[0.2, 0, -0.25]}>
          <M g="cyl" p={[0, 0.0, 0]} s={[0.36, 0.015, 0.36]} c="#2b2b33" ink={1.5} />
          <M g="cyl" p={[0, 0.06, 0]} s={[0.2, 0.12, 0.2]} c="#2b2b33" ink={1.5} />
          <M g="cyl" p={[0, 0.03, 0]} s={[0.205, 0.025, 0.205]} c="#8a2a3a" ink={false} cast={false} />
        </group>
      </group>

      {/* CRUSADE AUDIO road cases */}
      <group position={[0.98, 0, -1.02]} rotation={[0, -0.28, 0]}>
        <RoadCase w={0.62} h={0.52} d={0.5} variant={0} wheels />
        <group position={[0.02, 0.6, 0.02]} rotation={[0, 0.12, 0]}>
          <RoadCase w={0.5} h={0.3} d={0.4} variant={1} />
        </group>
        <CableCoil p={[-0.02, 0.9, 0.0]} c="#e2662a" R={0.14} n={5} seed={4} />
      </group>
      <group position={[1.58, 0, -0.75]} rotation={[0, -0.6, 0]}>
        <RoadCase w={0.48} h={1.05} d={0.48} variant={2} wheels />
      </group>
      <CableCoil p={[0.72, 0, 0.35]} R={0.22} n={7} seed={8} />
      <CableCoil p={[-0.75, 0, 0.55]} R={0.18} n={5} seed={2} c="#1b1b1f" />
      {/* a run of cable from the transmitter across the floor to the rack */}
      <mesh
        geometry={tubeGeo("floorcable", [[-0.3, TOP - 0.05, -0.2], [-0.42, 0.3, -0.3], [-0.5, 0.01, -0.45], [-0.75, 0.01, -0.8], [-0.95, 0.01, -1.15]], 0.006, 40, 6)}
        material={toon("#121214")}
      />
      {/* gaffer-taped cable across the floor toward the curtain gap */}
      <M p={[0.3, 0.004, -0.9]} r={[0, 0.35, 0]} s={[0.08, 0.004, 0.06]} c="#3a3a40" ink={false} cast={false} />
      {/* off-stage practical: a little shaded bulb on the case (warm accent) */}
      <group position={[1.4, 1.12, -0.62]}>
        <M g="cone" p={[0, 0.06, 0]} r={[Math.PI, 0, 0]} s={[0.12, 0.09, 0.12]} c="#1d3a2e" ink={1.4} cast={false} />
        <M g="sphere" p={[0, 0.02, 0]} s={0.04} mat={glow("#ffd9a0", work ? 3 : 1.2)} ink={false} cast={false} />
        <GlowSprite p={[0, 0.0, 0]} size={work ? 0.5 : 0.3} color="#ffb060" opacity={0.35} />
      </group>
      {work ? <pointLight position={[1.4, 1.05, -0.55]} color="#ffb060" intensity={0.6} distance={2.2} decay={1.5} /> : null}
    </group>
  );
};
