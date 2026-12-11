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
  // ---- "Hello, Petey"
  | "popoff" // 80s TV showman preacher
  | "elizabeth" // his wife, backstage at the mic
  | "randi" // white-bearded skeptic
  | "host" // generic late-night TV host
  | "lady" // church hat, floral dress
  | "grandpa" // cardigan + cane
  | "fan1" // side ponytail, neon sweater
  | "fan2"; // moustache, denim jacket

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
  // ---- "Hello, Petey"
  | "preach" // mic at the mouth, other arm sweeping up (40 f)
  | "preachWalk" // strutting stage walk with the mic (24 f)
  | "armsUp" // triumphant V (30 f pump)
  | "pointLens" // front: points straight into the camera (raise 0-6, jab)
  | "pointCrowd" // side: points forward along facing (raise 0-6, search sway)
  | "pointUp" // points up to heaven, face lifted (raise 0-8)
  | "receive" // fingertips at the temple, eyes shut, sway (60 f)
  | "touchEar" // finger to the ear, listening; nod 40-52
  | "accuse" // at a podium, indignant finger jabs (10 f)
  | "showEarpiece" // earpiece pinched up by the face, sheepish (0-8)
  | "pocketsOut" // pockets turned out, moth flutters out (one-shot)
  | "sellWater" // bottle up by the grin, thumb up (30 f bounce)
  | "sitMic" // elizabeth: seated, mic at the mouth, reading a prayer card
  | "whisperMic" // elizabeth: seated, leaning in, hand cupped round the mic
  | "sitArmsCrossed" // seated, arms crossed, unimpressed
  | "operaGlasses" // seated, opera glasses raised to the eyes (0-8)
  | "openBriefcase" // seated, briefcase on the lap opens on the scanner (0-10)
  | "listenHeadphones" // seated, headphones on, hand pressing a cup, scanner on the lap
  | "holdTape" // seated, raises a VHS tape high (0-8)
  | "sitDesk" // host: seated at the desk, leaning in, intrigued
  | "handsCheeks" // hands on cheeks, gasp; seated if seatHeight is given
  | "frozenAmazed" // standing with the cane, frozen, mouth O
  | "cheer" // arms up, jumping (16 f)
  | "sitClap"; // seated, clapping (10 f)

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
  // ---- "Hello, Petey"
  | "knowing" // half lids, smirk, one brow up
  | "mystic" // eyes shut, serene
  | "sheepish" // awkward grin, sweat drop
  | "skeptical" // one brow up, flat mouth, slight squint
  | "listening" // wide eyes, brows up, focused
  | "gasp" // O mouth, wide eyes
  | "whisper"; // small pursed mouth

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
  // ---- "Hello, Petey"
  | "mic" // 80s corded handheld mic (chrome + gold)
  | "operaGlasses"
  | "briefcaseScanner" // open briefcase with a radio scanner (lap / held)
  | "vhsTape"
  | "waterBottle" // sparkly "MIRACLE SPRING WATER"
  | "earpieceHeld" // tiny earpiece pinched by the face
  | "cane"
  | "prayerCard"
  | "handMic" // Elizabeth's black mic with a talk switch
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
  | "serene"; // closed, peaceful down-curves with lashes (mystic)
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
  | "awkward" // clenched wide grimace-grin (sheepish)
  | "purse"; // small pursed lips (whisper)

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
  "preach",
  "preachWalk",
  "armsUp",
  "pointLens",
  "pointCrowd",
  "pointUp",
  "receive",
  "touchEar",
  "accuse",
  "showEarpiece",
  "pocketsOut",
  "sellWater",
  "sitMic",
  "whisperMic",
  "sitArmsCrossed",
  "operaGlasses",
  "openBriefcase",
  "listenHeadphones",
  "holdTape",
  "sitDesk",
  "handsCheeks",
  "frozenAmazed",
  "cheer",
  "sitClap",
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
  "knowing",
  "mystic",
  "sheepish",
  "skeptical",
  "listening",
  "gasp",
  "whisper",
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
  "sitMic",
  "whisperMic",
  "sitArmsCrossed",
  "operaGlasses",
  "openBriefcase",
  "listenHeadphones",
  "holdTape",
  "sitDesk",
  "sitClap",
];

// Poses that are seated only when a seatHeight is given (else standing)
export const FLEX_SEATED_POSES: Pose[] = ["outraged", "jawDrop", "handsCheeks"];
export const isSeatedPose = (pose: Pose, seatHeight: number | null | undefined) =>
  SEATED_POSES.includes(pose) || (FLEX_SEATED_POSES.includes(pose) && seatHeight != null);

