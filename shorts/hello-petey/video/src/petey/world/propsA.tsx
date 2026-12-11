// World A props for the crusade hall: volumetric beams, PAR cans, trusses, instanced chairs and bulbs,
// the press Podium, flower urns, palms, speaker stacks. Everything is a pure function of `frame`.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { continueRender, delayRender, staticFile } from "remotion";
import { loadFont } from "@remotion/fonts";
import { M, V3, toon, glow, inkMat, geo, customGeo, mulberry32, boxUV } from "./toon";
import { GlowSprite } from "./props";
import { grilleTex, micFlagTex, podiumFrontTex, starTex } from "./paintA";
import { rep } from "./paint";

// ------------------------------------------------------------------ fonts (banner script, mic flags)
let fontsPromise: Promise<unknown> | null = null;
const ensureFonts = () => {
  if (!fontsPromise) {
    fontsPromise = Promise.all([
      loadFont({ family: "Caveat", url: staticFile("fonts/Caveat.woff2"), weight: "400 700" }),
      loadFont({ family: "Nunito", url: staticFile("fonts/Nunito.woff2"), weight: "200 1000" }),
    ]).catch(() => null);
  }
  return fontsPromise;
};
let fontsDone = false;
/** True once Caveat + Nunito are loaded (the render waits for it), so canvas text uses the right fonts. */
export const useFontsReady = () => {
  const [ready, setReady] = useState(fontsDone);
  const [handle] = useState(() => (fontsDone ? null : delayRender("world A fonts")));
  const advance = useThree((s) => s.advance);
  useEffect(() => {
    if (fontsDone) {
      setReady(true);
      return;
    }
    ensureFonts().then(() => {
      fontsDone = true;
      setReady(true);
    });
  }, []);
  useEffect(() => {
    // ThreeCanvas only redraws on frame changes: draw once more with the text, then release the render.
    if (ready && handle !== null) {
      advance(performance.now());
      continueRender(handle);
    }
  }, [ready, handle, advance]);
  return ready;
};

// ------------------------------------------------------------------ helpers
const UP = new THREE.Vector3(0, 1, 0);
/** Quaternion that turns +Y onto the direction a->b. */
export const alignY = (a: V3, b: V3) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
  return new THREE.Quaternion().setFromUnitVectors(UP, d);
};
export const dist3 = (a: V3, b: V3) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);

/** Instanced mesh from explicit matrices (+ optional ink hull and per-instance colours). */
export const InstM: React.FC<{
  geometry: THREE.BufferGeometry;
  mats: THREE.Matrix4[];
  material: THREE.Material;
  ink?: number | false;
  colors?: THREE.Color[] | null;
}> = ({ geometry, mats, material, ink = 2, colors = null }) => {
  const { body, hull } = useMemo(() => {
    const b = new THREE.InstancedMesh(geometry, material, Math.max(1, mats.length));
    b.count = mats.length;
    mats.forEach((m, i) => b.setMatrixAt(i, m));
    if (colors) colors.forEach((c, i) => b.setColorAt(i, c));
    b.instanceMatrix.needsUpdate = true;
    b.frustumCulled = false;
    b.receiveShadow = true;
    let h: THREE.InstancedMesh | null = null;
    if (ink) {
      h = new THREE.InstancedMesh(geometry, inkMat(ink), Math.max(1, mats.length));
      h.count = mats.length;
      mats.forEach((m, i) => h!.setMatrixAt(i, m));
      h.instanceMatrix.needsUpdate = true;
      h.frustumCulled = false;
    }
    return { body: b, hull: h };
  }, [geometry, mats, material, ink, colors]);
  return (
    <>
      <primitive object={body} />
      {hull ? <primitive object={hull} /> : null}
    </>
  );
};

// ------------------------------------------------------------------ volumetric beam
const BEAM_VS = `
varying vec2 vUv;
varying vec3 vN;
varying vec3 vV;
varying vec3 vW;
varying float vCam;
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  vV = normalize(cameraPosition - w.xyz);
  vCam = length(cameraPosition - w.xyz);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const BEAM_FS = `
uniform vec3 uColor;
uniform float uK;
uniform float uT;
uniform float uSoft;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vV;
varying vec3 vW;
varying float vCam;
void main() {
  float along = 1.0 - vUv.y;           // 1 at the source, 0 at the far end
  float fade = pow(along, 1.15) * smoothstep(0.0, 0.25, along) + 0.12 * smoothstep(0.0, 0.3, along);
  float startCap = smoothstep(1.0, 0.94, along);
  float edge = pow(abs(dot(normalize(vN), normalize(vV))), uSoft);
  float n = 0.72 + 0.18 * sin(vW.y * 2.3 + vW.x * 1.7 + uT * 0.045) + 0.1 * sin(vW.z * 3.1 - vW.y * 1.3 - uT * 0.07);
  float a = uK * fade * startCap * edge * n * smoothstep(0.6, 3.0, vCam);
  gl_FragColor = vec4(uColor * a, 1.0);
}`;

/** Additive volumetric light cone from `from` to `to`; r0/r1 radii at the ends. k = HDR strength. */
export const Beam: React.FC<{
  from: V3;
  to: V3;
  r0: number;
  r1: number;
  color: string;
  k: number;
  frame: number;
  soft?: number;
}> = ({ from, to, r0, r1, color, k, frame, soft = 2.6 }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(color) },
          uK: { value: k },
          uT: { value: frame },
          uSoft: { value: soft },
        },
        vertexShader: BEAM_VS,
        fragmentShader: BEAM_FS,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  (mat.uniforms.uColor.value as THREE.Color).set(color);
  mat.uniforms.uK.value = k;
  mat.uniforms.uT.value = frame;
  mat.uniforms.uSoft.value = soft;
  const g = customGeo(`beamcone${r0.toFixed(3)}_${r1.toFixed(3)}`, () => {
    // source (r0, uv.y 0) at the origin, far end (r1, uv.y 1) at +Y
    const c = new THREE.CylinderGeometry(r1, r0, 1, 32, 1, true);
    c.translate(0, 0.5, 0);
    return c;
  });
  const L = dist3(from, to);
  const q = alignY(from, to);
  if (k <= 0.001) return null;
  return <mesh geometry={g} material={mat} position={from} quaternion={q} scale={[1, L, 1]} renderOrder={5} frustumCulled={false} />;
};

// ------------------------------------------------------------------ PAR can
/** PAR can on a yoke: body points from p toward `aim`. Lens glows HDR when on (0..1). */
export const ParCan: React.FC<{
  p: V3;
  aim: V3;
  color: string;
  on: number;
  frame: number;
  beam?: boolean;
  beamLen?: number;
  beamK?: number;
  spread?: number;
  size?: number;
}> = ({ p, aim, color, on, frame, beam = true, beamLen, beamK = 0.55, spread = 0.13, size = 1 }) => {
  const q = alignY(p, aim);
  const d = new THREE.Vector3(aim[0] - p[0], aim[1] - p[1], aim[2] - p[2]).normalize();
  const lens: V3 = [p[0] + d.x * 0.2 * size, p[1] + d.y * 0.2 * size, p[2] + d.z * 0.2 * size];
  const L = beamLen ?? dist3(p, aim);
  const end: V3 = [p[0] + d.x * L, p[1] + d.y * L, p[2] + d.z * L];
  const hot = on > 0.02;
  return (
    <group>
      <group position={p} quaternion={q} scale={size}>
        <M g="cyl" p={[0, -0.02, 0]} s={[0.24, 0.38, 0.24]} c="#1e1b24" ink={2} cast={false} />
        <M g="cyl" p={[0, 0.17, 0]} s={[0.27, 0.04, 0.27]} c="#2a2632" ink={2} cast={false} />
        <mesh position={[0, 0.195, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.22, 0.22, 1]}>
          <circleGeometry args={[0.5, 20]} />
          <primitive object={hot ? glow(color, 1 + 5 * on) : toon("#2a2430")} attach="material" />
        </mesh>
      </group>
      {hot ? <GlowSprite p={lens} size={0.9 * size} color={color} opacity={Math.min(1, 0.85 * on)} /> : null}
      {hot && beam ? <Beam from={lens} to={end} r0={0.1 * size} r1={0.1 + L * spread} color={color} k={beamK * on} frame={frame} /> : null}
    </group>
  );
};

// ------------------------------------------------------------------ truss
/** Box truss between a and b (0.4 m square, chrome). Instanced chords + zigzag lacing. */
export const Truss: React.FC<{ a: V3; b: V3; w?: number; c?: string }> = ({ a, b, w = 0.4, c = "#9aa0ac" }) => {
  const mats = useMemo(() => {
    const out: { chords: THREE.Matrix4[]; lace: THREE.Matrix4[] } = { chords: [], lace: [] };
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const L = A.distanceTo(B);
    const q = alignY(a, b);
    const base = new THREE.Matrix4().compose(A, q, new THREE.Vector3(1, 1, 1));
    const h = w / 2;
    const corners: [number, number][] = [
      [-h, -h],
      [h, -h],
      [h, h],
      [-h, h],
    ];
    for (const [x, z] of corners) {
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, L / 2, z), new THREE.Quaternion(), new THREE.Vector3(0.05, L, 0.05));
      out.chords.push(base.clone().multiply(m));
    }
    const n = Math.max(2, Math.round(L / w));
    const seg = L / n;
    const diag = Math.hypot(seg, w);
    const ang = Math.atan2(w, seg);
    for (let i = 0; i < n; i++) {
      for (let f = 0; f < 4; f++) {
        const [x0, z0] = corners[f];
        const [x1, z1] = corners[(f + 1) % 4];
        const mx = (x0 + x1) / 2;
        const mz = (z0 + z1) / 2;
        const dir = new THREE.Vector3(x1 - x0, 0, z1 - z0).normalize();
        const axis = new THREE.Vector3().crossVectors(UP, dir).normalize();
        const sgn = i % 2 ? 1 : -1;
        const qq = new THREE.Quaternion().setFromAxisAngle(axis, -sgn * ang);
        const m = new THREE.Matrix4().compose(new THREE.Vector3(mx, (i + 0.5) * seg, mz), qq, new THREE.Vector3(0.025, diag, 0.025));
        out.lace.push(base.clone().multiply(m));
      }
    }
    return out;
  }, [a, b, w]);
  const mat = toon(c);
  return (
    <>
      <InstM geometry={geo("cyl8")} mats={mats.chords} material={mat} ink={2} />
      <InstM geometry={geo("cyl8")} mats={mats.lace} material={mat} ink={false} />
    </>
  );
};

// ------------------------------------------------------------------ bulbs
/** Instanced HDR bulbs (marquee / footlights / sunburst). `level(i)` -> 0..1 brightness per bulb. */
export const Bulbs: React.FC<{
  pts: V3[];
  color: string;
  k: number;
  level: (i: number) => number;
  r?: number;
  off?: string;
}> = ({ pts, color, k, level, r = 0.06, off = "#3a2a20" }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(geo("sphere"), new THREE.MeshBasicMaterial({ toneMapped: false }), pts.length);
    const o = new THREE.Object3D();
    pts.forEach((p, i) => {
      o.position.set(...p);
      o.scale.setScalar(r * 2);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, new THREE.Color(1, 1, 1));
    });
    m.frustumCulled = false;
    return m;
  }, [pts, r]);
  const on = new THREE.Color(color);
  const dark = new THREE.Color(off);
  const tmp = new THREE.Color();
  for (let i = 0; i < pts.length; i++) {
    const l = level(i);
    tmp.copy(dark).lerp(on, Math.min(1, l)).multiplyScalar(1 + (k - 1) * l);
    mesh.setColorAt(i, tmp);
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return <primitive object={mesh} />;
};

// ------------------------------------------------------------------ folding chairs
export type ChairPlace = { p: V3; yaw: number; tip?: number; roll?: number };
const chairParts = (): { g: THREE.BufferGeometry; m: THREE.Matrix4; part: "seat" | "frame" }[] => {
  const box = geo("box");
  const mk = (x: number, y: number, z: number, sx: number, sy: number, sz: number, rx = 0) =>
    new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, 0)), new THREE.Vector3(sx, sy, sz));
  return [
    { g: box, m: mk(0, 0.45, -0.02, 0.42, 0.035, 0.4), part: "seat" },
    { g: box, m: mk(0, 0.8, 0.2, 0.42, 0.2, 0.025, -0.08), part: "seat" },
    { g: box, m: mk(-0.2, 0.46, 0.2, 0.025, 0.92, 0.025, -0.06), part: "frame" },
    { g: box, m: mk(0.2, 0.46, 0.2, 0.025, 0.92, 0.025, -0.06), part: "frame" },
    { g: box, m: mk(-0.2, 0.22, -0.18, 0.025, 0.46, 0.025, 0.12), part: "frame" },
    { g: box, m: mk(0.2, 0.22, -0.18, 0.025, 0.46, 0.025, 0.12), part: "frame" },
  ];
};
/** Rows of 80s folding chairs (face -Z at yaw 0). `tip` tilts a chair over backward (knocked over). */
export const FoldingChairs: React.FC<{ places: ChairPlace[]; seat?: string; frame?: string; ink?: number | false }> = ({
  places,
  seat = "#7a5a48",
  frame = "#3c3646",
  ink = 1.5,
}) => {
  const { seatMats, frameMats } = useMemo(() => {
    const parts = chairParts();
    const s: THREE.Matrix4[] = [];
    const f: THREE.Matrix4[] = [];
    for (const pl of places) {
      const tip = pl.tip ?? 0;
      // knocked-over chairs pivot on their back legs
      const base = new THREE.Matrix4().compose(
        new THREE.Vector3(pl.p[0], pl.p[1] + (tip ? 0.02 : 0), pl.p[2]),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, pl.yaw, pl.roll ?? 0, "YXZ")),
        new THREE.Vector3(1, 1, 1),
      );
      if (tip) {
        const piv = new THREE.Matrix4().makeTranslation(0, 0, 0.2);
        const rot = new THREE.Matrix4().makeRotationX(tip);
        const back = new THREE.Matrix4().makeTranslation(0, 0, -0.2);
        base.multiply(piv).multiply(rot).multiply(back);
      }
      for (const part of parts) {
        const m = base.clone().multiply(part.m);
        (part.part === "seat" ? s : f).push(m);
      }
    }
    return { seatMats: s, frameMats: f };
  }, [places]);
  return (
    <>
      <InstM geometry={geo("box")} mats={seatMats} material={toon(seat)} ink={ink} />
      <InstM geometry={geo("box")} mats={frameMats} material={toon(frame)} ink={false} />
    </>
  );
};

// ------------------------------------------------------------------ press podium
const MIC_FLAGS: { label: string; bg: string; fg: string }[] = [
  { label: "KTV", bg: "#d62839", fg: "#ffffff" },
  { label: "WNEWS", bg: "#1d3fa0", fg: "#ffd23f" },
  { label: "CH 7", bg: "#ffd23f", fg: "#241726" },
  { label: "NEWS 4", bg: "#ffffff", fg: "#1d3fa0" },
  { label: "KRZY", bg: "#2bb7b3", fg: "#ffffff" },
  { label: "WXQ", bg: "#7a3ad6", fg: "#ffffff" },
  { label: "CH 11", bg: "#f08a24", fg: "#241726" },
];

/**
 * Press podium (walnut, gold pinstripes) with a cluster of 7 80s press mics with station-cube flags.
 * `p` = floor point of the podium centre (put it at STAGE.podium); the speaker stands at STAGE.podiumStand
 * (0.55 m behind, toward -Z) and faces +Z. Reading top at y+1.12; mic heads at about y+1.42..1.55.
 * `flashes` (0..1) pops deterministic press camera flashes in front of it.
 */
export const Podium: React.FC<{ p: V3; rotY?: number; frame?: number; flashes?: number }> = ({ p, rotY = 0, frame = 0, flashes = 0 }) => {
  const ready = useFontsReady();
  const front = podiumFrontTex();
  const wood = "#6a3622";
  const mics = useMemo(() => {
    const r = mulberry32(42);
    return MIC_FLAGS.map((f, i) => {
      const t = (i - (MIC_FLAGS.length - 1) / 2) / ((MIC_FLAGS.length - 1) / 2);
      const base: V3 = [t * 0.2, 1.16, 0.08 + (r() - 0.5) * 0.06];
      const head: V3 = [t * 0.14 + (r() - 0.5) * 0.04, 1.42 + r() * 0.13, 0.28 + r() * 0.06 + (1 - Math.abs(t)) * 0.03];
      return { ...f, base, head, tilt: (r() - 0.5) * 0.4 };
    });
  }, []);
  const cords = useMemo(
    () =>
      mics.map((m, i) => {
        const off = (i - 3) * 0.012;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(m.base[0], m.base[1], m.base[2]),
          new THREE.Vector3(m.base[0] * 0.5, 1.17, 0.25),
          new THREE.Vector3(0.22 + off, 1.12, 0.31),
          new THREE.Vector3(0.26 + off, 0.7, 0.3),
          new THREE.Vector3(0.3 + off * 2, 0.02, 0.42 + 0.02 * i),
        ]);
        return customGeo(`podcord2_${i}`, () => new THREE.TubeGeometry(curve, 28, 0.0055, 5, false));
      }),
    [mics],
  );
  const flashSprites: React.ReactNode[] = [];
  if (flashes > 0) {
    for (let i = 0; i < 9; i++) {
      const r = mulberry32(900 + i);
      const period = 13 + Math.floor(r() * 17);
      const ph = Math.floor(r() * period);
      const d = (frame + ph) % period;
      if (d < 3) {
        const k = (1 - d / 3) * flashes;
        const x = (r() - 0.5) * 4.4;
        const y = 1.5 + r() * 0.8;
        const z = 2.2 + r() * 2.8;
        flashSprites.push(<FlashStar key={i} p={[x, y, z]} k={k} />);
      }
    }
  }
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {/* body: tapered lectern */}
      <M g={podiumGeo()} p={[0, 0, 0]} c={wood} ink={3} />
      <mesh position={[0, 0.62, 0.262]} rotation={[-0.06, 0, 0]} scale={[0.6, 0.92, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", front)} attach="material" />
      </mesh>
      <M p={[0, 0.04, 0.02]} s={[0.84, 0.08, 0.62]} c="#3a1a10" ink={2} />
      <M p={[0, 1.1, -0.02]} s={[0.8, 0.05, 0.56]} r={[-0.18, 0, 0]} c="#4a2414" ink={2} />
      <M p={[0, 1.13, 0.26]} s={[0.82, 0.03, 0.04]} c="#e0b04a" ink={2} />
      {/* mics */}
      {mics.map((m, i) => {
        const q = alignY(m.base, m.head);
        const L = dist3(m.base, m.head);
        const mid: V3 = [(m.base[0] + m.head[0]) / 2, (m.base[1] + m.head[1]) / 2, (m.base[2] + m.head[2]) / 2];
        const flagP: V3 = [m.base[0] + (m.head[0] - m.base[0]) * 0.62, m.base[1] + (m.head[1] - m.base[1]) * 0.62, m.base[2] + (m.head[2] - m.base[2]) * 0.62];
        const tex = ready ? micFlagTex(m.label, m.bg, m.fg) : null;
        return (
          <group key={i}>
            <mesh position={mid} quaternion={q} scale={[0.018, L, 0.018]} geometry={geo("cyl8")} material={toon("#1a1820")} />
            <M g="sphere" p={m.head} s={[0.07, 0.085, 0.07]} c={i % 3 === 0 ? "#2a2a30" : "#47454e"} ink={2} />
            <M g="cyl" p={[m.head[0], m.head[1] - 0.06, m.head[2] - 0.005]} s={[0.035, 0.06, 0.035]} c="#1a1820" ink={2} />
            <group position={flagP} rotation={[0, m.tilt, 0]}>
              <M p={[0, 0, 0]} s={[0.1, 0.1, 0.1]} c={m.bg} ink={2} />
              {tex
                ? ([0, Math.PI / 2, Math.PI, -Math.PI / 2] as number[]).map((a, k) => (
                    <mesh key={k} rotation={[0, a, 0]} position={[Math.sin(a) * 0.051, 0, Math.cos(a) * 0.051]} scale={[0.094, 0.094, 1]}>
                      <planeGeometry args={[1, 1]} />
                      <primitive object={toon("#ffffff", tex)} attach="material" />
                    </mesh>
                  ))
                : null}
            </group>
          </group>
        );
      })}
      {cords.map((g, i) => (
        <mesh key={i} geometry={g} material={toon("#141218")} />
      ))}
      {flashSprites}
    </group>
  );
};
const podiumGeo = () =>
  customGeo("podiumBody", () => {
    // tapered box: bottom 0.7 x 0.5, top 0.78 x 0.56, height 1.1
    const g = new THREE.BoxGeometry(1, 1, 1);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) + 0.5;
      const w = 0.66 + 0.12 * y;
      const d = 0.46 + 0.08 * y;
      pos.setXYZ(i, pos.getX(i) * w, y * 1.08, pos.getZ(i) * d);
    }
    g.computeVertexNormals();
    return g;
  });

const flashMatCache = new Map<number, THREE.SpriteMaterial>();
const FlashStar: React.FC<{ p: V3; k: number }> = ({ p, k }) => {
  const q = Math.round(k * 10);
  let m = flashMatCache.get(q);
  if (!m) {
    m = new THREE.SpriteMaterial({
      map: starTex(),
      color: new THREE.Color(1, 1, 1).multiplyScalar(0.5 + 3 * (q / 10)),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    });
    flashMatCache.set(q, m);
  }
  return <sprite material={m} position={p} scale={[0.9 * k + 0.2, 0.9 * k + 0.2, 1]} />;
};

// ------------------------------------------------------------------ flowers, palms, speakers, organ
/** Big pedestal urn with a mound of pink / white / red blooms. */
export const FlowerUrn: React.FC<{ p: V3; s?: number; seed?: number; wilted?: boolean }> = ({ p, s = 1, seed = 1, wilted = false }) => {
  const blooms = useMemo(() => {
    const r = mulberry32(seed * 31 + 7);
    const cols = ["#ff5aa8", "#fff4f8", "#e8283e", "#ffb3d6", "#ffd84a", "#c04ad6"];
    return Array.from({ length: 26 }, () => {
      const a = r() * Math.PI * 2;
      const rr = Math.sqrt(r()) * 0.42;
      const y = 1.02 + (0.42 - rr) * 0.75 + r() * 0.08;
      return { p: [Math.cos(a) * rr, y, Math.sin(a) * rr] as V3, c: cols[Math.floor(r() * cols.length)], s: 0.11 + r() * 0.07 };
    });
  }, [seed]);
  const leaves = useMemo(() => {
    const r = mulberry32(seed * 17 + 3);
    return Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2 + r() * 0.4;
      return { a, tilt: 0.9 + r() * 0.5 };
    });
  }, [seed]);
  return (
    <group position={p} scale={s}>
      <M g="cyl" p={[0, 0.3, 0]} s={[0.32, 0.6, 0.32]} c="#e9dcc4" ink={2} />
      <M g="cyl" p={[0, 0.62, 0]} s={[0.46, 0.06, 0.46]} c="#d8c7a6" ink={2} />
      <M g="cone" p={[0, 0.82, 0]} s={[0.66, 0.36, 0.66]} r={[Math.PI, 0, 0]} c="#e0b04a" ink={2} />
      {leaves.map((l, i) => (
        <M key={i} g="cone8" p={[Math.cos(l.a) * 0.35, 1.0, Math.sin(l.a) * 0.35]} s={[0.12, 0.6, 0.05]} r={[Math.sin(l.a) * l.tilt, 0, -Math.cos(l.a) * l.tilt]} c="#2f8a4a" ink={2} />
      ))}
      {blooms.map((b, i) => (
        <M key={i} g="ico" p={wilted ? [b.p[0] * 1.3, b.p[1] - 0.25, b.p[2] * 1.3] : b.p} s={b.s * 2} c={wilted ? "#9a6a7a" : b.c} ink={2} />
      ))}
    </group>
  );
};

/** Potted palm (big fronds), ~2.6 m tall at s=1. */
export const Palm: React.FC<{ p: V3; s?: number; seed?: number }> = ({ p, s = 1, seed = 1 }) => {
  const fronds = useMemo(() => {
    const r = mulberry32(seed * 13 + 5);
    return Array.from({ length: 9 }, (_, i) => ({ a: (i / 9) * Math.PI * 2 + r() * 0.3, droop: 0.5 + r() * 0.5, len: 1.0 + r() * 0.4 }));
  }, [seed]);
  return (
    <group position={p} scale={s}>
      <M g="cyl" p={[0, 0.25, 0]} s={[0.55, 0.5, 0.55]} c="#c8a46a" ink={2} />
      <M g="cyl" p={[0, 0.51, 0]} s={[0.6, 0.05, 0.6]} c="#a8844a" ink={2} />
      {[0, 1, 2, 3, 4].map((k) => (
        <M key={k} g="cyl8" p={[0.02 * k, 0.7 + k * 0.32, 0]} s={[0.14 - k * 0.01, 0.34, 0.14 - k * 0.01]} r={[0, 0, 0.03 * k]} c={k % 2 ? "#8a6a42" : "#7a5a36"} ink={2} />
      ))}
      {fronds.map((f, i) => (
        <group key={i} position={[0.1, 2.25, 0]} rotation={[0, f.a, 0]}>
          <group rotation={[0, 0, -f.droop - 0.3]}>
            <M g="box" p={[0, f.len / 2, 0]} s={[0.04, f.len, 0.32]} c={i % 2 ? "#2f9a4a" : "#258040"} ink={2} />
          </group>
        </group>
      ))}
    </group>
  );
};

/** PA speaker stack: cols x rows of black cabinets with grilles; faces +Z. */
export const SpeakerStack: React.FC<{ p: V3; rotY?: number; cols?: number; rows?: number }> = ({ p, rotY = 0, cols = 2, rows = 3 }) => {
  const gr = rep(grilleTex(), 1, 1);
  const items: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const x = (c - (cols - 1) / 2) * 0.82;
      const y = 0.45 + r * 0.9;
      items.push(
        <group key={`${r}_${c}`} position={[x, y, 0]}>
          <M p={[0, 0, 0]} s={[0.8, 0.88, 0.7]} c="#1c1a22" ink={2} />
          <mesh position={[0, 0, 0.352]} scale={[0.68, 0.76, 1]}>
            <planeGeometry args={[1, 1]} />
            <primitive object={toon("#ffffff", gr)} attach="material" />
          </mesh>
          <M g="cyl" p={[0, -0.12, 0.36]} s={[0.42, 0.02, 0.42]} r={[Math.PI / 2, 0, 0]} c="#2c2a34" ink={1.5} />
          <M g="cyl" p={[0, 0.24, 0.36]} s={[0.2, 0.02, 0.2]} r={[Math.PI / 2, 0, 0]} c="#2c2a34" ink={1.5} />
        </group>,
      );
    }
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {items}
    </group>
  );
};

/** Wood-grain organ console with a Leslie cabinet; faces +Z. */
export const Organ: React.FC<{ p: V3; rotY?: number }> = ({ p, rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <M p={[0, 0.5, 0]} s={[1.3, 1.0, 0.6]} c="#7a4426" ink={2} />
    <M p={[0, 1.08, -0.12]} s={[1.3, 0.16, 0.36]} c="#6a3a20" ink={2} />
    <M p={[0, 0.98, 0.22]} s={[1.1, 0.04, 0.18]} c="#f4efe4" ink={1.5} />
    <M p={[0, 1.04, 0.12]} s={[1.1, 0.04, 0.16]} c="#f4efe4" ink={1.5} />
    <M p={[0, 1.2, -0.2]} s={[1.0, 0.1, 0.04]} c="#e0b04a" ink={1.5} />
    <M p={[0, 0.25, 0.5]} s={[0.6, 0.05, 0.4]} c="#3a2214" ink={1.5} />
    <M p={[1.05, 0.62, -0.05]} s={[0.6, 1.24, 0.55]} c="#7a4426" ink={2} />
    <mesh position={[1.05, 0.85, 0.231]} scale={[0.46, 0.36, 1]}>
      <planeGeometry args={[1, 1]} />
      <primitive object={toon("#ffffff", rep(grilleTex(), 1, 1))} attach="material" />
    </mesh>
  </group>
);

/** Choir riser (3 tiers) with folding chairs draped in empty burgundy robes with gold stoles; faces +Z. */
export const ChoirRiser: React.FC<{ p: V3; rotY?: number; w?: number }> = ({ p, rotY = 0, w = 3.6 }) => {
  const chairs = useMemo(() => {
    const out: ChairPlace[] = [];
    for (let t = 0; t < 3; t++) {
      const n = Math.floor(w / 0.62);
      for (let i = 0; i < n; i++) out.push({ p: [(i - (n - 1) / 2) * 0.62, 0.28 * (t + 1), -t * 0.75], yaw: 0 });
    }
    return out;
  }, [w]);
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {[0, 1, 2].map((t) => (
        <M key={t} g={boxUV(w + 0.3, 0.28 * (t + 1), 0.75)} p={[0, (0.28 * (t + 1)) / 2, -t * 0.75]} c="#5a2a4a" ink={2} />
      ))}
      <group rotation={[0, Math.PI, 0]}>
        <FoldingChairs places={chairs.map((c) => ({ ...c, p: [-c.p[0], c.p[1], -c.p[2]] as V3 }))} seat="#6a4a3a" />
      </group>
      {chairs.map((c, i) => (
        <group key={i} position={[c.p[0], c.p[1], c.p[2]]}>
          {/* robe draped over the chair back */}
          <M g="box" p={[0, 0.72, -0.2]} s={[0.46, 0.34, 0.07]} c="#7a1430" ink={2} />
          <M g="box" p={[0, 0.5, -0.02]} s={[0.46, 0.05, 0.38]} c="#7a1430" ink={2} />
          <M g="box" p={[-0.1, 0.72, -0.16]} s={[0.07, 0.34, 0.02]} c="#e0b04a" ink={false} />
          <M g="box" p={[0.1, 0.72, -0.16]} s={[0.07, 0.34, 0.02]} c="#e0b04a" ink={false} />
        </group>
      ))}
    </group>
  );
};

/** Caged work light (hangs or stands), cold white HDR. */
export const WorkLight: React.FC<{ p: V3; on: number; color?: string }> = ({ p, on, color = "#e8f0ff" }) => (
  <group position={p}>
    <M p={[0, 0, 0]} s={[1.6, 0.1, 0.25]} c="#8a8e98" ink={2} />
    <mesh position={[0, -0.06, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.45, 0.14, 1]}>
      <planeGeometry args={[1, 1]} />
      <primitive object={on > 0 ? glow(color, 1 + 3 * on) : toon("#6a6e78")} attach="material" />
    </mesh>
    <M p={[-0.6, 1.0, 0]} s={[0.01, 2, 0.01]} c="#2a2830" ink={false} />
    <M p={[0.6, 1.0, 0]} s={[0.01, 2, 0.01]} c="#2a2830" ink={false} />
    {on > 0 ? <GlowSprite p={[0, -0.12, 0]} size={2.2} color={color} opacity={0.35 * on} /> : null}
  </group>
);

/** Glowing EXIT sign box (faces +Z at rotY 0). */
export const ExitSign: React.FC<{ p: V3; rotY?: number; tex: THREE.Texture; k?: number }> = ({ p, rotY = 0, tex, k = 2.2 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <M p={[0, 0, -0.04]} s={[0.66, 0.28, 0.08]} c="#e8e4dc" ink={2} />
    <mesh position={[0, 0, 0.002]} scale={[0.6, 0.22, 1]}>
      <planeGeometry args={[1, 1]} />
      <primitive object={glow("#ffffff", k, tex)} attach="material" />
    </mesh>
    <GlowSprite p={[0, 0, 0.1]} size={1.3} color="#3aff6a" opacity={0.35} />
  </group>
);
