#!/usr/bin/env python3
"""
Gold-list promo — original sound design.
Pure numpy synthesis (no samples, no library music, no AI audio). 48 kHz stereo WAV.

Narrative score for the 54.4 s film, cut to the same timeline as promo/film.html:
  S1 0.0-6.2   title / 1,300 years     paper, warm D drone, seal
  S2 6.2-14.2  "anyone could sit"      D-major-ish promise, felt piano, poem slips
  S3 14.2-22.2 "most would fail"       D minor, heartbeat, closing cell bars, riser
  S4a 22.2-28.6 five gates             machine pulse, five gate clacks, 0.94% accent
  S4b 28.6-34.6 20,644 cells           abacus ticks, airy pad, count locks
  S5 34.6-42.4 archive / 1904 list     paper, archive motif, gold shimmer, Bb shadow
  S6 42.4-49.4 1905 / logic remains     bell, near-silence, heartbeat returns
  S7 49.4-54.4 end card                Dadd9 resolution, seal, slow heartbeat, fade

Run:  python3 promo/tools/make_audio.py [out.wav]
"""
import sys, wave, math
import numpy as np

SR = 48000
DUR = 54.4
N = int(round(DUR * SR))
rng = np.random.default_rng(20261218)

# ---------------------------------------------------------------- buses
dry = np.zeros((N, 2), dtype=np.float64)
send = np.zeros((N, 2), dtype=np.float64)   # reverb send


def pan_gains(pan):
    """Equal-power pan, pan in [-1, 1]."""
    x = (max(-1.0, min(1.0, pan)) + 1.0) * 0.25 * math.pi
    return math.cos(x), math.sin(x)


def add(buf, start, sig, gain=1.0, pan=0.0, rev=0.0):
    """Mix mono (n,) or stereo (n,2) signal into dry (and reverb send) at start seconds."""
    i0 = max(0, int(round(start * SR)))
    if i0 >= N:
        return
    n = min(len(sig), N - i0)
    if n <= 0:
        return
    if sig.ndim == 1:
        l, r = pan_gains(pan)
        s = sig[:n] * gain
        dry[i0:i0 + n, 0] += s * l
        dry[i0:i0 + n, 1] += s * r
        if rev:
            send[i0:i0 + n, 0] += s * l * rev
            send[i0:i0 + n, 1] += s * r * rev
    else:
        s = sig[:n] * gain
        dry[i0:i0 + n, 0] += s[:, 0]
        dry[i0:i0 + n, 1] += s[:, 1]
        if rev:
            send[i0:i0 + n, 0] += s[:, 0] * rev
            send[i0:i0 + n, 1] += s[:, 1] * rev


def tt(dur):
    return np.arange(int(round(dur * SR))) / SR


def env_ad(n, attack, decay_tau, release=0.0):
    """Attack + exponential decay, optional linear release tail."""
    t = np.arange(n) / SR
    e = np.minimum(1.0, t / max(attack, 1e-5)) * np.exp(-np.maximum(0.0, t - attack) / decay_tau)
    if release > 0:
        r = np.minimum(1.0, (n / SR - t) / release)
        e *= np.clip(r, 0, 1)
    return e


def env_asr(n, a, r, shape=2.0):
    """Smooth attack-sustain-release envelope, 0..1."""
    t = np.arange(n) / SR
    total = n / SR
    e = np.ones(n)
    if a > 0:
        e *= np.clip(t / a, 0, 1) ** shape
    if r > 0:
        e *= np.clip((total - t) / r, 0, 1) ** shape
    return e


def fft_band(x, lo, hi, soft=0.35):
    """Zero-phase smooth band mask in frequency domain (lo/hi in Hz)."""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    def edge(f, c, up):
        w = max(soft * c, 12.0)
        z = (f - c) / w
        return 0.5 * (1 + np.tanh(z)) if up else 0.5 * (1 - np.tanh(z))
    m = np.ones_like(f)
    if lo > 0:
        m *= edge(f, lo, True)
    if hi > 0 and hi < SR / 2:
        m *= edge(f, hi, False)
    return np.fft.irfft(X * m, len(x))


def white(n):
    return rng.standard_normal(n)


def noise_band(dur, lo, hi, seed=1, soft=0.35):
    g = np.random.default_rng(seed)
    x = g.standard_normal(int(round(dur * SR)))
    return fft_band(x, lo, hi, soft)


def sweep_noise(dur, f0, f1, bw=0.9, seed=1):
    """Whoosh: grains of band noise whose centre glides f0->f1, overlapping."""
    n = int(round(dur * SR))
    g = np.random.default_rng(seed)
    out = np.zeros(n)
    grain = int(0.05 * SR)
    hop = grain // 4
    win = np.hanning(grain)
    pos = 0
    k = 0
    while pos < n:
        frac = pos / max(1, n - 1)
        fc = f0 * (f1 / f0) ** frac
        lo, hi = max(40, fc / (1 + bw)), min(SR * 0.45, fc * (1 + bw))
        x = g.standard_normal(grain)
        x = fft_band(x, lo, hi, 0.5) * win
        m = min(grain, n - pos)
        out[pos:pos + m] += x[:m]
        pos += hop
        k += 1
    return out / (1 + 0.15 * math.sqrt(k))


# ---------------------------------------------------------------- instruments
def felt(f, dur=2.6, gain=1.0, bright=1.0, seed=0):
    """Soft felt-piano-ish note: additive partials with inharmonicity, soft attack."""
    t = tt(dur)
    r = np.random.default_rng(seed + int(f * 7))
    x = np.zeros_like(t)
    partials = [(1, 1.0, 1.35), (2.0, 0.42, 0.90), (3.01, 0.20, 0.62), (4.02, 0.10, 0.45),
                (5.04, 0.055, 0.33), (6.07, 0.03, 0.24), (7.1, 0.018, 0.18)]
    for k, a, dec in partials:
        inh = 1 + 0.00035 * k * k
        det = 1 + r.uniform(-0.0008, 0.0008)
        a2 = a * (bright ** (k - 1))
        x += a2 * np.sin(2 * np.pi * f * k * inh * det * t + r.uniform(0, 0.4)) * np.exp(-t / (dec * (1.9 if f < 150 else 1.25)))
    # soft hammer: tiny low-passed noise click
    hammer = fft_band(r.standard_normal(len(t)), 200, 1800) * np.exp(-t / 0.012) * 0.12
    e = np.minimum(1.0, t / 0.012) ** 1.5 * np.exp(-t / (0.9 + 120.0 / max(f, 80)))
    x = (x + hammer) * e
    x *= np.clip((dur - t) / 0.15, 0, 1)
    peak = np.max(np.abs(x)) + 1e-9
    return x / peak * gain


def pad(freqs, start, dur, gain=0.2, attack=1.4, release=1.8, detune=0.004, rolloff=1.9,
        pan_spread=0.55, rev=0.75, lfo=0.11, seed=3):
    """Warm stereo pad: detuned additive voices per note, slow LFO and attack/release."""
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    r = np.random.default_rng(seed)
    L = np.zeros(n)
    R = np.zeros(n)
    env = env_asr(n, attack, release, shape=2.0)
    for f in freqs:
        for j, dt in enumerate((-detune, 0.0, detune)):
            ff = f * (1 + dt)
            ph = r.uniform(0, 2 * math.pi)
            w = 1.0 / (1 + j * 0.55)
            v = np.zeros(n)
            for k in range(1, 6):
                if ff * k > 4200:
                    break
                v += (1.0 / (k ** rolloff)) * np.sin(2 * np.pi * ff * k * t + ph * k + r.uniform(0, 0.25))
            v *= w
            p = ((j - 1) / 1.0) * pan_spread + r.uniform(-0.15, 0.15)
            gl, gr = pan_gains(p)
            L += v * gl
            R += v * gr
    lfo = 1.0 + 0.10 * np.sin(2 * np.pi * lfo * t + r.uniform(0, 6.28))
    e = env * lfo * gain / max(1.0, len(freqs) ** 0.8)
    sig = np.stack([L * e, R * e], axis=1)
    add(dry, start, sig, 1.0, rev=rev)
    return sig


def drone(start, dur, notes, gain=0.16, attack=2.0, release=2.5, rev=0.35, seed=5, cutoff=420):
    """Low analog-ish drone: detuned saw/tri stack through a soft lowpass, slow beating."""
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    r = np.random.default_rng(seed)
    out = np.zeros((n, 2))
    for f in notes:
        for ch, dt in ((0, -0.0035), (1, 0.0035)):
            v = np.zeros(n)
            for k in range(1, 10):
                fk = f * k
                if fk > cutoff * 2.5:
                    break
                amp = 1.0 / (k ** 1.25) * (1.0 / (1.0 + (fk / cutoff) ** 2))
                v += amp * np.sin(2 * np.pi * fk * (1 + dt * (1 + 0.2 * k)) * t + r.uniform(0, 6.28))
            out[:, ch] += v
    env = env_asr(n, attack, release, 2.0)
    lfo = 1.0 + 0.13 * np.sin(2 * np.pi * 0.07 * t + 0.4) + 0.06 * np.sin(2 * np.pi * 0.19 * t + 1.7)
    out *= (env * lfo)[:, None] * gain / max(1, len(notes) ** 0.6)
    add(dry, start, out, 1.0, rev=rev)


def thump(start, f0=95, f1=48, dur=0.42, gain=0.5, noise_amt=0.35, pan=0.0, rev=0.12, seed=9, decay=0.11):
    """Low body hit: pitch-dropping sine + short low noise."""
    t = tt(dur)
    f = f1 + (f0 - f1) * np.exp(-t / 0.045)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t / decay) * np.minimum(1, t / 0.004)
    nz = noise_band(dur, 80, 380, seed=seed) * np.exp(-t / 0.028) * noise_amt
    x = (body + nz) * np.clip((dur - t) / 0.08, 0, 1)
    x /= np.max(np.abs(x)) + 1e-9
    add(dry, start, x, gain, pan=pan, rev=rev)


def stamp(start, gain=0.62, pan=0.0, seed=11, big=1.0):
    """Seal hitting paper: weighty low thump + paper crack + tiny wood knock."""
    thump(start, f0=120 * big, f1=46 * big, dur=0.55, gain=gain * 0.9, noise_amt=0.32, pan=pan, rev=0.22, seed=seed, decay=0.13)
    t = tt(0.16)
    crack = noise_band(0.16, 350, 2600, seed=seed + 1) * np.exp(-t / 0.018)
    crack *= np.clip((0.16 - t) / 0.04, 0, 1)
    add(dry, start, crack, gain * 0.42, pan=pan * 0.6, rev=0.18)
    knock = np.sin(2 * np.pi * 190 * t) * np.exp(-t / 0.022) * np.minimum(1, t / 0.002)
    add(dry, start, knock, gain * 0.22, pan=pan, rev=0.08)


def wood_clack(start, gain=0.34, pan=0.0, pitch=1.0, seed=21, rev=0.22, weight=0.55):
    """Wooden latch / gate clack: band noise + two short resonances."""
    t = tt(0.26)
    r = np.random.default_rng(seed)
    nz = noise_band(0.26, 260 * pitch, 2600 * pitch, seed=seed) * np.exp(-t / 0.017)
    res = (np.sin(2 * np.pi * 430 * pitch * t) * np.exp(-t / 0.035) * 0.7 +
           np.sin(2 * np.pi * 760 * pitch * t + 0.6) * np.exp(-t / 0.022) * 0.45 +
           np.sin(2 * np.pi * 1180 * pitch * t + 1.2) * np.exp(-t / 0.014) * 0.25)
    x = (nz * 0.9 + res) * np.minimum(1, t / 0.0025) * np.clip((0.26 - t) / 0.05, 0, 1)
    x /= np.max(np.abs(x)) + 1e-9
    add(dry, start, x, gain, pan=pan, rev=rev)
    if weight > 0:
        thump(start, f0=105, f1=58, dur=0.22, gain=gain * weight, noise_amt=0.12, pan=pan * 0.4, rev=0.1, seed=seed + 3, decay=0.055)


def click(start, gain=0.10, pan=0.0, freq=2100, dur=0.035, seed=31, rev=0.10):
    t = tt(dur)
    nz = noise_band(dur, freq * 0.6, freq * 1.9, seed=seed) * np.exp(-t / 0.004)
    tone = np.sin(2 * np.pi * freq * t) * np.exp(-t / 0.006)
    x = (nz * 0.7 + tone * 0.5) * np.minimum(1, t / 0.001) * np.clip((dur - t) / 0.01, 0, 1)
    x /= np.max(np.abs(x)) + 1e-9
    add(dry, start, x, gain, pan=pan, rev=rev)


def ratchet(start, gain=0.085, pan=0.0, seed=41):
    """Short mechanical tick for machine pulse / counters."""
    t = tt(0.05)
    nz = noise_band(0.05, 1100, 5200, seed=seed) * np.exp(-t / 0.0045)
    tone = np.sin(2 * np.pi * 1450 * t) * np.exp(-t / 0.007) * 0.5
    x = (nz + tone) * np.minimum(1, t / 0.001) * np.clip((0.05 - t) / 0.012, 0, 1)
    x /= np.max(np.abs(x)) + 1e-9
    add(dry, start, x, gain, pan=pan, rev=0.12)


def bell(start, f=146.83, dur=5.0, gain=0.44, pan=0.0, rev=0.7, seed=51, bright=0.8):
    """Struck metal bell / museum bowl — inharmonic partials, not a 'Chinese gong' cliché."""
    t = tt(dur)
    r = np.random.default_rng(seed)
    partials = [(1.0, 1.0, 1.8), (2.0, 0.34, 1.35), (2.76, 0.48, 1.05), (4.07, 0.20, 0.72),
                (5.40, 0.26, 0.55), (6.83, 0.12, 0.42), (8.93, 0.13, 0.30), (11.3, 0.06, 0.22), (13.34, 0.045, 0.17)]
    x = np.zeros_like(t)
    for k, a, dec in partials:
        det = 1 + r.uniform(-0.0015, 0.0015)
        x += a * (bright ** (k * 0.35)) * np.sin(2 * np.pi * f * k * det * t + r.uniform(0, 6.28)) * np.exp(-t / (dec * dur / 5.0))
    strike = noise_band(dur, 200, 3200, seed=seed + 2) * np.exp(-t / 0.008) * 0.25
    x = (x + strike) * np.minimum(1, t / 0.004) * np.clip((dur - t) / 0.4, 0, 1)
    x /= np.max(np.abs(x)) + 1e-9
    add(dry, start, x, gain, pan=pan, rev=rev)


def heartbeat(start, gain=0.5, pan=0.0, strength=1.0, rev=0.08):
    """Lub-dub pair."""
    thump(start, f0=72, f1=44, dur=0.24, gain=gain * 0.95, noise_amt=0.12, pan=pan, rev=rev, seed=61, decay=0.075)
    thump(start + 0.155, f0=62, f1=40, dur=0.20, gain=gain * 0.62 * strength, noise_amt=0.08, pan=pan, rev=rev, seed=63, decay=0.065)


def paper_rustle(start, dur=0.65, gain=0.16, pan=0.0, seed=71, lo=900, hi=6500, rev=0.18, shape=1.0):
    """Paper / page move: band noise with crackly envelope."""
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    g = np.random.default_rng(seed)
    x = noise_band(dur, lo, hi, seed=seed)
    # crackle: slow random envelope smoothed
    env = np.abs(g.standard_normal(n))
    k = int(0.012 * SR)
    env = np.convolve(env, np.ones(k) / k, mode='same')
    env = env / (np.max(env) + 1e-9)
    env *= np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.3
    x = x * env * shape
    x /= np.max(np.abs(x)) + 1e-9
    add(dry, start, x, gain, pan=pan, rev=rev)


def whoosh(start, dur=0.9, gain=0.2, pan=0.0, f0=180, f1=1400, seed=81, rev=0.25, up=True):
    x = sweep_noise(dur, f0, f1, bw=1.1, seed=seed)
    n = len(x)
    t = np.arange(n) / SR
    if up:
        env = np.clip(t / (dur * 0.75), 0, 1) ** 2.2 * np.clip((dur - t) / (dur * 0.25), 0, 1)
    else:
        env = np.clip(t / (dur * 0.2), 0, 1) * np.clip((dur - t) / (dur * 0.8), 0, 1) ** 1.8
    x = x * env
    x /= np.max(np.abs(x)) + 1e-9
    add(dry, start, x, gain, pan=pan, rev=rev)


def shimmer(start, dur=2.4, gain=0.12, seed=91, notes=(1174.66, 1479.98, 1760.0, 2349.32), rev=0.8):
    """Delicate high metallic shimmer for the 1904 list / end card."""
    for i, f in enumerate(notes):
        t = tt(dur)
        r = np.random.default_rng(seed + i)
        x = (np.sin(2 * np.pi * f * t + r.uniform(0, 6)) * np.exp(-t / (dur * 0.28)) +
             0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t / (dur * 0.12)))
        x *= np.minimum(1, t / 0.06) * np.clip((dur - t) / 0.5, 0, 1)
        add(dry, start + i * 0.16, x, gain * (0.9 - 0.12 * i), pan=(-0.5 + 0.32 * i), rev=rev)


def string_swell(start, dur, root=73.42, gain=0.2, bright=1.0, seed=101, pan=0.0, rev=0.6):
    """Tense low saw-ish swell (filtered), used in S3 build and transitions."""
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    r = np.random.default_rng(seed)
    x = np.zeros(n)
    for k in range(1, 9):
        x += (1.0 / k ** 1.15) * np.sin(2 * np.pi * root * k * t + r.uniform(0, 6.28))
    x = fft_band(x, 40, 520 * bright, 0.5)
    env = np.clip(t / (dur * 0.82), 0, 1) ** 2.6 * np.clip((dur - t) / (dur * 0.18), 0, 1) ** 0.8
    x = x * env
    x /= np.max(np.abs(x)) + 1e-9
    add(dry, start, x, gain, pan=pan, rev=rev)


# ================================================================ COMPOSITION
# ---- global bed: paper air + very low room tone (whole film) ----
air = noise_band(DUR, 120, 2600, seed=1001)
t_all = np.arange(N) / SR
air_env = 0.55 + 0.45 * np.sin(2 * np.pi * 0.045 * t_all + 0.5) ** 2
air_env *= np.clip(t_all / 1.2, 0, 1) * np.clip((DUR - t_all) / 1.6, 0, 1)
air_l = air * air_env
air_r = np.roll(air, 211) * air_env
add(dry, 0, np.stack([air_l, air_r], 1), 0.035, rev=0.2)

# ---- S1: title / 1,300 years (0.0-6.2) ----
whoosh(0.02, 1.1, gain=0.16, f0=140, f1=900, seed=1101, up=False)
paper_rustle(0.15, 0.8, gain=0.12, pan=-0.2, seed=1102)
drone(0.10, 7.4, [36.71, 73.42, 110.0, 146.83], gain=0.115, attack=2.2, release=2.2, seed=1103, cutoff=360)
# promise motif, quiet
for i, (tm, f, g, p) in enumerate([(0.62, 146.83, 0.16, -0.15), (0.95, 220.0, 0.13, 0.18),
                                   (1.30, 293.66, 0.14, -0.05), (1.68, 349.23, 0.13, 0.22),
                                   (2.42, 440.0, 0.09, 0.1), (3.05, 293.66, 0.10, -0.2)]):
    add(dry, tm, felt(f, dur=3.0), g, pan=p, rev=0.7)
# counter ticks 605 -> 1905 (1.30-2.60)
for i in range(26):
    click(1.30 + i * 0.05, gain=0.030 + 0.012 * (i % 3), pan=0.35 * math.sin(i * 1.7), freq=2400 + 120 * (i % 5), seed=1200 + i)
# seal stamp
stamp(2.10, gain=0.60, pan=0.12, big=1.05)
bell(2.12, f=293.66, dur=2.6, gain=0.065, pan=0.25, rev=0.8, bright=0.7, seed=1205)

# ---- S2: "anyone could sit" (6.2-14.2) ----
paper_rustle(6.10, 0.75, gain=0.15, pan=0.2, seed=2101)
whoosh(6.15, 1.0, gain=0.10, f0=500, f1=2200, seed=2102)
pad([73.42, 110.0, 146.83, 185.0, 220.0], 6.20, 8.4, gain=0.21, attack=1.2, release=1.5, rev=0.85, seed=2103, lfo=0.13)
drone(6.20, 8.2, [36.71, 73.42, 110.0], gain=0.075, attack=1.6, release=1.6, seed=2104, cutoff=320)
# open, hopeful motif in D major/Dorian
for tm, f, g, p in [(6.55, 220.0, 0.15, -0.22), (6.95, 293.66, 0.16, 0.1), (7.35, 329.63, 0.14, 0.25),
                    (7.80, 369.99, 0.15, -0.12), (8.35, 440.0, 0.13, 0.2), (9.05, 329.63, 0.11, -0.22),
                    (9.55, 293.66, 0.12, 0.12), (10.15, 369.99, 0.13, -0.05), (10.75, 440.0, 0.12, 0.18),
                    (11.55, 493.88, 0.09, -0.15), (12.15, 440.0, 0.10, 0.15), (12.75, 329.63, 0.09, 0.0)]:
    add(dry, tm, felt(f, dur=2.8), g, pan=p, rev=0.72)
# poem slips slide in (9.3, 9.65) + round stamp (10.80)
paper_rustle(9.22, 0.55, gain=0.11, pan=0.45, seed=2110, lo=1400, hi=7000)
paper_rustle(9.58, 0.55, gain=0.10, pan=0.55, seed=2111, lo=1400, hi=7000)
stamp(10.80, gain=0.40, pan=0.42, big=0.85)
# gentle high shimmer
shimmer(11.2, 2.2, gain=0.045, seed=2115, notes=(1174.66, 1479.98, 1760.0))
# closing turn toward minor at 13.5
string_swell(13.35, 1.15, root=73.42, gain=0.15, bright=0.8, seed=2120)
thump(13.80, f0=70, f1=42, dur=0.5, gain=0.30, pan=0.0, rev=0.2, seed=2121)

# ---- S3: "most would fail" (14.2-22.2) ----
drone(14.15, 8.4, [36.71, 73.42, 87.31, 110.0], gain=0.17, attack=0.9, release=1.0, seed=3101, cutoff=300)
pad([36.71, 87.31, 110.0, 174.61], 14.20, 8.2, gain=0.145, attack=1.0, release=1.2, rev=0.9, seed=3102, lfo=0.09, rolloff=2.1)
string_swell(14.35, 7.6, root=36.71, gain=0.17, bright=0.95, seed=3103, rev=0.5)
# woodblock press thunk
wood_clack(14.78, gain=0.42, pan=-0.25, pitch=0.62, seed=3110, weight=1.1, rev=0.3)
# closing bars: 6 clacks alternating
for i, tm in enumerate([15.50, 16.00, 16.50, 17.00, 17.50, 18.00]):
    pan = -0.55 if i % 2 == 0 else 0.55
    wood_clack(tm, gain=0.24 + 0.025 * i, pan=pan, pitch=0.78 + 0.04 * i, seed=3120 + i, weight=0.75, rev=0.28)
# heartbeat 14.55 -> 21.6, accelerating 64 -> 78 bpm
hb_t = 14.55
k = 0
while hb_t < 21.85:
    frac = (hb_t - 14.55) / (21.85 - 14.55)
    bpm = 64 + 16 * frac
    gain = 0.28 + 0.34 * frac
    heartbeat(hb_t, gain=gain, pan=0.0, strength=1.0)
    hb_t += 60.0 / bpm
    k += 1
# tension riser into S4a
string_swell(18.6, 3.55, root=73.42, gain=0.21, bright=1.25, seed=3130)
whoosh(21.55, 0.72, gain=0.26, f0=300, f1=1900, seed=3131, up=True)
thump(22.06, f0=92, f1=36, dur=0.7, gain=0.58, noise_amt=0.4, rev=0.28, seed=3132, decay=0.17)
wood_clack(22.07, gain=0.35, pan=0.0, pitch=0.55, seed=3133, weight=1.2, rev=0.35)

# ---- S4a: five gates / 0.94% (22.2-28.6) ----
drone(22.20, 6.7, [36.71, 55.0, 73.42], gain=0.13, attack=0.5, release=1.0, seed=4101, cutoff=280)
pad([36.71, 73.42, 146.83, 174.61], 22.20, 6.6, gain=0.12, attack=0.8, release=1.0, rev=0.75, seed=4102, lfo=0.16)
# machine pulse: 8th notes at 100 bpm (0.30 s), from 22.2 to 28.2
for i in range(20):
    tm = 22.25 + i * 0.30
    if tm > 28.1:
        break
    acc = 1.0 if i % 4 == 0 else 0.55
    ratchet(tm, gain=0.085 * acc, pan=(-0.28 if i % 2 == 0 else 0.28), seed=4110 + i)
    if i % 2 == 0:
        thump(tm, f0=86, f1=48, dur=0.28, gain=0.20 * acc, noise_amt=0.06, rev=0.1, seed=4120 + i, decay=0.07)
# tense two-note ostinato (D3-F3)
for tm in [22.55, 23.75, 24.95, 26.15, 27.35]:
    add(dry, tm, felt(146.83, dur=1.5, bright=0.75, seed=4130), 0.13, pan=-0.3, rev=0.42)
    add(dry, tm + 0.30, felt(174.61, dur=1.4, bright=0.72, seed=4131), 0.115, pan=0.3, rev=0.42)
# five gates drop (dots fall + latch)
gate_t = [23.65, 24.15, 24.65, 25.15, 25.65]
for i, tm in enumerate(gate_t):
    p = -0.6 + 0.3 * i
    if i == 2:  # 乡试: hero gate, heavier
        wood_clack(tm, gain=0.46, pan=0.0, pitch=0.58, seed=4140 + i, weight=1.25, rev=0.38)
        bell(tm, f=110.0, dur=2.6, gain=0.16, pan=0.0, rev=0.65, seed=4150, bright=1.15)
        thump(tm + 0.04, f0=74, f1=36, dur=0.6, gain=0.42, noise_amt=0.25, rev=0.2, seed=4151, decay=0.15)
    else:
        wood_clack(tm, gain=0.34, pan=p, pitch=0.85 + 0.05 * i, seed=4140 + i, weight=0.7, rev=0.3)
# falling dots texture after gates (soft granular ticks)
for i in range(46):
    tm = 23.9 + i * 0.085
    ratchet(tm, gain=0.025 + 0.015 * (i % 3), pan=math.sin(i * 2.1) * 0.6, seed=4160 + i)
# transition whoosh to S4b
whoosh(27.85, 0.78, gain=0.20, f0=500, f1=2600, seed=4170, up=True)
paper_rustle(28.35, 0.55, gain=0.12, pan=0.1, seed=4171)

# ---- S4b: 20,644 cells (28.6-34.6) ----
paper_rustle(28.58, 0.7, gain=0.15, pan=-0.2, seed=5101)
pad([73.42, 110.0, 146.83, 164.81, 220.0], 28.65, 6.2, gain=0.18, attack=1.0, release=1.3, rev=0.85, seed=5102, lfo=0.12)
drone(28.62, 6.1, [36.71, 73.42, 110.0], gain=0.10, attack=0.9, release=1.2, seed=5103, cutoff=320)
# abacus / counter ticks while 20,644 counts up (28.95-30.65)
for i in range(48):
    tm = 28.95 + i * 0.035
    click(tm, gain=0.028 + 0.018 * (1 if i % 5 == 0 else 0), pan=-0.35 + 0.7 * ((i * 37) % 100) / 100.0, freq=1700 + 60 * (i % 7), seed=5110 + i)
# felt motif
for tm, f, g, p in [(28.95, 293.66, 0.14, -0.2), (29.45, 220.0, 0.12, 0.2), (29.95, 329.63, 0.13, -0.1),
                    (30.55, 349.23, 0.13, 0.2), (31.25, 293.66, 0.11, -0.18), (32.05, 220.0, 0.10, 0.1),
                    (32.85, 329.63, 0.09, 0.0)]:
    add(dry, tm, felt(f, dur=2.8), g, pan=p, rev=0.7)
# count locks at 30.65; inset plate at 30.2
thump(30.65, f0=82, f1=43, dur=0.55, gain=0.36, noise_amt=0.2, rev=0.22, seed=5120, decay=0.13)
bell(30.66, f=220.0, dur=2.2, gain=0.07, pan=0.15, rev=0.7, seed=5121, bright=0.8)
paper_rustle(30.18, 0.6, gain=0.11, pan=0.35, seed=5122)
# page turn to S5
whoosh(34.25, 0.62, gain=0.16, f0=900, f1=3000, seed=5130, up=True)
paper_rustle(34.42, 0.62, gain=0.17, pan=0.15, seed=5131)

# ---- S5: archive / 1904 list (34.6-42.4) ----
paper_rustle(34.64, 0.85, gain=0.17, pan=-0.15, seed=6101)
pad([73.42, 110.0, 130.81, 174.61, 220.0], 34.65, 7.9, gain=0.19, attack=1.2, release=1.6, rev=0.88, seed=6102, lfo=0.10)
drone(34.65, 7.6, [36.71, 73.42, 110.0], gain=0.085, attack=1.3, release=1.6, seed=6103, cutoff=310)
# archive motif (F major-ish colour over D minor): F4 A4 E4 D4 / A3 C4 D4
for tm, f, g, p in [(35.05, 349.23, 0.15, -0.18), (35.42, 440.0, 0.13, 0.2), (35.80, 329.63, 0.13, -0.1),
                    (36.28, 293.66, 0.14, 0.15), (36.95, 220.0, 0.11, -0.2), (37.45, 261.63, 0.12, 0.1),
                    (37.98, 293.66, 0.13, -0.05), (38.62, 440.0, 0.11, 0.16), (39.25, 349.23, 0.11, -0.14),
                    (39.92, 440.0, 0.10, 0.12), (40.60, 329.63, 0.09, 0.0), (41.28, 293.66, 0.09, -0.12)]:
    add(dry, tm, felt(f, dur=2.9), g, pan=p, rev=0.72)
# paper slides: plate in at 35.2, stats at 35.8, 8,235 marks tick, band unroll 38.85
paper_rustle(35.20, 0.6, gain=0.12, pan=-0.45, seed=6110)
paper_rustle(35.78, 0.5, gain=0.09, pan=0.35, seed=6111)
for i in range(22):
    click(36.15 + i * 0.052, gain=0.022, pan=0.25 + 0.25 * math.sin(i), freq=1900 + 80 * (i % 4), seed=6120 + i)
# 1904 golden list band unroll: shimmer + warm golden pad
whoosh(38.62, 0.62, gain=0.10, f0=2200, f1=5200, seed=6130, up=True)
shimmer(38.88, 2.8, gain=0.10, seed=6131, notes=(1174.66, 1479.98, 1760.0, 2349.32, 2959.96))
pad([73.42, 110.0, 146.83, 185.0, 293.66], 38.85, 3.4, gain=0.13, attack=1.1, release=1.2, rev=0.9, seed=6132, lfo=0.15)
thump(39.08, f0=66, f1=40, dur=0.7, gain=0.26, noise_amt=0.18, rev=0.28, seed=6133, decay=0.16)
# shadow for "the archive mostly keeps the successful" (40.55): Bb minor colour
pad([58.27, 87.31, 116.54, 146.83, 174.61], 40.35, 2.4, gain=0.135, attack=0.8, release=1.2, rev=0.9, seed=6134, lfo=0.12, rolloff=2.0)
string_swell(41.35, 1.25, root=58.27, gain=0.12, bright=0.8, seed=6135)
# bell = 1905
bell(42.48, f=146.83, dur=6.0, gain=0.50, pan=0.0, rev=0.72, seed=6140, bright=0.95)
thump(42.50, f0=85, f1=34, dur=1.0, gain=0.52, noise_amt=0.3, rev=0.3, seed=6141, decay=0.24)

# ---- S6: 1905 / the logic remains (42.4-49.4) ----
paper_rustle(42.72, 0.9, gain=0.14, pan=-0.25, seed=7101)
# sparse low bed, nearly silent under the edict
drone(42.55, 7.2, [36.71, 55.0, 73.42], gain=0.095, attack=1.6, release=1.5, seed=7102, cutoff=240)
# edict unroll: two wooden rollers
wood_clack(43.05, gain=0.20, pan=-0.35, pitch=0.55, seed=7110, weight=0.8, rev=0.35)
wood_clack(43.32, gain=0.16, pan=0.35, pitch=0.6, seed=7111, weight=0.6, rev=0.35)
# "the exam ended" (45.35): low drop
thump(45.32, f0=78, f1=36, dur=0.9, gain=0.46, noise_amt=0.22, rev=0.3, seed=7120, decay=0.2)
# "the logic did not" (46.4): heartbeat returns, low pulse resumes
heartbeat(46.42, gain=0.44, strength=0.95)
heartbeat(47.36, gain=0.48)
heartbeat(48.32, gain=0.52)
heartbeat(49.28, gain=0.55)
for i, tm in enumerate([46.40, 47.36, 48.32, 49.28]):
    thump(tm, f0=66, f1=40, dur=0.35, gain=0.22, noise_amt=0.06, rev=0.14, seed=7130 + i, decay=0.09)
# returning machine ostinato, low and slow
for i, tm in enumerate([46.55, 47.05, 47.55, 48.05, 48.55, 49.05]):
    add(dry, tm, felt(146.83 if i % 2 == 0 else 174.61, dur=1.2, bright=0.68, seed=7140 + i), 0.105 + 0.008 * i, pan=(-0.25 if i % 2 == 0 else 0.25), rev=0.5)
string_swell(46.8, 2.6, root=36.71, gain=0.15, bright=1.15, seed=7150)
# lift into end card
whoosh(49.12, 0.62, gain=0.13, f0=400, f1=1800, seed=7160, up=True)

# ---- S7: end card (49.4-54.4) ----
pad([73.42, 110.0, 146.83, 185.0, 220.0, 329.63], 49.40, 5.1, gain=0.215, attack=1.0, release=2.1, rev=0.92, seed=8101, lfo=0.10)
drone(49.40, 5.0, [36.71, 73.42, 110.0], gain=0.095, attack=1.2, release=2.2, seed=8102, cutoff=340)
# resolved motif: D4 A4 F#4 D5 / A3
for tm, f, g, p in [(49.80, 293.66, 0.16, -0.18), (50.16, 440.0, 0.14, 0.2), (50.52, 369.99, 0.15, -0.08),
                    (51.02, 587.33, 0.12, 0.16), (51.72, 220.0, 0.12, -0.15), (52.42, 293.66, 0.12, 0.1),
                    (53.05, 369.99, 0.09, -0.05)]:
    add(dry, tm, felt(f, dur=3.2), g, pan=p, rev=0.78)
# soft bell + seal
bell(49.95, f=293.66, dur=4.2, gain=0.12, pan=0.1, rev=0.85, seed=8110, bright=0.75)
stamp(50.24, gain=0.44, pan=0.14, big=0.95)
shimmer(50.7, 2.6, gain=0.045, seed=8115, notes=(1174.66, 1479.98, 1760.0, 2349.32))
# slow heartbeat, fading
heartbeat(50.35, gain=0.20)
heartbeat(51.35, gain=0.16)
heartbeat(52.40, gain=0.12)
heartbeat(53.40, gain=0.07)

# ================================================================ REVERB + MASTER
def make_ir(dur=2.6, decay=0.55, seed=9001, lo=160, hi=5200):
    g = np.random.default_rng(seed)
    n = int(dur * SR)
    t = np.arange(n) / SR
    ir = np.zeros((n, 2))
    for ch in range(2):
        x = g.standard_normal(n) * np.exp(-t / decay)
        x[:int(0.008 * SR)] *= np.linspace(0, 1, int(0.008 * SR))
        x = fft_band(x, lo, hi, 0.4)
        x *= np.clip((dur - t) / 0.3, 0, 1)
        ir[:, ch] = x / (np.sqrt(np.sum(x * x)) + 1e-9)
    return ir


def fft_convolve(x, h):
    n = len(x) + len(h) - 1
    nf = 1 << (n - 1).bit_length()
    X = np.fft.rfft(x, nf)
    H = np.fft.rfft(h, nf)
    y = np.fft.irfft(X * H, nf)[:n]
    return y


ir = make_ir()
wet = np.zeros((N, 2))
for ch in range(2):
    y = fft_convolve(send[:, ch], ir[:, ch])[:N]
    wet[:, ch] = y
# small stereo cross-feed for width
wet2 = np.stack([wet[:, 0] * 0.86 + wet[:, 1] * 0.14, wet[:, 1] * 0.86 + wet[:, 0] * 0.14], axis=1)
mix = dry + wet2 * 0.62

# global gentle cleanup: subsonic highpass + air rolloff + slight glue
for ch in range(2):
    mix[:, ch] = fft_band(mix[:, ch], 26, 15500, 0.6)

# gentle bus compression via soft knee-ish envelope follower (slow)
env = np.max(np.abs(mix), axis=1)
k = int(0.08 * SR)
env_s = np.convolve(env, np.ones(k) / k, mode='same')
thr = 0.32
comp = np.where(env_s > thr, (thr + (env_s - thr) / 2.6) / (env_s + 1e-9), 1.0)
comp = np.convolve(comp, np.ones(int(0.05 * SR)) / int(0.05 * SR), mode='same')
mix *= comp[:, None]

# final fade in/out and peak normalise to -1.0 dBFS
fade_in = int(0.35 * SR)
fade_out = int(1.0 * SR)
mix[:fade_in] *= np.linspace(0, 1, fade_in)[:, None] ** 1.5
mix[-fade_out:] *= np.linspace(1, 0, fade_out)[:, None] ** 1.4
peak = np.max(np.abs(mix))
mix = mix / peak * 0.891  # -1.0 dBFS
mix = np.tanh(mix * 1.02) / np.tanh(1.02) * 0.891

out = sys.argv[1] if len(sys.argv) > 1 else "promo/assets/video/score.wav"
pcm = np.int16(np.clip(mix, -1, 1) * 32767)
with wave.open(out, 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())

# report
def db(x):
    return 20 * math.log10(max(1e-9, x))
print(f"wrote {out}: {DUR:.1f}s, {SR} Hz stereo, peak {db(np.max(np.abs(mix))):.2f} dBFS, rms {db(np.sqrt(np.mean(mix**2))):.2f} dBFS")
sections = [("S1 title", 0, 6.2), ("S2 promise", 6.2, 14.2), ("S3 fail", 14.2, 22.2), ("S4a gates", 22.2, 28.6),
            ("S4b cells", 28.6, 34.6), ("S5 archive", 34.6, 42.4), ("S6 1905", 42.4, 49.4), ("S7 end", 49.4, 54.4)]
for name, a, b in sections:
    seg = mix[int(a * SR):int(b * SR)]
    rms = np.sqrt(np.mean(seg ** 2))
    pk = np.max(np.abs(seg))
    print(f"  {name:11s} {a:5.1f}-{b:5.1f}s  rms {db(rms):6.1f} dBFS  peak {db(pk):6.1f} dBFS")
