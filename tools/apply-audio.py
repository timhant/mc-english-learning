#!/usr/bin/env python3
"""Install generated audio into the resource pack and rebuild the definitions.

Usage:
  python3 apply-audio.py SRC_DIR RP_DIR

SRC_DIR holds the generated clips named <key>.ogg.
RP_DIR is the resource pack root, for example EnglishLearning_RP.

Only the clips this pipeline owns are replaced: keys ending in _en, phoneme
keys starting with ph_, and guide narration keys starting with tutorial.
Chinese clips are left untouched. Definitions are rebuilt from the files that
exist afterwards, so no orphan file or definition remains.
"""
import json
import os
import shutil
import sys

STREAM_PREFIXES = ("phrase.", "sentence.", "tutorial.")


def key_of(name):
    key = name[:-4]
    if key.startswith("eng."):
        key = key[4:]
    return key


def owns(key):
    return key.endswith("_en") or key.startswith("ph_") or key.startswith("tutorial.")


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        return 2
    src_dir, rp_dir = sys.argv[1], sys.argv[2]
    dst_dir = os.path.join(rp_dir, "sounds", "eng")
    os.makedirs(dst_dir, exist_ok=True)

    sources = sorted(name for name in os.listdir(src_dir) if name.endswith(".ogg"))
    if not sources:
        print("no clips found in", src_dir)
        return 1

    # Remove the clips this pipeline owns, in both naming styles.
    removed = 0
    for name in sorted(os.listdir(dst_dir)):
        if not name.endswith(".ogg"):
            continue
        if owns(key_of(name)):
            os.remove(os.path.join(dst_dir, name))
            removed += 1

    for name in sources:
        shutil.copyfile(os.path.join(src_dir, name), os.path.join(dst_dir, name))

    # Build definitions from the files that exist now.
    files = {}
    for name in sorted(os.listdir(dst_dir)):
        if not name.endswith(".ogg"):
            continue
        key = key_of(name)
        if key in files and name.startswith("eng."):
            # Prefer the plain file name when both styles exist.
            os.remove(os.path.join(dst_dir, name))
            continue
        files[key] = name

    definitions = {}
    for key in sorted(files):
        sound = {"name": "sounds/eng/" + files[key][:-4], "volume": 1.0}
        if key.startswith(STREAM_PREFIXES):
            sound["stream"] = True
        definitions["eng." + key] = {"category": "ui", "sounds": [sound]}

    payload = {"format_version": "1.14.0", "sound_definitions": definitions}
    out = os.path.join(rp_dir, "sounds", "sound_definitions.json")
    with open(out, "w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False, indent=2)
        handle.write("\n")

    print("removed", removed, "installed", len(sources), "definitions", len(definitions))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
