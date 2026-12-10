# "The Invisible Robber" production brief (shared by all agents)

## The video
- Vertical YouTube Short: 1080x1920, 30 fps, 1785 frames (59.5 s).
- The English voice-over is finished: `public/audio/voice.mp3`. It starts at 0.2 s. Do NOT process it.

## Story (true, funny)
- In 1995 McArthur Wheeler robbed two Pittsburgh banks in broad daylight without a mask.
- He had rubbed lemon juice on his face. Lemon juice is invisible ink, so he believed cameras could not see him.
- He "tested" the idea with a Polaroid selfie. The photo showed no face, probably because he pointed the camera at the ceiling.
- In the bank he smiled straight at the security camera.
- That night his face was on the 11 o'clock news, and police caught him within an hour.
- When they showed him the tape, he said: "But I wore the juice!"
- Two scientists (Dunning and Kruger) read about it and ran a study. People who know the least often think they know the most: the Dunning-Kruger effect.

## Where to find things
- Script: `../SCRIPT-ELEVENLABS.md`.
- Locked timing and shot list: `src/robber/timing.ts`. Read it. It holds `SHOTS`, `EVENTS` and `PHRASES`.

## Tone and goal
- Comedic, playful, punchy, like a top animated "dumb-but-true" storytelling Shorts channel.
- Characters are 2D cartoons (flat, ink-outlined, bean heads, stick limbs) living in a colourful, softly lit 3D world (three.js via @react-three/fiber inside Remotion).
- 1995 USA vibe: CRT TVs, VCRs, Polaroids, wood panelling, beige computers, payphones.
- Bright and saturated, with comic timing.
- Depict Wheeler respectfully: a lovable, overconfident goofball, never a racial caricature. There are no guns anywhere; he carries an empty cloth money bag.

## Starting point
- This project is a COPY of a finished short ("The Wrong Number"). Its world (`src/robber/world/`) and characters (`src/robber/chars/`) work and look good.
- The toolkit is approved, so reuse it heavily: toon ramp, ink hull, paint textures, Pen, faces, poses, billboards, Bloom.
- Old sets and characters may stay unused or be deleted if you own them.

## Tech rules (everyone)
- Project: this folder. React 19, three 0.169, @react-three/fiber 9, @remotion/three.
- Rendering MUST be a pure function of the Remotion frame. Use `useCurrentFrame()` or a `frame` prop.
  - No `useFrame` for animation.
  - No `Date.now()`.
  - No unseeded `Math.random()`.
- Textures: Canvas2D → `THREE.CanvasTexture` in `useMemo`. No downloads, no external assets.
- Units are metres, Y up.
- Test stills: the machine has 4 CPUs shared by 4 agents, so render few stills, at scale 0.5:
  `npx remotion still <CompId> /tmp/claude-0/s/882915571095/scratchpad/<you>/x.png --frame=<n> --gl=angle --browser-executable=/opt/pw-browsers/chromium_headless_shell --scale=0.5`
  Then look at them with the Read tool.
- `npx tsc --noEmit` must pass for your files when you finish.
- ONLY edit files you own. Do not git commit.
- Final message: at most 200 words (API, anchors, caveats). Also write it into your README.

## Ownership
| Owner | Files | Preview comp |
|---|---|---|
| World A | `src/robber/world/` files it creates: `Apartment.tsx`, `Bank.tsx`, `BankStreet.tsx` (+ helpers named `*A.ts(x)`), and `index.ts`, `anchors.ts`, `tint.ts`, `Preview.tsx`, `README.md` | `WorldPreview` |
| World B | `src/robber/world/PoliceRoom.tsx`, `Office.tsx`, `lemonProps.tsx` (+ helpers named `*B.ts(x)`); sends its exports, anchors, tints to World A by writing `src/robber/world/B_EXPORTS.md`; World A wires them into `index.ts`/`anchors.ts`/`tint.ts` | `WorldPreviewB` → `src/robber/world/PreviewB.tsx` (B owns it) |
| Characters | `src/robber/chars/**` | `CharsPreview` |
| Sound | `../audio/**` + `public/audio/mix_music.wav`, `mix_nomusic.wav` | |
| Lead | `timing.ts`, `Root.tsx`, `Video.tsx`, cameras, 2D inserts (CCTV overlay, invisible-ink paper, Polaroid, TV news, graph), subtitles, post | |

Shared toolkit files (`toon.tsx`, `paint.ts`, `props.tsx`) may be read and imported by both world agents, but only World A edits them.

---

## WORLD A contract
Export everything from `src/robber/world/index.ts`.

### `Apartment` (Wheeler's 1995 apartment)
```ts
Apartment: React.FC<{ variant: "day" | "night"; frame: number; policeLights?: boolean; mirrorCam?: boolean }>
```
- **Kitchen corner:** counter with a cutting board, a bowl of lemons, lemon halves and a juicer. Yellow-green 70s/90s tiles.
- **Bathroom-style mirror** above the sink or counter, big enough for a character reflection. A reflection is NOT needed; a bright mirror glass is fine.
- **Living area:** a saggy couch, a CRT TV on a stand with a VCR, wood panelling, a lava lamp, posters.
- **Ceiling lamp:** a hero prop. The Polaroid photo shows only this lamp.
- **Front door:** a cheap apartment door to an outside landing or walkway. For the night arrest it opens to an outside view.
- `policeLights`: red and blue flashing light washing over the scene from outside (deterministic, frame-based), plus a police car visible outside if there is a view.

### `Bank` (1995 bank lobby, bright daylight)
```ts
Bank: React.FC<{ variant: "bank1" | "bank2"; frame: number }>
```
- Teller counter with glass windows and brass, velvet rope stanchions, a marble floor, a big wall clock, potted plants and deposit-slip stands.
- Front glass doors with daylight outside.
- Hero prop: a boxy 90s **security camera on a wall bracket**, high in a corner, with a red REC light (HDR). It must read clearly in a low-angle shot of a character looking up at it.
- `bank2` is a recolour or rearrangement so the second bank reads as a different bank.

### `BankStreet` (Pittsburgh street, sunny)
```ts
BankStreet: React.FC<{ variant: "bank1" | "bank2"; frame: number }>
```
- A stone bank facade with columns and a generic name. No real brand: e.g. "THREE RIVERS SAVINGS" (bank1) and "ALLEGHENY TRUST" (bank2).
- Sidewalk, 90s cars, a street lamp, a newspaper box.
- In the background, a **yellow steel arch bridge** over a river with green hills. That is the Pittsburgh signature.

### Anchors
Exact names; document each. Provide floor points for every spot where a character stands or sits.
- **APT:** `counter`, `cookStand`, `mirrorStand`, `couchSit` (seat height), `tv`, `door`, `doorOutside`, `ceilingLamp`.
- **BANK:** `entrance`, `lobbyStand` (where he stops under the camera), `cctv` (camera position), `teller` (where the teller stands behind the glass), `tellerFront`.
- **BANKST:** `door`, `walkFrom`, `walkTo`, `bridge`.

### README
Write recommended cameras (pos → look, fov) in the README for every key composition in `timing.ts`. That includes the CCTV POV from the security camera looking down at `lobbyStand`, and the low-angle "looks up at camera" shot.

### Wiring World B
Wire World B's exports into `index.ts`, `anchors.ts`, `tint.ts` and `Preview.tsx` when its `B_EXPORTS.md` appears. Check for it near the end of your work.

## WORLD B contract
Files: `PoliceRoom.tsx`, `Office.tsx`, `lemonProps.tsx`.

### `PoliceRoom` (1995 interrogation room)
```ts
PoliceRoom: React.FC<{ frame: number; tvOn?: boolean; spotlight?: boolean }>
```
- Grey-green cinder-block walls, a metal table with two chairs, and a big one-way mirror.
- A low hanging lamp with a cone of light over the table.
- A TV/VCR on a rolling cart. When `tvOn`, its screen glows bluish-white (HDR) with a grainy CCTV-ish picture: noise plus a vague figure is enough.
- `spotlight`: the room goes dark except a hard pool of light on the table, for the final lemon hero shot.
- Also export `Lemon`: a hero lemon mesh, beautiful, waxy, with dimpled skin. The lead places it on the table at anchor `POLICE.tableTop`. Make it look delicious in close-up.

### `Office` (1990s university psychology office)
```ts
Office: React.FC<{ frame: number }>
```
- A big green chalkboard showing, in chalk, a hand-drawn curve: a confidence-vs-knowledge "Dunning–Kruger" shape with axis lines, a high early peak, a dip, then a slow rise.
  - Chalk text: "CONFIDENCE" up the y axis, "KNOWLEDGE" along the x axis.
- Bookshelves, a desk with a beige 90s computer, piles of papers, a window with autumn trees, a coffee mug.

### Anchors
- **POLICE:** `tableTop`, `suspectSeat` (seat height), `detectiveStand`, `tv`.
- **OFFICE:** `board`, `boardStand1`, `boardStand2`, `deskSeat`, `readStand`.

### Handover
- Render your sets with your own preview comp `WorldPreviewB` (`PreviewB.tsx`). Import your files directly, not via `index.ts`.
- In `B_EXPORTS.md`, list your exports, anchors, tints and recommended cameras, including the lemon close-up.

## CHARACTERS contract (`src/robber/chars/`)
Keep the Character API. Add:
- **`opacity`** (`0..1`): used for the "invisible" fantasy.
- **`sheen`** (`0..1`): a lemon-juice glisten on the face. Glossy highlights on the cheeks and forehead, and a drop.

### Characters
- **`wheeler`:** about 45, 1.78 m, medium-dark skin, short hair and a little moustache. A teal-and-purple 90s windbreaker, light-wash jeans and white sneakers. Big confident grin. Lovable goof.
- **`teller`:** woman, 30s, 90s perm, blazer with shoulder pads, name tag.
- **`cop`:** police officer, 1995 navy uniform and cap. `cop2` is a variant (different build, skin and moustache).
- **`detective`:** shirt and tie, loosened collar, coffee.
- **`dunning`:** professor, 40s, glasses, sweater vest.
- **`kruger`:** grad student, late 20s, thin, glasses, flannel shirt.

### Carries
`lemon`, `lemonHalves` (one in each hand), `polaroidCam` (boxy Polaroid camera), `polaroidPhoto`, `moneyBag` (cloth sack with a $ sign), `newspaper`, `chalk`, `coffee`, `remote`.

### Poses (pure functions of `frame`)

| Pose | Who | Description |
|---|---|---|
| `strut` | wheeler | Cocky walk cycle with a bounce and swinging arms. |
| `squeezeLemon` | wheeler | Squeezes a lemon half over his face. |
| `rubFace` | wheeler | Rubs lemon halves on both cheeks, eyes closed and smug. |
| `holdUpLemon` | wheeler | Holds a lemon up like a trophy, eyebrows up: "genius". |
| `selfie` | wheeler | Arm stretched forward holding the Polaroid camera, posing with a big smile. In the side view it must be clear the camera points UP at the ceiling (facing ±1). |
| `admirePhoto` | wheeler | Holds the photo, amazed and delighted. |
| `shrug` | wheeler | Happy shrug. |
| `lookUpCam` | wheeler | Stands, head tilted up toward a ceiling camera, big smile. |
| `thumbsUp` | wheeler | Grin and a thumbs-up toward a camera above. Works facing 0. |
| `skipBag` | wheeler | Skipping or running with the money bag over his shoulder. |
| `escorted` | wheeler | Walking with hands behind his back, confused. |
| `sitWatch` | wheeler | Seated, watching a TV, leaning forward. |
| `outraged` | wheeler | Seated or standing, both arms out, palms up: "But I wore the juice!". Indignant confusion, mouth wide. |
| `jawDrop` | wheeler | Jaw drops, eyes huge. A one-shot over frames 0-8, then holds. |
| `handsUpScared` | teller | Nervous, handing over money. |
| `escort` | cop, cop2 | Walking and holding someone's arm, or arms crossed. |
| `pointRemote` | detective | Pointing a remote at the TV. |
| `readPaper` | dunning, kruger | Reading a newspaper aloud. |
| `laugh` | dunning, kruger | Standing, laughing. |
| `think` | dunning, kruger | Hand on chin. |
| `pointBoard` | dunning, kruger | Pointing at a chalkboard with chalk. |
| `proud` | dunning, kruger | Hands on hips. |

The existing `walk`, `stand`, `sitTalk` and others must work for all.

### Expressions
Add `smug`, `genius`, `amazed`, `outraged`, `squint` (eyes stinging from lemon) and `confused`. Keep the existing ones.

### Preview
`CharsPreview` shows every character, pose and expression, plus sheen and opacity.

---

## SOUND (`../audio/`)
- The Friday/Wrong-Number synthesized pipeline is copied there, and `venv` is symlinked. Rewrite it for this story.
- Settings: `TOTAL_S = 59.5`, `VOICE_OFFSET_S = 0.2`. The voice stays unprocessed.
- Events come from `timing.ts`.
- **Music:** make BOTH versions.
  - Style: playful heist-comedy score (pizzicato bass, brushed drums, sneaky jazzy keys or vibraphone, a comic "bwomp").
  - Dynamics: it stops dead for comedic beats: the pause f150-206, "But... I wore the juice!", and the reveal of the effect name.
  - Ending: a warm, clever little resolve on the lemon.
  - Duck it under the voice.
- **SFX ideas:**
  - bank door chime (f8);
  - CCTV whir/buzz plus REC beep (f56, f925);
  - lemon squeeze squish (f214) and drip;
  - idea 'ding' (f300);
  - paper and candle (f340-414);
  - sparkle for invisibility (f482);
  - Polaroid shutter, flash whine, eject whirr (f610/616);
  - record-scratch or comic sting at "Bad aim?" (f746);
  - city street, birds and traffic (f800-862, f972-1022);
  - cash bag jingle (f985);
  - TV news jingle and CRT hum (f1024);
  - sirens plus door knock (f1110);
  - VCR clunk and tape play (f1180);
  - jaw-drop slide whistle (f1230);
  - big comedic hit on "juice!" (f1317);
  - newspaper rustle (f1340);
  - chalk squeak (f1430-1490);
  - a final soft "ting" on the lemon (f1690).
- **Outputs:** `public/audio/mix_music.wav` and `mix_nomusic.wav`.
  - 48 kHz stereo, exactly 59.5 s.
  - -14 LUFS, true peak ≤ -1 dBTP.
  - SFX about 6 dB under the voice.
  - Run `check.py` and write `cues.md`.
