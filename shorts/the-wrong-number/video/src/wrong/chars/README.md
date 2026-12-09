# chars: 2D toon characters as 3D billboards ("The Wrong Number")

Files: `types.ts`, `pen.ts` (Canvas2D Pen: plum ink, flat fill + one soft shade, glow recording), `toon.ts` (specs, faces, hair, body rig renderer, blinks), `poses.ts` (all poses, pure functions of `frame`), `props.ts` (phone, bouquet, fork, old props), `inserts.ts` (`drawPhotoDanny` + old letter/photos), `Character.tsx`, `index.ts`, `Preview.tsx` (`CharsPreview`).

## API
`<Character char pose expr position frame facing talking tint carry seatHeight mirror frontOffset shadow shadowOpacity tableHeight res phoneGlow />`
- `frame` = frames since the pose started. `facing`: 0 front (default), 1 screen-right, -1 screen-left (3/4 view).
- `seatHeight` (m, default 0.47): pass the world's seat height (`marthaSeat`, `guestSeat`, `bedSit`, `kidSeat`).
- `tableHeight` (m): table top for table poses. Default 0.76 (leokid 0.6). Pass the foster table height for `sitAloneTable`.
- `res`: texture px per design px. Default 2. **Use `res={3}` for face close-ups** (sharper).
- `phoneGlow`: multiplier of the HDR glow quad over a lit phone screen (default 1, 0 = off). The quad is additive, unfogged and `toneMapped:false`, so the bloom pass catches it.
- `frontOffset`: seated + facing 0 pushes the card 0.26 m toward the camera (knees clear the seat). For `sitAloneTable` set it so the card sits at the table's near edge.
- Exports: `SHAKE_RAISE` [37, 47], `BLOW_FRAMES` [8, 22], `POSE_CYCLES`, `drawPhotoDanny(ctx, w, h)`, `headsOf`, `SPECS`.

## Characters (height, ground anchor between the feet / under the seat)
- `martha` 1.55 m: silver bun with a tortoiseshell pin, round glasses, rosy cheeks, dusty-rose cardigan (tissue in the pocket), cream blouse, teal long skirt, pink slippers, coral phone case with a heart.
- `leo` 1.80 m: warm brown skin, dark curls, olive hoodie, jeans, worn sneakers. Gentle, shining eyes.
- `leokid` 1.25 m (bigger head, `headScale` 1.25): faded oversized tee with a star, khaki shorts.
- Old: jake 1.78, harold 1.65, neighbor 1.66, oldwoman 1.55.
- Every card is 1.277 x 2.128 m.

## New poses (cycle in frames, or one-shot keys)
| Pose | Who | Timing |
|---|---|---|
| sitPhone | martha | 56 cycle: thumbs tap for 42 f, read for 14 f. Lit screen, face lit from below. |
| sitPhoneShake | martha | one-shot. 0-37: phone held up in both hands, fast tremble, lit. **37 starts the raise, 47 at the ear** (screen swaps to the case at 42). Holds after 47 with a slight tremble; the free hand clutches her chest. |
| sitPhoneEar | martha / leo | 60. Free hand on the table (martha) or on the knee (leo/leokid). |
| sitHandMouth | martha | 30 sob. Phone at the ear, hand over the mouth, falling tears (22-frame drop cycle). Use expr `teary`. |
| standPhoneChest | martha | 100 breath. Back view (facing 0) or 3/4 back (±1), elbows out, head bowed. |
| doorway | martha | 44. Welcoming hand plus the other hand to her heart (from f4 to f16). |
| standFlowers | leo | 60 sway. Use `hopeful` (shy closed smile + blush) or `smile`. |
| sitBedPhone | leo | 40 neck rub, elbows on knees. Use `nervous` + `talking`. |
| sitBedPhoneCry | leo | 26 sob. Eyes are forced shut, tears fall, the hand is on his forehead. |
| sitAloneTable | leokid | 90 breath + blinks. Chin on folded arms. Use expr `sad`. The front view is best. |
| blowCandles | leo | one-shot. 0-8: wind-up (leans back, inhales, cheeks start to fill). **8-22: blow** (lunges forward, puffed cheeks; side view also shows the air stream). 22-32: sits back, then a laughing 10-frame bounce. The face is forced. |
| sitTender | martha | 100. Hand on her heart. |
| sitEat / sitTalk / sitLaugh / sitListen | both | 48 / 64 / 10 / 50. Martha and Leo eat with a fork. |

## Expressions
New: `nervous` (wavy mouth, worried brows, sweat drop), `teary` (wet shining eyes, quivering lips, no falling tears), `shock` (white eyes, gasp), `hopeful` (big sparkly eyes, shy smile, blush). All old ones are kept.

## Carries
`"phone"`: lit screen toward the character; adds the glow quad. `"flowers"`: a bouquet. Both work for stand and walk.

## Caveats
- The phone is drawn bigger than life (0.1 x 0.2 m) so it reads next to the big heads.
- At the ear you see the case side, which has no glow.
- Side views are 3/4 (turn 0.72).
- Leo's bed poses and the kid's side view were tuned for facing 0.
- Cards use `toneMapped:false` and fog, and carry `userData.isCharacter`.
