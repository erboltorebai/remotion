# Sound cues: "The Wrong Number"

Everything here is synthesized from scratch in Python (numpy/scipy). No samples are used.
Rebuild from this folder with `./venv/bin/python sfx.py && ./venv/bin/python music.py && ./venv/bin/python mix.py && ./venv/bin/python check.py`
(about 40 s of CPU in total; the venv needs numpy, scipy and soundfile, plus matplotlib for plots only).

Outputs: `video/public/audio/mix_music.wav` and `mix_nomusic.wav`. Both are 48 kHz, stereo, 24-bit, exactly 47.500 s
(2,280,000 samples), -14.0 LUFS integrated and -1.3 dBTP true peak (ffmpeg ebur128).
The voice (`voice.mp3`) starts at **0.200 s**. It is only resampled to 48 kHz, not processed, and sits in the centre.
Stems are in `audio/stems/` (gitignored): `sfx_beds`, `sfx_spots`, `music` (raw), `mix_*` (at mix level, music already
ducked), `sfx_cues.txt` (spot list with levels) and `music_events.txt` (every piano note).
Frame numbers are at 30 fps and come from `video/src/wrong/timing.ts`.

Levels are in LU relative to the voice's integrated loudness. Spots are levelled by their momentary (400 ms) maximum,
beds by their integrated loudness.

## Ambience beds (`sfx_beds`)
| Time (s) | Shot | Cue | Level |
|---|---|---|---|
| 0.00 – 17.80 | s01–s08 | Night rain on the kitchen window, heard indoors: muffled hiss, drops, glass taps, low wash. -3 dB under the phone inserts; almost gone (-18 dB, "very far") under Danny's photo 5.17–7.73. Fades out over 16.9–17.8 into the snow | -15 |
| 0.00 – 27.00 | s01–s11 | Quiet kitchen room tone with a faint fridge hum. Dips under the photo, up slightly for the "year four" silence 20.5–27.0 | -25 |
| 5.12 – 7.92 | s03 | Memory tone: a glassy F-major sine cluster with slow swells and a big reverb | -26 |
| 7.70 – 11.10 | s04 | Cupcake candle: soft flame flutter and sparse wick crackles | -30 |
| 16.75 – 20.85 | s08 | Snowy hush through the glass: soft muffled wind, a high airy hush | -22 |
| 27.00 – 31.55 | s12–s13 | Leo's studio: distant city rumble with three far car passes, rain on the window, a mini-fridge hum. -2 dB under the phone insert. Hard out at 31.5 | -17 |
| 34.73 – 36.40 | s15 | The same studio bed, very faint | -30 |
| 31.45 – 34.85 | s14 | Foster memory: a cold, empty room tone | -23 |
| 31.45 – 34.85 | s14 | Very distant children laughing and chattering (formant-filtered "ha-ha" syllables, low-passed, in a large reverb) | -31 |
| 36.20 – 37.90 | s16 | Martha's kitchen, near-silence | -31 |
| 37.80 – 40.40 | s17–s18 | Golden afternoon: three songbirds (FM chirps, sweeps, trills) and a breeze with leaves. Drops to -10 dB (through the window) at 39.07 | -17 / -20 |
| 39.00 – 40.30 | s18 | Golden dining-room tone | -26 |
| 40.10 – 47.50 | s19–s21 | Cosy warm-night room tone, fading over 45.6–47.4 (the warm tail of the end card) | -25 |
| 40.10 – 43.72 | s19–s20 | Candle flames on the two cakes (flutter and crackle), out when Leo blows | -28 |

## Spot effects (`sfx_spots`)
| Time (s) | Frame | Cue | Level |
|---|---|---|---|
| 0.35 – 1.25, 1.60 – 2.75 | | Soft phone keyboard taps (Martha typing, heard in the room) | -28 |
| 0.55, 1.55, 2.55, 8.10, 9.10, 10.10 | | Faint wall-clock ticks | -27 |
| 4.033 | f121 | "Typing bubble" blip: a soft, rounded rising water-drop tone with a small echo | -16 |
| 4.67 → **5.167** | f155 | Reverse whoosh into a soft low impact (80→42 Hz thump) at the flash, then a high F-major shimmer tail | -7 |
| 11.17 – 12.20, 12.48 – 13.22 | f335 | Close phone keyboard taps ("Happy birthday, sweetheart." / "I miss you.") | -24 |
| **12.267**, **13.333** | f368, f400 | "Sent" swooshes: an upward band sweep (peak at +0.11 s) with a small tonal tick | -9 |
| **13.733, 15.433, 16.833, 20.533** | f412, f463, f505, f616 | Small soft hit on each "Year" cut: a 0.22 s airy pre-swell into a muted low thump with a dark hall tail | -8 |
| 20.75, 21.75 | | Two lonely clock ticks before the buzz | -23 |
| 22.500 | f675 | Buzz pulse 1: a short, tight rattle on the wooden table (22.50–22.76), small kick, kept under "her phone buzzed" | -12 |
| **23.100** | f693 | **BUZZ pulse 2, the jolt** (23.10–23.44), right after "buzzed" on the hard cut (f692): the motor spins up to about 178 Hz, the phone chatters against the wood, the table body resonates (118/246/410 Hz), with a full sub kick. Voice band carved by 7 dB | -4 |
| **23.567** | f707 | Incoming message: a rounded pitch-drop pop, then two soft mallet tones a fifth apart (C6 → G6). Original | -11 |
| 26.30 | | Earpiece connect click | -22 |
| **26.333** – 27.22 | f790 | Ringing tone through the earpiece: an original 410 + 455 Hz pair, rings 26.33–26.73 and 26.93–27.22, band-limited and small, with line hiss | -15 |
| 27.22 | | Pickup click: Leo answers (he speaks at 27.33) | -20 |
| 36.93 → **37.833** | f1135 | Warm whoosh peaking on the flash to golden, then a soft F-major shimmer | -7 |
| **38.000**, 38.045 | f1140 | Door latch and bolt | -18 / -17 |
| 38.10 – 38.75 | | Door creak (stick-slip through wood resonances) | -19 |
| 39.30, 39.58, 39.90 | | Fork on a plate, knife tap, glass clink | -12 / -16 / -11 |
| 43.60 – 44.02 | | Leo's soft blow (breath noise through a mouth resonance) | -17 |
| **43.733** | f1312 | Candle "puff": soft low pff with a tiny flutter; the candle bed stops here | -18 |

## Score (`music`): original piano and a soft strings pad, D minor → F major, about 66 bpm, played freely to the picture
Note-level event list: `stems/music_events.txt`.
| Time (s) | Section |
|---|---|
| 0.25 – 5.17 | Lonely hook: low D open fifth and the lonely motif D–C–A. Bbmaj7 at the phone (3.0). A questioning high G–A when the dots appear (f121) |
| 5.17 – 7.73 | Danny's photo: tender Fmaj7, high soft descending line A–G–F–E–D, light strings |
| 7.73 – 13.73 | One chord per line, very sparse: Dm, Bbmaj7, Gm7 (typing), Csus4 on "sent" (f368) → C, a single A on the second "sent" (f400). Faint pad |
| 13.73 – 20.53 | Montage: a low chord on each "Year" cut: Dm, Bbmaj7, Gm9 (snow, with high cold notes A–G–D–F and a high string pad) |
| 20.53 – 22.42 | Year four: Asus4, unresolved tension |
| **22.42 – 23.58** | **Music is silent**, so the buzz pulses (22.50, 23.10) and the pop (23.567) land in silence |
| 23.62 – 31.50 | Hope after "Thank you, Mom": Bbadd9, then the arpeggios come in: F/A (hands shaking), Gm7 ("She called"), C7, F (Leo), C/E, Dm7, Bbmaj7. The strings grow from 0.35 to 0.75 |
| 31.50 – 37.00 | Foster lines: drops out almost completely. Only a faint held A/D in the strings and one far, soft A5 on "I just..." (35.0) |
| 37.00 – 37.83 | A strings swell and a C–E pickup into golden |
| 37.83 – 44.50 | Golden bloom from f1135: F major theme with triplet arpeggios and full strings: F, C/E (dinner), Dm7 (two cakes), Bbmaj7 (octave melody), F/A ("One for Danny"), Gm7 → C7 ("and one for Leo") |
| 44.50 – 47.40 | End card: resolves on Fadd9 with a small rising figure C–F–G–A and a soft high F voicing. Fades out over 46.4–47.4 |

## Mix
- Music is sidechain-ducked by the voice: down 9 dB while words play, with a 60 ms lookahead, 40 ms attack and 380 ms
  release. Under words it also gets a 5 dB dip at 2.2 kHz. Unducked, its integrated loudness is 8 LU under the voice.
  The lonely first half is lifted 5 dB and the hope build 2 dB in `music.py`, so the score stays audible throughout.
  A phrase-adaptive trim (up to 6 dB) keeps the score's voice band at least 14 dB under the words on average.
- In the mix the score sits about 16–20 LU under the voice in the first half, about 13 LU under in the golden bloom,
  and about 8 LU under on the end card, where there are no words.
- SFX stems are levelled in `sfx.py` against a reference, and `mix.py` maps that reference to the voice with a single
  gain. Beds dip 3 dB under words. The featured spots sit 7–11 LU under the voice. Buzz pulse 2 (the jolt) is 4 LU under the voice; pulse 1 is 12 LU under.
- Beds and music have gentle M/S width (1.15 and 1.1). The voice is in the centre.
- Mastering: a single gain to -14 LUFS (measured with ffmpeg ebur128) and a 4x-oversampled look-ahead true-peak
  limiter at -1.3 dBTP (at most about 1 dB of gain reduction).
- `check.py` confirms all 19 transient cues within 30 ms, the slow cues by their energy peaks, music silence during
  the buzz (-105 dBFS), the foster drop-out (-49.5 dBFS against -31.6 for the hope build), and both files at -14.0 LUFS
  and -1.3 dBTP.
