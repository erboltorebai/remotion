// World B shared effects: volumetric light cones, haze, curtain fold geometry, camera-flash bursts.
// Everything is a pure function of the `frame` passed in.
import React, { useMemo } from "react";
import * as THREE from "three";
import { V3, customGeo, glow } from "./toon";
import { flareTex, hazeTex } from "./texB";
import { glowSpriteTex } from "./paint";

// ------------------------------------------------------------------ light cone
/** Additive, view-dependent cone shell (brighter where the shell faces the camera = looks volumetric). */
function makeConeMat(color: string, k: number, base: number) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uCol: { value: new THREE.Color(color).multiplyScalar(k) },
      uBase: { value: base },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        vW = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uCol; uniform float uBase; uniform float uTime;
      varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vW;
      void main() {
        float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.4);
        // uv.y: 1 at the source (top), 0 at the far end
        float along = mix(uBase, 1.0, pow(vUv.y, 1.6)) * smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.94, vUv.y);
        float n = 0.82 + 0.18 * sin(vW.y * 3.1 + uTime * 0.05 + sin(vW.x * 2.3)) * sin(vW.x * 1.7 - uTime * 0.03);
        gl_FragColor = vec4(uCol * edge * along * n, 1.0);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

const Y = new THREE.Vector3(0, 1, 0);
/**
 * A volumetric cone from `from` (narrow end, radius r0) to `to` (wide end, radius r1).
 * `k` = brightness (HDR-ish; 0.1-0.4 reads as a beam in haze). `base` = brightness at the far end (0..1).
 */
export const LightCone: React.FC<{
  from: V3;
  to: V3;
  r0: number;
  r1: number;
  color: string;
  k: number;
  base?: number;
  frame?: number;
}> = ({ from, to, r0, r1, color, k, base = 0.45, frame = 0 }) => {
  const mat = useMemo(() => makeConeMat(color, 1, base), [color, base]);
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const dir = a.clone().sub(b);
  const len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(Y, dir.normalize());
  const mid = a.clone().add(b).multiplyScalar(0.5);
  (mat.uniforms.uCol.value as THREE.Color).set(color).multiplyScalar(k);
  mat.uniforms.uTime.value = frame;
  mat.visible = k > 0.0001;
  return (
    <mesh position={mid} quaternion={q} renderOrder={8} frustumCulled={false}>
      <cylinderGeometry args={[r0, r1, len, 48, 1, true]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
};

// ------------------------------------------------------------------ haze
/** A few large drifting additive haze cards (camera-facing sprites). Pure function of frame. */
export const Haze: React.FC<{
  frame: number;
  center: V3;
  size: V3;
  n?: number;
  color?: string;
  opacity?: number;
  seed?: number;
  scale?: number;
}> = ({ frame, center, size, n = 8, color = "#9aa8ff", opacity = 0.12, seed = 7, scale = 3 }) => {
  const items = useMemo(() => {
    let s = seed >>> 0;
    const r = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    return Array.from({ length: n }).map(() => ({
      x: r() - 0.5,
      y: r() - 0.5,
      z: r() - 0.5,
      sc: 0.7 + r() * 0.8,
      sp: 0.0006 + r() * 0.0012,
      ph: r() * 6.28,
    }));
  }, [n, seed]);
  const mat = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: hazeTex(),
        color: new THREE.Color(color),
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
        fog: false,
      }),
    [color],
  );
  mat.opacity = opacity;
  mat.visible = opacity > 0.001;
  return (
    <group>
      {items.map((it, i) => {
        const dx = Math.sin(frame * it.sp * 6 + it.ph) * 0.12;
        const p: V3 = [center[0] + (it.x + dx) * size[0], center[1] + it.y * size[1], center[2] + it.z * size[2]];
        const s = scale * it.sc;
        return <sprite key={i} position={p} scale={[s, s, 1]} material={mat} renderOrder={9} />;
      })}
    </group>
  );
};

// ------------------------------------------------------------------ curtain folds
/**
 * Curtain panel geometry: width w, height h, `folds` sine folds of depth d (z), hanging from y=h down to y=0,
 * bottom edge flared by `flare` (extra fold depth at the bottom) and optionally gathered at the top (`gather` 0..1
 * pinches the panel width toward x=0 at the top, for tied-back legs).
 */
export function curtainGeo(w: number, h: number, folds: number, d: number, flare = 0, gather = 0, bunch = 0) {
  return customGeo(`b2_curtain_${w}_${h}_${folds}_${d}_${flare}_${gather}_${bunch}`, () => {
    const sx = Math.max(24, Math.round(folds * 10));
    const sy = 18;
    const g = new THREE.PlaneGeometry(w, h, sx, sy);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i) + h / 2; // 0..h
      const v = y / h; // 0 bottom .. 1 top
      const u = x / w + 0.5; // 0..1
      const depth = d * (1 + flare * (1 - v));
      const z = Math.sin(u * folds * Math.PI * 2) * depth * 0.5;
      // gather: pinch toward x=0 near a tie-back height (bunch = tie height 0..1); top stays full
      let nx = x;
      if (gather > 0) {
        const tie = bunch;
        const pinch = Math.exp(-Math.pow((v - tie) / 0.18, 2));
        nx = x * (1 - gather * pinch);
      }
      pos.setXYZ(i, nx, y, z);
    }
    g.computeVertexNormals();
    return g;
  });
}

/** Swag valance geometry (scalloped bottom edge), width w, height h, n scallops. */
export function swagGeo(w: number, h: number, n: number, d: number) {
  return customGeo(`b2_swag_${w}_${h}_${n}_${d}`, () => {
    const sx = n * 12;
    const g = new THREE.PlaneGeometry(w, h, sx, 8);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i) + h / 2;
      const v = y / h;
      const u = x / w + 0.5;
      const ph = (u * n) % 1;
      const drop = Math.sin(ph * Math.PI) * 0.35 * h; // scallop bottom hangs lower in the middle
      const ny = y * (1 - 0) - (1 - v) * drop;
      const z = Math.sin(ph * Math.PI) * d * (1 - v * 0.6) + Math.sin(u * n * 6 * Math.PI) * d * 0.15;
      pos.setXYZ(i, x, ny, z);
    }
    g.computeVertexNormals();
    return g;
  });
}

// ------------------------------------------------------------------ flashes
/** 0..1 decay envelope of a camera flash that fired at f0 (6-frame tail). */
export function flashEnv(frame: number, f0: number) {
  const d = frame - f0;
  if (d < 0 || d >= 7) return 0;
  return [1, 0.72, 0.42, 0.24, 0.12, 0.05, 0.02][d];
}

/** Sum of all flash envelopes (clamped 0..1) — handy for tint bumps. */
export function flashSum(frame: number, flashes: number[] | undefined) {
  if (!flashes) return 0;
  let s = 0;
  for (const f of flashes) s += flashEnv(frame, f);
  return Math.min(1, s);
}

const flareMatCache = new Map<number, THREE.SpriteMaterial>();
function flareMat(q: number) {
  let m = flareMatCache.get(q);
  if (!m) {
    m = new THREE.SpriteMaterial({
      map: flareTex(),
      color: new THREE.Color("#eef4ff").multiplyScalar(1 + q * 3),
      transparent: true,
      opacity: Math.min(1, 0.25 + q),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    });
    flareMatCache.set(q, m);
  }
  return m;
}
const haloMatCache = new Map<number, THREE.SpriteMaterial>();
function haloMat(q: number) {
  let m = haloMatCache.get(q);
  if (!m) {
    m = new THREE.SpriteMaterial({
      map: glowSpriteTex(),
      color: new THREE.Color("#bcd2ff").multiplyScalar(0.4 + q * 0.9),
      transparent: true,
      opacity: Math.min(1, q * 0.65),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    });
    haloMatCache.set(q, m);
  }
  return m;
}

/** HDR flash burst sprite stack at p, strength k 0..1 (no light; pair with a point light). */
export const FlashBurst: React.FC<{ p: V3; k: number; size?: number }> = ({ p, k, size = 1 }) => {
  if (k <= 0.001) return null;
  const q = Math.round(k * 10) / 10;
  return (
    <group position={p}>
      <sprite material={haloMat(q)} scale={[0.9 * size * (0.5 + k), 0.9 * size * (0.5 + k), 1]} renderOrder={12} />
      <sprite material={flareMat(q)} scale={[0.75 * size * (0.4 + k), 0.75 * size * (0.4 + k), 1]} renderOrder={13} />
      <mesh scale={0.045 * size}>
        <sphereGeometry args={[0.5, 10, 8]} />
        <primitive object={glow("#ffffff", 2 + 4 * q)} attach="material" />
      </mesh>
    </group>
  );
};
