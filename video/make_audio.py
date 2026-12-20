"""Build narration + market ambience + BGM/SFX mix for the 20s Cung–Cầu video.

Outputs (all under video/out/audio):
  clips/s1..s4.wav   VN narration clips (edge-tts, vi-VN-HoaiMyNeural)
  voice_track.wav    19.4s bed with the four clips placed at scene offsets
  ambience.wav       20s soft morning-market bed (fades out before graph scene)
  events.json        SFX timeline (mirrors EVENTS in video/index.html)
  mix_stage1.wav     BGM + SFX + voice, loudnorm -14 LUFS (engine mix_master)
  ../final_audio.wav BGM + SFX + voice + ambience, loudnorm -14 LUFS
"""
import asyncio
import json
import os
import subprocess
import sys
import wave

import numpy as np
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out", "audio")
CLIPS = os.path.join(OUT, "clips")
ENGINE = os.path.join(os.path.expanduser("~"), ".cache", "doorlessai", "explainer-video")
sys.path.insert(0, os.path.join(ENGINE, "core", "audio"))

SR = 48000
VOICE_LEN = 19.4  # build_master_mix adds 0.6s tail -> 20.0s
FINAL_LEN = 20.0
VOICE = "vi-VN-HoaiMyNeural"

# (id, text, rate, start offset seconds, max allowed duration)
SCRIPT = [
    ("s1", "Quầy cam tươi giữa chợ đang bán hai mươi nghìn đồng một ký.", "+8%", 0.55, 4.20),
    ("s2", "Giá giảm còn mười nghìn, lượng cầu tăng vọt, nhưng hàng đã vơi.", "+16%", 5.05, 4.20),
    ("s3", "Đường cầu xanh dốc xuống, đường cung cam dốc lên, gặp nhau tại điểm cân bằng.", "+14%", 10.20, 4.75),
    ("s4", "Khi lượng cung bằng lượng cầu, giá cân bằng xuất hiện.", "+8%", 15.65, 3.75),
]

EVENTS = [
    {"t": 0.45, "sfx": "whoosh", "gain": 0.3},
    {"t": 0.9, "sfx": "chime", "gain": 0.22},
    {"t": 5.0, "sfx": "pop", "gain": 0.56},
    {"t": 5.08, "sfx": "chime", "gain": 0.48},
    {"t": 6.28, "sfx": "click", "gain": 0.3},
    {"t": 7.0, "sfx": "click", "gain": 0.3},
    {"t": 7.72, "sfx": "click", "gain": 0.3},
    {"t": 8.36, "sfx": "click", "gain": 0.3},
    {"t": 9.32, "sfx": "riser", "gain": 0.4},
    {"t": 9.46, "sfx": "whoosh", "gain": 0.55},
    {"t": 10.5, "sfx": "marker", "gain": 0.48},
    {"t": 11.62, "sfx": "marker", "gain": 0.48},
    {"t": 12.98, "sfx": "chime", "gain": 0.62},
    {"t": 15.0, "sfx": "whoosh", "gain": 0.34},
    {"t": 16.32, "sfx": "whoosh", "gain": 0.36},
    {"t": 16.98, "sfx": "stamp", "gain": 0.46},
    {"t": 18.95, "sfx": "chime", "gain": 0.24},
]


def read_wav(path):
    with wave.open(path, "rb") as w:
        assert w.getframerate() == SR and w.getnchannels() == 2 and w.getsampwidth() == 2, path
        raw = w.readframes(w.getnframes())
    return np.frombuffer(raw, dtype=np.int16).astype(np.float64).reshape(-1, 2) / 32768.0


def write_wav(path, arr):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    data = np.clip(arr, -1.0, 1.0)
    pcm = np.round(data * 32767.0).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def to_48k_stereo(src, dst):
    subprocess.run(
        ["ffmpeg", "-y", "-i", src, "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", dst],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )


async def synth_once(text, rate, wav_path):
    import edge_tts

    mp3 = wav_path[:-4] + ".mp3"
    com = edge_tts.Communicate(text, voice=VOICE, rate=rate)
    with open(mp3, "wb") as f:
        async for chunk in com.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
    if not os.path.exists(mp3) or os.path.getsize(mp3) < 1024:
        raise RuntimeError("empty edge-tts response")
    to_48k_stereo(mp3, wav_path)
    os.unlink(mp3)


async def synth(text, rate, wav_path):
    last = None
    for attempt in range(6):
        try:
            await synth_once(text, rate, wav_path)
            return
        except Exception as exc:  # network hiccups happen with edge-tts
            last = exc
            await asyncio.sleep(1.5 * (attempt + 1))
    raise RuntimeError(f"TTS failed for {wav_path}: {last}")


def build_voice_track(clip_info):
    n = int(round(VOICE_LEN * SR))
    track = np.zeros((n, 2), dtype=np.float64)
    fade = int(0.012 * SR)
    for sid, offset, path, dur in clip_info:
        clip = read_wav(path)
        ramp = np.linspace(0.0, 1.0, fade)[:, None]
        clip[:fade] *= ramp
        clip[-fade:] *= ramp[::-1]
        i0 = int(round(offset * SR))
        i1 = min(n, i0 + len(clip))
        track[i0:i1] += clip[: i1 - i0]
    return track


def build_ambience():
    rng = np.random.default_rng(20261220)
    n = int(round(FINAL_LEN * SR))
    t = np.arange(n) / SR

    def band(lo, hi, order=2):
        b, a = signal.butter(order, [lo / (SR / 2), hi / (SR / 2)], btype="band")
        return signal.lfilter(b, a, rng.standard_normal(n))

    def lowpass(hi, order=2):
        b, a = signal.butter(order, hi / (SR / 2), btype="low")
        return signal.lfilter(b, a, rng.standard_normal(n))

    def slow_env(freqs):
        e = np.zeros(n)
        for f, w in freqs:
            e += w * np.sin(2 * np.pi * f * t + rng.uniform(0, 2 * np.pi))
        return 0.62 + 0.38 * np.tanh(e * 0.85)

    # layered crowd murmur (three overlapping voice bands, slow babble envelopes)
    m1 = band(280, 700) * slow_env([(0.37, 1.0), (0.91, 0.6), (1.7, 0.35)])
    m2 = band(650, 1400) * slow_env([(0.53, 1.0), (1.23, 0.5), (2.1, 0.3)])
    m3 = band(1300, 2400) * slow_env([(0.71, 1.0), (1.9, 0.5)])
    crowdL = 0.8 * m1 + 0.5 * m2 + 0.25 * np.roll(m3, 240)
    crowdR = 0.8 * np.roll(m1, 180) + 0.55 * m2 + 0.35 * np.roll(m3, 60)
    crowd = np.stack([crowdL, crowdR], axis=1)
    crowd *= 0.015 / np.sqrt(np.mean(crowd ** 2))

    # soft breeze
    br = lowpass(170) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.13 * t + 0.7))
    breeze = np.stack([br, np.roll(br, 300)], axis=1)
    breeze *= 0.0065 / np.sqrt(np.mean(breeze ** 2))

    amb = crowd + breeze

    def add_at(sig, t0, pan):
        i0 = int(round(t0 * SR))
        i1 = min(n, i0 + len(sig))
        if i1 <= i0:
            return
        amb[i0:i1, 0] += sig[: i1 - i0] * np.sqrt((1 - pan) / 2)
        amb[i0:i1, 1] += sig[: i1 - i0] * np.sqrt((1 + pan) / 2)

    # small market details: wooden/basket clinks
    for tc, freq, amp, pan in [
        (1.05, 1150, 0.025, -0.40), (2.45, 880, 0.020, 0.35), (3.35, 1480, 0.017, -0.20),
        (4.55, 990, 0.022, 0.45), (6.00, 1250, 0.020, -0.50), (7.15, 820, 0.017, 0.20),
        (8.30, 1320, 0.015, 0.50), (9.00, 960, 0.014, -0.30),
    ]:
        tt = np.arange(int(0.16 * SR)) / SR
        s = (np.sin(2 * np.pi * freq * tt) + 0.45 * np.sin(2 * np.pi * freq * 2.76 * tt)) * np.exp(-tt / 0.032) * amp
        s[: int(0.002 * SR)] *= np.linspace(0, 1, int(0.002 * SR))
        add_at(s, tc, pan)

    # a couple of light bird chirps
    for tc, f0, f1, amp, pan in [(0.85, 3200.0, 4300.0, 0.010, -0.55), (1.01, 3400.0, 4400.0, 0.007, -0.55), (7.55, 3600.0, 4500.0, 0.008, 0.55)]:
        tt = np.arange(int(0.11 * SR)) / SR
        f = f0 + (f1 - f0) * (tt / tt[-1])
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / tt[-1]) ** 2 * amp
        add_at(s, tc, pan)

    env = np.clip(t / 0.45, 0, 1) ** 1.5 * (1 - np.clip((t - 9.65) / 0.95, 0, 1)) ** 1.5
    amb *= env[:, None]
    return amb


def measure_loudness(path):
    p = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", path, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True,
    )
    txt = p.stderr
    return json.loads(txt[txt.rfind("{"): txt.rfind("}") + 1])


def loudnorm(src_wav, dst_wav, target_i=-14.0):
    m = measure_loudness(src_wav)
    af = (
        f"loudnorm=I={target_i}:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
        f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"
    )
    subprocess.run(
        ["ffmpeg", "-y", "-i", src_wav, "-af", af, "-ar", str(SR), "-ac", "2", dst_wav],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )


async def main():
    os.makedirs(CLIPS, exist_ok=True)
    info = []
    for sid, text, rate, offset, max_dur in SCRIPT:
        path = os.path.join(CLIPS, f"{sid}.wav")
        await synth(text, rate, path)
        dur = len(read_wav(path)) / SR
        print(f"[tts] {sid} rate={rate} dur={dur:.2f}s offset={offset:.2f} end={offset + dur:.2f} (max {max_dur:.2f})", flush=True)
        if dur > max_dur:
            raise RuntimeError(f"{sid} too long: {dur:.2f}s > {max_dur:.2f}s — raise rate or shorten text")
        info.append((sid, offset, path, dur))
        await asyncio.sleep(0.6)

    write_wav(os.path.join(OUT, "voice_track.wav"), build_voice_track(info))
    write_wav(os.path.join(OUT, "ambience.wav"), build_ambience())
    with open(os.path.join(OUT, "events.json"), "w", encoding="utf-8") as f:
        json.dump(EVENTS, f)

    from mix_master import build_master_mix

    stage1 = os.path.join(OUT, "mix_stage1.wav")
    res = build_master_mix(
        duration=FINAL_LEN,
        out_wav=stage1,
        bgm_style="minimal_pad",
        bgm_gain=0.22,
        events=EVENTS,
        voice_path=os.path.join(OUT, "voice_track.wav"),
        voice_offset=0.0,
    )
    print("[mix] stage1:", json.dumps(res), flush=True)

    m1 = read_wav(stage1)
    amb = build_ambience()
    n = int(round(FINAL_LEN * SR))
    m1 = m1[:n]
    if len(m1) < n:
        m1 = np.vstack([m1, np.zeros((n - len(m1), 2))])
    master = m1 + amb[:n]
    peak = float(np.max(np.abs(master)))
    if peak > 0.96:
        master *= 0.94 / peak
    pre = os.path.join(OUT, "mix_pre.wav")
    write_wav(pre, master)
    final = os.path.join(HERE, "out", "final_audio.wav")
    loudnorm(pre, final)
    m = measure_loudness(final)
    dur = len(read_wav(final)) / SR
    print(f"[done] {final} dur={dur:.3f}s integrated={float(m['input_i']):.2f} LUFS truepeak={float(m['input_tp']):.2f} dBTP LRA={float(m['input_lra']):.2f}", flush=True)


if __name__ == "__main__":
    asyncio.run(main())
