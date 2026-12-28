import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { canTransition, ProjectState } from "../../orchestrator/lib/state.mjs";

test("state transitions are validated against the allowed graph", () => {
  assert.equal(canTransition("CREATED", "ASSET_PRODUCTION"), true);
  assert.equal(canTransition("ASSET_PRODUCTION", "SCENE_RENDERING"), true);
  assert.equal(canTransition("CREATED", "COMPLETED"), false);
  assert.equal(canTransition("CREATED", "COMPLETED"), false);
  assert.equal(canTransition("COMPLETED", "CREATED"), false);
  assert.equal(canTransition("COMPLETED", "ASSET_PRODUCTION"), true);
  assert.equal(canTransition("EDITING", "STORYBOARDING"), true);
});

test("ProjectState persists, validates transitions and caches outputs by hash", () => {
  const dir = mkdtempSync(join(tmpdir(), "video-motion-state-"));
  try {
    writeFileSync(join(dir, "out.txt"), "hello");
    const stateFile = join(dir, "state.json");
    const state = new ProjectState(stateFile, dir);
    state.setProject("proj");
    state.setState("ASSET_PRODUCTION", "test");

    assert.throws(() => state.setState("COMPLETED", "skip"), /Invalid project state transition/);

    const inputHash = "abc123";
    state.beginTask("demo", { inputHash, idempotencyKey: "proj:demo:abc" });
    state.completeTask("demo", ["out.txt"]);
    assert.equal(state.isCached("demo", inputHash), true);
    assert.equal(state.isCached("demo", "different-input"), false);
    assert.equal(new ProjectState(stateFile, dir).state.tasks.demo.outputs[0].sha256.length, 64);

    writeFileSync(join(dir, "out.txt"), "changed");
    assert.equal(state.isCached("demo", inputHash), false);

    const raw = JSON.parse(readFileSync(stateFile, "utf8"));
    assert.equal(raw.tasks.demo.status, "completed");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
