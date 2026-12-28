import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "../..");

function readJson(...parts) {
  return JSON.parse(readFileSync(join(ROOT, ...parts), "utf8"));
}

test("Fase 0: artefatos entregues e reexecução idempotente", () => {
  const q = readJson("projects/demo-phase0/artifacts/delivery/quality-report.json");
  assert.equal(q.passed, true);
  assert.ok(q.score >= 80);
  assert.ok(existsSync(join(ROOT, "projects/demo-phase0/artifacts/delivery/phase0-test.mp4")));
  const out = execFileSync("node", ["orchestrator/run-phase0.mjs"], { cwd: ROOT, encoding: "utf8", timeout: 60000 });
  assert.match(out, /task_skipped: package_delivery cache hit/);
  assert.match(out, /run_completed/);
  const state = readJson("projects/demo-phase0/state.json");
  assert.equal(state.current_state, "COMPLETED");
});

test("Fase 4/5: pipeline editorial completo entregue e reexecução reaproveita cache", () => {
  const q = readJson("projects/demo-full/artifacts/delivery/quality-report.json");
  assert.equal(q.passed, true);
  assert.equal(q.score, 100);
  assert.ok(q.claims.length >= 2);
  assert.ok(q.sources.length >= 2);
  assert.ok(q.assets.length >= 2);
  const manifest = readJson("projects/demo-full/artifacts/delivery/package-manifest.json");
  assert.equal(manifest.video.width, 1080);
  assert.equal(manifest.video.height, 1920);
  assert.equal(manifest.video.fps, 30);
  assert.ok(manifest.video.duration_seconds >= 30 && manifest.video.duration_seconds <= 65);
  assert.equal(manifest.narration.provider, "boson-higgs-tts");
  assert.ok(manifest.costs.by_currency.USD > 0);
  assert.ok(existsSync(join(ROOT, "projects/demo-full/artifacts/delivery/video.mp4")));
  assert.ok(existsSync(join(ROOT, "projects/demo-full/artifacts/delivery/captions.vtt")));
  const out = execFileSync("node", ["orchestrator/run-project.mjs", "--project", "projects/demo-full"], { cwd: ROOT, encoding: "utf8", timeout: 120000 });
  assert.match(out, /task_skipped: render_video cache hit/);
  assert.match(out, /run_completed/);
  assert.equal(readJson("projects/demo-full/state.json").current_state, "COMPLETED");
});

test("Asset registry contém assets aprovados reutilizáveis", () => {
  const index = readJson("asset-library/index.json");
  const assets = Object.values(index.assets);
  assert.ok(assets.length >= 2);
  assert.ok(assets.every((a) => a.status === "APPROVED"));
  assert.ok(assets.some((a) => a.asset_type === "svg"));
  assert.ok(assets.some((a) => a.asset_type === "cad_3d"));
});
