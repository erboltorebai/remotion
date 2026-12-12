// James Randi's magician study (World B), 1980, night. Warm, mysterious den: deep red damask walls,
// walnut wainscot, bookcases, vintage magic posters, a top-hat stand, a glowing crystal ball, an escape
// artist's straitjacket + handcuffs, a moonlit window, a walnut desk with a 70s typewriter, a green banker's
// lamp and a cork board with the boys' photos. Hero props: SwivelChair (yaw) and Typewriter (typing/sheet).
// Floor y=0, back wall z=-3.0, open toward +Z. All animation is a pure function of `frame`.
import React, { useMemo } from "react";
import * as THREE from "three";
import { EnableShadows, Inst, M, Spot, V3, boxUV, clamp01, customGeo, glow, inkMat, mulberry32, planeUV, smooth, toon } from "./toon";
import { GlowSprite, Pool } from "./props";
import { booksTex, plankTex, rep } from "./paint";
import {
  boyPhotoTex,
  corkTex,
  damaskTex,
  letterTex,
  nightWindowTex,
  persianTex,
  playingCardsTex,
  posterTex,
  swirlTex,
  tuftTex,
  velvetTex,
  walnutTex,
} from "./texB";
import { curtainGeo } from "./fxB";
import { STUDY, STUDY_DESK_Y } from "./anchorsB";

export type StudyProps = {
  frame: number;
  /** Yaw of the built-in swivel chair in radians (0 = faces +Z / camera, PI = back to camera). */
  chairYaw?: number;
  /** Where the built-in chair stands: the reveal spot (s16/s17) or at the desk (s18). */
  chairAt?: "reveal" | "desk";
  /** Render the built-in chair (false if the lead places its own SwivelChair). */
  chair?: boolean;
  /** Typing clock for the built-in typewriter (frames since typing started; null/undefined = idle). */
  typing?: number | null;
  /** 0 = sheet in the typewriter, 1 = pulled out (hidden). */
  sheet?: number;
  /** Render the built-in typewriter. */
  typewriter?: boolean;
};

const BACK_Z = -3.0;
const SIDE_X = 3.4;
const FRONT_Z = 3.2;
const WALL_H = 3.1;
const WAIN_H = 1.0;

const C = {
  wall: "#a3242c",
  wood: "#5a2c1a",
  woodLight: "#7a4226",
  woodDark: "#3a1a10",
  leather: "#a8562a",
  brass: "#d9a83a",
  ceil: "#2a1414",
  felt: "#2f5a3a",
};

// ------------------------------------------------------------------ main
export const Study: React.FC<StudyProps> = ({
  frame,
  chairYaw = 0,
  chairAt = "reveal",
  chair = true,
  typing = null,
  sheet = 0,
  typewriter = true,
}) => {
  const chairP = chairAt === "desk" ? STUDY.typeSeat : STUDY.chair;
  const flick = 1 + 0.03 * Math.sin(frame * 0.37) * Math.sin(frame * 0.13);
  return (
    <group>
      <EnableShadows />
      <color attach="background" args={["#0c0608"]} />
      <fog attach="fog" args={["#140a0c", 7, 16]} />
      <hemisphereLight args={["#7a4a5a", "#2a1210", 0.42]} />
      <ambientLight color="#5a2a30" intensity={0.22} />
      {/* key: warm overhead spot on the reveal chair (the one shadow caster) */}
      <Spot
        p={[0.2, 2.95, 0.9]}
        target={[-0.5, 0.7, -1.3]}
        color="#ffd2a0"
        intensity={9}
        distance={9}
        angle={0.62}
        penumbra={0.7}
        decay={1.2}
        shadow
      />
      {/* warm fill from the camera side */}
      <pointLight position={[0.6, 1.9, 2.6]} color="#ffb48a" intensity={1.7} distance={9} decay={1.2} />
      {/* picture light on THE AMAZING */}
      <Spot p={[-0.5, 2.92, -2.55]} target={[-0.5, 1.7, -2.98]} color="#ffdca8" intensity={3.2} distance={3} angle={0.75} penumbra={0.6} decay={1.4} />
      {/* banker's lamp */}
      <pointLight position={[STUDY.lamp[0], 1.0, STUDY.lamp[2] + 0.1]} color="#ffcf88" intensity={3.2 * flick} distance={3.2} decay={1.3} />
      {/* crystal ball (purple/cyan accent) */}
      <pointLight position={[STUDY.crystal[0], STUDY.crystal[1] + 0.05, STUDY.crystal[2] + 0.1]} color="#b07aff" intensity={2.0 + 0.4 * Math.sin(frame * 0.08)} distance={2.6} decay={1.4} />
      {/* moonlight through the left window */}
      <Spot p={[-3.3, 2.3, -0.9]} target={[-1.4, 0, -0.2]} color="#8aa4ff" intensity={3} distance={6} angle={0.55} penumbra={0.7} decay={1.2} />

      <Shell />
      <Bookcase p={[-2.35, 0, BACK_Z + 0.2]} w={1.6} seed={3} />
      <Bookcase p={[SIDE_X - 0.2, 0, 0.6]} w={1.5} seed={9} rotY={-Math.PI / 2} />
      <Posters frame={frame} />
      <EscapeGear p={[0.72, 0, BACK_Z]} />
      <Window frame={frame} />
      <HatStand p={STUDY.stand} />
      <RabbitHat p={[-1.85, 0, -1.0]} frame={frame} />
      <CrystalBall frame={frame} />
      <Rug />
      <Desk />
      <DeskClutter frame={frame} />
      <CorkBoard />
      {typewriter ? <Typewriter p={STUDY.typewriter} rotY={Math.PI - 0.4} typing={typing} sheet={sheet} /> : null}
      {chair ? <SwivelChair p={chairP} yaw={chairYaw} /> : null}
    </group>
  );
};

// ------------------------------------------------------------------ shell
const WAIN_PANELS = Array.from({ length: 11 }).map((_, i) => ({ p: [-SIDE_X + 0.31 + i * 0.62, 0.52, BACK_Z + 0.05] as V3, s: [0.48, 0.6, 0.02] as V3 }));
const Shell: React.FC = () => {
  const wallT = rep(damaskTex(), 1 / 0.6, 1 / 0.6);
  const wall = toon(C.wall, wallT);
  const wain = toon(C.wood, rep(walnutTex(), 1, 1));
  const depth = FRONT_Z - BACK_Z;
  const midZ = (FRONT_Z + BACK_Z) / 2;
  const upH = WALL_H - WAIN_H;
  return (
    <group>
      <mesh
        geometry={planeUV(SIDE_X * 2, depth)}
        material={toon("#7a4428", rep(plankTex("#8a5230", "b2_studyfloor"), 1 / 1.4, 1 / 1.4))}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, midZ]}
        receiveShadow
      />
      {/* back wall */}
      <mesh geometry={planeUV(SIDE_X * 2, upH)} material={wall} position={[0, WAIN_H + upH / 2, BACK_Z]} receiveShadow />
      <M g={boxUV(SIDE_X * 2, WAIN_H, 0.04)} p={[0, WAIN_H / 2, BACK_Z + 0.02]} mat={wain} ink={false} cast={false} />
      {/* raised panels on the wainscot */}
      <Inst
        items={WAIN_PANELS}
        mat={toon(C.woodLight, rep(walnutTex(), 1, 1))}
        ink={1.5}
        cast={false}
      />
      <M p={[0, WAIN_H, BACK_Z + 0.05]} s={[SIDE_X * 2, 0.06, 0.07]} c={C.woodDark} ink={1.5} cast={false} />
      <M p={[0, WALL_H - 0.08, BACK_Z + 0.06]} s={[SIDE_X * 2, 0.16, 0.12]} c={C.woodDark} ink={1.5} cast={false} />
      <M p={[0, 0.06, BACK_Z + 0.06]} s={[SIDE_X * 2, 0.12, 0.05]} c={C.woodDark} ink={false} cast={false} />
      {/* side walls */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh
            geometry={planeUV(depth, upH)}
            material={wall}
            position={[s * SIDE_X, WAIN_H + upH / 2, midZ]}
            rotation={[0, -s * (Math.PI / 2), 0]}
            receiveShadow
          />
          <M g={boxUV(0.04, WAIN_H, depth)} p={[s * (SIDE_X - 0.02), WAIN_H / 2, midZ]} mat={wain} ink={false} cast={false} />
          <M p={[s * (SIDE_X - 0.05), WAIN_H, midZ]} s={[0.07, 0.06, depth]} c={C.woodDark} ink={false} cast={false} />
          <M p={[s * (SIDE_X - 0.06), WALL_H - 0.08, midZ]} s={[0.12, 0.16, depth]} c={C.woodDark} ink={false} cast={false} />
        </group>
      ))}
      {/* coffered ceiling */}
      <mesh geometry={planeUV(SIDE_X * 2, depth)} material={toon(C.ceil)} rotation={[Math.PI / 2, 0, 0]} position={[0, WALL_H, midZ]} />
      {[-1.7, 0, 1.7].map((x) => (
        <M key={x} p={[x, WALL_H - 0.08, midZ]} s={[0.16, 0.16, depth]} c={C.woodDark} ink={false} cast={false} />
      ))}
    </group>
  );
};

const Rug: React.FC = () => (
  <mesh position={[-0.35, 0.006, -0.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
    <planeGeometry args={[2.9, 1.95]} />
    <primitive object={toon("#ffffff", persianTex())} attach="material" />
  </mesh>
);

// ------------------------------------------------------------------ bookcase
const Bookcase: React.FC<{ p: V3; w: number; seed: number; rotY?: number }> = ({ p, w, seed, rotY = 0 }) => {
  const h = 2.55;
  const d = 0.36;
  const wood = toon(C.wood, rep(walnutTex(), 1, 1));
  const shelves = [0.12, 0.6, 1.08, 1.56, 2.04];
  const r = mulberry32(seed);
  const books = booksTex();
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <M g={boxUV(w, h, 0.03)} p={[0, h / 2, -d / 2 + 0.015]} mat={toon(C.woodDark)} ink={false} cast={false} />
      {[-1, 1].map((s) => (
        <M key={s} g={boxUV(0.05, h, d)} p={[(s * (w - 0.05)) / 2, h / 2, 0]} mat={wood} ink={2} />
      ))}
      {w > 1.2 ? <M g={boxUV(0.04, h - 0.1, d - 0.02)} p={[0, h / 2, 0]} mat={wood} ink={2} /> : null}
      <M g={boxUV(w + 0.12, 0.12, d + 0.08)} p={[0, h + 0.06, 0.02]} mat={wood} ink={2} />
      {shelves.map((y, i) => (
        <group key={i}>
          <M g={boxUV(w - 0.06, 0.035, d - 0.02)} p={[0, y, 0]} mat={wood} ink={1.5} cast={false} />
          {i < shelves.length - 1
            ? [-1, 1].map((side) => {
                const bw = w / 2 - 0.1 - (r() < 0.4 ? 0.18 : 0);
                const tex = rep(books, bw / 1.0, 1, r(), 0);
                return (
                  <mesh key={side} position={[side * (w / 4 - 0.01) - (side < 0 ? 0 : 0), y + 0.02 + 0.17, 0.05]} receiveShadow>
                    <planeGeometry args={[bw, 0.34]} />
                    <primitive object={toon("#ffffff", tex)} attach="material" />
                  </mesh>
                );
              })
            : null}
        </group>
      ))}
      {/* a few loose objects: a leaning book, a small globe, a brass candlestick */}
      <M p={[w / 2 - 0.2, 1.08 + 0.15, 0.05]} r={[0, 0, 0.35]} s={[0.05, 0.28, 0.2]} c="#2e4a7a" ink={1.5} />
      <group position={[-w / 2 + 0.25, 1.56 + 0.02, 0.02]}>
        <M g="cyl" p={[0, 0.04, 0]} s={[0.09, 0.06, 0.09]} c={C.brass} ink={1.5} />
        <M g="sphere" p={[0, 0.17, 0]} s={0.2} c="#3a7a8a" ink={1.5} />
        <M g="torus" p={[0, 0.17, 0]} r={[0, 0, 0.4]} s={0.22} c={C.brass} ink={1} />
      </group>
      <group position={[w / 2 - 0.25, 2.04 + 0.02, 0.04]}>
        <M g="cyl" p={[0, 0.02, 0]} s={[0.08, 0.03, 0.08]} c={C.brass} ink={1.5} />
        <M g="cyl" p={[0, 0.1, 0]} s={[0.025, 0.16, 0.025]} c={C.brass} ink={1.5} />
        <M g="cyl" p={[0, 0.22, 0]} s={[0.03, 0.1, 0.03]} c="#f3ead2" ink={1.5} />
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ posters + frames
const Framed: React.FC<{ p: V3; w: number; h: number; tex: THREE.Texture; rotY?: number; frameC?: string }> = ({
  p,
  w,
  h,
  tex,
  rotY = 0,
  frameC = C.brass,
}) => {
  const b = 0.06;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <M p={[0, h / 2 + b / 2, 0.02]} s={[w + b * 2, b, 0.05]} c={frameC} ink={2} cast={false} />
      <M p={[0, -h / 2 - b / 2, 0.02]} s={[w + b * 2, b, 0.05]} c={frameC} ink={2} cast={false} />
      <M p={[w / 2 + b / 2, 0, 0.02]} s={[b, h, 0.05]} c={frameC} ink={2} cast={false} />
      <M p={[-w / 2 - b / 2, 0, 0.02]} s={[b, h, 0.05]} c={frameC} ink={2} cast={false} />
      <mesh position={[0, 0, 0.012]} receiveShadow>
        <planeGeometry args={[w, h]} />
        <primitive object={toon("#ffffff", tex)} attach="material" />
      </mesh>
    </group>
  );
};

const Posters: React.FC<{ frame: number }> = () => (
  <group>
    <Framed p={[STUDY.poster[0], STUDY.poster[1], BACK_Z]} w={1.04} h={1.46} tex={posterTex("amazing")} />
    {/* brass picture light */}
    <group position={[STUDY.poster[0], STUDY.poster[1] + 0.86, BACK_Z + 0.12]}>
      <M g="cyl" r={[0, 0, Math.PI / 2]} s={[0.07, 0.62, 0.07]} c={C.brass} ink={1.5} cast={false} />
      <mesh position={[0, -0.03, 0.01]} scale={[0.56, 0.02, 0.02]}>
        <boxGeometry args={[1, 1, 1]} />
        <primitive object={glow("#ffe6b0", 2.2)} attach="material" />
      </mesh>
      <M p={[0, 0.05, -0.06]} s={[0.04, 0.12, 0.04]} c={C.brass} ink={1.5} cast={false} />
    </group>
    <Pool p={[STUDY.poster[0], STUDY.poster[1] + 0.35, BACK_Z + 0.015]} w={1.5} d={1.1} color="#ffd8a0" k={0.05} />
    <Framed p={[0.72, 2.3, BACK_Z]} w={0.56} h={0.79} tex={posterTex("sawn")} frameC="#3a1a10" />
    <Framed p={[3.0, 1.95, BACK_Z]} w={0.62} h={0.87} tex={posterTex("presto")} frameC="#3a1a10" />
    <Framed p={[-SIDE_X, 1.9, 1.15]} w={0.66} h={0.93} tex={posterTex("escape")} rotY={Math.PI / 2} />
  </group>
);

// ------------------------------------------------------------------ escape gear on hooks
const EscapeGear: React.FC<{ p: V3 }> = ({ p }) => {
  const canvas = "#e9dfc4";
  const strap = "#7a4a26";
  return (
    <group position={[p[0], 0, p[2] + 0.06]}>
      {/* hook rail */}
      <M p={[0, 1.78, 0.0]} s={[0.62, 0.06, 0.04]} c={C.woodDark} ink={1.5} cast={false} />
      {[-0.2, 0.2].map((x) => (
        <M key={x} g="cyl8" p={[x, 1.76, 0.05]} r={[Math.PI / 2, 0, 0]} s={[0.025, 0.08, 0.025]} c={C.brass} ink={1.5} cast={false} />
      ))}
      {/* straitjacket hanging from the left hook */}
      <group position={[-0.12, 1.15, 0.1]}>
        <M p={[0, 0.3, 0]} s={[0.36, 0.56, 0.1]} c={canvas} ink={2} />
        <M p={[0, 0.6, 0.01]} s={[0.16, 0.06, 0.08]} c={canvas} ink={2} />
        {/* sleeves crossed in front */}
        <M p={[0, 0.22, 0.07]} r={[0, 0, 0.55]} s={[0.46, 0.09, 0.07]} c="#ddd2b2" ink={2} />
        <M p={[0, 0.22, 0.08]} r={[0, 0, -0.55]} s={[0.46, 0.09, 0.07]} c="#ddd2b2" ink={2} />
        {/* straps + buckles */}
        {[0.42, 0.06].map((y) => (
          <group key={y}>
            <M p={[0, y, 0.06]} s={[0.38, 0.035, 0.02]} c={strap} ink={1.5} />
            <M p={[0.1, y, 0.075]} s={[0.04, 0.05, 0.01]} c={C.brass} ink={1} />
          </group>
        ))}
        <M p={[0, -0.12, 0]} s={[0.04, 0.24, 0.02]} c={strap} ink={1.5} />
      </group>
      {/* handcuffs on the right hook */}
      <group position={[0.2, 1.6, 0.08]}>
        <M g="torus" p={[0, 0, 0]} s={[0.12, 0.12, 0.3]} c="#c9ced6" ink={1.5} />
        <M g="torus" p={[0.02, -0.2, 0.01]} r={[0, 0, 0.3]} s={[0.12, 0.12, 0.3]} c="#c9ced6" ink={1.5} />
        {[0, 1, 2].map((i) => (
          <M key={i} g="torus" p={[0.01, -0.07 - i * 0.03, 0]} r={[0, i % 2 ? Math.PI / 2 : 0, 0]} s={0.035} c="#aab0ba" ink={1} />
        ))}
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ window (left wall)
const Window: React.FC<{ frame: number }> = () => {
  const z = -1.0;
  const x = -SIDE_X + 0.01;
  const w = 1.0;
  const h = 1.5;
  const y = 1.75;
  return (
    <group>
      <mesh position={[x + 0.01, y, z]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[w, h]} />
        <primitive object={glow("#ffffff", 1.15, nightWindowTex())} attach="material" />
      </mesh>
      {/* mullions + frame */}
      <group position={[x + 0.04, y, z]} rotation={[0, Math.PI / 2, 0]}>
        <M p={[0, 0, 0]} s={[0.04, h, 0.04]} c="#e8dcc0" ink={1.5} cast={false} />
        <M p={[0, 0.15, 0]} s={[w, 0.04, 0.04]} c="#e8dcc0" ink={1.5} cast={false} />
        <M p={[0, h / 2 + 0.04, 0]} s={[w + 0.16, 0.08, 0.06]} c="#e8dcc0" ink={1.5} cast={false} />
        <M p={[0, -h / 2 - 0.04, 0.03]} s={[w + 0.2, 0.06, 0.14]} c="#e8dcc0" ink={1.5} cast={false} />
        <M p={[w / 2 + 0.04, 0, 0]} s={[0.08, h, 0.06]} c="#e8dcc0" ink={1.5} cast={false} />
        <M p={[-w / 2 - 0.04, 0, 0]} s={[0.08, h, 0.06]} c="#e8dcc0" ink={1.5} cast={false} />
      </group>
      {/* velvet drapes, tied back */}
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          geometry={curtainGeo(0.62, 2.75, 3, 0.09, 0.3, 0.55, 0.42)}
          material={toon("#5a1a5a", rep(velvetTex(), 1, 1), { side: THREE.DoubleSide, key: "studydrape" })}
          position={[x + 0.12, 0.05, z + s * 0.74]}
          rotation={[0, Math.PI / 2, 0]}
          castShadow
          receiveShadow
        />
      ))}
      <M g="cyl" p={[x + 0.14, 2.86, z]} r={[Math.PI / 2, 0, 0]} s={[0.04, 2.0, 0.04]} c={C.brass} ink={1.5} cast={false} />
      {/* moonlight patch on the floor */}
      <Pool p={[-2.1, 0.012, -0.55]} w={1.6} d={1.0} color="#6f86ff" k={0.08} rotY={0.5} />
    </group>
  );
};

// ------------------------------------------------------------------ hat stand, rabbit hat, floor lamp
const TopHat: React.FC<{ p: V3; r?: V3; s?: number }> = ({ p, r, s = 1 }) => (
  <group position={p} rotation={r} scale={s}>
    <M g="cyl" p={[0, 0.008, 0]} s={[0.36, 0.016, 0.36]} c="#1a1620" ink={2} />
    <M g="cyl" p={[0, 0.1, 0]} s={[0.21, 0.18, 0.21]} c="#1f1a26" ink={2} />
    <M g="cyl" p={[0, 0.035, 0]} s={[0.215, 0.04, 0.215]} c="#c22c3c" ink={1.5} />
  </group>
);

const HatStand: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <M g="cyl" p={[0, 0.02, 0]} s={[0.4, 0.04, 0.4]} c={C.woodDark} ink={2} />
    <M g="cyl" p={[0, 0.78, 0]} s={[0.035, 1.5, 0.035]} c={C.brass} ink={2} />
    {[0, 1, 2, 3].map((i) => {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      return <M key={i} g="cyl8" p={[Math.cos(a) * 0.08, 1.38, Math.sin(a) * 0.08]} r={[Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8]} s={[0.02, 0.2, 0.02]} c={C.brass} ink={1.5} />;
    })}
    <M g="sphere" p={[0, 1.54, 0]} s={0.07} c={C.brass} ink={1.5} />
    <TopHat p={[0, 1.55, 0]} r={[0.05, 0, -0.12]} />
    {/* cape: black outside, red lining, hanging from a hook */}
    <group position={[0.02, 1.36, 0.07]}>
      <mesh geometry={capeGeo()} material={toon("#1f1a26", null, { side: THREE.FrontSide, key: "cape" })} position={[0, -0.6, 0]} castShadow>
        <mesh geometry={capeGeo()} material={inkMat(2)} />
      </mesh>
      <mesh geometry={capeGeo()} material={toon("#c22c3c", null, { side: THREE.BackSide, key: "capeIn" })} position={[0, -0.6, 0]} />
    </group>
    {/* wand leaning */}
    <group position={[0.2, 0.0, 0.08]} rotation={[0, 0, 0.16]}>
      <M g="cyl8" p={[0, 0.4, 0]} s={[0.018, 0.8, 0.018]} c="#16131f" ink={1.5} />
      <M g="cyl8" p={[0, 0.77, 0]} s={[0.02, 0.07, 0.02]} c="#fbf6ee" ink={1.5} />
      <M g="cyl8" p={[0, 0.03, 0]} s={[0.02, 0.07, 0.02]} c="#fbf6ee" ink={1.5} />
    </group>
  </group>
);

const capeGeo = () =>
  customGeo("b2_cape", () => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 8; i++) {
      const v = i / 8;
      pts.push(new THREE.Vector2(0.05 + 0.2 * Math.pow(1 - v, 0.8), v * 1.2 - 0.6));
    }
    const g = new THREE.LatheGeometry(pts, 18, -Math.PI * 0.15, Math.PI * 1.3);
    return g;
  });

const RabbitHat: React.FC<{ p: V3; frame: number }> = ({ p, frame }) => {
  // a little white rabbit peeking out of an upturned top hat on a stool; ears twitch now and then
  const tw = (frame % 75) < 6 ? Math.sin(((frame % 75) / 6) * Math.PI) * 0.25 : 0;
  return (
    <group position={p}>
      <M g="cyl" p={[0, 0.22, 0]} s={[0.4, 0.04, 0.4]} c={C.woodLight} ink={2} />
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2;
        return <M key={i} g="cyl8" p={[Math.cos(a) * 0.14, 0.1, Math.sin(a) * 0.14]} s={[0.03, 0.2, 0.03]} c={C.woodDark} ink={1.5} />;
      })}
      <TopHat p={[0, 0.43, 0]} r={[Math.PI, 0, 0]} />
      <group position={[0, 0.44, 0.02]}>
        <M g="sphere" p={[0, 0.04, 0]} s={[0.15, 0.13, 0.14]} c="#fbf6ee" ink={2} />
        <M g="sphere" p={[-0.035, 0.05, 0.065]} s={0.022} c="#241726" ink={false} />
        <M g="sphere" p={[0.035, 0.05, 0.065]} s={0.022} c="#241726" ink={false} />
        <M g="sphere" p={[0, 0.02, 0.07]} s={0.018} c="#f4a3b4" ink={false} />
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.035, 0.09, 0]} rotation={[0, 0, s * (0.18 + (s > 0 ? tw : 0))]}>
            <M g="sphere" p={[0, 0.09, 0]} s={[0.04, 0.17, 0.025]} c="#fbf6ee" ink={1.5} />
            <M g="sphere" p={[0, 0.09, 0.008]} s={[0.018, 0.12, 0.015]} c="#f4a3b4" ink={false} />
          </group>
        ))}
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ crystal ball
const CrystalBall: React.FC<{ frame: number }> = ({ frame }) => {
  const [x, y, z] = STUDY.crystal;
  const swirlMat = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: swirlTex(),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
        fog: false,
        color: new THREE.Color("#ffffff").multiplyScalar(1.6),
      }),
    [],
  );
  swirlMat.rotation = frame * 0.035;
  const pulse = 1 + 0.12 * Math.sin(frame * 0.08);
  const shell = useMemo(() => crystalMat(), []);
  return (
    <group>
      {/* little round side table */}
      <group position={[x, 0, z]}>
        <M g="cyl" p={[0, 0.66, 0]} s={[0.5, 0.04, 0.5]} c={C.woodLight} ink={2} />
        <M g="cyl" p={[0, 0.635, 0]} s={[0.52, 0.02, 0.52]} c={C.brass} ink={1.5} />
        <M g="cyl8" p={[0, 0.34, 0]} s={[0.06, 0.6, 0.06]} c={C.wood} ink={1.5} />
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2 + 0.3;
          return <M key={i} p={[Math.cos(a) * 0.14, 0.05, Math.sin(a) * 0.14]} r={[0, -a, 0]} s={[0.3, 0.05, 0.05]} c={C.wood} ink={1.5} />;
        })}
        {/* brass claw stand */}
        <M g="cyl" p={[0, 0.71, 0]} s={[0.17, 0.05, 0.17]} c={C.brass} ink={1.5} />
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2;
          return <M key={i} g="cyl8" p={[Math.cos(a) * 0.08, 0.76, Math.sin(a) * 0.08]} r={[Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]} s={[0.018, 0.1, 0.018]} c={C.brass} ink={1.5} />;
        })}
      </group>
      {/* glass ball */}
      <mesh position={[x, y, z]} scale={0.25} renderOrder={5}>
        <sphereGeometry args={[0.5, 32, 24]} />
        <primitive object={shell} attach="material" />
      </mesh>
      <mesh position={[x, y, z]} scale={0.25}>
        <sphereGeometry args={[0.5, 24, 18]} />
        <primitive object={inkMat(2)} attach="material" />
      </mesh>
      <sprite material={swirlMat} position={[x, y, z + 0.02]} scale={[0.22 * pulse, 0.22 * pulse, 1]} renderOrder={6} />
      <GlowSprite p={[x, y, z]} size={0.7 * pulse} color="#9a5aff" opacity={0.35} />
      <GlowSprite p={[x, y, z]} size={0.32} color="#7af0ff" opacity={0.25} />
      {/* spec highlight */}
      <mesh position={[x - 0.045, y + 0.06, z + 0.1]} scale={[0.03, 0.02, 0.01]}>
        <sphereGeometry args={[0.5, 8, 6]} />
        <primitive object={glow("#ffffff", 2.4)} attach="material" />
      </mesh>
      <Pool p={[x, 0.685, z]} w={0.6} d={0.6} color="#b07aff" k={0.12} />
    </group>
  );
};

let crystalCache: THREE.ShaderMaterial | null = null;
function crystalMat() {
  if (!crystalCache) {
    crystalCache = new THREE.ShaderMaterial({
      uniforms: {},
      vertexShader: `varying vec3 vN; varying vec3 vV;
        void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vV;
        void main(){
          float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
          vec3 rim = mix(vec3(0.35,0.2,0.9), vec3(0.4,1.2,1.4), smoothstep(0.55,1.0,f));
          vec3 core = vec3(0.45,0.25,0.85) * 0.45;
          gl_FragColor = vec4(core + rim * pow(f, 1.8) * 1.6, 0.55 + 0.4 * f);
        }`,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
  }
  return crystalCache;
}

// ------------------------------------------------------------------ desk + clutter
const Desk: React.FC = () => {
  const [x, , z] = STUDY.desk;
  const w = 1.5;
  const d = 0.72;
  const top = STUDY_DESK_Y;
  const wood = toon(C.wood, rep(walnutTex(), 1, 1));
  const panel = toon(C.woodLight, rep(walnutTex(), 1, 1));
  return (
    <group position={[x, 0, z]}>
      <M g={boxUV(w, 0.05, d)} p={[0, top - 0.025, 0]} mat={wood} ink={2} />
      <mesh position={[0, top + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[w - 0.2, d - 0.16]} />
        <primitive object={toon(C.felt)} attach="material" />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.5, 0, 0]}>
          <M g={boxUV(0.44, top - 0.05, d - 0.06)} p={[0, (top - 0.05) / 2, 0]} mat={wood} ink={2} />
          {/* front (camera side, +Z) raised panels */}
          <M g={boxUV(0.34, 0.5, 0.02)} p={[0, 0.38, (d - 0.06) / 2 + 0.01]} mat={panel} ink={1.5} cast={false} />
          {/* drawers on the typist side (-Z) */}
          {[0.58, 0.36, 0.14].map((y) => (
            <group key={y}>
              <M p={[0, y, -(d - 0.06) / 2 - 0.01]} s={[0.38, 0.18, 0.02]} c={C.woodLight} ink={1.5} cast={false} />
              <M g="sphere" p={[0, y, -(d - 0.06) / 2 - 0.03]} s={0.03} c={C.brass} ink={1} cast={false} />
            </group>
          ))}
        </group>
      ))}
      {/* modesty panel */}
      <M g={boxUV(0.58, 0.48, 0.03)} p={[0, top - 0.3, 0.2]} mat={panel} ink={1.5} />
      {/* plinth */}
      {[-1, 1].map((s) => (
        <M key={s} p={[s * 0.5, 0.03, 0]} s={[0.48, 0.06, d - 0.02]} c={C.woodDark} ink={1.5} cast={false} />
      ))}
    </group>
  );
};

const DeskClutter: React.FC<{ frame: number }> = ({ frame }) => {
  const [x, top, z] = STUDY.desk;
  const [lx, , lz] = STUDY.lamp;
  const flick = 1 + 0.03 * Math.sin(frame * 0.37);
  return (
    <group>
      {/* green banker's lamp */}
      <group position={[lx, top, lz]}>
        <M g="cyl" p={[0, 0.015, 0]} s={[0.16, 0.03, 0.12]} c={C.brass} ink={1.5} />
        <M g="cyl8" p={[0, 0.17, 0]} s={[0.018, 0.3, 0.018]} c={C.brass} ink={1.5} />
        <group position={[0, 0.34, 0.03]} rotation={[0.12, 0, 0]}>
          <mesh geometry={bankerShadeGeo()} material={toon("#1f8a52", null, { emissive: "#0a5a2a", emissiveIntensity: 0.6, key: "bankerShade" })} castShadow>
            <mesh geometry={bankerShadeGeo()} material={inkMat(2)} />
          </mesh>
          <mesh geometry={bankerShadeGeo()} position={[0, -0.003, 0]} scale={[0.96, 0.96, 0.96]} material={glow("#fff0c8", 1.6, null, { side: THREE.BackSide })} />
          <GlowSprite p={[0, -0.03, 0.02]} size={0.45 * flick} color="#ffcf80" opacity={0.5} />
          <GlowSprite p={[0, 0.02, 0]} size={0.32} color="#3aff8a" opacity={0.14} />
        </group>
      </group>
      <Pool p={[lx + 0.15, top + 0.004, lz + 0.05]} w={0.95} d={0.7} color="#ffcf88" k={0.1} />
      {/* papers stack + envelope */}
      <M p={[x - 0.35, top + 0.02, z + 0.12]} r={[0, 0.2, 0]} s={[0.22, 0.03, 0.29]} c="#f6f0e0" ink={1.5} />
      <M p={[x - 0.33, top + 0.04, z + 0.1]} r={[0, -0.1, 0]} s={[0.2, 0.008, 0.11]} c="#e8d6aa" ink={1} />
      {/* fanned playing cards */}
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[x + 0.48, top + 0.004 + i * 0.001, z + 0.18]} rotation={[-Math.PI / 2, 0, -0.5 + i * 0.22]} receiveShadow>
          <planeGeometry args={[0.063, 0.088]} />
          <primitive object={toon(i === 4 ? "#ffffff" : "#ffffff", i === 4 ? null : playingCardsTex())} attach="material" />
        </mesh>
      ))}
      {/* rotary phone */}
      <group position={[x + 0.52, top, z - 0.15]} rotation={[0, -0.4, 0]}>
        <M p={[0, 0.05, 0]} s={[0.2, 0.1, 0.22]} c="#1a1620" ink={2} />
        <M g="cyl" p={[0, 0.1, 0.04]} r={[0.4, 0, 0]} s={[0.12, 0.01, 0.12]} c="#e9e2d0" ink={1.5} />
        <M p={[0, 0.135, -0.02]} s={[0.26, 0.04, 0.06]} c="#1a1620" ink={2} />
        <M g="sphere" p={[-0.12, 0.145, -0.02]} s={[0.07, 0.05, 0.08]} c="#1a1620" ink={1.5} />
        <M g="sphere" p={[0.12, 0.145, -0.02]} s={[0.07, 0.05, 0.08]} c="#1a1620" ink={1.5} />
      </group>
      {/* pen cup */}
      <group position={[x - 0.6, top, z + 0.2]}>
        <M g="cyl" p={[0, 0.06, 0]} s={[0.07, 0.12, 0.07]} c="#3a2a6a" ink={1.5} />
        <M g="cyl8" p={[0.01, 0.15, 0]} r={[0, 0, 0.15]} s={[0.01, 0.14, 0.01]} c="#c22c3c" ink={1} />
        <M g="cyl8" p={[-0.01, 0.15, 0.01]} r={[0.1, 0, -0.1]} s={[0.01, 0.14, 0.01]} c="#f2c34a" ink={1} />
      </group>
    </group>
  );
};

const bankerShadeGeo = () =>
  customGeo("b2_banker", () => {
    // half-cylinder shade along X, open at the bottom
    const g = new THREE.CylinderGeometry(0.075, 0.075, 0.32, 20, 1, false, -Math.PI / 2, Math.PI);
    g.rotateZ(Math.PI / 2);
    g.rotateX(-Math.PI / 2);
    return g;
  });

// ------------------------------------------------------------------ cork board
const CorkBoard: React.FC = () => {
  const [x, y, z] = STUDY.cork;
  const w = 0.92;
  const h = 0.66;
  return (
    <group position={[x, y, z + 0.03]}>
      <M p={[0, 0, -0.01]} s={[w + 0.08, h + 0.08, 0.03]} c={C.woodLight} ink={2} cast={false} />
      <mesh position={[0, 0, 0.007]} receiveShadow>
        <planeGeometry args={[w, h]} />
        <primitive object={toon("#ffffff", corkTex())} attach="material" />
      </mesh>
      {(
        [
          ["steve", -0.2, 0.03, 0.07],
          ["mike", 0.2, 0.05, -0.06],
        ] as const
      ).map(([who, px, py, rot]) => (
        <group key={who} position={[px, py, 0.012]} rotation={[0, 0, rot]}>
          <mesh receiveShadow>
            <planeGeometry args={[0.25, 0.3]} />
            <primitive object={toon("#ffffff", boyPhotoTex(who))} attach="material" />
          </mesh>
          <M g="sphere" p={[0, 0.13, 0.01]} s={0.03} c="#d8282f" ink={1} cast={false} />
        </group>
      ))}
      {/* red string between them + a "?" index card */}
      <M p={[0, 0.17, 0.02]} r={[0, 0, -0.04]} s={[0.4, 0.006, 0.004]} c="#d8282f" ink={false} cast={false} />
      <group position={[0.02, -0.24, 0.012]} rotation={[0, 0, 0.05]}>
        <M p={[0, 0, 0]} s={[0.2, 0.12, 0.004]} c="#fff8e0" ink={1} cast={false} />
        <M p={[0, 0, 0.004]} s={[0.012, 0.05, 0.002]} c="#2a3a8a" ink={false} cast={false} />
        <M g="sphere" p={[0, -0.04, 0.004]} s={0.012} c="#2a3a8a" ink={false} cast={false} />
        <M g="sphere" p={[0, 0.06, 0.01]} s={0.022} c="#2a8a4a" ink={1} cast={false} />
      </group>
      {/* a playing card pinned in the corner */}
      <mesh position={[-0.37, -0.22, 0.012]} rotation={[0, 0, -0.2]}>
        <planeGeometry args={[0.09, 0.125]} />
        <primitive object={toon("#ffffff", playingCardsTex())} attach="material" />
      </mesh>
    </group>
  );
};

// ------------------------------------------------------------------ SwivelChair
export type SwivelChairProps = {
  /** Floor point (the seated character's anchor). */
  p: V3;
  /** Radians about Y. 0 = the seat faces +Z (toward the camera). PI = back to the camera. */
  yaw: number;
  c?: string;
};

/** High-back tufted leather swivel chair, brass nailheads, 5-star base. Seat top 0.48. */
export const SwivelChair: React.FC<SwivelChairProps> = ({ p, yaw, c = C.leather }) => {
  const leather = toon(c, null, { key: "chairLeather" });
  const tuft = toon(c, rep(tuftTex(), 4, 4.4), { key: "chairTuft" });
  const darker = toon(new THREE.Color(c).multiplyScalar(0.78).getStyle(), null, { key: "chairLeatherD" });
  const nails = useMemo(() => {
    const out: { p: V3; s: V3 }[] = [];
    const bw = 0.72;
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const a = Math.PI * t;
      // around the arched top on the back face
      out.push({ p: [Math.cos(a) * (bw / 2 - 0.03), 1.42 + Math.sin(a) * 0.14, -0.385], s: [0.022, 0.022, 0.022] });
    }
    for (let i = 0; i <= 10; i++) {
      const y = 0.55 + (i / 10) * 0.86;
      out.push({ p: [bw / 2 - 0.03, y, -0.385], s: [0.022, 0.022, 0.022] });
      out.push({ p: [-bw / 2 + 0.03, y, -0.385], s: [0.022, 0.022, 0.022] });
    }
    return out;
  }, []);
  return (
    <group position={p}>
      {/* base: 5-star with casters, gas column */}
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <M p={[0.16, 0.07, 0]} r={[0, 0, -0.12]} s={[0.32, 0.04, 0.05]} c="#2a2228" ink={1.5} />
            <M g="sphere" p={[0.31, 0.03, 0]} s={0.055} c="#16121a" ink={1.5} />
          </group>
        );
      })}
      <M g="cyl" p={[0, 0.09, 0]} s={[0.12, 0.06, 0.12]} c="#2a2228" ink={1.5} />
      <M g="cyl" p={[0, 0.24, 0]} s={[0.06, 0.28, 0.06]} c={C.brass} ink={1.5} />
      {/* swivelling top */}
      <group rotation={[0, yaw, 0]} position={[0, 0, -0.04]}>
        <M g="cyl" p={[0, 0.37, 0]} s={[0.3, 0.04, 0.3]} c="#2a2228" ink={1.5} />
        {/* seat cushion */}
        <M p={[0, 0.43, 0.02]} s={[0.6, 0.11, 0.56]} mat={leather} ink={2} />
        <M g="cyl" p={[0, 0.43, 0.3]} r={[0, 0, Math.PI / 2]} s={[0.12, 0.6, 0.12]} mat={leather} ink={2} />
        {/* tall back: shell + tufted front panel + arched top */}
        <group position={[0, 0, -0.3]} rotation={[-0.08, 0, 0]}>
          <M p={[0, 0.98, -0.02]} s={[0.72, 0.9, 0.16]} mat={darker} ink={2} />
          <M g="cyl" p={[0, 1.43, -0.02]} r={[Math.PI / 2, 0, 0]} s={[0.72, 0.16, 0.32]} mat={darker} ink={2} />
          <mesh position={[0, 0.98, 0.065]} receiveShadow>
            <planeGeometry args={[0.6, 0.86]} />
            <primitive object={tuft} attach="material" />
          </mesh>
          <M g="cyl" p={[0, 1.43, 0.0]} r={[Math.PI / 2, 0, 0]} s={[0.6, 0.15, 0.26]} mat={tuft} ink={false} />
          {/* brass nailheads framing the back (seen during the reveal) */}
          <Inst g="sphere" items={nails} c={C.brass} ink={false} cast={false} />
          {/* wings */}
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.37, 1.05, 0.06]} rotation={[0, s * 0.35, 0]}>
              <M p={[0, 0, 0.08]} s={[0.1, 0.56, 0.26]} mat={leather} ink={2} />
              <M g="cyl" p={[0, 0.28, 0.08]} r={[Math.PI / 2, 0, 0]} s={[0.1, 0.26, 0.1]} mat={leather} ink={1.5} />
            </group>
          ))}
        </group>
        {/* rolled arms */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.34, 0, 0]}>
            <M p={[0, 0.5, -0.02]} s={[0.1, 0.22, 0.56]} mat={darker} ink={2} />
            <M g="cyl" p={[0, 0.63, -0.02]} r={[Math.PI / 2, 0, 0]} s={[0.15, 0.58, 0.15]} mat={leather} ink={2} />
            <M g="cyl" p={[0, 0.6, 0.27]} r={[0, 0, Math.PI / 2]} s={[0.18, 0.12, 0.18]} mat={leather} ink={1.5} />
          </group>
        ))}
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ Typewriter
export type TypewriterProps = {
  p: V3;
  /** Radians about Y. 0 = keyboard toward +Z (the typist on the +Z side). */
  rotY?: number;
  /** Typing clock in frames (keys bounce, carriage steps). null/undefined = idle. */
  typing?: number | null;
  /** 0 = sheet sitting in the platen, ->1 pulled up and out (hidden at 1). */
  sheet?: number;
  color?: string;
};

const KEY_ROWS = [10, 10, 9, 8];
const keyHash = (n: number) => {
  let h = (n * 2654435761) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995) >>> 0;
  return h;
};

/** 1970s portable typewriter (tangerine), ~0.4 x 0.33 m. Keys bounce from `typing`; carriage steps and returns. */
export const Typewriter: React.FC<TypewriterProps> = ({ p, rotY = 0, typing = null, sheet = 0, color = "#e2742c" }) => {
  const body = toon(color, null, { key: "twBody" });
  const dark = "#2a2228";
  const STEP = 3; // frames per keystroke
  const t = typing ?? -1;
  const strokes = t >= 0 ? Math.floor(t / STEP) : 0;
  const ph = t >= 0 ? (t % STEP) / STEP : 1;
  const down = t >= 0 && ph < 0.55 && keyHash(strokes) % 7 !== 0; // little pauses between words
  const totalKeys = KEY_ROWS.reduce((a, b) => a + b, 0);
  const pressed = down ? keyHash(strokes + 11) % (totalKeys + 4) : -1; // >= totalKeys -> space bar
  const LINE = 34;
  const col = strokes % LINE;
  const carriageX = 0.085 - (col / LINE) * 0.17;
  const lineN = Math.floor(strokes / LINE);
  const sh = clamp01(sheet);
  const sUp = smooth(sh) * 0.3;
  const paperFeed = Math.min(0.05, lineN * 0.012) + (col / LINE) * 0.0;
  const keys: { x: number; z: number; y: number; i: number }[] = [];
  let k = 0;
  KEY_ROWS.forEach((n, row) => {
    for (let j = 0; j < n; j++) {
      const x = (j - (n - 1) / 2) * 0.03 + row * 0.006;
      const z = 0.1 - row * 0.032;
      const y = 0.05 + row * 0.011;
      keys.push({ x, z, y, i: k++ });
    }
  });
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {/* chassis */}
      <M p={[0, 0.03, 0]} s={[0.4, 0.06, 0.32]} mat={body} ink={2} />
      <M p={[0, 0.045, 0.06]} r={[0.25, 0, 0]} s={[0.38, 0.03, 0.2]} c="#c95f1f" ink={1.5} />
      {/* top cover over the typebasket */}
      <M p={[0, 0.095, -0.06]} s={[0.38, 0.07, 0.14]} mat={body} ink={2} />
      <M p={[0, 0.132, -0.01]} s={[0.22, 0.012, 0.05]} c={dark} ink={1} />
      {/* typebar striking (only while a key is down) */}
      {pressed >= 0 && pressed < totalKeys ? (
        <M p={[((pressed % 9) - 4) * 0.008, 0.15, -0.045]} r={[-0.9, 0, 0]} s={[0.006, 0.006, 0.08]} c="#b8bec8" ink={1} />
      ) : null}
      {/* keys */}
      {keys.map((ky) => {
        const isDown = ky.i === pressed;
        return (
          <group key={ky.i} position={[ky.x, ky.y - (isDown ? 0.009 : 0), ky.z]}>
            <M g="cyl8" p={[0, 0.006, 0]} s={[0.004, 0.012, 0.004]} c="#8a9098" ink={false} cast={false} />
            <M g="cyl" p={[0, 0.014, 0]} s={[0.022, 0.009, 0.022]} c="#f4ecd8" ink={1.2} cast={false} />
          </group>
        );
      })}
      <M p={[0.02, 0.05 - (pressed >= totalKeys ? 0.008 : 0), 0.14]} s={[0.17, 0.012, 0.022]} c="#f4ecd8" ink={1.2} cast={false} />
      {/* carriage (moves along X) */}
      <group position={[carriageX, 0.15, -0.1]}>
        <M p={[0, -0.015, 0]} s={[0.46, 0.03, 0.08]} c={dark} ink={1.5} />
        <M g="cyl" p={[0, 0.012, 0]} r={[0, 0, Math.PI / 2]} s={[0.05, 0.44, 0.05]} c="#1a1620" ink={1.5} />
        {[-1, 1].map((s) => (
          <M key={s} g="cyl" p={[s * 0.24, 0.012, 0]} r={[0, 0, Math.PI / 2]} s={[0.045, 0.03, 0.045]} c="#e9e2d0" ink={1.5} />
        ))}
        {/* return lever */}
        <M p={[-0.26, 0.04, 0.04]} r={[0, 0.5, 0.3]} s={[0.08, 0.012, 0.012]} c="#c9ced6" ink={1} />
        {/* paper guide bar */}
        <M p={[0, 0.02, 0.03]} s={[0.3, 0.006, 0.01]} c="#c9ced6" ink={1} />
        {/* the sheet: front (typed side) faces the typist (+Z), back shows faint mirrored text */}
        {sh < 0.999 ? (
          <group position={[0.0, 0.02 + sUp + paperFeed, -0.012]} rotation={[-0.22 - sh * 0.3, 0, 0]}>
            <mesh position={[0, 0.135, 0.001]} castShadow receiveShadow>
              <planeGeometry args={[0.216, 0.27]} />
              <primitive object={toon("#ffffff", letterTex(false), { key: "letterFront" })} attach="material" />
            </mesh>
            <mesh position={[0, 0.135, -0.001]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[0.216, 0.27]} />
              <primitive object={toon("#ffffff", letterTex(true), { key: "letterBack" })} attach="material" />
            </mesh>
          </group>
        ) : null}
      </group>
      {/* feet */}
      {[
        [0.17, 0.12],
        [-0.17, 0.12],
        [0.17, -0.13],
        [-0.17, -0.13],
      ].map(([x, z], i) => (
        <M key={i} g="cyl8" p={[x, 0.004, z]} s={[0.03, 0.008, 0.03]} c={dark} ink={false} />
      ))}
    </group>
  );
};
