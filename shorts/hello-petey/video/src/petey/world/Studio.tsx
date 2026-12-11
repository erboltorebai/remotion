// TV studio (World B), two looks on the same origin (floor y=0, open toward +Z, camera side +Z):
// - "talk": a GENERIC 1980s late-night talk set (no logos, no show name): a curved painted night-skyline
//   translight with twinkling windows and blinking antenna lamps behind a walnut window frame, a teak host
//   desk with a mug and a desk mic, a high-back host chair, a plush guest armchair + sofa, potted plants,
//   a hanging "ON AIR" lightbox (HDR) and warm key lights.
// - "infomercial": a bright pastel Memphis set: a counter with a tiered pyramid of "MIRACLE SPRING WATER"
//   bottles and a big hero bottle on a pedestal, a pink push-button phone, a chaser-bulb "CALL NOW!" sign,
//   teal/purple/yellow shapes. `sparkle` 0..1 bursts twinkles around the bottles.
import React, { useMemo } from "react";
import * as THREE from "three";
import { EnableShadows, M, V3, toon, glow, inkMat, planeUV, boxUV, gableGeo, mulberry32 } from "./toon";
import { GlowSprite, Pool } from "./props";
import { rep, checkerTex } from "./paint";
import {
  skylineTex,
  skylineMaskTex,
  deskFrontTex,
  parquetTex,
  studioCarpetTex,
  lightboxTex,
  memphisWallTex,
  memphisFrontTex,
  callNowTex,
  walnutTex,
} from "./texB";
import { Mug, WaterBottle, RetroPhone, Plant, Twinkle, tubeGeo, useLiveGlow, setGlow } from "./propsB";

export type StudioVariant = "talk" | "infomercial";
export type StudioProps = { variant: StudioVariant; frame: number; sparkle?: number };

// ------------------------------------------------------------------ layout
const DESK = { x: -0.78, z: -0.38, w: 1.3, h: 0.78, d: 0.6 };
const HOST_SEAT: V3 = [-0.64, 0, -0.98];
const GUEST_SEAT: V3 = [0.38, 0, -0.42];
const GUEST_ROT = -0.4;
const ONAIR: V3 = [-0.3, 2.42, -1.95];
const BACKDROP = { cz: 1.7, R: 4.4, th: 0.78, y0: 0.5, y1: 4.0 };

const COUNTER = { x: 0, z: -0.25, w: 1.8, h: 0.88, d: 0.6 };
const INFO_STAND: V3 = [0.12, 0, -0.82];
const HERO_PED: V3 = [0.44, COUNTER.h, -0.04];
const PED_H = 0.07;
const HERO_S = 1.45;
const PYR_X = -0.38;
const CALLNOW: V3 = [0.45, 2.2, -1.83];

/** Bottle base positions of the tiered pyramid (5-4-3-2-1, front to back). */
const PYRAMID: V3[] = (() => {
  const out: V3[] = [];
  [5, 4, 3, 2, 1].forEach((n, row) => {
    for (let i = 0; i < n; i++) out.push([PYR_X + (i - (n - 1) / 2) * 0.095, COUNTER.h + row * 0.09, COUNTER.z + 0.24 - row * 0.11]);
  });
  return out;
})();

/**
 * STUDIO anchors (metres, floor y=0, open toward +Z):
 * talk
 * - hostSeat:   floor point under the host's chair behind the desk (faces +Z; turn him toward the guest with facing 1). Seat height 0.5. The desk (top 0.78) hides his legs.
 * - guestSeat:  floor point under the guest armchair, screen right of the desk, angled toward the host. Seat height 0.46.
 * - desk:       centre of the desk top (y=0.78).
 * - onAir:      centre of the ON AIR lightbox (info).
 * infomercial
 * - infoStand:  floor point where Popoff stands behind the counter (faces +Z). The counter (0.88) hides his legs.
 * - heroBottle: base of the big hero bottle on its pedestal (bottle is 0.36 m tall; its label centre is ~0.14 above).
 * - counterTop: centre of the counter top (y=0.88).
 * - phone:      the pink phone on the counter (info). callNow: centre of the CALL NOW! sign (info).
 */
export const STUDIO_ANCHORS: Record<string, V3> = {
  hostSeat: HOST_SEAT,
  guestSeat: GUEST_SEAT,
  desk: [DESK.x, DESK.h, DESK.z],
  onAir: ONAIR,
  infoStand: INFO_STAND,
  heroBottle: [HERO_PED[0], HERO_PED[1] + PED_H, HERO_PED[2]],
  counterTop: [COUNTER.x, COUNTER.h, COUNTER.z],
  phone: [0.8, COUNTER.h, -0.3],
  callNow: CALLNOW,
};

export const Studio: React.FC<StudioProps> = ({ variant, frame, sparkle = 0 }) =>
  variant === "talk" ? <TalkSet frame={frame} /> : <InfoSet frame={frame} sparkle={sparkle} />;

// ================================================================== TALK
const skyMatRef: { m: THREE.ShaderMaterial | null } = { m: null };
function skyMat(): THREE.ShaderMaterial {
  if (!skyMatRef.m) {
    const mask = skylineMaskTex();
    mask.minFilter = THREE.NearestFilter;
    mask.magFilter = THREE.NearestFilter;
    mask.generateMipmaps = false;
    mask.colorSpace = THREE.NoColorSpace;
    mask.needsUpdate = true;
    skyMatRef.m = new THREE.ShaderMaterial({
      uniforms: { map: { value: skylineTex() }, mask: { value: mask }, uFrame: { value: 0 }, uK: { value: 1 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform sampler2D map; uniform sampler2D mask; uniform float uFrame; uniform float uK; varying vec2 vUv;
        void main(){
          vec3 base = texture2D(map, vUv).rgb * uK;
          vec4 m = texture2D(mask, vUv);
          vec3 col = base;
          if (m.b > 0.9) {
            float ph = m.g;
            float sw = floor((uFrame + ph * 400.0) / 75.0);
            float off = step(fract(ph * 13.7 + sw * 0.371), 0.14);
            float fl = 0.82 + 0.18 * sin(uFrame * (0.04 + ph * 0.05) + ph * 40.0);
            vec3 wc = mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.78, 0.42), m.r);
            col = mix(col, wc * 1.9 * fl, 1.0 - off);
          } else if (m.b > 0.3) {
            float on = step(fract(uFrame / 48.0 + m.g), 0.28);
            col = mix(col, vec3(1.0, 0.12, 0.08) * 3.2, on);
          }
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
      toneMapped: false,
      side: THREE.BackSide,
    });
  }
  return skyMatRef.m;
}

const TalkSet: React.FC<{ frame: number }> = ({ frame }) => {
  const sky = skyMat();
  sky.uniforms.uFrame.value = frame;
  sky.uniforms.uK.value = 1.0;
  const onAirM = useLiveGlow({ map: lightboxTex("onair", "ON AIR", "#ff3a30", 512, 160) });
  setGlow(onAirM, "#ffffff", 2.4 + 0.15 * Math.sin(frame * 0.3));
  const wood = toon("#ffffff", rep(walnutTex("studiowood", "#5a3420"), 2, 2));
  const segs = 6;
  return (
    <group>
      <EnableShadows />
      <color attach="background" args={["#07081a"]} />
      <fog attach="fog" args={["#0b0c22", 7, 18]} />
      <hemisphereLight args={["#b8b0ff", "#3a2216", 0.42]} />
      <ambientLight color="#504060" intensity={0.12} />
      <Key p={[-1.4, 3.3, 2.8]} target={[-0.1, 0.9, -0.6]} color="#ffd9a8" intensity={11} angle={0.62} penumbra={0.6} decay={1.0} distance={10} shadow />
      <Key p={[2.2, 2.6, 2.2]} target={[0.1, 1.0, -0.6]} color="#ffb6cc" intensity={4} angle={0.6} penumbra={0.8} decay={1.0} distance={9} shadow={false} />
      {/* back light (cool rim on hair / chair backs) */}
      <Key p={[0.2, 3.6, -2.1]} target={[-0.2, 1.0, -0.6]} color="#8fa6ff" intensity={6} angle={0.7} penumbra={0.7} decay={1.0} distance={8} shadow={false} />

      {/* floor: parquet + a navy carpet under the furniture */}
      <mesh geometry={planeUV(12, 10)} material={toon("#ffffff", rep(parquetTex(), 1, 1))} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1]} receiveShadow />
      <mesh geometry={planeUV(3.8, 2.3)} material={toon("#ffffff", rep(studioCarpetTex(), 1 / 0.7, 1 / 0.7))} rotation={[-Math.PI / 2, 0, 0]} position={[-0.1, 0.004, -0.7]} receiveShadow />
      <M p={[-0.1, 0.006, 0.45]} s={[3.8, 0.008, 0.05]} c="#d9a640" ink={false} cast={false} />

      {/* curved skyline translight */}
      <mesh position={[0, (BACKDROP.y0 + BACKDROP.y1) / 2, BACKDROP.cz]} material={sky}>
        <cylinderGeometry args={[BACKDROP.R, BACKDROP.R, BACKDROP.y1 - BACKDROP.y0, 64, 1, true, Math.PI - BACKDROP.th, BACKDROP.th * 2]} />
      </mesh>
      <mesh position={[0, BACKDROP.y1 + 1.5, BACKDROP.cz - BACKDROP.R + 0.05]} scale={[10, 3, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#0a0a14")} attach="material" />
      </mesh>
      {/* walnut window frame in front of the backdrop: parapet, mullions, header */}
      {Array.from({ length: segs }).map((_, i) => {
        const a0 = -BACKDROP.th + (i * 2 * BACKDROP.th) / segs;
        const a1 = a0 + (2 * BACKDROP.th) / segs;
        const R = BACKDROP.R - 0.25;
        const p0: V3 = [R * Math.sin(a0), 0, BACKDROP.cz - R * Math.cos(a0)];
        const p1: V3 = [R * Math.sin(a1), 0, BACKDROP.cz - R * Math.cos(a1)];
        const mx = (p0[0] + p1[0]) / 2;
        const mz = (p0[2] + p1[2]) / 2;
        const len = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
        const ang = -(a0 + a1) / 2;
        return (
          <group key={i}>
            <group position={[mx, 0, mz]} rotation={[0, ang, 0]}>
              <M g={boxUV(len + 0.02, 0.62, 0.16)} p={[0, 0.31, 0]} mat={wood} ink={2} />
              <M p={[0, 0.64, 0.03]} s={[len + 0.06, 0.04, 0.24]} c="#7a4a2a" ink={1.8} />
              <M p={[0, 3.45, 0]} s={[len + 0.02, 0.16, 0.14]} mat={wood} ink={2} />
              {/* brass pinstripe on the parapet */}
              <M p={[0, 0.5, 0.082]} s={[len, 0.02, 0.004]} c="#e0b24a" ink={false} cast={false} />
            </group>
            <M p={[p0[0], 2.05, p0[2]]} r={[0, -a0, 0]} s={[0.08, 2.8, 0.1]} mat={wood} ink={2} />
            {i === segs - 1 ? <M p={[p1[0], 2.05, p1[2]]} r={[0, -a1, 0]} s={[0.08, 2.8, 0.1]} mat={wood} ink={2} /> : null}
          </group>
        );
      })}

      {/* host desk */}
      <HostDesk frame={frame} />
      {/* host chair: high back burgundy leather */}
      <group position={HOST_SEAT}>
        <M g="cyl8" p={[0, 0.22, 0]} s={[0.05, 0.36, 0.05]} c="#2a2a2e" ink={1.5} />
        <M p={[0, 0.04, 0]} s={[0.5, 0.04, 0.06]} c="#2a2a2e" ink={1.2} />
        <M p={[0, 0.04, 0]} s={[0.06, 0.04, 0.5]} c="#2a2a2e" ink={1.2} />
        <M p={[0, 0.46, 0]} s={[0.52, 0.1, 0.48]} c="#6e1a26" ink={2} />
        <M p={[0, 0.98, -0.24]} r={[-0.08, 0, 0]} s={[0.56, 0.98, 0.12]} c="#6e1a26" ink={2.2} />
        {[-0.16, 0, 0.16].map((x) => (
          <M key={x} p={[x, 0.98, -0.175]} r={[-0.08, 0, 0]} s={[0.012, 0.86, 0.01]} c="#4e101a" ink={false} cast={false} />
        ))}
      </group>
      {/* guest armchair + sofa */}
      <group position={GUEST_SEAT} rotation={[0, GUEST_ROT, 0]}>
        <ArmChair c="#4f7f8a" />
      </group>
      <group position={[1.3, 0, -1.05]} rotation={[0, -0.7, 0]}>
        <Sofa c="#4f7f8a" />
      </group>
      {/* little side table with a water glass */}
      <group position={[0.92, 0, -0.18]}>
        <M g="cyl" p={[0, 0.27, 0]} s={[0.05, 0.54, 0.05]} c="#c9a24a" ink={1.5} />
        <M g="cyl" p={[0, 0.55, 0]} s={[0.4, 0.03, 0.4]} c="#3a2418" ink={2} />
        <M g="cyl" p={[0, 0.015, 0]} s={[0.26, 0.03, 0.26]} c="#c9a24a" ink={1.5} />
        <M g="cyl" p={[0.06, 0.62, 0.02]} s={[0.06, 0.12, 0.06]} mat={toon("#cfe8ff", null, { emissive: "#6aa0c8", emissiveIntensity: 0.3, key: "glass" })} ink={1.2} />
      </group>
      {/* plants */}
      <group position={[-1.72, 0, -1.35]}>
        <Plant h={1.65} seed={4} pot="#e2d3b4" />
      </group>
      <group position={[0.98, 0, -1.6]}>
        <Plant h={1.45} seed={11} pot="#e2d3b4" leaf="#2c6e45" />
      </group>
      {/* ON AIR lightbox hanging from the grid */}
      <group position={ONAIR}>
        <M p={[0, 0, -0.05]} s={[0.62, 0.22, 0.1]} c="#151518" ink={2} />
        <mesh position={[0, 0, 0.002]} scale={[0.56, 0.17, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={onAirM} attach="material" />
        </mesh>
        <GlowSprite p={[0, 0, 0.08]} size={1.0} color="#ff3020" opacity={0.3} />
        {[-0.24, 0.24].map((x) => (
          <M key={x} g="cyl8" p={[x, 0.7, -0.05]} s={[0.008, 1.2, 0.008]} c="#2a2a2e" ink={false} cast={false} />
        ))}
      </group>
      <pointLight position={[ONAIR[0], ONAIR[1] - 0.1, ONAIR[2] + 0.3]} color="#ff3a2a" intensity={0.5} distance={1.6} decay={1.5} />
      {/* lighting grid: truss with fresnels (HDR lenses) */}
      <group position={[0, 3.7, -0.6]}>
        <M p={[0, 0, 0]} s={[5, 0.08, 0.08]} c="#3a3a40" ink={1.5} cast={false} />
        <M p={[0, 0.25, 0]} s={[5, 0.08, 0.08]} c="#3a3a40" ink={1.5} cast={false} />
        {[-1.8, -0.9, 0, 0.9, 1.8].map((x, i) => (
          <group key={x} position={[x, -0.18, 0.05]} rotation={[0.7, 0, 0]}>
            <M g="cyl" p={[0, 0, 0]} s={[0.2, 0.26, 0.2]} c="#1c1c20" ink={1.5} cast={false} />
            <M g="disc" p={[0, -0.135, 0]} r={[Math.PI / 2, 0, 0]} s={0.16} mat={glow(i % 2 ? "#ffd9a8" : "#ffc0d8", 3)} ink={false} cast={false} />
          </group>
        ))}
      </group>
      {/* warm floor pools from the key */}
      <Pool p={[-0.2, 0.008, -0.4]} w={3.2} d={2.2} color="#ffcf9a" k={0.05} />
    </group>
  );
};

const Key: React.FC<{ p: V3; target: V3; color: string; intensity: number; angle: number; penumbra: number; decay: number; distance: number; shadow: boolean }> = ({
  p,
  target,
  color,
  intensity,
  angle,
  penumbra,
  decay,
  distance,
  shadow,
}) => {
  const light = useMemo(() => {
    const l = new THREE.SpotLight(color, intensity, distance, angle, penumbra, decay);
    l.castShadow = shadow;
    if (shadow) {
      l.shadow.mapSize.set(2048, 2048);
      l.shadow.bias = -0.0005;
      l.shadow.normalBias = 0.004;
      l.shadow.camera.near = 0.3;
      l.shadow.camera.far = 12;
    }
    return l;
  }, [color, intensity, distance, angle, penumbra, decay, shadow]);
  return (
    <>
      <primitive object={light} position={p} />
      <primitive object={light.target} position={target} />
    </>
  );
};

const HostDesk: React.FC<{ frame: number }> = ({ frame }) => {
  const front = toon("#ffffff", deskFrontTex());
  const top = toon("#ffffff", rep(walnutTex("desktop", "#4a2a18"), 1.5, 1.5));
  const endR = DESK.d / 2;
  return (
    <group position={[DESK.x, 0, DESK.z]}>
      {/* body */}
      <M p={[-endR / 2, DESK.h / 2 - 0.02, 0]} s={[DESK.w - endR, DESK.h - 0.04, DESK.d - 0.04]} c="#7a4626" ink={2.2} />
      <mesh position={[-endR / 2, DESK.h / 2 - 0.02, DESK.d / 2 - 0.018]} scale={[DESK.w - endR, DESK.h - 0.04, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={front} attach="material" />
      </mesh>
      {/* rounded end toward the guest */}
      <mesh position={[DESK.w / 2 - endR, DESK.h / 2 - 0.02, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[endR - 0.02, endR - 0.02, DESK.h - 0.04, 28, 1, false, 0, Math.PI]} />
        <primitive object={toon("#ffffff", rep(deskFrontTex(), 0.5, 1))} attach="material" />
      </mesh>
      {/* top slab (polished walnut, rounded end) */}
      <M g={boxUV(DESK.w - endR + 0.04, 0.045, DESK.d + 0.06)} p={[-endR / 2 - 0.02, DESK.h - 0.0225, 0]} mat={top} ink={2.2} />
      <mesh position={[DESK.w / 2 - endR, DESK.h - 0.0225, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[endR + 0.03, endR + 0.03, 0.045, 28, 1, false, 0, Math.PI]} />
        <primitive object={top} attach="material" />
      </mesh>
      {/* kick plate */}
      <M p={[-endR / 2, 0.03, DESK.d / 2 - 0.01]} s={[DESK.w - endR, 0.06, 0.02]} c="#2a160c" ink={1} cast={false} />
      {/* props */}
      <group position={[0.3, DESK.h, 0.05]}>
        <Mug frame={frame} c="#f4f1ea" stripe="#2f5fb0" steam={0.7} handleYaw={-0.6} />
      </group>
      {/* retro desk mic */}
      <group position={[0.02, DESK.h, 0.08]} rotation={[0, 0.5, 0]}>
        <M g="cyl" p={[0, 0.01, 0]} s={[0.12, 0.02, 0.12]} c="#2a2a2e" ink={1.5} />
        <M g="cyl8" p={[0, 0.09, 0]} s={[0.014, 0.16, 0.014]} c="#d6dade" ink={1.2} />
        <group position={[0, 0.2, 0]} rotation={[0.15, 0, 0]}>
          <M g="sphere" p={[0, 0, 0]} s={[0.07, 0.11, 0.06]} c="#e4e7ea" ink={1.6} />
          {[-0.03, -0.01, 0.01, 0.03].map((y) => (
            <M key={y} p={[0, y, 0.026]} s={[0.05, 0.004, 0.012]} c="#6a6e74" ink={false} cast={false} />
          ))}
          <M g="sphere" p={[-0.015, 0.03, 0.028]} s={[0.012, 0.018, 0.004]} mat={glow("#ffffff", 1.8)} ink={false} cast={false} />
        </group>
      </group>
      {/* blue cue cards + pencil cup */}
      <group position={[-0.32, DESK.h, 0.06]} rotation={[0, 0.2, 0]}>
        <M p={[0, 0.008, 0]} s={[0.2, 0.016, 0.13]} c="#7fb0e8" ink={1.2} />
        <M p={[0.01, 0.0175, 0.004]} r={[0, 0.06, 0]} s={[0.2, 0.003, 0.13]} c="#a8ccf4" ink={1} cast={false} />
      </group>
      <group position={[-0.5, DESK.h, -0.15]}>
        <M g="cyl" p={[0, 0.05, 0]} s={[0.07, 0.1, 0.07]} c="#c9a24a" ink={1.4} />
        {[0.2, -0.15, 0.05].map((a, i) => (
          <M key={i} g="cyl8" p={[Math.sin(a) * 0.02, 0.13, i * 0.01 - 0.01]} r={[0, 0, a]} s={[0.006, 0.12, 0.006]} c={i === 1 ? "#d03a3a" : "#f2c230"} ink={1} cast={false} />
        ))}
      </group>
    </group>
  );
};

/** Plush armchair, faces +Z. Seat height 0.46. */
const ArmChair: React.FC<{ c: string }> = ({ c }) => (
  <group>
    <M p={[0, 0.2, 0]} s={[0.72, 0.4, 0.7]} c={c} ink={2.2} />
    <M p={[0, 0.43, 0.04]} s={[0.54, 0.08, 0.6]} c="#5f929e" ink={2} />
    <M p={[0, 0.78, -0.3]} r={[-0.12, 0, 0]} s={[0.72, 0.72, 0.16]} c={c} ink={2.2} />
    {[-1, 1].map((s) => (
      <M key={s} p={[s * 0.32, 0.56, 0.02]} s={[0.12, 0.3, 0.68]} c={c} ink={2} />
    ))}
    {[-1, 1].map((s) => (
      <M key={`l${s}`} g="cyl" p={[s * 0.28, 0.03, 0.26]} s={[0.05, 0.06, 0.05]} c="#c9a24a" ink={1} cast={false} />
    ))}
  </group>
);

/** Three-seat sofa, faces +Z. */
const Sofa: React.FC<{ c: string }> = ({ c }) => (
  <group>
    <M p={[0, 0.2, 0]} s={[1.8, 0.4, 0.78]} c={c} ink={2.2} />
    {[-0.55, 0, 0.55].map((x) => (
      <M key={x} p={[x, 0.43, 0.05]} s={[0.54, 0.08, 0.66]} c="#5f929e" ink={2} />
    ))}
    <M p={[0, 0.72, -0.33]} r={[-0.12, 0, 0]} s={[1.8, 0.62, 0.16]} c={c} ink={2.2} />
    {[-1, 1].map((s) => (
      <M key={s} p={[s * 0.86, 0.52, 0.02]} s={[0.14, 0.26, 0.76]} c={c} ink={2} />
    ))}
  </group>
);

// ================================================================== INFOMERCIAL
const InfoSet: React.FC<{ frame: number; sparkle: number }> = ({ frame, sparkle }) => {
  const twinkles = useMemo(() => {
    const r = mulberry32(1546);
    const pts: { p: V3; ph: number; sp: number; s: number; rank: number }[] = [];
    const add = (b: V3, h: number, rad: number, n: number) => {
      for (let i = 0; i < n; i++) {
        const a = r() * Math.PI * 2;
        pts.push({
          p: [b[0] + Math.cos(a) * rad * (0.6 + r() * 0.9), b[1] + r() * h * 1.15, b[2] + Math.abs(Math.sin(a)) * rad * 0.8 + 0.03],
          ph: r() * Math.PI * 2,
          sp: 0.12 + r() * 0.16,
          s: 0.05 + r() * 0.07,
          rank: r(),
        });
      }
    };
    PYRAMID.forEach((b) => add(b, 0.24, 0.05, 2));
    add([HERO_PED[0], HERO_PED[1] + PED_H, HERO_PED[2]], 0.36, 0.09, 14);
    // a cloud above the pyramid
    for (let i = 0; i < 10; i++) pts.push({ p: [PYR_X + (r() - 0.5) * 0.6, COUNTER.h + 0.5 + r() * 0.35, COUNTER.z + (r() - 0.5) * 0.3], ph: r() * 6.28, sp: 0.1 + r() * 0.15, s: 0.06 + r() * 0.08, rank: 0.35 + r() * 0.65 });
    return pts;
  }, []);
  const wallT = rep(memphisWallTex(), 1 / 2.4, 1 / 2.4);
  const bulbsOn = Math.floor(frame / 3) % 3;
  return (
    <group>
      <EnableShadows />
      <color attach="background" args={["#ffd6e8"]} />
      <fog attach="fog" args={["#ffd6e8", 9, 22]} />
      <hemisphereLight args={["#fff2ff", "#b9a0d8", 0.55]} />
      <ambientLight color="#ffe8f4" intensity={0.08} />
      <Key p={[1.6, 3.2, 3.0]} target={[0, 1.0, -0.5]} color="#fff4e6" intensity={6.5} angle={0.6} penumbra={0.55} decay={1.0} distance={10} shadow />
      <Key p={[-2.2, 2.4, 2.2]} target={[-0.2, 1.0, -0.4]} color="#cfeeff" intensity={2.5} angle={0.65} penumbra={0.8} decay={1.0} distance={9} shadow={false} />
      <Key p={[0, 3.4, -1.2]} target={[0, 1.2, -0.4]} color="#ff9ccf" intensity={3} angle={0.7} penumbra={0.7} decay={1.0} distance={6} shadow={false} />

      {/* floor + wall */}
      <mesh geometry={planeUV(10, 8)} material={toon("#ffffff", rep(checkerTex("#fff6fb", "#cbb8ff", "bs_check"), 1 / 0.8, 1 / 0.8))} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1.5]} receiveShadow />
      <mesh geometry={planeUV(9, 4.2)} material={toon("#ffffff", wallT)} position={[0, 2.1, -1.9]} receiveShadow />
      <M p={[0, 0.06, -1.88]} s={[9, 0.12, 0.03]} c="#7b5cd6" ink={1.5} cast={false} />

      {/* Memphis shapes */}
      <mesh geometry={gableGeo(1.1, 1.5, 0.12)} material={toon("#2ec4b6")} position={[-1.3, 0, -1.45]} rotation={[0, 0.25, 0]} castShadow>
        <mesh geometry={gableGeo(1.1, 1.5, 0.12)} material={inkMat(2)} />
      </mesh>
      <M g="cyl" p={[-0.92, 0.55, -1.05]} s={[0.3, 1.1, 0.3]} c="#7b5cd6" ink={2} />
      <M g="sphere" p={[-0.92, 1.25, -1.05]} s={0.32} c="#ff5c8a" ink={2} />
      <M g="torus" p={[1.6, 1.15, -1.75]} s={[1.0, 1.0, 1.4]} c="#ffd23f" ink={2} />
      <M p={[1.38, 0.22, -1.25]} r={[0, 0.5, 0]} s={[0.44, 0.44, 0.44]} c="#1b1b2f" ink={2} />
      <M p={[1.38, 0.22, -1.25]} r={[0, 0.5, 0]} s={[0.452, 0.2, 0.452]} c="#ffffff" ink={false} cast={false} />
      {/* zigzag + squiggle on the wall */}
      {[0, 1, 2, 3, 4].map((i) => (
        <M key={i} p={[-0.85 + i * 0.16, 2.55 + (i % 2 ? 0.07 : -0.07), -1.86]} r={[0, 0, i % 2 ? -0.75 : 0.75]} s={[0.05, 0.24, 0.04]} c="#ff5c8a" ink={1.5} cast={false} />
      ))}
      <mesh
        geometry={tubeGeo(
          "squiggle",
          Array.from({ length: 9 }).map((_, i) => [-1.75 + i * 0.12, 1.9 + Math.sin(i * 1.4) * 0.09, -1.85] as V3),
          0.025,
          80,
          8,
        )}
        material={toon("#2ec4b6")}
      />
      <M g="disc" p={[-1.55, 2.95, -1.87]} s={0.5} c="#6fd6ff" ink={2} cast={false} />

      {/* counter */}
      <group position={[COUNTER.x, 0, COUNTER.z]}>
        <M p={[0, COUNTER.h / 2 - 0.02, 0]} s={[COUNTER.w, COUNTER.h - 0.04, COUNTER.d]} c="#ffffff" ink={2.2} />
        <mesh position={[0, COUNTER.h / 2 - 0.02, COUNTER.d / 2 + 0.002]} scale={[COUNTER.w, COUNTER.h - 0.04, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", memphisFrontTex())} attach="material" />
        </mesh>
        <M p={[0, COUNTER.h - 0.02, 0]} s={[COUNTER.w + 0.06, 0.04, COUNTER.d + 0.06]} c="#ffffff" ink={2} />
        <M p={[0, COUNTER.h - 0.02, COUNTER.d / 2 + 0.032]} s={[COUNTER.w + 0.07, 0.042, 0.01]} c="#ff5c8a" ink={false} cast={false} />
      </group>
      {/* tiered riser + bottle pyramid */}
      {[1, 2, 3, 4].map((row) => (
        <M
          key={row}
          p={[PYR_X, COUNTER.h + (row * 0.09) / 2, COUNTER.z + 0.24 - row * 0.11]}
          s={[0.52 - row * 0.02, row * 0.09, 0.11]}
          c={row % 2 ? "#f4f0ff" : "#e9e2ff"}
          ink={1.5}
        />
      ))}
      {PYRAMID.map((p, i) => (
        <group key={i} position={p}>
          <WaterBottle rotY={((i * 37) % 11) * 0.02 - 0.1} glint={0.5 + 0.5 * Math.max(0, Math.sin(frame * 0.2 + i))} />
        </group>
      ))}
      {/* hero bottle on a mirrored pedestal */}
      <group position={HERO_PED}>
        <M g="cyl" p={[0, PED_H / 2, 0]} s={[0.24, PED_H, 0.24]} c="#ff9cc4" ink={2} />
        <M g="cyl" p={[0, PED_H - 0.004, 0]} s={[0.25, 0.01, 0.25]} c="#e9ecf2" ink={1.2} cast={false} />
        <group position={[0, PED_H, 0]}>
          <WaterBottle s={HERO_S} rotY={-0.12} glint={1} />
        </group>
        <GlowSprite p={[0, PED_H + 0.2, 0.06]} size={0.5 + 0.3 * sparkle} color="#bfe8ff" opacity={0.18 + 0.25 * sparkle} />
      </group>
      {/* phone */}
      <group position={[0.8, COUNTER.h, -0.3]} rotation={[0, -0.45, 0]}>
        <RetroPhone />
      </group>
      {/* CALL NOW! sign with chaser bulbs */}
      <group position={CALLNOW}>
        <M p={[0, 0, -0.03]} s={[0.98, 0.44, 0.05]} c="#1b1b2f" ink={2} />
        <mesh position={[0, 0, 0.0]} scale={[0.86, 0.34, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={glow("#ffffff", 1.15, callNowTex())} attach="material" />
        </mesh>
        {Array.from({ length: 24 }).map((_, i) => {
          // around the border: 8 top, 8 bottom, 4 per side
          let x = 0;
          let y = 0;
          if (i < 8) {
            x = -0.42 + (i * 0.84) / 7;
            y = 0.2;
          } else if (i < 16) {
            x = 0.42 - ((i - 8) * 0.84) / 7;
            y = -0.2;
          } else if (i < 20) {
            x = -0.46;
            y = -0.12 + ((i - 16) * 0.24) / 3;
          } else {
            x = 0.46;
            y = 0.12 - ((i - 20) * 0.24) / 3;
          }
          const on = i % 3 === bulbsOn;
          return <M key={i} g="sphere" p={[x, y, 0.012]} s={0.026} mat={glow(on ? "#fff1b0" : "#ffcf6a", on ? 3.2 : 0.9)} ink={false} cast={false} />;
        })}
        <GlowSprite p={[0, 0, 0.1]} size={1.3} color="#ff5c8a" opacity={0.18} />
      </group>
      {/* sparkle twinkles */}
      {twinkles.map((t, i) => {
        const active = t.rank < 0.25 + 0.75 * sparkle;
        if (!active) return null;
        const env = Math.pow(Math.max(0, Math.sin(frame * t.sp + t.ph)), 8);
        const k = 0.35 + 0.65 * sparkle;
        return <Twinkle key={i} p={t.p} size={t.s * env * k * 1.4} color={i % 4 === 0 ? "#bfe8ff" : "#ffffff"} k={2.6} rot={(i % 3) * 0.3} />;
      })}
    </group>
  );
};
