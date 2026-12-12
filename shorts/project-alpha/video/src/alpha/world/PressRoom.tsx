// 1983 press conference (World B): a hotel function room. Royal-blue pleated curtain backdrop with a
// "PRESS CONFERENCE" banner, a podium with a cluster of station mics (screen-left), a long skirted table with
// STEVE / MIKE name cards, desk mics and water glasses, rows of folding chairs facing the table, two chunky 80s
// TV cameras on tripods, TV lights on stands, cable clutter, patterned carpet, drop ceiling with fluorescents.
// `flashes`: frames when camera flashes pop (HDR burst + point light at reporter positions). Pure function of frame.
// Floor y=0, curtain at z=-2.6, rear wall z=6, open toward +Z (the reporters' side).
import React, { useMemo } from "react";
import * as THREE from "three";
import { EnableShadows, Inst, InstItem, M, Spot, V3, boxUV, customGeo, glow, planeUV, toon } from "./toon";
import { GlowSprite, Pool, Chair } from "./props";
import { clockFaceTex, plankTex, rep, wallpaperTex } from "./paint";
import { bannerTex, carpetTex, ceilingTileTex, exitTex, hotelArtTex, micFlagTex, nameCardTex, podiumPlateTex, velvetTex } from "./texB";
import { FlashBurst, curtainGeo, flashEnv, flashSum } from "./fxB";
import { FLASH_SPOTS, PRESS, PRESS_CHAIRS, PRESS_SEAT_Y, PRESS_TABLE_Y } from "./anchorsB";

export type PressRoomProps = { frame: number; flashes?: number[] };

const BACK_Z = -2.8;
const CURTAIN_Z = -2.6;
const SIDE_X = 3.8;
const REAR_Z = 6.0;
const WALL_H = 3.0;
const TABLE = { x: 0.8, z: -1.3, w: 2.3, d: 0.7 };
const PODIUM: V3 = [-1.2, 0, -0.98];

const C = {
  curtain: "#2c56b8",
  wallUp: "#e9d6ae",
  panel: "#8a5632",
  skirt: "#8a2234",
  cloth: "#e9e2d2",
  chairMetal: "#b9b3a4",
  chairSeat: "#7a6a58",
  steel: "#5a5f68",
  black: "#1c1a20",
};

/** Flash i pops at FLASH_SPOTS[(i*5+3) % n]. */
export const flashSpot = (i: number): V3 => FLASH_SPOTS[(i * 5 + 3) % FLASH_SPOTS.length];

// ------------------------------------------------------------------ main
export const PressRoom: React.FC<PressRoomProps> = ({ frame, flashes = [] }) => {
  const active = flashes
    .map((f0, i) => ({ k: flashEnv(frame, f0), p: flashSpot(i) }))
    .filter((a) => a.k > 0)
    .sort((a, b) => b.k - a.k);
  const sum = flashSum(frame, flashes);
  const lights = [0, 1, 2].map((j) => active[j] ?? { k: 0, p: [0, 1.5, 2] as V3 });
  return (
    <group>
      <EnableShadows />
      <color attach="background" args={["#1a1410"]} />
      <fog attach="fog" args={["#2a2018", 10, 24]} />
      <hemisphereLight args={["#fff2dc", "#5a4048", 0.5 + sum * 0.3]} />
      <ambientLight color="#ffe6c8" intensity={0.2 + sum * 0.2} />
      {/* TV lights on stands: warm-white keys on the table (left one casts the shadows) */}
      <Spot p={[-2.85, 2.15, 0.05]} target={[0.4, 0.9, -1.5]} color="#fff1d8" intensity={10} distance={9} angle={0.5} penumbra={0.55} decay={1.2} shadow />
      <Spot p={[3.1, 2.15, -0.05]} target={[0.3, 0.95, -1.5]} color="#ffe8cc" intensity={6.5} distance={9} angle={0.5} penumbra={0.6} decay={1.2} />
      {/* fluorescent ceiling + a wash on the curtain */}
      <pointLight position={[0.3, 2.3, 2.0]} color="#f2f6ff" intensity={1.8} distance={7} decay={1.2} />
      <pointLight position={[0.3, 2.3, 4.4]} color="#f2f6ff" intensity={1.3} distance={6} decay={1.2} />
      <pointLight position={[0.4, 2.7, -1.7]} color="#fff0d8" intensity={2.4} distance={4} decay={1.2} />
      {/* camera flash lights (fixed count so shaders never recompile) */}
      {lights.map((l, j) => (
        <pointLight key={j} position={l.p} color="#e8f0ff" intensity={l.k * 16} distance={8} decay={1.5} />
      ))}

      <Shell />
      <Backdrop frame={frame} />
      <HeadTable />
      <Podium />
      <Rows />
      <TVCamera p={[0, 0, 4.7]} rotY={Math.PI + 0.05} frame={frame} />
      <TVCamera p={[-2.45, 0, 3.75]} rotY={Math.PI - 0.5} frame={frame} />
      <TVLight p={[-2.85, 0, 0.05]} aim={[0.4, 0.9, -1.5]} />
      <TVLight p={[3.1, 0, -0.05]} aim={[0.3, 0.95, -1.5]} />
      <Cables />
      <Plant p={[-3.3, 0, -2.2]} />
      <Plant p={[3.35, 0, -2.2]} />
      {active.map((a, i) => (
        <FlashBurst key={i} p={a.p} k={a.k} />
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ shell
const Shell: React.FC = () => {
  const depth = REAR_Z - BACK_Z;
  const midZ = (REAR_Z + BACK_Z) / 2;
  const up = toon(C.wallUp, rep(wallpaperTex("b2_hotelwall", "#efe0c0", "#e2cfa6", "#c98a4a"), 2, 2));
  const panel = toon(C.panel, rep(plankTex("#a06a40", "b2_pressPanel"), 1, 1));
  const PANEL_H = 1.0;
  const upH = WALL_H - PANEL_H;
  return (
    <group>
      <mesh
        geometry={planeUV(SIDE_X * 2, depth)}
        material={toon("#ffffff", rep(carpetTex(), 1 / 0.8, 1 / 0.8))}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, midZ]}
        receiveShadow
      />
      {/* side walls + rear wall: panelled lower part, wallpaper above */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh geometry={planeUV(depth, upH)} material={up} position={[s * SIDE_X, PANEL_H + upH / 2, midZ]} rotation={[0, -s * (Math.PI / 2), 0]} receiveShadow />
          <mesh geometry={planeUV(depth, PANEL_H)} material={panel} position={[s * SIDE_X, PANEL_H / 2, midZ]} rotation={[0, -s * (Math.PI / 2), 0]} receiveShadow />
          <M p={[s * (SIDE_X - 0.03), PANEL_H, midZ]} s={[0.06, 0.05, depth]} c="#5a3420" ink={false} cast={false} />
          {/* framed art + sconces */}
          {[0.4, 3.4].map((z, i) => (
            <group key={z} position={[s * (SIDE_X - 0.02), 1.75, z]} rotation={[0, -s * (Math.PI / 2), 0]}>
              <M p={[0, 0, 0]} s={[0.86, 0.66, 0.04]} c="#c9a24a" ink={1.5} cast={false} />
              <mesh position={[0, 0, 0.025]}>
                <planeGeometry args={[0.74, 0.54]} />
                <primitive object={toon("#ffffff", hotelArtTex(i + (s > 0 ? 1 : 0)))} attach="material" />
              </mesh>
            </group>
          ))}
          {[1.9, 4.8].map((z) => (
            <group key={z} position={[s * (SIDE_X - 0.08), 2.25, z]}>
              <M g="cyl" p={[0, 0, 0]} s={[0.16, 0.18, 0.16]} c="#f3e6c8" ink={1.5} cast={false} />
              <mesh position={[0, 0.0, 0]} scale={[0.14, 0.16, 0.14]}>
                <cylinderGeometry args={[0.5, 0.5, 1, 12, 1, true]} />
                <primitive object={glow("#ffe2b0", 1.4)} attach="material" />
              </mesh>
              <GlowSprite p={[0, 0.05, 0]} size={0.7} color="#ffd8a0" opacity={0.35} />
            </group>
          ))}
        </group>
      ))}
      <mesh geometry={planeUV(SIDE_X * 2, upH)} material={up} position={[0, PANEL_H + upH / 2, REAR_Z]} rotation={[0, Math.PI, 0]} receiveShadow />
      <mesh geometry={planeUV(SIDE_X * 2, PANEL_H)} material={panel} position={[0, PANEL_H / 2, REAR_Z]} rotation={[0, Math.PI, 0]} receiveShadow />
      <mesh geometry={planeUV(SIDE_X * 2, WALL_H)} material={toon("#1a2a5a")} position={[0, WALL_H / 2, BACK_Z]} />
      {/* rear double doors + clock + exit sign */}
      <group position={[1.6, 0, REAR_Z - 0.03]} rotation={[0, Math.PI, 0]}>
        <M p={[0, 1.1, 0]} s={[1.5, 2.2, 0.06]} c="#5a3420" ink={2} cast={false} />
        {[-0.36, 0.36].map((x) => (
          <group key={x}>
            <M g={boxUV(0.68, 2.08, 0.05)} p={[x, 1.06, 0.03]} mat={toon("#9a6a40", rep(plankTex("#a8744a", "b2_doorwood"), 1, 1))} ink={1.5} cast={false} />
            <M p={[x * 0.6, 1.05, 0.08]} s={[0.4, 0.05, 0.05]} c="#d9d4c4" ink={1.5} cast={false} />
            <M p={[x, 1.6, 0.06]} s={[0.22, 0.3, 0.01]} c="#cfe0ea" ink={1} cast={false} />
          </group>
        ))}
        <mesh position={[0, 2.42, 0.03]}>
          <planeGeometry args={[0.36, 0.18]} />
          <primitive object={glow("#ffffff", 1.6, exitTex())} attach="material" />
        </mesh>
      </group>
      <group position={[-1.4, 2.35, REAR_Z - 0.03]} rotation={[0, Math.PI, 0]}>
        <M g="cyl" r={[Math.PI / 2, 0, 0]} s={[0.46, 0.05, 0.46]} c="#2a2228" ink={2} cast={false} />
        <mesh position={[0, 0, 0.03]}>
          <circleGeometry args={[0.2, 28]} />
          <primitive object={toon("#ffffff", clockFaceTex())} attach="material" />
        </mesh>
      </group>
      {/* drop ceiling + fluorescent panels */}
      <mesh geometry={planeUV(SIDE_X * 2, depth)} material={toon("#ffffff", rep(ceilingTileTex(), 1 / 1.2, 1 / 1.2))} rotation={[Math.PI / 2, 0, 0]} position={[0, WALL_H, midZ]} />
      {[-1.6, 1.6].flatMap((x) =>
        [-1.4, 1.0, 3.4].map((z) => (
          <group key={`${x}_${z}`} position={[x, WALL_H - 0.01, z]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.58, 1.18]} />
              <primitive object={glow("#f4f8ff", 1.5)} attach="material" />
            </mesh>
            <M p={[0, 0.005, 0]} s={[0.64, 0.02, 1.24]} c="#d9d4c4" ink={1} cast={false} />
          </group>
        )),
      )}
    </group>
  );
};

// ------------------------------------------------------------------ backdrop: curtain, banner
const Backdrop: React.FC<{ frame: number }> = () => {
  const [bx, by, bz] = PRESS.banner;
  return (
    <group>
      <mesh
        geometry={curtainGeo(SIDE_X * 2, WALL_H - 0.05, 26, 0.14, 0.15)}
        material={toon(C.curtain, rep(velvetTex(), SIDE_X * 2, 1), { side: THREE.DoubleSide, key: "pressCurtain" })}
        position={[0, 0, CURTAIN_Z]}
        receiveShadow
      />
      {/* pleated valance */}
      <mesh
        geometry={curtainGeo(SIDE_X * 2, 0.32, 60, 0.05)}
        material={toon("#1f3f8e", null, { side: THREE.DoubleSide, key: "pressValance" })}
        position={[0, WALL_H - 0.34, CURTAIN_Z + 0.12]}
      />
      <M p={[0, WALL_H - 0.36, CURTAIN_Z + 0.16]} s={[SIDE_X * 2, 0.04, 0.03]} c="#e8c15a" ink={1} cast={false} />
      {/* banner on cords */}
      <group position={[bx, by, bz]}>
        <M p={[0, 0, -0.01]} s={[2.96, 0.6, 0.015]} c="#d9d0b8" ink={2} />
        <mesh position={[0, 0, 0.0]} receiveShadow>
          <planeGeometry args={[2.9, 0.56]} />
          <primitive object={toon("#ffffff", bannerTex())} attach="material" />
        </mesh>
        {[-1.42, 1.42].map((x) => (
          <M key={x} g="cyl8" p={[x, 0.42, -0.02]} s={[0.008, 0.3, 0.008]} c="#d9d0b8" ink={false} cast={false} />
        ))}
      </group>
      {/* soft key wash on the banner */}
      <Pool p={[bx, by - 0.05, bz + 0.02]} w={4.2} d={1.6} color="#fff0d8" k={0.04} rotY={0} />
    </group>
  );
};

// ------------------------------------------------------------------ table, mics, cards, glasses
const DeskMic: React.FC<{ base: V3; head: V3 }> = ({ base, head }) => {
  const a = new THREE.Vector3(...base).add(new THREE.Vector3(0, 0.03, 0));
  const b = new THREE.Vector3(...head);
  const dir = b.clone().sub(a);
  const len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  const mid = a.clone().add(b).multiplyScalar(0.5);
  return (
    <group>
      <M g="cyl" p={[base[0], base[1] + 0.012, base[2]]} s={[0.13, 0.024, 0.13]} c={C.black} ink={1.5} />
      <mesh position={mid} quaternion={q} castShadow>
        <cylinderGeometry args={[0.007, 0.007, len, 8]} />
        <primitive object={toon("#9aa0a8")} attach="material" />
      </mesh>
      {/* mic body + foam ball */}
      <mesh position={b} quaternion={q} castShadow>
        <cylinderGeometry args={[0.018, 0.013, 0.12, 12]} />
        <primitive object={toon("#2a2830")} attach="material" />
      </mesh>
      <M g="sphere" p={[b.x + dir.x / len * 0.07, b.y + dir.y / len * 0.07, b.z + dir.z / len * 0.07]} s={0.06} c="#1a1820" ink={1.5} />
    </group>
  );
};

const NameCard: React.FC<{ p: V3; name: string }> = ({ p, name }) => (
  <group position={p}>
    {/* tent: front face leans back 18 degrees */}
    <mesh position={[0, 0.0, 0.0]} rotation={[-0.32, 0, 0]} castShadow>
      <planeGeometry args={[0.3, 0.1]} />
      <primitive object={toon("#ffffff", nameCardTex(name))} attach="material" />
    </mesh>
    <M p={[0, 0, -0.035]} r={[0.32, 0, 0]} s={[0.3, 0.1, 0.004]} c="#f4f0e4" ink={1} />
    <M p={[0, 0.0, 0.002]} r={[-0.32, 0, 0]} s={[0.302, 0.102, 0.002]} c="#f4f0e4" ink={1.5} cast={false} />
  </group>
);

const Glass: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <mesh position={[0, 0.06, 0]} renderOrder={4}>
      <cylinderGeometry args={[0.032, 0.027, 0.12, 16, 1, true]} />
      <primitive object={glassMat()} attach="material" />
    </mesh>
    <M g="cyl" p={[0, 0.04, 0]} s={[0.056, 0.075, 0.056]} c="#bfe2f2" ink={1} cast={false} />
    <mesh position={[0.012, 0.07, 0.03]} scale={[0.008, 0.06, 0.002]}>
      <boxGeometry args={[1, 1, 1]} />
      <primitive object={glow("#ffffff", 1.4)} attach="material" />
    </mesh>
  </group>
);
let glassCache: THREE.MeshBasicMaterial | null = null;
const glassMat = () =>
  (glassCache ??= new THREE.MeshBasicMaterial({ color: "#dff2ff", transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }));

const HeadTable: React.FC = () => {
  const { x, z, w, d } = TABLE;
  const top = PRESS_TABLE_Y;
  const skirt = toon(C.skirt, null, { side: THREE.DoubleSide, key: "pressSkirt" });
  return (
    <group>
      <group position={[x, 0, z]}>
        {/* legs hidden by the skirt; top + white cloth */}
        <M p={[0, top - 0.03, 0]} s={[w, 0.05, d]} c="#7a5a3a" ink={2} />
        <M p={[0, top + 0.004, 0]} s={[w + 0.06, 0.012, d + 0.06]} c={C.cloth} ink={2} />
        <M p={[0, top - 0.06, d / 2 + 0.035]} s={[w + 0.06, 0.12, 0.012]} c={C.cloth} ink={1.5} />
        {/* pleated skirt (front + sides) */}
        <mesh geometry={curtainGeo(w + 0.06, top - 0.1, 34, 0.025)} material={skirt} position={[0, 0.0, d / 2 + 0.045]} castShadow receiveShadow />
        {[-1, 1].map((s) => (
          <mesh
            key={s}
            geometry={curtainGeo(d + 0.06, top - 0.1, 10, 0.025)}
            material={skirt}
            position={[s * (w / 2 + 0.045), 0, 0]}
            rotation={[0, s * (Math.PI / 2), 0]}
            castShadow
          />
        ))}
        {[-1, 1].map((s) => (
          <M key={s} p={[s * (w / 2 - 0.1), (top - 0.05) / 2, -d / 2 + 0.1]} s={[0.05, top - 0.05, 0.05]} c="#5a4a3a" ink={1.5} />
        ))}
      </group>
      {/* the boys' places */}
      {(
        [
          ["STEVE", PRESS.seatSteve, PRESS.micSteve, PRESS.cardSteve],
          ["MIKE", PRESS.seatMike, PRESS.micMike, PRESS.cardMike],
        ] as const
      ).map(([name, seat, mic, card]) => (
        <group key={name}>
          <Chair p={[seat[0], 0, seat[2] - 0.02]} rotY={-Math.PI / 2} c="#d9a83a" cushion="#8a2234" />
          <DeskMic base={[mic[0] + 0.02, top + 0.01, mic[2] + 0.2]} head={mic} />
          <NameCard p={card} name={name} />
          <Glass p={[seat[0] + 0.28, top + 0.01, mic[2] + 0.1]} />
          {/* notepad + pencil */}
          <M p={[seat[0] - 0.24, top + 0.012, mic[2] + 0.02]} r={[0, 0.15, 0]} s={[0.15, 0.01, 0.21]} c="#fff6c8" ink={1} />
        </group>
      ))}
      {/* water pitcher between them */}
      <group position={[0.8, top + 0.01, -1.36]}>
        <mesh position={[0, 0.11, 0]} renderOrder={4}>
          <cylinderGeometry args={[0.055, 0.065, 0.22, 16, 1, true]} />
          <primitive object={glassMat()} attach="material" />
        </mesh>
        <M g="cyl" p={[0, 0.07, 0]} s={[0.115, 0.14, 0.115]} c="#bfe2f2" ink={1.5} cast={false} />
        <M g="torus" p={[0.075, 0.12, 0]} r={[Math.PI / 2, 0, Math.PI / 2]} s={[0.07, 0.07, 0.15]} c="#dff2ff" ink={1} cast={false} />
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ podium + mic cluster
const FLAGS: [string, string][] = [
  ["7", "#c8323c"],
  ["4", "#1f5ab8"],
  ["NEWS", "#e8a12a"],
  ["11", "#2a8a4a"],
  ["FM", "#6a3a9a"],
];

const Podium: React.FC = () => {
  const wood = toon("#6a3a1e", rep(plankTex("#7a4628", "b2_podwood"), 1, 1));
  const [px, , pz] = PODIUM;
  const mouth = new THREE.Vector3(px, 1.52, pz - 0.42);
  return (
    <group>
      <group position={[px, 0, pz]} rotation={[0, 0.18, 0]}>
        <M g={boxUV(0.66, 1.05, 0.42)} p={[0, 0.525, 0]} mat={wood} ink={2} />
        <M p={[0, 1.08, -0.02]} r={[-0.22, 0, 0]} s={[0.74, 0.05, 0.52]} c="#5a301a" ink={2} />
        <M p={[0, 0.04, 0.02]} s={[0.76, 0.08, 0.5]} c="#4a2814" ink={2} />
        {/* front panel + emblem */}
        <M p={[0, 0.58, 0.215]} s={[0.54, 0.8, 0.02]} c="#7e4a28" ink={1.5} cast={false} />
        <mesh position={[0, 0.72, 0.23]}>
          <circleGeometry args={[0.16, 28]} />
          <primitive object={toon("#ffffff", podiumPlateTex())} attach="material" />
        </mesh>
        {/* reading light */}
        <M g="cyl8" p={[0.26, 1.18, -0.2]} r={[0.6, 0, 0]} s={[0.012, 0.2, 0.012]} c="#c9a24a" ink={1} />
      </group>
      {/* cluster of station mics, all aimed at Randi's mouth */}
      {FLAGS.map(([label, col], i) => {
        const a = (i - 2) * 0.09;
        const base = new THREE.Vector3(px + a, 1.13, pz + 0.12);
        const head = new THREE.Vector3(px + a * 0.55, 1.33 + Math.abs(i - 2) * 0.025, pz - 0.08 - (i % 2) * 0.04);
        const dir = mouth.clone().sub(head).normalize();
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        const stemDir = head.clone().sub(base);
        const sq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), stemDir.clone().normalize());
        const flagP = head.clone().addScaledVector(dir, -0.06);
        return (
          <group key={i}>
            <mesh position={base.clone().add(head).multiplyScalar(0.5)} quaternion={sq}>
              <cylinderGeometry args={[0.006, 0.006, stemDir.length(), 6]} />
              <primitive object={toon("#2a2830")} attach="material" />
            </mesh>
            <mesh position={head} quaternion={q} castShadow>
              <cylinderGeometry args={[0.02, 0.016, 0.14, 12]} />
              <primitive object={toon("#2a2830")} attach="material" />
            </mesh>
            <M g="sphere" p={[head.x + dir.x * 0.08, head.y + dir.y * 0.08, head.z + dir.z * 0.08]} s={0.055} c={i === 2 ? "#3a3a44" : "#1a1820"} ink={1.5} />
            {/* flag cube */}
            <group position={flagP} quaternion={q}>
              <mesh>
                <boxGeometry args={[0.07, 0.05, 0.07]} />
                <primitive object={toon("#ffffff", micFlagTex(label, col))} attach="material" />
              </mesh>
              <mesh scale={[1.08, 1.08, 1.08]}>
                <boxGeometry args={[0.07, 0.05, 0.07]} />
                <meshBasicMaterial color="#0d0a10" side={THREE.BackSide} />
              </mesh>
            </group>
          </group>
        );
      })}
    </group>
  );
};

// ------------------------------------------------------------------ folding chairs
const FOLD_SEATS: InstItem[] = PRESS_CHAIRS.map((p) => ({ p: [p[0], PRESS_SEAT_Y - 0.02, p[2]] as V3, s: [0.42, 0.035, 0.4] as V3 }));
const FOLD_BACKS: InstItem[] = PRESS_CHAIRS.map((p) => ({ p: [p[0], 0.8, p[2] + 0.2] as V3, s: [0.4, 0.2, 0.03] as V3, r: [-0.08, 0, 0] as V3 }));
const FOLD_LEGS: InstItem[] = PRESS_CHAIRS.flatMap((p) => [
  { p: [p[0] - 0.19, 0.23, p[2] - 0.02] as V3, s: [0.025, 0.48, 0.025] as V3, r: [0.28, 0, 0] as V3 },
  { p: [p[0] + 0.19, 0.23, p[2] - 0.02] as V3, s: [0.025, 0.48, 0.025] as V3, r: [0.28, 0, 0] as V3 },
  { p: [p[0] - 0.19, 0.46, p[2] + 0.06] as V3, s: [0.025, 0.92, 0.025] as V3, r: [-0.24, 0, 0] as V3 },
  { p: [p[0] + 0.19, 0.46, p[2] + 0.06] as V3, s: [0.025, 0.92, 0.025] as V3, r: [-0.24, 0, 0] as V3 },
]);

const Rows: React.FC = () => (
  <group>
    <Inst items={FOLD_SEATS} c={C.chairSeat} ink={1.5} />
    <Inst items={FOLD_BACKS} c={C.chairSeat} ink={1.5} />
    <Inst items={FOLD_LEGS} c={C.chairMetal} ink={1} />
  </group>
);

// ------------------------------------------------------------------ TV camera on a tripod
const TVCamera: React.FC<{ p: V3; rotY: number; frame: number }> = ({ p, rotY, frame }) => {
  const tally = Math.floor(frame / 20) % 6 !== 5; // steady red, a blink now and then
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {/* tripod + dolly */}
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        return (
          <group key={i}>
            <M p={[Math.cos(a) * 0.22, 0.62, Math.sin(a) * 0.22]} r={[Math.sin(a) * 0.32, 0, -Math.cos(a) * 0.32]} s={[0.035, 1.28, 0.035]} c={C.steel} ink={1.5} />
            <M p={[Math.cos(a) * 0.36, 0.04, Math.sin(a) * 0.36]} r={[0, -a, 0]} s={[0.36, 0.04, 0.05]} c="#3a3d44" ink={1.5} />
            <M g="sphere" p={[Math.cos(a) * 0.52, 0.04, Math.sin(a) * 0.52]} s={0.07} c={C.black} ink={1.5} />
          </group>
        );
      })}
      <M g="cyl" p={[0, 1.26, 0]} s={[0.16, 0.08, 0.16]} c="#3a3d44" ink={1.5} />
      {/* body: lens toward -Z (local) */}
      <group position={[0, 1.48, 0]}>
        <M p={[0, 0, 0.05]} s={[0.3, 0.32, 0.52]} c="#d9d4c4" ink={2} />
        <M p={[0, 0.0, 0.33]} s={[0.26, 0.26, 0.06]} c="#3a3d44" ink={1.5} />
        <M g="cyl" p={[0, -0.01, -0.33]} r={[Math.PI / 2, 0, 0]} s={[0.17, 0.28, 0.17]} c={C.black} ink={2} />
        <M g="cyl" p={[0, -0.01, -0.48]} r={[Math.PI / 2, 0, 0]} s={[0.21, 0.06, 0.21]} c="#2a2830" ink={1.5} />
        <mesh position={[0, -0.01, -0.512]} rotation={[Math.PI, 0, 0]}>
          <circleGeometry args={[0.085, 20]} />
          <primitive object={glow("#3a5aa0", 0.7)} attach="material" />
        </mesh>
        {/* viewfinder hood + handles */}
        <M p={[0, 0.24, 0.12]} s={[0.22, 0.16, 0.26]} c="#3a3d44" ink={1.5} />
        <M p={[0, 0.25, 0.26]} s={[0.18, 0.12, 0.02]} c="#1a1820" ink={1} />
        <M p={[0.22, -0.12, 0.4]} r={[0.4, 0, 0]} s={[0.03, 0.03, 0.5]} c={C.steel} ink={1} />
        <M p={[-0.22, -0.12, 0.4]} r={[0.4, 0, 0]} s={[0.03, 0.03, 0.5]} c={C.steel} ink={1} />
        {/* side stripe + tally lamp */}
        <M p={[0.152, 0.02, 0.05]} s={[0.004, 0.05, 0.4]} c="#c8323c" ink={false} />
        <M p={[-0.152, 0.02, 0.05]} s={[0.004, 0.05, 0.4]} c="#c8323c" ink={false} />
        <mesh position={[0, 0.12, -0.2]} scale={0.04}>
          <sphereGeometry args={[0.5, 10, 8]} />
          <primitive object={tally ? glow("#ff2a2a", 3) : toon("#5a1010")} attach="material" />
        </mesh>
        {tally ? <GlowSprite p={[0, 0.12, -0.21]} size={0.18} color="#ff3030" opacity={0.6} /> : null}
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ TV light on a stand
const TVLight: React.FC<{ p: V3; aim: V3 }> = ({ p, aim }) => {
  const h = 2.15;
  const yaw = Math.atan2(aim[0] - p[0], aim[2] - p[2]);
  const pitch = Math.atan2(h - aim[1], Math.hypot(aim[0] - p[0], aim[2] - p[2]));
  return (
    <group position={p}>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2;
        return <M key={i} p={[Math.cos(a) * 0.2, 0.3, Math.sin(a) * 0.2]} r={[Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55]} s={[0.025, 0.7, 0.025]} c="#2a2830" ink={1.5} />;
      })}
      <M g="cyl8" p={[0, 1.15, 0]} s={[0.03, 1.9, 0.03]} c="#2a2830" ink={1.5} />
      <group position={[0, h, 0]} rotation={[0, yaw, 0]}>
        <group rotation={[pitch, 0, 0]}>
          <M p={[0, 0, -0.05]} s={[0.28, 0.24, 0.24]} c="#3a3d44" ink={2} />
          <mesh position={[0, 0, 0.075]}>
            <planeGeometry args={[0.24, 0.2]} />
            <primitive object={glow("#fff4dc", 3.2)} attach="material" />
          </mesh>
          {/* barn doors */}
          <M p={[0, 0.15, 0.13]} r={[-0.5, 0, 0]} s={[0.28, 0.01, 0.14]} c="#2a2830" ink={1} />
          <M p={[0, -0.15, 0.13]} r={[0.5, 0, 0]} s={[0.28, 0.01, 0.14]} c="#2a2830" ink={1} />
          <M p={[0.17, 0, 0.13]} r={[0, 0.5, 0]} s={[0.01, 0.22, 0.14]} c="#2a2830" ink={1} />
          <M p={[-0.17, 0, 0.13]} r={[0, -0.5, 0]} s={[0.01, 0.22, 0.14]} c="#2a2830" ink={1} />
          <GlowSprite p={[0, 0, 0.16]} size={0.9} color="#fff0d0" opacity={0.5} />
        </group>
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ cables + plants
const CABLES: V3[][] = [
  [
    [0, 0.02, 4.7],
    [0.25, 0.02, 3.4],
    [0.25, 0.02, 2.4],
    [0.1, 0.02, 1.4],
    [0.35, 0.02, 0.2],
    [0.9, 0.02, -0.7],
  ],
  [
    [-2.45, 0.02, 3.75],
    [-2.7, 0.02, 2.4],
    [-2.5, 0.02, 1.2],
    [-2.9, 0.02, 0.05],
    [-3.6, 0.02, -0.6],
  ],
  [
    [3.1, 0.02, -0.05],
    [2.4, 0.02, -0.5],
    [2.6, 0.02, 0.6],
    [3.6, 0.02, 1.4],
  ],
  [
    [-2.85, 0.02, 0.05],
    [-2.0, 0.02, -0.3],
    [-1.4, 0.02, -0.5],
    [-1.2, 0.02, -0.75],
  ],
];

const Cables: React.FC = () => (
  <group>
    {CABLES.map((pts, i) => (
      <M
        key={i}
        g={customGeo(`b2_cable${i}`, () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), 48, 0.014, 6))}
        c="#1c1a20"
        ink={1}
        cast={false}
      />
    ))}
  </group>
);

const Plant: React.FC<{ p: V3 }> = ({ p }) => {
  const leaves = useMemo(() => {
    const out: { p: V3; r: V3 }[] = [];
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4;
      const y = 0.75 + (i / 22) * 1.05;
      const rr = 0.18 + Math.sin(i * 1.7) * 0.08;
      out.push({ p: [Math.cos(a) * rr, y, Math.sin(a) * rr], r: [0.6 * Math.sin(a), a, 0.6 * Math.cos(a)] });
    }
    return out;
  }, []);
  return (
    <group position={p}>
      <M g="cyl" p={[0, 0.22, 0]} s={[0.42, 0.44, 0.42]} c="#c8823a" ink={2} />
      <M g="cyl" p={[0, 0.43, 0]} s={[0.44, 0.03, 0.44]} c="#a8622a" ink={1.5} />
      <M g="cyl8" p={[0, 0.9, 0]} s={[0.04, 1.0, 0.04]} c="#5a3a22" ink={1.5} />
      {leaves.map((l, i) => (
        <M key={i} g="sphere" p={l.p} r={l.r} s={[0.26, 0.06, 0.13]} c={i % 3 ? "#3f8a4a" : "#5aa85a"} ink={1.5} />
      ))}
    </group>
  );
};
