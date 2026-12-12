import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import React from "react";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BloomPass } from "./Bloom";
import { CameraRig, CamKey, V3 } from "./camera";
import { Character, CharacterProps } from "./chars";
import { EndCard } from "./EndCard";
import { DiplomaInsert, Flash, GhostPolaroid, LabReport, LetterInsert, NameTag, NewspaperInsert, YearTitle } from "./InsertsAlpha";
import { Subtitles } from "./Subtitles";
import { EVENTS } from "./timing";
import {
  Campus,
  CAMPUS,
  Lab,
  LAB,
  LAB_DIMS,
  PRESS,
  PRESS_REPORTERS,
  PRESS_SEAT_Y,
  PressRoom,
  pressTint,
  setTint,
  Spoon,
  Stage,
  STAGE,
  stageTint,
  Study,
  STUDY,
  STUDY_SEAT_Y,
} from "./world";

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// The voice is speaking between these absolute frames (for talking mouths).
const talk = (abs: number, a: number, b: number) => abs >= a && abs <= b;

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
    <ThreeCanvas width={width} height={height} gl={{ antialias: true }} shadows camera={{ fov: 40, position: [0, 1.6, 6] }}>
      <CameraRig keys={r.cam} frame={f} kicks={r.kicks} creep={r.creep} />
      {r.scene}
      {r.cast.map((c, i) => (
        <Character key={i} {...c} tint={c.tint ?? r.tint} />
      ))}
      <BloomPass intensity={r.bloom ?? 0.55} width={width} height={height} />
    </ThreeCanvas>
  );
};

const SEAT = LAB_DIMS.SEAT;
const T_CAMPUS = setTint("campus", "day");
const T_ARCH = setTint("campus", "arch");
const T_LAB = setTint("lab", "normal");
const T_MYSTIC = setTint("lab", "mystic");
const T_STRICT = setTint("lab", "strict");
const T_EMPTY = setTint("lab", "empty");
const T_BACKLIT = setTint("lab", "backlit");
const T_HALL = setTint("lab", "hallway");
const PRESS_FLASHES = [1380, 1391, 1399, 1412, 1440, 1477, 1493, 1658, 1660, 1662, 1665, 1667, 1670, 1673, 1676, 1680, 1684];
const SPOT = EVENTS.spotlight;
const MARQ = EVENTS.marquee;
const LabSet: React.FC<{ f: number } & Partial<React.ComponentProps<typeof Lab>>> = ({ f, variant = "normal", ...rest }) => (
  <Lab frame={f} variant={variant} signOn={EVENTS.signOn} {...rest} />
);

// ------------------------------------------------------------------ campus
// s01 0-56: the limo pulls up, the millionaire steps out
const shot01 = (f: number): ShotRender => ({
  scene: <Campus frame={f} limo={clamp01((f - EVENTS.limo) / 34)} limoDoor={clamp01((f - 40) / 8)} />,
  cast: f >= 42 ? [{ char: "millionaire", pose: "stepOut", expr: "smile", position: CAMPUS.limoDoor, frame: f - 42, facing: 0 }] : [],
  cam: [
    { f: 0, pos: [-7.6, 1.4, 16.4], look: [1.9, 3.5, -3.0], fov: 42 },
    { f: 56, pos: [-7.0, 1.35, 15.4], look: [1.9, 3.1, -3.0], fov: 42 },
  ],
  creep: 0.001,
  tint: T_CAMPUS,
});

// s02 56-110: the giant check on the steps
const shot02 = (f: number): ShotRender => {
  const abs = 56 + f;
  const y = CAMPUS.giver[1];
  const z = CAMPUS.giver[2];
  return {
    scene: <Campus frame={abs} confetti />,
    cast: [
      { char: "millionaire", pose: "presentCheck", expr: "smile", position: [-0.54, y, z], frame: abs - 62, facing: 0, carry: "checkLeft" },
      { char: "professor", pose: "presentCheck", expr: abs >= EVENTS.confetti ? "laugh" : "smile", position: [0.54, y, z], frame: abs - 62, facing: 0, carry: "checkRight" },
    ],
    cam: [
      { f: 0, pos: [0.15, 0.7, 0.4], look: [0, 2.25, -6.6], fov: 38 },
      { f: 54, pos: [0.15, 0.72, -0.4], look: [0, 2.3, -6.6], fov: 38 },
    ],
    kicks: [EVENTS.confetti - 56],
    tint: T_ARCH,
  };
};

// ------------------------------------------------------------------ lab
// s04 180-252: lab intro, the sign flickers on
const shot04 = (f: number): ShotRender => {
  const abs = 180 + f;
  return {
    scene: <LabSet f={abs} />,
    cast: [{ char: "professor", pose: "proudArms", expr: "laugh", position: LAB.profStand, frame: abs - 196, facing: 0, talking: false }],
    cam: [
      { f: 0, pos: [0.45, 1.3, 4.35], look: [0.5, 1.45, -3.0], fov: 52 },
      { f: 72, pos: [0.45, 1.28, 3.8], look: [0.5, 1.45, -3.0], fov: 52 },
    ],
    tint: T_LAB,
    bloom: 0.7,
  };
};

// s05 252-300: the door swings open, the teens walk in, backlit
const shot05 = (f: number): ShotRender => {
  const abs = 252 + f;
  const walk = clamp01((abs - 262) / 36);
  return {
    scene: <LabSet f={abs} doorOpen={smooth((abs - EVENTS.doorOpen) / 14)} />,
    cast:
      abs >= 260
        ? [
            { char: "steve", pose: "coolWalk", expr: "mysterious", position: lerp3(add(LAB.door, [-0.15, 0, -0.9]), LAB.doorInside, walk), frame: abs - 260, facing: 0, tint: T_BACKLIT },
            { char: "mike", pose: "coolWalk", expr: "deadpan", position: lerp3(add(LAB.door, [0.35, 0, -1.5]), add(LAB.doorInside, [0.75, 0, -0.2]), walk), frame: abs - 266, facing: 0, tint: T_BACKLIT },
          ]
        : [],
    cam: [
      { f: 0, pos: [-2.15, 0.28, 0.4], look: [-2.6, 1.3, -3.5], fov: 52 },
      { f: 48, pos: [-2.1, 0.3, 0.1], look: [-2.55, 1.35, -3.5], fov: 52 },
    ],
    tint: T_LAB,
    bloom: 0.8,
  };
};

// s06 300-335 / s07 335-360: name-tag close-ups (freeze on the tag)
const shot06 = (f: number): ShotRender => {
  const abs = 300 + f;
  const hold = Math.min(abs, EVENTS.steveTag);
  return {
    scene: <LabSet f={hold} doorOpen={1} />,
    cast: [{ char: "steve", pose: "stand", expr: "smirk", position: LAB.doorInside, frame: hold, facing: 0, res: 3 }],
    cam: [{ f: 0, pos: add(LAB.doorInside, [0.2, 1.5, 1.6]), look: add(LAB.doorInside, [0, 1.42, 0]), fov: 38 }],
    creep: 0,
    tint: T_LAB,
  };
};
const shot07 = (f: number): ShotRender => {
  const abs = 335 + f;
  const hold = Math.min(abs, EVENTS.mikeTag);
  const p = add(LAB.doorInside, [0.75, 0, -0.2]);
  return {
    scene: <LabSet f={hold} doorOpen={1} />,
    cast: [{ char: "mike", pose: "stand", expr: "deadpan", position: p, frame: hold, facing: 0, res: 3 }],
    cam: [{ f: 0, pos: add(p, [0.2, 1.52, 1.6]), look: add(p, [0, 1.45, 0]), fov: 38 }],
    creep: 0,
    tint: T_LAB,
  };
};

// s08 360-450: "And they had... powers."
const shot08 = (f: number): ShotRender => {
  const abs = 360 + f;
  const mystic = abs >= 375;
  const g = smooth((abs - (EVENTS.powers - 6)) / 14);
  return {
    scene: <LabSet f={abs} variant={mystic ? "mystic" : "normal"} />,
    cast: [
      { char: "steve", pose: abs >= EVENTS.powers - 8 ? "mystic" : "stand", expr: "mysterious", position: LAB.teen1, frame: abs - (EVENTS.powers - 8), facing: 0, glow: g },
      { char: "mike", pose: abs >= EVENTS.powers - 4 ? "mystic" : "stand", expr: "mysterious", position: LAB.teen2, frame: abs - (EVENTS.powers - 4), facing: 0, glow: g },
    ],
    cam: [
      { f: 0, pos: [0.3, 1.3, 4.3], look: [0.3, 1.25, 0.6], fov: 46 },
      { f: 90, pos: [0.3, 1.28, 3.5], look: [0.3, 1.3, 0.6], fov: 46 },
    ],
    kicks: [EVENTS.powers - 360],
    tint: mystic ? T_MYSTIC : T_LAB,
    bloom: 0.9,
  };
};

// s09 450-515: Steve strokes the spoon, scientists lean in
const shot09 = (f: number): ShotRender => {
  const abs = 450 + f;
  return {
    scene: <LabSet f={abs} heroSpoon={false} />,
    cast: [
      { char: "professor", pose: "leanIn", expr: "stunned", position: LAB.scientist1, frame: abs, facing: 1 },
      { char: "scientist", pose: "leanIn", expr: "stunned", position: LAB.scientist2, frame: abs, facing: -1 },
      { char: "steve", pose: "stareSpoon", expr: "mysterious", position: LAB.subjectSeat, frame: abs, facing: 0, seatHeight: SEAT, tableHeight: 0.78, carry: "spoon", bend: 0 },
    ],
    cam: [
      { f: 0, pos: [0.5, 1.58, 2.35], look: [0.3, 1.0, -0.5], fov: 42 },
      { f: 65, pos: [0.45, 1.5, 1.85], look: [0.3, 1.02, -0.5], fov: 42 },
    ],
    tint: T_LAB,
  };
};

// s10 515-572: macro spoon bends
const shot10 = (f: number): ShotRender => {
  const abs = 515 + f;
  const held: V3 = [0.3, 1.1, 0.32];
  const b = smooth((abs - EVENTS.spoonBend) / 14);
  return {
    scene: (
      <>
        <LabSet f={abs} heroSpoon={false} variant="mystic" />
        <Spoon p={held} r={[0.55, 0, 0]} scale={1.5} bend={b} sparkle={abs >= 528 && abs < 552 ? Math.sin(((abs - 528) / 24) * Math.PI) : 0} sparkleSpin={abs * 0.05} />
      </>
    ),
    cast: [],
    cam: [
      { f: 0, pos: add(held, [-0.04, 0.03, 0.62]), look: add(held, [-0.04, -0.01, 0]), fov: 38 },
      { f: 57, pos: add(held, [-0.04, 0.02, 0.5]), look: add(held, [-0.04, -0.02, 0]), fov: 38 },
    ],
    kicks: [EVENTS.spoonBend + 10 - 515],
    creep: 0,
    tint: T_MYSTIC,
    bloom: 0.8,
  };
};

// s11 572-632: the fuse pops
const shot11 = (f: number): ShotRender => {
  const abs = 572 + f;
  return {
    scene: <LabSet f={abs} fusePop={EVENTS.fusePop} />,
    cast: [{ char: "mike", pose: "handsOver", expr: abs >= EVENTS.fusePop ? "smirk" : "mysterious", position: LAB.subjectStand, frame: abs, facing: 0, glow: abs < EVENTS.fusePop ? 0.5 + 0.3 * Math.sin(abs * 0.5) : clamp01(1 - (abs - EVENTS.fusePop) / 12) }],
    cam: [
      { f: 0, pos: [1.1, 1.3, 1.75], look: [0.95, 1.0, -0.4], fov: 40 },
      { f: 60, pos: [1.1, 1.28, 1.45], look: [0.95, 1.0, -0.4], fov: 40 },
    ],
    kicks: [EVENTS.fusePop - 572],
    tint: T_LAB,
    bloom: 0.8,
  };
};

// s13 716-776: the scientists are stunned
const shot13 = (f: number): ShotRender => {
  const abs = 716 + f;
  const st = abs >= EVENTS.stunned;
  return {
    scene: <LabSet f={abs} fusePop={EVENTS.fusePop} />,
    cast: [
      { char: "professor", pose: st ? "stunned" : "leanIn", expr: st ? "stunned" : "smile", position: add(LAB.scientist1, [0.25, 0, 0.6]), frame: abs - EVENTS.stunned, facing: 0, carry: st ? "clipboard" : null, res: 2.5 },
      { char: "scientist", pose: st ? "stunned" : "leanIn", expr: st ? "stunned" : "smile", position: add(LAB.scientist2, [-0.35, 0, 0.6]), frame: abs - EVENTS.stunned - 2, facing: 0, carry: st ? "clipboard" : null, res: 2.5 },
    ],
    cam: [
      { f: 0, pos: [0.35, 1.45, 2.9], look: [0.35, 1.4, -1.0], fov: 40 },
      { f: 60, pos: [0.35, 1.45, 2.55], look: [0.35, 1.42, -1.0], fov: 40 },
    ],
    kicks: [EVENTS.stunned - 716],
    tint: T_LAB,
  };
};

// s15 852-900: the boys step out, Steve winks
const shot15 = (f: number): ShotRender => {
  const abs = 852 + f;
  const walk = smooth((abs - 852) / 20);
  return {
    scene: <LabSet f={abs} hallway doorOpen={0.85} />,
    cast: [
      { char: "mike", pose: abs < 872 ? "coolWalk" : "stand", expr: "smirk", position: lerp3(add(LAB.hallStand2, [0.1, 0, 0.6]), LAB.hallStand2, walk), frame: abs - 852, facing: 0 },
      { char: "steve", pose: abs >= EVENTS.wink - 2 ? "wink" : abs < 872 ? "coolWalk" : "stand", expr: abs >= EVENTS.wink ? "wink" : "smirk", position: lerp3(add(LAB.hallStand1, [0.1, 0, 0.6]), LAB.hallStand1, walk), frame: abs >= EVENTS.wink - 2 ? abs - (EVENTS.wink - 2) : abs - 852, facing: 0, res: 2.5 },
    ],
    cam: [
      { f: 0, pos: [-1.15, 1.45, -5.8], look: [-2.6, 1.3, -3.6], fov: 50 },
      { f: 28, pos: [-1.3, 1.45, -5.75], look: [-2.6, 1.32, -3.6], fov: 50 },
      { f: 48, pos: [-1.75, 1.48, -5.35], look: [-2.85, 1.45, -4.0], fov: 46 },
    ],
    tint: T_HALL,
  };
};

// s20 1162-1206: the professor tosses the letter
const shot20 = (f: number): ShotRender => {
  const abs = 1162 + f;
  return {
    scene: <LabSet f={abs} />,
    cast: [{ char: "professor", pose: abs >= EVENTS.trashToss - 9 ? "tossLetter" : "readLetter", expr: abs >= EVENTS.trashToss - 9 ? "smirk" : "neutral", position: LAB.deskStand, frame: abs - (EVENTS.trashToss - 9), facing: -1, carry: "letter" }],
    cam: [
      { f: 0, pos: [-0.7, 1.45, 3.4], look: [-2.6, 1.0, 0.35], fov: 48 },
      { f: 44, pos: [-0.8, 1.43, 3.1], look: [-2.6, 1.0, 0.35], fov: 48 },
    ],
    tint: T_LAB,
  };
};

// s21 1206-1270: strict! the dome comes down
const shot21 = (f: number): ShotRender => {
  const abs = 1206 + f;
  return {
    scene: <LabSet f={abs} variant="strict" dome={smooth((abs - 1219) / 25)} />,
    cast: [
      { char: "steve", pose: "sitListen", expr: abs >= EVENTS.domeDown ? "stunned" : "smirk", position: LAB.subjectSeat, frame: abs, facing: 0, seatHeight: SEAT },
      { char: "professor", pose: abs >= 1219 && abs < EVENTS.domeDown + 4 ? "lowerDome" : abs >= EVENTS.domeDown + 4 ? "sternArms" : "stand", expr: "stern", position: LAB.domeStand, frame: abs >= EVENTS.domeDown + 4 ? abs - EVENTS.domeDown - 4 : abs - 1219, facing: 1 },
    ],
    cam: [
      { f: 0, pos: [2.35, 1.55, 3.1], look: [0.3, 0.95, -0.3], fov: 44 },
      { f: 64, pos: [2.1, 1.5, 2.7], look: [0.3, 0.95, -0.3], fov: 44 },
    ],
    kicks: [EVENTS.domeDown - 1206],
    tint: T_STRICT,
  };
};

// s22 1270-1350: Steve strains... nothing
const shot22 = (f: number): ShotRender => {
  const abs = 1270 + f;
  const fizz = abs < EVENTS.fizzle ? 0.55 + 0.25 * Math.sin(abs * 0.9) : clamp01(1 - (abs - EVENTS.fizzle) / 6) * 0.4 * (Math.floor(abs / 2) % 2);
  return {
    scene: <LabSet f={abs} variant="strict" dome={1} />,
    cast: [{ char: "steve", pose: "strain", expr: "strain", position: LAB.subjectSeat, frame: abs - 1270, facing: 0, seatHeight: SEAT, sweat: clamp01((abs - 1275) / 40), glow: fizz, res: 2.5 }],
    cam: [
      { f: 0, pos: [0.3, 1.12, 1.75], look: [0.3, 1.0, -0.5], fov: 40 },
      { f: 80, pos: [0.3, 1.1, 1.35], look: [0.3, 1.02, -0.5], fov: 40 },
    ],
    tint: T_STRICT,
  };
};

// s28 1690-1735: "The lesson?" empty lab
const shot28 = (f: number): ShotRender => {
  const abs = 1690 + f;
  return {
    scene: <LabSet f={abs} variant="empty" heroSpoon={false} />,
    cast: [{ char: "professor", pose: "thinkSpoon", expr: "neutral", position: LAB.deskStand, frame: abs, facing: 0, carry: "bentSpoon" }],
    cam: [
      { f: 0, pos: [-0.85, 1.45, 3.05], look: [-2.45, 1.2, 0.85], fov: 44 },
      { f: 45, pos: [-1.0, 1.45, 2.75], look: [-2.35, 1.25, 0.85], fov: 44 },
    ],
    tint: T_EMPTY,
  };
};

// ------------------------------------------------------------------ study
const chairYawAt = (f: number) => {
  const t = (f - (EVENTS.chairSpin - 14)) / 14;
  if (t <= 0) {
    return Math.PI;
  }
  if (t >= 1) {
    return -0.06 * Math.exp(-(f - EVENTS.chairSpin) / 6) * Math.cos((f - EVENTS.chairSpin) * 0.6);
  }
  return Math.PI * (1 - smooth(t));
};
const T_STUDY = setTint("study", "reveal");

// s16 900-985: the chair spins round, it's Randi
const shot16 = (f: number): ShotRender => {
  const abs = 900 + f;
  return {
    scene: <Study frame={abs} chairYaw={chairYawAt(abs)} />,
    cast: abs >= 931 ? [{ char: "randi", pose: "sitSmirk", expr: "smirk", position: STUDY.chair, frame: abs - 931, facing: 0, seatHeight: STUDY_SEAT_Y, carry: "photos", talking: false }] : [],
    cam: [
      { f: 0, pos: [-0.42, 1.42, 2.15], look: [-0.5, 1.12, -1.4], fov: 44 },
      { f: 85, pos: [-0.45, 1.36, 1.7], look: [-0.5, 1.12, -1.4], fov: 44 },
    ],
    kicks: [EVENTS.chairSpin - 900],
    tint: T_STUDY,
    bloom: 0.65,
  };
};

// s17 985-1035: "On purpose." card flick
const shot17 = (f: number): ShotRender => {
  const abs = 985 + f;
  return {
    scene: <Study frame={abs} />,
    cast: [{ char: "randi", pose: "cardFlick", expr: "smirk", position: STUDY.chair, frame: abs - (EVENTS.card - 12), facing: 0, seatHeight: STUDY_SEAT_Y, res: 3 }],
    cam: [
      { f: 0, pos: [-0.1, 1.28, 0.05], look: [-0.42, 1.14, -1.2], fov: 36 },
      { f: 50, pos: [-0.12, 1.27, -0.15], look: [-0.42, 1.14, -1.2], fov: 36 },
    ],
    tint: T_STUDY,
    bloom: 0.65,
  };
};

// s18 1035-1110: Randi types the letter
const shot18 = (f: number): ShotRender => {
  const abs = 1035 + f;
  return {
    scene: (
      <Study
        frame={abs}
        chairAt="desk"
        typing={abs >= EVENTS.typing && abs < EVENTS.letterPull - 6 ? abs - EVENTS.typing : null}
        sheet={smooth((abs - EVENTS.letterPull) / 8)}
      />
    ),
    cast: [{ char: "randi", pose: "typing", expr: "smirk", position: STUDY.typeSeat, frame: abs, facing: 0, seatHeight: STUDY_SEAT_Y, talking: false }],
    cam: [
      { f: 0, pos: [2.7, 1.5, 0.75], look: [1.9, 1.0, -1.9], fov: 40 },
      { f: 75, pos: [2.6, 1.46, 0.45], look: [1.9, 1.0, -1.9], fov: 40 },
    ],
    tint: setTint("study", "desk"),
    bloom: 0.6,
  };
};

// ------------------------------------------------------------------ press
const reporters = (abs: number, stunnedAt: number | null, facing: 1 | -1 | 0): Cast[] => {
  const ids = ["reporter", "reporter2", "reporter", "reporter2", "reporter", "reporter2"] as const;
  return PRESS_REPORTERS.map((p, i) => {
    const st = stunnedAt !== null && abs >= stunnedAt;
    return {
      char: ids[i],
      pose: st ? "stunned" : "takeNotes",
      expr: st ? "stunned" : "neutral",
      position: p,
      frame: st ? abs - (stunnedAt ?? 0) - (i % 3) : abs + i * 7,
      facing,
      seatHeight: PRESS_SEAT_Y,
      carry: "notepad",
    } as Cast;
  });
};
const photogs = (abs: number): Cast[] => [
  { char: "reporter3", pose: "flashPhoto", expr: "neutral", position: PRESS.photog1, frame: (abs - 1366) % 40, facing: 1, carry: "pressCamera" },
  { char: "reporter3", pose: "flashPhoto", expr: "neutral", position: PRESS.photog2, frame: (abs - 1386) % 44, facing: -1, carry: "pressCamera" },
];
const boys = (abs: number, mikePose: CharacterProps["pose"], mikeFrame: number, mikeExpr: CharacterProps["expr"], mikeTalk = false): Cast[] => [
  { char: "steve", pose: "sitListen", expr: "smirk", position: PRESS.seatSteve, frame: abs, facing: 0, seatHeight: PRESS_SEAT_Y },
  { char: "mike", pose: mikePose, expr: mikeExpr, position: PRESS.seatMike, frame: mikeFrame, facing: 0, seatHeight: PRESS_SEAT_Y, talking: mikeTalk },
];

// s23 1350-1420: press conference wide
const shot23 = (f: number): ShotRender => {
  const abs = 1350 + f;
  return {
    scene: <PressRoom frame={abs} flashes={PRESS_FLASHES} />,
    cast: [
      ...reporters(abs, null, 1),
      ...photogs(abs),
      { char: "randi", pose: "stand", expr: "smile", position: PRESS.podium, frame: abs, facing: 1, talking: talk(abs, 1371, 1450) },
      ...boys(abs, "deadpan", abs, "deadpan"),
    ],
    cam: [
      { f: 0, pos: [-1.95, 2.45, 4.7], look: [0.35, 1.0, -1.4], fov: 52 },
      { f: 70, pos: [-1.8, 2.38, 4.2], look: [0.35, 1.0, -1.4], fov: 52 },
    ],
    tint: pressTint(abs, PRESS_FLASHES),
    bloom: 0.6,
  };
};

// s24 1420-1500: Randi asks the boys
const shot24 = (f: number): ShotRender => {
  const abs = 1420 + f;
  return {
    scene: <PressRoom frame={abs} flashes={PRESS_FLASHES} />,
    cast: [
      { char: "randi", pose: abs >= EVENTS.askGesture - 4 ? "podiumAsk" : "stand", expr: "smile", position: PRESS.podium, frame: abs - (EVENTS.askGesture - 4), facing: 1, talking: false },
      ...boys(abs, "deadpan", abs, "deadpan"),
    ],
    cam: [
      { f: 0, pos: [-3.0, 1.72, 2.6], look: [-0.45, 1.12, -0.9], fov: 38 },
      { f: 80, pos: [-2.85, 1.68, 2.25], look: [-0.45, 1.12, -0.9], fov: 38 },
    ],
    tint: pressTint(abs, PRESS_FLASHES),
  };
};

// s25 1500-1590: push in on Mike, he leans into the microphone
const shot25 = (f: number): ShotRender => {
  const abs = 1500 + f;
  return {
    scene: <PressRoom frame={abs} flashes={PRESS_FLASHES} />,
    cast: boys(abs, abs >= EVENTS.leanMic ? "leanMic" : "deadpan", abs >= EVENTS.leanMic ? abs - EVENTS.leanMic : abs, "deadpan"),
    cam: [
      { f: 0, pos: [1.18, 1.28, 1.7], look: [1.3, 1.08, -1.6], fov: 40 },
      { f: 90, pos: [1.24, 1.2, 0.55], look: [1.3, 1.08, -1.6], fov: 40 },
    ],
    creep: 0,
    tint: pressTint(abs, PRESS_FLASHES),
  };
};

// s26 1590-1655: "To be quite honest... we cheat."
const shot26 = (f: number): ShotRender => {
  const abs = 1590 + f;
  return {
    scene: <PressRoom frame={abs} flashes={PRESS_FLASHES} />,
    cast: [{ char: "mike", pose: "leanMic", expr: "deadpan", position: PRESS.seatMike, frame: 40, facing: 0, seatHeight: PRESS_SEAT_Y, talking: talk(abs, 1593, 1662), res: 3 }],
    cam: [
      { f: 0, pos: [1.18, 1.14, -0.42], look: [1.3, 1.1, -1.62], fov: 34 },
      { f: 65, pos: [1.2, 1.13, -0.58], look: [1.3, 1.1, -1.62], fov: 34 },
    ],
    creep: 0.0015,
    tint: pressTint(abs, PRESS_FLASHES),
  };
};

// s27 1655-1690: jaws drop, flash storm
const shot27 = (f: number): ShotRender => {
  const abs = 1655 + f;
  return {
    scene: <PressRoom frame={abs} flashes={PRESS_FLASHES} />,
    cast: [...reporters(abs, EVENTS.cheatKick, 0), ...photogs(abs)],
    cam: [
      { f: 0, pos: [1.05, 1.5, -0.95], look: [-0.25, 1.05, 2.4], fov: 52 },
      { f: 35, pos: [1.0, 1.48, -0.8], look: [-0.25, 1.05, 2.4], fov: 52 },
    ],
    kicks: [0, 3],
    tint: pressTint(abs, PRESS_FLASHES),
    bloom: 0.6,
  };
};

// ------------------------------------------------------------------ stage
// s30 1830-1880: the spotlight bangs on
const shot30 = (f: number): ShotRender => {
  const abs = 1830 + f;
  return {
    scene: <Stage frame={abs} spot={SPOT} />,
    cast: abs >= SPOT ? [{ char: "banachek", pose: "stand", expr: "showman", position: STAGE.centre, frame: abs - SPOT, facing: 0 }] : [],
    cam: [
      { f: 0, pos: [0.15, 1.25, 7.4], look: [0, 1.9, 0], fov: 48 },
      { f: 50, pos: [0.15, 1.22, 7.0], look: [0, 1.9, 0], fov: 48 },
    ],
    kicks: [SPOT - 1830],
    tint: stageTint(abs, SPOT, MARQ),
    bloom: 0.6,
  };
};

// s31 1880-1950: Banachek bends a spoon
const shot31 = (f: number): ShotRender => {
  const abs = 1880 + f;
  return {
    scene: <Stage frame={abs} spot={SPOT} />,
    cast: [{ char: "banachek", pose: "showSpoon", expr: "showman", position: STAGE.centre, frame: abs - 1880, facing: 0, carry: "spoon", bend: smooth((abs - EVENTS.stageSpoon) / 14), res: 2.5 }],
    cam: [
      { f: 0, pos: [0.15, 0.6, 5.6], look: [0, 1.25, 0], fov: 30 },
      { f: 70, pos: [0.14, 0.6, 5.0], look: [0, 1.3, 0], fov: 30 },
    ],
    tint: stageTint(abs, SPOT, MARQ),
    bloom: 0.6,
  };
};

// s32 1950-2034 + s33 2034-2124: the marquee lights up, he bows; end card
const shot32 = (f: number): ShotRender => {
  const abs = 1950 + f;
  const bowAt = EVENTS.marquee + 4;
  return {
    scene: <Stage frame={abs} spot={SPOT} marquee={MARQ} />,
    cast: [{ char: "banachek", pose: abs >= bowAt && abs < bowAt + 40 ? "bow" : "showSpoon", expr: "showman", position: STAGE.centre, frame: abs >= bowAt && abs < bowAt + 40 ? abs - bowAt : 60, facing: 0, carry: abs >= bowAt && abs < bowAt + 40 ? null : "bentSpoon", bend: 1 }],
    cam:
      abs < EVENTS.endCard
        ? [
            { f: 0, pos: STAGE.audienceEye, look: [0, 2.15, 0], fov: 50 },
            { f: 84, pos: add(STAGE.audienceEye, [0, 0.05, -0.4]), look: [0, 2.15, 0], fov: 50 },
          ]
        : [
            { f: 84, pos: [0, 1.0, 7.6], look: [0, 2.4, -0.5], fov: 50 },
            { f: 174, pos: [0, 1.05, 7.2], look: [0, 2.4, -0.5], fov: 50 },
          ],
    creep: abs < EVENTS.endCard ? 0.0015 : 0,
    tint: stageTint(abs, SPOT, MARQ),
    bloom: 0.7,
  };
};

type Def = { from: number; to: number; render: (f: number) => ShotRender };
const DEFS: Def[] = [
  { from: 0, to: 56, render: shot01 },
  { from: 56, to: 110, render: shot02 },
  { from: 180, to: 252, render: shot04 },
  { from: 252, to: 300, render: shot05 },
  { from: 300, to: 335, render: shot06 },
  { from: 335, to: 360, render: shot07 },
  { from: 360, to: 450, render: shot08 },
  { from: 450, to: 515, render: shot09 },
  { from: 515, to: 572, render: shot10 },
  { from: 572, to: 632, render: shot11 },
  { from: 716, to: 776, render: shot13 },
  { from: 852, to: 900, render: shot15 },
  { from: 900, to: 985, render: shot16 },
  { from: 985, to: 1035, render: shot17 },
  { from: 1035, to: 1110, render: shot18 },
  { from: 1162, to: 1206, render: shot20 },
  { from: 1206, to: 1270, render: shot21 },
  { from: 1270, to: 1350, render: shot22 },
  { from: 1350, to: 1420, render: shot23 },
  { from: 1420, to: 1500, render: shot24 },
  { from: 1500, to: 1590, render: shot25 },
  { from: 1590, to: 1655, render: shot26 },
  { from: 1655, to: 1690, render: shot27 },
  { from: 1690, to: 1735, render: shot28 },
  { from: 1830, to: 1880, render: shot30 },
  { from: 1880, to: 1950, render: shot31 },
  { from: 1950, to: 2124, render: shot32 },
];

const ShotLayer: React.FC<{ def: Def }> = ({ def }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <ShotCanvas r={def.render(f)} f={f} />
    </AbsoluteFill>
  );
};

type Layer = { from: number; to: number; el: (f: number) => React.ReactNode; subsTop?: number };
// Full-screen 2D inserts (subsTop moves the subtitles off the insert's text)
const LAYERS: Layer[] = [
  { from: 110, to: 180, el: (f) => <NewspaperInsert frame={f} duration={70} />, subsTop: 1580 },
  { from: 632, to: 716, el: (f) => <GhostPolaroid frame={f} duration={84} ghostAt={EVENTS.ghost - 632} />, subsTop: 1440 },
  { from: 776, to: 852, el: (f) => <LabReport frame={f} duration={76} stampAt={EVENTS.stamps - 776} />, subsTop: 1450 },
  { from: 1110, to: 1162, el: (f) => <LetterInsert frame={f} duration={52} />, subsTop: 1440 },
  { from: 1735, to: 1830, el: (f) => <DiplomaInsert frame={f} duration={95} stampAt={EVENTS.foolStamp - 1735} bubbleAt={1779 - 1735} />, subsTop: 1420 },
];
// Overlays on top of 3D shots (no subtitle move)
const OVERLAYS: { from: number; to: number; el: (f: number) => React.ReactNode }[] = [
  { from: EVENTS.yearTitle, to: 56, el: (f) => <YearTitle frame={f} year="1979" top={200} hideAt={36} /> },
  { from: EVENTS.steveTag, to: 335, el: (f) => <NameTag frame={f} name="STEVE" age="17" color="#e8a33a" side="left" /> },
  { from: EVENTS.mikeTag, to: 360, el: (f) => <NameTag frame={f} name="MIKE" age="18" color="#3f8ee0" side="right" /> },
  { from: EVENTS.fusePop, to: EVENTS.fusePop + 8, el: (f) => <Flash frame={f} strength={0.75} color="#fff6d8" /> },
  { from: EVENTS.pressYear, to: 1420, el: (f) => <YearTitle frame={f} year="1983" top={200} hideAt={40} /> },
  { from: EVENTS.cheatKick, to: EVENTS.cheatKick + 8, el: (f) => <Flash frame={f} strength={0.8} /> },
  { from: SPOT, to: SPOT + 6, el: (f) => <Flash frame={f} strength={0.5} len={5} /> },
];

const LayerHost: React.FC<{ render: (f: number) => React.ReactNode }> = ({ render }) => {
  const f = useCurrentFrame();
  return <>{render(f)}</>;
};

export const AlphaVideo: React.FC<{ music: boolean }> = ({ music }) => {
  const frame = useCurrentFrame();
  const active = LAYERS.find((l) => frame >= l.from && frame < l.to);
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
      <Subtitles hideAfter={67.75} top={active?.subsTop ?? 1230} />
      <Sequence from={EVENTS.endCard}>
        <EndCard />
      </Sequence>
      <Audio src={staticFile(music ? "audio/mix_music.wav" : "audio/mix_nomusic.wav")} />
    </AbsoluteFill>
  );
};
