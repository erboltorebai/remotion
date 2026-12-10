// CSS colour multiplied onto character cards for each set / variant (the scene's key light colour).
import { policeFlash } from "./propsA";

export type SetName = "apartment" | "bank" | "bankStreet" | "police" | "office";

const TINTS: Record<string, string> = {
  // Apartment
  "apartment:day": "#fff0dc", // warm afternoon daylight + ceiling lamp
  "apartment:kitchen": "#fff3e0", // at the island / cookStand
  "apartment:mirror": "#fff6e6", // face lit by the three vanity globes (mirror POV)
  "apartment:night": "#ffd6a6", // under the ceiling lamp at night
  "apartment:police": "#c9bde6", // night arrest base (use aptPoliceTint(frame) for the strobe)
  "apartment:outside": "#b9b4e0", // night walkway/lot outside the door (porch light + strobes)
  // Bank lobby
  "bank:bank1": "#fff5e6",
  "bank:bank2": "#f5f6ff",
  "bank:cctv": "#f2f2ea", // CCTV POV (the lead's grain/desat overlay goes on top)
  // Street
  "bankStreet:bank1": "#fff3dc", // sunny, sun from the front-left
  "bankStreet:bank2": "#fff3dc",
  // World B
  "police:normal": "#f0e2c6", // warm lamp pool over a green-grey room
  "police:spotlight": "#ffe2b0", // hard warm spot; outside the pool use ~#4a4a58
  "police:tv": "#d3def5", // face lit mainly by the TV (optional)
  "office:default": "#ffe3c0", // warm autumn afternoon
};

const DEFAULTS: Record<SetName, string> = {
  apartment: "day",
  bank: "bank1",
  bankStreet: "bank1",
  police: "normal",
  office: "default",
};

export function setTint(set: SetName, variant?: string): string {
  return TINTS[`${set}:${variant ?? DEFAULTS[set]}`] ?? "#ffffff";
}

/** Night-arrest tint that strobes with the police lights (same 16-frame pattern as Apartment). */
export function aptPoliceTint(frame: number): string {
  const { red, blue } = policeFlash(frame);
  const base = [0xc9, 0xbd, 0xe6];
  const r = Math.min(255, base[0] + 70 * red - 30 * blue);
  const g = Math.max(0, base[1] - 35 * red - 25 * blue);
  const b = Math.min(255, base[2] + 50 * blue - 40 * red);
  const h = (v: number) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}
