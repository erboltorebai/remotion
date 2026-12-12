// World A lab props: Spoon (bend), Fork, cutlery tray, glass materials, bell jar, sealed fuse box + meter,
// oscilloscopes (animated shader trace), reel-to-reel deck, gauges, 70s video camera on a tripod,
// Polaroid camera, mystic sparkles. Everything is a pure function of the `frame` / value props.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { M, V3, toon, glow, customGeo, mulberry32, inkMat, clamp01, smooth } from "./toon";

/** Euler rotation that turns the +Y axis onto `dir` (for cylinders between two points). */
export const alignY = (dir: V3): V3 => {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  return [e.x, e.y, e.z];
};

/** Cylinder strut from a to b (radius r). */
export const Strut: React.FC<{ a: V3; b: V3; r: number; c: string; ink?: number }> = ({ a, b, r, c, ink = 1.5 }) => {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(d[0], d[1], d[2]);
  return <M g="cyl8" p={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} r={alignY(d)} s={[r * 2, len, r * 2]} c={c} ink={ink} />;
};
import { GlowSprite } from "./props";
import { canvasTex } from "./paint";
import { steelMatcapTex, tagTex, meterFaceTex, gaugeFaceTex, vuTex, twinkleTexA, smokeTexA } from "./paintLabA";

// ------------------------------------------------------------------ materials
const steelCache = new Map<string, THREE.MeshMatcapMaterial>();
/** Toon steel: banded studio matcap with a bright (slightly HDR) horizon band. `tint` multiplies it. */
export function steelMat(tint = "#ffffff", k = 1.05): THREE.MeshMatcapMaterial {
  const key = `${tint}|${k}`;
  let m = steelCache.get(key);
  if (!m) {
    m = new THREE.MeshMatcapMaterial({ matcap: steelMatcapTex(), color: new THREE.Color(tint).multiplyScalar(k) });
    m.toneMapped = false;
    steelCache.set(key, m);
  }
  return m;
}

const glassCache = new Map<string, THREE.ShaderMaterial>();
/**
 * Glass: faint body + fresnel rim + a bright vertical highlight band (curved surfaces) and diagonal
 * UV streaks (flat panes). k scales the highlights (k > 1 = HDR, blooms).
 */
export function glassMat(tint = "#cfefff", k = 1.2, base = 0.06, streaks = 1): THREE.ShaderMaterial {
  const key = `${tint}|${k}|${base}|${streaks}`;
  let m = glassCache.get(key);
  if (!m) {
    m = new THREE.ShaderMaterial({
      uniforms: {
        uTint: { value: new THREE.Color(tint) },
        uK: { value: k },
        uBase: { value: base },
        uStreak: { value: streaks },
      },
      vertexShader: `
        varying vec3 vN; varying vec3 vV; varying vec2 vUv;
        void main(){
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform vec3 uTint; uniform float uK; uniform float uBase; uniform float uStreak;
        varying vec3 vN; varying vec3 vV; varying vec2 vUv;
        void main(){
          vec3 n = normalize(vN);
          if (!gl_FrontFacing) n = -n;
          float f = 1.0 - abs(dot(n, normalize(vV)));
          float rim = pow(f, 2.4);
          float b1 = smoothstep(0.62, 0.7, n.x) * (1.0 - smoothstep(0.78, 0.86, n.x));
          float b2 = smoothstep(0.5, 0.55, -n.x) * (1.0 - smoothstep(0.6, 0.64, -n.x));
          float d = vUv.x + vUv.y * 0.8;
          float s1 = smoothstep(0.02, 0.0, abs(d - 0.55)) + 0.6 * smoothstep(0.012, 0.0, abs(d - 0.68));
          float hi = (b1 * 1.0 + b2 * 0.55 + s1 * 0.7 * uStreak);
          vec3 col = uTint * (0.35 + rim * 1.4) * uK + vec3(1.0) * hi * uK;
          float a = clamp(uBase + rim * 0.7 + hi * 0.75, 0.0, 0.95);
          gl_FragColor = vec4(col, a);
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    glassCache.set(key, m);
  }
  return m;
}

// ------------------------------------------------------------------ spoon
const SPOON_HANDLE = 0.13;
const SPOON_BOWL = 0.066;

/**
 * Teaspoon-ish spoon surface along +X. Origin = the NECK (bend pivot); handle toward -X, bowl toward +X,
 * bowl hollow facing +Y. `bend` 0..1 droops the bowl ~70 deg about Z at the neck (dir -1 bends it up).
 */
function buildSpoon(bend: number, dir: number): THREE.BufferGeometry {
  const NU_H = 34;
  const NU_B = 34;
  const NV = 18;
  const pos: number[] = [];
  const sections: { x: number; hw: number; th: number; dip: number; y: number }[] = [];
  for (let i = 0; i <= NU_H; i++) {
    const t = i / NU_H; // 0 tip .. 1 neck
    const x = -SPOON_HANDLE + t * SPOON_HANDLE;
    const round = Math.sqrt(Math.max(0, 1 - Math.pow(1 - Math.min(1, t / 0.07), 2)));
    const hw = (0.0118 - (0.0118 - 0.0034) * smooth((t - 0.25) / 0.75)) * round;
    sections.push({ x, hw, th: 0.0019, dip: -0.0012 * (1 - t), y: 0.007 * Math.pow(1 - t, 2) });
  }
  for (let i = 1; i <= NU_B; i++) {
    const s = i / NU_B;
    const x = s * SPOON_BOWL;
    const e = Math.sqrt(Math.max(0, 1 - Math.pow((s - 0.56) / 0.44, 2)));
    const hw = Math.max(s < 0.25 ? 0.0034 * (1 - s * 2) : 0, 0.0215 * e);
    sections.push({ x, hw, th: 0.0013, dip: 0.0068 * Math.pow(e, 1.4), y: -0.0012 * e });
  }
  for (const sc of sections) {
    for (let v = 0; v < NV; v++) {
      const a = (v / NV) * Math.PI * 2;
      const z = sc.hw * Math.cos(a);
      const q = sc.hw > 1e-6 ? z / sc.hw : 0;
      const y = sc.y - sc.dip * (1 - q * q) + sc.th * Math.sin(a);
      pos.push(sc.x, y, z);
    }
  }
  const idx: number[] = [];
  for (let i = 0; i < sections.length - 1; i++)
    for (let v = 0; v < NV; v++) {
      const a = i * NV + v;
      const b = i * NV + ((v + 1) % NV);
      const c = (i + 1) * NV + v;
      const d = (i + 1) * NV + ((v + 1) % NV);
      idx.push(a, c, b, b, c, d);
    }
  // bend deformer (bowl side only)
  const theta = bend * 1.22; // ~70 deg
  if (theta > 1e-4) {
    const x0 = 0.003;
    const bz = 0.022;
    const R = bz / theta;
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i];
      if (x <= x0) continue;
      const y = pos[i + 1] * dir;
      const s = x - x0;
      let nx: number;
      let ny: number;
      if (s <= bz) {
        const phi = s / R;
        nx = (R + y) * Math.sin(phi);
        ny = (R + y) * Math.cos(phi) - R;
      } else {
        nx = (R + y) * Math.sin(theta) + (s - bz) * Math.cos(theta);
        ny = (R + y) * Math.cos(theta) - R - (s - bz) * Math.sin(theta);
      }
      pos[i] = x0 + nx;
      pos[i + 1] = ny * dir;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * Shiny steel spoon. Origin = neck (bend pivot), handle toward -X, bowl toward +X, hollow up (+Y).
 * Real length 0.196 m * scale. bend 0..1 (1 = bowl drooped ~70 deg). `up` bends the bowl upward instead
 * (for a bent spoon lying on a table). `sparkle` 0..1 = HDR twinkle at the neck.
 */
export const Spoon: React.FC<{
  p?: V3;
  r?: V3;
  scale?: number;
  bend?: number;
  up?: boolean;
  tint?: string;
  sparkle?: number;
  sparkleSpin?: number;
  ink?: number;
}> = ({ p = [0, 0, 0], r = [0, 0, 0], scale = 1, bend = 0, up = false, tint = "#ffffff", sparkle = 0, sparkleSpin = 0, ink = 2 }) => {
  const q = Math.round(clamp01(bend) * 120) / 120;
  const dir = up ? -1 : 1;
  const g = customGeo(`spoonA_${q}_${dir}`, () => buildSpoon(q, dir));
  return (
    <group position={p} rotation={r} scale={scale}>
      <mesh geometry={g} material={steelMat(tint)} castShadow receiveShadow={false}>
        {ink ? <mesh geometry={g} material={inkMat(ink)} /> : null}
      </mesh>
      {sparkle > 0 ? <Twinkle p={[0.004, 0.008, 0.01]} size={0.022 * sparkle} spin={sparkleSpin} /> : null}
    </group>
  );
};

/** A fork lying along +X (origin at the neck, tines toward +X). Real length ~0.19 m * scale. */
export const Fork: React.FC<{ p?: V3; r?: V3; scale?: number }> = ({ p = [0, 0, 0], r = [0, 0, 0], scale = 1 }) => {
  const s = steelMat();
  return (
    <group position={p} rotation={r} scale={scale}>
      <M p={[-0.062, 0.002, 0]} s={[0.125, 0.0035, 0.016]} mat={s} ink={1.5} />
      <M g="cyl" p={[-0.125, 0.002, 0]} s={[0.022, 0.0035, 0.022]} mat={s} ink={1.5} />
      <M p={[0.012, 0.001, 0]} s={[0.026, 0.0035, 0.026]} mat={s} ink={1.5} />
      {[-0.0105, -0.0035, 0.0035, 0.0105].map((z) => (
        <M key={z} p={[0.047, 0.002, z]} s={[0.046, 0.003, 0.0042]} mat={s} ink={1} />
      ))}
    </group>
  );
};

/** Paper specimen tag lying flat, tied to the item with a string (n = number printed). */
export const SpecTag: React.FC<{ p: V3; rotY?: number; n: number; s?: number }> = ({ p, rotY = 0, n, s = 1 }) => (
  <group position={p} rotation={[0, rotY, 0]} scale={s}>
    <mesh position={[0.03, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.05, 0.03, 1]}>
      <planeGeometry args={[1, 1]} />
      <primitive object={toon("#ffffff", tagTex(n))} attach="material" />
    </mesh>
    <M p={[-0.004, 0.0015, 0]} s={[0.022, 0.0012, 0.0012]} c="#f4f0e4" ink={false} cast={false} />
  </group>
);

/** Enamel tray with spoons + forks, each tagged. Origin = tray base centre, long axis X. */
export const CutleryTray: React.FC<{ p: V3; rotY?: number; tint?: string }> = ({ p, rotY = 0, tint = "#ffffff" }) => {
  const items = [
    { kind: "s", z: -0.105, x: 0.0, n: 1 },
    { kind: "f", z: -0.06, x: 0.01, n: 2 },
    { kind: "s", z: -0.015, x: -0.005, n: 3 },
    { kind: "s", z: 0.03, x: 0.008, n: 4 },
    { kind: "f", z: 0.075, x: -0.004, n: 5 },
    { kind: "s", z: 0.118, x: 0.004, n: 6 },
  ];
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <M p={[0, 0.008, 0]} s={[0.44, 0.016, 0.31]} c="#f4f1e8" ink={2} />
      <M p={[0, 0.022, 0.155]} s={[0.44, 0.03, 0.012]} c="#e9e4d6" ink={1.5} />
      <M p={[0, 0.022, -0.155]} s={[0.44, 0.03, 0.012]} c="#e9e4d6" ink={1.5} />
      <M p={[0.22, 0.022, 0]} s={[0.012, 0.03, 0.31]} c="#e9e4d6" ink={1.5} />
      <M p={[-0.22, 0.022, 0]} s={[0.012, 0.03, 0.31]} c="#e9e4d6" ink={1.5} />
      <M p={[0, 0.038, 0.155]} s={[0.45, 0.004, 0.02]} c="#2f6fb0" ink={false} cast={false} />
      <M p={[0, 0.038, -0.155]} s={[0.45, 0.004, 0.02]} c="#2f6fb0" ink={false} cast={false} />
      {items.map((it, i) =>
        it.kind === "s" ? (
          <group key={i}>
            <Spoon p={[it.x + 0.035, 0.022, it.z]} scale={1.0} tint={tint} ink={1.5} />
            <SpecTag p={[it.x - 0.09, 0.019, it.z + 0.012]} rotY={0.5 - (i % 3) * 0.4} n={it.n} s={0.85} />
          </group>
        ) : (
          <group key={i}>
            <Fork p={[it.x + 0.035, 0.019, it.z]} />
            <SpecTag p={[it.x - 0.09, 0.019, it.z + 0.012]} rotY={-0.4 + (i % 2) * 0.6} n={it.n} s={0.85} />
          </group>
        ),
      )}
    </group>
  );
};

// ------------------------------------------------------------------ sparkles / twinkles
const twinkleMats = new Map<string, THREE.SpriteMaterial>();
export const Twinkle: React.FC<{ p: V3; size: number; color?: string; spin?: number; k?: number }> = ({
  p,
  size,
  color = "#ffffff",
  spin = 0,
  k = 2.2,
}) => {
  const key = `${color}|${k}|${spin.toFixed(2)}`;
  let m = twinkleMats.get(key);
  if (!m) {
    m = new THREE.SpriteMaterial({
      map: twinkleTexA(),
      color: new THREE.Color(color).multiplyScalar(k),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      rotation: spin,
      fog: false,
    });
    twinkleMats.set(key, m);
  }
  return <sprite material={m} position={p} scale={[size, size, 1]} renderOrder={5} />;
};

const sparkMatCache: { m: THREE.ShaderMaterial | null } = { m: null };
function sparkMat() {
  if (!sparkMatCache.m) {
    sparkMatCache.m = new THREE.ShaderMaterial({
      uniforms: { uMap: { value: twinkleTexA() }, uScale: { value: 960 } },
      vertexShader: `
        attribute float aSize; attribute vec3 aColor; varying vec3 vC; uniform float uScale;
        void main(){
          vC = aColor;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * projectionMatrix[1][1] * uScale / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform sampler2D uMap; varying vec3 vC;
        void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(vC * t.a, 1.0); }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
  }
  return sparkMatCache.m;
}

/**
 * Floating purple/cyan mystic sparkles in a sphere-ish cloud around p (deterministic drift + twinkle).
 * strength 0..1 fades/shrinks them (use it for the "fizzle").
 */
export const MysticSparkles: React.FC<{
  p: V3;
  frame: number;
  radius?: number;
  height?: number;
  count?: number;
  strength?: number;
  seed?: number;
}> = ({ p, frame, radius = 1.2, height = 1.6, count = 90, strength = 1, seed = 7 }) => {
  const base = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({ length: count }, () => ({
      a: r() * Math.PI * 2,
      rad: Math.sqrt(r()) * radius,
      y: r() * height,
      sp: 0.004 + r() * 0.01,
      ph: r() * 100,
      sz: 0.035 + r() * 0.06,
      cyan: r() > 0.5,
    }));
  }, [count, radius, height, seed]);
  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array(count), 1));
    g.setAttribute("aColor", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    return g;
  }, [count]);
  const gl = useThree((st) => st.gl);
  const mat = sparkMat();
  mat.uniforms.uScale.value = gl.getDrawingBufferSize(new THREE.Vector2()).y / 2;
  const P = geom.attributes.position as THREE.BufferAttribute;
  const S = geom.attributes.aSize as THREE.BufferAttribute;
  const C = geom.attributes.aColor as THREE.BufferAttribute;
  base.forEach((b, i) => {
    const a = b.a + frame * b.sp;
    const y = (b.y + frame * 0.006 * (0.5 + b.sp * 60)) % height;
    const tw = 0.55 + 0.45 * Math.sin(frame * 0.35 + b.ph);
    P.setXYZ(i, p[0] + Math.cos(a) * b.rad, p[1] + y, p[2] + Math.sin(a) * b.rad);
    S.setX(i, b.sz * tw * strength);
    const k = 2.4 * strength * (0.6 + 0.4 * tw);
    if (b.cyan) C.setXYZ(i, 0.35 * k, 0.95 * k, 1.0 * k);
    else C.setXYZ(i, 0.85 * k, 0.4 * k, 1.0 * k);
  });
  P.needsUpdate = true;
  S.needsUpdate = true;
  C.needsUpdate = true;
  return <points geometry={geom} material={mat} frustumCulled={false} renderOrder={6} />;
};

// ------------------------------------------------------------------ bell jar
const jarGeo = () =>
  customGeo("bellJarA", () => {
    const pts: THREE.Vector2[] = [];
    const R = 0.135;
    const H = 0.34;
    pts.push(new THREE.Vector2(R + 0.008, 0));
    pts.push(new THREE.Vector2(R + 0.008, 0.012));
    pts.push(new THREE.Vector2(R, 0.016));
    for (let i = 0; i <= 10; i++) pts.push(new THREE.Vector2(R * (1 - 0.04 * (i / 10)), 0.02 + (H - R - 0.02) * (i / 10)));
    for (let i = 1; i <= 14; i++) {
      const a = (i / 14) * (Math.PI / 2);
      pts.push(new THREE.Vector2(R * 0.96 * Math.cos(a), H - R + R * 0.96 * Math.sin(a)));
    }
    return new THREE.LatheGeometry(pts, 40);
  });

/** Glass bell jar (r 0.135, h 0.34 + knob). p = centre of its bottom rim. */
export const BellJar: React.FC<{ p: V3; tint?: string; k?: number }> = ({ p, tint = "#d4f2ff", k = 1.25 }) => (
  <group position={p}>
    <mesh geometry={jarGeo()} material={glassMat(tint, k, 0.05, 0)} renderOrder={4} />
    <mesh position={[0, 0.006, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={4}>
      <torusGeometry args={[0.14, 0.006, 6, 40]} />
      <primitive object={glow("#e8fbff", 1.1, null, { transparent: true, opacity: 0.75 })} attach="material" />
    </mesh>
    <M g="sphere" p={[0, 0.36, 0]} s={0.045} mat={glassMat(tint, k * 1.2, 0.25, 0)} ink={2} />
    <M g="cyl" p={[0, 0.335, 0]} s={[0.03, 0.02, 0.03]} mat={glassMat(tint, k, 0.2, 0)} ink={1.5} />
  </group>
);

// ------------------------------------------------------------------ fuse box + meter
/** Needle position 0..1 of the panel meter for a fuse popping at `pop` (undefined = never). */
export const meterNeedle = (frame: number, pop?: number) => {
  const idle = 0.12 + 0.025 * Math.sin(frame * 0.4) + 0.012 * Math.sin(frame * 1.3);
  if (pop === undefined || frame < pop) return idle;
  const t = frame - pop;
  if (t < 2) return idle + (1.06 - idle) * ((t + 1) / 2);
  return 1.0 + 0.06 * Math.exp(-(t - 2) / 7) * Math.cos((t - 2) * 1.4);
};

/**
 * Sealed glass box (0.32 x 0.24 x 0.26 on a wooden base) with a cartridge fuse inside, wired to an "AMPS"
 * panel meter on its right. p = base bottom centre on the table. `pop` = frame the fuse blows.
 */
export const FuseBox: React.FC<{ p: V3; rotY?: number; frame: number; pop?: number; glassK?: number }> = ({
  p,
  rotY = 0,
  frame,
  pop,
  glassK = 1.15,
}) => {
  const t = pop === undefined ? -1 : frame - pop;
  const blown = t >= 0;
  const flash = blown ? Math.exp(-t / 2.6) : 0;
  const BW = 0.32;
  const BH = 0.24;
  const BD = 0.26;
  const y0 = 0.045;
  const needle = meterNeedle(frame, pop);
  const na = (-0.3 + needle * 0.6) * Math.PI; // -54..+54 deg
  // smoke fills the box over ~25 frames, then slowly settles + one puff escapes from the top seam
  const smokeK = blown ? clamp01(t / 10) * (1 - 0.35 * clamp01((t - 40) / 60)) : 0;
  const puff = blown ? clamp01((t - 4) / 30) : 0;
  const sparks = useMemo(() => {
    const r = mulberry32(99);
    return Array.from({ length: 14 }, () => ({ d: [r() - 0.5, r() * 0.8, r() - 0.5] as V3, s: 0.6 + r() * 0.8 }));
  }, []);
  const smokeBlobs = useMemo(() => {
    const r = mulberry32(123);
    return Array.from({ length: 9 }, () => ({ o: [(r() - 0.5) * 0.22, r() * 0.14, (r() - 0.5) * 0.16] as V3, s: 0.12 + r() * 0.08, ph: r() * 6 }));
  }, []);
  const glassM = glassMat("#d8f4ff", glassK, 0.05, 1);
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {/* wooden plinth */}
      <M p={[0, 0.022, 0]} s={[BW + 0.05, 0.045, BD + 0.05]} c="#8a4e26" ink={2} />
      <M p={[0, 0.046, 0]} s={[BW + 0.01, 0.004, BD + 0.01]} c="#c8962c" ink={false} cast={false} />
      {/* ceramic fuse block + brass clips */}
      <M p={[0, y0 + 0.03, 0]} s={[0.2, 0.06, 0.09]} c="#f4f0e4" ink={2} />
      {[-0.07, 0.07].map((x) => (
        <group key={x}>
          <M p={[x, y0 + 0.08, 0]} s={[0.025, 0.05, 0.05]} c="#d9a63a" ink={1.5} />
          <M g="cyl" p={[x, y0 + 0.105, 0]} r={[0, 0, Math.PI / 2]} s={[0.034, 0.024, 0.034]} c="#cfd3da" ink={1.5} />
        </group>
      ))}
      {/* glass cartridge (blackened after the pop) + filament */}
      <mesh position={[0, y0 + 0.105, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.026, 0.12, 0.026]} renderOrder={3}>
        <cylinderGeometry args={[0.5, 0.5, 1, 20]} />
        <primitive object={blown ? toon("#3a3438") : glassMat("#fff4d8", 1.3, 0.18, 0)} attach="material" />
      </mesh>
      {!blown ? (
        <M p={[0, y0 + 0.105, 0]} s={[0.115, 0.0025, 0.0025]} mat={glow("#ffd9a0", 1.4)} ink={false} cast={false} />
      ) : (
        <>
          <M p={[-0.04, y0 + 0.103, 0]} r={[0, 0, -0.5]} s={[0.035, 0.0025, 0.0025]} c="#2a2226" ink={false} cast={false} />
          <M p={[0.04, y0 + 0.103, 0]} r={[0, 0, 0.6]} s={[0.035, 0.0025, 0.0025]} c="#2a2226" ink={false} cast={false} />
        </>
      )}
      {/* glass box: panes + brass frame */}
      <mesh position={[0, y0 + BH / 2, 0]} renderOrder={4} material={glassM}>
        <boxGeometry args={[BW, BH, BD]} />
      </mesh>
      {(
        [
          [0, BH, BD / 2, BW, 0.012, 0.012],
          [0, BH, -BD / 2, BW, 0.012, 0.012],
          [BW / 2, BH, 0, 0.012, 0.012, BD],
          [-BW / 2, BH, 0, 0.012, 0.012, BD],
          [BW / 2, BH / 2, BD / 2, 0.012, BH, 0.012],
          [-BW / 2, BH / 2, BD / 2, 0.012, BH, 0.012],
          [BW / 2, BH / 2, -BD / 2, 0.012, BH, 0.012],
          [-BW / 2, BH / 2, -BD / 2, 0.012, BH, 0.012],
        ] as [number, number, number, number, number, number][]
      ).map(([x, y, z, sx, sy, sz], i) => (
        <M key={i} p={[x, y0 + y, z]} s={[sx, sy, sz]} c="#d9a63a" ink={1.5} cast={false} />
      ))}
      {/* "SEALED" red tape over the lid + wax seal */}
      <M p={[0, y0 + BH + 0.008, 0]} s={[0.05, 0.004, BD + 0.03]} c="#d8231e" ink={1.5} cast={false} />
      <M p={[0, y0 + BH * 0.6, BD / 2 + 0.003]} s={[0.05, BH * 0.85, 0.004]} c="#d8231e" ink={1.5} cast={false} />
      <M g="cyl" p={[0, y0 + BH * 0.55, BD / 2 + 0.008]} r={[Math.PI / 2, 0, 0]} s={[0.05, 0.012, 0.05]} c="#a8141a" ink={2} />
      {/* wires to the meter */}
      <M g="cyl8" p={[BW / 2 + 0.06, 0.02, -0.02]} r={[0, 0, Math.PI / 2]} s={[0.012, 0.13, 0.012]} c="#d8231e" ink={1} cast={false} />
      <M g="cyl8" p={[BW / 2 + 0.06, 0.02, 0.02]} r={[0, 0, Math.PI / 2]} s={[0.012, 0.13, 0.012]} c="#1a1418" ink={1} cast={false} />
      {/* panel meter */}
      <group position={[BW / 2 + 0.2, 0, -0.01]} rotation={[0, -0.35, 0]}>
        <M p={[0, 0.11, 0]} s={[0.2, 0.22, 0.12]} c="#e6d8b8" ink={2} />
        <M p={[0, 0.11, 0.0]} r={[-0.25, 0, 0]} s={[0.2, 0.012, 0.13]} c="#6a5a48" ink={1} cast={false} visible={false} />
        <mesh position={[0, 0.13, 0.0605]} scale={[0.16, 0.12, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", meterFaceTex())} attach="material" />
        </mesh>
        <group position={[0, 0.082, 0.064]} rotation={[0, 0, -na]}>
          <M p={[0, 0.045, 0]} s={[0.004, 0.09, 0.002]} c="#d8231e" ink={false} cast={false} />
        </group>
        <M g="cyl" p={[0, 0.082, 0.064]} r={[Math.PI / 2, 0, 0]} s={[0.014, 0.004, 0.014]} c="#1a1418" ink={false} cast={false} />
        {/* overload lamp + knobs */}
        <M g="sphere" p={[-0.06, 0.035, 0.062]} s={0.022} mat={blown ? glow("#ff3a2a", 2.4) : toon("#7a2a22")} ink={1.5} />
        <M g="cyl" p={[0.05, 0.035, 0.065]} r={[Math.PI / 2, 0, 0]} s={[0.03, 0.02, 0.03]} c="#1a1418" ink={1.5} />
        {blown ? <GlowSprite p={[-0.06, 0.035, 0.08]} size={0.12} color="#ff3a2a" opacity={0.8} /> : null}
      </group>
      {/* POP: flash, sparks, light, smoke */}
      {blown && flash > 0.02 ? (
        <>
          <GlowSprite p={[0, y0 + 0.11, 0]} size={1.6 * flash + 0.2} color="#fff6e0" opacity={Math.min(1, flash * 1.4)} />
          <GlowSprite p={[0, y0 + 0.11, 0]} size={0.5} color="#bfe8ff" opacity={flash} />
          <pointLight position={[0, y0 + 0.14, 0.05]} color="#fff2d8" intensity={9 * flash * flash} distance={3} decay={1.8} />
        </>
      ) : null}
      {blown && t < 12
        ? sparks.map((s, i) => {
            const k = (t + 1) / 12;
            const d = 0.13 * s.s * Math.min(1, k * 2.2);
            return (
              <Twinkle
                key={i}
                p={[s.d[0] * d * 2, y0 + 0.11 + s.d[1] * d - 0.15 * k * k, s.d[2] * d * 2]}
                size={0.05 * (1 - k)}
                color="#ffe08a"
                spin={i}
              />
            );
          })
        : null}
      {smokeK > 0.01
        ? smokeBlobs.map((b, i) => (
            <Smoke
              key={i}
              p={[b.o[0], y0 + 0.07 + b.o[1] + 0.01 * Math.sin(frame * 0.05 + b.ph), b.o[2]]}
              size={b.s * (0.5 + 0.5 * smokeK)}
              opacity={0.55 * smokeK}
              color="#9a949e"
            />
          ))
        : null}
      {puff > 0 && puff < 1 ? (
        <>
          <Smoke p={[0.02, y0 + BH + 0.04 + puff * 0.35, 0.02]} size={0.12 + puff * 0.32} opacity={0.6 * (1 - puff)} color="#b8b2bc" />
          <Smoke p={[-0.04, y0 + BH + 0.02 + puff * 0.22, -0.02]} size={0.08 + puff * 0.22} opacity={0.5 * (1 - puff)} color="#a8a2ac" />
        </>
      ) : null}
    </group>
  );
};

const smokeMats = new Map<string, THREE.SpriteMaterial>();
export const Smoke: React.FC<{ p: V3; size: number; opacity: number; color?: string }> = ({ p, size, opacity, color = "#a8a2ac" }) => {
  const key = `${color}|${opacity.toFixed(2)}`;
  let m = smokeMats.get(key);
  if (!m) {
    m = new THREE.SpriteMaterial({ map: smokeTexA(), color: new THREE.Color(color), transparent: true, opacity, depthWrite: false });
    smokeMats.set(key, m);
  }
  return <sprite material={m} position={p} scale={[size, size, 1]} renderOrder={6} />;
};

// ------------------------------------------------------------------ oscilloscope
export type ScopeMode = 0 | 1 | 2;
const scopeMat = (mode: ScopeMode, color: string) =>
  new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uK: { value: 1.6 }, uMode: { value: mode }, uCol: { value: new THREE.Color(color) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform float uT; uniform float uK; uniform int uMode; uniform vec3 uCol; varying vec2 vUv;
      vec2 P(float s){
        if (uMode == 1) return vec2(0.5 + 0.38 * sin(s * 6.2832 * 2.0 + uT * 0.05), 0.5 + 0.36 * sin(s * 6.2832 * 3.0));
        float x = s;
        float y;
        if (uMode == 0) y = 0.5 + 0.3 * sin(x * 6.2832 * 2.0 - uT * 0.18) * (0.85 + 0.15 * sin(uT * 0.05));
        else y = 0.5 + 0.28 * (fract(x * 3.0 - uT * 0.03) < 0.5 ? 1.0 : -1.0) * (0.8 + 0.2 * sin(x * 40.0 + uT)) ;
        return vec2(x, y);
      }
      void main(){
        vec2 uv = vUv;
        float d = 1e3;
        vec2 a = P(0.0);
        for (int i = 1; i <= 64; i++) {
          vec2 b = P(float(i) / 64.0);
          vec2 pa = uv - a, ba = b - a;
          float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
          d = min(d, length(pa - ba * h));
          a = b;
        }
        float tr = exp(-d * d / 0.00012) + 0.35 * exp(-d * d / 0.0012);
        vec2 g = abs(fract(uv * vec2(8.0, 6.0)) - 0.5);
        float grid = (step(0.47, g.x) + step(0.47, g.y)) * 0.12;
        float ax = (step(abs(uv.x - 0.5), 0.004) + step(abs(uv.y - 0.5), 0.004)) * 0.18;
        float vig = smoothstep(0.75, 0.35, length(uv - 0.5));
        vec3 bg = vec3(0.02, 0.07, 0.04) + uCol * (grid + ax) * 0.5;
        vec3 col = bg * vig + uCol * tr * uK;
        gl_FragColor = vec4(col, 1.0);
      }`,
    toneMapped: false,
  });

/** Beige oscilloscope (0.42 x 0.3 x 0.4) with an animated green trace. p = bottom centre; faces +Z. */
export const Oscilloscope: React.FC<{ p: V3; rotY?: number; frame: number; mode?: ScopeMode; on?: number; color?: string; body?: string }> = ({
  p,
  rotY = 0,
  frame,
  mode = 0,
  on = 1,
  color = "#3dff7a",
  body = "#e6d8b8",
}) => {
  const mat = useMemo(() => scopeMat(mode, color), [mode, color]);
  mat.uniforms.uT.value = frame;
  mat.uniforms.uK.value = 1.9 * on;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <M p={[0, 0.15, -0.02]} s={[0.42, 0.3, 0.4]} c={body} ink={2} />
      <M p={[0, 0.15, 0.185]} s={[0.44, 0.32, 0.03]} c="#3a3438" ink={2} />
      <M p={[-0.07, 0.165, 0.2]} s={[0.22, 0.2, 0.012]} c="#1a1418" ink={1.5} />
      <mesh position={[-0.07, 0.165, 0.207]} scale={[0.19, 0.17, 1]} material={mat}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      {on > 0.2 ? <GlowSprite p={[-0.07, 0.165, 0.24]} size={0.34} color={color} opacity={0.22 * on} /> : null}
      {/* knobs */}
      {[0.07, 0.15].map((x) =>
        [0.23, 0.15, 0.07].map((y) => (
          <M key={`${x}_${y}`} g="cyl" p={[x, y, 0.205]} r={[Math.PI / 2, 0, 0]} s={[0.035, 0.02, 0.035]} c={y > 0.2 ? "#d8322a" : "#1a1418"} ink={1.5} />
        )),
      )}
      <M p={[0, 0.005, 0.12]} s={[0.4, 0.01, 0.06]} c="#2a2226" ink={false} cast={false} />
      {/* carry handle */}
      <M p={[0, 0.32, -0.02]} s={[0.26, 0.02, 0.03]} c="#4a4448" ink={1.5} />
    </group>
  );
};

// ------------------------------------------------------------------ reel-to-reel
export const reelTex = () =>
  canvasTex(
    "reelA",
    256,
    256,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      c.fillStyle = "#6a3e22";
      c.beginPath();
      c.arc(cx, cy, w * 0.36, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#d9dde4";
      c.beginPath();
      c.arc(cx, cy, w * 0.49, 0, Math.PI * 2);
      c.arc(cx, cy, w * 0.37, 0, Math.PI * 2, true);
      c.fill();
      // flange cut-outs over the tape pack
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        c.fillStyle = "rgba(210,215,225,0.95)";
        c.beginPath();
        c.moveTo(cx, cy);
        c.arc(cx, cy, w * 0.37, a + 0.35, a + 1.75);
        c.closePath();
        c.globalCompositeOperation = "source-over";
        c.fill();
      }
      c.fillStyle = "#6a3e22";
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 1.05;
        c.beginPath();
        c.arc(cx + Math.cos(a) * w * 0.22, cy + Math.sin(a) * w * 0.22, w * 0.085, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = "#9aa0aa";
      c.beginPath();
      c.arc(cx, cy, w * 0.08, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#1a1418";
      c.beginPath();
      c.arc(cx, cy, w * 0.03, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#3a3c48";
      c.lineWidth = 4;
      c.beginPath();
      c.arc(cx, cy, w * 0.485, 0, Math.PI * 2);
      c.stroke();
    },
    false,
  );

/** Upright reel-to-reel tape deck (0.5 x 0.62 x 0.22). Reels turn with frame. p = bottom centre; faces +Z. */
export const ReelToReel: React.FC<{ p: V3; rotY?: number; frame: number; running?: boolean }> = ({ p, rotY = 0, frame, running = true }) => {
  const a = running ? frame * 0.12 : 0;
  const reelMat = useMemo(() => new THREE.MeshToonMaterial({ map: reelTex(), transparent: true, alphaTest: 0.5 }), []);
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <M p={[0, 0.31, 0]} s={[0.5, 0.62, 0.22]} c="#cfc8b8" ink={2} />
      <M p={[0, 0.31, 0.112]} s={[0.46, 0.58, 0.006]} c="#3a3438" ink={false} cast={false} />
      {[-0.115, 0.115].map((x, i) => (
        <group key={x} position={[x, 0.44, 0.13]}>
          <mesh rotation={[0, 0, -a * (i ? 1.15 : 1)]} scale={[0.21, 0.21, 1]} material={reelMat}>
            <planeGeometry args={[1, 1]} />
          </mesh>
          <M g="cyl" p={[0, 0, -0.008]} r={[Math.PI / 2, 0, 0]} s={[0.03, 0.02, 0.03]} c="#9aa0aa" ink={1} cast={false} />
        </group>
      ))}
      {/* tape path + heads */}
      <M p={[0, 0.3, 0.125]} s={[0.3, 0.004, 0.004]} c="#6a3e22" ink={false} cast={false} />
      <M p={[0, 0.29, 0.125]} s={[0.1, 0.04, 0.02]} c="#9aa0aa" ink={1.5} />
      {/* VU meters + keys */}
      {[-0.1, 0.1].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.2, 0.117]} scale={[0.12, 0.075, 1]}>
            <planeGeometry args={[1, 1]} />
            <primitive object={glow("#ffffff", 1.15, vuTex())} attach="material" />
          </mesh>
          <group position={[x, 0.172, 0.12]} rotation={[0, 0, 0.3 * Math.sin(frame * 0.5 + x * 30) - 0.1]}>
            <M p={[0, 0.03, 0]} s={[0.003, 0.06, 0.002]} c="#1a1418" ink={false} cast={false} />
          </group>
        </group>
      ))}
      {[-0.15, -0.075, 0, 0.075, 0.15].map((x, i) => (
        <M key={x} p={[x, 0.08, 0.125]} s={[0.06, 0.04, 0.03]} c={i === 2 ? "#d8322a" : "#e9e4d6"} ink={1.5} />
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ gauges
/** Round dial gauge on a wall/panel (r = face radius). Faces +Z. Needle wobbles with frame. */
export const Gauge: React.FC<{ p: V3; rotY?: number; r?: number; frame: number; label: string; seed?: number; rim?: string; jolt?: number }> = ({
  p,
  rotY = 0,
  r = 0.09,
  frame,
  label,
  seed = 1,
  rim = "#c8962c",
  jolt = 0,
}) => {
  const v = 0.35 + 0.12 * Math.sin(frame * 0.07 + seed * 2) + 0.05 * Math.sin(frame * 0.31 + seed) + jolt;
  const a = Math.PI * 0.75 + Math.min(1, v) * Math.PI * 1.5;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <M g="cyl" p={[0, 0, 0.012]} r={[Math.PI / 2, 0, 0]} s={[r * 2.25, 0.024, r * 2.25]} c={rim} ink={2} />
      <mesh position={[0, 0, 0.0245]} scale={[r * 2, r * 2, 1]}>
        <circleGeometry args={[0.5, 32]} />
        <primitive object={toon("#ffffff", gaugeFaceTex(label))} attach="material" />
      </mesh>
      <group position={[0, 0, 0.028]} rotation={[0, 0, -(a - Math.PI / 2) - Math.PI]}>
        <M p={[0, r * 0.36, 0]} s={[r * 0.06, r * 0.75, 0.002]} c="#d8231e" ink={false} cast={false} />
      </group>
      <M g="cyl" p={[0, 0, 0.03]} r={[Math.PI / 2, 0, 0]} s={[r * 0.16, 0.006, r * 0.16]} c="#1a1418" ink={false} cast={false} />
    </group>
  );
};

// ------------------------------------------------------------------ 70s video camera
/**
 * Chunky 1979 studio video camera on a tripod. p = floor point under the tripod; aims at `aim`.
 * tally = red tally lamp on (HDR).
 */
export const VideoCam: React.FC<{ p: V3; aim: V3; tally?: boolean; body?: string }> = ({ p, aim, tally = false, body = "#6a7a8a" }) => {
  const headY = 1.38;
  const dx = aim[0] - p[0];
  const dz = aim[2] - p[2];
  const yaw = Math.atan2(dx, dz);
  const pitch = Math.atan2(aim[1] - headY, Math.hypot(dx, dz));
  return (
    <group position={p}>
      {/* tripod legs */}
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + 0.4;
        return <Strut key={i} a={[Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42]} b={[0, headY - 0.12, 0]} r={0.016} c="#2a2a30" />;
      })}
      <M g="cyl8" p={[0, headY - 0.3, 0]} s={[0.05, 0.6, 0.05]} c="#3a3a42" ink={1.5} />
      <M g="cyl" p={[0, headY - 0.05, 0]} s={[0.14, 0.08, 0.14]} c="#2a2a30" ink={2} />
      <group position={[0, headY + 0.12, 0]} rotation={[0, yaw, 0]}>
        <group rotation={[-pitch, 0, 0]}>
          {/* body */}
          <M p={[0, 0, -0.05]} s={[0.3, 0.3, 0.52]} c={body} ink={3} />
          <M p={[0, 0.0, -0.05]} s={[0.31, 0.06, 0.53]} c="#e6d8b8" ink={false} cast={false} />
          {/* lens */}
          <M g="cyl" p={[0, -0.01, 0.3]} r={[Math.PI / 2, 0, 0]} s={[0.17, 0.24, 0.17]} c="#1f1f24" ink={2.5} />
          <M g="cyl" p={[0, -0.01, 0.43]} r={[Math.PI / 2, 0, 0]} s={[0.21, 0.05, 0.21]} c="#2a2a30" ink={2} />
          <mesh position={[0, -0.01, 0.457]}>
            <circleGeometry args={[0.085, 24]} />
            <primitive object={glow("#4a6aa8", 0.9)} attach="material" />
          </mesh>
          <Twinkle p={[0.03, 0.02, 0.47]} size={0.05} color="#cfe8ff" k={1.4} />
          {/* viewfinder hood + handle */}
          <M p={[0, 0.22, -0.2]} s={[0.2, 0.15, 0.22]} c="#2a2a30" ink={2} />
          <M p={[0, 0.2, 0.08]} s={[0.05, 0.04, 0.26]} c="#2a2a30" ink={1.5} />
          {/* tally lamp */}
          <M g="sphere" p={[0.1, 0.17, 0.2]} s={0.05} mat={tally ? glow("#ff2a1a", 3) : toon("#6a1a14")} ink={1.5} />
          {tally ? <GlowSprite p={[0.1, 0.17, 0.24]} size={0.3} color="#ff3a2a" opacity={0.85} /> : null}
          {/* pan handles */}
          <M g="cyl8" p={[-0.12, -0.12, -0.45]} r={[0.9, 0, 0.3]} s={[0.025, 0.5, 0.025]} c="#2a2a30" ink={1.5} />
          <M g="cyl8" p={[0.12, -0.12, -0.45]} r={[0.9, 0, -0.3]} s={[0.025, 0.5, 0.025]} c="#2a2a30" ink={1.5} />
          {/* side label stripe */}
          <M p={[0.152, 0.07, 0]} s={[0.004, 0.05, 0.3]} c="#e07a1e" ink={false} cast={false} />
        </group>
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ Polaroid camera
/** Instant camera (folding-wedge style) on a tiny tabletop tripod. p = tripod foot centre; faces +Z rotated by rotY. */
export const PolaroidCam: React.FC<{ p: V3; rotY?: number; flash?: number }> = ({ p, rotY = 0, flash = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    {[0, 1, 2].map((i) => {
      const a = (i / 3) * Math.PI * 2;
      return <Strut key={i} a={[Math.cos(a) * 0.07, 0, Math.sin(a) * 0.07]} b={[0, 0.13, 0]} r={0.006} c="#2a2a30" ink={1} />;
    })}
    <M g="cyl8" p={[0, 0.13, 0]} s={[0.03, 0.03, 0.03]} c="#2a2a30" ink={1} />
    <group position={[0, 0.215, 0]}>
      {/* body: cream base + black wedge top */}
      <M p={[0, -0.03, 0]} s={[0.2, 0.08, 0.16]} c="#f2ead6" ink={2.5} />
      <M p={[0, 0.045, -0.015]} r={[-0.35, 0, 0]} s={[0.2, 0.08, 0.13]} c="#2a2a30" ink={2.5} />
      <M p={[0, 0.0, 0.081]} s={[0.2, 0.025, 0.004]} c="#e07a1e" ink={false} cast={false} />
      <M p={[0, -0.022, 0.081]} s={[0.2, 0.016, 0.004]} c="#f2b632" ink={false} cast={false} />
      {/* lens */}
      <M g="cyl" p={[0.045, 0.03, 0.06]} r={[Math.PI / 2 - 0.35, 0, 0]} s={[0.065, 0.03, 0.065]} c="#1a1418" ink={2} />
      <mesh position={[0.045, 0.034, 0.077]} rotation={[-0.35, 0, 0]}>
        <circleGeometry args={[0.022, 20]} />
        <primitive object={glow("#5a7ab8", 1.0)} attach="material" />
      </mesh>
      {/* viewfinder + flash bar + red button */}
      <M p={[-0.055, 0.07, 0.02]} s={[0.04, 0.03, 0.05]} c="#1a1418" ink={1.5} />
      <M p={[0, 0.11, -0.01]} s={[0.17, 0.03, 0.04]} mat={flash > 0 ? glow("#ffffff", 1 + 3 * flash) : toon("#e9eef2")} ink={1.5} />
      <M g="cyl" p={[-0.08, 0.02, 0.07]} r={[Math.PI / 2, 0, 0]} s={[0.022, 0.012, 0.022]} c="#d8231e" ink={1} />
      {/* photo slot */}
      <M p={[0, -0.072, 0.07]} s={[0.15, 0.006, 0.02]} c="#1a1418" ink={false} cast={false} />
      {flash > 0.05 ? <GlowSprite p={[0, 0.11, 0.05]} size={0.9 * flash} color="#f4f8ff" opacity={flash} /> : null}
    </group>
  </group>
);

