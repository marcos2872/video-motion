export const DEFAULT_WEIGHTS = {
  clarity: 0.30,
  technical_fit: 0.25,
  reusability: 0.15,
  render_cost: 0.15,
  production_time: 0.15,
};

// Base profiles per representation strategy, 0..1 in each dimension.
export const STRATEGY_PROFILES = {
  svg_diagram: { clarity: 0.86, technical_fit: 0.72, reusability: 0.86, render_cost: 0.95, production_time: 0.92 },
  anatomy_isometric: { clarity: 0.94, technical_fit: 0.82, reusability: 0.72, render_cost: 0.82, production_time: 0.68 },
  cad_3d: { clarity: 0.88, technical_fit: 0.98, reusability: 0.68, render_cost: 0.48, production_time: 0.42 },
  hybrid_svg_3d: { clarity: 0.91, technical_fit: 0.94, reusability: 0.64, render_cost: 0.40, production_time: 0.35 },
  motion_graphics: { clarity: 0.80, technical_fit: 0.62, reusability: 0.82, render_cost: 0.96, production_time: 0.95 },
  existing_video_or_image: { clarity: 0.74, technical_fit: 0.60, reusability: 0.72, render_cost: 0.98, production_time: 0.97 },
  procedural_webgl: { clarity: 0.82, technical_fit: 0.78, reusability: 0.58, render_cost: 0.44, production_time: 0.36 },
};

const GEOMETRY_CONSTRAINT_KEYS = [
  "requires_dimensional_geometry",
  "requires_precise_cad",
  "requires_assembly_motion",
  "requires_cutaway",
  "requires_dimensional_comparison",
];

const FLOW_KEYS = ["requires_flow", "abstract_process", "requires_sequence"];

export function allowedStrategies(requirements = {}) {
  if (GEOMETRY_CONSTRAINT_KEYS.some((key) => requirements[key] === true)) {
    return { allowed: ["cad_3d", "hybrid_svg_3d"], constraint: "mandatory_geometry" };
  }
  if (FLOW_KEYS.some((key) => requirements[key] === true)) {
    return { allowed: ["svg_diagram", "motion_graphics", "anatomy_isometric"], constraint: "flow_preferred" };
  }
  if (requirements.requires_components === true) {
    return { allowed: ["anatomy_isometric", "svg_diagram", "cad_3d"], constraint: "components_preferred" };
  }
  return { allowed: Object.keys(STRATEGY_PROFILES), constraint: null };
}

function adjust(profile, strategy, requirements) {
  const scores = { ...profile };
  if (requirements.requires_components) {
    if (strategy === "anatomy_isometric") scores.clarity = Math.min(1, scores.clarity + 0.06);
    if (strategy === "svg_diagram") scores.clarity = Math.min(1, scores.clarity - 0.12);
    if (strategy === "cad_3d") scores.clarity = Math.min(1, scores.clarity - 0.04);
  }
  if (requirements.requires_motion) {
    if (strategy === "cad_3d" || strategy === "hybrid_svg_3d") scores.technical_fit = Math.min(1, scores.technical_fit + 0.03);
  }
  if (requirements.requires_licensed_asset && strategy === "existing_video_or_image") {
    scores.clarity = Math.min(1, scores.clarity + 0.08);
  }
  if (requirements.existing_asset_available && strategy === "existing_video_or_image") {
    scores.reusability = Math.min(1, scores.reusability + 0.22);
    scores.production_time = Math.min(1, scores.production_time + 0.05);
  }
  if (requirements.typographic) {
    if (strategy === "motion_graphics") {
      scores.clarity = Math.min(1, scores.clarity + 0.15);
      scores.technical_fit = Math.min(1, scores.technical_fit + 0.10);
      scores.render_cost = Math.min(1, scores.render_cost + 0.03);
    }
    if (strategy === "svg_diagram") {
      scores.technical_fit = Math.max(0, scores.technical_fit - 0.08);
    }
  }
  if (requirements.budget_limited) {
    if (strategy === "cad_3d" || strategy === "hybrid_svg_3d") scores.production_time = Math.max(0, scores.production_time - 0.1);
  }
  if (requirements.license_clear === false && strategy === "existing_video_or_image") {
    scores.technical_fit = Math.max(0, scores.technical_fit - 0.5);
  }
  return scores;
}

export function weightedScore(scores, weights = DEFAULT_WEIGHTS) {
  const total = Object.values(weights).reduce((sum, w) => sum + w, 0) || 1;
  const raw = Object.entries(weights).reduce((sum, [key, w]) => sum + (scores[key] ?? 0) * w, 0);
  return Number((raw / total).toFixed(4));
}

export function routeAsset(sceneSpec = {}, options = {}) {
  const requirements = { ...(sceneSpec.requirements || {}), ...(options.requirements || {}) };
  const weights = { ...DEFAULT_WEIGHTS, ...(options.weights || {}) };
  const { allowed, constraint } = allowedStrategies(requirements);
  const candidates = allowed.map((strategy) => {
    const scores = adjust(STRATEGY_PROFILES[strategy], strategy, requirements);
    return {
      strategy,
      scores,
      score: weightedScore(scores, weights),
    };
  });
  candidates.sort((a, b) => b.score - a.score || a.strategy.localeCompare(b.strategy));
  const best = candidates[0];
  return {
    strategy: best.strategy,
    score: best.score,
    weights,
    constraint,
    requirements,
    candidates,
    reason: constraint
      ? `Restrição obrigatória aplicada (${constraint}); estratégia escolhida por pontuação ponderada entre as permitidas.`
      : "Maior pontuação ponderada entre todas as estratégias.",
  };
}

export function fallbackStrategy(strategy, failedStep = "generation") {
  const fallbacks = {
    anatomy_isometric: "svg_diagram",
    cad_3d: "hybrid_svg_3d",
    hybrid_svg_3d: "svg_diagram",
    procedural_webgl: "motion_graphics",
    existing_video_or_image: "motion_graphics",
    svg_diagram: "motion_graphics",
    motion_graphics: "svg_diagram",
  };
  return {
    original: strategy,
    fallback: fallbacks[strategy] || "motion_graphics",
    failed_step: failedStep,
    requires_approval: strategy === "cad_3d",
  };
}
