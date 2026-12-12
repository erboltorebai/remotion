# "The Fake Psychics" (Project Alpha) production brief (shared by all agents)

## The video
- Vertical YouTube Short: 1080x1920, 30 fps, 2124 frames (70.8 s).
- The English voice-over is finished: `public/audio/voice.mp3`. It starts at 0.2 s. Do NOT process it.

## Story (true, funny)
- 1979: millionaire aerospace businessman James S. McDonnell gives a university in St. Louis $500,000 to open a lab that studies psychic powers.
- Two teenagers show up as test subjects: Steve (17) and Mike (18). They seem to have powers: they bend spoons "with their minds", make fuses blow inside sealed boxes without touching them, and put "ghosts" in Polaroid photos.
- The scientists are stunned. For years the lab believes them.
- Twist: the boys are young magicians, sent in on purpose by the famous magician and skeptic James Randi.
- Randi even wrote to the lab with tips on how not to get fooled (one object at a time, mark every object, watch their hands). Nobody followed them.
- When the lab finally got strict, the powers disappeared.
- 1983: Randi calls a press conference. He asks the boys how they do it. Mike leans into the microphone: "To be quite honest... we cheat."
- Lesson: smart people are easy to fool, because they're sure they can't be.
- Steve became a famous professional mentalist, known today as Banachek.

## Where to find things
- Script: `../SCRIPT-ELEVENLABS.md`.
- Locked timing and shot list: `src/alpha/timing.ts`. Read it. It holds `SHOTS`, `EVENTS` and `PHRASES`.
- Word timings: `src/alpha/words.json`.

## Tone and goal
- Comedic, playful, punchy, a bit "magic show" mysterious, like a top animated dumb-but-true storytelling Shorts channel.
- Characters are 2D cartoons (flat, ink-outlined, bean heads, stick limbs, plum ink) living in a colourful, softly lit 3D world (three.js via @react-three/fiber inside Remotion).
- 1979-1983 USA vibe: wood panelling, orange/brown/mustard 70s palette, beige lab equipment, oscilloscopes with green traces, reel-to-reel tape, Polaroids, rotary phones, typewriters, chunky TV cameras, flash bulbs.
- Bright and saturated, with comic timing. Mystic moments use purple/cyan glow (HDR, the lead adds bloom).
- Real people are depicted respectfully: lovable, never caricatured. Nothing violent anywhere. No real logos or brands; the lab sign reads "PSYCHICAL RESEARCH LAB", the university is just "UNIVERSITY".

## Starting point
- This project is a COPY of a finished short ("The Invisible Robber"). Its world (`src/alpha/world/`) and characters (`src/alpha/chars/`) work and look good.
- The toolkit is approved, so reuse it heavily: toon ramp, ink hull, paint textures, Pen, faces, poses, billboards, Bloom.
- Old sets and characters may stay unused or be deleted if you own them (but keep everything compiling).

## Tech rules (everyone)
- Project: this folder (`shorts/project-alpha/video`). React 19, three 0.169, @react-three/fiber 9, @remotion/three. `node_modules` is installed.
- Rendering MUST be a pure function of the Remotion frame. Use `useCurrentFrame()` or a `frame` prop.
  - No `useFrame` for animation.
  - No `Date.now()`.
  - No unseeded `Math.random()`.
- Textures: Canvas2D → `THREE.CanvasTexture` in `useMemo`. No downloads, no external assets.
- Units are metres, Y up.
- Test stills: the machine has 4 CPUs shared by 4 agents, so render few stills, at scale 0.5:
  `npx remotion still src/index.ts <CompId> /tmp/claude-0/s/126993833633/scratchpad/<you>/x.png --frame=<n> --gl=angle --browser-executable=/opt/pw-browsers/chromium_headless_shell --scale=0.5`
  (absolute output path). Then look at them with the Read tool.
- `npx tsc --noEmit` must pass for your files when you finish.
- ONLY edit files you own. Do not git commit.
- Final message: at most 200 words (API, anchors, caveats). Also write it into your README.

## Ownership
| Owner | Files | Preview comp |
|---|---|---|
| World A | `src/alpha/world/` files it creates: `Campus.tsx`, `Lab.tsx` (+ helpers named `*A.ts(x)`), and `index.ts`, `anchors.ts`, `tint.ts`, `Preview.tsx`, `README.md`, plus the shared toolkit (`toon.tsx`, `paint.ts`, `props.tsx`) and the old robber set files (may delete them once nothing imports them) | `WorldPreview` |
| World B | `src/alpha/world/Study.tsx`, `PressRoom.tsx`, `Stage.tsx` (+ helpers named `*B.ts(x)`), `PreviewB.tsx`; sends its exports, anchors, tints to World A by writing `src/alpha/world/B_EXPORTS.md`; World A wires them into `index.ts`/`anchors.ts`/`tint.ts` | `WorldPreviewB` |
| Characters | `src/alpha/chars/**` | `CharsPreview` |
| Sound | `../audio/**` + `public/audio/mix_music.wav`, `mix_nomusic.wav` | |
| Lead | `timing.ts`, `words.json`, `Root.tsx`, `Video.tsx`, `camera.tsx`, `Bloom.tsx`, `Insert*.tsx`, `Subtitles.tsx`, `EndCard.tsx`, post | |

Shared toolkit files (`toon.tsx`, `paint.ts`, `props.tsx`) may be read and imported by both world agents, but only World A edits them. World B must not import from `index.ts` (import files directly) until A has wired it.

---

## WORLD A contract
Export everything from `src/alpha/world/index.ts`.

### `Campus` (1979 university quad, sunny autumn day)
```ts
Campus: React.FC<{ frame: number; confetti?: boolean }>
```
- Red-brick / limestone collegiate-Gothic building with a stone arch entrance, wide stone steps, ivy, autumn trees (orange/red/gold), lawn, lamp posts, a small sign "UNIVERSITY".
- A long black 1979 limousine on the drive in front of the steps (hero prop). Export it also as a prop with a `progress` 0..1 so the lead can animate it pulling up (or give an anchor path `limoFrom`→`limoTo`).
- `confetti`: deterministic frame-based confetti falling around the steps (from `EVENTS.confetti` = 96 the lead passes `confetti`; animate with `frame`).
- Export `GiantCheck`: a big novelty check mesh (about 1.6 x 0.7 m) reading "PAY TO: PSYCHIC RESEARCH  $500,000.00" with a signature. The characters agent may also make a carried version; the lead uses whichever looks best. Coordinate by name only, do not edit chars files.

### `Lab` (the "PSYCHICAL RESEARCH LAB", 1979-82)
```ts
Lab: React.FC<{ frame: number; variant: "normal" | "mystic" | "strict" | "empty"; signOn?: number; fusePop?: number; dome?: number; doorOpen?: number; hallway?: boolean }>
```
This is the hero set; ~12 shots happen here. Make it rich and readable.
- Wood-panelled university lab with beige equipment: oscilloscopes with glowing green sine traces (animated), reel-to-reel tape deck, dial gauges, a chunky 70s video camera on a tripod, cables, a blackboard with "ESP? PK?" scribbles, Zener cards (circle, cross, waves, square, star) pinned on a board.
- Hero sign "PSYCHICAL RESEARCH LAB" on the back wall, neon-ish tubes; `signOn` = frame it flickers on (HDR glow after).
- **Test table** (hero): a white lab table with a tray of spoons and forks, each tagged; a **sealed glass box with a fuse** inside wired to a meter; a Polaroid camera on a little tripod.
  - `fusePop` = frame the fuse pops: bright flash (HDR), a puff of smoke, the meter needle slams (deterministic).
  - `dome` = 0..1, a glass bell jar lowered over the hero spoon (0 = up and out of shot, 1 = down on the table). Glass must read (fresnel rim + highlight).
  - Export `Spoon` as a prop with `bend` 0..1 (0 straight, 1 drooped ~70° at the neck) so the lead can do the macro bend shot. It must look like shiny steel in a macro CU (toon steel with a bright spec band).
- Lab door (frosted glass with lettering) that opens with `doorOpen` 0..1, backlit from the hallway (HDR).
- `hallway`: an extra area outside the door (corridor with lockers / notice board) for shot s15 where the boys step out and wink.
- A waste-paper bin near the professor's desk (anchor) for the letter-toss gag.
- `variant`:
  - `normal` warm day lab;
  - `mystic` lights dim, purple/cyan glow, floating sparkles (the "powers" shot);
  - `strict` cooler, brighter "serious" light, a taped line on the floor, a "NO TOUCHING" sign, camera's red tally lamp on;
  - `empty` late evening, warm desk lamp only (s28 "The lesson?").

### Anchors
Exact names; document each. Provide floor points for every spot where a character stands or sits.
- **CAMPUS:** `steps` (top-step centre), `giver` and `receiver` (where the millionaire and the professor stand for the check), `limoFrom`, `limoTo`, `limoDoor` (where the millionaire steps out), `sign`.
- **LAB:** `door`, `doorInside` (where the teens stop after entering), `table` (hero table-top centre), `spoon` (hero spoon position on the table), `fuseBox`, `polaroid`, `subjectSeat` (seat height; the teen at the table), `subjectStand`, `scientist1`, `scientist2` (stand behind/beside the table watching), `desk`, `bin`, `sign`, `hallStand1`, `hallStand2` (hallway).

### README
Write recommended cameras (pos → look, fov) in the README for every lab/campus shot in `timing.ts` (s01, s02, s04-s11, s13, s15, s20-s22, s28), including a macro spoon CU (s10) and the low-angle doorway entrance (s05).

### Wiring World B
Wire World B's exports into `index.ts`, `anchors.ts`, `tint.ts` and `Preview.tsx` when its `B_EXPORTS.md` appears. Check for it near the end of your work.

## WORLD B contract
Files: `Study.tsx`, `PressRoom.tsx`, `Stage.tsx`, `PreviewB.tsx` (+ `*B.ts(x)` helpers).

### `Study` (James Randi's magician study, 1980, night)
```ts
Study: React.FC<{ frame: number }>
```
- Warm, mysterious den: deep red walls, bookshelves, framed vintage magic posters (generic, e.g. "THE AMAZING", a top hat and rabbit, a sawing-in-half poster), a top hat and wand on a stand, a crystal ball (fun, glowing), handcuffs and a straitjacket on a hook (Randi was an escape artist), a green banker's lamp.
- Hero 1: a big high-back leather swivel chair. Export `SwivelChair` with a `yaw` prop so the lead spins it (s16). Anchor for a character seated in it.
- Hero 2: a desk with a 70s typewriter (export `Typewriter` with `typing` frame-based key bounce and `sheet` 0..1 paper sticking out → pulled), a desk lamp, and two photos of the boys pinned on a cork board.

### `PressRoom` (1983 press conference)
```ts
PressRoom: React.FC<{ frame: number; flashes?: number[] }>
```
- A hotel/office conference room: blue curtain backdrop with a banner "PRESS CONFERENCE", a podium with a cluster of microphones, a long table with a cloth and two chairs, each place with a microphone on a stand, name cards "STEVE" and "MIKE", water glasses.
- Rows of folding chairs with reporters' silhouettes are added by the lead as characters; you provide chairs + anchors. Add a couple of chunky 80s TV cameras on tripods and cable clutter.
- `flashes`: array of frames when camera flashes pop; render a short white-blue HDR light burst (point light + sprite) from reporter positions. Deterministic.

### `Stage` (modern theatre, "today")
```ts
Stage: React.FC<{ frame: number; spot?: number; marquee?: number }>
```
- Dark theatre stage: velvet curtains (deep red), wooden stage floor, first audience rows as dark silhouettes (simple instanced heads), haze.
- `spot` = frame a hard white spotlight bangs on centre stage (a volumetric cone + pool on the floor).
- `marquee` = frame the big marquee light-bulb sign "BANACHEK" above the stage lights up (bulbs pop on left→right quickly, HDR). Before that it is dark.

### Anchors
- **STUDY:** `chair` (seat; give seat height), `desk`, `typewriter`, `cork`, `stand`.
- **PRESS:** `podium` (where Randi stands), `seatSteve`, `seatMike` (seat height), `micSteve`, `micMike` (mic heads), `reporters` (an array or `reporter1..5` floor points), `banner`.
- **STAGE:** `centre`, `marquee`, `audience`.

### Handover
- Render your sets with your own preview comp `WorldPreviewB` (`PreviewB.tsx`). Import your files directly, not via `index.ts`.
- In `B_EXPORTS.md`, list your exports, anchors, tints and recommended cameras for shots s16-s18, s23-s27, s30-s33 (incl. the Mike-at-the-mic CU and the wide from the audience).

## CHARACTERS contract (`src/alpha/chars/`)
Keep the Character API (incl. `opacity`, `sheen`). Add a **`sweat`** prop (0..1: sweat drops on the forehead, for s22) and a **`glow`** prop (0..1: a purple/cyan mystic aura around the hands, HDR-friendly colours, for s08).

### Characters
- **`steve`:** 17, slim, 1.74 m, light skin, feathered late-70s brown hair, striped ringer T-shirt (mustard with brown collar), flared jeans, sneakers. Cool, mischievous half-smile.
- **`mike`:** 18, 1.78 m, light-tan skin, curly dark hair, big 70s glasses, a denim jacket over a T-shirt. Deadpan, dry.
- **`millionaire`:** about 80, 1.72 m, elderly businessman, grey hair, rimless glasses, three-piece grey suit, bow tie. Kind, rich-uncle vibe.
- **`professor`:** lab director, 40s-50s, beard, glasses, white lab coat over a shirt and tie, pens in the pocket. Earnest, eager.
- **`scientist`:** a second researcher, woman, 30s, 70s hair, lab coat, clipboard.
- **`randi`:** 50s, bald on top with white hair at the sides, a full white beard, glasses, dark suit, red tie. Twinkly-eyed trickster, kind. (Must read clearly as the same man in study and press shots.)
- **`reporter`, `reporter2`, `reporter3`:** 1983 press: trench coat + fedora; woman with big 80s hair + blazer; photographer with a camera and flash.
- **`banachek`:** adult Steve today, 50s-60s, black shirt and black blazer, short greyish hair, goatee, confident showman.

### Carries
`spoon` (straight), `bentSpoon`, `giantCheck` (novelty check, held with both hands; two people can each hold an end: offer a `checkLeft` / `checkRight` or a single carried by one with the other hand on it), `clipboard`, `letter` (typed sheet), `photos` (two small photos), `playingCard`, `pressCamera` (with flash), `notepad`, `microphone` (handheld).

### Poses (pure functions of `frame`)

| Pose | Who | Description |
|---|---|---|
| `presentCheck` | millionaire, professor | Both hands holding one end of the giant check toward camera, big smile. |
| `stepOut` | millionaire | Steps out of a car, small one-shot (0-15), then stands. |
| `coolWalk` | steve, mike | Cool, slightly slow-mo swagger walk cycle. |
| `mystic` | steve, mike | Hands raised forward, fingers spread, eyes narrowed, slight hover/sway. Pairs with `glow`. |
| `stareSpoon` | steve | Seated at a table, holding a spoon by its tip with one hand, rubbing its neck with the other, staring hard. |
| `handsOver` | mike | Seated or standing, both hands hovering palms-down over a box on the table. |
| `wink` | steve, mike | Looks to camera, one-shot wink 0-10 (one eye closed), sly grin. |
| `strain` | steve | Seated, hands at the temples, face scrunched, trying hard; pairs with `sweat`. |
| `leanMic` | mike | Seated at a table, leans forward toward a mic stand on the table (lean amount ramps 0-20 frames then holds). |
| `deadpan` | mike | Seated at the mic, flat face, tiny shrug. |
| `stunned` | professor, scientist, reporters | Jaw drops, eyes huge, clipboard/notepad pressed to chest; one-shot 0-8 then hold. |
| `leanIn` | professor, scientist | Leaning in with hands on knees, peering. |
| `proudArms` | professor | Arms spread wide showing off the lab. |
| `readLetter` / `tossLetter` | professor | Reads a sheet; `tossLetter`: shrug + tosses it over the shoulder (one-shot 0-14). |
| `lowerDome` | professor | Both hands lowering a bell jar onto the table (the jar itself is the set's `dome`; just the arm motion 0-25). |
| `sternArms` | professor | Arms crossed, stern face. |
| `thinkSpoon` | professor | Holds a bent spoon up, looking at it, thoughtful. |
| `sitSmirk` | randi | Seated in a high-back chair, fingers steepled, smirk; can hold `photos`. |
| `cardFlick` | randi | A playing card appears between two fingers (one-shot), knowing smile. |
| `typing` | randi | Seated typing, hands bouncing (cycle). |
| `podiumAsk` | randi | Standing at a podium, turns and gestures with an open hand toward the boys (one-shot 0-12). |
| `flashPhoto` | reporter3 | Raises the press camera; flash one-shot. |
| `takeNotes` | reporter, reporter2 | Scribbling on a notepad. |
| `showSpoon` | banachek | Holds a spoon up at eye level; `bentSpoon` variant for after. |
| `bow` | banachek | Showman bow, one arm out. |

The existing `walk`, `stand`, `sitTalk`, `shrug`, `armsCrossed`, `think`, `proud`, `laugh` and others must work for all.

### Expressions
Add `mysterious` (narrowed eyes, sly), `smirk`, `stunned`, `strain` (scrunched), `wink`, `deadpan`, `stern`, `showman`. Keep the existing ones.

### Preview
`CharsPreview` shows every character, pose and expression, plus `sweat` and `glow`.

---

## SOUND (`../audio/`)
- The Robber synthesized pipeline is copied there. Recreate the venv: `python3 -m venv venv && venv/bin/pip install numpy scipy soundfile` (gitignored). Rewrite it for this story.
- Settings: `TOTAL_S = 70.8`, `VOICE_OFFSET_S = 0.2`. The voice stays unprocessed (resample + one master gain only).
- Events come from `src/alpha/timing.ts` (`EVENTS`, `SHOTS`).
- **Music:** make BOTH versions.
  - Style: playful, mysterious "magic show / sneaky caper" comedy score: pizzicato bass, celesta or music-box, a warbly theremin-like lead for the "powers" (f360-450), brushed drums, a vibraphone. 1970s flavour.
  - Dynamics: it stops dead for comedic beats: "But here's the thing..." (f852-900, then a sly new groove starts at the Randi reveal f935), "On purpose." (tiny beat), the strict/fizzle beat (f1290-1310 deflating), the silence before "we cheat" (f1590-1655), then a big comic hit at f1655 and back in.
  - Ending: a warm, triumphant little magic-show resolve on "Banachek" (f2008) with a final sparkle; tail into the end card.
  - Duck it under the voice.
- **SFX ideas:** limo engine + door (f6-40); crowd "ooh" + confetti pop (f80-96); newspaper whoosh-spin (f112); neon sign flicker buzz (f186); door creak + dramatic whoosh (f254); freeze-frame "click" + name-tag swoosh (f303, f338); mystic shimmer rise (f389); metal "boing/creak" spoon bend + sparkle (f525); fuse POP + electric zap + meter clank (f590); Polaroid whirr + spooky "woo" (f640-653); comedic gasp (f748); rubber-stamp thumps x4 (f790-840); wink "ting" (f880); chair spin squeak + reveal sting (f935); card flick (f998); typewriter clacks + carriage ding (f1040-1100); paper crumple + bin "plonk" (f1176); glass dome clunk (f1244); sad trombone / fizzle (f1300); camera flashes pops + crowd murmur (f1380-1420); mic feedback hint/tap (f1529); big hit on "cheat" + flash storm (f1655-1680); rubber stamp "FOOLED" slam (f1750); spotlight "bang" (f1851); spoon bend sparkle (f1910); marquee bulbs popping on (f2008-2025) + applause (f2008-2080).
- **Outputs:** `public/audio/mix_music.wav` and `mix_nomusic.wav`.
  - 48 kHz stereo, exactly 70.8 s (3,398,400 samples).
  - -14 LUFS, true peak ≤ -1 dBTP.
  - SFX about 6 dB under the voice.
  - Run `check.py` and write `cues.md`.
