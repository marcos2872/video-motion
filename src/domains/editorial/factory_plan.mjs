// Video Motion Factory (harness local de vídeos com Pi) storyboard override.
//
// The generic `planStoryboard` sends hook/conclusion to `motion_graphics`, only the
// first explanation to a generic 3-node SVG and the remaining explanations to an
// abstract `procedural_3d` scene — none of which explains how the local video
// factory actually works. This module is applied by the pipeline right after
// `planStoryboard` (and after `applyWankelPlan` / `applyHarnessPlan`) and rewrites
// every scene to a bespoke factory SVG diagram:
//   hook      → você pede → Pi orquestra → videos/<id>/ (sem dashboard, sem banco)
//   request   → duração · modo · estilo · fontes → 1 pedido → Pi delega
//   library   → video_search faz busca lexical nos markdowns de videos/ (sem banco)
//   create    → video_create grava videos/<slug>/ (project.json, input.json, README.md, INDEX.md)
//   subagents → fila: researcher → writer → fact-checker → visual → audio → qa (claim crítica trava)
//   pipeline  → 15 estágios idempotentes por hash de entradas + cache em meta/state.json
//   quality   → 25 checks ponderados, score ≥ 80, zero falhas críticas
//   output    → videos/<id>/ com markdowns, sources/, audio/, frames/, assets/, meta/, video.mp4
//
// It lives outside editorial.mjs on purpose: editorial.mjs is hashed into the inputs
// of research/script/fact-check tasks, so touching it would invalidate their caches.

export function isFactoryProject(project = {}) {
  return /video\s*motion\s*factory|f[aá]brica\s+local\s+de\s+v[ií]deos/i.test(`${project.topic || ""} ${project.project_id || ""}`);
}

export const FACTORY_EXPLANATION_VARIANTS = ["request", "library", "create", "subagents", "pipeline", "quality"];

export const FACTORY_SCENE_SPECS = {
  hook: {
    variant: "hook",
    animationHooks: ["flow", "pulse", "spin"],
    summary: "Você pede no terminal, o Pi orquestra (anel girando) e o vídeo vira pasta em videos/<id>/: fluxo animado pedido → hub → pasta; pulso nas etapas; cards de dashboard/banco riscados.",
  },
  request: {
    variant: "request",
    animationHooks: ["flow", "pulse", "spin"],
    summary: "As 4 opções (duração 60 s, modo mixed, estilo tech_dark, fontes) convergem em fluxo para 1 pedido; painel do Pi com anel girando delega tudo e vira project.json/input.json.",
  },
  library: {
    variant: "library",
    animationHooks: ["oscillate", "flow", "pulse"],
    summary: "Busca lexical video_search: barra de busca com cursor pulsando, feixe de varredura oscilando sobre os markdowns de videos/ e cards pulsando em sequência; resultado sem banco.",
  },
  create: {
    variant: "create",
    animationHooks: ["flow", "spin", "pulse"],
    summary: "video_create cria videos/<slug>/: fluxo da ferramenta para a árvore, selo girando, arquivos project.json/input.json/README.md e videos/INDEX.md pulsando; checklist de gravação.",
  },
  subagents: {
    variant: "subagents",
    animationHooks: ["flow", "pulse", "oscillate", "spin"],
    summary: "Fila de 6 subagentes (researcher, writer, fact-checker, visual, audio, qa): trilha animada percorre os nós em sequência, o portão do fact-check balança (claim crítica sem suporte trava) e a engrenagem do QA gira.",
  },
  pipeline: {
    variant: "pipeline",
    animationHooks: ["flow", "pulse", "spin"],
    summary: "15 estágios determinísticos em 3 colunas ligados por setas animadas; hash de entradas → checkpoint meta/state.json → cache; laço de fluxo mostra que repetir reaproveita o cache.",
  },
  quality: {
    variant: "quality",
    animationHooks: ["flow", "pulse", "spin"],
    summary: "Quality gate: medidor de score ≥ 80 com arco animado e anel de ticks girando; grade de 25 checks pulsando em sequência; barras das 6 dimensões e selo APROVADO; falha crítica reprova.",
  },
  output: {
    variant: "output",
    animationHooks: ["spin", "pulse", "flow"],
    summary: "Pasta videos/<id>/ aberta: vídeo.mp4 com rolo girando, 6 pastas e 6 markdowns pulsando; faixa animada fontes → roteiro → áudio → quality gate → video.mp4; tudo em arquivos.",
  },
};

function variantMapFor(script) {
  const sections = script?.sections || [];
  const variantBySection = new Map();
  let explanationIndex = 0;
  for (const section of sections) {
    if (section.role === "hook") variantBySection.set(section.id, "hook");
    else if (section.role === "conclusion") variantBySection.set(section.id, "output");
    else {
      variantBySection.set(section.id, FACTORY_EXPLANATION_VARIANTS[Math.min(explanationIndex, FACTORY_EXPLANATION_VARIANTS.length - 1)]);
      explanationIndex += 1;
    }
  }
  return variantBySection;
}

function motionSpecFor({ variant, frames, fps }) {
  const base = {
    schema_version: "1.0",
    motion_id: `factory-${variant}-v1`,
    renderer: "svg_inline_animated",
    duration_frames: frames,
    fps,
    camera: { type: "static_diagram", view: "tech_dark_explainer" },
  };
  const componentsByVariant = {
    hook: {
      prompt_to_hub_flow: { type: "flow", path: "prompt_to_pi_hub", speed_px_s: 68 },
      hub_to_folder_flow: { type: "flow", path: "pi_hub_to_video_folder", speed_px_s: 64 },
      hub_ring_spin: { type: "spin", axis: "z", driver: "progress", turns: 2 },
      hub_pulse: { type: "pulse", period_cycles: 3, min_opacity: 0.62 },
      steps_flow: { type: "flow", path: "three_steps_track", speed_px_s: 60 },
      steps_pulse: { type: "pulse", count: 3, sequential: true, period_cycles: 3 },
      blocked_platform_pulse: { type: "pulse", count: 2, sequential: true, period_cycles: 2.8 },
    },
    request: {
      cards_pulse: { type: "pulse", count: 4, sequential: true, period_cycles: 3.2, items: ["duracao", "modo", "estilo", "fontes"] },
      cards_to_panel_flow: { type: "flow", path: "four_options_to_request_panel", speed_px_s: 66 },
      panel_dial_spin: { type: "spin", axis: "z", driver: "progress", turns: 1.5 },
      panel_to_json_flow: { type: "flow", path: "request_panel_to_project_input", speed_px_s: 62 },
      json_lines_pulse: { type: "pulse", count: 4, sequential: true, period_cycles: 3 },
      relation_flow: { type: "flow", path: "four_options_one_request_pi_delegates", speed_px_s: 64 },
    },
    library: {
      scan_beam_oscillate: { type: "oscillate", axis: "x", driver: "progress", turns: 2, amplitude_px: 102 },
      search_to_shelf_flow: { type: "flow", path: "search_bar_to_markdown_shelf", speed_px_s: 64 },
      files_pulse: { type: "pulse", count: 8, sequential: true, period_cycles: 3.4, items: ["README", "research", "script", "fact-check", "beats", "storyboard", "quality", "INDEX"] },
      match_pulse: { type: "pulse", period_cycles: 2.8, min_opacity: 0.58 },
      result_flow: { type: "flow", path: "shelf_to_reused_snippets", speed_px_s: 60 },
      result_chips_pulse: { type: "pulse", count: 3, sequential: true, period_cycles: 3 },
    },
    create: {
      tool_to_root_flow: { type: "flow", path: "video_create_tool_to_videos_root", speed_px_s: 66 },
      badge_spin: { type: "spin", axis: "z", driver: "progress", turns: 2 },
      tree_flow: { type: "flow", path: "videos_root_to_slug_folder", speed_px_s: 62 },
      folder_files_pulse: { type: "pulse", count: 3, sequential: true, period_cycles: 3.2, items: ["project_json", "input_json", "readme_md"] },
      index_pulse: { type: "pulse", period_cycles: 2.8, min_opacity: 0.58 },
      checklist_pulse: { type: "pulse", count: 5, sequential: true, period_cycles: 3.4 },
    },
    subagents: {
      queue_flow: { type: "flow", path: "subagent_queue_spine", speed_px_s: 74 },
      agents_pulse: { type: "pulse", count: 6, sequential: true, period_cycles: 3.8, items: ["researcher", "writer", "fact_checker", "visual", "audio", "qa"] },
      fact_check_gate_oscillate: { type: "oscillate", axis: "y", driver: "progress", turns: 3, amplitude_px: 4 },
      fact_check_flow: { type: "flow", path: "claim_to_gate", speed_px_s: 62 },
      qa_gear_spin: { type: "spin", axis: "z", driver: "progress", turns: 2 },
      audio_bars_pulse: { type: "pulse", count: 5, sequential: true, period_cycles: 2.6 },
    },
    pipeline: {
      stages_pulse: { type: "pulse", count: 15, sequential: true, period_cycles: 3.6 },
      columns_flow: { type: "flow", path: "fifteen_stages_left_to_right", speed_px_s: 62 },
      checkpoint_flow: { type: "flow", path: "inputs_hash_to_state_to_cache", speed_px_s: 68 },
      cache_loop_flow: { type: "flow", path: "repeat_stage_cache_loop", speed_px_s: 70 },
      state_gear_spin: { type: "spin", axis: "z", driver: "progress", turns: 2 },
      cache_hit_pulse: { type: "pulse", period_cycles: 3, min_opacity: 0.58 },
    },
    quality: {
      gauge_flow: { type: "flow", path: "score_gauge_arc", speed_px_s: 80 },
      gauge_ticks_spin: { type: "spin", axis: "z", driver: "progress", turns: 1.5 },
      checks_pulse: { type: "pulse", count: 25, sequential: true, period_cycles: 3.6 },
      weights_pulse: { type: "pulse", count: 6, sequential: true, period_cycles: 3.2 },
      approved_pulse: { type: "pulse", period_cycles: 2.8, min_opacity: 0.58 },
      critical_fail_pulse: { type: "pulse", period_cycles: 2.4, min_opacity: 0.5 },
    },
    output: {
      reel_spin: { type: "spin", axis: "z", driver: "progress", turns: 2 },
      artifacts_pulse: { type: "pulse", count: 13, sequential: true, period_cycles: 3.8 },
      folders_pulse: { type: "pulse", count: 6, sequential: true, period_cycles: 3.4 },
      markdowns_pulse: { type: "pulse", count: 6, sequential: true, period_cycles: 3.4 },
      ribbon_flow: { type: "flow", path: "sources_script_audio_quality_video", speed_px_s: 68 },
      ribbon_pulse: { type: "pulse", count: 5, sequential: true, period_cycles: 3.2 },
    },
  };
  return { ...base, components: componentsByVariant[variant] || componentsByVariant.hook };
}

export function applyFactoryPlan({ storyboard, project, script, router = null }) {
  if (!storyboard || !isFactoryProject(project)) return storyboard;
  const fps = project.video?.fps || 30;
  const sections = script?.sections || [];
  const variantBySection = variantMapFor(script);

  const route = router?.routeAsset
    ? router.routeAsset({ requirements: { requires_flow: true, requires_sequence: true, requires_motion: true } })
    : {
        score: 0.868,
        constraint: "flow_preferred",
        candidates: [
          { strategy: "svg_diagram", score: 0.868 },
          { strategy: "motion_graphics", score: 0.812 },
          { strategy: "procedural_webgl", score: 0.764 },
        ],
        reason: "Fluxo com etapas sequenciais e artefatos nomeados favorece diagrama SVG animado.",
      };
  const candidates = (route.candidates || []).slice(0, 3).map((c) => ({ strategy: c.strategy, score: c.score }));
  if (!candidates.some((c) => c.strategy === "svg_diagram")) {
    candidates.unshift({ strategy: "svg_diagram", score: Number((route.score ?? 0.868).toFixed(3)) });
  }

  const newDecisions = [];
  storyboard.scenes = (storyboard.scenes || []).map((scene, index) => {
    const section = sections.find((s) => s.id === scene.section_id) || sections[index] || {};
    const fallback = index === 0 ? "hook" : index === (storyboard.scenes || []).length - 1 ? "output" : FACTORY_EXPLANATION_VARIANTS[Math.min(Math.max(index - 1, 0), FACTORY_EXPLANATION_VARIANTS.length - 1)];
    const variant = variantBySection.get(section.id) || fallback;
    const spec = FACTORY_SCENE_SPECS[variant] || FACTORY_SCENE_SPECS.hook;
    const assetId = `asset_${scene.scene_id}_svg`;
    const frames = Math.max(60, Math.round(scene.duration_frames || (section.estimated_duration_seconds || 6) * fps));
    const score = Number((route.score ?? 0.868).toFixed(3));
    const reason = `Tema da Video Motion Factory (fluxo pedido → biblioteca local → video_create → subagentes → pipeline determinístico → quality gate → vídeo em arquivos): 3D procedural abstrato descartado; diagrama SVG dedicado "${variant}" com animação funcional determinística (${spec.animationHooks.map((h) => `data-anim=${h}`).join(", ")}).`;
    newDecisions.push({
      scene_id: scene.scene_id,
      strategy: "svg_diagram",
      score,
      constraint: route.constraint || "flow_preferred",
      candidates,
      reason,
    });
    return {
      ...scene,
      duration_frames: frames,
      visual_strategy: "svg_diagram",
      assets: [assetId],
      asset_plan: {
        kind: "svg_template",
        generator: "factory_diagram",
        asset_id: assetId,
        variant,
      },
      motion_2d: true,
      camera: { type: "static_diagram" },
      motion: motionSpecFor({ variant, frames, fps }),
      router_decision: { strategy: "svg_diagram", score, constraint: route.constraint || "flow_preferred" },
      factory: {
        variant,
        topic_family: "video_motion_factory",
        animation_hooks: spec.animationHooks.map((h) => `data-anim=${h}`),
        summary: spec.summary,
      },
    };
  });

  storyboard.decisions = newDecisions;
  storyboard.visual_kind = "factory";
  storyboard.mechanism = false;
  storyboard.factory_model = {
    variants: ["hook", "request", "library", "create", "subagents", "pipeline", "quality", "output"],
    flow: "pedido → biblioteca local (video_search) → video_create → subagentes em fila → pipeline determinístico → quality gate → videos/<id>/ em arquivos",
    no_platform: ["sem dashboard", "sem banco de dados", "sem Docker"],
    stages: [
      "research_project", "draft_script", "fact_check_script", "design_beats", "create_storyboard",
      "plan_scene_assets", "produce_scene_assets", "tts_narration", "align_timeline", "assemble_audio",
      "prepare_remotion_assets", "render_scene_previews", "render_video", "run_quality_checks", "package_delivery",
    ],
    quality_gate: { checks: 25, pass_score: 80, critical_failures_allowed: 0, weights: { factual: 30, clarity: 20, visual: 20, audio: 10, assets: 15, format: 5 } },
    subagents: ["video-researcher", "video-writer", "video-fact-checker", "video-visual", "video-audio", "video-qa"],
    output_layout: ["README.md", "research.md", "script.md", "fact-check.md", "storyboard.md", "quality.md", "video.mp4", "audio/", "frames/", "assets/", "sources/", "meta/", "logs/"],
    rendered_by: "src/domains/assets/svg/factory.mjs",
  };
  storyboard.planning_note = "Override Factory aplicado após planStoryboard: todas as cenas usam SVG diagramático dedicado da Video Motion Factory (nenhum asset procedural 3D genérico é gerado).";
  return storyboard;
}

// ---------------------------------------------------------------------------
// Factory beat sheet direction (applied after buildBeatSheet in the pipeline).
// ---------------------------------------------------------------------------
const FACTORY_BEAT_DIRECTIONS = {
  hook: [
    {
      motion_action: "show_prompt_to_pi",
      camera: "push_in",
      sfx: "whoosh",
      labels: ["você pede", "Pi orquestra", "sem dashboard"],
      on_screen_text_1: "Você pede; o Pi orquestra",
    },
    {
      motion_action: "flow_to_video_folder",
      camera: "pan_right",
      sfx: "click",
      labels: ["videos/<id>/", "sem banco", "tudo em arquivos"],
      on_screen_text_1: "Tudo vira uma pasta em videos/<id>/",
    },
  ],
  request: [
    {
      motion_action: "pulse_four_request_options",
      camera: "pan_right",
      sfx: "click",
      labels: ["duração alvo", "modo visual", "estilo", "fontes"],
      on_screen_text_1: "Duração · modo · estilo · fontes",
    },
    {
      motion_action: "converge_options_into_request",
      camera: "zoom_in",
      sfx: "pop",
      labels: ["4 opções", "1 pedido", "Pi delega"],
      on_screen_text_1: "As opções viram um pedido; o Pi delega",
    },
  ],
  library: [
    {
      motion_action: "scan_video_markdowns",
      camera: "pan_right",
      sfx: "whoosh",
      labels: ["video_search", "busca lexical", "markdowns"],
      on_screen_text_1: "video_search antes da web",
    },
    {
      motion_action: "highlight_reused_snippets",
      camera: "zoom_in",
      sfx: "click",
      labels: ["trechos reaproveitados", "origem registrada", "sem banco"],
      on_screen_text_1: "Busca lexical nos markdowns, sem banco",
    },
  ],
  create: [
    {
      motion_action: "video_create_writes_folder",
      camera: "push_in",
      sfx: "whoosh",
      labels: ["video_create", "videos/<slug>/", "pasta do vídeo"],
      on_screen_text_1: "video_create cria a pasta do vídeo",
    },
    {
      motion_action: "pulse_project_input_readme",
      camera: "pan_right",
      sfx: "click",
      labels: ["project.json", "input.json", "README.md", "INDEX.md"],
      on_screen_text_1: "Project, input, README e INDEX.md",
    },
  ],
  subagents: [
    {
      motion_action: "run_subagent_queue",
      camera: "orbit_slow",
      sfx: "whoosh",
      labels: ["pesquisa", "roteiro", "fact-check", "visual", "áudio", "QA"],
      on_screen_text_1: "Subagentes entram em fila",
    },
    {
      motion_action: "fact_check_gate_blocks",
      camera: "zoom_in",
      sfx: "hit",
      labels: ["claim crítica", "sem suporte", "trava"],
      on_screen_text_1: "Claim crítica sem suporte trava",
    },
  ],
  pipeline: [
    {
      motion_action: "pulse_fifteen_stages",
      camera: "pan_right",
      sfx: "click",
      labels: ["determinístico", "15 estágios", "hash de entradas"],
      on_screen_text_1: "Estágios determinísticos por hash",
    },
    {
      motion_action: "cache_loop_state_json",
      camera: "zoom_in",
      sfx: "hit",
      labels: ["meta/state.json", "checkpoint", "cache", "repetir reaproveita"],
      on_screen_text_1: "Repetir um estágio reaproveita o cache",
    },
  ],
  quality: [
    {
      motion_action: "pulse_25_checks",
      camera: "pan_right",
      sfx: "click",
      labels: ["25 checks", "score ≥ 80", "zero falhas críticas"],
      on_screen_text_1: "25 checks ponderados",
    },
    {
      motion_action: "show_weights_and_approval",
      camera: "hold",
      sfx: "hit",
      labels: ["Factual 30", "Clareza 20", "Visual 20", "Assets 15", "APROVADO"],
      on_screen_text_1: "Aprova com 80+ e zero falhas críticas",
    },
  ],
  output: [
    {
      motion_action: "reveal_video_folder_artifacts",
      camera: "push_in",
      sfx: "whoosh",
      labels: ["videos/<id>/", "fontes", "roteiro", "áudio", "quality gate"],
      on_screen_text_1: "Cada vídeo é uma pasta",
    },
    {
      motion_action: "flow_artifacts_to_video_mp4",
      camera: "hold",
      sfx: "hit",
      labels: ["tudo em arquivos", "sem dashboard", "sem banco"],
      on_screen_text_1: "Tudo em arquivos, sem banco",
    },
  ],
};

export function applyFactoryBeats(sheet, { project, script } = {}) {
  if (!sheet || !isFactoryProject(project)) return sheet;
  const variantBySection = variantMapFor(script);
  const perSceneCount = new Map();
  sheet.visual_kind = "factory";
  sheet.visual_style_note = "tech_dark · diagramas SVG dedicados da Video Motion Factory (pedido → biblioteca local → video_create → subagentes → pipeline determinístico → quality gate → arquivos)";
  sheet.beats = (sheet.beats || []).map((beat) => {
    const variant = variantBySection.get(beat.section_id) || "hook";
    const idx = perSceneCount.get(beat.scene_id) || 0;
    perSceneCount.set(beat.scene_id, idx + 1);
    const dirs = FACTORY_BEAT_DIRECTIONS[variant] || FACTORY_BEAT_DIRECTIONS.hook;
    const dir = dirs[Math.min(idx, dirs.length - 1)];
    return {
      ...beat,
      visual_kind: "factory_diagram",
      asset_hint: `asset_${beat.scene_id}_svg`,
      factory_variant: variant,
      animation_hooks: FACTORY_SCENE_SPECS[variant]?.animationHooks || ["flow", "pulse", "spin"],
      motion_action: dir.motion_action,
      camera: dir.camera,
      sfx: dir.sfx,
      labels: dir.labels,
      on_screen_text: idx === 0 ? beat.on_screen_text : (dir.on_screen_text_1 || beat.on_screen_text),
    };
  });
  return sheet;
}
