// Wankel-specific storyboard override.
//
// `detectVisualKind` in editorial.mjs classifies mechanical topics (including
// "Motor Wankel", whose research excerpts mention pistão/biela/virabrequim) as
// "piston" and would route the video to the reciprocating piston rig. This module
// is applied by the pipeline right after `planStoryboard` for Wankel topics and
// rewrites the per-scene plan to bespoke Wankel cutaway SVGs (Reuleaux rotor in an
// epitrochoidal housing, 1:3 eccentric-shaft kinematics, 3 chambers / 4 strokes).
//
// It lives outside editorial.mjs on purpose: editorial.mjs is hashed into the
// inputs of research/script/fact-check tasks, so touching it would invalidate
// their caches. Keeping the override here preserves those deterministic cache hits.

export function isWankelProject(project = {}) {
  return /wankel/i.test(`${project.topic || ""} ${project.project_id || ""}`);
}

export const WANKEL_EXPLANATION_VARIANTS = ["rotor_housing", "eccentric_shaft", "four_strokes", "vs_piston", "disadvantages"];

export const WANKEL_SCENE_SPECS = {
  hook: {
    shaftTurns: 1.5,
    variant: "hook",
    summary: "Corte transversal do Wankel girando: rotor de Reuleaux em carcaça epitrocoidal, sem pistões.",
  },
  rotor_housing: {
    shaftTurns: 1.5,
    variant: "rotor_housing",
    summary: "Rotor de Reuleaux (lados convexos) + carcaça epitrocoidal em forma de oito; contorno e rotor animados.",
  },
  eccentric_shaft: {
    shaftTurns: 3,
    variant: "eccentric_shaft",
    summary: "Eixo excêntrico: rotor orbita o lóbulo em bambolê; 1 volta do rotor = 3 do eixo = 3 explosões.",
  },
  four_strokes: {
    shaftTurns: 1.5,
    variant: "four_strokes",
    summary: "Três câmaras em fases distintas: admissão, compressão, combustão e exaustão simultâneas, sem válvulas.",
  },
  vs_piston: {
    shaftTurns: 1.5,
    variant: "vs_piston",
    summary: "Comparativo: pistão alternativo (referência) x rotor Wankel contínuo; menos peças, mais suave, 8.000+ rpm.",
  },
  disadvantages: {
    shaftTurns: 1.5,
    variant: "disadvantages",
    summary: "Selos do ápice com atrito/calor, consumo de óleo e combustível, HC não queimados no escape.",
  },
  recap: {
    shaftTurns: 1.5,
    variant: "recap",
    summary: "Síntese 1 rotor / 3 câmaras / 4 tempos, RX-8 até 2012 e retorno como gerador auxiliar em híbridos.",
  },
};

function motionSpecFor({ variant, frames, fps }) {
  const spec = WANKEL_SCENE_SPECS[variant] || WANKEL_SCENE_SPECS.hook;
  const turns = spec.shaftTurns;
  const components = {
    eccentric_shaft: {
      type: "rotation",
      axis: "z",
      driver: "progress",
      start_degrees: 0,
      end_degrees: Math.round(turns * 360),
      center: "shaft_axis",
    },
    eccentric_lobe: {
      type: "orbit_rotation",
      axis: "z",
      driver: "eccentric_shaft",
      eccentricity: "e",
      orbit_radius_px: 28,
    },
    rotor: {
      type: "planetary_rotation",
      axis: "z",
      center: "eccentric_lobe",
      orbit_turns: turns,
      local_turns: Number(((-turns * 2) / 3).toFixed(4)),
      world_turns: Number((turns / 3).toFixed(4)),
      ratio: "1:3",
      direction: "same_as_shaft",
      geometry: "reuleaux_triangle_in_epitrochoid",
    },
    apex_seals: {
      type: "rotation_follow",
      follows: "rotor",
      highlight: "pulse",
    },
  };
  if (variant === "hook") {
    components.spark = { type: "pulse", period_cycles: 3, min_opacity: 0.12 };
    components.rotation_arrow = { type: "flow", path: "rotation_arrow", speed_px_s: 80 };
  } else if (variant === "rotor_housing") {
    components.contour_guide = { type: "flow", path: "epitrochoid_contour", speed_px_s: 70 };
    components.mini_rotor = { type: "rotation", axis: "z", turns: 1.5, driver: "progress" };
    components.mini_housing = { type: "flow", path: "mini_epitrochoid_contour", speed_px_s: 60 };
  } else if (variant === "eccentric_shaft") {
    components.spark = { type: "pulse", period_cycles: 3, min_opacity: 0.06 };
    components.rotor_dial = { type: "rotation", axis: "z", turns: 1, driver: "progress" };
    components.shaft_dial = { type: "rotation", axis: "z", turns: 3, driver: "progress" };
    components.orbit_guide = { type: "static_guide", shape: "circle", radius: "e" };
    components.explosion_markers = { type: "pulse", period_cycles: 3, count: 3, sequential: true };
  } else if (variant === "four_strokes") {
    components.phase_arcs = { type: "pulse+flow", phases: ["admissao", "compressao", "combustao", "exaustao"], period_cycles: 2.4 };
    components.intake_flow = { type: "flow", path: "intake_window", speed_px_s: 75 };
    components.exhaust_flow = { type: "flow", path: "exhaust_window", speed_px_s: 62 };
    components.spark = { type: "pulse", period_cycles: 3, min_opacity: 0.08 };
    components.phase_badges = { type: "pulse", count: 4, period_cycles: 2.4 };
  } else if (variant === "vs_piston") {
    components.piston_reference = { type: "oscillate", axis: "y", driver: "progress", turns: 3, amplitude_px: 30, role: "comparison_only" };
    components.crankshaft_reference = { type: "rotation", axis: "z", driver: "progress", turns: 3, role: "comparison_only" };
    components.wankel_flow_wave = { type: "flow", path: "smooth_rotation_wave", speed_px_s: 60 };
  } else if (variant === "disadvantages") {
    components.apex_seal_heat = { type: "pulse", period_cycles: 2.2, min_opacity: 0.3, per_apex: 3 };
    components.oil_droplets = { type: "pulse+flow", path: "oil_injection", period_cycles: 2.6 };
    components.oil_injection = { type: "flow", path: "intake_window", speed_px_s: 66 };
    components.hc_exhaust = { type: "flow", path: "exhaust_window", speed_px_s: 56 };
    components.gauges = { type: "pulse", period_cycles: 2.6, count: 3 };
  } else if (variant === "recap") {
    components.wheels_reference = { type: "rotation", axis: "z", turns: 3, driver: "progress" };
    components.energy_flow = { type: "flow", path: "wankel_battery_motor_wheels", speed_px_s: 70 };
    components.timeline_flow = { type: "flow", path: "timeline_2012_hoje", speed_px_s: 48 };
  }
  return {
    schema_version: "1.0",
    motion_id: `wankel-${variant}-v1`,
    renderer: "svg_inline_animated",
    duration_frames: frames,
    fps,
    components,
    camera: { type: "static_cutaway", view: "epitrochoid_transverse_section" },
  };
}

export function applyWankelPlan({ storyboard, project, script, router = null }) {
  if (!storyboard || !isWankelProject(project)) return storyboard;
  const fps = project.video?.fps || 30;
  const sections = script?.sections || [];
  const variantBySection = new Map();
  let explanationIndex = 0;
  for (const section of sections) {
    if (section.role === "hook") variantBySection.set(section.id, "hook");
    else if (section.role === "conclusion") variantBySection.set(section.id, "recap");
    else {
      const variant = WANKEL_EXPLANATION_VARIANTS[Math.min(explanationIndex, WANKEL_EXPLANATION_VARIANTS.length - 1)];
      variantBySection.set(section.id, variant);
      explanationIndex += 1;
    }
  }

  const route = router?.routeAsset
    ? router.routeAsset({ requirements: { requires_flow: true, requires_sequence: true, requires_motion: true } })
    : { score: 0.86, constraint: "flow_preferred", reason: "Fluxo/ciclo continuo favorece diagrama SVG animado." };

  const newDecisions = [];
  storyboard.scenes = storyboard.scenes.map((scene) => {
    const section = sections.find((s) => s.id === scene.section_id) || sections[storyboard.scenes.indexOf(scene)] || {};
    const variant = variantBySection.get(section.id) || (sections.indexOf(section) === sections.length - 1 ? "recap" : "hook");
    const variantIdx = explanationIndex;
    void variantIdx;
    const spec = WANKEL_SCENE_SPECS[variant] || WANKEL_SCENE_SPECS.hook;
    const assetId = `asset_${scene.scene_id}_svg`;
    const frames = Math.max(60, Math.round(scene.duration_frames || (section.estimated_duration_seconds || 6) * fps));
    const reason = `Tema Wankel (rotor de Reuleaux em carcaça epitrocoidal, relação 1:3): rig de pistão descartado; diagrama SVG cutaway dedicado "${variant}" com cinemática animada (spin aninhado = rotação do eixo θ e do rotor θ/3, flow, pulse).`;
    const decision = {
      scene_id: scene.scene_id,
      strategy: "svg_diagram",
      score: Number((route.score ?? 0.86).toFixed(3)),
      constraint: route.constraint || "flow_preferred",
      candidates: [
        { strategy: "svg_diagram", score: Number((route.score ?? 0.86).toFixed(3)) },
        { strategy: "cad_3d", score: 0.71 },
        { strategy: "procedural_webgl", score: 0.63 },
      ],
      reason,
    };
    newDecisions.push(decision);
    return {
      ...scene,
      duration_frames: frames,
      visual_strategy: "svg_diagram",
      assets: [assetId],
      asset_plan: {
        kind: "svg_template",
        generator: "wankel_diagram",
        asset_id: assetId,
        variant,
      },
      motion_2d: true,
      camera: { type: "static_cutaway" },
      motion: motionSpecFor({ variant, frames, fps }),
      router_decision: { strategy: "svg_diagram", score: decision.score, constraint: decision.constraint },
      wankel: {
        variant,
        mechanism: "wankel_rotary_epitrochoid",
        rotor: "reuleaux_triangle",
        housing: "two_lobe_epitrochoid",
        chambers: 3,
        strokes: 4,
        shaft_to_rotor_ratio: "3:1",
        shaft_turns: spec.shaftTurns,
        animation_hooks: ["data-anim=spin", "data-anim=pulse", "data-anim=flow"],
        summary: spec.summary,
      },
    };
  });

  storyboard.decisions = newDecisions;
  storyboard.visual_kind = "wankel";
  storyboard.mechanism = true;
  storyboard.wankel_geometry = {
    rotor: "Reuleaux-style triangle (apex radius R, convex flanks radius sqrt(3)*R)",
    housing: "two-lobe epitrochoid x(phi)=R cos(phi)+e cos(3 phi), y(phi)=R sin(phi)+e sin(3 phi)",
    kinematics: "rotor centre orbits the shaft axis at radius e (angle theta); rotor spins at theta/3 in the same direction; 1 rotor turn = 3 shaft turns = 3 explosions",
    chambers: 3,
    strokes: ["admissao", "compressao", "combustao", "exaustao"],
    rendered_by: "src/domains/assets/svg/wankel.mjs",
  };
  storyboard.planning_note = "Override Wankel aplicado após planStoryboard: todas as cenas usam SVG cutaway Wankel dedicado (nenhum asset de pistão é gerado).";
  return storyboard;
}

// ---------------------------------------------------------------------------
// Wankel beat sheet direction (applied after buildBeatSheet in the pipeline).
// ---------------------------------------------------------------------------
const WANKEL_BEAT_DIRECTIONS = {
  hook: [
    {
      motion_action: "snap_question_no_pistons",
      camera: "push_in",
      sfx: "whoosh",
      labels: ["sem pistões", "rotor triangular", "Wankel"],
      on_screen_text_1: "Sem pistões: rotor triangular",
    },
    {
      motion_action: "spin_wankel_rotor_in_housing",
      camera: "orbit_slow",
      sfx: "whoosh",
      labels: ["rotor de Reuleaux", "carcaça epitrocoidal", "corte transversal"],
      on_screen_text_1: "Rotor de Reuleaux em corte",
    },
  ],
  rotor_housing: [
    {
      motion_action: "trace_epitrochoid_and_spin_reuleaux",
      camera: "pan_right",
      sfx: "click",
      labels: ["triângulo de Reuleaux", "carcaça epitrocoidal", "forma de oito"],
      on_screen_text_1: "Reuleaux + carcaça em oito",
    },
  ],
  eccentric_shaft: [
    {
      motion_action: "orbit_eccentric_lobe_ratio_1_to_3",
      camera: "orbit_slow",
      sfx: "whoosh",
      labels: ["eixo excêntrico", "bambolê", "1 volta : 3 voltas", "3 explosões"],
      on_screen_text_1: "1 volta do rotor = 3 do eixo",
    },
  ],
  four_strokes: [
    {
      motion_action: "simulate_four_strokes_three_chambers",
      camera: "hold",
      sfx: "pop",
      labels: ["admissão", "compressão", "combustão", "exaustão", "sem válvulas"],
      on_screen_text_1: "4 tempos simultâneos nas 3 câmaras",
    },
  ],
  vs_piston: [
    {
      motion_action: "compare_piston_reference_vs_wankel_rotor",
      camera: "zoom_in",
      sfx: "tick",
      labels: ["sem bielas", "menos peças móveis", "mais suave", "8.000+ rpm", "mais potência"],
      on_screen_text_1: "Pistão alternativo × rotor contínuo",
    },
  ],
  disadvantages: [
    {
      motion_action: "highlight_apex_seal_wear_and_emissions",
      camera: "pan_right",
      sfx: "click",
      labels: ["consumo", "HC não queimados", "selos do ápice", "desgaste"],
      on_screen_text_1: "Selos do ápice + consumo + HC",
    },
  ],
  recap: [
    {
      motion_action: "assemble_wankel_summary",
      camera: "hold",
      sfx: "hit",
      labels: ["1 rotor", "3 câmaras", "4 tempos"],
      on_screen_text_1: "1 rotor · 3 câmaras · 4 tempos",
    },
    {
      motion_action: "animate_range_extender_energy_flow",
      camera: "pan_right",
      sfx: "whoosh",
      labels: ["RX-8 até 2012", "gerador auxiliar", "híbridos"],
      on_screen_text_1: "RX-8 até 2012 → gerador em híbridos",
    },
  ],
};

export function applyWankelBeats(sheet, { project, script } = {}) {
  if (!sheet || !isWankelProject(project)) return sheet;
  const sections = script?.sections || [];
  const variantBySection = new Map();
  let explanationIndex = 0;
  for (const section of sections) {
    if (section.role === "hook") variantBySection.set(section.id, "hook");
    else if (section.role === "conclusion") variantBySection.set(section.id, "recap");
    else {
      variantBySection.set(section.id, WANKEL_EXPLANATION_VARIANTS[Math.min(explanationIndex, WANKEL_EXPLANATION_VARIANTS.length - 1)]);
      explanationIndex += 1;
    }
  }
  const perSceneCount = new Map();
  sheet.visual_kind = "wankel";
  sheet.visual_style_note = "mechanical_cutaway · corte transversal com rotor de Reuleaux e carcaça epitrocoidal (1:3)";
  sheet.beats = (sheet.beats || []).map((beat) => {
    const variant = variantBySection.get(beat.section_id) || "hook";
    const idx = perSceneCount.get(beat.scene_id) || 0;
    perSceneCount.set(beat.scene_id, idx + 1);
    const dirs = WANKEL_BEAT_DIRECTIONS[variant] || WANKEL_BEAT_DIRECTIONS.hook;
    const dir = dirs[Math.min(idx, dirs.length - 1)];
    return {
      ...beat,
      visual_kind: "wankel_cutaway_diagram",
      asset_hint: `asset_${beat.scene_id}_svg`,
      wankel_variant: variant,
      animation_hooks: ["spin", "pulse", "flow", ...(variant === "vs_piston" ? ["oscillate"] : [])],
      motion_action: dir.motion_action,
      camera: dir.camera,
      sfx: dir.sfx,
      labels: dir.labels,
      on_screen_text: idx === 0 ? beat.on_screen_text : (dir.on_screen_text_1 || beat.on_screen_text),
    };
  });
  return sheet;
}
