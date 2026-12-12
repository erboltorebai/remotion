// World A campus props: the 1979 black limousine (with a `progress` pull-up), the GiantCheck novelty
// check, deterministic confetti, lamp posts, autumn leaf litter and ivy. Pure functions of their props.
import React, { useMemo } from "react";
import * as THREE from "three";
import { M, V3, toon, glow, mulberry32, inkMat, clamp01, lerp, geo, gradientMap } from "./toon";
import { canvasTex } from "./paint";
import { GlowSprite } from "./props";
import { steelMat } from "./propsLabA";
import { CAMPUS } from "./anchors";

const FONT = '"DejaVu Sans", "Liberation Sans", sans-serif';
const SERIF = '"DejaVu Serif", "Liberation Serif", serif';

// ------------------------------------------------------------------ limo
export const LIMO_LEN = 6.3;
const WHEEL_R = 0.36;

/** Ease-out pull-up: limo centre, yaw and wheel angle for progress 0..1 (limoFrom -> limoTo, nose toward -X). */
export const limoPose = (progress: number) => {
  const t = clamp01(progress);
  const e = 1 - Math.pow(1 - t, 2.4);
  const a = CAMPUS.limoFrom;
  const b = CAMPUS.limoTo;
  const p: V3 = [lerp(a[0], b[0], e), lerp(a[1], b[1], e), lerp(a[2], b[2], e)];
  const dist = Math.hypot(b[0] - a[0], b[2] - a[2]) * e;
  // nose dip as it brakes (peaks near the end), settles at 1
  const pitch = 0.025 * Math.sin(Math.PI * clamp01((t - 0.72) / 0.28));
  return { p, rotY: 0, wheel: dist / WHEEL_R, pitch };
};

const limoGlassTex = () =>
  canvasTex(
    "limoGlassA",
    256,
    64,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#3a4a66");
      g.addColorStop(0.5, "#1a2030");
      g.addColorStop(1, "#10141e");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "rgba(220,235,255,0.55)";
      c.beginPath();
      c.moveTo(w * 0.15, 0);
      c.lineTo(w * 0.24, 0);
      c.lineTo(w * 0.16, h);
      c.lineTo(w * 0.07, h);
      c.fill();
      c.fillStyle = "rgba(220,235,255,0.3)";
      c.beginPath();
      c.moveTo(w * 0.28, 0);
      c.lineTo(w * 0.31, 0);
      c.lineTo(w * 0.23, h);
      c.lineTo(w * 0.2, h);
      c.fill();
    },
    false,
  );

const Wheel: React.FC<{ p: V3; a: number; side: 1 | -1 }> = ({ p, a, side }) => (
  <group position={p} rotation={[0, 0, a]}>
    <M g="cyl" r={[Math.PI / 2, 0, 0]} s={[WHEEL_R * 2, 0.26, WHEEL_R * 2]} c="#141418" ink={2.5} />
    <mesh position={[0, 0, side * 0.131]} rotation={[0, side > 0 ? 0 : Math.PI, 0]}>
      <ringGeometry args={[WHEEL_R * 0.56, WHEEL_R * 0.82, 28]} />
      <primitive object={toon("#f4f2ea")} attach="material" />
    </mesh>
    <M g="cyl" p={[0, 0, side * 0.13]} r={[Math.PI / 2, 0, 0]} s={[WHEEL_R * 1.08, 0.03, WHEEL_R * 1.08]} mat={steelMat()} ink={1.5} />
    {[0, 1, 2, 3, 4].map((i) => (
      <M key={i} p={[Math.cos((i / 5) * Math.PI * 2) * 0.1, Math.sin((i / 5) * Math.PI * 2) * 0.1, side * 0.15]} s={[0.04, 0.04, 0.01]} c="#9aa0aa" ink={false} cast={false} />
    ))}
  </group>
);

/**
 * 1979 black stretch limousine, ~6.3 m, nose toward -X. Origin = centre at road level.
 * progress 0..1 animates the pull-up along CAMPUS.limoFrom -> limoTo (omit to place it with p/rotY).
 * doorOpen 0..1 swings the rear door on the +Z (camera) side.
 */
export const Limo: React.FC<{ progress?: number; p?: V3; rotY?: number; doorOpen?: number; lights?: boolean }> = ({
  progress,
  p,
  rotY,
  doorOpen = 0,
  lights = true,
}) => {
  const pose = progress === undefined ? { p: p ?? CAMPUS.limoTo, rotY: rotY ?? 0, wheel: 0, pitch: 0 } : limoPose(progress);
  const paint = toon("#1a1a22");
  const paintHi = toon("#2a2a36");
  const chrome = steelMat();
  const glass = toon("#ffffff", limoGlassTex());
  const W = 2.0;
  const hz = W / 2;
  const doorA = -clamp01(doorOpen) * 1.15;
  const wheelX = [-1.95, 2.05];
  return (
    <group position={pose.p} rotation={[0, pose.rotY, 0]}>
      <group rotation={[0, 0, pose.pitch]} position={[0, 0, 0]}>
        {/* lower body */}
        <M p={[0, 0.62, 0]} s={[LIMO_LEN - 0.1, 0.56, W]} mat={paint} ink={3} />
        {/* hood + trunk (slightly higher lip) */}
        <M p={[-2.38, 0.93, 0]} s={[1.45, 0.08, W - 0.06]} mat={paintHi} ink={2.5} />
        <M p={[2.75, 0.93, 0]} s={[0.7, 0.08, W - 0.06]} mat={paintHi} ink={2.5} />
        {/* greenhouse */}
        <M p={[0.5, 1.17, 0]} s={[3.5, 0.44, W - 0.2]} mat={paint} ink={3} />
        <M p={[0.5, 1.405, 0]} s={[3.4, 0.05, W - 0.26]} c="#26262e" ink={2} />
        {/* windshield + rear window (slanted) */}
        <mesh position={[-1.42, 1.17, 0]} rotation={[0, 0, -0.62]} scale={[0.55, 0.44, W - 0.26]} material={glass}>
          <boxGeometry args={[1, 1, 1]} />
          <mesh geometry={geo("box")} material={inkMat(2)} />
        </mesh>
        <mesh position={[2.36, 1.17, 0]} rotation={[0, 0, 0.6]} scale={[0.45, 0.42, W - 0.26]} material={glass}>
          <boxGeometry args={[1, 1, 1]} />
        </mesh>
        {/* side windows both sides: front door, stretch section (two panes), rear door, opera window */}
        {[1, -1].map((sd) => (
          <group key={sd}>
            {[
              [-0.72, 0.8],
              [0.25, 0.9],
              [1.05, 0.48],
              [2.03, 0.32],
            ].map(([x, w], i) =>
              sd > 0 && i === 3 ? null : (
                <mesh key={i} position={[x, 1.17, sd * (hz - 0.095)]} rotation={[0, sd > 0 ? 0 : Math.PI, 0]} scale={[w, 0.32, 1]} material={glass}>
                  <planeGeometry args={[1, 1]} />
                </mesh>
              ),
            )}
            {/* chrome side spear + rocker + window frame line */}
            <M p={[0, 0.74, sd * (hz + 0.004)]} s={[LIMO_LEN - 0.4, 0.035, 0.012]} mat={chrome} ink={1} cast={false} />
            <M p={[0, 0.37, sd * (hz + 0.004)]} s={[LIMO_LEN - 1.6, 0.05, 0.012]} mat={chrome} ink={1} cast={false} />
            <M p={[0.4, 0.99, sd * (hz - 0.08)]} s={[3.6, 0.025, 0.02]} mat={chrome} ink={1} cast={false} />
            {/* polished-paint highlight streak */}
            <M p={[-0.2, 0.84, sd * (hz + 0.006)]} s={[LIMO_LEN - 1.0, 0.018, 0.004]} mat={glow("#b8c8e8", 0.9)} ink={false} cast={false} />
            {/* door seams */}
            {[-1.1, -0.28, 0.55, 1.42, 2.3].map((x) => (
              <M key={x} p={[x, 0.66, sd * (hz + 0.003)]} s={[0.012, 0.5, 0.006]} c="#050508" ink={false} cast={false} />
            ))}
            {/* fender wells */}
            {wheelX.map((x) => (
              <mesh key={x} position={[x, 0.36, sd * (hz + 0.002)]} rotation={[0, sd > 0 ? 0 : Math.PI, 0]}>
                <circleGeometry args={[WHEEL_R + 0.06, 24, 0, Math.PI]} />
                <primitive object={toon("#050508")} attach="material" />
              </mesh>
            ))}
          </group>
        ))}
        {/* hood ornament + windshield wipers */}
        <M p={[-3.0, 1.02, 0]} s={[0.04, 0.1, 0.02]} mat={chrome} ink={1} />
        <M g="sphere" p={[-3.0, 1.08, 0]} s={0.04} mat={chrome} ink={1} />
        {/* grille + bumpers */}
        <M p={[-3.12, 0.62, 0]} s={[0.06, 0.32, 1.1]} mat={chrome} ink={2} />
        {Array.from({ length: 9 }).map((_, i) => (
          <M key={i} p={[-3.155, 0.62, -0.48 + i * 0.12]} s={[0.012, 0.28, 0.03]} c="#26262e" ink={false} cast={false} />
        ))}
        <M p={[-3.18, 0.38, 0]} s={[0.12, 0.13, W + 0.04]} mat={chrome} ink={2} />
        <M p={[3.18, 0.4, 0]} s={[0.12, 0.13, W + 0.04]} mat={chrome} ink={2} />
        {/* quad headlights + parking lamps */}
        {[-0.75, -0.48, 0.48, 0.75].map((z) => (
          <M key={z} p={[-3.13, 0.66, z]} s={[0.04, 0.16, 0.22]} mat={lights ? glow("#fff6dc", 1.5) : toon("#e9eef2")} ink={1.5} />
        ))}
        {lights ? (
          <>
            <GlowSprite p={[-3.25, 0.66, 0.62]} size={0.55} color="#fff2d0" opacity={0.5} />
            <GlowSprite p={[-3.25, 0.66, -0.62]} size={0.55} color="#fff2d0" opacity={0.5} />
          </>
        ) : null}
        {[0.72, -0.72].map((z) => (
          <M key={z} p={[3.15, 0.66, z]} s={[0.04, 0.2, 0.42]} mat={glow("#ff2a1a", lights ? 1.3 : 0.7)} ink={1.5} />
        ))}
        {/* wheels */}
        {wheelX.map((x) =>
          [1, -1].map((sd) => <Wheel key={`${x}_${sd}`} p={[x, WHEEL_R, sd * (hz - 0.08)]} a={pose.wheel} side={sd as 1 | -1} />),
        )}
        {/* rear door (+Z side) — interior revealed when open */}
        <mesh position={[1.88, 0.85, hz - 0.005]} scale={[0.84, 0.95, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#7a1a26")} attach="material" />
        </mesh>
        <group position={[1.45, 0, hz + 0.02]} rotation={[0, doorA, 0]}>
          <M p={[0.43, 0.63, 0]} s={[0.86, 0.6, 0.04]} mat={paint} ink={2.5} />
          <mesh position={[0.43, 1.17, 0.0]} scale={[0.8, 0.32, 1]} material={glass}>
            <planeGeometry args={[1, 1]} />
          </mesh>
          <M p={[0.43, 0.99, 0.0]} s={[0.86, 0.03, 0.045]} mat={chrome} ink={1} cast={false} />
          <M p={[0.43, 1.345, 0.0]} s={[0.86, 0.03, 0.045]} mat={chrome} ink={1} cast={false} />
          <M p={[0.43, 0.74, 0.022]} s={[0.86, 0.035, 0.012]} mat={chrome} ink={1} cast={false} />
          <M p={[0.72, 0.86, 0.03]} s={[0.12, 0.03, 0.03]} mat={chrome} ink={1} cast={false} />
          <M p={[0.43, 0.63, -0.025]} s={[0.8, 0.55, 0.01]} c="#8a2232" ink={false} cast={false} />
        </group>
        {/* tiny pennant flag on the front fender */}
        <M g="cyl8" p={[-2.6, 1.1, hz - 0.15]} s={[0.012, 0.32, 0.012]} mat={chrome} ink={1} />
        <M p={[-2.5, 1.2, hz - 0.15]} s={[0.18, 0.11, 0.008]} c="#c8962c" ink={1.5} />
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ giant check
/** Novelty check face: "PAY TO: PSYCHIC RESEARCH  $500,000.00", signature. 1024 x 448. */
export const giantCheckTex = () =>
  canvasTex(
    "giantCheckA",
    1024,
    448,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "#e4f6e4");
      g.addColorStop(1, "#cfeccf");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      // guilloche waves
      c.strokeStyle = "rgba(60,140,90,0.18)";
      c.lineWidth = 1.5;
      for (let k = 0; k < 26; k++) {
        c.beginPath();
        for (let x = 0; x <= w; x += 8) {
          const y = 20 + k * 16 + Math.sin(x * 0.02 + k * 0.7) * 8;
          if (x === 0) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
        c.stroke();
      }
      // border
      c.strokeStyle = "#2a6a4a";
      c.lineWidth = 10;
      c.strokeRect(14, 14, w - 28, h - 28);
      c.lineWidth = 3;
      c.strokeRect(30, 30, w - 60, h - 60);
      c.fillStyle = "#1a3a2a";
      c.textBaseline = "middle";
      // header
      c.textAlign = "left";
      c.font = `bold 30px ${SERIF}`;
      c.fillText("UNIVERSITY RESEARCH FUND", 56, 70);
      c.textAlign = "right";
      c.font = `bold 26px ${FONT}`;
      c.fillText("No. 1979", w - 56, 66);
      c.font = `24px ${FONT}`;
      c.fillText("DATE  OCT. 1979", w - 56, 104);
      // pay to
      c.textAlign = "left";
      c.font = `bold 24px ${FONT}`;
      c.fillText("PAY TO:", 56, 158);
      c.fillStyle = "#16162a";
      let np = 70;
      c.font = `bold ${np}px ${SERIF}`;
      while (c.measureText("PSYCHIC RESEARCH").width > 770) {
        np -= 2;
        c.font = `bold ${np}px ${SERIF}`;
      }
      c.fillText("PSYCHIC RESEARCH", 176, 156);
      c.fillStyle = "#1a3a2a";
      c.fillRect(170, 196, 800, 3);
      // words line + amount box
      c.fillStyle = "#16162a";
      let wp = 30;
      c.font = `italic bold ${wp}px ${SERIF}`;
      while (c.measureText("Five Hundred Thousand and 00/100").width > 470) {
        wp -= 1;
        c.font = `italic bold ${wp}px ${SERIF}`;
      }
      c.fillText("Five Hundred Thousand and 00/100", 56, 250);
      c.fillStyle = "#1a3a2a";
      c.font = `bold 22px ${FONT}`;
      c.fillText("DOLLARS", 538, 252);
      c.fillRect(56, 276, 590, 3);
      c.fillStyle = "#ffffff";
      c.fillRect(668, 214, 314, 92);
      c.strokeStyle = "#1a3a2a";
      c.lineWidth = 4;
      c.strokeRect(668, 214, 314, 92);
      c.fillStyle = "#b8141a";
      c.textAlign = "center";
      let px = 70;
      c.font = `bold ${px}px ${FONT}`;
      while (c.measureText("$500,000.00").width > 292) {
        px -= 2;
        c.font = `bold ${px}px ${FONT}`;
      }
      c.fillText("$500,000.00", 825, 262);
      c.textAlign = "left";
      c.fillStyle = "#1a3a2a";
      // memo + signature
      c.font = `bold 22px ${FONT}`;
      c.fillText("MEMO:", 56, 352);
      c.fillStyle = "#16162a";
      c.font = `italic 32px ${SERIF}`;
      c.fillText("find real psychics!", 150, 350);
      c.fillStyle = "#1a3a2a";
      c.fillRect(600, 382, 380, 3);
      c.strokeStyle = "#1a2a6a";
      c.lineWidth = 5;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(615, 365);
      c.bezierCurveTo(640, 300, 665, 300, 660, 360);
      c.bezierCurveTo(655, 395, 690, 320, 710, 340);
      c.bezierCurveTo(730, 360, 735, 310, 760, 330);
      c.bezierCurveTo(780, 350, 790, 330, 810, 335);
      c.bezierCurveTo(850, 345, 870, 300, 900, 340);
      c.bezierCurveTo(915, 360, 940, 350, 970, 330);
      c.stroke();
      c.beginPath();
      c.moveTo(640, 372);
      c.bezierCurveTo(760, 360, 880, 368, 975, 352);
      c.stroke();
      c.font = `bold 18px ${FONT}`;
      c.fillStyle = "#1a3a2a";
      c.fillText("AUTHORIZED SIGNATURE", 660, 406);
      // MICR line
      c.font = `bold 22px ${FONT}`;
      c.fillText("⑆0810 1979⑆ 500000⑈", 56, 410);
    },
    false,
  );

/**
 * Big novelty check (1.6 x 0.7 m foam board). p = centre, faces +Z (rotate with r). The lead may also use
 * the characters' carried version; this one looks best held at the landing between giver and receiver.
 */
export const GiantCheck: React.FC<{ p?: V3; r?: V3; scale?: number }> = ({ p = CAMPUS.checkMid, r = [0, 0, 0], scale = 1 }) => (
  <group position={p} rotation={r} scale={scale}>
    <M p={[0, 0, -0.012]} s={[1.62, 0.72, 0.025]} c="#ffffff" ink={3} />
    <mesh position={[0, 0, 0.002]} scale={[1.58, 0.69, 1]}>
      <planeGeometry args={[1, 1]} />
      <primitive object={toon("#ffffff", giantCheckTex())} attach="material" />
    </mesh>
  </group>
);

// ------------------------------------------------------------------ confetti
const CONFETTI_COLS = ["#ffd21f", "#ff4fa0", "#3dd6ff", "#ffffff", "#ff7a1e", "#5ae05a", "#b06aff", "#ff3a3a"];
type Flake = { p0: V3; v0: V3; delay: number; ph: number; spin: V3; col: number; sway: number };

/** Ground height of the campus at (z) for confetti landing (plaza 0, steps, landing 1.0). */
const groundAt = (x: number, z: number) => {
  if (Math.abs(x) > 3.2) return z < -6.9 ? 1.0 : 0;
  if (z <= -5.9) return 1.0;
  if (z >= -4.22) return 0;
  const k = Math.floor((z + 5.9) / 0.42);
  return 0.8 - Math.min(3, k) * 0.2;
};

/**
 * Deterministic confetti burst from two cannons beside the landing + a shower falling over the steps.
 * t = frames since the burst. Flakes land and stay on the steps / plaza.
 */
export const Confetti: React.FC<{ t: number; count?: number }> = ({ t, count = 600 }) => {
  const flakes = useMemo(() => {
    const r = mulberry32(1979);
    const out: Flake[] = [];
    for (let i = 0; i < count; i++) {
      const kind = i % 3; // 0,1 = cannons, 2 = shower
      let p0: V3;
      let v0: V3;
      if (kind < 2) {
        const sx = kind === 0 ? -1 : 1;
        p0 = [sx * 2.5, 1.7, -6.3];
        const sp = 0.17 + r() * 0.15;
        const ang = 0.95 + r() * 0.5;
        v0 = [-sx * Math.cos(ang) * sp * (0.6 + r() * 0.9), Math.sin(ang) * sp, (r() - 0.2) * 0.1];
      } else {
        p0 = [(r() - 0.5) * 5.5, 3.6 + r() * 2.2, -6.5 + r() * 4.5];
        v0 = [(r() - 0.5) * 0.03, -0.01 - r() * 0.02, (r() - 0.5) * 0.03];
      }
      out.push({
        p0,
        v0,
        delay: kind < 2 ? r() * 5 : r() * 8,
        ph: r() * Math.PI * 2,
        spin: [0.1 + r() * 0.25, 0.05 + r() * 0.2, 0.1 + r() * 0.3],
        col: Math.floor(r() * CONFETTI_COLS.length),
        sway: 0.08 + r() * 0.12,
      });
    }
    return out;
  }, [count]);
  const mesh = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.09, 0.06);
    const m = new THREE.MeshToonMaterial({ side: THREE.DoubleSide, gradientMap: gradientMap() });
    const im = new THREE.InstancedMesh(g, m, count);
    const col = new THREE.Color();
    flakes.forEach((f, i) => im.setColorAt(i, col.set(CONFETTI_COLS[f.col])));
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.frustumCulled = false;
    im.castShadow = false;
    return im;
  }, [flakes, count]);
  const o = useMemo(() => new THREE.Object3D(), []);
  const kdrag = 0.09;
  const vt: V3 = [0.004, -0.028, 0.002];
  flakes.forEach((f, i) => {
    const tt = t - f.delay;
    if (tt < 0) {
      o.position.set(0, -50, 0);
      o.scale.setScalar(0.0001);
    } else {
      const e = (1 - Math.exp(-kdrag * tt)) / kdrag;
      let x = f.p0[0] + vt[0] * tt + (f.v0[0] - vt[0]) * e;
      let y = f.p0[1] + vt[1] * tt + (f.v0[1] - vt[1]) * e;
      let z = f.p0[2] + vt[2] * tt + (f.v0[2] - vt[2]) * e;
      const fall = clamp01(tt / 20);
      x += Math.sin(tt * 0.15 + f.ph) * f.sway * fall;
      z += Math.cos(tt * 0.11 + f.ph) * f.sway * 0.6 * fall;
      const gy = groundAt(x, z) + 0.006;
      const landed = y <= gy;
      if (landed) y = gy;
      o.position.set(x, y, z);
      if (landed) o.rotation.set(-Math.PI / 2, 0, f.ph);
      else o.rotation.set(f.ph + tt * f.spin[0], tt * f.spin[1], tt * f.spin[2]);
      o.scale.setScalar(1);
    }
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

// ------------------------------------------------------------------ lamp post
/** Black cast-iron campus lamp post with a frosted globe (3.4 m). */
export const LampPost: React.FC<{ p: V3; on?: boolean }> = ({ p, on = false }) => (
  <group position={p}>
    <M g="cyl8" p={[0, 0.25, 0]} s={[0.3, 0.5, 0.3]} c="#22222a" ink={2} />
    <M g="cyl8" p={[0, 1.7, 0]} s={[0.1, 2.6, 0.1]} c="#22222a" ink={2} />
    <M g="cyl8" p={[0, 3.02, 0]} s={[0.22, 0.08, 0.22]} c="#22222a" ink={2} />
    <M g="sphere" p={[0, 3.28, 0]} s={0.44} mat={on ? glow("#fff4d8", 1.6) : toon("#fbf6ea")} ink={2} />
    <M g="cone8" p={[0, 3.56, 0]} s={[0.12, 0.14, 0.12]} c="#22222a" ink={1.5} />
    {on ? <GlowSprite p={[0, 3.28, 0]} size={1.6} color="#ffe8b8" opacity={0.6} /> : null}
  </group>
);

// ------------------------------------------------------------------ leaves + ivy
const LEAF_COLS = ["#e8812a", "#c8452e", "#f2b632", "#d9632a", "#a8361e"];
/** Fallen autumn leaves scattered over a rectangle (instanced flat quads, y = ground). */
export const LeafLitter: React.FC<{ x0: number; x1: number; z0: number; z1: number; y?: number; n?: number; seed?: number }> = ({
  x0,
  x1,
  z0,
  z1,
  y = 0.01,
  n = 300,
  seed = 3,
}) => {
  const mesh = useMemo(() => {
    const r = mulberry32(seed);
    const g = new THREE.CircleGeometry(0.06, 5);
    const m = new THREE.MeshToonMaterial({ side: THREE.DoubleSide, gradientMap: gradientMap() });
    const im = new THREE.InstancedMesh(g, m, n);
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < n; i++) {
      o.position.set(lerp(x0, x1, r()), y + r() * 0.004, lerp(z0, z1, r()));
      o.rotation.set(-Math.PI / 2, 0, r() * Math.PI * 2);
      const s = 0.7 + r() * 0.8;
      o.scale.set(s * 1.4, s, 1);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
      im.setColorAt(i, col.set(LEAF_COLS[Math.floor(r() * LEAF_COLS.length)]));
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.receiveShadow = true;
    return im;
  }, [x0, x1, z0, z1, y, n, seed]);
  return <primitive object={mesh} />;
};

/** Ivy patch climbing a wall facing +Z at z (instanced leaf blobs). autumn = more red leaves. */
export const Ivy: React.FC<{ x: number; z: number; w: number; h: number; y0?: number; seed?: number; autumn?: number }> = ({
  x,
  z,
  w,
  h,
  y0 = 0,
  seed = 1,
  autumn = 0.35,
}) => {
  const mesh = useMemo(() => {
    const r = mulberry32(seed * 31 + 7);
    const n = Math.round(w * h * 26);
    const g = new THREE.IcosahedronGeometry(0.16, 0);
    const m = new THREE.MeshToonMaterial({ gradientMap: gradientMap() });
    const im = new THREE.InstancedMesh(g, m, n);
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    const greens = ["#3f7d3a", "#2f6a32", "#4f9a44", "#5aa84a"];
    const reds = ["#b8342a", "#d8542a", "#9a2a22"];
    for (let i = 0; i < n; i++) {
      // patch shape: denser at the bottom, tapering toward the top
      const u = r();
      const v = Math.pow(r(), 1.3);
      const width = w * (1 - 0.65 * v);
      o.position.set(x + (u - 0.5) * width, y0 + v * h, z + 0.04 + r() * 0.06);
      o.rotation.set(r() * 3, r() * 3, r() * 3);
      const s = 0.6 + r() * 0.7;
      o.scale.set(s, s, s * 0.45);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
      const red = r() < autumn * (0.4 + v);
      im.setColorAt(i, col.set(red ? reds[Math.floor(r() * reds.length)] : greens[Math.floor(r() * greens.length)]));
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.receiveShadow = true;
    im.castShadow = false;
    return im;
  }, [x, z, w, h, y0, seed, autumn]);
  return <primitive object={mesh} />;
};
