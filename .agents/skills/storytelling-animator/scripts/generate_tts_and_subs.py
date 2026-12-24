import argparse
import asyncio
import base64
import json
import math
import os
import re
import shutil
import struct
import subprocess
import tempfile
import aiohttp
import edge_tts

DEFAULT_STYLE_PROMPT = (
    "Baca dengan gaya bahasa lisan Indonesia yang santai, ekspresif, antusias, "
    "dan mengalir seperti kreator Reels/TikTok. Untuk kata, nama brand, atau kalimat "
    "berbahasa Inggris (misalnya SpaceX, Starlink, Falcon, laser, beta), ucapkan "
    "dengan pelafalan bahasa Inggris yang natural, jangan dieja dengan logat Indonesia."
)


def get_audio_duration_sec(file_path: str) -> float:
    """Measure exact audio duration in seconds using ffprobe."""
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        file_path,
    ]
    result = subprocess.run(cmd, capture_output=True, text=True, check=True)
    return float(result.stdout.strip())


def trim_audio_silence(file_path: str) -> None:
    """Trim leading/trailing dead air and compress long internal pauses (>180ms) for tight Reels pacing."""
    tmp_out = f"{file_path}.trimmed.mp3"
    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        file_path,
        "-af",
        "silenceremove=start_periods=1:start_duration=0.04:start_threshold=-42dB:stop_periods=-1:stop_duration=0.18:stop_threshold=-42dB",
        "-c:a",
        "libmp3lame",
        "-b:a",
        "128k",
        tmp_out,
    ]
    res = subprocess.run(cmd, capture_output=True)
    if res.returncode == 0 and os.path.exists(tmp_out) and os.path.getsize(tmp_out) > 512:
        os.replace(tmp_out, file_path)
    elif os.path.exists(tmp_out):
        os.remove(tmp_out)


def create_silence_mp3(duration_sec: float, output_path: str) -> None:
    """Generate a silent MP3 clip of given duration using ffmpeg."""
    cmd = [
        "ffmpeg",
        "-y",
        "-f",
        "lavfi",
        "-i",
        "anullsrc=r=24000:cl=mono",
        "-t",
        f"{duration_sec:.4f}",
        "-c:a",
        "libmp3lame",
        "-b:a",
        "96k",
        output_path,
    ]
    subprocess.run(cmd, capture_output=True, check=True)


def convert_to_mp3(input_path: str, output_path: str, is_raw_pcm: bool = False) -> None:
    """Convert raw PCM (24kHz mono s16le) or any audio file to MP3 using ffmpeg."""
    if is_raw_pcm:
        cmd = [
            "ffmpeg",
            "-y",
            "-f",
            "s16le",
            "-ar",
            "24000",
            "-ac",
            "1",
            "-i",
            input_path,
            "-c:a",
            "libmp3lame",
            "-b:a",
            "128k",
            output_path,
        ]
    else:
        cmd = [
            "ffmpeg",
            "-y",
            "-i",
            input_path,
            "-c:a",
            "libmp3lame",
            "-b:a",
            "128k",
            output_path,
        ]
    subprocess.run(cmd, capture_output=True, check=True)


def concat_mp3_files(file_list: list[str], output_path: str) -> None:
    """Concatenate multiple MP3 files into a single MP3 using ffmpeg concat demuxer."""
    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False, encoding="utf-8") as f:
        list_path = f.name
        for path in file_list:
            escaped = path.replace("'", "'\\''")
            f.write(f"file '{escaped}'\n")

    try:
        cmd = [
            "ffmpeg",
            "-y",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            list_path,
            "-c:a",
            "libmp3lame",
            "-b:a",
            "128k",
            output_path,
        ]
        subprocess.run(cmd, capture_output=True, check=True)
    finally:
        if os.path.exists(list_path):
            os.remove(list_path)


def extract_audio_levels(audio_path: str, fps: int, output_json: str) -> None:
    """Extract normalized per-frame (0.0-1.0) RMS amplitude levels directly from audio for true lip-sync."""
    sample_rate = 12000
    cmd = [
        "ffmpeg",
        "-v",
        "error",
        "-i",
        audio_path,
        "-ac",
        "1",
        "-ar",
        str(sample_rate),
        "-f",
        "s16le",
        "-",
    ]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    total_samples = len(raw) // 2
    samples_per_frame = max(1, sample_rate // fps)
    rms_values: list[float] = []

    for offset in range(0, total_samples, samples_per_frame):
        chunk = raw[offset * 2 : (offset + samples_per_frame) * 2]
        count = len(chunk) // 2
        if count == 0:
            break
        ints = struct.unpack(f"<{count}h", chunk)
        mean_sq = sum(v * v for v in ints) / count
        rms_values.append(math.sqrt(mean_sq))

    peak = max(rms_values) if rms_values else 1.0
    if peak < 1e-6:
        peak = 1.0
    normalized = [round(min(1.0, (v / peak) * 1.35), 3) for v in rms_values]

    with open(output_json, "w", encoding="utf-8") as f:
        json.dump(normalized, f)


def detect_silences(audio_path: str, noise_db: str = "-32dB", min_dur: float = 0.30) -> list[tuple[float, float]]:
    """Detect silence intervals (start_sec, end_sec) using ffmpeg silencedetect."""
    cmd = [
        "ffmpeg",
        "-i",
        audio_path,
        "-af",
        f"silencedetect=noise={noise_db}:d={min_dur}",
        "-f",
        "null",
        "-",
    ]
    stderr = subprocess.run(cmd, capture_output=True, text=True).stderr
    silences: list[tuple[float, float]] = []
    current_start: float | None = None
    for line in stderr.splitlines():
        m_start = re.search(r"silence_start:\s*([0-9.]+)", line)
        if m_start:
            current_start = float(m_start.group(1))
        m_end = re.search(r"silence_end:\s*([0-9.]+)", line)
        if m_end and current_start is not None:
            silences.append((current_start, float(m_end.group(1))))
            current_start = None
    return silences


def estimate_word_timings_in_window(
    text: str, start_sec: float, end_sec: float, silences: list[tuple[float, float]]
) -> list[dict]:
    """Align words of a scene to actual speech sub-segments inside [start_sec, end_sec]."""
    words = [w for w in text.strip().split() if w]
    if not words or end_sec <= start_sec:
        return []

    # Build speech intervals inside [start_sec, end_sec] by subtracting silence intervals
    speech_spans: list[tuple[float, float]] = []
    cursor = start_sec
    for s_start, s_end in silences:
        if s_end <= start_sec or s_start >= end_sec:
            continue
        seg_end = max(cursor, min(s_start, end_sec))
        if seg_end - cursor > 0.08:
            speech_spans.append((cursor, seg_end))
        cursor = max(cursor, min(s_end, end_sec))
    if end_sec - cursor > 0.08:
        speech_spans.append((cursor, end_sec))

    if not speech_spans:
        speech_spans = [(start_sec, end_sec)]

    total_speech_sec = sum(b - a for a, b in speech_spans)
    weights = [max(2, len(re.sub(r"[^a-zA-Z0-9]", "", w))) for w in words]
    total_weight = sum(weights)

    # Map each word sequentially onto the active speech spans (skipping silence gaps!)
    timings: list[dict] = []
    span_idx = 0
    span_pos = speech_spans[0][0]

    for w, weight in zip(words, weights):
        word_dur = (weight / total_weight) * total_speech_sec
        remaining = word_dur
        w_start = span_pos
        w_end = span_pos

        while remaining > 1e-4 and span_idx < len(speech_spans):
            s_a, s_b = speech_spans[span_idx]
            if span_pos < s_a:
                span_pos = s_a
                w_start = span_pos
            avail = s_b - span_pos
            if remaining <= avail:
                span_pos += remaining
                w_end = span_pos
                remaining = 0.0
            else:
                remaining -= avail
                w_end = s_b
                span_idx += 1
                if span_idx < len(speech_spans):
                    span_pos = speech_spans[span_idx][0]

        timings.append(
            {
                "word": w,
                "startMs": round(w_start * 1000.0),
                "endMs": round(max(w_start + 0.06, w_end) * 1000.0),
            }
        )

    return timings


def estimate_word_timings(text: str, duration_sec: float) -> list[dict]:
    """Distribute word timestamps proportionally by character length and punctuation pauses."""
    words = [w for w in text.strip().split() if w]
    if not words or duration_sec <= 0:
        return []

    weights = []
    for w in words:
        base = max(2, len(w))
        if w.endswith((".", "!", "?")):
            base += 4
        elif w.endswith((",", ":", ";")):
            base += 2
        weights.append(base)

    total_weight = sum(weights)
    total_ms = duration_sec * 1000.0
    cursor_ms = 0.0
    timings = []

    for w, weight in zip(words, weights):
        word_ms = (weight / total_weight) * total_ms
        speak_ms = word_ms * 0.88
        timings.append(
            {
                "word": w,
                "startMs": round(cursor_ms),
                "endMs": round(cursor_ms + speak_ms),
            }
        )
        cursor_ms += word_ms

    return timings


async def synthesize_scene_edge(
    text: str, voice: str, rate: str, out_mp3: str, retries: int = 3
) -> list[dict]:
    """Synthesize a single scene narration via Edge TTS with retries."""
    last_err: Exception | None = None
    for attempt in range(1, retries + 1):
        communicate = edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary")
        word_timings = []
        try:
            with open(out_mp3, "wb") as audio_file:
                async for chunk in communicate.stream():
                    if chunk["type"] == "audio":
                        audio_file.write(chunk["data"])
                    elif chunk["type"] == "WordBoundary":
                        start_ms = chunk["offset"] // 10000
                        duration_ms = chunk["duration"] // 10000
                        word_timings.append(
                            {
                                "word": chunk["text"],
                                "startMs": start_ms,
                                "endMs": start_ms + duration_ms,
                            }
                        )
            return word_timings
        except Exception as exc:
            last_err = exc
            if attempt < retries:
                await asyncio.sleep(1.5 * attempt)

    raise RuntimeError(f"Edge TTS failed after {retries} attempts ({voice}): {last_err}") from last_err


async def synthesize_scene_gemini(
    session: aiohttp.ClientSession,
    text: str,
    voice: str,
    model: str,
    style_prompt: str,
    api_key: str,
    out_mp3: str,
    retries: int = 3,
) -> list[dict]:
    """Synthesize a single scene narration via Gemini Native TTS API."""
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    prompt_text = f"{style_prompt}: {text}" if style_prompt else text
    payload = {
        "contents": [{"parts": [{"text": prompt_text}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "voiceConfig": {
                    "prebuiltVoiceConfig": {
                        "voiceName": voice,
                    }
                }
            },
        },
    }

    last_err: Exception | None = None
    for attempt in range(1, retries + 1):
        try:
            async with session.post(url, json=payload, timeout=aiohttp.ClientTimeout(total=60)) as resp:
                if resp.status != 200:
                    err_text = await resp.text()
                    raise RuntimeError(f"HTTP {resp.status}: {err_text[:300]}")
                data = await resp.json()

            parts = data["candidates"][0]["content"]["parts"]
            inline = next(p["inlineData"] for p in parts if "inlineData" in p)
            audio_bytes = base64.b64decode(inline["data"])
            mime_type = inline.get("mimeType", "audio/L16;codec=pcm;rate=24000")

            with tempfile.NamedTemporaryFile(delete=False, suffix=".raw") as tmp_raw:
                tmp_raw.write(audio_bytes)
                raw_path = tmp_raw.name

            try:
                is_pcm = "pcm" in mime_type.lower() or "l16" in mime_type.lower()
                convert_to_mp3(raw_path, out_mp3, is_raw_pcm=is_pcm)
            finally:
                if os.path.exists(raw_path):
                    os.remove(raw_path)

            duration_sec = get_audio_duration_sec(out_mp3)
            return estimate_word_timings(text, duration_sec)
        except Exception as exc:
            last_err = exc
            if attempt < retries:
                await asyncio.sleep(1.5 * attempt)

    raise RuntimeError(f"Gemini TTS failed after {retries} attempts ({voice}): {last_err}") from last_err


def process_external_audio(
    storyboard_path: str,
    output_dir: str,
    from_audio: str,
    fps: int,
    sync_storyboard: bool,
) -> None:
    """Import an external audio file (e.g. from AI Studio UI), generate captions, and sync storyboard."""
    os.makedirs(output_dir, exist_ok=True)
    with open(storyboard_path, "r", encoding="utf-8") as f:
        storyboard = json.load(f)

    scenes = storyboard.get("scenes", [])
    if not scenes:
        raise ValueError("Storyboard tidak memiliki array 'scenes' yang valid.")

    audio_path = os.path.join(output_dir, "voiceover.mp3")
    captions_path = os.path.join(output_dir, "captions.json")
    levels_path = os.path.join(output_dir, "audio_levels.json")

    if os.path.abspath(from_audio) != os.path.abspath(audio_path):
        if from_audio.lower().endswith(".mp3"):
            shutil.copy2(from_audio, audio_path)
        else:
            convert_to_mp3(from_audio, audio_path, is_raw_pcm=False)

    total_sec = get_audio_duration_sec(audio_path)
    total_frames = math.ceil(total_sec * fps)
    extract_audio_levels(audio_path, fps, levels_path)
    silences = detect_silences(audio_path)

    # Compute expected proportional split points, then snap each scene boundary to the nearest silence gap!
    scene_weights = [max(5, len(s.get("narration", "").strip())) for s in scenes]
    total_weight = sum(scene_weights)
    boundaries = [0.0]
    cum_weight = 0.0
    used_silences: set[int] = set()

    for idx in range(len(scenes) - 1):
        cum_weight += scene_weights[idx]
        expected_sec = (cum_weight / total_weight) * total_sec
        best_i = -1
        best_score = float("inf")
        for s_i, (s_start, s_end) in enumerate(silences):
            if s_i in used_silences:
                continue
            mid = (s_start + s_end) / 2.0
            if mid <= boundaries[-1] + 1.2 or mid >= total_sec - 1.2:
                continue
            dur = s_end - s_start
            dist = abs(mid - expected_sec)
            if dist <= 3.5:
                # Prefer longer silence gaps close to expected scene end
                score = dist - (dur * 2.2)
                if score < best_score:
                    best_score = score
                    best_i = s_i
        if best_i != -1:
            used_silences.add(best_i)
            s_start, s_end = silences[best_i]
            # Place scene transition right near the end of the silence gap (0.18s before speech resumes)
            boundaries.append(round(max(s_start, s_end - 0.18), 3))
        else:
            boundaries.append(round(expected_sec, 3))

    boundaries.append(round(total_sec, 3))

    all_word_timings: list[dict] = []
    for idx, scene in enumerate(scenes):
        s_start = boundaries[idx]
        s_end = boundaries[idx + 1]
        scene["duration_sec"] = round(s_end - s_start, 3)
        narration = scene.get("narration", "").strip()
        all_word_timings.extend(estimate_word_timings_in_window(narration, s_start, s_end, silences))

    with open(captions_path, "w", encoding="utf-8") as cap_file:
        json.dump(all_word_timings, cap_file, indent=2, ensure_ascii=False)

    if sync_storyboard:
        storyboard["fps"] = fps
        storyboard["totalDurationSec"] = round(total_sec, 3)
        storyboard["totalFrames"] = total_frames
        with open(storyboard_path, "w", encoding="utf-8") as f:
            json.dump(storyboard, f, indent=2, ensure_ascii=False)

    print(f"Audio eksternal tersimpan di: {audio_path}")
    print(f"Captions tersimpan di: {captions_path}")
    print(f"Audio levels (60fps lip-sync) tersimpan di: {levels_path}")
    print(f"Total durasi audio: {total_sec:.2f}s ({total_frames} frames @ {fps}fps)")
    print(f"Total kata dipetakan: {len(all_word_timings)}")


async def generate_audio_and_timestamps(
    storyboard_path: str,
    output_dir: str,
    provider: str,
    voice: str,
    rate: str,
    model: str,
    style_prompt: str,
    gap_ms: int,
    fps: int,
    sync_storyboard: bool,
    single_call: bool = False,
    trim_silence: bool = True,
) -> None:
    os.makedirs(output_dir, exist_ok=True)
    with open(storyboard_path, "r", encoding="utf-8") as f:
        storyboard = json.load(f)

    scenes = storyboard.get("scenes", [])
    if not scenes:
        raise ValueError("Storyboard tidak memiliki array 'scenes' yang valid.")

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if provider == "gemini" and not api_key:
        raise EnvironmentError(
            "GEMINI_API_KEY belum diset. Export GEMINI_API_KEY atau gunakan --from-audio / --provider edge."
        )

    audio_path = os.path.join(output_dir, "voiceover.mp3")
    captions_path = os.path.join(output_dir, "captions.json")

    if single_call and provider == "gemini":
        full_text = " ".join(s.get("narration", "").strip() for s in scenes if s.get("narration", "").strip())
        async with aiohttp.ClientSession() as session:
            await synthesize_scene_gemini(
                session, full_text, voice, model, style_prompt, api_key, audio_path
            )
        process_external_audio(
            storyboard_path=storyboard_path,
            output_dir=output_dir,
            from_audio=audio_path,
            fps=fps,
            sync_storyboard=sync_storyboard,
        )
        return

    all_word_timings: list[dict] = []
    concat_inputs: list[str] = []
    accumulated_ms = 0.0

    async with aiohttp.ClientSession() as session:
        with tempfile.TemporaryDirectory() as tmpdir:
            silence_path = os.path.join(tmpdir, "silence.mp3")
            if gap_ms > 0 and len(scenes) > 1:
                create_silence_mp3(gap_ms / 1000.0, silence_path)

            for idx, scene in enumerate(scenes):
                narration = scene.get("narration", "").strip()
                scene_id = scene.get("id", f"scene_{idx + 1:02d}")
                scene_mp3 = os.path.join(tmpdir, f"{scene_id}.mp3")

                if narration:
                    if provider == "gemini":
                        scene_words = await synthesize_scene_gemini(
                            session, narration, voice, model, style_prompt, api_key, scene_mp3
                        )
                    else:
                        scene_words = await synthesize_scene_edge(narration, voice, rate, scene_mp3)

                    if trim_silence:
                        trim_audio_silence(scene_mp3)

                    speech_sec = get_audio_duration_sec(scene_mp3)
                    if not scene_words:
                        scene_words = estimate_word_timings(narration, speech_sec)
                else:
                    speech_sec = float(scene.get("duration_sec", 2.0))
                    create_silence_mp3(speech_sec, scene_mp3)
                    scene_words = []

                for w in scene_words:
                    all_word_timings.append(
                        {
                            "word": w["word"],
                            "startMs": round(accumulated_ms + w["startMs"]),
                            "endMs": round(accumulated_ms + w["endMs"]),
                        }
                    )

                concat_inputs.append(scene_mp3)
                scene_total_sec = speech_sec

                if idx < len(scenes) - 1 and gap_ms > 0:
                    concat_inputs.append(silence_path)
                    scene_total_sec += gap_ms / 1000.0

                scene["duration_sec"] = round(scene_total_sec, 3)
                accumulated_ms += scene_total_sec * 1000.0

            concat_mp3_files(concat_inputs, audio_path)

    final_duration_sec = get_audio_duration_sec(audio_path)
    total_frames = math.ceil(final_duration_sec * fps)
    extract_audio_levels(audio_path, fps, os.path.join(output_dir, "audio_levels.json"))

    with open(captions_path, "w", encoding="utf-8") as cap_file:
        json.dump(all_word_timings, cap_file, indent=2, ensure_ascii=False)

    if sync_storyboard:
        storyboard["fps"] = fps
        storyboard["totalDurationSec"] = round(final_duration_sec, 3)
        storyboard["totalFrames"] = total_frames
        with open(storyboard_path, "w", encoding="utf-8") as f:
            json.dump(storyboard, f, indent=2, ensure_ascii=False)

    print(f"Provider: {provider} | Voice: {voice}")
    print(f"Audio tersimpan di: {audio_path}")
    print(f"Captions tersimpan di: {captions_path}")
    print(f"Total durasi audio: {final_duration_sec:.2f}s ({total_frames} frames @ {fps}fps)")
    print(f"Total kata terdeteksi: {len(all_word_timings)}")
    if sync_storyboard:
        print(f"Storyboard disinkronkan: {storyboard_path}")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Generate TTS voiceover (Edge or Gemini AI Studio), word captions, and sync storyboard."
    )
    parser.add_argument("--storyboard", default="project/storyboard.json", help="Path to storyboard.json")
    parser.add_argument("--out", default="project/audio", help="Output directory for audio & captions")
    parser.add_argument(
        "--provider",
        choices=["edge", "gemini"],
        default="edge",
        help="TTS provider: 'edge' (free) or 'gemini' (AI Studio human-like TTS, requires GEMINI_API_KEY)",
    )
    parser.add_argument(
        "--voice",
        default=None,
        help="Voice ID (edge default: id-ID-GadisNeural; gemini default: Puck)",
    )
    parser.add_argument("--rate", default="+18%", help="Speech rate for Edge TTS (e.g. +18%%)")
    parser.add_argument(
        "--model",
        default="gemini-2.5-flash-preview-tts",
        help="Gemini TTS model name",
    )
    parser.add_argument(
        "--style-prompt",
        default=DEFAULT_STYLE_PROMPT,
        help="Speaking style instruction for Gemini TTS",
    )
    parser.add_argument(
        "--from-audio",
        default=None,
        help="Import existing audio file (e.g. downloaded from aistudio.google.com/generate-speech)",
    )
    parser.add_argument("--gap-ms", type=int, default=80, help="Pause between scenes in milliseconds (default: 80)")
    parser.add_argument("--fps", type=int, default=60, help="Video FPS for totalFrames calculation")
    parser.add_argument("--no-sync", action="store_true", help="Do not update storyboard.json durations")
    parser.add_argument("--no-trim-silence", action="store_true", help="Disable automatic silence trimming on TTS clips")
    parser.add_argument(
        "--single-call",
        action="store_true",
        help="Synthesize full script in 1 Gemini API call (saves quota / avoids 429 RPM limits)",
    )
    args = parser.parse_args()

    if args.from_audio:
        process_external_audio(
            storyboard_path=args.storyboard,
            output_dir=args.out,
            from_audio=args.from_audio,
            fps=args.fps,
            sync_storyboard=not args.no_sync,
        )
        return

    resolved_voice = args.voice or (
        "Orus" if args.provider == "gemini" else "en-US-AndrewMultilingualNeural"
    )
    asyncio.run(
        generate_audio_and_timestamps(
            storyboard_path=args.storyboard,
            output_dir=args.out,
            provider=args.provider,
            voice=resolved_voice,
            rate=args.rate,
            model=args.model,
            style_prompt=args.style_prompt,
            gap_ms=args.gap_ms,
            fps=args.fps,
            sync_storyboard=not args.no_sync,
            single_call=args.single_call,
            trim_silence=not args.no_trim_silence,
        )
    )


if __name__ == "__main__":
    main()
