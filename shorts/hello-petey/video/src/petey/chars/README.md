# chars: 2D toon characters as 3D billboards ("Hello, Petey" + earlier casts)

Files: `types.ts`, `pen.ts` (Canvas2D Pen, plum ink, `text`, `drawTwinkle`), `toon.ts` (specs, faces, hair, body renderer), `poses.ts` (pure functions of `frame`), `props.ts` (hand props, `drawPolaroidImage`), `inserts.ts` (old inserts, `drawPhotoDanny` kept for world), `Character.tsx`, `index.ts`, `Preview.tsx` (`CharsPreview`), `_entry.tsx` (standalone entry so stills render even when other folders are mid-edit: `npx remotion bundle src/petey/chars/_entry.tsx --out-dir <dir>` then `npx remotion still <dir> CharsPreview out.png --frame=N --gl=angle ...`).

## Summary ("Hello, Petey" pass)
Added `popoff elizabeth randi host lady grandpa fan1 fan2`, 24 poses, 7 expressions, 9 carries, and the `earpiece` (0..1, HDR glint > 0.5) and `headphones` props on `<Character>`. Timings are listed below and exported from `index.ts`. Mic poses draw their own mic. `accuse` and `sitDesk` use `tableHeight` for the podium/desk. `listenHeadphones` forces headphones. The pointing hand is an ink fist with a finger, and `toward` aims it at the lens. Old casts are unchanged.

## API
`<Character char pose expr position frame facing talking tint scale carry photo seatHeight mirror frontOffset shadow shadowOpacity tableHeight res phoneGlow opacity sheen drip earpiece headphones />`
- `earpiece` (0..1 | null, default null): tiny flesh earpiece in the near ear (front: screen-left ear; side: visible ear just behind the cheek). > 0.5 = twinkle + HDR glint quad (grows to 1). Reads in a side CU at `res={3}`.
- `headphones` (boolean): big padded 80s headphones + curly cord (forced on by `listenHeadphones`).
- `tableHeight`: also the podium top for `accuse` (default 1.08 m) and the desk for `sitDesk` (default 0.76).
- `frame` = frames since the pose started (one-shots start at 0). `facing`: 0 front, 1 screen-right, -1 screen-left (3/4 view).
- `opacity` 0..1 (default 1): whole card, shadow and glows fade; for the "invisible" fantasy use 0.25. Below 1 the card stops writing depth.
- `sheen` 0..1 (default 0): lemon-juice glisten: yellow wash, glossy cheek/forehead/chin highlights, nose shine, twinkling glints and a juice drop on the near cheek.
- `drip` 0..1 or null: the drop runs temple → jaw over 0..0.85, then falls off the chin (fades by 1). null = resting drop on the cheek. Only drawn when `sheen > 0`.
- `res`: texture px per design px. Default 2; **use `res={3}` for face close-ups**.
- `seatHeight` (m): seated poses; for `outraged` and `jawDrop` giving it makes them seated, omitting it makes them standing.
- `mirror`: flips a facing-0 pose (e.g. `escort` grip to screen-left, `pointBoard` to the left).
- Card is now 760x1000 design px = **1.617 x 2.128 m** (was 1.277 wide), ground at the soles.
- Exports ("Hello, Petey"): `PREACH_CYCLE` 40, `PREACH_WALK_CYCLE` 24, `PREACH_WALK_SPEED` 1.1 m/s, `ARMS_UP_CYCLE` 30, `POINT_RAISE` 6, `POINT_JAB_CYCLE` 24, `POINT_UP_RAISE` 8, `RECEIVE_CYCLE` 60, `TOUCH_EAR_NOD` [40,52], `ACCUSE_JAB` 10, `SHOW_EARPIECE_UP` 8, `POCKETS_PULL` 8, `POCKET_MOTH` 10, `SELL_CYCLE` 30, `OPERA_UP` 8, `BRIEFCASE_OPEN` [2,10], `TAPE_UP` 8, `CHEER_CYCLE` 16, `CLAP_CYCLE` 10.
- Exports (older): `STRUT_CYCLE/SPEED`, `SKIP_CYCLE/SPEED`, `SQUEEZE_CYCLE`, `RUB_CYCLE`, `SELFIE_FLASH`, `SELFIE_EJECT`, `JAW_DROP_END`, `REMOTE_CLICK`, `POSE_CYCLES`, `isSeatedPose`, `drawPolaroidImage(ctx,x,y,w,develop)`, `drawPhotoDanny`.

## "Hello, Petey" characters (height)
- `popoff` 1.80 (head 1.07): glossy blow-dried dark-brown coif, showman grin; pale blue-grey three-piece suit, wide lapels, wide burgundy tie + gold bar, pocket square, glossy shoes.
- `elizabeth` 1.68: big feathered blonde hair, pearl earrings + necklace, pastel teal blazer with shoulder pads, pink bow blouse, cream skirt.
- `randi` 1.68 (head 1.09): bald crown, white side tufts, full white beard, round wire glasses, navy blazer (gold buttons) over a charcoal turtleneck.
- `host` 1.82: generic, sandy side part, grey suit, red tie, pocket square (no real-person likeness).
- `lady` 1.60: blue church hat with a pink rose, grey curls, glasses on a gold chain, blue floral dress, lace collar, brooch.
- `grandpa` 1.72: bald with white tufts, camel cardigan over a light-blue shirt, cane (spec), slight hunch.
- `fan1` 1.64: curly side ponytail (teal scrunchie), neon pink sweater with teal band + yellow zigzag, purple leggings. `fan2` 1.78: mullet, moustache, denim jacket over a white tee.

## "Hello, Petey" poses (frames since pose start; all pure functions of frame)
| Pose | Timing / notes |
|---|---|
| preach | 40 cycle: mic at the chin (intrinsic), free arm sweeps up and back, bounce every 20 |
| preachWalk | 24 cycle, 1.1 m/s (move the anchor at `PREACH_WALK_SPEED`), mic intrinsic |
| armsUp | 30 pump; carry `mic` keeps the mic |
| pointLens | facing 0: raise 0-6, then a tiny jab 6 f of every 24 from f10 (finger aimed at the lens + pop ticks) |
| pointCrowd | side: raise 0-6, then 40 f searching sway (front: points screen-right) |
| pointUp | raise 0-8 (overshoot), face lifted, vibrato |
| receive | 60 sway, fingertips at temple, eyes forced shut (serene) |
| touchEar | raise 0-6, nod 40-52, smirk from 46. Pass `earpiece` yourself |
| accuse | podium = `tableHeight` (1.08): snap 0-5, jabs every 10 |
| showEarpiece | raise 0-8 (overshoot), glint 10-24 (peak 17), sweat drop, other hand on the neck |
| pocketsOut | pockets out 0-8, slump 8-20, moth 10 → gone by 80 |
| sellWater | 30 bounce, bottle up by the grin, thumb up |
| sitMic / whisperMic | seated, black mic at the mouth, prayer card (60 read bob) / leaning in, cupped hand (48 pulse) |
| sitArmsCrossed | seated, 96 breath (carry `briefcaseScanner` = closed case on lap) |
| operaGlasses | raise 0-8, then holds with a focus twiddle |
| openBriefcase | latches 0-3, lid 2-10 (overshoot), antenna 8-14; scanner LCD in the lid |
| listenHeadphones | headphones forced, hand on the ear cup, scanner open on the lap, 40 lean |
| holdTape | raise 0-8 (overshoot), wag decays, sparkle |
| sitDesk | desk = `tableHeight` (0.76), leaning in; 80 breath |
| handsCheeks | hands fly up 0-5 then tremble; seated if `seatHeight` given |
| frozenAmazed | jolt 0-4 then frozen, mouth O, "pop" ticks 0-14; cane if spec/carry |
| cheer | 16 jump cycle; a cane (grandpa) is waved overhead |
| sitClap | 10 cycle (hands meet at 0) |

New expressions: `knowing`, `mystic`, `sheepish`, `skeptical`, `listening`, `gasp`, `whisper` (all characters).
New carries: `mic` (chrome, cord to the floor), `handMic` (black), `operaGlasses`, `briefcaseScanner` (closed case by the handle), `vhsTape` ("PETEY" label), `waterBottle` ("MIRACLE SPRING WATER", twinkles), `earpieceHeld` (glinting), `cane`, `prayerCard`.

## Older characters (height)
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
- Preview: `CharsPreview` (1905 f): frames 0-1581 are 34 cards (label shows "index: label (f)"), then 10 expression sheets of 20 f (popoff front/side, elizabeth, randi front/side, host, lady, grandpa, fan1, fan2; the last holds to 1905). Earpiece CUs (res 3, side + front) at 1184-1351.
- Hands of the robber/Petey casts are ink "dot" fists; the pointing fist is ink too.
- Mic cords are drawn to the floor at the character's soles (stage) / 0.7 HH below the hand (desk); they don't know about scenery.
- Blinks are deterministic per character (`isBlinking`): Randi blinks at 16-19 and 36-39 of a pose, so avoid holding a CU there.
