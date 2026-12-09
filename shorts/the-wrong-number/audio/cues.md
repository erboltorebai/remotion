# Sound cues: "The Same Order Every Friday"

Everything here is synthesized from scratch in Python (numpy/scipy). No samples are used.
Rebuild with `./venv/bin/python sfx.py && ./venv/bin/python music.py && ./venv/bin/python mix.py && ./venv/bin/python check.py`
(the venv needs numpy, scipy, soundfile and, for plots only, matplotlib).

Outputs: `video/public/audio/mix_music.wav` and `mix_nomusic.wav`. Both are 48 kHz, stereo, 24-bit, exactly 42.500 s
(2,040,000 samples), -14.0 LUFS integrated and -1.3 dBTP true peak.
The voice (`voice.mp3`) starts at **0.200 s**, is not processed, and sits in the centre.
Stems are in `audio/stems/`: `sfx_beds`, `sfx_spots`, `music` (raw) and `mix_*` (at mix level, music already ducked).

## Ambience beds (`sfx_beds`)
| Time (s) | Cue |
|---|---|
| 0.00 – 9.55 | Night rain outside: hiss, individual drops, gutter drips, low wash. Fades out over 9.25–9.55 |
| 4.75 – 7.95 | Warm interior room tone spilling out of the open door (faint) |
| 9.30 – 11.45 | Rain on the windows, heard indoors: muffled, softer, with glass taps |
| 9.40 – 16.67 | Warm indoor room tone |
| 16.67 – 18.40 | Pizza shop: oven burner roar, fan, 100 Hz hum, fridge compressor buzz. Drops out at 18.40 |
| 18.40 – 19.67 | Near-silence: only the clock tick at 18.8 and its tail |
| 19.67 – 25.10 | Gray day: gusting wind, a faint whistle, light drizzle |
| 25.00 – 26.80 | Flashback warm room tone (soft) |
| 26.67 – 33.77 | Empty, cold room tone and a distant fridge hum (lower from 30.0) |
| 33.67 – 36.90 | Gray-day wind and drizzle again |
| 36.67 – 38.92 | Golden-memory room tone (very soft) |
| 38.83 – 42.50 | Night crickets (4 voices), distant calm traffic and leaves. Fades out by 42.5 |
| 40.00 – 42.50 | Warm room tone from the green house door (faint) |

## Spot effects (`sfx_spots`)
| Time (s) | Cue |
|---|---|
| 0.00 – 1.60 | Scooter putter arriving: slows down, idles, cuts out at about 1.52. Wet-tyre swish; pans from left to centre |
| 1.30 | Brake squeak, 0.32 s |
| 1.63, 1.93, 2.23, 2.53, 2.83 | Footsteps on the wooden porch steps (heel and toe). Board creak at 2.27 |
| 3.85 / 3.975 | Door knock 1, two raps |
| 4.15 / 4.275 | Door knock 2, two raps |
| 4.65, 4.695 | Latch, then bolt clack |
| 4.75 – 5.30 | Soft door creak and a little air movement |
| 9.60 (+9.685) | Plate and cutlery clink |
| 11.35 (+11.435) | Plate and cutlery clink |
| 16.80, 17.80 | Wall-clock ticks in the shop |
| 18.80 | Louder clock tick with a lonely room tail |
| 19.82, 20.03, 20.24, 20.44, 20.60 | Running footsteps on wet pavement, getting closer, stopping on the last one |
| 21.58 – 22.03 | Envelope and paper handling |
| 22.82, 23.10 | Letter unfolding (two folds), paper flap at 23.30 |
| 24.40 – 25.00 → 26.6 | Flashback reverse-swell whoosh that peaks at 25.00, then an F-major shimmer tail |
| 26.80, 27.80, 28.80, 29.80 | Faint clock ticks in the empty room |
| 30.12 | Phone receiver lifted (with a faint bell ding) |
| 30.40 – 30.78 | Dial wind-up ratchet (digit 1) |
| 30.82 – 31.52 | Dial return: governor whir plus 7 pulse clicks (30.85 … 31.45), end stop at 31.52 |
| 31.68 – 31.98 | Dial wind-up ratchet (digit 2) |
| 32.02 – 32.56 | Dial return: whir plus 5 clicks (32.05 … 32.45), end stop at 32.56 |
| 33.30 / 33.44 | One soft, distant double-rap knock |
| 39.30 / 39.425 | Knock at the green house door, two raps |
| 39.90, 39.945 | Latch and bolt |
| 40.00 – 40.65 | Door opening creak |

## Score (`music`): original piano and light strings pad, F major, about 70 bpm, played freely to the picture
Note-level event list: `stems/music_events.txt`.
| Time (s) | Section |
|---|---|
| 0.30 – 7.70 | Soft intro: low F open fifth, sparse A–C–G–F. Bbmaj9 warmth when the door opens (4.72). Csus4→C pickup |
| 7.70 – 16.67 | Theme: triplet arpeggios, melody A C, G E, F A, D C, A C, Bb A, G. Chords F, C/E, Dm7, Bbmaj7, F/A, Gm7, C7. Light strings pad |
| 16.67 – 18.40 | Shop: the music thins out over Bbmaj7, then an unresolved Gm9 |
| **18.40** | **Hard stop** (30 ms cut, reverb cut too). Silence until 19.67 |
| 19.95 – 25.00 | Sparse sad low notes: Dm, Bb, Gm, A (C# colour at 24.55) |
| 25.00 – 26.67 | Flashback: the tender theme comes back, high and soft |
| 26.67 – 33.93 | Gradual build: Dm7, Bbmaj7, Gm7, F, C/E, Dm7, Bbmaj7 (the knock at 33.30). Pad comes in at 28.24 |
| 33.93 – 36.67 | Emotional peak, "Thank you for 156 Fridays": octave melody, F/A, Bbmaj9, Gm7/C |
| 36.67 – 38.83 | Memory: Dm9 → Bbmaj7, settling |
| 38.83 – 42.50 | Warm resolution on Fadd9, a small rising figure (C F G A), then a soft F voicing at 40.55. Fades out from 40.9 to 42.45 |

## Mix
- Music is sidechain-ducked by the voice: down 9 dB while words play, with a 60 ms lookahead, 40 ms attack and 380 ms release.
  Under words it also gets a 5 dB dip at 2.2 kHz. When unducked it sits about 9 LU under the voice, roughly 3 dB hotter than
  a conventional bed. Quiet lines get extra trim (33.93: -2.3 dB, 36.88: -5.0 dB) so the score stays at least 14 dB under the voice.
- Beds sit about 21 LU under the voice and dip 3 dB under words. The loudest spot (the knocks) peaks 10 dB under the voice peak.
- Beds and music have gentle M/S width (1.15 and 1.1). The voice is in the centre.
- Mastering: a single gain to -14 LUFS (measured with ffmpeg ebur128) and a 4x-oversampled look-ahead true-peak
  limiter at -1.3 dBTP (at most about 1.7 dB of gain reduction, on voice peaks only).
