export type CharId = "jake" | "harold" | "neighbor" | "oldwoman";

export type Pose =
  | "stand"
  | "walk"
  | "run"
  | "holdBox"
  | "holdTwoBoxes"
  | "knock"
  | "shakeHead"
  | "doorway" // standing in doorway, welcoming hand
  | "sitEat"
  | "sitTalk"
  | "sitLaugh"
  | "sitListen"
  | "sitHoldPhoto"
  | "sitPickPepperoni"
  | "standWindow" // seen from behind/3-4 back, looking out a window, hand on cane
  | "standPhone" // holding a rotary phone receiver to the ear
  | "holdEnvelope" // offering an envelope (neighbor) / receiving (jake)
  | "sitSteps"
  | "sitStepsRead"
  | "sitStepsCry";

export type Expr =
  | "neutral"
  | "smile"
  | "laugh"
  | "sad"
  | "surprised"
  | "cry"
  | "talk"
  | "sly"
  | "tender";

export type Carry = "box" | "twoBoxes" | "envelope" | "letter" | null;
export type PhotoKind = "margaret" | "war";

export const ALL_POSES: Pose[] = [
  "stand",
  "walk",
  "run",
  "holdBox",
  "holdTwoBoxes",
  "knock",
  "shakeHead",
  "doorway",
  "sitEat",
  "sitTalk",
  "sitLaugh",
  "sitListen",
  "sitHoldPhoto",
  "sitPickPepperoni",
  "standWindow",
  "standPhone",
  "holdEnvelope",
  "sitSteps",
  "sitStepsRead",
  "sitStepsCry",
];

export const ALL_EXPRS: Expr[] = [
  "neutral",
  "smile",
  "laugh",
  "sad",
  "surprised",
  "cry",
  "talk",
  "sly",
  "tender",
];

export const SEATED_POSES: Pose[] = [
  "sitEat",
  "sitTalk",
  "sitLaugh",
  "sitListen",
  "sitHoldPhoto",
  "sitPickPepperoni",
  "sitSteps",
  "sitStepsRead",
  "sitStepsCry",
];
