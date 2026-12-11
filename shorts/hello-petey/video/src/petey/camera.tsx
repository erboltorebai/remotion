import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import * as THREE from "three";

export type V3 = [number, number, number];
export type CamKey = {
  f: number; // local frame within the shot
  pos: V3;
  look: V3;
  fov?: number;
  roll?: number; // degrees
};

const smoother = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

export const camAt = (keys: CamKey[], f: number) => {
  if (f <= keys[0].f) {
    return keys[0];
  }
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (f >= a.f && f <= b.f) {
      const t = smoother((f - a.f) / Math.max(1, b.f - a.f));
      return {
        f,
        pos: lerp3(a.pos, b.pos, t),
        look: lerp3(a.look, b.look, t),
        fov: lerp(a.fov ?? 40, b.fov ?? 40, t),
        roll: lerp(a.roll ?? 0, b.roll ?? 0, t),
      };
    }
  }
  return keys[keys.length - 1];
};

// Flip-shake: sign flips every frame, decays over 7 frames.
export const kickAt = (kicks: number[], f: number, amp = 0.035) => {
  let x = 0;
  for (const k of kicks) {
    const d = f - k;
    if (d >= 0 && d < 7) {
      x += (d % 2 === 0 ? 1 : -1) * amp * (1 - d / 7);
    }
  }
  return x;
};

export const CameraRig: React.FC<{
  keys: CamKey[];
  frame: number; // local frame
  creep?: number; // fractional fov shrink per frame (push-in on holds)
  kicks?: number[]; // local frames of impact shakes
}> = ({ keys, frame, creep = 0.0022, kicks = [] }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const c = camAt(keys, frame);
  const shake = kickAt(kicks, frame);
  useLayoutEffect(() => {
    camera.position.set(c.pos[0] + shake, c.pos[1] + shake * 0.6, c.pos[2]);
    camera.up.set(0, 1, 0);
    camera.lookAt(c.look[0], c.look[1], c.look[2]);
    if (c.roll) {
      camera.rotateZ((c.roll * Math.PI) / 180);
    }
    camera.fov = (c.fov ?? 40) * (1 - creep * frame);
    camera.near = 0.05;
    camera.far = 400;
    camera.updateProjectionMatrix();
  });
  return null;
};
