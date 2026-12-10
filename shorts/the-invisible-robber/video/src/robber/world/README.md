# World sets (`src/robber/world/`): "The Invisible Robber"

## Files
- **World A:**
  - Sets: `Apartment.tsx`, `Bank.tsx`, `BankStreet.tsx`.
  - Helpers: `BridgeA.tsx` (the yellow arch bridge, river and hills), `propsA.tsx` (SecurityCamera, CRT, VCR, LavaLamp, PoliceCar, Sedan90, stanchions, plants, kitchen lemons), `paintA.ts` (textures).
- **World B:** `PoliceRoom.tsx`, `Office.tsx`, `lemonProps.tsx`, `paintB.ts`, `PreviewB.tsx`. See `B_EXPORTS.md`.
- **Shared toolkit:** `toon.tsx`, `paint.ts`, `props.tsx` (plus `paintHome.ts` for `plaidTex`; `homeProps.tsx` is a leftover and unused).
- **Wiring:** `index.ts` (all exports), `anchors.ts`, `tint.ts`.
- **Preview:** `Preview.tsx` is comp `WorldPreview`.
  - It shows every set at its shot-list frames from `timing.ts`, with the cameras below, stand-ins and BloomPass 0.55.
  - Insert frames show spare angles.

## API
```ts
Apartment{ variant: "day"|"night", frame, policeLights?, mirrorCam?, doorOpen?: 0..1 /* default policeLights?1:0 */ }
Bank{ variant: "bank1"|"bank2", frame }
BankStreet{ variant: "bank1"|"bank2", frame }
PoliceRoom{ frame, tvOn?, spotlight? }   Office{ frame }   Lemon{ p, rotY?, scale?, leaf?, glint?, glintSpin? }
APT, BANK, BANKST, POLICE, OFFICE anchors; setTint(set, variant?); aptPoliceTint(frame); policeFlash(frame) -> {red, blue}
```

**Apartment**
- Layout:
  - Kitchen on the left: an L counter with a range, a red kettle, yellow-green 70s tiles, and an almond fridge with a "BE INVISIBLE" note.
  - The island holds the lemon station: cutting board, lemon halves, juicer, bowl of lemons and a glass of juice.
  - The sink and a mirror cabinet with three Hollywood globe bulbs are on the left wall.
  - Living area on the right: wood panelling, a saggy plaid couch, a coffee table with pizza, a CRT with rabbit ears on a stand with a VCR blinking 12:00, a lava lamp, and posters (lemon "BE COOL", SLAM!, BELIEVE, THE SQUEEZE).
- The ceiling lamp is the hero prop: a frosted HDR glass bowl with a brass finial and a couple of dead bugs inside.
- The back wall has the front door and a blinds window. Outside are a walkway, an upper walkway, the parking lot and a far apartment block.
- `day`: sun stripes through the blinds; the TV shows a game show.
- `night`: warm lamp, TV static, a lit porch light and a street lamp in the lot.
- `policeLights`: deterministic red/blue strobes (16-frame double flash).
  - The lights wash the facade and spill inside.
  - Two cruisers with HDR lightbars park in the lot. One is framed by the open door.
- `mirrorCam` hides the mirror cabinet, so a camera can sit on the wall and look out at him.

**Bank**
- A marble checker floor, a teller line with glass windows and brass, TELLER 1/2 and CLOSED placards with NEXT lamps, and beige terminals.
- A round vault door stands ajar behind the tellers. The big Roman-numeral clock is on the back wall, with the name plaque above it.
- The lobby has stanchions with velvet ropes, deposit-slip stands, fluted columns, globe pendants, plants, a bench, a NEW ACCOUNTS desk, and posters (FREE CHECKING, rates board, HOME LOANS).
- The front glass doors show a painted sunny street outside.
- HERO: a boxy beige CCTV camera on a wall bracket.
  - It sits high on the left wall near the teller line. It has a sun hood, a blue stripe and a blinking HDR REC LED.
  - A yellow "SMILE! YOU'RE ON CAMERA" sign hangs below it, and the "THREE RIVERS SAVINGS" plaque is right beside it.
- `bank2` is ALLEGHENY TRUST: blush/navy, light oak, chrome, blue rope. The vault, columns, plants, desk and posters are moved.

**BankStreet**
- A limestone bank with fluted columns, a pediment, steps, brass globe lamps, a flag and the name carved in the frieze.
- West of the bank: brick shops (VIDEO RENTAL, DINER, HARDWARE). The street has 90s sedans, a newspaper box, a payphone, a mailbox, a hydrant and street lamps.
- East of the bank: a riverfront plaza with a railing.
- In the background, a yellow steel through-arch bridge spans a river, with green hills and little houses behind it. Look east (+X).
- `bank2` is ALLEGHENY TRUST: rosy granite with pilasters, a flat attic with a clock and a navy awning. The shops become PHARMACY and BAKERY.

## Anchors [x, y, z] (details in `anchors.ts`)

**APT** (floor 0, ceiling 2.6, back wall z=-2.6)

| Anchor | Value | Note |
|---|---|---|
| counter | [-1.65,.92,-.45] | island top |
| cookStand | [-1.65,0,-1.3] | behind the island, faces +Z |
| mirrorStand | [-2.6,0,-1.15] | faces -X |
| mirror | [-3.5,1.6,-1.15] | |
| couchSit | [2.95,0,-1.0] | faces -X; seat 0.44 |
| tv | [1.82,.85,-1.86] | |
| door | [.35,0,-2.2] | |
| doorOutside | [.35,0,-3.7] | |
| ceilingLamp | [.9,2.25,-.4] | |
| selfieStand | [.35,0,-.4] | face +1; the lamp is ahead and above |
| policeCar | [.6,-.15,-7.6] | |

**BANK**

| Anchor | Value | Note |
|---|---|---|
| entrance | [0,0,3.9] | |
| lobbyStand | [-3.33,0,-.51] | |
| cctv | [-4.529,3.23,-2.338] | lens |
| cctvMount | [-5.2,3.6,-2.6] | |
| teller | [-.4,0,-4.25] | |
| tellerFront | [-.4,0,-2.7] | |
| counterTop | [-.4,1.12,-3.55] | |
| clock | [-.4,3.75,-5.35] | |

**BANKST**

| Anchor | Value | Note |
|---|---|---|
| door | [0,.45,.45] | landing |
| walkFrom | [8.5,0,3.4] | east; walk toward -X |
| walkTo | [.6,0,2.6] | foot of the steps |
| steps | [0,0,2.15] | |
| stepTop | [0,.45,.95] | |
| bridge | [128,33,-25] | arch apex |

**POLICE / OFFICE**: World B's values, re-exported. See `B_EXPORTS.md`.

## Recommended cameras (pos → look, fov; `a→b` = move over the shot)

| Shot | Camera |
|---|---|
| s01 bank enter | [-1.7,1.45,-.9]→[-1.5,1.42,-.5], look [-.2,1.3,4.6], fov 45 (walk entrance → [-.9,0,1.6] → lobbyStand) |
| s02/s16 CCTV POV | pos BANK.cctv, look lobbyStand+[0,1.2,0], fov 58-60 (pitch ~38°) |
| s03/s04 face CU, bank | [-3.05,1.52,1.25]→[-3.12,1.52,1.0], look lobbyStand+[0,1.45,0], fov 34 |
| s15 low angle (CCTV upper-left, him right) | [-3.4,.32,2.05]→[-3.38,.34,1.9], look [-3.8,1.55,-1.05], fov 52 |
| s05 kitchen (lemons in the foreground) | [-1.5,1.62,2.1]→[-1.55,1.6,1.85], look [-1.65,1.3,-1.1], fov 40 |
| s06 genius push | [-1.55,1.6,1.8]→[-1.6,1.55,1.2], look [-1.65,1.42,-1.3], fov 40 |
| s08 mirror POV (`mirrorCam`) | [-3.45,1.58,-1.15], look [-2.6,1.48,-1.15], fov 50 (couch and posters behind) |
| s08 mirror 3/4 | [-1.15,1.55,.95], look [-3.0,1.42,-1.3], fov 42 (facing -1) |
| s09 Polaroid pickup | [.25,1.45,2.3], look [.4,1.3,-.4], fov 42 |
| s10 selfie front | [.45,1.25,1.75], look [.55,1.6,-.4], fov 50 (lamp at top) |
| s11 lamp from below (Polaroid reference) | [.55,1.45,-.25], look APT.ceilingLamp, fov 40 |
| s12 side angle, aim at the lamp | [.75,1.3,2.7] → (f746) [.7,1.45,1.7], look [.7,1.62,-.4]→[.62,1.75,-.4], fov 48→42 (facing +1) |
| s13 shrug | [.45,1.42,1.95], look [.35,1.22,-.4], fov 40 |
| s14 street, bridge behind | [-4.6,1.35,6.6]→[-4.3,1.35,6.4], look [9,3.4,-.5], fov 46 |
| s17 bank2 skip out | [-3.2,1.3,5.6], look [4,2.6,.6], fov 46 (door → [-1.6,0,3.4]) |
| bridge establishing | [24,2.2,4], look [128,16,-25], fov 40 |
| s19 arrest, inside | [1.9,1.4,2.8], look [.3,1.1,-3.0], fov 45 (`night`, `policeLights`) |
| s19 arrest, from the lot | [-2.4,1.75,-11.6], look [.35,1.25,-3.3], fov 40 |
| s20-s26 | World B cameras (`B_EXPORTS.md`), also in WorldPreview f1163-1785 |

## setTint

| Set | Variant | Colour |
|---|---|---|
| apartment | day (default) | #fff0dc |
| apartment | kitchen | #fff3e0 |
| apartment | mirror | #fff6e6 |
| apartment | night | #ffd6a6 |
| apartment | police | #c9bde6 (or `aptPoliceTint(frame)` to strobe in sync) |
| apartment | outside | #b9b4e0 |
| bank | bank1 (default) | #fff5e6 |
| bank | bank2 | #f5f6ff |
| bank | cctv | #f2f2ea |
| bankStreet | bank1 / bank2 | #fff3dc |
| police | normal (default) | #f0e2c6 |
| police | spotlight | #ffe2b0 |
| police | tv | #d3def5 |
| office | default | #ffe3c0 |

## Caveats

**Shadows and lighting**
- One shadow light per set:
  - Apartment `day`: sun through the blinds.
  - Apartment `night`: the lamp (point light).
  - Bank: sun through the front glass.
  - Street: the sun, ±22 m around the bank.
- The vista (bridge, river, hills) never casts shadows.

**Character cards**
- Cards are Y-axis billboards. The CCTV POV pitches down about 38°, so the card looks slightly foreshortened.
- The low-angle shot uses an off-axis camera. With an on-axis camera, his head hides the CCTV.

**Framing**
- In the s19 inside shot the lamp bowl crowds the top of the frame. Lower the look point, or raise the camera above the lamp, if needed.
- The bank's left plant sits in the s15 foreground. It is intentional depth.

**Street**
- The bridge sits about 130 m away, and the hills up to about 370 m. Keep the camera far plane at 400 m or more.
- `walkFrom` is EAST of the bank. He struts toward a camera that looks east, with the bridge behind him.

**Naming**
- `propsA` has its own kitchen `LemonHalf`. `index.ts` exports World B's `Lemon` and `LemonHalf` as the hero lemons.
