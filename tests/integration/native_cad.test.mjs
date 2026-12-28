import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildCadModel } from "../../workers/cad-build123d/run_cad.mjs";

const ROOT = join(import.meta.dirname, "../..");
const VENV_PYTHON = join(ROOT, ".venv/bin/python");
const hasCad = existsSync(VENV_PYTHON) && spawnSync(VENV_PYTHON, ["-c", "import build123d"], { timeout: 30000 }).status === 0;

test("buildCadModel falha com mensagem clara quando cad-spec.json não existe", () => {
  const dir = mkdtempSync(join(tmpdir(), "vmf-cad-missing-"));
  try {
    assert.throws(() => buildCadModel({ projectDir: dir }), /CADSpec ausente/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("buildCadModel gera STEP, GLB e report via build123d nativo", { skip: hasCad ? false : "venv build123d não disponível" }, () => {
  const dir = mkdtempSync(join(tmpdir(), "vmf-cad-build-"));
  try {
    cpSync(join(ROOT, "videos/demo-full/cad-spec.json"), join(dir, "cad-spec.json"));
    const report = buildCadModel({ projectDir: dir });
    assert.match(report.cad_id, /^demo-full_cad_/);
    assert.equal(report.validation.geometry_valid, true);
    assert.equal(report.validation.step_valid, true);
    assert.equal(report.validation.glb_valid, true);
    for (const file of ["assets/cad/piston_rig.step", "assets/cad/piston_rig.glb", "assets/cad/report.json"]) {
      assert.ok(existsSync(join(dir, file)), `arquivo ausente: ${file}`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
