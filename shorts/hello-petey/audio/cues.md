# Sound cues: "The Invisible Robber"

Everything here is synthesized from scratch in Python (numpy/scipy). No samples are used.
Rebuild from this folder with `./venv/bin/python sfx.py && ./venv/bin/python music.py && ./venv/bin/python mix.py && ./venv/bin/python check.py`
(about 45 s of CPU in total; the venv needs numpy, scipy and soundfile, plus matplotlib for plots only).

Outputs: `video/public/audio/mix_music.wav` and `mix_nomusic.wav`. Both are 48 kHz, stereo, 24-bit, exactly 59.500 s
(2,856,000 samples), **-14.0 LUFS integrated and -1.1 dBTP true peak** (ffmpeg ebur128; LRA 5.1 / 5.4 LU).
The voice (`voice.mp3`) starts at **0.200 s**. It is only resampled to 48 kHz and sits in the centre. Its only change
is the single master gain (-0.99 dB with music, -1.17 dB without); the limiter never touches it (see Mix).
Stems are in `audio/stems/` (gitignored): `sfx_beds`, `sfx_spots`, `music` (raw) plus `music_bass/vib/ep/drums/bwomp`,
`mix_*` (at mix level, music already ducked), `sfx_cues.txt` (spot list with levels) and `music_events.txt` (every note
and the stop windows).
Frame numbers are at 30 fps and come from `video/src/robber/timing.ts` (`EVENTS`, `SHOTS`, `PHRASES`).

Levels are in LU relative to the voice's integrated loudness. Spots are levelled by their momentary (400 ms) maximum,
beds by their integrated loudness.

## Ambience beds (`sfx_beds`)
| Time (s) | Shot | Cue | Level |
|---|---|---|---|
| 0.00 – 6.87 | s01–s04 | Bank lobby: marble-hall air, ventilation, distant indistinct chatter (formant-filtered syllables), far heel clicks. Down to 30 % under the CCTV POV, 45 % under the drip close-up, out at the flashback cut | -22 |
| 1.87 – 3.33, 30.83 – 32.40 | s02, s16 | CCTV feed: monitor hum (60 Hz harmonics), scan whine, hiss; s16 also a band-limited lobby | -26 / -27 |
| 28.73 – 30.83 | s15 | Bank lobby again (second build), hard out at the CCTV cut | -22 |
| 6.87 – 26.67 | s05–s13 | Wheeler's kitchen, daytime: room tone with a fridge hum (+2 dB in the "Nobody knows" lull), plus faint street traffic and birds through the window. Ducked to 25 % under the ink insert | -25 / -29 |
| 11.33 – 13.80 | s07 | Candle flame flutter and wick crackles; a soft heat sizzle as the ink browns from f370 | -24 / -27 |
| 26.67 – 28.73, 32.40 – 34.07 | s14, s17 | Sunny Pittsburgh street: city rumble, cars passing (tyre hiss, engine, panned), birds | -19 |
| 34.07 – 37.00 | s18 | Dark living room: quiet room, CRT tube hum, faint crickets outside | -26 |
| 37.00 – 38.77 | s19 | Night outside the apartment: crickets, low night air | -24 |
| 38.77 – 44.33 | s20–s21 | Interrogation room: fluorescent 120 Hz buzz + ballast hiss; VCR playback (tape hiss, head-drum hum) from 39.93 | -26 / -27 |
| 44.33 – 54.27 | s22–s24 | University office: quiet room, far hallway murmur, autumn birds outside. Down to 35 % under the graph insert | -25 |
| 54.27 – 59.50 | s25–s26 | The lemon in the spotlight: dark quiet room and lamp hum, fading over the end card | -29 |

## Spot effects (`sfx_spots`)
| Time (s) | Frame | Cue | Level |
|---|---|---|---|
| 0.01 | | Glass door pushed open (push-bar clack, air, frame thump) | -16 |
| **0.267** | f8 | Bank door entry chime, "ding-dong" (E6 → C6 struck bars with a little tremolo) | -11 |
| 0.50, 1.00, 1.50 | | Sneaker steps on marble, on the beat (one squeaks) | -21 |
| **1.867**, 1.99 | f56 | CCTV REC beep, then the camera servo whirring | -14 / -17 |
| **5.333** | f160 | In the voice pause, music stopped: a juice-drop "plink" on his cheek | -9 |
| 5.867 | f176 | Eyes-sting squint: a tight cartoon squeak | -13 |
| 6.400 | f192 | The drop falls off his chin, "plip" | -12 |
| **7.133** | f214 | Lemon squeeze squish (squelch onset, swept wet resonance, pulp pops), drips at 7.72 / 7.98, a rub at 7.87 | -11 / -18 / -20 |
| **10.000** | f300 | Idea **DING** (C7 lightbulb bell) | -10 |
| 11.40, **12.333** | f342, f370 | Paper lifted over the candle (rustle); the ink browning crackle | -17 / -19 |
| 14.15 – 15.6 | | Four squelchy cheek rubs (lemon halves), alternating L/R | -21 |
| 15.47 → **16.07** | f482 | Invisibility sparkle: a rising glissando of glassy grains (peak at f482), kept under the whisper | -14 |
| **17.667** | f530 | Polaroid picked up (two plastic clacks) | -15 |
| 19.63 → 20.33 | | Flash charging whine (2.2 → 7.8 kHz) | -17 |
| **20.333** | f610 | **SHUTTER + FLASH**: two-stage ka-chunk, a bright electric zap, a body thump, a glassy ring. Lands in the voice gap and on the score's stop-time hit | **-5** |
| **20.533** – 21.33 | f616 | Photo eject: gear-motor whirr and the print sliding out | -14 |
| 21.45 – 22.0 | | Photo shaken (four paper flaps) | -21 |
| **24.837** | f746 | **RECORD SCRATCH**: a jazzy "record" yanked back and forth under the needle, then stopped. The score is cut dead here | -7 |
| 25.867 | f776 | Windbreaker shrug rustle (the score's muted-trombone "bwomp" plays here) | -21 |
| 26.92 – 27.92 | | Strut steps on the sidewalk, on the beat; a far car horn at 27.55 | -20 / -24 |
| 28.083, **28.333** | f850 | Bank door pushed; the second door chime (D6 → A5), inside | -16 |
| **30.843**, 31.07 | f925, f932 | CCTV REC beep; servo zoom whir | -14 / -18 |
| **31.333** | f940 | Thumbs-up grin gleam "ting!" (C8 bell + sparkle) | -10 |
| 32.50 – 33.90 | | Skip steps (da-dum, da-dum, da-dum) | -21 |
| **32.833** | f985 | Cash bag jingle (26 coin clinks inside cloth); smaller jingles on the skips at 33.14 / 33.76 | -10 / -16 |
| **34.133** | f1024 | TV NEWS JINGLE (original): synth-brass "ta-ta-ta-TAAA" in Bb, timpani, a sweep, through a small TV speaker | -12 |
| 36.60 – 38.77 | f1110 | Police siren wail from down the street, out on the cut to the interrogation room | -16 |
| **37.02**, 37.24, 37.46 | f1110 | Three heavy door knocks | -13 |
| 38.20 | | Police radio: squelch, a garbled dispatcher (formant buzz), squelch tail | -20 |
| 39.083 | | Remote button click | -21 |
| **39.333** | f1180 | VCR: cassette in, carriage clunk down, motor spin-up settling into the playback hum | -11 |
| **41.000** – 41.46 | f1230 | **JAW-DROP SLIDE WHISTLE**: an up-blip, then a breathy slide 1.9 kHz → 360 Hz with vibrato. The score cuts dead with a short stab under it | -9 |
| **43.900** | f1317 | **BIG COMIC HIT on "juice!"**: sub boom + timpani, a falling brass "BWAAH" stab (Bb cluster bending down 2 semitones), crack and crash cymbal in a hall. Lands on the "-ce" of "juice", in the score's silence | **-3** |
| **44.667** | f1340 | Newspaper snapped and shaken open | -12 |
| 45.0 – 46.5 | | Office wall clock ticks | -30 |
| **47.667** – 49.97 | f1430 | Chalk drawing the curve: gritty strokes with stick-slip squeaks (47.69, 48.57, 49.27, 49.65) | -15 |
| **49.667** | f1490 | Chalk tap on the peak | -14 |
| 50.60, 51.05 | | Chalk strokes on the dip and the slow rise | -21 |
| **54.237** | f1628 | Spotlight on: heavy relay KA-CHUNK and the lamp hum swelling in | -13 |
| **56.333** | f1690 | Final soft lemon "ting" (D7 bell + sparkle), on the score's D6/9 resolve | -9 |

## Score (`music`): original heist-comedy jazz, D minor → D major, 120 bpm swing
One beat = 0.5 s = 15 video frames, so the bar grid lands on the picture events. Instruments (all synthesized): upright
pizzicato bass walking lines (plucked-string partials), brushed drums (swirl, snare slaps on 2 and 4, ride taps,
feathered kick, hat foot, brush rolls), vibraphone with motor tremolo (the sneaky theme), FM electric piano comping,
and a muted-trombone "bwomp". Note list and stop windows: `stems/music_events.txt`.
| Time (s) | Section |
|---|---|
| 0.00 – 5.00 | Cold open: bass pickup A–C# into Dm6 (1.0), brushes and ride, EP stabs; the vibes play the sneaky theme D–E–F–G#–A / C–B–A–F. Bb7 → A7 |
| **5.00** | **Stop dead** on the cut to the drip close-up: a Dm stab (bass, EP, vibes, slap, kick), then true silence 5.32 – 6.86 for the voice pause and the drip/squeak gags |
| 6.87 – 13.87 | Kitchen flashback, lighter groove: Dm6, Gm7 → A7; a rising A7 vibes arpeggio answers the idea ding (10.0); a mysterious tremolo chord for the invisible-ink insert (11.37) |
| 13.87 – 17.37 | Whispered "cameras can't see you": tiptoe (staccato bass, hat, quiet swirl) and a high Dmaj7 vibes shimmer on the sparkle (f482) |
| 17.37 – 20.33 | "He even tested it": the confident groove returns, a brush roll builds into the flash |
| **20.333** | **Stop-time hit on the FLASH** (f610), silence 20.58 – 20.86 |
| 20.87 – 24.87 | Polaroid develops: Bbmaj7 → A7 → Gm7 → A7 mystery, a questioning vibes line on "Bad film? Bad aim?" |
| **24.867** | **Cut dead by the record scratch** (f746); silence to 26.66 except a low muted-trombone **"bwomp"** (Bb2 sliding to F2) on the shrug (f776) |
| 26.67 – 33.67 | Pittsburgh street → bank → second bank: full groove (kick, slaps, ride, walking bass with ghost notes), the theme in the vibes, a high gleam note on the thumbs-up (f940); Dm6, Gm7–C7, Bb7–A7 |
| **33.67** | "Da-DUM" button, silence 33.97 – 35.99 for the TV news jingle |
| 36.00 – 41.00 | Uh-oh: a creeping low D–Eb–D–A; from the sirens (37.0) a tense chromatic ostinato D–F–Ab–G with EP stabs; the tape (39.0): chromatic walk-up D → A, roll crescendo |
| **41.000** | **Stop dead on the jaw drop** (f1230): a short A7b9 stab, then silence 41.14 – 44.66 through "But... I wore the juice!" and the hit |
| 44.67 – 52.17 | Scientists and the graph (re-enters with the newspaper, f1340): F6 two-feel, D7 → Gm7 → C7; the vibes climb as the curve draws (f1430), a high F6 on the peak (f1490), a falling "whoops" on the dip, a slow rise |
| **52.167** | An unresolved A7sus stab on the board cut, then **silence 52.47 – 54.25** for "the Dunning-Kruger effect" |
| 54.27 – 56.33 | The lemon: the clever resolve. Bbmaj7 (deceptive, no longer D minor) → Eb7#11 (tritone sub of A7, 55.6) → **D6/9 at f1690** with the lemon ting |
| 56.50 – 59.50 | End card tag: the walk-up D–E–F# and the theme in D major on vibes, a cheeky "ba-DUM" button at 58.5 (low D + D6/9 vibes), ringing out; fade by 59.45 |

## Mix
- Music is sidechain-ducked by the voice: down 9 dB while words play, with a 60 ms lookahead, 40 ms attack and 380 ms
  release. Under words it also gets a 5 dB dip at 2.2 kHz. Unducked, its integrated loudness is 6 LU under the voice.
  A phrase-adaptive trim (up to 6 dB) keeps the score's voice band at least 14 dB under the words on average
  (it acts on "and smiled." -6 dB and on "When they showed him the tape" -3.2 dB).
- In the mix the score sits about 13 LU under the voice overall (short-term about 14–17 LU under during words), about
  8 LU under on the end card, where there are no words.
- SFX stems are levelled in `sfx.py` against a reference, and `mix.py` maps that reference to the voice with a single
  gain. Beds dip 3 dB under words. Featured spots sit 5–12 LU under the voice (the "juice!" hit 3 LU under); the
  spots stem integrates 13 LU under the voice, the beds 26 LU under.
- Beds and music have gentle M/S width (1.15 and 1.1). The voice is in the centre.
- Mastering: a single gain to -14 LUFS (measured with ffmpeg ebur128), then a **voice-preserving** 4x-oversampled
  look-ahead true-peak limiter at -1.1 dBTP: where voice + background would pass the ceiling it turns down only the
  music and SFX (under 1 s in total: the coins, the knocks, the newspaper). The voice's own true peak after the gain is
  -1.19 dBTP (music) and -1.37 dBTP (no music). The small DC (-0.0003) in the files is the voice file's own.
- Voice-band SNR per phrase (voice vs. everything else, 300–4000 Hz): at least +8 dB mean, usually +13 to +25 dB.
- `check.py` confirms all 25 transient cues within 30 ms (most within 3 ms), the slow cues by their energy peaks (sparkle
  peak 16.05 for f482, flash whine peaking at 20.30), true silence in all six score stops (-117 to -132 dBFS), and both
  files at -14.0 LUFS and -1.1 dBTP, 59.5000 s, no clipped samples.
