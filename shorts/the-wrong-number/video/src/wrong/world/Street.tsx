// The street: Harold's blue house (x=0), neighbour (x=-12), green house (x=+14), road along X.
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
  mulberry32,
  EnableShadows,
  Spot,
  NoCast,
} from "./toon";
import {
  House,
  Porch,
  PicketFence,
  BoardFence,
  Mailbox,
  Hydrant,
  TrashBin,
  Car,
  Scooter,
  StreetLamp,
  Tree,
  Pine,
  Bush,
  GlowSprite,
  Pool,
  Rain,
  Splashes,
  SkyDome,
  Stars,
  Plate,
  Chair,
  Table,
  WinLight,
} from "./props";
import {
  rep,
  grassTex,
  asphaltTex,
  slabTex,
  stoneTex,
  forSaleTex,
  houseNumberTex,
  streakTex,
  poolTex,
  plankTex,
  wallpaperTex,
  tableclothTex,
  rugTex,
  pictureTex,
  canvasTex,
} from "./paint";

export type StreetVariant = "nightRain" | "dayGray" | "nightClear" | "golden";

export type StreetProps = {
  variant: StreetVariant;
  frame: number;
  doorOpen?: number;
  greenDoorOpen?: number;
  porchLight?: boolean;
  forSale?: boolean;
  scooter?: { x: number; headlight: boolean } | null;
};

const ROAD_Y = -0.14;
const ROAD_Z0 = 7.55;
const ROAD_Z1 = 14.0;

type Look = {
  skyTop: string;
  skyHor: string;
  fog: string;
  fogNear: number;
  fogFar: number;
  hemiSky: string;
  hemiGround: string;
  hemiK: number;
  sun: string;
  sunK: number;
  sunPos: V3;
  night: boolean;
  grass: string;
  road: string;
  far: string;
};

const LOOKS: Record<StreetVariant, Look> = {
  nightRain: {
    skyTop: "#0f1534",
    skyHor: "#34406f",
    fog: "#2c3767",
    fogNear: 16,
    fogFar: 80,
    hemiSky: "#6274b8",
    hemiGround: "#2a2236",
    hemiK: 1.05,
    sun: "#9db0ff",
    sunK: 0.5,
    sunPos: [-14, 22, 18],
    night: true,
    grass: "#3f6e4c",
    road: "#3a4158",
    far: "#27305a",
  },
  dayGray: {
    skyTop: "#97a1ae",
    skyHor: "#d0d4da",
    fog: "#c4c9d0",
    fogNear: 22,
    fogFar: 120,
    hemiSky: "#e4e8ef",
    hemiGround: "#77746a",
    hemiK: 2.3,
    sun: "#f4f2ee",
    sunK: 0.95,
    sunPos: [12, 30, 22],
    night: false,
    grass: "#6f8f5c",
    road: "#767984",
    far: "#a7aeb8",
  },
  nightClear: {
    skyTop: "#0a1030",
    skyHor: "#36467e",
    fog: "#2a3769",
    fogNear: 22,
    fogFar: 110,
    hemiSky: "#5464ac",
    hemiGround: "#241f34",
    hemiK: 0.9,
    sun: "#a9b8ff",
    sunK: 0.32,
    sunPos: [18, 26, 16],
    night: true,
    grass: "#467a52",
    road: "#454c66",
    far: "#25305e",
  },
  golden: {
    skyTop: "#e9a08e",
    skyHor: "#ffdcae",
    fog: "#f2c49e",
    fogNear: 26,
    fogFar: 130,
    hemiSky: "#ffd6aa",
    hemiGround: "#7a5848",
    hemiK: 1.55,
    sun: "#ffad62",
    sunK: 2.3,
    sunPos: [-26, 8.5, 21],
    night: false,
    grass: "#86a24e",
    road: "#867a80",
    far: "#c9a094",
  },
};


const LAMPS: V3[] = [
  [-6.6, 0.03, 6.95],
  [6.8, 0.03, 6.95],
  [20.2, 0.03, 6.95],
  [-19.5, 0.03, 6.95],
];

export const Street: React.FC<StreetProps> = ({
  variant,
  frame,
  doorOpen = 0,
  greenDoorOpen = 0,
  porchLight = false,
  forSale = false,
  scooter = null,
}) => {
  const L = LOOKS[variant];
  const night = L.night;
  const haroldLit: WinLight =
    variant === "nightRain"
      ? "lit"
      : variant === "dayGray" || variant === "golden"
        ? "dark"
        : "night";
  const othersLit: WinLight = night ? "lit" : "dark";
  const greenPorch = variant === "nightClear" || variant === "nightRain";
  const golden = variant === "golden";
  const greenLit: WinLight = golden ? "lit" : othersLit;

  return (
    <group>
      <EnableShadows />
      <SkyDome top={L.skyTop} horizon={L.skyHor} />
      <fog attach="fog" args={[L.fog, L.fogNear, L.fogFar]} />
      <color attach="background" args={[L.skyHor]} />
      {variant === "nightClear" ? <Moon /> : null}
      {variant === "nightClear" ? <Stars /> : null}
      {variant === "nightRain" ? <CloudBank color="#222a52" /> : null}
      {variant === "dayGray" ? <CloudBank color="#b6bcc6" /> : null}
      {golden ? <CloudBank color="#f6b9a0" /> : null}
      {golden ? <LowSun /> : null}

      {/* lights */}
      <hemisphereLight args={[L.hemiSky, L.hemiGround, L.hemiK]} />
      <Sun pos={L.sunPos} color={L.sun} k={L.sunK} />
      {night
        ? LAMPS.map((p, i) => (
            <pointLight
              key={i}
              position={[p[0], 4.3, p[2]]}
              color="#ffb565"
              intensity={30}
              distance={13}
              decay={1.4}
            />
          ))
        : null}
      {porchLight ? (
        <pointLight
          position={[0.9, 2.5, 0.9]}
          color="#ffb35e"
          intensity={4}
          distance={4.5}
          decay={1.6}
        />
      ) : null}
      {greenPorch ? (
        <pointLight
          position={[14.9, 2.3, 0.9]}
          color="#ffb35e"
          intensity={4}
          distance={3.6}
          decay={1.6}
        />
      ) : null}

      <Ground look={L} variant={variant} frame={frame} />

      {/* ---------------- Harold's blue house ---------------- */}
      <group>
        <House
          spec={{
            w: 7,
            d: 8,
            wallH: 3.75,
            found: 0.6,
            color: "#7d9fdc",
            trim: "#f6eedd",
            roof: "#8f4a3c",
            door: { x: 0, color: "#93302b" },
            windows: [
              { x: -2.15, y: 2.05, w: 1.0, h: 1.4, variant: 0 },
              { x: 2.15, y: 2.05, w: 1.0, h: 1.4, variant: 1 },
            ],
            shutter: "#34497a",
            chimney: { x: 1.9, z: -5.5 },
            lit: haroldLit,
            doorHole: true,
            doorOpen,
            doorLight: haroldLit === "lit",
          }}
        />
        <Porch
          w={6.4}
          depth={2.2}
          h={0.6}
          stepW={1.8}
          roofH={3.2}
          deck="#c2bcb4"
          roof="#8f4a3c"
          trim="#f6eedd"
          post="#f6eedd"
        />
        {/* porch lantern */}
        <group position={[0.85, 2.55, 0.05]}>
          <M p={[0, 0, 0.06]} s={[0.12, 0.22, 0.05]} c="#2c2f3b" ink={2} />
          <M
            p={[0, -0.02, 0.17]}
            s={[0.18, 0.26, 0.18]}
            mat={porchLight ? glow("#ffd18a", 1.8) : toon("#aab1bf")}
            ink={2}
          />
          <M
            g="cone8"
            p={[0, 0.17, 0.17]}
            s={[0.28, 0.14, 0.28]}
            c="#2c2f3b"
            ink={2}
          />
          {porchLight ? (
            <GlowSprite
              p={[0, -0.02, 0.2]}
              size={1.3}
              color="#ffc070"
              opacity={0.8}
            />
          ) : null}
        </group>
        {/* house number */}
        <mesh position={[-0.9, 2.45, 0.02]} scale={[0.36, 0.18, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive
            object={toon("#ffffff", houseNumberTex("42"))}
            attach="material"
          />
        </mesh>
        {/* welcome mat */}
        <M
          p={[0, 0.605, 0.55]}
          s={[1.0, 0.012, 0.6]}
          c="#8a3d2e"
          ink={1.5}
          cast={false}
        />
        {/* porch furniture: rocking chair + plant pots */}
        <RockingChair p={[-2.2, 0.6, 1.0]} />
        <M g="cyl8" p={[2.6, 0.82, 1.7]} s={[0.4, 0.44, 0.4]} c="#b5643f" />
        <Bush
          p={[2.6, 0.95, 1.7]}
          s={0.45}
          c="#4f8a46"
          flowers="#e86a5c"
          seed={4}
        />
        <M g="cyl8" p={[-0.95, 0.8, 1.95]} s={[0.32, 0.4, 0.32]} c="#b5643f" />
        <Bush
          p={[-0.95, 0.9, 1.95]}
          s={0.36}
          c="#4f8a46"
          flowers="#f2c04f"
          seed={9}
        />
        {/* interior seen through the door */}
        {doorOpen > 0.001 ? <HaroldInterior /> : null}
        {doorOpen > 0.001 && haroldLit === "lit" ? (
          <Pool
            p={[0.1, 0.612, 1.0]}
            w={1.6 + doorOpen * 0.6}
            d={2.4}
            color="#ffb55e"
            k={0.55 * doorOpen}
          />
        ) : null}
        {/* foundation plantings */}
        <Bush p={[-4.2, 0, 0.9]} s={1.0} c="#4b8644" seed={1} />
        <Bush
          p={[4.2, 0, 0.9]}
          s={1.0}
          c="#4b8644"
          flowers="#f3a3b5"
          seed={2}
        />
        <Bush
          p={[-3.0, 0, 2.7]}
          s={0.7}
          c="#5a9550"
          flowers="#f6d55c"
          seed={5}
        />
        <Bush p={[3.0, 0, 2.7]} s={0.7} c="#5a9550" seed={6} />
        {/* flagstone path */}
        <Flagstones z0={3.15} z1={5.9} />
        <PicketFence x0={-5.6} x1={5.6} z={5.8} gap={[-0.8, 0.8]} />
        <M p={[-0.85, 0.6, 5.8]} s={[0.14, 1.2, 0.14]} c="#f2ece0" ink={2} />
        <M p={[0.85, 0.6, 5.8]} s={[0.14, 1.2, 0.14]} c="#f2ece0" ink={2} />
        <M g="sphere" p={[-0.85, 1.25, 5.8]} s={0.16} c="#f2ece0" ink={2} />
        <M g="sphere" p={[0.85, 1.25, 5.8]} s={0.16} c="#f2ece0" ink={2} />
        <Mailbox p={[1.35, 0, 6.15]} />
        <TrashBin p={[-1.7, 0.03, 6.35]} />
        <Tree
          p={[-4.6, 0, 3.8]}
          s={1.05}
          colors={["#d98a3a", "#e6a648", "#c46a32"]}
          seed={3}
        />
        {forSale ? <ForSaleSign p={[-2.5, 0, 4.4]} /> : null}
        {/* window light spill on the porch / yard */}
        {haroldLit === "lit" ? (
          <>
            <Pool
              p={[-2.15, 0.612, 0.9]}
              w={1.6}
              d={1.6}
              color="#ffad55"
              k={0.35}
            />
            <Pool
              p={[2.15, 0.612, 0.9]}
              w={1.6}
              d={1.6}
              color="#ffad55"
              k={0.35}
            />
          </>
        ) : null}
        {porchLight ? (
          <Pool
            p={[0.6, 0.613, 1.0]}
            w={3.2}
            d={2.6}
            color="#ffb862"
            k={0.45}
          />
        ) : null}
      </group>

      {/* ---------------- neighbour house (x=-12) ---------------- */}
      <group position={[-12, 0, -0.5]}>
        <House
          spec={{
            w: 7.5,
            d: 8,
            wallH: 3.6,
            found: 0.45,
            pitch: 0.65,
            color: "#ecd08c",
            trim: "#fbf5e6",
            roof: "#56706a",
            door: { x: 1.7, color: "#2f7f86" },
            windows: [
              { x: -2.0, y: 1.85, w: 1.5, h: 1.3, variant: 2, box: "#e2574c" },
              { x: -0.2, y: 1.85, w: 0.8, h: 1.3, variant: 1 },
            ],
            shutter: "#5b7f7a",
            chimney: { x: -2.2, z: -4 },
            lit: othersLit,
          }}
        />
        <Stoop p={[1.7, 0, 0]} h={0.45} w={1.6} />
        <Awning p={[1.7, 2.95, 0]} w={1.7} c="#2f7f86" />
        <Bush
          p={[-1.6, 0, 1.0]}
          s={1.1}
          c="#4b8644"
          flowers="#f08aa0"
          seed={7}
        />
        <Bush p={[3.3, 0, 0.9]} s={0.8} c="#4b8644" seed={8} />
        <PicketFence x0={-5.4} x1={5.0} z={6.3} gap={[0.9, 2.5]} c="#e8e0cf" />
        <Mailbox p={[3.0, 0, 6.65]} c="#7a4a3a" />
      </group>

      {/* ---------------- green house (x=+14) ---------------- */}
      <group position={[14, 0, 0]}>
        <House
          spec={{
            w: 7,
            d: 8,
            wallH: 3.6,
            found: 0.45,
            pitch: 0.75,
            color: "#86b27c",
            trim: "#f8f1df",
            roof: "#7d4636",
            door: { x: 0, color: "#c9463b" },
            windows: [
              { x: -2.1, y: 1.9, w: 1.0, h: 1.35, variant: 0, box: "#f2c04f" },
              { x: 2.1, y: 1.9, w: 1.0, h: 1.35, variant: 2, box: "#e86a8a" },
            ],
            shutter: "#4c6e4a",
            chimney: { x: -1.8, z: -5 },
            lit: greenLit,
            doorHole: true,
            doorOpen: greenDoorOpen,
            doorLight: night,
          }}
        />
        <Porch
          w={5.6}
          depth={2.0}
          h={0.45}
          stepW={1.6}
          roofH={3.0}
          deck="#c4b8a8"
          roof="#7d4636"
          trim="#f8f1df"
          post="#f8f1df"
        />
        <group position={[0.85, 2.35, 0.05]}>
          <M p={[0, 0, 0.06]} s={[0.12, 0.22, 0.05]} c="#2c2f3b" ink={2} />
          <M
            p={[0, -0.02, 0.17]}
            s={[0.18, 0.26, 0.18]}
            mat={greenPorch ? glow("#ffd18a", 1.8) : toon("#aab1bf")}
            ink={2}
          />
          <M
            g="cone8"
            p={[0, 0.17, 0.17]}
            s={[0.28, 0.14, 0.28]}
            c="#2c2f3b"
            ink={2}
          />
          {greenPorch ? (
            <GlowSprite
              p={[0, -0.02, 0.2]}
              size={1.3}
              color="#ffc070"
              opacity={0.85}
            />
          ) : null}
        </group>
        {greenPorch ? (
          <Pool p={[0.5, 0.462, 1.0]} w={3.2} d={2.6} color="#ffb862" k={0.5} />
        ) : null}
        {greenDoorOpen > 0.001 ? <GreenInterior /> : null}
        {greenDoorOpen > 0.001 && (night || golden) ? (
          <Pool
            p={[0.1, 0.463, 1.0]}
            w={1.6 + greenDoorOpen * 0.6}
            d={2.4}
            color="#ffb55e"
            k={(golden ? 0.35 : 0.6) * greenDoorOpen}
          />
        ) : null}
        <M
          p={[0, 0.457, 0.62]}
          s={[1.0, 0.014, 0.6]}
          c="#b88a52"
          ink={1.5}
          cast={false}
        />
        <mesh
          position={[0, 0.4645, 0.62]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[0.96, 0.56, 1]}
        >
          <planeGeometry args={[1, 1]} />
          <primitive object={toon("#ffffff", welcomeMatTex())} attach="material" />
        </mesh>
        <GreenPorchDressing />
        <M g="cyl8" p={[-2.0, 0.65, 1.5]} s={[0.4, 0.4, 0.4]} c="#b5643f" />
        <Bush
          p={[-2.0, 0.78, 1.5]}
          s={0.45}
          c="#4f8a46"
          flowers="#f6d55c"
          seed={11}
        />
        <Bush
          p={[-3.9, 0, 0.9]}
          s={1.0}
          c="#4b8644"
          flowers="#f3a3b5"
          seed={12}
        />
        <Bush p={[3.9, 0, 0.9]} s={1.0} c="#4b8644" seed={13} />
        <Flagstones z0={2.8} z1={5.9} />
        <PicketFence x0={-5.4} x1={5.4} z={5.8} gap={[-0.8, 0.8]} c="#f6f0e2" />
        <Mailbox p={[-1.3, 0, 6.15]} c="#a8423a" />
        <Tree
          p={[4.6, 0, 3.6]}
          s={0.95}
          colors={["#5f9a4b", "#77ad55", "#4d8743"]}
          seed={14}
        />
      </group>

      {/* ---------------- far houses along the row ---------------- */}
      <NoCast>
        <group position={[-24.5, 0, -1]}>
          <House
            spec={{
              w: 7,
              d: 8,
              wallH: 3.6,
              found: 0.45,
              color: "#d9907a",
              roof: "#4c4a5e",
              door: { x: -1.6, color: "#3c4f7a" },
              windows: [{ x: 1.4, y: 1.85, w: 1.6, h: 1.3, variant: 0 }],
              chimney: { x: 2, z: -4 },
              lit: othersLit,
            }}
          />
          <Stoop p={[-1.6, 0, 0]} h={0.45} w={1.4} />
        </group>
        <group position={[27, 0, -1]}>
          <House
            spec={{
              w: 7.5,
              d: 8,
              wallH: 3.6,
              found: 0.45,
              pitch: 0.6,
              color: "#6fa6a8",
              roof: "#8a4a3c",
              door: { x: 1.8, color: "#e2b44a" },
              windows: [
                { x: -1.9, y: 1.85, w: 1.0, h: 1.3, variant: 1 },
                { x: -0.2, y: 1.85, w: 1.0, h: 1.3, variant: 2 },
              ],
              shutter: "#3d5f66",
              lit: othersLit,
            }}
          />
          <Stoop p={[1.8, 0, 0]} h={0.45} w={1.4} />
        </group>
      </NoCast>

      {/* side yard fences */}
      <BoardFence x={-6.3} z0={-7} z1={0.3} />
      <BoardFence x={6.7} z0={-7} z1={0.3} />
      <BoardFence x={19.2} z0={-7} z1={0.3} />
      <BoardFence x={-18.3} z0={-7} z1={0.3} />

      {/* trees between houses */}
      <Tree
        p={[-7.4, 0, 3.4]}
        s={1.15}
        colors={["#4f8b4a", "#6aa353", "#3f7a40"]}
        seed={21}
      />
      <Tree
        p={[8.3, 0, 3.0]}
        s={1.2}
        colors={["#c9773a", "#d99b45", "#a85e33"]}
        seed={22}
      />
      <Tree
        p={[20.5, 0, 3.6]}
        s={1.1}
        colors={["#5f9a4b", "#86b55a", "#4d8743"]}
        seed={23}
      />
      <Tree
        p={[-19.5, 0, 3.4]}
        s={1.05}
        colors={["#d98a3a", "#e6a648", "#c46a32"]}
        seed={24}
      />
      <Pine p={[-6.9, 0, -6]} s={1.6} />
      <Pine p={[7.6, 0, -7]} s={1.8} />
      <Pine p={[-17.5, 0, -6]} s={1.5} />
      <Pine p={[19.8, 0, -6.5]} s={1.7} />
      <Pine p={[3.5, 0, -11]} s={2.0} c="#36604a" />
      <Pine p={[-3.8, 0, -12]} s={2.2} c="#36604a" />

      {/* street furniture */}
      {LAMPS.map((p, i) => (
        <StreetLamp key={i} p={p} on={night} />
      ))}
      <Hydrant p={[4.6, 0.03, 7.0]} />
      <Car p={[-7.2, ROAD_Y, 8.6]} c="#d9a441" />
      <Car p={[23, ROAD_Y, 12.9]} c="#c8504a" rotY={Math.PI} />

      {/* scooter */}
      {scooter ? (
        <group>
          <Scooter
            p={[scooter.x, ROAD_Y, 8.75]}
            headlight={scooter.headlight}
          />
          {scooter.headlight ? (
            <>
              <Pool
                p={[scooter.x + 2.6, ROAD_Y + 0.012, 8.75]}
                w={4.2}
                d={2.0}
                color="#fff0c4"
                k={0.55}
              />
              {night ? (
                <Pool
                  p={[scooter.x + 0.8, ROAD_Y + 0.013, 10.6]}
                  w={0.8}
                  d={3.4}
                  color="#fff0c4"
                  k={0.6}
                  tex={streakTex()}
                />
              ) : null}
              <Spot
                p={[scooter.x + 0.9, 1.2, 8.75]}
                target={[scooter.x + 6, ROAD_Y, 8.75]}
                color="#fff2cf"
                intensity={25}
                distance={14}
                angle={0.45}
                penumbra={0.6}
                decay={1.3}
              />
            </>
          ) : null}
        </group>
      ) : null}

      <PowerLines />
      <Leaves />

      {/* ---------------- across the street (facing -Z) ---------------- */}
      <NoCast>
        <AcrossStreet lit={othersLit} />
        <Backdrop color={L.far} night={night} />
      </NoCast>

      {/* weather */}
      {variant === "nightRain" ? (
        <>
          <Rain
            frame={frame}
            center={[3, 5, 8]}
            size={[44, 11, 24]}
            count={4200}
            seed={11}
          />
          <Rain
            frame={frame}
            center={[1, 2.6, 3.5]}
            size={[12, 5.2, 9]}
            count={1300}
            seed={12}
            opacity={0.4}
            len={0.4}
            thick={0.005}
          />
          <Splashes
            frame={frame}
            x0={-14}
            x1={18}
            z0={ROAD_Z0 + 0.2}
            z1={ROAD_Z1 - 0.2}
            y={ROAD_Y + 0.015}
            count={110}
          />
          <Splashes
            frame={frame + 5}
            x0={-6}
            x1={6}
            z0={6.1}
            z1={7.3}
            y={0.045}
            count={40}
          />
          <Splashes
            frame={frame + 9}
            x0={-3.0}
            x1={3.0}
            z0={2.25}
            z1={3.1}
            y={0.47}
            count={6}
          />
        </>
      ) : null}
    </group>
  );
};

// ------------------------------------------------------------------ lights
const Sun: React.FC<{ pos: V3; color: string; k: number }> = ({
  pos,
  color,
  k,
}) => {
  const light = useMemo(() => {
    const l = new THREE.DirectionalLight(color, k);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    const c = l.shadow.camera;
    c.left = -26;
    c.right = 26;
    c.top = 22;
    c.bottom = -22;
    c.near = 1;
    c.far = 90;
    l.shadow.bias = -0.0006;
    l.shadow.normalBias = 0.03;
    return l;
  }, [color, k]);
  const target = light.target;
  return (
    <>
      <primitive object={light} position={[pos[0] + 2, pos[1], pos[2] + 2]} />
      <primitive object={target} position={[2, 0, 2]} />
    </>
  );
};

const Moon: React.FC = () => (
  <group position={[-38, 62, -120]}>
    <mesh>
      <circleGeometry args={[6, 40]} />
      <meshBasicMaterial
        color={new THREE.Color("#fff3d0").multiplyScalar(1.4)}
        toneMapped={false}
        fog={false}
      />
    </mesh>
    <mesh position={[1.6, 1.2, 0.1]}>
      <circleGeometry args={[1.3, 20]} />
      <meshBasicMaterial color="#e8dcb8" toneMapped={false} fog={false} />
    </mesh>
    <mesh position={[-2.2, -1.5, 0.1]}>
      <circleGeometry args={[0.9, 20]} />
      <meshBasicMaterial color="#eadfbc" toneMapped={false} fog={false} />
    </mesh>
    <GlowSprite p={[0, 0, -1]} size={40} color="#8aa0ff" opacity={0.45} />
  </group>
);

/** Soft layered cloud puffs high in the sky (behind the houses). */
const CloudBank: React.FC<{ color: string }> = ({ color }) => {
  const items = useMemo(() => {
    const r = mulberry32(77);
    const out: InstItem[] = [];
    for (let i = 0; i < 26; i++) {
      const x = -90 + r() * 180;
      const y = 34 + r() * 26;
      const z = -110 - r() * 30;
      for (let k = 0; k < 4; k++)
        out.push({
          p: [x + (k - 1.5) * 7 + r() * 3, y + r() * 4, z],
          s: [14 + r() * 8, 7 + r() * 4, 4],
        });
    }
    return out;
  }, []);
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ color, fog: false }),
    [color],
  );
  return <Inst g="sphere" items={items} mat={mat} ink={false} cast={false} />;
};

// ------------------------------------------------------------------ ground, road
const Ground: React.FC<{
  look: Look;
  variant: StreetVariant;
  frame: number;
}> = ({ look, variant }) => {
  const night = look.night;
  const grassMat = toon(look.grass, rep(grassTex(), 0.5, 0.5));
  const roadMat = toon(look.road, rep(asphaltTex(), 0.25, 0.25));
  const walkMat = toon(
    variant === "dayGray" ? "#c9c9cf" : variant === "golden" ? "#e2cdb8" : "#9ea3b8",
    rep(slabTex(), 1 / 1.5, 1 / 1.5),
  );
  const curbMat = toon(
    variant === "dayGray" ? "#bfbfc6" : variant === "golden" ? "#d8c0aa" : "#9399ae",
  );
  const dashes = useMemo(() => {
    const out: InstItem[] = [];
    for (let x = -60; x < 60; x += 3.2)
      out.push({
        p: [x, ROAD_Y + 0.006, (ROAD_Z0 + ROAD_Z1) / 2],
        s: [1.6, 0.01, 0.16],
      });
    return out;
  }, []);
  const wet = variant === "nightRain";
  return (
    <group>
      {/* yards behind / around houses */}
      <mesh
        geometry={planeUV(140, 50)}
        material={grassMat}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, -19]}
        receiveShadow
      />
      <mesh
        geometry={planeUV(140, 10)}
        material={grassMat}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 1]}
        receiveShadow
      />
      {/* sidewalk near */}
      <mesh
        geometry={planeUV(140, 1.45)}
        material={walkMat}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.03, 6.75]}
        receiveShadow
      />
      <M
        g={boxUV(140, 0.2, 0.18)}
        p={[0, -0.07, ROAD_Z0 - 0.09]}
        mat={curbMat}
        ink={false}
      />
      {/* road */}
      <mesh
        geometry={planeUV(140, ROAD_Z1 - ROAD_Z0)}
        material={roadMat}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, ROAD_Y, (ROAD_Z0 + ROAD_Z1) / 2]}
        receiveShadow
      />
      <Inst
        items={dashes}
        mat={glow(
          variant === "dayGray" || variant === "golden" ? "#d8c27a" : "#c7a95a",
          night ? 0.75 : 1,
        )}
        ink={false}
        cast={false}
      />
      {/* far curb, sidewalk, yards */}
      <M
        g={boxUV(140, 0.2, 0.18)}
        p={[0, -0.07, ROAD_Z1 + 0.09]}
        mat={curbMat}
        ink={false}
      />
      <mesh
        geometry={planeUV(140, 1.5)}
        material={walkMat}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.03, ROAD_Z1 + 0.93]}
        receiveShadow
      />
      <mesh
        geometry={planeUV(140, 40)}
        material={grassMat}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, ROAD_Z1 + 21.6]}
        receiveShadow
      />
      {/* wet road: dark glossy sheen + reflections of lamps / windows */}
      {wet ? (
        <>
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, ROAD_Y + 0.004, (ROAD_Z0 + ROAD_Z1) / 2]}
            scale={[140, ROAD_Z1 - ROAD_Z0, 1]}
            renderOrder={1}
          >
            <planeGeometry args={[1, 1]} />
            <primitive
              object={glow("#3b4a8a", 0.12, null, { additive: true })}
              attach="material"
            />
          </mesh>
          {LAMPS.map((p, i) => (
            <group key={i}>
              <Pool
                p={[p[0], ROAD_Y + 0.01, 10.6]}
                w={1.5}
                d={6.4}
                color="#ffb05a"
                k={1.2}
                tex={streakTex()}
              />
              <Pool
                p={[p[0], 0.045, 6.9]}
                w={5.5}
                d={3.0}
                color="#ffb05a"
                k={0.35}
              />
              <Pool
                p={[p[0], ROAD_Y + 0.008, 8.9]}
                w={6}
                d={3.6}
                color="#ffa04a"
                k={0.3}
              />
            </group>
          ))}
          {/* window reflections (Harold, neighbour, green) */}
          {[-2.15, 2.15, 11.9, 16.1, -14, -12.2, -25.1].map((x, i) => (
            <Pool
              key={`w${i}`}
              p={[x, ROAD_Y + 0.009, 10.8]}
              w={0.7}
              d={4.4}
              color="#ffb766"
              k={0.38}
              tex={streakTex()}
            />
          ))}
          <Puddles />
        </>
      ) : null}
      {night && !wet
        ? LAMPS.map((p, i) => (
            <Pool
              key={i}
              p={[p[0], 0.045, 7.4]}
              w={7}
              d={4.5}
              color="#ffb05a"
              k={0.3}
            />
          ))
        : null}
    </group>
  );
};

const Puddles: React.FC = () => {
  const items = useMemo(() => {
    const r = mulberry32(55);
    const out: { p: V3; w: number; d: number; warm: boolean }[] = [];
    for (let i = 0; i < 14; i++)
      out.push({
        p: [-16 + r() * 34, ROAD_Y + 0.007, ROAD_Z0 + 0.4 + r() * 5.6],
        w: 1.4 + r() * 2.4,
        d: 0.6 + r() * 1.0,
        warm: r() > 0.6,
      });
    out.push({ p: [0.3, 0.04, 6.5], w: 1.3, d: 0.6, warm: true });
    out.push({ p: [0.1, 0.012, 4.2], w: 0.9, d: 0.5, warm: false });
    return out;
  }, []);
  const tex = poolTex();
  return (
    <>
      {items.map((it, i) => (
        <mesh
          key={i}
          position={it.p}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[it.w, it.d, 1]}
          renderOrder={1}
        >
          <planeGeometry args={[1, 1]} />
          <primitive
            object={glow(it.warm ? "#c08a5a" : "#5b6fb8", 0.32, tex, {
              additive: true,
            })}
            attach="material"
          />
        </mesh>
      ))}
    </>
  );
};

/** Wooden utility poles with sagging wires across the sky (depth + storybook flavour). */
const PowerLines: React.FC = () => {
  const poles: V3[] = [
    [-10.2, 0.03, 7.15],
    [9.6, 0.03, 7.15],
    [29, 0.03, 7.15],
    [-30, 0.03, 7.15],
  ];
  const wires = useMemo(() => {
    const segs: { p: V3; r: V3; len: number }[] = [];
    for (let k = 0; k < poles.length; k++) {
      const a = poles[k];
      const b = poles.find((q) => q[0] > a[0] && Math.abs(q[0] - a[0]) < 22);
      if (!b) continue;
      for (const [dy, dz] of [
        [7.0, -0.55],
        [7.0, 0.55],
        [6.45, 0],
      ]) {
        const n = 12;
        const sag = 0.75;
        let prev: V3 | null = null;
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          const x = a[0] + (b[0] - a[0]) * t;
          const y = dy - sag * 4 * t * (1 - t);
          const cur: V3 = [x, y, a[2] + dz];
          if (prev) {
            const dx = cur[0] - prev[0];
            const dyy = cur[1] - prev[1];
            const len = Math.hypot(dx, dyy);
            segs.push({
              p: [(cur[0] + prev[0]) / 2, (cur[1] + prev[1]) / 2, cur[2]],
              r: [0, 0, Math.atan2(dyy, dx) - Math.PI / 2],
              len,
            });
          }
          prev = cur;
        }
      }
    }
    return segs.map((sg) => ({
      p: sg.p,
      r: sg.r,
      s: [0.025, sg.len + 0.02, 0.025] as V3,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <group>
      {poles.map((p, i) => (
        <group key={i} position={p}>
          <M g="cyl8" p={[0, 3.7, 0]} s={[0.24, 7.4, 0.24]} c="#6b4a34" />
          <M p={[0, 7.0, 0]} s={[0.12, 0.12, 1.5]} c="#5a3c2a" ink={2} />
          <M p={[0, 6.45, 0]} s={[0.1, 0.1, 0.5]} c="#5a3c2a" ink={2} />
          <M
            g="cyl8"
            p={[0, 6.0, -0.22]}
            s={[0.36, 0.5, 0.36]}
            c="#7c8494"
            ink={2}
          />
        </group>
      ))}
      <Inst g="cyl8" items={wires} c="#1a1820" ink={false} cast={false} />
    </group>
  );
};

/** Scattered fallen leaves on yards and sidewalk. */
const Leaves: React.FC = () => {
  const groups = useMemo(() => {
    const r = mulberry32(303);
    const cols = ["#b8763a", "#a85a32", "#c49a48", "#8f4a2c"];
    const out: InstItem[][] = [[], [], [], []];
    for (let i = 0; i < 420; i++) {
      const x = -22 + r() * 46;
      const z = r() < 0.85 ? 1.5 + r() * 5.8 : ROAD_Z0 + r() * 0.6;
      const y = z > ROAD_Z0 ? ROAD_Y + 0.008 : z > 6 ? 0.04 : 0.012;
      out[i % 4].push({
        p: [x, y, z],
        r: [-Math.PI / 2, 0, r() * 6.28],
        s: [0.09 + r() * 0.04, 0.06 + r() * 0.03, 1],
      });
    }
    return out.map((items, k) => ({ items, c: cols[k] }));
  }, []);
  return (
    <>
      {groups.map((g, i) => (
        <Inst
          key={i}
          g="disc"
          items={g.items}
          c={g.c}
          ink={false}
          cast={false}
        />
      ))}
    </>
  );
};

// ------------------------------------------------------------------ small pieces
const Flagstones: React.FC<{ z0: number; z1: number }> = ({ z0, z1 }) => {
  const items = useMemo(() => {
    const r = mulberry32(Math.round(z0 * 100));
    const out: InstItem[] = [];
    for (let z = z0 + 0.3; z < z1; z += 0.62) {
      out.push({
        p: [-0.25 + (r() - 0.5) * 0.08, 0.02, z],
        s: [0.55, 0.05, 0.5],
        r: [0, (r() - 0.5) * 0.3, 0],
      });
      out.push({
        p: [0.32 + (r() - 0.5) * 0.08, 0.02, z + 0.12],
        s: [0.48, 0.05, 0.46],
        r: [0, (r() - 0.5) * 0.3, 0],
      });
    }
    return out;
  }, [z0, z1]);
  return (
    <Inst
      items={items}
      mat={toon("#d7cfc4", rep(stoneTex(), 0.5, 0.5))}
      ink={1.5}
      cast={false}
    />
  );
};

const ForSaleSign: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p} rotation={[0, 0.25, 0]}>
    <M p={[-0.55, 0.85, 0]} s={[0.09, 1.7, 0.09]} c="#f2ece0" />
    <M p={[0, 1.66, 0]} s={[1.3, 0.08, 0.08]} c="#f2ece0" ink={2} />
    <M p={[-0.35, 1.58, 0]} s={[0.02, 0.12, 0.02]} c="#3a3a44" ink={false} />
    <M p={[0.35, 1.58, 0]} s={[0.02, 0.12, 0.02]} c="#3a3a44" ink={false} />
    <M p={[0, 1.18, 0]} s={[1.0, 0.64, 0.04]} c="#f6f1e6" ink={2} />
    <mesh position={[0, 1.18, 0.022]} scale={[0.98, 0.62, 1]}>
      <planeGeometry args={[1, 1]} />
      <primitive
        object={glow("#ffffff", 0.92, forSaleTex())}
        attach="material"
      />
    </mesh>
  </group>
);

const Stoop: React.FC<{ p: V3; h: number; w: number }> = ({ p, h, w }) => {
  const n = Math.round(h / 0.15);
  return (
    <group position={p}>
      <M p={[0, h / 2, 0.45]} s={[w, h, 0.9]} c="#c9c2c8" />
      {Array.from({ length: n - 1 }).map((_, i) => {
        const top = h - 0.15 * (i + 1);
        return (
          <M
            key={i}
            p={[0, top / 2, 0.9 + 0.15 + i * 0.3]}
            s={[w, top, 0.3]}
            c="#c9c2c8"
            ink={2}
          />
        );
      })}
    </group>
  );
};

const Awning: React.FC<{ p: V3; w: number; c: string }> = ({ p, w, c }) => (
  <group position={p}>
    <M p={[0, 0, 0.45]} r={[0.45, 0, 0]} s={[w, 0.08, 1.0]} c={c} />
    <M
      p={[-w / 2 + 0.05, -0.3, 0.6]}
      r={[0.9, 0, 0]}
      s={[0.05, 0.05, 0.8]}
      c="#2c2f3b"
      ink={false}
    />
    <M
      p={[w / 2 - 0.05, -0.3, 0.6]}
      r={[0.9, 0, 0]}
      s={[0.05, 0.05, 0.8]}
      c="#2c2f3b"
      ink={false}
    />
  </group>
);

const RockingChair: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p} rotation={[0, 0.5, 0]}>
    <M p={[0, 0.45, 0]} s={[0.55, 0.06, 0.5]} c="#7a4a2e" />
    <M
      p={[0, 0.85, -0.25]}
      r={[-0.15, 0, 0]}
      s={[0.55, 0.75, 0.06]}
      c="#7a4a2e"
    />
    <M p={[0, 0.5, 0]} s={[0.48, 0.06, 0.44]} c="#4f7aa8" ink={2} />
    {[-0.26, 0.26].map((x) => (
      <group key={x}>
        <M p={[x, 0.07, 0]} s={[0.05, 0.06, 0.9]} c="#6b4129" ink={2} />
        <M p={[x, 0.25, 0.18]} s={[0.05, 0.4, 0.05]} c="#6b4129" ink={2} />
        <M p={[x, 0.25, -0.18]} s={[0.05, 0.4, 0.05]} c="#6b4129" ink={2} />
        <M p={[x, 0.68, 0.02]} s={[0.06, 0.05, 0.5]} c="#6b4129" ink={2} />
      </group>
    ))}
  </group>
);

/** The cosy room behind Harold's front door: table with TWO plates, chairs, pendant lamp. */
const HaroldInterior: React.FC = () => {
  const floor = 0.6;
  const wp = toon("#ffffff", rep(wallpaperTex(), 2, 2));
  const fl = toon("#ffffff", rep(plankTex("#a8703f", "plankInt"), 1, 1));
  return (
    <group>
      <pointLight
        position={[0.3, 2.9, -3.0]}
        color="#ffbb70"
        intensity={14}
        distance={6.5}
        decay={1.3}
      />
      <pointLight
        position={[0, 2.6, -0.9]}
        color="#ffc27a"
        intensity={5}
        distance={3.0}
        decay={1.2}
      />
      {/* floor + walls (inside, facing in) */}
      <mesh
        geometry={planeUV(6.5, 7.6)}
        material={fl}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, floor + 0.002, -4]}
        receiveShadow
      />
      <mesh
        geometry={planeUV(6.5, 3.2)}
        material={wp}
        position={[0, floor + 1.55, -5.3]}
        receiveShadow
      />
      <mesh
        geometry={planeUV(7.6, 3.2)}
        material={wp}
        position={[-3.28, floor + 1.55, -4]}
        rotation={[0, Math.PI / 2, 0]}
      />
      <mesh
        geometry={planeUV(7.6, 3.2)}
        material={wp}
        position={[3.28, floor + 1.55, -4]}
        rotation={[0, -Math.PI / 2, 0]}
      />
      <mesh
        geometry={planeUV(6.5, 3.2)}
        material={wp}
        position={[0, floor + 1.55, -0.21]}
        rotation={[0, Math.PI, 0]}
      />
      {/* wainscot */}
      <M
        p={[0, floor + 0.45, -5.27]}
        s={[6.5, 0.9, 0.04]}
        c="#8a5a3c"
        ink={false}
      />
      <M
        p={[0, floor + 0.92, -5.25]}
        s={[6.5, 0.06, 0.07]}
        c="#6e4429"
        ink={false}
      />
      {/* rug */}
      <mesh
        position={[0.3, floor + 0.006, -3.3]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[2.6, 1.8, 1]}
      >
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", rugTex())} attach="material" />
      </mesh>
      {/* table + chairs + plates */}
      <group position={[0.3, floor, -3.3]}>
        <Table
          p={[0, 0, 0]}
          w={1.1}
          d={0.8}
          cloth={toon("#ffffff", rep(tableclothTex(), 2.2, 2.2))}
        />
        <Plate p={[-0.33, 0.77, 0.05]} />
        <Plate p={[0.33, 0.77, 0.05]} />
        <M
          p={[-0.33, 0.775, 0.26]}
          s={[0.02, 0.006, 0.16]}
          c="#c9ccd6"
          ink={false}
        />
        <M
          p={[0.33, 0.775, 0.26]}
          s={[0.02, 0.006, 0.16]}
          c="#c9ccd6"
          ink={false}
        />
        <M
          g="cyl8"
          p={[0, 0.85, -0.25]}
          s={[0.07, 0.16, 0.07]}
          c="#e9e2d0"
          ink={1.5}
        />
        <M
          g="sphere"
          p={[0, 0.97, -0.25]}
          s={[0.04, 0.07, 0.04]}
          mat={glow("#ffd27a", 2)}
          ink={false}
        />
        <Chair p={[-0.78, 0, 0]} rotY={0} />
        <Chair p={[0.78, 0, 0]} rotY={Math.PI} />
      </group>
      {/* pendant lamp */}
      <M
        p={[0.3, floor + 2.7, -3.3]}
        s={[0.02, 0.6, 0.02]}
        c="#2c2f3b"
        ink={false}
      />
      <M
        g="cone"
        p={[0.3, floor + 2.32, -3.3]}
        s={[0.55, 0.3, 0.55]}
        c="#2f6a5a"
        ink={2}
      />
      <M
        g="sphere"
        p={[0.3, floor + 2.16, -3.3]}
        s={0.14}
        mat={glow("#ffe2a8", 2.2)}
        ink={false}
      />
      <GlowSprite
        p={[0.3, floor + 2.12, -3.3]}
        size={1.2}
        color="#ffbf70"
        opacity={0.6}
      />
      {/* back wall: sideboard + framed pictures */}
      <M p={[-1.6, floor + 0.45, -5.0]} s={[1.6, 0.9, 0.5]} c="#6e4429" />
      <M
        p={[-1.6, floor + 0.92, -5.0]}
        s={[1.7, 0.05, 0.55]}
        c="#5a3620"
        ink={2}
      />
      <M
        g="cyl8"
        p={[-2.1, floor + 1.1, -5.0]}
        s={[0.2, 0.3, 0.2]}
        c="#4f7aa8"
        ink={1.5}
      />
      <Bush
        p={[-2.1, floor + 1.18, -5.0]}
        s={0.25}
        c="#4f8a46"
        flowers="#f3a3b5"
        seed={31}
      />
      {[
        [-1.4, 2.0, 0],
        [-0.6, 2.2, 1],
        [1.4, 2.05, 2],
      ].map(([x, y, i]) => (
        <group key={i} position={[x, floor + y, -5.27]}>
          <M p={[0, 0, 0]} s={[0.5, 0.62, 0.04]} c="#7a4a2e" ink={1.5} />
          <mesh position={[0, 0, 0.025]} scale={[0.4, 0.52, 1]}>
            <planeGeometry args={[1, 1]} />
            <primitive
              object={toon("#ffffff", pictureTex(i))}
              attach="material"
            />
          </mesh>
        </group>
      ))}
      {/* coat rack by the door */}
      <M
        g="cyl8"
        p={[-1.2, floor + 0.9, -0.6]}
        s={[0.05, 1.8, 0.05]}
        c="#5a3620"
        ink={1.5}
      />
      <M
        g="sphere"
        p={[-1.1, floor + 1.55, -0.6]}
        s={[0.3, 0.5, 0.25]}
        c="#5c6b46"
        ink={1.5}
      />
      <M
        g="cyl"
        p={[-1.2, floor + 1.85, -0.6]}
        s={[0.3, 0.12, 0.3]}
        c="#3a3a44"
        ink={1.5}
      />
    </group>
  );
};

/** The green house's warm hallway (final scene). */
const GreenInterior: React.FC = () => {
  const floor = 0.45;
  const wp = toon(
    "#ffffff",
    rep(wallpaperTex("wallpaper2", "#f0d9c0", "#d9a98c", "#7a9a5a"), 2, 2),
  );
  const fl = toon("#ffffff", rep(plankTex("#9c6a40", "plankInt2"), 1, 1));
  return (
    <group>
      <pointLight
        position={[0, 2.8, -2.5]}
        color="#ffbb70"
        intensity={16}
        distance={6}
        decay={1.3}
      />
      <mesh
        geometry={planeUV(6.5, 7.6)}
        material={fl}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, floor + 0.002, -4]}
      />
      <mesh
        geometry={planeUV(6.5, 3.2)}
        material={wp}
        position={[0, floor + 1.55, -4.2]}
      />
      <mesh
        geometry={planeUV(7.6, 3.2)}
        material={wp}
        position={[-3.28, floor + 1.55, -4]}
        rotation={[0, Math.PI / 2, 0]}
      />
      <mesh
        geometry={planeUV(7.6, 3.2)}
        material={wp}
        position={[3.28, floor + 1.55, -4]}
        rotation={[0, -Math.PI / 2, 0]}
      />
      <M p={[0.9, floor + 0.4, -3.9]} s={[1.2, 0.8, 0.45]} c="#7a4a2e" />
      <M
        g="cyl8"
        p={[0.6, floor + 1.0, -3.9]}
        s={[0.12, 0.4, 0.12]}
        c="#e9e2d0"
        ink={1.5}
      />
      <M
        g="cone"
        p={[0.6, floor + 1.32, -3.9]}
        s={[0.4, 0.3, 0.4]}
        mat={glow("#ffd59a", 1.4)}
        ink={1.5}
      />
      <GlowSprite
        p={[0.6, floor + 1.3, -3.85]}
        size={1.2}
        color="#ffbf70"
        opacity={0.6}
      />
      <group position={[-0.8, floor + 1.9, -4.17]}>
        <M s={[0.6, 0.5, 0.04]} c="#7a4a2e" ink={1.5} />
        <mesh position={[0, 0, 0.025]} scale={[0.5, 0.4, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive
            object={toon("#ffffff", pictureTex(3))}
            attach="material"
          />
        </mesh>
      </group>
      <mesh
        position={[0, floor + 0.006, -2.2]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[1.4, 2.6, 1]}
      >
        <planeGeometry args={[1, 1]} />
        <primitive object={toon("#ffffff", rugTex())} attach="material" />
      </mesh>
    </group>
  );
};

// ------------------------------------------------------------------ across the street + backdrop
const AcrossStreet: React.FC<{ lit: WinLight }> = ({ lit }) => (
  <group>
    {[
      { x: -11, c: "#d6b25c", roof: "#5a4a5e", door: "#7a3a3a" },
      { x: 0.5, c: "#c77d6a", roof: "#3f4f63", door: "#2f5f7a" },
      { x: 12, c: "#8fb0cf", roof: "#7a4636", door: "#c9463b" },
      { x: 24, c: "#e2d2b0", roof: "#56706a", door: "#3f6b55" },
    ].map((h, i) => (
      <group key={i} position={[h.x, 0, 25]} rotation={[0, Math.PI, 0]}>
        <House
          spec={{
            w: 7,
            d: 7,
            wallH: 3.6,
            found: 0.45,
            color: h.c,
            roof: h.roof,
            door: { x: i % 2 ? 1.6 : -1.6, color: h.door },
            windows: [
              {
                x: i % 2 ? -1.4 : 1.4,
                y: 1.85,
                w: 1.6,
                h: 1.3,
                variant: (i % 3) as 0 | 1 | 2,
              },
            ],
            chimney: { x: 1.8, z: -4 },
            lit,
          }}
        />
        <Stoop p={[i % 2 ? 1.6 : -1.6, 0, 0]} h={0.45} w={1.4} />
        <Bush
          p={[i % 2 ? -1.0 : 1.0, 0, 1.4]}
          s={1.0}
          seed={40 + i}
          c="#4b8644"
        />
      </group>
    ))}
    <Tree
      p={[-5.5, 0, 20.5]}
      s={1.1}
      seed={51}
      colors={["#5f9a4b", "#77ad55", "#4d8743"]}
    />
    <Tree
      p={[6.2, 0, 21]}
      s={1.15}
      seed={52}
      colors={["#d98a3a", "#e6a648", "#c46a32"]}
    />
    <Tree
      p={[18, 0, 20.5]}
      s={1.0}
      seed={53}
      colors={["#5f9a4b", "#86b55a", "#4d8743"]}
    />
  </group>
);

/** Distant layered silhouettes (tree line + roofs) behind the houses; fog does the depth. */
const Backdrop: React.FC<{ color: string; night: boolean }> = ({
  color,
  night,
}) => {
  const trees = useMemo(() => {
    const r = mulberry32(99);
    const out: InstItem[] = [];
    for (let x = -80; x < 80; x += 3.2) {
      const z = -24 - r() * 10;
      const s = 5 + r() * 4;
      out.push({
        p: [x + r() * 2, s * 0.55 + r() * 2, z],
        s: [s, s * 1.15, s],
      });
    }
    for (let x = -80; x < 80; x += 4) {
      const z = 40 + r() * 10;
      const s = 5 + r() * 4;
      out.push({
        p: [x + r() * 2, s * 0.55 + r() * 2, z],
        s: [s, s * 1.15, s],
      });
    }
    return out;
  }, []);
  const roofs = useMemo(() => {
    const r = mulberry32(98);
    const out: { x: number; z: number; w: number; h: number; win: boolean }[] =
      [];
    for (let x = -60; x < 60; x += 9 + r() * 4)
      out.push({
        x,
        z: -17 - r() * 4,
        w: 6 + r() * 2,
        h: 4 + r() * 2,
        win: r() > 0.4,
      });
    return out;
  }, []);
  const treeMat = toon(night ? "#2c4a52" : "#7f9486");
  return (
    <group>
      <Inst g="ico" items={trees} mat={treeMat} ink={false} cast={false} />
      {roofs.map((h, i) => (
        <group key={i} position={[h.x, 0, h.z]}>
          <M
            p={[0, h.h / 2, 0]}
            s={[h.w, h.h, 6]}
            c={color}
            ink={false}
            cast={false}
          />
          <M
            g={gableGeo(h.w + 0.8, h.w * 0.42, 6.4)}
            p={[0, h.h, 3.2]}
            c={night ? "#1f2546" : "#8d929c"}
            ink={false}
            cast={false}
          />
          {night && h.win ? (
            <mesh
              position={[h.w * 0.15, h.h * 0.55, 3.02]}
              scale={[0.9, 1.0, 1]}
            >
              <planeGeometry args={[1, 1]} />
              <primitive object={glow("#ffbe6a", 1.1)} attach="material" />
            </mesh>
          ) : null}
        </group>
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ golden extras
/** Big soft low sun glow in the sky behind the camera-left (golden). */
const LowSun: React.FC = () => (
  <group position={[-95, 26, 70]}>
    <GlowSprite p={[0, 0, 0]} size={70} color="#ffcf8a" opacity={0.7} />
    <mesh>
      <sphereGeometry args={[5, 20, 14]} />
      <meshBasicMaterial
        color={new THREE.Color("#fff2c8").multiplyScalar(1.5)}
        toneMapped={false}
        fog={false}
      />
    </mesh>
  </group>
);

const welcomeMatTex = () =>
  canvasTex(
    "welcomeMat",
    256,
    150,
    (c, w, h) => {
      c.fillStyle = "#c49a62";
      c.fillRect(0, 0, w, h);
      const r = mulberry32(5150);
      for (let i = 0; i < 1500; i++) {
        c.fillStyle = `rgba(90,60,30,${r() * 0.18})`;
        c.fillRect(r() * w, r() * h, 1, 3);
      }
      c.strokeStyle = "#7a3a2a";
      c.lineWidth = 6;
      c.strokeRect(10, 10, w - 20, h - 20);
      c.fillStyle = "#6a2a22";
      c.font = 'bold 40px "DejaVu Sans", sans-serif';
      c.textAlign = "center";
      c.fillText("WELCOME", w / 2, h / 2 + 8);
      c.fillStyle = "#c9463b";
      const hx = w / 2;
      const hy = h - 32;
      c.beginPath();
      c.moveTo(hx, hy);
      c.bezierCurveTo(hx - 8, hy - 10, hx - 18, hy - 2, hx, hy + 12);
      c.bezierCurveTo(hx + 18, hy - 2, hx + 8, hy - 10, hx, hy);
      c.fill();
    },
    false,
  );

/** Hanging baskets, step pots, a bench and extra flower beds for Martha's green house. Local coords (house at x=0). */
const GreenPorchDressing: React.FC = () => {
  const trails = useMemo(() => {
    const r = mulberry32(5151);
    return Array.from({ length: 10 }).map(() => ({
      a: r() * Math.PI * 2,
      d: 0.08 + r() * 0.25,
      c: r() < 0.5 ? "#e86ab0" : r() < 0.5 ? "#b07ae8" : "#ffffff",
    }));
  }, []);
  return (
    <group>
      {/* hanging baskets from the porch roof */}
      {[-1.7, 1.7].map((x) => (
        <group key={x} position={[x, 0, 1.75]}>
          <M g="cyl8" p={[0, 2.8, 0]} s={[0.012, 0.42, 0.012]} c="#3a3030" ink={false} cast={false} />
          <M g="sphere" p={[0, 2.5, 0]} s={[0.42, 0.3, 0.42]} c="#8a5a3c" ink={2} />
          <M g="ico" p={[0, 2.62, 0]} s={[0.46, 0.2, 0.46]} c="#4f8a46" ink={2} />
          {trails.map((t, i) => (
            <M
              key={i}
              g="sphere"
              p={[Math.cos(t.a) * 0.2, 2.6 - t.d, Math.sin(t.a) * 0.2]}
              s={0.085}
              c={i % 3 === 0 ? "#5a9a4a" : t.c}
              ink={1.5}
              cast={false}
            />
          ))}
          {[0, 1, 2, 3, 4].map((i) => (
            <M
              key={`f${i}`}
              g="sphere"
              p={[Math.cos(i * 1.26) * 0.16, 2.72, Math.sin(i * 1.26) * 0.16]}
              s={0.1}
              c={i % 2 ? "#f6d55c" : "#e8404a"}
              ink={1.5}
              cast={false}
            />
          ))}
        </group>
      ))}
      {/* pots flanking the steps (ground) and the door (deck) */}
      {[
        [-1.15, 0, 2.75, "#e86a8a", 0.36],
        [1.15, 0, 2.75, "#f6d55c", 0.36],
        [-0.85, 0.45, 0.35, "#ffffff", 0.3],
        [0.85, 0.45, 0.35, "#e8404a", 0.3],
      ].map(([x, y, z, fc, sz], i) => (
        <group key={i} position={[x as number, y as number, z as number]}>
          <M g="cyl8" p={[0, (sz as number) * 0.5, 0]} s={[sz as number, sz as number, sz as number]} c="#c0623c" />
          <M g="cyl8" p={[0, (sz as number) * 1.0, 0]} s={[(sz as number) * 1.15, 0.06, (sz as number) * 1.15]} c="#c0623c" ink={1.5} />
          <Bush p={[0, (sz as number) * 0.95, 0]} s={(sz as number) * 0.9} c="#4f8a46" flowers={fc as string} seed={60 + i} />
        </group>
      ))}
      {/* porch bench with a cushion */}
      <group position={[1.85, 0.45, 0.45]}>
        <M p={[0, 0.42, 0]} s={[1.1, 0.06, 0.42]} c="#f8f1df" />
        <M p={[0, 0.48, 0]} s={[1.0, 0.06, 0.36]} c="#e8a0a0" ink={1.5} />
        <M p={[0, 0.72, -0.19]} s={[1.1, 0.42, 0.05]} c="#f8f1df" />
        {[-0.5, 0.5].map((x) => (
          <M key={x} p={[x, 0.2, 0]} s={[0.06, 0.4, 0.38]} c="#f8f1df" ink={1.5} />
        ))}
        <M g="sphere" p={[-0.3, 0.6, 0.0]} r={[0, 0, 0.2]} s={[0.26, 0.24, 0.12]} c="#7fa9c8" ink={1.5} />
      </group>
      {/* flower beds along the porch front */}
      <Bush p={[-2.5, 0, 2.35]} s={0.6} c="#5a9550" flowers="#e86ab0" seed={71} />
      <Bush p={[2.5, 0, 2.35]} s={0.6} c="#5a9550" flowers="#f6d55c" seed={72} />
      <Bush p={[-1.8, 0, 2.5]} s={0.45} c="#4b8644" flowers="#ffffff" seed={73} />
      <Bush p={[1.8, 0, 2.5]} s={0.45} c="#4b8644" flowers="#e8404a" seed={74} />
    </group>
  );
};

export { ROAD_Y };
