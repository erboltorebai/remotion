// Props for World A sets (Apartment, Bank, BankStreet). Pure functions of `frame`.
import React, { useMemo } from "react";
import * as THREE from "three";
import { M, V3, toon, glow, customGeo, mulberry32, Inst, InstItem } from "./toon";
import { GlowSprite } from "./props";
import { glowSpriteTex } from "./paint";
import { crtShowTex, crtStaticTex, vcrTex, newsBoxTex, slipTex } from "./paintA";
import { rep } from "./paint";

// ------------------------------------------------------------------ timing helpers
/** Police light bar pattern: red and blue double-strobes, 16-frame cycle. Values 0..1. */
export const policeFlash = (frame: number) => {
  const f = ((frame % 16) + 16) % 16;
  const red = f === 0 || f === 1 || f === 3 || f === 4 ? 1 : f === 2 || f === 5 ? 0.35 : 0.08;
  const g = (f + 8) % 16;
  const blue = g === 0 || g === 1 || g === 3 || g === 4 ? 1 : g === 2 || g === 5 ? 0.35 : 0.08;
  return { red, blue };
};

/** REC led: on 22 frames, dim 8 frames (30 f cycle). */
export const recBlink = (frame: number) => (((frame % 30) + 30) % 30 < 22 ? 1 : 0.18);

// ------------------------------------------------------------------ security camera (hero)
/**
 * Boxy 90s CCTV camera on a wall bracket. `p` = wall plate centre (on the wall surface),
 * `normal` = wall normal (unit, horizontal), `target` = world point the lens looks at.
 * Returns the lens position via `CCTV_LENS(p, normal)` helper for POV cameras.
 */
export const CCTV_ARM = 0.5;
export const cctvHead = (p: V3, normal: V3): V3 => [
  p[0] + normal[0] * CCTV_ARM,
  p[1] - 0.06,
  p[2] + normal[2] * CCTV_ARM,
];

export const SecurityCamera: React.FC<{
  p: V3;
  normal: V3;
  target: V3;
  frame: number;
  body?: string;
}> = ({ p, normal, target, frame, body = "#e9e2cf" }) => {
  const head = cctvHead(p, normal);
  const aim = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(...head);
    o.lookAt(new THREE.Vector3(...target));
    return o.quaternion.clone();
  }, [head[0], head[1], head[2], target[0], target[1], target[2]]);
  const wallYaw = Math.atan2(normal[0], normal[2]);
  const rec = recBlink(frame);
  const dark = "#2b2d36";
  return (
    <group>
      {/* wall plate + arm (in wall space: +Z = out of the wall) */}
      <group position={p} rotation={[0, wallYaw, 0]}>
        <M p={[0, 0, 0.02]} s={[0.2, 0.28, 0.04]} c={dark} ink={2} />
        {[-0.08, 0.08].map((y) => (
          <M key={y} g="cyl8" p={[0, y, 0.045]} r={[Math.PI / 2, 0, 0]} s={[0.03, 0.02, 0.03]} c="#9aa0ad" ink={false} />
        ))}
        {/* arm: angled strut + horizontal tube */}
        <M g="cyl8" p={[0, 0, CCTV_ARM / 2]} r={[Math.PI / 2, 0, 0]} s={[0.06, CCTV_ARM, 0.06]} c={dark} ink={2} />
        <M g="cyl8" p={[0, -0.1, CCTV_ARM * 0.3]} r={[Math.PI / 2 - 0.62, 0, 0]} s={[0.035, 0.32, 0.035]} c={dark} ink={2} />
        {/* swivel knuckle */}
        <M g="sphere" p={[0, -0.02, CCTV_ARM]} s={0.11} c={dark} ink={2} />
        {/* cable sagging back to the wall */}
        <CableSag a={[0.0, -0.08, CCTV_ARM - 0.05]} b={[0.06, -0.16, 0.03]} />
      </group>
      {/* housing, aimed at target (+Z = lens direction) */}
      <group position={head} quaternion={aim}>
        <M g="cyl8" p={[0, 0.07, -0.02]} s={[0.05, 0.1, 0.05]} c={dark} ink={2} />
        <group position={[0, -0.03, 0.04]}>
          {/* main body */}
          <M p={[0, 0, 0]} s={[0.22, 0.2, 0.5]} c={body} ink={3} />
          {/* rear cap */}
          <M p={[0, 0, -0.27]} s={[0.19, 0.17, 0.05]} c="#cfc6ae" ink={2} />
          <M g="cyl8" p={[0, -0.03, -0.31]} r={[Math.PI / 2, 0, 0]} s={[0.04, 0.05, 0.04]} c={dark} ink={2} />
          {/* sun hood */}
          <M p={[0, 0.115, 0.06]} s={[0.27, 0.025, 0.64]} c={body} ink={2.5} />
          <M p={[0.13, 0.05, 0.27]} s={[0.018, 0.12, 0.2]} c={body} ink={2} />
          <M p={[-0.13, 0.05, 0.27]} s={[0.018, 0.12, 0.2]} c={body} ink={2} />
          {/* front bezel + lens */}
          <M p={[0, 0, 0.255]} s={[0.2, 0.18, 0.02]} c={dark} ink={2} />
          <M g="cyl" p={[0, -0.005, 0.29]} r={[Math.PI / 2, 0, 0]} s={[0.13, 0.08, 0.13]} c="#15161c" ink={2.5} />
          <M g="cyl" p={[0, -0.005, 0.335]} r={[Math.PI / 2, 0, 0]} s={[0.1, 0.02, 0.1]} mat={glow("#3b5b8f", 1)} ink={false} />
          <M g="sphere" p={[0.022, 0.018, 0.343]} s={[0.03, 0.03, 0.01]} mat={glow("#ffffff", 1.6)} ink={false} />
          {/* stripes + label */}
          <M p={[0, -0.02, 0]} s={[0.225, 0.03, 0.42]} c="#1f6fb2" ink={false} />
          <M p={[0.112, 0.03, -0.05]} s={[0.004, 0.06, 0.16]} c="#f4f1e6" ink={false} />
          {/* REC LED: top front corner, HDR + halo */}
          <M g="sphere" p={[0.07, 0.06, 0.262]} s={0.034} mat={glow("#ff2a1a", 1 + 3.2 * rec)} ink={1.5} />
          <GlowSprite p={[0.07, 0.06, 0.29]} size={0.16 + 0.22 * rec} color="#ff3020" opacity={0.85 * rec} />
        </group>
      </group>
    </group>
  );
};

const CableSag: React.FC<{ a: V3; b: V3; c?: string; r?: number }> = ({ a, b, c = "#1a1b20", r = 0.012 }) => {
  const g = useMemo(() => {
    const mid = new THREE.Vector3((a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 0.08, (a[2] + b[2]) / 2);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), mid, new THREE.Vector3(...b));
    return new THREE.TubeGeometry(curve, 12, r, 5, false);
  }, [a[0], a[1], a[2], b[0], b[1], b[2], r]);
  return <mesh geometry={g} material={toon(c)} castShadow />;
};

// ------------------------------------------------------------------ velvet rope + stanchions
export const Stanchion: React.FC<{ p: V3; brass?: string }> = ({ p, brass = "#d9a63a" }) => (
  <group position={p}>
    <M g="cyl" p={[0, 0.02, 0]} s={[0.34, 0.04, 0.34]} c={brass} ink={2} />
    <M g="cyl" p={[0, 0.05, 0]} s={[0.24, 0.04, 0.24]} c={brass} ink={2} />
    <M g="cyl8" p={[0, 0.5, 0]} s={[0.05, 0.92, 0.05]} c={brass} ink={2} />
    <M g="cyl8" p={[0, 0.94, 0]} s={[0.09, 0.05, 0.09]} c={brass} ink={2} />
    <M g="sphere" p={[0, 1.0, 0]} s={0.1} c={brass} ink={2} />
    <M g="sphere" p={[0.03, 1.02, 0.03]} s={0.03} mat={glow("#fff6d0", 1.3)} ink={false} />
  </group>
);

export const VelvetRope: React.FC<{ a: V3; b: V3; color?: string }> = ({ a, b, color = "#b3122e" }) => {
  const g = useMemo(() => {
    const A = new THREE.Vector3(a[0], a[1] + 0.9, a[2]);
    const B = new THREE.Vector3(b[0], b[1] + 0.9, b[2]);
    const mid = A.clone().add(B).multiplyScalar(0.5);
    mid.y -= 0.32;
    const curve = new THREE.QuadraticBezierCurve3(A, mid, B);
    return new THREE.TubeGeometry(curve, 20, 0.028, 8, false);
  }, [a[0], a[1], a[2], b[0], b[1], b[2]]);
  return <mesh geometry={g} material={toon(color)} castShadow receiveShadow />;
};

// ------------------------------------------------------------------ plants
/** Potted plant. kind 0 = ficus (round leaf clusters), 1 = palm fronds, 2 = rubber plant. */
export const PottedPlant: React.FC<{ p: V3; s?: number; kind?: 0 | 1 | 2; pot?: string; seed?: number }> = ({
  p,
  s = 1,
  kind = 0,
  pot = "#c0643a",
  seed = 1,
}) => {
  const leaves = useMemo(() => {
    const r = mulberry32(seed * 97 + kind);
    const out: { p: V3; s: V3; rot: V3; c: string }[] = [];
    const greens = ["#3f9a4a", "#55b55a", "#2f7f3f", "#6cc464"];
    if (kind === 0) {
      for (let i = 0; i < 14; i++) {
        const a = r() * Math.PI * 2;
        const rad = 0.12 + r() * 0.2;
        out.push({ p: [Math.cos(a) * rad, 0.75 + r() * 0.65, Math.sin(a) * rad], s: [0.26, 0.2, 0.26], rot: [0, 0, 0], c: greens[i % 4] });
      }
    } else if (kind === 1) {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + r() * 0.4;
        const tilt = 0.6 + r() * 0.5;
        out.push({
          p: [Math.cos(a) * 0.26, 0.72 + r() * 0.2, Math.sin(a) * 0.26],
          s: [0.09, 0.62, 0.03],
          rot: [Math.sin(a) * tilt, 0, -Math.cos(a) * tilt],
          c: greens[i % 4],
        });
      }
    } else {
      for (let i = 0; i < 10; i++) {
        const a = r() * Math.PI * 2;
        out.push({
          p: [Math.cos(a) * 0.14, 0.45 + i * 0.07, Math.sin(a) * 0.14],
          s: [0.2, 0.05, 0.11],
          rot: [0, -a, 0.35],
          c: i % 2 ? "#1f6b3a" : "#2c8a4a",
        });
      }
    }
    return out;
  }, [kind, seed]);
  return (
    <group position={p} scale={s}>
      <M g="cyl" p={[0, 0.18, 0]} s={[0.36, 0.36, 0.36]} c={pot} />
      <M g="cyl" p={[0, 0.37, 0]} s={[0.4, 0.06, 0.4]} c={pot} ink={2} />
      <M g="cyl" p={[0, 0.39, 0]} s={[0.33, 0.02, 0.33]} c="#4a2e1c" ink={false} />
      {kind !== 1 ? <M g="cyl8" p={[0, 0.65, 0]} s={[0.03, 0.55, 0.03]} c="#6b4a2e" ink={1.5} /> : null}
      {leaves.map((l, i) => (
        <M key={i} g={kind === 0 ? "ico" : "sphere"} p={l.p} s={l.s} r={l.rot} c={l.c} ink={2} />
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ clock
/** Wall clock disc with hands; `minutes` = minutes after midnight. Faces +Z (rotate with rotY). */
export const WallClockA: React.FC<{ p: V3; rotY?: number; r: number; tex: THREE.Texture; minutes: number; rim?: string }> = ({
  p,
  rotY = 0,
  r,
  tex,
  minutes,
  rim = "#b8862a",
}) => {
  const hA = ((minutes / 60) % 12) * ((Math.PI * 2) / 12);
  const mA = (minutes % 60) * ((Math.PI * 2) / 60);
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <M g="cyl" p={[0, 0, 0.03]} r={[Math.PI / 2, 0, 0]} s={[r * 2.12, 0.07, r * 2.12]} c={rim} ink={3} />
      <mesh position={[0, 0, 0.068]}>
        <circleGeometry args={[r, 40]} />
        <primitive object={toon("#ffffff", tex)} attach="material" />
      </mesh>
      <M p={[Math.sin(hA) * r * 0.25, Math.cos(hA) * r * 0.25, 0.08]} r={[0, 0, -hA]} s={[r * 0.07, r * 0.55, 0.01]} c="#1a1418" ink={false} />
      <M p={[Math.sin(mA) * r * 0.36, Math.cos(mA) * r * 0.36, 0.088]} r={[0, 0, -mA]} s={[r * 0.045, r * 0.78, 0.01]} c="#1a1418" ink={false} />
      <M g="cyl8" p={[0, 0, 0.095]} r={[Math.PI / 2, 0, 0]} s={[r * 0.08, 0.01, r * 0.08]} c={rim} ink={false} />
    </group>
  );
};

// ------------------------------------------------------------------ CRT TV + VCR
export type CrtScreen = "show" | "static" | "off";
/** 25" wood-grain CRT. Origin = bottom centre, screen faces +Z. */
export const CRT: React.FC<{ p: V3; rotY?: number; screen: CrtScreen; frame: number }> = ({ p, rotY = 0, screen, frame }) => {
  const W = 0.72;
  const H = 0.58;
  const D = 0.56;
  const staticMap = screen === "static" ? rep(crtStaticTex(), 1, 1, (frame * 0.37) % 1, (frame * 0.61) % 1) : null;
  const screenMat =
    screen === "show"
      ? glow("#ffffff", 1.25, crtShowTex())
      : screen === "static"
        ? glow("#dfe8ff", 1.15, staticMap)
        : toon("#26303a");
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {/* cabinet: wood sides, dark front bezel, tapered back */}
      <M p={[0, H / 2, 0]} s={[W, H, D * 0.7]} c="#7a4a26" />
      <M p={[0, H / 2 - 0.02, -D * 0.42]} s={[W * 0.7, H * 0.75, D * 0.4]} c="#2a2a30" />
      <M p={[0, H / 2, D * 0.35 + 0.02]} s={[W * 0.98, H * 0.98, 0.04]} c="#2b2a2e" ink={2.5} />
      {/* screen (slightly bulged) */}
      <mesh
        geometry={customGeo("crtBulge", () => {
          const g = new THREE.PlaneGeometry(1, 1, 8, 8);
          const pos = g.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const y = pos.getY(i);
            pos.setZ(i, 0.06 * (1 - (x * x + y * y) * 2));
          }
          g.computeVertexNormals();
          return g;
        })}
        position={[-0.07, H / 2 + 0.01, D * 0.35 + 0.045]}
        scale={[W * 0.7, H * 0.72, 1]}
        material={screenMat}
      />
      {screen !== "off" ? (
        <mesh position={[-0.07, H / 2 + 0.01, D * 0.35 + 0.12]} scale={[W * 1.3, H * 1.3, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive
            object={glow(screen === "show" ? "#7f8bff" : "#b8c6ff", 0.25, glowSpriteTex(), { additive: true })}
            attach="material"
          />
        </mesh>
      ) : (
        <M g="sphere" p={[-0.2, H / 2 + 0.12, D * 0.35 + 0.1]} s={[0.12, 0.05, 0.01]} mat={glow("#9fb2c8", 0.6)} ink={false} />
      )}
      {/* control column: knobs + speaker grille */}
      {[0.12, 0.0].map((dy, i) => (
        <M key={i} g="cyl8" p={[W * 0.37, H / 2 + 0.12 + dy, D * 0.35 + 0.05]} r={[Math.PI / 2, 0, 0]} s={[0.06, 0.03, 0.06]} c="#c8c2b4" ink={1.5} />
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <M key={i} p={[W * 0.37, H / 2 - 0.08 - i * 0.03, D * 0.35 + 0.043]} s={[0.1, 0.008, 0.005]} c="#111" ink={false} />
      ))}
      <M g="sphere" p={[W * 0.37, H * 0.1, D * 0.35 + 0.045]} s={0.02} mat={glow(screen === "off" ? "#552222" : "#ff3b30", screen === "off" ? 1 : 2)} ink={false} />
      {/* rabbit ears */}
      <M g="sphere" p={[0, H + 0.04, -0.05]} s={[0.14, 0.08, 0.1]} c="#222228" ink={2} />
      <M g="cyl8" p={[-0.12, H + 0.26, -0.05]} r={[0, 0, 0.55]} s={[0.012, 0.5, 0.012]} c="#c9ccd6" ink={1.5} />
      <M g="cyl8" p={[0.15, H + 0.24, -0.05]} r={[0, 0, -0.75]} s={[0.012, 0.5, 0.012]} c="#c9ccd6" ink={1.5} />
      <M g="sphere" p={[-0.25, H + 0.47, -0.05]} s={0.03} c="#c9ccd6" ink={1.5} />
      <M g="sphere" p={[0.33, H + 0.42, -0.05]} s={0.03} c="#c9ccd6" ink={1.5} />
    </group>
  );
};

/** VCR with blinking 12:00. Origin bottom centre, faces +Z. */
export const VCR: React.FC<{ p: V3; rotY?: number; frame: number }> = ({ p, rotY = 0, frame }) => {
  const on = ((frame % 30) + 30) % 30 < 18;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <M p={[0, 0.05, 0]} s={[0.46, 0.1, 0.32]} c="#1f1f25" ink={2} />
      <M p={[-0.08, 0.06, 0.162]} s={[0.2, 0.03, 0.005]} c="#0a0a0c" ink={false} />
      <mesh position={[0.13, 0.055, 0.163]} scale={[0.1, 0.032, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={on ? glow("#ffffff", 1.6, vcrTex()) : toon("#050806")} attach="material" />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <M key={i} p={[0.08 + i * 0.03, 0.025, 0.163]} s={[0.02, 0.01, 0.006]} c="#8a8a95" ink={false} />
      ))}
    </group>
  );
};

/** VHS tape (box sleeve). */
export const VHS: React.FC<{ p: V3; r?: V3; c?: string }> = ({ p, r, c = "#d62828" }) => (
  <group position={p} rotation={r}>
    <M p={[0, 0, 0]} s={[0.19, 0.105, 0.025]} c="#111" ink={1.5} />
    <M p={[0, 0, 0.0135]} s={[0.17, 0.08, 0.002]} c={c} ink={false} />
  </group>
);

// ------------------------------------------------------------------ lava lamp
export const LavaLamp: React.FC<{ p: V3; frame: number; color?: string; light?: boolean }> = ({
  p,
  frame,
  color = "#ff3fa4",
  light = true,
}) => {
  const blobs = [0, 1, 2, 3].map((i) => {
    const ph = frame * (0.018 + i * 0.006) + i * 1.7;
    const y = 0.25 + (Math.sin(ph) * 0.5 + 0.5) * 0.24;
    return { y, x: Math.sin(ph * 0.7 + i) * 0.015, s: 0.045 + (i % 2) * 0.02 + Math.sin(ph * 1.3) * 0.008 };
  });
  return (
    <group position={p}>
      <M g="cone" p={[0, 0.11, 0]} s={[0.17, 0.22, 0.17]} r={[Math.PI, 0, 0]} c="#c9ccd6" ink={2} />
      <M g="cyl" p={[0, 0.015, 0]} s={[0.14, 0.03, 0.14]} c="#c9ccd6" ink={2} />
      <mesh
        geometry={customGeo("lavaBottle", () => {
          const pts = [
            new THREE.Vector2(0.055, 0),
            new THREE.Vector2(0.075, 0.12),
            new THREE.Vector2(0.06, 0.3),
            new THREE.Vector2(0.035, 0.36),
          ];
          return new THREE.LatheGeometry(pts, 16);
        })}
        position={[0, 0.21, 0]}
        material={glow("#ffd0a0", 0.95, null, { transparent: true, opacity: 0.85 })}
      />
      {blobs.map((b, i) => (
        <M key={i} g="sphere" p={[b.x, b.y + 0.06, 0]} s={[b.s, b.s * 1.3, b.s]} mat={glow(color, 1.6)} ink={false} />
      ))}
      <M g="cone" p={[0, 0.6, 0]} s={[0.08, 0.06, 0.08]} c="#c9ccd6" ink={2} />
      <GlowSprite p={[0, 0.38, 0.02]} size={0.6} color={color} opacity={0.55} />
      {light ? <pointLight position={[0, 0.4, 0.1]} color={color} intensity={0.7} distance={1.6} decay={1.6} /> : null}
    </group>
  );
};

// ------------------------------------------------------------------ lemons + kitchen bits
const lemonGeo = () =>
  customGeo("lemonA", () => {
    const g = new THREE.SphereGeometry(0.5, 18, 12);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      // pointy nubs at both ends along X
      const tip = Math.pow(Math.abs(x) * 2, 6);
      pos.setXYZ(i, x * (1 + 0.28 * tip), y * (1 - 0.1 * tip), z * (1 - 0.1 * tip));
    }
    g.computeVertexNormals();
    return g;
  });

export const LemonA: React.FC<{ p: V3; r?: V3; s?: number }> = ({ p, r, s = 1 }) => (
  <group position={p} rotation={r} scale={s}>
    <M g={lemonGeo()} s={[0.1, 0.075, 0.075]} c="#ffd21f" ink={2} />
    <M g="sphere" p={[-0.018, 0.022, 0.02]} s={[0.03, 0.012, 0.012]} mat={glow("#fffbe0", 1.1)} ink={false} />
  </group>
);

/** Cut lemon half lying cut-face up (or `face` = rotation). */
export const LemonHalf: React.FC<{ p: V3; r?: V3; s?: number }> = ({ p, r, s = 1 }) => (
  <group position={p} rotation={r} scale={s}>
    <mesh
      geometry={customGeo("lemonHalfA", () => new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2))}
      scale={[0.085, 0.07, 0.07]}
      position={[0, 0.035, 0]}
      material={toon("#ffc81a")}
      castShadow
    />
    {/* cut face with segments */}
    <mesh position={[0, 0.036, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.04, 0.034, 1]}>
      <circleGeometry args={[1, 24]} />
      <primitive object={toon("#fff6b0")} attach="material" />
    </mesh>
    <mesh position={[0, 0.037, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.034, 0.028, 1]}>
      <circleGeometry args={[1, 24]} />
      <primitive object={toon("#ffe14d")} attach="material" />
    </mesh>
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
      <M key={i} p={[0, 0.038, 0]} r={[0, (i * Math.PI) / 8, 0]} s={[0.07, 0.002, 0.003]} c="#fff8d0" ink={false} cast={false} />
    ))}
    <M g="sphere" p={[0, 0.039, 0]} s={[0.012, 0.002, 0.012]} c="#fff8d0" ink={false} cast={false} />
  </group>
);

export const CuttingBoard: React.FC<{ p: V3; rotY?: number }> = ({ p, rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <M p={[0, 0.015, 0]} s={[0.46, 0.03, 0.3]} c="#d9a35f" ink={2} />
    <M p={[0.26, 0.015, 0]} s={[0.08, 0.03, 0.1]} c="#d9a35f" ink={2} />
    <M g="cyl8" p={[0.27, 0.031, 0]} s={[0.035, 0.003, 0.035]} c="#5a3a1c" ink={false} />
    {/* knife */}
    <M p={[-0.02, 0.036, 0.1]} r={[0, 0.25, 0]} s={[0.2, 0.006, 0.035]} c="#dfe3ea" ink={1.5} />
    <M p={[-0.17, 0.04, 0.138]} r={[0, 0.25, 0]} s={[0.11, 0.018, 0.028]} c="#2a2a30" ink={1.5} />
  </group>
);

/** Retro glass citrus juicer (reamer dome in a dish). */
export const Juicer: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <M g="cyl" p={[0, 0.02, 0]} s={[0.2, 0.04, 0.2]} mat={glow("#d8f2ff", 0.9, null, { transparent: true, opacity: 0.7 })} ink={2} />
    <M g="cone8" p={[0, 0.08, 0]} s={[0.1, 0.1, 0.1]} mat={glow("#e6f7ff", 0.95, null, { transparent: true, opacity: 0.8 })} ink={2} />
    <M g="cyl" p={[0, 0.025, 0]} s={[0.17, 0.02, 0.17]} c="#ffe14d" ink={false} />
    <M p={[0.13, 0.03, 0]} s={[0.07, 0.02, 0.03]} mat={glow("#d8f2ff", 0.9, null, { transparent: true, opacity: 0.7 })} ink={1.5} />
  </group>
);

/** Bowl heaped with lemons. */
export const LemonBowl: React.FC<{ p: V3; color?: string }> = ({ p, color = "#2a9d8f" }) => {
  const lemons = useMemo(() => {
    const r = mulberry32(55);
    const out: { p: V3; r: V3 }[] = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rad = i === 6 ? 0 : 0.085;
      out.push({ p: [Math.cos(a) * rad, i === 6 ? 0.16 : 0.1, Math.sin(a) * rad], r: [r() * 0.6, r() * 3, r() * 0.6] });
    }
    return out;
  }, []);
  return (
    <group position={p}>
      <mesh
        geometry={customGeo("bowlA", () => new THREE.SphereGeometry(0.5, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2))}
        position={[0, 0.12, 0]}
        scale={[0.34, 0.24, 0.34]}
        material={toon(color, null, { side: THREE.DoubleSide })}
        castShadow
      />
      <M g="cyl" p={[0, 0.12, 0]} s={[0.34, 0.012, 0.34]} c={color} ink={2} />
      {lemons.map((l, i) => (
        <LemonA key={i} p={l.p} r={l.r} />
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ police car
/** 1995 black-and-white police sedan with a light bar. Body faces +X. */
export const PoliceCar: React.FC<{ p: V3; rotY?: number; frame: number; lights?: boolean }> = ({
  p,
  rotY = 0,
  frame,
  lights = true,
}) => {
  const f = policeFlash(frame);
  const red = lights ? f.red : 0;
  const blue = lights ? f.blue : 0;
  const black = "#16171d";
  const white = "#f4f4f2";
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <M p={[0, 0.6, 0]} s={[4.6, 0.56, 1.8]} c={white} />
      <M p={[1.75, 0.55, 0]} s={[1.1, 0.5, 1.82]} c={black} />
      <M p={[-1.75, 0.55, 0]} s={[1.1, 0.5, 1.82]} c={black} />
      <M p={[-0.2, 1.12, 0]} s={[2.2, 0.55, 1.6]} c={white} />
      {/* windows */}
      {[0.81, -0.81].map((z) => (
        <mesh key={z} position={[-0.2, 1.14, z]} rotation={[0, z > 0 ? 0 : Math.PI, 0]} scale={[1.95, 0.4, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={glow("#2a3552", 1)} attach="material" />
        </mesh>
      ))}
      <mesh position={[0.91, 1.14, 0]} rotation={[0, Math.PI / 2, 0]} scale={[1.4, 0.42, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={glow("#3a4870", 1)} attach="material" />
      </mesh>
      {/* door stripe + shield */}
      {[0.905, -0.905].map((z) => (
        <group key={z}>
          <M p={[-0.1, 0.62, z]} s={[2.0, 0.08, 0.01]} c="#1d4fa8" ink={false} />
          <M g="cyl8" p={[0.1, 0.78, z]} r={[Math.PI / 2, 0, 0]} s={[0.22, 0.01, 0.26]} c="#e0b13a" ink={1.5} />
        </group>
      ))}
      {/* light bar */}
      <M p={[-0.15, 1.44, 0]} s={[0.3, 0.06, 1.4]} c="#2a2a30" ink={2} />
      <M p={[-0.15, 1.53, 0.36]} s={[0.26, 0.13, 0.62]} mat={glow("#ff2a2a", 0.6 + 3.6 * red)} ink={2} />
      <M p={[-0.15, 1.53, -0.36]} s={[0.26, 0.13, 0.62]} mat={glow("#2a5bff", 0.6 + 3.6 * blue)} ink={2} />
      {lights ? (
        <>
          <GlowSprite p={[-0.15, 1.55, 0.4]} size={1.2 + 2.2 * red} color="#ff3030" opacity={0.85 * red} />
          <GlowSprite p={[-0.15, 1.55, -0.4]} size={1.2 + 2.2 * blue} color="#3060ff" opacity={0.85 * blue} />
        </>
      ) : null}
      {/* headlights, bumpers, wheels */}
      {[-0.6, 0.6].map((z) => (
        <M key={z} p={[2.31, 0.66, z]} s={[0.04, 0.14, 0.34]} mat={glow("#fff2c8", lights ? 2.2 : 1)} ink={2} />
      ))}
      <M p={[2.35, 0.38, 0]} s={[0.1, 0.14, 1.85]} c="#c9ccd6" ink={2} />
      <M p={[-2.35, 0.38, 0]} s={[0.1, 0.14, 1.85]} c="#c9ccd6" ink={2} />
      {[
        [1.45, 0.88],
        [-1.45, 0.88],
        [1.45, -0.88],
        [-1.45, -0.88],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0.36, z]}>
          <M g="cyl" r={[Math.PI / 2, 0, 0]} s={[0.72, 0.28, 0.72]} c="#1f1f27" />
          <M g="cyl8" r={[Math.PI / 2, 0, 0]} s={[0.36, 0.3, 0.36]} c="#c9ccd6" ink={false} />
        </group>
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ boxy 90s sedan
/** Boxy early-90s sedan (body faces +X). */
export const Sedan90: React.FC<{ p: V3; rotY?: number; c?: string }> = ({ p, rotY = 0, c = "#c0392b" }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <M p={[0, 0.58, 0]} s={[4.5, 0.5, 1.75]} c={c} />
    <M p={[-0.25, 1.06, 0]} s={[2.3, 0.5, 1.58]} c={c} />
    {[0.795, -0.795].map((z) => (
      <mesh key={z} position={[-0.25, 1.08, z]} rotation={[0, z > 0 ? 0 : Math.PI, 0]} scale={[2.05, 0.38, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={glow("#36506e", 1)} attach="material" />
      </mesh>
    ))}
    <mesh position={[0.905, 1.08, 0]} rotation={[0, Math.PI / 2, 0]} scale={[1.42, 0.4, 1]}>
      <planeGeometry args={[1, 1]} />
      <primitive object={glow("#5c7fa6", 1)} attach="material" />
    </mesh>
    <mesh position={[-1.405, 1.08, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[1.42, 0.4, 1]}>
      <planeGeometry args={[1, 1]} />
      <primitive object={glow("#5c7fa6", 1)} attach="material" />
    </mesh>
    <M p={[0, 0.5, 0.88]} s={[4.3, 0.06, 0.01]} c="#d8dbe4" ink={false} />
    <M p={[0, 0.5, -0.88]} s={[4.3, 0.06, 0.01]} c="#d8dbe4" ink={false} />
    <M p={[2.27, 0.38, 0]} s={[0.1, 0.16, 1.8]} c="#9aa0ad" ink={2} />
    <M p={[-2.27, 0.38, 0]} s={[0.1, 0.16, 1.8]} c="#9aa0ad" ink={2} />
    {[-0.58, 0.58].map((z) => (
      <group key={z}>
        <M p={[2.26, 0.64, z]} s={[0.04, 0.14, 0.4]} c="#fdf6dc" ink={2} />
        <M p={[-2.26, 0.66, z]} s={[0.04, 0.12, 0.4]} mat={glow("#c0322a", 1)} ink={2} />
      </group>
    ))}
    {[
      [1.4, 0.85],
      [-1.4, 0.85],
      [1.4, -0.85],
      [-1.4, -0.85],
    ].map(([x, z], i) => (
      <group key={i} position={[x, 0.34, z]}>
        <M g="cyl" r={[Math.PI / 2, 0, 0]} s={[0.68, 0.26, 0.68]} c="#1f1f27" />
        <M g="cyl8" r={[Math.PI / 2, 0, 0]} s={[0.34, 0.28, 0.34]} c="#c9ccd6" ink={false} />
      </group>
    ))}
  </group>
);

// ------------------------------------------------------------------ street bits
export const NewsBox: React.FC<{ p: V3; rotY?: number }> = ({ p, rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    {[-0.17, 0.17].map((x) => (
      <M key={x} p={[x, 0.2, 0]} s={[0.05, 0.4, 0.4]} c="#163f78" ink={2} />
    ))}
    <M p={[0, 0.78, 0]} s={[0.5, 0.78, 0.44]} c="#1e5aa8" />
    <mesh position={[0, 0.8, 0.222]} scale={[0.46, 0.58, 1]}>
      <planeGeometry args={[1, 1]} />
      <primitive object={toon("#ffffff", newsBoxTex())} attach="material" />
    </mesh>
    <M p={[0, 1.2, 0.02]} s={[0.54, 0.05, 0.5]} c="#163f78" ink={2} />
    <M p={[0, 0.48, 0.24]} s={[0.22, 0.04, 0.03]} c="#c9ccd6" ink={1.5} />
  </group>
);

/** Deposit slip writing stand (pedestal table with slip pads + chained pens). */
export const SlipStand: React.FC<{ p: V3; rotY?: number; wood: string; brass: string; accent: string }> = ({
  p,
  rotY = 0,
  wood,
  brass,
  accent,
}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <M g="cyl" p={[0, 0.03, 0]} s={[0.6, 0.06, 0.6]} c={brass} ink={2} />
    <M g="cyl8" p={[0, 0.55, 0]} s={[0.16, 1.0, 0.16]} c={wood} />
    <M p={[0, 1.08, 0]} r={[0.12, 0, 0]} s={[0.9, 0.06, 0.55]} c={wood} />
    <M p={[0, 1.115, 0]} r={[0.12, 0, 0]} s={[0.84, 0.01, 0.49]} c="#2f5a3c" ink={false} />
    {[-0.22, 0.22].map((x) => (
      <group key={x}>
        <mesh position={[x, 1.125, 0.02]} rotation={[-Math.PI / 2 + 0.12, 0, 0]} scale={[0.24, 0.13, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", slipTex(accent))} attach="material" />
        </mesh>
        <M p={[x + 0.1, 1.14, -0.12]} r={[0.12, 0.6, 0]} s={[0.12, 0.012, 0.012]} c="#1a1a1a" ink={1} />
      </group>
    ))}
    <M p={[0, 1.18, -0.24]} r={[0.12, 0, 0]} s={[0.9, 0.12, 0.04]} c={wood} ink={2} />
  </group>
);

// ------------------------------------------------------------------ sky
/** Fluffy cartoon cumulus clouds far away (no fog). */
export const Cumulus: React.FC<{ seed?: number; count?: number; y?: number; dist?: number; color?: string }> = ({
  seed = 9,
  count = 14,
  y = 40,
  dist = 140,
  color = "#ffffff",
}) => {
  const items = useMemo(() => {
    const r = mulberry32(seed);
    const out: InstItem[] = [];
    for (let i = 0; i < count; i++) {
      const a = r() * Math.PI * 2;
      const d = dist * (0.8 + r() * 0.2);
      const cx = Math.cos(a) * d;
      const cz = Math.sin(a) * d;
      const cy = y + r() * 22;
      const sz = 6 + r() * 6;
      for (let k = 0; k < 5; k++) {
        const off = (k - 2) * sz * 0.75;
        out.push({
          p: [cx + -Math.sin(a) * off, cy + (k === 2 ? sz * 0.5 : k % 2 ? sz * 0.25 : 0), cz + Math.cos(a) * off],
          s: [sz * (k === 2 ? 1.5 : 1.1), sz * (k === 2 ? 1.3 : 0.9), sz * 1.1],
        });
      }
      out.push({ p: [cx, cy - sz * 0.25, cz], s: [sz * 4.2, sz * 0.5, sz * 1.2] });
    }
    return out;
  }, [seed, count, y, dist]);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color, fog: false }), [color]);
  return <Inst g="sphere" items={items} mat={mat} ink={false} cast={false} />;
};
