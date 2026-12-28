import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "../..");

function readJson(...parts) {
  return JSON.parse(readFileSync(join(ROOT, ...parts), "utf8"));
}

test("Vídeo demo-full entregue em videos/ com markdowns, áudio, frames e cache idempotente", () => {
  const dir = "videos/demo-full";
  const q = readJson(dir, "meta/quality-report.json");
  assert.equal(q.passed, true);
  assert.equal(q.score, 100);
  assert.ok(q.claims.length >= 2);
  assert.ok(q.sources.length >= 2);
  assert.ok(q.assets.length >= 2);
  const manifest = readJson(dir, "meta/manifest.json");
  assert.equal(manifest.video.path, "videos/demo-full/video.mp4");
  assert.equal(manifest.video.width, 1080);
  assert.equal(manifest.video.height, 1920);
  assert.equal(manifest.video.fps, 30);
  assert.ok(manifest.video.duration_seconds >= 30 && manifest.video.duration_seconds <= 65);
  assert.equal(manifest.narration.provider, "boson-higgs-tts");
  assert.ok(existsSync(join(ROOT, dir, "video.mp4")));
  assert.ok(existsSync(join(ROOT, dir, "audio/captions.vtt")));
  assert.ok(existsSync(join(ROOT, dir, "research.md")));
  assert.ok(existsSync(join(ROOT, dir, "script.md")));
  assert.ok(existsSync(join(ROOT, dir, "fact-check.md")));
  assert.ok(existsSync(join(ROOT, dir, "storyboard.md")));
  assert.ok(existsSync(join(ROOT, dir, "quality.md")));
  assert.ok(existsSync(join(ROOT, dir, "README.md")));
  assert.ok(existsSync(join(ROOT, dir, "frames/scene_001.png")));
  assert.ok(existsSync(join(ROOT, dir, "audio/mix.wav")));
  assert.ok(!existsSync(join(ROOT, dir, "pi-durable.sqlite")));
  const out = execFileSync("node", ["scripts/video.mjs", "stage", "demo-full", "package"], { cwd: ROOT, encoding: "utf8", timeout: 300000 });
  assert.match(out, /task_skipped: render_video cache hit/);
  assert.match(out, /run_completed/);
  assert.equal(readJson(dir, "meta/state.json").current_state, "COMPLETED");
});

test("Asset registry contém assets aprovados reutilizáveis e biblioteca pesquisável", () => {
  const index = readJson("asset-library/index.json");
  const assets = Object.values(index.assets);
  assert.ok(assets.length >= 2);
  assert.ok(assets.every((a) => a.status === "APPROVED"));
  assert.ok(assets.some((a) => a.asset_type === "svg"));
  assert.ok(assets.some((a) => a.asset_type === "cad_3d"));
  const search = JSON.parse(execFileSync("node", ["scripts/video.mjs", "search", "pistão", "--json"], { cwd: ROOT, encoding: "utf8" }));
  assert.ok(search.results.some((r) => r.video_id === "demo-full"));
});
