// Public API of the world sets. See README.md and anchors.ts for anchor meanings.
// World A: crusade hall
export { Stage } from "./Stage";
export type { StageProps, StageVariant } from "./Stage";
export { Podium, ParCan, Beam, FoldingChairs, FlowerUrn, Palm } from "./propsA";
export { SEATS, crowdIdsNear } from "./crowdA";
// World B: backstage + TV studio (see B_EXPORTS.md)
export { Backstage } from "./Backstage";
export type { BackstageProps, BackstageVariant } from "./Backstage";
export { Studio } from "./Studio";
export type { StudioProps, StudioVariant } from "./Studio";
export { Transmitter, MicStand, HandMic, CardStack, WaterBottle, Twinkle } from "./propsB";
// Anchors + tints
export { STAGE, HALL, HERO_SEATS, rowY, rowZ, BACK, STUDIO } from "./anchors";
export type { Anchors } from "./anchors";
export { setTint, mixTint } from "./tint";
export type { SetName } from "./tint";
export { GlowSprite } from "./props";
