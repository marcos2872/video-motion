import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SCHEMA_DIR = join(dirname(fileURLToPath(import.meta.url)), "../../schemas");

export const VISUAL_MODES = ["mixed", "2d", "2d_animated", "2d_anatomy", "3d"];

const VISUAL_MODE_ALIASES = {
  mixed: "mixed", misto: "mixed", hybrid: "mixed", hibrido: "mixed", "híbrido": "mixed", hybrid_svg_3d: "mixed", auto: "mixed",
  "2d": "2d", "2d_simples": "2d", "2d_diagram": "2d", "2d_diagrama": "2d",
  "2d_animated": "2d_animated", "2d_animado": "2d_animated", "2d-animado": "2d_animated",
  "2d_anatomy": "2d_anatomy", "2d_anatomia": "2d_anatomy", "2d_anatomico": "2d_anatomy", "anatomy": "2d_anatomy",
  "3d": "3d", "3d_cad": "3d", "3d_build123d": "3d", "cad": "3d",
};

export function normalizeVisualMode(raw) {
  const key = String(raw ?? "").trim().toLowerCase();
  if (!key) return "mixed";
  return VISUAL_MODE_ALIASES[key] || null;
}

export function isBrushlessTopic(topic = "") {
  return /brushless|sem escovas|motor el[eé]trico|motor de [ií]m[aã]s/i.test(String(topic));
}

export function defaultBrushlessCadSpec(projectId) {
  return {
    schema_version: "1.0",
    cad_id: `${projectId}_cad_brushless_motor_v1`,
    units: "mm",
    model_type: "assembly",
    parameters: {
      motor_outer_diameter_mm: 96,
      motor_length_mm: 70,
      stator_outer_diameter_mm: 72,
      stator_inner_diameter_mm: 54,
      rotor_diameter_mm: 52,
      rotor_length_mm: 48,
      shaft_diameter_mm: 12,
      magnet_count: 8,
      slot_count: 12,
    },
    components: [
      { component_id: "housing", part_type: "housing" },
      { component_id: "stator_core", part_type: "stator" },
      { component_id: "stator_coils", part_type: "coils", parameters: { slot_count: 12 } },
      { component_id: "rotor", part_type: "rotor" },
      { component_id: "magnets", part_type: "magnets", parameters: { magnet_count: 8 } },
      { component_id: "shaft", part_type: "shaft" },
    ],
    constraints: [
      "rotor rotates about Z inside stator bore",
      "stator coils are fixed in the housing",
      "permanent magnets are attached to rotor surface",
    ],
    exports: ["step", "glb"],
    validation_profile: "brushless_motor_educational",
  };
}

export function defaultCadSpec(projectId, topic = "") {
  if (isBrushlessTopic(topic)) return defaultBrushlessCadSpec(projectId);
  return {
    schema_version: "1.0",
    cad_id: `${projectId}_cad_piston_rig_v1`,
    units: "mm",
    model_type: "assembly",
    parameters: {
      crank_radius_mm: 40,
      rod_length_mm: 140,
      bore_diameter_mm: 44,
      piston_length_mm: 44,
      mechanism_plane_z_mm: 60,
    },
    components: [
      { component_id: "base_plate", part_type: "base" },
      { component_id: "base_bolts", part_type: "fasteners" },
      { component_id: "crank_stand", part_type: "support" },
      { component_id: "crankshaft", part_type: "crankshaft", parameters: { crank_radius_mm: 40 } },
      { component_id: "connecting_rod", part_type: "connecting_rod", parameters: { rod_length_mm: 140 } },
      { component_id: "piston", part_type: "piston", parameters: { bore_diameter_mm: 44, piston_length_mm: 44 } },
      { component_id: "cylinder_block", part_type: "housing" },
    ],
    constraints: [
      "piston must translate along +Y inside cylinder bore",
      "connecting rod joins crank pin to piston pin",
      "crankshaft rotates about Z",
    ],
    exports: ["step", "glb"],
    validation_profile: "mechanical_educational",
  };
}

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
  if (spec.visual_mode !== undefined && !VISUAL_MODES.includes(spec.visual_mode)) errors.push(`ProjectSpec: unknown visual_mode ${spec.visual_mode}`);
  const video = spec.video || {};
  for (const field of ["width", "height", "fps", "codec", "container"]) {
    if (video[field] === undefined) errors.push(`ProjectSpec.video: missing ${field}`);
  }
  if (!Array.isArray(spec.scenes)) errors.push("ProjectSpec: scenes must be an array");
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
