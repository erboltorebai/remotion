import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import React from "react";
import { AbsoluteFill, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BloomPass } from "./Bloom";
import { CameraRig, CamKey, V3 } from "./camera";
import { Carry, Character, CharId, Expr, Pose } from "./chars";
import { HOME, LEO, LeoRoom, MarthaHome, setTint, Street, STREET } from "./world";
import { drawPhotoDanny } from "./chars/inserts";
import { EndCard } from "./EndCard";
import { Insert } from "./Insert";
import { PhoneScreen, THREADS } from "./PhoneScreen";
import { Subtitles } from "./Subtitles";
import { EVENTS, FPS } from "./timing";


const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const ramp = (f: number, a: number, b: number) => {
  const t = clamp01((f - a) / Math.max(1, b - a));
  return t * t * (3 - 2 * t);
};
const sec = (s: number) => Math.round(s * FPS);
const speaking = (abs: number, a: number, b: number) => abs >= sec(a) && abs <= sec(b);

type Cast = {
  char: CharId;
  pose: Pose;
  expr: Expr;
  position: V3;
  frame: number;
  facing?: 1 | -1 | 0;
  talking?: boolean;
  carry?: Carry;
  seatHeight?: number;
  res?: number;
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

const ShotCanvas: React.FC<{ r: ShotRender; f: number }> = ({ r, f }) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} gl={{ antialias: true }} shadows camera={{ fov: 40, position: [0, 1.6, 6] }}>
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
          seatHeight={c.seatHeight}
          res={c.res ?? null}
          tint={r.tint}
        />
      ))}
      <BloomPass intensity={r.bloom ?? 0.55} width={width} height={height} />
    </ThreeCanvas>
  );
};

const H = HOME as Record<string, V3>;
const LR = LEO as Record<string, V3>;
const S = STREET as Record<string, V3>;

const martha = (pose: Pose, expr: Expr, frame: number, extra: Partial<Cast> = {}): Cast => ({
  char: "martha",
  pose,
  expr,
  position: H.marthaSeat,
  frame,
  facing: 1,
  ...extra,
});
const leoAt = (pose: Pose, expr: Expr, frame: number, extra: Partial<Cast> = {}): Cast => ({
  char: "leo",
  pose,
  expr,
  position: H.guestSeat,
  frame,
  facing: -1,
  ...extra,
});

// s01 0-90: hook, Martha alone typing at night
const shot01 = (f: number): ShotRender => ({
  scene: <MarthaHome variant="night" season="rain" frame={f} phone={null} />,
  cast: [martha("sitPhone", "sad", f, { carry: "phone" })],
  cam: [
    { f: 0, pos: [0.95, 1.5, 3.1], look: [-0.62, 1.0, -0.05], fov: 44 },
    { f: 90, pos: [0.2, 1.32, 2.05], look: [-0.74, 1.06, 0.0], fov: 42 },
  ],
  creep: 0.001,
  tint: setTint("home", "nightLamp"),
});

// s04 232-330: cupcake with one candle, she holds the phone
const shot04 = (f: number): ShotRender => {
  const abs = 232 + f;
  return {
    scene: <MarthaHome variant="night" season="rain" frame={abs} cupcake phone={null} />,
    cast: [martha("sitPhone", "tender", abs, { carry: "phone" })],
    cam: [
      { f: 0, pos: [0.05, 1.38, 2.8], look: [-0.45, 0.98, -0.2], fov: 45 },
      { f: 98, pos: [-0.02, 1.32, 2.4], look: [-0.45, 0.98, -0.2], fov: 44 },
    ],
    creep: 0.0012,
    tint: setTint("home", "nightLamp"),
    bloom: 0.65,
  };
};

// s06 412-463: Year one. Phone dark on the table by the cupcake.
const shot06 = (f: number): ShotRender => {
  const abs = 412 + f;
  return {
    scene: <MarthaHome variant="night" season="rain" frame={abs} cupcake phone={{ lit: false, buzz: 0 }} />,
    cast: [martha("sitListen", "sad", abs)],
    cam: [
      { f: 0, pos: [-0.12, 1.22, 0.85], look: [-0.25, 0.8, 0.0], fov: 40 },
      { f: 51, pos: [-0.18, 1.12, 0.72], look: [-0.25, 0.79, 0.0], fov: 38 },
    ],
    creep: 0.0015,
    tint: setTint("home", "nightLamp"),
    bloom: 0.65,
  };
};

// s08 505-616: Year three. Martha at the window, phone to her chest. Snow.
const shot08 = (f: number): ShotRender => {
  const abs = 505 + f;
  return {
    scene: <MarthaHome variant="night" season="snow" frame={abs} cupcake phone={null} />,
    cast: [{ char: "martha", pose: "standPhoneChest", expr: "sad", position: H.windowStand, frame: abs, facing: 0, carry: "phone" }],
    cam: [
      { f: 0, pos: [0.9, 1.5, 1.0], look: [0.08, 1.38, -2.4], fov: 45 },
      { f: 111, pos: [0.72, 1.47, 0.45], look: [0.08, 1.38, -2.4], fov: 44 },
    ],
    creep: 0.0008,
    tint: setTint("home", "night"),
  };
};

// s09 616-692: Year four. Push in to the phone; it buzzes at f675.
const shot09 = (f: number): ShotRender => {
  const abs = 616 + f;
  const b = abs - EVENTS.buzz;
  const buzz = b >= 0 ? (b < 10 ? 0.55 : 0) + (abs >= 690 ? 1 : 0) : 0;
  return {
    scene: <MarthaHome variant="night" season="rain" frame={abs} cupcake phone={{ lit: abs >= EVENTS.buzz, buzz }} />,
    cast: [martha("sitListen", abs >= EVENTS.buzz + 4 ? "surprised" : "sad", abs)],
    cam: [
      { f: 0, pos: [0.4, 1.32, 1.95], look: [-0.42, 0.95, -0.05], fov: 42 },
      { f: 50, pos: [-0.16, 1.16, 0.82], look: [-0.27, 0.8, 0.08], fov: 38 },
    ],
    kicks: [EVENTS.buzz - 616],
    creep: 0.0012,
    tint: setTint("home", abs >= EVENTS.buzz ? "phoneGlow" : "nightLamp"),
    bloom: 0.7,
  };
};

// s11 745-810: CU Martha, shaking, raises the phone to her ear at f782
const shot11 = (f: number): ShotRender => {
  const abs = 745 + f;
  return {
    scene: <MarthaHome variant="night" season="rain" frame={abs} cupcake phone={null} />,
    cast: [martha("sitPhoneShake", abs < 772 ? "shock" : "teary", abs - (EVENTS.raiseToEar - 37), { carry: "phone", res: 3 })],
    cam: [
      { f: 0, pos: [0.52, 1.32, 1.4], look: [-0.75, 1.13, -0.05], fov: 40 },
      { f: 65, pos: [0.44, 1.3, 1.22], look: [-0.75, 1.14, -0.05], fov: 39 },
    ],
    creep: 0.0015,
    tint: setTint("home", "phoneGlow"),
  };
};

// s12 810-901: reveal Leo on his bed edge, phone at his ear
const shot12 = (f: number): ShotRender => {
  const abs = 810 + f;
  return {
    scene: <LeoRoom variant="night" frame={abs} />,
    cast: [
      {
        char: "leo",
        pose: "sitBedPhone",
        expr: "nervous",
        position: LR.bedSit,
        frame: abs,
        facing: 0,
        talking: speaking(abs, 27.33, 29.82),
        carry: "phone",
        seatHeight: 0.5,
      },
    ],
    cam: [
      { f: 0, pos: [0.35, 1.25, 2.4], look: [-0.85, 1.1, -1.6], fov: 46 },
      { f: 91, pos: [-0.15, 1.08, 1.5], look: [-0.85, 1.1, -1.6], fov: 44 },
    ],
    creep: 0.0008,
    tint: setTint("leo", "night"),
    bloom: 0.65,
  };
};

// s14 945-1042: foster memory, little Leo alone at a bare table
const shot14 = (f: number): ShotRender => {
  const abs = 945 + f;
  return {
    scene: <LeoRoom variant="foster" frame={abs} />,
    cast: [{ char: "leokid", pose: "sitAloneTable", expr: "sad", position: LR.kidSeat, frame: abs, facing: 1, seatHeight: 0.32 }],
    cam: [
      { f: 0, pos: [0.12, 0.95, 1.3], look: [-0.1, 0.68, -0.8], fov: 42 },
      { f: 97, pos: [0.3, 1.25, 3.0], look: [-0.1, 0.72, -0.8], fov: 42 },
    ],
    creep: 0,
    tint: setTint("leo", "foster"),
    bloom: 0.4,
  };
};

// s15 1042-1088: CU Leo, head bowed, tears
const shot15 = (f: number): ShotRender => {
  const abs = 1042 + f;
  return {
    scene: <LeoRoom variant="night" frame={abs} />,
    cast: [
      {
        char: "leo",
        pose: "sitBedPhoneCry",
        expr: "cry",
        position: LR.bedSit,
        frame: abs,
        facing: 0,
        talking: speaking(abs, 34.99, 35.54),
        carry: "phone",
        seatHeight: 0.5,
        res: 3,
      },
    ],
    cam: [
      { f: 0, pos: [-0.55, 1.16, 0.75], look: [-0.95, 1.02, -1.4], fov: 42 },
      { f: 46, pos: [-0.6, 1.14, 0.55], look: [-0.95, 1.02, -1.4], fov: 41 },
    ],
    creep: 0.0018,
    tint: setTint("leo", "night"),
    bloom: 0.6,
  };
};

// s16 1088-1135: CU Martha, hand over mouth, tears
const shot16 = (f: number): ShotRender => {
  const abs = 1088 + f;
  return {
    scene: <MarthaHome variant="night" season="rain" frame={abs} cupcake phone={null} />,
    cast: [martha("sitHandMouth", "teary", abs, { carry: "phone", res: 3 })],
    cam: [
      { f: 0, pos: [0.48, 1.3, 1.32], look: [-0.75, 1.13, -0.05], fov: 40 },
      { f: 47, pos: [0.42, 1.29, 1.16], look: [-0.75, 1.14, -0.05], fov: 39 },
    ],
    creep: 0.0018,
    tint: setTint("home", "nightLamp"),
  };
};

// s17 1135-1172: golden Sunday, Martha opens the green door to Leo with flowers
const shot17 = (f: number): ShotRender => {
  const abs = 1135 + f;
  const open = ramp(abs, EVENTS.doorOpen, EVENTS.doorOpen + 12);
  return {
    scene: <Street variant="golden" frame={abs} porchLight={false} scooter={null} greenDoorOpen={open} />,
    cast: [
      { char: "leo", pose: "standFlowers", expr: "hopeful", position: [14.5, S.greenPorchTop[1], 1.3], frame: abs, facing: -1, carry: "flowers" },
      ...(open > 0.3
        ? [{ char: "martha" as CharId, pose: "doorway" as Pose, expr: (abs > 1156 ? "smile" : "surprised") as Expr, position: [13.62, S.greenDoor[1], 0.02] as V3, frame: abs, facing: 0 as const }]
        : []),
    ],
    cam: [
      { f: 0, pos: [16.2, 1.85, 7.0], look: [14.1, 1.6, 0.6], fov: 45 },
      { f: 37, pos: [15.6, 1.75, 5.2], look: [14.05, 1.6, 0.6], fov: 44 },
    ],
    tint: setTint("street", "golden"),
    bloom: 0.6,
  };
};

// s18 1172-1205: dinner for two, golden
const shot18 = (f: number): ShotRender => {
  const abs = 1172 + f;
  return {
    scene: <MarthaHome variant="golden" season="golden" frame={abs} dinner phone={null} />,
    cast: [martha("sitLaugh", "laugh", abs), leoAt("sitEat", "smile", abs)],
    cam: [
      { f: 0, pos: [1.75, 1.5, 3.3], look: [-0.25, 0.98, -0.15], fov: 46 },
      { f: 33, pos: [1.55, 1.46, 2.95], look: [-0.25, 0.98, -0.15], fov: 45 },
    ],
    tint: setTint("home", "golden"),
    bloom: 0.6,
  };
};

// s19 1205-1298: two cakes. Wide, then "One for Danny" CU at f1270
const shot19 = (f: number): ShotRender => {
  const abs = 1205 + f;
  const cu = abs >= 1270;
  return {
    scene: <MarthaHome variant="warmNight" season="clear" frame={abs} cakes dannyPhoto phone={null} />,
    cast: [martha("sitTender", "tender", abs), leoAt("sitListen", "smile", abs)],
    cam: cu
      ? [
          { f: 65, pos: [-0.22, 1.32, 1.0], look: [-0.3, 0.86, -0.06], fov: 40 },
          { f: 93, pos: [-0.24, 1.26, 0.86], look: [-0.3, 0.86, -0.06], fov: 39 },
        ]
      : [
          { f: 0, pos: [1.85, 1.58, 3.6], look: [-0.15, 0.98, -0.15], fov: 46 },
          { f: 65, pos: [1.6, 1.5, 3.1], look: [-0.15, 0.98, -0.15], fov: 45 },
        ],
    creep: cu ? 0 : 0.0008,
    tint: setTint("home", "warmNight"),
    bloom: 0.75,
  };
};

// s20 1298-1335: "and one for Leo": Leo blows his candles
const shot20 = (f: number): ShotRender => {
  const abs = 1298 + f;
  return {
    scene: <MarthaHome variant="warmNight" season="clear" frame={abs} cakes dannyPhoto candlesLit={abs < EVENTS.candlesBlow} phone={null} />,
    cast: [martha("sitTender", "tender", abs), leoAt("blowCandles", "smile", abs - (EVENTS.candlesBlow - 12), { res: 3 })],
    cam: [
      { f: 0, pos: [-0.75, 1.42, 2.55], look: [0.22, 1.0, 0], fov: 42 },
      { f: 37, pos: [-0.68, 1.38, 2.3], look: [0.22, 1.0, 0], fov: 41 },
    ],
    tint: setTint("home", "candle"),
    bloom: 0.75,
  };
};

// s21 1335-1425: end card over the warm table
const shot21 = (f: number): ShotRender => {
  const abs = 1335 + f;
  return {
    scene: <MarthaHome variant="warmNight" season="clear" frame={abs} cakes dannyPhoto candlesLit={false} phone={null} />,
    cast: [martha("sitLaugh", "laugh", abs), leoAt("sitLaugh", "laugh", abs)],
    cam: [
      { f: 0, pos: [1.7, 1.52, 3.35], look: [-0.05, 1.0, -0.15], fov: 46 },
      { f: 90, pos: [1.95, 1.64, 3.95], look: [-0.1, 1.05, -0.15], fov: 46 },
    ],
    creep: 0,
    tint: setTint("home", "warmNight"),
    bloom: 0.75,
  };
};

type Def = { from: number; to: number; render: (f: number) => ShotRender; filter?: string; fadeIn?: number };
const DEFS: Def[] = [
  { from: 0, to: 90, render: shot01 },
  { from: 232, to: 330, render: shot04 },
  { from: 412, to: 463, render: shot06 },
  { from: 505, to: 616, render: shot08 },
  { from: 616, to: 692, render: shot09 },
  { from: 745, to: 810, render: shot11 },
  { from: 810, to: 901, render: shot12 },
  { from: 945, to: 1042, render: shot14, filter: "saturate(0.45) sepia(0.18) contrast(0.92) brightness(1.04)", fadeIn: 10 },
  { from: 1042, to: 1088, render: shot15 },
  { from: 1088, to: 1135, render: shot16 },
  { from: 1135, to: 1172, render: shot17 },
  { from: 1172, to: 1205, render: shot18 },
  { from: 1205, to: 1298, render: shot19 },
  { from: 1298, to: 1335, render: shot20 },
  { from: 1335, to: 1425, render: shot21 },
];

const ShotLayer: React.FC<{ def: Def }> = ({ def }) => {
  const f = useCurrentFrame();
  const r = def.render(f);
  const opacity = def.fadeIn ? clamp01(f / def.fadeIn) : 1;
  return (
    <AbsoluteFill style={{ opacity, filter: def.filter }}>
      <ShotCanvas r={r} f={f} />
    </AbsoluteFill>
  );
};

// 2D layers: phone screens and the photo insert (local frame f)
type Layer = { from: number; to: number; el: (f: number) => React.ReactNode; noSubs?: boolean };
const LAYERS: Layer[] = [
  {
    from: 90,
    to: 155,
    el: (f) => (
      <PhoneScreen
        frame={f}
        duration={65}
        fps={FPS}
        owner="martha"
        contact="Danny 💙"
        avatar="D"
        clock="11:58"
        items={THREADS.hook(EVENTS.dotsAppear - 90)}
        zoom={[1.0, 1.16]}
        focusY={260}
      />
    ),
  },
  {
    from: 155,
    to: 232,
    el: (f) => (
      <Insert frame={f} duration={77} draw={(ctx, w, h) => drawPhotoDanny(ctx, w, h)} drawKey="danny" cw={560} ch={700} background="#1d1620" fromScale={1.0} toScale={1.14} rotate={-2.5} drift={[0, -30]} vignette={0.7} />
    ),
  },
  {
    from: 330,
    to: 412,
    noSubs: true,
    el: (f) => (
      <PhoneScreen
        frame={f}
        duration={82}
        fps={FPS}
        owner="martha"
        contact="Danny 💙"
        avatar="D"
        clock="11:42"
        items={THREADS.first(EVENTS.send1 - 330, EVENTS.send2 - 330)}
        typing={[
          { text: "Happy birthday, sweetheart.", from: 5, to: 36, sendAt: EVENTS.send1 - 330 },
          { text: "I miss you. ❤️", from: 42, to: 66, sendAt: EVENTS.send2 - 330 },
        ]}
        zoom={[1.04, 1.1]}
        focusY={40}
      />
    ),
  },
  {
    from: 463,
    to: 505,
    el: (f) => (
      <PhoneScreen frame={f} duration={42} fps={FPS} owner="martha" contact="Danny 💙" avatar="D" clock="11:51" items={THREADS.year2()} zoom={[1.02, 1.1]} focusY={140} />
    ),
  },
  {
    from: 692,
    to: 745,
    noSubs: true,
    el: (f) => (
      <PhoneScreen
        frame={f}
        duration={53}
        fps={FPS}
        owner="martha"
        contact="Danny 💙"
        avatar="D"
        clock="12:03"
        items={THREADS.reply(EVENTS.thanksPop - 692)}
        zoom={[1.06, 1.3]}
        focusY={330}
        shake={interpolate(f, [EVENTS.thanksPop - 692 + 4, 50], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
        lightUp={EVENTS.thanksPop - 692}
      />
    ),
  },
  {
    from: 901,
    to: 945,
    el: (f) => (
      <PhoneScreen frame={f} duration={44} fps={FPS} owner="leo" contact="(555) 014-2283" avatar="?" clock="12:07" items={THREADS.leo()} scroll={[2, 40, 0, 300]} zoom={[1.04, 1.1]} />
    ),
  },
];

export const WrongVideo: React.FC<{ music: boolean }> = ({ music }) => {
  const frame = useCurrentFrame();
  const flashes = [EVENTS.flash1, EVENTS.flashWarm];
  const noSubs = LAYERS.some((l) => l.noSubs && frame >= l.from && frame < l.to);
  const onPhone = LAYERS.some((l) => l.from !== 155 && frame >= l.from && frame < l.to);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {DEFS.map((d) => (
        <Sequence key={d.from} from={d.from} durationInFrames={d.to - d.from} layout="none">
          <ShotLayer def={d} />
        </Sequence>
      ))}
      {LAYERS.map((l) => (
        <Sequence key={l.from} from={l.from} durationInFrames={l.to - l.from}>
          <LayerHost render={l.el} />
        </Sequence>
      ))}
      <AbsoluteFill
        style={{
          background: "radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 55%, rgba(8,4,16,0.42) 100%)",
          pointerEvents: "none",
        }}
      />
      {flashes.map((fl) => {
        const o = interpolate(frame, [fl - 2, fl, fl + 9], [0, 0.95, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        return o > 0 ? <AbsoluteFill key={fl} style={{ backgroundColor: "#fff8ea", opacity: o }} /> : null;
      })}
      {noSubs ? null : <Subtitles hideAfter={44.4} top={onPhone ? 96 : 1230} />}
      <Sequence from={1335}>
        <EndCard />
      </Sequence>
      <Audio src={staticFile(music ? "audio/mix_music.wav" : "audio/mix_nomusic.wav")} />
    </AbsoluteFill>
  );
};

const LayerHost: React.FC<{ render: (f: number) => React.ReactNode }> = ({ render }) => {
  const f = useCurrentFrame();
  return <>{render(f)}</>;
};
