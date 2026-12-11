# "Hello, Petey" production brief (shared by all agents)

## The video
- Vertical YouTube Short: 1080x1920, 30 fps, 1905 frames (63.5 s).
- The English voice-over is finished: `public/audio/voice.mp3`. It starts at 0.2 s. Do NOT process it (no speed, trim, denoise, EQ). Only resample and one gain.

## Story (true)
- In the 1980s televangelist **Peter Popoff** held big faith-healing "crusades". He called out strangers in the crowd by name, address and illness and said God told him.
- In **1986** the magician and skeptic **James Randi** noticed something in his ear. Randi's team brought a radio scanner to a show and tuned in.
- What they heard was **his wife Elizabeth**, backstage, reading him the **prayer cards** people had filled out before the show, through a radio to his earpiece. Her first words on tape: "Hello, Petey. Can you hear me? If you can't, you're in trouble."
- Randi played the tape on The Tonight Show. Millions heard it.
- Popoff first said NBC had hired an actress, then admitted the earpiece was real.
- A year later (1987) he was bankrupt. Later he came back on late-night TV selling "miracle spring water".
- Lesson: when someone knows a little too much about you, check who's whispering in their ear.

## Where to find things
- Script: `../SCRIPT-ELEVENLABS.md`.
- **Locked timing and shot list: `src/petey/timing.ts`. Read it first.** It holds `SHOTS`, `EVENTS` and `PHRASES`.

## Tone and goal
- Comedic, punchy "dumb-but-true" storytelling, like a top animated Shorts channel. Big showbiz glamour first, then the deflating reveal.
- Characters are 2D cartoons (flat, ink-outlined, bean heads, stick limbs, plum ink) living in a colourful, softly lit 3D world (three.js via @react-three/fiber inside Remotion).
- 1986 USA vibe: big hair, shoulder pads, wide lapels, wood-grain electronics, CRT TVs, VHS, corded mics, folding chairs, velvet curtains.
- Rich and saturated: hot magenta/gold stage light, deep purple hall, warm amber backstage.
- **Respect:** these are real people. Popoff is a charismatic showman, never a grotesque caricature. Do not mock religion itself: no crosses, bibles or religious symbols used as jokes. Banners say generic things like "MIRACLE CRUSADE" or "HEALING NIGHT". No real logos: no NBC or Tonight Show branding, and no likeness of any real TV host. No guns or violence.

## Starting point
- This project is a COPY of the finished short "The Invisible Robber". Its world (`src/petey/world/`) and characters (`src/petey/chars/`) work and look good.
- The toolkit is approved, so reuse it heavily: toon ramp, ink hull, paint textures, Pen, faces, poses, billboards, GlowSprite, Bloom.
- Old robber sets, props and characters may be deleted by their owner if unused. The lead's `Video.tsx` is a stub for now and imports nothing from world/chars.

## Tech rules (everyone)
- Project: this folder (`shorts/hello-petey/video`). React 19, three 0.169, @react-three/fiber 9, @remotion/three. `node_modules` is installed.
- Rendering MUST be a pure function of the Remotion frame. Use `useCurrentFrame()` or a `frame` prop.
  - No `useFrame` for animation.
  - No `Date.now()`.
  - No unseeded `Math.random()`. Use a hash of an index.
- Textures: Canvas2D → `THREE.CanvasTexture` in `useMemo`. No downloads, no external assets, no new npm packages.
- Units are metres, Y up.
- **Own entry file:** each visual agent renders previews through its OWN standalone entry, so a half-edited file of another agent never breaks your bundle:
  - World A: `src/petey/world/_entryA.tsx`
  - World B: `src/petey/world/_entryB.tsx`
  - Characters: `src/petey/chars/_entry.tsx`
  - Each registers only that agent's preview comp (1080x1920, 30 fps, 1905 frames).
- **Test stills:** the machine has 4 CPUs shared by 4 agents, so render few stills, at scale 0.5. Bundle once and render several stills from the bundle:
  ```
  npx remotion bundle src/petey/world/_entryA.tsx --out-dir /tmp/claude-0/s/867256087853/scratchpad/<you>/bundle
  npx remotion still /tmp/claude-0/s/867256087853/scratchpad/<you>/bundle <CompId> /tmp/claude-0/s/867256087853/scratchpad/<you>/x.png --frame=<n> --gl=angle --browser-executable=/opt/pw-browsers/chromium_headless_shell --scale=0.5
  ```
  Then look at them with the Read tool. Use absolute output paths.
- `npx tsc --noEmit` must pass for your files when you finish. If another agent's file breaks it, say so, but do not fix it.
- ONLY edit files you own. Do not git commit.
- Final message: at most 200 words (API, anchors, caveats). Also write it into your README.

## Ownership
| Owner | Files | Preview comp |
|---|---|---|
| World A | `src/petey/world/Stage.tsx` and helpers named `*A.ts(x)` (e.g. `crowdA.tsx`, `paintA.ts`, `propsA.tsx`); `index.ts`, `anchors.ts`, `tint.ts`, `Preview.tsx`, `README.md`, `_entryA.tsx`; the shared toolkit `toon.tsx`, `paint.ts`, `props.tsx`; may delete the old robber sets `Apartment.tsx`, `Bank.tsx`, `BankStreet.tsx`, `BridgeA.tsx`, `homeProps.tsx`, `paintHome.ts` (check imports first) | `WorldPreview` (`Preview.tsx`) |
| World B | `src/petey/world/Backstage.tsx`, `Studio.tsx`, helpers named `*B.ts(x)` (`paintB.ts`, `propsB.tsx`...), `PreviewB.tsx`, `_entryB.tsx`, `B_EXPORTS.md`; may delete `PoliceRoom.tsx`, `Office.tsx`, `lemonProps.tsx` | `WorldPreviewB` (`PreviewB.tsx`) |
| Characters | `src/petey/chars/**` | `CharsPreview` |
| Sound | `../audio/**` + `public/audio/mix_music.wav`, `mix_nomusic.wav` | |
| Lead | `timing.ts`, `Root.tsx`, `Video.tsx`, cameras, all 2D inserts and overlays (name plate, binocular mask, red circle, 1986 stamp, scanner LCD, prayer card, radio rings, TV grid, BANKRUPT stamp, CALL NOW banner), subtitles, end card, post | |

World B may read and import the shared toolkit files, but only World A edits them. World B sends its exports, anchors and tints to World A by writing `B_EXPORTS.md`. World A wires them into `index.ts`, `anchors.ts` and `tint.ts` (check for `B_EXPORTS.md` near the end of your work; if it is not there yet, wire what you can from B's files and say so).

---

## WORLD A contract: the crusade hall
Export everything from `src/petey/world/index.ts`.

### `Stage`
```ts
Stage: React.FC<{
  variant: "show" | "empty" | "dark";
  frame: number;
  godRay?: number;          // 0..1 heavenly beam from the rig straight down onto STAGE.center (HDR, dusty volumetric look)
  spot?: { target: [number, number, number]; on: number } | null; // follow-spot from the back balcony: a visible cone + a bright pool at target; on 0..1
  crowdCheer?: number;      // 0..1: 0 seated/swaying, 1 standing, arms up, jumping (deterministic per person)
  lightsOff?: number;       // "empty" only: 0..4 banks of stage lights switched off one by one (each bank clunks to dark)
  hide?: string[];          // optional: ids of crowd people to hide near a hero shot
}>
```
- **A big 1980s auditorium / arena** set up for a faith-healing crusade, seen from the audience.
  - A wide stage, about 1.0 m high, with steps at the front and a carpeted runway or thrust into the crowd.
  - Glossy floor, banks of PAR-can lights on trusses (HDR coloured: magenta, gold, cyan) and a light haze.
  - A big banner "MIRACLE CRUSADE" in 80s gold script, plus a smaller "HEALING NIGHT · 1986".
  - Big potted palms or flower arrangements, a choir riser with empty robes or simple organ shape on one side, speaker stacks.
- **The crowd:** many rows of folding chairs filling the floor (z > 0, facing -Z toward the stage), packed with people.
  - Make the crowd as cheap painted 2D cutout cards (varied silhouettes, skin tones, 80s hair, hats), drawn in the same flat toon/ink style, softly coloured by the stage light.
  - It must look like THOUSANDS in a wide: extend rows far back and add a balcony.
  - Deterministic sway; `crowdCheer` raises arms and makes them stand or jump.
  - Leave the hero seats EMPTY (no crowd card within 0.55 m of `ladySeat`, `grandpaStand`, `randiSeat`) so the lead's characters can sit or stand there.
- `variant: "empty"` is the same hall after the fall: empty folding chairs (some knocked over), a sagging banner, scattered paper and prayer cards on the floor, work lights. `lightsOff` turns banks off one by one.
- `variant: "dark"` is the hall almost black: only exit signs and a faint haze. Used with `spot` on stage centre for "And then...".
- **Also export `Podium`:** a press podium with a cluster of 6-8 80s press microphones (station-cube flags with generic letters like "WKRP"-style fakes: use "KTV", "WNEWS", "CH 7"), for the lead to place at `STAGE.podium`.

### Anchors (`STAGE`)
Exact names; document each. Give floor points for every spot where a character stands or sits:
- `center`: Popoff on stage (y = stage floor).
- `stageFront`: the front edge of the stage or runway.
- `podium`: where the podium stands on stage, plus `podiumStand` behind it.
- `ladySeat`: an aisle seat in about row 3, with seat height.
- `ladyStand`: next to it.
- `grandpaStand`: about row 5, on the aisle.
- `randiSeat`: a back-row aisle seat, with seat height; the stage must be visible over the crowd from there.
- `randiNeighbor`: the seat next to it.
- `spotOrigin`: the follow-spot position on the balcony.
- `rig`: the light rig above centre.

### README
Write recommended cameras (pos → look, fov) in the README for every stage shot in `timing.ts`:
- s01: hero wide from the back of the hall.
- s02/s29: Popoff MCU front.
- s03/s05: over Popoff's shoulder to the crowd and the lady.
- s07: low angle up at Popoff with the god-ray.
- s08: super wide.
- s09/s10: behind Popoff toward the grandpa.
- s12/s13/s15/s17: Randi in the back row with the stage behind him.
- s14: side profile of Popoff's head (his ear).
- s21: Popoff CU.
- s24/s25: podium.
- s26: empty hall.
- s27: dark plus spot.

Preview all of these in `WorldPreview` with simple stand-in boxes at the anchors.

## WORLD B contract: backstage and TV studio
### `Backstage`
```ts
Backstage: React.FC<{ variant: "work" | "dark" | "hero"; frame: number; onBlink?: boolean }>
```
- Behind the stage curtain: the back of heavy velvet curtains with ropes and sandbags.
  - A gap in the curtain shows the hot stage glow beyond (HDR magenta/gold).
  - Road cases stencilled "CRUSADE AUDIO", cable coils, a coat rack.
- **Hero:** a small folding table with:
  - an 80s **radio transmitter** (wood-grain/black box with an antenna, a VU meter needle and a red "ON AIR"/"TX" lamp, HDR, which blinks when `onBlink`);
  - a **handheld mic** on a little desk stand, with a cord to the transmitter;
  - a **stack of prayer cards** (white index cards with blue printed lines and scribbles) and a few fanned out;
  - a warm gooseneck lamp;
  - a coffee cup.
- A folding chair at the table for Elizabeth.
- Variants:
  - `"work"`: amber lamp plus the stage glow through the gap.
  - `"dark"`: almost dark, only the gooseneck lamp and a strong rim light from the curtain gap, moody.
  - `"hero"`: the chair pushed back and empty; the table, mic and transmitter alone in a pool of light, surroundings black. This is the final shot: make it gorgeous in close-up.

### `Studio`
```ts
Studio: React.FC<{ variant: "talk" | "infomercial"; frame: number; sparkle?: number }>
```
- `"talk"`: a GENERIC 1980s late-night talk-show set. No logos, no real show name, nothing that copies a real show.
  - A painted night-city skyline backdrop with twinkling windows.
  - A wooden host desk with a mug and a desk mic, plus a guest chair or sofa beside it.
  - A potted plant, warm key lights, and a little "ON AIR" sign (HDR).
- `"infomercial"`: a bright pastel 80s infomercial set (pink, teal, purple Memphis-style shapes).
  - A table with a pyramid of sparkling water bottles labelled "MIRACLE SPRING WATER" (and a big hero bottle).
  - A retro phone and a sign "CALL NOW!".
  - `sparkle` 0..1 bursts twinkles around the bottles.

### Anchors
Export as `BACK` and `STUDIO`:
- **BACK:** `chairSit` (with seat height), `tableTop`, `mic` (mic head position), `transmitter`, `cards`, `curtainGap`.
- **STUDIO:** `hostSeat`, `guestSeat` (with seat heights), `desk`, `infoStand` (Popoff stands behind the infomercial table), `heroBottle`.

### Handover
- Render your sets with your own preview comp `WorldPreviewB` (`PreviewB.tsx` via `_entryB.tsx`). Import your files directly.
- In `B_EXPORTS.md`, list your exports, anchors, tints (`backstage:work|dark|hero`, `studio:talk|infomercial`) and recommended cameras for:
  - s18 (reveal);
  - s20 (Elizabeth CU at the mic);
  - s30 (dark whisper);
  - s31 (hero table push-in);
  - s22 (guest chair plus host desk);
  - s28 (Popoff behind the bottles).

## CHARACTERS contract (`src/petey/chars/`)
Keep the Character API: `char pose expr position frame facing talking tint carry seatHeight mirror frontOffset res opacity ...`.

### Add props
- **`earpiece`** (`0..1` or `null`): a tiny flesh-coloured earpiece in Popoff's near ear. At > 0.5 it shows a small HDR glint. It must read in a side view (`facing` ±1) close-up at `res={3}`.
- **`headphones`** (`boolean`): big 80s padded headphones on the head, with a curly cord.

### Characters (height)
- **`popoff`** (1.80 m): early 40s, charismatic 80s TV preacher.
  - Glossy blow-dried dark-brown hair with volume, a confident showman smile.
  - A pale blue-grey three-piece suit with wide lapels, a wide burgundy tie, a pocket square and shiny shoes.
  - A showman, not a villain caricature.
- **`elizabeth`** (1.68): early 40s.
  - Big feathered 80s blonde hair and pearl earrings.
  - A pastel teal blazer with shoulder pads and a blouse with a bow.
- **`randi`** (1.68): late 50s, lovable skeptic.
  - Bald crown with white hair at the sides, a full white beard and round wire glasses.
  - A navy blazer over a dark turtleneck, with twinkly eyes.
- **`host`** (1.82): a GENERIC late-night TV host. It must not resemble any real person.
  - Sandy hair, a grey suit and a red tie.
- **`lady`** (1.60): an older woman in a church hat with a flower, a floral dress and glasses on a chain.
- **`grandpa`** (1.72): an older man, bald with white tufts, in a cardigan, with a cane.
- **`fan1`, `fan2`**: crowd extras used near the heroes. `fan1` is a young woman with an 80s side ponytail and neon sweater. `fan2` is a man with a moustache and a denim jacket.

### Carries
`mic` (80s corded handheld mic), `operaGlasses`, `briefcaseScanner` (an open briefcase on the lap showing a radio scanner with an antenna), `vhsTape` (a black VHS cassette), `waterBottle` (sparkly bottle with a "MIRACLE SPRING WATER" label), `earpieceHeld` (the tiny earpiece pinched between finger and thumb, raised near the face), `cane`, `prayerCard`, `handMic` (Elizabeth's mic).

### Poses (pure functions of `frame`)

| Pose | Who | Description |
|---|---|---|
| `preach` | popoff | Mic in one hand, other arm sweeping up; a cycle with a showman bounce. |
| `preachWalk` | popoff | Strutting stage walk with the mic. |
| `armsUp` | popoff | Both arms up in a V, triumphant. |
| `pointLens` | popoff | Facing 0: points straight into the camera, knowing. A one-shot raise 0-6, then holds with a tiny jab. |
| `pointCrowd` | popoff | Side view, pointing forward along `facing`. |
| `pointUp` | popoff | Points up to heaven, face lifted. |
| `receive` | popoff | Fingertips at the temple, eyes shut, "receiving"; a subtle sway. |
| `touchEar` | popoff | Finger pressed to the ear, listening. Nods at pose frames 40-52. |
| `accuse` | popoff | At a podium, indignant, finger jabbing. |
| `showEarpiece` | popoff | Holds the tiny earpiece up between finger and thumb, sheepish grin, sweat drop. One-shot 0-8. |
| `pocketsOut` | popoff | Both trouser pockets turned out, empty; a little moth flutters out. One-shot. |
| `sellWater` | popoff | Holds the water bottle up next to his big grin, other thumb up. |
| `sitMic` | elizabeth | Seated, handheld mic at the mouth, a prayer card in the other hand, reading. |
| `whisperMic` | elizabeth | Seated, leans in close, hand cupped round the mic, whispering. |
| `sitArmsCrossed` | randi | Seated, arms crossed, unimpressed. |
| `operaGlasses` | randi | Seated, raises little opera glasses to the eyes. One-shot 0-8, then holds. |
| `openBriefcase` | randi | Seated, the briefcase on the lap opens to reveal the scanner. One-shot 0-10. |
| `listenHeadphones` | randi | Seated with `headphones`, one hand pressing an ear cup, scanner on the lap, listening hard. |
| `holdTape` | randi | Seated in the guest chair, raises a VHS tape up high. One-shot 0-8, then holds. |
| `sitDesk` | host | Seated at the desk, leaning in, intrigued. |
| `handsCheeks` | lady | Standing or seated, hands on cheeks, gasp. |
| `frozenAmazed` | grandpa | Standing with the cane, frozen, mouth O. |
| `cheer` | fans, lady, grandpa | Arms up, jumping; a cycle. |
| `sitClap` | fans | Seated, clapping. |

Existing poses (`stand`, `walk`, `sitTalk`, `laugh`, `armsCrossed`, ...) must keep working for all.

### Expressions
Add `knowing` (half lids, smirk, one brow up), `mystic` (eyes shut, serene), `sheepish` (awkward grin, sweat drop), `skeptical` (one brow up, flat mouth, slight squint), `listening` (wide eyes, brows up, focused), `gasp` (O mouth, wide eyes) and `whisper` (small pursed mouth). Keep the old ones (`outraged`, `amazed`, `confused`, `smug`...).

### Preview
`CharsPreview` (via `_entry.tsx`) shows every new character, pose, expression and carry, including the earpiece close-up.

---

## SOUND (`../audio/`)
- The robber's synthesized pipeline is copied there. Recreate the venv: `python3 -m venv venv && venv/bin/pip install numpy scipy soundfile`. Rewrite the pipeline for this story.
- Settings: `TOTAL_S = 63.5`, `VOICE_OFFSET_S = 0.2`. The voice is `../video/public/audio/voice.mp3` and stays unprocessed (resample plus one master gain only).
- Events come from `src/petey/timing.ts` (`EVENTS`). Sync hits 0-3 frames before the word.
- **Music:** original, synthesized; make BOTH versions.
  - 0-17 s: a showbiz 80s gospel-revival groove: churchy organ chords, hand claps, tambourine, bass. Big and glamorous, with a choir-like "aah" pad on `godRay` (f282).
  - From `randi` (f516): it turns into a sneaky detective cue: pizzicato, muted bass, ticking hi-hat.
  - Radio-static textures around the scanner (f700-768).
  - It STOPS DEAD at `notGod` (f822) for about 1 s of silence under the voice.
  - Then a tense low pulse under the backstage reveal and the "Hello, Petey" line (keep it sparse so the line lands).
  - A bouncy "exposé" groove for the TV and Tonight Show part (f1132-1395).
  - A sad-trombone "wah-wah" on `bankrupt` (f1433), then silence.
  - A cheesy, bright 80s infomercial jingle (synth-brass stab, bells) from f1500 to f1590.
  - A warm, sly resolve from f1590 to the end.
  - Duck it under the voice.
- **SFX ideas:**
  - crowd murmur and cheers (bigger at f466-510 `wild`);
  - spotlight "thunk" (f66, f430);
  - mystic shimmer (f100);
  - name-plate whoosh (f196);
  - heavenly choir swell (f282);
  - binocular click (f576);
  - tiny glint "ting" (f622);
  - marker squeak (f630);
  - stamp thud (f668);
  - briefcase latches (f676);
  - scanner knob clicks and static sweeps (f710-750), then a beep and clean signal at f758;
  - headphone rustle (f772);
  - curtain whoosh (f863);
  - highlighter squeaks (f925/945/965);
  - radio squelch and walkie click on "Hello, Petey" (f1004 and f1784);
  - studio audience "oooh" (f1148);
  - TV pops (f1206/1220/1236);
  - comic hit on "real" (f1364);
  - light clunks (f1433/1441/1449/1457);
  - spotlight clunk (f1476);
  - sparkle (f1546);
  - "ding" (f1560);
  - soft final radio click plus a "ting" at the end.
- **Outputs:** `public/audio/mix_music.wav` and `mix_nomusic.wav`.
  - 48 kHz stereo, exactly 63.5 s (3,048,000 samples).
  - -14 LUFS, true peak ≤ -1 dBTP.
  - SFX about 6 dB under the voice.
  - Run `check.py` and write `cues.md`.
