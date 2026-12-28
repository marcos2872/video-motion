import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SCHEMA_DIR = join(dirname(fileURLToPath(import.meta.url)), "../../schemas");

export const VISUAL_STRATEGIES = [
  "svg_diagram",
  "anatomy_isometric",
  "cad_3d",
  "hybrid_svg_3d",
  "motion_graphics",
  "existing_video_or_image",
  "procedural_webgl",
];

export const PROJECT_STATES = [
  "CREATED", "RESEARCHING", "SCRIPTING", "FACT_CHECKING", "STORYBOARDING",
  "ASSET_PLANNING", "ASSET_PRODUCTION", "SCENE_RENDERING", "EDITING",
  "QUALITY_CHECK", "PACKAGING", "COMPLETED", "WAITING_APPROVAL", "RETRYING",
  "BLOCKED", "FAILED", "CANCELLED",
];

export function loadSchema(name) {
  return JSON.parse(readFileSync(join(SCHEMA_DIR, `${name}.schema.json`), "utf8"));
}

function requireFields(obj, fields, label, errors) {
  if (!obj || typeof obj !== "object") {
    errors.push(`${label}: must be an object`);
    return;
  }
  for (const field of fields) {
    if (obj[field] === undefined || obj[field] === null) errors.push(`${label}: missing ${field}`);
  }
}

export function validateProjectSpec(spec) {
  const errors = [];
  requireFields(spec, ["schema_version", "project_id", "topic", "language", "video", "scenes"], "ProjectSpec", errors);
  if (!spec || typeof spec !== "object") return errors;
  if (spec.schema_version !== "1.0") errors.push("ProjectSpec: schema_version must be 1.0");
  const video = spec.video || {};
  for (const field of ["width", "height", "fps", "codec", "container"]) {
    if (video[field] === undefined) errors.push(`ProjectSpec.video: missing ${field}`);
  }
  if (!Array.isArray(spec.scenes) || spec.scenes.length === 0) errors.push("ProjectSpec: scenes must be a non-empty array");
  else spec.scenes.forEach((scene, i) => errors.push(...validateSceneSpec(scene, `scenes[${i}]`)));
  return errors;
}

export function validateSceneSpec(scene, label = "SceneSpec") {
  const errors = [];
  requireFields(scene, ["schema_version", "scene_id", "title", "duration_frames", "visual_strategy", "assets"], label, errors);
  if (!scene || typeof scene !== "object") return errors;
  if (!VISUAL_STRATEGIES.includes(scene.visual_strategy)) errors.push(`${label}: unknown visual_strategy ${scene.visual_strategy}`);
  if (!Number.isInteger(scene.duration_frames) || scene.duration_frames <= 0) errors.push(`${label}: duration_frames must be a positive integer`);
  return errors;
}

export function validateCadSpec(spec) {
  const errors = [];
  requireFields(spec, ["schema_version", "cad_id", "units", "model_type", "parameters", "components", "exports"], "CADSpec", errors);
  if (!spec || typeof spec !== "object") return errors;
  if (spec.units !== "mm") errors.push("CADSpec: units must be mm");
  if (!Array.isArray(spec.components) || spec.components.length === 0) errors.push("CADSpec: components required");
  return errors;
}

export function validateMotionSpec(spec) {
  const errors = [];
  requireFields(spec, ["motion_id", "duration_frames", "fps", "components"], "MotionSpec", errors);
  if (!spec || typeof spec !== "object") return errors;
  if (!spec.components || typeof spec.components !== "object") errors.push("MotionSpec: components required");
  return errors;
}
