"""Synthesized SFX + ambience beds for "Hello, Petey".

Writes:
  stems/sfx_beds.wav   continuous ambiences (crusade hall crowd, backstage, TV studio, press room, empty hall ...)
  stems/sfx_spots.wav  discrete events (spot thunks, shimmer, whooshes, clicks, stamps, scanner, squelch, TV pops ...)
  stems/sfx.wav        sum of both
  stems/sfx_cues.txt   every spot with its time, frame and level
All 48 kHz stereo float. Every level is given relative to the voice ("rel", in LU): spots by their momentary
(400 ms) maximum, beds by their integrated loudness, against common.REF_LUFS (mix.py maps REF -> voice).
Frame numbers (30 fps) come from video/src/petey/timing.ts (EVENTS); word times from words.json.
Hits tied to a word are placed 1 frame before the word starts.
"""
import numpy as np
from scipy import signal as sg

from common import (
    EVENTS, REF_LUFS, SR, STEMS, WORDS, as_stereo, bell, bp, brown, choir, convolve_stereo, env_points, expdecay,
    fades, fr, hp, integrated_lufs, lp, make_ir, momentary_max, new_track, pan_gains, pink, resonator, rng, secs,
    smooth_random, stereo_widen, t_axis, undb, white, write, VOWELS, mtof,
)
from common import place as _place

beds = new_track()
spots = new_track()
CUES = []  # (t, rel, label)
E = {k: fr(v) for k, v in EVENTS.items()}  # seconds
F1 = fr(1)  # one frame

IR_HALL = make_ir(rt60=2.4, seed=15, bright=7000, width=1.0)      # the crusade arena
IR_EMPTY = make_ir(rt60=3.2, seed=14, bright=5500, width=1.0)     # the same hall, empty
IR_BACK = make_ir(rt60=0.6, seed=12, bright=5000, width=0.7)      # backstage behind the velvet
IR_STUDIO = make_ir(rt60=0.5, seed=16, bright=6500, width=0.8)    # TV studio / press room
IR_SMALL = make_ir(rt60=0.3, seed=17, bright=7000, width=0.5)


def word(w, after=0.0):
    """Start time (s) of the first word `w` at or after `after`."""
    return next(s for x, s, e in WORDS if x.strip(".,?!").lower() == w.lower() and s >= after)


# ------------------------------------------------------------------ placement helpers
def pan_st(x, pan):
    if x.ndim == 1:
        gl, gr = pan_gains(pan)
        return np.stack([x * gl, x * gr], axis=1)
    if pan == 0.0:
        return x
    th = (pan + 1) * np.pi / 4
    return x * np.array([np.cos(th), np.sin(th)]) * np.sqrt(2)


def put(sig, t, rel, label, pan=0.0, fin=0.002, fout=0.01, log=True):
    """Spot event at t (s), scaled so its momentary max loudness is `rel` LU relative to the voice."""
    s = pan_st(fades(sig, fin, fout), pan)
    g = undb(REF_LUFS + rel - momentary_max(s))
    if log:
        CUES.append((t, rel, label))
    _place(spots, s, t, g, 0.0, 0.0, 0.0)


def bed(sig, t, rel, env=None, fin=0.02, fout=0.05):
    """Ambience segment at t (s): integrated loudness of the full-level signal = `rel` LU vs voice.
    env: list of (time_s, linear gain) relative to segment start."""
    s = as_stereo(sig)
    g = undb(REF_LUFS + rel - integrated_lufs(s))
    if env is not None:
        s = s * env_points(len(s), env)[:, None]
    _place(beds, s, t, g, 0.0, fin, fout)


def with_space(x, ir, wet):
    dry = as_stereo(x)
    padded = np.concatenate([dry, np.zeros((len(ir), 2))])
    return padded * (1 - wet * 0.5) + convolve_stereo(padded, ir) * wet


def modes(freqs, amps, taus, length, seed, detune=0.02):
    r = rng(seed)
    t = t_axis(secs(length))
    out = np.zeros_like(t)
    for f, a, tau in zip(freqs, amps, taus):
        out += a * np.sin(2 * np.pi * f * (1 + r.uniform(-detune, detune)) * t + r.uniform(0, 2 * np.pi)) * np.exp(-t / tau)
    return out


def burst(length, lo, hi, tau, seed):
    n = secs(length)
    return bp(white(n, seed), lo, hi) * expdecay(n, tau)


def resonator_tv(x, f_arr, q, block=256):
    """Resonator with a time-varying centre frequency (block-wise, state carried)."""
    out = np.zeros_like(x)
    zi = np.zeros(2)
    for i in range(0, len(x), block):
        b, a = sg.iirpeak(float(np.clip(f_arr[i], 30, SR * 0.45)), q, fs=SR)
        out[i:i + block], zi = sg.lfilter(b, a, x[i:i + block], zi=zi)
    return out


def thump(seed, f_hi=85, f_lo=48, tau=0.18, L=1.0):
    n = secs(L)
    t = t_axis(n)
    f = f_lo + (f_hi - f_lo) * np.exp(-t / 0.04)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / tau)
    x += lp(white(n, seed), 900) * np.exp(-t / 0.025) * 0.35
    x += bp(white(n, seed + 1), 2000, 6000) * np.exp(-t / 0.012) * 0.08
    return x * np.clip(t / 0.002, 0, 1)


def mono_click(seed, f=(1350, 2650, 4100), v=1.0, L=0.12, noise=0.9):
    """Small hard plastic / metal click."""
    x = modes(list(f), [1, 0.6, 0.35][:len(f)], [0.012, 0.008, 0.005][:len(f)], L, seed, 0.05)
    x += burst(L, 1500, 8000, 0.0015, seed + 1) * noise
    return x * np.clip(t_axis(secs(L)) / 0.0004, 0, 1) * v


# ================================================================== CROWD GENERATORS
def murmur(dur, seed, f0=(110, 240), voices=6, gap=(0.3, 1.4), laugh_p=0.1):
    """Indistinct crowd chatter: formant-filtered glottal syllables (dry, mono-ish sum, panned voices)."""
    n = secs(dur)
    r = rng(seed)
    out = np.zeros((n, 2))
    for c in range(voices):
        f0a = np.zeros(n)
        amp = np.zeros(n)
        base = r.uniform(*f0)
        tc = r.uniform(0.0, 0.9)
        while tc < dur - 0.5:
            laugh = r.uniform() < laugh_p
            for k in range(int(r.integers(2, 6))):
                L = r.uniform(0.08, 0.12) if laugh else r.uniform(0.11, 0.22)
                i0, i1 = secs(tc), min(n, secs(tc + L))
                if i1 - i0 < secs(0.03):
                    break
                tt = t_axis(i1 - i0)
                f0a[i0:i1] = base * (r.uniform(1.2, 1.4) if laugh else r.uniform(0.9, 1.2)) * (1 - 0.1 * tt / L)
                amp[i0:i1] = np.sin(np.pi * tt / L) ** 0.7
                tc += L + r.uniform(0.04, 0.1)
            tc += r.uniform(*gap)
        f0a = np.where(f0a > 0, f0a, base)
        ph = np.cumsum(f0a) / SR
        src = sum(np.sin(2 * np.pi * k * ph) / k ** 1.3 for k in range(1, 12)) * amp
        F1_, F2_, F3_ = r.uniform(600, 950), r.uniform(1300, 1900), r.uniform(2500, 3100)
        x = resonator(src, F1_, 5) + 0.6 * resonator(src, F2_, 7) + 0.3 * resonator(src, F3_, 9)
        gl, gr = pan_gains(r.uniform(-0.8, 0.8))
        out += np.stack([x * gl, x * gr], axis=1) * r.uniform(0.6, 1.0)
    return lp(hp(out, 180), 3500, 2)


def babble(dur, seed, vowel_drift=1.0):
    """Big-crowd wash: pink noise through drifting vowel formants, stereo, syllabic flutter."""
    n = secs(dur)
    out = np.zeros((n, 2))
    for ch in range(2):
        src = pink(n, seed + ch) * (0.7 + 0.3 * np.abs(smooth_random(n, 6, seed + 10 + ch)))
        f1 = 600 + 150 * smooth_random(n, 0.8 * vowel_drift, seed + 20 + ch)
        f2 = 1400 + 400 * smooth_random(n, 0.6 * vowel_drift, seed + 30 + ch)
        out[:, ch] = resonator_tv(src, f1, 3, 1024) + 0.6 * resonator_tv(src, f2, 4, 1024) + 0.15 * bp(src, 2500, 4500)
    return out / np.abs(out).max()


def applause(dur, seed, rate=250.0, shape=None):
    """Many people clapping: sparse impulses (rate claps/s) convolved with a few hand 'kernels', stereo."""
    n = secs(dur)
    r = rng(seed)
    env = env_points(n, shape) if shape else np.ones(n)
    out = np.zeros((n, 2))
    for ch in range(2):
        for h, (lo, hi) in enumerate(((700, 2200), (1000, 3200), (1500, 4500))):
            cnt = int(rate * dur / 3)
            imp = np.zeros(n)
            idx = r.integers(0, n, cnt)
            np.add.at(imp, idx, r.lognormal(0, 0.45, cnt))
            imp *= env
            k = secs(0.012)
            ker = bp(r.standard_normal(k), lo, hi) * np.exp(-t_axis(k) / 0.0025)
            out[:, ch] += sg.oaconvolve(imp, ker)[:n]
    return out / (np.abs(out).max() + 1e-9)


def whoops(dur, seed, count=30, f0=(220, 420), shape=None):
    """Crowd cheers: individual 'woo!' / 'yeah!' voices gliding up, scattered in time and space."""
    n = secs(dur)
    r = rng(seed)
    out = np.zeros((n, 2))
    env = env_points(n, shape) if shape else np.ones(n)
    for c in range(count):
        L = r.uniform(0.35, 1.0)
        m = secs(L)
        tt = t_axis(m)
        st = r.uniform(0, max(dur - L, 0.01))
        base = r.uniform(*f0)
        up = r.uniform(1.25, 1.8)
        f = base * np.interp(tt, [0, L * 0.35, L], [1.0, up, up * 0.85]) * (1 + 0.01 * np.sin(2 * np.pi * 6 * tt))
        ph = np.cumsum(f) / SR
        src = sum(np.sin(2 * np.pi * k * ph) / k for k in range(1, 9))
        vow = "u" if r.uniform() < 0.5 else "a"
        F = (330, 800) if vow == "u" else (750, 1150)
        x = resonator(src, F[0], 4) + 0.5 * resonator(src, F[1], 6)
        x *= np.sin(np.pi * np.clip(tt / L, 0, 1)) ** 0.6
        i = secs(st)
        g = env[min(i, n - 1)] * r.uniform(0.4, 1.0)
        gl, gr = pan_gains(r.uniform(-0.9, 0.9))
        k_ = min(m, n - i)
        out[i:i + k_, 0] += x[:k_] * gl * g
        out[i:i + k_, 1] += x[:k_] * gr * g
    return out / (np.abs(out).max() + 1e-9)


def crowd_vowel(dur, seed, voices=16, vowel="o", f0=(150, 300), contour=((0, 1.0), (0.3, 1.25), (1.0, 0.95)),
                breath=0.3, inhale=0.0):
    """A crowd reacting together: 'oh!' gasps / 'oooh' (each voice its own pitch, timing and contour)."""
    n = secs(dur)
    r = rng(seed)
    out = np.zeros((n, 2))
    tt = t_axis(n)
    for v in range(voices):
        d = r.uniform(0, 0.08 * dur)
        base = r.uniform(*f0)
        ts = np.array([c[0] for c in contour]) * dur
        f = base * np.interp(tt - d, ts, [c[1] for c in contour]) * (1 + 0.012 * np.sin(2 * np.pi * r.uniform(4, 6) * tt))
        ph = np.cumsum(f) / SR
        src = sum(np.sin(2 * np.pi * k * ph + r.uniform(0, 6)) / k ** 1.2 for k in range(1, 10))
        src += breath * bp(r.standard_normal(n), 800, 4000)
        e = np.clip((tt - d) / 0.06, 0, 1) * np.clip((dur - tt) / (0.45 * dur), 0, 1) ** 1.3
        gl, gr = pan_gains(r.uniform(-0.9, 0.9))
        out[:, 0] += src * e * gl
        out[:, 1] += src * e * gr
    y = np.zeros_like(out)
    for f_, a, bw in VOWELS[vowel]:
        y += resonator(out, f_, f_ / bw) * a
    if inhale:  # the sharp intake of breath that starts a gasp
        m = secs(0.18)
        y[:m] += bp(rng(seed + 9).standard_normal((m, 2)), 900, 5000) * np.sin(np.pi * t_axis(m) / 0.18)[:, None] * inhale * np.abs(y).max()
    return y / (np.abs(y).max() + 1e-9)


# ================================================================== SPOT GENERATORS
def whoosh(dur, seed, f0=500, f1=3000, peak=0.6, q=1.5, air=0.3):
    """Air whoosh: noise through a swept resonant band, bell-shaped swell (peak = fraction of dur)."""
    n = secs(dur)
    t = t_axis(n)
    src = pink(n, seed)
    fc = f0 * (f1 / f0) ** np.clip(t / dur, 0, 1)
    x = resonator_tv(src, fc, q) + air * bp(white(n, seed + 1), 2000, 9000)
    env = np.where(t < peak * dur, (t / (peak * dur)) ** 2, np.exp(-(t - peak * dur) / (0.25 * dur)))
    return stereo_widen(x * env, seed, 0.6)


def spot_thunk(seed, hum=0.5):
    """Follow-spot opening: heavy iris/shutter KA-THUNK, a low body whomp, the arc lamp swelling in."""
    L = 1.4
    n = secs(L)
    t = t_axis(n)
    k1 = modes([150, 340, 780, 1600], [1, 0.7, 0.4, 0.2], [0.05, 0.035, 0.02, 0.01], L, seed) + burst(L, 500, 5000, 0.004, seed + 1) * 0.8
    k2 = np.zeros(n)
    i = secs(0.045)
    k2[i:] = (modes([100, 250, 620], [1, 0.6, 0.3], [0.08, 0.05, 0.03], L, seed + 2) + burst(L, 300, 3000, 0.006, seed + 3) * 0.6)[:n - i]
    whomp = thump(seed + 4, 110, 50, 0.15, L) * 0.7
    arc = (bp(white(n, seed + 5), 2000, 7000) * 0.02 + np.sin(2 * np.pi * 120 * t) * 0.05) * np.clip((t - 0.04) / 0.3, 0, 1) * hum
    return with_space(k1 + k2 * 1.2 + whomp + arc * np.exp(-t / 0.8), IR_HALL, 0.35)


def spotlight_clunk(seed, ir):
    """Big theatre lamp on: relay KA-CHUNK and the filament hum swelling in."""
    L = 1.8
    n = secs(L)
    t = t_axis(n)
    k1 = modes([140, 330, 760, 1500], [1, 0.7, 0.4, 0.2], [0.05, 0.035, 0.02, 0.01], L, seed) + burst(L, 500, 5000, 0.004, seed + 1) * 0.8
    k2 = np.zeros(n)
    i = secs(0.06)
    k2[i:] = (modes([95, 240, 600], [1, 0.6, 0.3], [0.08, 0.05, 0.03], L, seed + 2) + burst(L, 300, 3000, 0.006, seed + 3) * 0.6)[:n - i]
    hum = (np.sin(2 * np.pi * 120 * t) + 0.4 * np.sin(2 * np.pi * 240 * t)) * np.clip((t - 0.05) / 0.4, 0, 1) * 0.08
    return with_space(k1 + k2 * 1.2 + hum, ir, 0.4)


def breaker_clunk(seed, pitch=1.0):
    """Stage-light bank switched off: a big contactor CLUNK + the lamps' filament 'tink' + empty-hall tail."""
    L = 1.2
    n = secs(L)
    t = t_axis(n)
    x = modes([120 * pitch, 290 * pitch, 640 * pitch, 1400 * pitch], [1, 0.8, 0.45, 0.25], [0.06, 0.04, 0.025, 0.012], L, seed)
    x += burst(L, 400, 4500, 0.005, seed + 1) * 0.9 + thump(seed + 2, 95 * pitch, 45, 0.12, L) * 0.8
    tink = np.zeros(n)
    i = secs(0.09)
    tink[i:] = modes([2900, 4400], [0.15, 0.08], [0.05, 0.03], L - 0.09, seed + 3)[:n - i]
    return with_space(x + tink, IR_EMPTY, 0.35)


def shimmer(dur, seed, notes=(88, 95, 100, 103, 107)):
    """Mystic shimmer: high glassy sines fading in with tremolo and a slow upward drift, plus air."""
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    x = np.zeros(n)
    for k, m in enumerate(notes):
        f = mtof(m) * (1 + 0.004 * t / dur)
        x += np.sin(2 * np.pi * f * t + r.uniform(0, 6)) * (0.6 + 0.4 * np.sin(2 * np.pi * r.uniform(5, 9) * t)) / (1 + 0.3 * k)
    x += bp(pink(n, seed + 1), 5000, 12000) * 0.25
    x *= np.clip(t / (0.35 * dur), 0, 1) ** 1.5 * np.clip((dur - t) / (0.5 * dur), 0, 1)
    return stereo_widen(x, seed, 0.8)


def sparkle(seed, dur=1.4, f_lo=2500, f_hi=9000):
    """Magic twinkle: a rising glissando of glassy grains plus a soft air swell."""
    n = secs(dur)
    r = rng(seed)
    out = np.zeros(n)
    tc = 0.0
    while tc < dur - 0.25:
        f = f_lo * (f_hi / f_lo) ** min(1, tc / dur * 1.3) * r.uniform(0.9, 1.1)
        L = secs(0.25)
        tt = t_axis(L)
        g = np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.06) + 0.3 * np.sin(2 * np.pi * f * 2.4 * tt) * np.exp(-tt / 0.03)
        i = secs(tc)
        out[i:i + L] += g[:n - i] * r.uniform(0.4, 1.0)
        tc += r.uniform(0.018, 0.045)
    air = bp(pink(n, seed + 1), 4000, 12000) * env_points(n, [(0, 0), (dur * 0.5, 0.2), (dur, 0)])
    return out * env_points(n, [(0, 0), (0.1, 0.6), (dur * 0.55, 1), (dur, 0)]) + air


def ting(f0, seed, dur=1.2, spark=0.15):
    b = bell(f0, seed, dur, ratios=(1.0, 2.0, 3.0, 4.2), amps=(1.0, 0.25, 0.12, 0.05), taus=(dur * 0.55, 0.4, 0.25, 0.15))
    sd = min(0.6, dur)
    b[:secs(sd)] += sparkle(seed + 1, sd, 4000, 10000) * spark
    return b


def marker_squeak(seed, dur=0.5, f0=1250):
    """Felt marker drawn round on a glossy surface: stick-slip squeak with jitter + felt hiss."""
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    f = f0 * (1 + 0.12 * np.sin(2 * np.pi * t / dur * 1.0)) * (1 + 0.03 * smooth_random(n, 25, seed))
    ph = 2 * np.pi * np.cumsum(f) / SR
    sq = (np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)) * (0.5 + 0.5 * np.abs(smooth_random(n, 14, seed + 1)))
    felt = bp(white(n, seed + 2), 2500, 8000) * 0.35
    x = (sq + felt) * env_points(n, [(0, 0), (0.008, 1), (dur * 0.8, 0.8), (dur, 0)])
    tap = mono_click(seed + 3, (1800, 3200), 1.2, 0.04, 0.8)  # the tip touching down
    x[:len(tap)] += tap * np.abs(x).max()
    return x


def highlighter(seed, dur=0.42):
    """Highlighter swipe: chisel felt dragged across card, a soft squeaky start."""
    n = secs(dur)
    t = t_axis(n)
    felt = bp(pink(n, seed), 1800, 7500) * (1 + 0.3 * smooth_random(n, 30, seed + 1))
    f = 2600 * (1 + 0.08 * t / dur)
    sq = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_points(n, [(0, 0), (0.015, 0.5), (0.08, 0.1), (dur, 0)])
    cap = burst(dur, 1000, 6000, 0.003, seed + 2) * 0.6
    return (felt * env_points(n, [(0, 0), (0.03, 1), (dur * 0.75, 0.8), (dur, 0)]) + sq * 0.6 + cap)


def stamp_thud(seed):
    """Rubber stamp slammed on paper on a desk: body thump, paper slap, wood knock."""
    L = 1.0
    n = secs(L)
    t = t_axis(n)
    x = thump(seed, 130, 55, 0.12, L) * 1.1
    x += bp(white(n, seed + 1), 500, 6000) * np.exp(-t / 0.012) * 0.7
    x += modes([190, 420, 870], [0.6, 0.4, 0.2], [0.04, 0.025, 0.015], L, seed + 2)
    return with_space(x * np.clip(t / 0.0006, 0, 1), IR_SMALL, 0.25)


def latches(seed):
    """Briefcase: two spring latches snap open, then the lid creaks up."""
    L = 0.9
    n = secs(L)
    t = t_axis(n)
    out = np.zeros(n)
    for k, dt in enumerate((0.0, 0.11)):
        c = modes([2300, 3700, 5600], [1, 0.6, 0.3], [0.02, 0.012, 0.008], 0.2, seed + k * 3, 0.05)
        c += burst(0.2, 2000, 9000, 0.0012, seed + k * 3 + 1) * 1.1 + modes([420, 900], [0.4, 0.2], [0.02, 0.01], 0.2, seed + k * 3 + 2)
        i = secs(dt)
        out[i:i + len(c)] += c[:n - i]
    m = secs(0.45)
    tt = t_axis(m)
    cr = resonator_tv(white(m, seed + 9) * (0.5 + 0.5 * (np.sin(2 * np.pi * 38 * tt) > 0.3)), 700 + 500 * tt / 0.45, 12) * 0.5
    i = secs(0.32)
    out[i:i + m] += cr * np.sin(np.pi * tt / 0.45)
    return with_space(out, IR_HALL, 0.15)


def opera_click(seed):
    """Opera glasses raised: hinge click and a tiny focus-wheel ratchet."""
    L = 0.4
    n = secs(L)
    out = np.zeros(n)
    c = mono_click(seed, (1900, 3400, 5200), 1.0, 0.1)
    out[:len(c)] += c
    for k in range(5):
        tk = mono_click(seed + 10 + k, (4200, 6100), 0.25, 0.03, 0.5)
        i = secs(0.12 + 0.035 * k)
        out[i:i + len(tk)] += tk
    return out


def scanner(seed, t_on, t_lock, t_end):
    """Radio scanner insert: power click, tuning knob detents + static sweeps, the lock beep, clean carrier."""
    r = rng(seed)
    dur = t_end - t_on
    n = secs(dur)
    t = t_axis(n)
    out = np.zeros(n)
    # power switch
    pw = mono_click(seed, (900, 2100, 3300), 1.2, 0.12)
    out[:len(pw)] += pw
    # static between power-on and lock, with sweeps (tuning) and squeals
    i_lock = secs(t_lock - t_on)
    st_n = i_lock
    tt = t_axis(st_n)
    hiss = bp(white(st_n, seed + 1), 400, 5000)
    sweep_c = 900 + 700 * np.sin(2 * np.pi * tt / 0.55) ** 2 + 400 * smooth_random(st_n, 4, seed + 2)
    tuned = resonator_tv(hiss, sweep_c, 2.5, 512) * 1.2 + hiss * 0.35
    cr = np.zeros(st_n)
    idx = r.integers(0, st_n, int(dur * 150))
    cr[idx] = r.lognormal(0, 0.9, len(idx))
    tuned += bp(cr, 1200, 7000) * 0.8
    wf = 1500 + 1300 * np.abs(smooth_random(st_n, 3, seed + 3))
    tuned += np.sin(2 * np.pi * np.cumsum(wf) / SR) * 0.22 * (smooth_random(st_n, 2.5, seed + 4) > 0.2)
    flutter = 0.6 + 0.4 * np.abs(smooth_random(st_n, 10, seed + 5))
    env = np.clip((tt - 0.12) / 0.08, 0, 1) * flutter
    out[:st_n] += tuned * env * 0.55
    # knob detent clicks every ~3 frames from f710 to f750
    for k, tk in enumerate(np.arange(E["knob"], fr(750) + 0.01, fr(3))):
        c = mono_click(seed + 20 + k, (3100, 4700), 0.5, 0.04, 0.7)
        i = secs(tk - t_on)
        out[i:i + len(c)] += c
    # lock: two quick beeps + the static clears to a quiet carrier with a faint voice-band murmur
    for k in range(2):
        m = secs(0.07)
        b = np.sin(2 * np.pi * 1760 * t_axis(m)) * np.hanning(m) ** 0.3
        i = i_lock + secs(k * 0.1)
        out[i:i + m] += b * 0.6
    cn = n - i_lock
    tc = t_axis(cn)
    carrier = (np.sin(2 * np.pi * 60 * tc) * 0.2 + bp(white(cn, seed + 6), 300, 3000) * 0.06) * np.clip(tc / 0.05, 0, 1)
    out[i_lock:] += carrier * np.clip((dur - (t_lock - t_on) - tc) / 0.05, 0, 1)
    return out


def squelch(seed, kind="open"):
    """Walkie / radio: push-to-talk click + squelch burst ('kssh'), or the closing burst + release click."""
    L = 0.3
    n = secs(L)
    t = t_axis(n)
    click = mono_click(seed, (1700, 3100, 4600), 1.0, 0.08)
    nz = bp(white(n, seed + 1), 500, 4000)
    nz = np.tanh(3 * nz) * 0.6
    out = np.zeros(n)
    if kind == "open":
        out[:len(click)] += click
        out += nz * env_points(n, [(0, 0), (0.008, 1), (0.055, 0.7), (0.08, 0), (L, 0)])
    else:
        out += nz * env_points(n, [(0, 0), (0.005, 1), (0.11, 0.7), (0.14, 0), (L, 0)])
        i = secs(0.14)
        out[i:i + len(click)] += click[:n - i] * 0.8
    return bp(out, 300, 5000, 2)


def tv_pop(seed, count=1, spread=0.05):
    """CRT TVs switching on: relay thunk, HV crackle 'pzzt', a brief line whine and static; `count` sets at once."""
    r = rng(seed)
    L = 0.9
    n = secs(L + spread)
    out = np.zeros((n, 2))
    for c in range(count):
        m = secs(L)
        t = t_axis(m)
        x = modes([180, 420, 900], [0.8, 0.5, 0.3], [0.03, 0.02, 0.012], L, seed + c * 5) + burst(L, 600, 4000, 0.004, seed + c * 5 + 1) * 0.6
        hv = bp(white(m, seed + c * 5 + 2), 2500, 9000) * np.exp(-t / 0.05) * (np.sin(2 * np.pi * 60 * t) > 0) * 0.8
        whine = np.sin(2 * np.pi * r.uniform(14500, 15700) * t) * np.exp(-t / 0.25) * 0.05
        stat = bp(white(m, seed + c * 5 + 3), 800, 6000) * np.exp(-t / 0.18) * 0.25
        y = x + hv + whine + stat
        i = secs(r.uniform(0, spread)) if count > 1 else 0
        gl, gr = pan_gains(r.uniform(-0.9, 0.9) if count > 1 else 0.0)
        out[i:i + m, 0] += y * gl
        out[i:i + m, 1] += y * gr
    return out / np.sqrt(count)


def press_camera(seed, flash=True):
    """80s press camera: mirror-shutter ka-click, motor wind, optional flash 'fwip' pop."""
    L = 0.45
    n = secs(L)
    t = t_axis(n)
    out = np.zeros(n)
    for k, (dt, f) in enumerate(((0.0, (2600, 4100, 6200)), (0.045, (1300, 2400, 3800)))):
        c = mono_click(seed + k, f, 1.0 - 0.3 * k, 0.1)
        i = secs(dt)
        out[i:i + len(c)] += c
    wind_n = secs(0.18)
    tw = t_axis(wind_n)
    motor = bp(np.tanh(3 * np.sin(2 * np.pi * np.cumsum(140 + 60 * tw / 0.18) / SR)), 300, 5000) * 0.25
    i = secs(0.09)
    out[i:i + wind_n] += motor * np.sin(np.pi * tw / 0.18)
    if flash:
        out += hp(white(n, seed + 7), 3000) * np.exp(-t / 0.015) * 0.5
        out += np.sin(2 * np.pi * np.cumsum(6000 + 3000 * np.exp(-t / 0.05)) / SR) * np.exp(-t / 0.06) * 0.08
    return out


def comic_hit(seed):
    """Comic hit on 'real': sub boom + timpani, bright brass stab with a fall, crash cymbal, hall."""
    L = 2.4
    n = secs(L)
    t = t_axis(n)
    r = rng(seed)
    boom = thump(seed, 120, 36, 0.45, L) * 1.3
    tim = np.sin(2 * np.pi * np.cumsum(98 * (1 + 0.06 * np.exp(-t / 0.05))) / SR) * np.exp(-t / 0.6) * 0.5
    crack = bp(r.standard_normal(n), 300, 6000) * np.exp(-t / 0.03) * 0.8
    brass = np.zeros(n)
    bend = 2 ** (-2.0 / 12 * np.clip((t - 0.22) / 0.5, 0, 1) ** 1.5)
    fc = 900 + 2600 * np.exp(-t / 0.25)
    for m in (43, 50, 55, 59, 62, 67):
        f = mtof(m) * bend * (1 + r.uniform(-0.003, 0.003))
        ph = 2 * np.pi * np.cumsum(f) / SR + r.uniform(0, 6)
        for k in range(1, 30):
            brass += 1 / k * np.exp(-k * f / fc) * np.sin(k * ph)
    brass = np.tanh(brass * 0.25) * env_points(n, [(0, 0), (0.015, 1), (0.2, 0.75), (0.7, 0.3), (1.0, 0), (L, 0)])
    cf = np.sort(r.uniform(3000, 11000, 24))
    crash = sum(np.sin(2 * np.pi * f * t + r.uniform(0, 6)) * np.exp(-t / r.uniform(0.6, 1.4)) for f in cf) / 8
    crash += hp(r.standard_normal(n), 3500) * (np.exp(-t / 0.05) * 0.8 + np.exp(-t / 0.9) * 0.35)
    x = boom + tim + crack + brass * 0.6 + crash * 0.4
    return with_space(x * np.clip(t / 0.0008, 0, 1), IR_STUDIO, 0.3)


def curtain(seed, dur=0.9):
    """Heavy velvet curtain pulled: a deep cloth swish and the rings rattling along the rod."""
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    swish = lp(pink(n, seed), 1800) * env_points(n, [(0, 0), (0.25, 1), (0.55, 0.7), (dur, 0)])
    swish += bp(pink(n, seed + 1), 1500, 6000) * 0.25 * env_points(n, [(0, 0), (0.2, 1), (0.5, 0.4), (dur, 0)])
    rings = np.zeros(n)
    for k in range(18):
        c = modes([r.uniform(2500, 4200), r.uniform(5000, 7000)], [0.5, 0.25], [0.02, 0.01], 0.06, seed + 10 + k)
        i = secs(0.05 + 0.6 * (k / 18) ** 0.8 + r.uniform(0, 0.02))
        rings[i:i + len(c)] += c[:n - i] * r.uniform(0.3, 1.0)
    return with_space(swish + rings * 0.5, IR_BACK, 0.3)


def cloth(seed, dur=0.35):
    n = secs(dur)
    return bp(pink(n, seed), 500, 5000) * env_points(n, [(0, 0), (0.08, 1), (dur * 0.6, 0.5), (dur, 0)])


def heavenly(seed, dur=2.6):
    """The heavenly 'AAAH': a bright choir chord swelling in, airy shimmer on top (stands alone without score)."""
    c = choir([74, 77, 81, 86], dur, seed, "a", attack=0.18, release=1.2, voices=4, breath=0.1)
    s = shimmer(dur + 1.2, seed + 1, notes=(98, 101, 105))
    n = min(len(c), len(s))
    return c[:n] + s[:n] * 0.25


# ================================================================== BEDS
def hum(dur, seed, f=60.0, buzz=0.5):
    """Mains hum / transmitter buzz (harmonics), slightly unsteady."""
    n = secs(dur)
    t = t_axis(n)
    x = sum(np.sin(2 * np.pi * f * k * t + k) / k ** (1.4 - 0.5 * buzz) for k in range(1, 12))
    return x * (1 + 0.05 * smooth_random(n, 1.0, seed)) * 0.05


def air(dur, seed, lo=60, hi=2500, width=0.7):
    n = secs(dur)
    x = lp(brown(n, seed), 250) * 0.6 + bp(pink(n, seed + 1), lo * 3, hi) * 0.15
    return stereo_widen(x, seed + 2, width)


# --- crusade hall (0 - 27.4): crowd chatter + big-crowd wash in the arena reverb, envelope-driven
HALL_D = fr(EVENTS["notGod"]) + 0.1
hall = air(HALL_D, 100, width=0.9) * 0.4 + murmur(HALL_D, 110, voices=10) * 0.8 + babble(HALL_D, 120) * 0.35
hall = with_space(hall, IR_HALL, 0.75)[:secs(HALL_D)]
HALL_ENV = [(0, 1.0), (2.0, 1.0), (fr(700), 0.8), (fr(700) + 0.05, 0.3), (fr(768), 0.3), (fr(768) + 0.05, 0.55),
            (fr(EVENTS["notGod"]) - 0.01, 0.55), (fr(EVENTS["notGod"]) + 0.03, 0.0), (HALL_D, 0.0)]
bed(hall, 0.0, -23.0, HALL_ENV, fin=0.005, fout=0.01)

# crowd reactions in the hall (beds: big, slow, reverberant)
# opening roar (crowdRoar f0): applause + cheers, decaying under the first line
op_d = 4.5
op = applause(op_d, 130, 320, [(0, 1), (1.2, 1), (op_d, 0.15)]) + 0.7 * whoops(op_d, 131, 26, shape=[(0, 1), (1.0, 1), (2.5, 0.2), (op_d, 0)])
op = with_space(op + babble(op_d, 132) * 0.4 * env_points(secs(op_d), [(0, 1), (op_d, 0.1)])[:, None], IR_HALL, 0.5)
bed(op, 0.0, -14.0, [(0, 1.0), (0.25, 0.75), (1.5, 0.45), (3.0, 0.2), (op_d, 0.0)], fin=0.003, fout=0.5)
CUES.append((0.0, -14.0, "BED crowd roar + applause from the start, decaying under the voice"))
# "amen" applause in the gap after "God told him" (10.34-10.96) swelling into "Thousands" (f330)
am_t = 10.25
am_d = 3.2
am = applause(am_d, 140, 280, [(0, 0.2), (0.4, 1), (2.2, 0.8), (am_d, 0.2)]) + whoops(am_d, 141, 16, shape=[(0, 1), (1.5, 0.6), (am_d, 0)]) * 0.6
bed(with_space(am, IR_HALL, 0.55), am_t, -17.0, [(0, 0), (0.3, 1), (0.7, 1), (1.15, 0.4), (2.4, 0.3), (am_d + 1.0, 0)],
    fin=0.05, fout=0.3)
CUES.append((am_t, -17.0, "BED 'amen' cheers + applause after 'God told him', into 'Thousands' (hands up)"))
# the crowd goes WILD (s11 f466-510, peak on 'wild' f484), still cheering under Randi (s12), settling by 21 s
wl_t = fr(458)
wl_d = 21.0 - wl_t
pk = word("wild") - wl_t
wl = applause(wl_d, 150, 420, [(0, 0.3), (pk, 1), (pk + 1.2, 1), (wl_d, 0.1)])
wl = wl + 0.9 * whoops(wl_d, 151, 60, (240, 460), shape=[(0, 0.2), (pk - 0.1, 0.5), (pk, 1), (pk + 1.5, 0.8), (wl_d, 0.0)])
wl = wl + 0.5 * babble(wl_d, 152) * env_points(secs(wl_d), [(0, 0.3), (pk, 1), (wl_d, 0.2)])[:, None]
bed(with_space(wl, IR_HALL, 0.5), wl_t, -16.0,
    [(0, 0.25), (pk - 0.05, 0.6), (pk + 0.15, 1.0), (pk + 0.85, 1.0), (pk + 1.4, 0.35), (pk + 2.4, 0.18),
     (pk + 3.4, 0.1), (wl_d, 0.0)],
    fin=0.05, fout=0.5)
CUES.append((wl_t, -16.0, "BED crowd goes WILD: applause + whoops, peak on 'wild' (f484), settling under Randi"))

# --- the silence (27.4 - 28.2): nothing but the faintest room
# --- backstage (27.93 - 35.2): the hall muffled through the velvet, transmitter hum, the gooseneck lamp
def backstage(dur, seed, crowd=1.0):
    n = secs(dur)
    muff = lp(murmur(dur, seed, voices=8) * 0.7 + babble(dur, seed + 1) * 0.3, 450, 2) * crowd
    x = air(dur, seed + 2, hi=1500) * 0.6 + with_space(muff, IR_HALL, 0.6)[:n] * 1.6
    x = x + as_stereo(hum(dur, seed + 3, 60, 0.6)) * 0.25 + as_stereo(hum(dur, seed + 4, 120, 0.2)) * 0.06
    return x


BK_T = fr(838)
BK_D = fr(1056) - BK_T
bed(backstage(BK_D, 200), BK_T, -27.0,
    [(0, 0), (0.35, 0.6), (fr(863) - BK_T, 1.0), (fr(905) - BK_T, 1.0), (fr(905) - BK_T + 0.05, 0.55),
     (fr(990) - BK_T, 0.55), (fr(990) - BK_T + 0.05, 0.9), (BK_D - 0.05, 0.9), (BK_D, 0)], fin=0.2, fout=0.05)
# s21 (35.2 - 37.73): back on stage, CU Popoff: the live hall again
st_d = fr(1132) - fr(1056)
bed(with_space(murmur(st_d, 210, voices=8) * 0.8 + babble(st_d, 211) * 0.35 + air(st_d, 212) * 0.4, IR_HALL, 0.75)[:secs(st_d)],
    fr(1056), -27.0, [(0, 0), (0.05, 1), (st_d - 0.05, 1), (st_d, 0)], fin=0.005)
# s22 TV studio (37.73 - 40.0): studio air + a small audience murmur; s23 TV grid: CRT hum/hiss building
sd_d = fr(1200) - fr(1132)
bed(with_space(air(sd_d, 220) * 0.6 + murmur(sd_d, 221, voices=6) * 0.5, IR_STUDIO, 0.5)[:secs(sd_d)], fr(1132), -28.0,
    [(0, 0), (0.05, 1), (sd_d - 0.05, 1), (sd_d, 0)], fin=0.005)
tv_d = fr(1254) - fr(1200)
tvb = as_stereo(hum(tv_d, 230, 60, 0.9)) * 0.3 + stereo_widen(bp(white(secs(tv_d), 231), 3000, 9000) * 0.05, 232, 0.9)
bed(tvb, fr(1200), -27.0, [(0, 0.3), (fr(1220) - fr(1200), 0.5), (fr(1236) - fr(1200), 0.8), (tv_d - 0.3, 1.0), (tv_d, 0)],
    fin=0.005, fout=0.03)
# s24-s25 press podium (41.8 - 46.5): room + reporters murmuring
pr_d = fr(1395) - fr(1254)
bed(with_space(air(pr_d, 240) * 0.5 + murmur(pr_d, 241, f0=(100, 200), voices=7, gap=(0.2, 0.9)), IR_STUDIO, 0.5)[:secs(pr_d)],
    fr(1254), -27.0, [(0, 0), (0.05, 1), (pr_d - 0.05, 1), (pr_d, 0)], fin=0.005)
# s26 empty hall (46.5 - 49.0): big empty room tone + the work lights' buzz, one layer dies at each clunk
eh_t = fr(1395)
eh_d = fr(1470) - eh_t
room = with_space(air(eh_d, 250, hi=1200) * 0.8, IR_EMPTY, 0.6)[:secs(eh_d)]
bed(room, eh_t, -29.0, [(0, 0), (0.05, 1), (eh_d - 0.1, 1), (eh_d, 0.4)], fin=0.005, fout=0.05)
for k, f in enumerate((1433, 1441, 1449, 1457)):
    d = fr(f) - eh_t
    bed(hum(d + 0.05, 260 + k, 60 * (1 + 0.013 * k), 0.8), eh_t, -33.0 - k, [(0, 0), (0.05, 1), (d, 1), (d + 0.05, 0)],
        fin=0.005, fout=0.01)
# s27 dark (49.0 - 50.0): the faint room only
bed(air(1.0, 270, hi=800), fr(1470), -36.0, [(0, 0), (0.1, 1), (0.9, 1), (1.0, 0)])
# s28 infomercial (50.0 - 53.0): bright studio air, barely there
bed(air(3.0, 280, hi=4000), fr(1500), -34.0, [(0, 0), (0.05, 1), (2.95, 1), (3.0, 0)], fin=0.005)
# s29 stage (53.0 - 56.2): the hall at the show, soft
s29_d = fr(1686) - fr(1590)
bed(with_space(murmur(s29_d, 290, voices=8) * 0.8 + babble(s29_d, 291) * 0.3 + air(s29_d, 292) * 0.4, IR_HALL, 0.75)[:secs(s29_d)],
    fr(1590), -29.0, [(0, 0), (0.05, 1), (s29_d - 0.05, 1), (s29_d, 0)], fin=0.005)
# s30-s31 backstage in the dark (56.2 - 63.5): muffled hall, transmitter hum, fading out over the end card
bk2_t = fr(1686)
bk2_d = 63.5 - bk2_t
bed(backstage(bk2_d, 300, crowd=0.6), bk2_t, -29.0,
    [(0, 0), (0.05, 1), (fr(1818) - bk2_t, 0.85), (bk2_d - 0.8, 0.35), (bk2_d, 0)], fin=0.005, fout=0.3)


# ================================================================== SPOTS
# s01-s03: the follow-spot lands on the lady (f66)
put(spot_thunk(1000), E["spotLady"], -7.0, "follow-spot THUNK onto the lady", pan=0.2, fin=0.0005, fout=0.3)
# s04: mystic shimmer as he touches his temple (f100), kept under "and your illness"
put(shimmer(1.6, 1010), E["receive"], -13.0, "mystic shimmer (receiving)", fin=0.05, fout=0.3)
# s05: the lady gasps (f140) + the people around her
put(with_space(crowd_vowel(0.9, 1020, 12, "o", (180, 330), ((0, 1.1), (0.25, 1.35), (1.0, 0.9)), inhale=0.8), IR_HALL, 0.4),
    E["ladyGasp"] - 0.1, -10.0, "crowd gasp 'oh!' around the lady", pan=-0.1, fin=0.01, fout=0.2)
# s06: name-plate whoosh (f196 "name")
put(whoosh(0.5, 1030, 600, 4000, 0.7, 1.8), word("name", 6.0) - 0.35, -10.0, "name-plate whoosh (peaks on 'name')", fin=0.02,
    fout=0.05)
# s07: heavenly choir swell + beam on "God" (f282)
put(with_space(heavenly(1040), IR_HALL, 0.4), word("God") - F1, -7.0, "heavenly choir AAAH swell + beam shimmer on 'God'",
    fin=0.02, fout=0.6)
# s09: the follow-spot swings out to search (f392)
put(whoosh(0.75, 1050, 300, 2400, 0.55, 1.2, 0.15), E["spotSwing"] - 0.25, -11.0, "follow-spot swing whoosh", pan=-0.3,
    fin=0.02, fout=0.05)
# s10: the spot snaps onto the grandpa (f430) + a small gasp around him
put(spot_thunk(1060), E["spotStranger"], -6.0, "follow-spot THUNK onto the grandpa", pan=-0.2, fin=0.0005, fout=0.3)
put(with_space(crowd_vowel(0.8, 1065, 8, "o", (160, 300), inhale=0.5), IR_HALL, 0.45), E["spotStranger"] + 0.1, -18.0,
    "small gasp around the grandpa", pan=-0.3, fin=0.01, fout=0.2)
# s11: the crowd goes WILD (f484): a big cheer burst on top of the bed
put(with_space(whoops(1.0, 1070, 40, (260, 480)) + applause(1.0, 1071, 500, [(0, 1), (1.0, 0.3)]) * 0.6, IR_HALL, 0.45)
    * env_points(secs(1.0) + len(IR_HALL), [(0, 1), (0.8, 1), (1.05, 0.3), (1.6, 0)])[:, None],
    word("wild") - F1, -6.0, "WILD cheer burst", fin=0.01, fout=0.2)
# s13: opera glasses raised (f576)
put(with_space(opera_click(1080), IR_HALL, 0.1), E["binoculars"], -11.0, "opera-glasses click + focus ratchet", pan=0.15,
    fin=0.0003, fout=0.05)
# s14: tiny glint 'ting' on the earpiece (f622), the red marker circle squeaks round it (f630)
put(with_space(ting(4186, 1090, 0.5, 0.25), IR_SMALL, 0.2), E["earGlint"], -9.0, "earpiece glint 'ting'", pan=0.2,
    fin=0.0005, fout=0.3)
put(marker_squeak(1100, 0.5), E["redCircle"], -10.0, "red marker circle squeak", pan=0.1, fin=0.005, fout=0.03)
# s15: the 1986 stamp (f668 '1986'), briefcase latches (f676)
put(stamp_thud(1110), word("1986") - F1, -5.0, "1986 STAMP thud", fin=0.0005, fout=0.2)
put(latches(1120), E["briefcase"], -9.0, "briefcase latches clack + lid creak", pan=-0.15, fin=0.0003, fout=0.1)
# s16: the scanner insert (f700-768): power click, knob detents, static sweeps, beep + clean signal at f758
sc_end = fr(768) + 0.05
put(scanner(1130, fr(700), word("in", 25.0) - F1, sc_end), fr(700), -10.0,
    "SCANNER: power click, knob clicks f710-750, static sweeps, lock beep + clean carrier", fin=0.0003, fout=0.04)
# s17: headphones on (f772) + faint signal leaking from the cups (the "not God" cut kills it at f822)
hpr = cloth(1140, 0.35)
hpr[:secs(0.1)] += mono_click(1141, (900, 1800), 0.4, 0.1) * 0.5
put(hpr, E["headphones"], -13.0, "headphone rustle",
    pan=0.1, fin=0.005, fout=0.05)
hp_d = fr(EVENTS["notGod"]) - fr(778)
leak_n = secs(hp_d)
leak = bp(white(leak_n, 1150), 600, 3000) * 0.3 * (0.6 + 0.4 * np.abs(smooth_random(leak_n, 6, 1151)))
leak += resonator_tv(np.sign(np.sin(2 * np.pi * np.cumsum(140 * (1 + 0.15 * smooth_random(leak_n, 5, 1152))) / SR)),
                     900 + 500 * np.abs(smooth_random(leak_n, 8, 1153)), 5) * 0.2 * (smooth_random(leak_n, 4, 1154) > -0.2)
put(bp(leak, 500, 3500), fr(778), -26.0, "faint radio signal leaking from the headphones (cut dead at f822)",
    pan=0.15, fin=0.1, fout=0.008)
# s18: the curtain reveal (f863 'wife')
put(curtain(1160), word("wife") - 0.3, -8.0, "velvet curtain whoosh + rings (reveal, peaks on 'wife')", pan=-0.2,
    fin=0.02, fout=0.2)
# s19: highlighter swipes (f925 / f945 / f965)
for k, key in enumerate(("card1", "card2", "card3")):
    put(highlighter(1170 + k), E[key], -11.0, "highlighter swipe", pan=0.1, fin=0.003, fout=0.05, log=True)
# s20: radio squelch + walkie click on "Hello, Petey" (f1004), the squelch closes after "Can you hear me?"
put(squelch(1180, "open"), word("Hello") - 2.5 * F1, -9.0, "radio squelch OPEN + PTT click ('Hello, Petey')", fin=0.0003,
    fout=0.02)
put(squelch(1181, "close"), 35.24, -13.0, "radio squelch close + release click", fin=0.001, fout=0.02)
# s21: earpiece touch (f1066), tiny
put(mono_click(1190, (700, 1500, 2600), 0.6, 0.06, 0.3), E["earTouch"], -24.0, "finger on the earpiece", pan=0.2,
    fin=0.0005, fout=0.02)
# s22: VHS raised (f1148 'played'): the cassette clack, studio audience 'oooh'
put(with_space(mono_click(1200, (900, 1900, 3300), 1.0, 0.1), IR_STUDIO, 0.2), word("played") - F1, -13.0,
    "VHS tape raised (plastic clack)", pan=0.2, fin=0.0003, fout=0.05)
put(with_space(crowd_vowel(1.5, 1205, 18, "u", (170, 320), ((0, 0.9), (0.45, 1.3), (1.0, 1.0)), breath=0.2), IR_STUDIO, 0.4),
    E["tapeUp"] + 0.05, -11.0, "studio audience 'OOOOH'", fin=0.05, fout=0.3)
# s23: TV pops multiply (f1206 / 1220 / 1236): 1, 4, 16 sets
for k, (key, cnt) in enumerate((("tv1", 1), ("tv2", 4), ("tv3", 16))):
    tk = word("Millions") - F1 if key == "tv1" else E[key]
    put(with_space(tv_pop(1210 + k, cnt, 0.04 * k), IR_STUDIO, 0.2), tk, -8.0 + k, f"TV pop x{cnt}", fin=0.0003, fout=0.1)
# s24: press cameras: a burst on the accusation (f1262), sporadic clicks after
r_ = rng(1220)
for k, dt in enumerate((0.0, 0.07, 0.19, 0.3, 0.52, 1.1, 1.65, 2.3, 3.4, 4.1)):
    put(with_space(press_camera(1230 + k, flash=k < 5 or k % 2 == 0), IR_STUDIO, 0.25), E["accuse"] + dt,
        (-11.0 if k < 5 else -18.0), "press cameras (shutter, wind, flash)", pan=float(r_.uniform(-0.7, 0.7)),
        fin=0.0003, fout=0.05, log=k in (0, 5))
# s25: the comic hit on "real" (f1364)
put(comic_hit(1250), word("real") - F1, -4.0, "COMIC HIT on 'real' (boom, brass stab, crash)", fin=0.0005, fout=0.4)
# s26: BANKRUPT stamp + four light-bank clunks (f1433/1441/1449/1457), getting darker
put(stamp_thud(1260), word("bankrupt") - F1, -6.0, "BANKRUPT stamp thud", fin=0.0005, fout=0.2)
for k, f in enumerate((1433, 1441, 1449, 1457)):
    tk = word("bankrupt") - F1 if k == 0 else fr(f)
    put(breaker_clunk(1270 + k, 1.0 - 0.06 * k), tk + 0.01, -7.0 - 0.5 * k, "stage-light bank CLUNK off", pan=(-0.5, 0.5, -0.2, 0.2)[k],
        fin=0.0005, fout=0.3, log=True)
# s27: one spotlight clunks on (f1476 'then')
put(spotlight_clunk(1280, IR_EMPTY), word("then", 49.0) - F1, -6.0, "spotlight KA-CHUNK on + lamp hum ('And then...')",
    fin=0.0005, fout=0.3)
# s28: sparkle burst on "miracle" (f1546), the CALL NOW ding (f1560)
put(sparkle(1290, 1.0, 3000, 10000), word("miracle") - 0.45, -9.0, "water sparkle (peaks on 'miracle')", pan=0.2,
    fin=0.01, fout=0.2)
ding = bell(2093.0, 1300, 1.4, ratios=(1.0, 2.0, 2.99, 4.1), amps=(1.0, 0.4, 0.2, 0.1), taus=(0.8, 0.5, 0.3, 0.15))
put(with_space(ding, IR_STUDIO, 0.2), E["callNow"], -7.0, "CALL NOW 'ding!'", pan=-0.15, fin=0.0003, fout=0.3)
# s30: Elizabeth whispering into the mic: the transmitter's soft squelch as she keys it
put(squelch(1310, "open") * 0.7, fr(1690), -22.0, "soft PTT key + squelch (s30 whisper)", fin=0.0003, fout=0.02)
# s31: the last "Hello, Petey" (f1784): squelch + walkie click, then the soft final click and the 'ting' at the end
put(squelch(1320, "open"), word("Hello", 59.0) - 2.5 * F1, -9.0, "radio squelch OPEN + walkie click (last 'Hello, Petey')",
    fin=0.0003, fout=0.02)
put(squelch(1321, "close") * 0.6, 60.32, -18.0, "soft final radio click (squelch close)", fin=0.001, fout=0.02)
put(with_space(stereo_widen(ting(1396.9, 1330, 2.4, 0.15), 1331, 0.4), IR_HALL, 0.3), 61.8, -10.0,
    "final soft 'ting' (F6 bell + sparkle, with the last chord)", fin=0.0005, fout=0.8)


# =============================================================== OUTPUT
with open(f"{STEMS}/sfx_cues.txt", "w") as f:
    for t, rel, label in sorted(CUES):
        f.write(f"{t:7.3f}  f{t * 30:6.1f}  {rel:+6.1f} LU  {label}\n")
for t, rel, label in sorted(CUES):
    print(f"{t:7.3f}  f{t * 30:6.1f}  {rel:+6.1f}  {label}")
for name, x in (("sfx_beds", beds), ("sfx_spots", spots), ("sfx", beds + spots)):
    x = x - np.mean(x, axis=0)
    x[:secs(0.003)] *= np.linspace(0, 1, secs(0.003))[:, None]
    x[-secs(0.05):] *= np.linspace(1, 0, secs(0.05))[:, None]
    write(f"{STEMS}/{name}.wav", x)
    print(name, "peak", round(float(np.abs(x).max()), 3))
