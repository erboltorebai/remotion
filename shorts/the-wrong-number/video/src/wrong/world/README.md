# World sets (`src/wrong/world/`)

Files:
- `index.ts`: exports.
- `MarthaHome.tsx`, `LeoRoom.tsx`, `Street.tsx`: the sets. `LivingRoom.tsx` and `PizzaShop.tsx` are left over from Friday and unused.
- `homeProps.tsx`: hero props (Flame, Candle, SmokeWisp, Cupcake, Cake, TablePhone, PhotoFrame, DinnerPlate, FlowerVase).
- `paintHome.ts`: the new Canvas2D textures.
- `props.tsx`, `toon.tsx`, `paint.ts`: shared toolkit.
- `anchors.ts`, `tint.ts`.
- `Preview.tsx`: comp `WorldPreview`. It has the recommended cameras, stand-in boxes and the same BloomPass (0.55) as the video.

## API

```ts
MarthaHome{ variant: "night"|"golden"|"warmNight", season: "rain"|"snow"|"golden"|"clear", frame,
            phone?: {lit, buzz}|null, cupcake?, cakes?, candlesLit? (default true), dannyPhoto?, dinner? }
LeoRoom{ variant: "night"|"foster", frame }
Street{ variant: "nightRain"|"dayGray"|"nightClear"|"golden", frame, greenDoorOpen?, doorOpen?, porchLight?, ... }
HOME, LEO, STREET anchors; setTint(set, variant)
```

**MarthaHome**
- The window shows night for `night`/`warmNight` and day for `golden`. The season sets the weather and the backdrop.
- `night`: cool moonlight plus a warm pendant pool on the table.
- `golden`: low sun through the window, with a sun patch, a light shaft and dust motes.
- `warmNight`: pendant, sideboard lamp, under-cabinet strip, fairy lights, tea lights on the sill and lit taper candles.
- Phone: `buzz` 0..1 jitters the phone each frame (deterministic) and draws ink vibration ticks when above 0.15. `lit` shows an HDR lock screen with a "Danny / Thank you, Mom." notification and a blue glow on the cloth.
- `candlesLit=false` shows smoke wisps.
- `dinner` together with `cakes` hides the plates (glasses and vase stay).
- Cakes: Danny's is chocolate with "Danny" piped on top; Leo's is pink with "Leo". Their candles sit on the back arc.

**Street "golden"**
- Low sun from the front-left, a peach sky and long shadows. The green house windows are lit.
- The green house now always has hanging baskets, step and door pots, a bench, a WELCOME mat and flower beds.

## Anchors [x,y,z]

**HOME** (floor y=0, back wall z=-2.4, table surface y=0.77)

| Anchor | Value | Note |
|---|---|---|
| table | [0,.77,0] | |
| marthaSeat | [-.72,0,0] | faces +X, seat 0.47 |
| guestSeat | [.72,0,0] | faces -X, seat 0.47 |
| window | [0,1.575,-2.45] | |
| windowStand | [.15,0,-1.8] | |
| phoneTable | [-.3,.77,.17] | |
| cupcake | [-.1,.77,-.15] | |
| cakeA | [-.2,.77,-.02] | |
| cakeB | [.21,.77,.03] | |
| dannyPhotoTable | [-.46,.77,-.13] | |
| shelf | [-1.95,1.64,-2.29] | |

**LEO** (back wall z=-2.2)

| Anchor | Value | Note |
|---|---|---|
| bedSit | [-.95,0,-1.42] | faces +Z with the window behind; seat 0.5 |
| window | [-.75,1.55,-2.25] | |
| desk | [1.45,.74,-1.85] | |
| kidSeat | [-.32,0,-.75] | foster; faces +X toward the table; seat 0.32 |
| fosterTable | [.12,.56,-.75] | foster |

**STREET:** greenDoor [14,.45,-.3], greenPorchTop [14,.45,1] (unchanged).

## Recommended cameras (pos → look, fov)

| Shot | Camera |
|---|---|
| s01 Martha + phone, 3/4 front | [.5,1.3,2.05]→[.4,1.25,1.65] push, look [-.68,1,-.05], fov 42 |
| s04 cupcake side wide | [.25,1.38,2.75]→[.18,1.32,2.35], look [-.35,.95,-.3], fov 45 |
| s06/s09 phone + cupcake CU | [-.2,1.2,.76]→[-.22,.79,0], fov 38 |
| s08 window from behind | [.9,1.5,1.0]→[.75,1.47,.55], look [.08,1.38,-2.4], fov 45 |
| s11/s16 Martha CU | [.38,1.22,1.05]→[-.75,1.05,-.05], fov 40 |
| s18 dinner two-shot | [0,1.45,4.1]→[0,1,-.4], fov 45 (use 48 if the cards are cropped) |
| s18 Leo 3/4 | [-.15,1.25,1.5]→[.68,1.05,-.1], fov 42 |
| s19 Danny's cake + photo | [-.22,1.1,1.08]→[-.3,.92,-.08], fov 40 |
| s19/s21 wide | [0,1.5,4.1]→[0,1.02,-.6], fov 45 |
| s20 Leo's cake | [-.12,1.15,1.3]→[.38,.97,0], fov 40 |
| s12 Leo on bed | [-.15,1.05,1.55]→[-.85,1.12,-1.6], fov 45 |
| s15 Leo CU | [-.62,1.12,.25]→[-.95,.98,-1.4], fov 40 |
| s14 foster pull-out | [.12,.95,1.3]→[.3,1.25,3.0], look [-.1,.68,-.8], fov 42 |
| s17 porch | [16,1.85,6.6]→[14,1.65,.6], fov 45 |
| street wide | [15.5,2.2,15]→[14,2.4,1], fov 48 |
| shelf | [-1.45,1.5,-.65]→[-1.95,1.55,-2.3], fov 40 |

## setTint

| Set | Variant | Colour |
|---|---|---|
| home | night | #9aa6d6 |
| home | nightLamp (default; faces in the pendant pool) | #ffd7b0 |
| home | phoneGlow | #cfd8ff |
| home | golden | #ffd3a0 |
| home | warmNight | #ffdcb8 |
| home | candle | #ffc890 |
| leo | night | #a8b4e6 |
| leo | foster | #d6d8d8 |
| street | golden | #ffd6a8 |

## Caveats

**Lighting**
- One shadow light per set: the pendant at night and warm night, the sun in golden, the window light in Leo's room.
- Sets enable shadows themselves.
- Flames, the lock screen, the laptop, city windows, fairy lights and bulbs are HDR (x1.3 to 3), so bloom catches them.
- warmNight close-ups are warm and bright by design. Grade down if needed.

**Framing**
- The pendant shade (y 1.74 to 1.95) sits in front of the window in centred wide shots.
- Seated stand-ins are close to the frame edges in the 9:16 two-shot.
- The cake CU camera is too low to read the piped names. Go higher and top-down to show them.

**Textures and other sets**
- The Danny photo uses `drawPhotoDanny` (480x600, cached on first use).
- The foster room is intentionally gray; the lead adds the grade.
- LivingRoom and PizzaShop are untouched and still exported.
