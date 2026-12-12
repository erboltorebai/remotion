"""Reusable synthesized sound generators (from the previous pipeline, generic): noise, modes, rooms, crowds,
birds, paper, sparkles, flashes, footsteps. 48 kHz mono/stereo float arrays. Used by sfx.py."""
import numpy as np
from scipy import signal as sg

from common import (
    SR, as_stereo, bp, brown, convolve_stereo, env_points, expdecay, hp, lp, make_ir, pan_gains, pink, resonator,
    rng, secs, smooth_random, stereo_widen, t_axis, white,
)

IR_ROOM = make_ir(rt60=0.55, seed=12, bright=6000, width=0.7)
IR_LAB = make_ir(rt60=0.75, seed=16, bright=6500, width=0.8)
IR_EMPTY = make_ir(rt60=1.4, seed=14, bright=5000, width=1.0)
IR_HALL = make_ir(rt60=2.6, seed=15, bright=8000, width=1.0)
IR_OUT = make_ir(rt60=1.1, seed=17, bright=7000, width=1.0, early=False)
IR_KITCHEN = IR_LAB

def pan_st(x, pan):
    if x.ndim == 1:
        gl, gr = pan_gains(pan)
        return np.stack([x * gl, x * gr], axis=1)
    if pan == 0.0:
        return x
    th = (pan + 1) * np.pi / 4
    return x * np.array([np.cos(th), np.sin(th)]) * np.sqrt(2)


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


def murmur(dur, seed, f0=(290, 420), laugh_p=0.6, voices=4, gap=(0.6, 2.0)):
    """Distant indistinct chatter: formant-filtered glottal syllables (talk and the odd laugh), big room."""
    n = secs(dur)
    r = rng(seed)
    out = np.zeros((n, 2))
    for c in range(voices):
        f0a = np.zeros(n)
        amp = np.zeros(n)
        asp = np.zeros(n)
        base = r.uniform(*f0)
        tc = r.uniform(0.0, 0.9)
        while tc < dur - 0.8:
            laugh = r.uniform() < laugh_p
            nsyl = int(r.integers(3, 7)) if laugh else int(r.integers(2, 5))
            fs = base * (r.uniform(1.15, 1.45) if laugh else r.uniform(0.9, 1.2))
            for k in range(nsyl):
                L = r.uniform(0.08, 0.13) if laugh else r.uniform(0.12, 0.22)
                i0, i1 = secs(tc), min(n, secs(tc + L))
                if i1 - i0 < secs(0.03):
                    break
                tt = t_axis(i1 - i0)
                fk = fs * (1 - 0.04 * k) * (1 - (0.12 if laugh else r.uniform(-0.15, 0.15)) * tt / L)
                f0a[i0:i1] = fk
                amp[i0:i1] = np.sin(np.pi * tt / L) ** 0.7 * (1 - 0.08 * k)
                h = min(secs(0.025), i1 - i0)
                asp[i0:i0 + h] = np.linspace(1, 0, h) if laugh else 0
                tc += L + (r.uniform(0.05, 0.08) if laugh else r.uniform(0.04, 0.12))
            tc += r.uniform(*gap)
        f0a = np.where(f0a > 0, f0a, base)
        ph = np.cumsum(f0a) / SR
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


def thump(seed, f_hi=85, f_lo=48, tau=0.18, L=1.0):
    n = secs(L)
    t = t_axis(n)
    f = f_lo + (f_hi - f_lo) * np.exp(-t / 0.04)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / tau)
    x += lp(white(n, seed), 900) * np.exp(-t / 0.025) * 0.35
    x += bp(white(n, seed + 1), 2000, 6000) * np.exp(-t / 0.012) * 0.08
    return x * np.clip(t / 0.002, 0, 1)


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def bell(f0, seed, dur=1.6, ratios=(1.0, 2.0, 2.76, 4.07, 5.4), amps=(1.0, 0.45, 0.35, 0.18, 0.1),
         taus=(1.0, 0.6, 0.35, 0.2, 0.12)):
    """Struck bell / chime bar: a few inharmonic modes, soft mallet."""
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    out = np.zeros(n)
    for q, a, tau in zip(ratios, amps, taus):
        f = f0 * q
        if f > 18000:
            continue
        out += a * np.sin(2 * np.pi * f * t + r.uniform(0, 6)) * np.exp(-t / tau)
    out += lp(r.standard_normal(n), 4000) * np.exp(-t / 0.0015) * 0.15
    return out * np.clip(t / 0.0008, 0, 1)


def step(seed, surface="marble", v=1.0):
    """Sneaker footstep: heel thud + sole scuff (+ the odd squeak on marble)."""
    r = rng(seed)
    L = 0.25
    n = secs(L)
    t = t_axis(n)
    heel = lp(r.standard_normal(n), 400) * np.exp(-t / 0.012) * 0.9 + np.sin(2 * np.pi * 95 * t) * np.exp(-t / 0.03) * 0.4
    sc_lo, sc_hi = (1500, 7000) if surface == "marble" else (700, 5000)
    scuff = bp(r.standard_normal(n), sc_lo, sc_hi) * env_points(n, [(0, 0), (0.03, 0.4), (0.09, 0.2), (0.16, 0)])
    x = heel + scuff * (0.35 if surface == "marble" else 0.6)
    if surface == "marble" and r.uniform() < 0.35:
        f = r.uniform(1700, 2600) * (1 + 0.15 * np.sin(2 * np.pi * 38 * t))
        sq = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_points(n, [(0, 0), (0.04, 0), (0.06, 0.25), (0.13, 0)])
        x += sq
    return x * v


def crinkle(dur, seed, density=180, lo=1200, hi=9000, shape=None, snap=0.0):
    """Paper / newspaper rustle: dense random crackles over a soft swish; `shape` = envelope points."""
    n = secs(dur)
    r = rng(seed)
    env = env_points(n, shape) if shape else np.ones(n)
    imp = np.zeros(n)
    cnt = int(dur * density)
    idx = r.integers(0, n, cnt)
    imp[idx] = r.lognormal(0, 0.6, cnt)
    imp *= env
    k = secs(0.004)
    kernel = r.standard_normal(k) * np.exp(-t_axis(k) / 0.0008)
    x = bp(sg.fftconvolve(imp, kernel)[:n], lo, hi) * 0.6
    x += bp(pink(n, seed + 1), 600, 6000) * env * 0.12
    if snap:  # a sharp paper snap at the start (newspaper shaken open)
        x += bp(white(n, seed + 2), 800, 7000) * np.exp(-t_axis(n) / 0.008) * snap
    return x


def sparkle(seed, dur=1.4, f_lo=2500, f_hi=9000):
    """Magic twinkle: a rising glissando of glassy grains plus a soft air swell."""
    n = secs(dur)
    t = t_axis(n)
    r = rng(seed)
    out = np.zeros(n)
    k = 0
    tc = 0.0
    while tc < dur - 0.25:
        prog = tc / dur
        f = f_lo * (f_hi / f_lo) ** min(1, prog * 1.3) * r.uniform(0.9, 1.1)
        L = secs(0.25)
        tt = t_axis(L)
        g = np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.06) + 0.3 * np.sin(2 * np.pi * f * 2.4 * tt) * np.exp(-tt / 0.03)
        i = secs(tc)
        out[i:i + L] += g[:n - i] * r.uniform(0.4, 1.0)
        tc += r.uniform(0.018, 0.045)
        k += 1
    air = bp(pink(n, seed + 1), 4000, 12000) * env_points(n, [(0, 0), (dur * 0.5, 0.2), (dur, 0)])
    return out * env_points(n, [(0, 0), (0.1, 0.6), (dur * 0.55, 1), (dur, 0)]) + air


def flash_whine(dur=0.75, f0=2200, f1=7800):
    """Flash capacitor charging: a thin rising whine with a slight beat."""
    n = secs(dur)
    t = t_axis(n)
    f = f0 * (f1 / f0) ** (t / dur)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * (1 + 0.25 * np.sin(2 * np.pi * 23 * t))
    return x * env_points(n, [(0, 0), (dur * 0.6, 0.6), (dur, 1)])


def flash_pop(seed):
    """Polaroid shutter + FLASH: ka-chunk mechanism, a bright electric zap-pop, a body thump and a glassy ring."""
    L = 1.6
    n = secs(L)
    t = t_axis(n)
    r = rng(seed)
    shutter = np.zeros(n)
    for dt, fs in ((0.0, (2100, 3600, 5200)), (0.035, (900, 1700, 2900))):
        m = modes(list(fs), [1, 0.6, 0.35], [0.015, 0.01, 0.007], 0.12, seed + int(dt * 1000), 0.04)
        m += burst(0.12, 1200, 9000, 0.0012, seed + 7) * 0.9
        i = secs(dt)
        shutter[i:i + len(m)] += m
    zap = hp(r.standard_normal(n), 2500) * np.exp(-t / 0.025) * 1.3
    zap += bp(r.standard_normal(n), 600, 3000) * np.exp(-t / 0.012) * 0.6
    body = thump(seed + 3, 150, 55, 0.12, L) * 1.1
    ring = sum(np.sin(2 * np.pi * f * t) * np.exp(-t / tau) for f, tau in ((5274, 0.5), (7040, 0.35), (8372, 0.25))) * 0.12
    x = shutter * 0.9 + zap + body + ring
    return with_space(x, IR_KITCHEN, 0.3)


def eject_whirr(seed, dur=0.85):
    """Polaroid film eject: gear motor whirr (spin-up, steady, spin-down) and the print sliding out."""
    n = secs(dur)
    t = t_axis(n)
    spin = np.clip(t / 0.06, 0, 1) * np.clip((dur - t) / 0.1, 0, 1)
    f = 95 + 40 * spin
    ph = 2 * np.pi * np.cumsum(f) / SR
    motor = np.tanh(2.5 * np.sin(ph)) * 0.5 + 0.35 * np.sin(13.0 * ph) + 0.2 * np.sin(21.3 * ph)
    motor = bp(motor, 150, 5000) * spin
    paper = bp(white(n, seed), 1500, 7000) * spin * 0.18 * (1 + 0.5 * smooth_random(n, 30, seed + 1))
    return with_space(motor + paper, IR_KITCHEN, 0.15)


def cloth(seed, dur=0.35):
    n = secs(dur)
    return bp(pink(n, seed), 500, 5000) * env_points(n, [(0, 0), (0.08, 1), (dur * 0.6, 0.5), (dur, 0)])


def knock(seed, v=1.0):
    """A heavy knock on an apartment door: knuckle slap, wood panel ring, low thud."""
    L = 0.35
    x = modes([165, 310, 520, 880], [1, 0.7, 0.45, 0.25], [0.05, 0.035, 0.02, 0.012], L, seed, 0.03)
    x += burst(L, 600, 4000, 0.003, seed + 1) * 0.7 + thump(seed + 2, 120, 70, 0.04, L) * 0.6
    return x * np.clip(t_axis(secs(L)) / 0.0006, 0, 1) * v


def slide_whistle(seed, dur=0.5, f0=1900, f1=360, up=0.06):
    """Jaw-drop slide whistle: a short up-blip then a long breathy slide down, with a little vibrato."""
    n = secs(dur)
    t = t_axis(n)
    tu = np.clip(t / up, 0, 1)
    td = np.clip((t - up) / (dur - up), 0, 1)
    f = np.where(t < up, f0 * 0.8 + 0.2 * f0 * tu, f0 * (f1 / f0) ** (td ** 0.85))
    f *= 1 + 0.018 * np.sin(2 * np.pi * 7 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.12 * np.sin(2 * ph) + 0.04 * np.sin(3 * ph)
    br = resonator_tv(white(n, seed), f, 6) * 0.25
    return (x + br) * env_points(n, [(0, 0), (0.02, 0.8), (0.1, 1), (dur * 0.8, 0.9), (dur, 0)])


def spotlight_clunk(seed):
    """Theatre spotlight switching on: heavy relay KA-CHUNK and the lamp's filament hum swelling in."""
    L = 1.6
    n = secs(L)
    t = t_axis(n)
    k1 = modes([140, 330, 760, 1500], [1, 0.7, 0.4, 0.2], [0.05, 0.035, 0.02, 0.01], L, seed) + burst(L, 500, 5000, 0.004, seed + 1) * 0.8
    k2 = np.zeros(n)
    i = secs(0.06)
    k2[i:] = (modes([95, 240, 600], [1, 0.6, 0.3], [0.08, 0.05, 0.03], L, seed + 2) + burst(L, 300, 3000, 0.006, seed + 3) * 0.6)[:n - i]
    hum = (np.sin(2 * np.pi * 120 * t) + 0.4 * np.sin(2 * np.pi * 240 * t)) * np.clip((t - 0.05) / 0.4, 0, 1) * 0.08
    return with_space(k1 + k2 * 1.2 + hum, IR_EMPTY, 0.35)


def crickets(dur, seed, n_crickets=3):
    n = secs(dur)
    r = rng(seed)
    out = np.zeros((n, 2))
    for c in range(n_crickets):
        fc = r.uniform(4200, 5200)
        x = np.zeros(n)
        tc = r.uniform(0, 0.4)
        period = r.uniform(0.45, 0.8)
        while tc < dur - 0.1:
            for p in range(int(r.integers(3, 5))):
                L = secs(0.018)
                tt = t_axis(L)
                i = secs(tc + p * 0.032)
                if i + L < n:
                    x[i:i + L] += np.sin(2 * np.pi * fc * tt) * np.sin(np.pi * tt / 0.018)
            tc += period * r.uniform(0.9, 1.1)
        pan = r.uniform(-0.7, 0.7)
        gl, gr = pan_gains(pan)
        out[:, 0] += x * gl * r.uniform(0.4, 1)
        out[:, 1] += x * gr * r.uniform(0.4, 1)
    return with_space(out, IR_OUT, 0.4)[:n]


def fluorescent(dur, seed):
    """Interrogation-room fluorescent tubes: 120 Hz buzz with odd harmonics, a little flicker, ballast hiss."""
    n = secs(dur)
    t = t_axis(n)
    x = sum(np.sin(2 * np.pi * 120 * k * t + k * 0.7) / k ** 1.1 for k in (1, 2, 3, 4, 5, 7, 9, 11))
    x *= 0.02 * (1 + 0.1 * smooth_random(n, 1.5, seed))
    x += bp(white(n, seed + 1), 3000, 9000) * 0.003
    return stereo_widen(x + lp(brown(n, seed + 2), 200) * 0.012, seed, 0.5)
