"""Analysis "listen-check" of the final mixes of "The Fake Psychics".

- duration / format via ffprobe, exact sample count (70.8 s = 3,398,400 samples)
- loudness + true peak via ffmpeg ebur128, plus our own BS.1770 integrated loudness and an 8x-oversampled true peak
- DC offset, sample clipping, the voice only resampled (null test against voice.mp3 at the master gain)
- SFX vs voice levels
- onset detection on the SFX spot stem, matched against the cue list (EVENTS in timing.ts)
- slow cues by their energy peaks; the score's comic stops (true silence) and sections
Exits non-zero if a hard spec fails.
"""
import os
import subprocess
import sys

import numpy as np
from scipy import ndimage, signal

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # run with python -I

from common import (  # noqa: E402
    N, PUBLIC_AUDIO, SR, STEMS, bp, db, integrated_lufs, momentary_max, read, secs,
)

F = 1 / 30  # one video frame
EXPECTED = [  # transient spot cues (s); picture events from video/src/alpha/timing.ts (EVENTS)
    ("limo door f40", 40 * F), ("confetti POP f96", 96 * F), ("paper slap f131", 131 * F), ("neon f186", 186 * F),
    ("freeze click f303", 303 * F), ("freeze click f338", 338 * F), ("FUSE POP f590", 590 * F),
    ("stamp 1 f790", 790 * F), ("stamp 2 f805", 805 * F), ("stamp 3 f820", 820 * F), ("stamp 4 f835", 835 * F),
    ("wink ting f880", 880 * F - 0.02), ("chair stop f935", 935 * F), ("card fwip (snap f998)", 998 * F - 0.04),
    ("first type key f1040", 1040 * F), ("carriage bell f1088", 1088 * F), ("bin plonk f1176", 1176 * F - 0.02),
    ("dome tonk f1244", 1244 * F - 0.02), ("1983 thump f1371", 1371 * F), ("flash f1380", 1380 * F),
    ("flash f1391", 1391 * F), ("flash f1412", 1412 * F), ("mic tap f1529", 1529 * F),
    ("BIG HIT f1655", 1655 * F - 0.01), ("FOOLED slam f1750", 1750 * F), ("SPOTLIGHT f1851", 1851 * F - 0.02),
    ("first bulb f2008", 2008 * F),
]
FAIL = []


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


voice = read(f"{STEMS}/mix_voice.wav")[:, 0]
for name in ("mix_music", "mix_nomusic"):
    p = f"{PUBLIC_AUDIO}/{name}.wav"
    x = read(p)
    i, lra, tp = ebur(p)
    own_i = integrated_lufs(x)
    tp8 = db(np.abs(signal.resample_poly(x, 8, 1, axis=0)).max())
    print(f"{name}: {probe(p)} samples={len(x)} ({len(x) / SR:.4f} s)")
    print(f"   ebur128: I={i:.1f} LUFS  LRA={lra:.1f} LU  TP={tp:.1f} dBTP | own: I={own_i:.2f} LUFS, "
          f"TP(8x)={tp8:.2f} dBTP | DC={x.mean(axis=0).round(5)}  sample peak={db(np.abs(x).max()):.2f} dBFS  "
          f"clipped={(np.abs(x) >= 0.9999).sum()}")
    # the voice is only resampled + one gain: estimate that gain where the voice dominates and null it out
    xm = x.mean(axis=1)
    w = np.abs(voice) > 0.2
    g = np.median(xm[w] / voice[w])
    resid = xm - g * voice
    print(f"   voice gain in this mix {db(g):+.2f} dB; residual (music+SFX) / voice energy "
          f"{db(np.sqrt(np.mean(resid ** 2)) / np.sqrt(np.mean((g * voice) ** 2))):+.1f} dB")
    if len(x) != N or x.ndim != 2 or x.shape[1] != 2:
        FAIL.append(f"{name}: length/channels")
    if abs(own_i + 14.0) > 0.1 or abs(i + 14.0) > 0.1:
        FAIL.append(f"{name}: loudness {own_i:.2f}")
    if tp8 > -1.0 or tp > -1.0:
        FAIL.append(f"{name}: true peak {tp8:.2f}")

# ------------------------------------------------------------------ SFX vs voice
vst = read(f"{STEMS}/mix_voice.wav")
spots = read(f"{STEMS}/mix_spots.wav")
beds = read(f"{STEMS}/mix_beds.wav")
Lv = integrated_lufs(vst)
cues = [ln.split() for ln in open(f"{STEMS}/sfx_cues.txt")]
rels = []
for c in cues:
    t = float(c[0])
    seg = spots[secs(max(0, t - 0.05)):secs(t + 1.0)]
    rels.append(momentary_max(seg) - Lv)
rels = np.array(rels)
print(f"\nvoice {Lv:.1f} LUFS (mix level). SFX spot cues, momentary max vs the voice: median {np.median(rels):+.1f} LU, "
      f"loudest 5 {np.sort(rels)[-5:].round(1)} LU; beds integrated {integrated_lufs(beds) - Lv:+.1f} LU; "
      f"all SFX integrated {integrated_lufs(spots + beds) - Lv:+.1f} LU")

# ------------------------------------------------------------------ onset detection on spots stem
s = spots.mean(axis=1)
h = secs(0.005)
nf = len(s) // h
e = db(np.sqrt(np.mean(bp(s, 150, 12000)[:nf * h].reshape(nf, h) ** 2, axis=1)))
bg = np.minimum(ndimage.minimum_filter1d(ndimage.uniform_filter1d(e, 40), 60),
                ndimage.minimum_filter1d(ndimage.uniform_filter1d(e, 20), 30))  # 300 ms or local 150 ms floor
prev_min = np.min([np.concatenate([np.full(k, e[0]), e[:-k]]) for k in range(1, 5)], axis=0)  # 4 frames before
rise = e - prev_min
cand = np.where((rise > 9) & (e > -62) & (e > bg + 8))[0]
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
    print(f"  {label:22s} expected {t:6.3f}  nearest onset {onsets[j]:6.3f}  ({d[j] * 1000:+5.0f} ms) "
          f"{'OK' if hit else 'MISS'}")
print(f"{ok}/{len(EXPECTED)} transient cues confirmed within 30 ms")
if ok < len(EXPECTED):
    FAIL.append("transient cues")

# slow-attack cues: check the time of maximum band energy instead
full = spots.mean(axis=1)
for label, t, lo, hi, win in (("limo engine (f6, peaks ~f16)", 6 * F, 40, 600, (0.1, 1.8)),
                              ("crowd 'ooh' (f80)", 80 * F, 250, 1500, (2.5, 4.0)),
                              ("newspaper spin (f112)", 112 * F, 500, 5000, (3.6, 4.3)),
                              ("door creak (f254)", 254 * F, 250, 2500, (8.4, 9.3)),
                              ("mystic shimmer (f389)", 389 * F, 1000, 4000, (12.8, 15.0)),
                              ("spoon bend (f525)", 525 * F, 400, 4000, (17.4, 18.6)),
                              ("spooky woo (f653)", 653 * F, 400, 900, (21.6, 23.2)),
                              ("chair spin (f902-935)", 902 * F, 400, 3000, (30.0, 31.2)),
                              ("sheet pull (f1100)", 1100 * F, 1500, 6000, (36.6, 37.1)),
                              ("fizzle (f1300)", 1300 * F, 2500, 10000, (43.25, 44.5)),
                              ("sad trombone (f1334)", 1334 * F, 200, 1500, (44.4, 45.1)),
                              ("audience ooh (f1915)", 1915 * F, 250, 1500, (63.7, 65.4)),
                              ("applause (f2008 ->)", 2008 * F, 800, 4000, (66.9, 70.8))):
    seg = bp(full, lo, hi)[secs(win[0]):secs(win[1])]
    env = ndimage.uniform_filter1d(seg ** 2, secs(0.02))
    tp_ = win[0] + np.argmax(env) / SR
    on = win[0] + np.argmax(env > env.max() * 0.1) / SR
    print(f"  {label:30s} cue {t:6.2f}: energy onset {on:6.3f}, peak {tp_:6.3f}")

# music structure: comic stops are true silence; sections play
m = read(f"{STEMS}/mix_music_ducked.wav")
print("\nscore (ducked, at mix level):")
for label, a, b, silent in (("A campus/lab/teens", 0.1, 11.9, False), ("B powers (theremin)", 12.1, 14.9, False),
                            ("C1 spoons", 15.1, 19.6, False), ("STOP fuse f590-610", 20.03, 20.3, True),
                            ("C2 ghosts", 20.4, 24.8, False), ("STOP stunned f745-760", 25.12, 25.3, True),
                            ("C2 years/stamps", 25.4, 28.3, False), ("STOP 'But here's the thing' f852-905", 28.45, 30.1, True),
                            ("D Randi sting + sly groove", 30.2, 33.3, False), ("STOP 'On purpose.'", 33.46, 34.14, True),
                            ("D typing/letter/strict", 34.2, 43.0, False), ("deflate tape stop f1290", 43.0, 43.6, False),
                            ("STOP fizzle -> press f1310-1350", 43.7, 44.98, True), ("E press", 45.05, 52.9, False),
                            ("STOP before 'cheat' f1590-1655", 53.05, 55.14, True), ("F hit + back in", 55.17, 60.9, False),
                            ("STOP f1823-1850", 61.08, 61.64, True), ("F stage/theremin/build", 61.7, 66.9, False),
                            ("G ta-da + tag", 66.95, 70.3, False), ("last 20 ms", 70.78, 70.8, True)):
    r = db(np.sqrt(np.mean(m[secs(a):secs(b)] ** 2)))
    flag = "" if (r < -90) == silent else "  <-- check"
    if flag:
        FAIL.append(f"music {label}")
    print(f"  {label:38s} {a:5.2f}-{b:5.2f}: rms {r:7.1f} dBFS{flag}")

print("\nRESULT:", "PASS" if not FAIL else "FAIL " + "; ".join(FAIL))
sys.exit(1 if FAIL else 0)
