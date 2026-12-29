// Harness-specific storyboard override.
//
// The generic `planStoryboard` routes explanation scenes for a non-mechanical,
// non-injection topic ("O que é um harness de IA e como ele funciona") to
// `procedural_3d` abstractions in `mixed` mode, which cannot explain how an AI
// harness actually works. This module is applied by the pipeline right after
// `planStoryboard` (and after `applyWankelPlan`) and rewrites every scene to a
// bespoke harness SVG diagram:
//   hook       → modelo é o cavalo, harness são as rédeas
//   definition → Agente = modelo + harness (ferramentas, memória, permissões)
//   loop       → contexto → modelo → ação → validação/execução → observação
//   sandbox    → sandbox descartável, portão de validação/permissão, aprovação humana
//   sensors    → testes, linter, typecheck + avaliar harness e modelo juntos
//   recap      → modelo + harness + loop; trocar o harness muda o produto
//
// It lives outside editorial.mjs on purpose: editorial.mjs is hashed into the
// inputs of research/script/fact-check tasks, so touching it would invalidate
// their caches. Keeping the override here preserves those deterministic cache hits.

export function isHarnessProject(project = {}) {
  return /harness/i.test(`${project.topic || ""} ${project.project_id || ""}`);
}

export const HARNESS_EXPLANATION_VARIANTS = ["definition", "loop", "sandbox", "sensors"];

export const HARNESS_SCENE_SPECS = {
  hook: {
    variant: "hook",
    animationHooks: ["flow", "pulse", "spin"],
    summary: "Metáfora didática: modelo é o cavalo; harness são as rédeas que o conduzem (fluxo animado nas rédeas, pulso no modelo, mostrador girando no harness).",
  },
  definition: {
    variant: "definition",
    animationHooks: ["flow", "pulse", "spin"],
    summary: "Equação visual Agente = Modelo + Harness: bloco do harness com Ferramentas, Memória e Permissões pulsando em sequência; modelo só devolve texto.",
  },
  loop: {
    variant: "loop",
    animationHooks: ["flow", "pulse", "spin"],
    summary: "Ciclo fechado Contexto → Modelo → Ação/Ferramenta → Validação/Execução → Observação → volta ao ciclo; trilha animada contínua e nós pulsando em ordem.",
  },
  sandbox: {
    variant: "sandbox",
    animationHooks: ["flow", "pulse", "spin"],
    summary: "Execução isolada em sandbox descartável, portão de validação/permissões/aprovação humana: o modelo propõe, o ambiente controla.",
  },
  sensors: {
    variant: "sensors",
    animationHooks: ["flow", "pulse", "spin"],
    summary: "Após agir, sensores (testes, linter, typecheck) devolvem feedback e corrigem o rumo; avaliar harness + modelo juntos.",
  },
  recap: {
    variant: "recap",
    animationHooks: ["flow", "pulse", "spin"],
    summary: "Síntese Modelo + Harness + Loop com destaque: trocar o modelo muda pouco, trocar o harness e o loop muda o produto.",
  },
};

function variantMapFor(script) {
  const sections = script?.sections || [];
  const variantBySection = new Map();
  let explanationIndex = 0;
  for (const section of sections) {
    if (section.role === "hook") variantBySection.set(section.id, "hook");
    else if (section.role === "conclusion") variantBySection.set(section.id, "recap");
    else {
      const variant = HARNESS_EXPLANATION_VARIANTS[Math.min(explanationIndex, HARNESS_EXPLANATION_VARIANTS.length - 1)];
      variantBySection.set(section.id, variant);
      explanationIndex += 1;
    }
  }
  return variantBySection;
}

function motionSpecFor({ variant, frames, fps }) {
  const base = {
    schema_version: "1.0",
    motion_id: `harness-${variant}-v1`,
    renderer: "svg_inline_animated",
    duration_frames: frames,
    fps,
    camera: { type: "static_diagram", view: "tech_dark_explainer" },
  };
  const componentsByVariant = {
    hook: {
      reins_flow: { type: "flow", path: "harness_dial_to_bridle", speed_px_s: 70 },
      model_pulse: { type: "pulse", period_cycles: 3.2, min_opacity: 0.72 },
      harness_dial: { type: "spin", axis: "z", driver: "progress", turns: 2 },
      bottom_link_flow: { type: "flow", path: "model_to_harness_link", speed_px_s: 60 },
    },
    definition: {
      model_to_agent_flow: { type: "flow", path: "model_panel_to_agent", speed_px_s: 64 },
      harness_to_agent_flow: { type: "flow", path: "harness_panel_to_agent", speed_px_s: 64 },
      harness_items_pulse: { type: "pulse", count: 3, sequential: true, period_cycles: 3, items: ["ferramentas", "memoria", "permissoes"] },
      model_chip_spin: { type: "spin", axis: "z", driver: "progress", turns: 1 },
      model_panel_pulse: { type: "pulse", period_cycles: 3.2, min_opacity: 0.7 },
      equation_pulses: { type: "pulse", count: 3, sequential: true, period_cycles: 2.6 },
    },
    loop: {
      cycle_flow: { type: "flow", path: "closed_cycle_track", speed_px_s: 76 },
      node_pulses: { type: "pulse", count: 5, sequential: true, period_cycles: 3, nodes: ["contexto", "modelo", "acao", "validacao", "observacao"] },
      orbit_ring: { type: "spin", axis: "z", driver: "progress", turns: 1 },
      hub_pulse: { type: "pulse", period_cycles: 3, min_opacity: 0.6 },
    },
    sandbox: {
      command_flow: { type: "flow", path: "model_to_gate_to_sandbox", speed_px_s: 70 },
      gate_checks_pulse: { type: "pulse", count: 3, sequential: true, period_cycles: 3, checks: ["argumentos", "permissoes", "aprovacao_humana"] },
      sandbox_gear_spin: { type: "spin", axis: "z", driver: "progress", turns: 2 },
      sandbox_boundary_pulse: { type: "pulse", period_cycles: 2.8, min_opacity: 0.55 },
      disposal_pulse: { type: "pulse", period_cycles: 2.4, min_opacity: 0.4 },
      quote_flow: { type: "flow", path: "model_proposes_to_environment_controls", speed_px_s: 62 },
    },
    sensors: {
      action_to_sensors_flow: { type: "flow", path: "action_to_sensor_bus", speed_px_s: 68 },
      sensor_pulses: { type: "pulse", count: 3, sequential: true, period_cycles: 3, sensors: ["testes", "linter", "typecheck"] },
      feedback_flow: { type: "flow", path: "sensors_back_to_action", speed_px_s: 72 },
      sync_spin: { type: "spin", axis: "z", driver: "progress", turns: 1 },
      eval_pulses: { type: "pulse", count: 3, sequential: true, period_cycles: 2.6 },
      eval_flow: { type: "flow", path: "harness_plus_model_to_eval", speed_px_s: 60 },
    },
    recap: {
      synthesis_flow: { type: "flow", path: "model_harness_loop_to_agent", speed_px_s: 66 },
      block_pulses: { type: "pulse", count: 3, sequential: true, period_cycles: 2.8 },
      agent_gear_spin: { type: "spin", axis: "z", driver: "progress", turns: 1 },
      agent_pulse: { type: "pulse", period_cycles: 3.2, min_opacity: 0.62 },
      highlight_pulse: { type: "pulse", period_cycles: 2.8, min_opacity: 0.62 },
      highlight_flow: { type: "flow", path: "highlight_stripe", speed_px_s: 54 },
    },
  };
  return { ...base, components: componentsByVariant[variant] || componentsByVariant.hook };
}

export function applyHarnessPlan({ storyboard, project, script, router = null }) {
  if (!storyboard || !isHarnessProject(project)) return storyboard;
  const fps = project.video?.fps || 30;
  const sections = script?.sections || [];
  const variantBySection = variantMapFor(script);

  const route = router?.routeAsset
    ? router.routeAsset({ requirements: { requires_flow: true, requires_sequence: true, requires_motion: true } })
    : {
        score: 0.848,
        constraint: "flow_preferred",
        candidates: [
          { strategy: "svg_diagram", score: 0.848 },
          { strategy: "anatomy_isometric", score: 0.82 },
          { strategy: "motion_graphics", score: 0.805 },
        ],
        reason: "Fluxo/ciclo com etapas sequenciais favorece diagrama SVG animado.",
      };
  const candidates = (route.candidates || []).slice(0, 3).map((c) => ({ strategy: c.strategy, score: c.score }));
  if (!candidates.some((c) => c.strategy === "svg_diagram")) {
    candidates.unshift({ strategy: "svg_diagram", score: Number((route.score ?? 0.848).toFixed(3)) });
  }

  const newDecisions = [];
  storyboard.scenes = storyboard.scenes.map((scene, index) => {
    const section = sections.find((s) => s.id === scene.section_id) || sections[index] || {};
    const variant = variantBySection.get(section.id) || (index === 0 ? "hook" : index === storyboard.scenes.length - 1 ? "recap" : HARNESS_EXPLANATION_VARIANTS[Math.min(Math.max(index - 1, 0), HARNESS_EXPLANATION_VARIANTS.length - 1)]);
    const spec = HARNESS_SCENE_SPECS[variant] || HARNESS_SCENE_SPECS.hook;
    const assetId = `asset_${scene.scene_id}_svg`;
    const frames = Math.max(60, Math.round(scene.duration_frames || (section.estimated_duration_seconds || 6) * fps));
    const score = Number((route.score ?? 0.848).toFixed(3));
    const reason = `Tema de harness de IA (agente = modelo + harness; ciclo contexto → ação → validação → observação): 3D procedural abstrato descartado; diagrama SVG dedicado "${variant}" com animação funcional determinística (${spec.animationHooks.map((h) => `data-anim=${h}`).join(", ")}).`;
    const decision = {
      scene_id: scene.scene_id,
      strategy: "svg_diagram",
      score,
      constraint: route.constraint || "flow_preferred",
      candidates,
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
        generator: "harness_diagram",
        asset_id: assetId,
        variant,
      },
      motion_2d: true,
      camera: { type: "static_diagram" },
      motion: motionSpecFor({ variant, frames, fps }),
      router_decision: { strategy: "svg_diagram", score, constraint: decision.constraint },
      harness: {
        variant,
        topic_family: "ai_harness",
        animation_hooks: spec.animationHooks.map((h) => `data-anim=${h}`),
        summary: spec.summary,
      },
    };
  });

  storyboard.decisions = newDecisions;
  storyboard.visual_kind = "harness";
  storyboard.mechanism = false;
  storyboard.harness_model = {
    variants: ["hook", "definition", "loop", "sandbox", "sensors", "recap"],
    concept: "agente = modelo + harness; ciclo contexto → modelo → ação/ferramenta → validação/execução → observação",
    guardrails: ["sandbox descartável", "validação de argumentos", "permissões", "aprovação humana"],
    sensors: ["testes", "linter", "typecheck"],
    evaluation: "avaliar harness + modelo juntos",
    rendered_by: "src/domains/assets/svg/harness.mjs",
  };
  storyboard.planning_note = "Override Harness aplicado após planStoryboard: todas as cenas usam SVG diagramático dedicado do harness (nenhum asset procedural 3D genérico é gerado).";
  return storyboard;
}

// ---------------------------------------------------------------------------
// Harness beat sheet direction (applied after buildBeatSheet in the pipeline).
// ---------------------------------------------------------------------------
const HARNESS_BEAT_DIRECTIONS = {
  hook: [
    {
      motion_action: "show_model_as_horse",
      camera: "push_in",
      sfx: "whoosh",
      labels: ["modelo", "cavalo", "rédeas"],
      on_screen_text_1: "O modelo é o cavalo",
    },
    {
      motion_action: "flow_reins_from_harness",
      camera: "pan_right",
      sfx: "click",
      labels: ["harness", "rédeas", "controle"],
      on_screen_text_1: "O harness são as rédeas",
    },
  ],
  definition: [
    {
      motion_action: "show_model_text_only",
      camera: "pan_right",
      sfx: "click",
      labels: ["modelo", "só texto", "não executa"],
      on_screen_text_1: "O modelo só devolve texto",
    },
    {
      motion_action: "pulse_tools_memory_permissions",
      camera: "zoom_in",
      sfx: "pop",
      labels: ["ferramentas", "memória", "permissões"],
      on_screen_text_1: "Ferramentas · memória · permissões",
    },
    {
      motion_action: "assemble_agent_equation",
      camera: "hold",
      sfx: "hit",
      labels: ["agente", "modelo", "harness"],
      on_screen_text_1: "Agente = modelo + harness",
    },
  ],
  loop: [
    {
      motion_action: "animate_cycle_context_validation",
      camera: "orbit_slow",
      sfx: "whoosh",
      labels: ["contexto", "ação", "validação", "observação"],
      on_screen_text_1: "Contexto → ação → execução → observação",
    },
  ],
  sandbox: [
    {
      motion_action: "isolate_execution_in_sandbox",
      camera: "pan_right",
      sfx: "whoosh",
      labels: ["sandbox descartável", "validação", "permissões", "aprovação humana"],
      on_screen_text_1: "Sandbox descartável + validação + aprovação",
    },
    {
      motion_action: "gate_controls_model_proposal",
      camera: "zoom_in",
      sfx: "hit",
      labels: ["modelo propõe", "ambiente controla"],
      on_screen_text_1: "O modelo propõe; o ambiente controla",
    },
  ],
  sensors: [
    {
      motion_action: "pulse_tests_linter_typecheck_feedback",
      camera: "pan_right",
      sfx: "click",
      labels: ["testes", "linter", "typecheck", "feedback"],
      on_screen_text_1: "Testes, linter e typecheck corrigem o rumo",
    },
    {
      motion_action: "assemble_harness_plus_model_eval",
      camera: "hold",
      sfx: "hit",
      labels: ["avaliar", "harness + modelo", "juntos"],
      on_screen_text_1: "Avaliar harness e modelo juntos",
    },
  ],
  recap: [
    {
      motion_action: "compare_model_vs_harness_loop",
      camera: "orbit_slow",
      sfx: "whoosh",
      labels: ["trocar modelo", "muda pouco", "harness + loop", "muda o produto"],
      on_screen_text_1: "Trocar o harness e o loop muda o produto",
    },
    {
      motion_action: "assemble_agent_recap",
      camera: "hold",
      sfx: "hit",
      labels: ["agente", "modelo + harness"],
      on_screen_text_1: "Agente = modelo + harness",
    },
  ],
};

export function applyHarnessBeats(sheet, { project, script } = {}) {
  if (!sheet || !isHarnessProject(project)) return sheet;
  const variantBySection = variantMapFor(script);
  const perSceneCount = new Map();
  sheet.visual_kind = "harness";
  sheet.visual_style_note = "tech_dark · diagramas SVG dedicados do harness de IA (modelo + ferramentas/memória/permissões + loop + sensores)";
  sheet.beats = (sheet.beats || []).map((beat) => {
    const variant = variantBySection.get(beat.section_id) || "hook";
    const idx = perSceneCount.get(beat.scene_id) || 0;
    perSceneCount.set(beat.scene_id, idx + 1);
    const dirs = HARNESS_BEAT_DIRECTIONS[variant] || HARNESS_BEAT_DIRECTIONS.hook;
    const dir = dirs[Math.min(idx, dirs.length - 1)];
    return {
      ...beat,
      visual_kind: "harness_diagram",
      asset_hint: `asset_${beat.scene_id}_svg`,
      harness_variant: variant,
      animation_hooks: ["flow", "pulse", "spin"],
      motion_action: dir.motion_action,
      camera: dir.camera,
      sfx: dir.sfx,
      labels: dir.labels,
      on_screen_text: idx === 0 ? beat.on_screen_text : (dir.on_screen_text_1 || beat.on_screen_text),
    };
  });
  return sheet;
}
