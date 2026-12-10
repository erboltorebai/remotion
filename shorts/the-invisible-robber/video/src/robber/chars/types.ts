export type CharId = "jake" | "harold" | "neighbor" | "oldwoman" | "martha" | "leo" | "leokid";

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
  | "sitStepsCry"
  // ---- "The Wrong Number"
  | "sitPhone" // martha: phone low in both hands, thumbs tapping
  | "sitPhoneShake" // martha: trembling phone up front, raises it to the ear 37..47
  | "sitPhoneEar" // martha / leo: phone at the ear, other hand resting
  | "sitHandMouth" // martha: phone at the ear, other hand over the mouth, tears
  | "standPhoneChest" // martha: back / 3-4 back, phone held to the chest
  | "standFlowers" // leo: bouquet in both hands, shy sway
  | "sitBedPhone" // leo: bed edge, elbows on knees, phone at ear, rubs neck
  | "sitBedPhoneCry" // leo: same, head low, eyes shut, hand on forehead, tears
  | "sitAloneTable" // leokid: chin on folded arms on the table
  | "blowCandles" // leo: wind-up 0-8, blow 8-22, then sits back laughing
  | "sitTender"; // martha: hand on heart, watching lovingly

export type Expr =
  | "neutral"
  | "smile"
  | "laugh"
  | "sad"
  | "surprised"
  | "cry"
  | "talk"
  | "sly"
  | "tender"
  | "nervous"
  | "teary"
  | "shock"
  | "hopeful";

export type Carry = "box" | "twoBoxes" | "envelope" | "letter" | "phone" | "flowers" | null;
export type PhotoKind = "margaret" | "war";

// Face parts (shared by toon.ts and the pose face overrides in poses.ts)
export type EyeT =
  | "dot"
  | "big"
  | "happy"
  | "squeeze"
  | "half"
  | "downcast"
  | "soft"
  | "wet" // shining, watery eyes
  | "hope" // big sparkly eyes
  | "shock" // whites + small pupils
  | "shut"; // gently closed, sad
export type MouthT =
  | "line"
  | "smile"
  | "softSmile"
  | "laugh"
  | "frown"
  | "o"
  | "cry"
  | "smirk"
  | "talk"
  | "wobble" // nervous wavy line
  | "pressed" // quivering pressed lips
  | "gasp" // tall open O
  | "softOpen" // small open smile
  | "shy" // closed lopsided small smile
  | "puff"; // pursed lips (cheeks puffed)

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
  "sitPhone",
  "sitPhoneShake",
  "sitPhoneEar",
  "sitHandMouth",
  "standPhoneChest",
  "standFlowers",
  "sitBedPhone",
  "sitBedPhoneCry",
  "sitAloneTable",
  "blowCandles",
  "sitTender",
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
  "nervous",
  "teary",
  "shock",
  "hopeful",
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
  "sitPhone",
  "sitPhoneShake",
  "sitPhoneEar",
  "sitHandMouth",
  "sitBedPhone",
  "sitBedPhoneCry",
  "sitAloneTable",
  "blowCandles",
  "sitTender",
];
