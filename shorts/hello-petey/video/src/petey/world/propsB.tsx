// World B props: the backstage hero kit (radio transmitter, handheld mic on a desk stand, prayer
// cards, gooseneck lamp, coffee mug, folding table + chair), road cases, sandbags, cable coils,
// volumetric beam material, twinkles; plus studio bits (water bottle, retro phone, plant).
// Every animated value is a pure function of the `frame` prop.
import React, { useMemo } from "react";
import * as THREE from "three";
import { M, V3, toon, glow, inkMat, boxUV, customGeo, mulberry32 } from "./toon";
import { GlowSprite } from "./props";
import { rep } from "./paint";
import {
  txPanelTex,
  vuFaceTex,
  ledDigitsTex,
  walnutTex,
  grilleTex,
  ribTex,
  prayerCardTex,
  cardEdgeTex,
  roadCaseTex,
  canvasClothTex,
  ropeTex,
  bottleLabelTex,
  starTex,
  keypadTex,
} from "./texB";

// ------------------------------------------------------------------ shared helpers
/** Rotation that turns local +Y into `dir`. */
export const quatYTo = (dir: V3): THREE.Quaternion =>
  new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize());

/** Tube along a Catmull-Rom spline (cached by key). */
export const tubeGeo = (key: string, pts: V3[], r: number, seg = 64, radial = 8) =>
  customGeo(`b_tube_${key}`, () => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal");
    return new THREE.TubeGeometry(curve, seg, r, radial, false);
  });

/** Additive volumetric beam (open cone): bright along the axis, fading toward the silhouette and the far end. */
const beamCache = new Map<string, THREE.ShaderMaterial>();
export function beamMat(color: string, k: number) {
  const key = `${color}|${k.toFixed(3)}`;
  let m = beamCache.get(key);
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
          float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.8);
          float along = pow(vUv.y, 1.2) * (0.3 + 0.7 * smoothstep(0.0, 0.3, vUv.y));
          gl_FragColor = vec4(uCol * edge * along, 1.0);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
      fog: false,
    });
    beamCache.set(key, m);
  }
  return m;
}

/** A beam cone from `from` (narrow end, radius r0) to `to` (wide end, radius r1). */
export const Beam: React.FC<{ from: V3; to: V3; r0: number; r1: number; color: string; k: number }> = ({ from, to, r0, r1, color, k }) => {
  const d: V3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const len = Math.hypot(...d);
  const q = quatYTo([-d[0], -d[1], -d[2]]); // cylinder top (+Y, uv.y=1) at `from`
  const mid: V3 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2];
  return (
    <mesh position={mid} quaternion={q} renderOrder={6}>
      <cylinderGeometry args={[r0, r1, len, 40, 1, true]} />
      <primitive object={beamMat(color, k)} attach="material" />
    </mesh>
  );
};

/** Dust motes drifting inside a beam (deterministic). */
export const Motes: React.FC<{ frame: number; from: V3; to: V3; r0: number; r1: number; n: number; seed: number; color: string; opacity: number }> = ({
  frame,
  from,
  to,
  r0,
  r1,
  n,
  seed,
  color,
  opacity,
}) => {
  const motes = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({ length: n }).map(() => ({ a: r() * Math.PI * 2, rad: Math.sqrt(r()), t: r(), sp: 0.0015 + r() * 0.0025, ph: r() * 6 }));
  }, [n, seed]);
  const d = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const ax = d.clone().normalize();
  const u = new THREE.Vector3(0, 1, 0).cross(ax);
  if (u.lengthSq() < 1e-6) u.set(1, 0, 0);
  u.normalize();
  const v = ax.clone().cross(u).normalize();
  return (
    <group>
      {motes.map((m, i) => {
        const t = 0.08 + ((m.t + frame * m.sp) % 1) * 0.86;
        const rr = (r0 + (r1 - r0) * t) * 0.8 * m.rad;
        const a = m.a + frame * 0.006 + Math.sin(frame * 0.03 + m.ph) * 0.3;
        const p = new THREE.Vector3(...from)
          .addScaledVector(d, t)
          .addScaledVector(u, Math.cos(a) * rr)
          .addScaledVector(v, Math.sin(a) * rr);
        const tw = 0.5 + 0.5 * Math.sin(frame * 0.13 + m.ph * 3);
        return <GlowSprite key={i} p={[p.x, p.y, p.z]} size={0.006 + 0.007 * tw} color={color} opacity={opacity} />;
      })}
    </group>
  );
};

/** Four-point twinkle sprites; `size` animates them (0 = hidden). */
const starMatCache = new Map<string, THREE.SpriteMaterial>();
export const Twinkle: React.FC<{ p: V3; size: number; color?: string; k?: number; rot?: number }> = ({ p, size, color = "#ffffff", k = 2.5, rot = 0 }) => {
  const key = `${color}|${k}|${rot.toFixed(2)}`;
  let m = starMatCache.get(key);
  if (!m) {
    m = new THREE.SpriteMaterial({
      map: starTex(),
      color: new THREE.Color(color).multiplyScalar(k),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
      rotation: rot,
    });
    starMatCache.set(key, m);
  }
  if (size <= 0.0005) return null;
  return <sprite material={m} position={p} scale={[size, size, 1]} renderOrder={8} />;
};

/** A material we mutate every render (colour * k): keeps glow brightness a pure function of frame without filling caches. */
export const useLiveGlow = (opts: { additive?: boolean; map?: THREE.Texture | null; side?: THREE.Side } = {}) =>
  useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        toneMapped: false,
        map: opts.map ?? null,
        transparent: !!opts.additive,
        blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
        depthWrite: !opts.additive,
        side: opts.side ?? THREE.FrontSide,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
export const setGlow = (m: THREE.MeshBasicMaterial, color: string, k: number) => {
  m.color.set(color).multiplyScalar(k);
};

// ------------------------------------------------------------------ transmitter
/** Box size (m). Origin = bottom centre; front panel faces +Z. */
export const TX = { W: 0.34, H: 0.15, D: 0.24 };
const PANEL_W = 0.32;
const PANEL_H = 0.141;
const PANEL_Y0 = (TX.H - PANEL_H) / 2;
/** Panel texture px -> local transmitter coords on the front face. */
const px = (u: number, v: number, dz = 0): V3 => [(u / 680 - 0.5) * PANEL_W, (1 - v / 300) * PANEL_H + PANEL_Y0, TX.D / 2 + 0.0015 + dz];
/** Local positions (from the transmitter origin) for anchors. */
export const TX_LOCAL = {
  panel: px(340, 150),
  onAir: px(590, 110, 0.012),
  jack: [TX.W / 2 + 0.012, 0.045, 0.07] as V3,
  antennaBase: [-0.12, TX.H + 0.01, -0.07] as V3,
};
export const TX_ANTENNA_DIR: V3 = [-0.3, 1, -0.22];
export const TX_ANTENNA_LEN = 0.62;

export const Transmitter: React.FC<{ frame: number; onAir: number; vu: number; dark: boolean }> = ({ frame, onAir, vu, dark }) => {
  const lampM = useLiveGlow();
  setGlow(lampM, onAir > 0.5 ? "#ff3020" : "#ff3020", 0.18 + 4.2 * onAir);
  const vuM = useLiveGlow({ map: vuFaceTex() });
  setGlow(vuM, "#ffd9a0", dark ? 0.95 : 1.05);
  const n = 0.5 + 0.22 * Math.sin(frame * 0.93) + 0.16 * Math.sin(frame * 2.31 + 1) + 0.12 * Math.sin(frame * 5.07 + 2);
  const needle = -0.78 + 1.56 * (0.08 + 0.78 * vu * n);
  const wood = toon("#ffffff", rep(walnutTex("txwood", "#6a4026"), 4, 4));
  const metal = "#1d1d21";
  const vuC = px(134, 173, 0.002);
  const vuW = 0.098;
  const vuH = 0.08;
  const antQ = quatYTo(TX_ANTENNA_DIR);
  const antD = new THREE.Vector3(...TX_ANTENNA_DIR).normalize();
  const seg = [0, 0.24, 0.44, TX_ANTENNA_LEN];
  const segR = [0.006, 0.0045, 0.0032];
  return (
    <group>
      {/* chassis */}
      <M p={[0, TX.H / 2, 0]} s={[TX.W - 0.03, TX.H, TX.D]} c={metal} ink={2} />
      {/* walnut cheeks */}
      {[-1, 1].map((s) => (
        <M key={s} g={boxUV(0.018, TX.H + 0.012, TX.D + 0.012)} p={[s * (TX.W / 2 - 0.009), TX.H / 2, 0]} mat={wood} ink={2} />
      ))}
      {/* top vent slots */}
      {Array.from({ length: 9 }).map((_, i) => (
        <M key={i} p={[-0.1 + i * 0.022, TX.H + 0.001, -0.03]} s={[0.008, 0.002, 0.12]} c="#050506" ink={false} cast={false} />
      ))}
      {/* front panel */}
      <mesh position={[0, PANEL_Y0 + PANEL_H / 2, TX.D / 2 + 0.001]} scale={[PANEL_W, PANEL_H, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", txPanelTex())} attach="material" />
      </mesh>
      {/* backlit VU meter + needle */}
      <mesh position={vuC} scale={[vuW, vuH, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={vuM} attach="material" />
      </mesh>
      <group position={[vuC[0], vuC[1] - vuH / 2 - 0.08 * vuH, vuC[2] + 0.003]} rotation={[0, 0, -needle]}>
        <M p={[0, 0.036, 0]} s={[0.0016, 0.064, 0.001]} c="#141010" ink={false} cast={false} />
      </group>
      <M p={[vuC[0], vuC[1] - vuH / 2 - 0.003, vuC[2] + 0.004]} s={[0.026, 0.012, 0.004]} c="#0c0c0e" ink={1} cast={false} />
      {/* glass lip */}
      <M p={[vuC[0], vuC[1], vuC[2] + 0.006]} s={[vuW + 0.008, vuH + 0.008, 0.002]} mat={glow("#ffffff", 0.06, null, { additive: true })} ink={false} cast={false} />
      {/* LED channel readout (generic digits; the real frequency is not shown) */}
      <mesh position={px(380, 65, 0.0015)} scale={[0.09, 0.0315, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={glow("#ffffff", dark ? 2.0 : 1.7, ledDigitsTex("88.88"))} attach="material" />
      </mesh>
      {/* knobs */}
      {[
        [320, 0.9],
        [430, -0.6],
      ].map(([u, a]) => {
        const k = px(u, 190);
        return (
          <group key={u} position={k} rotation={[Math.PI / 2, 0, 0]}>
            <M g="cyl" p={[0, 0.007, 0]} s={[0.034, 0.014, 0.034]} c="#18181a" ink={1.5} cast={false} />
            <M g="cyl" p={[0, 0.0152, 0]} s={[0.026, 0.003, 0.026]} c="#d9dde2" ink={false} cast={false} />
            <group rotation={[0, a, 0]}>
              <M p={[0, 0.0172, 0.008]} s={[0.002, 0.0015, 0.011]} c="#202020" ink={false} cast={false} />
            </group>
          </group>
        );
      })}
      {/* ON AIR lamp: chrome bezel + red dome lens */}
      <group position={px(590, 110)}>
        <M g="cyl" r={[Math.PI / 2, 0, 0]} p={[0, 0, 0.003]} s={[0.05, 0.006, 0.05]} c="#c7cbd0" ink={1.2} cast={false} />
        <mesh position={[0, 0, 0.006]} rotation={[Math.PI / 2, 0, 0]} scale={[0.04, 0.026, 0.04]}>
          <sphereGeometry args={[0.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <primitive object={lampM} attach="material" />
        </mesh>
        {/* highlight */}
        <M g="sphere" p={[-0.006, 0.007, 0.018]} s={[0.008, 0.005, 0.002]} mat={glow("#ffffff", 1.6)} ink={false} cast={false} />
        {onAir > 0.02 ? <GlowSprite p={[0, 0, 0.03]} size={0.09 + 0.08 * onAir} color="#ff2a18" opacity={0.75 * onAir} /> : null}
        {onAir > 0.02 ? <GlowSprite p={[0, 0, 0.03]} size={0.2} color="#ff2a18" opacity={0.12 * onAir} /> : null}
      </group>
      {onAir > 0.02 ? (
        <pointLight position={[TX_LOCAL.onAir[0], TX_LOCAL.onAir[1], TX_LOCAL.onAir[2] + 0.05]} color="#ff3a22" intensity={0.06 * onAir} distance={0.5} decay={1.6} />
      ) : null}
      {/* power toggle */}
      <group position={px(590, 245)}>
        <M g="cyl" r={[Math.PI / 2, 0, 0]} p={[0, 0, 0.002]} s={[0.012, 0.004, 0.012]} c="#c7cbd0" ink={1} cast={false} />
        <M g="cyl8" p={[0, 0.006, 0.01]} r={[0.6, 0, 0]} s={[0.004, 0.02, 0.004]} c="#e6e9ec" ink={1} cast={false} />
      </group>
      {/* rubber feet */}
      {[
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ].map(([sx, sz], i) => (
        <M key={i} g="cyl" p={[sx * (TX.W / 2 - 0.03), -0.004, sz * (TX.D / 2 - 0.03)]} s={[0.024, 0.01, 0.024]} c="#0b0b0b" ink={false} cast={false} />
      ))}
      {/* side mic jack + plug */}
      <M g="cyl" r={[0, 0, Math.PI / 2]} p={[TX.W / 2 + 0.006, 0.045, 0.07]} s={[0.022, 0.012, 0.022]} c="#7d838a" ink={1} cast={false} />
      <M g="cyl" r={[0, 0, Math.PI / 2]} p={[TX.W / 2 + 0.022, 0.045, 0.07]} s={[0.016, 0.03, 0.016]} c="#16161a" ink={1} cast={false} />
      {/* telescopic antenna */}
      <group position={TX_LOCAL.antennaBase}>
        <M p={[0, 0.005, 0]} s={[0.03, 0.012, 0.03]} c="#16161a" ink={1} cast={false} />
        <M g="sphere" p={[0, 0.014, 0]} s={0.016} c="#d4d8dd" ink={1} cast={false} />
        {segR.map((r, i) => {
          const a = seg[i];
          const b = seg[i + 1];
          const mid = antD.clone().multiplyScalar((a + b) / 2 + 0.014);
          return (
            <mesh key={i} position={[mid.x, mid.y, mid.z]} quaternion={antQ} castShadow>
              <cylinderGeometry args={[r, r, b - a, 10]} />
              <primitive object={toon(i % 2 ? "#b9bec6" : "#9aa0a8")} attach="material" />
              <mesh>
                <cylinderGeometry args={[r, r, b - a, 10]} />
                <primitive object={inkMat(1)} attach="material" />
              </mesh>
            </mesh>
          );
        })}
        {(() => {
          const tip = antD.clone().multiplyScalar(TX_ANTENNA_LEN + 0.014);
          return <M g="sphere" p={[tip.x, tip.y, tip.z]} s={0.012} c="#e9edf2" ink={1} cast={false} />;
        })()}
      </group>
      {/* power cord out the back */}
      <mesh geometry={tubeGeo("txpower", [[-0.1, 0.03, -TX.D / 2], [-0.12, 0.02, -TX.D / 2 - 0.08], [-0.16, 0.004, -TX.D / 2 - 0.16], [-0.3, 0.004, -TX.D / 2 - 0.2]], 0.004, 24, 6)} material={toon("#121214")} />
    </group>
  );
};

// ------------------------------------------------------------------ mic + desk stand
export const MIC_TILT = -0.95; // rotation about X: mic points up and back (-Z), toward the seated speaker
export const MIC_CLIP_H = 0.135;
export const MIC_GRILLE = 0.088; // grille centre along the mic axis from the clip
/** Grille centre relative to the stand base. */
export const micHeadLocal = (): V3 => [0, MIC_CLIP_H + Math.cos(MIC_TILT) * MIC_GRILLE, Math.sin(MIC_TILT) * MIC_GRILLE];
/** Cord exit (mic tail) relative to the stand base. */
export const micTailLocal = (): V3 => [0, MIC_CLIP_H - Math.cos(MIC_TILT) * 0.085, -Math.sin(MIC_TILT) * 0.085];

const handleGeo = () =>
  customGeo("b_michandle", () => {
    const pts = [
      new THREE.Vector2(0.0001, -0.09),
      new THREE.Vector2(0.012, -0.09),
      new THREE.Vector2(0.015, -0.06),
      new THREE.Vector2(0.019, 0.03),
      new THREE.Vector2(0.021, 0.05),
      new THREE.Vector2(0.0001, 0.05),
    ];
    return new THREE.LatheGeometry(pts, 20);
  });

/** Handheld 80s dynamic mic (black handle, silver ball grille). Axis +Y, origin = clip point. */
export const HandMic: React.FC = () => (
  <group>
    <mesh geometry={handleGeo()} material={toon("#1b1b1f")} castShadow>
      <mesh geometry={handleGeo()} material={inkMat(1.5)} />
    </mesh>
    {/* chrome band + switch */}
    <M g="cyl" p={[0, 0.056, 0]} s={[0.046, 0.014, 0.046]} c="#d6dade" ink={1.2} cast={false} />
    <M p={[0, 0.0, 0.019]} s={[0.008, 0.016, 0.006]} c="#9aa0a6" ink={1} cast={false} />
    {/* ball grille */}
    <mesh position={[0, MIC_GRILLE, 0]} scale={[0.066, 0.07, 0.066]} castShadow>
      <sphereGeometry args={[0.5, 28, 18]} />
      <primitive object={toon("#e4e7ea", rep(grilleTex(), 6, 3))} attach="material" />
      <mesh>
        <sphereGeometry args={[0.5, 28, 18]} />
        <primitive object={inkMat(1.6)} attach="material" />
      </mesh>
    </mesh>
    {/* specular glint on the grille */}
    <M g="sphere" p={[-0.014, MIC_GRILLE + 0.018, 0.022]} s={[0.012, 0.008, 0.004]} mat={glow("#fff6e6", 2.2)} ink={false} cast={false} />
  </group>
);

/** Little cast-iron desk stand with a clip. `withMic` = the mic sits in the clip. */
export const MicStand: React.FC<{ withMic: boolean }> = ({ withMic }) => (
  <group>
    <M g="cyl" p={[0, 0.009, 0]} s={[0.13, 0.018, 0.13]} c="#2c2c31" ink={1.8} />
    <M g="cyl" p={[0, 0.019, 0]} s={[0.11, 0.004, 0.11]} c="#80858c" ink={false} cast={false} />
    <M g="cyl8" p={[0, (MIC_CLIP_H - 0.02) / 2 + 0.02, 0]} s={[0.01, MIC_CLIP_H - 0.02, 0.01]} c="#d3d7dc" ink={1.2} />
    <group position={[0, MIC_CLIP_H, 0]} rotation={[MIC_TILT, 0, 0]}>
      {/* U-clip */}
      <M p={[0, -0.006, 0]} s={[0.05, 0.012, 0.012]} c="#141416" ink={1.2} cast={false} />
      {[-1, 1].map((s) => (
        <M key={s} p={[s * 0.024, 0.008, 0]} s={[0.006, 0.034, 0.03]} c="#141416" ink={1.2} cast={false} />
      ))}
      {withMic ? <HandMic /> : null}
    </group>
  </group>
);

// ------------------------------------------------------------------ prayer cards
export const CARD_W = 0.15;
export const CARD_D = 0.095;

const CardTop: React.FC<{ variant: number; p: V3; rotY: number; tilt?: number }> = ({ variant, p, rotY, tilt = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <group rotation={[tilt, 0, 0]}>
      <M p={[0, 0.0006, 0]} s={[CARD_W, 0.0012, CARD_D]} c="#f3efe2" ink={1} cast />
      <mesh position={[0, 0.00125, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[CARD_W, CARD_D, 1]} receiveShadow>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", prayerCardTex(variant))} attach="material" />
      </mesh>
    </group>
  </group>
);

/** A messy stack (height h) of prayer cards with a written card on top. Origin = bottom centre. */
export const CardStack: React.FC<{ h: number; seed: number; topVariant: number }> = ({ h, seed, topVariant }) => {
  const slabs = useMemo(() => {
    const r = mulberry32(seed);
    const n = Math.max(1, Math.round(h / 0.006));
    return Array.from({ length: n }).map((_, i) => ({ y: (i + 0.5) * (h / n), th: h / n, x: (r() - 0.5) * 0.008, z: (r() - 0.5) * 0.006, a: (r() - 0.5) * 0.07 }));
  }, [h, seed]);
  const edge = toon("#ffffff", rep(cardEdgeTex(), 1, 1));
  return (
    <group>
      {slabs.map((s, i) => (
        <M key={i} p={[s.x, s.y, s.z]} r={[0, s.a, 0]} s={[CARD_W, s.th, CARD_D]} mat={edge} ink={1.2} />
      ))}
      <CardTop variant={topVariant} p={[slabs[slabs.length - 1].x, h, slabs[slabs.length - 1].z]} rotY={slabs[slabs.length - 1].a} />
    </group>
  );
};

/** Loose cards fanned on the table (each a different handwriting). Origin = table top. */
export const CardFan: React.FC<{ items: { p: V3; rotY: number; v: number }[] }> = ({ items }) => (
  <group>
    {items.map((c, i) => (
      <CardTop key={i} variant={c.v} p={[c.p[0], c.p[1] + i * 0.0013, c.p[2]]} rotY={c.rotY} />
    ))}
  </group>
);

// ------------------------------------------------------------------ gooseneck lamp
const shadeGeo = () =>
  customGeo("b_gshade", () => {
    // bell shade, mouth (y=0) radius 0.07, top at y=0.11 (axis +Y = back of the shade)
    const pts = [
      new THREE.Vector2(0.072, 0),
      new THREE.Vector2(0.07, 0.008),
      new THREE.Vector2(0.06, 0.04),
      new THREE.Vector2(0.04, 0.08),
      new THREE.Vector2(0.022, 0.1),
      new THREE.Vector2(0.016, 0.115),
    ];
    return new THREE.LatheGeometry(pts, 32);
  });

/**
 * Brass gooseneck desk lamp. Origin = base centre on the table. `head` = centre of the shade mouth
 * (local), `aim` = where it points (local). The lamp's SpotLight is created by the caller (Backstage)
 * so it can choose shadows per variant; this draws the hardware, glowing bulb and sprite.
 */
export const GooseneckLamp: React.FC<{ head: V3; aim: V3; k: number }> = ({ head, aim, k }) => {
  const dir = new THREE.Vector3(aim[0] - head[0], aim[1] - head[1], aim[2] - head[2]).normalize();
  // shade axis: local +Y points AWAY from the light direction
  const q = quatYTo([-dir.x, -dir.y, -dir.z]);
  const back = new THREE.Vector3(...head).addScaledVector(dir, -0.125);
  const neckPts: V3[] = [
    [0, 0.03, 0],
    [0, 0.14, 0],
    [head[0] * 0.15, 0.27, head[2] * 0.15],
    [head[0] * 0.55, head[1] + 0.16, head[2] * 0.55],
    [back.x, back.y + 0.03, back.z],
    [back.x, back.y, back.z],
  ];
  const brass = "#c9973c";
  const key = neckPts.map((p) => p.map((v) => v.toFixed(3)).join(",")).join("|");
  return (
    <group>
      {/* weighted base */}
      <M g="cyl" p={[0, 0.012, 0]} s={[0.14, 0.024, 0.14]} c="#1a1a1d" ink={1.8} />
      <M g="cyl" p={[0, 0.026, 0]} s={[0.1, 0.006, 0.1]} c={brass} ink={1} cast={false} />
      <M p={[0.045, 0.03, 0.02]} s={[0.014, 0.008, 0.02]} c="#2a2a2a" ink={1} cast={false} />
      {/* flexible neck */}
      <mesh geometry={tubeGeo(`neck${key}`, neckPts, 0.0075, 64, 8)} material={toon(brass, rep(ribTex(), 70, 1))} castShadow>
        <mesh geometry={tubeGeo(`neck${key}`, neckPts, 0.0075, 64, 8)} material={inkMat(1.2)} />
      </mesh>
      {/* shade */}
      <group position={head} quaternion={q}>
        <mesh geometry={shadeGeo()} material={toon(brass, null, { side: THREE.FrontSide, key: "gshadeOut" })} castShadow>
          <mesh geometry={shadeGeo()} material={inkMat(2)} />
        </mesh>
        <mesh geometry={shadeGeo()} material={glow("#ffe2b0", 0.35 + 0.75 * k, null, { side: THREE.BackSide })} />
        <M g="cyl" p={[0, 0.118, 0]} s={[0.03, 0.02, 0.03]} c={brass} ink={1.2} cast={false} />
        {/* bulb */}
        <mesh position={[0, 0.032, 0]} scale={[0.05, 0.055, 0.05]}>
          <sphereGeometry args={[0.5, 16, 12]} />
          <primitive object={glow("#fff1d0", 0.6 + 3.2 * k)} attach="material" />
        </mesh>
        {k > 0.02 ? <GlowSprite p={[0, -0.01, 0]} size={0.32} color="#ffc070" opacity={0.42 * k} /> : null}
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ coffee mug
const mugGeo = () =>
  customGeo("b_mug", () => {
    const pts = [
      new THREE.Vector2(0.0001, 0),
      new THREE.Vector2(0.038, 0),
      new THREE.Vector2(0.042, 0.006),
      new THREE.Vector2(0.044, 0.09),
      new THREE.Vector2(0.046, 0.096),
      new THREE.Vector2(0.04, 0.096),
      new THREE.Vector2(0.038, 0.09),
      new THREE.Vector2(0.038, 0.02),
    ];
    return new THREE.LatheGeometry(pts, 28);
  });

/** Diner mug with coffee and deterministic steam. Origin = bottom centre. */
export const Mug: React.FC<{ frame: number; c?: string; stripe?: string; steam?: number; handleYaw?: number }> = ({
  frame,
  c = "#efe6d2",
  stripe = "#b5452f",
  steam = 1,
  handleYaw = 0,
}) => (
  <group rotation={[0, handleYaw, 0]}>
    <mesh geometry={mugGeo()} material={toon(c)} castShadow receiveShadow>
      <mesh geometry={mugGeo()} material={inkMat(1.5)} />
    </mesh>
    <M g="cyl" p={[0, 0.07, 0]} s={[0.0905, 0.012, 0.0905]} c={stripe} ink={false} cast={false} />
    <M g="cyl" p={[0, 0.078, 0]} s={[0.076, 0.002, 0.076]} c="#3a1f10" ink={false} cast={false} />
    <M g="sphere" p={[0.012, 0.0795, 0.01]} s={[0.018, 0.002, 0.01]} mat={glow("#ffe6c0", 1.1)} ink={false} cast={false} />
    <M g="torus" p={[0.05, 0.05, 0]} r={[0, 0, 0]} s={[0.05, 0.055, 0.12]} c={c} ink={1.2} />
    {/* lipstick kiss on the rim */}
    <M g="sphere" p={[-0.02, 0.093, 0.04]} s={[0.018, 0.006, 0.006]} c="#d0406a" ink={false} cast={false} />
    {steam > 0
      ? [0, 1, 2, 3].map((i) => {
          const t = (frame * 0.011 + i / 4) % 1;
          const s = Math.sin(t * Math.PI) * (0.05 + t * 0.07);
          return (
            <GlowSprite
              key={i}
              p={[Math.sin(t * 7 + i * 2) * 0.018, 0.1 + t * 0.2, Math.cos(t * 5 + i) * 0.01]}
              size={s * steam}
              color="#fff2dc"
              opacity={0.22}
            />
          );
        })
      : null}
  </group>
);

// ------------------------------------------------------------------ folding table + chair
/** Wooden card table with black trim and tubular legs. Origin = floor centre; top surface at h. */
export const FoldingTable: React.FC<{ w: number; d: number; h: number }> = ({ w, d, h }) => {
  const top = toon("#ffffff", rep(walnutTex("tabletop", "#64402a"), 1.8, 1.8));
  const leg = "#29292d";
  return (
    <group>
      <M g={boxUV(w, 0.022, d)} p={[0, h - 0.011, 0]} mat={top} ink={2.2} />
      {/* black vinyl edge banding */}
      <M p={[0, h - 0.03, d / 2 - 0.01]} s={[w + 0.01, 0.04, 0.025]} c="#151517" ink={1.6} />
      <M p={[0, h - 0.03, -d / 2 + 0.01]} s={[w + 0.01, 0.04, 0.025]} c="#151517" ink={1.6} />
      <M p={[w / 2 - 0.01, h - 0.03, 0]} s={[0.025, 0.04, d]} c="#151517" ink={1.6} />
      <M p={[-w / 2 + 0.01, h - 0.03, 0]} s={[0.025, 0.04, d]} c="#151517" ink={1.6} />
      {[
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ].map(([sx, sz], i) => (
        <group key={i}>
          <M g="cyl8" p={[sx * (w / 2 - 0.05), (h - 0.05) / 2, sz * (d / 2 - 0.05)]} s={[0.022, h - 0.05, 0.022]} c={leg} ink={1.5} />
          <M g="cyl" p={[sx * (w / 2 - 0.05), 0.006, sz * (d / 2 - 0.05)]} s={[0.03, 0.012, 0.03]} c="#0d0d0d" ink={false} cast={false} />
          {/* folding brace */}
          <M g="cyl8" p={[sx * (w / 2 - 0.12), h - 0.16, sz * (d / 2 - 0.05)]} r={[0, 0, sx * 0.9]} s={[0.01, 0.2, 0.01]} c={leg} ink={1} cast={false} />
        </group>
      ))}
    </group>
  );
};

/** Steel folding chair (taupe), seat height 0.46, faces +Z (backrest on -Z). */
export const FoldingChair: React.FC<{ c?: string; seat?: string }> = ({ c = "#8d8273", seat = "#5b3f33" }) => (
  <group>
    {/* front legs (slanted) */}
    {[-1, 1].map((s) => (
      <group key={s}>
        <M g="cyl8" p={[s * 0.2, 0.23, 0.12]} r={[-0.18, 0, 0]} s={[0.022, 0.48, 0.022]} c={c} ink={1.5} />
        <M g="cyl8" p={[s * 0.2, 0.46, -0.16]} r={[0.12, 0, 0]} s={[0.022, 0.94, 0.022]} c={c} ink={1.5} />
        <M g="cyl" p={[s * 0.2, 0.006, 0.165]} s={[0.03, 0.012, 0.03]} c="#111" ink={false} cast={false} />
        <M g="cyl" p={[s * 0.2, 0.006, -0.215]} s={[0.03, 0.012, 0.03]} c="#111" ink={false} cast={false} />
      </group>
    ))}
    {/* seat */}
    <M p={[0, 0.445, 0.0]} s={[0.44, 0.03, 0.4]} c={c} ink={1.8} />
    <M p={[0, 0.47, 0.0]} s={[0.42, 0.025, 0.38]} c={seat} ink={1.8} />
    {/* backrest panel */}
    <M p={[0, 0.8, -0.2]} r={[0.12, 0, 0]} s={[0.42, 0.16, 0.025]} c={c} ink={1.8} />
    {/* braces */}
    <M g="cyl8" p={[0, 0.12, 0.14]} r={[0, 0, Math.PI / 2]} s={[0.014, 0.4, 0.014]} c={c} ink={1} cast={false} />
    <M g="cyl8" p={[0, 0.12, -0.19]} r={[0, 0, Math.PI / 2]} s={[0.014, 0.4, 0.014]} c={c} ink={1} cast={false} />
  </group>
);

// ------------------------------------------------------------------ road case, sandbag, coils
/** Flight case: black ply with aluminium trim; stencil on the +Z face. Origin = floor centre. */
export const RoadCase: React.FC<{ w: number; h: number; d: number; variant: 0 | 1 | 2; wheels?: boolean }> = ({ w, h, d, variant, wheels = false }) => {
  const mats = useMemo(() => {
    const side = toon("#ffffff", roadCaseTex(variant === 2 ? 1 : 2));
    const plain = toon("#1c1b1e");
    return [side, side, plain, plain, toon("#ffffff", roadCaseTex(variant)), side];
  }, [variant]);
  const y0 = wheels ? 0.07 : 0;
  return (
    <group>
      <mesh position={[0, y0 + h / 2, 0]} scale={[w, h, d]} material={mats} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <mesh>
          <boxGeometry args={[1, 1, 1]} />
          <primitive object={inkMat(2)} attach="material" />
        </mesh>
      </mesh>
      {/* lid seam + latches */}
      <M p={[0, y0 + h * 0.78, d / 2 + 0.004]} s={[w + 0.004, 0.012, 0.008]} c="#a9adb2" ink={1} cast={false} />
      {[-0.3, 0.3].map((x) => (
        <M key={x} p={[x * w, y0 + h * 0.78, d / 2 + 0.01]} s={[0.05, 0.035, 0.012]} c="#c8ccd0" ink={1} cast={false} />
      ))}
      {/* recessed butterfly handles on the sides */}
      {[-1, 1].map((s) => (
        <M key={s} p={[s * (w / 2 + 0.004), y0 + h * 0.6, 0]} s={[0.01, 0.05, 0.12]} c="#c8ccd0" ink={1} cast={false} />
      ))}
      {wheels
        ? [
            [1, 1],
            [-1, 1],
            [1, -1],
            [-1, -1],
          ].map(([sx, sz], i) => (
            <group key={i} position={[sx * (w / 2 - 0.06), 0, sz * (d / 2 - 0.06)]}>
              <M p={[0, 0.06, 0]} s={[0.05, 0.02, 0.05]} c="#7b8085" ink={1} cast={false} />
              <M g="cyl" r={[0, 0, Math.PI / 2]} p={[0, 0.03, 0]} s={[0.06, 0.03, 0.06]} c="#141414" ink={1} cast={false} />
            </group>
          ))
        : null}
    </group>
  );
};

const sandbagGeo = () =>
  customGeo("b_sandbag", () => {
    const pts = [
      new THREE.Vector2(0.0001, 0),
      new THREE.Vector2(0.08, 0.01),
      new THREE.Vector2(0.115, 0.06),
      new THREE.Vector2(0.12, 0.13),
      new THREE.Vector2(0.1, 0.2),
      new THREE.Vector2(0.05, 0.25),
      new THREE.Vector2(0.02, 0.27),
      new THREE.Vector2(0.035, 0.31),
      new THREE.Vector2(0.0001, 0.32),
    ];
    return new THREE.LatheGeometry(pts, 16);
  });
/** Canvas sandbag; origin = bottom. */
export const Sandbag: React.FC<{ p: V3; r?: V3; s?: number }> = ({ p, r, s = 1 }) => (
  <group position={p} rotation={r} scale={[s * 1.12, s * 0.92, s * 0.78]}>
    <mesh geometry={sandbagGeo()} material={toon("#b39566", rep(canvasClothTex(), 2, 1))} castShadow receiveShadow>
      <mesh geometry={sandbagGeo()} material={inkMat(1.6)} />
    </mesh>
    <M g="torus" p={[0, 0.265, 0]} r={[Math.PI / 2, 0, 0]} s={[0.06, 0.06, 0.2]} c="#6a4a2a" ink={1} cast={false} />
  </group>
);

/** Vertical hemp rope from y0 to y1. */
export const Rope: React.FC<{ x: number; z: number; y0: number; y1: number; r?: number }> = ({ x, z, y0, y1, r = 0.011 }) => (
  <mesh position={[x, (y0 + y1) / 2, z]} castShadow>
    <cylinderGeometry args={[r, r, y1 - y0, 8]} />
    <primitive object={toon("#ffffff", rep(ropeTex(), 1, (y1 - y0) / 0.05))} attach="material" />
  </mesh>
);

/** Coiled cable on the floor. */
export const CableCoil: React.FC<{ p: V3; c?: string; R?: number; n?: number; seed?: number }> = ({ p, c = "#121214", R = 0.2, n = 6, seed = 1 }) => {
  const rings = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({ length: n }).map((_, i) => ({ dx: (r() - 0.5) * 0.04, dz: (r() - 0.5) * 0.04, rr: R * (0.9 + r() * 0.15), y: 0.012 + i * 0.011, tilt: (r() - 0.5) * 0.12 }));
  }, [R, n, seed]);
  return (
    <group position={p}>
      {rings.map((g, i) => (
        <M key={i} g="torus" p={[g.dx, g.y, g.dz]} r={[Math.PI / 2 + g.tilt, 0, 0]} s={[g.rr * 2, g.rr * 2, 0.16]} c={c} ink={1} />
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ studio bits
const bottleGeo = () =>
  customGeo("b_bottle", () => {
    const pts = [
      new THREE.Vector2(0.0001, 0),
      new THREE.Vector2(0.036, 0),
      new THREE.Vector2(0.042, 0.008),
      new THREE.Vector2(0.042, 0.03),
      new THREE.Vector2(0.039, 0.036),
      new THREE.Vector2(0.042, 0.042),
      new THREE.Vector2(0.042, 0.15),
      new THREE.Vector2(0.036, 0.175),
      new THREE.Vector2(0.02, 0.2),
      new THREE.Vector2(0.015, 0.212),
      new THREE.Vector2(0.015, 0.222),
      new THREE.Vector2(0.0001, 0.222),
    ];
    return new THREE.LatheGeometry(pts, 24);
  });
const labelGeo = () => customGeo("b_label", () => new THREE.CylinderGeometry(0.0432, 0.0432, 0.085, 32, 1, true, Math.PI, Math.PI * 2));

/** "MIRACLE SPRING WATER" bottle, 24.5 cm tall at s=1. Origin = bottom centre; label faces +Z. */
export const WaterBottle: React.FC<{ s?: number; rotY?: number; glint?: number }> = ({ s = 1, rotY = 0, glint = 1 }) => (
  <group scale={[s, s, s]} rotation={[0, rotY, 0]}>
    <mesh geometry={bottleGeo()} material={toon("#bfe8ff", null, { emissive: "#3a90c8", emissiveIntensity: 0.35, key: "bottle" })} castShadow receiveShadow>
      <mesh geometry={bottleGeo()} material={inkMat(1.4)} />
    </mesh>
    <mesh geometry={labelGeo()} position={[0, 0.095, 0]} material={toon("#ffffff", bottleLabelTex(), { side: THREE.FrontSide })} />
    {/* cap */}
    <M g="cyl" p={[0, 0.232, 0]} s={[0.036, 0.024, 0.036]} c="#2f6fe0" ink={1.2} cast={false} />
    {/* glossy highlight strips (HDR) */}
    <M p={[-0.024, 0.165, 0.032]} r={[0, -0.6, 0.0]} s={[0.006, 0.03, 0.002]} mat={glow("#ffffff", 1.4 + 1.2 * glint)} ink={false} cast={false} />
    <M p={[-0.03, 0.02, 0.028]} r={[0, -0.7, 0]} s={[0.005, 0.022, 0.002]} mat={glow("#ffffff", 1.2 + glint)} ink={false} cast={false} />
  </group>
);

/** Push-button desk phone with a curly cord. Origin = bottom centre, keypad facing +Z/up. */
export const RetroPhone: React.FC<{ c?: string }> = ({ c = "#ff6f9e" }) => {
  const coil = useMemo(() => {
    const pts: V3[] = [];
    for (let i = 0; i <= 120; i++) {
      const t = i / 120;
      const base = new THREE.Vector3(-0.11 - t * 0.06, 0.04 - Math.sin(t * Math.PI) * 0.02, 0.02 + t * 0.12);
      pts.push([base.x + Math.cos(t * 60) * 0.008, base.y + Math.sin(t * 60) * 0.008, base.z]);
    }
    return pts;
  }, []);
  return (
    <group>
      {/* wedge base */}
      <M p={[0, 0.03, 0]} s={[0.2, 0.06, 0.2]} c={c} ink={2} />
      <M p={[0, 0.07, -0.04]} r={[0.35, 0, 0]} s={[0.19, 0.04, 0.12]} c={c} ink={2} />
      <mesh position={[0, 0.062, 0.055]} rotation={[-Math.PI / 2 + 0.35, 0, 0]} scale={[0.09, 0.11, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", keypadTex())} attach="material" />
      </mesh>
      {/* handset */}
      <group position={[0, 0.115, -0.04]}>
        <M p={[0, 0, 0]} s={[0.22, 0.03, 0.05]} c={c} ink={2} />
        <M g="sphere" p={[-0.1, -0.012, 0]} s={[0.07, 0.045, 0.065]} c={c} ink={2} />
        <M g="sphere" p={[0.1, -0.012, 0]} s={[0.07, 0.045, 0.065]} c={c} ink={2} />
      </group>
      <mesh geometry={tubeGeo("phonecoil", coil, 0.0035, 240, 5)} material={toon("#ff8ab0")} />
    </group>
  );
};

/** Potted plant (big glossy leaves on stems). Origin = floor. */
export const Plant: React.FC<{ h?: number; seed?: number; pot?: string; leaf?: string }> = ({ h = 1.3, seed = 3, pot = "#d9c3a0", leaf = "#2f7a4a" }) => {
  const leaves = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({ length: 26 }).map(() => {
      const a = r() * Math.PI * 2;
      const y = 0.45 + r() * (h - 0.45);
      const rad = 0.08 + (1 - (y - 0.45) / h) * 0.32 * r() + 0.05;
      return { p: [Math.cos(a) * rad, y, Math.sin(a) * rad] as V3, a, tilt: 0.4 + r() * 0.6, s: 0.16 + r() * 0.1, shade: r() };
    });
  }, [h, seed]);
  return (
    <group>
      <M g="cyl" p={[0, 0.2, 0]} s={[0.34, 0.4, 0.34]} c={pot} ink={2} />
      <M g="cyl" p={[0, 0.41, 0]} s={[0.37, 0.04, 0.37]} c={pot} ink={1.5} />
      <M g="cyl" p={[0, 0.425, 0]} s={[0.3, 0.01, 0.3]} c="#3a2a1c" ink={false} cast={false} />
      <M g="cyl8" p={[0, 0.42 + (h - 0.42) / 2, 0]} s={[0.025, h - 0.42, 0.025]} c="#5a4028" ink={1} />
      {leaves.map((l, i) => (
        <M
          key={i}
          g="sphere"
          p={l.p}
          r={[0, -l.a, l.tilt]}
          s={[l.s, 0.02, l.s * 0.42]}
          c={l.shade < 0.5 ? leaf : "#3f9a5c"}
          ink={1.2}
        />
      ))}
    </group>
  );
};
