import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { sha256File } from "./hash.mjs";

export const ALLOWED_TRANSITIONS = {
  CREATED: ["RESEARCHING", "SCRIPTING", "FACT_CHECKING", "STORYBOARDING", "ASSET_PLANNING", "ASSET_PRODUCTION", "FAILED", "CANCELLED"],
  RESEARCHING: ["SCRIPTING", "FAILED", "CANCELLED", "RETRYING"],
  SCRIPTING: ["FACT_CHECKING", "FAILED", "CANCELLED", "RETRYING"],
  FACT_CHECKING: ["STORYBOARDING", "WAITING_APPROVAL", "FAILED", "CANCELLED", "RETRYING"],
  STORYBOARDING: ["ASSET_PLANNING", "FAILED", "CANCELLED", "RETRYING"],
  ASSET_PLANNING: ["ASSET_PRODUCTION", "FAILED", "CANCELLED", "RETRYING"],
  ASSET_PRODUCTION: ["SCENE_RENDERING", "WAITING_APPROVAL", "FAILED", "CANCELLED", "RETRYING"],
  SCENE_RENDERING: ["EDITING", "FAILED", "CANCELLED", "RETRYING"],
  EDITING: ["QUALITY_CHECK", "FAILED", "CANCELLED", "RETRYING"],
  QUALITY_CHECK: ["PACKAGING", "BLOCKED", "FAILED", "RETRYING"],
  PACKAGING: ["COMPLETED", "FAILED", "CANCELLED"],
  WAITING_APPROVAL: ["ASSET_PRODUCTION", "SCENE_RENDERING", "FAILED", "CANCELLED"],
  RETRYING: ["ASSET_PRODUCTION", "SCENE_RENDERING", "EDITING", "QUALITY_CHECK", "PACKAGING", "FAILED", "CANCELLED"],
  BLOCKED: ["RETRYING", "FAILED", "CANCELLED"],
  FAILED: ["RETRYING", "ASSET_PRODUCTION", "SCENE_RENDERING", "EDITING", "QUALITY_CHECK", "PACKAGING", "CANCELLED"],
  COMPLETED: ["ASSET_PRODUCTION", "SCENE_RENDERING", "EDITING", "QUALITY_CHECK", "PACKAGING", "CANCELLED"],
  CANCELLED: [],
};

export function canTransition(from, to) {
  return (ALLOWED_TRANSITIONS[from] || []).includes(to);
}

export class ProjectState {
  constructor(file, rootDir) {
    this.file = file;
    this.rootDir = rootDir;
    this.state = existsSync(file)
      ? JSON.parse(readFileSync(file, "utf8"))
      : { schema_version: "1.0", project_id: null, current_state: "CREATED", tasks: {}, history: [] };
  }

  save() {
    mkdirSync(dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.state, null, 2) + "\n");
    renameSync(tmp, this.file);
  }

  setProject(projectId) {
    this.state.project_id = projectId;
    this.save();
  }

  setState(next, reason) {
    const current = this.state.current_state;
    if (current === next) return;
    if (!canTransition(current, next)) {
      throw new Error(`Invalid project state transition: ${current} -> ${next}`);
    }
    this.state.current_state = next;
    this.state.history.push({ state: next, from: current, at: new Date().toISOString(), reason: reason || null });
    this.save();
  }

  get tasks() {
    return this.state.tasks;
  }

  task(name) {
    return this.state.tasks[name] || null;
  }

  isCached(name, inputHash) {
    const task = this.task(name);
    if (!task || task.status !== "completed" || task.input_hash !== inputHash) return false;
    return (task.outputs || []).every((output) => {
      const path = output.path;
      return existsSync(join(this.rootDir, path)) && sha256File(join(this.rootDir, path)) === output.sha256;
    });
  }

  beginTask(name, { inputHash, idempotencyKey }) {
    const previous = this.task(name) || { attempts: 0, history: [] };
    const task = {
      task_id: `${this.state.project_id}:${name}`,
      task_name: name,
      project_id: this.state.project_id,
      idempotency_key: idempotencyKey,
      input_hash: inputHash,
      status: "running",
      attempts: previous.attempts + 1,
      started_at: new Date().toISOString(),
      finished_at: null,
      outputs: [],
      error: null,
      history: [...(previous.history || []), { event: "started", attempt: previous.attempts + 1, at: new Date().toISOString() }],
    };
    this.state.tasks[name] = task;
    this.save();
    return task;
  }

  completeTask(name, outputs) {
    const task = this.state.tasks[name];
    const outputsWithHashes = outputs.map((relPath) => {
      const abs = join(this.rootDir, relPath);
      const hash = sha256File(abs);
      const size = readFileSync(abs).length;
      return { path: relPath, sha256: hash, size };
    });
    task.status = "completed";
    task.finished_at = new Date().toISOString();
    task.outputs = outputsWithHashes;
    task.error = null;
    task.history.push({ event: "completed", at: task.finished_at });
    this.save();
    return task;
  }

  failTask(name, error) {
    const task = this.state.tasks[name];
    task.status = "failed";
    task.finished_at = new Date().toISOString();
    task.error = { name: error?.name || "Error", message: String(error?.message || error), at: task.finished_at };
    task.history.push({ event: "failed", at: task.finished_at, message: task.error.message });
    this.save();
    return task;
  }
}
