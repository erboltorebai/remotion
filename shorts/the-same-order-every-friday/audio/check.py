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

EXPECTED = [
    ("step 1", 1.63), ("step 2", 1.93), ("step 3", 2.23), ("step 4", 2.53),
    ("step 5", 2.83), ("knock 1a", 3.85), ("knock 1b", 3.975), ("knock 2a", 4.15), ("knock 2b", 4.275),
    ("latch (bolt)", 4.695), ("plate clink", 9.60), ("plate clink", 11.35), ("clock tick", 16.80),
    ("clock tick", 17.80), ("clock tick (loud)", 18.80), ("run step", 19.82), ("run step", 20.03),
    ("run step", 20.24), ("run step", 20.44), ("run stop", 20.60), ("envelope", 21.58),
    ("letter unfold", 22.82), ("letter unfold", 23.10), ("tick", 26.80),
    ("tick", 27.80), ("tick", 28.80), ("tick", 29.80), ("receiver lift", 30.12), ("dial click", 30.85),
    ("dial click", 31.45), ("dial click", 32.05), ("dial click", 32.45), ("soft knock", 33.30),
    ("soft knock", 33.43), ("knock", 39.30), ("knock", 39.425), ("door latch", 39.90),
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
bg = ndimage.minimum_filter1d(ndimage.uniform_filter1d(e, 40), 60)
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
for label, t, lo, hi, win in (("brake squeak", 1.30, 2200, 2700, (1.2, 1.7)),
                              ("flashback whoosh peak", 25.0, 300, 8000, (24.3, 25.6)),
                              ("door creak", 4.75, 500, 2500, (4.7, 5.4))):
    seg = bp(full, lo, hi)[secs(win[0]):secs(win[1])]
    env = ndimage.uniform_filter1d(seg ** 2, secs(0.02))
    tp_ = win[0] + np.argmax(env) / SR
    on = win[0] + np.argmax(env > env.max() * 0.25) / SR
    print(f"  {label:22s} cue {t:6.2f}: energy onset {on:6.3f}, peak {tp_:6.3f}")

# music hard stop at 18.40 and silence until 19.67
m = read(f"{STEMS}/mix_music_ducked.wav")
for a, b in ((18.0, 18.38), (18.45, 19.67), (19.9, 20.5)):
    print(f"  music rms {a:5.2f}-{b:5.2f}: {db(np.sqrt(np.mean(m[secs(a):secs(b)] ** 2))):6.1f} dBFS")
