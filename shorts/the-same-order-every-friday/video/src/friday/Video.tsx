import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import React from "react";
import {
  AbsoluteFill,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { BloomPass } from "./Bloom";
import { CameraRig, CamKey, V3 } from "./camera";
import {
  Carry,
  Character,
  CharId,
  drawLetter,
  drawPhotoMargaret,
  drawPhotoWar,
  Expr,
  Pose,
} from "./chars";
import { EndCard } from "./EndCard";
import { Insert } from "./Insert";
import { Subtitles } from "./Subtitles";
import { FPS, TOTAL_FRAMES } from "./timing";
import { LIVING, LivingRoom, PizzaShop, setTint, SHOP, Street, STREET } from "./world";

const mix = (a: V3, b: V3, t: number): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ramp = (f: number, a: number, b: number) => {
  const t = clamp01((f - a) / Math.max(1, b - a));
  return t * t * (3 - 2 * t);
};
const sec = (s: number) => Math.round(s * FPS);

type Cast = {
  char: CharId;
  pose: Pose;
  expr: Expr;
  position: V3;
  frame: number;
  facing?: 1 | -1 | 0;
  talking?: boolean;
  carry?: Carry;
};

type ShotRender = {
  scene: React.ReactNode;
  cast: Cast[];
  cam: CamKey[];
  kicks?: number[];
  creep?: number;
  tint: string;
  bloom?: number;
};

// Is the voice speaking (absolute frame) inside [a,b] seconds?
const speaking = (abs: number, a: number, b: number) => abs >= sec(a) && abs <= sec(b);

const ShotCanvas: React.FC<{ r: ShotRender; f: number }> = ({ r, f }) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas
      width={width}
      height={height}
      gl={{ antialias: true }}
      shadows
      camera={{ fov: 40, position: [0, 1.6, 6] }}
    >
      <CameraRig keys={r.cam} frame={f} kicks={r.kicks} creep={r.creep} />
      {r.scene}
      {r.cast.map((c, i) => (
        <Character
          key={i}
          char={c.char}
          pose={c.pose}
          expr={c.expr}
          position={c.position}
          frame={c.frame}
          facing={c.facing}
          talking={c.talking}
          carry={c.carry ?? null}
          tint={r.tint}
        />
      ))}
      <BloomPass intensity={r.bloom ?? 0.55} width={width} height={height} />
    </ThreeCanvas>
  );
};

// ---------------------------------------------------------------- shots
// Each returns what to render at local frame f (abs = absolute frame).

const S = STREET as Record<string, V3>;
const L = LIVING as Record<string, V3>;
const P = SHOP as Record<string, V3>;

const nightStreet = (abs: number, doorOpen = 0) => (
  <Street variant="nightRain" frame={abs} porchLight scooter={{ x: S.scooterStop[0], headlight: true }} doorOpen={doorOpen} />
);
const grayStreet = (abs: number) => (
  <Street variant="dayGray" frame={abs} porchLight={false} forSale scooter={null} doorOpen={0} />
);

const shot01 = (f: number): ShotRender => {
  // Wide night street. Jake walks from the parked scooter up the path.
  const t = ramp(f, 0, 42);
  return {
    scene: nightStreet(f),
    cast: [
      {
        char: "jake",
        pose: "walk",
        expr: "neutral",
        position: mix([1.4, 0.03, 6.9], [0.35, 0, 4.7], t),
        frame: f,
        facing: -1,
        carry: "box",
      },
    ],
    cam: [
      { f: 0, pos: [2.8, 2.7, 17.5], look: [0.6, 2.3, 2], fov: 50 },
      { f: 42, pos: [2.3, 2.4, 15.2], look: [0.5, 2.2, 2], fov: 48 },
    ],
    tint: setTint("street", "nightRain"),
  };
};

// Ground height along the path / steps / porch (z from yard to porch).
const stepY = (z: number) => (z > 2.95 ? 0 : z < 1.9 ? 0.6 : (0.6 * (2.95 - z)) / 1.05);

const shot02 = (f: number): ShotRender => {
  // Low side tracking: Jake carries the box up the porch steps.
  const z = 4.5 + (1.35 - 4.5) * ramp(f, 0, 46);
  const p: V3 = [0.2, stepY(z), z];
  return {
    scene: nightStreet(42 + f),
    cast: [{ char: "jake", pose: "walk", expr: "neutral", position: p, frame: f, facing: 1, carry: "box" }],
    cam: [
      { f: 0, pos: [4.1, 1.0, 4.9], look: [0.2, 1.15, 4.2], fov: 46 },
      { f: 48, pos: [3.7, 1.45, 3.5], look: [0.2, 1.55, 1.35], fov: 44 },
    ],
    tint: setTint("street", "nightRain"),
  };
};

const shot03 = (f: number): ShotRender => {
  // At the door: Jake knocks (knocks at 3.85 s and 4.15 s).
  const jake: V3 = [0.3, 0.6, 1.3];
  return {
    scene: nightStreet(90 + f),
    cast: [{ char: "jake", pose: f >= 14 ? "knock" : "holdBox", expr: "neutral", position: jake, frame: f - 14, facing: 1 }],
    cam: [
      { f: 0, pos: [3.2, 2.0, 4.6], look: [0.1, 1.55, 0.5], fov: 44 },
      { f: 50, pos: [2.9, 1.95, 4.2], look: [0.1, 1.55, 0.5], fov: 43 },
    ],
    kicks: [sec(3.85) - 90, sec(4.15) - 90],
    tint: setTint("street", "nightRain"),
  };
};

const shot04 = (f: number): ShotRender => {
  // Door opens (4.70 s), Harold welcomes; push past him to the TWO plates.
  const abs = 140 + f;
  const open = ramp(abs, sec(4.68), sec(5.15));
  return {
    scene: nightStreet(abs, open),
    cast: [
      {
        char: "harold",
        pose: "doorway",
        expr: speaking(abs, 4.71, 7.58) ? "talk" : "smile",
        // Steps forward from behind the door as it swings open.
        position: [-0.27, 0.6, -0.65 + 0.79 * open],
        frame: f,
        facing: 0,
        talking: speaking(abs, 4.71, 6.6) || speaking(abs, 6.75, 7.58),
      },
      { char: "jake", pose: "holdBox", expr: "smile", position: [1.05, 0.6, 1.25], frame: f, facing: -1 },
    ],
    cam: [
      { f: 0, pos: [0.35, 1.85, 3.6], look: [-0.25, 1.5, -0.4], fov: 46 },
      { f: 58, pos: [0.3, 1.8, 3.0], look: [-0.25, 1.5, -0.4], fov: 45 },
      { f: 90, pos: [0.2, 1.75, 0.35], look: [0.3, 1.3, -3.3], fov: 48 },
    ],
    tint: setTint("street", "porch"),
  };
};

const shot05 = (f: number): ShotRender => {
  // Week 1: Jake politely says no and heads back down the steps.
  const leaving = f > 24;
  const z = leaving ? 1.45 + (2.9 - 1.45) * ramp(f, 24, 58) : 1.45;
  const x = leaving ? 0.55 + 0.25 * ramp(f, 24, 58) : 0.55;
  return {
    scene: nightStreet(232 + f, 1),
    cast: [
      { char: "harold", pose: "doorway", expr: f > 20 ? "sad" : "smile", position: [-0.27, 0.6, 0.14], frame: f, facing: 0 },
      {
        char: "jake",
        pose: leaving ? "walk" : "shakeHead",
        expr: "smile",
        position: [x, stepY(z), z],
        frame: leaving ? f - 24 : f,
        facing: leaving ? 1 : -1,
      },
    ],
    cam: [
      { f: 0, pos: [1.3, 1.9, 6.0], look: [0.0, 1.55, 0.6], fov: 44 },
      { f: 58, pos: [1.6, 1.85, 5.5], look: [0.3, 1.45, 1.2], fov: 43 },
    ],
    tint: setTint("street", "porch"),
  };
};

const living = (
  variant: "warm" | "dim" | "golden",
  season: "rain" | "snow" | "spring" | "golden",
  abs: number,
  slicesLeft = 6,
  phoneOffHook = false,
) => <LivingRoom variant={variant} season={season} frame={abs} slicesLeft={slicesLeft} phoneOffHook={phoneOffHook} />;

// In the living room Harold sits screen-left (x -0.85), Jake screen-right (x +0.85).
const shot06 = (f: number): ShotRender => ({
  // "Then he stayed for one slice." Two-shot at the table.
  scene: living("warm", "rain", 282 + f, 7),
  cast: [
    { char: "jake", pose: "sitEat", expr: f > 30 ? "smile" : "neutral", position: L.jakeSeat, frame: f, facing: -1 },
    { char: "harold", pose: "sitTalk", expr: "smile", position: L.haroldSeat, frame: f, facing: 1, talking: f > 8 && f < 40 },
  ],
  cam: [
    { f: 0, pos: [0, 1.55, 5.4], look: [0, 1.1, -0.8], fov: 48 },
    { f: 58, pos: [0, 1.5, 4.9], look: [0, 1.1, -0.8], fov: 47 },
  ],
  tint: setTint("living", "warm"),
});

const shot07 = (f: number): ShotRender => ({
  // "Then two." Jake grins and takes another slice. Snow outside.
  scene: living("warm", "snow", 340 + f, 5),
  cast: [
    { char: "jake", pose: "sitEat", expr: "laugh", position: L.jakeSeat, frame: f, facing: -1 },
    { char: "harold", pose: "sitLaugh", expr: "laugh", position: L.haroldSeat, frame: f, facing: 1 },
  ],
  cam: [
    { f: 0, pos: [0.3, 1.25, 2.5], look: [0.7, 1.05, -0.2], fov: 42 },
    { f: 22, pos: [0.33, 1.25, 2.3], look: [0.7, 1.05, -0.2], fov: 41 },
  ],
  creep: 0.004,
  tint: setTint("living", "warm"),
});

const shot08 = (f: number): ShotRender => ({
  // Harold tells war stories, holding the old army photo.
  scene: living("warm", "snow", 362 + f, 4),
  cast: [
    { char: "harold", pose: "sitHoldPhoto", expr: "talk", position: L.haroldSeat, frame: f, facing: 1, talking: true },
  ],
  cam: [
    { f: 0, pos: [-0.3, 1.25, 2.4], look: [-0.75, 1.05, -0.2], fov: 42 },
    { f: 23, pos: [-0.33, 1.25, 2.2], look: [-0.75, 1.05, -0.2], fov: 41 },
  ],
  tint: setTint("living", "warm"),
});

const shot09 = (f: number): ShotRender => ({
  // "...about his wife, Margaret." Tender close-up.
  scene: living("warm", "spring", 413 + f, 3),
  cast: [
    { char: "harold", pose: "sitHoldPhoto", expr: "tender", position: L.haroldSeat, frame: f, facing: 1, talking: f < 25 },
  ],
  cam: [
    { f: 0, pos: [-0.4, 1.2, 1.9], look: [-0.8, 1.1, -0.1], fov: 40 },
    { f: 40, pos: [-0.45, 1.2, 1.65], look: [-0.8, 1.1, -0.1], fov: 39 },
  ],
  tint: setTint("living", "warm"),
});

const shot10 = (f: number): ShotRender => ({
  // Both laughing, spring sun in the window.
  scene: living("warm", "spring", 478 + f, 2),
  cast: [
    { char: "jake", pose: "sitLaugh", expr: "laugh", position: L.jakeSeat, frame: f, facing: -1 },
    { char: "harold", pose: "sitLaugh", expr: "laugh", position: L.haroldSeat, frame: f, facing: 1 },
  ],
  cam: [
    { f: 0, pos: [0.2, 1.45, 4.9], look: [0, 1.1, -0.6], fov: 48 },
    { f: 22, pos: [0.15, 1.5, 5.3], look: [0, 1.1, -0.6], fov: 48 },
  ],
  tint: setTint("living", "warm"),
});

const shot11 = (f: number): ShotRender => {
  // Pizza shop. Clock 7:00 -> 7:40. The order never comes.
  const abs = 500 + f;
  const minutes = 40 * Math.pow(ramp(abs, 506, 580), 1.3);
  return {
    scene: <PizzaShop frame={abs} clockMinutes={minutes} />,
    cast: [
      {
        char: "jake",
        pose: "stand",
        expr: abs > sec(18.3) ? "sad" : abs > sec(17.3) ? "neutral" : "smile",
        position: P.jakeStand,
        frame: f,
        facing: -1,
      },
    ],
    cam: [
      { f: 0, pos: [2.0, 1.75, 4.6], look: [0.8, 1.85, -2], fov: 50 },
      { f: 45, pos: [2.0, 1.9, 3.9], look: [0.9, 2.0, -2.2], fov: 48 },
      { f: 90, pos: [2.5, 1.7, 2.9], look: [1.9, 1.5, 0.3], fov: 40 },
    ],
    tint: setTint("shop", abs > sec(18.4) ? "gray" : "default"),
  };
};

const shot12 = (f: number): ShotRender => {
  // Gray day. FOR SALE. The neighbour hands Jake the envelope.
  const abs = 590 + f;
  const running = f < 18;
  const jakePos: V3 = running ? mix([-5.5, 0.03, 6.4], [-0.05, 0, 4.75], ramp(f, 0, 18)) : [-0.05, 0, 4.75];
  return {
    scene: grayStreet(abs),
    cast: [
      {
        char: "jake",
        pose: running ? "run" : f > 58 ? "holdEnvelope" : "stand",
        expr: running ? "surprised" : "sad",
        position: jakePos,
        frame: f,
        facing: running ? 1 : -1,
      },
      {
        char: "neighbor",
        pose: f > 44 ? "holdEnvelope" : "stand",
        expr: "sad",
        position: S.neighborStand,
        frame: f - 44,
        facing: 1,
        talking: speaking(abs, 20.11, 21.2) || speaking(abs, 21.35, 22.26),
      },
    ],
    cam: [
      { f: 0, pos: [-2.4, 1.8, 12.5], look: [-0.6, 1.6, 3], fov: 46 },
      { f: 45, pos: [-1.4, 1.65, 10.2], look: [-0.6, 1.4, 4.2], fov: 46 },
      { f: 90, pos: [-0.6, 1.55, 8.5], look: [-0.6, 1.3, 4.4], fov: 44 },
    ],
    tint: setTint("street", "dayGray"),
  };
};

const shot13 = (f: number): ShotRender => ({
  // Jake on the porch steps opens the letter.
  scene: grayStreet(680 + f),
  cast: [{ char: "jake", pose: "sitStepsRead", expr: "sad", position: S.stepSit, frame: f, facing: 0 }],
  cam: [
    { f: 0, pos: [0.75, 1.05, 4.7], look: [0, 0.9, 2.36], fov: 42 },
    { f: 22, pos: [0.65, 1.03, 4.4], look: [0, 0.9, 2.36], fov: 41 },
  ],
  tint: setTint("street", "dayGray"),
});

const shot14 = (f: number): ShotRender => ({
  // FLASHBACK: Harold sneakily picks the pepperoni off his slice.
  scene: living("golden", "golden", 750 + f, 4),
  cast: [
    { char: "harold", pose: "sitPickPepperoni", expr: "sly", position: L.haroldSeat, frame: f, facing: 1 },
    { char: "jake", pose: "sitLaugh", expr: "laugh", position: L.jakeSeat, frame: f, facing: -1 },
  ],
  cam: [
    { f: 0, pos: [-0.25, 1.3, 3.0], look: [-0.55, 1.05, -0.3], fov: 44 },
    { f: 50, pos: [-0.3, 1.28, 2.6], look: [-0.6, 1.05, -0.3], fov: 43 },
  ],
  tint: setTint("living", "golden"),
});

const shot15 = (f: number): ShotRender => ({
  // Alone. Lamp off, moonlight. Nobody knocks.
  scene: living("dim", "rain", 800 + f, 0),
  cast: [{ char: "harold", pose: "standWindow", expr: "sad", position: L.windowStand, frame: f, facing: 0 }],
  cam: [
    { f: 0, pos: [1.35, 1.45, 2.4], look: [0.45, 1.25, -2.4], fov: 46 },
    { f: 100, pos: [1.0, 1.4, 1.3], look: [0.5, 1.2, -2.4], fov: 44 },
  ],
  creep: 0.0012,
  tint: setTint("living", "dim"),
  bloom: 0.4,
});

const shot16 = (f: number): ShotRender => {
  // Harold dials the pizza place, smiling. A knock at 33.3 s lights him up.
  const abs = 900 + f;
  const knocked = abs >= sec(33.3);
  return {
    scene: living("warm", "rain", abs, 0, true),
    cast: [
      {
        char: "harold",
        pose: "standPhone",
        expr: knocked ? "surprised" : f > 40 ? "smile" : "tender",
        position: L.phoneStand,
        frame: f,
        facing: -1,
      },
    ],
    cam: [
      { f: 0, pos: [-0.75, 1.5, 1.4], look: [-2.3, 1.2, -1.3], fov: 44 },
      { f: 110, pos: [-1.05, 1.45, 0.75], look: [-2.3, 1.25, -1.3], fov: 42 },
    ],
    kicks: [sec(33.3) - 900],
    tint: setTint("living", "warm"),
  };
};

const shot17 = (f: number): ShotRender => ({
  // Jake on the steps, crying. "Thank you for 156 Fridays."
  scene: grayStreet(1010 + f),
  cast: [{ char: "jake", pose: "sitStepsCry", expr: "cry", position: S.stepSit, frame: f, facing: 0 }],
  cam: [
    { f: 0, pos: [0.35, 1.08, 4.9], look: [0, 1.0, 2.36], fov: 40 },
    { f: 90, pos: [0.28, 1.05, 4.4], look: [0, 1.0, 2.36], fov: 39 },
  ],
  creep: 0.0012,
  tint: setTint("street", "dayGray"),
});

const shot18 = (f: number): ShotRender => ({
  // Golden memory: both laughing, slow pull out.
  scene: living("golden", "golden", 1100 + f, 6),
  cast: [
    { char: "jake", pose: "sitLaugh", expr: "laugh", position: L.jakeSeat, frame: f, facing: -1 },
    { char: "harold", pose: "sitLaugh", expr: "laugh", position: L.haroldSeat, frame: f, facing: 1 },
  ],
  cam: [
    { f: 0, pos: [0, 1.3, 2.9], look: [0, 1.05, -0.5], fov: 48 },
    { f: 65, pos: [0, 1.55, 4.9], look: [0, 1.1, -0.5], fov: 48 },
  ],
  creep: 0,
  tint: setTint("living", "golden"),
  bloom: 0.8,
});

const shot19 = (f: number): ShotRender => {
  // Next Friday: two pizzas, a new door, a new friend.
  const abs = 1165 + f;
  const open = ramp(abs, sec(39.85), sec(40.35));
  const knocking = abs >= 1167 && abs < 1197;
  return {
    scene: <Street variant="nightClear" frame={abs} porchLight={false} scooter={null} greenDoorOpen={open} />,
    cast: [
      {
        char: "jake",
        pose: knocking ? "knock" : "holdTwoBoxes",
        expr: "smile",
        position: [14.55, 0.45, 1.45],
        frame: abs - 1167,
        facing: -1,
      },
      ...(open > 0.3
        ? [
            {
              char: "oldwoman" as CharId,
              pose: "doorway" as Pose,
              expr: (abs > sec(40.8) ? "smile" : "surprised") as Expr,
              position: [13.62, 0.45, 0.02] as V3,
              frame: f,
              facing: 0 as const,
            },
          ]
        : []),
    ],
    cam: [
      { f: 0, pos: [15.6, 1.9, 6.6], look: [14.15, 1.5, 0.6], fov: 42 },
      { f: 110, pos: [15.3, 1.85, 5.2], look: [14.15, 1.5, 0.6], fov: 40 },
    ],
    tint: setTint("street", "porch"),
  };
};

// Shot id -> [from, to, renderer, css filter]
type Def = { from: number; to: number; render: (f: number) => ShotRender; filter?: (abs: number) => string };
const DEFS: Def[] = [
  { from: 0, to: 42, render: shot01 },
  { from: 42, to: 90, render: shot02 },
  { from: 90, to: 140, render: shot03 },
  { from: 140, to: 232, render: shot04 },
  { from: 232, to: 290, render: shot05 },
  { from: 282, to: 340, render: shot06 },
  { from: 340, to: 362, render: shot07 },
  { from: 362, to: 385, render: shot08 },
  { from: 413, to: 453, render: shot09 },
  { from: 478, to: 500, render: shot10 },
  {
    from: 500,
    to: 590,
    render: shot11,
    filter: (abs) => `saturate(${interpolate(abs, [sec(18.4), sec(19.5)], [1, 0.3], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })})`,
  },
  { from: 590, to: 680, render: shot12, filter: () => "saturate(0.85)" },
  { from: 680, to: 702, render: shot13, filter: () => "saturate(0.85)" },
  { from: 750, to: 800, render: shot14, filter: () => "sepia(0.25) saturate(1.1) brightness(1.04)" },
  { from: 800, to: 900, render: shot15 },
  { from: 900, to: 1010, render: shot16 },
  { from: 1010, to: 1100, render: shot17, filter: () => "saturate(0.85)" },
  { from: 1100, to: 1165, render: shot18, filter: () => "sepia(0.12) brightness(1.04)" },
  { from: 1165, to: TOTAL_FRAMES, render: shot19 },
];

// 2D inserts
const INSERTS = [
  {
    from: 385,
    to: 413,
    el: (f: number) => (
      <Insert frame={f} duration={28} draw={drawPhotoWar} drawKey="war" cw={500} ch={620} background="#2a1d16" fromScale={1.0} toScale={1.12} rotate={-3} drift={[0, -20]} />
    ),
  },
  {
    from: 453,
    to: 478,
    el: (f: number) => (
      <Insert frame={f} duration={25} draw={drawPhotoMargaret} drawKey="margaret" cw={620} ch={500} background="#2a1d16" fromScale={1.08} toScale={1.2} rotate={2} drift={[-20, 0]} />
    ),
  },
  {
    from: 702,
    to: 750,
    el: (f: number) => (
      <Insert
        frame={f}
        duration={48}
        draw={(ctx, w, h) => drawLetter(ctx, w, h, interpolate(f, [0, 44], [0.05, 0.4], { extrapolateRight: "clamp" }))}
        drawKey={Math.round(f)}
        cw={600}
        ch={800}
        background="#4a4d55"
        fromScale={1.05}
        toScale={1.22}
        rotate={-2}
        drift={[0, 30]}
      />
    ),
  },
];

const FLASHES = [750, 1100]; // white flashes into the memories
const XFADES = [{ at: 282, len: 8 }]; // shot05 -> shot06 crossfade

export const FridayVideo: React.FC<{ music: boolean }> = ({ music }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {DEFS.map((d) => {
        const xf = XFADES.find((x) => x.at === d.from);
        return (
          <Sequence key={d.from} from={d.from} durationInFrames={d.to - d.from} layout="none">
            <ShotLayer def={d} xfadeLen={xf ? xf.len : 0} />
          </Sequence>
        );
      })}
      {INSERTS.map((ins) => (
        <Sequence key={ins.from} from={ins.from} durationInFrames={ins.to - ins.from}>
          <InsertLayer render={ins.el} />
        </Sequence>
      ))}
      {/* vignette */}
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 55%, rgba(8,4,16,0.42) 100%)",
          pointerEvents: "none",
        }}
      />
      {FLASHES.map((fl) => {
        const o = interpolate(frame, [fl - 2, fl, fl + 9], [0, 0.95, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        return o > 0 ? <AbsoluteFill key={fl} style={{ backgroundColor: "#fff8ea", opacity: o }} /> : null;
      })}
      <Subtitles hideAfter={38.8} />
      <Sequence from={1203}>
        <EndCard />
      </Sequence>
      <Audio src={staticFile(music ? "audio/mix_music.wav" : "audio/mix_nomusic.wav")} />
    </AbsoluteFill>
  );
};

const ShotLayer: React.FC<{ def: Def; xfadeLen: number }> = ({ def, xfadeLen }) => {
  const f = useCurrentFrame();
  const abs = def.from + f;
  const r = def.render(f);
  const opacity = xfadeLen ? clamp01(f / xfadeLen) : 1;
  return (
    <AbsoluteFill style={{ opacity, filter: def.filter ? def.filter(abs) : undefined }}>
      <ShotCanvas r={r} f={f} />
    </AbsoluteFill>
  );
};

const InsertLayer: React.FC<{ render: (f: number) => React.ReactNode }> = ({ render }) => {
  const f = useCurrentFrame();
  return <>{render(f)}</>;
};
