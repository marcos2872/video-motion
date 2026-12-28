// Optional durable checkpoint mirror backed by the real Pi Durable runtime
// (@earendil-works/pi-durable) over Node SQLite. The JSON checkpoint remains
// the source for idempotency; this mirror records the same task-state snapshots
// as Pi Durable documents so a session can be inspected/recovered with the
// official runtime.
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

export class PiDurableMirror {
  constructor({ projectDir, projectId, enabled = true }) {
    this.file = join(projectDir, "pi-durable.sqlite");
    this.projectId = projectId;
    this.enabled = enabled && process.env.PI_DURABLE_ENABLED !== "0";
    this.opened = false;
    this.harness = null;
    this.root = null;
    this.ctx = null;
    this.doc = null;
  }

  async open() {
    if (!this.enabled) return false;
    if (this.opened) return true;
    const durable = await import("@earendil-works/pi-durable");
    const { openNodeSqliteStorage } = await import("@earendil-works/pi-durable/storage/sqlite/node");
    const { createModels } = await import("@earendil-works/pi-ai/models");
    const { BACKGROUND_CONTEXT } = await import("@earendil-works/chord/context");
    mkdirSync(dirname(this.file), { recursive: true });
    this.ctx = BACKGROUND_CONTEXT;
    this.doc = durable.defineDoc({
      kind: "video_factory.project_state",
      version: 1,
      scope: "conversation",
      history: "latest",
      fork: "initial",
      initial: () => ({ project_id: null, snapshot: null, task_events: [], updated_at: null }),
      checkpointWhen: () => false,
    });
    const storage = await openNodeSqliteStorage(this.file);
    const models = createModels();
    this.harness = await durable.Harness.open(storage, { models, registry: durable.createRegistry() }, this.ctx);
    this.root = await this.harness.root(this.ctx, { agent: { model: { provider: "openai", modelId: "checkpoint-only" } } });
    this.opened = true;
    return true;
  }

  async sync(stateSnapshot, { event = null, task = null } = {}) {
    if (!this.enabled) return;
    if (!this.opened) await this.open();
    const at = new Date().toISOString();
    await this.root.commit(async (tx) => {
      const doc = await tx.doc(this.doc, this.root.id);
      doc.project_id = this.projectId;
      doc.snapshot = stateSnapshot;
      doc.updated_at = at;
      if (event) {
        doc.task_events = [...(doc.task_events || []), { event, task, at }].slice(-200);
      }
    }, this.ctx);
  }

  async read() {
    if (!this.enabled) return null;
    if (!this.opened) await this.open();
    return this.harness.snapshot(this.doc, this.root.id, this.ctx);
  }

  async close() {
    if (!this.opened || !this.harness) return;
    await this.harness.close(this.ctx);
    this.opened = false;
    this.harness = null;
  }

  get exists() {
    return existsSync(this.file);
  }
}
