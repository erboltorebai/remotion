// Hero props for MarthaHome: candle flames, cupcake, birthday cakes, smartphone,
// photo frames, Sunday dinner. All animation is a pure function of `frame`.
import React, { useMemo } from "react";
import * as THREE from "three";
import { M, V3, toon, glow, customGeo, mulberry32, INK_COLOR } from "./toon";
import { GlowSprite, Pool, Plate } from "./props";
import { canvasTex, rep } from "./paint";
import {
  cakeTopTex,
  candleStripeTex,
  darkScreenTex,
  linerTex,
  lockScreenTex,
} from "./paintHome";
import { drawPhotoDanny } from "../chars/inserts";

const hash = (n: number) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// ------------------------------------------------------------------ flame
const flameGeo = () =>
  customGeo("flameLathe", () => {
    const pts: THREE.Vector2[] = [];
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      // round belly low, long pointed tip
      const r = 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.85) * (1 - t * 0.35);
      pts.push(new THREE.Vector2(Math.max(0.0001, r), t));
    }
    return new THREE.LatheGeometry(pts, 14);
  });

/** Flicker factor 0.8..1.2 for a flame / candle light (deterministic). */
export const flicker = (frame: number, seed: number) =>
  1 +
  0.1 * Math.sin(frame * 0.83 + seed * 1.37) +
  0.06 * Math.sin(frame * 2.11 + seed * 2.9) +
  0.04 * Math.sin(frame * 3.7 + seed * 0.31);

/** HDR candle flame. `p` = wick top. size 1 = ~3.6 cm tall. */
export const Flame: React.FC<{
  p: V3;
  frame: number;
  seed: number;
  size?: number;
  halo?: boolean;
}> = ({ p, frame, seed, size = 1, halo = true }) => {
  const k = flicker(frame, seed);
  const sway = 0.09 * Math.sin(frame * 0.47 + seed * 3.1) + 0.04 * Math.sin(frame * 1.9 + seed);
  const g = flameGeo();
  const s = size;
  return (
    <group position={p}>
      <group rotation={[0, 0, sway]}>
        {/* outer orange envelope (additive) */}
        <mesh
          geometry={g}
          position={[0, -0.003 * s, 0]}
          scale={[0.016 * s, 0.036 * s * k, 0.016 * s]}
          renderOrder={8}
        >
          <primitive
            object={glow("#ff7a1a", 1.5, null, { additive: true })}
            attach="material"
          />
        </mesh>
        {/* bright core */}
        <mesh
          geometry={g}
          position={[0, -0.001 * s, 0]}
          scale={[0.0065 * s, 0.018 * s * (0.6 + 0.4 * k), 0.0065 * s]}
          renderOrder={9}
        >
          <primitive object={glow("#ffe9a8", 2.4)} attach="material" />
        </mesh>
        {/* blue base */}
        <mesh
          position={[0, 0.002 * s, 0]}
          scale={[0.007 * s, 0.005 * s, 0.007 * s]}
          renderOrder={9}
        >
          <sphereGeometry args={[0.5, 10, 8]} />
          <primitive
            object={glow("#5a7aff", 1.2, null, { additive: true })}
            attach="material"
          />
        </mesh>
      </group>
      {halo ? (
        <GlowSprite
          p={[0, 0.014 * s, 0]}
          size={0.11 * s * (0.9 + 0.1 * k)}
          color="#ff9a40"
          opacity={0.45}
        />
      ) : null}
    </group>
  );
};

/** Curl of smoke from a just-blown-out wick. */
export const SmokeWisp: React.FC<{ p: V3; frame: number; seed: number }> = ({
  p,
  frame,
  seed,
}) => {
  const n = 7;
  const mats = useMemo(
    () =>
      Array.from({ length: n }).map(
        () =>
          new THREE.MeshBasicMaterial({
            color: "#d8d4dc",
            transparent: true,
            depthWrite: false,
            toneMapped: false,
          }),
      ),
    [],
  );
  return (
    <group position={p}>
      {mats.map((m, i) => {
        const t = (frame * 0.022 + i / n + seed * 0.13) % 1;
        m.opacity = Math.sin(Math.PI * t) * 0.32;
        const sc = 0.006 + t * 0.022;
        return (
          <mesh
            key={i}
            material={m}
            position={[
              Math.sin(t * 7 + seed + i * 0.3) * 0.012 * (0.4 + t),
              t * 0.2,
              Math.cos(t * 5 + seed) * 0.006,
            ]}
            scale={[sc, sc * 1.4, sc]}
            renderOrder={7}
          >
            <sphereGeometry args={[0.5, 8, 6]} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Thin birthday candle standing at p (base). */
export const Candle: React.FC<{
  p: V3;
  h?: number;
  r?: number;
  a?: string;
  b?: string;
  lit: boolean;
  frame: number;
  seed: number;
  flameSize?: number;
}> = ({
  p,
  h = 0.06,
  r = 0.0045,
  a = "#ffffff",
  b = "#5aa0e8",
  lit,
  frame,
  seed,
  flameSize = 0.8,
}) => (
  <group position={p}>
    <M
      g="cyl8"
      p={[0, h / 2, 0]}
      s={[r * 2, h, r * 2]}
      mat={toon("#ffffff", rep(candleStripeTex(a, b), 1, h / 0.03))}
      ink={1}
      cast={false}
    />
    <M
      g="cyl8"
      p={[0, h + 0.004, 0]}
      s={[0.0015, 0.008, 0.0015]}
      c="#2a2020"
      ink={false}
      cast={false}
    />
    {lit ? (
      <Flame p={[0, h + 0.006, 0]} frame={frame} seed={seed} size={flameSize} />
    ) : (
      <SmokeWisp p={[0, h + 0.008, 0]} frame={frame} seed={seed} />
    )}
  </group>
);

/** Warm flickering point light for a group of candles. */
export const CandleLight: React.FC<{
  p: V3;
  frame: number;
  seed: number;
  k?: number;
  distance?: number;
}> = ({ p, frame, seed, k = 1, distance = 1.6 }) => (
  <pointLight
    position={p}
    color="#ffa04a"
    intensity={k * (0.85 + 0.3 * (flicker(frame, seed) - 1) * 2)}
    distance={distance}
    decay={1.6}
  />
);

// ------------------------------------------------------------------ cupcake
/** Cupcake with one candle, base at p. ~9 cm wide (storybook scale). */
export const Cupcake: React.FC<{
  p: V3;
  frame: number;
  lit: boolean;
  s?: number;
}> = ({ p, frame, lit, s = 1.25 }) => {
  const liner = useMemo(
    () =>
      customGeo("cupLiner", () => new THREE.CylinderGeometry(0.034, 0.025, 0.04, 16, 1, false)),
    [],
  );
  const sprinkles = useMemo(() => {
    const r = mulberry32(501);
    const cols = ["#ff5a7a", "#ffd23a", "#4ac0e8", "#7ad85a", "#ffffff", "#b07ae8"];
    return Array.from({ length: 22 }).map((_, i) => {
      const a = r() * Math.PI * 2;
      const lvl = r();
      const rad = lvl < 0.5 ? 0.028 + r() * 0.004 : 0.02 + r() * 0.004;
      const y = lvl < 0.5 ? 0.064 : 0.083;
      return {
        p: [Math.cos(a) * rad, y + r() * 0.004, Math.sin(a) * rad] as V3,
        r: [r() * 3, r() * 3, r() * 3] as V3,
        c: cols[i % cols.length],
      };
    });
  }, []);
  const frost = "#f9c6d3";
  return (
    <group position={p} scale={s}>
      <M g={liner} p={[0, 0.02, 0]} mat={toon("#ffffff", rep(linerTex(), 1, 1))} ink={1.5} />
      {/* muffin top */}
      <M g="sphere" p={[0, 0.042, 0]} s={[0.074, 0.03, 0.074]} c="#c98a4a" ink={1.5} />
      {/* frosting swirl */}
      <M g="sphere" p={[0, 0.058, 0]} s={[0.066, 0.03, 0.066]} c={frost} ink={1.5} />
      <M g="sphere" p={[0, 0.076, 0]} s={[0.05, 0.028, 0.05]} c="#fbd3de" ink={1.5} />
      <M g="sphere" p={[0, 0.092, 0]} s={[0.032, 0.026, 0.032]} c={frost} ink={1.5} />
      <M g="cone" p={[0, 0.106, 0]} s={[0.016, 0.018, 0.016]} c="#fbd3de" ink={1} />
      {sprinkles.map((q, i) => (
        <M
          key={i}
          p={q.p}
          r={q.r}
          s={[0.0028, 0.0028, 0.008]}
          c={q.c}
          ink={false}
          cast={false}
        />
      ))}
      <Candle
        p={[0.004, 0.1, 0]}
        h={0.05}
        r={0.0035}
        a="#ffffff"
        b="#5aa0e8"
        lit={lit}
        frame={frame}
        seed={3}
        flameSize={0.85}
      />
    </group>
  );
};

// ------------------------------------------------------------------ cake
export type CakeKind = "danny" | "leo";
const CAKES: Record<
  CakeKind,
  {
    name: string;
    body: string;
    top: string;
    drip: string;
    pipe: string;
    rosette: string;
    stand: string;
    candles: [string, string][];
  }
> = {
  danny: {
    name: "Danny",
    body: "#6e3f2a",
    top: "#7a4630",
    drip: "#f6ead4",
    pipe: "#f8efdc",
    rosette: "#f6ead4",
    stand: "#bfe0d0",
    candles: [
      ["#ffffff", "#4a8ae0"],
      ["#fff3c8", "#f0b030"],
      ["#ffffff", "#4ab07a"],
      ["#ffffff", "#e05a5a"],
      ["#fff3c8", "#4a8ae0"],
    ],
  },
  leo: {
    name: "Leo",
    body: "#f4b3c2",
    top: "#f7c3cf",
    drip: "#ffffff",
    pipe: "#d8466e",
    rosette: "#fff6f0",
    stand: "#f4efe4",
    candles: [
      ["#ffffff", "#e05a8a"],
      ["#ffffff", "#5ab0e0"],
      ["#fff3c8", "#7ac05a"],
      ["#ffffff", "#b07ae0"],
      ["#fff3c8", "#f09a30"],
    ],
  },
};

/** Round layer cake on a cake stand, base (stand foot) at p. Name piped on top. */
export const Cake: React.FC<{
  p: V3;
  kind: CakeKind;
  frame: number;
  lit: boolean;
  rotY?: number;
}> = ({ p, kind, frame, lit, rotY = 0 }) => {
  const C = CAKES[kind];
  const R = 0.125;
  const H = 0.11;
  const y0 = 0.086; // stand plate top
  const yTop = y0 + H;
  const drips = useMemo(() => {
    const r = mulberry32(kind === "danny" ? 611 : 612);
    return Array.from({ length: 22 }).map((_, i) => {
      const a = (i / 22) * Math.PI * 2 + r() * 0.1;
      const len = 0.018 + r() * 0.04;
      return { a, len };
    });
  }, [kind]);
  const sprinkles = useMemo(() => {
    if (kind !== "leo") return [];
    const r = mulberry32(613);
    const cols = ["#ff5a7a", "#ffd23a", "#4ac0e8", "#7ad85a", "#b07ae8"];
    return Array.from({ length: 40 }).map((_, i) => {
      const a = r() * Math.PI * 2;
      const rad = 0.07 + r() * 0.03;
      return {
        p: [Math.cos(a) * rad, yTop + 0.003, Math.sin(a) * rad] as V3,
        r: [0, r() * 3, Math.PI / 2] as V3,
        c: cols[i % cols.length],
      };
    });
  }, [kind, yTop]);
  // candles on the back arc so the piped name stays readable from the front (+Z)
  const nC = C.candles.length;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {/* cake stand */}
      <M g="cyl" p={[0, 0.006, 0]} s={[0.14, 0.012, 0.14]} c={C.stand} ink={1.5} />
      <M g="cyl" p={[0, 0.042, 0]} s={[0.045, 0.064, 0.045]} c={C.stand} ink={1.5} />
      <M g="cyl" p={[0, y0 - 0.008, 0]} s={[0.34, 0.016, 0.34]} c={C.stand} ink={2} />
      {/* body */}
      <M g="cyl" p={[0, y0 + H / 2, 0]} s={[R * 2, H, R * 2]} c={C.body} ink={2} />
      <mesh
        position={[0, yTop + 0.0012, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[R * 2, R * 2, 1]}
      >
        <circleGeometry args={[0.5, 32]} />
        <primitive
          object={toon("#ffffff", cakeTopTex(C.name, C.top, C.pipe))}
          attach="material"
        />
      </mesh>
      {/* drip rim */}
      <M g="cyl" p={[0, yTop - 0.006, 0]} s={[R * 2 + 0.006, 0.014, R * 2 + 0.006]} c={C.drip} ink={1} cast={false} />
      {drips.map((d, i) => (
        <M
          key={i}
          g="sphere"
          p={[Math.cos(d.a) * (R + 0.001), yTop - 0.008 - d.len / 2, Math.sin(d.a) * (R + 0.001)]}
          s={[0.016, d.len + 0.012, 0.012]}
          r={[0, -d.a, 0]}
          c={C.drip}
          ink={false}
          cast={false}
        />
      ))}
      {/* piped bead border at the base */}
      {Array.from({ length: 26 }).map((_, i) => {
        const a = (i / 26) * Math.PI * 2;
        return (
          <M
            key={i}
            g="sphere"
            p={[Math.cos(a) * (R + 0.002), y0 + 0.008, Math.sin(a) * (R + 0.002)]}
            s={0.019}
            c={C.rosette}
            ink={false}
            cast={false}
          />
        );
      })}
      {/* rosettes around the top rim */}
      {Array.from({ length: 14 }).map((_, i) => {
        const a = (i / 14) * Math.PI * 2;
        const q: V3 = [Math.cos(a) * (R - 0.014), yTop + 0.008, Math.sin(a) * (R - 0.014)];
        return (
          <group key={i} position={q}>
            <M g="sphere" s={[0.026, 0.018, 0.026]} c={C.rosette} ink={1} cast={false} />
            <M g="cone" p={[0, 0.011, 0]} s={[0.012, 0.012, 0.012]} c={C.rosette} ink={false} cast={false} />
          </group>
        );
      })}
      {kind === "danny"
        ? [0.6, 2.2, 3.9].map((a, i) => (
            // strawberries between rosettes
            <group
              key={i}
              position={[Math.cos(a) * 0.075, yTop + 0.012, Math.sin(a) * 0.075 - 0.01]}
            >
              <M g="cone8" r={[Math.PI, 0, 0]} s={[0.022, 0.026, 0.022]} c="#d8303a" ink={1} cast={false} />
              <M g="cone8" p={[0, 0.014, 0]} s={[0.018, 0.006, 0.018]} c="#4a9a3a" ink={false} cast={false} />
            </group>
          ))
        : null}
      {sprinkles.map((q, i) => (
        <M key={i} p={q.p} r={q.r} s={[0.0028, 0.009, 0.0028]} c={q.c} ink={false} cast={false} />
      ))}
      {C.candles.map((cc, i) => {
        const a = Math.PI * (1.12 + (0.76 * i) / (nC - 1));
        return (
          <Candle
            key={i}
            p={[Math.cos(a) * 0.088, yTop + 0.002, Math.sin(a) * 0.088]}
            h={0.07 + (i % 2) * 0.008}
            r={0.0045}
            a={cc[0]}
            b={cc[1]}
            lit={lit}
            frame={frame}
            seed={(kind === "danny" ? 10 : 20) + i}
            flameSize={0.9}
          />
        );
      })}
    </group>
  );
};

// ------------------------------------------------------------------ phone
/** Smartphone lying face-up (screen +Y), long axis along Z. p = table surface point. */
export const TablePhone: React.FC<{
  p: V3;
  rotY?: number;
  lit: boolean;
  buzz: number;
  frame: number;
}> = ({ p, rotY = 0, lit, buzz, frame }) => {
  const W = 0.084;
  const L = 0.172;
  const T = 0.011;
  const b = Math.max(0, Math.min(1, buzz));
  const sgn = frame % 2 === 0 ? 1 : -1;
  const dx = b * 0.0045 * sgn * (0.55 + 0.45 * hash(frame));
  const dz = b * 0.003 * (hash(frame + 7.1) - 0.5) * 2;
  const dr = b * 0.07 * (hash(frame + 3.3) - 0.5) * 2;
  const lift = b * 0.0015 * hash(frame + 1.7);
  const screen = lit
    ? glow("#ffffff", 1.55, lockScreenTex())
    : glow("#ffffff", 1, darkScreenTex());
  const lines = b > 0.15;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <group position={[dx, lift, dz]} rotation={[0, dr, 0]}>
        {/* rose silicone case + body */}
        <M p={[0, T / 2, 0]} s={[W, T, L]} c="#d98a8e" ink={2} />
        <M p={[0, T + 0.0006, 0]} s={[W - 0.008, 0.0012, L - 0.008]} c="#15161c" ink={false} cast={false} />
        <mesh
          position={[0, T + 0.0014, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[W - 0.012, L - 0.014, 1]}
        >
          <planeGeometry args={[1, 1]} />
          <primitive object={screen} attach="material" />
        </mesh>
        {/* side button */}
        <M p={[W / 2 + 0.001, T * 0.6, -0.03]} s={[0.003, 0.004, 0.022]} c="#b8686e" ink={false} cast={false} />
      </group>
      {lit ? (
        <>
          <Pool p={[0, 0.002, 0]} w={0.42} d={0.5} color="#9cbcff" k={0.32} />
          <GlowSprite p={[0, 0.03, 0]} size={0.32} color="#a8c4ff" opacity={0.28} />
          <pointLight
            position={[0, 0.28, 0]}
            color="#a9c3ff"
            intensity={0.05}
            distance={0.9}
            decay={1.6}
          />
        </>
      ) : null}
      {lines
        ? [-1, 1].map((side) =>
            [-0.045, 0, 0.045].map((z, i) => {
              const off = (frame + i) % 2 === 0 ? 0.012 : 0.02;
              return (
                <mesh
                  key={`${side}${i}`}
                  position={[side * (W / 2 + off), 0.004, z * 1.1]}
                  rotation={[0, side * (i - 1) * 0.35, 0]}
                  scale={[0.004, 0.002, 0.026 * (0.6 + 0.4 * b)]}
                >
                  <boxGeometry args={[1, 1, 1]} />
                  <meshBasicMaterial color={INK_COLOR} toneMapped={false} />
                </mesh>
              );
            }),
          )
        : null}
    </group>
  );
};

// ------------------------------------------------------------------ photo frames
export const dannyPhotoTex = () =>
  canvasTex("dannyPhoto3d", 480, 600, (c, w, h) => drawPhotoDanny(c, w, h), false);

/** Standing photo frame with an easel leg. p = base (on surface), faces +Z. w = outer width. */
export const PhotoFrame: React.FC<{
  p: V3;
  rotY?: number;
  w: number;
  aspect?: number; // h / w of the photo
  tex: THREE.Texture;
  frame?: string;
  mat?: string;
  wall?: boolean; // hung flat on a wall (no easel)
}> = ({ p, rotY = 0, w, aspect = 1.25, tex, frame = "#8a5a34", mat = "#fbf5e8", wall = false }) => {
  const h = w * aspect;
  const tilt = wall ? 0 : -0.14;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <group position={[0, wall ? 0 : h / 2 + 0.004, 0]} rotation={[tilt, 0, 0]}>
        <M s={[w, h, 0.014]} c={frame} ink={1.5} />
        <mesh position={[0, 0, 0.0075]} scale={[w * 0.86, h * 0.88, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon(mat)} attach="material" />
        </mesh>
        <mesh position={[0, 0, 0.008]} scale={[w * 0.74, h * 0.76, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", tex)} attach="material" />
        </mesh>
      </group>
      {!wall ? (
        <M
          p={[0, h * 0.36, -h * 0.17]}
          r={[0.42, 0, 0]}
          s={[w * 0.12, h * 0.75, 0.006]}
          c={frame}
          ink={1}
          cast={false}
        />
      ) : null}
    </group>
  );
};

// ------------------------------------------------------------------ dinner
/** Plate with a Sunday roast: mash + gravy, drumstick, peas, carrots. p = table point. */
export const DinnerPlate: React.FC<{ p: V3; rotY?: number; seed: number }> = ({
  p,
  rotY = 0,
  seed,
}) => {
  const peas = useMemo(() => {
    const r = mulberry32(seed);
    return Array.from({ length: 12 }).map(() => {
      const a = 2.2 + r() * 1.3;
      const rad = 0.035 + r() * 0.035;
      return [Math.cos(a) * rad, 0.03, Math.sin(a) * rad] as V3;
    });
  }, [seed]);
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <Plate p={[0, 0, 0]} s={0.95} />
      <M g="sphere" p={[0.035, 0.035, -0.03]} s={[0.085, 0.045, 0.075]} c="#f6e8c4" ink={1.5} cast={false} />
      <M g="sphere" p={[0.035, 0.055, -0.03]} s={[0.04, 0.012, 0.035]} c="#8a4a26" ink={false} cast={false} />
      {/* drumstick */}
      <group position={[-0.02, 0.036, 0.045]} rotation={[0, 0.5, 0]}>
        <M g="sphere" s={[0.085, 0.04, 0.05]} c="#c47434" ink={1.5} cast={false} />
        <M g="cyl8" p={[0.055, 0, 0]} r={[0, 0, Math.PI / 2]} s={[0.012, 0.04, 0.012]} c="#f4ead6" ink={1} cast={false} />
        <M g="sphere" p={[0.078, 0, 0]} s={[0.018, 0.016, 0.022]} c="#f4ead6" ink={1} cast={false} />
      </group>
      {peas.map((q, i) => (
        <M key={i} g="sphere" p={q} s={0.011} c="#6ab04a" ink={false} cast={false} />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <M
          key={`c${i}`}
          g="cyl8"
          p={[0.05 + i * 0.012, 0.028, 0.03 + (i % 2) * 0.015]}
          r={[Math.PI / 2, 0.4 * i, 0]}
          s={[0.012, 0.03, 0.012]}
          c="#ef8a32"
          ink={false}
          cast={false}
        />
      ))}
    </group>
  );
};

export const WaterGlass: React.FC<{ p: V3; fill?: string }> = ({ p, fill = "#cfe6f2" }) => (
  <group position={p}>
    <M
      g="cyl"
      p={[0, 0.06, 0]}
      s={[0.066, 0.12, 0.066]}
      mat={glow("#dcecf4", 0.8, null, { opacity: 0.45 })}
      ink={1}
      cast={false}
    />
    <M g="cyl" p={[0, 0.04, 0]} s={[0.058, 0.075, 0.058]} c={fill} ink={false} cast={false} />
  </group>
);

/** Fork + knife on a folded napkin either side of a plate. Runs along Z (seat faces +-X). */
export const Cutlery: React.FC<{ p: V3; rotY?: number; napkin?: string }> = ({
  p,
  rotY = 0,
  napkin = "#e9a0a0",
}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <M p={[0, 0.003, -0.13]} s={[0.07, 0.006, 0.13]} c={napkin} ink={1} cast={false} />
    <M p={[0, 0.008, -0.13]} s={[0.012, 0.004, 0.15]} c="#d4d7e0" ink={1} cast={false} />
    <M p={[0, 0.006, 0.13]} s={[0.014, 0.004, 0.16]} c="#d4d7e0" ink={1} cast={false} />
  </group>
);

/** Small vase with a mixed bouquet (Leo's flowers). p = base. */
export const FlowerVase: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => {
  const blooms = useMemo(() => {
    const r = mulberry32(701);
    const cols = ["#f28aa8", "#ffd23a", "#ffffff", "#f6a04a", "#e85a7a", "#c8a0f0"];
    return Array.from({ length: 11 }).map((_, i) => {
      const a = r() * Math.PI * 2;
      const rad = 0.02 + r() * 0.05;
      return {
        p: [Math.cos(a) * rad, 0.2 + r() * 0.07, Math.sin(a) * rad] as V3,
        c: cols[i % cols.length],
        daisy: i % 3 === 2,
      };
    });
  }, []);
  return (
    <group position={p} scale={s}>
      <M g="sphere" p={[0, 0.05, 0]} s={[0.1, 0.1, 0.1]} c="#8fbcd8" ink={1.5} />
      <M g="cyl" p={[0, 0.11, 0]} s={[0.045, 0.05, 0.045]} c="#8fbcd8" ink={1.5} />
      <M g="cyl" p={[0, 0.137, 0]} s={[0.06, 0.012, 0.06]} c="#a8cce4" ink={1} />
      {blooms.map((b, i) => (
        <group key={i}>
          <M
            g="cyl8"
            p={[b.p[0] / 2, (b.p[1] + 0.12) / 2, b.p[2] / 2]}
            r={[b.p[2] * 4, 0, -b.p[0] * 4]}
            s={[0.004, b.p[1] - 0.1, 0.004]}
            c="#4a8a3a"
            ink={false}
            cast={false}
          />
          {b.daisy ? (
            <group position={b.p}>
              <M g="cyl" s={[0.04, 0.006, 0.04]} c="#ffffff" ink={1} cast={false} />
              <M g="sphere" p={[0, 0.004, 0]} s={0.014} c="#f2b030" ink={false} cast={false} />
            </group>
          ) : (
            <M g="ico" p={b.p} s={0.032} c={b.c} ink={1} cast={false} />
          )}
        </group>
      ))}
      {[0.8, 2.6, 4.4].map((a, i) => (
        <M
          key={`l${i}`}
          g="sphere"
          p={[Math.cos(a) * 0.04, 0.17, Math.sin(a) * 0.04]}
          r={[0, a, 0.6]}
          s={[0.045, 0.012, 0.022]}
          c="#5a9a4a"
          ink={false}
          cast={false}
        />
      ))}
    </group>
  );
};
