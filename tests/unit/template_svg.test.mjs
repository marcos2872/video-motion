import test from "node:test";
import assert from "node:assert/strict";
import { buildDiagramSvg, isBrushlessTopic } from "../../src/domains/assets/svg/template.mjs";
import { validateSvg } from "../../src/domains/assets/svg/sanitize.mjs";

test("diagrama de motor brushless é específico do tema e SVG válido", () => {
  assert.equal(isBrushlessTopic("Como funciona um motor brushless"), true);
  assert.equal(isBrushlessTopic("Como funciona um motor a combustão"), false);
  for (const variant of ["motor", "drive"]) {
    const svg = buildDiagramSvg({
      topic: "Como funciona um motor brushless",
      title: variant === "motor" ? "Os fundamentos" : "Na prática",
      subtitle: "Como as partes trabalham",
      bullets: ["Estator", "Ímãs Permanentes", "Comutação"],
      sceneNumber: variant === "motor" ? "02" : "03",
      variant,
    });
    assert.match(svg, /MOTOR BRUSHLESS/);
    assert.match(svg, /ESTATOR/);
    assert.match(svg, /ÍMÃS N\/S/);
    assert.ok(!/pist[aã]o|virabrequim/i.test(svg));
    assert.match(svg, /data-anim="spin"/);
    assert.match(svg, /data-anim="pulse"/);
    assert.match(svg, /data-anim="flow"/);
    const validation = validateSvg(svg);
    assert.equal(validation.valid, true, validation.errors.join("; "));
  }
});

test("diagrama genérico mantém template técnico sem arte de motor", () => {
  const svg = buildDiagramSvg({
    topic: "Como funciona a fotossíntese",
    title: "O processo",
    subtitle: "O princípio",
    bullets: ["Luz", "Clorofila", "Glicose"],
    sceneNumber: "02",
  });
  assert.match(svg, /DIAGRAMA TÉCNICO/);
  assert.doesNotMatch(svg, /MOTOR BRUSHLESS/);
  assert.match(svg, /data-anim="pulse"/);
  assert.match(svg, /data-anim="flow"/);
  assert.equal(validateSvg(svg).valid, true);
});
