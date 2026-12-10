import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import React from "react";
import { AbsoluteFill, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BloomPass } from "./Bloom";
import { CameraRig, CamKey, V3 } from "./camera";
import { Character, CharacterProps } from "./chars";
import { Lemon } from "./world/lemonProps";
import { Office, OFFICE_ANCHORS } from "./world/Office";
import { PoliceRoom, POLICE_ANCHORS } from "./world/PoliceRoom";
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

const PO = POLICE_ANCHORS as Record<string, V3>;
const OF = OFFICE_ANCHORS as Record<string, V3>;
const T_POLICE = "#f0e2c6";
const T_SPOT = "#ffe2b0";
const T_OFFICE = "#ffe3c0";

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
        { f: 0, pos: [0.1, 1.5, 4.4], look: [0.1, 1.05, -0.3], fov: 45 },
        { f: 67, pos: [0.1, 1.45, 3.9], look: [0.1, 1.05, -0.3], fov: 45 },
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
  { from: 1022, to: 1110, el: (f) => <NewsTV frame={f} screen={<AbsoluteFill style={{ background: "#567" }} />} />, subsTop: 1400 },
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

const LayerHost: React.FC<{ render: (f: number) => React.ReactNode }> = ({ render }) => {
  const f = useCurrentFrame();
  return <>{render(f)}</>;
};
