// Shared toon toolkit for the world sets: seeded PRNG, toon materials, inverted-hull
// ink outlines (constant pixel width), cached geometries and tiny mesh helpers.
import React, {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
} from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

export type V3 = [number, number, number];

// ---------------------------------------------------------------- PRNG
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- toon ramp
let gradTex: THREE.DataTexture | null = null;
export function gradientMap(): THREE.DataTexture {
  if (!gradTex) {
    // 4 texels over dotNL*0.5+0.5: back / terminator / mid / lit -> 3 visible tones
    const v = [128, 128, 196, 255];
    const data = new Uint8Array(v.length * 4);
    v.forEach((x, i) => {
      data[i * 4] = x;
      data[i * 4 + 1] = x;
      data[i * 4 + 2] = x;
      data[i * 4 + 3] = 255;
    });
    gradTex = new THREE.DataTexture(data, v.length, 1, THREE.RGBAFormat);
    gradTex.minFilter = THREE.NearestFilter;
    gradTex.magFilter = THREE.NearestFilter;
    gradTex.generateMipmaps = false;
    gradTex.needsUpdate = true;
  }
  return gradTex;
}

const toonCache = new Map<string, THREE.MeshToonMaterial>();
/** Cached toon material. `map` textures are multiplied by the colour. */
export function toon(
  color: string,
  map: THREE.Texture | null = null,
  extra: {
    emissive?: string;
    emissiveIntensity?: number;
    side?: THREE.Side;
    key?: string;
  } = {},
): THREE.MeshToonMaterial {
  const key = `${color}|${map ? map.uuid : "-"}|${extra.emissive ?? ""}|${extra.emissiveIntensity ?? ""}|${extra.side ?? 0}|${extra.key ?? ""}`;
  let m = toonCache.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial({
      color: new THREE.Color(color),
      gradientMap: gradientMap(),
      map: map ?? null,
      side: extra.side ?? THREE.FrontSide,
    });
    if (extra.emissive) {
      m.emissive = new THREE.Color(extra.emissive);
      m.emissiveIntensity = extra.emissiveIntensity ?? 1;
    }
    toonCache.set(key, m);
  }
  return m;
}

const glowCache = new Map<string, THREE.MeshBasicMaterial>();
/** Unlit, non tone-mapped emissive material (windows, bulbs, screens). k > 1 = HDR for bloom. */
export function glow(
  color: string,
  k = 1,
  map: THREE.Texture | null = null,
  opts: {
    transparent?: boolean;
    additive?: boolean;
    opacity?: number;
    fog?: boolean;
    side?: THREE.Side;
  } = {},
): THREE.MeshBasicMaterial {
  const key = `${color}|${k}|${map ? map.uuid : "-"}|${opts.transparent ? 1 : 0}|${opts.additive ? 1 : 0}|${opts.opacity ?? 1}|${opts.fog ?? true}|${opts.side ?? 0}`;
  let m = glowCache.get(key);
  if (!m) {
    const c = new THREE.Color(color).multiplyScalar(k);
    m = new THREE.MeshBasicMaterial({
      color: c,
      map: map ?? null,
      toneMapped: false,
      transparent:
        !!opts.transparent || !!opts.additive || (opts.opacity ?? 1) < 1,
      opacity: opts.opacity ?? 1,
      blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: !(opts.additive || opts.transparent),
      fog: opts.fog ?? true,
      side: opts.side ?? THREE.FrontSide,
    });
    glowCache.set(key, m);
  }
  return m;
}

// ---------------------------------------------------------------- ink (inverted hull)
export const INK_COLOR = "#0d0a10";
const inkCache = new Map<number, THREE.MeshBasicMaterial>();
/** Back-face hull pushed out in screen space by `px` pixels (at a 1080x1920 frame). */
export function inkMat(px = 3): THREE.MeshBasicMaterial {
  let m = inkCache.get(px);
  if (!m) {
    m = new THREE.MeshBasicMaterial({
      color: INK_COLOR,
      side: THREE.BackSide,
      fog: true,
    });
    const uniforms = { uInkPx: { value: px } };
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uInkPx = uniforms.uInkPx;
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nattribute vec3 smoothNormal;\nuniform float uInkPx;",
        )
        .replace(
          "#include <project_vertex>",
          `#include <project_vertex>
          {
            vec3 sn = smoothNormal;
            #ifdef USE_INSTANCING
              sn = mat3(instanceMatrix) * sn;
            #endif
            vec3 vd = mat3(modelViewMatrix) * sn;
            vec4 cd = projectionMatrix * vec4(vd, 0.0);
            vec2 res = vec2(1080.0, 1920.0);
            vec2 sdir = (cd.xy * gl_Position.w - gl_Position.xy * cd.w) * res;
            float l = length(sdir);
            if (l > 1e-9) {
              float far = smoothstep(14.0, 70.0, gl_Position.w);
              float px = uInkPx * mix(1.0, 0.6, far);
              gl_Position.xy += (sdir / l) / res * 2.0 * px * gl_Position.w;
            }
          }`,
        );
    };
    m.customProgramCacheKey = () => "ink-hull";
    inkCache.set(px, m);
  }
  return m;
}

// ---------------------------------------------------------------- geometry cache
/** Adds a `smoothNormal` attribute: averaged position-welded direction used by the ink hull. */
export function withSmooth<T extends THREE.BufferGeometry>(g: T): T {
  const pos = g.attributes.position as THREE.BufferAttribute;
  g.computeBoundingBox();
  const center = new THREE.Vector3();
  g.boundingBox!.getCenter(center);
  const nrm = g.attributes.normal as THREE.BufferAttribute | undefined;
  const acc = new Map<string, THREE.Vector3>();
  const keyOf = (i: number) =>
    `${Math.round(pos.getX(i) * 1000)},${Math.round(pos.getY(i) * 1000)},${Math.round(pos.getZ(i) * 1000)}`;
  const tmp = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const k = keyOf(i);
    let v = acc.get(k);
    if (!v) {
      v = new THREE.Vector3();
      acc.set(k, v);
    }
    if (nrm) {
      tmp.set(nrm.getX(i), nrm.getY(i), nrm.getZ(i));
      // de-duplicate identical normals (box corners carry one per face)
      v.add(tmp);
    }
  }
  const out = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const v = acc.get(keyOf(i))!.clone();
    if (v.lengthSq() < 1e-8) {
      v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).sub(center);
    }
    v.normalize();
    out[i * 3] = v.x;
    out[i * 3 + 1] = v.y;
    out[i * 3 + 2] = v.z;
  }
  g.setAttribute("smoothNormal", new THREE.BufferAttribute(out, 3));
  return g;
}

const geoCache = new Map<string, THREE.BufferGeometry>();
function cached<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = geoCache.get(key) as T | undefined;
  if (!g) {
    g = withSmooth(make());
    geoCache.set(key, g);
  }
  return g;
}

export type GeoName =
  | "box"
  | "cyl"
  | "cyl8"
  | "sphere"
  | "cone"
  | "cone8"
  | "plane"
  | "ico"
  | "disc"
  | "torus";
export function geo(name: GeoName): THREE.BufferGeometry {
  switch (name) {
    case "box":
      return cached("box", () => new THREE.BoxGeometry(1, 1, 1));
    case "cyl":
      return cached("cyl", () => new THREE.CylinderGeometry(0.5, 0.5, 1, 20));
    case "cyl8":
      return cached("cyl8", () => new THREE.CylinderGeometry(0.5, 0.5, 1, 8));
    case "sphere":
      return cached("sphere", () => new THREE.SphereGeometry(0.5, 20, 14));
    case "ico":
      return cached("ico", () => new THREE.IcosahedronGeometry(0.5, 1));
    case "cone":
      return cached("cone", () => new THREE.ConeGeometry(0.5, 1, 20));
    case "cone8":
      return cached("cone8", () => new THREE.ConeGeometry(0.5, 1, 8));
    case "plane":
      return cached("plane", () => new THREE.PlaneGeometry(1, 1));
    case "disc":
      return cached("disc", () => new THREE.CircleGeometry(0.5, 28));
    case "torus":
      return cached("torus", () => new THREE.TorusGeometry(0.5, 0.08, 8, 28));
  }
}

/** Box with world-scaled UVs (1 UV unit = 1 m) so tiled textures keep their density. */
export function boxUV(w: number, h: number, d: number): THREE.BufferGeometry {
  const key = `boxuv${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}`;
  return cached(key, () => {
    const g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const dims: [number, number][] = [
      [d, h],
      [d, h],
      [w, d],
      [w, d],
      [w, h],
      [w, h],
    ];
    for (let f = 0; f < 6; f++) {
      for (let i = 0; i < 4; i++) {
        const idx = f * 4 + i;
        uv.setXY(idx, uv.getX(idx) * dims[f][0], uv.getY(idx) * dims[f][1]);
      }
    }
    return g;
  });
}

/** Plane with world-scaled UVs. */
export function planeUV(w: number, h: number): THREE.BufferGeometry {
  const key = `planeuv${w.toFixed(3)}_${h.toFixed(3)}`;
  return cached(key, () => {
    const g = new THREE.PlaneGeometry(w, h);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i) * w, uv.getY(i) * h);
    return g;
  });
}

/** Triangular gable prism: base width w, height h, thickness t (front face at z=0, extruding -Z). */
export function gableGeo(
  w: number,
  h: number,
  t: number,
): THREE.BufferGeometry {
  const key = `gable${w}_${h}_${t}`;
  return cached(key, () => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(0, h);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false });
    g.translate(0, 0, -t);
    return g;
  });
}

/** Pizza wedge (slice i of 8) radius r, thickness t. Top cap UVs are shared across wedges. */
export function wedgeGeo(
  i: number,
  r: number,
  t: number,
): THREE.BufferGeometry {
  return cached(`wedge${i}_${r}_${t}`, () => {
    const g = new THREE.CylinderGeometry(
      r,
      r,
      t,
      6,
      1,
      false,
      (i * Math.PI * 2) / 8,
      (Math.PI * 2) / 8,
    );
    return g;
  });
}

export function customGeo(key: string, make: () => THREE.BufferGeometry) {
  return cached(key, make);
}

// ---------------------------------------------------------------- mesh helpers
/** Wrap far-away groups in <NoCast> so they skip the shadow pass (perf). */
const CastCtx = createContext(true);
export const NoCast: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => <CastCtx.Provider value={false}>{children}</CastCtx.Provider>;

type MProps = {
  g?: GeoName | THREE.BufferGeometry;
  p?: V3;
  s?: V3 | number;
  r?: V3;
  c?: string;
  mat?: THREE.Material;
  ink?: boolean | number;
  cast?: boolean;
  recv?: boolean;
  children?: React.ReactNode;
  renderOrder?: number;
  visible?: boolean;
};

/** A toon mesh with optional ink hull. Default geometry is a unit box (centre origin). */
export const M: React.FC<MProps> = ({
  g = "box",
  p,
  s,
  r,
  c = "#ffffff",
  mat,
  ink = true,
  cast,
  recv = true,
  children,
  renderOrder,
  visible = true,
}) => {
  const castDefault = useContext(CastCtx);
  const geometry = typeof g === "string" ? geo(g) : g;
  const material = mat ?? toon(c);
  const scale: V3 | undefined =
    s === undefined ? undefined : typeof s === "number" ? [s, s, s] : s;
  return (
    <mesh
      geometry={geometry}
      material={material}
      position={p}
      rotation={r}
      scale={scale}
      castShadow={cast ?? castDefault}
      receiveShadow={recv}
      renderOrder={renderOrder}
      visible={visible}
    >
      {ink ? (
        <mesh
          geometry={geometry}
          material={inkMat(typeof ink === "number" ? ink : 3)}
        />
      ) : null}
      {children}
    </mesh>
  );
};

export type InstItem = { p: V3; s?: V3; r?: V3 };
/** Instanced toon meshes + ink hull (pickets, balusters, slats...). */
export const Inst: React.FC<{
  g?: GeoName;
  items: InstItem[];
  c?: string;
  mat?: THREE.Material;
  ink?: boolean | number;
  cast?: boolean;
}> = ({ g = "box", items, c = "#ffffff", mat, ink = true, cast: castProp }) => {
  const castDefault = useContext(CastCtx);
  const cast = castProp ?? castDefault;
  const geometry = geo(g);
  const material = mat ?? toon(c);
  const { body, hull } = useMemo(() => {
    const b = new THREE.InstancedMesh(geometry, material, items.length);
    const h = ink
      ? new THREE.InstancedMesh(
          geometry,
          inkMat(typeof ink === "number" ? ink : 3),
          items.length,
        )
      : null;
    const o = new THREE.Object3D();
    items.forEach((it, i) => {
      o.position.set(...it.p);
      o.rotation.set(...(it.r ?? [0, 0, 0]));
      o.scale.set(...(it.s ?? [1, 1, 1]));
      o.updateMatrix();
      b.setMatrixAt(i, o.matrix);
      h?.setMatrixAt(i, o.matrix);
    });
    b.castShadow = cast;
    b.receiveShadow = true;
    b.instanceMatrix.needsUpdate = true;
    if (h) {
      h.instanceMatrix.needsUpdate = true;
      h.frustumCulled = false;
    }
    b.frustumCulled = false;
    return { body: b, hull: h };
  }, [geometry, material, items, ink, cast]);
  return (
    <>
      <primitive object={body} />
      {hull ? <primitive object={hull} /> : null}
    </>
  );
};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

/** Makes sure the renderer's shadow map is on (if the host canvas lacks the `shadows` prop). */
export const EnableShadows: React.FC = () => {
  const gl = useThree((s) => s.gl);
  useLayoutEffect(() => {
    if (!gl.shadowMap.enabled) {
      gl.shadowMap.enabled = true;
      gl.shadowMap.type = THREE.PCFSoftShadowMap;
      gl.shadowMap.needsUpdate = true;
    }
  }, [gl]);
  return null;
};

/** Spot light whose target lives in the scene graph (so its direction is honoured). */
export const Spot: React.FC<{
  p: V3;
  target: V3;
  color: string;
  intensity: number;
  distance: number;
  angle: number;
  penumbra: number;
  decay: number;
  shadow?: boolean;
}> = ({
  p,
  target,
  color,
  intensity,
  distance,
  angle,
  penumbra,
  decay,
  shadow = false,
}) => {
  const light = useMemo(() => {
    const l = new THREE.SpotLight(
      color,
      intensity,
      distance,
      angle,
      penumbra,
      decay,
    );
    l.castShadow = shadow;
    if (shadow) {
      l.shadow.mapSize.set(1024, 1024);
      l.shadow.bias = -0.0008;
      l.shadow.camera.near = 0.2;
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
