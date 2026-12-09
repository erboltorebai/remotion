"""Synthesized SFX + ambience beds for "The Wrong Number".

Writes:
  stems/sfx_beds.wav   continuous ambiences (rain, room tones, snow hush, city, birds, candle ...)
  stems/sfx_spots.wav  discrete events (taps, bubble, swooshes, year hits, buzz, pop, ring, door, clinks, blow ...)
  stems/sfx.wav        sum of both
All 48 kHz stereo float. Every level is given relative to the voice ("rel", in LU): spots by their momentary
(400 ms) maximum, beds by their integrated loudness, against common.REF_LUFS (mix.py maps REF -> voice).
"""
import numpy as np
from scipy import signal as sg

from common import (
    N, REF_LUFS, SR, STEMS, as_stereo, bp, brown, convolve_stereo, env_points, expdecay, fades, fr, hp,
    integrated_lufs, lp, make_ir, momentary_max, new_track, pan_gains, peak_eq, pink, resonator, rng,
    secs, smooth_random, stereo_widen, t_axis, undb, white, write,
)
from common import place as _place

beds = new_track()
spots = new_track()
CUES = []  # (t, rel, label)

IR_ROOM = make_ir(rt60=0.55, seed=12, bright=6000, width=0.7)
IR_KITCHEN = make_ir(rt60=0.75, seed=16, bright=6500, width=0.8)
IR_EMPTY = make_ir(rt60=1.4, seed=14, bright=5000, width=1.0)
IR_HALL = make_ir(rt60=2.6, seed=15, bright=8000, width=1.0)
IR_OUT = make_ir(rt60=1.1, seed=17, bright=7000, width=1.0, early=False)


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
    tail = len(ir)
    padded = np.concatenate([dry, np.zeros((tail, 2))])
    return padded * (1 - wet * 0.5) + convolve_stereo(padded, ir) * wet


def modes(freqs, amps, taus, length, seed, detune=0.02):
    r = rng(seed)
    t = t_axis(secs(length))
    out = np.zeros_like(t)
    for f, a, tau in zip(freqs, amps, taus):
        ff = f * (1 + r.uniform(-detune, detune))
        out += a * np.sin(2 * np.pi * ff * t + r.uniform(0, 2 * np.pi)) * np.exp(-t / tau)
    return out


def burst(length, lo, hi, tau, seed):
    n = secs(length)
    return bp(white(n, seed), lo, hi) * expdecay(n, tau)


def resonator_tv(x, f_arr, q, block=256):
    """Resonator with slowly time-varying centre frequency (block-wise, state carried)."""
    out = np.zeros_like(x)
    zi = np.zeros(2)
    for i in range(0, len(x), block):
        b, a = sg.iirpeak(float(np.clip(f_arr[i], 30, SR * 0.45)), q, fs=SR)
        out[i:i + block], zi = sg.lfilter(b, a, x[i:i + block], zi=zi)
    return out


def add_click(out, i, d, pan):
    """Add a short mono grain d into stereo buffer out at sample i, panned."""
    L = min(len(d), len(out) - i)
    if L <= 0:
        return
    th = (pan + 1) * np.pi / 4
    out[i:i + L, 0] += d[:L] * np.cos(th) * 1.4
    out[i:i + L, 1] += d[:L] * np.sin(th) * 1.4


# =============================================================== AMBIENCE GENERATORS
def rain_window(dur, seed, density=90):
    """Rain on the window heard indoors: muffled hiss, drops, glass taps, low wash."""
    n = secs(dur)
    r = rng(seed)
    out = np.zeros((n, 2))
    for ch in range(2):
        h = bp(pink(n, seed + 1 + ch), 300, 7000)
        out[:, ch] = h * 0.05 * (1 + 0.15 * smooth_random(n, 0.35, seed + 10 + ch))
    L = secs(0.012)
    tt = t_axis(L)
    for k in range(int(dur * density)):
        f = r.uniform(1500, 5500)
        d = np.sin(2 * np.pi * f * tt) * np.exp(-tt / r.uniform(0.0015, 0.004))
        d += 0.5 * r.standard_normal(L) * np.exp(-tt / 0.001)
        add_click(out, secs(r.uniform(0, dur - 0.05)), d * 0.035 * min(r.lognormal(0, 0.45), 2.5),
                  r.uniform(-0.9, 0.9))
    wash = lp(brown(n, seed + 3), 250) * 0.035
    out += np.stack([wash, wash], axis=1)
    out = lp(out, 1700, 2)
    L = secs(0.02)
    tt = t_axis(L)
    for k in range(int(dur * 8)):  # glass taps
        d = np.sin(2 * np.pi * r.uniform(2200, 3600) * tt) * np.exp(-tt / 0.003) * 0.02 * r.uniform(0.3, 1)
        add_click(out, secs(r.uniform(0, dur - 0.03)), d, r.uniform(-0.5, 0.5))
    return out


def room_tone(dur, seed, warm=True, fridge=0.0):
    n = secs(dur)
    t = t_axis(n)
    a = lp(brown(n, seed), 320 if warm else 220) * (0.03 if warm else 0.022)
    b = bp(pink(n, seed + 1), 200, 2500 if warm else 5000) * (0.006 if warm else 0.004)
    x = a + b
    if fridge:
        hum = lp(np.tanh(2.5 * np.sin(2 * np.pi * 60 * t)), 380) * 0.012 + np.sin(2 * np.pi * 120 * t) * 0.004
        x += hum * fridge * (1 + 0.12 * smooth_random(n, 0.5, seed + 2))
    return stereo_widen(x, seed, 0.6)


def wind(dur, seed, cutoff=1700, whistle=0.0):
    n = secs(dur)
    gust = 0.55 + 0.45 * smooth_random(n, 0.3, seed)
    gust2 = 0.5 + 0.5 * smooth_random(n, 0.6, seed + 1)
    out = np.zeros((n, 2))
    for ch in range(2):
        base = pink(n, seed + 10 + ch)
        x = bp(base, 120, 380) * (0.6 + 0.4 * gust) + bp(base, 300, 800) * 0.6 * gust
        x += bp(base, 700, cutoff) * 0.35 * gust ** 2
        if whistle:
            x += resonator_tv(base, 520 + 160 * gust2, 18) * whistle * gust ** 3
        out[:, ch] = x * 0.04
    return out


def snow_hush(dur, seed):
    """Snowy night through the glass: soft muffled wind, a high airy hush, very low rumble."""
    n = secs(dur)
    w = lp(wind(dur, seed, cutoff=1200, whistle=0.05), 1400)
    air = np.stack([bp(pink(n, seed + 20), 3000, 9000), bp(pink(n, seed + 21), 3000, 9000)], axis=1)
    air *= 0.006 * (0.7 + 0.3 * smooth_random(n, 0.25, seed + 22))[:, None]
    return w + air


def city_night(dur, seed):
    """Leo's studio: distant city traffic (rumble + a few far car passes), rain on the window, mini-fridge hum."""
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    rumble = lp(brown(n, seed), 260) * 0.05 * (1 + 0.25 * smooth_random(n, 0.15, seed + 1))
    out = stereo_widen(rumble, seed + 2, 0.7)
    for k, (tc, p0, p1) in enumerate(((1.6, -0.7, 0.5), (4.3, 0.6, -0.4), (7.4, -0.5, 0.6))):
        if tc > dur:
            continue
        e = np.exp(-((t - tc) / 1.0) ** 2)
        cut = 450 + 1100 * e
        car = resonator_tv(pink(n, seed + 10 + k), cut, 0.9, block=512) * 0.6 + bp(brown(n, seed + 20 + k), 60, 300)
        car = lp(car, 1600) * e * 0.05
        p = np.interp(t, [tc - 2, tc + 2], [p0, p1])
        th = (p + 1) * np.pi / 4
        out += np.stack([car * np.cos(th), car * np.sin(th)], axis=1)
    out += rain_window(dur, seed + 50, density=60) * 0.7
    hum = lp(np.tanh(2.2 * np.sin(2 * np.pi * 50 * t)), 420) * 0.008 + np.sin(2 * np.pi * 100 * t) * 0.003
    out += np.stack([hum * 1.0, hum * 0.6], axis=1)
    return out


def kids_murmur(dur, seed):
    """Very distant children laughing / chattering: formant-filtered glottal 'ha-ha' syllables."""
    n = secs(dur)
    r = rng(seed)
    out = np.zeros((n, 2))
    for c in range(4):
        f0 = np.zeros(n)
        amp = np.zeros(n)
        asp = np.zeros(n)
        base = r.uniform(290, 420)
        tc = r.uniform(0.0, 0.9)
        while tc < dur - 0.8:
            laugh = r.uniform() < 0.6
            nsyl = int(r.integers(3, 7)) if laugh else int(r.integers(2, 5))
            fs = base * (r.uniform(1.15, 1.45) if laugh else r.uniform(0.9, 1.2))
            for k in range(nsyl):
                L = r.uniform(0.08, 0.13) if laugh else r.uniform(0.12, 0.22)
                i0, i1 = secs(tc), min(n, secs(tc + L))
                if i1 - i0 < secs(0.03):
                    break
                tt = t_axis(i1 - i0)
                fk = fs * (1 - 0.04 * k) * (1 - (0.12 if laugh else r.uniform(-0.15, 0.15)) * tt / L)
                f0[i0:i1] = fk
                amp[i0:i1] = np.sin(np.pi * tt / L) ** 0.7 * (1 - 0.08 * k)
                h = min(secs(0.025), i1 - i0)
                asp[i0:i0 + h] = np.linspace(1, 0, h) if laugh else 0
                tc += L + (r.uniform(0.05, 0.08) if laugh else r.uniform(0.04, 0.12))
            tc += r.uniform(0.6, 2.0)
        f0 = np.where(f0 > 0, f0, base)
        ph = np.cumsum(f0) / SR
        src = sum(np.sin(2 * np.pi * k * ph) / k ** 1.3 for k in range(1, 12))
        x = src * amp + white(n, seed + c) * asp * 0.4
        F1, F2, F3 = r.uniform(850, 1050), r.uniform(1500, 1900), r.uniform(2900, 3300)
        x = resonator(x, F1, 5) + 0.6 * resonator(x, F2, 7) + 0.3 * resonator(x, F3, 9)
        p = r.uniform(-0.6, 0.6)
        th = (p + 1) * np.pi / 4
        out += np.stack([x * np.cos(th), x * np.sin(th)], axis=1) * r.uniform(0.6, 1.0)
    out = lp(hp(out, 250), 1600, 2)
    return with_space(out, IR_HALL, 0.85)[:n] + 0.0


def birds(dur, seed):
    """Afternoon songbirds: FM chirps, sweeps, trills; three birds at different distances."""
    n = secs(dur)
    r = rng(seed)
    out = np.zeros((n, 2))
    for b, (fc, pan, g, far) in enumerate(((3600, -0.55, 1.0, False), (4600, 0.6, 0.7, False), (2900, 0.15, 0.5, True))):
        x = np.zeros(n)
        tc = r.uniform(0.0, 0.5)
        while tc < dur - 0.6:
            for k in range(int(r.integers(3, 8))):
                kind = r.integers(0, 3)
                L = r.uniform(0.04, 0.09) if kind < 2 else r.uniform(0.15, 0.25)
                ln = secs(L)
                tt = t_axis(ln)
                f = fc * r.uniform(0.85, 1.2)
                if kind == 0:
                    fa = f * np.interp(tt, [0, L], [1.35, 0.8])
                elif kind == 1:
                    fa = f * np.interp(tt, [0, L], [0.8, 1.3])
                else:
                    fa = f * (1 + 0.04 * np.sin(2 * np.pi * 9 * tt))
                ph = 2 * np.pi * np.cumsum(fa) / SR
                e = np.hanning(ln)
                if kind == 2:
                    e = e * (0.5 + 0.5 * np.sin(2 * np.pi * r.uniform(28, 40) * tt)) ** 2
                s = (np.sin(ph) + 0.12 * np.sin(2 * ph)) * e * r.uniform(0.5, 1.0)
                i = secs(tc)
                m = min(ln, n - i)
                if m > 0:
                    x[i:i + m] += s[:m]
                tc += L + r.uniform(0.02, 0.09)
            tc += r.uniform(0.5, 1.6)
        if far:
            x = lp(x, 3500) * 0.6
        th = (pan + 1) * np.pi / 4
        out += np.stack([x * np.cos(th), x * np.sin(th)], axis=1) * g * 0.05
    return with_space(out, IR_OUT, 0.35)[:n]


def breeze(dur, seed):
    n = secs(dur)
    w = lp(wind(dur, seed, cutoff=1500), 1800) * 0.7
    gust = (0.6 + 0.4 * smooth_random(n, 0.4, seed + 5)) ** 2
    leaves = np.stack([bp(pink(n, seed + 6), 1500, 6500), bp(pink(n, seed + 7), 1500, 6500)], axis=1)
    return w + leaves * (0.006 * gust)[:, None]


def candle(dur, seed, rate=3.0):
    """Candle flame: soft low flutter and sparse tiny wick crackles."""
    n = secs(dur)
    r = rng(seed)
    flut = lp(brown(n, seed), 160) * 0.02 * (0.6 + 0.4 * smooth_random(n, 2.0, seed + 1))
    out = stereo_widen(flut, seed + 2, 0.3)
    tc = r.uniform(0, 0.3)
    while tc < dur - 0.02:
        L = secs(r.uniform(0.001, 0.004))
        d = hp(r.standard_normal(L), 1500) * np.hanning(L) * 0.08 * min(r.lognormal(0, 0.5), 1.8)
        add_click(out, secs(tc), d, r.uniform(-0.2, 0.2))
        tc += r.exponential(1 / rate) * (0.3 if r.uniform() < 0.25 else 1.0)
    return out


# =============================================================== SPOT GENERATORS
def key_tap(seed, soft=1.0):
    L = 0.06
    x = burst(L, 1500, 6000, 0.0012, seed) * 0.6
    x += modes([340, 640, 1500], [0.5, 0.3, 0.2], [0.007, 0.005, 0.003], L, seed + 1, 0.1) * soft
    return lp(x, 4500) * np.clip(t_axis(secs(L)) / 0.0008, 0, 1)


def typing(t0, t1, rate, seed, rel, pan=0.0, space=None, wet=0.0, label="typing taps"):
    r = rng(seed)
    t = t0
    k = 0
    first = True
    while t < t1:
        x = key_tap(seed + 3 * k, r.uniform(0.6, 1.2))
        if space is not None:
            x = with_space(x, space, wet)
        put(x, t, rel + r.uniform(-2.5, 1.0), label, pan=pan + r.uniform(-0.05, 0.05), fin=0.0003, fout=0.01,
            log=first)
        first = False
        t += r.uniform(0.6, 1.5) / rate * (2.6 if r.uniform() < 0.12 else 1.0)
        k += 1
    CUES[-1] = (CUES[-1][0], CUES[-1][1], f"{label} {t0:.2f}-{t1:.2f} ({k} taps)")


def tick(seed, strength=1.0):
    L = 0.08
    x = burst(L, 2500, 9000, 0.0009, seed) * 1.4
    x += modes([3310, 4730, 6120], [0.5, 0.35, 0.2], [0.012, 0.009, 0.006], L, seed + 1, 0.01)
    x += resonator(burst(L, 400, 3000, 0.002, seed + 2), 900, 5) * 1.5
    x2 = burst(L, 2000, 7000, 0.0007, seed + 3) * 0.6
    out = np.zeros(secs(L + 0.02))
    out[:len(x)] += x
    out[secs(0.013):secs(0.013) + len(x2)] += x2
    out *= np.clip(t_axis(len(out)) / 0.0003, 0, 1)
    return out / np.abs(out).max() * strength


def bubble(seed):
    """Soft 'typing bubble' blip: a rounded rising water-drop tone with a tiny echo."""
    L = 0.25
    t = t_axis(secs(L))
    out = np.zeros(len(t))
    for dt, f0, g in ((0.0, 560, 1.0), (0.085, 700, 0.45)):
        tt = np.clip(t - dt, 0, None)
        f = f0 * (1 + 0.75 * (1 - np.exp(-tt / 0.022)))
        ph = 2 * np.pi * np.cumsum(f) / SR
        e = np.clip(tt / 0.003, 0, 1) * np.exp(-tt / 0.04) * (t >= dt)
        out += (np.sin(ph) + 0.18 * np.sin(2 * ph)) * e * g
    return out


def whoosh(pre, post, seed, lo=150, hi=10000):
    n = secs(pre + post)
    t = t_axis(n)
    base = pink(n, seed)
    rise = np.clip(t / pre, 0, 1) ** 3
    fall = np.exp(-np.clip(t - pre, 0, None) / (post / 3.5))
    env = np.where(t < pre, rise, fall)
    mix = np.clip(t / pre, 0, 1)
    x = bp(base, lo, 900) * (1 - mix) * 0.6 + bp(base, 700, 3000) * 0.5 + bp(base, 2500, hi) * mix * 0.6
    return stereo_widen(x * env, seed, 0.9)


def shimmer(freqs, seed, dur=2.2, tau=0.7, spread=0.07):
    n = secs(dur)
    t = t_axis(n)
    out = np.zeros(n)
    for k, f in enumerate(freqs):
        dt = k * spread
        tt = np.clip(t - dt, 0, None)
        e = np.clip(tt / 0.03, 0, 1) * np.exp(-tt / tau) * (t >= dt)
        trem = 1 + 0.15 * np.sin(2 * np.pi * (5.5 + k * 0.4) * t)
        out += (np.sin(2 * np.pi * f * t) + 0.1 * np.sin(2 * np.pi * f * 2.76 * t)) * e * trem / (1 + 0.3 * k)
    return out


def thump(seed, f_hi=85, f_lo=48, tau=0.18, L=1.0):
    n = secs(L)
    t = t_axis(n)
    f = f_lo + (f_hi - f_lo) * np.exp(-t / 0.04)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / tau)
    x += lp(white(n, seed), 900) * np.exp(-t / 0.025) * 0.35
    x += bp(white(n, seed + 1), 2000, 6000) * np.exp(-t / 0.012) * 0.08
    return x * np.clip(t / 0.002, 0, 1)


def soft_hit(seed):
    """Small soft 'Year' cut hit: short airy pre-swell into a muted low thump with a dark tail."""
    pre = 0.22
    w = whoosh(pre, 0.25, seed, lo=200, hi=5000) * 0.35
    th = with_space(thump(seed + 5, 92, 50, 0.16, 1.1), IR_HALL, 0.3)
    out = np.zeros((secs(pre) + len(th), 2))
    out[:len(w)] += w
    out[secs(pre):] += th
    return out, pre


def swoosh(seed, dur=0.34):
    """'Sent' swoosh: upward band sweep with a small tonal tick at the end."""
    n = secs(dur)
    t = t_axis(n)
    fc = 700 * (4500 / 700) ** np.clip(t / (dur * 0.6), 0, 1)
    x = resonator_tv(white(n, seed), fc, 2.2) * 0.8 + hp(white(n, seed + 1), 3000) * 0.05
    env = np.where(t < 0.11, (t / 0.11) ** 2, np.exp(-(t - 0.11) / 0.06))
    x *= env
    tt = np.clip(t - 0.1, 0, None)
    blip = np.sin(2 * np.pi * np.cumsum(1050 * (1 + 0.35 * np.clip(tt / 0.03, 0, 1))) / SR)
    x += blip * np.clip(tt / 0.003, 0, 1) * np.exp(-tt / 0.035) * (t >= 0.1) * 0.25
    return stereo_widen(x, seed, 0.5)


def phone_buzz(seed, length=0.36, kick=1.0):
    """One vibration pulse of a phone face-up on a wooden table: chattering contacts, table body, sub kick."""
    dur = length + 0.5
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    pulses = ((0.0, length),)
    drive = np.zeros(n)
    for a, b in pulses:
        drive = np.maximum(drive, np.clip((t - a) / 0.012, 0, 1) * np.clip((b - t) / 0.03 + 1, 0, 1)
                           * (t < b + 0.03))
    spin = np.minimum(1, sg.lfilter([1 - np.exp(-1 / (SR * 0.02))], [1, -np.exp(-1 / (SR * 0.02))], drive))
    f = 110 + 68 * spin
    f *= 1 + 0.01 * smooth_random(n, 25, seed + 1)
    ph = np.cumsum(f) / SR
    imp = np.zeros(n)
    for off, g in ((0.0, 1.0), (0.47, 0.55)):
        idx = np.where(np.diff(np.floor(ph + off)) > 0)[0]
        imp[idx] += spin[idx] ** 1.5 * g * r.uniform(0.6, 1.0, len(idx))
    kl = secs(0.03)
    kernel = modes([215, 480, 1180, 2380, 3950], [0.9, 0.7, 0.55, 0.35, 0.2],
                   [0.01, 0.007, 0.004, 0.003, 0.002], 0.03, seed + 2, 0.03)
    kernel += bp(white(kl, seed + 3), 1500, 7000) * np.exp(-t_axis(kl) / 0.0006) * 0.8
    rattle = sg.fftconvolve(imp, kernel)[:n]
    table = resonator(rattle, 118, 5) * 1.6 + resonator(rattle, 246, 7) * 1.0 + resonator(rattle, 410, 9) * 0.6
    hum = lp(np.tanh(2.5 * np.sin(2 * np.pi * ph)), 1400) * spin
    x = rattle * 0.9 + table * 1.0 + hum * 0.22
    x = peak_eq(x, 1600, -7.0, 0.5)  # carve the voice band: the jolt lives in the table body, kick and crisp rattle
    x /= np.abs(x).max()
    if kick:  # jolt: a sub kick under the pulse start
        k = thump(seed + 10, 120, 46, 0.14, dur)
        m = min(len(k), n)
        x[:m] += k[:m] * 1.1 * kick
    return with_space(x, IR_KITCHEN, 0.12)


def msg_pop(seed):
    """Incoming-message pop: a rounded pitch-drop pop, then two soft ascending mallet tones (a fifth)."""
    L = 0.9
    n = secs(L)
    t = t_axis(n)
    pf = 620 + 520 * np.exp(-t / 0.008)
    out = np.sin(2 * np.pi * np.cumsum(pf) / SR) * np.exp(-t / 0.02) * 0.7
    for dt, f0, tau in ((0.02, 1046.5, 0.12), (0.095, 1568.0, 0.18)):
        tt = np.clip(t - dt, 0, None)
        e = np.clip(tt / 0.002, 0, 1) * (t >= dt)
        tone = np.zeros(n)
        for k, a, tk in ((1, 1.0, 1.0), (2.0, 0.22, 0.45), (3.01, 0.07, 0.3), (4.12, 0.05, 0.2)):
            tone += a * np.sin(2 * np.pi * f0 * k * tt) * np.exp(-tt / (tau * tk))
        out += tone * e * 0.6
    return with_space(out, IR_ROOM, 0.2)


def ringback(dur, seed, segs):
    """Ringing tone heard through the earpiece (original 410 + 455 Hz pair), band-limited, small, soft line hiss."""
    n = secs(dur)
    t = t_axis(n)
    gate = np.zeros(n)
    for a, b in segs:
        gate = np.maximum(gate, np.clip((t - a) / 0.012, 0, 1) * np.clip((b - t) / 0.012, 0, 1))
    tone = (np.sin(2 * np.pi * 410 * t) + np.sin(2 * np.pi * 455 * t)) * 0.5 * gate
    tone = np.tanh(tone * 1.8) / 1.8
    hiss = bp(white(n, seed), 300, 3400) * 0.012
    x = bp(tone + hiss, 330, 3000, 3)
    x = lp(peak_eq(x, 1800, 4, 1.2), 2600)
    return with_space(x, IR_ROOM, 0.1)[:n]


def earpiece_click(seed):
    L = 0.06
    x = burst(L, 600, 3500, 0.002, seed) + modes([900, 1700], [0.5, 0.3], [0.006, 0.004], L, seed + 1)
    return lp(x, 3000) * np.clip(t_axis(secs(L)) / 0.0005, 0, 1)


def creak(dur, seed, f_pts, res=(820, 1460, 2300)):
    """Stick-slip creak: irregular pulse train through wood resonances."""
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    f = np.interp(t, np.linspace(0, dur, len(f_pts)), f_pts) * (1 + 0.15 * smooth_random(n, 25, seed + 1))
    idx = np.where(np.diff(np.floor(np.cumsum(f) / SR)) > 0)[0]
    p = np.zeros(n)
    p[idx] = r.uniform(0.5, 1.0, len(idx))
    x = sum(resonator(p, fr_, 9) * g for fr_, g in zip(res, (1.0, 0.7, 0.4))) + lp(p, 600) * 0.6
    x = bp(x, 250, 4500)
    return x * env_points(n, [(0, 0), (dur * 0.2, 1), (dur * 0.7, 0.8), (dur, 0)]) / (np.max(np.abs(x)) + 1e-9)


def latch(seed, strength=1.0):
    L = 0.12
    x = modes([1850, 3120, 4410, 6230], [1, 0.7, 0.5, 0.3], [0.03, 0.02, 0.014, 0.01], L, seed, 0.05)
    x += burst(L, 2000, 8000, 0.0015, seed + 1) * 1.5
    x += modes([310, 520], [0.6, 0.4], [0.02, 0.015], L, seed + 2) * strength
    return x * np.clip(t_axis(secs(L)) / 0.0005, 0, 1) * strength


def clink(seed, freqs=(2650, 4120, 5360, 7610, 9150), taus=(0.35, 0.22, 0.15, 0.08, 0.05)):
    L = 0.7
    x = modes(freqs, [1, 0.8, 0.55, 0.35, 0.2], taus, L, seed, 0.03)
    x += modes([1180], [0.25], [0.08], L, seed + 1)
    x += burst(L, 3000, 12000, 0.0012, seed + 2) * 0.8
    return x * np.clip(t_axis(secs(L)) / 0.0005, 0, 1)


def blow(seed, dur=0.42):
    """A soft breath blowing: 'fff' noise through a mouth resonance, with slight turbulence."""
    n = secs(dur)
    t = t_axis(n)
    x = bp(pink(n, seed), 250, 4500) * (1 + 0.3 * smooth_random(n, 30, seed + 1))
    x = x + 0.6 * resonator(x, 1100, 2)
    return x * env_points(n, [(0, 0), (0.05, 1), (0.25, 0.85), (dur, 0)])


def puff(seed):
    """Candle flames going out: a soft low 'pff' with a tiny flutter."""
    L = 0.35
    n = secs(L)
    t = t_axis(n)
    x = lp(white(n, seed), 700) * np.exp(-t / 0.03) * 1.2
    x += np.sin(2 * np.pi * np.cumsum(140 - 60 * t / L) / SR) * np.exp(-t / 0.05) * 0.5
    x += bp(white(n, seed + 1), 1500, 5000) * np.exp(-t / 0.015) * 0.25
    return x * np.clip(t / 0.003, 0, 1)


# =============================================================== BEDS
# Kitchen at night: rain on the window (0 - 17.8). Full level = -16 LU vs voice.
D = 18.0
rw = rain_window(D, 100)
bed(rw, 0.0, -15.0, [(0, 1), (3.0, 1), (3.1, 0.72), (5.17, 0.72), (5.42, 0.12), (7.6, 0.12), (7.85, 1),
                     (11.0, 1), (11.08, 0.66), (13.70, 0.66), (13.78, 1), (15.40, 1), (15.48, 0.72),
                     (16.80, 0.72), (16.9, 0.95), (17.8, 0.0), (D, 0)], fin=0.3)
# Kitchen room tone with a faint fridge (0 - 27.0), lower under the Danny photo
rt = room_tone(27.2, 300, fridge=0.8)
bed(rt, 0.0, -25.0, [(0, 1), (5.17, 1), (5.4, 0.35), (7.6, 0.35), (7.85, 1), (16.83, 1), (17.5, 0.6),
                     (20.4, 0.6), (20.6, 1.1), (26.8, 1.1), (27.0, 0), (27.2, 0)], fin=0.3)
# Danny photo: soft memory tone (glassy F-major cluster, slow swells)
mt_n = secs(2.8)
mt_t = t_axis(mt_n)
mt = sum(np.sin(2 * np.pi * f * mt_t) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.35 * mt_t + k)) / (1 + 0.4 * k)
         for k, f in enumerate((698.5, 880.0, 1046.5, 1318.5)))
mt = with_space(lp(mt, 3000), IR_HALL, 0.8)[:mt_n]
bed(mt, 5.12, -26.0, [(0, 0), (0.5, 1), (2.2, 1), (2.75, 0), (2.8, 0)])
# s04 cupcake candle, very faint
bed(candle(3.4, 400, 2.5), 7.7, -30.0, [(0, 0), (0.2, 1), (3.1, 1), (3.35, 0), (3.4, 0)])
# s08 snowy hush at the window (16.83 - 20.6)
sh = snow_hush(4.1, 500)
bed(sh, 16.75, -22.0, [(0, 0), (0.8, 1), (3.6, 1), (3.85, 0), (4.1, 0)])
# Leo's studio at night (27.0 - 31.5) + a faint trace under his close-up (34.73 - 36.27)
cn = city_night(9.4, 600)
bed(cn, 27.0, -17.0, [(0, 0), (0.08, 1), (3.0, 1), (3.1, 0.8), (4.45, 0.8), (4.55, 0), (7.73, 0), (7.8, 0.22),
                      (9.2, 0.22), (9.3, 0), (9.4, 0)], fin=0.01)
# Foster memory: cold empty room tone + very distant children laughing
er = room_tone(3.4, 700, warm=False)
bed(er, 31.45, -23.0, [(0, 0), (0.1, 1), (3.1, 1), (3.3, 0), (3.4, 0)])
km = kids_murmur(3.4, 710)
bed(km, 31.45, -31.0, [(0, 0), (0.4, 1), (2.9, 1), (3.3, 0), (3.4, 0)])
# Martha close-up, near-silence
bed(room_tone(1.7, 720, fridge=0.5), 36.2, -31.0, [(0, 0), (0.1, 1), (1.45, 1), (1.62, 0), (1.7, 0)])
# Golden Sunday: birds + breeze on the porch, then faintly through the open window at dinner
bd = birds(2.6, 800)
bed(bd, 37.8, -17.0, [(0, 0), (0.25, 1), (1.25, 1), (1.4, 0.3), (2.3, 0.3), (2.6, 0)])
bz = breeze(2.6, 810)
bed(bz, 37.8, -20.0, [(0, 0), (0.25, 1), (1.25, 1), (1.4, 0.25), (2.3, 0.25), (2.6, 0)])
bed(room_tone(1.3, 820), 39.0, -26.0, [(0, 0), (0.1, 1), (1.1, 1), (1.3, 0)])
# Warm night: cosy room tone (40.17 - 47.5), candle flames on the two cakes until they are blown out (43.73)
bed(room_tone(7.4, 900), 40.1, -25.0, [(0, 0), (0.15, 1), (5.5, 1), (7.3, 0), (7.4, 0)], fout=0.1)
bed(candle(3.62, 910, 4.0), 40.1, -28.0, [(0, 0), (0.15, 1), (3.57, 1), (3.62, 0)])

# =============================================================== SPOTS
# s01: Martha typing (wide, room) + a faint wall-clock tick
typing(0.35, 1.25, 9, 1000, -28.0, pan=0.05, space=IR_KITCHEN, wet=0.2, label="phone taps (room)")
typing(1.6, 2.75, 9, 1100, -28.0, pan=0.05, space=IR_KITCHEN, wet=0.2, label="phone taps (room)")
for k, tt in enumerate((0.55, 1.55, 2.55, 8.1, 9.1, 10.1)):
    put(with_space(tick(1200 + k), IR_KITCHEN, 0.35), tt, -27.0, "clock tick", pan=-0.35, fin=0.0003, fout=0.15)
# s02: typing dots appear (f121), flash/impact at f155
put(with_space(bubble(1300), IR_ROOM, 0.15), fr(121), -16.0, "typing-bubble blip", fin=0.001, fout=0.05)
w = whoosh(0.5, 0.6, 1400, lo=150, hi=8000)
th = with_space(thump(1410, 80, 42, 0.3, 1.6), IR_HALL, 0.4)
fl = np.zeros((secs(0.5) + len(th), 2))
fl[:len(w)] += w * 0.5
fl[secs(0.5):] += th
sm = with_space(shimmer((1396.9, 1760.0, 2093.0, 2637.0), 1420, 2.2, 0.6, 0.06), IR_HALL, 0.7)[:secs(2.4)]
fl[secs(0.5):secs(0.5) + len(sm)] += sm * 0.06
put(fl, fr(155) - 0.5, -7.0, "soft impact + whoosh + shimmer (peak at flash)", fin=0.02, fout=0.3)
# s05: typing and two 'sent' swooshes
typing(11.17, 12.2, 11, 1500, -24.0, label="phone taps (close)")
put(swoosh(1600), fr(368), -9.0, "sent swoosh 1", fin=0.002, fout=0.04)
typing(12.48, 13.22, 11, 1700, -24.0, label="phone taps (close)")
put(swoosh(1800), fr(400), -9.0, "sent swoosh 2", fin=0.002, fout=0.04)
# Montage: a small soft hit on each 'Year' cut
for k, f in enumerate((412, 463, 505, 616)):
    hit, pre = soft_hit(1900 + 10 * k)
    put(hit, fr(f) - pre, -8.0, f"year hit (cut f{f})", fin=0.02, fout=0.3)
# s09: two lonely clock ticks, then the BUZZ (f675) - two vibration pulses on the wooden table + sub kick
for k, tt in enumerate((20.75, 21.75)):
    put(with_space(tick(2100 + k), IR_KITCHEN, 0.4), tt, -23.0, "clock tick", pan=-0.35, fin=0.0003, fout=0.15)
put(phone_buzz(2200, 0.26, 0.15), fr(675), -12.0, "buzz pulse 1: short tight rattle 22.50-22.76, under the words",
    fin=0.0005, fout=0.15)
put(phone_buzz(2250, 0.34, 1.0)[:secs(0.5)], fr(693), -4.0, "BUZZ pulse 2: the jolt 23.10-23.44 + sub kick (hard cut f692)",
    fin=0.0005, fout=0.1)
# s10: incoming message pop (f707)
put(msg_pop(2300), fr(707), -11.0, "incoming message pop + two-tone chime", fin=0.0005, fout=0.2)
# s11: phone raised to ear, ringing through the earpiece from f790, answered at 27.22
put(earpiece_click(2400), 26.3, -22.0, "earpiece connect click", pan=0.1, fin=0.0003)
rb = ringback(1.0, 2410, ((0.033, 0.433), (0.633, 0.92)))
put(rb, fr(790) - 0.033, -15.0, "ringing tone (earpiece): 26.33-26.73, 26.93-27.22", pan=0.1, fin=0.005, fout=0.02)
put(earpiece_click(2420), 27.22, -20.0, "pickup click (Leo answers)", pan=0.1, fin=0.0003)
# f1135: warm whoosh + shimmer into golden
w = whoosh(0.9, 0.45, 2500, lo=120, hi=9000)
sm = with_space(shimmer((1396.9, 1760.0, 2093.0, 2793.8, 3520.0), 2510, 2.6, 0.8, 0.07), IR_HALL, 0.7)[:secs(2.8)]
ws = np.zeros((secs(0.9) + len(sm), 2))
ws[:len(w)] += w
ws[secs(0.9):] += sm * 0.09
put(ws, fr(1135) - 0.9, -7.0, "warm whoosh (peak at f1135) + F-major shimmer", fin=0.05, fout=0.4)
# s17: door latch + creak (f1140)
put(with_space(latch(2600, 0.6), IR_ROOM, 0.2), fr(1140), -18.0, "door latch", pan=0.1, fin=0.0005)
put(with_space(latch(2605, 1.0), IR_ROOM, 0.2), fr(1140) + 0.045, -17.0, "door bolt", pan=0.1, fin=0.0005)
put(with_space(creak(0.65, 2610, [70, 120, 185, 150, 110, 90]), IR_ROOM, 0.3), fr(1140) + 0.1, -19.0,
    "door creak 0.65 s", pan=0.12, fin=0.02, fout=0.06)
# s18: cutlery / plate / glass clinks
put(with_space(clink(2700), IR_ROOM, 0.25), 39.30, -12.0, "fork on plate", pan=-0.15, fin=0.0005, fout=0.1)
put(with_space(clink(2710, (3400, 5100, 6650, 8300, 9900), (0.12, 0.08, 0.06, 0.04, 0.03)), IR_ROOM, 0.25),
    39.58, -16.0, "knife tap", pan=0.15, fin=0.0005, fout=0.1)
put(with_space(clink(2720, (2950, 3010, 6100, 8700, 11200), (0.6, 0.5, 0.25, 0.12, 0.06)), IR_ROOM, 0.25),
    39.90, -11.0, "glass clink", pan=0.0, fin=0.0005, fout=0.15)
# s20: Leo blows out the candles (f1312)
put(with_space(blow(2800), IR_ROOM, 0.15), fr(1312) - 0.13, -17.0, "soft blow 43.60-44.02", pan=0.1, fin=0.03,
    fout=0.08)
put(with_space(puff(2810), IR_ROOM, 0.2), fr(1312), -18.0, "candle 'puff'", pan=0.1, fin=0.001, fout=0.1)

# =============================================================== OUTPUT
with open(f"{STEMS}/sfx_cues.txt", "w") as f:
    for t, rel, label in sorted(CUES):
        f.write(f"{t:7.3f}  {rel:+6.1f} LU  {label}\n")
for t, rel, label in sorted(CUES):
    print(f"{t:7.3f}  {rel:+6.1f}  {label}")
for name, x in (("sfx_beds", beds), ("sfx_spots", spots), ("sfx", beds + spots)):
    x = x - np.mean(x, axis=0)
    x[:secs(0.003)] *= np.linspace(0, 1, secs(0.003))[:, None]
    x[-secs(0.05):] *= np.linspace(1, 0, secs(0.05))[:, None]
    write(f"{STEMS}/{name}.wav", x)
    print(name, "peak", round(float(np.abs(x).max()), 3))
