import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, rmSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PiDurableMirror } from "../../orchestrator/lib/pi_durable_store.mjs";

test("Pi Durable mirror persists task checkpoints in SQLite and reopens them", async () => {
  const dir = mkdtempSync(join(tmpdir(), "vmf-pidurable-"));
  try {
    const first = new PiDurableMirror({ projectDir: dir, projectId: "p-demo" });
    assert.equal(await first.open(), true);
    await first.sync({ current_state: "CREATED", tasks: {} }, { event: "run_started" });
    await first.sync({ current_state: "ASSET_PRODUCTION", tasks: { tts_narration: { status: "completed" } } }, { event: "task_completed", task: "tts_narration" });
    await first.close();
    assert.ok(existsSync(join(dir, "pi-durable.sqlite")));

    const reopened = new PiDurableMirror({ projectDir: dir, projectId: "p-demo" });
    const doc = await reopened.read();
    assert.equal(doc.project_id, "p-demo");
    assert.equal(doc.snapshot.current_state, "ASSET_PRODUCTION");
    assert.equal(doc.snapshot.tasks.tts_narration.status, "completed");
    assert.deepEqual(doc.task_events.map((e) => e.event), ["run_started", "task_completed"]);
    await reopened.close();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
