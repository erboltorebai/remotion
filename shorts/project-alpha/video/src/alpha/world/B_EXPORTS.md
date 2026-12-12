# World B exports ("The Fake Psychics"): Study, PressRoom, Stage

All files are in `src/alpha/world/`. Everything is a pure function of `frame`.
- Sets: `Study.tsx`, `PressRoom.tsx`, `Stage.tsx`.
- Helpers: `anchorsB.ts` (anchors + tints), `fxB.tsx` (light cone, haze, curtains, flashes), `texB.ts` (textures).
- Preview: `PreviewB.tsx` = comp `WorldPreviewB`.
- `entryB.tsx` is a dev-only standalone entry (`npx remotion still src/alpha/world/entryB.tsx WorldPreviewB …`), used while other folders were mid-edit. You can delete it.

## Wiring for World A (please add to `index.ts` / `anchors.ts` / `tint.ts`)
```ts
export { Study, SwivelChair, Typewriter } from "./Study";            // + types StudyProps, SwivelChairProps, TypewriterProps
export { PressRoom, flashSpot } from "./PressRoom";                   // + type PressRoomProps
export { Stage, spotK, washK } from "./Stage";                        // + type StageProps
export { LightCone, Haze, FlashBurst, flashEnv, flashSum } from "./fxB";
export { STUDY, PRESS, STAGE, PRESS_REPORTERS, PRESS_CHAIRS, FLASH_SPOTS,
         STUDY_SEAT_Y, STUDY_DESK_Y, PRESS_SEAT_Y, PRESS_TABLE_Y,
         B_TINTS, pressTint, stageTint } from "./anchorsB";
```
The old robber files are no longer used by World B: `PoliceRoom.tsx`, `Office.tsx`, `lemonProps.tsx` and `paintB.ts`. They are only kept because `index.ts`, `anchors.ts` and `Preview.tsx` still import them. Remove them once those imports are gone.

## API
```ts
Study{ frame, chairYaw?=0, chairAt?: "reveal"|"desk" ="reveal", chair?=true, typing?: number|null, sheet?: 0..1 =0, typewriter?=true }
SwivelChair{ p, yaw /* 0 faces +Z (camera), PI = back to camera */, c? }   // seat top 0.48
Typewriter{ p, rotY?, typing?: number|null /* frames since typing began; keys bounce every 3 f, carriage steps */, sheet?: 0..1 /* 1 = pulled out, hidden */ }
PressRoom{ frame, flashes?: number[] }   // flash i pops at FLASH_SPOTS[(i*5+3)%8]; 7-frame HDR burst + point light
Stage{ frame, spot?: number, marquee?: number }   // undefined = never (off); spot={-1} = already on
```
- **Study:** the built-in chair goes to `chairAt`.
  - `"reveal"` is in front of THE AMAZING poster, with the hat stand on the left and the crystal ball on the right.
  - `"desk"` is behind the desk, under the cork board.
- **Typewriter:** in the Study it faces the typist, so its paper's typed side faces −Z. Cameras at +Z see the back of the sheet, with faint mirrored text.
- **Stage:** the marquee bulbs pop left→right over about 19 frames after `marquee`, then the border bulbs start chasing. A warm stage wash fades up over about 28 frames. The spot overshoots for about 4 frames when it "bangs" on.

## Anchors (metres; floor y=0; every set is open toward +Z)
**STUDY** (back wall z=−3)
| Anchor | Value | Note |
|---|---|---|
| chair | [−0.5,0,−1.25] | reveal chair floor point, seat 0.48 |
| typeSeat | [1.95,0,−2.22] | desk chair floor point, seat 0.48, desk top 0.78 |
| desk | [1.95,.78,−1.55] | |
| typewriter | [1.95,.78,−1.5] | |
| sheet | [1.95,1.17,−1.4] | |
| cork | [1.95,1.78,−2.97] | STEVE photo left, MIKE photo right |
| stand | [−1.35,0,−1.5] | top-hat stand |
| crystal | [.38,.98,−1.12] | |
| lamp | [1.38,1.15,−1.72] | |
| poster | [−0.5,2.05,−2.97] | |

**PRESS** (curtain at z=−2.6; reporters face −Z)
| Anchor | Value | Note |
|---|---|---|
| podium | [−1.2,0,−1.42] | Randi stands here |
| seatSteve | [.3,0,−1.88] | seat 0.47, table 0.76 |
| seatMike | [1.3,0,−1.88] | seat 0.47, table 0.76 |
| micSteve | [.2,.98,−1.3] | mic head |
| micMike | [1.2,.98,−1.3] | mic head |
| reporter1..6 | | seated, seat 0.47; also `PRESS_REPORTERS`; 18 chair points in `PRESS_CHAIRS` |
| photog1 | [−2.95,0,.55] | standing, side aisle |
| photog2 | [3.05,0,1.3] | standing, side aisle |
| banner | [.4,2.32,−2.52] | |
| tvCam | [0,1.5,4.35] | centre-aisle TV camera |

**STAGE** (deck y=0; audience floor y=−1.05; proscenium z=1.2)
| Anchor | Value | Note |
|---|---|---|
| centre | [0,0,0] | in the spot pool |
| marquee | [0,3.15,−2.25] | 3.7×1.05 m |
| audience | [0,−1.05,3.0] | first row; rows +0.95 z, +0.15 y; heads ≈ row floor + 1.12 |
| audienceEye | [0,1.05,9.4] | eye point for the wide from the audience |
| spotRig | [0,7.6,.9] | hidden above the valance |

## Tints (`B_TINTS`, or the functions)
| Key | Colour |
|---|---|
| study:default | #ffd7ad |
| study:reveal | #ffd3b0 |
| study:desk | #ffe0b0 |
| press:default | #fff1dc |
| stage:dark | #353a5c |
| stage:spot | #fff6ee |
| stage:lit | #ffe8cc |
| stage:audience | #2a2638 |

- Use `pressTint(frame, flashes)` to make the tint pop toward white on each flash.
- Use `stageTint(frame, spot, marquee)`. It follows the same spot and marquee timing as `Stage`.

## Recommended cameras (pos → look, fov; `a→b` = move over the shot). These are also in WorldPreviewB at the real frames.
| Shot | Camera |
|---|---|
| s16 reveal (`chairYaw` π→0 over f921-935) | [−.42,1.42,2.15]→[−.45,1.36,1.85], look [−.5,1.12,−1.4], fov 44 |
| s17 CU Randi | [−.1,1.28,.05]→[−.12,1.27,−.1], look [−.42,1.14,−1.2], fov 36 |
| s18 typing (`chairAt="desk"`, `typing=f−1040` until f1094, `sheet=smooth((f−1100)/8)`) | [2.7,1.5,.75]→[2.62,1.46,.5], look [1.9,1.0,−1.9], fov 40 |
| s18 keys insert | typewriter+[.42,.42,−.62], look typewriter+[0,.12,.02], fov 40 (the letter reads clearly) |
| s23 press wide | [−1.95,2.45,4.7]→[−1.8,2.38,4.35], look [.35,1.0,−1.4], fov 52 |
| s24 podium + boys | [−3.0,1.72,2.6]→[−2.9,1.68,2.35], look [−.45,1.12,−.9], fov 38 |
| s25 push on Mike | [1.18,1.28,1.7]→[1.24,1.2,.55] (smooth), look [1.3,1.08,−1.6], fov 40 |
| s26 Mike-at-the-mic CU | [1.18,1.14,−.42]→[1.2,1.13,−.5], look [1.3,1.1,−1.62], fov 34 |
| s27 reporters + flash storm | [1.05,1.5,−.95]→[1.0,1.48,−.8], look [−.25,1.05,2.4], fov 52 |
| s30 spot bang | [.15,1.25,7.4]→[.15,1.22,7.1], look [0,1.9,0], fov 48 |
| s31 Banachek in the spot | [.15,.5,5.6]→[.14,.5,5.3], look [0,1.15,0], fov 30 (heads at the bottom of frame) |
| s32 wide from the audience | audienceEye→+[0,.05,−.3], look [0,2.15,0], fov 50 |
| s33 end card | [0,1.0,7.6]→[0,1.05,7.3], look [0,2.4,−.5], fov 50 |

## Caveats
- **Character cards in the reveal chair:** cards are billboards. Hide Randi until the chair is about 90° round (~f931), or his card shows through the chair back.
- **Reporters:** they face −Z. In s23 (shot from behind-left) use `facing` 1, or seat reporters only on the side rows.
- **Flashes near the camera:** they bloom hard (an intended storm). For s27, only fire flashes from spots ≥1.5 m from the camera if it gets too white.
- **Lights:** each set has one shadow caster. The press room has 3 fixed flash point lights, so its shaders never recompile.
- **Beam haze:** in tight stage shots the beam haze reads as a light veil. That is intended, but you can lower the bloom there.
