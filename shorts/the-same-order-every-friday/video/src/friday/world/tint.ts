// CSS colour multiplied onto character cards for each set / variant (scene light colour).
export type SetName = "street" | "living" | "shop";

const TINTS: Record<string, string> = {
  "street:nightRain": "#b3bde6",
  "street:dayGray": "#d9dbe0",
  "street:nightClear": "#c3c6ea",
  "street:porch": "#ffdcb4", // under a lit porch light / warm doorway
  "living:warm": "#ffe6c8",
  "living:dim": "#8f9cc9",
  "living:golden": "#ffd7a6",
  "shop:default": "#fff0dd",
  "shop:gray": "#dcdcdc",
};

export function setTint(set: SetName, variant?: string): string {
  const v =
    variant ??
    (set === "street" ? "nightRain" : set === "living" ? "warm" : "default");
  return TINTS[`${set}:${v}`] ?? "#ffffff";
}
