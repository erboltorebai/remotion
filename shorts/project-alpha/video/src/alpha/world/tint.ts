// CSS colour multiplied onto character cards for each set / variant (the scene's key light colour).
import { B_TINTS, pressTint, stageTint } from "./anchorsB";

export type SetName = "campus" | "lab" | "study" | "press" | "stage";

const TINTS: Record<string, string> = {
  // Campus (sunny autumn afternoon, sun from the front-right)
  "campus:day": "#fff1dc",
  "campus:arch": "#f6e2c8", // standing on the landing in front of the arch (warm bounce from the stone)
  // Lab
  "lab:normal": "#fff0dc", // warm day lab
  "lab:mystic": "#d8b4ff", // dim purple/cyan "powers" light
  "lab:strict": "#eef5ff", // cool, bright, serious
  "lab:empty": "#f2c08a", // late evening, warm desk lamp (at deskStand); away from the lamp ~#8a8ab0
  "lab:backlit": "#a89a8c", // teens entering through the open door (strong hallway backlight behind them)
  "lab:hallway": "#f6efdc", // in the corridor (s15)
  // World B: study:default|reveal|desk, press:default, stage:dark|spot|lit|audience
  ...B_TINTS,
};

const DEFAULTS: Record<SetName, string> = {
  campus: "day",
  lab: "normal",
  study: "default",
  press: "default",
  stage: "lit",
};

/** Static tint. For frame-dependent tints use pressTint(frame, flashes) / stageTint(frame, spot, marquee). */
export function setTint(set: SetName, variant?: string): string {
  return TINTS[`${set}:${variant ?? DEFAULTS[set]}`] ?? "#ffffff";
}

export { B_TINTS, pressTint, stageTint };
