# chars: 2D toon characters as 3D billboards ("The Invisible Robber")

Files: `types.ts`, `pen.ts` (Canvas2D Pen, plum ink, `text`, `drawTwinkle`), `toon.ts` (specs, faces, hair, body renderer), `poses.ts` (pure functions of `frame`), `props.ts` (hand props, `drawPolaroidImage`), `inserts.ts` (old inserts, `drawPhotoDanny` kept for world), `Character.tsx`, `index.ts`, `Preview.tsx` (`CharsPreview`), `_entry.tsx` (standalone entry so stills render even when other folders are mid-edit: `npx remotion still src/robber/chars/_entry.tsx CharsPreview out.png ...`).

## API
`<Character char pose expr position frame facing talking tint carry seatHeight mirror frontOffset shadow shadowOpacity tableHeight res phoneGlow opacity sheen drip />`
- `frame` = frames since the pose started (one-shots start at 0). `facing`: 0 front, 1 screen-right, -1 screen-left (3/4 view).
- `opacity` 0..1 (default 1): whole card, shadow and glows fade; for the "invisible" fantasy use 0.25. Below 1 the card stops writing depth.
- `sheen` 0..1 (default 0): lemon-juice glisten: yellow wash, glossy cheek/forehead/chin highlights, nose shine, twinkling glints and a juice drop on the near cheek.
- `drip` 0..1 or null: the drop runs temple → jaw over 0..0.85, then falls off the chin (fades by 1). null = resting drop on the cheek. Only drawn when `sheen > 0`.
- `res`: texture px per design px. Default 2; **use `res={3}` for face close-ups**.
- `seatHeight` (m): seated poses; for `outraged` and `jawDrop` giving it makes them seated, omitting it makes them standing.
- `mirror`: flips a facing-0 pose (e.g. `escort` grip to screen-left, `pointBoard` to the left).
- Card is now 760x1000 design px = **1.617 x 2.128 m** (was 1.277 wide), ground at the soles.
- Exports: `STRUT_CYCLE/SPEED`, `SKIP_CYCLE/SPEED`, `SQUEEZE_CYCLE`, `RUB_CYCLE`, `SELFIE_FLASH`, `SELFIE_EJECT`, `JAW_DROP_END`, `REMOTE_CLICK`, `POSE_CYCLES`, `isSeatedPose`, `drawPolaroidImage(ctx,x,y,w,develop)`, `drawPhotoDanny`.

## Characters (height)
- `wheeler` 1.78 m (head scale 1.08): warm brown skin, short crop, thin moustache, teal windbreaker with purple yoke/sleeves and a pink zigzag, light-wash jeans, white sneakers.
- `teller` 1.65: auburn perm, gold hoops, fuchsia blazer with shoulder pads, bow blouse, "PAM" name tag, navy skirt.
- `cop` 1.86: navy uniform, peaked cap with badge, chest badge, tie, belt radio (no gun). `cop2` 1.74: stocky, brown skin, bushy moustache.
- `detective` 1.77: balding, stubble, pale-blue shirt with rolled sleeves, loosened maroon tie, pens, belt badge.
- `dunning` 1.75: glasses, side part with grey temples, argyle sweater vest, knit tie. `kruger` 1.83: thin, round glasses, 90s curtains, red flannel over a grey tee.
- Old characters (martha, leo, jake...) still work.

## Poses (cycle in frames, or one-shot keys)
| Pose | Timing |
|---|---|
| strut | 20 cycle, 1.44 m/s (move the anchor at `STRUT_SPEED`) |
| squeezeLemon | 24: squeeze 0-6, drops 3-16, wince (eyes `sting`) 8-19, release 12-22 |
| rubFace | 20 circles; eyes shut + smug grin forced |
| holdUpLemon | one-shot: raise 0-8 (overshoot), sparkles from 6, brow waggle 10-28, hold |
| selfie | one-shot: arm up 0-10; **lens points up**; flash 50-54 (light cone along the lens axis + HDR glow, eyes wince); photo ejects 56-66 |
| admirePhoto | 24 giddy bounce |
| shrug | one-shot 0-6, then holds with a bob |
| lookUpCam | 60 sway (side: head tilted back; front: features lifted, eyes up) |
| thumbsUp | one-shot 0-6, pump 6-14, hold |
| skipBag | 18 (hop every 9), 2.0 m/s, money bag over the shoulder |
| escorted | walk cycle 24 / 1.05 m/s, hands behind back, looking around (use `confused`) |
| sitWatch | 90 breath, leaning on the knees |
| outraged | one-shot 0-5 arms out palms up, then 8 f indignant pumps |
| jawDrop | one-shot 0-8 (overshoot), eyes huge, then holds |
| handsUpScared | continuous tremble, cash stack forward, one hand up |
| escort | walk cycle 24; side: grips forward (place the cop ~0.6 m behind the suspect); front: grips screen-right (`mirror` for left) |
| armsCrossed | 96 breath (anyone) |
| pointRemote | one-shot raise 0-6, click 10-14 (LED + IR arcs); coffee in the other hand |
| readPaper | 60 sway, open "LEMON JUICE BANDIT!" paper; add `talking` |
| laugh / think / pointBoard / proud | 10 / 80 (taps) / 30 (taps; raise 0-6) / 90 |

## Expressions
New: `smug` (heavy lids, one brow up, lopsided toothy grin), `genius` (star eyes, brows high, big grin), `amazed` (star eyes, open grin), `outraged` (wide eyes, mismatched brows, yelling mouth; use `talking`), `squint` (> < eyes with tears, still grinning), `confused` (crooked mouth, one brow up, floating "?"). All old ones kept, all work for every character.

## Carries (stand / walk / strut / escort)
`lemon`, `lemonHalves` (one per hand), `polaroidCam`, `polaroidPhoto` (the developed ceiling-lamp shot), `moneyBag` (over the shoulder), `newspaper` (folded), `chalk`, `coffee` (steam), `remote`.

## Caveats
- Props are bigger than life so they read next to big heads.
- Arms are short (toon). Raised hands reach about crown height; squeeze/selfie stretch the arm slightly.
- Front `lookUpCam`/`thumbsUp` fake the upward look by lifting the features; use a side view or a low camera for the strongest read.
- The flash glow quad uses the existing bluish-white glow colour; `phoneGlow` scales it (0 = off).
- Side views are 3/4 (turn 0.72). Text (name tag, paper, $, "?") is never mirrored.
- Preview: `CharsPreview` frames 0-1411 are cards, then 10 expression sheets of 20 f each.
