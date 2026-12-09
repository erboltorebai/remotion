// CSS colour multiplied onto character cards for each set / variant (scene light colour).
export type SetName = "street" | "living" | "shop" | "home" | "leo";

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
  "street:golden": "#ffd6a8", // Sunday late-afternoon sun
  "home:night": "#9aa6d6", // cool room; use "home:nightLamp" for faces inside the pendant pool
  "home:nightLamp": "#ffd7b0",
  "home:phoneGlow": "#cfd8ff", // face lit by the phone screen at night
  "home:golden": "#ffd3a0",
  "home:warmNight": "#ffdcb8",
  "home:candle": "#ffc890", // close-ups over the cake candles
  "leo:night": "#a8b4e6", // cool window light; add warmth if near the desk lamp
  "leo:foster": "#d6d8d8", // washed-out daylight
};

export function setTint(set: SetName, variant?: string): string {
  const v =
    variant ??
    (set === "street"
      ? "nightRain"
      : set === "living"
        ? "warm"
        : set === "home"
          ? "nightLamp"
          : set === "leo"
            ? "night"
            : "default");
  return TINTS[`${set}:${v}`] ?? "#ffffff";
}
