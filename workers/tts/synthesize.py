"""Deterministic offline TTS worker: job JSON -> per-sentence WAVs + timings.json.

Runs offline (--network none) with espeak-ng. One WAV per sentence gives exact
durations for subtitle timing and timeline alignment.
"""
import json
import subprocess
import sys
import wave
from pathlib import Path


def synthesize(job: dict, out_dir: Path) -> dict:
    out_dir.mkdir(parents=True, exist_ok=True)
    voice = job.get("voice", "pt-br")
    speed = int(job.get("speed", 150))
    sections_out = []
    total_samples = 0
    sample_rate = None
    for section in job.get("sections", []):
        sid = section["section_id"]
        sentences_out = []
        for idx, item in enumerate(section.get("sentences", [])):
            text = item if isinstance(item, str) else item["text"]
            filename = f"{sid}_s{idx + 1:02d}.wav"
            wav_path = out_dir / filename
            subprocess.run(
                ["espeak-ng", "-v", voice, "-s", str(speed), "-w", str(wav_path), text],
                check=True,
                capture_output=True,
            )
            with wave.open(str(wav_path), "rb") as w:
                frames = w.getnframes()
                rate = w.getframerate()
                channels = w.getnchannels()
                width = w.getsampwidth()
            total_samples += frames
            sample_rate = sample_rate or rate
            sentences_out.append({
                "index": idx,
                "text": text,
                "file": filename,
                "duration_seconds": round(frames / rate, 4),
                "frames": frames,
                "sample_rate": rate,
                "channels": channels,
                "sample_width": width,
            })
        sections_out.append({"section_id": sid, "sentences": sentences_out})
    return {
        "schema_version": "1.0",
        "provider": "espeak-ng-container",
        "engine": "espeak-ng 1.52.0",
        "voice": voice,
        "speed_wpm": speed,
        "sample_rate": sample_rate,
        "total_samples": total_samples,
        "sections": sections_out,
    }


def main() -> int:
    if len(sys.argv) < 3:
        print("usage: synthesize.py <job.json> <output-dir>", file=sys.stderr)
        return 2
    job = json.loads(Path(sys.argv[1]).read_text())
    out_dir = Path(sys.argv[2])
    result = synthesize(job, out_dir)
    (out_dir / "timings.json").write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n")
    print(f"synthesized {sum(len(s['sentences']) for s in result['sections'])} sentences -> {out_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
