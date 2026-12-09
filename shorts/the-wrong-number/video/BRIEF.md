# "The Wrong Number": production brief (shared by all agents)

A 47.5 s vertical YouTube Short (1080x1920, 30 fps, 1425 frames). The English voice-over is done: `public/audio/voice.mp3`, starting at 0.2 s.

**Story.** Martha, about 72, lost her son Danny (19) in an accident. Every year on his birthday she texts his old number: "Happy birthday, sweetheart. I miss you." For three years nobody answers. In year four her phone buzzes: "Thank you, Mom." She calls. Leo, about 20, got the number two years ago. He grew up in foster care, nobody ever said happy birthday to him, and he read every message. That Sunday Martha makes dinner for two. Now every year she bakes two cakes: one for Danny, one for Leo.

- Full script: `../SCRIPT-ELEVENLABS.md`.
- Locked timing and shot list: `src/wrong/timing.ts`. READ IT.

**Goal.** This must look gorgeous, like a top animated storytelling Shorts channel, and very emotional:
- 2D cartoon characters (flat, ink-outlined, bean heads, stick limbs) living in a cosy, softly lit 3D world (three.js via @react-three/fiber inside Remotion).
- Warm storybook look: glowing windows, rain at night, rich colours, soft fog for depth, chunky readable shapes.

This project is a COPY of a finished short, "The Same Order Every Friday". Its world (`src/wrong/world/`) and characters (`src/wrong/chars/`) already work and look good. Reuse, restyle and extend them; do not start over. Its look was approved, so keep the same style. Things from that story are not needed and may be deleted or left unused: the pizza shop, Jake, Harold, the letter, the scooter, the FOR SALE sign.

## Tech rules (everyone)

**Project.** Use this folder: React 19, three 0.169, @react-three/fiber 9, @remotion/three.

**Rendering must be a pure function of the Remotion frame.**
- Use `useCurrentFrame()` or a `frame` prop.
- No `useFrame` for animation, no `Date.now()`, no unseeded `Math.random()`. Use a seeded PRNG.
- Remotion renders frames out of order, in several tabs.

**Textures.** Generate them with Canvas2D → `THREE.CanvasTexture` inside `useMemo` (`colorSpace = SRGBColorSpace`). No downloads and no external assets.

**Units.** Metres, Y up.

**Test stills.** Each still takes 5-20 s. The machine has only 4 CPUs shared by 3 agents, so render few stills and keep them at scale 0.5.
```
npx remotion still <CompId> /tmp/claude-0/s/882915571095/scratchpad/<you>/x.png --frame=<n> --gl=angle --browser-executable=/opt/pw-browsers/chromium_headless_shell --scale=0.5
```
Look at the PNG with the Read tool.

**Typecheck.** Run `npx tsc --noEmit`. It must pass for your files when you finish.

**Ownership.** ONLY edit files you own (table below). Do not touch `src/Root.tsx`, `timing.ts`, `Video.tsx` or other owners' folders. `src/Root.tsx` already registers your preview composition, and you fully own that preview file.

**Final message.** Write at most 200 words: what you made, the API, the anchors, and any caveats. Also put that in your folder's `README.md`.

## Ownership

| Owner | Files |
|---|---|
| World agent | `src/wrong/world/**` (preview comp `WorldPreview` → `src/wrong/world/Preview.tsx`) |
| Characters agent | `src/wrong/chars/**` (preview comp `CharsPreview` → `src/wrong/chars/Preview.tsx`) |
| Sound agent | `../audio/**` and outputs `public/audio/mix_music.wav`, `public/audio/mix_nomusic.wav` |
| Lead | `timing.ts`, `Root.tsx`, `Video.tsx`, cameras, phone-screen UI, subtitles, post, integration |

---

## WORLD contract (`src/wrong/world/`)

Export these from `src/wrong/world/index.ts`.

### 1. `MarthaHome`

Martha's kitchen/dining room, built from LivingRoom but clearly a different home. It is a widow's cosy kitchen:
- round or square wooden table with a tablecloth;
- a pendant lamp hanging low over the table, a warm pool of light;
- kitchen cabinets and counter with a kettle, a fridge with magnets and a kid's drawing;
- a window in the back wall behind the table showing the season;
- a shelf with framed photos, plants, patterned wallpaper in a different palette from Harold's.

The table is the hero: cameras get close to it.

```ts
export const MarthaHome: React.FC<{
  variant: "night" | "golden" | "warmNight";
  // night: lonely, cool blue from the window, warm pendant pool only on the table
  // golden: Sunday late afternoon, sun through the window
  // warmNight: happy ending, lots of warm light, candles
  season: "rain" | "snow" | "golden" | "clear"; // what the window shows
  frame: number;
  phone?: { lit: boolean; buzz: number } | null; // smartphone lying face-up on the table at anchor phoneTable.
      // lit = screen glows (HDR, bloom) and casts a soft glow on the tablecloth; buzz 0..1 = vibration amplitude
      // (jitter position/rotation per frame, deterministic). null = no phone on the table.
  cupcake?: boolean;     // one cupcake with a single lit candle (flame flicker + glow) at anchor cupcake
  cakes?: boolean;       // two round birthday cakes with lit candles at anchors cakeA / cakeB
  candlesLit?: boolean;  // default true; false = candles just blown out (wisp of smoke ok)
  dannyPhoto?: boolean;  // framed photo of Danny standing on the table next to cakeA (always also on the shelf)
  dinner?: boolean;      // two plates with food, glasses, cutlery, a small vase with flowers (Leo brought them)
}>;
```

Danny's photo texture comes from the characters agent: `import { drawPhotoDanny } from "../chars/inserts"`, called as `drawPhotoDanny(ctx, w, h)`. It already exists as a placeholder and will become the real drawing.

### 2. `LeoRoom`

```ts
export const LeoRoom: React.FC<{
  variant: "night" | "foster";
  frame: number;
}>;
```

- **night:** Leo's tiny rented studio at night, lonely but not ugly.
  - A bed against the side wall with a rumpled blanket.
  - A big window with a rainy city skyline and lit windows (HDR bokeh-ish).
  - A desk with a lamp and a laptop glow, posters, a chair with clothes, a mini fridge.
  - Cool blue night plus one warm lamp.
- **foster:** a memory of a foster-home bedroom, seen around 12 years earlier.
  - Bare, plain walls, a metal-frame bed, one small window with gray daylight.
  - A small wooden table with ONE child-size chair and nothing on the table.
  - A sad, cold, slightly washed-out look. The lead adds a grade on top.

### 3. `Street`

Keep the existing Street.
- Add variant `"golden"`: a Sunday late afternoon with warm low sun, long shadows and a peach sky.
- Martha lives in the GREEN house (x≈14). Leo stands on its porch (`greenPorchTop`) and Martha opens its door (`greenDoorOpen`).
- Make sure the green house looks lovely in golden light: flower boxes, porch plants, a welcome mat.

### Anchors

Exact names. Values are yours. Document each one in `anchors.ts`.

- **HOME:**
  - `table` (top centre);
  - `marthaSeat` (floor point under Martha's chair; seat height documented);
  - `guestSeat` (opposite her);
  - `window`;
  - `windowStand` (floor point where Martha stands at the window, back to a camera at +Z);
  - `phoneTable`, `cupcake`, `cakeA`, `cakeB`, `dannyPhotoTable`;
  - `shelf`.
- **LEO:**
  - `bedSit` (floor point under Leo sitting on the bed edge, seat height documented);
  - `window`;
  - `desk`;
  - `kidSeat` (foster: floor point under the child chair, seat height documented);
  - `fosterTable`.
- **STREET:** keep the existing `greenDoor` and `greenPorchTop`.

Also write the recommended camera poses for each hero composition in the README: pos, look, fov. Cameras will mostly be 9:16 vertical with fov 40-50, so keep important things within a narrow horizontal band.

Key compositions:
- Martha at the table with the phone (side, three-quarter front);
- a close-up of the phone on the table by the cupcake (top-down-ish);
- Martha at the window (from behind);
- Leo on the bed edge with the window behind him;
- the foster kid alone at the table;
- the two cakes plus Danny's photo, close;
- the dinner two-shot;
- the green house porch.

---

## CHARACTERS contract (`src/wrong/chars/`)

Keep the Character component API: `char, pose, expr, position, frame, facing, talking, tint, carry, seatHeight, mirror, frontOffset, ...`. Here `frame` means frames since the pose started.

### New characters (`CharId`)

- **`martha`:** about 72, kind, small (1.55 m).
  - Silver-white hair in a soft bun, round glasses.
  - A warm cardigan (dusty rose or teal, not lavender) over a blouse, a long skirt, slippers.
  - You may evolve her from `oldwoman`, but she must read as the clear lead.
- **`leo`:** about 20, lanky (1.80 m).
  - Warm brown skin, dark curly hair.
  - An olive-green hoodie, jeans, worn sneakers.
  - Gentle, shy eyes. Very likeable.
- **`leokid`:** Leo at about 8 (1.25 m).
  - Same hair and skin, an oversized faded T-shirt, shorts, a small sad face.
- **Danny** appears only in a photo.
  - Export `drawPhotoDanny(ctx, w, h)` from `inserts.ts`: a framed or printed photo of Danny at 19.
  - Big grin, sandy hair, freckles, maybe a backwards cap, outdoors with a sunny background.
  - It must make you smile and hurt at once.
  - Used both as a 2D full-screen insert and as a texture on 3D frames, so it must look good from 200 px to 1400 px.

### New carry

- **`"phone"`:** a modern smartphone. When held facing the character, show its lit screen side; it is HDR-ish bright so bloom catches it.
- **`"flowers"`:** a small bouquet.

### New poses

All are pure functions of `frame`.

| Pose | Who | Description |
|---|---|---|
| `sitPhone` | martha | Seated at the table, phone held low in both hands, looking down at it, thumbs tapping (cycle). Face lit from below a little (optional). |
| `sitPhoneShake` | martha | Seated, phone held up in front of her in both hands, hands visibly trembling (small fast jitter of hands and phone), eyes wide. At frame 37 she starts raising the phone to her ear, reaching it by frame 47, and holds it there (still a slight tremble). |
| `sitPhoneEar` | martha / leo | Seated, phone at the ear, the other hand resting. |
| `sitHandMouth` | martha | Seated, phone at the ear, other hand over her mouth, eyes teary (tears fall in a cycle). |
| `standPhoneChest` | martha | Standing at a window, seen from behind / three-quarter back, both hands holding the phone against her chest, head slightly bowed. The shoulders breathe. |
| `doorway` | martha | Exists. Martha opening her door, welcoming, surprised and happy. |
| `standFlowers` | leo | Standing on a porch, holding a bouquet in front with both hands, shy smile, slight sway. |
| `sitBedPhone` | leo | Sitting on a bed edge, elbows on knees, phone at the ear, head slightly bowed, nervous; the free hand rubs the back of his neck (cycle). |
| `sitBedPhoneCry` | leo | Same, head bowed lower, eyes shut, tears; the free hand covers his eyes or forehead. |
| `sitAloneTable` | leokid | Small boy at a table, chin resting on folded arms on the table, looking down, very still apart from blinking and breathing. |
| `blowCandles` | leo | Seated, leans forward with cheeks puffed and blows: wind-up frames 0-8, blow 8-22, then sits back laughing. |
| `sitEat`, `sitTalk`, `sitLaugh`, `sitListen` | martha, leo | Must work for both. |
| `sitTender` | martha | Seated, hand on her heart, watching lovingly. |

### New expressions

`nervous`, `teary` (wet, shining eyes, no falling tears), `shock`, `hopeful`. Keep all the existing ones.

`CharsPreview` must show every new pose and every character.

---

## SOUND (`../audio/`)

A copy of the Friday sound pipeline is in `../audio/` (sfx.py, music.py, mix.py, common.py, check.py; `venv` is a symlink with numpy, scipy and soundfile). Rewrite it for this story.
- `TOTAL_S = 47.5`, `VOICE_OFFSET_S = 0.2`.
- Events are in `timing.ts` (`SHOTS`, `EVENTS`, `PHRASES`).

**Outputs:**
- `public/audio/mix_music.wav` and `mix_nomusic.wav`: 48 kHz stereo, exactly 47.5 s.
- -14 LUFS integrated, true peak ≤ -1 dBTP.
- The voice stays unprocessed.
- Write `cues.md`.
