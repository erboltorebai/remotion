// Public API of the world sets. See README.md and anchors.ts for anchor meanings.
// World A
export { Campus } from "./Campus";
export type { CampusProps } from "./Campus";
export { Lab, signLevel } from "./Lab";
export type { LabProps, LabVariant } from "./Lab";
export { Limo, limoPose, LIMO_LEN, GiantCheck, giantCheckTex, Confetti, LampPost } from "./propsCampusA";
export { Spoon, Fork, BellJar, FuseBox, meterNeedle, MysticSparkles, Twinkle, Smoke, glassMat, steelMat } from "./propsLabA";
export { zenerTex, ZENERS, drawZener } from "./paintLabA";
export type { Zener } from "./paintLabA";
// Anchors + tints
export { CAMPUS, CAMPUS_DIMS, LAB, LAB_DIMS } from "./anchors";
export type { Anchors } from "./anchors";
export { setTint } from "./tint";
export type { SetName } from "./tint";
export { GlowSprite } from "./props";
// World B (see B_EXPORTS.md)
export { Study, SwivelChair, Typewriter } from "./Study";
export type { StudyProps, SwivelChairProps, TypewriterProps } from "./Study";
export { PressRoom, flashSpot } from "./PressRoom";
export type { PressRoomProps } from "./PressRoom";
export { Stage, spotK, washK } from "./Stage";
export type { StageProps } from "./Stage";
export { LightCone, Haze, FlashBurst, flashEnv, flashSum } from "./fxB";
export {
  STUDY,
  PRESS,
  STAGE,
  PRESS_REPORTERS,
  PRESS_CHAIRS,
  FLASH_SPOTS,
  STUDY_SEAT_Y,
  STUDY_DESK_Y,
  PRESS_SEAT_Y,
  PRESS_TABLE_Y,
  B_TINTS,
  pressTint,
  stageTint,
} from "./anchorsB";
