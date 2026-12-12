// Modern theatre stage (World B), "today". Dark house, deep red velvet curtains (tied-back house curtain, scalloped
// valance, upstage drape), gilded proscenium, wooden stage deck, raked audience rows as dark silhouettes, haze.
// `spot`    = frame a hard white spotlight bangs on centre stage (volumetric cone + pool on the floor).
// `marquee` = frame the "BANACHEK" light-bulb sign above the stage pops on, bulb by bulb, left -> right (HDR),
//             then a warm stage wash fades up (footlights, house sconces, marquee spill).
// Both default to "never" (undefined = off); pass e.g. spot={-1} for an already-lit stage.
// Stage deck top y=0, audience floor y=-1.05, proscenium at z=1.2, open toward +Z. Pure function of `frame`.
import React, { useMemo } from "react";
import * as THREE from "three";
import { EnableShadows, Inst, InstItem, M, Spot, boxUV, geo, glow, mulberry32, planeUV, smooth, toon } from "./toon";
import { GlowSprite, Pool } from "./props";
import { glowSpriteTex, plankTex, rep } from "./paint";
import { exitTex, goldTrimTex, hardPoolTex, velvetTex } from "./texB";
import { Haze, LightCone, curtainGeo, swagGeo } from "./fxB";
import { STAGE } from "./anchorsB";

export type StageProps = { frame: number; spot?: number; marquee?: number };

const PRO_Z = 1.2;
const PRO_X = 2.7;
const PRO_TOP = 4.6;
const LIP_Z = 1.8;
const AUD_Y = -1.05;
const ROWS = 6;
const ROW_Z0 = 3.0;
const ROW_DZ = 0.95;
const ROW_RISE = 0.15;
const VELVET = "#8a1022";

/** Spot brightness 0..~1.7 (bang overshoot for a few frames). */
export function spotK(frame: number, spot?: number) {
  if (spot === undefined || frame < spot) return 0;
  const d = frame - spot;
  return 1 + 0.7 * Math.exp(-d / 2.2);
}
/** Warm wash 0..1 that follows the marquee. */
export function washK(frame: number, marquee?: number) {
  if (marquee === undefined) return 0;
  return smooth((frame - marquee - 6) / 22);
}

// ------------------------------------------------------------------ main
export const Stage: React.FC<StageProps> = ({ frame, spot, marquee }) => {
  const sk = spotK(frame, spot);
  const w = washK(frame, marquee);
  const sOn = sk > 0 ? 1 : 0;
  return (
    <group>
      <EnableShadows />
      <color attach="background" args={["#030207"]} />
      <fog attach="fog" args={["#05040c", 14, 30]} />
      <hemisphereLight args={["#3a3a7a", "#08060c", 0.22 + 0.35 * w]} />
      <ambientLight color="#2a2850" intensity={0.1 + 0.04 * sOn + 0.25 * w} />
      {/* cool upstage backlight so the dark curtains keep their shape */}
      <pointLight position={[0, 5.2, -2.2]} color="#7a6aff" intensity={1.4} distance={7} decay={1.2} />
      {/* the hard white spot */}
      <Spot
        p={STAGE.spotRig}
        target={[0, 0, 0]}
        color="#f4f6ff"
        intensity={42 * sk}
        distance={11}
        angle={0.125}
        penumbra={0.2}
        decay={1.0}
        shadow
      />
      {/* bounce from the pool (lights the performer's surroundings a touch) */}
      <pointLight position={[0, 0.35, 0.6]} color="#fff2e6" intensity={1.2 * sk} distance={2.6} decay={1.4} />
      {/* warm front-of-house wash + marquee spill after the sign lights */}
      <Spot p={[0, 6.5, 9.5]} target={[0, 1.2, -1]} color="#ffc890" intensity={26 * w} distance={18} angle={0.42} penumbra={0.7} decay={1.0} />
      <pointLight position={[0, 3.0, -1.4]} color="#ffbe70" intensity={7 * w} distance={6} decay={1.2} />
      {[-2.2, 2.2].map((x) => (
        <pointLight key={x} position={[x, 3.6, 0.3]} color="#ff6a8a" intensity={2.5 * w} distance={5} decay={1.3} />
      ))}

      <Shell w={w} frame={frame} />
      <Curtains />
      <StageProps w={w} />
      <Marquee frame={frame} marquee={marquee} />
      <Audience />
      {/* the beam */}
      <LightCone from={STAGE.spotRig} to={[0, 0.01, 0]} r0={0.08} r1={0.88} color="#e6ecff" k={0.11 * sk} base={0.3} frame={frame} />
      <Pool p={[0, 0.006, 0.05]} w={1.95} d={1.85} color="#fff8f0" k={0.45 * sk} tex={hardPoolTex()} />
      <Haze frame={frame} center={[0, 2.6, -0.4]} size={[6, 3.6, 3.6]} n={10} color="#d8d0ea" opacity={0.012 + 0.018 * sOn + 0.015 * w} seed={11} scale={3.6} />
      <Haze frame={frame} center={[0, 3.2, 0.3]} size={[0.8, 4.5, 0.8]} n={6} color="#ffffff" opacity={0.02 * sk} seed={23} scale={1.6} />
    </group>
  );
};

// ------------------------------------------------------------------ shell
const Shell: React.FC<{ w: number; frame: number }> = ({ w }) => {
  const deck = toon("#a8703e", rep(plankTex("#a06a3a", "b2_stagedeck"), 1 / 1.2, 1 / 1.2));
  const house = toon("#24121c");
  const gold = toon("#ffffff", rep(goldTrimTex(), 1, 1), { key: "gold" });
  return (
    <group>
      {/* stage deck + apron */}
      <mesh geometry={planeUV(12, 5.0)} material={deck} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, LIP_Z - 2.5]} receiveShadow />
      <M p={[0, AUD_Y / 2 - 0.02, LIP_Z - 0.02]} s={[12, -AUD_Y + 0.04, 0.04]} c="#1a0e14" ink={false} cast={false} />
      <M p={[0, -0.025, LIP_Z]} s={[12, 0.05, 0.06]} c="#0e0a0c" ink={1.5} cast={false} />
      {/* footlights: hooded lamps along the lip */}
      {Array.from({ length: 9 }).map((_, i) => {
        const x = -2.4 + i * 0.6;
        return (
          <group key={i} position={[x, 0, LIP_Z - 0.12]}>
            <M g="cyl" p={[0, 0.05, 0]} r={[Math.PI / 2, 0, 0]} s={[0.12, 0.1, 0.1]} c="#16121a" ink={1.5} cast={false} />
            <mesh position={[0, 0.05, -0.052]} rotation={[0, Math.PI, 0]}>
              <circleGeometry args={[0.045, 14]} />
              <primitive object={w > 0.05 ? glow("#ffd890", 1 + 2.2 * Math.round(w * 4) / 4) : toon("#3a2a1a")} attach="material" />
            </mesh>
          </group>
        );
      })}
      {w > 0.05 ? <Pool p={[0, 0.008, LIP_Z - 0.6]} w={6} d={1.2} color="#ffc070" k={0.08 * w} /> : null}
      {/* audience floor (stepped risers) */}
      <mesh geometry={planeUV(13, 12)} material={toon("#2a1a22")} rotation={[-Math.PI / 2, 0, 0]} position={[0, AUD_Y, LIP_Z + 6]} receiveShadow />
      {Array.from({ length: ROWS }).map((_, i) => (
        <M key={`r${i}`} p={[0, AUD_Y + (i * ROW_RISE) / 2, ROW_Z0 + i * ROW_DZ + 0.05]} s={[12, i * ROW_RISE + 0.001, ROW_DZ]} c="#2e1c26" ink={false} cast={false} />
      ))}
      {/* proscenium: dark burgundy surround + gilded inner frame */}
      <M g={boxUV(2.4, 6.5, 0.5)} p={[-(PRO_X + 1.2), 2.2, PRO_Z + 0.2]} mat={house} ink={false} cast={false} />
      <M g={boxUV(2.4, 6.5, 0.5)} p={[PRO_X + 1.2, 2.2, PRO_Z + 0.2]} mat={house} ink={false} cast={false} />
      <M g={boxUV(12, 3.0, 0.5)} p={[0, PRO_TOP + 1.5, PRO_Z + 0.2]} mat={house} ink={false} cast={false} />
      <M g={boxUV(0.24, PRO_TOP + 0.24, 0.6)} p={[-PRO_X - 0.12, PRO_TOP / 2 + 0.12 - 0.12, PRO_Z + 0.2]} mat={gold} ink={2} cast={false} />
      <M g={boxUV(0.24, PRO_TOP + 0.24, 0.6)} p={[PRO_X + 0.12, PRO_TOP / 2 + 0.12 - 0.12, PRO_Z + 0.2]} mat={gold} ink={2} cast={false} />
      <M g={boxUV(PRO_X * 2 + 0.48, 0.24, 0.6)} p={[0, PRO_TOP + 0.12, PRO_Z + 0.2]} mat={gold} ink={2} cast={false} />
      {/* crest at the top centre */}
      <group position={[0, PRO_TOP + 0.42, PRO_Z + 0.52]}>
        <M g="sphere" s={[0.7, 0.42, 0.12]} c="#e0b050" ink={2} cast={false} />
        <M g="sphere" p={[0, 0, 0.04]} s={[0.34, 0.22, 0.06]} c="#8a1022" ink={1.5} cast={false} />
      </group>
      {/* house side walls with dim sconces + exit signs */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh geometry={planeUV(10, 9)} material={toon("#1e0f18")} position={[s * 6.4, 3.0, PRO_Z + 5]} rotation={[0, -s * (Math.PI / 2), 0]} />
          {[3.6, 6.4].map((z) => (
            <group key={z} position={[s * 6.35, 1.6, z]}>
              <mesh rotation={[0, -s * (Math.PI / 2), 0]} scale={[0.22, 0.32, 1]}>
                <planeGeometry args={[1, 1]} />
                <primitive object={glow("#ffb070", 0.7 + 0.8 * w)} attach="material" />
              </mesh>
              <GlowSprite p={[-s * 0.05, 0, 0]} size={1.0} color="#ff9a50" opacity={0.25 + 0.25 * w} />
            </group>
          ))}
          <mesh position={[s * 4.6, 2.6, PRO_Z + 0.46]} scale={[0.5, 0.22, 1]}>
            <planeGeometry args={[1, 1]} />
            <primitive object={glow("#ffffff", 1.4, exitTex())} attach="material" />
          </mesh>
        </group>
      ))}
      <mesh geometry={planeUV(13, 9)} material={toon("#140a10")} rotation={[Math.PI / 2, 0, 0]} position={[0, 7.8, PRO_Z + 4]} />
      {/* wings / back wall darkness */}
      <mesh geometry={planeUV(12, 7)} material={toon("#08050a")} position={[0, 3.5, -3.3]} />
    </group>
  );
};

// ------------------------------------------------------------------ curtains
const Curtains: React.FC = () => {
  const vel = toon(VELVET, rep(velvetTex(), 3, 1), { side: THREE.DoubleSide, key: "stageVelvet" });
  const velDark = toon("#5e0a18", rep(velvetTex(), 4, 1), { side: THREE.DoubleSide, key: "stageVelvetDark" });
  return (
    <group>
      {/* upstage drape */}
      <mesh geometry={curtainGeo(8.4, 5.6, 22, 0.24, 0.1)} material={velDark} position={[0, 0, -3.0]} receiveShadow />
      {/* tied-back house curtain legs */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh geometry={curtainGeo(1.5, PRO_TOP, 5, 0.22, 0.35, 0.62, 0.36)} material={vel} position={[s * 2.2, 0, PRO_Z - 0.18]} castShadow receiveShadow />
          {/* gold tie-back rope + tassel */}
          <M g="torus" p={[s * 2.2, PRO_TOP * 0.36, PRO_Z - 0.18]} r={[Math.PI / 2, 0, 0]} s={[0.62, 0.62, 1.6]} c="#e0b050" ink={1.5} />
          <M g="cone" p={[s * 1.92, PRO_TOP * 0.36 - 0.2, PRO_Z - 0.05]} r={[0, 0, Math.PI]} s={[0.1, 0.22, 0.1]} c="#e0b050" ink={1.5} />
          <M g="sphere" p={[s * 1.92, PRO_TOP * 0.36 - 0.06, PRO_Z - 0.05]} s={0.08} c="#e0b050" ink={1.5} />
        </group>
      ))}
      {/* scalloped valance + gold band and tassels */}
      <mesh geometry={swagGeo(PRO_X * 2 + 0.2, 0.78, 4, 0.16)} material={vel} position={[0, PRO_TOP - 0.78, PRO_Z - 0.06]} castShadow />
      <M p={[0, PRO_TOP - 0.05, PRO_Z + 0.02]} s={[PRO_X * 2 + 0.2, 0.1, 0.06]} mat={toon("#ffffff", rep(goldTrimTex(), 8, 0.2), { key: "goldBand" })} ink={1.5} cast={false} />
      {Array.from({ length: 5 }).map((_, i) => {
        const x = -PRO_X - 0.1 + (i * (PRO_X * 2 + 0.2)) / 4;
        return (
          <group key={i} position={[x, PRO_TOP - 0.62, PRO_Z + 0.08]}>
            <M g="sphere" p={[0, 0.06, 0]} s={0.07} c="#e0b050" ink={1.5} cast={false} />
            <M g="cone" p={[0, -0.06, 0]} r={[0, 0, Math.PI]} s={[0.09, 0.18, 0.09]} c="#e0b050" ink={1.5} cast={false} />
          </group>
        );
      })}
    </group>
  );
};

// ------------------------------------------------------------------ stage props: mentalist's table + stool
const StageProps: React.FC<{ w: number }> = () => (
  <group>
    <group position={[-1.35, 0, -0.7]}>
      <M g="cyl" p={[0, 0.02, 0]} s={[0.36, 0.04, 0.36]} c="#16121a" ink={1.5} />
      <M g="cyl8" p={[0, 0.4, 0]} s={[0.04, 0.76, 0.04]} c="#16121a" ink={1.5} />
      <M g="cone" p={[0, 0.55, 0]} s={[0.78, 0.5, 0.78]} c="#1c1824" ink={2} />
      <M g="cyl" p={[0, 0.8, 0]} s={[0.56, 0.03, 0.56]} c="#1c1824" ink={2} />
      {/* glass full of spoons */}
      <mesh position={[0.05, 0.89, 0]} renderOrder={4}>
        <cylinderGeometry args={[0.045, 0.04, 0.15, 14, 1, true]} />
        <meshBasicMaterial color="#e6f2ff" transparent opacity={0.3} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <group key={i} position={[0.05 + Math.cos(i * 1.7) * 0.015, 0.92, Math.sin(i * 1.7) * 0.015]} rotation={[Math.sin(i) * 0.25, 0, Math.cos(i * 2) * 0.25]}>
          <M g="cyl8" p={[0, 0.06, 0]} s={[0.008, 0.16, 0.008]} c="#dfe6ee" ink={1} />
          <M g="sphere" p={[0, 0.15, 0]} s={[0.028, 0.04, 0.012]} c="#eef3f8" ink={1} />
        </group>
      ))}
    </group>
    <group position={[1.4, 0, -0.95]}>
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        return <M key={i} g="cyl8" p={[Math.cos(a) * 0.14, 0.38, Math.sin(a) * 0.14]} r={[Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12]} s={[0.03, 0.78, 0.03]} c="#16121a" ink={1.5} />;
      })}
      <M g="cyl" p={[0, 0.78, 0]} s={[0.36, 0.06, 0.36]} c="#8a1022" ink={2} />
      <M g="torus" p={[0, 0.3, 0]} r={[Math.PI / 2, 0, 0]} s={[0.36, 0.36, 0.5]} c="#16121a" ink={1} />
    </group>
  </group>
);

// ------------------------------------------------------------------ marquee
const BW = 3.7;
const BH = 1.05;
const LETTER_W = 0.38;
const LETTER_H = 0.72;
const CELL = 0.43;
const SPACING = 0.058;

type Pt = [number, number];
const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 14): Pt[] =>
  Array.from({ length: n + 1 }).map((_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as Pt;
  });
const GLYPHS: Record<string, Pt[][]> = {
  B: [
    [
      [0, 0],
      [0, 1],
    ],
    [[0, 1], [0.52, 1], ...arc(0.52, 0.76, 0.3, 0.24, 90, -90), [0, 0.52]],
    [[0, 0.52], [0.58, 0.52], ...arc(0.58, 0.26, 0.38, 0.26, 90, -90), [0, 0]],
  ],
  A: [
    [
      [0, 0],
      [0.5, 1],
      [1, 0],
    ],
    [
      [0.22, 0.4],
      [0.78, 0.4],
    ],
  ],
  N: [
    [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ],
  ],
  C: [arc(0.56, 0.5, 0.5, 0.5, 52, 308, 22)],
  H: [
    [
      [0, 0],
      [0, 1],
    ],
    [
      [1, 0],
      [1, 1],
    ],
    [
      [0, 0.5],
      [1, 0.5],
    ],
  ],
  E: [
    [
      [1, 1],
      [0, 1],
      [0, 0],
      [1, 0],
    ],
    [
      [0, 0.5],
      [0.75, 0.5],
    ],
  ],
  K: [
    [
      [0, 0],
      [0, 1],
    ],
    [
      [0.95, 1],
      [0, 0.4],
    ],
    [
      [0.3, 0.6],
      [1, 0],
    ],
  ],
};

type Bulb = { x: number; y: number; t: number; border: boolean; idx: number; ph: number };

/** Bulb layout in the board's local space (centre origin, metres) + pop-on offsets (frames after `marquee`). */
function buildBulbs(): Bulb[] {
  const r = mulberry32(2008);
  const out: Bulb[] = [];
  const word = "BANACHEK";
  const x0 = -((word.length - 1) * CELL) / 2;
  [...word].forEach((ch, li) => {
    const cx = x0 + li * CELL;
    const pts: Pt[] = [];
    for (const stroke of GLYPHS[ch]) {
      const m = stroke.map(([u, v]) => [cx + (u - 0.5) * LETTER_W, (v - 0.5) * LETTER_H] as Pt);
      for (let i = 0; i < m.length - 1; i++) {
        const [ax, ay] = m[i];
        const [bx, by] = m[i + 1];
        const len = Math.hypot(bx - ax, by - ay);
        const n = Math.max(1, Math.round(len / SPACING));
        for (let j = 0; j <= n; j++) {
          const q: Pt = [ax + ((bx - ax) * j) / n, ay + ((by - ay) * j) / n];
          if (!pts.some((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) < SPACING * 0.62)) pts.push(q);
        }
      }
    }
    for (const [x, y] of pts) {
      const u = (x + BW / 2) / BW;
      out.push({ x, y, t: 2 + u * 15 + r() * 2.2, border: false, idx: out.length, ph: r() * 6.28 });
    }
  });
  // chaser border
  const ix = BW / 2 - 0.07;
  const iy = BH / 2 - 0.07;
  const per = 4 * (ix + iy);
  const nB = Math.round(per / 0.1);
  for (let i = 0; i < nB; i++) {
    let d = (i / nB) * per;
    let x = 0;
    let y = 0;
    if (d < 2 * ix) {
      x = -ix + d;
      y = iy;
    } else if ((d -= 2 * ix) < 2 * iy) {
      x = ix;
      y = iy - d;
    } else if ((d -= 2 * iy) < 2 * ix) {
      x = ix - d;
      y = -iy;
    } else {
      d -= 2 * ix;
      x = -ix;
      y = -iy + d;
    }
    const u = (x + BW / 2) / BW;
    out.push({ x, y, t: 4 + u * 15 + r() * 1.5, border: true, idx: i, ph: r() * 6.28 });
  }
  return out;
}
const BULBS = buildBulbs();

const LETTER_ON = new THREE.Color("#fff1c4");
const BORDER_ON = new THREE.Color("#ffae3c");
const OFF = new THREE.Color("#5a4630").multiplyScalar(0.55);

const Marquee: React.FC<{ frame: number; marquee?: number }> = ({ frame, marquee }) => {
  const [mx, my, mz] = STAGE.marquee;
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(geo("sphere"), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), BULBS.length);
    const o = new THREE.Object3D();
    BULBS.forEach((b, i) => {
      o.position.set(b.x, b.y, 0.03);
      const s = b.border ? 0.05 : 0.046;
      o.scale.set(s, s, s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, OFF);
    });
    m.frustumCulled = false;
    return m;
  }, []);
  // per-bulb colour for this frame
  let lit = 0;
  const c = new THREE.Color();
  BULBS.forEach((b, i) => {
    const d = marquee === undefined ? -1 : frame - marquee - b.t;
    if (d < 0) {
      mesh.setColorAt(i, OFF);
      return;
    }
    lit++;
    let k = d < 1 ? 2.2 : d < 2 ? 1.5 : 1;
    if (b.border) {
      const chase = (b.idx + Math.floor(frame / 3)) % 3 === 0 ? 0.3 : 1;
      if (marquee !== undefined && frame - marquee > 26) k *= chase;
      c.copy(BORDER_ON).multiplyScalar(2.6 * k);
    } else {
      k *= 0.93 + 0.07 * Math.sin(frame * 0.9 + b.ph * 3);
      c.copy(LETTER_ON).multiplyScalar(3.0 * k);
    }
    mesh.setColorAt(i, c);
  });
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  const frac = lit / BULBS.length;
  return (
    <group position={[mx, my, mz]}>
      {/* hanging cables */}
      {[-1.4, 1.4].map((x) => (
        <M key={x} g="cyl8" p={[x, 2.2, -0.02]} s={[0.012, 3.4, 0.012]} c="#111" ink={false} cast={false} />
      ))}
      {/* board: gold frame, deep red panel */}
      <M p={[0, 0, -0.06]} s={[BW + 0.12, BH + 0.12, 0.1]} c="#c99a3a" ink={2.5} />
      <M p={[0, 0, -0.005]} s={[BW - 0.02, BH - 0.02, 0.02]} c="#3a0c18" ink={1.5} cast={false} />
      <primitive object={mesh} />
      {/* warm glow behind the letters once lit */}
      {frac > 0 ? (
        <mesh position={[0, 0, 0.012]} scale={[BW * 1.15, BH * 1.6, 1]} renderOrder={7}>
          <planeGeometry args={[1, 1]} />
          <primitive object={glow("#ff9a40", 0.18 * Math.round(frac * 10) / 10, glowSpriteTex(), { additive: true })} attach="material" />
        </mesh>
      ) : null}
      {frac > 0.2 ? <GlowSprite p={[0, 0, 0.3]} size={5.2} color="#ffb060" opacity={0.18 * frac} /> : null}
    </group>
  );
};

// ------------------------------------------------------------------ audience
type Aud = { heads: InstItem[]; buns: InstItem[]; shoulders: InstItem[]; backs: InstItem[]; seats: InstItem[] };
function buildAudience(): Aud {
  const r = mulberry32(77);
  const a: Aud = { heads: [], buns: [], shoulders: [], backs: [], seats: [] };
  for (let row = 0; row < ROWS; row++) {
    const fy = AUD_Y + row * ROW_RISE;
    const z = ROW_Z0 + row * ROW_DZ;
    const off = row % 2 ? 0.28 : 0;
    for (let x = -4.5 + off; x <= 4.5; x += 0.56) {
      if (Math.abs(x) < 0.32) continue; // centre aisle
      a.backs.push({ p: [x, fy + 0.62, z + 0.28], s: [0.5, 0.62, 0.08], r: [-0.12, 0, 0] });
      a.seats.push({ p: [x, fy + 0.44, z + 0.05], s: [0.48, 0.08, 0.44] });
      if (r() < 0.12) continue; // empty seat
      const hs = 0.88 + r() * 0.24;
      const hx = x + (r() - 0.5) * 0.06;
      const hy = fy + 1.12 + (r() - 0.5) * 0.12;
      a.heads.push({ p: [hx, hy, z + 0.1], s: [0.21 * hs, 0.25 * hs, 0.22 * hs] });
      a.shoulders.push({ p: [hx, hy - 0.26, z + 0.12], s: [0.46 * hs, 0.24, 0.26] });
      if (r() < 0.25) a.buns.push({ p: [hx, hy + 0.13 * hs, z + 0.14], s: [0.11, 0.1, 0.1] });
    }
  }
  return a;
}
const AUD = buildAudience();

const Audience: React.FC = () => (
  <group>
    <Inst items={AUD.backs} c="#4a0c18" ink={1} cast={false} />
    <Inst items={AUD.seats} c="#4a0c18" ink={false} cast={false} />
    <Inst g="sphere" items={AUD.shoulders} c="#0c0a12" ink={false} cast={false} />
    <Inst g="sphere" items={AUD.heads} c="#0e0b14" ink={false} cast={false} />
    <Inst g="sphere" items={AUD.buns} c="#0e0b14" ink={false} cast={false} />
  </group>
);

