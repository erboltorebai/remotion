# "The Same Order Every Friday": production brief (shared by all agents)

A 42.5 s vertical YouTube Short (1080x1920, 30 fps), English voice-over is already made.
Story: a pizza delivery guy, Jake, delivers to old Harold every Friday for 3 years; Harold always
invites him in for a slice. One Friday the order never comes; Harold has died. A letter reveals:
"I never liked pepperoni... I ordered a reason for someone to knock." Ending: Jake now delivers
two pizzas to another lonely old woman.

Full script: `../SCRIPT.md`. Locked timing and shot list: `src/friday/timing.ts` (READ IT).

GOAL: this must look gorgeous, like a top animated storytelling Shorts channel: 2D cartoon
characters (flat, ink-outlined, bean heads, stick limbs) living inside a colourful, cosy, softly lit
3D world (three.js via @react-three/fiber inside Remotion). Think warm storybook: glowing windows,
rain at night, rich but not neon colours, soft fog for depth, chunky readable shapes.

## Tech rules (everyone)
- Project: this folder. React 19, three 0.169, @react-three/fiber 9, @remotion/three, @react-three/postprocessing 3.
- Rendering MUST be a pure function of the Remotion frame: use `useCurrentFrame()` (or a `frame` prop).
  No `useFrame`, no `Date.now()`, no unseeded `Math.random()` (use a seeded PRNG, e.g. mulberry32).
  Remotion renders frames out of order in several tabs.
- Textures: generate with Canvas2D -> `THREE.CanvasTexture` inside `useMemo` (set `colorSpace = SRGBColorSpace`).
  No downloads, no external assets (network is closed except npm). Fonts: none needed in 3D.
- Units: metres, Y up. Camera usually looks toward -Z.
- Test stills: `npx remotion still <CompId> /tmp/claude-0/s/882915571095/scratchpad/<you>/x.png --frame=<n> --gl=angle --browser-executable=/opt/pw-browsers/chromium_headless_shell --scale=0.5`
  (then look at the PNG with the Read tool). A still takes ~5-15 s. Typecheck: `npx tsc --noEmit`.
- ONLY edit files you own (below). Do not touch `src/Root.tsx`, `timing.ts`, or other owners' folders.
  `src/Root.tsx` already registers your preview composition; you fully own that preview file.

## Ownership
| Owner | Files |
|---|---|
| World agent | `src/friday/world/**` (preview comp id `WorldPreview` -> `src/friday/world/Preview.tsx`) |
| Characters agent | `src/friday/chars/**` (preview comp id `CharsPreview` -> `src/friday/chars/Preview.tsx`) |
| Sound agent | `../audio/**` and outputs `public/audio/mix_music.wav`, `public/audio/mix_nomusic.wav` |
| Lead (me) | `timing.ts`, `Root.tsx`, `src/friday/Video.tsx`, cameras, subtitles, post, integration |

---

## WORLD contract (`src/friday/world/`)
Export from `src/friday/world/index.ts`:

```ts
export const Street: React.FC<{
  variant: "nightRain" | "dayGray" | "nightClear";
  frame: number;             // absolute video frame (for rain etc.)
  doorOpen?: number;         // 0..1 Harold's door (hinged, swings inward), reveals warm interior w/ table + TWO plates
  greenDoorOpen?: number;    // 0..1 the green house door (final scene)
  porchLight?: boolean;      // Harold's porch light
  forSale?: boolean;         // FOR SALE sign in Harold's yard
  scooter?: { x: number; headlight: boolean } | null; // delivery scooter on the road, x along the street
}>;
export const LivingRoom: React.FC<{
  variant: "warm" | "dim" | "golden";
  season: "rain" | "snow" | "spring" | "golden";  // what the window shows
  frame: number;
  slicesLeft?: number;       // pizza on the table (0..8), default 6
  phoneOffHook?: boolean;    // rotary phone receiver lifted (Harold holds it; hide receiver on base)
}>;
export const PizzaShop: React.FC<{
  frame: number;
  clockMinutes: number;      // wall clock shows 7:00 + clockMinutes (0..40), big & readable
}>;
export const STREET: Anchors; export const LIVING: Anchors; export const SHOP: Anchors;
// Anchors = Record<string, [number, number, number]> (world positions; document each in index.ts)
```

Required anchors (exact names; values are yours but keep the layout below):
- `STREET`: `haroldDoor`, `porchTop` (where Jake/Harold stand at the door), `stepSit` (where Jake sits on the porch steps, ground point under him), `yardPath`, `sidewalk`, `scooterStop`, `greenDoor`, `greenPorchTop`, `neighborStand`, `forSaleSign`.
- `LIVING`: `table`, `jakeSeat` (floor point under Jake's chair), `haroldSeat`, `window`, `windowStand` (floor point where Harold stands looking out), `phone`, `phoneStand`, `frontDoor`.
- `SHOP`: `counter`, `jakeStand`, `clock`, `screen`.

Layout: Street runs along X. House front facades on plane z=0 facing +Z. Harold's blue house centred
x=0 with a porch (deck ~0.6 m high, z 0..2.2) and steps down toward +Z; front yard + path; sidewalk; road
(z ~7..14); houses across the street far back as backdrop; street lamps; trees; fences; mailbox; parked car.
Green house (old woman, final scene) at x≈+14 with its own porch/door. Neighbour house at x≈-12.
Living room: table centre at origin, chairs at x≈±0.8 facing each other (side-on to a camera at +Z),
window in the back wall (z≈-3) behind the table, lamp, shelf with photo frames, armchair, side table with
a rotary phone, wall clock, rug, patterned wallpaper, front door on a side wall.
Pizza shop: counter, glowing POS/order screen (showing an empty order list), large wall clock, pizza oven
glow, menu boards (no brand names), stacked pizza boxes, a neon "PIZZA" sign.

Looks: nightRain = deep blue night, rain streaks, wet road with light reflections, warm amber windows,
lamp pools, light fog. dayGray = overcast, cold, slightly desaturated, Harold's windows dark, porch light off.
nightClear = cosy, no rain, moon, warm porch light at the green house. LivingRoom warm = cosy lamp evening;
dim = lamp off, cold moonlight from window, lonely; golden = warm nostalgic glow.
Toon look: 2-3 tone shading (MeshToonMaterial + gradient map or custom), near-black ink outlines on
world geometry (inverted hull is fine), no outlines on characters (they are cards with their own ink).
Each set includes its own lights, fog and background/sky. Character cards are lit by an exported
`tint` per set/variant: export `setTint(set, variant): string` (CSS colour multiplied onto character cards).

## CHARACTERS contract (`src/friday/chars/`)
Export from `src/friday/chars/index.ts`:

```ts
export type CharId = "jake" | "harold" | "neighbor" | "oldwoman";
export type Pose =
  | "stand" | "walk" | "run" | "holdBox" | "holdTwoBoxes" | "knock" | "shakeHead"
  | "doorway"                       // standing in doorway, welcoming hand
  | "sitEat" | "sitTalk" | "sitLaugh" | "sitListen" | "sitHoldPhoto" | "sitPickPepperoni"
  | "standWindow"                   // seen from behind/3-4 back, looking out a window, hand on cane
  | "standPhone"                    // holding a rotary phone receiver to the ear
  | "holdEnvelope"                  // offering an envelope (neighbor) / receiving (jake)
  | "sitSteps" | "sitStepsRead" | "sitStepsCry";
export type Expr = "neutral" | "smile" | "laugh" | "sad" | "surprised" | "cry" | "talk" | "sly" | "tender";

export const Character: React.FC<{
  char: CharId; pose: Pose; expr: Expr;
  position: [number, number, number];  // ground contact point (between the feet / under the seat)
  frame: number;          // frames since this pose started (walk cycles, gestures)
  facing?: 1 | -1 | 0;    // 1 faces screen-right, -1 screen-left, 0 front / 3-4 front
  talking?: boolean;      // animated mouth
  tint?: string;          // scene light multiplier, e.g. "#ffd9b0"
  scale?: number;         // 1 = default height for that char
}>;
// Plus Canvas2D inserts (pure drawing functions, any size):
export function drawLetter(ctx: CanvasRenderingContext2D, w: number, h: number, reveal: number): void;
export function drawPhotoMargaret(ctx: CanvasRenderingContext2D, w: number, h: number): void;
export function drawPhotoWar(ctx: CanvasRenderingContext2D, w: number, h: number): void;
```
Billboard: camera-facing around the Y axis, drawn on a 600x1000 design canvas with soles at y=975
(scaled up 2x internally for crispness), CanvasTexture redrawn when inputs change, transparent, plus a
soft contact-shadow ellipse on the ground. Seated poses include the body at seat height (seat 0.47 m);
the world draws chairs. Blinks deterministic by frame (every 0.5-2.3 s, 4 frames).

Style: bean heads (h/w ≈ 0.93), ~3.5 head-heights tall, stick limbs (~0.055 head width) with ink-dot
hands, dark-plum variable-width ink (#241726), flat fills + one soft shade tone, simple dot eyes, no blush,
no eye highlights. Expressive eyebrows and mouths. Must read instantly on a phone.
- jake: early 20s, slim, ~1.78 m, red cap, red delivery jacket with a small white pizza-slice patch (no brand), jeans, sneakers, warm brown skin, dark hair tufts. Pizza box(es) drawn as part of holdBox/holdTwoBoxes/knock.
- harold: 80s, ~1.65 m, slightly hunched, white hair on the sides, bald top, big round glasses, white moustache, green cardigan, brown trousers, slippers, wooden cane when standing.
- neighbor: 40s woman, ~1.66 m, curly dark hair, purple sweater.
- oldwoman: 80s, ~1.55 m, grey bun, glasses, knitted shawl.
Inserts: letter = cream paper, shaky blue handwriting of Harold's letter text (see SCRIPT.md), `reveal` 0..1 writes it on;
Margaret photo = vintage sepia/faded colour photo of a young couple in a 1950s diner booth (young Harold + Margaret);
War photo = sepia portrait of young Harold in uniform. White photo borders, slight wear.

## SOUND contract (`../audio/`)
See the sound agent's own brief in its prompt.
