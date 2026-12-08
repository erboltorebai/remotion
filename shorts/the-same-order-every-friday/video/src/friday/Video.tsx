import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import React from "react";
import {
  AbsoluteFill,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { CameraRig, CamKey, V3 } from "./camera";
import {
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

const add = (a: V3 | readonly number[], d: V3): V3 => [a[0] + d[0], a[1] + d[1], a[2] + d[2]];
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
          tint={r.tint}
        />
      ))}
      <EffectComposer multisampling={4}>
        <Bloom
          intensity={r.bloom ?? 0.55}
          luminanceThreshold={0.82}
          luminanceSmoothing={0.2}
          mipmapBlur
        />
      </EffectComposer>
    </ThreeCanvas>
  );
};

// ---------------------------------------------------------------- shots
// Each returns what to render at local frame f (abs = absolute frame).

const S = STREET as Record<string, V3>;
const L = LIVING as Record<string, V3>;
const P = SHOP as Record<string, V3>;

const shot01 = (f: number): ShotRender => {
  // Wide night street. Jake leaves the parked scooter and walks up the path.
  const t = ramp(f, 4, 42);
  return {
    scene: <Street variant="nightRain" frame={f} porchLight scooter={{ x: S.scooterStop[0], headlight: true }} doorOpen={0} />,
    cast: [
      {
        char: "jake",
        pose: "holdBox",
        expr: "neutral",
        position: mix(add(S.sidewalk, [1.2, 0, 0.6]), add(S.yardPath, [0.3, 0, 0.8]), t),
        frame: f,
        facing: -1,
      },
    ],
    cam: [
      { f: 0, pos: add(S.yardPath, [3.6, 3.4, 13]), look: add(S.haroldDoor, [0.6, 0.6, 2]), fov: 44 },
      { f: 42, pos: add(S.yardPath, [3.0, 2.9, 11.2]), look: add(S.haroldDoor, [0.4, 0.4, 2]), fov: 42 },
    ],
    tint: setTint("street", "nightRain"),
  };
};

const shot02 = (f: number): ShotRender => {
  // Low side tracking: Jake walks up the porch steps.
  const t = ramp(f, 0, 44);
  const start = add(S.yardPath, [0, 0, 0.4]);
  const end = add(S.porchTop, [0.25, 0, 0.5]);
  const p = mix(start, end, t);
  return {
    scene: <Street variant="nightRain" frame={42 + f} porchLight scooter={{ x: S.scooterStop[0], headlight: true }} doorOpen={0} />,
    cast: [{ char: "jake", pose: "walk", expr: "neutral", position: p, frame: f, facing: 1 }],
    cam: [
      { f: 0, pos: add(start, [3.4, 0.7, -0.6]), look: add(start, [0, 1.05, -0.6]), fov: 38 },
      { f: 48, pos: add(end, [3.1, 0.75, 0.6]), look: add(end, [0, 1.1, 0]), fov: 38 },
    ],
    tint: setTint("street", "nightRain"),
  };
};

const shot03 = (f: number): ShotRender => {
  // At the door: Jake knocks (knocks at 3.85 s and 4.15 s).
  const jake = add(S.porchTop, [0.35, 0, 0.35]);
  return {
    scene: <Street variant="nightRain" frame={90 + f} porchLight scooter={{ x: S.scooterStop[0], headlight: true }} doorOpen={0} />,
    cast: [{ char: "jake", pose: f >= 18 ? "knock" : "holdBox", expr: "neutral", position: jake, frame: f - 18, facing: 1 }],
    cam: [
      { f: 0, pos: add(jake, [2.3, 0.95, 1.9]), look: add(jake, [-0.7, 1.2, -0.5]), fov: 40 },
      { f: 50, pos: add(jake, [1.9, 0.9, 1.55]), look: add(jake, [-0.7, 1.2, -0.5]), fov: 38 },
    ],
    kicks: [sec(3.85) - 90, sec(4.15) - 90],
    tint: setTint("street", "nightRain"),
  };
};

const shot04 = (f: number): ShotRender => {
  // Door opens (4.70 s), Harold welcomes; push past him to the TWO plates.
  const abs = 140 + f;
  const open = ramp(abs, sec(4.68), sec(5.15));
  const harold = add(S.haroldDoor, [-0.42, 0, 0.35]);
  const jake = add(S.porchTop, [0.85, 0, 0.55]);
  return {
    scene: <Street variant="nightRain" frame={abs} porchLight scooter={{ x: S.scooterStop[0], headlight: true }} doorOpen={open} />,
    cast: [
      {
        char: "harold",
        pose: "doorway",
        expr: speaking(abs, 4.71, 7.58) ? "talk" : "smile",
        position: harold,
        frame: f,
        facing: 1,
        talking: speaking(abs, 4.71, 6.6) || speaking(abs, 6.75, 7.58),
      },
      { char: "jake", pose: "holdBox", expr: "smile", position: jake, frame: f, facing: -1 },
    ],
    cam: [
      { f: 0, pos: add(S.haroldDoor, [0.45, 1.55, 3.0]), look: add(S.haroldDoor, [0.05, 1.35, 0]), fov: 40 },
      { f: 56, pos: add(S.haroldDoor, [0.35, 1.5, 2.6]), look: add(S.haroldDoor, [0.05, 1.3, 0]), fov: 38 },
      { f: 86, pos: add(S.haroldDoor, [0.25, 1.35, 0.9]), look: add(S.haroldDoor, [0.2, 0.75, -2.2]), fov: 40 },
    ],
    tint: setTint("street", "nightRain"),
  };
};

const shot05 = (f: number): ShotRender => {
  // Week 1: Jake politely says no and walks off.
  const harold = add(S.haroldDoor, [-0.42, 0, 0.35]);
  const jakeStart = add(S.porchTop, [0.55, 0, 0.5]);
  const leaving = f > 24;
  const jp = leaving ? mix(jakeStart, add(jakeStart, [2.4, -0.6, 1.2]), ramp(f, 24, 50)) : jakeStart;
  return {
    scene: <Street variant="nightRain" frame={232 + f} porchLight scooter={{ x: S.scooterStop[0], headlight: true }} doorOpen={1} />,
    cast: [
      { char: "harold", pose: "doorway", expr: f > 18 ? "sad" : "smile", position: harold, frame: f, facing: 1 },
      { char: "jake", pose: leaving ? "walk" : "shakeHead", expr: "smile", position: jp, frame: leaving ? f - 24 : f, facing: leaving ? 1 : -1 },
    ],
    cam: [
      { f: 0, pos: add(S.porchTop, [1.1, 1.25, 4.6]), look: add(S.porchTop, [0.15, 1.2, -0.2]), fov: 36 },
      { f: 50, pos: add(S.porchTop, [1.5, 1.2, 4.3]), look: add(S.porchTop, [0.5, 1.15, -0.2]), fov: 35 },
    ],
    tint: setTint("street", "nightRain"),
  };
};

const living = (
  variant: "warm" | "dim" | "golden",
  season: "rain" | "snow" | "spring" | "golden",
  abs: number,
  slicesLeft = 6,
  phoneOffHook = false,
) => <LivingRoom variant={variant} season={season} frame={abs} slicesLeft={slicesLeft} phoneOffHook={phoneOffHook} />;

const shot06 = (f: number): ShotRender => ({
  // "Then he stayed for one slice." Wide two-shot at the table.
  scene: living("warm", "rain", 282 + f, 7),
  cast: [
    { char: "jake", pose: "sitEat", expr: f > 30 ? "smile" : "neutral", position: L.jakeSeat, frame: f, facing: 1 },
    { char: "harold", pose: "sitTalk", expr: "smile", position: L.haroldSeat, frame: f, facing: -1, talking: f > 8 && f < 40 },
  ],
  cam: [
    { f: 0, pos: add(L.table, [0, 0.62, 3.7]), look: add(L.table, [0, 0.25, 0]), fov: 38 },
    { f: 58, pos: add(L.table, [0, 0.58, 3.25]), look: add(L.table, [0, 0.25, 0]), fov: 37 },
  ],
  tint: setTint("living", "warm"),
});

const shot07 = (f: number): ShotRender => ({
  // "Then two." Jake grins, takes another slice. Snow outside.
  scene: living("warm", "snow", 340 + f, 5),
  cast: [
    { char: "jake", pose: "sitEat", expr: "laugh", position: L.jakeSeat, frame: f, facing: 1 },
    { char: "harold", pose: "sitLaugh", expr: "laugh", position: L.haroldSeat, frame: f, facing: -1 },
  ],
  cam: [
    { f: 0, pos: add(L.jakeSeat, [0.55, 0.85, 2.0]), look: add(L.jakeSeat, [0.25, 0.85, 0]), fov: 34 },
    { f: 22, pos: add(L.jakeSeat, [0.5, 0.85, 1.8]), look: add(L.jakeSeat, [0.25, 0.85, 0]), fov: 33 },
  ],
  creep: 0.004,
  tint: setTint("living", "warm"),
});

const shot08 = (f: number): ShotRender => ({
  // Harold tells war stories, holding the old army photo.
  scene: living("warm", "snow", 362 + f, 4),
  cast: [
    { char: "harold", pose: "sitHoldPhoto", expr: "talk", position: L.haroldSeat, frame: f, facing: -1, talking: true },
    { char: "jake", pose: "sitListen", expr: "smile", position: L.jakeSeat, frame: f, facing: 1 },
  ],
  cam: [
    { f: 0, pos: add(L.haroldSeat, [-0.7, 0.95, 1.75]), look: add(L.haroldSeat, [-0.15, 0.9, 0]), fov: 34 },
    { f: 51, pos: add(L.haroldSeat, [-0.6, 0.92, 1.5]), look: add(L.haroldSeat, [-0.15, 0.92, 0]), fov: 33 },
  ],
  tint: setTint("living", "warm"),
});

const shot09 = (f: number): ShotRender => ({
  // "...about his wife, Margaret." Tender close-up.
  scene: living("warm", "spring", 413 + f, 3),
  cast: [
    { char: "harold", pose: "sitHoldPhoto", expr: "tender", position: L.haroldSeat, frame: f, facing: -1, talking: f < 25 },
  ],
  cam: [
    { f: 0, pos: add(L.haroldSeat, [-0.55, 1.0, 1.25]), look: add(L.haroldSeat, [-0.1, 0.98, 0]), fov: 32 },
    { f: 40, pos: add(L.haroldSeat, [-0.5, 1.0, 1.05]), look: add(L.haroldSeat, [-0.1, 0.98, 0]), fov: 31 },
  ],
  tint: setTint("living", "warm"),
});

const shot10 = (f: number): ShotRender => ({
  // Both laughing, spring sun in the window.
  scene: living("warm", "spring", 478 + f, 2),
  cast: [
    { char: "jake", pose: "sitLaugh", expr: "laugh", position: L.jakeSeat, frame: f, facing: 1 },
    { char: "harold", pose: "sitLaugh", expr: "laugh", position: L.haroldSeat, frame: f, facing: -1 },
  ],
  cam: [
    { f: 0, pos: add(L.table, [0.2, 0.7, 3.0]), look: add(L.table, [0, 0.3, 0]), fov: 38 },
    { f: 22, pos: add(L.table, [0.1, 0.72, 3.4]), look: add(L.table, [0, 0.3, 0]), fov: 38 },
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
      { f: 0, pos: add(P.jakeStand, [1.4, 1.45, 3.4]), look: add(P.jakeStand, [-0.4, 1.4, -0.8]), fov: 40 },
      { f: 50, pos: add(P.jakeStand, [1.1, 1.5, 2.6]), look: add(P.jakeStand, [-0.25, 1.45, -0.6]), fov: 38 },
      { f: 90, pos: add(P.jakeStand, [0.55, 1.5, 1.7]), look: add(P.jakeStand, [0, 1.48, 0]), fov: 34 },
    ],
    tint: setTint("shop", "default"),
  };
};

const shot12 = (f: number): ShotRender => {
  // Gray day. FOR SALE. Neighbour hands Jake the envelope.
  const abs = 590 + f;
  const runT = ramp(f, 0, 16);
  const jakeStop = add(S.yardPath, [0.6, 0, 0.6]);
  const jakePos = f < 16 ? mix(add(S.sidewalk, [-4, 0, 0.4]), jakeStop, runT) : jakeStop;
  return {
    scene: <Street variant="dayGray" frame={abs} porchLight={false} forSale scooter={null} doorOpen={0} />,
    cast: [
      {
        char: "jake",
        pose: f < 16 ? "run" : f > 52 ? "holdEnvelope" : "stand",
        expr: f < 16 ? "surprised" : "sad",
        position: jakePos,
        frame: f,
        facing: 1,
      },
      {
        char: "neighbor",
        pose: f > 40 ? "holdEnvelope" : "stand",
        expr: "sad",
        position: S.neighborStand,
        frame: f,
        facing: -1,
        talking: speaking(abs, 20.11, 21.2) || speaking(abs, 21.35, 22.26),
      },
    ],
    cam: [
      { f: 0, pos: add(S.yardPath, [1.6, 1.8, 7.2]), look: add(S.yardPath, [0.4, 1.1, -1.2]), fov: 44 },
      { f: 40, pos: add(S.yardPath, [1.4, 1.6, 5.6]), look: add(S.yardPath, [0.6, 1.2, -0.4]), fov: 40 },
      { f: 90, pos: add(S.yardPath, [1.3, 1.5, 3.9]), look: add(S.yardPath, [0.9, 1.25, 0.2]), fov: 36 },
    ],
    tint: setTint("street", "dayGray"),
  };
};

const shot13 = (f: number): ShotRender => ({
  // Jake on the porch steps opens the letter.
  scene: <Street variant="dayGray" frame={680 + f} porchLight={false} forSale scooter={null} doorOpen={0} />,
  cast: [{ char: "jake", pose: "sitStepsRead", expr: "sad", position: S.stepSit, frame: f, facing: 0 }],
  cam: [
    { f: 0, pos: add(S.stepSit, [0.9, 0.95, 2.6]), look: add(S.stepSit, [0, 0.8, 0]), fov: 36 },
    { f: 30, pos: add(S.stepSit, [0.7, 0.92, 2.1]), look: add(S.stepSit, [0, 0.8, 0]), fov: 35 },
  ],
  tint: setTint("street", "dayGray"),
});

const shot14 = (f: number): ShotRender => ({
  // FLASHBACK: Harold sneakily picks the pepperoni off his slice.
  scene: living("golden", "golden", 750 + f, 4),
  cast: [
    { char: "harold", pose: "sitPickPepperoni", expr: "sly", position: L.haroldSeat, frame: f, facing: -1 },
    { char: "jake", pose: "sitLaugh", expr: "laugh", position: L.jakeSeat, frame: f, facing: 1 },
  ],
  cam: [
    { f: 0, pos: add(L.haroldSeat, [-0.75, 0.95, 1.7]), look: add(L.haroldSeat, [-0.2, 0.85, 0]), fov: 34 },
    { f: 50, pos: add(L.haroldSeat, [-0.65, 0.92, 1.45]), look: add(L.haroldSeat, [-0.2, 0.85, 0]), fov: 33 },
  ],
  tint: setTint("living", "golden"),
});

const shot15 = (f: number): ShotRender => ({
  // Alone. Lamp off, moonlight. Nobody knocks.
  scene: living("dim", "rain", 800 + f, 0),
  cast: [{ char: "harold", pose: "standWindow", expr: "sad", position: L.windowStand, frame: f, facing: 0 }],
  cam: [
    { f: 0, pos: add(L.table, [-1.4, 1.05, 3.6]), look: add(L.windowStand, [0, 1.15, 0]), fov: 38 },
    { f: 100, pos: add(L.table, [-1.0, 1.15, 2.6]), look: add(L.windowStand, [0, 1.25, 0]), fov: 36 },
  ],
  creep: 0.0015,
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
      { f: 0, pos: add(L.phoneStand, [-0.9, 1.25, 2.1]), look: add(L.phoneStand, [0, 1.2, 0]), fov: 36 },
      { f: 110, pos: add(L.phoneStand, [-0.7, 1.3, 1.6]), look: add(L.phoneStand, [0, 1.3, 0]), fov: 34 },
    ],
    kicks: [sec(33.3) - 900],
    tint: setTint("living", "warm"),
  };
};

const shot17 = (f: number): ShotRender => ({
  // Jake on the steps, crying. "Thank you for 156 Fridays."
  scene: <Street variant="dayGray" frame={1010 + f} porchLight={false} forSale scooter={null} doorOpen={0} />,
  cast: [{ char: "jake", pose: "sitStepsCry", expr: "cry", position: S.stepSit, frame: f, facing: 0 }],
  cam: [
    { f: 0, pos: add(S.stepSit, [0.35, 0.95, 1.75]), look: add(S.stepSit, [0, 0.95, 0]), fov: 34 },
    { f: 90, pos: add(S.stepSit, [0.25, 0.97, 1.3]), look: add(S.stepSit, [0, 0.97, 0]), fov: 32 },
  ],
  creep: 0.0015,
  tint: setTint("street", "dayGray"),
});

const shot18 = (f: number): ShotRender => ({
  // Golden memory: both laughing, slow pull out.
  scene: living("golden", "golden", 1100 + f, 6),
  cast: [
    { char: "jake", pose: "sitLaugh", expr: "laugh", position: L.jakeSeat, frame: f, facing: 1 },
    { char: "harold", pose: "sitLaugh", expr: "laugh", position: L.haroldSeat, frame: f, facing: -1 },
  ],
  cam: [
    { f: 0, pos: add(L.table, [0, 0.55, 2.3]), look: add(L.table, [0, 0.3, 0]), fov: 38 },
    { f: 65, pos: add(L.table, [0, 0.8, 4.0]), look: add(L.table, [0, 0.35, 0]), fov: 38 },
  ],
  creep: 0,
  tint: setTint("living", "golden"),
  bloom: 0.8,
});

const shot19 = (f: number): ShotRender => {
  // Next Friday: two pizzas, a new door, a new friend.
  const abs = 1165 + f;
  const open = ramp(abs, sec(39.85), sec(40.35));
  const jake = add(S.greenPorchTop, [0.6, 0, 0.55]);
  return {
    scene: <Street variant="nightClear" frame={abs} porchLight={false} scooter={null} greenDoorOpen={open} />,
    cast: [
      { char: "jake", pose: abs >= sec(39.2) && abs < sec(39.75) ? "knock" : "holdTwoBoxes", expr: "smile", position: jake, frame: abs - sec(39.2), facing: -1 },
      ...(open > 0.3
        ? [{ char: "oldwoman" as CharId, pose: "doorway" as Pose, expr: (abs > sec(40.8) ? "smile" : "surprised") as Expr, position: add(S.greenDoor, [-0.3, 0, 0.35]), frame: f, facing: 1 as const }]
        : []),
    ],
    cam: [
      { f: 0, pos: add(S.greenPorchTop, [1.4, 1.4, 4.4]), look: add(S.greenPorchTop, [0.2, 1.3, -0.3]), fov: 38 },
      { f: 110, pos: add(S.greenPorchTop, [1.0, 1.45, 3.4]), look: add(S.greenPorchTop, [0.15, 1.35, -0.3]), fov: 36 },
    ],
    tint: setTint("street", "nightClear"),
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
