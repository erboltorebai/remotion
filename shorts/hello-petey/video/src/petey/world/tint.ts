// CSS colour multiplied onto character cards for each set / variant (the scene's key light colour).
// Character `tint` = setTint(set, variant).

export type SetName = "stage" | "backstage" | "studio";

const TINTS: Record<string, string> = {
  // World A: crusade hall (Stage)
  "stage:show": "#ffdcd2", // on stage under the hot gold/magenta key (Popoff, podium)
  "stage:crowd": "#efcfe2", // hero in the audience, front/middle rows, stage spill (lady, grandpa, fans before the spot)
  "stage:back": "#d6c8ee", // back rows / risers (Randi): cooler violet, still readable in close-up
  "stage:spot": "#fff5e6", // anyone standing in the follow-spot pool (or Popoff in the dark-hall spot)
  "stage:god": "#fff0c8", // Popoff inside the god-ray
  "stage:empty": "#e2e6f0", // empty hall, cold work lights (Popoff with pockets out)
  "stage:dark": "#4a4258", // dark hall outside the spot
  // World B: backstage + studio (values from B_EXPORTS.md)
  "backstage:work": "#ffcaa6", // warm amber lamp with a little magenta spill
  "backstage:dark": "#c99a92", // dim warm face; rim from the gap at screen right (magenta #ff5aa0 if you add a rim)
  "backstage:hero": "#ffe0b8", // no character in the hero shot
  "studio:talk": "#ffe4c8", // warm key lights
  "studio:infomercial": "#fff3f6", // bright pastel high-key
};

const DEFAULTS: Record<SetName, string> = {
  stage: "show",
  backstage: "work",
  studio: "talk",
};

export function setTint(set: SetName, variant?: string): string {
  return TINTS[`${set}:${variant ?? DEFAULTS[set]}`] ?? "#ffffff";
}

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** Blend two tints (t = 0 -> a, 1 -> b), e.g. stage:crowd -> stage:spot as the spot lands. */
export function mixTint(a: string, b: string, t: number): string {
  const A = hex(a);
  const B = hex(b);
  const k = Math.min(1, Math.max(0, t));
  return `#${A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, "0")).join("")}`;
}
