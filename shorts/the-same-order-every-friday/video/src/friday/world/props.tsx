// Reusable set pieces shared by Street / LivingRoom / PizzaShop.
import React, { useMemo } from "react";
import * as THREE from "three";
import {
  M,
  Inst,
  InstItem,
  V3,
  toon,
  glow,
  boxUV,
  planeUV,
  gableGeo,
  wedgeGeo,
  mulberry32,
  inkMat,
} from "./toon";
import {
  sidingTex,
  shingleTex,
  stoneTex,
  brickTex,
  windowLitTex,
  windowDarkTex,
  windowNightTex,
  glowSpriteTex,
  doorPanelTex,
  rep,
  pizzaTex,
  cardboardTex,
  boxLidTex,
  latticeTex,
  plankTex,
} from "./paint";

// ------------------------------------------------------------------ glow sprite
const spriteMatCache = new Map<string, THREE.SpriteMaterial>();
export const GlowSprite: React.FC<{
  p: V3;
  size: number;
  color: string;
  opacity?: number;
}> = ({ p, size, color, opacity = 0.6 }) => {
  const key = `${color}|${opacity}`;
  let m = spriteMatCache.get(key);
  if (!m) {
    m = new THREE.SpriteMaterial({
      map: glowSpriteTex(),
      color: new THREE.Color(color),
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    });
    spriteMatCache.set(key, m);
  }
  return <sprite material={m} position={p} scale={[size, size, 1]} />;
};

/** Flat additive decal lying on a horizontal surface (light pools). */
export const Pool: React.FC<{
  p: V3;
  w: number;
  d: number;
  color: string;
  k?: number;
  tex?: THREE.Texture;
  rotY?: number;
}> = ({ p, w, d, color, k = 0.5, tex, rotY = 0 }) => {
  const t = tex ?? glowSpriteTex();
  return (
    <mesh
      position={p}
      rotation={[-Math.PI / 2, 0, rotY]}
      scale={[w, d, 1]}
      renderOrder={2}
    >
      <planeGeometry args={[1, 1]} />
      <primitive
        object={glow(color, k, t, { additive: true })}
        attach="material"
      />
    </mesh>
  );
};

// ------------------------------------------------------------------ trees & bushes
export const Tree: React.FC<{
  p: V3;
  s?: number;
  colors?: string[];
  seed?: number;
  trunk?: string;
}> = ({
  p,
  s = 1,
  colors = ["#5f9a4b", "#77ad55", "#4d8743"],
  seed = 1,
  trunk = "#6e4a34",
}) => {
  const blobs = useMemo(() => {
    const r = mulberry32(seed);
    const out: { p: V3; s: number; c: string }[] = [];
    out.push({ p: [0, 3.4, 0], s: 2.6, c: colors[0] });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + r();
      out.push({
        p: [Math.cos(a) * 0.9, 2.9 + r() * 0.9, Math.sin(a) * 0.9],
        s: 1.5 + r() * 0.6,
        c: colors[(i + 1) % colors.length],
      });
    }
    out.push({ p: [0.2, 4.4, 0.1], s: 1.6, c: colors[1 % colors.length] });
    return out;
  }, [seed, colors]);
  return (
    <group position={p} scale={s}>
      <M g="cyl8" p={[0, 1.2, 0]} s={[0.32, 2.4, 0.32]} c={trunk} />
      <M
        g="cyl8"
        p={[0.35, 2.3, 0]}
        s={[0.12, 0.9, 0.12]}
        r={[0, 0, -0.7]}
        c={trunk}
      />
      {blobs.map((b, i) => (
        <M key={i} g="ico" p={b.p} s={b.s} c={b.c} />
      ))}
    </group>
  );
};

export const Pine: React.FC<{ p: V3; s?: number; c?: string }> = ({
  p,
  s = 1,
  c = "#3e6b4a",
}) => (
  <group position={p} scale={s}>
    <M g="cyl8" p={[0, 0.5, 0]} s={[0.25, 1, 0.25]} c="#5b3d2b" />
    <M g="cone8" p={[0, 1.7, 0]} s={[2.2, 1.8, 2.2]} c={c} />
    <M g="cone8" p={[0, 2.7, 0]} s={[1.7, 1.6, 1.7]} c={c} />
    <M g="cone8" p={[0, 3.6, 0]} s={[1.1, 1.4, 1.1]} c={c} />
  </group>
);

export const Bush: React.FC<{
  p: V3;
  s?: number;
  c?: string;
  flowers?: string | null;
  seed?: number;
}> = ({ p, s = 1, c = "#4f8a46", flowers = null, seed = 3 }) => {
  const fl = useMemo(() => {
    const r = mulberry32(seed);
    const out: V3[] = [];
    if (flowers)
      for (let i = 0; i < 7; i++)
        out.push([(r() - 0.5) * 1.1, 0.35 + r() * 0.45, 0.25 + r() * 0.3]);
    return out;
  }, [seed, flowers]);
  return (
    <group position={p} scale={s}>
      <M g="ico" p={[0, 0.4, 0]} s={[1.0, 0.85, 0.9]} c={c} />
      <M g="ico" p={[-0.45, 0.3, 0.1]} s={[0.7, 0.6, 0.7]} c={c} />
      <M g="ico" p={[0.45, 0.32, 0.05]} s={[0.75, 0.62, 0.7]} c={c} />
      {fl.map((q, i) => (
        <M
          key={i}
          g="sphere"
          p={q}
          s={0.11}
          c={flowers!}
          ink={2}
          cast={false}
        />
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ street lamp
export const StreetLamp: React.FC<{ p: V3; on: boolean; color?: string }> = ({
  p,
  on,
  color = "#ffc477",
}) => (
  <group position={p}>
    <M g="cyl8" p={[0, 0.15, 0]} s={[0.36, 0.3, 0.36]} c="#262833" />
    <M g="cyl8" p={[0, 2.1, 0]} s={[0.12, 4.0, 0.12]} c="#2c2f3b" />
    <M g="cyl8" p={[0, 4.1, 0]} s={[0.22, 0.12, 0.22]} c="#2c2f3b" />
    {/* lantern */}
    <M
      g="cyl8"
      p={[0, 4.42, 0]}
      s={[0.42, 0.55, 0.42]}
      mat={on ? glow(color, 1.8) : toon("#9aa3b0")}
      ink={2}
    />
    <M g="cone8" p={[0, 4.86, 0]} s={[0.62, 0.34, 0.62]} c="#2c2f3b" />
    <M g="sphere" p={[0, 5.06, 0]} s={0.1} c="#2c2f3b" ink={2} />
    <M g="cyl8" p={[0, 4.15, 0]} s={[0.5, 0.06, 0.5]} c="#2c2f3b" />
    {on ? (
      <GlowSprite p={[0, 4.42, 0]} size={2.6} color={color} opacity={0.75} />
    ) : null}
  </group>
);

// ------------------------------------------------------------------ window
export type WinLight = "lit" | "dark" | "night";
export const Window: React.FC<{
  p: V3; // centre of glass, on facade plane (z = facade)
  w: number;
  h: number;
  light: WinLight;
  trim?: string;
  shutter?: string | null;
  box?: string | null; // flower colour => flower box
  variant?: 0 | 1 | 2;
  arched?: boolean;
}> = ({
  p,
  w,
  h,
  light,
  trim = "#f4ead6",
  shutter = null,
  box = null,
  variant = 0,
}) => {
  const glass =
    light === "lit"
      ? glow("#ffffff", 1.25, windowLitTex(variant))
      : light === "dark"
        ? glow("#ffffff", 1.0, windowDarkTex())
        : glow("#ffffff", 0.9, windowNightTex());
  const t = 0.09;
  return (
    <group position={p}>
      <mesh position={[0, 0, 0.02]} scale={[w, h, 1]} material={glass}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      {/* frame */}
      <M
        p={[0, h / 2 + t / 2, 0.05]}
        s={[w + 2 * t, t, 0.1]}
        c={trim}
        ink={2}
      />
      <M
        p={[0, -h / 2 - t / 2, 0.05]}
        s={[w + 2 * t, t, 0.1]}
        c={trim}
        ink={2}
      />
      <M p={[-w / 2 - t / 2, 0, 0.05]} s={[t, h, 0.1]} c={trim} ink={2} />
      <M p={[w / 2 + t / 2, 0, 0.05]} s={[t, h, 0.1]} c={trim} ink={2} />
      {/* muntins */}
      <M
        p={[0, 0, 0.04]}
        s={[0.045, h, 0.05]}
        c={trim}
        ink={false}
        cast={false}
      />
      <M
        p={[0, h * 0.08, 0.04]}
        s={[w, 0.045, 0.05]}
        c={trim}
        ink={false}
        cast={false}
      />
      {/* head + sill */}
      <M
        p={[0, h / 2 + t + 0.07, 0.08]}
        s={[w + 0.42, 0.14, 0.16]}
        c={trim}
        ink={2}
      />
      <M
        p={[0, -h / 2 - t - 0.04, 0.12]}
        s={[w + 0.34, 0.08, 0.24]}
        c={trim}
        ink={2}
      />
      {shutter ? (
        <>
          <Shutter p={[-w / 2 - t - 0.24, 0, 0.06]} h={h + 0.1} c={shutter} />
          <Shutter p={[w / 2 + t + 0.24, 0, 0.06]} h={h + 0.1} c={shutter} />
        </>
      ) : null}
      {box ? (
        <group position={[0, -h / 2 - t - 0.24, 0.2]}>
          <M p={[0, 0, 0]} s={[w + 0.2, 0.28, 0.3]} c="#8a5a3c" ink={2} />
          {Array.from({ length: 6 }).map((_, i) => (
            <M
              key={i}
              g="sphere"
              p={[-w / 2 + (i + 0.5) * (w / 6), 0.2 + (i % 2) * 0.05, 0.02]}
              s={0.17}
              c={i % 2 ? box : "#5c9a4a"}
              ink={2}
              cast={false}
            />
          ))}
        </group>
      ) : null}
    </group>
  );
};

const Shutter: React.FC<{ p: V3; h: number; c: string }> = ({ p, h, c }) => {
  const n = Math.max(4, Math.round(h / 0.12));
  return (
    <group position={p}>
      <M p={[0, 0, 0]} s={[0.4, h, 0.06]} c={c} ink={2} />
      {Array.from({ length: n - 2 }).map((_, i) => (
        <M
          key={i}
          p={[0, -h / 2 + ((i + 1.5) / n) * h, 0.04]}
          s={[0.3, 0.035, 0.03]}
          c={c}
          ink={false}
          cast={false}
          mat={toon(c, null, { key: "slat" })}
        />
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ door
export const Door: React.FC<{
  p: V3; // bottom centre on facade
  w: number;
  h: number;
  color: string;
  trim?: string;
  open?: number; // 0..1 swings inward (hinge at -x side)
  lightWindow?: boolean;
}> = ({ p, w, h, color, trim = "#f4ead6", open = 0, lightWindow = false }) => {
  const tex = doorPanelTex(color, `door${color}`);
  const t = 0.12;
  return (
    <group position={p}>
      {/* frame */}
      <M
        p={[-w / 2 - t / 2, h / 2, 0.04]}
        s={[t, h + 0.05, 0.14]}
        c={trim}
        ink={2}
      />
      <M
        p={[w / 2 + t / 2, h / 2, 0.04]}
        s={[t, h + 0.05, 0.14]}
        c={trim}
        ink={2}
      />
      <M
        p={[0, h + t / 2, 0.05]}
        s={[w + 2 * t + 0.1, t, 0.16]}
        c={trim}
        ink={2}
      />
      <M
        p={[0, h + t + 0.06, 0.08]}
        s={[w + 2 * t + 0.3, 0.1, 0.2]}
        c={trim}
        ink={2}
      />
      {/* hinged leaf */}
      <group position={[-w / 2, 0, -0.03]} rotation={[0, open * 1.75, 0]}>
        <M
          g={boxUV(w, h, 0.07)}
          p={[w / 2, h / 2, 0]}
          mat={toon("#ffffff", texFix(tex, w, h))}
          ink={2}
        />
        {/* door window */}
        <mesh position={[w / 2, h * 0.78, 0.04]} scale={[w * 0.5, h * 0.16, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive
            object={lightWindow ? glow("#ffcf7a", 1.3) : glow("#2c3550", 1)}
            attach="material"
          />
        </mesh>
        <M
          p={[w / 2, h * 0.78, 0.05]}
          s={[w * 0.5 + 0.06, 0.04, 0.03]}
          c={trim}
          ink={false}
        />
        <M
          g="sphere"
          p={[w - 0.1, h * 0.47, 0.07]}
          s={0.07}
          c="#d9a640"
          ink={2}
        />
        <M
          p={[w - 0.1, h * 0.47, 0.04]}
          s={[0.05, 0.16, 0.02]}
          c="#b88a30"
          ink={false}
        />
      </group>
    </group>
  );
};

// texture for door: one tile across the leaf
function texFix(t: THREE.Texture, w: number, h: number) {
  return rep(t, 1 / w, 1 / h);
}

// ------------------------------------------------------------------ house
export type HouseSpec = {
  w: number;
  d: number;
  wallH: number; // top of walls above ground
  found: number; // floor level (foundation height)
  pitch?: number; // roof angle (rad)
  color: string;
  trim?: string;
  roof: string;
  door: { x: number; w?: number; h?: number; color: string } | null;
  windows: {
    x: number;
    y: number;
    w: number;
    h: number;
    variant?: 0 | 1 | 2;
    box?: string | null;
  }[];
  shutter?: string | null;
  chimney?: { x: number; z: number } | null;
  atticWindow?: boolean;
  lit: WinLight;
  doorHole?: boolean; // front wall built around an open doorway (interior behind)
  doorOpen?: number;
  doorLight?: boolean;
};

const roofSlabs = (
  w: number,
  d: number,
  wallH: number,
  a: number,
  ov: number,
) => {
  const t = 0.18;
  const out: { p: V3; r: V3; s: V3 }[] = [];
  for (const s of [1, -1]) {
    const E = [s * (w / 2 + ov), wallH - ov * Math.tan(a)];
    const R = [0, wallH + (w / 2) * Math.tan(a)];
    const L = Math.hypot(E[0] - R[0], E[1] - R[1]) + 0.12;
    const mid = [(E[0] + R[0]) / 2, (E[1] + R[1]) / 2];
    const n = [s * Math.sin(a), Math.cos(a)];
    out.push({
      p: [mid[0] + (n[0] * t) / 2, mid[1] + (n[1] * t) / 2, -d / 2],
      r: [0, 0, -s * a],
      s: [L, t, d + 0.7],
    });
  }
  return out;
};

export const House: React.FC<{
  spec: HouseSpec;
  children?: React.ReactNode;
}> = ({ spec, children }) => {
  const {
    w,
    d,
    wallH,
    found,
    pitch = 0.72,
    color,
    trim = "#f4ead6",
    roof,
    door,
    windows,
    shutter = null,
    chimney = null,
    atticWindow = true,
    lit,
    doorHole = false,
    doorOpen = 0,
    doorLight = false,
  } = spec;
  const rise = (w / 2) * Math.tan(pitch);
  const sidingMat = toon(color, rep(sidingTex(), 1, 1));
  const roofMat = toon(roof, rep(shingleTex(), 1, 1));
  const slabs = roofSlabs(w, d, wallH, pitch, 0.4);
  const dw = door?.w ?? 1.0;
  const dh = door?.h ?? 2.1;
  const wt = 0.2;
  return (
    <group>
      {/* foundation */}
      <M
        g={boxUV(w + 0.16, found, d + 0.1)}
        p={[0, found / 2, -d / 2 + 0.03]}
        mat={toon("#d6d0d8", rep(stoneTex(), 1.5, 2))}
      />
      {/* walls */}
      {doorHole && door ? (
        <>
          {(() => {
            const lx0 = -w / 2;
            const lx1 = door.x - dw / 2;
            const rx0 = door.x + dw / 2;
            const rx1 = w / 2;
            const top = found + dh;
            return (
              <>
                <M
                  g={boxUV(lx1 - lx0, wallH - found, wt)}
                  p={[(lx0 + lx1) / 2, found + (wallH - found) / 2, -wt / 2]}
                  mat={sidingMat}
                  ink={false}
                />
                <M
                  g={boxUV(rx1 - rx0, wallH - found, wt)}
                  p={[(rx0 + rx1) / 2, found + (wallH - found) / 2, -wt / 2]}
                  mat={sidingMat}
                  ink={false}
                />
                <M
                  g={boxUV(dw, wallH - top, wt)}
                  p={[door.x, top + (wallH - top) / 2, -wt / 2]}
                  mat={sidingMat}
                  ink={false}
                />
                <M
                  g={boxUV(wt, wallH - found, d)}
                  p={[-w / 2 + wt / 2, found + (wallH - found) / 2, -d / 2]}
                  mat={sidingMat}
                  ink={3}
                />
                <M
                  g={boxUV(wt, wallH - found, d)}
                  p={[w / 2 - wt / 2, found + (wallH - found) / 2, -d / 2]}
                  mat={sidingMat}
                  ink={3}
                />
                <M
                  g={boxUV(w, wallH - found, wt)}
                  p={[0, found + (wallH - found) / 2, -d + wt / 2]}
                  mat={sidingMat}
                  ink={3}
                />
                {/* ceiling so the interior is closed */}
                <M
                  p={[0, wallH - 0.05, -d / 2]}
                  s={[w - 0.1, 0.1, d - 0.1]}
                  c="#efe2c8"
                  ink={false}
                />
              </>
            );
          })()}
        </>
      ) : (
        <M
          g={boxUV(w, wallH - found, d)}
          p={[0, found + (wallH - found) / 2, -d / 2]}
          mat={sidingMat}
          ink={3}
        />
      )}
      {/* gables front/back */}
      <M
        g={gableGeo(w, rise, wt)}
        p={[0, wallH, 0]}
        mat={sidingMat}
        ink={false}
      />
      <M
        g={gableGeo(w, rise, wt)}
        p={[0, wallH, -d + wt]}
        mat={sidingMat}
        ink={false}
      />
      {/* roof */}
      {slabs.map((sl, i) => (
        <M
          key={i}
          g={boxUV(sl.s[0], sl.s[1], sl.s[2])}
          p={sl.p}
          r={sl.r}
          mat={roofMat}
          ink={3}
        />
      ))}
      {/* bargeboards along front gable edges */}
      {slabs.map((sl, i) => (
        <M
          key={`b${i}`}
          p={[sl.p[0] * 0.98, sl.p[1] - 0.14, 0.38]}
          r={sl.r}
          s={[sl.s[0], 0.22, 0.08]}
          c={trim}
          ink={2}
        />
      ))}
      <M
        g="sphere"
        p={[0, wallH + rise + 0.28, 0.4]}
        s={0.16}
        c={trim}
        ink={2}
      />
      {/* corner boards + frieze */}
      <M
        p={[-w / 2 + 0.06, (wallH + found) / 2, 0.02]}
        s={[0.16, wallH - found, 0.08]}
        c={trim}
        ink={2}
      />
      <M
        p={[w / 2 - 0.06, (wallH + found) / 2, 0.02]}
        s={[0.16, wallH - found, 0.08]}
        c={trim}
        ink={2}
      />
      <M p={[0, wallH - 0.1, 0.02]} s={[w, 0.2, 0.08]} c={trim} ink={2} />
      {/* attic window */}
      {atticWindow ? (
        <group position={[0, wallH + rise * 0.42, 0.02]}>
          <mesh scale={[0.7, 0.7, 1]} position={[0, 0, 0.01]}>
            <circleGeometry args={[0.5, 24]} />
            <primitive
              object={
                lit === "lit"
                  ? glow("#ffd48a", 1.0)
                  : lit === "dark"
                    ? glow("#5c6a80", 1)
                    : glow("#2f3a5c", 1)
              }
              attach="material"
            />
          </mesh>
          <mesh
            scale={[0.92, 0.92, 0.5]}
            position={[0, 0, 0.03]}
            material={toon(trim)}
          >
            <torusGeometry args={[0.43, 0.06, 6, 24]} />
          </mesh>
          <M p={[0, 0, 0.03]} s={[0.04, 0.68, 0.03]} c={trim} ink={false} />
          <M p={[0, 0, 0.03]} s={[0.68, 0.04, 0.03]} c={trim} ink={false} />
        </group>
      ) : null}
      {/* chimney */}
      {chimney ? (
        <group position={[chimney.x, 0, chimney.z]}>
          <M
            g={boxUV(0.7, 2.6, 0.7)}
            p={[0, wallH + rise * 0.55 + 0.6, 0]}
            mat={toon("#ffffff", rep(brickTex(), 1, 1))}
          />
          <M
            p={[0, wallH + rise * 0.55 + 1.95, 0]}
            s={[0.85, 0.14, 0.85]}
            c="#4a3b3a"
          />
          <M
            g="cyl8"
            p={[0, wallH + rise * 0.55 + 2.15, 0]}
            s={[0.25, 0.3, 0.25]}
            c="#9c5a40"
          />
        </group>
      ) : null}
      {/* windows */}
      {windows.map((wi, i) => (
        <Window
          key={i}
          p={[wi.x, wi.y, 0]}
          w={wi.w}
          h={wi.h}
          light={lit}
          trim={trim}
          shutter={shutter}
          box={wi.box ?? null}
          variant={wi.variant ?? ((i % 3) as 0 | 1 | 2)}
        />
      ))}
      {door ? (
        <Door
          p={[door.x, found, 0]}
          w={dw}
          h={dh}
          color={door.color}
          trim={trim}
          open={doorOpen}
          lightWindow={doorLight}
        />
      ) : null}
      {children}
    </group>
  );
};

// ------------------------------------------------------------------ porch
export const Porch: React.FC<{
  w: number; // deck width (x)
  depth: number; // deck depth (z from facade)
  h: number; // deck height
  stepW: number;
  roofH: number; // underside height of porch roof
  post?: string;
  trim?: string;
  roof?: string;
  deck?: string;
}> = ({
  w,
  depth,
  h,
  stepW,
  roofH,
  post = "#f4ead6",
  trim = "#f4ead6",
  roof = "#6a3b34",
  deck = "#9b6a45",
}) => {
  const nSteps = Math.round(h / 0.15);
  const rise = h / nSteps;
  const run = 0.3;
  const deckMat = toon("#ffffff", rep(plankTex(deck, `plank${deck}`), 1, 1));
  const balusters = useMemo(() => {
    const items: InstItem[] = [];
    const add = (x0: number, z0: number, x1: number, z1: number) => {
      const L = Math.hypot(x1 - x0, z1 - z0);
      const n = Math.floor(L / 0.16);
      for (let i = 1; i < n; i++) {
        const t = i / n;
        items.push({
          p: [x0 + (x1 - x0) * t, h + 0.45, z0 + (z1 - z0) * t],
          s: [0.05, 0.8, 0.05],
        });
      }
    };
    const fz = depth - 0.12;
    add(-w / 2 + 0.12, fz, -stepW / 2, fz);
    add(stepW / 2, fz, w / 2 - 0.12, fz);
    add(-w / 2 + 0.12, 0.1, -w / 2 + 0.12, fz);
    add(w / 2 - 0.12, 0.1, w / 2 - 0.12, fz);
    return items;
  }, [w, depth, h, stepW]);
  const fz = depth - 0.12;
  const railH = h + 0.88;
  return (
    <group>
      {/* deck */}
      <M g={boxUV(w, 0.12, depth)} p={[0, h - 0.06, depth / 2]} mat={deckMat} />
      <M
        p={[0, h - 0.2, depth - 0.03]}
        s={[w + 0.04, 0.16, 0.08]}
        c={trim}
        ink={2}
      />
      {/* lattice skirt */}
      <mesh
        position={[0, (h - 0.28) / 2, depth - 0.06]}
        scale={[w - 0.1, h - 0.28, 1]}
      >
        <planeGeometry args={[1, 1]} />
        <primitive
          object={toon(
            "#e9e2d2",
            rep(latticeTex(), (w - 0.1) / 0.5, (h - 0.28) / 0.5),
          )}
          attach="material"
        />
      </mesh>
      <mesh
        position={[w / 2 - 0.06, (h - 0.28) / 2, depth / 2]}
        rotation={[0, Math.PI / 2, 0]}
        scale={[depth, h - 0.28, 1]}
      >
        <planeGeometry args={[1, 1]} />
        <primitive
          object={toon(
            "#e9e2d2",
            rep(latticeTex(), depth / 0.5, (h - 0.28) / 0.5),
          )}
          attach="material"
        />
      </mesh>
      <mesh
        position={[-w / 2 + 0.06, (h - 0.28) / 2, depth / 2]}
        rotation={[0, -Math.PI / 2, 0]}
        scale={[depth, h - 0.28, 1]}
      >
        <planeGeometry args={[1, 1]} />
        <primitive
          object={toon(
            "#e9e2d2",
            rep(latticeTex(), depth / 0.5, (h - 0.28) / 0.5),
          )}
          attach="material"
        />
      </mesh>
      {/* steps */}
      {Array.from({ length: nSteps }).map((_, i) => {
        const top = h - rise * (i + 1);
        const z0 = depth + i * run;
        return (
          <M
            key={i}
            g={boxUV(stepW, top + 0.0001, run + 0.02)}
            p={[0, top / 2, z0 + run / 2]}
            mat={deckMat}
            ink={2}
            visible={top > 0.01}
          />
        );
      })}
      {/* posts */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <M
            p={[s * (w / 2 - 0.12), (h + roofH) / 2, fz]}
            s={[0.2, roofH - h, 0.2]}
            c={post}
          />
          <M
            p={[s * (w / 2 - 0.12), h + 0.1, fz]}
            s={[0.3, 0.2, 0.3]}
            c={post}
            ink={2}
          />
          <M
            p={[s * (w / 2 - 0.12), roofH - 0.1, fz]}
            s={[0.3, 0.2, 0.3]}
            c={post}
            ink={2}
          />
          {/* brackets */}
          <M
            p={[s * (w / 2 - 0.42), roofH - 0.22, fz]}
            r={[0, 0, s * 0.75]}
            s={[0.5, 0.08, 0.08]}
            c={post}
            ink={2}
          />
          <M
            p={[s * (w / 2 - 0.12), (h + roofH) / 2, fz - 0.03]}
            s={[0.04, 0.04, 0.04]}
            c={post}
            ink={false}
          />
          {/* stair newels */}
          <M
            p={[s * (stepW / 2 + 0.06), h + 0.48, fz]}
            s={[0.14, 0.96, 0.14]}
            c={post}
          />
          <M
            g="sphere"
            p={[s * (stepW / 2 + 0.06), h + 1.02, fz]}
            s={0.15}
            c={post}
            ink={2}
          />
        </group>
      ))}
      {/* rails */}
      <M
        p={[-(w / 2 + stepW / 2) / 2, railH, fz]}
        s={[w / 2 - stepW / 2 - 0.1, 0.08, 0.12]}
        c={trim}
        ink={2}
      />
      <M
        p={[(w / 2 + stepW / 2) / 2, railH, fz]}
        s={[w / 2 - stepW / 2 - 0.1, 0.08, 0.12]}
        c={trim}
        ink={2}
      />
      <M
        p={[-(w / 2 + stepW / 2) / 2, h + 0.08, fz]}
        s={[w / 2 - stepW / 2 - 0.1, 0.06, 0.08]}
        c={trim}
        ink={2}
      />
      <M
        p={[(w / 2 + stepW / 2) / 2, h + 0.08, fz]}
        s={[w / 2 - stepW / 2 - 0.1, 0.06, 0.08]}
        c={trim}
        ink={2}
      />
      {[-1, 1].map((s) => (
        <group key={`sr${s}`}>
          <M
            p={[s * (w / 2 - 0.12), railH, fz / 2]}
            s={[0.12, 0.08, fz]}
            c={trim}
            ink={2}
          />
          <M
            p={[s * (w / 2 - 0.12), h + 0.08, fz / 2]}
            s={[0.08, 0.06, fz]}
            c={trim}
            ink={2}
          />
        </group>
      ))}
      <Inst items={balusters} c={trim} ink={2} />
      {/* porch roof (shed) */}
      <M
        p={[0, roofH + 0.1, depth / 2 - 0.05]}
        s={[w + 0.3, 0.2, depth + 0.3]}
        c={trim}
      />
      <M
        g={boxUV(w + 0.6, 0.14, depth + 0.7)}
        p={[0, roofH + 0.4, depth / 2]}
        r={[0.26, 0, 0]}
        mat={toon(roof, rep(shingleTex(), 1, 1))}
      />
      {/* ceiling (painted haint blue) */}
      <mesh
        position={[0, roofH - 0.005, depth / 2]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[w, depth, 1]}
      >
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#a9d3d6")} attach="material" />
      </mesh>
    </group>
  );
};

// ------------------------------------------------------------------ picket fence
export const PicketFence: React.FC<{
  x0: number;
  x1: number;
  z: number;
  gap?: [number, number] | null;
  c?: string;
}> = ({ x0, x1, z, gap = null, c = "#f2ece0" }) => {
  const items = useMemo(() => {
    const out: InstItem[] = [];
    for (let x = x0; x <= x1; x += 0.17) {
      if (gap && x > gap[0] && x < gap[1]) continue;
      out.push({ p: [x, 0.5, z], s: [0.09, 1.0, 0.04] });
    }
    return out;
  }, [x0, x1, z, gap]);
  const tips = useMemo(
    () =>
      items.map((it) => ({
        p: [it.p[0], 1.02, z] as V3,
        s: [0.064, 0.064, 0.04] as V3,
        r: [0, 0, Math.PI / 4] as V3,
      })),
    [items, z],
  );
  const segs: [number, number][] = gap
    ? [
        [x0, gap[0]],
        [gap[1], x1],
      ]
    : [[x0, x1]];
  return (
    <group>
      <Inst items={items} c={c} ink={2} />
      <Inst items={tips} c={c} ink={2} cast={false} />
      {segs.map(([a, b], i) => (
        <group key={i}>
          <M
            p={[(a + b) / 2, 0.75, z - 0.04]}
            s={[b - a, 0.08, 0.04]}
            c={c}
            ink={2}
          />
          <M
            p={[(a + b) / 2, 0.3, z - 0.04]}
            s={[b - a, 0.08, 0.04]}
            c={c}
            ink={2}
          />
        </group>
      ))}
    </group>
  );
};

/** Wooden board fence running along Z (side yards). */
export const BoardFence: React.FC<{
  x: number;
  z0: number;
  z1: number;
  c?: string;
  h?: number;
}> = ({ x, z0, z1, c = "#9a6a48", h = 1.5 }) => {
  const items = useMemo(() => {
    const out: InstItem[] = [];
    for (let z = z0; z <= z1; z += 0.2)
      out.push({
        p: [x, h / 2, z],
        s: [0.04, h * (0.96 + (Math.round(z * 5) % 3) * 0.02), 0.18],
      });
    return out;
  }, [x, z0, z1, h]);
  return (
    <group>
      <Inst items={items} c={c} ink={2} />
      <M
        p={[x - 0.04, h * 0.75, (z0 + z1) / 2]}
        s={[0.05, 0.1, z1 - z0]}
        c="#7a5236"
        ink={false}
      />
      <M
        p={[x - 0.04, h * 0.25, (z0 + z1) / 2]}
        s={[0.05, 0.1, z1 - z0]}
        c="#7a5236"
        ink={false}
      />
    </group>
  );
};

// ------------------------------------------------------------------ mailbox, hydrant, bin
export const Mailbox: React.FC<{ p: V3; c?: string }> = ({
  p,
  c = "#3d5a80",
}) => (
  <group position={p}>
    <M p={[0, 0.55, 0]} s={[0.1, 1.1, 0.1]} c="#6b4a34" />
    <M p={[0, 1.12, 0]} s={[0.3, 0.06, 0.5]} c="#6b4a34" ink={2} />
    <M
      g="cyl"
      p={[0, 1.27, 0]}
      r={[Math.PI / 2, 0, 0]}
      s={[0.3, 0.52, 0.3]}
      c={c}
    />
    <M p={[0, 1.2, 0]} s={[0.3, 0.15, 0.52]} c={c} ink={false} />
    <M p={[0.17, 1.38, -0.08]} s={[0.03, 0.26, 0.06]} c="#d8392f" ink={2} />
    <M p={[0.17, 1.47, -0.03]} s={[0.03, 0.08, 0.12]} c="#d8392f" ink={2} />
  </group>
);

export const Hydrant: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <M g="cyl8" p={[0, 0.3, 0]} s={[0.26, 0.6, 0.26]} c="#d13b2f" />
    <M g="sphere" p={[0, 0.62, 0]} s={[0.28, 0.24, 0.28]} c="#d13b2f" />
    <M
      g="cyl8"
      p={[0, 0.4, 0]}
      r={[0, 0, Math.PI / 2]}
      s={[0.12, 0.42, 0.12]}
      c="#e8c64a"
    />
    <M g="cyl8" p={[0, 0.05, 0]} s={[0.36, 0.1, 0.36]} c="#d13b2f" />
  </group>
);

export const TrashBin: React.FC<{ p: V3; c?: string }> = ({
  p,
  c = "#3f6b55",
}) => (
  <group position={p}>
    <M g="cyl" p={[0, 0.48, 0]} s={[0.6, 0.96, 0.6]} c={c} />
    <M g="cyl" p={[0, 1.0, 0]} s={[0.66, 0.08, 0.66]} c={c} />
    <M p={[0, 1.07, 0]} s={[0.2, 0.06, 0.06]} c="#2e2e38" ink={2} />
  </group>
);

// ------------------------------------------------------------------ car
export const Car: React.FC<{
  p: V3;
  c?: string;
  rotY?: number;
  lights?: boolean;
}> = ({ p, c = "#d9a441", rotY = 0, lights = false }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    {/* body faces +X */}
    <M p={[0, 0.62, 0]} s={[3.9, 0.62, 1.7]} c={c} />
    <M
      g="cyl"
      p={[1.55, 0.62, 0]}
      r={[Math.PI / 2, 0, 0]}
      s={[0.62, 1.7, 0.62]}
      c={c}
    />
    <M
      g="cyl"
      p={[-1.55, 0.62, 0]}
      r={[Math.PI / 2, 0, 0]}
      s={[0.62, 1.7, 0.62]}
      c={c}
    />
    {/* cabin */}
    <M p={[-0.25, 1.2, 0]} s={[2.0, 0.62, 1.5]} c={c} />
    <mesh position={[-0.25, 1.22, 0.755]} scale={[1.75, 0.46, 1]}>
      <planeGeometry args={[1, 1]} />
      <primitive object={glow("#2a3552", 1)} attach="material" />
    </mesh>
    <mesh
      position={[-0.25, 1.22, -0.755]}
      rotation={[0, Math.PI, 0]}
      scale={[1.75, 0.46, 1]}
    >
      <planeGeometry args={[1, 1]} />
      <primitive object={glow("#2a3552", 1)} attach="material" />
    </mesh>
    <mesh
      position={[0.755, 1.22, 0]}
      rotation={[0, Math.PI / 2, 0]}
      scale={[1.3, 0.46, 1]}
    >
      <planeGeometry args={[1, 1]} />
      <primitive object={glow("#3a4870", 1)} attach="material" />
    </mesh>
    <M p={[-0.25, 1.22, 0.76]} s={[0.06, 0.5, 0.02]} c={c} ink={false} />
    {/* chrome */}
    <M p={[1.96, 0.42, 0]} s={[0.12, 0.14, 1.75]} c="#d8dbe4" ink={2} />
    <M p={[-1.96, 0.42, 0]} s={[0.12, 0.14, 1.75]} c="#d8dbe4" ink={2} />
    {/* lights */}
    {[-0.6, 0.6].map((z) => (
      <group key={z}>
        <M
          g="cyl8"
          p={[1.98, 0.72, z]}
          r={[0, 0, Math.PI / 2]}
          s={[0.24, 0.06, 0.24]}
          mat={lights ? glow("#fff2c8", 2) : toon("#f6f0d8")}
          ink={2}
        />
        <M
          p={[-1.98, 0.72, z]}
          s={[0.05, 0.14, 0.26]}
          mat={glow("#c0322a", lights ? 2 : 0.9)}
          ink={2}
        />
      </group>
    ))}
    {/* wheels */}
    {[
      [1.25, 0.86],
      [-1.25, 0.86],
      [1.25, -0.86],
      [-1.25, -0.86],
    ].map(([x, z], i) => (
      <group key={i} position={[x, 0.36, z]}>
        <M g="cyl" r={[Math.PI / 2, 0, 0]} s={[0.72, 0.28, 0.72]} c="#1f1f27" />
        <M
          g="cyl8"
          r={[Math.PI / 2, 0, 0]}
          s={[0.34, 0.3, 0.34]}
          c="#c9ccd6"
          ink={false}
        />
      </group>
    ))}
  </group>
);

// ------------------------------------------------------------------ scooter
export const Scooter: React.FC<{
  p: V3;
  headlight: boolean;
  rotY?: number;
}> = ({ p, headlight, rotY = 0 }) => {
  const red = "#d9453a";
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {/* faces +X */}
      {[0.66, -0.58].map((x, i) => (
        <group key={i} position={[x, 0.23, 0]}>
          <M
            g="cyl"
            r={[Math.PI / 2, 0, 0]}
            s={[0.46, 0.15, 0.46]}
            c="#1f1f27"
          />
          <M
            g="cyl8"
            r={[Math.PI / 2, 0, 0]}
            s={[0.2, 0.17, 0.2]}
            c="#c9ccd6"
            ink={false}
          />
        </group>
      ))}
      {/* rear cowl + seat */}
      <M g="sphere" p={[-0.42, 0.55, 0]} s={[0.95, 0.52, 0.46]} c={red} />
      <M
        p={[-0.36, 0.83, 0]}
        r={[0, 0, 0.04]}
        s={[0.62, 0.09, 0.3]}
        c="#3a2d2a"
        ink={2}
      />
      {/* floorboard */}
      <M p={[0.1, 0.33, 0]} s={[0.7, 0.08, 0.32]} c="#e8e2d4" ink={2} />
      {/* legshield + front fender */}
      <M p={[0.5, 0.68, 0]} r={[0, 0, -0.22]} s={[0.1, 0.78, 0.44]} c={red} />
      <M g="sphere" p={[0.66, 0.4, 0]} s={[0.5, 0.3, 0.24]} c={red} />
      {/* steering column + handlebar + headset */}
      <M
        p={[0.6, 1.12, 0]}
        r={[0, 0, -0.22]}
        s={[0.07, 0.42, 0.07]}
        c="#3a3a44"
        ink={2}
      />
      <M p={[0.66, 1.33, 0]} s={[0.1, 0.05, 0.7]} c="#3a3a44" ink={2} />
      <M
        g="sphere"
        p={[0.67, 1.33, 0]}
        s={[0.24, 0.16, 0.22]}
        c={red}
        ink={2}
      />
      <M
        g="cyl8"
        p={[0.79, 1.33, 0]}
        r={[0, 0, Math.PI / 2]}
        s={[0.14, 0.05, 0.14]}
        mat={headlight ? glow("#fff4cf", 2.4) : toon("#efeadb")}
        ink={2}
      />
      {/* rack + delivery box */}
      <M p={[-0.78, 0.9, 0]} s={[0.4, 0.04, 0.34]} c="#3a3a44" ink={1.5} />
      <M p={[-0.8, 1.13, 0]} s={[0.44, 0.42, 0.44]} c="#c8312b" />
      <M p={[-0.8, 1.35, 0]} s={[0.46, 0.04, 0.46]} c="#9c2622" ink={1.5} />
      <M
        p={[-0.8, 1.13, 0.225]}
        s={[0.26, 0.2, 0.01]}
        c="#f3ead8"
        ink={false}
      />
      <M
        p={[-0.8, 1.13, -0.225]}
        s={[0.26, 0.2, 0.01]}
        c="#f3ead8"
        ink={false}
      />
      {/* tail light */}
      <M
        p={[-0.96, 0.62, 0]}
        s={[0.05, 0.08, 0.16]}
        mat={glow("#d0362c", headlight ? 2 : 0.8)}
        ink={false}
      />
      {headlight ? (
        <GlowSprite
          p={[0.84, 1.33, 0]}
          size={1.4}
          color="#fff0c2"
          opacity={0.9}
        />
      ) : null}
    </group>
  );
};

// ------------------------------------------------------------------ furniture
export const Plate: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <M g="cyl" p={[0, 0.01, 0]} s={[0.3, 0.02, 0.3]} c="#fbf7ee" ink={2} />
    <M
      g="cyl"
      p={[0, 0.021, 0]}
      s={[0.19, 0.004, 0.19]}
      c="#efe6d4"
      ink={false}
      cast={false}
    />
    <M
      g="torus"
      p={[0, 0.021, 0]}
      r={[Math.PI / 2, 0, 0]}
      s={[0.27, 0.27, 0.27]}
      c="#4f86c6"
      ink={false}
      cast={false}
    />
  </group>
);

export const Pizza: React.FC<{ p: V3; slices: number; r?: number }> = ({
  p,
  slices,
  r = 0.2,
}) => {
  const mat = toon("#ffffff", pizzaTex());
  const side = toon("#d99a4c");
  return (
    <group position={p}>
      {Array.from({ length: 8 }).map((_, i) =>
        i < slices ? (
          <mesh
            key={i}
            geometry={wedgeGeo(i, r, 0.025)}
            material={[side, mat, side]}
            position={[0, 0.0125, 0]}
            castShadow
          >
            <mesh geometry={wedgeGeo(i, r, 0.025)} material={inkMat(1.5)} />
          </mesh>
        ) : null,
      )}
    </group>
  );
};

/** Open pizza box: base tray + lid tilted back (-Z), with a pizza inside. */
export const PizzaBox: React.FC<{
  p: V3;
  rotY?: number;
  slices?: number;
  open?: boolean;
  size?: number;
}> = ({ p, rotY = 0, slices = 6, open = true, size = 0.46 }) => {
  const card = toon("#ffffff", cardboardTex());
  const lid = toon("#ffffff", boxLidTex());
  const h = 0.05;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <M p={[0, 0.005, 0]} s={[size, 0.01, size]} mat={card} ink={2} />
      <M p={[0, h / 2, size / 2]} s={[size, h, 0.008]} mat={card} ink={1.5} />
      <M p={[0, h / 2, -size / 2]} s={[size, h, 0.008]} mat={card} ink={1.5} />
      <M p={[size / 2, h / 2, 0]} s={[0.008, h, size]} mat={card} ink={1.5} />
      <M p={[-size / 2, h / 2, 0]} s={[0.008, h, size]} mat={card} ink={1.5} />
      {open ? (
        <group position={[0, h, -size / 2]} rotation={[-2.55, 0, 0]}>
          <M p={[0, 0, size / 2]} s={[size, 0.01, size]} mat={card} ink={2} />
          <mesh
            position={[0, -0.006, size / 2]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[size * 0.98, size * 0.98, 1]}
          >
            <planeGeometry args={[1, 1]} />
            <primitive
              object={toon("#ffffff", rep(cardboardTex(), 1, 1))}
              attach="material"
            />
          </mesh>
          <mesh
            position={[0, 0.006, size / 2]}
            rotation={[-Math.PI / 2, 0, Math.PI]}
            scale={[size * 0.98, size * 0.98, 1]}
          >
            <planeGeometry args={[1, 1]} />
            <primitive object={lid} attach="material" />
          </mesh>
        </group>
      ) : (
        <group>
          <M p={[0, h + 0.005, 0]} s={[size, 0.01, size]} mat={card} ink={2} />
          <mesh
            position={[0, h + 0.011, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[size * 0.98, size * 0.98, 1]}
          >
            <planeGeometry args={[1, 1]} />
            <primitive object={lid} attach="material" />
          </mesh>
        </group>
      )}
      {open ? (
        <Pizza p={[0, 0.012, 0]} slices={slices} r={size * 0.44} />
      ) : null}
    </group>
  );
};

/** Wooden dining chair; seat height 0.47, back on the -X side by default (faces +X). */
export const Chair: React.FC<{
  p: V3;
  rotY?: number;
  c?: string;
  cushion?: string;
}> = ({ p, rotY = 0, c = "#8a5634", cushion = "#b8473d" }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    {[
      [0.2, 0.2],
      [-0.2, 0.2],
      [0.2, -0.2],
      [-0.2, -0.2],
    ].map(([x, z], i) => (
      <M key={i} p={[x, 0.22, z]} s={[0.05, 0.44, 0.05]} c={c} ink={2} />
    ))}
    <M p={[0, 0.45, 0]} s={[0.48, 0.05, 0.48]} c={c} ink={2} />
    <M p={[0, 0.49, 0]} s={[0.42, 0.04, 0.42]} c={cushion} ink={2} />
    {/* back */}
    <M p={[-0.22, 0.75, 0.2]} s={[0.05, 0.6, 0.05]} c={c} ink={2} />
    <M p={[-0.22, 0.75, -0.2]} s={[0.05, 0.6, 0.05]} c={c} ink={2} />
    <M p={[-0.22, 1.0, 0]} s={[0.05, 0.14, 0.46]} c={c} ink={2} />
    <M p={[-0.22, 0.78, 0]} s={[0.04, 0.05, 0.4]} c={c} ink={2} />
  </group>
);

/** A rectangular table with tablecloth. Top at height h. */
export const Table: React.FC<{
  p: V3;
  w: number;
  d: number;
  h?: number;
  cloth?: THREE.Material | null;
  c?: string;
}> = ({ p, w, d, h = 0.75, cloth = null, c = "#7a4a2e" }) => (
  <group position={p}>
    {[
      [w / 2 - 0.08, d / 2 - 0.08],
      [-w / 2 + 0.08, d / 2 - 0.08],
      [w / 2 - 0.08, -d / 2 + 0.08],
      [-w / 2 + 0.08, -d / 2 + 0.08],
    ].map(([x, z], i) => (
      <M
        key={i}
        p={[x, (h - 0.05) / 2, z]}
        s={[0.07, h - 0.05, 0.07]}
        c={c}
        ink={2}
      />
    ))}
    <M p={[0, h - 0.03, 0]} s={[w, 0.06, d]} c={c} />
    {cloth ? (
      <>
        <M
          g={boxUV(w + 0.12, 0.012, d + 0.12)}
          p={[0, h + 0.006, 0]}
          mat={cloth}
          ink={2}
        />
        <M
          g={boxUV(w + 0.12, 0.22, 0.012)}
          p={[0, h - 0.1, d / 2 + 0.06]}
          mat={cloth}
          ink={2}
        />
        <M
          g={boxUV(w + 0.12, 0.22, 0.012)}
          p={[0, h - 0.1, -d / 2 - 0.06]}
          mat={cloth}
          ink={2}
        />
        <M
          g={boxUV(0.012, 0.22, d + 0.12)}
          p={[w / 2 + 0.06, h - 0.1, 0]}
          mat={cloth}
          ink={2}
        />
        <M
          g={boxUV(0.012, 0.22, d + 0.12)}
          p={[-w / 2 - 0.06, h - 0.1, 0]}
          mat={cloth}
          ink={2}
        />
      </>
    ) : null}
  </group>
);

// ------------------------------------------------------------------ rain / snow
/** Instanced rain streaks in a box volume; pure function of frame. */
export const Rain: React.FC<{
  frame: number;
  center: V3;
  size: V3;
  count: number;
  seed?: number;
  color?: string;
  opacity?: number;
  len?: number;
  thick?: number;
  speed?: number; // m per frame
  wind?: number; // x drift per metre of fall
}> = ({
  frame,
  center,
  size,
  count,
  seed = 7,
  color = "#cfdcff",
  opacity = 0.32,
  len = 0.55,
  thick = 0.008,
  speed = 0.36,
  wind = 0.12,
}) => {
  const { mesh, base } = useMemo(() => {
    const geom = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color),
      transparent: true,
      opacity,
      depthWrite: false,
      fog: true,
      toneMapped: false,
    });
    // fade streaks that are very close to the lens (they would read as fat bars)
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying float vRainD;",
        )
        .replace(
          "#include <project_vertex>",
          "#include <project_vertex>\nvRainD = -mvPosition.z;",
        );
      sh.fragmentShader = sh.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying float vRainD;",
        )
        .replace(
          "#include <opaque_fragment>",
          "diffuseColor.a *= smoothstep(1.6, 4.5, vRainD);\n#include <opaque_fragment>",
        );
    };
    mat.customProgramCacheKey = () => "rain-fade";
    const m = new THREE.InstancedMesh(geom, mat, count);
    m.frustumCulled = false;
    m.renderOrder = 5;
    const r = mulberry32(seed);
    const b = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      b[i * 4] = r();
      b[i * 4 + 1] = r();
      b[i * 4 + 2] = r();
      b[i * 4 + 3] = 0.8 + r() * 0.4;
    }
    return { mesh: m, base: b };
  }, [count, seed, color, opacity]);
  const o = useMemo(() => new THREE.Object3D(), []);
  // pure per-frame placement
  for (let i = 0; i < count; i++) {
    const bx = base[i * 4];
    const by = base[i * 4 + 1];
    const bz = base[i * 4 + 2];
    const sp = base[i * 4 + 3];
    const fall = (by * size[1] + frame * speed * sp) % size[1];
    const y = center[1] + size[1] / 2 - fall;
    const x = center[0] + (bx - 0.5) * size[0] + fall * wind;
    const z = center[2] + (bz - 0.5) * size[2];
    o.position.set(x, y, z);
    o.rotation.set(0, 0, Math.atan(wind));
    o.scale.set(thick, len * sp, thick);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

/** Ripple splashes on a flat surface (additive rings). */
export const Splashes: React.FC<{
  frame: number;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y: number;
  count: number;
  color?: string;
}> = ({ frame, x0, x1, z0, z1, y, count, color = "#9fb4ff" }) => {
  const mesh = useMemo(() => {
    const geom = new THREE.RingGeometry(0.4, 0.5, 20);
    geom.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: true,
    });
    const m = new THREE.InstancedMesh(geom, mat, count);
    m.instanceColor = new THREE.InstancedBufferAttribute(
      new Float32Array(count * 3),
      3,
    );
    m.frustumCulled = false;
    m.renderOrder = 3;
    return m;
  }, [count, color]);
  const o = useMemo(() => new THREE.Object3D(), []);
  const col = useMemo(() => new THREE.Color(), []);
  const life = 14;
  for (let i = 0; i < count; i++) {
    const phase = (i * 7.37) % life;
    const cyc = Math.floor((frame + phase) / life);
    const t = ((frame + phase) % life) / life;
    const r = mulberry32(i * 9973 + cyc * 131);
    o.position.set(x0 + r() * (x1 - x0), y, z0 + r() * (z1 - z0));
    const s = 0.04 + t * 0.2;
    o.scale.set(s, 1, s * 0.9);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    const a = (1 - t) * 0.3;
    col.setRGB(a, a, a);
    mesh.setColorAt(i, col);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return <primitive object={mesh} />;
};

/** Snowflakes: instanced small discs facing +Z (good for window backdrops). */
export const Snow: React.FC<{
  frame: number;
  center: V3;
  size: V3;
  count: number;
  seed?: number;
  speed?: number;
}> = ({ frame, center, size, count, seed = 17, speed = 0.025 }) => {
  const { mesh, base } = useMemo(() => {
    const geom = new THREE.CircleGeometry(0.5, 8);
    const mat = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    });
    const m = new THREE.InstancedMesh(geom, mat, count);
    m.frustumCulled = false;
    const r = mulberry32(seed);
    const b = new Float32Array(count * 5);
    for (let i = 0; i < count; i++) {
      b[i * 5] = r();
      b[i * 5 + 1] = r();
      b[i * 5 + 2] = r();
      b[i * 5 + 3] = 0.6 + r() * 0.8;
      b[i * 5 + 4] = r() * 6.28;
    }
    return { mesh: m, base: b };
  }, [count, seed]);
  const o = useMemo(() => new THREE.Object3D(), []);
  for (let i = 0; i < count; i++) {
    const sp = base[i * 5 + 3];
    const fall = (base[i * 5 + 1] * size[1] + frame * speed * sp) % size[1];
    o.position.set(
      center[0] +
        (base[i * 5] - 0.5) * size[0] +
        Math.sin(frame * 0.05 + base[i * 5 + 4]) * 0.08,
      center[1] + size[1] / 2 - fall,
      center[2] + (base[i * 5 + 2] - 0.5) * size[2],
    );
    const s = 0.03 * sp;
    o.scale.set(s, s, s);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

// ------------------------------------------------------------------ sky dome
export const SkyDome: React.FC<{
  top: string;
  horizon: string;
  bottom?: string;
  radius?: number;
}> = ({ top, horizon, bottom, radius = 180 }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTop: { value: new THREE.Color(top) },
          uHor: { value: new THREE.Color(horizon) },
          uBot: { value: new THREE.Color(bottom ?? horizon) },
        },
        vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uBot; varying vec3 vP;
          void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(uHor, uTop, pow(smoothstep(0.0, 0.55, h), 0.8)) : mix(uHor, uBot, smoothstep(0.0, 0.2, -h));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
          }`,
      }),
    [top, horizon, bottom],
  );
  return (
    <mesh material={mat} renderOrder={-10}>
      <sphereGeometry args={[radius, 32, 16]} />
    </mesh>
  );
};

export const Stars: React.FC<{
  count?: number;
  seed?: number;
  radius?: number;
}> = ({ count = 400, seed = 5, radius = 170 }) => {
  const g = useMemo(() => {
    const r = mulberry32(seed);
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const az = r() * Math.PI * 2;
      const el = 0.08 + Math.pow(r(), 0.7) * 1.3;
      pos[i * 3] = Math.cos(az) * Math.cos(el) * radius;
      pos[i * 3 + 1] = Math.sin(el) * radius;
      pos[i * 3 + 2] = Math.sin(az) * Math.cos(el) * radius;
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return geom;
  }, [count, seed, radius]);
  return (
    <points geometry={g}>
      <pointsMaterial
        color="#fff6dc"
        size={2.2}
        sizeAttenuation={false}
        fog={false}
        transparent
        opacity={0.85}
        toneMapped={false}
      />
    </points>
  );
};

// keep planeUV referenced for set files
export { planeUV };
