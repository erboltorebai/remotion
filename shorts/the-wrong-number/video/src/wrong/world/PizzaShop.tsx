// The pizza shop: counter along X, order screen on the counter (facing +Z), big wall clock on the back wall.
import React, { useMemo } from "react";
import * as THREE from "three";
import { EnableShadows, M, V3, toon, glow, boxUV, planeUV } from "./toon";
import { GlowSprite, Pool, Chair, Bush } from "./props";
import { Hand } from "./LivingRoom";
import {
  rep,
  canvasTex,
  checkerTex,
  brickTex,
  clockFaceTex,
  orderScreenTex,
  menuTex,
  neonTex,
  cardboardTex,
  boxLidTex,
  tableclothTex,
} from "./paint";
import { SHOP } from "./anchors";

const BACK_Z = -3.2;
const WALL_H = 3.9;

export const PizzaShop: React.FC<{ frame: number; clockMinutes: number }> = ({
  frame,
  clockMinutes,
}) => {
  const floor = toon(
    "#ffffff",
    rep(checkerTex("#f1e6cf", "#b5463c", "checkerShop"), 1 / 0.6, 1 / 0.6),
  );
  const upperWall = toon("#e9c98f");
  const tile = toon("#ffffff", rep(subwayTex(), 1, 1));
  const flick =
    0.85 + 0.1 * Math.sin(frame * 0.7) + 0.05 * Math.sin(frame * 1.9 + 1);
  return (
    <group>
      <EnableShadows />
      <color attach="background" args={["#1a1210"]} />
      <fog attach="fog" args={["#2a1c18", 10, 30]} />
      <hemisphereLight args={["#fff0d8", "#6a4a3a", 0.95]} />
      <ambientLight color="#ffe0c0" intensity={0.25} />
      <CeilingKey />
      <pointLight
        position={[-2.4, 1.0, -1.8]}
        color="#ff8a3a"
        intensity={6 * flick}
        distance={5}
        decay={1.4}
      />
      <pointLight
        position={[SHOP.screen[0], 1.5, -0.4]}
        color="#6fd3ff"
        intensity={1.6}
        distance={2.2}
        decay={1.5}
      />

      {/* shell */}
      <mesh
        geometry={planeUV(8, 8)}
        material={floor}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0.8]}
        receiveShadow
      />
      <M
        g={boxUV(8, 1.3, 0.1)}
        p={[0, 0.65, BACK_Z - 0.05]}
        mat={tile}
        ink={false}
      />
      <M
        g={boxUV(8, WALL_H - 1.3, 0.1)}
        p={[0, 1.3 + (WALL_H - 1.3) / 2, BACK_Z - 0.05]}
        mat={upperWall}
        ink={false}
      />
      <M
        p={[0, 1.32, BACK_Z + 0.02]}
        s={[8, 0.06, 0.06]}
        c="#7a2f28"
        ink={false}
      />
      <mesh
        geometry={planeUV(8, WALL_H)}
        material={upperWall}
        position={[-4, WALL_H / 2, 0.8]}
        rotation={[0, Math.PI / 2, 0]}
        receiveShadow
      />
      <mesh
        geometry={planeUV(8, WALL_H)}
        material={upperWall}
        position={[4, WALL_H / 2, 0.8]}
        rotation={[0, -Math.PI / 2, 0]}
        receiveShadow
      />
      {[-1, 1].map((s) => (
        <mesh
          key={s}
          geometry={planeUV(8, 1.3)}
          material={tile}
          position={[s * 3.99, 0.65, 0.8]}
          rotation={[0, (-s * Math.PI) / 2, 0]}
        />
      ))}
      <mesh
        geometry={planeUV(8, 8)}
        position={[0, WALL_H, 0.8]}
        rotation={[Math.PI / 2, 0, 0]}
        material={toon("#4a2e26")}
      />
      {/* ceiling beams */}
      {[-2, 0, 2].map((z) => (
        <M
          key={z}
          p={[0, WALL_H - 0.1, z]}
          s={[8, 0.2, 0.18]}
          c="#5a3620"
          ink={false}
          cast={false}
        />
      ))}

      {/* oven (back left) */}
      <Oven p={[-2.55, 0, -2.55]} flick={flick} />
      {/* back counter + shelves */}
      <M p={[1.4, 0.45, -2.85]} s={[4.6, 0.9, 0.6]} c="#8a5634" />
      <M p={[1.4, 0.92, -2.85]} s={[4.7, 0.05, 0.66]} c="#cfd3da" ink={2} />
      <M p={[1.6, 1.7, -3.05]} s={[3.6, 0.05, 0.3]} c="#6e4429" ink={1.5} />
      <ShelfStuff />
      {/* dough + ingredients on back counter */}
      <M
        g="cyl"
        p={[0.2, 0.97, -2.8]}
        s={[0.4, 0.04, 0.4]}
        c="#f3e2bc"
        ink={1.5}
      />
      {[
        ["#c9432b", 0.8],
        ["#f7d56b", 1.15],
        ["#5c9a4f", 1.5],
        ["#a3261d", 1.85],
      ].map(([c, x], i) => (
        <group key={i} position={[x as number, 0.95, -2.75]}>
          <M p={[0, 0.06, 0]} s={[0.3, 0.12, 0.22]} c="#d8dbe4" ink={1.5} />
          <M
            p={[0, 0.115, 0]}
            s={[0.26, 0.02, 0.18]}
            c={c as string}
            ink={false}
          />
        </group>
      ))}

      {/* back wall: clock, menus, neon */}
      <WallClockBig p={SHOP.clock} minutes={clockMinutes} frame={frame} />
      <MenuBoard p={[-1.55, 2.5, BACK_Z + 0.04]} idx={0} />
      <MenuBoard p={[1.95, 2.5, BACK_Z + 0.04]} idx={1} />
      <Neon p={[0.2, 3.38, BACK_Z + 0.06]} />

      {/* the counter */}
      <Counter />
      {/* items on counter */}
      <OrderScreen p={[SHOP.screen[0], 1.07, -1.0]} />
      <BoxStack p={[-1.65, 1.08, -1.0]} n={6} />
      <BoxStack p={[-1.0, 1.08, -1.05]} n={3} rot={0.3} />
      <group position={[0.45, 1.08, -0.85]}>
        {/* service bell */}
        <M
          g="sphere"
          p={[0, 0.05, 0]}
          s={[0.14, 0.12, 0.14]}
          c="#d9b44a"
          ink={1.5}
        />
        <M
          g="cyl8"
          p={[0, 0.005, 0]}
          s={[0.16, 0.01, 0.16]}
          c="#3a3030"
          ink={1}
        />
      </group>
      <group position={[-0.2, 1.08, -0.9]}>
        {/* napkin dispenser + shakers */}
        <M p={[0, 0.09, 0]} s={[0.16, 0.18, 0.1]} c="#cfd3da" ink={1.5} />
        <M
          g="cyl8"
          p={[0.16, 0.06, 0.02]}
          s={[0.05, 0.12, 0.05]}
          c="#f3ead8"
          ink={1}
        />
        <M
          g="cyl8"
          p={[0.24, 0.06, 0.02]}
          s={[0.05, 0.12, 0.05]}
          c="#c9432b"
          ink={1}
        />
      </group>
      {/* pickup shelf with heat lamp */}
      <group position={[-0.4, 1.08, -1.25]}>
        <M p={[0, 0.5, 0]} s={[0.04, 1.0, 0.04]} c="#3a3a44" ink={1} />
        <M p={[0, 1.02, 0]} s={[0.4, 0.08, 0.3]} c="#3a3a44" ink={1.5} />
      </group>

      {/* customer side: little table, chairs, window on the right wall */}
      <group position={[3.0, 0, 1.6]}>
        <M
          g="cyl8"
          p={[0, 0.37, 0]}
          s={[0.08, 0.74, 0.08]}
          c="#3a3a44"
          ink={1.5}
        />
        <M
          g="cyl8"
          p={[0, 0.02, 0]}
          s={[0.45, 0.04, 0.45]}
          c="#3a3a44"
          ink={1.5}
        />
        <M
          g={boxUV(0.8, 0.04, 0.8)}
          p={[0, 0.76, 0]}
          mat={toon("#ffffff", rep(tableclothTex(), 2, 2))}
          ink={2}
        />
        <Chair p={[-0.6, 0, 0]} rotY={0} c="#3a3a44" cushion="#b5463c" />
        <Chair
          p={[0.0, 0, 0.62]}
          rotY={-Math.PI / 2}
          c="#3a3a44"
          cushion="#b5463c"
        />
        <M
          g="cyl8"
          p={[0, 0.84, 0]}
          s={[0.08, 0.12, 0.08]}
          c="#5c9a4f"
          ink={1}
        />
      </group>
      <ShopWindow />
      {/* potted plant + trash */}
      <M g="cyl8" p={[-3.55, 0.25, 1.0]} s={[0.45, 0.5, 0.45]} c="#b5643f" />
      <Bush p={[-3.55, 0.45, 1.0]} s={0.6} c="#4f8a46" seed={71} />
      <M g="cyl" p={[3.6, 0.4, -0.6]} s={[0.45, 0.8, 0.45]} c="#3f6b55" />
      {/* pendant lights over the counter */}
      {[-1.9, 0.2, 2.3].map((x) => (
        <group key={x} position={[x, 0.5, -0.35]}>
          <M
            p={[0, WALL_H - 0.35, 0]}
            s={[0.015, 0.7, 0.015]}
            c="#2c2f3b"
            ink={false}
            cast={false}
          />
          <M
            g="cone"
            p={[0, WALL_H - 0.82, 0]}
            s={[0.42, 0.26, 0.42]}
            c="#b5463c"
            ink={2}
            cast={false}
          />
          <M
            g="sphere"
            p={[0, WALL_H - 0.96, 0]}
            s={0.11}
            mat={glow("#ffe6b0", 2.2)}
            ink={false}
            cast={false}
          />
          <GlowSprite
            p={[0, WALL_H - 0.98, 0]}
            size={0.9}
            color="#ffc27a"
            opacity={0.55}
          />
        </group>
      ))}
      <Pool p={[0.2, 1.085, -0.85]} w={5.6} d={1.2} color="#ffbe78" k={0.12} />
    </group>
  );
};

// ------------------------------------------------------------------ pieces
const CeilingKey: React.FC = () => {
  const light = useMemo(() => {
    const l = new THREE.SpotLight("#ffe2bc", 30, 12, 1.0, 0.9, 1.2);
    l.castShadow = true;
    l.shadow.mapSize.set(1024, 1024);
    l.shadow.bias = -0.0008;
    l.shadow.camera.near = 0.3;
    return l;
  }, []);
  return (
    <>
      <primitive object={light} position={[0.6, 3.3, 1.4]} />
      <primitive object={light.target} position={[0.2, 0.6, -1.4]} />
    </>
  );
};

const subwayTex = () =>
  canvasTex("subway", 256, 256, (c, w, h) => {
    c.fillStyle = "#cfc6b4";
    c.fillRect(0, 0, w, h);
    const rows = 8;
    const th = h / rows;
    const tw = w / 4;
    for (let r = 0; r < rows; r++) {
      for (let k = -1; k < 5; k++) {
        const x = k * tw + (r % 2 ? tw / 2 : 0);
        c.fillStyle = "#f6f1e6";
        c.fillRect(x + 2, r * th + 2, tw - 4, th - 4);
        c.fillStyle = "rgba(255,255,255,0.6)";
        c.fillRect(x + 4, r * th + 4, tw - 8, 3);
      }
    }
  });

const Counter: React.FC = () => {
  const front = useMemo(
    () =>
      canvasTex("counterfront", 512, 256, (c, w, h) => {
        c.fillStyle = "#b5463c";
        c.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 32) {
          c.fillStyle = "rgba(0,0,0,0.18)";
          c.fillRect(x, 0, 3, h);
          c.fillStyle = "rgba(255,255,255,0.10)";
          c.fillRect(x + 3, 0, 3, h);
        }
        c.fillStyle = "#f1e6cf";
        c.fillRect(0, h * 0.1, w, h * 0.08);
        c.fillStyle = "#2f6a5a";
        c.fillRect(0, h * 0.18, w, h * 0.03);
      }),
    [],
  );
  return (
    <group>
      <M
        g={boxUV(6.2, 1.0, 0.9)}
        p={[0, 0.5, -1.0]}
        mat={toon("#ffffff", rep(front, 1 / 1.5, 1))}
      />
      <M p={[0, 1.04, -0.98]} s={[6.4, 0.08, 1.0]} c="#e9e4dc" />
      <M p={[0, 0.04, -0.53]} s={[6.2, 0.08, 0.06]} c="#3a2a24" ink={false} />
    </group>
  );
};

const OrderScreen: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <M g="cyl8" p={[0, 0.01, 0]} s={[0.24, 0.02, 0.18]} c="#2a2a32" ink={1.5} />
    <M p={[0, 0.12, -0.02]} s={[0.05, 0.22, 0.05]} c="#2a2a32" ink={1.5} />
    <group position={[0, 0.37, 0]} rotation={[-0.12, -0.12, 0]}>
      <M p={[0, 0, -0.02]} s={[0.8, 0.6, 0.05]} c="#22222a" />
      <mesh position={[0, 0, 0.006]} scale={[0.74, 0.54, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive
          object={glow("#ffffff", 1.25, orderScreenTex())}
          attach="material"
        />
      </mesh>
      <GlowSprite p={[0, 0, 0.05]} size={1.0} color="#4fc3ff" opacity={0.28} />
    </group>
    {/* printer beside the screen */}
    <M p={[0.6, 0.07, 0.02]} s={[0.22, 0.14, 0.24]} c="#3a3a44" ink={1.5} />
    <M
      p={[0.6, 0.15, 0.1]}
      r={[0.5, 0, 0]}
      s={[0.12, 0.002, 0.1]}
      c="#fbf7ee"
      ink={false}
    />
  </group>
);

const BoxStack: React.FC<{ p: V3; n: number; rot?: number }> = ({
  p,
  n,
  rot = 0,
}) => {
  const card = toon("#ffffff", cardboardTex());
  const lid = toon("#ffffff", boxLidTex());
  return (
    <group position={p} rotation={[0, rot, 0]}>
      {Array.from({ length: n }).map((_, i) => (
        <group
          key={i}
          position={[
            (i % 2) * 0.012 - 0.006,
            i * 0.055 + 0.026,
            ((i * 7) % 3) * 0.008,
          ]}
          rotation={[0, ((i * 5) % 3) * 0.04 - 0.04, 0]}
        >
          <M s={[0.44, 0.05, 0.44]} mat={card} ink={1.5} />
          {i === n - 1 ? (
            <mesh
              position={[0, 0.026, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              scale={[0.43, 0.43, 1]}
            >
              <planeGeometry args={[1, 1]} />
              <primitive object={lid} attach="material" />
            </mesh>
          ) : null}
        </group>
      ))}
    </group>
  );
};

const Oven: React.FC<{ p: V3; flick: number }> = ({ p, flick }) => {
  const brick = toon("#ffffff", rep(brickTex(), 1, 1));
  const mouth = useMemo(
    () =>
      canvasTex(
        "ovenmouth",
        256,
        192,
        (c, w, h) => {
          c.fillStyle = "#1a0c08";
          c.fillRect(0, 0, w, h);
          const g = c.createRadialGradient(
            w / 2,
            h * 0.85,
            10,
            w / 2,
            h * 0.8,
            w * 0.6,
          );
          g.addColorStop(0, "#fff2a8");
          g.addColorStop(0.3, "#ffb03a");
          g.addColorStop(0.7, "#d9461e");
          g.addColorStop(1, "#3a1208");
          c.fillStyle = g;
          c.beginPath();
          c.moveTo(0, h);
          c.lineTo(0, h * 0.45);
          c.quadraticCurveTo(w / 2, -h * 0.25, w, h * 0.45);
          c.lineTo(w, h);
          c.fill();
          // flames
          c.fillStyle = "rgba(255,240,170,0.9)";
          for (let i = 0; i < 6; i++) {
            const x = w * (0.2 + i * 0.12);
            c.beginPath();
            c.moveTo(x - 12, h);
            c.quadraticCurveTo(x - 6, h * 0.65, x, h * (0.45 + (i % 2) * 0.12));
            c.quadraticCurveTo(x + 6, h * 0.65, x + 12, h);
            c.fill();
          }
        },
        false,
      ),
    [],
  );
  return (
    <group position={p}>
      <M g={boxUV(1.9, 1.0, 1.3)} p={[0, 0.5, 0]} mat={brick} />
      <M g="sphere" p={[0, 1.0, 0]} s={[1.9, 1.6, 1.3]} mat={brick} />
      <M p={[0, 1.02, 0.66]} s={[2.0, 0.08, 0.12]} c="#4a3b3a" ink={2} />
      <mesh position={[0, 1.32, 0.661]} scale={[0.9, 0.62, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive
          object={glow("#ffffff", 1.35 * flick, mouth)}
          attach="material"
        />
      </mesh>
      <M
        g="torus"
        p={[0, 1.38, 0.66]}
        s={[0.95, 0.75, 0.6]}
        c="#3a2a24"
        ink={1.5}
      />
      <M g="cyl8" p={[-0.45, 2.5, -0.2]} s={[0.3, 1.6, 0.3]} c="#3a3a44" />
      <GlowSprite
        p={[0, 1.3, 0.9]}
        size={1.8}
        color="#ff8a3a"
        opacity={0.5 * flick}
      />
      <Pool
        p={[0, 0.01, 1.3]}
        w={2.4}
        d={1.6}
        color="#ff8a3a"
        k={0.25 * flick}
      />
      {/* peel leaning on the oven */}
      <M
        p={[1.05, 0.9, 0.55]}
        r={[0, 0, 0.18]}
        s={[0.04, 1.8, 0.04]}
        c="#a8703f"
        ink={1.5}
      />
      <M
        p={[1.15, 1.85, 0.55]}
        r={[0, 0, 0.18]}
        s={[0.3, 0.32, 0.02]}
        c="#c9ccd6"
        ink={1.5}
      />
    </group>
  );
};

const ShelfStuff: React.FC = () => (
  <group>
    {[0.2, 0.8, 1.3, 2.4, 2.9].map((x, i) => (
      <M
        key={i}
        g="cyl8"
        p={[x, 1.84, -3.05]}
        s={[0.2, 0.24, 0.2]}
        c={["#c9432b", "#5c9a4f", "#e6b84a", "#c9432b", "#4f7aa8"][i]}
        ink={1.5}
      />
    ))}
    <BoxStack p={[1.85, 1.725, -3.0]} n={4} />
  </group>
);

const WallClockBig: React.FC<{ p: V3; minutes: number; frame: number }> = ({
  p,
  minutes,
  frame,
}) => {
  const R = 0.5;
  const sec = (frame / 30) * 6; // fast-ish visible sweep
  return (
    <group position={p}>
      <M
        g="cyl"
        r={[Math.PI / 2, 0, 0]}
        s={[R * 2 + 0.1, 0.08, R * 2 + 0.1]}
        c="#2a2025"
      />
      <mesh position={[0, 0, 0.042]} scale={[R * 2 * 0.98, R * 2 * 0.98, 1]}>
        <circleGeometry args={[0.5, 40]} />
        <primitive
          object={glow(
            "#ffffff",
            0.95,
            clockFaceTex("clockShop", "#2a2025", "#fffaf0"),
          )}
          attach="material"
        />
      </mesh>
      <Hand
        angle={-((7 + minutes / 60) / 12) * Math.PI * 2}
        len={R * 0.55}
        w={0.05}
        z={0.05}
      />
      <Hand
        angle={-(minutes / 60) * Math.PI * 2}
        len={R * 0.82}
        w={0.035}
        z={0.056}
      />
      <Hand
        angle={-((sec % 60) / 60) * Math.PI * 2}
        len={R * 0.85}
        w={0.012}
        z={0.062}
        c="#c8312b"
      />
      <M
        g="cyl8"
        p={[0, 0, 0.07]}
        r={[Math.PI / 2, 0, 0]}
        s={[0.06, 0.03, 0.06]}
        c="#c8312b"
        ink={false}
      />
    </group>
  );
};

const MenuBoard: React.FC<{ p: V3; idx: number }> = ({ p, idx }) => (
  <group position={p}>
    <M p={[0, 0, 0]} s={[1.45, 1.05, 0.05]} c="#6e4429" ink={2} />
    <mesh position={[0, 0, 0.027]} scale={[1.36, 0.98, 1]}>
      <planeGeometry args={[1, 1]} />
      <primitive
        object={glow("#ffffff", 0.95, menuTex(idx))}
        attach="material"
      />
    </mesh>
  </group>
);

const Neon: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <M p={[0, 0, -0.02]} s={[1.3, 0.48, 0.03]} c="#2a2025" ink={1.5} />
    <mesh position={[0, 0, 0.005]} scale={[1.25, 0.39, 1]}>
      <planeGeometry args={[1, 1]} />
      <primitive
        object={glow("#ffffff", 1.6, neonTex(), { transparent: true })}
        attach="material"
      />
    </mesh>
    <GlowSprite p={[0, 0, 0.1]} size={1.9} color="#ff4a6a" opacity={0.4} />
    <pointLight
      position={[0, 0, 0.4]}
      color="#ff4a6a"
      intensity={1.5}
      distance={2.5}
      decay={1.5}
    />
  </group>
);

const ShopWindow: React.FC = () => {
  const night = useMemo(
    () =>
      canvasTex(
        "shopnight",
        512,
        384,
        (c, w, h) => {
          const g = c.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, "#141a3a");
          g.addColorStop(1, "#3a4474");
          c.fillStyle = g;
          c.fillRect(0, 0, w, h);
          c.fillStyle = "#1c2244";
          c.fillRect(0, h * 0.55, w, h * 0.45);
          for (let i = 0; i < 4; i++) {
            c.fillStyle = "#262d55";
            c.fillRect(i * 140 - 20, h * 0.3, 110, h * 0.3);
            c.fillStyle = "#ffc66e";
            c.fillRect(i * 140 + 10, h * 0.38, 22, 26);
          }
          const lg = c.createRadialGradient(
            w * 0.7,
            h * 0.4,
            2,
            w * 0.7,
            h * 0.4,
            60,
          );
          lg.addColorStop(0, "rgba(255,210,140,0.9)");
          lg.addColorStop(1, "rgba(255,180,100,0)");
          c.fillStyle = lg;
          c.fillRect(0, 0, w, h);
        },
        false,
      ),
    [],
  );
  return (
    <group position={[3.99, 0, 0.6]}>
      <mesh
        position={[-0.01, 1.75, 0]}
        rotation={[0, -Math.PI / 2, 0]}
        scale={[1.9, 1.3, 1]}
      >
        <planeGeometry args={[1, 1]} />
        <primitive object={glow("#ffffff", 0.8, night)} attach="material" />
      </mesh>
      <M p={[-0.04, 2.45, 0]} s={[0.08, 0.1, 2.1]} c="#2f6a5a" ink={2} />
      <M p={[-0.04, 1.05, 0]} s={[0.12, 0.1, 2.1]} c="#2f6a5a" ink={2} />
      <M p={[-0.04, 1.75, 1.0]} s={[0.08, 1.4, 0.1]} c="#2f6a5a" ink={2} />
      <M p={[-0.04, 1.75, -1.0]} s={[0.08, 1.4, 0.1]} c="#2f6a5a" ink={2} />
      <M p={[-0.04, 1.75, 0]} s={[0.06, 1.3, 0.05]} c="#2f6a5a" ink={1.5} />
      {/* striped awning valance inside */}
      {Array.from({ length: 7 }).map((_, i) => (
        <M
          key={i}
          p={[-0.08, 2.62, -0.9 + i * 0.3]}
          s={[0.04, 0.22, 0.3]}
          c={i % 2 ? "#f1e6cf" : "#b5463c"}
          ink={false}
          cast={false}
        />
      ))}
    </group>
  );
};
