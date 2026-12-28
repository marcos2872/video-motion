import test from "node:test";
import assert from "node:assert/strict";
import { fallbackStrategy, routeAsset, weightedScore } from "../../src/domains/assets/asset_router.mjs";

test("hard geometry constraint forces CAD/hybrid and cannot be overridden by weights", () => {
  const res = routeAsset({ requirements: { requires_dimensional_geometry: true, requires_motion: true } });
  assert.equal(res.constraint, "mandatory_geometry");
  assert.ok(["cad_3d", "hybrid_svg_3d"].includes(res.strategy));
  const weirdWeights = { clarity: 1, technical_fit: 0, reusability: 1, render_cost: 1, production_time: 1 };
  const res2 = routeAsset({ requirements: { requires_dimensional_geometry: true } }, { weights: weirdWeights });
  assert.ok(["cad_3d", "hybrid_svg_3d"].includes(res2.strategy));
});

test("flow routes to 2D strategies; components route to anatomy; typographic routes to motion graphics", () => {
  assert.equal(routeAsset({ requirements: { requires_flow: true } }).strategy, "svg_diagram");
  assert.equal(routeAsset({ requirements: { requires_components: true } }).strategy, "anatomy_isometric");
  assert.equal(routeAsset({ requirements: { typographic: true, requires_motion: true } }).strategy, "motion_graphics");
});

test("weighted score follows the SPEC formula and custom weights", () => {
  const scores = { clarity: 1, technical_fit: 0.8, reusability: 0.6, render_cost: 0.4, production_time: 0.2 };
  const expected = 0.30 * 1 + 0.25 * 0.8 + 0.15 * 0.6 + 0.15 * 0.4 + 0.15 * 0.2;
  assert.ok(Math.abs(weightedScore(scores) - expected) < 1e-9);
  const res = routeAsset({ requirements: {} }, { weights: { technical_fit: 1, clarity: 0, reusability: 0, render_cost: 0, production_time: 0 } });
  assert.ok(["cad_3d", "hybrid_svg_3d"].includes(res.strategy));
});

test("fallback chains map failed generators to alternative representations", () => {
  assert.equal(fallbackStrategy("anatomy_isometric").fallback, "svg_diagram");
  assert.equal(fallbackStrategy("cad_3d").fallback, "hybrid_svg_3d");
  assert.equal(fallbackStrategy("hybrid_svg_3d").fallback, "svg_diagram");
  assert.equal(fallbackStrategy("cad_3d").requires_approval, true);
});
