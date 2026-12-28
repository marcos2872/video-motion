#!/usr/bin/env node
// Golden render check: compares current previews against approved reference
// images using FFmpeg SSIM and validates final video metadata/quality.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export const GOLDEN_CASES = [
  { id: "phase0-scene-001", reference: "tests/golden-renders/phase0-scene-001.png", current: "projects/demo-phase0/artifacts/previews/scene_001.png", minSsim: 0.97 },
  { id: "phase0-scene-002", reference: "tests/golden-renders/phase0-scene-002.png", current: "projects/demo-phase0/artifacts/previews/scene_002.png", minSsim: 0.97 },
  { id: "full-hook", reference: "tests/golden-renders/full-hook.png", current: "projects/demo-full/artifacts/previews/scene_001.png", minSsim: 0.97 },
  { id: "full-anatomy", reference: "tests/golden-renders/full-anatomy.png", current: "projects/demo-full/artifacts/previews/scene_002.png", minSsim: 0.97 },
  { id: "full-cad", reference: "tests/golden-renders/full-cad.png", current: "projects/demo-full/artifacts/previews/scene_003.png", minSsim: 0.97 },
  { id: "full-outro", reference: "tests/golden-renders/full-outro.png", current: "projects/demo-full/artifacts/previews/scene_004.png", minSsim: 0.97 },
];

function ssim(current, reference) {
  const res = spawnSync("ffmpeg", ["-hide_banner", "-i", current, "-i", reference, "-lavfi", "ssim", "-f", "null", "-"], { encoding: "utf8" });
  const match = (res.stderr || "").match(/All:([\d.]+)/);
  return match ? Number(match[1]) : null;
}

export function checkGolden() {
  const results = [];
  let ok = true;
  for (const c of GOLDEN_CASES) {
    const ref = join(ROOT, c.reference);
    const cur = join(ROOT, c.current);
    if (!existsSync(ref) || !existsSync(cur)) {
      results.push({ id: c.id, ok: false, error: `missing file (ref=${existsSync(ref)}, current=${existsSync(cur)})` });
      ok = false;
      continue;
    }
    const score = ssim(cur, ref);
    const passed = score !== null && score >= c.minSsim;
    if (!passed) ok = false;
    results.push({ id: c.id, ssim: score, minSsim: c.minSsim, ok: passed });
  }
  const quality = JSON.parse(readFileSync(join(ROOT, "projects/demo-full/artifacts/delivery/quality-report.json"), "utf8"));
  const manifest = JSON.parse(readFileSync(join(ROOT, "projects/demo-full/artifacts/delivery/package-manifest.json"), "utf8"));
  const videoOk = quality.passed === true && manifest.video.width === 1080 && manifest.video.height === 1920 && manifest.video.fps === 30 && quality.video.video.codec === "h264" && quality.video.audio.codec === "aac";
  if (!videoOk) ok = false;
  return { ok, results, video: { ok: videoOk, score: quality.score, width: manifest.video.width, height: manifest.video.height, fps: manifest.video.fps, duration: manifest.video.duration_seconds } };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = checkGolden();
  for (const r of report.results) console.log(r.ok ? `PASS ${r.id}: SSIM ${r.ssim}` : `FAIL ${r.id}: ${r.error || `SSIM ${r.ssim} < ${r.minSsim}`}`);
  console.log(report.video.ok ? `PASS video: ${report.video.width}x${report.video.height}@${report.video.fps} ${report.video.duration}s score=${report.video.score}` : `FAIL video: ${JSON.stringify(report.video)}`);
  process.exit(report.ok ? 0 : 1);
}
