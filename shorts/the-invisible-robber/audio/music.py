"""Original piano score for "The Wrong Number" (D minor -> F major, ~66 bpm, played freely to the picture).

Piano: additive synthesis per note - inharmonic partials (stiff string, f_n = n f0 sqrt(1 + B n^2)),
hammer-position comb, velocity-dependent brightness, two detuned strings per partial (beating +
two-stage decay), hammer thump/noise attack, damper release, pedal modelled as sustain to the next
chord change. Strings pad: detuned additive saws with slow attack. Room: convolution with a
synthetic frequency-dependent decaying-noise IR.

Writes stems/music.wav (48 kHz stereo float) and stems/music_events.txt.
"""
import numpy as np

from common import (
    N, SR, STEMS, convolve_stereo, fr, gate_env, hp, lp, make_ir, new_track, pan_gains, peak_eq,
    rng, secs, shelf_low, smooth_random, write,
)

R = rng(66)
TRIP = 60 / 66 / 3  # triplet-eighth at 66 bpm (0.303 s)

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


def mel(t0, items, v, octave_double=False):
    for dt, m, d in items:
        add(t0 + dt, m, v, d + 0.12)
        if octave_double:
            add(t0 + dt + 0.012, m - 12, v * 0.7, d + 0.12)


def seg(t0, t1, bass, arp_ms, mel_items, v_arp, v_mel, pad=None, pad_lvl=0.0, octave=False, step=TRIP,
        bass_v=None):
    for b in bass:
        add(t0, b, bass_v if bass_v is not None else v_arp * 1.1, t1 - t0 + 0.1)
    if arp_ms:
        arp(t0 + step, t1, arp_ms, v_arp, step)
    mel(t0, mel_items, v_mel, octave)
    if pad:
        pads.append((t0, t1, pad, pad_lvl))


# ------------------------------------------------------------------ SCORE
# A. Lonely hook 0.25-5.17 (D minor, very sparse)
chord(0.25, [38, 45], 0.34, 3.0, roll=0.15)                          # Dm open fifth
mel(0.0, [(1.05, 74, 0.8), (1.85, 72, 0.6), (2.5, 69, 0.45)], 0.28)  # D C A: the lonely motif
chord(3.0, [34, 41], 0.31, 5.17, roll=0.12)                          # Bbmaj7 (phone)
chord(3.2, [57, 62, 65], 0.2, 5.17, roll=0.07)
add(fr(121) + 0.02, 79, 0.25, 1.0)                                   # 'someone texted back': a questioning
add(fr(121) + 0.32, 81, 0.23, 0.7)                                   # high G-A (Bb6/9 colour)
# Danny's photo 5.17-7.73: tender memory (Fmaj7, high and soft)
chord(fr(155), [41, 48], 0.3, 7.73, roll=0.1)
chord(fr(155) + 0.2, [57, 60, 64], 0.2, 7.73, roll=0.08)
mel(0.0, [(5.6, 81, 0.4), (6.05, 79, 0.35), (6.45, 77, 0.35), (6.9, 76, 0.3), (7.3, 74, 0.4)], 0.27)
pads.append((5.17, 7.73, [53, 57, 60, 64], 0.45))
# B. Every year she sends it 7.73-13.73: one chord per line, sparse
chord(7.73, [38, 50], 0.3, 9.3, roll=0.1)
chord(8.0, [57, 62, 65], 0.19, 9.3, roll=0.07)
mel(0.0, [(8.55, 74, 0.45), (9.0, 72, 0.3)], 0.25)
chord(9.3, [34, 46], 0.3, 10.85, roll=0.1)
chord(9.5, [53, 57, 62], 0.19, 10.85, roll=0.07)
mel(0.0, [(9.95, 77, 0.45), (10.4, 76, 0.4)], 0.25)
chord(10.85, [31, 43], 0.29, fr(368), roll=0.1)                      # Gm7 (typing)
chord(11.05, [53, 58, 62], 0.18, fr(368), roll=0.07)
add(11.65, 74, 0.24, 0.55)
chord(fr(368), [36, 43], 0.28, fr(400), roll=0.1)                    # Csus4 at 'sent' ...
chord(fr(368) + 0.03, [53, 55, 60], 0.17, 12.95, roll=0.06)
add(fr(368) + 0.02, 79, 0.22, 0.6)
add(12.95, 52, 0.16, fr(400) - 12.95)                                # ... -> C
add(fr(400) + 0.02, 69, 0.21, 0.4)                                   # second 'sent'
pads.append((9.3, 13.73, [50, 53, 57], 0.18))
# C. Montage: a low chord on each 'Year' cut
chord(fr(412), [38, 45], 0.32, fr(463), roll=0.08)                   # Year one: Dm
chord(fr(412) + 0.25, [62, 65, 69], 0.17, fr(463), roll=0.08)
chord(fr(463), [34, 41], 0.31, fr(505), roll=0.08)                   # Year two: Bbmaj7
chord(fr(463) + 0.2, [57, 62], 0.17, fr(505), roll=0.08)
chord(fr(505), [31, 38], 0.31, fr(616), roll=0.08)                   # Year three: Gm9, snow
chord(fr(505) + 0.2, [58, 62, 69], 0.17, fr(616), roll=0.09)
mel(0.0, [(17.7, 81, 0.9), (18.55, 79, 0.8), (19.35, 74, 0.6), (19.9, 77, 0.6)], 0.19)
pads.append((16.83, 20.5, [62, 69, 74], 0.3))
chord(fr(616), [33, 40], 0.3, 22.42, roll=0.08)                      # Year four: Asus4, tension
chord(fr(616) + 0.18, [57, 62, 64], 0.17, 22.42, roll=0.08)
add(21.45, 76, 0.16, 0.9)
pads.append((20.53, 22.42, [57, 62, 64], 0.25))
# -- silence: buzz at 22.50, pop at 23.567 --
# D. Hope after 'Thank you, Mom' 23.6-31.5: rising, the arpeggios come in
chord(23.62, [34, 41], 0.33, fr(745), roll=0.1)                      # Bbadd9
chord(23.66, [58, 60, 62, 65], 0.23, fr(745), roll=0.07)
mel(0.0, [(24.38, 77, 0.2), (24.58, 79, 0.25)], 0.27)
pads.append((23.62, 24.83, [53, 58, 62], 0.35))
seg(fr(745), 26.05, [33, 45], [53, 57, 60, 65, 60, 57], [(0.0, 81, 0.75), (0.75, 79, 0.4)], 0.22, 0.31,
    [53, 57, 60, 65], 0.45, step=0.32)                               # F/A, hands shaking
seg(26.05, 26.62, [31, 43], [50, 53, 58, 62], [(0.0, 82, 0.3), (0.3, 81, 0.25)], 0.23, 0.31,
    [50, 53, 58, 62], 0.5, step=0.3)                                 # Gm7 'She called'
seg(26.62, 27.0, [36, 48], [52, 55, 58], [(0.0, 79, 0.35)], 0.23, 0.3, [52, 55, 58, 64], 0.5, step=0.15)  # C7
seg(27.0, 28.5, [29, 41], [48, 53, 57, 60, 57, 53], [(0.02, 81, 0.7), (0.75, 84, 0.7)], 0.26, 0.34,
    [53, 57, 60, 65], 0.6)                                           # F: Leo
seg(28.5, 29.9, [28, 40], [48, 55, 60, 64, 60, 55], [(0.0, 79, 0.7), (0.7, 76, 0.6)], 0.27, 0.34,
    [52, 55, 60, 64], 0.65)                                          # C/E
seg(29.9, 30.7, [26, 38], [50, 53, 57, 60, 57, 53], [(0.0, 77, 0.4), (0.4, 81, 0.4)], 0.28, 0.36,
    [50, 53, 57, 60], 0.7)                                           # Dm7 'I read every message'
seg(30.7, 31.5, [34, 46], [46, 53, 57, 62, 57, 53], [(0.0, 86, 0.75)], 0.29, 0.37,
    [50, 53, 57, 62], 0.75)                                          # Bbmaj7 ... drops out at 31.5
# E. Foster lines 31.5-37.8: almost nothing (a faint held A/D, one far note on 'I just...')
pads.append((31.9, 37.0, [57, 62], 0.1))
add(35.0, 81, 0.12, 1.2)
# rising pickup into golden (37.0-37.83)
pads.append((37.0, 37.83, [53, 57, 60, 65], 0.55))
mel(0.0, [(37.3, 72, 0.25), (37.58, 76, 0.25)], 0.2)
# F. Golden bloom from f1135: F major theme, arpeggios, strings
G = fr(1135)
seg(G, 39.07, [29, 41], [48, 53, 57, 60, 65, 60, 57, 53], [(0.0, 81, 0.6), (0.6, 84, 0.6)], 0.34, 0.44,
    [53, 57, 60, 65], 1.0, step=0.28)                                # F
seg(39.07, 40.17, [28, 40], [48, 55, 60, 64, 67, 64, 60, 55], [(0.0, 79, 0.55), (0.55, 76, 0.55)], 0.34, 0.44,
    [52, 55, 60, 64], 1.0, step=0.28)                                # C/E (dinner)
seg(40.17, 41.25, [26, 38], [50, 57, 60, 65, 69, 65, 60, 57], [(0.0, 77, 0.5), (0.5, 81, 0.55)], 0.35, 0.45,
    [53, 57, 60, 65], 1.05, step=0.28)                               # Dm7 (two cakes)
seg(41.25, 42.33, [34, 46], [46, 53, 57, 62, 65, 62, 57, 53], [(0.0, 86, 0.5), (0.5, 84, 0.55)], 0.36, 0.47,
    [50, 53, 57, 62], 1.1, octave=True, step=0.28)                   # Bbmaj7
seg(42.33, 43.27, [33, 45], [45, 53, 57, 60, 65, 60, 57, 53], [(0.0, 81, 0.45), (0.45, 79, 0.45)], 0.32, 0.42,
    [53, 57, 60, 65], 0.95, octave=True, step=0.28)                  # F/A 'One for Danny'
seg(43.27, 43.9, [31, 43], [50, 53, 58, 62], [(0.0, 82, 0.3), (0.3, 81, 0.3)], 0.32, 0.42,
    [50, 53, 58, 62], 0.95, step=0.28)                               # Gm7 'and one for Leo'
seg(43.9, 44.5, [36, 48], [52, 55, 58, 60], [(0.0, 79, 0.55)], 0.31, 0.4, [52, 55, 58, 64], 0.9, step=0.2)  # C7
# G. End card 44.5-47.5: resolution on Fadd9, a small rising figure, fading
E = 44.5
chord(E, [29, 41, 48], 0.42, 47.6, roll=0.06)
chord(E + 0.13, [57, 60, 67], 0.3, 47.6, roll=0.07)
add(E + 0.01, 69, 0.4, 3.0)
add(E + 0.02, 81, 0.32, 3.0)
for k, (dt, m) in enumerate(((0.7, 72), (1.12, 77), (1.55, 79), (2.0, 81))):
    add(E + dt, m, 0.24 - 0.02 * k, 3.0 - dt)
chord(E + 1.5, [53, 60, 65, 69], 0.18, 47.6, roll=0.09)
pads.append((E, 47.5, [41, 53, 57, 60, 67], 0.85))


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

# structure envelope: silence for the buzz (22.42-23.58), level shaping, tail fade by 47.4
t = np.arange(N) / SR
envm = np.ones(N)
envm *= 1 - gate_env(N, 22.42, 23.58, 0.05, 0.02)
# the sparse lonely first half and the hope build are lifted so they stay clearly audible under the voice
envm *= 1 + (10 ** (5.0 / 20) - 1) * gate_env(N, -1.0, 22.6, 0.01, 0.2)
envm *= 1 + (10 ** (2.0 / 20) - 1) * gate_env(N, 23.5, 32.5, 0.05, 0.8)
fo = np.clip((47.4 - t) / (47.4 - 46.4), 0, 1)
envm *= (0.5 - 0.5 * np.cos(np.pi * fo))
music *= envm[:, None]
music -= music.mean(axis=0)
music /= np.abs(music).max() / 0.7
write(f"{STEMS}/music.wav", music)
with open(f"{STEMS}/music_events.txt", "w") as f:
    for (tt, m, v, d) in sorted(notes):
        f.write(f"{tt:7.3f} midi {m:3d} vel {v:.2f} dur {d:.2f}\n")
print("notes", len(notes), "pads", len(pads), "peak", np.abs(music).max())
