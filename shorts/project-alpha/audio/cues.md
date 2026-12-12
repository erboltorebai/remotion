# Sound: "The Fake Psychics" (Project Alpha)

## Summary
- Output files: `video/public/audio/mix_music.wav` (voice + SFX + score) and `mix_nomusic.wav` (voice + SFX only). Both are 48 kHz stereo 24-bit, exactly 70.800 s (3,398,400 samples).
- Loudness (ffmpeg ebur128): both are -14.0 LUFS integrated with a true peak of -1.1 dBTP. Our own 8x-oversampled true peak reads -1.08 (music) and -1.09 (no music). LRA is 6.2 LU.
- Voice: `voice.mp3` starts at 0.200 s. It is only resampled, and gets one master gain: -0.78 dB (music mix) or -0.80 dB (no-music mix).
- SFX vs the voice: the median spot cue is 7 LU under the voice; all SFX together are 7.3 LU under (integrated). Everything is synthesized.
- Score: an original 1970s magic-show caper in E minor at 120 bpm swing. Instruments are pizzicato bass, brushes, vibraphone, celesta, Rhodes, a theremin lead, brass hits and a muted trombone. It stops dead on the comic beats and resolves to a warm E6/9 "ta-da" on "Banachek".
- Rebuild: `venv/bin/python -I sfx.py && venv/bin/python -I music.py && venv/bin/python -I mix.py && venv/bin/python -I check.py` (about 60 s of CPU).

### Caveats
- The voice alone peaks 12.9 dB above its loudness. To reach -14 LUFS with TP ≤ -1, the mix needs a little help from music and SFX:
  - the music sits 2.5 LU under the voice in pauses;
  - after the last word, the ta-da gets +2 dB and the applause +3 dB, so the last 3 s run hot (short-term about -11 LUFS).
- The wink ting (f880), bin plonk (f1176), flash frames and FOOLED slam (f1750) are my picks. Move them in `sfx.py` if the picture differs.

## Files
| File | Contents |
|---|---|
| `common.py` | DSP helpers. `TOTAL_S = 70.8`, `VOICE_OFFSET_S = 0.2`. |
| `gens.py` | Generic generators kept from the previous pipeline: rooms, crowds, birds, paper, sparkles, steps. |
| `sfx.py` | New generators, beds and spots. Writes `stems/sfx_beds.wav`, `sfx_spots.wav` and `sfx_cues.txt`. |
| `music.py` | The score. Writes `stems/music.wav`, one stem per instrument, and `music_events.txt` (every note plus the stop windows). |
| `mix.py` | Ducking, levels, the voice-preserving true-peak limiter and mastering. |
| `check.py` | Format and length checks, loudness and true peak, a voice null test, SFX levels, onsets for 27 transient cues, slow cues, and music silence windows. Exits non-zero on failure. |

`stems/` and `build/` are gitignored.

## Mix
- **Voice:** centred and untouched. The limiter only turns down music and SFX at the moments where voice + background would pass -1.1 dBTP.
- **Music level and ducking:**
  - level: 2.5 LU under the voice when un-ducked;
  - ducking: -12 dB under words (60 ms look-ahead, 40 ms attack, 380 ms release), plus a -5 dB carve at 2.2 kHz while words play;
  - per-phrase trims (up to -4.5 dB) keep the score's voice band about 14 dB under the words.
- **Beds:** ducked -3 dB under words.
- **SFX levels:** `mix.py` adds +2 dB on top of the `sfx.py` levels below.

## Ambience beds (levels in LU vs the voice, as written in sfx.py)
| Time (s) | Frames | Bed | Level |
|---|---|---|---|
| 0.00–3.67 | f0–110 | Campus quad: birds, breeze, dry leaves, far city | -22 |
| 1.67–3.67 | f50–110 | Small crowd chatter at the steps | -27 |
| 6.00–21.07 | f180–632 | Lab: warm room, scope/transformer hum, tape transport hiss. Drops to 25 % for the powers shot. | -24 |
| 12.00–15.00 | f360–450 | Mystic drone: low E/B with slow beating, airy shimmer | -24 |
| 21.07–23.87 | f632–716 | Ghost insert: faint spooky draught | -30 |
| 23.87–25.87 | f716–776 | Lab | -24 |
| 28.40–30.00 | f852–900 | Hallway: echoey corridor, far students | -25 |
| 30.00–37.00 | f900–1110 | Randi's study: warm den with a wall clock ticking on every second beat of the score | -25 |
| 38.73–45.00 | f1162–1350 | Lab. Fluorescent buzz added from f1206 (strict). | -24 / -27 |
| 45.00–56.33 | f1350–1690 | Press room. Reporters' murmur hushes from f1500 to f1529 and is gone by f1560. | -28 / -23 |
| 55.27–56.33 | f1658–1690 | Press uproar after "we cheat." (laughs, chatter), hard out at the cut | -13 |
| 56.33–57.83 | f1690–1735 | Empty lab at evening: room tone, clock, one cricket | -27 |
| 61.00–70.80 | f1830–2124 | Theatre: big still room, hushed audience, rustles. Fades out over the end card. | -26 |

## Spot effects (momentary max in LU vs the voice, as written in sfx.py)
| Time (s) | Frame | Cue | Level |
|---|---|---|---|
| 0.200 | f6 | Limo pulls up: V8 burble slowing to idle, tyres, soft brake squeal (pans R → C) | -11 |
| 0.467 | f14 | "1979" title: swish into a soft thump (thump on f14) | -15 |
| 1.333 | f40 | Limo door opens: latch ka-chunk, hinge, thump | -13 |
| 2.637 | f79 | Crowd "Ooooh!" at the giant check | -10 |
| 3.200 | f96 | Confetti cannon POP + confetti flutter | -8 |
| 3.233 | f97 | Small applause on the steps | -15 |
| 3.733 | f112 | Newspaper spin whoosh | -10 |
| 4.367 | f131 | Newspaper lands (paper slap) | -11 |
| 6.200 | f186 | Neon sign striking: clicks, flicker buzz, then a steady hum | -12 |
| 8.267 | f248 | Dramatic low whoosh (peaks around f262) | -12 |
| 8.467 | f254 | Lab door creaks open | -11 |
| 9.00–9.77 | f270, 278, 285, 293 | Sneaker steps (swagger) | -20 |
| 10.100 / 10.130 | f303 | Freeze-frame click + name-tag swoosh "STEVE" | -10 / -14 |
| 11.267 / 11.297 | f338 | Freeze-frame click + name-tag swoosh "MIKE" | -10 / -14 |
| 12.947 | f389 | "Powers": mystic shimmer rise (E-minor-maj7 glass tones, rising grains, low whoom) | -9 |
| 17.480 | f525 | Spoon bend: metal creak + B4 "bwoing" | -10 |
| 17.800 | f534 | Bend sparkle | -15 |
| 19.067 | f572 | Fuse box buzz building | -17 |
| 19.667 | f590 | FUSE POP + glass rattle + zap crackle + smoke hiss | -6 |
| 19.737 | f592 | Meter needle slams | -12 |
| 21.267 | f638 | Polaroid eject whirr | -12 |
| 21.737 | f653 | Spooky ghost "woooOOooo" (B4 → E5 → C5 → B4) | -9 |
| 24.903 / 24.943 | f748 | Two comic gasps (professor, scientist) | -13 / -14 |
| 26.333, 26.833, 27.333, 27.833 | f790, 805, 820, 835 | Four rubber-stamp thumps, on the score's beats | -9 … -7.5 |
| 28.533, 28.800 | f856, 864 | Steps into the hallway | -21 |
| 29.313 | f880 | Wink "ting!" (E7 bell + sparkle) | -9 |
| 30.067–31.167 | f902–935 | Swivel chair spin: swish, bearing squeaks, stop clunk on f935 | -12 |
| 31.167 | f935 | Reveal glint sparkle | -15 |
| 33.227 | f998 | Playing card "fwip-snap" (snap on f998) + twinkle | -11 / -17 |
| 34.667–36.20 | f1040–1086 | Typewriter keys on the score's swung eighths | about -13 |
| 36.267 | f1088 | Carriage bell "ding" (E7) | -11 |
| 36.667 | f1100 | Sheet yanked out (ratchet zip) | -11 |
| 38.767 | f1163 | Letter crumpled | -14 |
| 39.000 | f1170 | Toss swish | -17 |
| 39.180 | f1176 | Paper ball lands in the tin bin: "plonk" | -10 |
| 41.027 | f1231 | Air as the dome lowers | -20 |
| 41.447 | f1244 | Glass dome "tonk" on the table | -9 |
| 43.333 | f1300 | Sparkles fizzle out + sad falling "pew" + "pfft" | -11 |
| 44.467 | f1334 | Muted trombone "wah-waaah", in the gap after "disappeared" | -8 |
| 45.700 | f1371 | "1983" title swish + thump (thump on f1371) | -15 |
| 46.00, 46.37, 46.63, 47.07 | f1380, 1391, 1399, 1412 | Press camera flashes: shutter, pop, recharge whine | -11 / -12.5 |
| 48.667 | f1460 | Jacket sleeve swish (Randi's gesture, f1463) | -19 |
| 50.967 | f1529 | Mic tap-tap through the PA | -13 |
| 51.467 | f1544 | Faint PA feedback hint (A6) | -22 |
| 55.157 | f1655 | BIG HIT on "cheat": boom, timpani, crash | -5 |
| 55.267–56.27 | f1658–1688 | Flash storm: 13 camera flashes, panned around | -12 … -16 |
| 58.333 | f1750 | FOOLED stamp slam: ka-CHUNK, slam on f1750 | -6 |
| 61.680 | f1851 | SPOTLIGHT bangs on: relay ka-chunk, room boom, lamp hum | -7 |
| 63.647 | f1910 | Stage spoon-bend sparkle + soft creak | -10 / -15 |
| 63.817 | f1915 | Audience "ooh" | -15 |
| 66.933–67.50 | f2008–2025 | Marquee bulbs pop on left → right (10 bulbs) | -13 |
| 66.933–70.80 | f2008– | Applause: low under "Banachek", swells after it, fades at the end | -4 |
| 67.800 | f2034 | End-card sparkle | -14 |

## Score (`music`): E minor caper, 120 bpm swing, beat = 15 frames
Each section restarts its beat grid only after a full stop.

| Time (s) | Frames | Section |
|---|---|---|
| 0.00–12.00 | f0–360 | **A.** Celesta flourish, then the caper theme over a walking pizzicato bass, brushes and Rhodes. Progression: Em6, Am7–B7, Em6–C7, Am7–B7. A full, cool groove from f240 (the teens). Vibes accents on the name tags (f300, f340). |
| 12.00–15.00 | f360–450 | **B. Powers.** Theremin lead (B4 → E5, swoops to B5 on f389). Celesta tremolo Em(maj7) → Cmaj7(#11), low E pedal, a soft cymbal roll into f389. |
| 15.00–19.67 | f450–590 | **C1.** Tiptoe groove. A falling vibes run on the spoon bend (f525). Roll into a stop-time hit on the fuse POP (f590). **Stops f590–610.** |
| 20.33–28.37 | f610–851 | **C2.** Theme again; spooky vibes chord on the ghost (f653). Stop-time C7 stab on "stunned" (f745), **silence to f760**. Then stamp hits on beats f790/805/820/835. **Stops dead at f851** ("But here's the thing..."). |
| 30.17–31.17 | f905–935 | "dun... dun..." pickups, then the **Randi reveal sting** on f935: brass Em(maj7), low E, crash, celesta glint. |
| 31.17–43.00 | f935–1290 | **D.** Sly groove: E–G–A–A#–B bass ostinato, finger snaps, vibes. Short stab on f995, **silence through "On purpose."** (f1000–1025). Back in with a pickup as the typing starts (f1040); celesta flourish on the sheet pull (f1100). Trombone "bwomp" on the bin (f1175). **Strict** from f1205: straight-eighth rim clicks, marcato bass and piano. A sustained B7 is **tape-stopped (deflates) f1290–1310**, then silence to f1350. |
| 45.00–53.00 | f1350–1589 | **E. Press 1983.** Full groove and theme. Rhodes B7 on Randi's gesture (f1464). Thins out at the lean (f1500). Suspense on a B pedal, sus → dominant vibes tremolo. **Dead silence f1589–1655.** |
| 55.17 | f1655 | **HIT** on "cheat": brass Em "BWAAH" with a fall-off, low E, crash, celesta. |
| 55.17–60.97 | f1655–1823 | **F.** Back in, lighter, under "The lesson?" and the diploma. "Ba-dum" button at f1820, **silence to f1850**. |
| 61.67–66.93 | f1850–2008 | Stage: low hit with the spotlight (f1850), then a mystic celesta and theremin callback. Falling celesta on the spoon (f1910). Dominant build on "Today, he's known as..." with a brush roll crescendo. |
| 66.93–70.80 | f2008–2124 | **G. Ta-da:** warm E6/9 with brass, celesta run, vibes and crash. A small A6 → B7 tag, then the E6/9 button with a final celesta sparkle at 69.43 s, ringing out to a fade at 70.78 s. |
