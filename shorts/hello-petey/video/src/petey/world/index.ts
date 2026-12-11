// Public API of the world sets. See README.md and anchors.ts for anchor meanings.
// World A: crusade hall
export { Stage } from "./Stage";
export type { StageProps, StageVariant } from "./Stage";
export { Podium, ParCan, Beam, FoldingChairs, FlowerUrn, Palm } from "./propsA";
export { SEATS, crowdIdsNear } from "./crowdA";
// Anchors + tints
export { STAGE, HALL, HERO_SEATS, rowY, rowZ } from "./anchors";
export type { Anchors } from "./anchors";
export { setTint, mixTint } from "./tint";
export type { SetName } from "./tint";
export { GlowSprite } from "./props";
