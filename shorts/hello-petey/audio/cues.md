# Sound cues: "Hello, Petey"

Everything is synthesized from scratch in Python (numpy/scipy). No samples are used.
Rebuild from this folder:

```
python3 -m venv venv && venv/bin/pip install numpy scipy soundfile   # once (venv is gitignored)
venv/bin/python music.py && venv/bin/python sfx.py && venv/bin/python mix.py && venv/bin/python check.py
```

The full rebuild takes about 45 s of CPU. `ffmpeg` is used to decode the voice and to measure loudness.

Timing is read straight from `video/src/petey/timing.ts` (`EVENTS`, `PHRASES`) and `video/src/petey/words.json` (`common.py`).
A hit tied to a word starts 1 frame before the word. The radio squelches start 2.5 frames before. `check.py` verifies this.

## Outputs
`video/public/audio/mix_music.wav` and `mix_nomusic.wav`:
- 48 kHz, stereo, 24-bit, exactly 63.500 s (3,048,000 samples).
- True peak -1.1 dBTP.
- **-16.2 / -16.0 LUFS integrated** (LRA 8.6 / 9.2 LU).

The voice (`voice.mp3`) starts at 0.200 s. It is only resampled to 48 kHz and placed in the centre (L = R). Its only change is one master gain of -0.75 dB. `check.py` proves this: final mix − gain·voice = the added background, with a residual of -137 dBFS.

**Why not -14 LUFS:** the voice file is peak-normalised: -0.35 dBTP at -18.2 LUFS mono.
- Its own peaks cap the master gain at -0.75 dB if it is to stay under -1 dBTP.
- With the voice unprocessed, about -16 LUFS is the ceiling. Adding background in the pauses lowers the gated integrated value slightly.
- **Alternates at exactly -14.0 LUFS / -1.1 dBTP:** `audio/build/alt_minus14/mix_music.wav` and `mix_nomusic.wav`. They are made by putting the whole mix, voice included, through the same look-ahead true-peak limiter (max 4.2 dB / 3.2 dB of gain reduction on a few voice peaks).
- They break the "voice gain-only" rule, so they are not the delivered files. To use one, copy it over.

Stems are in `audio/stems/` (gitignored):
- `music.wav` + `music_<group>.wav`
- `sfx_beds`, `sfx_spots`
- `mix_*` (at mix level, music already ducked)
- `music_events.txt` (cue log + silence windows)
- `sfx_cues.txt` (every spot with its frame and level)

## Mix (`mix.py`)
- **Music:** un-ducked, it sits 4 LU under the voice's integrated loudness.
  - Under words it ducks 9 dB (60 ms look-ahead, 40 ms attack, 380 ms release), with a -5 dB dip at 2.2 kHz.
  - A phrase-adaptive trim adds up to 9 dB more where the score's voice band gets close to the words. For example, the last "Hello, Petey" gets -9 dB, and "But a magician..." gets -7 dB under the crowd.
- **SFX:** beds duck 3 dB under words. Spots are not ducked.
- **Voice-band SNR per phrase:** +7.5 dB minimum mean, +13 dB typical.
- **Master:** one gain, then a background-only look-ahead true-peak limiter. It turns music and SFX down only where voice + background would pass -1.1 dBTP. The voice is never touched.
- **SFX level:** featured spots have a median momentary max of **-7 LU vs the voice** (range -13 … -3).

## Music (`music.py`, all synthesized)
| Time (s) | Frames | Cue |
|---|---|---|
| 0.0 – 17.2 | f0–516 | **Gospel-revival shuffle in F**, 124.75 bpm, grid chosen so f282 and f484 land on beats. Elements: Hammond organ (drawbars, percussion, key click, fast Leslie, tube drive) with held chords + upbeat stabs; boogie bass; hand claps on 2/4; tambourine; kick. An organ swell opens; an organ run fills the gap at 5.76 s. |
| 9.37 | f281 | **Choir "AAH"** (Bbmaj7, formant-synth choir) + crash on "God" |
| 14.2 – 16.1 | | Snare-roll build → stop-time stab on "and the crowd" (15.17) → **BIG hit on "wild"** (f483: F chord, double crash, choir) → 2 beats of groove |
| 17.0 | f510 | The organ motor dies (a 14-semitone power-down dive) under "But…" |
| 17.2 – 27.4 | f516–822 | **Sneaky detective cue in D minor**, 118 bpm. Elements: pizzicato section (detuned plucks + wooden body), muted bass, ticking closed hat, finger snaps, a sneaky pizz line. Also a vib "ting" on the glint (f622) and a **low tom + pizz chord on the 1986 stamp** (f668, beat 10). |
| 23.3 – 25.3 | f700–758 | Band thins to hat + bass pedal + **radio-static texture** (hiss, crackle, wandering heterodyne whistle) |
| 25.3 – 27.4 | f758–822 | Signal locks: chromatic pizz climb, 16th hats, a tension swell, crescendo… |
| **27.40 – 28.45** | **f822–853** | **DEAD STOP: true digital silence** (checked: < -200 dBFS). In the full mix, everything but the voice is at -57 dBFS RMS here. |
| 28.45 – 37.8 | f853–1134 | **Tense pulse:** dark detuned-saw drone (D/A/Eb) + a faint high minor-second shimmer, plus a heartbeat pulse every 20 frames from the curtain reveal (f863). Pulses land on the highlighter frames ±2. The pulse **drops out for "Hello, Petey. Can you hear me?"** (33.5–35.2) and returns for "If you can't…". Low timpani + pizz on "trouble" (f1104); a tiny pizz on the nod (f1112). |
| 37.8 – 45.5 | f1134–1364 | **Bouncy exposé funk in G**, 125 bpm. Elements: funk bass, clav chops, 16th hats, backbeat, synth brass. Brass on the tape (f1148). **Rising stabs on the TV pops** (f1205/1220/1234). An indignant falling stab on the accusation (f1263). The groove thins for the admission. **Stop-time stab on "real"** (f1363), then the band is gone. |
| 47.73 – 49.27 | f1432–1478 | **Sad trombone "wah wah wah waaah"** (plunger-muted, Bb-A-Ab-G). One note on each light clunk (f1432/1440/1448/1456); the last note wobbles and falls. **Then silence** until 49.94. |
| 49.95 – 53.5 | f1498–1605 | **Cheesy 80s infomercial jingle in F**, 120 bpm. Synth-brass "TA-DAA" + crash + glockenspiel on "came back". Synth bass octaves, gated snare, DX bell chords. A glock run into "miracle". A **"ba-DAA" button** right after "water." (f1589). |
| 53.0 – 63.45 | f1590–1904 | **Warm, sly resolve in F**, 75 bpm swing, grid on the shots (s30 = beat 4, last "Hello, Petey" = beat 8). Elements: Rhodes (FM), upright bass, brushes/ride, a vib "ting" on "you" (f1674). A sly chromatic turn (Dm7 → Db7#11 → C7sus) with the detective motif on vibes under "check who's whispering". The kit drops out under the last "Hello, Petey". **Organ "amen" Bbm6 → F6/9** on the end card (61.0 / 61.8), then a fade to 63.45. |

## Ambience beds (`sfx_beds`)
| Time (s) | Shots | Bed | Level (LU vs voice) |
|---|---|---|---|
| 0 – 27.4 | s01–s17 | Crusade arena: crowd chatter (formant syllables) + big-crowd wash, 2.4 s arena reverb. Down to 30 % for the scanner insert; **cut dead at f822** with the score. | -23 |
| 0 – 4.5 | s01–s03 | Opening roar: applause + whoops, decaying under the first line | -14 |
| 10.25 – 13.5 | s07–s08 | "Amen" cheers + applause in the gap after "God told him", into "Thousands" | -17 |
| 15.3 – 21.0 | s11–s12 | **The crowd goes wild:** applause + 60 whoops, peak on "wild", settling fast under "But a magician" | -16 |
| 27.93 – 35.2 | s18–s20 | Backstage: the hall muffled through velvet, transmitter hum, lamp. Lower for the prayer-card insert. | -27 |
| 35.2 – 37.7 | s21 | Back on stage (live hall) | -27 |
| 37.7 – 40.0 / 40.0 – 41.8 | s22 / s23 | TV studio air + small audience / CRT hum + hiss growing with the TV grid | -28 / -27 |
| 41.8 – 46.5 | s24–s25 | Press room: reporters murmuring | -27 |
| 46.5 – 49.0 | s26 | Empty hall: big empty room tone + four work-light hum layers. **One dies at each clunk.** | -29 / -33 |
| 49.0 – 50.0 / 50.0 – 53.0 | s27 / s28 | Dark hall (faint) / bright studio air | -36 / -34 |
| 53.0 – 56.2 | s29 | The hall at the show, soft | -29 |
| 56.2 – 63.5 | s30–s31 | Backstage in the dark: muffled hall, transmitter hum, fading over the end card | -29 |

## Spot effects (`sfx_spots`)
| Time (s) | Frame | Cue | Level |
|---|---|---|---|
| 2.200 | f66 | Follow-spot **THUNK** onto the lady (iris clack, body whomp, arc lamp) | -7 |
| 3.333 | f100 | Mystic shimmer (high glassy sines with tremolo, air) | -13 |
| 4.567 | f137 | Crowd gasp "oh!" around the lady (with the intake of breath) | -10 |
| 6.170 → 6.52 | f196 | Name-plate whoosh, peaking on "name" | -10 |
| 9.367 | f281 | **Heavenly choir AAAH** swell + beam shimmer on "God" (so the no-music mix has it too) | -7 |
| 12.817 | f392 | Follow-spot swing whoosh | -11 |
| 14.333, 14.43 | f430 | Follow-spot **THUNK** onto the grandpa; a small gasp around him | -6 / -18 |
| 16.107 | f483 | **WILD** cheer burst on "wild" | -6 |
| 19.200 | f576 | Opera glasses: hinge click + focus-wheel ratchet | -11 |
| 20.733 | f622 | Earpiece glint "ting" (C8 bell + sparkle) | -9 |
| 21.000 | f630 | Red marker circle: tip tap + squeak | -10 |
| 22.287 | f668 | **1986 STAMP** thud, 1.1 frames before "1986" | -5 |
| 22.533 | f676 | Briefcase latches snap + lid creak | -9 |
| 23.333 – 25.6 | f700–768 | **Scanner:** power click; knob detents every 3 frames f710–750; tuning static sweeps with crackle and squeals; **two lock beeps + clean carrier at f758**, 1 frame before "in." | -10 |
| 25.733 | f772 | Headphone rustle + cup click | -13 |
| 25.93 – 27.40 | f778–822 | Faint radio signal leaking from the headphones, **cut dead at f822** | -26 |
| 28.48 → 28.78 | f863 | Velvet curtain whoosh + rings on the rod, peaking on "wife" | -8 |
| 30.833 / 31.500 / 32.167 | f925 / 945 / 965 | Highlighter swipes | -11 |
| 33.437 | f1003 | **Radio squelch open + PTT click**, 2.5 frames before "Hello, Petey"; it closes with a click at 35.24 after "Can you hear me?" | -9 / -13 |
| 35.533 | f1066 | Finger on the earpiece | -24 |
| 38.267, 38.32 | f1148 | VHS tape raised (plastic clack); **studio audience "OOOOH"** | -13 / -11 |
| 40.167 / 40.667 / 41.200 | f1205 / 1220 / 1236 | **TV pops** ×1 / ×4 / ×16 (relay thunk, HV crackle, line whine, static) | -8 / -7 / -6 |
| 42.067 → 46.2 | f1262 | Press cameras: a burst of five on the accusation, then sporadic shutters and flashes | -11 / -18 |
| 45.427 | f1363 | **COMIC HIT on "real"** (sub boom, timpani, falling brass stab, crash) | -4 |
| 47.727 | f1432 | **BANKRUPT stamp** | -6 |
| 47.74 / 48.04 / 48.31 / 48.58 | f1432 / 1441 / 1449 / 1457 | Stage-light banks **CLUNK** off (contactor, filament tink, empty-hall tail), each a little darker | -7 … -8.5 |
| 49.127 | f1474 | **Spotlight KA-CHUNK on** + lamp hum, 1 frame before "then" | -6 |
| 51.11 → 51.56 | f1546 | Water sparkle, peaking on "miracle" | -9 |
| 52.000 | f1560 | CALL NOW **"ding!"** | -7 |
| 56.333 | f1690 | Soft PTT key + squelch as Elizabeth whispers | -22 |
| 59.397 | f1782 | **Radio squelch open + walkie click**, 2.5 frames before the last "Hello, Petey" | -9 |
| 60.320 | f1810 | Soft final radio click (squelch close) | -18 |
| 61.800 | f1854 | Final soft "ting" (F6 bell + sparkle) with the last chord | -10 |

## Check (`check.py`)
`check.py` exits non-zero on failure. It checks:
- format and exact length;
- true peak ≤ -1;
- the voice is gain-only;
- integrated loudness is at the voice-peak cap;
- 29 transient cues are detected within 30 ms, and word-tied hits land 0–3 frames before their word;
- the f822 stop is true silence.

It also prints per-section loudness (mix / voice / background / music / no-music). Last run: **PASS**, 29/29 cues.
