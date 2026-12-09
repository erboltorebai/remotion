# chars: 2D toon characters as 3D billboards

Files: `types.ts`, `pen.ts` (Canvas2D Pen: plum variable-width ink, flat fill + one soft shade), `toon.ts` (specs, faces, body rig renderer, blinks), `poses.ts` (all 20 poses, pure functions of the frame), `props.ts`, `inserts.ts`, `Character.tsx`, `index.ts`, `Preview.tsx` (`CharsPreview`: frames 0-679 are 17 pose cards of 40 f, 680-799 are expression sheets, 800+ shows the letter writing on and the two photos).

API: `Character` follows the contract. Optional extras:
- `carry`: "box", "twoBoxes", "envelope" or "letter"
- `photo`: "margaret" (framed, default) or "war"
- `seatHeight`: default 0.47
- `mirror`: flips a facing=0 pose
- `shadow`, `shadowOpacity`
- `frontOffset`: seated poses with facing=0 push the card 0.26 m toward the camera so the knees clear the seat

Also exported: `drawLetter`, `drawPhotoMargaret`, `drawPhotoWar`, `LETTER_PARAGRAPHS`, `WALK_SPEED` (1.05 m/s), `RUN_SPEED` (3.4 m/s), `KNOCK_HIT_FRAMES` [12, 21], `HANDOFF_FRAME` 16, `POSE_CYCLES`.

Heights in metres: jake 1.78, harold 1.65 (hunched), neighbor 1.66, oldwoman 1.55. Every card is 1.277 x 2.128 m and its anchor is the ground point.

Animation cycles, in frames:

| Pose | Cycle |
|---|---|
| walk | 24 |
| run | 16 |
| shakeHead | 16 |
| doorway | 44 |
| sitEat | 48 |
| sitTalk | 64 |
| sitLaugh | 10 |
| sitListen | 50 |
| sitPickPepperoni | 50 |
| sitStepsCry | 22 |

One-shot poses:
- knock: hits at frames 12 and 21, then the arm lowers by frame 35.
- holdEnvelope: the hand-off happens at frame 16. Place the giver and Jake about 1 m apart.

Other animation:
- Blinks are seeded per character.
- `talking` animates the mouth.
- Tears fall in a 22-frame cycle.

Caveats:
- Cards use `toneMapped: false` and fog.
- Meshes carry `userData.isCharacter`, so the ink pass can skip them.
- The phone handset is charcoal.
- The letter adds the sign-off "— Harold" after the exact script lines.
