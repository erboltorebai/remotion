import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { DESIGN_H, DESIGN_W, PPM, RES, SOLE_Y, animKey, drawCharacter } from "./toon";
import type { Carry, CharId, Expr, PhotoKind, Pose } from "./types";
import { SEATED_POSES } from "./types";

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
};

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
}) => {
  const canvas = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = DESIGN_W * RES;
    c.height = DESIGN_H * RES;
    return c;
  }, []);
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
  };
  const key = `${char}|${pose}|${expr}|${facing}|${talking}|${carry}|${photo}|${seatHeight}|${mirror}|${animKey(params)}`;
  const lastKey = useRef("");
  if (lastKey.current !== key) {
    // Pure function of props: redraw synchronously during render so the
    // texture matches this frame (Remotion renders frames out of order).
    const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
    drawCharacter(ctx, params);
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
  shadowMat.opacity = shadowOpacity;

  const seated = SEATED_POSES.includes(pose);
  const offRef = useRef(0);
  offRef.current = frontOffset ?? (seated && facing === 0 ? 0.26 : 0);
  const meshRef = useRef<THREE.Mesh>(null);
  // Billboard around Y: computed per render pass from the camera actually in
  // use, so it is a pure function of the scene state (no useFrame).
  const onBeforeRender = useMemo(() => {
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    const c = new THREE.Vector3();
    const q = new THREE.Quaternion();
    return (_r: THREE.WebGLRenderer, _s: THREE.Scene, camera: THREE.Camera) => {
      const mesh = meshRef.current;
      if (!mesh) return;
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
    };
  }, []);

  useEffect(
    () => () => {
      texture.dispose();
      material.dispose();
      geom.dispose();
      shadowMat.dispose();
    },
    [texture, material, geom, shadowMat],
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
