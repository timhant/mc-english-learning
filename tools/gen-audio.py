#!/usr/bin/env python3
"""Generate the English audio set from tools/audio-manifest.json.

Usage:
  python3 gen-audio.py MANIFEST OUT_DIR [--report FILE] [--only PREFIX]...
                    [--force] [--jobs N] [--items] [--phonemes] [--limit N]

For every item the script synthesizes speech with edge-tts, trims silence,
normalizes loudness on the speech region and writes a 48 kHz mono OGG.

For every phoneme it synthesizes a carrier word, locates the target sound with
wav2vec2 forced alignment, refines the cut with band energy, applies class
gates and writes the isolated sound.

It writes OUT_DIR/durations.json and a report with per clip metrics.
Existing files are skipped unless --force is given.
"""
import argparse
import asyncio
import json
import math
import os
import re
import subprocess
import sys
import tempfile

import numpy as np
import soundfile as sf

SR = 48000
HOP = 0.010          # analysis hop in seconds
WIN = 0.020          # analysis window in seconds
VOWEL_BAND = (500, 2500)
HIGH_BAND = (3000, 10000)
LOW_BAND = (100, 1200)
VOWEL_DROP_STRICT_DB = 25.0  # vowel end and onset detection
VOWEL_DROP_MILD_DB = 20.0    # vowel span detection
ANCHOR_SLACK_S = 0.040       # how far past the aligned token start a cut may sit
STOP_TAIL_S = 0.070   # keep this much vowel after a stop burst
PHONEME_HEAD_S = 0.015
PHONEME_TAIL_S = 0.040


def run(cmd, check=True):
    return subprocess.run(cmd, capture_output=True, text=True, check=check)


# ----------------------------------------------------------------- synthesis

async def synth_all(tasks, jobs):
    import edge_tts

    sem = asyncio.Semaphore(jobs)

    async def one(text, voice, rate, path):
        async with sem:
            for attempt in range(4):
                try:
                    await edge_tts.Communicate(text, voice, rate=rate).save(path)
                    if os.path.exists(path) and os.path.getsize(path) > 500:
                        return True
                except Exception as error:  # network hiccup, retry
                    print("  retry", text, attempt, str(error)[:80])
                await asyncio.sleep(1.5 * (attempt + 1))
            return False

    return await asyncio.gather(*[one(*task) for task in tasks])


def mp3_to_wav(mp3, wav):
    run(["ffmpeg", "-v", "error", "-y", "-i", mp3, "-ar", str(SR), "-ac", "1", wav])


# ----------------------------------------------------------------- analysis

def load_wav(path):
    data, sr = sf.read(path, dtype="float32")
    if data.ndim > 1:
        data = data.mean(axis=1)
    return data, sr


def frame_db(x, sr, band=None):
    """Per frame energy in dB, optionally limited to a frequency band."""
    hop = int(sr * HOP)
    win = int(sr * WIN)
    if len(x) < win:
        x = np.pad(x, (0, win - len(x)))
    count = 1 + (len(x) - win) // hop
    idx = np.arange(win)[None, :] + hop * np.arange(count)[:, None]
    frames = x[idx]
    if band is not None:
        spec = np.fft.rfft(frames * np.hanning(win), axis=1)
        freqs = np.fft.rfftfreq(win, 1 / sr)
        mask = (freqs >= band[0]) & (freqs < band[1])
        power = (np.abs(spec[:, mask]) ** 2).sum(axis=1)
    else:
        power = (frames ** 2).sum(axis=1)
    return 10 * np.log10(power + 1e-12)


def speech_bounds(x, sr, rel_db=-50.0, floor_db=-65.0):
    total = frame_db(x, sr)
    peak = total.max()
    threshold = max(peak + rel_db, floor_db)
    frames = np.where(total > threshold)[0]
    if len(frames) == 0:
        return 0, len(x)
    start = int(frames[0] * HOP * sr)
    end = int(min(len(x), (frames[-1] * HOP + WIN) * sr))
    return start, end


def band_ratio(x, sr, band):
    if len(x) < 32:
        return 0.0
    spec = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2
    freqs = np.fft.rfftfreq(len(x), 1 / sr)
    mask = (freqs >= band[0]) & (freqs < band[1])
    total = spec.sum() + 1e-12
    return float(spec[mask].sum() / total)


def longest_run(mask):
    best = (0, 0)
    start = None
    for i, value in enumerate(mask):
        if value and start is None:
            start = i
        if (not value or i == len(mask) - 1) and start is not None:
            end = i if not value else i + 1
            if end - start > best[1] - best[0]:
                best = (start, end)
            start = None
    return best


# ----------------------------------------------------------------- loudness

def measure_lufs(x, sr):
    """Integrated loudness and true peak of a clip, padded for stable metering."""
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, "m.wav")
        pad = max(0.0, 1.5 - len(x) / sr)
        sf.write(wav, x, sr, subtype="PCM_16")
        cmd = [
            "ffmpeg", "-hide_banner", "-i", wav,
            "-af", "apad=whole_dur=%.3f,ebur128=peak=true" % (len(x) / sr + pad),
            "-f", "null", "-",
        ]
        out = run(cmd, check=False).stderr
        tail = out.split("Summary:")[-1] if "Summary:" in out else out
        m = re.search(r"I:\s+(-?[0-9.]+) LUFS", tail)
        p = re.search(r"Peak:\s+(-?[0-9.]+) dBFS", tail)
        return (float(m.group(1)) if m else None, float(p.group(1)) if p else None)


def limit_peak(x, sr, max_tp):
    peak_db = 20 * math.log10(max(1e-9, float(np.abs(x).max())))
    if peak_db <= max_tp:
        return x
    with tempfile.TemporaryDirectory() as tmp:
        src = os.path.join(tmp, "a.wav")
        dst = os.path.join(tmp, "b.wav")
        sf.write(src, x, sr, subtype="PCM_16")
        limit = 10 ** (max_tp / 20)
        run([
            "ffmpeg", "-v", "error", "-y", "-i", src,
            "-af", "alimiter=limit=%.4f:attack=2:release=30:level=false" % limit,
            "-ar", str(sr), "-ac", "1", dst,
        ], check=False)
        out, _ = sf.read(dst, dtype="float32")
    return out if len(out) else x


def normalize_loudness(x, sr, target, max_tp):
    """Bring the clip to the target loudness, limiting the true peak."""
    measured, _ = measure_lufs(x, sr)
    if measured is None or measured < -60:
        return x, None
    y = x
    current = measured
    for _ in range(4):
        y = y * (10 ** ((target - current) / 20))
        y = limit_peak(y, sr, max_tp)
        current, _ = measure_lufs(y, sr)
        if current is None or abs(current - target) <= 0.4:
            break
    return y, current


def fades(x, sr, head=0.003, tail=0.010):
    y = x.copy()
    n_in = min(len(y), int(sr * head))
    n_out = min(len(y), int(sr * tail))
    if n_in > 1:
        y[:n_in] *= np.linspace(0, 1, n_in, dtype=np.float32)
    if n_out > 1:
        y[-n_out:] *= np.linspace(1, 0, n_out, dtype=np.float32)
    return y


def write_ogg(x, sr, path):
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, "o.wav")
        sf.write(wav, x, sr, subtype="PCM_16")
        run([
            "ffmpeg", "-v", "error", "-y", "-i", wav,
            "-ar", str(sr), "-ac", "1", "-c:a", "libvorbis", "-q:a", "4", path,
        ])


def duration_ms(path):
    out = run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
               "-of", "csv=p=0", path], check=False).stdout.strip()
    return int(round(float(out or 0) * 1000))


# ----------------------------------------------------------------- alignment

class Aligner:
    def __init__(self):
        import torch
        import torchaudio
        self.torch = torch
        self.torchaudio = torchaudio
        bundle = torchaudio.pipelines.WAV2VEC2_ASR_BASE_960H
        self.model = bundle.get_model()
        self.labels = bundle.get_labels()
        self.model.eval()

    def spans(self, x, sr, text):
        torch = self.torch
        torchaudio = self.torchaudio
        wave = torch.from_numpy(x.astype(np.float32)).unsqueeze(0)
        if sr != 16000:
            wave = torchaudio.functional.resample(wave, sr, 16000)
        with torch.inference_mode():
            emission, _ = self.model(wave)
        emission = torch.log_softmax(emission, dim=-1)
        chars = [c for c in text.upper() if c in self.labels]
        tokens = [self.labels.index(c) for c in chars]
        aligned, scores = torchaudio.functional.forced_align(
            emission, torch.tensor([tokens], dtype=torch.int32), blank=0
        )
        merged = torchaudio.functional.merge_tokens(aligned[0], scores[0].exp())
        frame_s = wave.shape[1] / emission.shape[1] / 16000
        return [
            {
                "char": chars[i],
                "start": float(span.start * frame_s),
                "end": float(span.end * frame_s),
                "score": float(span.score),
            }
            for i, span in enumerate(merged)
        ]


# ----------------------------------------------------------------- phonemes

def extract(x, sr, carrier, spans):
    """Return (start_sample, end_sample, info) for the target sound."""
    # Phoneme cuts keep the tighter threshold so weak tails do not leak in.
    start_speech, end_speech = speech_bounds(x, sr, -35.0, -60.0)
    i0, i1 = carrier["span"]
    i1 = min(i1, len(spans) - 1)
    anchor_start = spans[i0]["start"]
    anchor_end = spans[i1]["end"]

    vowel = frame_db(x, sr, VOWEL_BAND)
    hop = HOP
    f_start = int(max(0, (anchor_start - 0.20) / hop))
    f_end = int(min(len(vowel), (anchor_end + 0.20) / hop))
    if f_end <= f_start:
        f_start, f_end = 0, len(vowel)
    peak = float(vowel[f_start:f_end].max())
    strict = vowel >= peak - VOWEL_DROP_STRICT_DB
    mild = vowel >= peak - VOWEL_DROP_MILD_DB

    mode = carrier["mode"]
    info = {
        "mode": mode,
        "anchor": [round(anchor_start, 3), round(anchor_end, 3)],
        "vowel_peak_db": round(peak, 1),
    }

    def frame_to_sample(frame):
        return int(max(0, min(len(x), frame * hop * sr)))

    if mode == "whole":
        return start_speech, end_speech, info

    if mode == "medial":
        # longest vowel run that touches the anchor
        run_start, run_end = longest_run(mild[f_start:f_end])
        run_start += f_start
        run_end += f_start
        if run_end <= run_start:
            return frame_to_sample(f_start), frame_to_sample(f_end), info
        return frame_to_sample(run_start), frame_to_sample(run_end), info

    if mode == "final":
        # cut right after the last clear vowel frame, but never later than a
        # little past the aligned start of the consonant
        last = np.where(strict[f_start:f_end])[0]
        vowel_end = f_start + last[-1] + 1 if len(last) else f_start
        anchor_cut = int((anchor_start + ANCHOR_SLACK_S) / hop)
        boundary = max(f_start, min(vowel_end, anchor_cut))
        return frame_to_sample(boundary), end_speech, info

    if mode in ("initial", "stop"):
        drop = carrier.get("onsetDropDb", VOWEL_DROP_STRICT_DB)
        onset_mask = vowel >= peak - drop
        first = np.where(onset_mask[f_start:f_end])[0]
        onset = f_start + first[0] if len(first) else f_end
        end = frame_to_sample(onset)
        if mode == "stop":
            end = min(end_speech, end + int(STOP_TAIL_S * sr))
        return start_speech, end, info

    if mode == "vowel":
        first = np.where(mild[f_start:f_end])[0]
        if len(first) == 0:
            return frame_to_sample(f_start), end_speech, info
        return frame_to_sample(f_start + first[0]), end_speech, info

    raise ValueError("unknown mode " + mode)


def apply_margins(start, end, sr, total):
    start = max(0, start - int(PHONEME_HEAD_S * sr))
    end = min(total, end + int(PHONEME_TAIL_S * sr))
    return start, end


LEAK_LIMIT_DB = {
    "fricative": -6.0,
    "nasal": -2.0,
    "liquid": -2.0,
    "glide": -2.0,
}


def gate_phoneme(clip, sr, sound, carrier, carrier_vowel_peak):
    """Class gates on the cut clip, measured before loudness normalization."""
    reasons = []
    ms = len(clip) / sr * 1000
    gates = sound["gates"]
    if ms < gates["min"]:
        reasons.append("too_short_%dms" % round(ms))
    if ms > gates["max"]:
        reasons.append("too_long_%dms" % round(ms))

    high = band_ratio(clip, sr, HIGH_BAND)
    low = band_ratio(clip, sr, LOW_BAND)
    vowel_db = frame_db(clip, sr, VOWEL_BAND)
    peak_vowel = float(vowel_db.max()) if len(vowel_db) else -120.0
    vowel_delta = peak_vowel - carrier_vowel_peak

    cls = carrier.get("gateClass", sound["class"])
    if cls == "fricative":
        if sound["id"] in ("z", "v", "th_voiced"):
            if high < 0.12:
                reasons.append("weak_high_band_%.2f" % high)
        elif high < 0.30:
            reasons.append("weak_high_band_%.2f" % high)
    if cls == "nasal" and high > 0.25:
        reasons.append("nasal_has_high_band_%.2f" % high)
    if cls == "vowel" and high > 0.35:
        reasons.append("vowel_has_high_band_%.2f" % high)
    limit = LEAK_LIMIT_DB.get(cls)
    if limit is not None and vowel_delta > limit:
        reasons.append("vowel_leak_%.1fdB" % vowel_delta)

    return {
        "ms": round(ms),
        "high": round(high, 3),
        "low": round(low, 3),
        "vowel_delta_db": round(vowel_delta, 1),
        "reasons": reasons,
    }


def build_phoneme(sound, manifest, work, aligner):
    """Try the main carrier, then the alternative. Return (clip, report)."""
    voice = voice_for(manifest, "phoneme")
    rate = manifest["rates"]["phoneme"]
    target = manifest["loudness"]["targetLufs"]
    max_tp = manifest["loudness"]["maxTruePeak"]
    attempts = [sound["carrier"]]
    if sound["carrier"].get("alt"):
        attempts.append(sound["carrier"]["alt"])

    best = None
    reports = []
    for carrier in attempts:
        text = carrier["text"]
        base = os.path.join(work, sound["key"] + "_" + re.sub(r"[^a-z]", "", text))
        mp3 = base + ".mp3"
        wav = base + ".wav"
        if not os.path.exists(mp3):
            ok = asyncio.run(synth_all([(text, voice, rate, mp3)], 1))[0]
            if not ok:
                reports.append({"carrier": text, "error": "synthesis failed"})
                continue
        if not os.path.exists(wav):
            mp3_to_wav(mp3, wav)
        x, sr = load_wav(wav)
        spans = aligner.spans(x, sr, text)
        if len(spans) <= carrier["span"][1]:
            reports.append({"carrier": text, "error": "alignment too short"})
            continue
        carrier_vowel_peak = float(frame_db(x, sr, VOWEL_BAND).max())
        start, end, info = extract(x, sr, carrier, spans)
        start, end = apply_margins(start, end, sr, len(x))
        clip = x[start:end].copy()
        if len(clip) < int(0.05 * sr):
            reports.append({"carrier": text, "error": "empty clip"})
            continue
        clip = fades(clip, sr, 0.005, 0.020)
        metrics = gate_phoneme(clip, sr, sound, carrier, carrier_vowel_peak)
        clip, lufs = normalize_loudness(clip, sr, target, max_tp)
        metrics["lufs"] = lufs
        metrics["carrier"] = text
        metrics["mode"] = carrier["mode"]
        metrics["anchor"] = info.get("anchor")
        reports.append(metrics)
        candidate = (len(metrics["reasons"]), clip, metrics)
        if best is None or candidate[0] < best[0]:
            best = candidate
        if candidate[0] == 0:
            break

    if best is None:
        return None, {"key": sound["key"], "id": sound["id"], "error": "no candidate", "attempts": reports}
    _, clip, metrics = best
    return clip, {
        "key": sound["key"],
        "id": sound["id"],
        "class": sound["class"],
        "chosen": metrics,
        "review": len(metrics["reasons"]) > 0,
        "attempts": reports,
    }


# ----------------------------------------------------------------- items

def voice_for(manifest, kind):
    voices = manifest.get("voices") or {}
    return voices.get(kind) or voices.get("default") or manifest["voice"]


def build_item(item, manifest, work, out_dir, force=False):
    voice = voice_for(manifest, item["kind"])
    rate = manifest["rates"][item["kind"]]
    head = int(manifest["trim"]["headMs"] / 1000 * SR)
    tail = int(manifest["trim"]["tailMs"] / 1000 * SR)
    target = manifest["loudness"]["targetLufs"]
    max_tp = manifest["loudness"]["maxTruePeak"]

    mp3 = os.path.join(work, item["key"] + ".mp3")
    wav = os.path.join(work, item["key"] + ".wav")
    if force:
        for stale in (mp3, wav):
            if os.path.exists(stale):
                os.remove(stale)
    if not os.path.exists(mp3):
        ok = asyncio.run(synth_all([(item["text"], voice, rate, mp3)], 1))[0]
        if not ok:
            return {"key": item["key"], "error": "synthesis failed"}
    if not os.path.exists(wav):
        mp3_to_wav(mp3, wav)
    x, sr = load_wav(wav)
    start, end = speech_bounds(x, sr)
    start = max(0, start - head)
    end = min(len(x), end + tail)
    clip = x[start:end].copy()
    clip = fades(clip, sr)
    clip, lufs = normalize_loudness(clip, sr, target, max_tp)
    out = os.path.join(out_dir, item["key"] + ".ogg")
    write_ogg(clip, sr, out)

    speech_ms = int(round((end - start - head - tail) / sr * 1000))
    speech_ms = max(50, speech_ms)
    return {
        "key": item["key"],
        "kind": item["kind"],
        "text": item["text"],
        "file_ms": duration_ms(out),
        "speech_ms": speech_ms,
        "lufs": lufs,
        "review": lufs is None,
    }


# ----------------------------------------------------------------- main

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("manifest")
    parser.add_argument("out_dir")
    parser.add_argument("--report", default=None)
    parser.add_argument("--only", action="append", default=[])
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--retrim", action="store_true",
                        help="rebuild clips from cached speech, without new synthesis")
    parser.add_argument("--jobs", type=int, default=6)
    parser.add_argument("--items", action="store_true")
    parser.add_argument("--phonemes", action="store_true")
    parser.add_argument("--limit", type=int, default=0)
    args = parser.parse_args()

    manifest = json.load(open(args.manifest, encoding="utf-8"))
    out_dir = args.out_dir
    work = os.path.join(out_dir, "_work")
    os.makedirs(out_dir, exist_ok=True)
    os.makedirs(work, exist_ok=True)

    want_items = args.items or not args.phonemes
    want_phonemes = args.phonemes or not args.items

    def selected(key):
        return not args.only or any(key.startswith(prefix) for prefix in args.only)

    durations = {"items": {}, "phonemes": {}}
    report = {"items": [], "phonemes": []}

    # ---- items
    if want_items:
        items = [item for item in manifest["items"] if selected(item["key"])]
        if args.limit:
            items = items[: args.limit]
        pending = [
            item for item in items
            if args.force or args.retrim
            or not os.path.exists(os.path.join(out_dir, item["key"] + ".ogg"))
        ]
        print("items total", len(items), "to build", len(pending))
        tasks = [
            (item["text"], voice_for(manifest, item["kind"]), manifest["rates"][item["kind"]],
             os.path.join(work, item["key"] + ".mp3"))
            for item in pending
            if args.force or not os.path.exists(os.path.join(work, item["key"] + ".mp3"))
        ]
        if tasks:
            results = asyncio.run(synth_all(tasks, args.jobs))
            print("synth ok", sum(1 for r in results if r), "of", len(results))
        for item in items:
            out = os.path.join(out_dir, item["key"] + ".ogg")
            if os.path.exists(out) and not args.force and not args.retrim:
                durations["items"][item["key"]] = {
                    "file_ms": duration_ms(out),
                    "speech_ms": None,
                }
                continue
            entry = build_item(item, manifest, work, out_dir, args.force)
            report["items"].append(entry)
            if "error" in entry:
                print("  FAIL", entry["key"], entry["error"])
                continue
            durations["items"][item["key"]] = {
                "file_ms": entry["file_ms"],
                "speech_ms": entry["speech_ms"],
            }
            print("  item", entry["key"], entry["file_ms"], "ms speech", entry["speech_ms"])

    # ---- phonemes
    if want_phonemes:
        sounds = [sound for sound in manifest["phonemes"] if selected(sound["key"])]
        if args.limit:
            sounds = sounds[: args.limit]
        aligner = Aligner()
        for sound in sounds:
            out = os.path.join(out_dir, sound["key"] + ".ogg")
            if os.path.exists(out) and not args.force:
                durations["phonemes"][sound["key"]] = {"file_ms": duration_ms(out)}
                continue
            clip, entry = build_phoneme(sound, manifest, work, aligner)
            report["phonemes"].append(entry)
            if clip is None:
                print("  FAIL", sound["key"], entry.get("error"))
                continue
            write_ogg(clip, SR, out)
            durations["phonemes"][sound["key"]] = {"file_ms": duration_ms(out)}
            chosen = entry["chosen"]
            print("  phoneme", sound["key"], chosen["carrier"], chosen["ms"], "ms",
                  "review" if entry["review"] else "ok", chosen["reasons"])

    with open(os.path.join(out_dir, "durations.json"), "w", encoding="utf-8") as handle:
        json.dump(durations, handle, ensure_ascii=False, indent=2)
    if args.report:
        with open(args.report, "w", encoding="utf-8") as handle:
            json.dump(report, handle, ensure_ascii=False, indent=2)

    reviews = [p for p in report["phonemes"] if p.get("review")]
    failed = [p for p in report["phonemes"] if "error" in p]
    print("phonemes built", len(report["phonemes"]), "review", len(reviews), "failed", len(failed))
    print("items built", len(report["items"]))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
