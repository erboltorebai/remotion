// Hero lemon props (World B): a waxy, dimpled whole Lemon with stem + leaf, and a juicy LemonHalf.
// Toon ramp + crisp HDR specular (bloom catches it) + soft waxy rim; ink hull like the rest of the world.
import React, { useMemo } from "react";
import * as THREE from "three";
import { M, V3, customGeo, inkMat } from "./toon";
import { lemonBumpTex, lemonFleshTex, lemonPeelTex, twinkleTex } from "./paintB";

// ------------------------------------------------------------------ glossy toon material
let softGrad: THREE.DataTexture | null = null;
/** 5-step ramp: softer than the world ramp so round fruit reads plump. */
export function softGradientMap(): THREE.DataTexture {
  if (!softGrad) {
    const v = [92, 128, 176, 222, 255];
    const data = new Uint8Array(v.length * 4);
    v.forEach((x, i) => data.set([x, x, x, 255], i * 4));
    softGrad = new THREE.DataTexture(data, v.length, 1, THREE.RGBAFormat);
    softGrad.minFilter = THREE.NearestFilter;
    softGrad.magFilter = THREE.NearestFilter;
    softGrad.generateMipmaps = false;
    softGrad.needsUpdate = true;
  }
  return softGrad;
}

const glossyCache = new Map<string, THREE.MeshToonMaterial>();
/**
 * Toon material with a crisp specular highlight (HDR, so the bloom pass sparkles on it) and a waxy fresnel rim.
 * shine: Blinn exponent; spec: crisp highlight strength; soft: broad sheen; rim: rim colour * strength.
 */
export function glossyToon(
  color: string,
  opts: {
    map?: THREE.Texture | null;
    bump?: THREE.Texture | null;
    bumpScale?: number;
    shine?: number;
    spec?: number;
    soft?: number;
    rim?: string;
    rimK?: number;
    /** Warm fake bounce on downward-facing surfaces (light reflected off a lit table). */
    bounce?: string;
    bounceK?: number;
    key?: string;
  } = {},
): THREE.MeshToonMaterial {
  const {
    map = null,
    bump = null,
    bumpScale = 1,
    shine = 60,
    spec = 1.4,
    soft = 0.25,
    rim = "#fff2b0",
    rimK = 0.25,
    bounce = "#ffb040",
    bounceK = 0,
    key = "",
  } = opts;
  const k = `${color}|${map?.uuid ?? "-"}|${bump?.uuid ?? "-"}|${bumpScale}|${shine}|${spec}|${soft}|${rim}|${rimK}|${bounce}|${bounceK}|${key}`;
  let m = glossyCache.get(k);
  if (!m) {
    m = new THREE.MeshToonMaterial({
      color: new THREE.Color(color),
      map,
      bumpMap: bump,
      bumpScale,
      gradientMap: softGradientMap(),
    });
    const uniforms = {
      uShine: { value: shine },
      uSpecK: { value: spec },
      uSpecSoft: { value: soft },
      uRim: { value: new THREE.Color(rim).multiplyScalar(rimK) },
      uBounce: { value: new THREE.Color(bounce).multiplyScalar(bounceK) },
    };
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      const pars = THREE.ShaderChunk.lights_toon_pars_fragment.replace(
        "reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );",
        `reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
        {
          vec3 hh = normalize( directLight.direction + geometryViewDir );
          float sp = pow( max( dot( geometryNormal, hh ), 0.0 ), uShine );
          float crisp = smoothstep( 0.38, 0.5, sp );
          reflectedLight.directSpecular += directLight.color * ( crisp * uSpecK + sp * uSpecSoft );
        }`,
      );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <lights_toon_pars_fragment>",
          `uniform float uShine;\nuniform float uSpecK;\nuniform float uSpecSoft;\nuniform vec3 uRim;\nuniform vec3 uBounce;\n${pars}`,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
          {
            float fr = 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 );
            totalEmissiveRadiance += uRim * pow( fr, 2.5 ) * diffuseColor.rgb;
            vec3 wn = inverseTransformDirection( normal, viewMatrix );
            totalEmissiveRadiance += uBounce * smoothstep( 0.25, -0.75, wn.y ) * diffuseColor.rgb;
          }`,
        )
        .replace(
          "vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;",
          "vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + totalEmissiveRadiance;",
        );
    };
    m.customProgramCacheKey = () => "b-glossy-toon";
    glossyCache.set(k, m);
  }
  return m;
}

// ------------------------------------------------------------------ geometry
const R = 0.0285; // body radius (m)
const L = 0.092; // tip-to-stem length (m)

/** Lemon radius profile along u in [-1 (stem end), 1 (tip)], in units of R. */
function lemonRadius(u: number): number {
  const a = Math.abs(u);
  const tip = u > 0;
  const bodyEnd = tip ? 0.84 : 0.88;
  const body = Math.sqrt(Math.max(0, 1 - Math.pow(a / bodyEnd, 2.3)));
  const nubR = tip ? 0.3 : 0.24;
  const nubStart = tip ? 0.7 : 0.74;
  const nub = a < nubStart ? nubR : nubR * Math.pow(Math.max(0, 1 - (a - nubStart) / (1 - nubStart)), 0.55);
  // smooth max so the nipple flows out of the body
  const kk = 5;
  return Math.pow(Math.pow(body, kk) + Math.pow(nub, kk), 1 / kk);
}

const lemonGeo = () =>
  customGeo("b_lemon", () => {
    const pts: THREE.Vector2[] = [];
    const n = 64;
    for (let i = 0; i <= n; i++) {
      // denser sampling toward the poles
      const s = i / n;
      const u = -Math.cos(Math.PI * s);
      pts.push(new THREE.Vector2(Math.max(0.00001, lemonRadius(u) * R), (u * L) / 2));
    }
    const g = new THREE.LatheGeometry(pts, 72);
    // gentle lumpiness so it is not a perfect solid of revolution
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const a = Math.atan2(z, x);
      const k = 1 + 0.035 * Math.sin(a * 3 + y * 40) + 0.02 * Math.sin(a * 5 - y * 70);
      pos.setXYZ(i, x * k, y, z * k * 0.97);
    }
    g.computeVertexNormals();
    return g;
  });

/** Tip half of the lemon (cut at u=0, cut face at y=0 facing -Y), for LemonHalf. */
const halfGeo = () =>
  customGeo("b_lemonhalf", () => {
    const pts: THREE.Vector2[] = [];
    const n = 40;
    for (let i = 0; i <= n; i++) {
      const u = Math.sin((Math.PI / 2) * (i / n));
      pts.push(new THREE.Vector2(Math.max(0.00001, lemonRadius(u) * R), (u * L) / 2));
    }
    const g = new THREE.LatheGeometry(pts, 72);
    g.computeVertexNormals();
    return g;
  });

const leafGeo = () =>
  customGeo("b_lemonleaf", () => {
    const s = new THREE.Shape();
    const len = 0.056;
    const wd = 0.014;
    s.moveTo(0, 0);
    s.bezierCurveTo(wd * 0.9, len * 0.15, wd * 1.1, len * 0.65, 0, len);
    s.bezierCurveTo(-wd * 1.1, len * 0.65, -wd * 0.9, len * 0.15, 0, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.0012, bevelEnabled: false, curveSegments: 16 });
    // fold along the midrib + arc backwards
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      pos.setZ(i, pos.getZ(i) + Math.abs(x) * 0.55 - Math.pow(y / len, 2) * 0.02);
    }
    g.computeVertexNormals();
    return g;
  });

// ------------------------------------------------------------------ materials
const peelMat = () =>
  glossyToon("#ffffff", {
    map: lemonPeelTex(),
    bump: lemonBumpTex(),
    bumpScale: 1.6,
    shine: 70,
    spec: 1.6,
    soft: 0.3,
    rim: "#fff4a0",
    rimK: 0.45,
    bounceK: 0.42,
    key: "peel",
  });
const leafMat = () =>
  glossyToon("#3f8f3a", { shine: 40, spec: 0.9, soft: 0.2, rim: "#b8f080", rimK: 0.3, key: "leaf" });
const fleshMat = () =>
  glossyToon("#ffffff", { map: lemonFleshTex(), shine: 90, spec: 1.8, soft: 0.25, rim: "#fff8c0", rimK: 0.2, key: "flesh" });

const twinkleMat = (() => {
  let m: THREE.SpriteMaterial | null = null;
  return () => {
    if (!m) {
      m = new THREE.SpriteMaterial({
        map: twinkleTex(),
        color: new THREE.Color("#fff6d0").multiplyScalar(2.2),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: false,
        toneMapped: false,
        fog: false,
      });
    }
    return m;
  };
})();

// ------------------------------------------------------------------ components
export type LemonProps = {
  /** Contact point on the surface it rests on (e.g. POLICE.tableTop). */
  p: V3;
  /** Yaw of the long axis (0 = tip toward +X). */
  rotY?: number;
  /** Uniform scale (1 = real size, 9.2 cm long). */
  scale?: number;
  leaf?: boolean;
  /** 0..1 strength of a 4-point twinkle on the top highlight (e.g. the final "ting"). */
  glint?: number;
  /** Rotates the twinkle star (pass frame * 0.02 for a slow spin). */
  glintSpin?: number;
};

/** Hero lemon lying on its side. Bottom of the fruit sits at p. */
export const Lemon: React.FC<LemonProps> = ({ p, rotY = 0, scale = 1, leaf = true, glint = 0, glintSpin = 0 }) => {
  const g = lemonGeo();
  const tw = twinkleMat();
  const lean = 0.06; // stem end resting slightly lower
  return (
    <group position={p} rotation={[0, rotY, 0]} scale={scale}>
      <group position={[0, R * 0.97, 0]} rotation={[0, 0, -Math.PI / 2 + lean]}>
        <mesh geometry={g} material={peelMat()} castShadow receiveShadow>
          <mesh geometry={g} material={inkMat(3.2)} />
        </mesh>
        {/* stem end: tiny calyx star + nub of stalk (at -Y, i.e. -X once laid down) */}
        <group position={[0, -L / 2 + 0.0015, 0]}>
          {Array.from({ length: 5 }).map((_, i) => {
            const a = (i / 5) * Math.PI * 2;
            return (
              <M
                key={i}
                g="sphere"
                p={[Math.cos(a) * 0.0035, -0.0004, Math.sin(a) * 0.0035]}
                r={[0, -a, 0]}
                s={[0.0055, 0.0018, 0.0028]}
                c="#6f8a2a"
                ink={false}
                cast={false}
              />
            );
          })}
          <M g="cyl8" p={[0, -0.003, 0]} s={[0.0028, 0.007, 0.0028]} c="#7a5a2a" ink={1.2} cast={false} />
        </group>
      </group>
      {leaf ? (
        // leaf from the stem end, lying back along the table
        <group position={[-L / 2 + 0.002, R * 1.12, -0.004]} rotation={[0, 1.35, 0]}>
          <group rotation={[-Math.PI / 2 - 0.1, 0, 0]}>
            <mesh geometry={leafGeo()} material={leafMat()} castShadow receiveShadow>
              <mesh geometry={leafGeo()} material={inkMat(2.2)} />
            </mesh>
            <M p={[0, 0.026, 0.0012]} s={[0.0011, 0.05, 0.0011]} c="#a7d36a" ink={false} cast={false} />
          </group>
        </group>
      ) : null}
      {glint > 0.001 ? (
        <sprite
          material={tw}
          position={[-0.006, R * 1.92, 0.012]}
          scale={[0.034 * glint, 0.034 * glint, 1]}
          material-rotation={glintSpin}
          renderOrder={20}
        />
      ) : null}
    </group>
  );
};

/** Lemon half, juicy cut face up (rotate with `r` to stand it on its side). p = contact point. */
export const LemonHalf: React.FC<{ p: V3; r?: V3; scale?: number }> = ({ p, r = [0, 0, 0], scale = 1 }) => {
  const g = halfGeo();
  const disc = useMemo(() => new THREE.CircleGeometry(1, 48), []);
  return (
    <group position={p} rotation={r} scale={scale}>
      {/* dome down, cut face up at height L/2 */}
      <group position={[0, L / 2, 0]} rotation={[Math.PI, 0, 0]}>
        <mesh geometry={g} material={peelMat()} castShadow receiveShadow>
          <mesh geometry={g} material={inkMat(2)} />
        </mesh>
      </group>
      <mesh geometry={disc} material={fleshMat()} position={[0, L / 2 + 0.0005, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={R * 1.0} />
    </group>
  );
};

/** Lemon anchor helper: world point of the top highlight of a Lemon placed at p (for camera aims). */
export const lemonCenter = (p: V3, scale = 1): V3 => [p[0], p[1] + R * scale, p[2]];
