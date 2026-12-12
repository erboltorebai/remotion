// "PSYCHICAL RESEARCH LAB" (1979-82). Floor y=0, ceiling 3.0, back wall z=-3.5 (door on the left at x=-2.6,
// equipment bench + neon sign centre, mainframe cabinet right), left wall x=-3.6 (window, professor's desk,
// bin, filing cabinet, bookshelf), right wall x=3.6 (blackboard, clock, coat rack). Open toward +Z (front
// wall at z=4.6). Hero test table centred at x=0.3, z=0. The hallway runs behind the back wall (z -3.62..-6).
import React, { useMemo } from "react";
import * as THREE from "three";
import { EnableShadows, M, V3, toon, glow, planeUV, Inst, InstItem, customGeo, Spot, clamp01 } from "./toon";
import { GlowSprite, Pool } from "./props";
import { rep, booksTex, clockFaceTex, canvasTex } from "./paint";
import { woodPanelTex } from "./paintA";
import { PottedPlant, WallClockA } from "./propsA";
import {
  zenerTex,
  ZENERS,
  corkTex,
  labBoardTex,
  neonLineTex,
  doorGlassTex,
  labFloorTex,
  terrazzoTex,
  ceilingTileTex,
  trofferTex,
  blockWallTex,
  lockerTex,
  noticeBoardTex,
  noTouchTex,
  labPosterTex,
  labWindowTex,
  hazardTapeTex,
  paperTex,
} from "./paintLabA";
import {
  Spoon,
  CutleryTray,
  BellJar,
  FuseBox,
  Oscilloscope,
  ReelToReel,
  Gauge,
  VideoCam,
  PolaroidCam,
  MysticSparkles,
  Strut,
} from "./propsLabA";
import { LAB, LAB_DIMS } from "./anchors";

export type LabVariant = "normal" | "mystic" | "strict" | "empty";
export type LabProps = {
  frame: number;
  variant: LabVariant;
  /** Frame the neon sign flickers on (undefined = already on; always off in `empty`). */
  signOn?: number;
  /** Frame the fuse in the sealed box pops (undefined = intact). */
  fusePop?: number;
  /** Bell jar over the hero spoon: 0 = up out of shot, 1 = down on the table. undefined = no jar. */
  dome?: number;
  /** Door swing 0..1 (inward). The hallway behind blazes with HDR backlight unless `hallway`. */
  doorOpen?: number;
  /** Camera is in the hallway: normally lit corridor (lockers, notice board) instead of the blown-out backlight. */
  hallway?: boolean;
  /** Show the hero spoon on the table at LAB.spoon (default true). Hide it when a character holds it. */
  heroSpoon?: boolean;
  /** Bend of the hero spoon on the table 0..1 (it lifts its bowl up; for the s28 bent spoon use the Spoon prop). */
  spoonBend?: number;
};

const { X0, X1, BACK, FRONT, H, HALL_Z, HALL_X0, HALL_X1, HALL_H, DOOR_X, DOOR_W, DOOR_H, TABLE_Y } = LAB_DIMS;
const WALL_T = 0.12;
const HALL_WALL = BACK - WALL_T; // hallway face of the back wall

type Look = {
  hemi: [string, string, number];
  amb: [string, number];
  key: [string, number] | null;
  troffer: number; // 0 = off
  trofferCol: string;
  fill: [string, number];
  bg: string;
  fog: [string, number, number] | null;
  scopes: number;
  sunPatch: number;
  night: boolean;
  wallTint: string;
};
const LOOKS: Record<LabVariant, Look> = {
  normal: {
    hemi: ["#fff2dc", "#8a6040", 1.0],
    amb: ["#ffe9cc", 0.28],
    key: ["#fff0d6", 2.0],
    troffer: 1.05,
    trofferCol: "#fffbea",
    fill: ["#ffe2b8", 1.6],
    bg: "#1a1210",
    fog: null,
    scopes: 1,
    sunPatch: 0.42,
    night: false,
    wallTint: "#ffffff",
  },
  mystic: {
    hemi: ["#7a5ad8", "#24143a", 0.55],
    amb: ["#3a2a6a", 0.3],
    key: ["#9a8aff", 0.55],
    troffer: 0,
    trofferCol: "#8a80b0",
    fill: ["#a050ff", 0],
    bg: "#0c0814",
    fog: ["#160c26", 7, 24],
    scopes: 1.3,
    sunPatch: 0,
    night: false,
    wallTint: "#d8c8ff",
  },
  strict: {
    hemi: ["#f4fbff", "#8a9aaa", 1.2],
    amb: ["#eef6ff", 0.36],
    key: ["#f2f7ff", 2.3],
    troffer: 1.35,
    trofferCol: "#f2f8ff",
    fill: ["#e8f2ff", 2.0],
    bg: "#10141a",
    fog: null,
    scopes: 1,
    sunPatch: 0.25,
    night: false,
    wallTint: "#eef4ff",
  },
  empty: {
    hemi: ["#3a4a8a", "#1a1424", 0.42],
    amb: ["#28305a", 0.26],
    key: ["#6a80d8", 0.35],
    troffer: 0,
    trofferCol: "#6a6a78",
    fill: ["#ffb35a", 0],
    bg: "#06070c",
    fog: ["#0a0c18", 8, 26],
    scopes: 0.35,
    sunPatch: 0,
    night: true,
    wallTint: "#c8c8e0",
  },
};

/** Neon flicker 0..1 for a sign switched on at `on` (deterministic; line 2 lags by 3 frames). */
export const signLevel = (frame: number, on: number | undefined, line: 0 | 1) => {
  if (on === undefined) return 1;
  const t = frame - on - line * 3;
  if (t < 0) return 0;
  const pat = [1, 0, 0, 1, 1, 0, 1, 0, 0, 0, 1, 1, 0.6, 1, 1, 0, 1];
  if (t < pat.length) return pat[t];
  return 1;
};

export const Lab: React.FC<LabProps> = ({
  frame,
  variant,
  signOn,
  fusePop,
  dome,
  doorOpen = 0,
  hallway = false,
  heroSpoon = true,
  spoonBend = 0,
}) => {
  const L = LOOKS[variant];
  const dim = hallway ? 1 : 1 - 0.5 * clamp01(doorOpen * 1.5);
  const sign1 = variant === "empty" ? 0 : signLevel(frame, signOn, 0);
  const sign2 = variant === "empty" ? 0 : signLevel(frame, signOn, 1);
  const signK = (sign1 + sign2) / 2;
  return (
    <group>
      <EnableShadows />
      <color attach="background" args={[L.bg]} />
      {L.fog ? <fog attach="fog" args={L.fog} /> : null}
      <hemisphereLight args={[L.hemi[0], L.hemi[1], L.hemi[2] * dim]} />
      <ambientLight color={L.amb[0]} intensity={L.amb[1] * dim} />
      {L.key ? <KeyLight color={L.key[0]} intensity={L.key[1] * dim} /> : null}
      {L.fill[1] > 0 ? (
        <>
          <pointLight position={[0.3, 2.6, 0.6]} color={L.fill[0]} intensity={L.fill[1] * 2.2 * dim} distance={7} decay={1.3} />
          <pointLight position={[-2.4, 2.5, 1.4]} color={L.fill[0]} intensity={L.fill[1] * 1.2 * dim} distance={5} decay={1.3} />
          <pointLight position={[0.6, 2.4, -2.4]} color={L.fill[0]} intensity={L.fill[1] * 1.1 * dim} distance={4.5} decay={1.3} />
        </>
      ) : null}
      {variant === "mystic" ? <MysticLights frame={frame} /> : null}
      {variant === "empty" ? <DeskLampLight /> : null}
      {signK > 0 ? (
        <pointLight position={[0.65, 2.3, -2.9]} color="#e070ff" intensity={2.6 * signK} distance={4.5} decay={1.4} />
      ) : null}

      <Shell L={L} hallway={hallway} />
      <Door open={doorOpen} blaze={!hallway} />
      <Hallway blaze={!hallway} frame={frame} />
      {doorOpen > 0.01 && !hallway ? <Backlight open={doorOpen} /> : null}

      <BackWallStuff frame={frame} L={L} variant={variant} sign1={sign1} sign2={sign2} />
      <LeftWallStuff L={L} variant={variant} />
      <RightWallStuff frame={frame} L={L} variant={variant} />
      <Ceiling L={L} />

      <TestTable frame={frame} variant={variant} fusePop={fusePop} dome={dome} heroSpoon={heroSpoon} spoonBend={spoonBend} />
      <VideoCam p={LAB.videoCam} aim={[LAB.subjectSeat[0], 0.95, LAB.subjectSeat[2] + 0.3]} tally={variant === "strict"} />
      <Cables />
      {variant === "strict" ? <StrictExtras /> : null}
      {variant === "mystic" ? (
        <>
          <MysticSparkles p={[0.3, 0.1, 0.6]} frame={frame} radius={2.2} height={2.6} count={140} seed={11} />
          <MysticSparkles p={[0.3, 0.75, 0.1]} frame={frame} radius={0.9} height={1.2} count={50} seed={12} />
        </>
      ) : null}
    </group>
  );
};

// ------------------------------------------------------------------ lights
const KeyLight: React.FC<{ color: string; intensity: number }> = ({ color, intensity }) => {
  const light = useMemo(() => {
    const l = new THREE.DirectionalLight(color, intensity);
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
  }, [color, intensity]);
  return (
    <>
      <primitive object={light} position={[-4.5, 9, 6.5]} />
      <primitive object={light.target} position={[0.3, 0, -0.6]} />
    </>
  );
};

const MysticLights: React.FC<{ frame: number }> = ({ frame }) => {
  const pulse = 0.85 + 0.15 * Math.sin(frame * 0.12);
  return (
    <>
      <pointLight position={[-0.4, 1.3, 1.6]} color="#b04aff" intensity={7 * pulse} distance={6} decay={1.4} />
      <pointLight position={[1.1, 1.3, 1.5]} color="#30e0ff" intensity={6 * (1.7 - pulse)} distance={6} decay={1.4} />
      <pointLight position={[0.3, 1.0, 0.2]} color="#d080ff" intensity={3.5} distance={3.5} decay={1.4} />
      <pointLight position={[0.4, 2.5, -2.6]} color="#4a3aff" intensity={2.5} distance={6} decay={1.2} />
    </>
  );
};

const DeskLampLight: React.FC = () => (
  <>
    <Spot p={[LAB.deskLamp[0] + 0.12, LAB.deskLamp[1], LAB.deskLamp[2]]} target={[-2.6, 0.6, 1.1]} color="#ffb35a" intensity={20} distance={6} angle={0.95} penumbra={0.6} decay={1.4} shadow />
    <pointLight position={[-2.7, 1.5, 1.0]} color="#ffae5a" intensity={2.4} distance={4.5} decay={1.4} />
    <pointLight position={[0.3, 2.2, 0.6]} color="#6070c0" intensity={0.8} distance={6} decay={1.2} />
  </>
);

// ------------------------------------------------------------------ shell
const panelMat = (tint: string) => toon(tint, rep(woodPanelTex(), 1 / 1.2, 1 / 1.2));

const WallPlane: React.FC<{ p: V3; w: number; h: number; rotY: number; mat: THREE.Material; cast?: boolean }> = ({ p, w, h, rotY, mat, cast = false }) => (
  <mesh geometry={planeUV(w, h)} material={mat} position={p} rotation={[0, rotY, 0]} receiveShadow castShadow={cast} />
);

const Shell: React.FC<{ L: Look; hallway: boolean }> = ({ L, hallway }) => {
  const panel = panelMat(L.wallTint === "#ffffff" ? "#ffe6c8" : L.wallTint);
  const upper = toon(L.wallTint === "#ffffff" ? "#f0d9a6" : L.wallTint === "#eef4ff" ? "#e6e2cc" : "#9a8aa8");
  const PH = 2.25; // panelling height
  const floor = toon("#ffffff", rep(labFloorTex(), 1 / 0.6, 1 / 0.6));
  const dl = DOOR_X - DOOR_W / 2;
  const dr = DOOR_X + DOOR_W / 2;
  const depth = FRONT - BACK;
  const zc = (FRONT + BACK) / 2;
  return (
    <group>
      <mesh geometry={planeUV(X1 - X0, depth)} material={floor} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, zc]} receiveShadow />
      {/* back wall: panelling with the door hole, painted band above */}
      <WallPlane p={[(X0 + dl) / 2, PH / 2, BACK]} w={dl - X0} h={PH} rotY={0} mat={panel} cast />
      <WallPlane p={[(dr + X1) / 2, PH / 2, BACK]} w={X1 - dr} h={PH} rotY={0} mat={panel} cast />
      <WallPlane p={[DOOR_X, (DOOR_H + PH) / 2, BACK]} w={DOOR_W} h={PH - DOOR_H} rotY={0} mat={panel} cast />
      <WallPlane p={[0, (PH + H) / 2, BACK]} w={X1 - X0} h={H - PH} rotY={0} mat={upper} cast />
      {/* side walls */}
      <WallPlane p={[X0, PH / 2, zc]} w={depth} h={PH} rotY={Math.PI / 2} mat={panel} />
      <WallPlane p={[X0, (PH + H) / 2, zc]} w={depth} h={H - PH} rotY={Math.PI / 2} mat={upper} />
      <WallPlane p={[X1, PH / 2, zc]} w={depth} h={PH} rotY={-Math.PI / 2} mat={panel} />
      <WallPlane p={[X1, (PH + H) / 2, zc]} w={depth} h={H - PH} rotY={-Math.PI / 2} mat={upper} />
      {/* front wall (only seen in reverse angles) */}
      <WallPlane p={[0, PH / 2, FRONT]} w={X1 - X0} h={PH} rotY={Math.PI} mat={panel} />
      <WallPlane p={[0, (PH + H) / 2, FRONT]} w={X1 - X0} h={H - PH} rotY={Math.PI} mat={upper} />
      {/* crown rail at the panelling top + baseboards */}
      <M p={[0, PH + 0.03, BACK + 0.03]} s={[X1 - X0, 0.07, 0.06]} c="#6a3a1e" ink={1.5} cast={false} />
      <M p={[X0 + 0.03, PH + 0.03, zc]} s={[0.06, 0.07, depth]} c="#6a3a1e" ink={1.5} cast={false} />
      <M p={[X1 - 0.03, PH + 0.03, zc]} s={[0.06, 0.07, depth]} c="#6a3a1e" ink={1.5} cast={false} />
      <M p={[(X0 + dl) / 2, 0.06, BACK + 0.02]} s={[dl - X0, 0.12, 0.04]} c="#3a2214" ink={1.5} cast={false} />
      <M p={[(dr + X1) / 2, 0.06, BACK + 0.02]} s={[X1 - dr, 0.12, 0.04]} c="#3a2214" ink={1.5} cast={false} />
      <M p={[X0 + 0.02, 0.06, zc]} s={[0.04, 0.12, depth]} c="#3a2214" ink={1.5} cast={false} />
      <M p={[X1 - 0.02, 0.06, zc]} s={[0.04, 0.12, depth]} c="#3a2214" ink={1.5} cast={false} />
      {/* door frame: jambs through the wall + casings both sides */}
      {[dl - 0.04, dr + 0.04].map((x) => (
        <group key={x}>
          <M p={[x, DOOR_H / 2, BACK - WALL_T / 2]} s={[0.08, DOOR_H, WALL_T + 0.04]} c="#5a3420" ink={2} />
        </group>
      ))}
      <M p={[DOOR_X, DOOR_H + 0.05, BACK - WALL_T / 2]} s={[DOOR_W + 0.24, 0.1, WALL_T + 0.04]} c="#5a3420" ink={2} />
      {/* hallway face of the back wall (lockers are added by <Hallway>) */}
      <HallFace hallway={hallway} />
    </group>
  );
};

const HallFace: React.FC<{ hallway: boolean }> = ({ hallway }) => {
  const m = hallMat("#efe6cf", rep(blockWallTex(), 1 / 1.6, 1 / 0.8), !hallway);
  const dl = DOOR_X - DOOR_W / 2;
  const dr = DOOR_X + DOOR_W / 2;
  return (
    <group>
      <WallPlane p={[(HALL_X0 + dl) / 2, HALL_H / 2, HALL_WALL]} w={dl - HALL_X0} h={HALL_H} rotY={Math.PI} mat={m} cast />
      <WallPlane p={[(dr + HALL_X1) / 2, HALL_H / 2, HALL_WALL]} w={HALL_X1 - dr} h={HALL_H} rotY={Math.PI} mat={m} cast />
      <WallPlane p={[DOOR_X, (DOOR_H + HALL_H) / 2, HALL_WALL]} w={DOOR_W} h={HALL_H - DOOR_H} rotY={Math.PI} mat={m} cast />
    </group>
  );
};

/** Hallway material: toon normally; unlit HDR-bright when blazing (backlight seen through the door). */
function hallMat(color: string, map: THREE.Texture | null, blaze: boolean): THREE.Material {
  if (!blaze) return toon(color, map);
  const c = new THREE.Color(color).lerp(new THREE.Color("#fff6e4"), 0.8);
  return glow(`#${c.getHexString()}`, 3.0, map);
}

// ------------------------------------------------------------------ door
const mirroredTex = (t: THREE.Texture) => {
  const key = `${t.uuid}_mirror`;
  return canvasTexClone(key, t);
};
const mirrorCache = new Map<string, THREE.Texture>();
function canvasTexClone(key: string, t: THREE.Texture) {
  let c = mirrorCache.get(key);
  if (!c) {
    c = t.clone();
    c.wrapS = THREE.RepeatWrapping;
    c.repeat.set(-1, 1);
    c.offset.set(1, 0);
    c.needsUpdate = true;
    mirrorCache.set(key, c);
  }
  return c;
}

const Door: React.FC<{ open: number; blaze: boolean }> = ({ open, blaze }) => {
  const W = DOOR_W - 0.04;
  const Hd = DOOR_H - 0.02;
  const ang = -clamp01(open) * 1.75;
  const glassIn = blaze ? glow("#fff2d6", 1.8, mirroredTex(doorGlassTex())) : toon("#ffffff", mirroredTex(doorGlassTex()));
  const glassOut = toon("#ffffff", doorGlassTex());
  const oak = "#9a5a2c";
  return (
    <group position={[DOOR_X - DOOR_W / 2 + 0.02, 0.01, BACK - 0.06]} rotation={[0, ang, 0]}>
      <group position={[W / 2, 0, 0]}>
        {/* stiles and rails */}
        <M p={[-W / 2 + 0.07, Hd / 2, 0]} s={[0.14, Hd, 0.045]} c={oak} ink={2} />
        <M p={[W / 2 - 0.07, Hd / 2, 0]} s={[0.14, Hd, 0.045]} c={oak} ink={2} />
        <M p={[0, Hd - 0.07, 0]} s={[W - 0.28, 0.14, 0.045]} c={oak} ink={2} />
        <M p={[0, 1.0, 0]} s={[W - 0.28, 0.16, 0.045]} c={oak} ink={2} />
        <M p={[0, 0.47, 0]} s={[W - 0.28, 0.94, 0.04]} c="#8a4e24" ink={2} />
        <M p={[0, 0.47, 0.024]} s={[W - 0.42, 0.7, 0.01]} c="#a8683a" ink={1.5} cast={false} />
        <M p={[0, 0.47, -0.024]} s={[W - 0.42, 0.7, 0.01]} c="#a8683a" ink={1.5} cast={false} />
        {/* frosted glass */}
        <mesh position={[0, 1.54, 0.006]} scale={[W - 0.28, 0.92, 1]} material={glassIn}>
          <planeGeometry args={[1, 1]} />
        </mesh>
        <mesh position={[0, 1.54, -0.006]} rotation={[0, Math.PI, 0]} scale={[W - 0.28, 0.92, 1]} material={glassOut}>
          <planeGeometry args={[1, 1]} />
        </mesh>
        {/* knobs + kick plate */}
        {[0.04, -0.04].map((z) => (
          <M key={z} g="sphere" p={[W / 2 - 0.12, 0.98, z]} s={0.06} c="#d9a63a" ink={1.5} />
        ))}
        <M p={[0, 0.1, 0.024]} s={[W - 0.1, 0.16, 0.006]} c="#c8a060" ink={1} cast={false} />
      </group>
    </group>
  );
};

/** HDR backlight through the open door: a floor patch, a light shaft and a shadow-casting spot. */
const Backlight: React.FC<{ open: number }> = ({ open }) => {
  const k = clamp01(open * 1.4);
  const patch = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const dl = DOOR_X - DOOR_W / 2 + 0.05;
    const dr = DOOR_X + DOOR_W / 2;
    const z0 = BACK;
    const z1 = 1.4;
    const v = [dl, 0.006, z0, dr, 0.006, z0, dr + 1.1, 0.006, z1, dl - 0.25, 0.006, z1];
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2));
    g.setIndex([0, 2, 1, 0, 3, 2]);
    return g;
  }, []);
  const shaft = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const dl = DOOR_X - DOOR_W / 2 + 0.05;
    const dr = DOOR_X + DOOR_W / 2;
    const z0 = BACK;
    const z1 = 1.2;
    // two slanted sheets (top + right side of the beam), uv.y = 1 at the door
    const v = [
      dl, DOOR_H, z0, dr, DOOR_H, z0, dr + 1.0, 0.0, z1, dl - 0.2, 0.0, z1,
      dr, DOOR_H, z0, dr, 0, z0, dr + 1.0, 0, z1, dr + 1.0, 0.0, z1,
    ];
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0], 2));
    g.setIndex([0, 2, 1, 0, 3, 2]);
    return g;
  }, []);
  const patchMat = useMemo(() => fadeMat("#fff0cc", 1), []);
  const shaftMat = useMemo(() => fadeMat("#ffe8c0", 0.18), []);
  patchMat.uniforms.uK.value = 1.25 * k;
  shaftMat.uniforms.uK.value = 0.2 * k;
  return (
    <group>
      <mesh geometry={patch} material={patchMat} renderOrder={2} />
      <mesh geometry={shaft} material={shaftMat} renderOrder={3} />
      <Spot p={[DOOR_X + 0.1, 2.0, -5.6]} target={[-1.9, 0.2, 0.6]} color="#fff0d0" intensity={60 * k} distance={14} angle={0.42} penumbra={0.35} decay={1.2} shadow />
      <GlowSprite p={[DOOR_X, 1.2, BACK - 0.4]} size={3.2} color="#fff2d8" opacity={0.55 * k} />
    </group>
  );
};

function fadeMat(color: string, k: number) {
  return new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(color) }, uK: { value: k } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 uCol; uniform float uK; varying vec2 vUv;
      void main(){ float a = pow(vUv.y, 1.6) * smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.85, vUv.x); gl_FragColor = vec4(uCol * a * uK, 1.0); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

// ------------------------------------------------------------------ hallway
const Hallway: React.FC<{ blaze: boolean; frame: number }> = ({ blaze, frame }) => {
  const floor = hallMat("#ffffff", rep(terrazzoTex(), 1 / 1.2, 1 / 1.2), blaze);
  const wall = hallMat("#efe6cf", rep(blockWallTex(), 1 / 1.6, 1 / 0.8), blaze);
  const ceil = hallMat("#ffffff", rep(ceilingTileTex(), 1 / 1.2, 1 / 1.2), blaze);
  const W = HALL_X1 - HALL_X0;
  const D = HALL_WALL - HALL_Z;
  const cx = (HALL_X0 + HALL_X1) / 2;
  const cz = (HALL_WALL + HALL_Z) / 2;
  const lockerCols = ["#e07a1e", "#2f8a8a", "#e0a81e"];
  const lockers = (x0: number, x1: number, z: number, face: 1 | -1, n0: number) => {
    const out: React.ReactNode[] = [];
    let i = 0;
    for (let x = x0; x + 0.4 <= x1 + 1e-6; x += 0.42, i++) {
      const col = lockerCols[Math.floor((i + n0) / 4) % 3];
      out.push(
        <group key={`${z}_${x}`} position={[x + 0.21, 0, z]} rotation={[0, face === 1 ? 0 : Math.PI, 0]}>
          <M p={[0, 1.0, -0.2]} s={[0.41, 1.8, 0.4]} mat={hallMat(col, null, blaze)} ink={2} />
          <mesh position={[0, 1.0, 0.003]} scale={[0.4, 1.78, 1]} material={hallMat(col, lockerTex(100 + n0 + i), blaze)}>
            <planeGeometry args={[1, 1]} />
          </mesh>
        </group>,
      );
    }
    return out;
  };
  const tro = blaze ? glow("#ffffff", 2.2, trofferTex()) : glow("#fffbea", 1.3, trofferTex());
  return (
    <group>
      <mesh geometry={planeUV(W, D)} material={floor} rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0, cz]} receiveShadow />
      <mesh geometry={planeUV(W, D)} material={ceil} rotation={[Math.PI / 2, 0, 0]} position={[cx, HALL_H, cz]} />
      {/* far wall */}
      <WallPlane p={[cx, HALL_H / 2, HALL_Z]} w={W} h={HALL_H} rotY={0} mat={wall} />
      <WallPlane p={[HALL_X0, HALL_H / 2, cz]} w={D} h={HALL_H} rotY={Math.PI / 2} mat={wall} />
      <WallPlane p={[HALL_X1, HALL_H / 2, cz]} w={D} h={HALL_H} rotY={-Math.PI / 2} mat={wall} />
      {/* lower wall stripe (70s orange) */}
      <M p={[cx, 1.1, HALL_Z + 0.01]} s={[W, 0.12, 0.02]} mat={hallMat("#d8642a", null, blaze)} ink={false} cast={false} />
      <M p={[cx, 0.06, HALL_Z + 0.02]} s={[W, 0.12, 0.04]} mat={hallMat("#5a3a2a", null, blaze)} ink={1.5} cast={false} />
      <M p={[cx, 0.06, HALL_WALL - 0.02]} s={[W, 0.12, 0.04]} mat={hallMat("#5a3a2a", null, blaze)} ink={1.5} cast={false} />
      {/* lockers: far wall (left part) + both sides of the lab door */}
      {lockers(HALL_X0 + 0.3, -3.6, HALL_Z + 0.4, 1, 0)}
      {lockers(-1.5, 0.6, HALL_Z + 0.4, 1, 20)}
      {lockers(HALL_X0 + 0.4, DOOR_X - DOOR_W / 2 - 0.3, HALL_WALL - 0.4, -1, 40)}
      {lockers(DOOR_X + DOOR_W / 2 + 0.3, 0.2, HALL_WALL - 0.4, -1, 60)}
      {/* notice board (far wall, right of the door, facing the lab door) */}
      <group position={[-2.55, 1.55, HALL_Z + 0.02]}>
        <M p={[0, 0, 0.02]} s={[1.5, 1.0, 0.04]} mat={hallMat("#6a3a1e", null, blaze)} ink={2} />
        <mesh position={[0, 0, 0.045]} scale={[1.4, 0.9, 1]} material={hallMat("#ffffff", noticeBoardTex(), blaze)}>
          <planeGeometry args={[1, 1]} />
        </mesh>
      </group>
      {/* water fountain */}
      <group position={[1.4, 0, HALL_Z + 0.2]}>
        <M p={[0, 0.85, 0]} s={[0.45, 0.22, 0.34]} mat={hallMat("#cfd3da", null, blaze)} ink={2} />
        <M p={[0, 0.45, -0.06]} s={[0.12, 0.6, 0.12]} mat={hallMat("#9aa0aa", null, blaze)} ink={1.5} />
      </group>
      {/* trophy case + exit at the far left end */}
      <group position={[HALL_X0 + 0.02, 0, cz]} rotation={[0, Math.PI / 2, 0]}>
        <M p={[0, 1.05, 0.03]} s={[1.3, 2.1, 0.06]} mat={hallMat("#7a5a3a", null, blaze)} ink={2} />
        <M p={[-0.32, 1.02, 0.07]} s={[0.6, 2.0, 0.02]} mat={hallMat("#a8d8e8", null, blaze)} ink={1.5} />
        <M p={[0.32, 1.02, 0.07]} s={[0.6, 2.0, 0.02]} mat={hallMat("#a8d8e8", null, blaze)} ink={1.5} />
        <M p={[0, 2.35, 0.08]} s={[0.5, 0.18, 0.05]} mat={glow("#ff3a2a", 2.2)} ink={1.5} />
        <mesh position={[0, 2.35, 0.107]} scale={[0.42, 0.13, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={glow("#ffffff", 2.6, exitTex(), { transparent: true })} attach="material" />
        </mesh>
      </group>
      {/* ceiling troffers */}
      {[-6.6, -4.4, -2.2, 0, 2.2].map((x) => (
        <mesh key={x} position={[x, HALL_H - 0.005, cz]} rotation={[Math.PI / 2, 0, 0]} scale={[0.6, 1.2, 1]} material={tro}>
          <planeGeometry args={[1, 1]} />
        </mesh>
      ))}
      {!blaze ? (
        <>
          <pointLight position={[-4.4, 2.4, cz]} color="#fff6e2" intensity={3.2} distance={5.5} decay={1.3} />
          <pointLight position={[-1.6, 2.4, cz]} color="#fff6e2" intensity={3.2} distance={5.5} decay={1.3} />
          <pointLight position={[1.6, 2.4, cz]} color="#fff6e2" intensity={2.0} distance={5} decay={1.3} />
          {/* gentle flicker of one tube */}
          <pointLight position={[-6.6, 2.4, cz]} color="#eef6ff" intensity={frame % 97 < 4 ? 0.6 : 2.2} distance={4.5} decay={1.3} />
        </>
      ) : null}
    </group>
  );
};

const exitTex = () =>
  canvasTex(
    "exitA",
    128,
    40,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = "#ffffff";
      c.font = `bold 32px "DejaVu Sans", sans-serif`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("EXIT", w / 2, h / 2 + 2);
    },
    false,
  );

// ------------------------------------------------------------------ back wall
const BackWallStuff: React.FC<{ frame: number; L: Look; variant: LabVariant; sign1: number; sign2: number }> = ({ frame, L, variant, sign1, sign2 }) => {
  const benchX0 = -0.78;
  const benchX1 = 2.05;
  const bz = BACK + 0.36;
  const by = 0.9;
  const scopesOn = L.scopes;
  return (
    <group>
      {/* equipment bench: olive base cabinets, black epoxy top */}
      <M p={[(benchX0 + benchX1) / 2, by / 2 - 0.02, bz]} s={[benchX1 - benchX0, by - 0.04, 0.64]} c="#7a8a4a" ink={2} />
      {Array.from({ length: 4 }).map((_, i) => {
        const w = (benchX1 - benchX0) / 4;
        const x = benchX0 + w * (i + 0.5);
        return (
          <group key={i}>
            <M p={[x, 0.45, bz + 0.325]} s={[w - 0.06, 0.72, 0.012]} c="#8a9a56" ink={1.5} cast={false} />
            <M p={[x, 0.7, bz + 0.34]} s={[0.16, 0.03, 0.03]} c="#d9dde4" ink={1} cast={false} />
          </group>
        );
      })}
      <M p={[(benchX0 + benchX1) / 2, by - 0.02, bz + 0.01]} s={[benchX1 - benchX0 + 0.06, 0.05, 0.7]} c="#2a2a30" ink={2} />
      <Oscilloscope p={[-0.38, by, bz - 0.02]} frame={frame} mode={0} on={scopesOn} rotY={0.12} />
      <Oscilloscope p={[0.22, by, bz - 0.04]} frame={frame + 40} mode={1} on={scopesOn * (variant === "empty" ? 0 : 1)} color="#5affb0" body="#d9cba8" />
      <ReelToReel p={[0.92, by, bz - 0.08]} frame={frame} running={variant !== "empty"} />
      {/* signal generator + beakers + coil */}
      <group position={[1.6, by, bz]}>
        <M p={[0, 0.11, 0]} s={[0.42, 0.22, 0.34]} c="#e6d8b8" ink={2} />
        <M p={[0, 0.11, 0.172]} s={[0.4, 0.2, 0.006]} c="#3a3438" ink={false} cast={false} />
        {[-0.12, 0, 0.12].map((x, i) => (
          <M key={x} g="cyl" p={[x, 0.12, 0.185]} r={[Math.PI / 2, 0, 0]} s={[0.07, 0.025, 0.07]} c={i === 1 ? "#e07a1e" : "#e9e4d6"} ink={1.5} />
        ))}
        {[-0.14, -0.06, 0.02, 0.1].map((x, i) => (
          <M key={x} g="sphere" p={[x, 0.045, 0.18]} s={0.022} mat={(frame + i * 9) % 30 < 18 && variant !== "empty" ? glow(["#ff4a2a", "#3dff7a", "#ffd21f", "#3dc8ff"][i], 2) : toon("#4a3a3a")} ink={1} />
        ))}
      </group>
      <group position={[-0.68, by, bz + 0.16]}>
        <M g="cyl" p={[0, 0.07, 0]} s={[0.07, 0.14, 0.07]} mat={glassMatLite()} ink={1.5} />
        <M g="cyl" p={[0, 0.035, 0]} s={[0.06, 0.06, 0.06]} c="#3dc8ff" ink={false} cast={false} />
      </group>
      {/* gauge panel above the bench */}
      <group position={[0.55, 1.5, BACK + 0.015]}>
        <M p={[0, 0, 0]} s={[1.5, 0.36, 0.03]} c="#5a3420" ink={2} />
        <Gauge p={[-0.5, 0, 0.015]} frame={frame} label="μV" seed={1} />
        <Gauge p={[0, 0, 0.015]} frame={frame} label="PSI-Q" seed={2} rim="#d9dde4" />
        <Gauge p={[0.5, 0, 0.015]} frame={frame} label="Hz" seed={3} />
      </group>
      {/* neon sign: dark plum backing board + two neon lines */}
      <NeonSign sign1={sign1} sign2={sign2} frame={frame} />
      {/* cork board with Zener cards + notes */}
      <group position={[-1.38, 1.6, BACK + 0.015]}>
        <M p={[0, 0, 0]} s={[1.02, 0.8, 0.03]} c="#6a3a1e" ink={2} />
        <mesh position={[0, 0, 0.017]} scale={[0.94, 0.72, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", corkTex())} attach="material" />
        </mesh>
        {ZENERS.map((z, i) => {
          const x = -0.36 + (i % 3) * 0.3 + (i >= 3 ? 0.15 : 0);
          const y = i < 3 ? 0.15 : -0.17;
          const rot = [0.06, -0.04, 0.08, -0.07, 0.03][i];
          return (
            <group key={z} position={[x, y, 0.022]} rotation={[0, 0, rot]}>
              <mesh scale={[0.17, 0.24, 1]}>
                <planeGeometry args={[1, 1]} />
                <primitive object={toon("#ffffff", zenerTex(z))} attach="material" />
              </mesh>
              <M g="sphere" p={[0, 0.105, 0.006]} s={0.022} c={["#d8231e", "#2f6fb0", "#f2b632", "#2a8a3a", "#d8231e"][i]} ink={1} cast={false} />
            </group>
          );
        })}
        <mesh position={[0.36, -0.2, 0.021]} rotation={[0, 0, -0.1]} scale={[0.15, 0.2, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", paperTex(3))} attach="material" />
        </mesh>
      </group>
      {/* mainframe cabinet, back-right */}
      <Mainframe frame={frame} on={variant !== "empty"} />
      {/* poster beside the door */}
      <mesh position={[-3.33, 1.55, BACK + 0.012]} scale={[0.42, 0.56, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", labPosterTex(3))} attach="material" />
      </mesh>
    </group>
  );
};

const glassLiteCache: { m: THREE.MeshBasicMaterial | null } = { m: null };
const glassMatLite = () => {
  if (!glassLiteCache.m)
    glassLiteCache.m = new THREE.MeshBasicMaterial({ color: "#dff6ff", transparent: true, opacity: 0.35, depthWrite: false });
  return glassLiteCache.m;
};

const NeonSign: React.FC<{ sign1: number; sign2: number; frame: number }> = ({ sign1, sign2, frame }) => {
  const [sx, sy] = [0.62, 2.48];
  const hum = 1 + 0.03 * Math.sin(frame * 0.9);
  const z = BACK + 0.1;
  const l1 = glow("#ff58e0", sign1 > 0 ? 2.4 * sign1 * hum : 0.35, neonLineTex("PSYCHICAL", "neonPsy"), { additive: true });
  const l2 = glow("#44f0ff", sign2 > 0 ? 2.2 * sign2 * hum : 0.3, neonLineTex("RESEARCH LAB", "neonRes"), { additive: true });
  return (
    <group position={[sx, sy, z]}>
      <M p={[0, 0, 0]} s={[2.75, 0.82, 0.05]} c="#2a1630" ink={2.5} />
      <M p={[0, 0, 0.03]} s={[2.62, 0.7, 0.01]} c="#3a2244" ink={false} cast={false} />
      {/* standoffs */}
      {[-1.2, 1.2].map((x) => (
        <M key={x} g="cyl8" p={[x, 0.3, 0.06]} r={[Math.PI / 2, 0, 0]} s={[0.03, 0.06, 0.03]} c="#9aa0aa" ink={1} cast={false} />
      ))}
      <mesh position={[0, 0.14, 0.07]} scale={[2.5, 0.39, 1]} material={l1} renderOrder={3}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      <mesh position={[0, -0.2, 0.07]} scale={[2.2, 0.34, 1]} material={l2} renderOrder={3}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      {sign1 > 0 ? <GlowSprite p={[0, 0.14, 0.25]} size={2.4} color="#ff58e0" opacity={0.3 * sign1} /> : null}
      {sign2 > 0 ? <GlowSprite p={[0, -0.2, 0.25]} size={2.0} color="#44f0ff" opacity={0.26 * sign2} /> : null}
      {sign1 > 0 ? <Pool p={[0, -0.5, 0.2]} w={2.8} d={0.5} color="#ff58e0" k={0.12 * sign1} /> : null}
    </group>
  );
};

const Mainframe: React.FC<{ frame: number; on: boolean }> = ({ frame, on }) => {
  const x = 2.85;
  const z = BACK + 0.33;
  const lamps = useMemo(() => {
    const out: { p: V3; c: string; seed: number }[] = [];
    const cols = ["#ff4a2a", "#ffd21f", "#3dff7a", "#ffffff"];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) out.push({ p: [-0.35 + i * 0.1, 1.72 - j * 0.07, 0.31], c: cols[(i + j) % 4], seed: i * 7 + j * 13 });
    return out;
  }, []);
  const a = on ? frame * 0.08 : 0;
  return (
    <group position={[x, 0, z]}>
      <M p={[0, 0.98, 0]} s={[1.05, 1.96, 0.6]} c="#e6dcc4" ink={2.5} />
      <M p={[0, 1.93, 0]} s={[1.08, 0.08, 0.62]} c="#2f6fb0" ink={2} />
      <M p={[0, 0.06, 0.01]} s={[1.06, 0.12, 0.6]} c="#3a3438" ink={1.5} />
      {/* tape windows */}
      <M p={[0, 1.18, 0.3]} s={[0.86, 0.66, 0.02]} c="#2a2a30" ink={1.5} />
      {[-0.2, 0.2].map((rx, i) => (
        <group key={rx} position={[rx, 1.22, 0.315]} rotation={[0, 0, -a * (i ? 1.3 : 1)]}>
          <mesh scale={[0.3, 0.3, 1]}>
            <circleGeometry args={[0.5, 24]} />
            <primitive object={toon("#d9dde4")} attach="material" />
          </mesh>
          <mesh position={[0, 0, 0.002]} scale={[0.2, 0.2, 1]}>
            <circleGeometry args={[0.5, 24]} />
            <primitive object={toon("#6a3e22")} attach="material" />
          </mesh>
          {[0, 1, 2].map((k) => (
            <M key={k} p={[Math.cos((k * Math.PI * 2) / 3) * 0.05, Math.sin((k * Math.PI * 2) / 3) * 0.05, 0.004]} s={[0.035, 0.035, 0.002]} c="#2a2a30" ink={false} cast={false} />
          ))}
        </group>
      ))}
      {lamps.map((l, i) => {
        const lit = on && ((frame + l.seed * 3) >> 3) % 3 !== (l.seed % 3);
        return <M key={i} g="sphere" p={l.p} s={0.035} mat={lit ? glow(l.c, 2.2) : toon("#5a4a4a")} ink={1} cast={false} />;
      })}
      {/* switch row + vent */}
      {Array.from({ length: 10 }).map((_, i) => (
        <M key={i} p={[-0.4 + i * 0.09, 0.72, 0.31]} s={[0.04, 0.08, 0.03]} c={i % 3 === 0 ? "#d8322a" : "#e9e4d6"} ink={1} cast={false} />
      ))}
      {Array.from({ length: 6 }).map((_, i) => (
        <M key={i} p={[0, 0.25 + i * 0.05, 0.302]} s={[0.8, 0.018, 0.006]} c="#3a3438" ink={false} cast={false} />
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ left wall
const LeftWallStuff: React.FC<{ L: Look; variant: LabVariant }> = ({ L, variant }) => {
  const wz = LAB.window[2];
  const wy = LAB.window[1];
  const WW = 1.5;
  const WH = 1.15;
  const outside = labWindowTex(L.night);
  const blindsDown = 0.42; // fraction of the window covered by lowered slats (top)
  const slats: InstItem[] = useMemo(() => {
    const out: InstItem[] = [];
    const n = Math.round((WH * blindsDown) / 0.05);
    for (let i = 0; i < n; i++) out.push({ p: [X0 + 0.07, wy + WH / 2 - 0.03 - i * 0.05, wz], s: [0.012, 0.035, WW - 0.04], r: [0, 0, 0.35] });
    return out;
  }, [wz, wy]);
  return (
    <group>
      {/* window */}
      <mesh position={[X0 + 0.005, wy, wz]} rotation={[0, Math.PI / 2, 0]} scale={[WW, WH, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={glow("#ffffff", L.night ? 0.9 : 1.15, outside)} attach="material" />
      </mesh>
      <M p={[X0 + 0.04, wy + WH / 2 + 0.04, wz]} s={[0.08, 0.08, WW + 0.16]} c="#f2ead6" ink={2} />
      <M p={[X0 + 0.07, wy - WH / 2 - 0.04, wz]} s={[0.16, 0.06, WW + 0.2]} c="#f2ead6" ink={2} />
      <M p={[X0 + 0.04, wy, wz - WW / 2 - 0.04]} s={[0.08, WH + 0.16, 0.08]} c="#f2ead6" ink={2} />
      <M p={[X0 + 0.04, wy, wz + WW / 2 + 0.04]} s={[0.08, WH + 0.16, 0.08]} c="#f2ead6" ink={2} />
      <M p={[X0 + 0.03, wy, wz]} s={[0.03, WH, 0.04]} c="#f2ead6" ink={1.5} cast={false} />
      <Inst items={slats} c="#e9d9a8" ink={1} cast={false} />
      <M p={[X0 + 0.08, wy + WH / 2 - 0.01, wz]} s={[0.05, 0.05, WW]} c="#d9c89a" ink={1.5} cast={false} />
      {L.sunPatch > 0 ? (
        <>
          <Pool p={[X0 + 1.25, 0.008, wz]} w={1.6} d={1.4} color="#ffe2a0" k={L.sunPatch} rotY={Math.PI / 2} />
          <GlowSprite p={[X0 + 0.25, wy, wz]} size={1.6} color="#fff0c8" opacity={0.25} />
        </>
      ) : null}
      {/* professor's desk */}
      <Desk lampOn={variant === "empty"} />
      {/* waste-paper bin */}
      <group position={LAB.bin}>
        <M g="cyl" p={[0, 0.2, 0]} s={[0.32, 0.4, 0.32]} c="#7a8a4a" ink={2.5} />
        <M g="cyl" p={[0, 0.4, 0]} s={[0.34, 0.025, 0.34]} c="#6a7a3a" ink={1.5} />
        <M g="cyl" p={[0, 0.395, 0]} s={[0.29, 0.01, 0.29]} c="#2a2a20" ink={false} cast={false} />
        {[
          [0.05, 0.38, 0.02],
          [-0.06, 0.37, -0.04],
          [0.0, 0.42, -0.05],
        ].map((q, i) => (
          <M key={i} g="ico" p={q as V3} s={0.09} c="#f6f2e6" ink={1.5} />
        ))}
      </group>
      {/* filing cabinet + plant */}
      <group position={[X0 + 0.32, 0, -1.2]}>
        <M p={[0, 0.66, 0]} s={[0.6, 1.32, 0.48]} c="#7a8a4a" ink={2.5} />
        {[0.22, 0.54, 0.86, 1.18].map((y) => (
          <group key={y}>
            <M p={[0.302, y, 0]} s={[0.012, 0.28, 0.42]} c="#8a9a5a" ink={1.5} cast={false} />
            <M p={[0.312, y + 0.06, 0]} s={[0.02, 0.025, 0.12]} c="#d9dde4" ink={1} cast={false} />
            <M p={[0.31, y - 0.02, 0]} s={[0.006, 0.05, 0.08]} c="#f6f2e6" ink={false} cast={false} />
          </group>
        ))}
        <PottedPlant p={[0, 1.32, 0]} s={0.75} kind={1} pot="#e07a1e" seed={4} />
      </group>
      {/* bookshelf in the back-left corner */}
      <group position={[X0 + 0.2, 0, -2.6]}>
        <M p={[0, 1.0, 0]} s={[0.38, 2.0, 1.4]} c="#6a3a1e" ink={2.5} />
        {[0.35, 0.8, 1.25, 1.7].map((y, i) => (
          <mesh key={y} position={[0.195, y + 0.17, 0]} rotation={[0, Math.PI / 2, 0]} scale={[1.28, 0.34, 1]}>
            <planeGeometry args={[1, 1]} />
            <primitive object={toon("#ffffff", rep(booksTex(), 1, 1, i * 0.27, 0))} attach="material" />
          </mesh>
        ))}
        {[0.33, 0.78, 1.23, 1.68].map((y) => (
          <M key={y} p={[0.19, y, 0]} s={[0.04, 0.03, 1.36]} c="#5a3020" ink={1} cast={false} />
        ))}
      </group>
      {/* poster: THE MIND KNOWS */}
      <mesh position={[X0 + 0.012, 1.55, 2.75]} rotation={[0, Math.PI / 2, 0]} scale={[0.6, 0.8, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", labPosterTex(1))} attach="material" />
      </mesh>
    </group>
  );
};

const Desk: React.FC<{ lampOn: boolean }> = ({ lampOn }) => {
  const [dx, dy, dz] = LAB.desk;
  const DW = 0.78; // along x
  const DD = 1.55; // along z
  return (
    <group>
      <group position={[dx, 0, dz]}>
        <M p={[0, dy - 0.025, 0]} s={[DW, 0.05, DD]} c="#8a4e26" ink={2.5} />
        <M p={[0, (dy - 0.05) / 2, -DD / 2 + 0.22]} s={[DW - 0.04, dy - 0.05, 0.42]} c="#7a4220" ink={2} />
        {[0.14, 0.38, 0.6].map((y) => (
          <group key={y}>
            <M p={[DW / 2 - 0.01, y, -DD / 2 + 0.22]} s={[0.012, 0.18, 0.36]} c="#9a5a2c" ink={1.5} cast={false} />
            <M p={[DW / 2 + 0.005, y, -DD / 2 + 0.22]} s={[0.015, 0.025, 0.1]} c="#d9a63a" ink={1} cast={false} />
          </group>
        ))}
        <M p={[0, (dy - 0.05) / 2, DD / 2 - 0.04]} s={[DW - 0.04, dy - 0.05, 0.05]} c="#7a4220" ink={2} />
        <M p={[-DW / 2 + 0.04, 0.45, 0.2]} s={[0.03, 0.55, DD - 0.5]} c="#6a3818" ink={1.5} cast={false} />
        {/* blotter, papers, IN tray, mug, nameplate */}
        <M p={[0.04, dy + 0.004, 0.1]} s={[0.45, 0.008, 0.6]} c="#2f6a4a" ink={1.5} cast={false} />
        <mesh position={[0.06, dy + 0.01, 0.15]} rotation={[-Math.PI / 2, 0, 0.25]} scale={[0.24, 0.31, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", paperTex(7))} attach="material" />
        </mesh>
        <M p={[-0.1, dy + 0.05, -0.5]} s={[0.32, 0.08, 0.38]} c="#c8962c" ink={2} />
        <M p={[-0.1, dy + 0.075, -0.5]} s={[0.26, 0.04, 0.3]} c="#f6f2e6" ink={1} cast={false} />
        <M g="cyl" p={[0.2, dy + 0.06, -0.15]} s={[0.09, 0.12, 0.09]} c="#e07a1e" ink={2} />
        <M p={[0.28, dy + 0.035, 0.45]} r={[0, -Math.PI / 2, -0.4]} s={[0.3, 0.07, 0.02]} c="#6a3a1e" ink={1.5} />
        {/* rotary phone */}
        <group position={[0.05, dy, 0.55]} rotation={[0, -Math.PI / 2, 0]}>
          <M p={[0, 0.05, 0]} s={[0.22, 0.1, 0.24]} c="#e0a81e" ink={2} />
          <M g="cyl" p={[0, 0.1, 0.04]} r={[0.5, 0, 0]} s={[0.12, 0.02, 0.12]} c="#f6f2e6" ink={1.5} />
          <M p={[0, 0.13, -0.04]} s={[0.26, 0.05, 0.07]} c="#e0a81e" ink={2} />
        </group>
      </group>
      {/* gooseneck desk lamp */}
      <group position={[dx + 0.05, dy, dz + 0.5]}>
        <M g="cyl" p={[0, 0.02, 0]} s={[0.2, 0.04, 0.2]} c="#e0a81e" ink={2} />
        <Strut a={[0, 0.04, 0]} b={[0.05, 0.42, -0.05]} r={0.012} c="#c8962c" />
        <Strut a={[0.05, 0.42, -0.05]} b={[0.26, 0.5, -0.12]} r={0.012} c="#c8962c" />
        <group position={[0.3, 0.47, -0.13]} rotation={[0, 0, -0.9]}>
          <M g="cone" p={[0, 0, 0]} s={[0.17, 0.16, 0.17]} c="#e0a81e" ink={2} />
          <M g="sphere" p={[0, -0.06, 0]} s={0.06} mat={lampOn ? glow("#ffe2a8", 2.6) : toon("#f6f2e6")} ink={false} />
        </group>
        {lampOn ? (
          <>
            <GlowSprite p={[0.34, 0.42, -0.13]} size={0.8} color="#ffc070" opacity={0.7} />
            <Pool p={[0.35, 0.015, 0.0]} w={1.2} d={1.2} color="#ffb35a" k={0.6} />
          </>
        ) : null}
      </group>
      {/* swivel chair */}
      <group position={[dx + 0.5, 0, dz + 0.85]} rotation={[0, -Math.PI / 2 + 0.35, 0]}>
        <M g="cyl8" p={[0, 0.22, 0]} s={[0.06, 0.3, 0.06]} c="#2a2a30" ink={1.5} />
        {[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2;
          return <M key={i} p={[Math.cos(a) * 0.17, 0.04, Math.sin(a) * 0.17]} r={[0, -a, 0]} s={[0.34, 0.03, 0.04]} c="#2a2a30" ink={1} />;
        })}
        <M p={[0, 0.44, 0]} s={[0.46, 0.08, 0.46]} c="#8a4a26" ink={2} />
        <M p={[0, 0.78, -0.22]} r={[0.12, 0, 0]} s={[0.44, 0.56, 0.08]} c="#8a4a26" ink={2} />
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ right wall
const RightWallStuff: React.FC<{ frame: number; L: Look; variant: LabVariant }> = ({ frame, variant }) => {
  const bz = LAB.blackboard[2];
  const by = LAB.blackboard[1];
  return (
    <group>
      {/* blackboard */}
      <group position={[X1 - 0.02, by, bz]} rotation={[0, -Math.PI / 2, 0]}>
        <M p={[0, 0, 0]} s={[2.55, 1.32, 0.04]} c="#6a3a1e" ink={2.5} />
        <mesh position={[0, 0, 0.022]} scale={[2.42, 1.2, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", labBoardTex())} attach="material" />
        </mesh>
        <M p={[0, -0.68, 0.06]} s={[2.4, 0.04, 0.1]} c="#6a3a1e" ink={1.5} />
        <M p={[-0.6, -0.65, 0.07]} s={[0.1, 0.02, 0.02]} c="#ffffff" ink={1} cast={false} />
        <M p={[0.5, -0.64, 0.07]} s={[0.16, 0.05, 0.06]} c="#c8a060" ink={1} cast={false} />
      </group>
      {/* wall clock above the board */}
      <WallClockA p={[X1 - 0.01, 2.62, bz]} rotY={-Math.PI / 2} r={0.2} tex={clockFaceTex("labClock", "#5a3a2a", "#fbf4e2")} minutes={variant === "empty" ? 21 * 60 + 40 + frame / 1800 : 10 * 60 + 10 + frame / 1800} />
      {/* poster: brain waves */}
      <mesh position={[X1 - 0.012, 1.6, -2.25]} rotation={[0, -Math.PI / 2, 0]} scale={[0.6, 0.8, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", labPosterTex(0))} attach="material" />
      </mesh>
      <mesh position={[X1 - 0.012, 1.6, 2.2]} rotation={[0, -Math.PI / 2, 0]} scale={[0.6, 0.8, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", labPosterTex(2))} attach="material" />
      </mesh>
      {/* coat rack with a lab coat */}
      <group position={[X1 - 0.35, 0, 3.3]}>
        <M g="cyl8" p={[0, 0.9, 0]} s={[0.05, 1.8, 0.05]} c="#6a3a1e" ink={1.5} />
        <M g="cyl" p={[0, 0.03, 0]} s={[0.4, 0.05, 0.4]} c="#6a3a1e" ink={1.5} />
        <M p={[0, 1.4, 0.05]} s={[0.4, 0.8, 0.14]} c="#f6f6f2" ink={2} />
        <M p={[0, 1.78, 0.05]} s={[0.22, 0.1, 0.12]} c="#f6f6f2" ink={1.5} />
      </group>
      {/* tall supply shelf */}
      <group position={[X1 - 0.25, 0, -1.25]}>
        <M p={[0, 0.9, 0]} s={[0.42, 1.8, 0.9]} c="#e6d8b8" ink={2.5} />
        {[0.45, 0.9, 1.35].map((y, i) => (
          <group key={y}>
            <M p={[-0.215, y, 0]} s={[0.02, 0.03, 0.86]} c="#cfc4a8" ink={1} cast={false} />
            {[-0.28, -0.05, 0.2].map((z, k) => (
              <M key={z} g={k === 1 ? "cyl" : "box"} p={[-0.1, y + 0.1, z]} s={[0.16, 0.2, 0.16]} c={["#e07a1e", "#2f6fb0", "#f2b632", "#2a8a3a", "#d8322a"][(i + k) % 5]} ink={1.5} />
            ))}
          </group>
        ))}
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ ceiling
const Ceiling: React.FC<{ L: Look }> = ({ L }) => {
  const zc = (FRONT + BACK) / 2;
  const tro = L.troffer > 0 ? glow(L.trofferCol, L.troffer, trofferTex()) : toon(L.trofferCol, trofferTex());
  return (
    <group>
      <mesh geometry={planeUV(X1 - X0, FRONT - BACK)} rotation={[Math.PI / 2, 0, 0]} position={[0, H, zc]}>
        <primitive object={toon("#e8ddc6", rep(ceilingTileTex(), 1 / 1.2, 1 / 1.2))} attach="material" />
      </mesh>
      {[-1.9, 0.3, 2.5].map((x) =>
        [-2.1, 0.3, 2.7].map((z) => (
          <group key={`${x}_${z}`}>
            <mesh position={[x, H - 0.006, z]} rotation={[Math.PI / 2, 0, 0]} scale={[0.6, 1.2, 1]} material={tro}>
              <planeGeometry args={[1, 1]} />
            </mesh>
            {L.troffer > 0 ? <GlowSprite p={[x, H - 0.12, z]} size={1.3} color={L.trofferCol} opacity={0.18} /> : null}
          </group>
        )),
      )}
    </group>
  );
};

// ------------------------------------------------------------------ test table
const TestTable: React.FC<{ frame: number; variant: LabVariant; fusePop?: number; dome?: number; heroSpoon: boolean; spoonBend: number }> = ({
  frame,
  variant,
  fusePop,
  dome,
  heroSpoon,
  spoonBend,
}) => {
  const [tx, , tz] = LAB.table;
  const TW = 1.9;
  const TD = 0.85;
  const legs: V3[] = [
    [tx - TW / 2 + 0.07, 0, tz - TD / 2 + 0.07],
    [tx + TW / 2 - 0.07, 0, tz - TD / 2 + 0.07],
    [tx - TW / 2 + 0.07, 0, tz + TD / 2 - 0.07],
    [tx + TW / 2 - 0.07, 0, tz + TD / 2 - 0.07],
  ];
  const steelTint = variant === "mystic" ? "#e8c8ff" : variant === "empty" ? "#9aa0c8" : "#ffffff";
  const jarY = dome === undefined ? null : TABLE_Y + (1 - clamp01(dome)) * 1.5;
  const [sx, sy, sz] = LAB.spoon;
  return (
    <group>
      {/* table */}
      <M p={[tx, TABLE_Y - 0.025, tz]} s={[TW, 0.05, TD]} c="#e9e2d2" ink={3} />
      <M p={[tx, TABLE_Y - 0.06, tz]} s={[TW - 0.06, 0.05, TD - 0.06]} c="#2a2a30" ink={1.5} cast={false} />
      {legs.map((p, i) => (
        <M key={i} g="cyl8" p={[p[0], (TABLE_Y - 0.08) / 2, p[2]]} s={[0.05, TABLE_Y - 0.08, 0.05]} c="#cfd3da" ink={2} />
      ))}
      <M p={[tx, 0.22, tz]} s={[TW - 0.16, 0.03, TD - 0.16]} c="#e9e4d6" ink={1.5} />
      {/* things on the lower shelf */}
      <M p={[tx - 0.45, 0.29, tz - 0.15]} s={[0.34, 0.12, 0.26]} c="#c8962c" ink={1.5} />
      <M p={[tx + 0.4, 0.28, tz - 0.15]} s={[0.26, 0.1, 0.22]} c="#2f6fb0" ink={1.5} />
      {/* subject chair (orange molded shell) */}
      <SubjectChair p={LAB.subjectSeat} />
      {/* table-top: tray, hero spoon, fuse box + meter, Polaroid, placard, clipboard */}
      {variant !== "empty" ? <CutleryTray p={[tx - 0.5, TABLE_Y, tz - 0.08]} rotY={0.08} tint={steelTint} /> : null}
      {heroSpoon ? (
        <>
          <Spoon p={[sx, sy + 0.004 + (spoonBend > 0 ? 0.002 : 0), sz]} r={[0, 0.25, 0]} scale={1.5} bend={spoonBend} up tint={steelTint} />
          {variant !== "empty" ? <mesh position={[sx - 0.03, TABLE_Y + 0.002, sz + 0.09]} rotation={[-Math.PI / 2, 0, 0.3]} scale={[0.07, 0.042, 1]}>
            <planeGeometry args={[1, 1]} />
            <primitive object={toon("#ffffff", labTagTex())} attach="material" />
          </mesh> : null}
        </>
      ) : null}
      {variant !== "empty" ? (
        <>
          <FuseBox p={LAB.fuseBox} rotY={-0.12} frame={frame} pop={fusePop} />
          <PolaroidCam p={LAB.polaroid} rotY={0.55} />
          {/* test placard */}
          <group position={[tx - 0.1, TABLE_Y, tz - 0.3]} rotation={[0, 0.05, 0]}>
            <M p={[0, 0.05, 0]} r={[-0.25, 0, 0]} s={[0.22, 0.1, 0.01]} c="#ffffff" ink={1.5} />
            <mesh position={[0, 0.05, 0.007]} rotation={[-0.25, 0, 0]} scale={[0.2, 0.08, 1]}>
              <planeGeometry args={[1, 1]} />
              <primitive object={toon("#ffffff", placardTex())} attach="material" />
            </mesh>
          </group>
        </>
      ) : (
        <mesh position={[tx - 0.4, TABLE_Y + 0.003, tz]} rotation={[-Math.PI / 2, 0, -0.3]} scale={[0.22, 0.29, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", paperTex(11))} attach="material" />
        </mesh>
      )}
      {jarY !== null && jarY < TABLE_Y + 1.45 ? <BellJar p={[sx + 0.01, jarY, sz]} /> : null}
      {dome !== undefined && dome >= 0.999 ? <Pool p={[sx, TABLE_Y + 0.003, sz]} w={0.42} d={0.42} color="#bfe8ff" k={0.12} /> : null}
      {/* meter needle shadow-proofing: show the fuse light pool on the table at the pop */}
      {fusePop !== undefined && frame >= fusePop && frame < fusePop + 10 ? (
        <Pool p={[LAB.fuseBox[0], TABLE_Y + 0.004, LAB.fuseBox[2]]} w={1.4} d={1.0} color="#fff2d8" k={1.2 * Math.exp(-(frame - fusePop) / 3)} />
      ) : null}
    </group>
  );
};

const labTagTex = () =>
  canvasTex(
    "heroSpoonTag",
    128,
    76,
    (c, w, h) => {
      c.fillStyle = "#f2d9a0";
      c.beginPath();
      c.moveTo(18, 0);
      c.lineTo(w, 0);
      c.lineTo(w, h);
      c.lineTo(18, h);
      c.lineTo(0, h / 2);
      c.closePath();
      c.fill();
      c.fillStyle = "#c0281e";
      c.font = `bold 30px "DejaVu Sans", sans-serif`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("#47", w * 0.6, h * 0.38);
      c.fillStyle = "#1a1418";
      c.font = `bold 15px "DejaVu Sans", sans-serif`;
      c.fillText("SPOON", w * 0.6, h * 0.75);
    },
    false,
  );

const placardTex = () =>
  canvasTex(
    "testPlacardA",
    256,
    100,
    (c, w, h) => {
      c.fillStyle = "#ffffff";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#1c3fa8";
      c.fillRect(0, 0, w, 30);
      c.fillStyle = "#ffffff";
      c.font = `bold 22px "DejaVu Sans", sans-serif`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("SUBJECT TEST", w / 2, 16);
      c.fillStyle = "#1a1418";
      c.font = `bold 44px "DejaVu Sans", sans-serif`;
      c.fillText("PK-47", w / 2, 66);
    },
    false,
  );

const SubjectChair: React.FC<{ p: V3 }> = ({ p }) => {
  const seat = LAB_DIMS.SEAT;
  return (
    <group position={p}>
      {[
        [-0.19, -0.19],
        [0.19, -0.19],
        [-0.19, 0.19],
        [0.19, 0.19],
      ].map(([x, z]) => (
        <M key={`${x}_${z}`} g="cyl8" p={[x, (seat - 0.04) / 2, z]} s={[0.03, seat - 0.04, 0.03]} c="#cfd3da" ink={1.5} />
      ))}
      <M p={[0, seat - 0.02, 0]} s={[0.46, 0.05, 0.44]} c="#e8641e" ink={2.5} />
      <M p={[0, seat + 0.3, -0.24]} r={[-0.12, 0, 0]} s={[0.46, 0.42, 0.05]} c="#e8641e" ink={2.5} />
      <M p={[0, seat + 0.1, -0.22]} s={[0.05, 0.2, 0.03]} c="#cfd3da" ink={1} />
    </group>
  );
};

// ------------------------------------------------------------------ cables
const Cables: React.FC = () => {
  const tubes = useMemo(() => {
    const paths: { pts: V3[]; c: string; r: number }[] = [
      { pts: [[0.25, 0.9, -3.0], [0.4, 0.3, -2.75], [0.55, 0.012, -2.3], [0.9, 0.012, -1.2], [1.05, 0.012, -0.45], [1.12, 0.3, -0.35], [1.12, 0.77, -0.32]], c: "#1a1418", r: 0.014 },
      { pts: [[-0.4, 0.9, -3.05], [-0.3, 0.2, -2.75], [-0.1, 0.012, -2.1], [0.1, 0.012, -1.3], [-0.45, 0.012, -0.6], [-0.75, 0.05, -0.3], [-0.95, 0.4, -0.3], [-0.9, 0.77, -0.25]], c: "#d8322a", r: 0.012 },
      { pts: [[1.75, 0.15, 1.15], [1.9, 0.012, 0.6], [2.2, 0.012, -0.8], [1.9, 0.012, -2.2], [1.7, 0.3, -2.9], [1.6, 0.9, -3.0]], c: "#2a2a30", r: 0.016 },
      { pts: [[-0.9, 0.012, 1.6], [-0.2, 0.012, 1.9], [0.9, 0.012, 2.0], [1.75, 0.05, 1.3]], c: "#e07a1e", r: 0.012 },
    ];
    return paths.map((pth, i) => ({
      g: customGeo(`labCable${i}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pth.pts.map((v) => new THREE.Vector3(...v))), 64, pth.r, 6, false)),
      c: pth.c,
    }));
  }, []);
  return (
    <group>
      {tubes.map((t, i) => (
        <M key={i} g={t.g} c={t.c} ink={1.5} cast={false} />
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ strict extras
const StrictExtras: React.FC = () => {
  const tape = toon("#ffffff", rep(hazardTapeTex(), 1 / 0.5, 1));
  const x0 = -1.75;
  const x1 = 2.35;
  const z = LAB.tapeLine[2];
  return (
    <group>
      <mesh geometry={planeUV(x1 - x0, 0.1)} material={tape} rotation={[-Math.PI / 2, 0, 0]} position={[(x0 + x1) / 2, 0.005, z]} receiveShadow />
      <mesh position={[0.3, 0.006, z + 0.28]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.3, 0.24, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={glow("#ffffff", 0.95, stencilTex(), { transparent: true })} attach="material" />
      </mesh>
      {/* NO TOUCHING sign on an easel stand */}
      <group position={LAB.noTouchSign} rotation={[0, 0.35, 0]}>
        <Strut a={[-0.2, 0, -0.12]} b={[-0.15, 1.45, 0]} r={0.015} c="#cfd3da" />
        <Strut a={[0.2, 0, -0.12]} b={[0.15, 1.45, 0]} r={0.015} c="#cfd3da" />
        <Strut a={[0, 0, -0.4]} b={[0, 1.4, -0.02]} r={0.012} c="#cfd3da" />
        <M p={[0, 1.25, 0.02]} s={[0.62, 0.48, 0.03]} c="#ffffff" ink={2.5} />
        <mesh position={[0, 1.25, 0.037]} scale={[0.6, 0.45, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", noTouchTex())} attach="material" />
        </mesh>
      </group>
      {/* clipboard rules on the back wall */}
      <mesh position={[-1.38, 1.6, BACK + 0.06]} rotation={[0, 0, 0.04]} scale={[0.5, 0.36, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", noTouchTex())} attach="material" />
      </mesh>
    </group>
  );
};

const stencilTex = () =>
  canvasTex(
    "stencilA",
    512,
    96,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      c.fillStyle = "rgba(255,210,31,0.95)";
      c.font = `bold 64px "DejaVu Sans", sans-serif`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("DO NOT CROSS", w / 2, h / 2 + 4);
    },
    false,
  );

