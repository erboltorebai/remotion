// "Hello, Petey" crusade hall (World A). A big 1980s arena set up for a faith-healing crusade, seen from the
// audience. Stage deck (y 1.0) at the -Z end with a carpeted runway, tinsel backdrop with a bulb sunburst,
// "Miracle Crusade" banner on the rig, PAR-can trusses (HDR beams for bloom), haze, palms, flower urns,
// a choir riser, an organ and PA stacks. The audience: folding chairs on a flat floor, raked risers and a
// balcony, packed with painted 2D crowd cards (crowdA.tsx). Variants: show / empty (after the fall) / dark.
// Rendering is a pure function of `frame`. Layout + anchors: anchors.ts (HALL, STAGE).
import React, { useMemo } from "react";
import * as THREE from "three";
import { HALL, STAGE, balcY, balcZ, rowY, rowZ } from "./anchors";
import { Crowd, CrowdLight, SEATS } from "./crowdA";
import {
  bannerClothTex,
  bannerTextTex,
  carpetTex,
  dotTex,
  exitTex,
  hallCarpetTex,
  hallWallTex,
  hazeTex,
  litterTex,
  stageDeckTex,
  subBannerTex,
  tinselTex,
  velvetTex,
} from "./paintA";
import { Beam, Bulbs, ChairPlace, ChoirRiser, ExitSign, FlowerUrn, FoldingChairs, Organ, Palm, ParCan, SpeakerStack, Truss, WorkLight, alignY, dist3, useFontsReady } from "./propsA";
import { GlowSprite, Pool } from "./props";
import { glowSpriteTex, rep } from "./paint";
import { M, NoCast, V3, boxUV, clamp01, customGeo, glow, mulberry32, planeUV, toon } from "./toon";

export type StageVariant = "show" | "empty" | "dark";
export type StageProps = {
  variant: StageVariant;
  frame: number;
  /** 0..1 heavenly beam from the rig straight down onto STAGE.center */
  godRay?: number;
  /** follow-spot from STAGE.spotOrigin: visible cone + bright pool at `target` (a floor point); on 0..1 */
  spot?: { target: [number, number, number]; on: number } | null;
  /** 0..1: 0 seated/swaying, 1 standing, arms up, jumping */
  crowdCheer?: number;
  /** "empty": 0..4 banks of stage lights switched off one by one (bulbs, back truss, towers, front key) */
  lightsOff?: number;
  /** crowd ids to hide (see crowdIdsNear) */
  hide?: string[];
};

const SY = HALL.STAGE_Y;
const DX = HALL.DECK_X;
const WX = HALL.WALL_X;

// ------------------------------------------------------------------ lights
/** Spot light created once; props are applied every render (pure function of the props). */
const SpotL: React.FC<{ p: V3; target: V3; color: string; intensity: number; angle: number; penumbra?: number; decay?: number; distance?: number }> = ({
  p,
  target,
  color,
  intensity,
  angle,
  penumbra = 0.5,
  decay = 1,
  distance = 0,
}) => {
  const light = useMemo(() => new THREE.SpotLight(), []);
  light.color.set(color);
  light.intensity = intensity;
  light.angle = angle;
  light.penumbra = penumbra;
  light.decay = decay;
  light.distance = distance;
  light.position.set(...p);
  light.target.position.set(...target);
  return (
    <>
      <primitive object={light} />
      <primitive object={light.target} />
    </>
  );
};
const PointL: React.FC<{ p: V3; color: string; intensity: number; distance?: number; decay?: number }> = ({ p, color, intensity, distance = 0, decay = 1 }) => {
  const light = useMemo(() => new THREE.PointLight(), []);
  light.color.set(color);
  light.intensity = intensity;
  light.distance = distance;
  light.decay = decay;
  light.position.set(...p);
  return <primitive object={light} />;
};

// ------------------------------------------------------------------ main
export const Stage: React.FC<StageProps> = ({ variant, frame, godRay = 0, spot = null, crowdCheer = 0, lightsOff = 0, hide }) => {
  const fontsReady = useFontsReady();
  const show = variant === "show";
  const dark = variant === "dark";
  const empty = variant === "empty";
  // banks: 0 glamour bulbs, 1 back truss, 2 side towers, 3 front key
  const bank = (i: number) => (show ? 1 : empty ? clamp01(i + 1 - lightsOff) : 0);
  const b0 = bank(0);
  const b1 = bank(1);
  const b2 = bank(2);
  const b3 = bank(3);
  const g = clamp01(godRay);
  const sp = spot && spot.on > 0.001 ? spot : null;
  const work = empty ? 1 : 0;

  const bg = dark ? "#020104" : empty ? "#0c0a12" : "#0d0618";
  const fogC = dark ? "#040208" : empty ? "#15131c" : "#24103a";
  const fogD = dark ? 0.03 : empty ? 0.016 : 0.017;

  const crowdLight: CrowdLight = useMemo(
    () => ({
      sweeps: true,
      base: (p: V3, balcony: boolean) => {
        const zN = clamp01((p[2] - 4) / 28);
        const k = balcony ? 0.4 : 0.8 - 0.42 * zN;
        const l = Math.max(0, -p[0] / 16);
        const r = Math.max(0, p[0] / 16);
        return [k * (1.0 + 0.1 * l) - 0.12 * r, k * (0.66 + 0.1 * r), k * (0.82 + 0.2 * r + 0.1 * l) + (balcony ? 0.12 : 0)];
      },
    }),
    [],
  );

  return (
    <group>
      <color attach="background" args={[bg]} />
      <fogExp2 attach="fog" args={[fogC, fogD]} />
      <hemisphereLight args={[dark ? "#1a1430" : empty ? "#b8c4dc" : "#7a4a9a", dark ? "#050308" : empty ? "#2a2a34" : "#1a0c22", dark ? 0.12 : empty ? 0.75 : 0.95]} />
      <ambientLight color={dark ? "#100c1c" : empty ? "#4a4c5a" : "#40245a"} intensity={dark ? 0.25 : 0.5} />

      {/* stage key (front truss), side towers, backdrop wash */}
      <SpotL p={[0, 9.8, 3.5]} target={STAGE.center} color="#ffe6c0" intensity={80 * b3} angle={0.3} penumbra={0.7} />
      <SpotL p={[-10.6, 8.5, -0.8]} target={[-1, SY, -3]} color="#ff3fb0" intensity={45 * b2} angle={0.55} penumbra={0.7} />
      <SpotL p={[10.6, 8.5, -0.8]} target={[1, SY, -3]} color="#3fd8ff" intensity={40 * b2} angle={0.55} penumbra={0.7} />
      <PointL p={[0, 10, -5.5]} color="#a43aff" intensity={12 * b1} decay={1} distance={18} />
      <PointL p={[0, 3.5, -6.8]} color="#ffb060" intensity={14 * b0} decay={1.3} distance={10} />
      {/* audience washes (show) / work lights (empty) */}
      <PointL p={[0, 9, 12]} color={empty ? "#dfe8ff" : "#b04aa0"} intensity={show ? 26 : empty ? 34 : 0} decay={1} distance={40} />
      <PointL p={[0, 11, 27]} color={empty ? "#dfe8ff" : "#5a4ac0"} intensity={show ? 22 : empty ? 26 : 0} decay={1} distance={30} />
      {/* god-ray + follow-spot lights */}
      <PointL p={[0, 4.5, -2.4]} color="#fff0c8" intensity={40 * g} decay={1.2} distance={14} />
      <SpotL
        p={STAGE.spotOrigin}
        target={sp ? sp.target : STAGE.center}
        color="#fff4e2"
        intensity={sp ? 900 * sp.on : 0}
        angle={sp ? Math.atan(1.25 / dist3(STAGE.spotOrigin, sp.target)) : 0.05}
        penumbra={0.35}
        decay={1.6}
      />

      <Hall variant={variant} frame={frame} work={work} />
      <StageDeck variant={variant} frame={frame} b0={b0} />
      <Backdrop variant={variant} frame={frame} b0={b0} b1={b1} fontsReady={fontsReady} />
      <Rig variant={variant} frame={frame} b1={b1} b2={b2} b3={b3} />
      <Seating variant={variant} />
      {show ? <Crowd frame={frame} cheer={crowdCheer} spot={sp} godRay={g} hide={hide ?? null} light={crowdLight} /> : null}
      {!show ? <Litter /> : null}
      <Haze variant={variant} frame={frame} b={Math.max(b1, b2, b3)} />
      {g > 0 ? <GodRay k={g} frame={frame} /> : null}
      <FollowSpot spot={sp} frame={frame} />
    </group>
  );
};

// ------------------------------------------------------------------ hall shell
const Hall: React.FC<{ variant: StageVariant; frame: number; work: number }> = ({ variant, work }) => {
  const dark = variant === "dark";
  const show = variant === "show";
  const floorT = rep(hallCarpetTex(), (2 * WX) / 2, HALL.BACK_Z / 2);
  const wallT = rep(hallWallTex(), HALL.BACK_Z / 4, HALL.CEIL_Y / 4);
  const backT = rep(hallWallTex(), (2 * WX) / 4, HALL.CEIL_Y / 4);
  const ext = exitTex();
  const sconceK = dark ? 0 : show ? 2.2 : 1.4;
  return (
    <NoCast>
      {/* floor */}
      <mesh position={[0, 0, HALL.BACK_Z / 2]} rotation={[-Math.PI / 2, 0, 0]} geometry={planeUV(2 * WX, HALL.BACK_Z)}>
        <primitive object={toon("#9a8ab0", floorT)} attach="material" />
      </mesh>
      {/* side walls */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * WX, HALL.CEIL_Y / 2, HALL.BACK_Z / 2]} rotation={[0, -s * Math.PI / 2, 0]} geometry={planeUV(HALL.BACK_Z, HALL.CEIL_Y)}>
          <primitive object={toon("#b8a0d0", wallT)} attach="material" />
        </mesh>
      ))}
      {/* back wall */}
      <mesh position={[0, HALL.CEIL_Y / 2, HALL.BACK_Z]} rotation={[0, Math.PI, 0]} geometry={planeUV(2 * WX, HALL.CEIL_Y)}>
        <primitive object={toon("#9a86b4", backT)} attach="material" />
      </mesh>
      {/* ceiling + girders */}
      <mesh position={[0, HALL.CEIL_Y, HALL.BACK_Z / 2 - 4]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2 * WX, HALL.BACK_Z + 8]} />
        <primitive object={toon("#2a1a38")} attach="material" />
      </mesh>
      {[-12, -6, 0, 6, 12].map((x) => (
        <M key={x} p={[x, HALL.CEIL_Y - 0.5, HALL.BACK_Z / 2]} s={[0.5, 1, HALL.BACK_Z]} c="#3a2a48" ink={2} />
      ))}
      {[6, 14, 22, 30].map((z) => (
        <M key={z} p={[0, HALL.CEIL_Y - 0.6, z]} s={[2 * WX, 0.8, 0.4]} c="#3a2a48" ink={2} />
      ))}
      {/* proscenium wall (beside / above the stage opening) */}
      {[-1, 1].map((s) => (
        <M key={s} g={boxUV(WX - 11, HALL.CEIL_Y, 0.6)} p={[s * (11 + (WX - 11) / 2), HALL.CEIL_Y / 2, 0.3]} c="#3a2450" ink={2} />
      ))}
      <M g={boxUV(22, HALL.CEIL_Y - 13.5, 0.6)} p={[0, 13.5 + (HALL.CEIL_Y - 13.5) / 2, 0.3]} c="#3a2450" ink={2} />
      {/* wall sconces: amber up-lights along the side walls */}
      {[-1, 1].map((s) =>
        [5, 10, 15, 20].map((z) => (
          <group key={`${s}_${z}`} position={[s * (WX - 0.12), 4.2, z]}>
            <M g="cyl" p={[0, 0, 0]} s={[0.36, 0.3, 0.36]} c="#c89a4a" ink={2} />
            <mesh position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.3, 0.3, 1]}>
              <circleGeometry args={[0.5, 16]} />
              <primitive object={sconceK > 0 ? glow("#ffb45a", sconceK) : toon("#4a3a2a")} attach="material" />
            </mesh>
            {sconceK > 0 ? <Pool p={[-s * 0.02, 1.4, 0]} w={1.6} d={3.2} color="#ff9a40" k={0.35} rotY={0} /> : null}
            {sconceK > 0 ? <GlowSprite p={[-s * 0.25, 0.6, 0]} size={2.4} color="#ff9a40" opacity={0.45} /> : null}
          </group>
        )),
      )}
      {/* side doors + exit signs */}
      {[-1, 1].map((s) =>
        [2.2, 18.2].map((z) => (
          <group key={`${s}_${z}`}>
            <mesh position={[s * (WX - 0.02), 1.2, z]} rotation={[0, -s * Math.PI / 2, 0]} scale={[1.8, 2.4, 1]}>
              <planeGeometry args={[1, 1]} />
              <primitive object={toon("#1a1220")} attach="material" />
            </mesh>
            <ExitSign p={[s * (WX - 0.06), 2.75, z]} rotY={-s * Math.PI / 2} tex={ext} k={dark ? 2.6 : 2.0} />
          </group>
        )),
      )}
      {[-9, 9].map((x) => (
        <ExitSign key={x} p={[x, 5.3, HALL.BACK_Z - 0.06]} rotY={Math.PI} tex={ext} k={dark ? 2.6 : 2.0} />
      ))}
      {/* work lights hanging over the seats (empty) */}
      {work > 0
        ? [
            [-7, 10.5, 9],
            [7, 10.5, 9],
            [0, 10.5, 17],
            [-8, 11, 24],
            [8, 11, 24],
          ].map((p, i) => <WorkLight key={i} p={p as V3} on={work} />)
        : null}
    </NoCast>
  );
};

// ------------------------------------------------------------------ stage deck, runway, steps, footlights
const StageDeck: React.FC<{ variant: StageVariant; frame: number; b0: number }> = ({ variant, frame, b0 }) => {
  const deckT = rep(stageDeckTex(), DX, 4);
  const carpet = carpetTex();
  const show = variant === "show";
  const foot = useMemo(() => {
    const pts: V3[] = [];
    for (let x = -DX + 0.3; x <= DX - 0.3; x += 0.45) if (Math.abs(x) > HALL.RUNWAY_X + 0.1) pts.push([x, SY - 0.12, 0.03]);
    for (let z = 0.25; z <= HALL.RUNWAY_Z - 0.1; z += 0.4) {
      pts.push([-HALL.RUNWAY_X - 0.03, SY - 0.12, z]);
      pts.push([HALL.RUNWAY_X + 0.03, SY - 0.12, z]);
    }
    return pts;
  }, []);
  const chase = Math.floor(frame / 4);
  return (
    <group>
      {/* deck */}
      <M g={boxUV(2 * DX, SY, -HALL.DECK_Z0)} p={[0, SY / 2, HALL.DECK_Z0 / 2]} mat={toon("#ffffff", deckT)} ink={3} />
      {/* deck skirt: velvet */}
      <mesh position={[0, SY / 2 - 0.02, 0.015]} geometry={planeUV(2 * DX, SY - 0.08)}>
        <primitive object={toon("#6a1840", rep(velvetTex(), DX * 2, 1))} attach="material" />
      </mesh>
      <M p={[0, SY - 0.03, 0.02]} s={[2 * DX + 0.04, 0.06, 0.08]} c="#e0b04a" ink={2} />
      {/* runway + red carpet */}
      <M p={[0, SY / 2, HALL.RUNWAY_Z / 2]} s={[2 * HALL.RUNWAY_X, SY, HALL.RUNWAY_Z]} c="#2a1830" ink={3} />
      <mesh position={[0, SY + 0.006, HALL.RUNWAY_Z / 2 - 2.2]} rotation={[-Math.PI / 2, 0, 0]} scale={[2 * HALL.RUNWAY_X - 0.2, HALL.RUNWAY_Z + 4.4, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", rep(carpet, 1, 4))} attach="material" />
      </mesh>
      {/* steps down from the runway tip */}
      {[0, 1, 2, 3].map((k) => {
        const h = SY - 0.25 * (k + 1);
        const z0 = HALL.RUNWAY_Z + 0.3 * k;
        return (
          <group key={k}>
            <M p={[0, h / 2, z0 + 0.15]} s={[2 * HALL.RUNWAY_X, Math.max(0.01, h), 0.3]} c="#2a1830" ink={2} />
            <M p={[0, h + 0.004, z0 + 0.15]} s={[2 * HALL.RUNWAY_X - 0.2, 0.01, 0.3]} c="#b3122e" ink={false} />
            <M p={[0, h + 0.006, z0 + 0.29]} s={[2 * HALL.RUNWAY_X - 0.2, 0.012, 0.03]} c="#f2c14e" ink={false} />
          </group>
        );
      })}
      {/* footlight bulbs along the deck front and runway sides */}
      <Bulbs pts={foot} color="#ffd890" k={show ? 3.2 : 2.4} level={(i) => b0 * ((i + chase) % 4 === 0 ? 1 : 0.55)} r={0.05} />
      {b0 > 0 ? (
        <>
          <Pool p={[0, 0.01, 1.2]} w={22} d={2.4} color="#ff9a50" k={0.25 * b0} />
          <Pool p={[0, SY + 0.01, -0.3]} w={20} d={1.4} color="#ffc070" k={0.16 * b0} />
        </>
      ) : null}
      {/* glossy deck: fake reflections of the bulbs + backdrop */}
      {b0 > 0 ? <Pool p={[0, SY + 0.012, -6.2]} w={16} d={3.6} color="#ff6ac8" k={0.3 * b0} /> : null}
      {/* palms, flower urns, PA stacks, choir riser, organ */}
      <Palm p={[-8.8, SY, -1.2]} s={1.15} seed={1} />
      <Palm p={[8.8, SY, -1.2]} s={1.15} seed={2} />
      <Palm p={[-9.4, SY, -6.6]} s={1.3} seed={3} />
      <Palm p={[9.4, SY, -6.6]} s={1.3} seed={4} />
      {variant === "show" ? (
        <>
          <FlowerUrn p={[-2.4, SY, -0.5]} s={0.9} seed={1} />
          <FlowerUrn p={[2.4, SY, -0.5]} s={0.9} seed={2} />
          <FlowerUrn p={[-6.0, SY, -0.6]} s={1.0} seed={3} />
          <FlowerUrn p={[6.0, SY, -0.6]} s={1.0} seed={4} />
        </>
      ) : (
        <>
          <FlowerUrn p={[-6.0, SY, -0.6]} s={1.0} seed={3} wilted />
          <group position={[2.6, SY + 0.32, -0.4]} rotation={[0, 0.6, Math.PI / 2]}>
            <FlowerUrn p={[0, 0, 0]} s={0.9} seed={2} wilted />
          </group>
        </>
      )}
      <SpeakerStack p={[-12.6, 0, 1.4]} rotY={0.15} cols={2} rows={4} />
      <SpeakerStack p={[12.6, 0, 1.4]} rotY={-0.15} cols={2} rows={4} />
      <ChoirRiser p={[-6.4, SY, -4.4]} rotY={0.35} w={3.4} />
      <Organ p={[6.0, SY, -4.8]} rotY={-0.4} />
    </group>
  );
};

// ------------------------------------------------------------------ backdrop: tinsel, sunburst, curtains, proscenium, banners
const BANNER_W = 13;
const BANNER_H = 2.6;
const BANNER_Y = 7.9;
const BANNER_Z = -6.4;
const SUN: V3 = [0, 4.3, -7.85];

const bannerGeo = (sag: boolean) =>
  customGeo(`banner_${sag ? 1 : 0}`, () => {
    const g = new THREE.PlaneGeometry(BANNER_W, BANNER_H, 40, 4);
    if (sag) {
      const pos = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const u = pos.getX(i) / BANNER_W + 0.5;
        const v = pos.getY(i) / BANNER_H + 0.5;
        const drop = 2.1 * Math.pow(Math.max(0, u - 0.35) / 0.65, 1.6) + 0.35 * Math.sin(Math.PI * u);
        pos.setY(i, pos.getY(i) - drop * (0.7 + 0.3 * (1 - v)));
        pos.setZ(i, pos.getZ(i) + 0.25 * Math.sin(u * 9) * (1 - v) * u);
      }
      g.computeVertexNormals();
    }
    return g;
  });

const Backdrop: React.FC<{ variant: StageVariant; frame: number; b0: number; b1: number; fontsReady: boolean }> = ({ variant, frame, b0, b1, fontsReady }) => {
  const show = variant === "show";
  const sag = variant !== "show";
  const tinsel = rep(tinselTex(), 20, 11);
  const velvet = velvetTex();
  const sunPts = useMemo(() => {
    const pts: { p: V3; ring: number; ray: number }[] = [];
    const rays = 15;
    for (let k = 0; k < rays; k++) {
      const a = (k / (rays - 1)) * Math.PI;
      for (let ring = 0; ring < 10; ring++) {
        const rr = 0.95 + ring * 0.6;
        pts.push({ p: [SUN[0] + Math.cos(a) * rr * 1.15, SUN[1] + Math.sin(a) * rr, SUN[2] + 0.05], ring, ray: k });
      }
    }
    return pts;
  }, []);
  const sunP = useMemo(() => sunPts.map((s) => s.p), [sunPts]);
  const marquee = useMemo(() => {
    const pts: V3[] = [];
    const w = BANNER_W / 2 + 0.25;
    const h = BANNER_H / 2 + 0.25;
    const step = 0.32;
    for (let x = -w; x <= w; x += step) {
      pts.push([x, BANNER_Y + h, BANNER_Z + 0.08]);
      pts.push([x, BANNER_Y - h, BANNER_Z + 0.08]);
    }
    for (let y = -h + step; y < h; y += step) {
      pts.push([-w, BANNER_Y + y, BANNER_Z + 0.08]);
      pts.push([w, BANNER_Y + y, BANNER_Z + 0.08]);
    }
    return pts;
  }, []);
  const sequins = useMemo(() => {
    const r = mulberry32(555);
    const pts: V3[] = [];
    for (let i = 0; i < 420; i++) pts.push([(r() - 0.5) * 19.6, SY + 0.3 + r() * 11.4, -7.9]);
    return pts;
  }, []);
  const chase = Math.floor(frame / 3);
  const sunChase = frame * 0.22;
  const bannerP: V3 = [0, BANNER_Y, BANNER_Z];
  return (
    <group>
      {/* tinsel backdrop */}
      <mesh position={[0, SY + 6, -7.95]} geometry={planeUV(20, 12)}>
        <primitive object={glow(show ? "#8a5ab8" : "#8a80a0", show ? 0.32 : variant === "dark" ? 0.03 : +(0.12 + 0.3 * b1).toFixed(2), tinsel)} attach="material" />
      </mesh>
      {/* sunburst rays (gold) + bulbs */}
      {Array.from({ length: 15 }, (_, k) => {
        const a = (k / 14) * Math.PI;
        const r0 = 0.7;
        const r1 = 0.95 + 9 * 0.6;
        const mid = (r0 + r1) / 2;
        return (
          <M
            key={k}
            p={[SUN[0] + Math.cos(a) * mid * 1.15, SUN[1] + Math.sin(a) * mid, SUN[2] + 0.02]}
            s={[0.08, (r1 - r0) * (1 + 0.15 * Math.abs(Math.cos(a))), 0.03]}
            r={[0, 0, a - Math.PI / 2]}
            c="#d8a040"
            ink={2}
          />
        );
      })}
      <M g={customGeo("sunHub", () => new THREE.CircleGeometry(0.62, 32, 0, Math.PI))} p={[SUN[0], SUN[1], SUN[2] + 0.04]} c="#b07a30" ink={3} />
      <mesh position={[SUN[0], SUN[1] + 0.02, SUN[2] + 0.06]} scale={[0.9, 0.9, 1]}>
        <circleGeometry args={[0.5, 32, 0, Math.PI]} />
        <primitive object={b0 > 0 ? glow("#ffb050", 0.5 + 1.0 * b0) : toon("#5a4020")} attach="material" />
      </mesh>
      <Bulbs
        pts={sunP}
        color="#ffe2a0"
        k={4}
        r={0.07}
        off={variant === "dark" ? "#0a0806" : "#3a2a20"}
        level={(i) => {
          const s = sunPts[i];
          const wave = 0.5 + 0.5 * Math.cos((s.ring - sunChase) * 1.3);
          return b0 * (0.35 + 0.65 * wave * wave);
        }}
      />
      <Bulbs pts={sequins} color="#fff0d8" k={3.6} r={0.045} off={variant === "dark" ? "#050406" : "#3a2a40"} level={(i) => b0 * twinkle(i, frame)} />
      {b0 > 0 ? <GlowSprite p={[SUN[0], SUN[1] + 0.4, SUN[2] + 0.3]} size={9} color="#ff9a50" opacity={0.35 * b0} /> : null}
      {/* uplights on the back of the deck washing the tinsel */}
      {b1 > 0
        ? [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5].map((x, i) => (
            <mesh key={x} position={[x, SY + 3.2, -7.9]} scale={[2.2, 7.5, 1]} renderOrder={2}>
              <planeGeometry args={[1, 1]} />
              <primitive object={glow(i % 2 ? "#ff3fb0" : "#8a4aff", +(0.55 * b1).toFixed(2), glowSpriteTex(), { additive: true })} attach="material" />
            </mesh>
          ))
        : null}
      {/* main curtains bunched at the sides + legs */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 10.2, SY + 5.5, -0.4]} rotation={[0, 0, 0]} geometry={planeUV(1.8, 11)}>
            <primitive object={toon("#b3123e", rep(velvet, 3, 1))} attach="material" />
          </mesh>
          <M g="cyl" p={[s * 10.2, SY + 2.6, -0.3]} s={[1.6, 0.14, 0.3]} c="#e0b04a" ink={2} />
          <mesh position={[s * 10.3, SY + 5.5, -4.5]} rotation={[0, -s * Math.PI / 2, 0]} geometry={planeUV(7, 11)}>
            <primitive object={toon("#3a0c2e", rep(velvet, 4, 1))} attach="material" />
          </mesh>
        </group>
      ))}
      {/* proscenium pillars, header, valance swags */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <M p={[s * 11.3, 7, 0.1]} s={[1.2, 14, 1.0]} c="#4a2a5e" ink={3} />
          <M p={[s * 10.68, 7, 0.1]} s={[0.08, 14, 1.04]} c="#e0b04a" ink={2} />
        </group>
      ))}
      <M p={[0, 13.4, 0.1]} s={[23.8, 1.6, 1.0]} c="#4a2a5e" ink={3} />
      <M p={[0, 12.58, 0.62]} s={[23.8, 0.08, 0.06]} c="#e0b04a" ink={2} />
      {Array.from({ length: 9 }, (_, i) => {
        const x = -10 + i * 2.5;
        return <M key={i} g="sphere" p={[x, 12.35, 0.35]} s={[2.7, 1.0, 0.4]} c="#9e1038" ink={3} />;
      })}
      {Array.from({ length: 10 }, (_, i) => (
        <M key={i} g="cone8" p={[-11.25 + i * 2.5, 11.75, 0.35]} s={[0.16, 0.5, 0.16]} r={[Math.PI, 0, 0]} c="#e0b04a" ink={2} />
      ))}
      {/* the banner on the back truss */}
      <group position={bannerP}>
        <mesh geometry={bannerGeo(sag)}>
          <primitive object={toon("#ffffff", bannerClothTex(), { side: THREE.DoubleSide })} attach="material" />
        </mesh>
        {fontsReady ? (
          <mesh geometry={bannerGeo(sag)} position={[0, 0, 0.02]}>
            <primitive object={glow("#ffffff", show ? 1.35 : variant === "dark" ? 0.05 : +(0.35 + 0.5 * b1).toFixed(2), bannerTextTex(), { transparent: true })} attach="material" />
          </mesh>
        ) : null}
        {/* hanging cables */}
        <M p={[-BANNER_W / 2 + 0.3, BANNER_H / 2 + 0.75, 0]} s={[0.02, 1.5, 0.02]} c="#222" ink={false} />
        {!sag ? <M p={[BANNER_W / 2 - 0.3, BANNER_H / 2 + 0.75, 0]} s={[0.02, 1.5, 0.02]} c="#222" ink={false} /> : <M p={[BANNER_W / 2 - 0.3, BANNER_H / 2 + 0.75, 0]} s={[0.02, 1.5, 0.02]} r={[0, 0, 0.4]} c="#222" ink={false} />}
      </group>
      {!sag ? <Bulbs pts={marquee} color="#ffe6a8" k={4.2} r={0.06} level={(i) => b0 * ((i + chase) % 3 === 0 ? 1 : 0.4)} /> : null}
      {/* HEALING NIGHT · 1986 chrome sign with neon frame */}
      {!sag || variant === "empty" ? (
        <group position={[0, 5.55, -6.5]} rotation={[0, 0, sag ? -0.06 : 0]}>
          <M p={[0, 0, -0.05]} s={[7.4, 1.0, 0.08]} c="#141a3a" ink={3} />
          {fontsReady ? (
            <mesh position={[0, 0, 0.002]} scale={[7.0, 0.92, 1]}>
              <planeGeometry args={[1, 1]} />
              <primitive object={glow("#ffffff", show ? 1.5 : 0.7, subBannerTex(), { transparent: true })} attach="material" />
            </mesh>
          ) : null}
          {(
            [
              [0, 0.53, 7.5, 0.05],
              [0, -0.53, 7.5, 0.05],
              [-3.73, 0, 0.05, 1.1],
              [3.73, 0, 0.05, 1.1],
            ] as const
          ).map(([x, y, w, h], i) => (
            <mesh key={i} position={[x, y, 0.01]} scale={[w, h, 0.05]}>
              <boxGeometry args={[1, 1, 1]} />
              <primitive object={b0 > 0 ? glow(i < 2 ? "#ff4fd8" : "#4fe8ff", 1 + 3 * b0) : toon("#3a3a4a")} attach="material" />
            </mesh>
          ))}
        </group>
      ) : null}
    </group>
  );
};

/** Sequin twinkle: mostly dim, each sequin flashes for a few frames on its own period. */
const twinkle = (i: number, frame: number) => {
  const r = mulberry32(i * 131 + 7);
  const period = 24 + Math.floor(r() * 50);
  const d = (frame + Math.floor(r() * period)) % period;
  return d < 4 ? 1 - d / 5 : 0.18 + 0.12 * r();
};

// ------------------------------------------------------------------ the light rig
type Can = { p: V3; aim: V3; color: string; bank: 1 | 2 | 3; beamK: number; spread: number };
const MAG = "#ff2fa8";
const GOLD = "#ffb83a";
const CYAN = "#2fd8ff";
const VIO = "#9a4aff";

const Rig: React.FC<{ variant: StageVariant; frame: number; b1: number; b2: number; b3: number }> = ({ variant, frame, b1, b2, b3 }) => {
  const show = variant === "show";
  const cans = useMemo<Can[]>(() => {
    const out: Can[] = [];
    // front truss (key): gold/white onto the deck, a couple of magenta
    for (let i = 0; i < 8; i++) {
      const x = -8.4 + i * 2.4;
      const col = i % 3 === 1 ? MAG : i % 3 === 2 ? "#fff0d0" : GOLD;
      out.push({ p: [x, 9.35, -0.6], aim: [x * 0.35, SY, -2.2 - (i % 2) * 1.2], color: col, bank: 3, beamK: 0.1, spread: 0.05 });
    }
    // back truss (backlight): beams fanning toward the audience
    for (let i = 0; i < 9; i++) {
      const x = -9 + i * 2.25;
      const col = [MAG, VIO, CYAN][i % 3];
      out.push({ p: [x, 10.2, -6.8], aim: [x * 0.95 + (x === 0 ? 0 : Math.sign(x) * 1.2), SY, -0.6 - (i % 2) * 1.2], color: col, bank: 1, beamK: 0.2, spread: 0.05 });
    }
    // side towers: stacked cans criss-crossing the stage
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const y = 3 + k * 1.7;
        out.push({ p: [s * 10.6, y, -1.0], aim: [-s * (1 + k * 1.5), SY, -2.5 - k * 0.6], color: s < 0 ? (k % 2 ? MAG : GOLD) : k % 2 ? CYAN : VIO, bank: 2, beamK: 0.11, spread: 0.05 });
      }
    }
    return out;
  }, []);
  const level = (b: 1 | 2 | 3) => (b === 1 ? b1 : b === 2 ? b2 : b3);
  // ballyhoo beams sweeping over the crowd (show only)
  const sweeps = show
    ? [0, 1, 2, 3, 4, 5].map((k) => {
        const s = k % 2 ? 1 : -1;
        const x = 10 * Math.sin(frame * 0.019 + k * 2.1);
        const z = 15 + 11 * Math.sin(frame * 0.013 + k * 1.7 + 0.5);
        return { from: [s * (4 + (k % 3) * 2.5), 10.3, -0.6] as V3, to: [x, 1.2, z] as V3, color: [MAG, CYAN, GOLD][k % 3] };
      })
    : [];
  return (
    <group>
      <NoCast>
        <Truss a={[-10.8, 9.6, -0.6]} b={[10.8, 9.6, -0.6]} />
        <Truss a={[-10.8, 10.45, -6.8]} b={[10.8, 10.45, -6.8]} />
        <Truss a={[-6, 10.45, -6.8]} b={[-6, 9.6, -0.6]} />
        <Truss a={[6, 10.45, -6.8]} b={[6, 9.6, -0.6]} />
        {[-1, 1].map((s) => (
          <group key={s}>
            <Truss a={[s * 10.6, SY, -1.4]} b={[s * 10.6, 9.6, -1.4]} />
            <M p={[s * 10.6, SY + 0.04, -1.4]} s={[0.9, 0.08, 0.9]} c="#2a2632" ink={2} />
          </group>
        ))}
        {/* chain hoists */}
        {[-8, 0, 8].map((x) => (
          <M key={x} p={[x, 13.3, -0.6]} s={[0.03, 7.2, 0.03]} c="#3a3640" ink={false} />
        ))}
        {[-8, 0, 8].map((x) => (
          <M key={`b${x}`} p={[x, 13.7, -6.8]} s={[0.03, 6.4, 0.03]} c="#3a3640" ink={false} />
        ))}
        {cans.map((c, i) => {
          const on = level(c.bank);
          // the front key beams breathe a little; side towers wobble aims in the show
          const wob = show && c.bank === 2 ? Math.sin(frame * 0.03 + i) * 0.8 : 0;
          const aim: V3 = [c.aim[0] + wob, c.aim[1], c.aim[2]];
          return <ParCan key={i} p={c.p} aim={aim} color={c.color} on={on} frame={frame} beamK={c.beamK} spread={c.spread} />;
        })}
        {sweeps.map((s, i) => (
          <group key={`sw${i}`}>
            <ParCan p={s.from} aim={s.to} color={s.color} on={1} frame={frame} beamK={0.1} spread={0.04} />
            <Pool p={[s.to[0], 1.45, s.to[2]]} w={3.4} d={3.4} color={s.color} k={0.18} />
          </group>
        ))}
      </NoCast>
      {/* light pools on the deck under the key + towers */}
      {b3 > 0 ? <Pool p={[STAGE.center[0], SY + 0.015, STAGE.center[2]]} w={6.5} d={5} color="#ffd8a0" k={0.42 * b3} /> : null}
      {b2 > 0 ? (
        <>
          <Pool p={[-2.6, SY + 0.014, -3.4]} w={5} d={4} color={MAG} k={0.3 * b2} />
          <Pool p={[2.6, SY + 0.014, -3.4]} w={5} d={4} color={CYAN} k={0.28 * b2} />
        </>
      ) : null}
    </group>
  );
};

// ------------------------------------------------------------------ seating: risers, balcony, chairs
const Seating: React.FC<{ variant: StageVariant }> = ({ variant }) => {
  const show = variant === "show";
  const places = useMemo<ChairPlace[]>(() => {
    return SEATS.map((s, i) => {
      const r = mulberry32(31 * (i + 5));
      if (show) return { p: s.p, yaw: (r() - 0.5) * 0.06 };
      const a = r();
      if (!s.balcony && a < 0.07) {
        return { p: [s.p[0] + (r() - 0.5) * 0.3, s.p[1], s.p[2] + 0.1 + r() * 0.2] as V3, yaw: (r() - 0.5) * 1.2, tip: 1.38 + r() * 0.1 };
      }
      if (a < 0.3) return { p: [s.p[0] + (r() - 0.5) * 0.14, s.p[1], s.p[2] + (r() - 0.5) * 0.14] as V3, yaw: (r() - 0.5) * 0.55 };
      return { p: s.p, yaw: (r() - 0.5) * 0.08 };
    });
  }, [show]);
  const rows = Array.from({ length: HALL.ROWS - HALL.FLAT_ROWS }, (_, k) => HALL.FLAT_ROWS + 1 + k);
  const aisleLamps = useMemo(() => {
    const pts: V3[] = [];
    for (const r of rows) for (const x of [-HALL.AISLE_X + 0.08, HALL.AISLE_X - 0.08]) pts.push([x, rowY(r) - 0.08, rowZ(r) - 0.5 + 0.02]);
    for (let r = 1; r <= HALL.FLAT_ROWS; r += 1) for (const x of [-HALL.AISLE_X, HALL.AISLE_X]) pts.push([x, 0.04, rowZ(r) - 0.3]);
    return pts;
  }, [rows]);
  const balc = Array.from({ length: HALL.BALC_ROWS }, (_, k) => k + 1);
  const balcBulbs = useMemo(() => {
    const pts: V3[] = [];
    for (let x = -16.6; x <= 16.6; x += 0.5) pts.push([x, HALL.BALC_Y + 0.95, HALL.BALC_Z - 0.18]);
    return pts;
  }, []);
  const soffit = useMemo(() => {
    const pts: V3[] = [];
    for (let z = HALL.BALC_Z + 1.2; z < HALL.BACK_Z; z += 2.6) for (let x = -15; x <= 15; x += 2.5) pts.push([x + (z % 2), 5.86, z]);
    return pts;
  }, []);
  return (
    <NoCast>
      {/* raked risers */}
      {rows.map((r) => (
        <M key={r} g={boxUV(2 * WX - 0.2, rowY(r), 1.0)} p={[0, rowY(r) / 2, rowZ(r)]} c="#3a2a4e" ink={2} />
      ))}
      <M g={boxUV(2 * WX - 0.2, rowY(HALL.ROWS), HALL.BACK_Z - rowZ(HALL.ROWS) - 0.5)} p={[0, rowY(HALL.ROWS) / 2, (HALL.BACK_Z + rowZ(HALL.ROWS) + 0.5) / 2]} c="#3a2a4e" ink={2} />
      <Bulbs pts={aisleLamps} color="#ffb050" k={variant === "dark" ? 2.2 : 3} r={0.035} level={() => 1} />
      {/* balcony tiers, soffit, parapet with a bulb row */}
      {balc.map((b) => (
        <M key={b} g={boxUV(2 * WX - 0.2, balcY(b) - 6.0, HALL.BALC_DZ)} p={[0, (balcY(b) + 6.0) / 2, balcZ(b)]} c="#3a2a4e" ink={2} />
      ))}
      <M g={boxUV(2 * WX - 0.2, HALL.CEIL_Y - 6.0, HALL.BACK_Z - balcZ(HALL.BALC_ROWS) - 0.47)} p={[0, 6.0 + 1.6, (HALL.BACK_Z + balcZ(HALL.BALC_ROWS) + 0.47) / 2]} s={[1, 3.2 / (HALL.CEIL_Y - 6.0), 1]} c="#3a2a4e" ink={2} />
      <M p={[0, (HALL.BALC_Y + 1.0 + 5.9) / 2, HALL.BALC_Z + 0.15]} s={[2 * WX - 0.2, HALL.BALC_Y + 1.0 - 5.9, 0.35]} c="#4a2a5e" ink={3} />
      <M p={[0, HALL.BALC_Y + 1.04, HALL.BALC_Z + 0.15]} s={[2 * WX - 0.1, 0.08, 0.42]} c="#e0b04a" ink={2} />
      <M p={[0, 5.95, (HALL.BALC_Z + HALL.BACK_Z) / 2]} s={[2 * WX - 0.2, 0.12, HALL.BACK_Z - HALL.BALC_Z]} c="#22162e" ink={false} />
      <Bulbs pts={balcBulbs} color="#ffd080" k={variant === "dark" ? 0 : 3} r={0.05} level={() => (variant === "dark" ? 0 : 1)} off="#2a2028" />
      <Bulbs pts={soffit} color="#ffc070" k={variant === "dark" ? 0 : 1.8} r={0.04} level={() => (variant === "dark" ? 0 : 1)} off="#2a2028" />
      {[-15.6, 15.6].map((x) => (
        <M key={x} g="cyl" p={[x, 3.5, HALL.BALC_Z + 0.4]} s={[0.5, 7, 0.5]} c="#4a2a5e" ink={2} />
      ))}
      {/* follow-spot fixture on the balcony */}
      <FollowSpotFixture />
      {/* folding chairs */}
      <FoldingChairs places={places} ink={show ? false : 1.5} />
    </NoCast>
  );
};

const FollowSpotFixture: React.FC = () => {
  const o = STAGE.spotOrigin;
  const q = alignY(o, [0, 2, 0]);
  return (
    <group>
      <group position={o} quaternion={q}>
        <M g="cyl" p={[0, -0.55, 0]} s={[0.36, 1.1, 0.36]} c="#2a2832" ink={2} />
        <M g="cyl" p={[0, 0.02, 0]} s={[0.42, 0.06, 0.42]} c="#3a3842" ink={2} />
      </group>
      <M p={[o[0], (o[1] + HALL.BALC_Y) / 2 - 0.2, o[2] + 0.55]} s={[0.08, o[1] - HALL.BALC_Y - 0.3, 0.08]} c="#2a2832" ink={2} />
    </group>
  );
};

// ------------------------------------------------------------------ litter (empty / dark)
const Litter: React.FC = () => {
  const sets = useMemo(() => {
    const out: THREE.Matrix4[][] = [[], [], [], []];
    const r = mulberry32(4242);
    const o = new THREE.Object3D();
    for (let i = 0; i < 520; i++) {
      const kind = Math.floor(r() * 4);
      let x: number;
      let z: number;
      if (r() < 0.35) {
        x = (r() - 0.5) * 2 * HALL.AISLE_X;
        z = 3.9 + r() * 24;
      } else {
        x = (r() - 0.5) * 30;
        z = 4 + r() * 27;
      }
      const row = Math.round(z - 3.6);
      const y = row > HALL.FLAT_ROWS ? rowY(Math.min(HALL.ROWS, row)) : 0;
      o.position.set(x, y + 0.006 + (i % 7) * 0.0008, z);
      o.rotation.set(-Math.PI / 2, 0, r() * Math.PI * 2);
      const s = kind === 3 ? 0.14 : 0.24;
      o.scale.set(s * (kind === 3 ? 1 : 1.2), s, 1);
      o.updateMatrix();
      out[kind].push(o.matrix.clone());
    }
    // a few prayer cards and flyers on the deck + runway
    for (let i = 0; i < 40; i++) {
      o.position.set((r() - 0.5) * 12, SY + 0.007, -4 + r() * 6.5);
      o.rotation.set(-Math.PI / 2, 0, r() * Math.PI * 2);
      o.scale.set(0.29, 0.24, 1);
      o.updateMatrix();
      out[i % 2].push(o.matrix.clone());
    }
    return out;
  }, []);
  const lt = litterTex();
  return (
    <>
      {sets.map((mats, k) => (
        <LitterSet key={k} mats={mats} tex={rep(lt, 0.25, 1, k * 0.25, 0)} />
      ))}
    </>
  );
};
const LitterSet: React.FC<{ mats: THREE.Matrix4[]; tex: THREE.Texture }> = ({ mats, tex }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }),
      mats.length,
    );
    mats.forEach((mm, i) => m.setMatrixAt(i, mm));
    m.frustumCulled = false;
    return m;
  }, [mats, tex]);
  return <primitive object={mesh} />;
};

// ------------------------------------------------------------------ haze
const hazeMatCache = new Map<string, THREE.SpriteMaterial>();
const Haze: React.FC<{ variant: StageVariant; frame: number; b: number }> = ({ variant, frame, b }) => {
  const puffs = useMemo(() => {
    const r = mulberry32(99);
    return Array.from({ length: 16 }, (_, i) => ({
      p: [(r() - 0.5) * 26, 5 + r() * 8, 2 + r() * 24] as V3,
      s: 9 + r() * 9,
      c: [MAG, VIO, "#ff8a5a", CYAN][i % 4],
      ph: r() * 6.28,
    }));
  }, []);
  const k = variant === "show" ? 0.16 : variant === "empty" ? 0.09 * (0.4 + 0.6 * b) : 0.04;
  return (
    <group>
      {puffs.map((p, i) => {
        const col = variant === "show" ? p.c : variant === "empty" ? "#b8c0e0" : "#5a6a9a";
        const key = `${col}|${k.toFixed(3)}`;
        let m = hazeMatCache.get(key);
        if (!m) {
          m = new THREE.SpriteMaterial({ map: hazeTex(), color: new THREE.Color(col), transparent: true, opacity: k, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
          hazeMatCache.set(key, m);
        }
        const dx = Math.sin(frame * 0.006 + p.ph) * 1.2;
        const dy = Math.sin(frame * 0.004 + p.ph * 2) * 0.4;
        return <sprite key={i} material={m} position={[p.p[0] + dx, p.p[1] + dy, p.p[2]]} scale={[p.s, p.s * 0.6, 1]} />;
      })}
    </group>
  );
};

// ------------------------------------------------------------------ god-ray
const GodRay: React.FC<{ k: number; frame: number }> = ({ k, frame }) => {
  const top = STAGE.rig;
  const bot: V3 = [STAGE.center[0], SY, STAGE.center[2]];
  const motes = useMemo(() => {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(new Float32Array(260 * 3), 3));
    const mat = new THREE.PointsMaterial({ map: dotTex(), size: 0.07, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: new THREE.Color(3, 2.6, 1.8) });
    const pts = new THREE.Points(geom, mat);
    pts.frustumCulled = false;
    return pts;
  }, []);
  const pos = motes.geometry.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const r = mulberry32(i * 977 + 13);
    const h = r();
    const speed = 0.004 + r() * 0.006;
    const y = SY + 0.2 + (((h - frame * speed) % 1) + 1) % 1 * (top[1] - SY - 0.6);
    const t = (y - SY) / (top[1] - SY);
    const rad = (0.15 + 1.4 * (1 - t) + 0.45 * t) * Math.sqrt(r());
    const a = r() * Math.PI * 2 + frame * 0.004 * (r() - 0.5);
    pos.setXYZ(i, bot[0] + Math.cos(a) * rad, y, bot[2] + Math.sin(a) * rad);
  }
  pos.needsUpdate = true;
  (motes.material as THREE.PointsMaterial).opacity = k;
  return (
    <group>
      <Beam from={top} to={bot} r0={0.45} r1={1.6} color="#fff1c8" k={1.25 * k} frame={frame} soft={1.0} />
      <Beam from={top} to={bot} r0={0.9} r1={3.0} color="#ffd890" k={0.45 * k} frame={frame} soft={1.4} />
      <primitive object={motes} />
      <GlowSprite p={top} size={4.5} color="#fff0c0" opacity={Math.min(1, 1.2 * k)} />
      <Pool p={[bot[0], SY + 0.02, bot[2]]} w={3.8} d={3.8} color="#fff0c8" k={1.6 * k} />
    </group>
  );
};

// ------------------------------------------------------------------ follow-spot
const FollowSpot: React.FC<{ spot: { target: V3; on: number } | null; frame: number }> = ({ spot, frame }) => {
  if (!spot) return null;
  const o = STAGE.spotOrigin;
  const t = spot.target;
  const L = dist3(o, t);
  const R = 0.95;
  return (
    <group>
      <Beam from={o} to={t} r0={0.18} r1={R} color="#fff2dc" k={0.95 * spot.on} frame={frame} soft={1.2} />
      <GlowSprite p={o} size={3.2} color="#fff6e8" opacity={Math.min(1, spot.on)} />
      <GlowSprite p={o} size={1.0} color="#ffffff" opacity={Math.min(1, spot.on)} />
      <Pool p={[t[0], t[1] + 0.02, t[2]]} w={R * 2.4} d={R * 2.4 * (1 + 0.2 * Math.min(2, L / 20))} color="#fff2dc" k={1.5 * spot.on} />
    </group>
  );
};
