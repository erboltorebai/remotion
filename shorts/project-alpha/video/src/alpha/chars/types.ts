export type CharId =
  | "jake"
  | "harold"
  | "neighbor"
  | "oldwoman"
  | "martha"
  | "leo"
  | "leokid"
  // ---- "The Invisible Robber"
  | "wheeler"
  | "teller"
  | "cop"
  | "cop2"
  | "detective"
  | "dunning"
  | "kruger"
  // ---- "The Fake Psychics"
  | "steve"
  | "mike"
  | "millionaire"
  | "professor"
  | "scientist"
  | "randi"
  | "reporter"
  | "reporter2"
  | "reporter3"
  | "banachek";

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
  | "sitTender" // martha: hand on heart, watching lovingly
  // ---- "The Invisible Robber"
  | "strut" // cocky bouncy walk cycle
  | "squeezeLemon" // squeezes a lemon half over his upturned face
  | "rubFace" // rubs lemon halves on both cheeks, eyes shut, smug
  | "holdUpLemon" // lemon raised like a trophy, other fist on the hip
  | "selfie" // arm out with the Polaroid, lens pointing UP; flash + eject
  | "admirePhoto" // holds the Polaroid photo, giddy
  | "shrug" // happy shrug, palms up
  | "lookUpCam" // head tilted up at a ceiling camera
  | "thumbsUp" // thumbs-up toward a camera above
  | "skipBag" // skipping with the money bag over the shoulder
  | "escorted" // walking, hands behind the back
  | "sitWatch" // seated, leaning forward on the knees, watching
  | "outraged" // arms out, palms up ("But I wore the juice!"); seated if seatHeight is given
  | "jawDrop" // one-shot jaw drop 0-8; seated if seatHeight is given
  | "handsUpScared" // teller: one hand up, the other offering cash, trembling
  | "escort" // cop: walking, gripping the arm of someone beside / in front
  | "armsCrossed" // anyone: arms folded over the chest
  | "pointRemote" // detective: remote pointed at the TV, coffee in the other hand
  | "readPaper" // open newspaper in both hands
  | "laugh" // standing laugh, hand on the belly
  | "think" // hand on the chin
  | "pointBoard" // points at a board with chalk
  | "proud" // hands on hips, chest out
  // ---- "The Fake Psychics"
  | "presentCheck" // both hands on one end of the giant check (carry checkLeft / checkRight / giantCheck)
  | "stepOut" // one-shot 0-15: rises out of a car, then stands (small wave 18-44)
  | "coolWalk" // slow swagger walk cycle (COOL_CYCLE / COOL_SPEED)
  | "mystic" // hands raised forward, fingers spread, narrowed eyes, hover (pair with glow)
  | "stareSpoon" // seated at a table: spoon held by the handle end, other hand rubs the neck
  | "handsOver" // hands hovering palms-down over a box on the table (seated if seatHeight)
  | "wink" // one-shot wink 2-10 to camera, sly grin
  | "strain" // seated, fingertips at the temples, scrunched face (pair with sweat)
  | "leanMic" // seated, leans toward a table mic 0-20, holds
  | "deadpan" // seated at the mic, flat face, tiny shrug 0-12
  | "stunned" // one-shot 0-8 jaw drop, clipboard / notepad pressed to the chest (seated if seatHeight)
  | "leanIn" // hands on knees, leaning in, peering
  | "proudArms" // one-shot 0-8 arms spread wide, then holds
  | "readLetter" // reads a typed sheet in both hands
  | "tossLetter" // one-shot: shrug 0-5, crumple 4-9, flick over the shoulder (release 9), ball flies 9-19
  | "lowerDome" // both hands lower a bell jar 0-25 (jar itself is the set's)
  | "sternArms" // arms crossed, stern face
  | "thinkSpoon" // holds a bent spoon up, hand on the chin
  | "sitSmirk" // seated, fingers steepled (carry photos: shows two photos)
  | "cardFlick" // hand up 0-8, a playing card pops between the fingers at 10 (seated if seatHeight)
  | "typing" // seated typing cycle (TYPE_CYCLE)
  | "podiumAsk" // at a podium, turns + open-hand gesture to screen-right 0-12 (mirror = left)
  | "flashPhoto" // raises the press camera 0-8, flash 12-16
  | "takeNotes" // scribbling on a notepad (seated if seatHeight)
  | "showSpoon" // spoon held up at eye level (bend prop / carry bentSpoon)
  | "bow"; // showman bow: down 0-10, hold, up 24-34, then arm out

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
  | "hopeful"
  | "smug"
  | "genius"
  | "amazed"
  | "outraged"
  | "squint"
  | "confused"
  // ---- "The Fake Psychics"
  | "mysterious"
  | "smirk"
  | "stunned"
  | "strain"
  | "wink"
  | "deadpan"
  | "stern"
  | "showman";

export type Carry =
  | "box"
  | "twoBoxes"
  | "envelope"
  | "letter"
  | "phone"
  | "flowers"
  | "lemon"
  | "lemonHalves"
  | "polaroidCam"
  | "polaroidPhoto"
  | "moneyBag"
  | "newspaper"
  | "chalk"
  | "coffee"
  | "remote"
  // ---- "The Fake Psychics"
  | "spoon"
  | "bentSpoon"
  | "giantCheck" // whole novelty check (1.2 m) held by one person
  | "checkLeft" // holds the LEFT end of the 1.6 m check (draws the left half); partner checkRight CHECK_PAIR_SPACING to the right
  | "checkRight"
  | "clipboard"
  | "photos"
  | "playingCard"
  | "pressCamera"
  | "notepad"
  | "microphone"
  | null;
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
  | "shut" // gently closed, sad
  | "sting" // > < squeezed shut (lemon in the eyes), little tear
  | "huge" // giant whites, tiny pupils (jaw drop)
  | "wide" // wide whites + pupils (outrage)
  | "smug" // heavy lids, cheeks pushed up
  | "spark" // big eyes with a star catchlight (genius)
  | "narrow" // narrowed slit, lid sloping to the nose (mysterious)
  | "wink" // closed happy arc with a lash (winking eye)
  | "flat" // heavy flat lids (deadpan)
  | "stare"; // intense whites + pupils, lids pressed (staring hard)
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
  | "puff" // pursed lips (cheeks puffed)
  | "grin" // wide closed toothy grin
  | "smugGrin" // lopsided toothy grin
  | "openGrin" // open delighted smile with top teeth
  | "yell" // wide open shout
  | "drop" // jaw-drop oval (stretched by FaceOv.jaw)
  | "skew" // small crooked line (confused)
  | "grit" // clenched teeth (strain)
  | "flat" // dead straight line (deadpan)
  | "tight"; // short down-turned pressed line (stern)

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
  "strut",
  "squeezeLemon",
  "rubFace",
  "holdUpLemon",
  "selfie",
  "admirePhoto",
  "shrug",
  "lookUpCam",
  "thumbsUp",
  "skipBag",
  "escorted",
  "sitWatch",
  "outraged",
  "jawDrop",
  "handsUpScared",
  "escort",
  "armsCrossed",
  "pointRemote",
  "readPaper",
  "laugh",
  "think",
  "pointBoard",
  "proud",
  "presentCheck",
  "stepOut",
  "coolWalk",
  "mystic",
  "stareSpoon",
  "handsOver",
  "wink",
  "strain",
  "leanMic",
  "deadpan",
  "stunned",
  "leanIn",
  "proudArms",
  "readLetter",
  "tossLetter",
  "lowerDome",
  "sternArms",
  "thinkSpoon",
  "sitSmirk",
  "cardFlick",
  "typing",
  "podiumAsk",
  "flashPhoto",
  "takeNotes",
  "showSpoon",
  "bow",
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
  "smug",
  "genius",
  "amazed",
  "outraged",
  "squint",
  "confused",
  "mysterious",
  "smirk",
  "stunned",
  "strain",
  "wink",
  "deadpan",
  "stern",
  "showman",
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
  "sitWatch",
  "stareSpoon",
  "strain",
  "leanMic",
  "deadpan",
  "sitSmirk",
  "typing",
];

// Poses that are seated only when a seatHeight is given (else standing)
export const FLEX_SEATED_POSES: Pose[] = [
  "outraged",
  "jawDrop",
  "handsOver",
  "stunned",
  "cardFlick",
  "takeNotes",
  "flashPhoto",
  "readLetter",
  "tossLetter",
];
export const isSeatedPose = (pose: Pose, seatHeight: number | null | undefined) =>
  SEATED_POSES.includes(pose) || (FLEX_SEATED_POSES.includes(pose) && seatHeight != null);

