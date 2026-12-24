#!/usr/bin/env python3
"""
Auto word-level caption alignment using local faster-whisper.
Outputs Remotion-compatible captions.json: [{"word": "...", "startMs": 120, "endMs": 450}, ...]

Usage:
  python align_whisper.py <audio_file> <output_captions.json> [--model small] [--lang id]
"""
import argparse
import json
import subprocess
from pathlib import Path
import numpy as np
from faster_whisper import WhisperModel


def load_audio_16k_float32(audio_path: str) -> np.ndarray:
    cmd = [
        "ffmpeg", "-v", "error", "-i", audio_path,
        "-ac", "1", "-ar", "16000", "-f", "f32le", "pipe:1",
    ]
    raw = subprocess.check_output(cmd)
    return np.frombuffer(raw, dtype=np.float32)


def align_audio(audio_path: str, output_json: str, model_size: str = "small", language: str = "id", lag_ms: int = 80):
    print(f"[faster-whisper] Loading model '{model_size}' (int8 CPU)...")
    model = WhisperModel(model_size, device="cpu", compute_type="int8")
    audio_np = load_audio_16k_float32(audio_path)
    segments, info = model.transcribe(
        audio_np,
        language=language,
        word_timestamps=True,
        vad_filter=True,
        vad_parameters=dict(min_silence_duration_ms=250),
    )
    print(f"[faster-whisper] Detected language={info.language} (prob={info.language_probability:.2f}), duration={info.duration:.2f}s")

    words = []
    for seg in segments:
        if not seg.words:
            continue
        for w in seg.words:
            txt = (w.word or "").strip()
            if not txt:
                continue
            start_ms = max(0, int(round(w.start * 1000)) + lag_ms)
            end_ms = max(start_ms + 80, int(round(w.end * 1000)) + lag_ms)
            words.append({"word": txt, "startMs": start_ms, "endMs": end_ms})

    out = Path(output_json)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(words, indent=2, ensure_ascii=False))
    print(f"[faster-whisper] Wrote {len(words)} word-level timestamps -> {out}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("audio", help="Path to input .wav or .mp3 voiceover")
    parser.add_argument("output", help="Path to output captions.json")
    parser.add_argument("--model", default="small", help="Whisper model size (tiny, base, small, medium)")
    parser.add_argument("--lang", default="id", help="Language code (default: id)")
    parser.add_argument("--lag-ms", type=int, default=80, help="Reading comfort offset in ms")
    args = parser.parse_args()
    align_audio(args.audio, args.output, args.model, args.lang, args.lag_ms)
