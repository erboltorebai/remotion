# World — "The Fake Psychics" sets

Import everything from `./world` (`index.ts`). All sets are pure functions of `frame` (no `useFrame`, no clock, seeded randomness only).
Textures are Canvas2D. Lighting is toon with HDR accents (`glow`, k>1) for the shared `BloomPass` (threshold 0.92).
Preview everything in the `WorldPreview` comp (stand-ins at the anchors, real shot frames, all sets; World B also in `WorldPreviewB`).

## Final report (World A)

**API.**
- `<Campus frame confetti? limo? limoDoor?>`: Gothic university steps on an autumn day.
  - `confetti`: true means the burst starts at f96.
  - `limo`: pull-up progress 0..1, or false to hide it.
- `<Lab frame variant signOn? fusePop? dome? doorOpen? hallway? heroSpoon? spoonBend?>`.
  - `variant`: normal, mystic, strict or empty.
- Props:
  - `<Spoon bend 0..1 sparkle up scale>`.
  - `<GiantCheck>`.
  - `<Limo progress doorOpen>` and `limoPose`.
  - `<FuseBox pop>` and `<BellJar>`.
  - `<Confetti t>`, `<MysticSparkles>` and `<Twinkle>`.
  - `zenerTex`.

**Anchors.**
- `CAMPUS`: steps/giver/receiver on the landing (y 1), limoFrom→limoTo, limoDoor, checkMid.
- `LAB`: door, doorInside, doorOutside, table, spoon, subjectSeat (seat 0.46), scientists, profStand, teens, desk, deskStand, bin and hallStand1/2.
- The World B anchors are re-exported.
- `setTint(set, variant)` covers campus, lab, study, press and stage. `pressTint` and `stageTint` are time-based.

**Caveats.**
- `doorOpen` without `hallway` blows the corridor out to white HDR.
- Use the `lab:backlit` tint for the teens in the doorway.
- In s10 the camera is a macro: hide `heroSpoon` and render your own `Spoon` in the hand.
- `dome` is undefined (no jar) by default.
- `Lab` dims by half while the door is open.
- Character cards are about 1.6 m wide. Keep subjects at least 0.6 m from walls.

## Files
| File | What |
|---|---|
| `Campus.tsx` | Campus set (tower + pointed-arch doorway, wings, steps, plaza, road, trees, monument sign, sun + sky) |
| `Lab.tsx` | Psychical research lab + door + hallway; `signLevel(frame, on, line)` neon flicker |
| `propsCampusA.tsx` | `Limo`, `limoPose`, `LIMO_LEN`, `GiantCheck`, `giantCheckTex`, `Confetti`, `LampPost`, `LeafLitter`, `Ivy` |
| `propsLabA.tsx` | `Spoon`, `Fork`, `BellJar`, `FuseBox`, `meterNeedle`, `Oscilloscope`, `ReelToReel`, `Gauge`, `VideoCam`, `PolaroidCam`, `MysticSparkles`, `Twinkle`, `Smoke`, `steelMat`, `glassMat` |
| `paintLabA.ts` | Lab textures (Zener cards, boards, tiles, lockers, signs, posters) |
| `toon.tsx`, `paint.ts`, `props.tsx`, `paintA.ts`, `propsA.tsx` | Shared toolkit (`M` + ink, `toon`, `glow`, `Spot`, `SkyDome`, `GlowSprite`, trees, ...) |
| `anchors.ts`, `tint.ts` | Anchors and character tints for all sets (B values come from `anchorsB.ts`) |
| `Preview.tsx`, `PreviewBSegsA.tsx` | `WorldPreview` (A + B shots at the real frames) |
| `Study.tsx`, `PressRoom.tsx`, `Stage.tsx`, `fxB.tsx`, `anchorsB.ts`, `PreviewB.tsx` | World B (see `B_EXPORTS.md`) |

## Set props
**Campus.**
- `confetti`: true means the burst starts at `EVENTS.confetti` (f96); pass a number to start at that frame.
- `limo`: 0..1 pull-up progress, ease-out from `CAMPUS.limoFrom` to `limoTo`. The default 1 means parked; `false` hides it.
- `limoDoor`: rear door on the camera side, 0..1.
- To place your own copy, use `<GiantCheck p r scale>` (1.6×0.7 m, default `CAMPUS.checkMid`) or `<Limo>`.

**Lab.**
- `variant`:
  - `normal`: warm day.
  - `mystic`: dim purple, fog and sparkles.
  - `strict`: cool and bright, with hazard tape at `LAB.tapeLine`, a NO TOUCHING easel and the camcorder tally on.
  - `empty`: night, lit only by the desk lamp.
- `signOn`: the frame the neon "PSYCHICAL / RESEARCH LAB" flickers on. Undefined means already on.
- `fusePop`: the frame of the pop, with flash, sparks, smoke and the meter needle slamming.
- `dome`: the bell jar, from 0 (up, out of shot) to 1 (down over the spoon).
- `doorOpen` (0..1): the door swings inward.
- `hallway`: set it when the camera is in the corridor (normal lighting instead of the HDR blaze).
- `heroSpoon` and `spoonBend` control the table spoon.
- `<Spoon p r scale bend up sparkle>`: the origin is the neck. The handle points -X and the bowl +X. `bend` 0..1 folds the neck up to 70°.

## Anchors (metres; y = floor unless noted). Full docs are in `anchors.ts`.
**CAMPUS.**
- steps [0,1,−6] (landing y 1)
- giver [−.72,1,−6.35], receiver [.72,1,−6.35]
- limoFrom [17,−.12,1.3] → limoTo [.8,−.12,1.3]; limoDoor [1.95,−.12,2.65]
- checkMid [0,2.1,−6.2]; arch [0,2.9,−7]; sign [−5.2,.55,−2]; plaza [0,0,−2.4]

**LAB** (the room spans x −3.6..3.6, z −3.5..4.6; the hallway is at z ≈ −6):
- Door: door [−2.6,0,−3.2], doorInside [−2.35,0,−1.75], doorOutside [−2.6,0,−4.3]
- Table: table [.3,.78,0], spoon [.32,.78,.2], fuseBox [.78,.78,−.06]
- Subject: subjectSeat [.3,0,−.66] (seat .46), subjectStand [.82,0,−.66]
- Scientists: scientist1 [−.85,0,−1.05], scientist2 [1.55,0,−1.05]
- Professor and teens: profStand [.3,0,1.35], teen1 [−.25,0,1.25], teen2 [.85,0,1.25], domeStand [−.75,0,.55]
- Desk area: deskStand [−2.15,0,1.0], bin [−2.98,0,−.05]
- Hallway: hallStand1 [−2.95,0,−4.6], hallStand2 [−2.2,0,−4.65]
- Camcorder: videoCam [1.75,0,1.15]

**World B** (`STUDY`, `PRESS`, `STAGE`, …): see `B_EXPORTS.md`.

## Tints (`setTint(set, variant)`)
- **campus**: day `#fff1dc`, arch `#f6e2c8`
- **lab**: normal `#fff0dc`, mystic `#d8b4ff`, strict `#eef5ff`, empty `#f2c08a`, backlit `#a89a8c`, hallway `#f6efdc`
- **study**: default/reveal/desk
- **press**: default (`pressTint(frame, flashes)`)
- **stage**: dark/spot/lit/audience (`stageTint(frame, spot, marquee)`)

## Recommended cameras — World A (pos → look, fov; `a→b` = move over the shot)
| Shot | Set props | Camera |
|---|---|---|
| s01 limo arrives (f0-56) | `Campus limo=clamp((f−6)/34) limoDoor=clamp((f−40)/8)` | [−7.6,1.4,16.4]→[−7.0,1.35,15.4] → [1.9,3.5,−3.0], fov 42 |
| s02 check handover (56-110) | `Campus confetti` + `GiantCheck p=[0,2.05,−6.1]` | low on the steps [.15,.62,.4]→[.15,.64,−.1] → [0,2.35,−6.6], fov 38 |
| s04 lab intro (180-252) | `Lab normal signOn=186` | [.45,1.3,4.35]→[.45,1.28,3.9] → [.5,1.45,−3], fov 52 |
| s05 door, low angle (252-300) | `doorOpen=smooth((f−254)/14)` | [−2.15,.28,.4] → [−2.6,1.3,−3.5], fov 52 |
| s06 / s07 teens | normal | doorInside+[.2,1.5,1.45] → doorInside+[0,1.45,0], fov 36 / doorInside+[.95,1.52,1.25] → +[.75,1.48,−.2], fov 36 |
| s08 powers (360-450) | `mystic` (from 375) | [.3,1.3,4.3]→[.3,1.28,3.7] → [.3,1.25,.6], fov 46 |
| s09 spoon test | mystic, `heroSpoon={false}` | [.5,1.58,2.35]→[.45,1.55,2.05] → [.3,1.0,−.5], fov 42 |
| s10 macro spoon CU | `Spoon p=H=[.3,1.1,.32] r=[.55,0,0] scale 1.5 bend=smooth((f−525)/14)` | H+[−.04,.03,.62] → H+[−.04,−.01,0], fov 38 |
| s11 fuse | `fusePop=590` | [1.1,1.3,1.55] → [.95,.95,−.2], fov 40 |
| s13 | normal | [.35,1.45,2.7]→[.35,1.45,2.4] → [.35,1.4,−1], fov 40 |
| s15 hallway wink | `hallway doorOpen=.85` | [−1.15,1.45,−5.8]→[−1.3,1.45,−5.75] → [−2.6,1.3,−3.6], fov 50 |
| s20 letter in the bin | normal | [−.7,1.45,3.4] → [−2.6,1.0,.35], fov 48 |
| s21 strict + dome | `strict dome=smooth((f−1219)/25)` | [2.35,1.55,3.1] → [.3,.95,−.3], fov 44 |
| s22 fizzle | `strict dome=1` | [.3,1.12,1.75]→[.3,1.1,1.5] → [.3,1.0,−.5], fov 40 |
| s28 empty lab | `empty` (bent spoon in hand at deskStand+[.25,1.45,.3]) | [−.85,1.45,3.05] → [−2.45,1.2,.85], fov 44 |

World B cameras (s16-s18, s23-s27, s30-s33) are listed in `B_EXPORTS.md`. They are also wired into `WorldPreview` at the real frames.
