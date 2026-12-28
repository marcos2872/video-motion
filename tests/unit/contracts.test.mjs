import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  defaultCadSpec,
  loadSchema,
  normalizeVisualMode,
  validateCadSpec,
  validateMotionSpec,
  validateProjectSpec,
} from "../../packages/contracts/index.mjs";

const ROOT = join(import.meta.dirname, "../..");
const readJson = (p) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));

test("all declared JSON schemas are valid JSON with $schema and title", () => {
  for (const name of ["project-spec", "scene-spec", "asset-spec", "cad-spec", "motion-spec"]) {
    const schema = loadSchema(name);
    assert.equal(schema.$schema, "https://json-schema.org/draft/2020-12/schema");
    assert.ok(schema.title);
  }
});

test("demo project, CADSpec and MotionSpec satisfy contracts", () => {
  const project = readJson("videos/demo-full/project.json");
  const cadSpec = readJson("videos/demo-full/cad-spec.json");
  assert.deepEqual(validateProjectSpec(project), []);
  assert.deepEqual(validateCadSpec(cadSpec), []);
  const motionScene = project.scenes.find((s) => s.motion && Object.keys(s.motion).length);
  assert.deepEqual(validateMotionSpec(motionScene.motion), []);
});

test("invalid specs report actionable errors", () => {
  assert.ok(validateProjectSpec({ schema_version: "1.0" }).length > 0);
  assert.ok(validateCadSpec({ schema_version: "1.0", units: "cm" }).length > 0);
  assert.ok(validateMotionSpec({ schema_version: "1.0" }).length > 0);
});

test("modos visuais aceitam aliases e CAD brushless tem spec próprio", () => {
  assert.equal(normalizeVisualMode("2d_animado"), "2d_animated");
  assert.equal(normalizeVisualMode("mistar"), null);
  assert.equal(normalizeVisualMode(""), "mixed");
  const brushless = defaultCadSpec("p1", "Como funciona um motor brushless");
  assert.match(brushless.cad_id, /brushless/);
  assert.ok(brushless.parameters.rotor_diameter_mm > 0);
  assert.deepEqual(validateCadSpec(brushless), []);
  const piston = defaultCadSpec("p2", "Como funciona um motor a combustão");
  assert.match(piston.cad_id, /piston/);
  assert.ok(validateProjectSpec({ schema_version: "1.0", project_id: "p", topic: "x", language: "pt-BR", video: { width: 1, height: 1, fps: 30, codec: "h264", container: "mp4" }, scenes: [], visual_mode: "3d" }).length === 0);
  assert.ok(validateProjectSpec({ schema_version: "1.0", project_id: "p", topic: "x", language: "pt-BR", video: { width: 1, height: 1, fps: 30, codec: "h264", container: "mp4" }, scenes: [], visual_mode: "9d" }).some((e) => e.includes("visual_mode")));
});
