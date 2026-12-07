#!/usr/bin/env python3
"""Transcribe generated English clips with Whisper and compare with the manifest.

Usage:
  python3 verify-audio.py MANIFEST AUDIO_DIR [--report FILE] [--model base.en]
                    [--only PREFIX]... [--limit N]

Whisper catches wrong words and gross mispronunciations. It does not judge
subtle accent or vowel quality, so a mismatch is a review flag, not a failure.
"""
import argparse
import json
import os
import re
import sys

import numpy as np
import soundfile as sf


def normalize(text):
    text = str(text).lower()
    text = re.sub(r"[^a-z0-9 ]+", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def load_16k(path):
    import librosa
    data, sr = sf.read(path, dtype="float32")
    if data.ndim > 1:
        data = data.mean(axis=1)
    if sr != 16000:
        data = librosa.resample(data, orig_sr=sr, target_sr=16000)
    return data


def load_wav2vec2():
    import torch
    import torchaudio
    bundle = torchaudio.pipelines.WAV2VEC2_ASR_BASE_960H
    model = bundle.get_model()
    model.eval()
    return model, bundle.get_labels()


def transcribe_wav2vec2(model, labels, audio16):
    """Greedy CTC decode. Less hallucination than Whisper on single words."""
    import torch
    with torch.inference_mode():
        emission, _ = model(torch.from_numpy(audio16).unsqueeze(0))
    ids = emission[0].argmax(dim=-1).tolist()
    out = []
    prev = None
    for index in ids:
        if index != prev and labels[index] != "-":
            out.append(labels[index])
        prev = index
    return "".join(out).replace("|", " ").strip().lower()


def similarity(a, b):
    if not a or not b:
        return 0.0
    import difflib
    return difflib.SequenceMatcher(None, a, b).ratio()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("manifest")
    parser.add_argument("audio_dir")
    parser.add_argument("--report", default=None)
    parser.add_argument("--model", default="tiny.en")
    parser.add_argument("--only", action="append", default=[])
    parser.add_argument("--limit", type=int, default=0)
    parser.add_argument("--backend", default="whisper", choices=["whisper", "wav2vec2"])
    parser.add_argument("--kind", action="append", default=[])
    args = parser.parse_args()

    if args.backend == "wav2vec2":
        model, labels = load_wav2vec2()
    else:
        import whisper
        model = whisper.load_model(args.model, device="cpu")
        labels = None

    manifest = json.load(open(args.manifest, encoding="utf-8"))
    # Narration is Chinese, so the English recognizer cannot check it.
    items = [
        item for item in manifest["items"]
        if item.get("kind") != "narration"
        and (not args.kind or item.get("kind") in args.kind)
        and (not args.only or any(item["key"].startswith(p) for p in args.only))
    ]
    if args.limit:
        items = items[: args.limit]

    results = []
    mismatches = []
    for index, item in enumerate(items, 1):
        path = os.path.join(args.audio_dir, item["key"] + ".ogg")
        if not os.path.exists(path):
            results.append({"key": item["key"], "error": "missing file"})
            mismatches.append(item["key"])
            continue
        audio = load_16k(path)
        if args.backend == "wav2vec2":
            heard = normalize(transcribe_wav2vec2(model, labels, audio))
        else:
            padded = np.concatenate([np.zeros(4000, dtype=np.float32), audio, np.zeros(4000, dtype=np.float32)])
            out = model.transcribe(
                padded,
                language="en",
                fp16=False,
                beam_size=1,
                temperature=0,
                condition_on_previous_text=False,
                without_timestamps=True,
            )
            heard = normalize(out.get("text", ""))
        expected = normalize(item["text"])
        expected_spoken = normalize(item.get("spokenAs", item["text"]))
        score = max(similarity(heard, expected), similarity(heard, expected_spoken))
        entry = {
            "key": item["key"],
            "expected": item["text"],
            "heard": heard,
            "score": round(score, 3),
        }
        results.append(entry)
        if score < 0.8:
            mismatches.append(item["key"])
        if index % 100 == 0:
            print("checked", index, "mismatches", len(mismatches))

    if args.report:
        with open(args.report, "w", encoding="utf-8") as handle:
            json.dump({"results": results, "mismatches": mismatches}, handle, ensure_ascii=False, indent=2)

    print("checked", len(results), "mismatches", len(mismatches))
    for entry in results:
        if entry.get("key") in mismatches:
            print("  ", entry.get("key"), "| expected:", entry.get("expected"), "| heard:", entry.get("heard"))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
