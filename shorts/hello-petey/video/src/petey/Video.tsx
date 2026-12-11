import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import React from "react";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BloomPass } from "./Bloom";
import { CameraRig, CamKey, V3 } from "./camera";
import { Character, CharacterProps } from "./chars";
import { EndCard } from "./EndCard";
import { Binoculars, CallNow, NamePlate, PrayerCard, RadioRings, ScannerInsert, Stamp, TapeOverlay, TVGrid } from "./Inserts2D";
import { Subtitles } from "./Subtitles";
import { EVENTS } from "./timing";
import { BACK, Backstage, crowdIdsNear, mixTint, Podium, setTint, Stage, STAGE, Studio, STUDIO } from "./world";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

type Cast = Omit<CharacterProps, "tint"> & { tint?: string };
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
    <ThreeCanvas width={width} height={height} gl={{ antialias: true }} shadows camera={{ fov: 40, position: [0, 1.6, 6], far: 400 }}>
      <CameraRig keys={r.cam} frame={f} kicks={r.kicks} creep={r.creep} />
      {r.scene}
      {r.cast.map((c, i) => (
        <Character key={i} {...c} tint={c.tint ?? r.tint} />
      ))}
      <BloomPass intensity={r.bloom ?? 0.55} width={width} height={height} />
    </ThreeCanvas>
  );
};

const S = STAGE as Record<string, V3>;
const B = BACK as Record<string, V3>;
const ST = STUDIO as Record<string, V3>;
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const SEAT = 0.45;
const T_SHOW = setTint("stage", "show");
const T_GOD = setTint("stage", "god");
const T_CROWD = setTint("stage", "crowd");
const T_SPOT = setTint("stage", "spot");
const T_BACKROW = setTint("stage", "back");
const hideNear = (p: V3) => crowdIdsNear(p, 1.2);
const since = (abs: number, ev: number) => Math.max(0, abs - ev);

// s01 0-34: hero wide from the back of the hall
const shot01 = (f: number): ShotRender => {
  const cam0: V3 = [1.4, 5.2, 26.5];
  return {
    scene: <Stage variant="show" frame={f} crowdCheer={0.55} hide={hideNear(cam0)} />,
    cast: [{ char: "popoff", pose: "armsUp", expr: "smile", position: S.center, frame: f, facing: 0 }],
    cam: [
      { f: 0, pos: cam0, look: [0, 4.6, -4], fov: 48 },
      { f: 34, pos: [1.1, 4.8, 23.5], look: [0, 4.6, -4], fov: 48 },
    ],
    creep: 0,
    tint: T_SHOW,
    bloom: 0.65,
  };
};

// s02 34-62: points straight at the lens
const shot02 = (f: number): ShotRender => {
  const abs = 34 + f;
  return {
    scene: <Stage variant="show" frame={abs} crowdCheer={0.4} />,
    cast: [{ char: "popoff", pose: "pointLens", expr: "knowing", position: S.center, frame: since(abs, EVENTS.pointLens), facing: 0, res: 3 }],
    cam: [
      { f: 0, pos: [0.15, 2.55, 0.9], look: add(S.center, [0, 1.45, 0]), fov: 31 },
      { f: 28, pos: [0.13, 2.55, 0.7], look: add(S.center, [0, 1.45, 0]), fov: 30 },
    ],
    kicks: [EVENTS.pointLens + 2 - 34],
    tint: T_SHOW,
  };
};

// s03 62-92: the lady, the spot lands on her
const shot03 = (f: number): ShotRender => {
  const abs = 62 + f;
  const on = smooth((abs - EVENTS.spotLady) / 3);
  return {
    scene: <Stage variant="show" frame={abs} crowdCheer={0.2} spot={{ target: S.ladySeat, on }} />,
    cast: [{ char: "lady", pose: "handsCheeks", expr: "gasp", position: S.ladySeat, frame: since(abs, EVENTS.spotLady), facing: 0, seatHeight: SEAT, res: 3, tint: mixTint(T_CROWD, T_SPOT, on) }],
    cam: [
      { f: 0, pos: [1.0, 2.75, 0.5], look: add(S.ladySeat, [0, 1, 0]), fov: 36 },
      { f: 30, pos: [0.95, 2.7, 1.2], look: add(S.ladySeat, [0, 0.98, 0]), fov: 34 },
    ],
    tint: T_CROWD,
  };
};

// s04 92-130: CU "receiving"
const shot04 = (f: number): ShotRender => {
  const abs = 92 + f;
  return {
    scene: <Stage variant="show" frame={abs} godRay={0.35} crowdCheer={0.2} />,
    cast: [{ char: "popoff", pose: "receive", expr: "mystic", position: S.center, frame: since(abs, EVENTS.receive - 6), facing: 0, res: 3 }],
    cam: [
      { f: 0, pos: [0.1, 2.6, 0.3], look: add(S.center, [0, 1.5, 0]), fov: 34 },
      { f: 38, pos: [0.1, 2.6, 0.05], look: add(S.center, [0, 1.52, 0]), fov: 33 },
    ],
    tint: T_GOD,
    bloom: 0.7,
  };
};

// s05 130-176: the lady stands, stunned
const shot05 = (f: number): ShotRender => {
  const abs = 130 + f;
  return {
    scene: <Stage variant="show" frame={abs} crowdCheer={0.35} spot={{ target: S.ladyStand, on: 1 }} />,
    cast: [{ char: "lady", pose: "handsCheeks", expr: "gasp", position: S.ladyStand, frame: abs, facing: 0, res: 3, tint: T_SPOT }],
    cam: [
      { f: 0, pos: [0.75, 2.6, 0.7], look: add(S.ladyStand, [0, 1.15, 0]), fov: 32 },
      { f: 46, pos: [0.7, 2.55, 1.5], look: add(S.ladyStand, [0, 1.15, 0]), fov: 30 },
    ],
    kicks: [EVENTS.ladyGasp - 130],
    tint: T_CROWD,
  };
};

// s06 176-250: struts the stage; name plate
const shot06 = (f: number): ShotRender => {
  const abs = 176 + f;
  const x = -1.4 + (2.8 * f) / 74; // preachWalk moves at ~1.1 m/s
  return {
    scene: <Stage variant="show" frame={abs} crowdCheer={0.3} />,
    cast: [{ char: "popoff", pose: "preachWalk", expr: "smile", position: [x, 1.0, -1.6], frame: abs, facing: 1 }],
    cam: [
      { f: 0, pos: [-3, 2, 7.4], look: [-1.2, 2.3, -2], fov: 42 },
      { f: 74, pos: [-2, 2, 6.8], look: [1.0, 2.3, -2], fov: 42 },
    ],
    creep: 0,
    tint: T_SHOW,
  };
};

// s07 250-320: low angle, points up; god-ray blasts at "God"
const shot07 = (f: number): ShotRender => {
  const abs = 250 + f;
  const g = smooth((abs - (EVENTS.godRay - 2)) / 8);
  return {
    scene: <Stage variant="show" frame={abs} godRay={g} crowdCheer={0.3} />,
    cast: [{ char: "popoff", pose: "pointUp", expr: g > 0.5 ? "mystic" : "knowing", position: S.center, frame: since(abs, 256), facing: 0 }],
    cam: [
      { f: 0, pos: [0.8, 1.35, 2.6], look: [0, 3.1, -2.5], fov: 52 },
      { f: 70, pos: [0.7, 1.3, 2.2], look: [0, 3.4, -2.5], fov: 50 },
    ],
    kicks: [EVENTS.godRay - 250],
    tint: mixTint(T_SHOW, T_GOD, g),
    bloom: 0.75,
  };
};

// s08 320-380: super wide
const shot08 = (f: number): ShotRender => {
  const abs = 320 + f;
  return {
    scene: <Stage variant="show" frame={abs} crowdCheer={0.45 + 0.2 * smooth(f / 60)} />,
    cast: [{ char: "popoff", pose: "armsUp", expr: "smile", position: S.center, frame: abs, facing: 0 }],
    cam: [
      { f: 0, pos: [2.5, 12.2, 33.6], look: [0, 1.6, 0], fov: 50 },
      { f: 60, pos: [2.2, 11.8, 32.6], look: [0, 1.6, 0], fov: 49 },
    ],
    creep: 0,
    tint: T_SHOW,
    bloom: 0.65,
  };
};

// s09 380-428: behind Popoff, he points; the follow-spot searches
const shot09 = (f: number): ShotRender => {
  const abs = 380 + f;
  const t = smooth((abs - EVENTS.spotSwing) / 36);
  const target = lerp3([7, 0, 16], add(S.grandpaStand, [1.2, 0, 1.5]), t);
  return {
    scene: <Stage variant="show" frame={abs} crowdCheer={0.25} spot={{ target, on: 1 }} />,
    cast: [
      { char: "popoff", pose: "pointCrowd", expr: "knowing", position: S.stageFront, frame: since(abs, 384), facing: 1 },
      { char: "grandpa", pose: "stand", expr: "neutral", position: S.grandpaStand, frame: abs, facing: 0, carry: "cane", tint: T_CROWD },
    ],
    cam: [
      { f: 0, pos: [-1.3, 2.9, 0.1], look: add(S.grandpaStand, [0.6, 1, 0]), fov: 44 },
      { f: 48, pos: [-1.2, 2.85, 0.5], look: add(S.grandpaStand, [0.4, 1, 0]), fov: 42 },
    ],
    tint: T_SHOW,
  };
};

// s10 428-466: the spot snaps onto the grandpa
const shot10 = (f: number): ShotRender => {
  const abs = 428 + f;
  const on = abs < EVENTS.spotStranger ? 0 : 1;
  return {
    scene: <Stage variant="show" frame={abs} crowdCheer={0.2} spot={{ target: S.grandpaStand, on }} />,
    cast: [{ char: "grandpa", pose: on ? "frozenAmazed" : "stand", expr: on ? "gasp" : "neutral", position: S.grandpaStand, frame: since(abs, EVENTS.spotStranger), facing: 0, carry: "cane", res: 3, tint: on ? T_SPOT : T_CROWD }],
    cam: [
      { f: 0, pos: [-0.7, 2.55, 2.4], look: add(S.grandpaStand, [0, 1.1, 0]), fov: 31 },
      { f: 38, pos: [-0.62, 2.5, 3.0], look: add(S.grandpaStand, [0, 1.12, 0]), fov: 30 },
    ],
    kicks: [EVENTS.spotStranger + 1 - 428],
    tint: T_CROWD,
  };
};

// s11 466-510: the crowd goes wild
const shot11 = (f: number): ShotRender => {
  const abs = 466 + f;
  return {
    scene: <Stage variant="show" frame={abs} crowdCheer={0.75 + 0.25 * smooth((abs - 476) / 8)} spot={{ target: S.grandpaStand, on: 1 }} />,
    cast: [
      { char: "lady", pose: "cheer", expr: "laugh", position: S.ladyStand, frame: abs, facing: 0, tint: T_CROWD },
      { char: "grandpa", pose: "cheer", expr: "laugh", position: S.grandpaStand, frame: abs + 5, facing: 0, tint: T_SPOT },
    ],
    cam: [
      { f: 0, pos: [0.3, 2.1, 3.3], look: [0, 2.6, 14], fov: 56 },
      { f: 44, pos: [0.25, 2.05, 3.6], look: [0, 2.7, 14], fov: 54 },
    ],
    kicks: [EVENTS.wild - 466],
    tint: T_CROWD,
    bloom: 0.65,
  };
};

// s12 510-570: Randi in the back row, unimpressed
const shot12 = (f: number): ShotRender => {
  const abs = 510 + f;
  const cam0: V3 = [1.9, 4.55, 35.6];
  return {
    scene: <Stage variant="show" frame={abs} crowdCheer={0.8} hide={hideNear(cam0)} />,
    cast: [
      { char: "randi", pose: "sitArmsCrossed", expr: "skeptical", position: S.randiSeat, frame: abs, facing: -1, seatHeight: SEAT },
      { char: "popoff", pose: "preach", expr: "smile", position: S.center, frame: abs, facing: 0, tint: T_SHOW },
    ],
    cam: [
      { f: 0, pos: cam0, look: [0.4, 4.1, 18], fov: 44 },
      { f: 60, pos: [1.6, 4.4, 34.0], look: [0.5, 4.15, 18], fov: 42 },
    ],
    tint: T_BACKROW,
  };
};

// s13 570-600: opera glasses up
const shot13 = (f: number): ShotRender => {
  const abs = 570 + f;
  const cam0: V3 = [1.6, 4.4, 34.4];
  return {
    scene: <Stage variant="show" frame={abs} crowdCheer={0.7} hide={hideNear(cam0)} />,
    cast: [{ char: "randi", pose: "operaGlasses", expr: "skeptical", position: S.randiSeat, frame: since(abs, EVENTS.binoculars), facing: -1, seatHeight: SEAT, carry: "operaGlasses", res: 3 }],
    cam: [
      { f: 0, pos: cam0, look: add(S.randiSeat, [0, 0.95, 0]), fov: 40 },
      { f: 30, pos: [1.55, 4.35, 34.1], look: add(S.randiSeat, [0, 0.95, 0]), fov: 38 },
    ],
    tint: T_BACKROW,
  };
};

// s14 600-655: binocular POV on Popoff's ear (2D mask applied by the layer)
const shot14 = (f: number): ShotRender => {
  const abs = 600 + f;
  return {
    scene: <Stage variant="show" frame={abs} crowdCheer={0.5} />,
    cast: [{ char: "popoff", pose: "preach", expr: "smile", position: S.center, frame: abs, facing: 1, earpiece: abs < EVENTS.earGlint ? 0.4 : 1, res: 3 }],
    cam: [
      { f: 0, pos: [1.25, 4.3, 31], look: add(S.center, [0, 1.45, 0]), fov: 6 },
      { f: 26, pos: [1.25, 4.3, 31], look: add(S.center, [0, 1.5, 0]), fov: 3.6 },
      { f: 55, pos: [1.25, 4.3, 31], look: add(S.center, [0, 1.5, 0]), fov: 3.3 },
    ],
    creep: 0,
    tint: T_SHOW,
  };
};

// s15 655-700: the briefcase scanner
const shot15 = (f: number): ShotRender => {
  const abs = 655 + f;
  const cam0: V3 = [1.15, 4.8, 34.8];
  return {
    scene: <Stage variant="show" frame={abs} crowdCheer={0.6} hide={hideNear(cam0)} />,
    cast: [{ char: "randi", pose: "openBriefcase", expr: "knowing", position: S.randiSeat, frame: since(abs, EVENTS.briefcase), facing: -1, seatHeight: SEAT, carry: "briefcaseScanner", res: 3 }],
    cam: [
      { f: 0, pos: cam0, look: add(S.randiSeat, [0, 1.25, 0]), fov: 42 },
      { f: 45, pos: [1.2, 4.75, 34.2], look: add(S.randiSeat, [0, 1.22, 0]), fov: 40 },
    ],
    tint: T_BACKROW,
  };
};

// s17 768-838: headphones on, listening
const shot17 = (f: number): ShotRender => {
  const abs = 768 + f;
  const cam0: V3 = [1.65, 4.5, 34.5];
  const shocked = abs >= EVENTS.notGod;
  return {
    scene: <Stage variant="show" frame={abs} crowdCheer={0.5} hide={hideNear(cam0)} />,
    cast: [{ char: "randi", pose: "listenHeadphones", expr: shocked ? "shock" : "listening", position: S.randiSeat, frame: since(abs, EVENTS.headphones), facing: -1, seatHeight: SEAT, headphones: true, res: 3 }],
    cam: [
      { f: 0, pos: cam0, look: add(S.randiSeat, [0, 0.95, 0]), fov: 42 },
      { f: 70, pos: [1.6, 4.45, 33.9], look: add(S.randiSeat, [0, 0.98, 0]), fov: 35 },
    ],
    kicks: [EVENTS.notGod + 4 - 768],
    creep: 0,
    tint: T_BACKROW,
  };
};

// s18 838-905: backstage reveal (whip down from the curtain gap)
const shot18 = (f: number): ShotRender => {
  const abs = 838 + f;
  return {
    scene: <Backstage variant="work" frame={abs} />,
    cast: [{ char: "elizabeth", pose: "sitMic", expr: "neutral", position: B.chairSit, frame: abs, facing: 0, seatHeight: 0.46, frontOffset: 0, carry: "handMic" }],
    cam: [
      { f: 0, pos: [0.75, 1.55, 2.45], look: B.curtainGap, fov: 44 },
      { f: 6, pos: [0.72, 1.5, 2.4], look: [0.08, 1.0, -0.6], fov: 44 },
      { f: 67, pos: [0.42, 1.38, 2.05], look: [0.08, 1.0, -0.6], fov: 44 },
    ],
    kicks: [EVENTS.wife - 838],
    tint: setTint("backstage", "work"),
    bloom: 0.6,
  };
};

// s20 990-1056: Elizabeth CU: "Hello, Petey"
const shot20 = (f: number): ShotRender => {
  const abs = 990 + f;
  return {
    scene: <Backstage variant="work" frame={abs} onBlink />,
    cast: [{ char: "elizabeth", pose: "sitMic", expr: "smile", position: B.chairSit, frame: abs, facing: 0, seatHeight: 0.46, frontOffset: 0, carry: "handMic", talking: abs >= 1004, res: 3 }],
    cam: [
      { f: 0, pos: [-0.2, 1.15, 1.75], look: [0.03, 1.03, -0.5], fov: 26 },
      { f: 66, pos: [-0.18, 1.14, 1.55], look: [0.03, 1.03, -0.5], fov: 26 },
    ],
    tint: setTint("backstage", "work"),
    bloom: 0.6,
  };
};

// s21 1056-1132: Popoff on stage, finger to the ear
const shot21 = (f: number): ShotRender => {
  const abs = 1056 + f;
  return {
    scene: <Stage variant="show" frame={abs} crowdCheer={0.3} />,
    cast: [{ char: "popoff", pose: "touchEar", expr: abs >= EVENTS.nod - 6 ? "knowing" : "listening", position: S.center, frame: since(abs, EVENTS.earTouch), facing: 0, earpiece: 1, res: 3 }],
    cam: [
      { f: 0, pos: [-0.7, 2.65, 0.1], look: add(S.center, [0, 1.48, 0]), fov: 34 },
      { f: 76, pos: [-0.65, 2.65, -0.15], look: add(S.center, [0, 1.5, 0]), fov: 33 },
    ],
    tint: T_SHOW,
  };
};

// s22 1132-1200: TV studio, Randi raises the tape
const shot22 = (f: number): ShotRender => {
  const abs = 1132 + f;
  return {
    scene: <Studio variant="talk" frame={abs} />,
    cast: [
      { char: "host", pose: "sitDesk", expr: abs >= EVENTS.tapeUp + 4 ? "surprised" : "smile", position: ST.hostSeat, frame: abs, facing: 1, seatHeight: 0.5, frontOffset: 0 },
      { char: "randi", pose: "holdTape", expr: "knowing", position: ST.guestSeat, frame: since(abs, EVENTS.tapeUp - 4), facing: -1, seatHeight: 0.46, carry: "vhsTape" },
    ],
    cam: [
      { f: 0, pos: [0.85, 1.45, 4.3], look: [-0.16, 1.12, -0.7], fov: 36 },
      { f: 68, pos: [0.8, 1.43, 4.0], look: [-0.16, 1.12, -0.7], fov: 35 },
    ],
    tint: setTint("studio", "talk"),
  };
};

// s24 1254-1320: podium, accusing
const shot24 = (f: number): ShotRender => {
  const abs = 1254 + f;
  return {
    scene: (
      <>
        <Stage variant="show" frame={abs} crowdCheer={0} />
        <Podium p={S.podium} frame={abs} flashes={1} />
      </>
    ),
    cast: [{ char: "popoff", pose: "accuse", expr: "outraged", position: S.podiumStand, frame: since(abs, EVENTS.accuse - 4), facing: 0, talking: true }],
    cam: [
      { f: 0, pos: [0.9, 2.95, 2.9], look: add(S.podiumStand, [0, 1.35, 0]), fov: 38 },
      { f: 66, pos: [0.82, 2.95, 2.5], look: add(S.podiumStand, [0, 1.38, 0]), fov: 37 },
    ],
    tint: T_SHOW,
  };
};

// s25 1320-1395: shows the earpiece, sheepish
const shot25 = (f: number): ShotRender => {
  const abs = 1320 + f;
  return {
    scene: (
      <>
        <Stage variant="show" frame={abs} crowdCheer={0} />
        <Podium p={S.podium} frame={abs} flashes={0.6} />
      </>
    ),
    cast: [{ char: "popoff", pose: "showEarpiece", expr: "sheepish", position: S.podiumStand, frame: since(abs, 1326), facing: 0, carry: "earpieceHeld", res: 3 }],
    cam: [
      { f: 0, pos: [0.6, 3.05, 1.9], look: add(S.podiumStand, [0, 1.5, 0]), fov: 31 },
      { f: 75, pos: [0.55, 3.0, 1.6], look: add(S.podiumStand, [0, 1.52, 0]), fov: 30 },
    ],
    kicks: [EVENTS.admitKick - 1320],
    tint: T_SHOW,
  };
};

// s26 1395-1470: empty hall, lights clunk off
const shot26 = (f: number): ShotRender => {
  const abs = 1395 + f;
  const offs = [1433, 1441, 1449, 1457].filter((x) => abs >= x).length;
  return {
    scene: <Stage variant="empty" frame={abs} lightsOff={offs} />,
    cast: [{ char: "popoff", pose: "pocketsOut", expr: "sad", position: S.center, frame: since(abs, 1402), facing: 0 }],
    cam: [
      { f: 0, pos: [-0.7, 1.55, 14.5], look: [0, 2.2, -2.5], fov: 32 },
      { f: 75, pos: [-0.6, 1.5, 13.5], look: [0, 2.2, -2.5], fov: 31 },
    ],
    kicks: [EVENTS.bankrupt - 1395],
    tint: setTint("stage", "empty"),
  };
};

// s27 1470-1500: dark hall, one spot clunks on
const shot27 = (f: number): ShotRender => {
  const abs = 1470 + f;
  const on = abs >= EVENTS.spotOn ? 1 : 0;
  return {
    scene: <Stage variant="dark" frame={abs} spot={{ target: S.center, on }} />,
    cast: on ? [{ char: "popoff", pose: "stand", expr: "knowing", position: S.center, frame: abs, facing: 0 }] : [],
    cam: [
      { f: 0, pos: [0, 2.3, 13], look: [0, 2.4, -2.5], fov: 34 },
      { f: 30, pos: [0, 2.3, 12.4], look: [0, 2.4, -2.5], fov: 33 },
    ],
    tint: T_SPOT,
    bloom: 0.7,
  };
};

// s28 1500-1590: infomercial
const shot28 = (f: number): ShotRender => {
  const abs = 1500 + f;
  const sparkle = abs < EVENTS.waterSparkle ? 0.15 : Math.max(0.15, 1 - smooth((abs - EVENTS.waterSparkle) / 40) * 0.6);
  return {
    scene: <Studio variant="infomercial" frame={abs} sparkle={sparkle} />,
    cast: [{ char: "popoff", pose: "sellWater", expr: "smile", position: ST.infoStand, frame: since(abs, 1504), facing: 0, carry: "waterBottle" }],
    cam: [
      { f: 0, pos: [0.06, 1.52, 3.05], look: [0.02, 1.36, -0.5], fov: 40 },
      { f: 90, pos: [0.06, 1.5, 2.8], look: [0.02, 1.36, -0.5], fov: 40 },
    ],
    kicks: [EVENTS.waterSparkle - 1500],
    tint: setTint("studio", "infomercial"),
    bloom: 0.65,
  };
};

// s29 1590-1686: points at the viewer
const shot29 = (f: number): ShotRender => {
  const abs = 1590 + f;
  const pointing = abs >= EVENTS.pointYou - 6;
  return {
    scene: <Stage variant="show" frame={abs} crowdCheer={0.3} />,
    cast: [{ char: "popoff", pose: pointing ? "pointLens" : "preach", expr: "knowing", position: S.center, frame: pointing ? since(abs, EVENTS.pointYou - 6) : abs, facing: 0, earpiece: 1, res: 3 }],
    cam: [
      { f: 0, pos: [0.15, 2.55, 1.3], look: add(S.center, [0, 1.45, 0]), fov: 30 },
      { f: 96, pos: [0.1, 2.55, 0.5], look: add(S.center, [0, 1.47, 0]), fov: 30 },
    ],
    kicks: [EVENTS.pointYou - 1590],
    creep: 0,
    tint: T_SHOW,
  };
};

// s30 1686-1782: dark backstage whisper
const shot30 = (f: number): ShotRender => {
  const abs = 1686 + f;
  return {
    scene: <Backstage variant="dark" frame={abs} onBlink />,
    cast: [{ char: "elizabeth", pose: "whisperMic", expr: "whisper", position: B.chairSit, frame: abs, facing: 0, seatHeight: 0.46, frontOffset: 0, carry: "handMic", res: 3 }],
    cam: [
      { f: 0, pos: [-0.36, 1.15, 1.95], look: [0, 1.02, -0.55], fov: 30 },
      { f: 96, pos: [-0.33, 1.14, 1.7], look: [0, 1.02, -0.55], fov: 29 },
    ],
    creep: 0.001,
    tint: setTint("backstage", "dark"),
    bloom: 0.65,
  };
};

// s31 1782-1905: the transmitter alone; end card on top
const shot31 = (f: number): ShotRender => {
  const abs = 1782 + f;
  return {
    scene: <Backstage variant="hero" frame={abs} onBlink />,
    cast: [],
    cam: [
      { f: 0, pos: [-0.04, 1.24, 1.5], look: [-0.14, 0.86, -0.06], fov: 34 },
      { f: 123, pos: [-0.08, 1.14, 1.2], look: [-0.14, 0.86, -0.06], fov: 34 },
    ],
    creep: 0,
    tint: setTint("backstage", "hero"),
    bloom: 0.7,
  };
};

type Def = { from: number; to: number; render: (f: number) => ShotRender; wrap?: (f: number, el: React.ReactNode) => React.ReactNode };
const DEFS: Def[] = [
  { from: 0, to: 34, render: shot01 },
  { from: 34, to: 62, render: shot02 },
  { from: 62, to: 92, render: shot03 },
  { from: 92, to: 130, render: shot04 },
  { from: 130, to: 176, render: shot05 },
  { from: 176, to: 250, render: shot06 },
  { from: 250, to: 320, render: shot07 },
  { from: 320, to: 380, render: shot08 },
  { from: 380, to: 428, render: shot09 },
  { from: 428, to: 466, render: shot10 },
  { from: 466, to: 510, render: shot11 },
  { from: 510, to: 570, render: shot12 },
  { from: 570, to: 600, render: shot13 },
  {
    from: 600,
    to: 655,
    render: shot14,
    wrap: (f, el) => (
      <Binoculars frame={f} circleAt={EVENTS.redCircle - 600} cx={EAR_X} cy={EAR_Y}>
        {el}
      </Binoculars>
    ),
  },
  { from: 655, to: 700, render: shot15 },
  { from: 768, to: 838, render: shot17 },
  { from: 838, to: 905, render: shot18 },
  { from: 990, to: 1056, render: shot20 },
  { from: 1056, to: 1132, render: shot21 },
  { from: 1132, to: 1200, render: shot22 },
  { from: 1254, to: 1320, render: shot24 },
  { from: 1320, to: 1395, render: shot25 },
  { from: 1395, to: 1470, render: shot26 },
  { from: 1470, to: 1500, render: shot27 },
  { from: 1500, to: 1590, render: shot28 },
  { from: 1590, to: 1686, render: shot29 },
  { from: 1686, to: 1782, render: shot30 },
  { from: 1782, to: 1905, render: shot31 },
];
// Screen position of the earpiece in the binocular POV (tuned from stills).
const EAR_X = 370;
const EAR_Y = 990;

const ShotLayer: React.FC<{ def: Def }> = ({ def }) => {
  const f = useCurrentFrame();
  const canvas = <ShotCanvas r={def.render(f)} f={f} />;
  return <AbsoluteFill>{def.wrap ? def.wrap(f, canvas) : canvas}</AbsoluteFill>;
};

// Full-screen 2D inserts (replace the picture).
type Layer = { from: number; to: number; el: (f: number) => React.ReactNode; subsTop?: number };
const LAYERS: Layer[] = [
  { from: 700, to: 768, el: (f) => <ScannerInsert frame={f} knobFrom={EVENTS.knob - 700} lockAt={EVENTS.signalLock - 700} />, subsTop: 1260 },
  { from: 905, to: 990, el: (f) => <PrayerCard frame={f} marks={[EVENTS.card1 - 905, EVENTS.card2 - 905, EVENTS.card3 - 905]} />, subsTop: 1330 },
  { from: 1200, to: 1254, el: (f) => <TVGrid frame={f} steps={[EVENTS.tv1 - 1200, EVENTS.tv2 - 1200, EVENTS.tv3 - 1200]} /> },
];
const SUBS_TOP: { from: number; to: number; top: number }[] = [
  { from: 510, to: 570, top: 1450 },
  { from: 600, to: 655, top: 1400 },
  { from: 655, to: 700, top: 1450 },
  { from: 1395, to: 1470, top: 1330 },
];

// Overlays drawn on top of 3D shots (abs frames).
type Overlay = { from: number; to: number; el: (f: number) => React.ReactNode };
const OVERLAYS: Overlay[] = [
  { from: 176, to: 250, el: (f) => <NamePlate frame={f + 176 - EVENTS.namePlate} name="PETER POPOFF" role="TV faith healer · 1980s" /> },
  { from: 655, to: 700, el: (f) => <Stamp frame={f + 655 - EVENTS.stamp1986} text="1986" color="#FFD84A" top={170} /> },
  { from: 990, to: 1056, el: (f) => <RadioRings frame={f + 990} from={EVENTS.radioHello} x={540} y={1040} strength={0.8} /> },
  { from: 1056, to: 1132, el: (f) => <RadioRings frame={f + 1056} from={1062} x={430} y={700} strength={0.45} /> },
  { from: 1132, to: 1200, el: (f) => (f + 1132 >= EVENTS.tapeUp ? <TapeOverlay frame={f} /> : null) },
  { from: 1395, to: 1470, el: (f) => <Stamp frame={f + 1395 - EVENTS.bankrupt} text="BANKRUPT" sub="1987" color="#ff3b3b" top={420} size={150} /> },
  { from: 1500, to: 1590, el: (f) => <CallNow frame={f + 1500 - EVENTS.callNow} /> },
  { from: 1686, to: 1782, el: (f) => <RadioRings frame={f + 1686} from={EVENTS.whisper - 4} x={560} y={1060} strength={0.4} color="255,120,200" /> },
  { from: 1782, to: 1830, el: (f) => <RadioRings frame={f + 1782} from={EVENTS.helloEnd} x={500} y={1150} strength={0.6} /> },
];

export const PeteyVideo: React.FC<{ music: boolean }> = ({ music }) => {
  const frame = useCurrentFrame();
  const active = LAYERS.find((l) => frame >= l.from && frame < l.to);
  const sub = SUBS_TOP.find((s) => frame >= s.from && frame < s.to);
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
      {OVERLAYS.map((o) => (
        <Sequence key={`o${o.from}`} from={o.from} durationInFrames={o.to - o.from}>
          <LayerHost render={o.el} />
        </Sequence>
      ))}
      <Subtitles hideAfter={60.55} top={active?.subsTop ?? sub?.top ?? 1230} />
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
