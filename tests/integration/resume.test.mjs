import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hashInput } from "../../orchestrator/lib/hash.mjs";
import { CancelledError, createLogger, Metrics, runTask } from "../../orchestrator/lib/runner.mjs";
import { ProjectState } from "../../orchestrator/lib/state.mjs";

function setup() {
  const root = mkdtempSync(join(tmpdir(), "vmf-resume-"));
  const projectDir = join(root, "projects/p");
  mkdirSync(projectDir, { recursive: true });
  const state = new ProjectState(join(projectDir, "state.json"), root);
  state.setProject("p");
  const logger = createLogger(projectDir);
  // silence logs in tests
  logger.info = () => {};
  logger.warn = () => {};
  logger.error = () => {};
  logger.log = () => {};
  const metrics = new Metrics(projectDir);
  return { root, projectDir, state, logger, metrics };
}

test("interrupted task retries, persists outputs and resumes without duplicating work", async () => {
  const { root, projectDir, state, logger, metrics } = setup();
  try {
    const calls = { a: 0, b: 0 };
    const outA = join(projectDir, "a.txt");
    const outB = join(projectDir, "b.txt");
    const taskA = {
      name: "task_a", targetState: "RESEARCHING", projectDir, inputs: { x: 1 },
      fn: async () => { calls.a += 1; writeFileSync(outA, "A"); return ["projects/p/a.txt"]; },
    };
    const taskB = {
      name: "task_b", targetState: "SCRIPTING", projectDir, inputs: { y: 2 }, maxAttempts: 2,
      fn: async () => {
        calls.b += 1;
        if (calls.b === 1) throw new Error("simulated crash");
        writeFileSync(outB, "B");
        return ["projects/p/b.txt"];
      },
    };
    await runTask(state, logger, metrics, taskA);
    await runTask(state, logger, metrics, taskB);
    assert.equal(calls.a, 1);
    assert.equal(calls.b, 2);
    const raw = JSON.parse(readFileSync(join(projectDir, "state.json"), "utf8"));
    assert.equal(raw.tasks.task_b.attempts, 2);
    assert.equal(raw.tasks.task_b.status, "completed");
    assert.equal(metrics.data.retries, 1);

    // Simulate a new process opening the same checkpoint
    const resumedState = new ProjectState(join(projectDir, "state.json"), root);
    const resumedMetrics = new Metrics(projectDir);
    await runTask(resumedState, logger, resumedMetrics, taskA);
    await runTask(resumedState, logger, resumedMetrics, taskB);
    assert.equal(calls.a, 1, "task A must not rerun after resume");
    assert.equal(calls.b, 2, "task B must not rerun after success");
    assert.equal(resumedMetrics.data.cache_hits, 2);

    // Tampered output invalidates cache and reruns the task
    writeFileSync(outA, "tampered");
    await runTask(resumedState, logger, resumedMetrics, taskA);
    assert.equal(calls.a, 2);
    assert.equal(readFileSync(outA, "utf8"), "A");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("CANCEL file cancels before the next task and sets project state", async () => {
  const { root, projectDir, state, logger, metrics } = setup();
  try {
    writeFileSync(join(projectDir, "CANCEL"), "cancel\n");
    await assert.rejects(
      () => runTask(state, logger, metrics, {
        name: "task_c", targetState: "RESEARCHING", projectDir, inputs: {},
        fn: async () => { throw new Error("should not run"); },
      }),
      CancelledError,
    );
    assert.equal(state.state.current_state, "CANCELLED");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("identical inputs produce identical idempotency keys", () => {
  assert.equal(hashInput({ a: 1, b: [2, 3] }), hashInput({ b: [2, 3], a: 1 }));
  assert.notEqual(hashInput({ a: 1 }), hashInput({ a: 2 }));
});
