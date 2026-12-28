import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  loadSchema,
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
  const project = readJson("projects/demo-phase0/project.json");
  const cadSpec = readJson("projects/demo-phase0/cad-spec.json");
  assert.deepEqual(validateProjectSpec(project), []);
  assert.deepEqual(validateCadSpec(cadSpec), []);
  const motionScene = project.scenes.find((s) => s.motion);
  assert.deepEqual(validateMotionSpec(motionScene.motion), []);
});

test("invalid specs report actionable errors", () => {
  assert.ok(validateProjectSpec({ schema_version: "1.0" }).length > 0);
  assert.ok(validateCadSpec({ schema_version: "1.0", units: "cm" }).length > 0);
  assert.ok(validateMotionSpec({ schema_version: "1.0" }).length > 0);
});
