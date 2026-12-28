import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { hashInput, sha256File } from "./hash.mjs";

export class CancelledError extends Error {
  constructor(message = "Task cancelled") { super(message); this.name = "CancelledError"; }
}
export class BudgetExceededError extends Error {
  constructor(message) { super(message); this.name = "BudgetExceededError"; }
}
export class ApprovalRequiredError extends Error {
  constructor(message) { super(message); this.name = "ApprovalRequiredError"; }
}

export function createLogger(projectDir) {
  const logDir = join(projectDir, "logs");
  mkdirSync(logDir, { recursive: true });
  const logFile = join(logDir, "orchestrator.log");
  const eventsFile = join(logDir, "events.jsonl");
  const write = (level, event, message, extra = {}) => {
    const entry = { ts: new Date().toISOString(), level, event, message, ...extra };
    appendFileSync(eventsFile, JSON.stringify(entry) + "\n");
    appendFileSync(logFile, `[${entry.ts}] ${level} ${event}: ${message}\n`);
    console.log(`[${level}] ${event}: ${message}`);
    return entry;
  };
  return {
    log: write,
    info: (event, message, extra) => write("INFO", event, message, extra),
    warn: (event, message, extra) => write("WARN", event, message, extra),
    error: (event, message, extra) => write("ERROR", event, message, extra),
    logFile,
    eventsFile,
  };
}

export function readEvents(projectDir, limit = 500) {
  const file = join(projectDir, "logs/events.jsonl");
  if (!existsSync(file)) return [];
  const lines = readFileSync(file, "utf8").trim().split("\n").filter(Boolean);
  return lines.slice(-limit).map((line) => {
    try { return JSON.parse(line); } catch { return { raw: line }; }
  });
}

export class CostManager {
  constructor({ projectDir, budget = {}, log = () => {} }) {
    this.file = join(projectDir, "artifacts/metadata/costs.json");
    this.budget = budget || {};
    this.log = log;
    this.entries = [];
    this.reserved = 0;
    if (existsSync(this.file)) {
      try {
        const prev = JSON.parse(readFileSync(this.file, "utf8"));
        this.entries = prev.entries || [];
      } catch { this.entries = []; }
    }
  }

  total() {
    return Number(this.entries.reduce((sum, e) => sum + (e.cost || 0), 0).toFixed(6));
  }

  reservedTotal() {
    return Number((this.total() + this.reserved).toFixed(6));
  }

  get limit() {
    return typeof this.budget.max_total === "number" ? this.budget.max_total : null;
  }

  reserve(estimate = 0, label = "task") {
    if (!estimate) return;
    if (this.limit !== null && this.reservedTotal() + estimate > this.limit) {
      throw new BudgetExceededError(`Budget exceeded: current ${this.reservedTotal()} + estimate ${estimate} > limit ${this.limit} (${label})`);
    }
    this.reserved = Number((this.reserved + estimate).toFixed(6));
  }

  release(estimate = 0) {
    this.reserved = Number(Math.max(0, this.reserved - estimate).toFixed(6));
  }

  record({ category, provider = "local", units = 0, unit = "call", cost = 0, currency = null, meta = {} }) {
    const numericCost = Number(cost || 0);
    if (this.limit !== null && this.total() + numericCost > this.limit) {
      throw new BudgetExceededError(`Budget exceeded after ${category}: total ${Number((this.total() + numericCost).toFixed(6))} > limit ${this.limit}`);
    }
    const entry = {
      at: new Date().toISOString(),
      category,
      provider,
      units,
      unit,
      cost: Number(cost || 0),
      currency: currency || this.budget.currency || "BRL",
      meta,
    };
    this.entries.push(entry);
    const total = this.total();
    this.write();
    if (this.limit !== null && total > this.limit) {
      throw new BudgetExceededError(`Budget exceeded after ${category}: total ${total} > limit ${this.limit}`);
    }
    return entry;
  }

  write() {
    mkdirSync(join(this.file, ".."), { recursive: true });
    const summary = this.summary();
    writeFileSync(this.file, JSON.stringify(summary, null, 2) + "\n");
  }

  summary() {
    const byCategory = {};
    const byCurrency = {};
    for (const e of this.entries) {
      byCategory[e.category] = Number(((byCategory[e.category] || 0) + e.cost).toFixed(6));
      byCurrency[e.currency] = Number(((byCurrency[e.currency] || 0) + e.cost).toFixed(6));
    }
    return {
      schema_version: "1.0",
      currency: this.budget.currency || "BRL",
      budget_limit: this.limit,
      total: this.total(),
      by_currency: byCurrency,
      by_category: byCategory,
      entries: this.entries,
    };
  }
}

export class Metrics {
  constructor(projectDir) {
    this.projectDir = projectDir;
    this.file = join(projectDir, "artifacts/metadata/metrics.json");
    this.data = {
      schema_version: "1.0",
      tasks: {},
      retries: 0,
      task_runs: 0,
      task_failures: 0,
      task_skips: 0,
      cache_hits: 0,
      cache_misses: 0,
      updated_at: null,
    };
    if (existsSync(this.file)) {
      try { this.data = JSON.parse(readFileSync(this.file, "utf8")); } catch { /* fresh */ }
    }
  }

  recordTask(name, { status, duration_ms = 0, attempt = 1 }) {
    const prev = this.data.tasks[name] || { runs: 0, failures: 0, total_ms: 0, last_ms: 0 };
    if (status === "started") {
      this.data.task_runs += 1;
      this.data.tasks[name] = { ...prev, runs: prev.runs + 1, last_status: "started" };
    } else if (status === "completed") {
      this.data.tasks[name] = {
        ...prev,
        last_status: "completed",
        last_ms: duration_ms,
        total_ms: (prev.total_ms || 0) + duration_ms,
        last_attempt: attempt,
      };
    } else if (status === "failed") {
      this.data.task_failures += 1;
      this.data.tasks[name] = { ...prev, failures: (prev.failures || 0) + 1, last_status: "failed", last_ms: duration_ms };
    } else if (status === "skipped") {
      this.data.task_skips += 1;
      this.data.cache_hits += 1;
      this.data.tasks[name] = { ...prev, last_status: "skipped" };
    }
    this.save();
  }

  recordRetry() { this.data.retries += 1; this.save(); }

  save() {
    this.data.updated_at = new Date().toISOString();
    mkdirSync(join(this.file, ".."), { recursive: true });
    writeFileSync(this.file, JSON.stringify(this.data, null, 2) + "\n");
  }
}

export function taskInputsHash(inputs) {
  return hashInput(inputs);
}

export async function runTask(state, logger, metrics, opts) {
  const { name, inputs, targetState, fn, maxAttempts = 2, costManager = null, projectDir = null, estimateCost = 0 } = opts;
  const inputHash = hashInput(inputs);
  if (state.isCached(name, inputHash)) {
    logger.info("task_skipped", `${name} cache hit`, { task: name, input_hash: inputHash });
    metrics?.recordTask(name, { status: "skipped" });
    if (opts.onProgress) await opts.onProgress("task_skipped", name);
    return state.task(name);
  }
  if (projectDir && existsSync(join(projectDir, "CANCEL"))) {
    state.setState("CANCELLED", "cancel requested");
    logger.warn("run_cancelled", `Cancelled before task ${name}`);
    throw new CancelledError(`Cancelled before ${name}`);
  }
  if (targetState) state.setState(targetState, `start task ${name}`);
  if (opts.onProgress) await opts.onProgress("task_started", name);
  if (costManager) costManager.reserve(estimateCost, name);
  let lastError = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const record = state.beginTask(name, {
      inputHash,
      idempotencyKey: `${state.state.project_id}:${name}:${inputHash.slice(0, 16)}`,
    });
    logger.info("task_started", `${name} attempt ${record.attempts}`, { task: name, idempotency_key: record.idempotency_key });
    metrics?.recordTask(name, { status: "started", attempt });
    const started = Date.now();
    try {
      const result = await fn({ attempt });
      const outputs = Array.isArray(result) ? result : result.outputs;
      const cost = Array.isArray(result) ? 0 : (result.cost || 0);
      const duration_ms = Date.now() - started;
      const completed = state.completeTask(name, outputs, { duration_ms, cost, metrics: Array.isArray(result) ? undefined : result.metrics });
      metrics?.recordTask(name, { status: "completed", duration_ms, attempt });
      if (costManager) {
        costManager.release(estimateCost);
        if (cost) costManager.record({ category: name, provider: "task", units: 1, unit: "task", cost });
      }
      logger.info("task_completed", `${name}`, { task: name, outputs: outputs.length, duration_ms });
      if (opts.onProgress) await opts.onProgress("task_completed", name);
      return completed;
    } catch (error) {
      if (error instanceof CancelledError) {
        state.failTask(name, error);
        throw error;
      }
      lastError = error;
      const duration_ms = Date.now() - started;
      state.failTask(name, error);
      metrics?.recordTask(name, { status: "failed", duration_ms, attempt });
      logger.error("task_failed", `${name} attempt ${record.attempts}: ${error.message}`, { task: name, duration_ms });
      if (opts.onProgress) await opts.onProgress("task_failed", name);
      if (attempt < maxAttempts && !(error instanceof BudgetExceededError)) {
        metrics?.recordRetry();
        logger.warn("task_retry", `${name} will retry`, { task: name });
      } else {
        break;
      }
    }
  }
  if (costManager) costManager.release(estimateCost);
  throw lastError;
}
