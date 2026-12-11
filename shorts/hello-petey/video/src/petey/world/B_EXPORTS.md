# World B exports: Backstage + Studio ("Hello, Petey")

Files (World B): `Backstage.tsx`, `Studio.tsx`, `propsB.tsx` (props), `texB.ts` (Canvas2D textures), `PreviewB.tsx` (comp `WorldPreviewB`), `_entryB.tsx`.
Each set sets its own background, fog and lights, and calls `EnableShadows`. Everything is a pure function of `frame` (no `useFrame`, no random, no clock).
The old robber files `PoliceRoom.tsx`, `Office.tsx`, `lemonProps.tsx` and `paintB.ts` are **deleted** (nothing imported them; `index.ts` had already dropped them).

## Exports (paste into `index.ts`)

```ts
// World B
export { Backstage, BACK_ANCHORS } from "./Backstage";
export type { BackstageProps, BackstageVariant } from "./Backstage";
export { Studio, STUDIO_ANCHORS } from "./Studio";
export type { StudioProps, StudioVariant } from "./Studio";
// optional extras (hero props, e.g. for an insert): Transmitter, MicStand, HandMic, CardStack, WaterBottle, Twinkle
export { Transmitter, MicStand, HandMic, CardStack, WaterBottle, Twinkle } from "./propsB";
```

```ts
Backstage: React.FC<{
  variant: "work" | "dark" | "hero";
  frame: number;
  onBlink?: boolean;    // ON AIR lamp blinks: lit 14 f / dark 10 f (phase = frame % 24). Otherwise steadily lit.
  micInStand?: boolean; // the handheld mic sits in its desk stand. Default: only in "hero" (Elizabeth holds it elsewhere;
                        // then the cord runs off the back of the table toward her lap).
}>
Studio: React.FC<{ variant: "talk" | "infomercial"; frame: number; sparkle?: number /* 0..1 */ }>
```

### What the variants do
- **Backstage `work`**:
  - The back of wine velvet curtains with a glowing gap (screen right of Elizabeth). Through the gap you see a hot magenta→gold stage haze, which slowly drifts and flickers.
  - The gap throws a haze shaft and a spill on the floor.
  - The left side has fly ropes, sandbags and a blue clip work light. On the right are CRUSADE AUDIO road cases, cable coils and a little shaded bulb. The coat rack sits off to the left.
  - The desk: a wooden folding table holding:
    - a "VOX-TX 40" transmitter with a backlit VU meter whose needle dances, an amber LED reading "39.17" (MHz, the real frequency), an HDR ON AIR lamp and a telescopic antenna;
    - the mic stand, with the cord running to the transmitter jack;
    - a prayer-card stack and loose cards;
    - a yellow highlighter;
    - a brass gooseneck lamp (the key light, which casts shadows);
    - a mug with a lipstick mark and steam.
- **`dark`**: near black. Only the lamp (with motes) and a strong magenta rim through the gap. The wings are silhouettes.
- **`hero`**:
  - The chair is pushed back and empty, and the wings are hidden.
  - A narrow overhead spot gives a pool, a visible cone and dust motes. The lamp is dimmed, and the stage gap is a faint bokeh.
  - The top of the frame is black, ready for end-card text.
- **Studio `talk`**:
  - A curved painted skyline translight. Its windows twinkle and switch on and off, and the antenna lamps blink red.
  - A walnut window frame, a teak host desk (mug, retro desk mic, blue cue cards, pencil cup) and a burgundy high-back host chair.
  - A teal guest armchair and sofa, a side table with a glass, and two plants.
  - A hanging HDR **ON AIR** lightbox and a lighting truss.
  - No logos or show names anywhere.
- **`infomercial`**:
  - The Memphis set: wall, checker floor, and a teal triangle, purple column, pink ball, yellow ring and checker cube.
  - A counter with a 5-4-3-2-1 tiered pyramid of "MIRACLE SPRING WATER" bottles, and a big hero bottle on a pink pedestal.
  - A pink push-button phone and a chaser-bulb **CALL NOW!** sign.
  - `sparkle`: at 0, about a quarter of the twinkles still glint. At 1, all of them burst, plus a glow around the hero bottle.

## Anchors (paste into `anchors.ts`, or re-export: `export { BACK_ANCHORS as BACK } from "./Backstage"; export { STUDIO_ANCHORS as STUDIO } from "./Studio";`)

```ts
/**
 * BACK = Backstage (floor y=0; folding table centred on the origin; curtain plane z≈-1.55 behind, stage beyond; open toward +Z).
 * - chairSit:    floor under Elizabeth's folding chair behind the table, facing +Z. Seat height 0.46. The table (top 0.72) hides her legs: frontOffset 0.
 * - tableTop:    centre of the table top (y=0.72).
 * - mic:         centre of the mic's ball grille when it sits in the desk stand (hero aim point).
 * - transmitter: centre of the transmitter front panel. onAir: the ON AIR lamp lens. antennaTip: antenna tip (radio rings).
 * - cards:       top of the prayer-card stack.
 * - lamp:        gooseneck shade mouth (info; keep cameras at x ≤ 0 or it intrudes from the right).
 * - curtainGap:  centre of the glowing gap at y=1.6, on the curtain plane.
 * - chairHero:   floor point of the pushed-back empty chair in "hero" (info).
 */
export const BACK: Anchors = {
  chairSit: [0, 0, -0.55],
  tableTop: [0, 0.72, 0],
  mic: [0, 0.943, -0.186],
  transmitter: [-0.226, 0.795, 0.069],
  onAir: [-0.108, 0.814, 0.057],
  antennaTip: [-0.582, 1.474, -0.187],
  cards: [0.25, 0.765, -0.07],
  lamp: [0.19, 0.985, 0.03],
  curtainGap: [0.42, 1.6, -1.55],
  chairHero: [0.2, 0, -1.02],
};

/**
 * STUDIO (floor y=0, open toward +Z). talk: desk screen-left, guest chair screen-right, skyline behind.
 * - hostSeat:   floor under the host chair behind the desk. Seat height 0.5. The desk (top 0.78) hides his legs: frontOffset 0. Use facing 1 (toward the guest).
 * - guestSeat:  floor under the guest armchair, angled toward the host. Seat height 0.46. Use facing -1.
 * - desk:       desk top centre (y=0.78).  onAir: ON AIR lightbox centre (info).
 * infomercial:
 * - infoStand:  floor where Popoff stands behind the counter (faces +Z; the counter, 0.88 high, hides his legs).
 * - heroBottle: base of the big hero bottle on its pedestal (bottle 0.36 m tall).
 * - counterTop: counter top centre (y=0.88).  phone / callNow: info.
 */
export const STUDIO: Anchors = {
  hostSeat: [-0.64, 0, -0.98],
  guestSeat: [0.38, 0, -0.42],
  desk: [-0.78, 0.78, -0.38],
  onAir: [-0.3, 2.42, -1.95],
  infoStand: [0.12, 0, -0.82],
  heroBottle: [0.44, 0.95, -0.04],
  counterTop: [0, 0.88, -0.25],
  phone: [0.8, 0.88, -0.3],
  callNow: [0.45, 2.2, -1.83],
};
```

## setTint

| Set | Variant | Colour | Use |
|---|---|---|---|
| backstage | work (default) | `#ffcaa6` | warm amber lamp with a little magenta spill |
| backstage | dark | `#c99a92` | dim warm face; the rim comes from the gap at screen right (magenta `#ff5aa0` if you add a rim) |
| backstage | hero | `#ffe0b8` | (no character in the hero shot) |
| studio | talk (default) | `#ffe4c8` | warm key lights |
| studio | infomercial | `#fff3f6` | bright pastel high-key |

## Recommended cameras (pos → look, fov; `a→b` = move over the shot)

| Shot | Camera | Notes |
|---|---|---|
| s18 reveal (838-905) | [0.75,1.5,2.45]→[0.42,1.38,2.05] (smooth), look [0.08,1.0,-0.6], fov 44 | `work`. Elizabeth at `chairSit` (facing 0, seatHeight 0.46, frontOffset 0). Curtain gap glows behind her right shoulder; ropes and sandbags at top left. For the whip, start looking at `curtainGap` and pan down in 5-6 f. |
| s20 Elizabeth CU (990-1056) | [-0.2,1.15,1.75]→[-0.18,1.14,1.55], look [0.03,1.03,-0.5], fov 26 | `work` (lamp steady, or `onBlink`). Long lens: the LED and ON AIR glow in the lower-left foreground, the gap rims her right side, and the lamp glows at the right edge. Use `res={3}`. |
| s22 talk (1132-1200) | [0.55,1.42,4.3]→[0.5,1.4,4.0], look [-0.16,1.12,-0.7], fov 36 | Host at `hostSeat` (sitDesk, facing 1, seatHeight 0.5); Randi at `guestSeat` (holdTape, facing -1, seatHeight 0.46). The skyline and ON AIR fill the top third. |
| s28 infomercial (1500-1590) | [0.06,1.52,3.05]→[0.06,1.5,2.8], look [0.02,1.36,-0.5], fov 40 | Popoff at `infoStand` (sellWater, facing 0). The pyramid is screen-left, the hero bottle screen-right, and CALL NOW! sits above-right of his head. `sparkle = f<1546 ? 0.15 : max(0.15, 1 - smooth((f-1546)/40)*0.6)`. |
| s30 dark whisper (1686-1782) | [-0.36,1.12,1.65]→[-0.33,1.11,1.45], look [0,1.04,-0.55], fov 24 | `dark`. Elizabeth whisperMic, `chairSit`. Bright magenta/gold gap behind her right side (rim source), lamp motes, LED + ON AIR in the foreground. |
| s31 hero push (1782-1905) | [-0.04,1.24,1.5]→[-0.08,1.14,1.2] (smooth), look [-0.14,0.86,-0.06], fov 34 | `hero`, `onBlink` (lamp is lit at f1784). Transmitter (VU, 39.17, ON AIR) and stand mic fill the lower ~55 %. The top ~40 % is black with drifting motes, ready for the end card. |
| spare: backstage wide | [0.25,1.6,3.4], look [0.05,1.25,-1.0], fov 50 | any variant |
| spare: transmitter CU | BACK.transmitter + [0.12,0.12,0.42], look BACK.transmitter, fov 36 | |
| spare: talk wide / infomercial wide | [0,1.7,5.4] look [-0.1,1.45,-1.0] fov 50 / [0,1.5,4.2] look [0,1.3,-1.0] fov 50 | |

`WorldPreviewB` shows all six at their real shot frames, with translucent stand-ins (frames 0-838 hold the spare views).

## Caveats
- **Shadows:** one shadow light per look: the gooseneck (work/dark), the overhead spot (hero) and the key spot (both studio looks). Shadow maps are 2048.
- **Skyline:** the talk skyline is a shared `ShaderMaterial` whose `uFrame` is set during render. Render one Studio per frame.
- **Lamp at s20:** the gooseneck shade sits right of Elizabeth's face. Front cameras with x > 0.05 at CU distance will catch it big.
- **Props are a bit bigger than life:** the stand mic is ×1.2 and the cards are 15×9.5 cm, so they read next to the big-headed cards.
- **Brightness:** the gap, the ON AIR lamp, LEDs, bulbs and twinkles are HDR (k>1) for the BloomPass (0.55).

## Summary
World B delivered two sets.
- **`Backstage`** (`work`/`dark`/`hero`, `onBlink`, optional `micInStand`):
  - wine velvet curtains with a glowing magenta-gold gap, plus fly ropes, sandbags, road cases and cables;
  - a hero desk with a VOX-TX transmitter (dancing VU needle, LED "39.17", blinking HDR ON AIR lamp, antenna), a stand mic with its cord, prayer cards, a brass gooseneck lamp and a steaming mug;
  - in `hero`, a spot with a visible cone and motes, and a black top for the end card.
- **`Studio`** (`talk`/`infomercial`, `sparkle`):
  - `talk`: a generic late-night set with a twinkling skyline translight and an ON AIR lightbox;
  - `infomercial`: a Memphis set with a MIRACLE SPRING WATER bottle pyramid, a hero bottle, a phone and a chaser-bulb CALL NOW! sign.

Anchors are exported as `BACK_ANCHORS` and `STUDIO_ANCHORS`. Exact values and the index lines for World A to paste are above, along with the tints and the cameras for s18/20/22/28/30/31. Preview with `WorldPreviewB` via `_entryB.tsx`.

`tsc` passes for the World B files. The only remaining project error is in `chars/Preview.tsx`, which Characters owns.

The old PoliceRoom, Office, lemonProps and paintB files are deleted; nothing imported them.
