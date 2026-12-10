"""Analysis "listen-check" of the final mixes.

- duration / format via ffprobe
- loudness + true peak via ffmpeg ebur128
- DC offset, sample clipping
- onset detection on the SFX spot stem, matched against the cue list
"""
import subprocess

import numpy as np
from scipy import ndimage

from common import PUBLIC_AUDIO, SR, STEMS, bp, db, read, secs

F = 1 / 30  # one video frame
EXPECTED = [  # transient spot cues (s); picture events from video/src/wrong/timing.ts
    ("taps s05 first", 11.17), ("taps s05 second run", 12.48), ("typing bubble f121", 121 * F),
    ("year hit f412", 412 * F), ("year hit f463", 463 * F), ("year hit f505", 505 * F),
    ("year hit f616", 616 * F), ("clock tick", 20.75), ("clock tick", 21.75), ("buzz pulse 1 f675", 675 * F), ("BUZZ pulse 2 f693", 693 * F),
    ("message pop f707", 707 * F), ("earpiece click", 26.30),
    ("pickup click", 27.22), ("door latch + bolt f1140", 1140 * F + 0.045),
    ("fork on plate", 39.30), ("knife tap", 39.58), ("glass clink", 39.90), ("candle puff f1312", 1312 * F),
]


def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                          "stream=sample_rate,channels,bits_per_raw_sample,codec_name:format=duration",
                          "-of", "default=nw=1", path], capture_output=True, text=True).stdout
    return " ".join(out.split())


def ebur(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true",
                        "-f", "null", "-"], capture_output=True, text=True).stderr
    tail = r[r.rindex("Summary:"):]
    i = float(tail.split("I:")[1].split("LUFS")[0])
    lra = float(tail.split("LRA:")[1].split("LU")[0])
    tp = float(tail.split("Peak:")[1].split("dBFS")[0])
    return i, lra, tp


for name in ("mix_music", "mix_nomusic"):
    p = f"{PUBLIC_AUDIO}/{name}.wav"
    x = read(p)
    i, lra, tp = ebur(p)
    print(f"{name}: {probe(p)} samples={len(x)} ({len(x) / SR:.4f} s)")
    print(f"   ebur128: I={i:.1f} LUFS  LRA={lra:.1f} LU  TP={tp:.1f} dBTP  "
          f"DC={x.mean(axis=0).round(6)}  sample peak={db(np.abs(x).max()):.2f} dBFS  "
          f"clipped={(np.abs(x) >= 0.9999).sum()}")

# ------------------------------------------------------------------ onset detection on spots stem
s = read(f"{STEMS}/mix_spots.wav").mean(axis=1)
h = secs(0.005)
nf = len(s) // h
e = db(np.sqrt(np.mean(bp(s, 150, 12000)[:nf * h].reshape(nf, h) ** 2, axis=1)))
bg = np.minimum(ndimage.minimum_filter1d(ndimage.uniform_filter1d(e, 40), 60),
                ndimage.minimum_filter1d(ndimage.uniform_filter1d(e, 20), 30))  # 300 ms or local 150 ms floor
prev_min = np.min([np.concatenate([np.full(k, e[0]), e[:-k]]) for k in range(1, 5)], axis=0)  # 4 frames before
rise = e - prev_min
cand = np.where((rise > 9) & (e > -62) & (e > bg + 10))[0]
onsets = []
for c in cand:
    if not onsets or c - onsets[-1] > 10:  # 50 ms refractory
        onsets.append(c)
onsets = np.array(onsets) * h / SR
print(f"\ndetected {len(onsets)} onsets in SFX spot stem")
ok = 0
for label, t in EXPECTED:
    d = onsets - t
    j = np.argmin(np.abs(d))
    hit = abs(d[j]) <= 0.03
    ok += hit
    print(f"  {label:18s} expected {t:6.2f}  nearest onset {onsets[j]:6.3f}  ({d[j] * 1000:+5.0f} ms) "
          f"{'OK' if hit else 'MISS'}")
print(f"{ok}/{len(EXPECTED)} transient cues confirmed within 30 ms")

# slow-attack cues: check the time of maximum band energy instead
full = read(f"{STEMS}/mix_spots.wav").mean(axis=1)
for label, t, lo, hi, win in (("flash whoosh peak (f155)", 155 * F, 300, 8000, (4.75, 5.4)),
                              ("sent swoosh 1 (f368, peak +0.11)", 368 * F + 0.11, 800, 6000, (12.2, 12.6)),
                              ("sent swoosh 2 (f400, peak +0.11)", 400 * F + 0.11, 800, 6000, (13.3, 13.65)),
                              ("ringing tone (f790)", 790 * F, 380, 480, (26.2, 26.8)),
                              ("warm whoosh peak (f1135)", 1135 * F, 300, 8000, (37.2, 37.98)),
                              ("door creak", 1140 * F + 0.1, 500, 2500, (38.09, 38.8)),
                              ("blow (onset f1312 - 0.13)", 1312 * F - 0.13, 300, 3000, (43.45, 44.1))):
    seg = bp(full, lo, hi)[secs(win[0]):secs(win[1])]
    env = ndimage.uniform_filter1d(seg ** 2, secs(0.02))
    tp_ = win[0] + np.argmax(env) / SR
    on = win[0] + np.argmax(env > env.max() * 0.25) / SR
    print(f"  {label:34s} cue {t:6.2f}: energy onset {on:6.3f}, peak {tp_:6.3f}")

# music structure: silence for the buzz, near drop-out for the foster lines, bloom into golden, tail
m = read(f"{STEMS}/mix_music_ducked.wav")
for label, a, b in (("lonely first half", 0.3, 20.5), ("buzz silence", 22.47, 23.55), ("hope build", 24.0, 31.4),
                    ("foster drop-out", 32.3, 36.9), ("golden bloom", 37.9, 44.4), ("end card", 44.5, 46.5),
                    ("last 50 ms", 47.45, 47.5)):
    print(f"  music {label:18s} {a:5.2f}-{b:5.2f}: rms {db(np.sqrt(np.mean(m[secs(a):secs(b)] ** 2))):6.1f} dBFS")
