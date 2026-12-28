import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BudgetExceededError, CostManager, Metrics } from "../../orchestrator/lib/runner.mjs";

test("CostManager tracks categories/currencies and enforces budget limit", () => {
  const dir = mkdtempSync(join(tmpdir(), "vmf-cost-"));
  try {
    const cm = new CostManager({ projectDir: dir, budget: { currency: "BRL", max_total: 1.0 } });
    cm.record({ category: "tts", provider: "boson", units: 1000, unit: "chars", cost: 0.3, currency: "BRL" });
    cm.record({ category: "llm", provider: "openai", units: 500, unit: "tokens", cost: 0.4, currency: "BRL" });
    assert.equal(cm.total(), 0.7);
    cm.reserve(0.2, "render");
    assert.equal(cm.reservedTotal(), 0.9);
    assert.throws(() => cm.reserve(0.2, "too much"), BudgetExceededError);
    cm.release(0.2);
    assert.throws(() => cm.record({ category: "x", cost: 0.5 }), BudgetExceededError);
    const summary = cm.summary();
    assert.equal(summary.total, 0.7);
    assert.equal(summary.by_currency.BRL, 0.7);
    assert.equal(summary.by_category.tts, 0.3);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("Metrics records task runs, skips and retries", () => {
  const dir = mkdtempSync(join(tmpdir(), "vmf-metrics-"));
  try {
    const m = new Metrics(dir);
    m.recordTask("a", { status: "started" });
    m.recordTask("a", { status: "completed", duration_ms: 100 });
    m.recordTask("a", { status: "skipped" });
    m.recordRetry();
    assert.equal(m.data.task_runs, 1);
    assert.equal(m.data.cache_hits, 1);
    assert.equal(m.data.retries, 1);
    assert.equal(m.data.tasks.a.last_ms, 100);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
