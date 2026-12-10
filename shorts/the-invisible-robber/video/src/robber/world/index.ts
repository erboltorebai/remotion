// Public API of the world sets. See README.md and anchors.ts for anchor meanings.
// World A
export { Apartment } from "./Apartment";
export type { ApartmentProps } from "./Apartment";
export { Bank } from "./Bank";
export type { BankProps, BankVariant } from "./Bank";
export { BankStreet } from "./BankStreet";
export type { BankStreetProps } from "./BankStreet";
export { policeFlash, recBlink, SecurityCamera, CRT, VCR, PoliceCar } from "./propsA";
export { BRIDGE } from "./BridgeA";
// World B
export { PoliceRoom } from "./PoliceRoom";
export type { PoliceRoomProps } from "./PoliceRoom";
export { Office } from "./Office";
export type { OfficeProps } from "./Office";
export { Lemon, LemonHalf, lemonCenter, glossyToon } from "./lemonProps";
export type { LemonProps } from "./lemonProps";
export { cctvPictureTex, newspaperTex, chalkboardTex, dkCurvePoints } from "./paintB";
// Anchors + tints
export { APT, BANK, BANKST, POLICE, OFFICE, CCTV_PLATE, CCTV_NORMAL, CCTV_AIM } from "./anchors";
export type { Anchors } from "./anchors";
export { setTint, aptPoliceTint } from "./tint";
export type { SetName } from "./tint";
export { GlowSprite } from "./props";
