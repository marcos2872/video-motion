// Revises the generic/piston-routed storyboard into the bespoke hydrogen
// liquefaction SVG plan. Run after `stage storyboard`, before `stage assets`.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { BEAT_OVERRIDES, SCENE_SPECS } from "./plan-data.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = join(HERE, "..");
const readJson = (p) => JSON.parse(readFileSync(join(PROJECT_DIR, p), "utf8"));
const writeJson = (p, data) => writeFileSync(join(PROJECT_DIR, p), JSON.stringify(data, null, 2) + "\n");

const COMPONENTS = {
  hook_850x: {
    gas_cloud_molecules: { type: "pulse", period_cycles: 2.4, min_opacity: 0.35, count: 10 },
    gas_to_liquid_flow: { type: "flow", path: "gas_to_liquid_arrow", speed_px_s: 78 },
    volume_gauge_850x: { type: "pulse", period_cycles: 2.0, min_opacity: 0.55 },
    thermometer_mercury: { type: "oscillate", axis: "y", amplitude_px: 14, turns: 2 },
    liquid_droplets: { type: "pulse", period_cycles: 2.6, min_opacity: 0.4 },
  },
  precool_n2: {
    n2_compressor_rotor: { type: "rotation", axis: "z", driver: "progress", turns: 3 },
    n2_closed_loop: { type: "flow", path: "n2_loop", speed_px_s: 88 },
    h2_counterflow: { type: "flow", path: "h2_path", speed_px_s: 70 },
    exchanger_fins: { type: "pulse", period_cycles: 2.4, min_opacity: 0.4 },
    temperature_marker: { type: "oscillate", axis: "y", amplitude_px: 12, turns: 2 },
  },
  compress_coldbox: {
    compressor_impeller: { type: "rotation", axis: "z", driver: "progress", turns: 4 },
    pressure_needle: { type: "oscillate", axis: "y", amplitude_px: 6, turns: 3 },
    cold_box_flow: { type: "flow", path: "gas_through_exchangers", speed_px_s: 78 },
    cryo_exchangers: { type: "pulse", period_cycles: 2.2, min_opacity: 0.42, count: 3 },
  },
  h2_cycle: {
    turbine_a: { type: "rotation", axis: "z", driver: "progress", turns: 5 },
    turbine_b: { type: "rotation", axis: "z", driver: "progress", turns: 5, direction: -1 },
    h2_loop_flow: { type: "flow", path: "h2_closed_cycle", speed_px_s: 86 },
    liquefaction_droplets: { type: "pulse", period_cycles: 2.6, min_opacity: 0.35 },
    temp_range_marker: { type: "oscillate", axis: "y", amplitude_px: 12, turns: 2 },
  },
  jt_claude: {
    jt_valve_stem: { type: "oscillate", axis: "y", amplitude_px: 10, turns: 4 },
    liquid_to_tank_flow: { type: "flow", path: "jt_expansion_to_tank", speed_px_s: 80 },
    tank_level: { type: "pulse", period_cycles: 2.6, min_opacity: 0.45 },
    claude_expander: { type: "rotation", axis: "z", driver: "progress", turns: 4 },
    claude_loop_flow: { type: "flow", path: "claude_cycle", speed_px_s: 68 },
  },
  ortho_para: {
    molecule_flow: { type: "flow", path: "ortho_to_para_path", speed_px_s: 74 },
    nuclear_spins: { type: "oscillate", axis: "x", amplitude_px: 7, turns: 4 },
    catalyst_bed: { type: "pulse", period_cycles: 2.2, min_opacity: 0.42 },
    para_badge: { type: "pulse", period_cycles: 2.4, min_opacity: 0.6 },
    boil_off_alert: { type: "pulse", period_cycles: 2.0, min_opacity: 0.3 },
  },
  energy_cost: {
    liquefaction_energy_flow: { type: "flow", path: "liquefaction_bar", speed_px_s: 64 },
    lhv_energy_flow: { type: "flow", path: "lhv_bar", speed_px_s: 64 },
    range_10_13_band: { type: "pulse", period_cycles: 2.2, min_opacity: 0.45 },
    energy_meter_dial: { type: "rotation", axis: "z", driver: "progress", turns: 2 },
  },
  truck_summary: {
    truck_wheels: { type: "rotation", axis: "z", driver: "progress", turns: 4 },
    equivalence_flow: { type: "flow", path: "liquid_truck_to_gas_trucks", speed_px_s: 72 },
    gas_truck_grid: { type: "pulse", period_cycles: 2.6, min_opacity: 0.4, count: 16 },
    recap_chain_flow: { type: "flow", path: "recap_steps", speed_px_s: 60 },
    volume_shrink_badge: { type: "pulse", period_cycles: 2.2, min_opacity: 0.55 },
  },
};

const storyboard = readJson("meta/storyboard.json");
const project = readJson("project.json");
const beatsDoc = readJson("meta/beats.json");

const specById = new Map(SCENE_SPECS.map((s) => [s.scene_id, s]));

storyboard.visual_kind = "hydrogen_liquefaction";
storyboard.mechanism = false;
storyboard.visual_mode = project.visual_mode || "mixed";
storyboard.style = project.visual_style || "tech_dark";
storyboard.planning_note =
  "Roteamento corrigido: o detector genérico classificou o tema como 'piston' por causa da palavra 'válvula' (válvula Joule-Thomson). Nenhum rig de pistão é usado; todas as 8 cenas usam SVGs técnicos dedicados de liquefação de H₂ com animação funcional via data-anim (flow/pulse/spin/oscillate).";
storyboard.animation_contract = {
  consumed_by: "apps/remotion/src/components/AnimatedSvg.tsx",
  hooks: ["flow", "pulse", "spin", "oscillate"],
  deterministic: "frame/progress puro (sem relógio real, sem CSS/SMIL)",
  scenes: SCENE_SPECS.map((s) => ({ scene_id: s.scene_id, variant: s.variant, hooks: s.hooks, summary: s.summary })),
};

storyboard.scenes = storyboard.scenes.map((scene) => {
  const spec = specById.get(scene.scene_id);
  if (!spec) return scene;
  const assetId = `asset_${scene.scene_id}_svg`;
  const components = COMPONENTS[spec.variant] || {};
  const keepOverlays = scene.overlays || [];
  const source = keepOverlays.find((o) => o.type === "source");
  const overlays = [{ type: "title", text: spec.overlayTitle }, ...(spec.bullets.length ? [{ type: "bullets", items: spec.bullets }] : []), ...(source ? [{ type: "source", text: source.text }] : [])];
  const durationFrames = scene.duration_frames;
  return {
    ...scene,
    title: spec.title,
    visual_strategy: "svg_diagram",
    assets: [assetId],
    asset_plan: {
      kind: "svg_template",
      generator: "hydrogen_liquefaction_diagram",
      asset_id: assetId,
      variant: spec.variant,
    },
    motion_2d: true,
    camera: { type: "static_cutaway" },
    motion: {
      schema_version: "1.0",
      motion_id: spec.motionId,
      renderer: "svg_inline_animated",
      duration_frames: durationFrames,
      fps: project.video?.fps || 30,
      components,
      camera: { type: "static_cutaway", view: spec.variant },
    },
    overlays,
    router_decision: {
      strategy: "svg_diagram",
      score: 0.848,
      constraint: "flow_preferred",
      reason: `${spec.summary} (override de roteamento: tema não é mecanismo de pistão; fluxo criogênico exige diagrama SVG animado).`,
    },
    liquefaction: {
      variant: spec.variant,
      animation_hooks: spec.hooks,
      summary: spec.summary,
    },
  };
});

storyboard.decisions = storyboard.scenes.map((scene) => {
  const spec = specById.get(scene.scene_id);
  return {
    scene_id: scene.scene_id,
    strategy: "svg_diagram",
    score: 0.848,
    constraint: "flow_preferred",
    candidates: [
      { strategy: "svg_diagram", score: 0.848 },
      { strategy: "motion_graphics", score: 0.801 },
      { strategy: "procedural_webgl", score: 0.702 },
    ],
    reason: `Fluxo criogênico + temperatura + comparação de volumes: SVG técnico bespoke (${spec.variant}) com animação funcional ${spec.hooks.join("/")}; rig de pistão e template genérico descartados.`,
  };
});

writeJson("meta/storyboard.json", storyboard);
writeJson("project.json", {
  ...project,
  visual_style: "tech_dark",
  visual_mode: project.visual_mode || "mixed",
  visual_kind: "hydrogen_liquefaction",
  mechanism: false,
  scenes: storyboard.scenes,
});

const beatSpecByScene = new Map(SCENE_SPECS.map((s) => [s.scene_id, s]));
beatsDoc.visual_kind = "liquefaction_diagram";
beatsDoc.visual_style_note =
  "tech_dark · SVGs técnicos de liquefação de H₂: fluxo gás→líquido, pré-resfriamento N₂, compressão 20 bar, turbinas 80→20 K, válvula JT/ciclo Claude, catálise orto→para, barras de energia e equivalência 1:16 caminhões. Sem '80 K (−190 °C)': usar 80 K ou ≈ −193 °C.";
beatsDoc.beats = beatsDoc.beats.map((beat) => {
  const override = BEAT_OVERRIDES[beat.beat_id] || {};
  const spec = beatSpecByScene.get(beat.scene_id);
  return {
    ...beat,
    ...override,
    visual_kind: "liquefaction_diagram",
    asset_hint: spec ? `asset_${beat.scene_id}_svg` : undefined,
    animation_hooks: spec?.hooks || [],
    liquefaction_variant: spec?.variant || null,
  };
});
writeJson("meta/beats.json", beatsDoc);

console.log(`Plano revisado: ${storyboard.scenes.length} cenas SVG dedicadas, ${beatsDoc.beats.length} beats.`);
