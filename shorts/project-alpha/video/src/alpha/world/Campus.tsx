// 1979 university quad, sunny autumn afternoon. Collegiate-Gothic red-brick + limestone main building
// (central tower with a pointed stone arch, carved "UNIVERSITY", clock, crenellations) at z=-7 facing +Z,
// wide stone steps down to a plaza, a drive along X with the black limo, lawns, autumn trees, ivy, lamps.
import React, { useMemo } from "react";
import * as THREE from "three";
import { EnableShadows, M, V3, toon, glow, planeUV, boxUV, Inst, InstItem, NoCast, customGeo, gableGeo, mulberry32, inkMat } from "./toon";
import { SkyDome, Tree, Bush, GlowSprite } from "./props";
import { rep, brickTex, slabTex, grassTex, asphaltTex, canvasTex, clockFaceTex } from "./paint";
import { ashlarTex, friezeTex } from "./paintA";
import { Cumulus, WallClockA } from "./propsA";
import { Limo, Confetti, LampPost, LeafLitter, Ivy } from "./propsCampusA";
import { CAMPUS, CAMPUS_DIMS } from "./anchors";
import { EVENTS } from "../timing";

export type CampusProps = {
  frame: number;
  /** Confetti burst: true = starts at EVENTS.confetti (f96); a number = start frame. */
  confetti?: boolean | number;
  /** Limo pull-up progress 0..1 (default 1 = parked at limoTo). `false` hides the set's limo. */
  limo?: number | false;
  /** Rear door (camera side) swing 0..1. */
  limoDoor?: number;
};

const { FACADE_Z, LANDING_Y, LANDING_Z0, STEP_H, STEP_D, STEPS, PLAZA_Z1, ROAD_Y, ROAD_Z1 } = CAMPUS_DIMS;
const TOWER_W = 6.4;
const TOWER_H = 18.2;
const WING_Z = FACADE_Z - 0.4;
const WING_X1 = 17;
const WING_H = 11;
const BRICK = "#ffffff"; // brickTex is pre-coloured
const LIME = "#efe4c8";
const LIME_D = "#d9cba8";
const SLATE = "#5a6478";
const SKIN = 0.9; // tower front skin thickness (arch recess depth)

/** Tower front skin: a TOWER_W x TOWER_H slab with the pointed-arch opening (base at LANDING_Y). Extrudes +Z. */
const towerSkinGeo = (archW: number, archHs: number) =>
  customGeo(`towerSkin_${archW}_${archHs}`, () => {
    const s = new THREE.Shape();
    s.moveTo(-TOWER_W / 2, 0);
    s.lineTo(TOWER_W / 2, 0);
    s.lineTo(TOWER_W / 2, TOWER_H);
    s.lineTo(-TOWER_W / 2, TOWER_H);
    s.closePath();
    const hole = new THREE.Path(archShape(archW, archHs).getPoints(24).map((v) => new THREE.Vector2(v.x, v.y + LANDING_Y)));
    s.holes.push(hole);
    return new THREE.ExtrudeGeometry(s, { depth: SKIN, bevelEnabled: false, curveSegments: 12 });
  });

export const Campus: React.FC<CampusProps> = ({ frame, confetti, limo = 1, limoDoor = 0 }) => {
  const cStart = confetti === undefined || confetti === false ? null : confetti === true ? EVENTS.confetti : confetti;
  return (
    <group>
      <EnableShadows />
      <color attach="background" args={["#8fd0ff"]} />
      <fog attach="fog" args={["#cfe6f4", 45, 170]} />
      <SkyDome top="#3f9cf2" horizon="#d4eefc" bottom="#d4eefc" radius={190} />
      <NoCast>
        <Cumulus seed={1979} count={12} y={34} dist={150} />
      </NoCast>
      <hemisphereLight args={["#eaf4ff", "#9a7a4a", 1.25]} />
      <ambientLight color="#fff0d8" intensity={0.3} />
      <Sun />
      <pointLight position={[0, 3.2, -6.2]} color="#ffe2b0" intensity={2.2} distance={6} decay={1.3} />

      <Ground />
      <Building frame={frame} />
      <StepsAndPlaza />
      <Landscape />
      <MonumentSign />
      {limo !== false ? <Limo progress={limo} doorOpen={limoDoor} /> : null}
      {cStart !== null && frame >= cStart ? <Confetti t={frame - cStart} /> : null}
    </group>
  );
};

// ------------------------------------------------------------------ light
const Sun: React.FC = () => {
  const light = useMemo(() => {
    const l = new THREE.DirectionalLight("#ffe9c4", 2.7);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    const c = l.shadow.camera;
    c.left = -20;
    c.right = 20;
    c.top = 20;
    c.bottom = -20;
    c.near = 1;
    c.far = 90;
    l.shadow.bias = -0.0006;
    l.shadow.normalBias = 0.03;
    return l;
  }, []);
  return (
    <>
      <primitive object={light} position={[16, 22, 26]} />
      <primitive object={light.target} position={[0, 0, -4]} />
    </>
  );
};

// ------------------------------------------------------------------ textures
const slateTex = () =>
  canvasTex("slateA", 256, 256, (c, w, h) => {
    c.fillStyle = "#3a4050";
    c.fillRect(0, 0, w, h);
    const r = mulberry32(17);
    const rows = 10;
    const rh = h / rows;
    for (let j = 0; j < rows; j++) {
      const off = j % 2 ? 16 : 0;
      for (let x = -32 + off; x < w; x += 32) {
        const v = 0.85 + r() * 0.3;
        c.fillStyle = `rgb(${110 * v},${122 * v},${145 * v})`;
        c.fillRect(x + 1, j * rh + 1, 30, rh - 2);
        c.fillStyle = "rgba(255,255,255,0.12)";
        c.fillRect(x + 1, j * rh + rh - 4, 30, 2);
      }
    }
  });

/** Pointed-arch leaded window (alpha outside the arch). warm = lit interior, else sky reflection. */
const gothicWinTex = (warm: boolean) =>
  canvasTex(
    warm ? "gothWinWarmA" : "gothWinSkyA",
    128,
    256,
    (c, w, h) => {
      c.clearRect(0, 0, w, h);
      const spring = h * 0.42;
      c.save();
      c.beginPath();
      c.moveTo(0, h);
      c.lineTo(0, spring);
      c.arc(w, spring, w, Math.PI, Math.PI + Math.PI / 3);
      c.arc(0, spring, w, -Math.PI / 3, 0);
      c.lineTo(w, h);
      c.closePath();
      c.clip();
      const g = c.createLinearGradient(0, 0, w, h);
      if (warm) {
        g.addColorStop(0, "#ffe9a8");
        g.addColorStop(1, "#ffb860");
      } else {
        g.addColorStop(0, "#d8f0ff");
        g.addColorStop(0.45, "#7ab8e8");
        g.addColorStop(1, "#3a6aa8");
      }
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      // reflection streak
      c.fillStyle = "rgba(255,255,255,0.35)";
      c.beginPath();
      c.moveTo(w * 0.2, h);
      c.lineTo(w * 0.45, h);
      c.lineTo(w * 0.95, h * 0.2);
      c.lineTo(w * 0.75, h * 0.2);
      c.fill();
      // leading: diamond lattice + mullion + transom
      c.strokeStyle = "rgba(40,30,30,0.75)";
      c.lineWidth = 2;
      for (let k = -h; k < h * 2; k += 22) {
        c.beginPath();
        c.moveTo(0, k);
        c.lineTo(w, k + w * 0.9);
        c.moveTo(0, k + w * 0.9);
        c.lineTo(w, k);
        c.stroke();
      }
      c.fillStyle = "#e8dcc0";
      c.fillRect(w / 2 - 5, 0, 10, h);
      c.fillRect(0, spring + 10, w, 9);
      c.restore();
    },
    false,
  );

const winMatCache = new Map<string, THREE.Material>();
const winMat = (warm: boolean) => {
  const key = warm ? "w" : "s";
  let m = winMatCache.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ map: gothicWinTex(warm), alphaTest: 0.5, toneMapped: !warm, color: warm ? new THREE.Color("#ffffff").multiplyScalar(1.15) : "#ffffff" });
    winMatCache.set(key, m);
  }
  return m;
};

/** Pointed (equilateral) arch shape: span w, springing at hs above the base. */
const archShape = (w: number, hs: number) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(-w / 2, hs);
  s.absarc(w / 2, hs, w, Math.PI, Math.PI - Math.PI / 3, true);
  s.absarc(-w / 2, hs, w, Math.PI / 3, 0, true);
  s.lineTo(w / 2, 0);
  s.closePath();
  return s;
};
const archGeo = (w: number, hs: number, depth: number) =>
  customGeo(`arch_${w}_${hs}_${depth}`, () => new THREE.ExtrudeGeometry(archShape(w, hs), { depth, bevelEnabled: false, curveSegments: 10 }));
/** Arch ring (surround): outer arch minus inner arch. */
const archRingGeo = (w: number, hs: number, band: number, depth: number) =>
  customGeo(`archRing_${w}_${hs}_${band}_${depth}`, () => {
    const outer = archShape(w + band * 2, hs);
    const inner = archShape(w, hs);
    const hole = new THREE.Path(inner.getPoints(24));
    outer.holes.push(hole);
    return new THREE.ExtrudeGeometry(outer, { depth, bevelEnabled: false, curveSegments: 12 });
  });

// ------------------------------------------------------------------ ground
const Ground: React.FC = () => {
  const grass = toon("#ffffff", rep(grassTex("#7cb84e", "grassCampus"), 1 / 2, 1 / 2));
  const road = toon("#8a8c94", rep(asphaltTex("asphaltCampus", "#b8bac2"), 1 / 3, 1 / 3));
  const slab = toon("#f2e6d0", rep(slabTex(), 1 / 1.5, 1 / 1.5));
  return (
    <group>
      {/* lawns (front of the building + across the drive) */}
      <mesh geometry={planeUV(120, 60)} material={grass} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, -28]} receiveShadow />
      <mesh geometry={planeUV(120, 60)} material={grass} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, ROAD_Z1 + 30]} receiveShadow />
      {/* drive */}
      <mesh geometry={planeUV(120, ROAD_Z1 - PLAZA_Z1)} material={road} rotation={[-Math.PI / 2, 0, 0]} position={[0, ROAD_Y, (ROAD_Z1 + PLAZA_Z1) / 2]} receiveShadow />
      <M p={[0, ROAD_Y / 2, ROAD_Z1 + 0.08]} s={[120, -ROAD_Y + 0.02, 0.16]} c="#d9d4c8" ink={1.5} cast={false} />
      <M p={[0, ROAD_Y / 2, PLAZA_Z1 - 0.1]} s={[120, -ROAD_Y + 0.02, 0.2]} c="#d9d4c8" ink={1.5} cast={false} />
      {/* plaza */}
      <mesh geometry={planeUV(9, PLAZA_Z1 - (LANDING_Z0 + STEPS * STEP_D))} material={slab} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, (PLAZA_Z1 + LANDING_Z0 + STEPS * STEP_D) / 2]} receiveShadow />
      {/* sidewalk along the curb */}
      <mesh geometry={planeUV(120, 1.4)} material={slab} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, PLAZA_Z1 - 0.9]} receiveShadow />
      {/* sidewalk across the drive + footpaths */}
      <mesh geometry={planeUV(120, 1.6)} material={slab} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, ROAD_Z1 + 1.0]} receiveShadow />
      <mesh geometry={planeUV(2.2, 30)} material={slab} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, ROAD_Z1 + 16.6]} receiveShadow />
      {/* drop-off "bay" paint */}
      <M p={[0.8, ROAD_Y + 0.004, PLAZA_Z1 + 0.2]} s={[9, 0.004, 0.1]} c="#f2e8c8" ink={false} cast={false} />
      <LeafLitter x0={-14} x1={-3.4} z0={-6.6} z1={-1.4} n={420} seed={5} />
      <LeafLitter x0={3.4} x1={14} z0={-6.6} z1={-1.4} n={420} seed={6} />
      <LeafLitter x0={-4.4} x1={4.4} z0={-3.6} z1={-0.7} y={0.012} n={90} seed={7} />
      <LeafLitter x0={-12} x1={12} z0={-0.5} z1={4.5} y={ROAD_Y + 0.006} n={160} seed={8} />
      <LeafLitter x0={-14} x1={14} z0={4.8} z1={12} n={500} seed={9} />
    </group>
  );
};

// ------------------------------------------------------------------ building
const Building: React.FC<{ frame: number }> = ({ frame }) => {
  const brick = toon(BRICK, rep(brickTex(), 1, 1));
  const lime = toon(LIME, rep(ashlarTex(), 1 / 2, 1));
  const TD = 6; // tower depth
  const archW = 2.5;
  const archHs = 2.55;
  const archTop = LANDING_Y + archHs + archW * 0.866;
  return (
    <group>
      {/* ---------- tower: deep brick block + a 0.9 m front skin with the pointed-arch opening */}
      <mesh geometry={boxUV(TOWER_W, TOWER_H, TD - SKIN)} material={brick} position={[0, TOWER_H / 2, FACADE_Z - SKIN - (TD - SKIN) / 2]} castShadow receiveShadow />
      <mesh geometry={towerSkinGeo(archW, archHs)} material={brick} position={[0, 0, FACADE_Z - SKIN]} castShadow receiveShadow>
        <mesh geometry={towerSkinGeo(archW, archHs)} material={inkMat(2.5)} />
      </mesh>
      {/* limestone base (behind the skin) + plinth strips either side of the arch */}
      <M g={boxUV(TOWER_W + 0.1, LANDING_Y + 0.4, TD - SKIN)} p={[0, (LANDING_Y + 0.4) / 2, FACADE_Z - SKIN - (TD - SKIN) / 2]} mat={lime} ink={2} />
      {[-1, 1].map((sx) => (
        <M key={sx} g={boxUV(TOWER_W / 2 - archW / 2 - 0.4, LANDING_Y + 0.4, 0.12)} p={[sx * (TOWER_W / 4 + archW / 4 + 0.2), (LANDING_Y + 0.4) / 2, FACADE_Z + 0.04]} mat={lime} ink={2} />
      ))}
      {/* recess floor */}
      <M g={boxUV(archW + 0.1, 0.1, SKIN + 0.1)} p={[0, LANDING_Y - 0.05, FACADE_Z - SKIN / 2]} mat={lime} ink={false} />
      {[archTop + 0.5, 12.6, 15.0].map((y) => (
        <M key={y} p={[0, y, FACADE_Z + 0.06]} s={[TOWER_W + 0.14, 0.24, 0.24]} c={LIME} ink={2} />
      ))}
      {/* corner buttresses (stepped) */}
      {[-1, 1].map((sx) => (
        <group key={sx}>
          <M g={boxUV(0.7, TOWER_H - 0.2, 0.9)} p={[sx * (TOWER_W / 2 - 0.1), (TOWER_H - 0.2) / 2, FACADE_Z + 0.2]} mat={lime} ink={2.5} />
          <M g={boxUV(0.9, 4.5, 1.2)} p={[sx * (TOWER_W / 2), 2.25, FACADE_Z + 0.35]} mat={lime} ink={2.5} />
          <M p={[sx * (TOWER_W / 2), 4.65, FACADE_Z + 0.25]} r={[0.5, 0, 0]} s={[0.9, 0.3, 0.9]} c={LIME_D} ink={2} />
          {/* pinnacle turret */}
          <M g="cyl8" p={[sx * (TOWER_W / 2 - 0.1), TOWER_H + 0.9, FACADE_Z + 0.2]} s={[0.8, 1.8, 0.8]} c={LIME} ink={2.5} />
          <M g="cone8" p={[sx * (TOWER_W / 2 - 0.1), TOWER_H + 2.4, FACADE_Z + 0.2]} s={[0.95, 1.4, 0.95]} c={LIME_D} ink={2.5} />
          <M g="sphere" p={[sx * (TOWER_W / 2 - 0.1), TOWER_H + 3.15, FACADE_Z + 0.2]} s={0.22} c="#d9a63a" ink={1.5} />
          {/* rear corner turrets */}
          <M g="cyl8" p={[sx * (TOWER_W / 2 - 0.1), TOWER_H + 0.7, FACADE_Z - TD + 0.2]} s={[0.7, 1.4, 0.7]} c={LIME} ink={2} />
          <M g="cone8" p={[sx * (TOWER_W / 2 - 0.1), TOWER_H + 1.9, FACADE_Z - TD + 0.2]} s={[0.8, 1.1, 0.8]} c={LIME_D} ink={2} />
        </group>
      ))}
      {/* crenellated parapet */}
      <M p={[0, TOWER_H + 0.15, FACADE_Z - TD / 2]} s={[TOWER_W + 0.2, 0.3, TD + 0.2]} c={LIME} ink={2} />
      {Array.from({ length: 7 }).map((_, i) => (
        <M key={i} p={[-2.25 + i * 0.75, TOWER_H + 0.62, FACADE_Z + 0.02]} s={[0.42, 0.65, 0.4]} c={LIME} ink={2} />
      ))}
      {/* arch entrance: surround, reveal, doors, warm glow */}
      <group position={[0, LANDING_Y, FACADE_Z]}>
        <mesh geometry={archRingGeo(archW, archHs, 0.42, 0.3)} material={lime} castShadow>
          <mesh geometry={archRingGeo(archW, archHs, 0.42, 0.3)} material={inkMat(3)} />
        </mesh>
        <mesh geometry={archRingGeo(archW - 0.36, archHs, 0.18, 0.05)} position={[0, 0, 0.02]} material={toon(LIME_D)} />
        {/* warm hall beyond + double oak doors swung open into the recess */}
        <mesh geometry={archGeo(archW - 0.02, archHs, 0.02)} position={[0, 0, -SKIN + 0.01]} material={glow("#e8a060", 0.95)} />
        <M p={[-archW / 2 + 0.25, 1.35, -SKIN + 0.3]} r={[0, -0.85, 0]} s={[0.66, 2.7, 0.08]} c="#6a3a1e" ink={2} />
        <M p={[archW / 2 - 0.25, 1.35, -SKIN + 0.3]} r={[0, 0.85, 0]} s={[0.66, 2.7, 0.08]} c="#6a3a1e" ink={2} />
        {[-1, 1].map((sx) =>
          [0.6, 1.4, 2.2].map((y) => (
            <M key={`${sx}_${y}`} p={[sx * (archW / 2 - 0.23), y, -SKIN + 0.35]} r={[0, sx * 0.85, 0]} s={[0.6, 0.05, 0.1]} c="#2a2226" ink={false} cast={false} />
          )),
        )}
        {/* lantern inside the arch */}
        <M g="cyl8" p={[0, archHs + 1.35, -0.45]} s={[0.03, 0.7, 0.03]} c="#22222a" ink={1} />
        <M g="cyl8" p={[0, archHs + 0.8, -0.45]} s={[0.3, 0.42, 0.3]} mat={glow("#ffe2a8", 1.8)} ink={2} />
        <GlowSprite p={[0, archHs + 0.8, -0.25]} size={1.3} color="#ffd9a0" opacity={0.55} />
        <pointLight position={[0, archHs, -0.4]} color="#ffd9a0" intensity={1.5} distance={3} decay={1.5} />
      </group>
      {/* carved UNIVERSITY band */}
      <group position={[0, archTop + 1.15, FACADE_Z + 0.02]}>
        <M p={[0, 0, 0]} s={[4.6, 0.85, 0.12]} c={LIME} ink={2.5} />
        <mesh position={[0, 0, 0.065]} scale={[4.4, 0.62, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", friezeTex("UNIVERSITY", "#efe4c8", "friezeUniversity"))} attach="material" />
        </mesh>
      </group>
      {/* great window */}
      <TowerWindow y0={archTop + 2.0} />
      {/* clock */}
      <group position={[0, 13.85, FACADE_Z + 0.04]}>
        <M g="cyl" r={[Math.PI / 2, 0, 0]} s={[2.5, 0.1, 2.5]} c={LIME} ink={2.5} />
        <WallClockA p={[0, 0, 0.06]} r={0.95} tex={clockFaceTex("campusClock", "#1f3a5a", "#fbf4e2")} minutes={14 * 60 + 47 + frame / 1800} rim="#d9a63a" />
      </group>
      {/* belfry louvres */}
      {[-1.4, 0, 1.4].map((x) => (
        <group key={x} position={[x, 16.0, FACADE_Z + 0.01]}>
          <mesh geometry={archGeo(0.9, 0.9, 0.02)} position={[0, -0.6, 0]} material={toon("#2a1e1a")} />
          <mesh geometry={archRingGeo(0.9, 0.9, 0.14, 0.12)} position={[0, -0.6, 0]} material={lime} />
          {[0, 1, 2, 3].map((k) => (
            <M key={k} p={[0, -0.3 + k * 0.28, 0.05]} r={[0.5, 0, 0]} s={[0.86, 0.04, 0.12]} c="#5a4030" ink={false} cast={false} />
          ))}
        </group>
      ))}
      {/* ivy on the tower base */}
      <Ivy x={-2.35} z={FACADE_Z} w={1.4} h={6.5} y0={1.2} seed={2} autumn={0.5} />
      <Ivy x={2.45} z={FACADE_Z} w={1.2} h={5.2} y0={1.2} seed={3} autumn={0.6} />

      {/* ---------- wings */}
      {[-1, 1].map((sx) => (
        <Wing key={sx} sx={sx as 1 | -1} />
      ))}
      {/* far buildings framing the quad (left/right, turning toward the camera) */}
      <NoCast>
        <SideHall x={-25} rotY={Math.PI / 2} />
        <SideHall x={25} rotY={-Math.PI / 2} />
        {/* distant chapel spire + science hall dome beyond the roofs */}
        <M g={boxUV(4, 16, 4)} p={[-12, 8, -26]} mat={brick} ink={2} />
        <M g="cone8" p={[-12, 20, -26]} s={[4.2, 8, 4.2]} c={SLATE} ink={2} />
        <M g="sphere" p={[13, 14, -28]} s={[8, 7, 8]} c="#8ab89a" ink={2} />
        <M g={boxUV(10, 12, 10)} p={[13, 6, -28]} mat={lime} ink={2} />
      </NoCast>
    </group>
  );
};

const TowerWindow: React.FC<{ y0: number }> = ({ y0 }) => {
  const lime = toon(LIME, rep(ashlarTex(), 1 / 2, 1));
  const w = 2.4;
  const hs = 2.6;
  return (
    <group position={[0, y0, FACADE_Z + 0.01]}>
      <mesh geometry={archRingGeo(w, hs, 0.3, 0.22)} material={lime} castShadow />
      {[-0.6, 0.6].map((x) => (
        <mesh key={x} position={[x, (hs + 1.0) / 2 + 0.05, 0.02]} scale={[1.1, hs + 1.0, 1]} material={winMat(false)}>
          <planeGeometry args={[1, 1]} />
        </mesh>
      ))}
      <mesh geometry={archGeo(w, hs, 0.01)} position={[0, 0, -0.01]} material={toon("#2a3a5a")} />
      <M p={[0, hs / 2 + 0.3, 0.06]} s={[0.12, hs + 0.6, 0.1]} c={LIME} ink={1.5} />
      {/* rose (round tracery) at the top */}
      <M g="torus" p={[0, hs + 1.25, 0.06]} s={[0.9, 0.9, 1.2]} c={LIME} ink={1.5} />
      <M p={[0, -0.12, 0.12]} s={[w + 0.7, 0.18, 0.3]} c={LIME} ink={2} />
    </group>
  );
};

const Wing: React.FC<{ sx: 1 | -1 }> = ({ sx }) => {
  const brick = toon(BRICK, rep(brickTex(), 1, 1));
  const lime = toon(LIME, rep(ashlarTex(), 1 / 2, 1));
  const x0 = TOWER_W / 2;
  const len = WING_X1 - x0;
  const cx = sx * (x0 + len / 2);
  const D = 9;
  const winX = [5.2, 7.7, 10.2, 12.7, 15.2];
  const roofH = 4.2;
  const roof = toon("#ffffff", rep(slateTex(), 1 / 2.5, 1 / 2.5));
  return (
    <group>
      <mesh geometry={boxUV(len, WING_H, D)} material={brick} position={[cx, WING_H / 2, WING_Z - D / 2]} castShadow receiveShadow />
      <M g={boxUV(len + 0.1, 1.1, D + 0.1)} p={[cx, 0.55, WING_Z - D / 2]} mat={lime} ink={2} />
      {[4.6, 8.0, WING_H - 0.2].map((y) => (
        <M key={y} p={[cx, y, WING_Z + 0.05]} s={[len, 0.22, 0.2]} c={LIME} ink={2} />
      ))}
      {/* roof (gable along X) + parapet gable end */}
      <mesh geometry={gableGeo(D + 0.6, roofH, len)} material={roof} position={[sx > 0 ? x0 : -x0, WING_H, WING_Z - D / 2]} rotation={[0, (sx > 0 ? -1 : 1) * Math.PI / 2, 0]} castShadow>
        <mesh geometry={gableGeo(D + 0.6, roofH, len)} material={inkMat(2)} />
      </mesh>
      {/* windows: ground, first, second floor */}
      {winX.map((wx, i) =>
        [1.6, 5.1, 8.4].map((y, j) => {
          const x = sx * wx;
          const warm = (i * 3 + j * 5 + (sx > 0 ? 1 : 0)) % 4 === 0;
          const h = j === 2 ? 1.9 : 2.5;
          return (
            <group key={`${i}_${j}`} position={[x, y, WING_Z + 0.01]}>
              <mesh geometry={archRingGeo(1.05, h * 0.62, 0.16, 0.12)} material={lime} />
              <mesh position={[0, (h * 0.62 + 0.9) / 2, 0.015]} scale={[1.05, h * 0.62 + 0.9, 1]} material={winMat(warm)}>
                <planeGeometry args={[1, 1]} />
              </mesh>
              <M p={[0, -0.06, 0.08]} s={[1.4, 0.12, 0.2]} c={LIME} ink={1.5} cast={false} />
            </group>
          );
        }),
      )}
      {/* dormers */}
      {[6.5, 11.4, 14.6].map((wx) => (
        <group key={wx} position={[sx * wx, WING_H + 0.9, WING_Z - 1.3]}>
          <M g={boxUV(1.4, 1.8, 1.4)} p={[0, 0, 0]} mat={lime} ink={2} />
          <mesh geometry={gableGeo(1.6, 0.9, 1.5)} material={roof} position={[0, 0.9, 0.75]}>
            <mesh geometry={gableGeo(1.6, 0.9, 1.5)} material={inkMat(2)} />
          </mesh>
          <mesh position={[0, 0.0, 0.71]} scale={[0.8, 1.3, 1]} material={winMat(false)}>
            <planeGeometry args={[1, 1]} />
          </mesh>
        </group>
      ))}
      {/* chimney */}
      <M g={boxUV(0.9, 3.2, 0.9)} p={[sx * 9.0, WING_H + 3.4, WING_Z - 5.8]} mat={brick} ink={2} />
      {/* end pavilion with a stepped gable */}
      <M g={boxUV(3.2, WING_H + 1.6, D + 1.2)} p={[sx * (WING_X1 + 1.0), (WING_H + 1.6) / 2, WING_Z - D / 2 + 0.6]} mat={brick} ink={2.5} />
      <mesh geometry={gableGeo(3.4, 3.2, D + 1.4)} material={lime} position={[sx * (WING_X1 + 1.0), WING_H + 1.6, WING_Z + 1.3]}>
        <mesh geometry={gableGeo(3.4, 3.2, D + 1.4)} material={inkMat(2)} />
      </mesh>
      <mesh position={[sx * (WING_X1 + 1.0), 6.8, WING_Z + 1.22]} scale={[1.5, 4.4, 1]} material={winMat(false)}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      {/* ivy patches */}
      <Ivy x={sx * 4.4} z={WING_Z} w={2.6} h={7.5} y0={1.1} seed={10 + sx} autumn={0.45} />
      <Ivy x={sx * 13.9} z={WING_Z} w={3.4} h={9} y0={1.1} seed={20 + sx} autumn={0.55} />
      <Ivy x={sx * 9.0} z={WING_Z} w={1.6} h={3.5} y0={1.1} seed={30 + sx} autumn={0.3} />
      {/* foundation hedge with orange mums */}
      {[4.4, 6.9, 9.4, 11.9, 14.4].map((hx, i) => (
        <Bush key={hx} p={[sx * hx, 0, WING_Z + 0.6]} s={0.95} c={i % 2 ? "#3f7d3a" : "#4a8a40"} flowers={i % 2 ? "#ff8a1e" : "#ffc21e"} seed={i + (sx > 0 ? 9 : 0)} />
      ))}
    </group>
  );
};

const SideHall: React.FC<{ x: number; rotY: number }> = ({ x, rotY }) => {
  const brick = toon(BRICK, rep(brickTex(), 1, 1));
  return (
    <group position={[x, 0, 2]} rotation={[0, rotY, 0]}>
      <mesh geometry={boxUV(26, 10, 8)} material={brick} position={[0, 5, -4]} />
      <mesh geometry={gableGeo(8.6, 3.6, 26)} material={toon("#ffffff", rep(slateTex(), 1 / 2.5, 1 / 2.5))} position={[13, 10, -4]} rotation={[0, -Math.PI / 2, 0]} />
      {Array.from({ length: 8 }).map((_, i) =>
        [2.2, 6.2].map((y) => (
          <mesh key={`${i}_${y}`} position={[-11 + i * 3.1, y, 0.02]} scale={[1.1, 2.4, 1]} material={winMat((i + y) % 3 === 0)}>
            <planeGeometry args={[1, 1]} />
          </mesh>
        )),
      )}
    </group>
  );
};

// ------------------------------------------------------------------ steps + plaza furniture
const StepsAndPlaza: React.FC = () => {
  const lime = toon(LIME, rep(ashlarTex(), 1 / 2, 1));
  const W = 6.0;
  const steps: InstItem[] = [];
  for (let k = 0; k < STEPS; k++) {
    // step k (0 = top). top surface at LANDING_Y - k*STEP_H
    const top = LANDING_Y - k * STEP_H;
    const zf = LANDING_Z0 + k * STEP_D; // tread k spans zf..zf+STEP_D, top at LANDING_Y - (k+1)*STEP_H
    steps.push({ p: [0, top - STEP_H / 2 - 0.0, zf + STEP_D / 2], s: [W, STEP_H, STEP_D] });
  }
  const slope = Math.atan2(LANDING_Y, (STEPS + 1) * STEP_D);
  const slopeLen = Math.hypot(LANDING_Y, (STEPS + 1) * STEP_D);
  return (
    <group>
      {/* landing */}
      <M g={boxUV(W + 0.6, LANDING_Y, LANDING_Z0 - FACADE_Z)} p={[0, LANDING_Y / 2, (FACADE_Z + LANDING_Z0) / 2]} mat={lime} ink={2} />
      {/* steps: each a block from the plaza up to its tread */}
      {steps.map((st, k) => {
        const top = LANDING_Y - (k + 1) * STEP_H;
        return <M key={k} g={boxUV(W, top, STEP_D)} p={[0, top / 2, st.p[2]]} mat={lime} ink={2} />;
      })}
      <Inst items={steps.map((st, k) => ({ p: [0, LANDING_Y - (k + 1) * STEP_H + 0.004, st.p[2] + STEP_D / 2 - 0.02], s: [W, 0.012, 0.04] }))} c="#c9b890" ink={false} cast={false} />
      {/* cheek walls with sloped coping + pedestals, urns and lamps */}
      {[-1, 1].map((sx) => (
        <group key={sx}>
          <M g={boxUV(0.45, LANDING_Y + 0.55, -FACADE_Z + LANDING_Z0)} p={[sx * (W / 2 + 0.22), (LANDING_Y + 0.55) / 2, (FACADE_Z + LANDING_Z0) / 2]} mat={lime} ink={2.5} />
          <M
            g={boxUV(0.45, 0.5, slopeLen + 0.3)}
            p={[sx * (W / 2 + 0.22), LANDING_Y / 2 + 0.3, LANDING_Z0 + (STEPS * STEP_D) / 2]}
            r={[slope, 0, 0]}
            mat={lime}
            ink={2.5}
          />
          <M g={boxUV(0.45, 0.6, STEPS * STEP_D)} p={[sx * (W / 2 + 0.22), 0.3, LANDING_Z0 + (STEPS * STEP_D) / 2]} mat={lime} ink={2} />
          <M g={boxUV(0.7, 0.95, 0.7)} p={[sx * (W / 2 + 0.22), 0.475, LANDING_Z0 + STEPS * STEP_D + 0.25]} mat={lime} ink={2.5} />
          <LampPost p={[sx * (W / 2 + 0.22), 0.95, LANDING_Z0 + STEPS * STEP_D + 0.25]} />
          {/* urns with mums on the landing corners */}
          <group position={[sx * (W / 2 + 0.22), LANDING_Y + 0.55, FACADE_Z + 0.7]}>
            <M g="cyl8" p={[0, 0.18, 0]} s={[0.36, 0.36, 0.36]} c={LIME_D} ink={2} />
            <M g="sphere" p={[0, 0.5, 0]} s={[0.55, 0.42, 0.55]} c="#e8641e" ink={2} />
          </group>
        </group>
      ))}
      {/* plaza lamp posts + benches + bike rack */}
      <LampPost p={[-4.2, 0, -1.3]} />
      <LampPost p={[4.2, 0, -1.3]} />
      <Bench p={[-3.8, 0, -3.2]} rotY={Math.PI / 2} />
      <Bench p={[3.8, 0, -3.2]} rotY={-Math.PI / 2} />
      <BikeRack p={[5.6, 0, -1.4]} />
      <TrashCan p={[-4.9, 0, -1.2]} />
    </group>
  );
};

const Bench: React.FC<{ p: V3; rotY: number }> = ({ p, rotY }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    {[-0.7, 0.7].map((x) => (
      <M key={x} p={[x, 0.22, 0]} s={[0.08, 0.44, 0.5]} c="#22222a" ink={1.5} />
    ))}
    {[-0.12, 0.0, 0.12].map((z) => (
      <M key={z} p={[0, 0.45, z]} s={[1.6, 0.04, 0.1]} c="#8a4e26" ink={1.5} />
    ))}
    {[0.62, 0.78].map((y) => (
      <M key={y} p={[0, y, -0.24]} r={[-0.15, 0, 0]} s={[1.6, 0.1, 0.04]} c="#8a4e26" ink={1.5} />
    ))}
  </group>
);

const TrashCan: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <M g="cyl8" p={[0, 0.45, 0]} s={[0.5, 0.9, 0.5]} c="#2f5a3a" ink={2} />
    <M g="cyl8" p={[0, 0.92, 0]} s={[0.56, 0.06, 0.56]} c="#22222a" ink={1.5} />
  </group>
);

const BikeRack: React.FC<{ p: V3 }> = ({ p }) => {
  const bike = (x: number, c: string, k: number) => (
    <group key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
      {[-0.5, 0.5].map((z) => (
        <M key={z} g="torus" p={[z, 0.34, 0]} s={[0.68, 0.68, 0.4]} c="#1a1418" ink={1.5} />
      ))}
      <M p={[0, 0.55, 0]} r={[0, 0, 0.15]} s={[0.9, 0.05, 0.05]} c={c} ink={1.5} />
      <M p={[-0.2, 0.45, 0]} r={[0, 0, 1.0]} s={[0.5, 0.05, 0.05]} c={c} ink={1.5} />
      <M p={[0.48, 0.62, 0]} r={[0, 0, -0.3]} s={[0.05, 0.6, 0.05]} c={c} ink={1.5} />
      <M p={[0.52, 0.92, 0]} s={[0.05, 0.05, 0.48]} c="#cfd3da" ink={1.5} />
      <M p={[-0.3, 0.78, 0]} s={[0.24, 0.06, 0.12]} c="#1a1418" ink={1.5} />
      {k ? <M p={[0.62, 0.72, 0]} s={[0.22, 0.18, 0.28]} c="#c8962c" ink={1.5} /> : null}
    </group>
  );
  return (
    <group position={p}>
      <M p={[0, 0.35, -0.05]} s={[1.9, 0.05, 0.05]} c="#cfd3da" ink={1.5} />
      {[-0.9, 0.9].map((x) => (
        <M key={x} p={[x, 0.18, -0.05]} s={[0.05, 0.36, 0.05]} c="#cfd3da" ink={1.5} />
      ))}
      {bike(-0.5, "#e8641e", 1)}
      {bike(0.35, "#2f8ac8", 0)}
    </group>
  );
};

// ------------------------------------------------------------------ landscape
const AUTUMN: string[][] = [
  ["#e8812a", "#f2a03a", "#d9632a"],
  ["#c8452e", "#e0603a", "#a8361e"],
  ["#f2b632", "#ffd04a", "#e09a2a"],
  ["#e8812a", "#c8452e", "#f2b632"],
  ["#7aa84a", "#e8a03a", "#c8a02a"],
];

const Landscape: React.FC = () => {
  const trees: { p: V3; s: number; k: number }[] = [
    { p: [-6.6, 0, -2.6], s: 1.15, k: 0 },
    { p: [-10.4, 0, -4.4], s: 1.3, k: 1 },
    { p: [-14.6, 0, -2.2], s: 1.25, k: 2 },
    { p: [6.8, 0, -2.4], s: 1.1, k: 2 },
    { p: [10.6, 0, -4.6], s: 1.35, k: 3 },
    { p: [14.8, 0, -2.0], s: 1.2, k: 1 },
    { p: [-19, 0, -4], s: 1.4, k: 4 },
    { p: [19.5, 0, -4.5], s: 1.4, k: 0 },
    { p: [9.5, 0, 8.0], s: 1.2, k: 2 },
    { p: [15, 0, 10.5], s: 1.3, k: 4 },
    { p: [-18, 0, 8.5], s: 1.35, k: 3 },
    { p: [6, 0, 17], s: 1.4, k: 0 },
    { p: [-24, 0, 13], s: 1.4, k: 1 },
    { p: [-22, 0, 4], s: 1.5, k: 2 },
    { p: [23, 0, 5], s: 1.5, k: 1 },
  ];
  return (
    <group>
      {trees.map((t, i) => (
        <Tree key={i} p={t.p} s={t.s} colors={AUTUMN[t.k]} seed={i * 7 + 3} trunk="#5a3a26" />
      ))}
      {/* falling leaves are part of the litter; low hedges along the plaza edge */}
      {[-1, 1].map((sx) =>
        [-3.2, -2.1].map((z, i) => <Bush key={`${sx}_${z}`} p={[sx * 4.9, 0, z]} s={0.75} c="#4a8a40" flowers={i ? "#ffc21e" : "#ff8a1e"} seed={i + 30 + sx} />),
      )}
      {/* lamp posts along the far sidewalk */}
      {[-9, 9].map((x) => (
        <LampPost key={x} p={[x, 0, ROAD_Z1 + 1.0]} />
      ))}
    </group>
  );
};

const signTex = () =>
  canvasTex(
    "campusSignA",
    512,
    160,
    (c, w, h) => {
      c.fillStyle = "#6a1a26";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "#d9a63a";
      c.lineWidth = 6;
      c.strokeRect(10, 10, w - 20, h - 20);
      c.fillStyle = "#f2c84a";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = `bold 80px "DejaVu Serif", serif`;
      c.fillText("UNIVERSITY", w / 2, h / 2 - 8);
      c.font = `bold 22px "DejaVu Sans", sans-serif`;
      c.fillText("★  FOUNDED  1853  ★", w / 2, h - 30);
    },
    false,
  );

const MonumentSign: React.FC = () => {
  const lime = toon(LIME, rep(ashlarTex(), 1 / 2, 1));
  const [x, , z] = CAMPUS.sign;
  return (
    <group position={[x, 0, z]} rotation={[0, 0.25, 0]}>
      <M g={boxUV(2.8, 1.1, 0.5)} p={[0, 0.55, -0.25]} mat={lime} ink={2.5} />
      <M p={[0, 1.15, -0.25]} s={[3.0, 0.12, 0.6]} c={LIME_D} ink={2} />
      <M p={[0, 0.55, 0.005]} s={[2.4, 0.78, 0.03]} c="#d9a63a" ink={1.5} />
      <mesh position={[0, 0.55, 0.024]} scale={[2.3, 0.72, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", signTex())} attach="material" />
      </mesh>
      {[-0.9, 0, 0.9].map((bx, i) => (
        <Bush key={bx} p={[bx, 0, 0.45]} s={0.5} c="#3f7d3a" flowers={["#ff8a1e", "#ffd21f", "#d8231e"][i]} seed={40 + i} />
      ))}
    </group>
  );
};
