"""Original piano score for "The Same Order Every Friday" (F major, ~70 bpm, rubato to picture).

Piano: additive synthesis per note - inharmonic partials (stiff string, f_n = n f0 sqrt(1 + B n^2)),
hammer-position comb, velocity-dependent brightness, two detuned strings per partial (beating +
two-stage decay), hammer thump/noise attack, damper release, pedal modelled as sustain to the next
chord change. Strings pad: detuned additive saws with slow attack. Room: convolution with a
synthetic frequency-dependent decaying-noise IR.

Writes stems/music.wav (48 kHz stereo float) and stems/music_events.txt.
"""
import numpy as np

from common import (
    N, SR, STEMS, convolve_stereo, gate_env, hp, lp, make_ir, new_track, pan_gains, peak_eq,
    rng, secs, shelf_low, smooth_random, write,
)

R = rng(70)
TRIP = 60 / 70 / 3  # triplet-eighth at 70 bpm (0.2857 s)

notes = []  # (t, midi, vel, dur)
pads = []   # (t0, t1, [midis], level)


def add(t, m, v, dur):
    notes.append((t + R.uniform(-0.006, 0.006), m, float(np.clip(v + R.uniform(-0.03, 0.03), 0.05, 1)), dur))


def chord(t, ms, v, until, roll=0.035):
    for k, m in enumerate(ms):
        add(t + k * roll, m, v * (0.92 if k else 1.0), until - t - k * roll)


def arp(t0, t1, ms, v, step=TRIP, start=0):
    """Pedalled arpeggio: each note sustains until the segment end (pedal change)."""
    t = t0
    k = start
    while t < t1 - 0.05:
        acc = 1.0 if k % len(ms) == 0 else 0.86
        add(t, ms[k % len(ms)], v * acc, t1 - t + 0.08)
        t += step
        k += 1


def mel(t0, items, v, octave_double=False, until=None):
    for dt, m, d in items:
        add(t0 + dt, m, v, d + 0.12)
        if octave_double:
            add(t0 + dt + 0.012, m - 12, v * 0.7, d + 0.12)


def seg(t0, t1, bass, arp_ms, mel_items, v_arp, v_mel, pad=None, pad_lvl=0.0, octave=False, step=TRIP,
        bass_v=None):
    for b in (bass if isinstance(bass, (list, tuple)) else [bass]):
        add(t0, b, bass_v if bass_v is not None else v_arp * 1.1, t1 - t0 + 0.1)
    if arp_ms:
        arp(t0 + step, t1, arp_ms, v_arp, step)
    mel(t0, mel_items, v_mel, octave)
    if pad:
        pads.append((t0, t1, pad, pad_lvl))


# ------------------------------------------------------------------ SCORE
# Intro 0-7.7: soft, sparse (rain, scooter, knock, door)
chord(0.30, [41, 48], 0.4, 4.75, roll=0.15)
mel(0.0, [(0.95, 69, 3.8), (1.8, 72, 2.9), (2.62, 67, 2.1), (3.42, 65, 1.3)], 0.36)
# door opens 4.70: Bbmaj9 warmth
chord(4.72, [34, 41], 0.4, 6.45, roll=0.12)
chord(4.92, [57, 60, 62], 0.28, 6.45, roll=0.06)
mel(0.0, [(5.3, 74, 1.1), (5.95, 72, 0.5)], 0.36)
# 6.45 Csus4 -> C, pickup into theme
chord(6.45, [36, 43], 0.38, 7.72, roll=0.12)
chord(6.6, [53, 55, 60], 0.26, 7.05)
chord(7.05, [52, 55, 60], 0.26, 7.72)
mel(0.0, [(7.3, 67, 0.4)], 0.34)

# Theme 7.7-16.67: arpeggiated, melody "A C | G E | F A | D C | A C | Bb A | G"
TH = 0.36
ML = 0.42
seg(7.70, 9.40, [29, 41], [48, 53, 57, 60, 57, 53], [(0, 69, 0.85), (0.86, 72, 0.84)], TH, ML, [53, 57, 60, 65], 1.0)
seg(9.40, 11.33, [28, 40], [48, 55, 60, 64, 60, 55], [(0, 67, 1.0), (1.0, 64, 0.93)], TH, ML, [52, 55, 60, 67], 1.0)
seg(11.33, 12.07, [26, 38], [45, 50, 53, 57, 53, 50], [(0, 65, 0.37), (0.37, 69, 0.37)], TH, ML, [50, 53, 57, 65], 1.0)
seg(12.07, 13.77, [34, 46], [46, 53, 57, 62, 57, 53], [(0, 74, 0.85), (0.85, 72, 0.85)], TH, ML, [50, 53, 57, 62], 1.0)
seg(13.77, 15.10, [33, 45], [45, 48, 53, 60, 53, 48], [(0, 69, 0.66), (0.66, 72, 0.67)], TH, ML, [48, 53, 57, 60], 1.0)
seg(15.10, 16.00, [31, 43], [43, 50, 53, 58, 53, 50], [(0, 70, 0.45), (0.45, 69, 0.45)], TH, ML, [50, 53, 58, 62], 1.0)
seg(16.00, 16.67, [36, 48], [43, 48, 52, 58, 52, 48], [(0, 67, 0.67)], TH, ML, [52, 55, 58, 64], 1.0)
# Shop 16.67-18.4: thinning, unresolved, then hard stop at 18.4
seg(16.67, 17.60, [34, 46], [53, 57, 62, 65], [(0, 74, 0.9)], 0.28, 0.33, [50, 53, 57, 62], 0.8, step=0.43)
seg(17.60, 18.60, [31, 43], [], [(0.0, 69, 0.8)], 0.25, 0.27, [50, 55, 58, 62], 0.7)
chord(17.62, [58, 62], 0.2, 18.6)

# Sad 19.67-25.0: sparse low notes
chord(19.95, [38, 45], 0.34, 21.6, roll=0.08)
add(20.95, 53, 0.2, 0.9)
chord(21.6, [34, 41], 0.32, 22.85, roll=0.08)
add(22.25, 50, 0.18, 0.7)
chord(22.85, [31, 38], 0.32, 24.1, roll=0.08)
add(23.55, 58, 0.18, 0.6)
chord(24.1, [33, 40, 45], 0.31, 25.02, roll=0.08)
add(24.55, 61, 0.16, 0.5)  # C# - the A major colour before the flashback

# Flashback 25.0-26.67: tender theme, high and soft
seg(25.00, 25.85, [41], [65, 69, 72, 77], [(0, 81, 0.42), (0.43, 84, 0.42)], 0.24, 0.3, [57, 60, 65], 0.5)
seg(25.85, 26.67, [40], [64, 67, 72, 76], [(0, 79, 0.82)], 0.24, 0.3, [55, 60, 64], 0.5)

# Build 26.67-36.67
seg(26.67, 28.24, [26, 38], [50, 53, 57, 60, 57, 53], [(0.1, 65, 0.7), (0.8, 69, 0.77)], 0.27, 0.32, None)
seg(28.24, 29.10, [34, 46], [46, 53, 57, 62, 57, 53], [(0, 74, 0.43), (0.43, 72, 0.43)], 0.3, 0.35, [50, 53, 57, 62], 0.45)
seg(29.10, 30.00, [31, 43], [43, 50, 53, 58, 53, 50], [(0, 70, 0.45), (0.45, 69, 0.45)], 0.31, 0.36, [50, 53, 58, 62], 0.55)
seg(30.00, 31.55, [29, 41], [48, 53, 57, 60, 65, 60, 57, 53], [(0.24, 72, 0.65), (0.9, 77, 0.65)], 0.33, 0.4,
    [53, 57, 60, 65], 0.65)
seg(31.55, 32.50, [28, 40], [48, 55, 60, 64, 67, 64, 60, 55], [(0, 79, 0.47), (0.47, 76, 0.48)], 0.35, 0.43,
    [52, 55, 60, 64], 0.75)
seg(32.50, 33.30, [26, 38], [50, 57, 60, 65, 69, 65, 60, 57], [(0, 77, 0.4), (0.4, 81, 0.4)], 0.37, 0.46,
    [53, 57, 60, 65], 0.85)
seg(33.30, 33.93, [34, 46], [46, 53, 58, 62, 65, 62, 58, 53], [(0, 74, 0.63)], 0.4, 0.5, [53, 58, 62, 65], 0.95)
# Peak 33.93-36.67 "Thank you for 156 Fridays"
seg(33.93, 34.90, [33, 45], [45, 53, 57, 60, 65, 60, 57, 53], [(0, 81, 0.48), (0.48, 84, 0.49)], 0.45, 0.6,
    [53, 57, 60, 65, 69], 1.15, octave=True)
seg(34.90, 35.80, [34, 41], [46, 53, 57, 60, 62, 60, 57, 53], [(0, 86, 0.45), (0.45, 84, 0.45)], 0.45, 0.6,
    [53, 57, 60, 62, 69], 1.2, octave=True)
seg(35.80, 36.67, [36, 43], [48, 55, 58, 60, 65, 60, 58, 55], [(0, 79, 0.87)], 0.43, 0.56,
    [55, 58, 60, 65], 1.1, octave=True)
# Memory 36.67-38.83
seg(36.67, 37.75, [26, 38], [50, 57, 60, 64, 65, 64, 60, 57], [(0, 77, 0.54), (0.54, 76, 0.54)], 0.4, 0.5,
    [53, 57, 60, 64], 1.0, octave=True)
seg(37.75, 38.83, [34, 46], [46, 53, 57, 62, 65, 62, 57, 53], [(0, 74, 0.54), (0.54, 72, 0.54)], 0.38, 0.47,
    [50, 53, 57, 62], 0.9, octave=True)
# Final 38.83-42.5: warm resolution, held Fadd9, fading out
chord(38.85, [29, 41, 48], 0.42, 42.6, roll=0.06)
chord(38.98, [57, 60, 67], 0.3, 42.6, roll=0.07)
add(38.86, 69, 0.42, 3.7)
add(38.87, 81, 0.3, 3.7)
for k, (dt, m) in enumerate(((0.75, 72), (1.2, 77), (1.65, 79), (2.15, 81))):
    add(38.85 + dt, m, 0.24 - 0.02 * k, 3.6 - dt)
chord(40.55, [53, 60, 65, 69], 0.2, 42.6, roll=0.09)
pads.append((38.83, 42.5, [41, 53, 57, 60, 67], 0.9))


# ------------------------------------------------------------------ PIANO SYNTH
def piano_note(m, vel, dur, seed):
    r = rng(seed)
    f0 = 440.0 * 2 ** ((m - 69) / 12)
    B = float(np.clip(0.00018 * 2 ** ((m - 60) / 13), 4e-5, 3e-3))
    t60 = float(np.clip(9.0 * 2 ** (-(m - 60) / 20), 1.6, 22))
    tau1 = t60 / 6.91
    damped = m < 89
    rel_tau = 0.09 + 0.002 * max(0, 60 - m)
    length = min(dur + 6 * rel_tau, t60 * 1.1) if damped else t60
    length = max(length, 0.15)
    n = secs(length)
    t = np.arange(n, dtype=np.float64) / SR
    out = np.zeros(n)
    bright = 0.35 + 0.65 * vel
    fc = (900 + 5200 * bright ** 1.5) * (1 + 0.4 * max(0, (m - 60) / 24))
    x0 = 1 / 7.6 + r.uniform(-0.004, 0.004)
    nmax = 40
    for k in range(1, nmax + 1):
        fk = k * f0 * np.sqrt(1 + B * k * k)
        if fk > 11000:
            break
        a = (1 / k ** (0.75 + 0.6 * (1 - vel))) * abs(np.sin(np.pi * k * x0)) * np.exp(-fk / fc) * (fk / (fk + 140)) ** 1.6
        if a < 1e-4:
            continue
        tk = tau1 / (1 + (fk / 1100) ** 1.25 * 1.3)
        life = min(n, secs(tk * 1.25 * 7))
        tt = t[:life]
        det = r.uniform(0.3, 1.6) * 1e-3 * 0.58  # ~0.3-1.6 cents per string
        ph1, ph2 = r.uniform(0, 2 * np.pi, 2)
        s = (0.62 * np.exp(-tt / (0.32 * tk)) * np.sin(2 * np.pi * fk * (1 + det) * tt + ph1) +
             0.38 * np.exp(-tt / (1.25 * tk)) * np.sin(2 * np.pi * fk * (1 - det) * tt + ph2))
        out[:life] += a * s
    # attack shaping (hammer contact ~1-4 ms)
    att = 0.004 - 0.0028 * vel
    out *= np.clip(t / att, 0, 1) ** 1.5
    # hammer noise + soundboard knock
    hn = secs(0.05)
    hz = r.standard_normal(hn) * np.exp(-np.arange(hn) / SR / 0.006)
    hz = lp(hz, min(2500 + 3000 * vel, 0.4 * SR)) * 0.02 * vel
    th = np.arange(hn) / SR
    knock = (np.sin(2 * np.pi * 110 * th) * 0.6 + np.sin(2 * np.pi * 240 * th) * 0.3) * np.exp(-th / 0.018) * 0.03 * vel
    out[:hn] += (hz + knock)[:min(hn, n)] if n >= hn else 0
    # damper
    if damped:
        rel = t > dur
        out[rel] *= np.exp(-(t[rel] - dur) / rel_tau)
    # fade tail
    fo = min(secs(0.03), n // 2)
    out[-fo:] *= np.linspace(1, 0, fo)
    amp = (0.12 + vel) ** 1.7
    return out * amp * 0.25


# ------------------------------------------------------------------ STRINGS PAD
def pad_voice(m, t0, t1, level, seed):
    r = rng(seed)
    f0 = 440.0 * 2 ** ((m - 69) / 12)
    att, rel = 0.9, 1.1
    dur = t1 - t0 + rel
    n = secs(dur)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for v, dc in enumerate((-7, 0, 6.5)):
        f = f0 * 2 ** (dc / 1200)
        vib = 1 + 0.0018 * np.sin(2 * np.pi * (4.8 + 0.3 * v) * t + r.uniform(0, 6.28)) * np.clip(t / 1.5, 0, 1)
        ph = 2 * np.pi * np.cumsum(f * vib) / SR + r.uniform(0, 6.28)
        for k in range(1, 30):
            if k * f > 3500:
                break
            out += np.sin(k * ph) / k * np.exp(-k * f / 2200)
    env = np.clip(t / att, 0, 1) ** 2 * np.clip((t1 - t0 + rel - t) / rel, 0, 1)
    env = np.minimum(env, 1)
    env *= 1 + 0.08 * smooth_random(n, 0.7, seed + 1)
    return out * env * level


# ------------------------------------------------------------------ RENDER
piano = new_track()
for i, (t, m, v, d) in enumerate(sorted(notes)):
    x = piano_note(m, v, max(d, 0.05), 1000 + i)
    i0 = secs(t)
    if i0 >= N:
        continue
    k = min(len(x), N - i0)
    gl, gr = pan_gains(np.clip((m - 60) / 48 * 0.6, -0.35, 0.35))
    piano[i0:i0 + k, 0] += x[:k] * gl
    piano[i0:i0 + k, 1] += x[:k] * gr

strings = new_track()
for j, (t0, t1, ms, lvl) in enumerate(pads):
    for k, m in enumerate(ms):
        x = pad_voice(m, t0, t1, lvl, 5000 + j * 10 + k)
        i0 = secs(t0)
        kk = min(len(x), N - i0)
        p = -0.5 + k / max(1, len(ms) - 1)
        gl, gr = pan_gains(p * 0.7)
        strings[i0:i0 + kk, 0] += x[:kk] * gl
        strings[i0:i0 + kk, 1] += x[:kk] * gr
strings = lp(hp(strings, 120), 2600)
strings = peak_eq(strings, 900, -2, 0.8)

# piano tone: tame low-mid mud, gentle air roll-off
piano = peak_eq(piano, 280, -2.0, 0.9)
piano = shelf_low(piano, 90, -2.0)
piano = lp(piano, 9500)

ir = make_ir(rt60=2.3, seed=77, predelay=0.018, bright=7500, width=1.0)
wet_p = convolve_stereo(piano, ir)
wet_s = convolve_stereo(strings, ir)
sp = 0.0045  # pad level vs piano (light, ~8 dB under the piano)
music = piano * 0.85 + wet_p * 0.17 + strings * sp * 0.65 + wet_s * sp * 0.55

# structure envelope: sharp stop at 18.40, silence until 19.80, fade out by 42.45
t = np.arange(N) / SR
envm = np.ones(N)
envm *= 1 - gate_env(N, 18.40, 19.80, 0.03, 0.02)
# keep the emotional peak under the longest phrases slightly lower so the words stay on top
envm *= 1 - (1 - 10 ** (-2.5 / 20)) * gate_env(N, 33.75, 38.65, 0.6, 0.6)
fo = np.clip((42.45 - t) / (42.45 - 40.9), 0, 1)
envm *= (0.5 - 0.5 * np.cos(np.pi * fo))
music *= envm[:, None]
music -= music.mean(axis=0)
music /= np.abs(music).max() / 0.7
write(f"{STEMS}/music.wav", music)
with open(f"{STEMS}/music_events.txt", "w") as f:
    for (tt, m, v, d) in sorted(notes):
        f.write(f"{tt:7.3f} midi {m:3d} vel {v:.2f} dur {d:.2f}\n")
print("notes", len(notes), "pads", len(pads), "peak", np.abs(music).max())
