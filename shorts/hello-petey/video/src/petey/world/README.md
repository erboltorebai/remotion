# World sets (`src/petey/world/`): "Hello, Petey"

## Files
- **World A (crusade hall):** `Stage.tsx` (set), `crowdA.tsx` (painted 2D crowd + seat layout), `propsA.tsx` (Beam, ParCan, Truss, Bulbs, FoldingChairs, **Podium**, FlowerUrn, Palm, SpeakerStack, Organ, ChoirRiser, WorkLight, ExitSign, `useFontsReady`), `paintA.ts` (textures: crowd atlas, banner, tinsel, carpets, mic flags, litter...).
- **World B:** `Backstage.tsx`, `Studio.tsx`, `propsB.tsx`, `texB.ts`, `PreviewB.tsx`. See `B_EXPORTS.md`.
- **Shared toolkit:** `toon.tsx`, `paint.ts`, `props.tsx`.
- **Wiring:** `index.ts` (all exports), `anchors.ts` (`STAGE`, `HALL`, `BACK`, `STUDIO`), `tint.ts` (`setTint`, `mixTint`).
- **Preview:** `Preview.tsx` = comp `WorldPreview` (render via `_entryA.tsx`): every stage shot of `timing.ts` with the cameras below, stand-ins and BloomPass 0.55; non-stage shots show spare hall angles.

## API
```ts
Stage{ variant: "show"|"empty"|"dark", frame, godRay?: 0..1, spot?: {target: V3 /* floor point */, on: 0..1} | null,
       crowdCheer?: 0..1, lightsOff?: 0..4 /* "empty" */, hide?: string[] /* crowd ids */ }
Podium{ p: V3 /* STAGE.podium */, rotY?, frame?, flashes?: 0..1 /* press camera flashes */ }
crowdIdsNear(p, r) -> string[]   // ids for `hide` (e.g. around a camera that sits in the seats)
SEATS                            // every seat {id, p, balcony, row}; id "r{row}s{n}" / "b{row}s{n}"
setTint("stage", "show"|"crowd"|"back"|"spot"|"god"|"empty"|"dark"); mixTint(a, b, t)
```
- **show:** packed hall (~1,600 crowd cards on 28 floor/riser rows + an 8-row balcony), tinsel backdrop with sequin twinkles and a chasing bulb sunburst, "Miracle Crusade" gold-script banner in a chasing marquee, "HEALING NIGHT · 1986" chrome sign with neon frame, three trusses + side towers of HDR PAR cans with volumetric beams, ballyhoo beams sweeping the crowd, haze, palms, flower urns, choir riser with empty robes, organ, PA stacks, red runway with footlights.
- **Crowd:** fronts (faces) toward the stage, backs of heads dark with a magenta rim toward the back of the hall. `crowdCheer`: per-person thresholds raise arms, stand, then jump (> 0.6). ~7 % have arms up always. Hero seats are empty.
- **empty:** no crowd, chairs askew and ~7 % knocked over, litter + prayer cards, sagging banner, cold hanging work lights. `lightsOff` banks: ≥1 bulbs/sunburst/marquee/footlights, ≥2 back truss, ≥3 side towers, 4 front key (fractions fade).
- **dark:** near black: exit signs, aisle step lights, faint haze. Use with `spot` on `STAGE.center`.
- `spot`: cone from `STAGE.spotOrigin` (flare on the balcony), pool at target, real spot light, crowd within 2 m brightened.
- `godRay`: double cone from `STAGE.rig` to centre, dust motes, floor pool, warm light.

## Anchors `STAGE` [x, y, z] (details in `anchors.ts`; seat height `HALL.SEAT_H` = 0.45)

| Anchor | Value | Note |
|---|---|---|
| center | [0,1,-2.5] | Popoff's mark, stage floor y 1.0 |
| stageFront | [0,1,2.3] | runway tip; steps down to the floor |
| apron | [0,1,-0.15] | main deck front edge |
| podium / podiumStand | [0,1,-0.9] / [0,1,-1.48] | speaker faces +Z |
| ladySeat | [-1.3,0,6.6] | row 3 left aisle seat (+0.45) |
| ladyStand | [-0.66,0,6.6] | in the centre aisle |
| grandpaStand / grandpaSeat | [0.62,0,8.6] / [1.3,0,8.6] | row 5, aisle; his empty chair |
| randiSeat | [1.3,3,31.6] | back row 28 on the risers (+0.45) |
| randiNeighbor / randiFront | [1.86,3,31.6] / [1.3,2.7,30.6] | kept empty |
| spotOrigin | [-4,7.9,26.4] | follow-spot lens on the balcony |
| rig | [0,10.4,-2.5] | god-ray source |
| aisle | [0,0,5.1] | centre aisle, row 1 |

`BACK` / `STUDIO`: World B's values, re-exported (see `B_EXPORTS.md`).

## Recommended cameras (pos → look, fov; `a→b` = move over the shot)

| Shot | Camera | Stage props |
|---|---|---|
| s01 hero wide | [1.4,5.2,26.5]→[1.1,4.8,23.5], look [0,4.6,-4], fov 48 | show, crowdCheer .55, Popoff at center armsUp |
| s02 / s29 MCU front | [0.15,2.55,0.9] (s29: [0.15,2.55,1.3]→[0.1,2.55,0.5]), look center+[0,1.45,0], fov 30 | show |
| s03 over shoulder → lady | [1.0,2.75,0.5], look ladySeat+[0,1,0], fov 40 | Popoff at stageFront; spot on ladySeat from f66 |
| s04 CU receive | [0.1,2.75,-1.15], look center+[0,1.6,0], fov 28 | godRay ~0.35 |
| s05 over shoulder, lady stands | [0.75,2.6,0.7], look ladyStand+[0,1.15,0], fov 32 | spot on ladyStand |
| s06 strut | [-3,2,7.4]→[-2,2,6.8], look [0,2.3,-2], fov 42 | Popoff x -3→3 at z -1.6 |
| s07 low angle god-ray | [0.7,1.3,1.7], look [0,4.6,-2.5], fov 50 | godRay = smooth((f-280)/8) |
| s08 super wide | [2.5,12.2,33.6]→[2.2,11.8,32.6], look [0,1.6,0], fov 50 | crowdCheer .45 |
| s09 behind Popoff | [-1.3,2.9,0.1], look grandpaStand+[0.6,1,0], fov 44 | spot target sweeps [7,0,16] → near grandpa |
| s10 grandpa in spot | [-0.7,2.55,2.4], look grandpaStand+[0,1.1,0], fov 30 | spot on grandpaStand |
| s11 crowd wild | [0.3,2.1,3.3], look [0,2.6,14], fov 56 | crowdCheer 1 (+ spot) |
| s12 Randi, stage behind | [1.75,4.75,34.4]→[1.6,4.65,33.6], look [0.6,3.9,18], fov 40 | crowdCheer .8; Randi facing -1 |
| s13 / s17 Randi CU | [1.55,4.35,33.4] (s17 [1.6,4.45,33.3]), look randiSeat+[0,1,0], fov 30 (s17 34→27) | |
| s14 binocular POV | [1.25,4.3,31], look center+[0,1.62,0], fov 4.6→2.0 | Popoff facing ±1 |
| s15 briefcase | [1.15,4.85,33.8], look randiSeat+[-0.1,0.5,-2.6], fov 40 | |
| s21 CU ear (3/4) | [-0.55,2.75,-0.85], look center+[0,1.6,0], fov 26 | |
| s24 podium | [0.7,2.15,2.7], look podiumStand+[0,1.35,0], fov 38 | `<Podium p={STAGE.podium} flashes={1}/>` |
| s25 podium closer | [0.25,2.5,0.75], look podiumStand+[0,1.48,0], fov 30 | flashes .6 |
| s26 empty hall | [-0.7,1.55,14.5]→[-0.6,1.5,13.5], look [0,2.3,-2.5], fov 40 | empty, lightsOff = clunks passed (1433/41/49/57) |
| s27 dark + spot | [0,2.3,13], look [0,2.6,-2.5], fov 40 | dark, spot on center from f1476 |

Use `res={3}` for character CUs. Tints: Popoff on stage `stage:show`, in god-ray `stage:god`; lady/grandpa `stage:crowd` → `mixTint(…, stage:spot, on)`; Randi `stage:back`; s26 `stage:empty`; s27 `stage:spot`.

## Caveats
- Cameras inside the seating block see huge crowd cards: pass `hide={crowdIdsNear(camPos, 1.2)}`.
- Character cards are billboards: behind-Randi cameras (s12-s17) show him from the front; use facing -1/±1.
- Fonts (Caveat, Nunito) load with delayRender; the banner draws after they load.
- No shadow maps in the hall (performance); toon lights + pools only. Far plane ≥ 60 m.
- Additive beams fade within 3 m of the camera; do not park a camera inside the god-ray.

## Summary
World A: `Stage` (show/empty/dark; godRay, spot, crowdCheer, lightsOff, hide) — 80s crusade arena with HDR PAR beams, haze, tinsel/sunburst backdrop, "Miracle Crusade" marquee banner, ~1,600 painted crowd cards (fronts lit, rim-lit backs, deterministic sway/cheer/jump; hero seats empty), runway, palms, urns, choir, organ, PA, risers + balcony. `Podium` (7 flagged press mics: KTV, WNEWS, CH 7…, optional flashes). Anchors `STAGE` (center, stageFront, apron, podium, podiumStand, ladySeat, ladyStand, grandpaStand/Seat, randiSeat, randiNeighbor, randiFront, spotOrigin, rig, aisle), `HALL`, seat height 0.45. Tints `stage:show|crowd|back|spot|god|empty|dark` plus World B's `backstage:*`/`studio:*`; World B's `Backstage`, `Studio`, props, `BACK`, `STUDIO` wired into `index.ts`. Cameras for every stage shot are above; `WorldPreview` via `_entryA.tsx`. Caveats: hide crowd near in-seat cameras with `crowdIdsNear`; billboard cheat for behind-Randi shots; no shadow maps in the hall. Old robber sets deleted.
