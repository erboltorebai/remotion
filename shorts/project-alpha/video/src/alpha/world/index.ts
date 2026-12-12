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
