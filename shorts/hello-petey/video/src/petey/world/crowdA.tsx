// The painted 2D crowd of the crusade hall: one instanced mesh of flat toon cutout cards (atlas in paintA),
// fronts toward the stage, backs of heads (dark, rim-lit by the stage) toward the back of the hall.
// Seat layout is shared with the folding chairs. Pure function of `frame`.
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { HALL, HERO_SEATS, STAGE, balcY, balcZ, rowY, rowZ } from "./anchors";
import { CROWD_ROWS, CROWD_VARIANTS, crowdAtlasTex } from "./paintA";
import { V3, mulberry32 } from "./toon";

export type Seat = { id: string; p: V3; balcony: boolean; row: number };

/** Every seat in the hall (floor rows r1..r28 + balcony b1..b8). id = "r{row}s{n}" / "b{row}s{n}", n from screen-left (-X). */
export const SEATS: Seat[] = (() => {
  const out: Seat[] = [];
  const xs: number[] = [];
  for (let i = 0; i < HALL.OUTER_N; i++) xs.push(-(HALL.OUTER_X0 + HALL.SEAT_DX * (HALL.OUTER_N - 1 - i)));
  for (let i = 0; i < HALL.INNER_N; i++) xs.push(-(HALL.INNER_X0 + HALL.SEAT_DX * (HALL.INNER_N - 1 - i)));
  for (let i = 0; i < HALL.INNER_N; i++) xs.push(HALL.INNER_X0 + HALL.SEAT_DX * i);
  for (let i = 0; i < HALL.OUTER_N; i++) xs.push(HALL.OUTER_X0 + HALL.SEAT_DX * i);
  for (let r = 1; r <= HALL.ROWS; r++) {
    xs.forEach((x, n) => out.push({ id: `r${r}s${n}`, p: [+x.toFixed(3), rowY(r), rowZ(r)], balcony: false, row: r }));
  }
  for (let b = 1; b <= HALL.BALC_ROWS; b++) {
    let n = 0;
    for (let x = -15.4; x <= 15.41; x += HALL.SEAT_DX) {
      if (Math.abs(x) < 0.7 || Math.abs(Math.abs(x) - 8.4) < 0.5) continue;
      out.push({ id: `b${b}s${n}`, p: [+x.toFixed(3), balcY(b), balcZ(b)], balcony: true, row: b });
      n++;
    }
  }
  return out;
})();

const h2 = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[2] - b[2]) + Math.abs(a[1] - b[1]);
/** Seats that never get a crowd card (within 0.55 m of the hero anchors). */
export const HERO_FREE = new Set(SEATS.filter((s) => HERO_SEATS.some((h) => h2(s.p, h) < 0.55)).map((s) => s.id));

/** Ids of crowd people within `r` metres (horizontal) of point p, for Stage `hide` near hero shots. */
export const crowdIdsNear = (p: V3, r: number): string[] =>
  SEATS.filter((s) => Math.hypot(s.p[0] - p[0], s.p[2] - p[2]) < r && Math.abs(s.p[1] - p[1]) < 2).map((s) => s.id);

// ------------------------------------------------------------------ shader
const CARD_W = 0.73;
const CARD_H = 1.3;
const CARD_Y0 = 0.4; // card bottom above the seat's floor point (seated)

const crowdMaterial = (() => {
  let m: THREE.MeshBasicMaterial | null = null;
  return () => {
    if (m) return m;
    m = new THREE.MeshBasicMaterial({
      map: crowdAtlasTex(),
      alphaTest: 0.4,
      side: THREE.DoubleSide,
      fog: true,
    });
    const uniforms = {
      uRim: { value: new THREE.Color(1.25, 0.5, 0.95) },
      uBackDark: { value: 0.36 },
    };
    m.userData.uniforms = uniforms;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uRim = uniforms.uRim;
      sh.uniforms.uBackDark = uniforms.uBackDark;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec3 aCell;\nvarying vec3 vCell;\nvarying vec2 vCUv;")
        .replace("#include <uv_vertex>", "#include <uv_vertex>\nvCell = aCell;\nvCUv = uv;");
      sh.fragmentShader = sh.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
uniform vec3 uRim;
uniform float uBackDark;
varying vec3 vCell;
varying vec2 vCUv;
vec2 crowdUV(vec2 u, float row) {
  u = clamp(u, 0.006, 0.994);
  return vec2((vCell.x + u.x) / ${CROWD_VARIANTS.toFixed(1)}, 1.0 - (row + 1.0 - u.y) / ${CROWD_ROWS.toFixed(1)});
}`,
        )
        .replace(
          "#include <map_fragment>",
          `float cBack = gl_FrontFacing ? 0.0 : 1.0;
vec2 cu = vec2(mix(vCUv.x, 1.0 - vCUv.x, vCell.z), vCUv.y);
float cRow = vCell.y * 2.0 + cBack;
vec4 cTex = texture2D(map, crowdUV(cu, cRow));
float cRim = 0.0;
if (cBack > 0.5) {
  float aU = texture2D(map, crowdUV(cu + vec2(0.0, 0.013), cRow)).a;
  float aL = texture2D(map, crowdUV(cu + vec2(-0.024, 0.005), cRow)).a;
  float aR = texture2D(map, crowdUV(cu + vec2(0.024, 0.005), cRow)).a;
  cRim = clamp(cTex.a - min(aU, min(aL, aR)), 0.0, 1.0);
}
diffuseColor *= cTex;`,
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
#ifdef USE_INSTANCING_COLOR
float cLum = dot(vColor, vec3(0.3, 0.55, 0.15));
#else
float cLum = 1.0;
#endif
if (cBack > 0.5) diffuseColor.rgb = mix(diffuseColor.rgb * uBackDark, uRim * clamp(cLum * 1.2, 0.15, 1.0), cRim * 0.9);`,
        );
    };
    m.customProgramCacheKey = () => "crowdA";
    return m;
  };
})();

const cardGeo = (() => {
  let g: THREE.PlaneGeometry | null = null;
  return () => {
    if (!g) {
      g = new THREE.PlaneGeometry(CARD_W, CARD_H);
      g.translate(0, CARD_H / 2, 0);
    }
    return g;
  };
})();

type Person = {
  seat: Seat;
  v: number;
  flip: number;
  s: number;
  ph: number;
  armT: number;
  standT: number;
  always: boolean;
};

export type CrowdLight = {
  /** base light colour at a seat (before beams / spot) */
  base: (p: V3, balcony: boolean) => [number, number, number];
  /** moving coloured washes over the audience */
  sweeps: boolean;
};

export const Crowd: React.FC<{
  frame: number;
  cheer: number;
  spot: { target: V3; on: number } | null;
  godRay: number;
  hide: string[] | null;
  light: CrowdLight;
}> = ({ frame, cheer, spot, godRay, hide, light }) => {
  const people = useMemo<Person[]>(() => {
    const out: Person[] = [];
    SEATS.forEach((seat, i) => {
      if (HERO_FREE.has(seat.id)) return;
      const r = mulberry32(7919 * (i + 11));
      if (r() < 0.025) return; // a few empty seats
      out.push({
        seat,
        v: Math.floor(r() * CROWD_VARIANTS),
        flip: r() < 0.5 ? 0 : 1,
        s: 0.9 + r() * 0.16,
        ph: r() * Math.PI * 2,
        armT: 0.05 + r() * 0.75,
        standT: 0.15 + r() * 0.7,
        always: r() < 0.07,
      });
    });
    return out;
  }, []);

  const mesh = useMemo(() => {
    const geom = cardGeo().clone();
    const cells = new Float32Array(people.length * 3);
    geom.setAttribute("aCell", new THREE.InstancedBufferAttribute(cells, 3));
    const m = new THREE.InstancedMesh(geom, crowdMaterial(), people.length);
    const white = new THREE.Color(1, 1, 1);
    for (let i = 0; i < people.length; i++) m.setColorAt(i, white);
    m.frustumCulled = false;
    return m;
  }, [people]);

  const hidden = useMemo(() => new Set(hide ?? []), [hide]);

  useLayoutEffect(() => {
    const cellAttr = mesh.geometry.getAttribute("aCell") as THREE.InstancedBufferAttribute;
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    const sweeps = light.sweeps
      ? [0, 1, 2].map((k) => ({
          x: 10 * Math.sin(frame * 0.019 + k * 2.1),
          z: 15 + 11 * Math.sin(frame * 0.013 + k * 1.7 + 0.5),
          c: [
            [1.0, 0.25, 0.75],
            [0.2, 0.75, 1.0],
            [1.0, 0.75, 0.25],
          ][k],
        }))
      : [];
    people.forEach((pp, i) => {
      const { seat } = pp;
      const [x, y, z] = seat.p;
      const t = frame + pp.ph * 20;
      // arms / stand / jump (deterministic per person)
      const armsUp = pp.always || cheer > pp.armT;
      const stand = Math.min(1, Math.max(0, (cheer - pp.standT) / 0.12));
      const jumpAmt = Math.max(0, (cheer - 0.6) / 0.4) * (0.6 + 0.4 * Math.sin(pp.ph * 3));
      const jump = jumpAmt * Math.max(0, Math.sin(t * 0.38)) * 0.2;
      const swayAmp = 0.03 + 0.05 * cheer;
      const sway = Math.sin(t * (0.07 + 0.05 * cheer) + pp.ph) * swayAmp;
      const lift = stand * 0.44 + jump;
      const isHidden = hidden.has(seat.id);
      o.position.set(x + sway * 0.5, y + CARD_Y0 + lift, z);
      // face the stage (half way), a little roll for sway / waving arms
      const a = Math.atan2(STAGE.center[0] - x, STAGE.center[2] - z);
      let diff = a - Math.PI;
      if (diff < -Math.PI) diff += Math.PI * 2;
      o.rotation.set(0, Math.PI + diff * 0.5, sway * (armsUp ? 1.6 : 0.8), "YXZ");
      o.scale.setScalar(isHidden ? 0 : pp.s);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      cellAttr.setXYZ(i, pp.v, armsUp ? 1 : 0, pp.flip);
      // light
      const b = light.base(seat.p, seat.balcony);
      let cr = b[0];
      let cg = b[1];
      let cb = b[2];
      for (const s of sweeps) {
        const d = Math.hypot(x - s.x, (z - s.z) * 0.7);
        const k = Math.max(0, 1 - d / 3.2);
        const kk = k * k * 0.75;
        cr += s.c[0] * kk;
        cg += s.c[1] * kk;
        cb += s.c[2] * kk;
      }
      if (spot && spot.on > 0) {
        const d = Math.hypot(x - spot.target[0], z - spot.target[2]);
        const k = Math.max(0, 1 - d / 2.0);
        const kk = k * k * (3 - 2 * k) * spot.on * 1.25;
        cr += kk;
        cg += kk * 0.95;
        cb += kk * 0.85;
      }
      if (godRay > 0) {
        const k = godRay * Math.max(0, 1 - (z - 4) / 14) * 0.35;
        cr += k;
        cg += k * 0.9;
        cb += k * 0.6;
      }
      col.setRGB(cr, cg, cb);
      mesh.setColorAt(i, col);
    });
    mesh.instanceMatrix.needsUpdate = true;
    cellAttr.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return <primitive object={mesh} />;
};
