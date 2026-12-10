import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import React from "react";
import { AbsoluteFill, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BloomPass } from "./Bloom";
import { CameraRig, CamKey, V3 } from "./camera";
import { Character, CharacterProps } from "./chars";
import { aptPoliceTint, Apartment, APT, Bank, BANK, BankStreet, BANKST, Lemon, Office, OFFICE, PoliceRoom, POLICE, setTint } from "./world";
import { EndCard } from "./EndCard";
import { CctvOverlay, DKGraph, InkPaper, NewsTV, PolaroidInsert } from "./Inserts2D";
import { Subtitles } from "./Subtitles";
import { EVENTS, FPS } from "./timing";


const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const sec = (s: number) => Math.round(s * FPS);
const speaking = (abs: number, a: number, b: number) => abs >= sec(a) && abs <= sec(b);

type Cast = Omit<CharacterProps, "tint">;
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
        <Character key={i} {...c} tint={r.tint} />
      ))}
      <BloomPass intensity={r.bloom ?? 0.55} width={width} height={height} />
    </ThreeCanvas>
  );
};

const PO = POLICE as Record<string, V3>;
const OF = OFFICE as Record<string, V3>;
const AP = APT as Record<string, V3>;
const BK = BANK as Record<string, V3>;
const BS = BANKST as Record<string, V3>;
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const T_APT = setTint("apartment", "day");
const T_BANK = setTint("bank", "bank1");
const T_CCTV = setTint("bank", "cctv");
const T_ST = setTint("bankStreet", "bank1");
const CCTV_LOOK = add(BK.lobbyStand, [0, 1.2, 0]);
const MIRROR_STAND: V3 = [-2.1, 0, -1.15];

// s01 0-56: struts into the bank
const shot01 = (f: number): ShotRender => {
  const t = clamp01(f / 56);
  const pos = t < 0.75 ? lerp3(BK.entrance, [-0.9, 0, 1.6], t / 0.75) : lerp3([-0.9, 0, 1.6], [-1.5, 0, 1.0], (t - 0.75) / 0.25);
  return {
    scene: <Bank variant="bank1" frame={f} />,
    cast: [{ char: "wheeler", pose: "strut", expr: "smug", position: pos, frame: f, facing: 1, sheen: 0.6 }],
    cam: [
      { f: 0, pos: [-1.7, 1.45, -0.9], look: [-0.2, 1.3, 4.6], fov: 45 },
      { f: 56, pos: [-1.5, 1.42, -0.5], look: [-0.6, 1.3, 3.0], fov: 45 },
    ],
    tint: T_BANK,
  };
};

// CCTV POV (s02 56-100, s16 925-972, also on the TV news)
const cctvShot = (abs: number, pose: "lookUpCam" | "thumbsUp", poseFrame: number): ShotRender => ({
  scene: <Bank variant="bank1" frame={abs} />,
  cast: [{ char: "wheeler", pose, expr: pose === "thumbsUp" ? "laugh" : "smug", position: BK.lobbyStand, frame: poseFrame, facing: 0, sheen: 0.6 }],
  cam: [
    { f: 0, pos: BK.cctv, look: CCTV_LOOK, fov: 58 },
    { f: 60, pos: BK.cctv, look: CCTV_LOOK, fov: 52 },
  ],
  creep: 0,
  tint: T_CCTV,
});

// s03+s04 100-206: face CU, no mask; juice drips and stings
const shot03 = (f: number): ShotRender => {
  const abs = 100 + f;
  const sting = abs >= 178;
  return {
    scene: <Bank variant="bank1" frame={abs} />,
    cast: [
      {
        char: "wheeler",
        pose: "lookUpCam",
        expr: sting ? "squint" : "smug",
        position: BK.lobbyStand,
        frame: abs,
        facing: 0,
        sheen: 0.85,
        drip: abs < EVENTS.dripStart ? null : clamp01((abs - EVENTS.dripStart) / 40),
        res: 3,
      },
    ],
    cam: [
      { f: 0, pos: [-3.0, 1.55, 2.3], look: add(BK.lobbyStand, [0, 1.38, 0]), fov: 38 },
      { f: 106, pos: [-3.08, 1.55, 1.75], look: add(BK.lobbyStand, [0, 1.42, 0]), fov: 36 },
    ],
    kicks: [178 - 100],
    tint: T_BANK,
  };
};

// s05 206-262: squeezes and rubs lemon on his face
const shot05 = (f: number): ShotRender => {
  const abs = 206 + f;
  const rub = abs >= 236;
  return {
    scene: <Apartment variant="day" frame={abs} />,
    cast: [{ char: "wheeler", pose: rub ? "rubFace" : "squeezeLemon", expr: "smug", position: AP.cookStand, frame: rub ? abs - 236 : abs - 208, facing: 0, carry: rub ? "lemonHalves" : null, sheen: rub ? 0.6 : 0.3, res: 3 }],
    cam: [
      { f: 0, pos: [-1.5, 1.62, 2.1], look: [-1.65, 1.3, -1.1], fov: 40 },
      { f: 56, pos: [-1.55, 1.6, 1.8], look: [-1.65, 1.32, -1.1], fov: 40 },
    ],
    tint: setTint("apartment", "kitchen"),
  };
};

// s06 262-340: "he had a theory" - holds up the lemon
const shot06 = (f: number): ShotRender => {
  const abs = 262 + f;
  const up = abs >= EVENTS.ideaDing;
  return {
    scene: <Apartment variant="day" frame={abs} />,
    cast: [{ char: "wheeler", pose: up ? "holdUpLemon" : "stand", expr: up ? "genius" : "smug", position: AP.cookStand, frame: up ? abs - EVENTS.ideaDing : abs, facing: 0, carry: up ? null : "lemon", sheen: 0.4 }],
    cam: [
      { f: 0, pos: [-1.55, 1.6, 1.8], look: [-1.65, 1.42, -1.3], fov: 40 },
      { f: 78, pos: [-1.6, 1.55, 1.2], look: [-1.65, 1.45, -1.3], fov: 40 },
    ],
    tint: setTint("apartment", "kitchen"),
  };
};

// s08 414-523: mirror; "cameras can't see you" -> fantasy fade at f482
const shot08 = (f: number): ShotRender => {
  const abs = 414 + f;
  const fade = abs < EVENTS.invisible ? 1 : 1 - 0.78 * smooth((abs - EVENTS.invisible) / 8);
  if (abs < 470) {
    return {
      scene: <Apartment variant="day" frame={abs} mirrorCam />,
      cast: [{ char: "wheeler", pose: "rubFace", expr: "smug", position: MIRROR_STAND, frame: abs, facing: 0, carry: "lemonHalves", sheen: 0.7, res: 3 }],
      cam: [
        { f: 0, pos: [-3.45, 1.55, -1.15], look: [-2.0, 1.35, -1.15], fov: 56 },
        { f: 56, pos: [-3.42, 1.55, -1.15], look: [-2.0, 1.38, -1.15], fov: 52 },
      ],
      tint: setTint("apartment", "mirror"),
    };
  }
  return {
    scene: <Apartment variant="day" frame={abs} />,
    cast: [{ char: "wheeler", pose: "holdUpLemon", expr: "genius", position: MIRROR_STAND, frame: abs - 470, facing: -1, sheen: 0.7, opacity: fade }],
    cam: [
      { f: 56, pos: [-0.9, 1.5, 1.5], look: [-2.1, 1.25, -1.15], fov: 44 },
      { f: 109, pos: [-1.05, 1.48, 1.2], look: [-2.1, 1.28, -1.15], fov: 43 },
    ],
    tint: setTint("apartment", "mirror"),
    bloom: 0.7,
  };
};

// s09 523-560: picks up the Polaroid camera
const shot09 = (f: number): ShotRender => {
  const abs = 523 + f;
  return {
    scene: <Apartment variant="day" frame={abs} />,
    cast: [{ char: "wheeler", pose: "stand", expr: "genius", position: AP.selfieStand, frame: abs, facing: 0, carry: "polaroidCam", sheen: 0.5 }],
    cam: [
      { f: 0, pos: [0.25, 1.45, 2.3], look: [0.4, 1.3, -0.4], fov: 42 },
      { f: 37, pos: [0.3, 1.43, 2.0], look: [0.4, 1.3, -0.4], fov: 42 },
    ],
    tint: T_APT,
  };
};

// s10 560-618: selfie, flash at pose frame 50 = f610
const shot10 = (f: number): ShotRender => {
  const abs = 560 + f;
  return {
    scene: <Apartment variant="day" frame={abs} />,
    cast: [{ char: "wheeler", pose: "selfie", expr: "smug", position: AP.selfieStand, frame: abs - 560, facing: 0, sheen: 0.5, res: 3 }],
    cam: [
      { f: 0, pos: [0.45, 1.25, 1.75], look: [0.55, 1.6, -0.4], fov: 50 },
      { f: 58, pos: [0.45, 1.27, 1.55], look: [0.55, 1.6, -0.4], fov: 48 },
    ],
    tint: T_APT,
    bloom: 0.75,
  };
};

// s12 695-770: side angle replay: camera pointed at the ceiling
const shot12 = (f: number): ShotRender => {
  const abs = 695 + f;
  return {
    scene: <Apartment variant="day" frame={abs} />,
    cast: [{ char: "wheeler", pose: "selfie", expr: "smug", position: AP.selfieStand, frame: Math.min(44, 20 + f), facing: 1, sheen: 0.5 }],
    cam: [
      { f: 0, pos: [0.75, 1.3, 2.7], look: [0.7, 1.62, -0.4], fov: 48 },
      { f: EVENTS.badAim - 695 - 6, pos: [0.75, 1.32, 2.6], look: [0.7, 1.62, -0.4], fov: 48 },
      { f: EVENTS.badAim - 695 + 4, pos: [0.7, 1.45, 1.7], look: [0.62, 1.75, -0.4], fov: 42 },
      { f: 75, pos: [0.7, 1.47, 1.55], look: [0.62, 1.78, -0.4], fov: 41 },
    ],
    kicks: [EVENTS.badAim - 695],
    tint: T_APT,
  };
};

// s13 770-800: happy shrug
const shot13 = (f: number): ShotRender => {
  const abs = 770 + f;
  return {
    scene: <Apartment variant="day" frame={abs} />,
    cast: [{ char: "wheeler", pose: "shrug", expr: "smile", position: AP.selfieStand, frame: abs - EVENTS.shrug, facing: 0, sheen: 0.5, res: 3 }],
    cam: [
      { f: 0, pos: [0.45, 1.42, 1.95], look: [0.35, 1.22, -0.4], fov: 40 },
      { f: 30, pos: [0.45, 1.42, 1.75], look: [0.35, 1.24, -0.4], fov: 40 },
    ],
    tint: T_APT,
  };
};

// s14 800-862: Pittsburgh street, struts to the bank
const shot14 = (f: number): ShotRender => {
  const abs = 800 + f;
  const pos = lerp3([3.9, 0, 3.0], BS.walkTo, clamp01(f / 62));
  return {
    scene: <BankStreet variant="bank1" frame={abs} />,
    cast: [{ char: "wheeler", pose: "strut", expr: "smug", position: pos, frame: f, facing: -1, sheen: 0.5 }],
    cam: [
      { f: 0, pos: [-4.6, 1.35, 6.6], look: [9, 3.4, -0.5], fov: 46 },
      { f: 62, pos: [-4.3, 1.35, 6.4], look: [9, 3.4, -0.5], fov: 46 },
    ],
    tint: T_ST,
  };
};

// s15 862-925: low angle, looks straight up at the security camera
const shot15 = (f: number): ShotRender => {
  const abs = 862 + f;
  return {
    scene: <Bank variant="bank1" frame={abs} />,
    cast: [{ char: "wheeler", pose: "lookUpCam", expr: "smug", position: BK.lobbyStand, frame: abs, facing: -1, sheen: 0.6 }],
    cam: [
      { f: 0, pos: [-3.4, 0.32, 2.05], look: [-3.8, 1.55, -1.05], fov: 52 },
      { f: 63, pos: [-3.38, 0.34, 1.85], look: [-3.8, 1.57, -1.05], fov: 50 },
    ],
    tint: T_BANK,
  };
};

// s17 972-1022: second bank, skips out with the money bag
const shot17 = (f: number): ShotRender => {
  const abs = 972 + f;
  const t = clamp01(f / 50);
  const pos = lerp3([0, 0.45, 0.9], [-1.6, 0, 3.4], t);
  pos[1] = 0.45 * (1 - smooth(t * 1.6));
  return {
    scene: <BankStreet variant="bank2" frame={abs} />,
    cast: [{ char: "wheeler", pose: "skipBag", expr: "laugh", position: pos, frame: f, facing: 1, carry: "moneyBag", sheen: 0.5 }],
    cam: [
      { f: 0, pos: [-3.6, 1.35, 6.4], look: [-0.3, 1.5, 1.4], fov: 46 },
      { f: 50, pos: [-3.8, 1.3, 6.6], look: [-0.8, 1.2, 2.2], fov: 46 },
    ],
    tint: setTint("bankStreet", "bank2"),
  };
};

// s19 1110-1163: night arrest, cops walk him out
const shot19 = (f: number): ShotRender => {
  const abs = 1110 + f;
  const z = -2.5 - 1.8 * clamp01(f / 53);
  return {
    scene: <Apartment variant="night" frame={abs} policeLights />,
    cast: [
      { char: "cop2", pose: "walk", expr: "neutral", position: [1.0, 0, z + 0.3], frame: f + 7, facing: -1 },
      { char: "wheeler", pose: "escorted", expr: "confused", position: [0.35, 0, z], frame: f, facing: -1, sheen: 0.3 },
      { char: "cop", pose: "escort", expr: "neutral", position: [0.35, 0, z + 0.75], frame: f, facing: -1 },
    ],
    cam: [
      { f: 0, pos: [-4.5, 1.5, -4.6], look: [0.35, 1.15, -3.6], fov: 44 },
      { f: 53, pos: [-4.3, 1.5, -5.0], look: [0.35, 1.15, -4.0], fov: 44 },
    ],
    tint: aptPoliceTint(abs),
  };
};
const T_POLICE = setTint("police", "normal");
const T_SPOT = setTint("police", "spotlight");
const T_OFFICE = setTint("office");

// s20 1163-1262: detective plays the tape; jaw drop at f1230
const shot20 = (f: number): ShotRender => {
  const abs = 1163 + f;
  const tvOn = abs >= EVENTS.vcrPlay;
  if (abs < EVENTS.jawDrop) {
    return {
      scene: <PoliceRoom frame={abs} tvOn={tvOn} />,
      cast: [
        { char: "detective", pose: "pointRemote", expr: "neutral", position: PO.detectiveStand, frame: abs - (EVENTS.vcrPlay - 12), facing: 1, carry: "remote" },
        { char: "wheeler", pose: "sitWatch", expr: "smug", position: PO.suspectSeat, frame: abs, facing: 1, seatHeight: 0.47, sheen: 0.35 },
      ],
      cam: [
        { f: 0, pos: [-0.25, 1.5, 4.6], look: [-0.15, 1.05, -0.3], fov: 47 },
        { f: 67, pos: [-0.25, 1.46, 4.15], look: [-0.15, 1.05, -0.3], fov: 47 },
      ],
      tint: T_POLICE,
    };
  }
  return {
    scene: <PoliceRoom frame={abs} tvOn />,
    cast: [{ char: "wheeler", pose: "jawDrop", expr: "amazed", position: PO.suspectSeat, frame: abs - EVENTS.jawDrop, facing: 1, seatHeight: 0.47, sheen: 0.35, res: 3 }],
    cam: [
      { f: 67, pos: [-0.65, 1.25, 2.1], look: [0.4, 1.08, -0.45], fov: 42 },
      { f: 99, pos: [-0.55, 1.22, 1.8], look: [0.4, 1.08, -0.45], fov: 42 },
    ],
    tint: T_POLICE,
    bloom: 0.6,
  };
};

// s21 1262-1330: "But... I wore the juice!"
const shot21 = (f: number): ShotRender => {
  const abs = 1262 + f;
  return {
    scene: <PoliceRoom frame={abs} tvOn />,
    cast: [
      {
        char: "wheeler",
        pose: "outraged",
        expr: "outraged",
        position: PO.suspectSeat,
        frame: abs - 1272,
        facing: 0,
        seatHeight: 0.47,
        talking: speaking(abs, 42.35, 44.1),
        sheen: 0.7,
        res: 3,
      },
    ],
    cam: [
      { f: 0, pos: [0, 1.28, 1.9], look: [0, 1.1, -0.62], fov: 43 },
      { f: 68, pos: [0, 1.24, 1.55], look: [0, 1.1, -0.62], fov: 41 },
    ],
    kicks: [EVENTS.juiceKick - 1262],
    tint: T_POLICE,
  };
};

// s22 1330-1415: scientists read the story
const shot22 = (f: number): ShotRender => {
  const abs = 1330 + f;
  return {
    scene: <Office frame={abs} />,
    cast: [
      { char: "kruger", pose: "readPaper", expr: "laugh", position: OF.readStand, frame: abs, facing: 1, carry: "newspaper", talking: abs < 1395 },
      { char: "dunning", pose: abs < 1385 ? "sitLaugh" : "sitListen", expr: abs < 1385 ? "laugh" : "neutral", position: OF.deskSeat, frame: abs, facing: 0, seatHeight: 0.5, frontOffset: 0 },
    ],
    cam: [
      { f: 0, pos: [1.05, 1.45, 2.3], look: [1.1, 1.12, -1.6], fov: 42 },
      { f: 85, pos: [1.05, 1.42, 1.95], look: [1.1, 1.12, -1.6], fov: 42 },
    ],
    tint: T_OFFICE,
  };
};

// s24 1565-1628: proud at the board
const shot24 = (f: number): ShotRender => {
  const abs = 1565 + f;
  return {
    scene: <Office frame={abs} />,
    cast: [
      { char: "dunning", pose: "pointBoard", expr: "smile", position: OF.boardStand1, frame: abs - 1565, facing: 1, carry: "chalk" },
      { char: "kruger", pose: "proud", expr: "smile", position: OF.boardStand2, frame: abs, facing: -1 },
    ],
    cam: [
      { f: 0, pos: [-0.72, 1.45, 3.55], look: [-0.72, 1.38, -2.145], fov: 47 },
      { f: 63, pos: [-0.72, 1.45, 3.25], look: [-0.72, 1.38, -2.145], fov: 47 },
    ],
    tint: T_OFFICE,
  };
};

// s25+s26 1628-1785: the lemon in the spotlight, then the end card
const shot25 = (f: number): ShotRender => {
  const abs = 1628 + f;
  const glint = abs >= 1690 ? 1 - smooth((abs - 1690) / 18) : 0;
  const end = abs >= EVENTS.endCard;
  return {
    scene: (
      <>
        <PoliceRoom frame={abs} spotlight />
        <Lemon p={PO.tableTop} rotY={0.2 + abs * 0.002} glint={glint} glintSpin={abs * 0.03} />
      </>
    ),
    cast: [],
    cam: end
      ? [
          { f: 67, pos: [0, 1.3, 1.05], look: [0, 0.92, 0.04], fov: 34 },
          { f: 157, pos: [0, 1.32, 1.12], look: [0, 0.92, 0.04], fov: 34 },
        ]
      : [
          { f: 0, pos: [0, 0.94, 0.62], look: [0, 0.79, 0.04], fov: 30 },
          { f: 67, pos: [0, 0.89, 0.4], look: [0, 0.79, 0.04], fov: 30 },
        ],
    creep: 0,
    tint: T_SPOT,
    bloom: 0.7,
  };
};

type Def = { from: number; to: number; render: (f: number) => ShotRender; cctv?: string };
const DEFS: Def[] = [
  { from: 0, to: 56, render: shot01 },
  { from: 56, to: 100, render: (f) => cctvShot(56 + f, "lookUpCam", 56 + f), cctv: "CAM 02" },
  { from: 100, to: 206, render: shot03 },
  { from: 206, to: 262, render: shot05 },
  { from: 262, to: 340, render: shot06 },
  { from: 414, to: 523, render: shot08 },
  { from: 523, to: 560, render: shot09 },
  { from: 560, to: 618, render: shot10 },
  { from: 695, to: 770, render: shot12 },
  { from: 770, to: 800, render: shot13 },
  { from: 800, to: 862, render: shot14 },
  { from: 862, to: 925, render: shot15 },
  { from: 925, to: 972, render: (f) => cctvShot(925 + f, "thumbsUp", 925 + f - EVENTS.thumbsUp), cctv: "CAM 02" },
  { from: 972, to: 1022, render: shot17 },
  { from: 1110, to: 1163, render: shot19 },
  { from: 1163, to: 1262, render: shot20 },
  { from: 1262, to: 1330, render: shot21 },
  { from: 1330, to: 1415, render: shot22 },
  { from: 1565, to: 1628, render: shot24 },
  { from: 1628, to: 1785, render: shot25 },
];

const ShotLayer: React.FC<{ def: Def }> = ({ def }) => {
  const f = useCurrentFrame();
  const canvas = <ShotCanvas r={def.render(f)} f={f} />;
  return def.cctv ? (
    <CctvOverlay frame={f} absFrame={def.from + f} cam={def.cctv}>
      {canvas}
    </CctvOverlay>
  ) : (
    <AbsoluteFill>{canvas}</AbsoluteFill>
  );
};

type Layer = { from: number; to: number; el: (f: number) => React.ReactNode; subsTop?: number };
const LAYERS: Layer[] = [
  { from: 340, to: 414, el: (f) => <InkPaper frame={f} revealAt={EVENTS.inkReveal - 340} />, subsTop: 1110 },
  { from: 618, to: 695, el: (f) => <PolaroidInsert frame={f} developFrom={EVENTS.photoDevelop - 618} fps={FPS} />, subsTop: 1400 },
  { from: 1022, to: 1110, el: (f) => <NewsTV frame={f} screen={<NewsScreen f={f} />} />, subsTop: 1400 },
  { from: 1415, to: 1565, el: (f) => <DKGraph frame={f} drawFrom={EVENTS.graphDraw - 1415} peakAt={EVENTS.graphPeak - 1415} fps={FPS} />, subsTop: 1420 },
];

export const RobberVideo: React.FC<{ music: boolean }> = ({ music }) => {
  const frame = useCurrentFrame();
  const active = LAYERS.find((l) => frame >= l.from && frame < l.to);
  const flash = interpolate(frame, [EVENTS.flash - 1, EVENTS.flash, EVENTS.flash + 7], [0, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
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
      {flash > 0 ? <AbsoluteFill style={{ backgroundColor: "#fffdf4", opacity: flash }} /> : null}
      <Subtitles hideAfter={56.4} top={active?.subsTop ?? 1230} />
      <Sequence from={EVENTS.endCard}>
        <EndCard />
      </Sequence>
      <Audio src={staticFile(music ? "audio/mix_music.wav" : "audio/mix_nomusic.wav")} />
    </AbsoluteFill>
  );
};

const NewsScreen: React.FC<{ f: number }> = ({ f }) => (
  <CctvOverlay frame={f} absFrame={940 + f} cam="CAM 02">
    <ShotCanvas r={cctvShot(940 + f, "thumbsUp", 20 + f)} f={20 + f} />
  </CctvOverlay>
);

const LayerHost: React.FC<{ render: (f: number) => React.ReactNode }> = ({ render }) => {
  const f = useCurrentFrame();
  return <>{render(f)}</>;
};
