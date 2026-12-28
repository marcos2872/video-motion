import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { AssetRegistry } from "../../orchestrator/lib/asset_registry.mjs";

function setup() {
  const root = mkdtempSync(join(tmpdir(), "vmf-registry-"));
  const project = join(root, "projects/p1");
  mkdirSync(join(project, "artifacts"), { recursive: true });
  writeFileSync(join(project, "artifacts/a.svg"), "<svg viewBox=\"0 0 10 10\"><path d=\"M0 0\"/></svg>");
  const registry = new AssetRegistry({ rootDir: root });
  return { root, project, registry };
}

const baseAsset = (project, overrides = {}) => ({
  asset_id: "asset_demo_svg",
  lineage: "asset_demo_svg",
  version: "1",
  asset_type: "svg",
  subject: "demo",
  tags: ["svg"],
  units: "px",
  software: "test",
  software_version: "1",
  parameters: { foo: 1 },
  projectDir: project,
  source_files: ["artifacts/a.svg"],
  render_files: ["artifacts/a.svg"],
  license: { type: "generated", commercial_use_allowed: true, attribution_required: false },
  validation: { svg_valid: true, xml_well_formed: true },
  provenance: { generator: "test" },
  source_project: "p1",
  ...overrides,
});

test("register stores files and metadata and reuses approved assets by params hash", () => {
  const { root, project, registry } = setup();
  try {
    const first = registry.register(baseAsset(project));
    assert.equal(first.reused, false);
    assert.equal(first.asset.status, "APPROVED");
    assert.equal(first.asset.asset_id, "asset_demo_svg");
    assert.match(first.asset.hash, /^sha256:[0-9a-f]{64}$/);
    const reused = registry.register(baseAsset(project, { source_project: "p2" }));
    assert.equal(reused.reused, true);
    assert.equal(reused.asset.asset_id, "asset_demo_svg");
    assert.ok(reused.asset.reused_by_projects.includes("p2"));
    assert.ok(reused.asset.reused_count >= 1);
    const changed = registry.register(baseAsset(project, { parameters: { foo: 2 } }));
    assert.equal(changed.reused, false);
    assert.equal(changed.asset.asset_id, "asset_demo_svg_v2");
    const differentSubject = registry.register(baseAsset(project, { subject: "outro assunto", source_project: "p3" }));
    assert.equal(differentSubject.reused, false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("unknown license is quarantined and not reused; approval unlocks reuse; quarantine blocks again", () => {
  const { root, project, registry } = setup();
  try {
    const q = registry.register(baseAsset(project, { asset_id: "asset_unknown", lineage: "asset_unknown", license: { type: "unknown" } }));
    assert.equal(q.asset.status, "QUARANTINED");
    assert.equal(registry.findReusable({ lineage: "asset_unknown", asset_type: "svg" }), null);
    const approved = registry.approve("asset_unknown");
    assert.equal(approved.status, "APPROVED");
    assert.ok(registry.findReusable({ lineage: "asset_unknown", asset_type: "svg" }));
    registry.quarantine("asset_unknown", "licença revogada");
    assert.equal(registry.findReusable({ lineage: "asset_unknown", asset_type: "svg" }), null);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("invalid validation keeps asset PENDING and not reusable", () => {
  const { root, project, registry } = setup();
  try {
    const res = registry.register(baseAsset(project, { asset_id: "asset_pending", validation: { svg_valid: false } }));
    assert.equal(res.asset.status, "PENDING");
    assert.equal(registry.findReusable({ lineage: "asset_pending", asset_type: "svg" }), null);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
