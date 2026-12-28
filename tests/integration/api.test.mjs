import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createApiServer } from "../../apps/api/server.mjs";

const ROOT = join(import.meta.dirname, "../..");

test("API and dashboard endpoints work end-to-end", async (t) => {
  const server = createApiServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  const id = `test-api-${process.pid}`;
  const execId = `test-api-exec-${process.pid}`;
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    for (const pid of [id, execId]) {
      rmSync(join(ROOT, "projects", pid), { recursive: true, force: true });
      rmSync(join(ROOT, "apps/remotion/public/assets", pid), { recursive: true, force: true });
    }
  });

  const health = await fetch(`${base}/health`).then((r) => r.json());
  assert.equal(health.ok, true);

  const dashboard = await fetch(`${base}/`).then((r) => r.text());
  assert.match(dashboard, /Video Motion Factory/);
  assert.match(dashboard, /Novo projeto/);

  const created = await fetch(`${base}/projects`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ project_id: id, topic: "Teste de API", target_duration_seconds: 20, autonomy: "approval_gated", visual_mode: "3d" }),
  });
  assert.equal(created.status, 201);
  const createdBody = await created.json();
  assert.equal(createdBody.project_id, id);
  assert.equal(createdBody.project.topic, "Teste de API");
  assert.deepEqual(createdBody.project.scenes, []);
  assert.ok(existsSync(join(ROOT, "projects", id, "cad-spec.json")));
  assert.equal(createdBody.project.visual_mode, "3d");

  const detail = await fetch(`${base}/projects/${id}`).then((r) => r.json());
  assert.equal(detail.id, id);
  assert.equal(detail.state.current_state, "CREATED");
  assert.equal(detail.project.topic, "Teste de API");

  const list = await fetch(`${base}/projects`).then((r) => r.json());
  assert.ok(list.projects.some((p) => p.id === id));

  const approve = await fetch(`${base}/projects/${id}/approve`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ step: "fact_check", note: "teste" }),
  }).then((r) => r.json());
  assert.equal(approve.approved, "fact_check");
  assert.equal(approve.resumed, false);
  assert.ok(existsSync(join(ROOT, "projects", id, "approvals.json")));

  const settings = await fetch(`${base}/projects/${id}/settings`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ visual_mode: "2d_animado", target_duration_seconds: 120 }),
  }).then((r) => r.json());
  assert.equal(settings.visual_mode, "2d_animated");
  assert.equal(settings.target_duration_seconds, 120);
  const afterSettings = await fetch(`${base}/projects/${id}`).then((r) => r.json());
  assert.equal(afterSettings.project.visual_mode, "2d_animated");
  assert.equal(afterSettings.project.target_duration_seconds, 120);

  const events = await fetch(`${base}/projects/${id}/events`).then((r) => r.json());
  assert.ok(Array.isArray(events.events));

  const cancel = await fetch(`${base}/projects/${id}/cancel`, { method: "POST" }).then((r) => r.json());
  assert.equal(cancel.cancel_requested, true);
  assert.ok(existsSync(join(ROOT, "projects", id, "CANCEL")));
  const afterCancel = await fetch(`${base}/projects/${id}`).then((r) => r.json());
  assert.equal(afterCancel.state.current_state, "CANCELLED");
  assert.equal(afterCancel.executed, false);

  // projeto não executado: exclui direto
  const del = await fetch(`${base}/projects/${id}`, { method: "DELETE" }).then((r) => r.json());
  assert.equal(del.deleted, true);
  assert.ok(!existsSync(join(ROOT, "projects", id)));
  assert.equal((await fetch(`${base}/projects/${id}`)).status, 404);

  // projeto executado: sinaliza executed e remove artefatos/assets públicos
  const createdExec = await fetch(`${base}/projects`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ project_id: execId, topic: "Teste executado", target_duration_seconds: 20 }),
  });
  assert.equal(createdExec.status, 201);
  mkdirSync(join(ROOT, "projects", execId, "artifacts/delivery"), { recursive: true });
  writeFileSync(join(ROOT, "projects", execId, "artifacts/delivery/video.mp4"), "fake");
  mkdirSync(join(ROOT, "apps/remotion/public/assets", execId), { recursive: true });
  writeFileSync(join(ROOT, "apps/remotion/public/assets", execId, "asset.txt"), "fake");
  const execDetail = await fetch(`${base}/projects/${execId}`).then((r) => r.json());
  assert.equal(execDetail.executed, true);
  const execList = await fetch(`${base}/projects`).then((r) => r.json());
  assert.equal(execList.projects.find((p) => p.id === execId).executed, true);
  const delExec = await fetch(`${base}/projects/${execId}`, { method: "DELETE" }).then((r) => r.json());
  assert.equal(delExec.deleted, true);
  assert.ok(!existsSync(join(ROOT, "projects", execId)));
  assert.ok(!existsSync(join(ROOT, "apps/remotion/public/assets", execId)));

  // demo-full read-only endpoints
  const full = await fetch(`${base}/projects/demo-full`).then((r) => r.json());
  assert.equal(full.quality.passed, true);
  assert.ok(full.sources.length >= 2);
  assert.ok(full.assets.length >= 2);
  assert.ok(full.previews.length >= 4);
  assert.ok(full.deliverables.some((d) => d.file === "video.mp4"));
  assert.equal(full.narration.provider, "boson-higgs-tts");

  const assets = await fetch(`${base}/projects/demo-full/assets`).then((r) => r.json());
  assert.ok(assets.assets.every((a) => a.license.commercial_use_allowed === true));
  const previews = await fetch(`${base}/projects/demo-full/previews`).then((r) => r.json());
  assert.ok(previews.previews.length >= 4);
  const deliverables = await fetch(`${base}/projects/demo-full/deliverables`).then((r) => r.json());
  assert.ok(deliverables.deliverables.some((d) => d.file === "report.md"));

  const previewFile = await fetch(`${base}${previews.previews[0].url}`);
  assert.equal(previewFile.status, 200);
  assert.equal(previewFile.headers.get("content-type"), "image/png");

  const vtt = await fetch(`${base}/projects/demo-full/subtitles/captions.vtt`);
  assert.equal(vtt.status, 200);
  assert.match(await vtt.text(), /^WEBVTT/);

  const missing = await fetch(`${base}/projects/nao-existe`);
  assert.equal(missing.status, 404);

  const invalid = await fetch(`${base}/projects`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ topic: "" }),
  });
  assert.equal(invalid.status, 400);
});
