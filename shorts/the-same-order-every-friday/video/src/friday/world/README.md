# World sets (`src/friday/world/`)

Files: `index.ts` (exports), `Street.tsx`, `LivingRoom.tsx`, `PizzaShop.tsx`, `props.tsx` (shared props, Rain/Snow/Splashes, sky),
`toon.tsx` (toon ramp, constant-px ink hull, cached geometry, `M`/`Inst` helpers, `EnableShadows`, `NoCast`), `paint.ts`
(Canvas2D textures), `anchors.ts`, `tint.ts`, `Preview.tsx` (comp `WorldPreview`).

API (BRIEF contract): `Street{variant,frame,doorOpen,greenDoorOpen,porchLight,forSale,scooter}`,
`LivingRoom{variant,season,frame,slicesLeft,phoneOffHook}`, `PizzaShop{frame,clockMinutes}`, `STREET/LIVING/SHOP`,
`setTint(set,variant)`. Extras: `Rain`, `Snow`, `GlowSprite`.

Anchors [x,y,z] (ground points unless noted; meanings in `anchors.ts`):

- STREET: haroldDoor [0,.6,-.3], porchTop [0,.6,1.05] (deck y .6), stepSit [0,-.02,2.36] (seat = y+.47 on .45 tread),
  yardPath [0,0,4.4], sidewalk [0,.03,6.7], scooterStop [1.9,-.14,8.6] (road y -.14), greenDoor [14,.45,-.3],
  greenPorchTop [14,.45,1], neighborStand [-1.15,0,4.25], forSaleSign [-2.5,0,4.4], interiorTable [.3,1.35,-3.3].
- LIVING: table [0,.77,0] (top), jakeSeat [.85,0,0], haroldSeat [-.85,0,0], window [0,1.6,-2.95],
  windowStand [.55,0,-2.35], phone [-2.75,.68,-1.75], phoneStand [-2.2,0,-1.25], frontDoor [-3.6,0,1.6].
- SHOP: counter [0,1.05,-1], jakeStand [2.05,0,.3], clock [.2,2.55,-3.12], screen [1.3,1.44,-.98], neon [.2,3.38,-3.14].

Cameras (pos -> look, fov 50): street wide [2.6,2.4,17.5]->[.6,2.6,2]; steps low side [4.6,1,4.6]->[0,1.4,1.4];
door OTS [.55,2.25,2.6]->[0,1.7,-1] pushing to [.2,1.9,.4]->[.3,1.3,-3.3]; FOR SALE [-3.5,1.8,13]->[0,1.8,2.5];
steps sit [1.2,1,5.6]->[0,1,2.2]; green house [15.5,2.2,16]->[14,2.6,1] (close [16,2,7.5]->[14,1.8,.5]);
living two-shot [0,1.45,4.6]->[0,1.15,-1]; window/empty chair [1.6,1.45,3.4]->[.3,1.3,-2.4];
phone [-.6,1.5,1.6]->[-2.6,1.05,-1.6]; shop [1.9,1.65,4.4]->[.7,1.75,-2]; clock CU [1.5,1.9,1.3]->[.6,2,-3].

setTint: street nightRain #b3bde6, dayGray #d9dbe0, nightClear #c3c6ea, porch #ffdcb4; living warm #ffe6c8,
dim #8f9cc9, golden #ffd7a6; shop default #fff0dd, gray #dcdcdc.

Caveats: sets switch the renderer shadow map on themselves (or add `shadows` to ThreeCanvas); one shadow light per set.
Tuned under R3F default ACES tone mapping; windows/neon/screen/lamps are HDR (x1.2-2.4) for bloom. Rain fades within
1.6-4.5 m of the lens. All animation is a pure function of `frame`. Street frame ~1.5 s, interiors <0.5 s (SwiftShader).
