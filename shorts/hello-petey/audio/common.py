"""Shared DSP helpers for the sound design of "Hello, Petey".

Everything is synthesized from scratch (noise, sines, filters). 48 kHz float.
"""
import json
import os
import re

import numpy as np
import soundfile as sf
from scipy import signal

SR = 48000
TOTAL_S = 63.5
N = int(round(TOTAL_S * SR))  # 3_048_000 samples
FPS = 30
# SFX stems are levelled against this reference: "0 rel" = the voice's integrated loudness.
# mix.py applies a single gain (voice LUFS - REF_LUFS) to both SFX stems.
REF_LUFS = -23.0
HERE = os.path.dirname(os.path.abspath(__file__))
STEMS = os.path.join(HERE, "stems")
BUILD = os.path.join(HERE, "build")
PUBLIC_AUDIO = os.path.join(HERE, "..", "video", "public", "audio")
TIMING_TS = os.path.join(HERE, "..", "video", "src", "petey", "timing.ts")
WORDS_JSON = os.path.join(HERE, "..", "video", "src", "petey", "words.json")
VOICE_OFFSET_S = 0.2


def _timing():
    """EVENTS (frames) and PHRASES (seconds, voice offset included) parsed from the locked timing.ts."""
    src = open(TIMING_TS).read()
    ev_block = src[src.index("export const EVENTS"):]
    ev_block = ev_block[:ev_block.index("} as const")]
    events = {k: int(v) for k, v in re.findall(r"^\s*(\w+): (\d+),", ev_block, re.M)}
    ph_block = src[src.index("export const PHRASES"):src.index("] as const")]
    phrases = [(float(a), float(b), t) for a, b, t in re.findall(r'\[([\d.]+), ([\d.]+), "([^"]*)"\]', ph_block)]
    return events, phrases


EVENTS, PHRASES = _timing()
WORDS = [(w["w"], w["s"], w["e"]) for w in json.load(open(WORDS_JSON))]  # seconds, voice offset included

os.makedirs(STEMS, exist_ok=True)
os.makedirs(BUILD, exist_ok=True)


def rng(seed):
    return np.random.default_rng(seed)


def secs(n):
    return int(round(n * SR))


def t_axis(n):
    return np.arange(n) / SR


# ---------------------------------------------------------------- filters
def _sos(kind, f, order=2):
    if kind in ("bandpass", "bandstop"):
        lo, hi = f
        hi = min(hi, SR / 2 * 0.98)
        return signal.butter(order, [lo, hi], btype=kind, fs=SR, output="sos")
    f = min(f, SR / 2 * 0.98)
    return signal.butter(order, f, btype=kind, fs=SR, output="sos")


def lp(x, f, order=2):
    return signal.sosfilt(_sos("lowpass", f, order), x, axis=0)


def hp(x, f, order=2):
    return signal.sosfilt(_sos("highpass", f, order), x, axis=0)


def bp(x, lo, hi, order=2):
    return signal.sosfilt(_sos("bandpass", (lo, hi), order), x, axis=0)


def peak_eq(x, f0, gain_db, q=1.0):
    """RBJ peaking EQ."""
    a = 10 ** (gain_db / 40)
    w0 = 2 * np.pi * f0 / SR
    alpha = np.sin(w0) / (2 * q)
    b = np.array([1 + alpha * a, -2 * np.cos(w0), 1 - alpha * a])
    aa = np.array([1 + alpha / a, -2 * np.cos(w0), 1 - alpha / a])
    return signal.lfilter(b / aa[0], aa / aa[0], x, axis=0)


def shelf_low(x, f0, gain_db):
    a = 10 ** (gain_db / 40)
    w0 = 2 * np.pi * f0 / SR
    alpha = np.sin(w0) / 2 * np.sqrt(2)
    cs = np.cos(w0)
    b0 = a * ((a + 1) - (a - 1) * cs + 2 * np.sqrt(a) * alpha)
    b1 = 2 * a * ((a - 1) - (a + 1) * cs)
    b2 = a * ((a + 1) - (a - 1) * cs - 2 * np.sqrt(a) * alpha)
    a0 = (a + 1) + (a - 1) * cs + 2 * np.sqrt(a) * alpha
    a1 = -2 * ((a - 1) + (a + 1) * cs)
    a2 = (a + 1) + (a - 1) * cs - 2 * np.sqrt(a) * alpha
    return signal.lfilter(np.array([b0, b1, b2]) / a0, np.array([a0, a1, a2]) / a0, x, axis=0)


def resonator(x, f0, q):
    """Two-pole resonant bandpass (constant 0 dB peak)."""
    b, a = signal.iirpeak(min(f0, SR / 2 * 0.95), q, fs=SR)
    return signal.lfilter(b, a, x, axis=0)


# ---------------------------------------------------------------- noise
def white(n, seed):
    return rng(seed).standard_normal(n)


def pink(n, seed):
    """Pink noise via FFT shaping (1/f power)."""
    w = rng(seed).standard_normal(n)
    spec = np.fft.rfft(w)
    f = np.fft.rfftfreq(n, 1 / SR)
    f[0] = f[1]
    spec /= np.sqrt(f / 20.0)
    x = np.fft.irfft(spec, n)
    return x / (np.std(x) + 1e-12)


def brown(n, seed):
    w = rng(seed).standard_normal(n)
    spec = np.fft.rfft(w)
    f = np.fft.rfftfreq(n, 1 / SR)
    f[0] = f[1]
    spec /= f / 20.0
    x = np.fft.irfft(spec, n)
    x = hp(x, 15)
    return x / (np.std(x) + 1e-12)


def smooth_random(n, rate_hz, seed):
    """Slowly varying random control signal in roughly [-1, 1] (cosine-interpolated)."""
    k = max(4, int(n / SR * rate_hz) + 4)
    pts = rng(seed).uniform(-1, 1, k)
    pos = np.arange(n) / n * (k - 1)
    i = np.floor(pos).astype(int)
    i = np.minimum(i, k - 2)
    fr = pos - i
    w = 0.5 - 0.5 * np.cos(np.pi * fr)
    return pts[i] * (1 - w) + pts[i + 1] * w


# ---------------------------------------------------------------- envelopes
def fades(x, fin=0.004, fout=0.01):
    """Raised-cosine fade in/out (in seconds) - applied to every event to avoid clicks."""
    x = np.array(x, dtype=np.float64, copy=True)
    n = len(x)
    a = min(secs(fin), n // 2)
    b = min(secs(fout), n // 2)
    if a > 0:
        r = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, a))
        x[:a] = (x[:a].T * r).T
    if b > 0:
        r = 0.5 + 0.5 * np.cos(np.linspace(0, np.pi, b))
        x[n - b:] = (x[n - b:].T * r).T
    return x


def env_points(n, pts):
    """Piecewise-linear envelope from (time_s, value) pairs, time relative to start."""
    ts = np.array([p[0] for p in pts]) * SR
    vs = np.array([p[1] for p in pts])
    return np.interp(np.arange(n), ts, vs)


def gate_env(n_total, t0, t1, fin, fout):
    """Full-length envelope 0..1 that is 1 between t0 and t1 with cosine ramps."""
    t = np.arange(n_total) / SR
    e = np.zeros(n_total)
    up = np.clip((t - t0) / max(fin, 1e-6), 0, 1)
    down = np.clip((t1 - t) / max(fout, 1e-6), 0, 1)
    e = np.minimum(up, down)
    return 0.5 - 0.5 * np.cos(np.pi * e)


def expdecay(n, tau):
    return np.exp(-np.arange(n) / SR / tau)


# ---------------------------------------------------------------- placement
def pan_gains(p):
    """Constant-power pan; p in [-1 (L), 1 (R)]."""
    th = (p + 1) * np.pi / 4
    return np.cos(th) * np.sqrt(2), np.sin(th) * np.sqrt(2)


def new_track():
    return np.zeros((N, 2))


def place(track, sig, t, gain=1.0, pan=0.0, fin=0.002, fout=0.01):
    """Add a mono or stereo event at time t (s) with click-free fades."""
    sig = fades(sig, fin, fout) * gain
    i0 = secs(t)
    if i0 >= N:
        return
    if i0 < 0:
        sig = sig[-i0:]
        i0 = 0
    n = min(len(sig), N - i0)
    if sig.ndim == 1:
        gl, gr = pan_gains(pan)
        track[i0:i0 + n, 0] += sig[:n] * gl
        track[i0:i0 + n, 1] += sig[:n] * gr
    else:
        gl, gr = pan_gains(pan)
        track[i0:i0 + n, 0] += sig[:n, 0] * gl
        track[i0:i0 + n, 1] += sig[:n, 1] * gr


def stereo_widen(x, seed, amount=0.5, delay_ms=11.0):
    """Turn mono into a gently wide stereo signal (decorrelated side)."""
    d = secs(delay_ms / 1000)
    side = np.concatenate([np.zeros(d), x[:-d]]) - x
    side = hp(side, 250)
    return np.stack([x + amount * side, x - amount * side], axis=1)


def db(x):
    return 20 * np.log10(np.maximum(x, 1e-12))


def undb(d):
    return 10 ** (d / 20)


# ---------------------------------------------------------------- reverb
def make_ir(rt60=1.8, length=None, seed=7, predelay=0.012, bright=6000.0, dark=1500.0,
            early=True, width=1.0):
    """Synthetic stereo room impulse response: early taps + frequency-dependent
    exponentially decaying noise tail (high frequencies decay faster)."""
    if length is None:
        length = rt60 * 1.3
    n = secs(length)
    t = np.arange(n) / SR
    r = rng(seed)
    out = np.zeros((n, 2))
    bands = [(20, 300, 1.15), (300, 1200, 1.0), (1200, 4000, 0.75), (4000, 12000, 0.45)]
    for ch in range(2):
        tail = np.zeros(n)
        for lo, hi, k in bands:
            nz = bp(r.standard_normal(n), lo, hi)
            tail += nz * np.exp(-6.91 * t / (rt60 * k))
        tail = lp(tail, bright)
        # slow darkening over time
        tail = tail * (1 - 0.3 * np.clip(t / rt60, 0, 1)) + 0.3 * lp(tail, dark) * np.clip(t / rt60, 0, 1)
        tail *= np.clip(t / 0.03, 0, 1)  # build-up
        pd = secs(predelay)
        tail = np.concatenate([np.zeros(pd), tail[:-pd]]) if pd > 0 else tail
        out[:, ch] = tail
    if early:
        for k in range(10):
            dt = r.uniform(0.004, 0.045)
            g = r.uniform(0.25, 0.7) * np.exp(-dt / 0.03)
            ch = k % 2
            out[secs(dt), ch] += g * 3.0
    # mid/side width
    mid = (out[:, 0] + out[:, 1]) / 2
    side = (out[:, 0] - out[:, 1]) / 2 * width
    out = np.stack([mid + side, mid - side], axis=1)
    out /= np.sqrt(np.sum(out ** 2) / 2)
    return out


def convolve_stereo(x, ir):
    """x: (n,2) or (n,), ir: (m,2) -> (n,2) wet, truncated to len(x)."""
    if x.ndim == 1:
        x = np.stack([x, x], axis=1)
    n = len(x)
    out = np.zeros((n, 2))
    for ch in range(2):
        out[:, ch] = signal.fftconvolve(x[:, ch], ir[:, ch])[:n]
    return out


# ---------------------------------------------------------------- IO
def write(path, x, subtype="FLOAT"):
    sf.write(path, x.astype(np.float32 if subtype == "FLOAT" else np.float64), SR, subtype=subtype)


def read(path):
    x, sr = sf.read(path, always_2d=False)
    assert sr == SR, (path, sr)
    return x


# ---------------------------------------------------------------- loudness (analysis)
def k_weight(x):
    """ITU-R BS.1770 K-weighting at 48 kHz."""
    b1 = [1.53512485958697, -2.69169618940638, 1.19839281085285]
    a1 = [1.0, -1.69065929318241, 0.73248077421585]
    b2 = [1.0, -2.0, 1.0]
    a2 = [1.0, -1.99004745483398, 0.99007225036621]
    return signal.lfilter(b2, a2, signal.lfilter(b1, a1, x, axis=0), axis=0)


def loudness_curve(x, win=0.4, hop=0.1):
    """Momentary (win=0.4) or short-term (win=3.0) loudness in LUFS, sampled every hop seconds."""
    if x.ndim == 1:
        x = x[:, None]
    y = k_weight(x)
    p = np.sum(y ** 2, axis=1)
    c = np.concatenate([[0], np.cumsum(p)])
    w = secs(win)
    h = secs(hop)
    idx = np.arange(0, len(p) - w, h)
    ms = (c[idx + w] - c[idx]) / w
    return idx / SR + win / 2, -0.691 + 10 * np.log10(ms + 1e-12)


def integrated_lufs(x):
    t, l = loudness_curve(x, 0.4, 0.1)
    l = l[l > -70]
    rel = -0.691 + 10 * np.log10(np.mean(10 ** ((l + 0.691) / 10))) - 10
    l = l[l > rel]
    return -0.691 + 10 * np.log10(np.mean(10 ** ((l + 0.691) / 10)))


def fr(f):
    """Video frame (30 fps) -> seconds."""
    return f / FPS


def as_stereo(x):
    return np.stack([x, x], axis=1) if x.ndim == 1 else x


def momentary_max(x):
    """Max momentary (400 ms) K-weighted loudness of an event, as placed (mono = centre, L=R)."""
    x = as_stereo(x)
    pad = secs(0.4)
    x = np.concatenate([x, np.zeros((pad, 2))])
    y = k_weight(x)
    p = np.sum(y ** 2, axis=1)
    c = np.concatenate([[0], np.cumsum(p)])
    w = secs(0.4)
    h = secs(0.01)
    idx = np.arange(0, len(p) - w, h)
    ms = (c[idx + w] - c[idx]) / w
    return -0.691 + 10 * np.log10(ms.max() + 1e-15)


# ---------------------------------------------------------------- shared instruments (SFX + score)
def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def bell(f0, seed, dur=1.6, ratios=(1.0, 2.0, 2.76, 4.07, 5.4), amps=(1.0, 0.45, 0.35, 0.18, 0.1),
         taus=(1.0, 0.6, 0.35, 0.2, 0.12)):
    """Struck bell / chime bar / glockenspiel: a few (in)harmonic modes, soft mallet."""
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


VOWELS = {  # formant (Hz, relative amp, bandwidth Hz)
    "a": ((730, 1.0, 90), (1090, 0.5, 110), (2440, 0.22, 140), (3300, 0.08, 200)),
    "o": ((520, 1.0, 80), (860, 0.55, 100), (2450, 0.12, 140), (3300, 0.05, 200)),
    "u": ((330, 1.0, 70), (800, 0.35, 90), (2300, 0.06, 140)),
}


def choir(notes, dur, seed, vowel="a", attack=0.35, release=0.7, voices=3, vib=5.4, breath=0.08, spread=0.8):
    """Synth choir 'aah': per note several detuned singers (naive saw + vibrato), through vowel formants.
    Returns stereo (n, 2), roughly unit level."""
    r = rng(seed)
    n = secs(dur + release)
    t = t_axis(n)
    env = np.clip(t / attack, 0, 1) ** 1.5 * np.clip((dur + release - t) / release, 0, 1)
    out = np.zeros((n, 2))
    for m in notes:
        for v in range(voices):
            f0 = mtof(m) * 2 ** (r.uniform(-9, 9) / 1200)
            fv = f0 * (1 + 0.006 * np.sin(2 * np.pi * (vib + r.uniform(-0.6, 0.6)) * t + r.uniform(0, 6))
                       * np.clip(t / 0.6, 0, 1))
            ph = np.cumsum(fv) / SR + r.uniform(0, 1)
            saw = 2 * (ph % 1.0) - 1
            p = r.uniform(-spread, spread)
            gl, gr = pan_gains(p)
            out[:, 0] += saw * gl
            out[:, 1] += saw * gr
    out = lp(out, 5000, 2)
    src = out + breath * bp(rng(seed + 1).standard_normal((n, 2)), 1500, 6000) * np.sqrt(len(notes) * voices)
    y = np.zeros_like(src)
    for f, a, bw in VOWELS[vowel]:
        y += resonator(src, f, f / bw) * a
    y = y * env[:, None]
    return y / (np.abs(y).max() + 1e-9)
