import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { GlowRect } from "./pen";
import { CENTER_X, DESIGN_H, DESIGN_W, PPM, RES, SOLE_Y, animKey, drawCharacter } from "./toon";
import type { Carry, CharId, Expr, PhotoKind, Pose } from "./types";
import { isSeatedPose } from "./types";

export type CharacterProps = {
  char: CharId;
  pose: Pose;
  expr: Expr;
  position: [number, number, number]; // ground contact point (between the feet / under the seat)
  frame: number; // frames since this pose started
  facing?: 1 | -1 | 0; // 1 faces screen-right, -1 screen-left, 0 front / 3-4 front
  talking?: boolean; // animated mouth
  tint?: string; // scene light multiplier
  scale?: number; // 1 = default height for that char
  // ---- optional extras
  carry?: Carry; // prop in hands for stand/walk/run/shakeHead ("box" | "twoBoxes" | "envelope" | "letter")
  photo?: PhotoKind; // sitHoldPhoto: "margaret" (framed, default) | "war" (loose old photo)
  seatHeight?: number; // seated poses: seat height in metres (default 0.47)
  mirror?: boolean; // mirror a facing=0 pose (e.g. welcoming hand on the other side)
  shadow?: boolean; // contact shadow (default true)
  shadowOpacity?: number; // default 0.38
  frontOffset?: number; // metres the card is pushed toward the camera (default 0.26 for seated poses with facing=0, so knees clear the seat; else 0)
  tableHeight?: number | null; // table poses: table top height in metres (default 0.76; leokid 0.6)
  res?: number | null; // texture px per design px (default 2; use 3 for big close-ups)
  phoneGlow?: number | null; // HDR multiplier of the lit-phone glow quad (default 1, 0 = off)
  opacity?: number | null; // 0..1 whole-card opacity ("invisible" fantasy), shadow + glows fade too (default 1)
  sheen?: number | null; // 0..1 lemon-juice glisten on the face: highlights, twinkles, a drop (default 0)
  drip?: number | null; // 0..1 the juice drop runs temple -> jaw (0..0.85) then falls; null = resting drop
  sweat?: number | null; // 0..1 sweat drops on the forehead / temples (default 0)
  glow?: number | null; // 0..1 purple / cyan mystic aura around both hands, HDR (default 0)
  bend?: number | null; // 0..1 spoon bend for spoon props (carry "spoon", stareSpoon, strain, handsOver, showSpoon...)
};

let glowTex: THREE.Texture | null = null;
const getGlowTex = () => {
  if (glowTex) return glowTex;
  // rounded screen core with a soft edge (the quad is ~1.12x the screen)
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d") as CanvasRenderingContext2D;
  ctx.filter = "blur(5px)";
  ctx.fillStyle = "rgba(255,255,255,1)";
  ctx.beginPath();
  ctx.roundRect(18, 18, 92, 92, 14);
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  glowTex = t;
  return t;
};
const MAX_GLOWS = 2;

let auraTex: THREE.Texture | null = null;
const getAuraTex = () => {
  if (auraTex) return auraTex;
  // soft radial halo: white-cyan core, purple rim
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d") as CanvasRenderingContext2D;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(200,255,255,0.9)");
  g.addColorStop(0.22, "rgba(110,235,255,0.65)");
  g.addColorStop(0.5, "rgba(170,100,255,0.4)");
  g.addColorStop(1, "rgba(120,60,220,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  auraTex = t;
  return t;
};
const MAX_AURAS = 2;

let shadowTex: THREE.Texture | null = null;
const getShadowTex = () => {
  if (shadowTex) return shadowTex;
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d") as CanvasRenderingContext2D;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.45, "rgba(255,255,255,0.75)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  shadowTex = t;
  return t;
};

const Y_AXIS = new THREE.Vector3(0, 1, 0);

export const Character: React.FC<CharacterProps> = ({
  char,
  pose,
  expr,
  position,
  frame,
  facing = 0,
  talking = false,
  tint = "#ffffff",
  scale = 1,
  carry = null,
  photo = "margaret",
  seatHeight,
  mirror = false,
  shadow = true,
  shadowOpacity = 0.38,
  frontOffset,
  tableHeight = null,
  res = null,
  phoneGlow = null,
  opacity = null,
  sheen = null,
  drip = null,
  sweat = null,
  glow = null,
  bend = null,
}) => {
  const op = Math.max(0, Math.min(1, opacity ?? 1));
  const R = res ?? RES;
  const canvas = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = DESIGN_W * R;
    c.height = DESIGN_H * R;
    return c;
  }, [R]);
  const texture = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    return t;
  }, [canvas]);

  const params = {
    char,
    pose,
    expr,
    frame,
    facing,
    talking,
    carry: carry ?? null,
    photo,
    seatHeight: seatHeight ?? null,
    mirror,
    tableHeight: tableHeight ?? null,
    res: R,
    sheen: sheen ?? 0,
    drip: drip ?? null,
    sweat: sweat ?? 0,
    glow: glow ?? 0,
    bend: bend ?? 0,
  };
  const key = `${char}|${pose}|${expr}|${facing}|${talking}|${carry}|${photo}|${seatHeight}|${mirror}|${tableHeight}|${R}|${sheen}|${drip}|${sweat}|${glow}|${bend}|${animKey(params)}`;
  const lastKey = useRef("");
  const glowsRef = useRef<GlowRect[]>([]);
  if (lastKey.current !== key) {
    // Pure function of props: redraw synchronously during render so the
    // texture matches this frame (Remotion renders frames out of order).
    const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
    glowsRef.current = drawCharacter(ctx, params);
    texture.needsUpdate = true;
    lastKey.current = key;
  }

  const geom = useMemo(() => {
    const w = DESIGN_W / PPM;
    const h = DESIGN_H / PPM;
    const g = new THREE.PlaneGeometry(w, h);
    g.translate(0, h / 2 - (DESIGN_H - SOLE_Y) / PPM, 0);
    return g;
  }, []);

  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        alphaTest: 0.3,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [texture],
  );
  material.color.set(tint);
  material.opacity = op;
  material.alphaTest = Math.max(0.02, 0.3 * op);
  material.depthWrite = op > 0.99;

  const shadowMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: getShadowTex(),
        color: "#1b1020",
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        toneMapped: false,
      }),
    [],
  );
  shadowMat.opacity = shadowOpacity * op;

  const seated = isSeatedPose(pose, seatHeight);
  const offRef = useRef(0);
  offRef.current = frontOffset ?? (seated && facing === 0 ? 0.26 : 0);
  const meshRef = useRef<THREE.Mesh>(null);
  // Billboard around Y: computed per render pass from the camera actually in
  // use, so it is a pure function of the scene state (no useFrame).
  // `local` (optional) is a card-space matrix applied after the billboard.
  const makeBillboard = (local: { current: THREE.Matrix4 } | null) => {
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    const c = new THREE.Vector3();
    const q = new THREE.Quaternion();
    return function (this: THREE.Mesh, _r: THREE.WebGLRenderer, _s: THREE.Scene, camera: THREE.Camera) {
      const mesh = this;
      const pm = mesh.parent ? mesh.parent.matrixWorld : mesh.matrixWorld;
      p.setFromMatrixPosition(pm);
      s.setFromMatrixScale(pm);
      c.setFromMatrixPosition(camera.matrixWorld);
      const yaw = Math.atan2(c.x - p.x, c.z - p.z);
      const off = offRef.current * s.x;
      if (off !== 0) {
        p.x += Math.sin(yaw) * off;
        p.z += Math.cos(yaw) * off;
      }
      q.setFromAxisAngle(Y_AXIS, yaw);
      mesh.matrixWorld.compose(p, q, s);
      if (local) mesh.matrixWorld.multiply(local.current);
      mesh.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld);
      mesh.normalMatrix.getNormalMatrix(mesh.modelViewMatrix);
    };
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const onBeforeRender = useMemo(() => makeBillboard(null), []);

  // HDR glow quads over lit phone screens (bloom catches them)
  const glowLocals = useMemo(() => Array.from({ length: MAX_GLOWS }, () => ({ current: new THREE.Matrix4() })), []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const glowHooks = useMemo(() => glowLocals.map((l) => makeBillboard(l)), [glowLocals]);
  const glowGeom = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const glowMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: getGlowTex(),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        fog: false,
      }),
    [],
  );
  const gk = (phoneGlow ?? 1) * op;
  glowMat.color.setRGB(0.8 * gk, 0.95 * gk, 1.15 * gk);
  const glows = gk > 0 ? glowsRef.current.filter((g) => g.kind !== "aura").slice(0, MAX_GLOWS) : [];
  glows.forEach((g, i) => {
    const x = (g.cx - CENTER_X) / PPM;
    const y = (SOLE_Y - g.cy) / PPM;
    const m = glowLocals[i].current;
    m.compose(
      new THREE.Vector3(x, y, 0.012),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -g.rot),
      new THREE.Vector3((g.w / PPM) * 1.15, (g.h / PPM) * 1.1, 1),
    );
  });

  // HDR mystic aura quads around the hands (soft, additive: bloom makes them glow)
  const auraLocals = useMemo(() => Array.from({ length: MAX_AURAS }, () => ({ current: new THREE.Matrix4() })), []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const auraHooks = useMemo(() => auraLocals.map((l) => makeBillboard(l)), [auraLocals]);
  const auraMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: getAuraTex(),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        fog: false,
      }),
    [],
  );
  const ak = Math.max(0, Math.min(1, glow ?? 0)) * op * (0.85 + 0.15 * Math.sin(frame * 0.31));
  auraMat.color.setRGB(2.2 * ak, 2.2 * ak, 2.2 * ak);
  const auras = ak > 0.001 ? glowsRef.current.filter((g) => g.kind === "aura").slice(0, MAX_AURAS) : [];
  auras.forEach((g, i) => {
    const x = (g.cx - CENTER_X) / PPM;
    const y = (SOLE_Y - g.cy) / PPM;
    const sc = 1 + 0.06 * Math.sin(frame * 0.23 + i * 2);
    auraLocals[i].current.compose(
      new THREE.Vector3(x, y, 0.02),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), frame * 0.02 * (i ? -1 : 1)),
      new THREE.Vector3((g.w / PPM) * sc, (g.h / PPM) * sc, 1),
    );
  });

  useEffect(
    () => () => {
      texture.dispose();
      material.dispose();
      geom.dispose();
      shadowMat.dispose();
      glowGeom.dispose();
      glowMat.dispose();
      auraMat.dispose();
    },
    [texture, material, geom, shadowMat, glowGeom, glowMat, auraMat],
  );

  const fwd = facing === 0 ? 0 : facing;
  return (
    <group position={position} scale={scale}>
      <mesh
        ref={meshRef}
        geometry={geom}
        material={material}
        onBeforeRender={onBeforeRender}
        name={`character-${char}`}
        userData={{ isCharacter: true }}
        frustumCulled={false}
      />
      {glows.map((_, i) => (
        <mesh
          key={`glow${i}`}
          geometry={glowGeom}
          material={glowMat}
          onBeforeRender={glowHooks[i]}
          userData={{ isCharacter: true }}
          frustumCulled={false}
          renderOrder={2}
        />
      ))}
      {auras.map((_, i) => (
        <mesh
          key={`aura${i}`}
          geometry={glowGeom}
          material={auraMat}
          onBeforeRender={auraHooks[i]}
          userData={{ isCharacter: true }}
          frustumCulled={false}
          renderOrder={3}
        />
      ))}
      {shadow ? (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[seated ? fwd * 0.12 : 0, 0.004, seated && facing === 0 ? 0.12 : 0]}
          material={shadowMat}
          renderOrder={-1}
          userData={{ isCharacterShadow: true }}
        >
          <planeGeometry args={[seated ? 0.85 : 0.62, seated ? 0.6 : 0.36]} />
        </mesh>
      ) : null}
    </group>
  );
};
