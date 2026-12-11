// Pittsburgh vista for BankStreet: river channel along +X, a yellow ("Aztec gold") steel through-arch
// bridge spanning along Z, green hills with little houses. World coordinates (street level y=0).
import React, { useMemo } from "react";
import * as THREE from "three";
import { M, V3, toon, planeUV, Inst, InstItem, NoCast, mulberry32 } from "./toon";
import { GlowSprite } from "./props";
import { rep, grassTex } from "./paint";
import { riverTex, hillTex } from "./paintA";

export const RIVER_Y = -3;
export const BRIDGE = {
  x: 128, // bridge axis (spans along Z)
  zc: -25, // centre of the span
  half: 58, // arch springing points at zc +- half
  deckY: 7,
  apexY: 33,
  ribX: 7.5, // half distance between the two arch ribs
  yellow: "#ffc21a",
};

const UP = new THREE.Vector3(0, 1, 0);
/** Box beam from a to b (unit box scaled along Y). */
const beam = (a: V3, b: V3, t: number, t2 = t): InstItem => {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const d = B.clone().sub(A);
  const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize());
  const e = new THREE.Euler().setFromQuaternion(q);
  const m = A.add(B).multiplyScalar(0.5);
  return { p: [m.x, m.y, m.z], s: [t, len, t2], r: [e.x, e.y, e.z] };
};

/** Parabolic arch: height at z (springing at RIVER_Y + 1). */
const archY = (z: number, depth = 0) => {
  const u = (z - BRIDGE.zc) / BRIDGE.half;
  const spring = RIVER_Y + 1;
  return spring + (BRIDGE.apexY - depth - spring) * (1 - u * u);
};

export const Bridge: React.FC = () => {
  const { chords, lacing, hangers, bracing } = useMemo(() => {
    const chords: InstItem[] = [];
    const lacing: InstItem[] = [];
    const hangers: InstItem[] = [];
    const bracing: InstItem[] = [];
    const N = 28;
    const depth = 4.2; // truss depth (top chord -> bottom chord)
    for (const sx of [-1, 1]) {
      const x = BRIDGE.x + sx * BRIDGE.ribX;
      for (let i = 0; i < N; i++) {
        const z0 = BRIDGE.zc - BRIDGE.half + (i / N) * BRIDGE.half * 2;
        const z1 = BRIDGE.zc - BRIDGE.half + ((i + 1) / N) * BRIDGE.half * 2;
        const top0: V3 = [x, archY(z0), z0];
        const top1: V3 = [x, archY(z1), z1];
        const d0 = depth * (0.65 + 0.35 * Math.abs((z0 - BRIDGE.zc) / BRIDGE.half));
        const d1 = depth * (0.65 + 0.35 * Math.abs((z1 - BRIDGE.zc) / BRIDGE.half));
        const bot0: V3 = [x, archY(z0) - d0, z0];
        const bot1: V3 = [x, archY(z1) - d1, z1];
        chords.push(beam(top0, top1, 1.1, 1.3));
        chords.push(beam(bot0, bot1, 1.0, 1.2));
        lacing.push(beam(top0, bot0, 0.45));
        lacing.push(beam(i % 2 ? top0 : bot0, i % 2 ? bot1 : top1, 0.4));
        // hangers from bottom chord to the deck edge (only above the deck)
        if (bot0[1] > BRIDGE.deckY + 1.2 && i % 2 === 0) hangers.push(beam([x, BRIDGE.deckY + 0.4, z0], bot0, 0.22));
      }
    }
    // cross bracing between ribs above the deck
    for (let i = 2; i < N - 1; i += 2) {
      const z = BRIDGE.zc - BRIDGE.half + (i / N) * BRIDGE.half * 2;
      const y = archY(z);
      if (y < BRIDGE.deckY + 7) continue;
      const a: V3 = [BRIDGE.x - BRIDGE.ribX, y - 0.3, z];
      const b: V3 = [BRIDGE.x + BRIDGE.ribX, y - 0.3, z];
      bracing.push(beam(a, b, 0.5));
      const z2 = BRIDGE.zc - BRIDGE.half + ((i + 2) / N) * BRIDGE.half * 2;
      const y2 = archY(z2);
      if (y2 > BRIDGE.deckY + 7) {
        bracing.push(beam(a, [BRIDGE.x + BRIDGE.ribX, y2 - 0.3, z2], 0.3));
        bracing.push(beam(b, [BRIDGE.x - BRIDGE.ribX, y2 - 0.3, z2], 0.3));
      }
    }
    return { chords, lacing, hangers, bracing };
  }, []);

  const yellow = toon(BRIDGE.yellow);
  const yellowDark = toon("#e0a210");
  const railItems = useMemo(() => {
    const out: InstItem[] = [];
    for (let z = -95; z <= 45; z += 2.5)
      for (const sx of [-1, 1]) out.push({ p: [BRIDGE.x + sx * 8.2, BRIDGE.deckY + 1.0, z], s: [0.15, 1.2, 0.15] });
    return out;
  }, []);
  const carItems = useMemo(() => {
    const r = mulberry32(808);
    const out: { p: V3; c: string }[] = [];
    const cols = ["#e63946", "#2a9d8f", "#f4a261", "#ffffff", "#264653", "#e9c46a"];
    for (let i = 0; i < 7; i++) {
      out.push({ p: [BRIDGE.x + (i % 2 ? 2.4 : -2.4), BRIDGE.deckY + 1.0, -80 + i * 17 + r() * 6], c: cols[i % cols.length] });
    }
    return out;
  }, []);
  return (
    <NoCast>
      <group>
        <Inst items={chords} mat={yellow} ink={2} cast={false} />
        <Inst items={lacing} mat={yellowDark} ink={1.5} cast={false} />
        <Inst items={hangers} mat={toon("#d89a10")} ink={1} cast={false} />
        <Inst items={bracing} mat={yellowDark} ink={1.5} cast={false} />
        {/* deck: slab + yellow girders + railings */}
        <M p={[BRIDGE.x, BRIDGE.deckY, -25]} s={[17, 0.9, 150]} c="#8e8e98" ink={2} cast={false} />
        <M p={[BRIDGE.x, BRIDGE.deckY - 1.2, -25]} s={[15, 1.6, 150]} mat={yellow} ink={2} cast={false} />
        <M p={[BRIDGE.x - 8.3, BRIDGE.deckY + 1.6, -25]} s={[0.25, 0.25, 150]} mat={yellow} ink={1} cast={false} />
        <M p={[BRIDGE.x + 8.3, BRIDGE.deckY + 1.6, -25]} s={[0.25, 0.25, 150]} mat={yellow} ink={1} cast={false} />
        <Inst items={railItems} mat={yellow} ink={false} cast={false} />
        {/* piers at springing + approach piers */}
        {[BRIDGE.zc - BRIDGE.half, BRIDGE.zc + BRIDGE.half].map((z) => (
          <M key={z} p={[BRIDGE.x, RIVER_Y + 0.5, z]} s={[20, 4, 7]} c="#cbbfa8" ink={2} cast={false} />
        ))}
        {[-96, 46].map((z) => (
          <M key={z} p={[BRIDGE.x, (RIVER_Y + BRIDGE.deckY) / 2, z]} s={[12, BRIDGE.deckY - RIVER_Y, 4]} c="#cbbfa8" ink={2} cast={false} />
        ))}
        {/* lamp posts on the deck */}
        {[-70, -45, -20, 5, 30].map((z) => (
          <group key={z}>
            <M p={[BRIDGE.x - 8.0, BRIDGE.deckY + 4, z]} s={[0.25, 7, 0.25]} c="#2a2a30" ink={false} cast={false} />
            <M p={[BRIDGE.x - 7.3, BRIDGE.deckY + 7.5, z]} s={[1.6, 0.25, 0.4]} c="#2a2a30" ink={false} cast={false} />
          </group>
        ))}
        {carItems.map((c, i) => (
          <M key={i} p={c.p} s={[1.9, 1.4, 4.4]} c={c.c} ink={1.5} cast={false} />
        ))}
      </group>
    </NoCast>
  );
};

/** River channel + shores + far hills (with houses) + water glints (frame based). */
export const RiverVista: React.FC<{ frame: number }> = ({ frame }) => {
  const water = toon("#4a9be0", rep(riverTex(), 1 / 8, 1 / 8));
  const grass = toon("#6fb64e", rep(grassTex("#6fb64e", "vistaGrass"), 0.25, 0.25));
  const hillA = toon("#ffffff", rep(hillTex("#4fae4c", "hillHousesA", true), 1 / 30, 1 / 30));
  const hillB = toon("#ffffff", rep(hillTex("#3f9a52", "hillTreesB", false), 1 / 40, 1 / 40));
  const glints = useMemo(() => {
    const r = mulberry32(31);
    return Array.from({ length: 22 }).map(() => ({ x: 50 + r() * 160, z: -80 + r() * 110, ph: r() * 10, s: 1.5 + r() * 2.5 }));
  }, []);
  const trees = useMemo(() => {
    const r = mulberry32(17);
    const out: InstItem[] = [];
    for (let i = 0; i < 70; i++) {
      const side = i % 2 ? 1 : -1;
      const x = 45 + r() * 200;
      const z = side > 0 ? 40 + r() * 140 : -92 - r() * 140;
      const s = 4 + r() * 4;
      out.push({ p: [x, 0.5 + s * 0.5, z], s: [s, s * 1.15, s] });
    }
    return out;
  }, []);
  return (
    <NoCast>
      <group>
        {/* water */}
        <mesh geometry={planeUV(420, 420)} material={water} rotation={[-Math.PI / 2, 0, 0]} position={[240, RIVER_Y, -25]} receiveShadow={false} />
        {glints.map((g, i) => {
          const o = Math.max(0, Math.sin(frame * 0.18 + g.ph)) ** 3;
          return o > 0.02 ? <GlowSprite key={i} p={[g.x, RIVER_Y + 0.3, g.z]} size={g.s} color="#ffffff" opacity={0.8 * o} /> : null;
        })}
        {/* shores either side of the channel, meeting the bridge ends */}
        <M p={[160, -1.2, -175]} s={[260, 3.6, 160]} mat={grass} ink={false} cast={false} />
        <M p={[160, -1.2, 125]} s={[260, 3.6, 160]} mat={grass} ink={false} cast={false} />
        <M p={[160, -1.6, -94]} s={[260, 3.2, 2]} c="#cbbfa8" ink={false} cast={false} />
        <M p={[160, -1.6, 44]} s={[260, 3.2, 2]} c="#cbbfa8" ink={false} cast={false} />
        <Inst g="ico" items={trees} c="#3f8f45" ink={1} cast={false} />
        {/* near hills (Mt Washington style, left) */}
        <mesh position={[150, -6, -205]} scale={[170, 70, 90]} material={hillA}>
          <sphereGeometry args={[1, 28, 14]} />
        </mesh>
        <mesh position={[110, -10, 190]} scale={[150, 55, 80]} material={hillB}>
          <sphereGeometry args={[1, 28, 14]} />
        </mesh>
        {/* far hills behind the bridge */}
        <mesh position={[300, -30, -60]} scale={[90, 95, 150]} material={hillA}>
          <sphereGeometry args={[1, 28, 14]} />
        </mesh>
        <mesh position={[330, -40, 90]} scale={[90, 100, 140]} material={hillB}>
          <sphereGeometry args={[1, 28, 14]} />
        </mesh>
        <mesh position={[340, -45, -200]} scale={[80, 110, 120]} material={hillB}>
          <sphereGeometry args={[1, 28, 14]} />
        </mesh>
      </group>
    </NoCast>
  );
};
