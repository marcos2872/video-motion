import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, existsSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadStyleTokens, normalizeVisualStyle, resolveVisualStyle } from "../../src/domains/styles/index.mjs";
import { buildBeatSheet } from "../../src/domains/editorial/beats.mjs";
import { distributeWords } from "../../src/domains/audio/pipeline.mjs";
import { generateSfxKit, writeSfxTrack, cuesFromTimeline } from "../../src/domains/audio/sfx.mjs";

test("estilos visuais são resolvidos por alias e por tema", () => {
  assert.equal(normalizeVisualStyle("technical_educational"), "tech_dark");
  assert.equal(resolveVisualStyle({ requested: "auto", topic: "Como funciona um motor a combustão", visualMode: "3d" }), "mechanical_cutaway");
  assert.equal(resolveVisualStyle({ requested: "auto", topic: "A formiga de Langton", visualMode: "2d_animated" }), "neon_grid");
  assert.equal(resolveVisualStyle({ requested: "warm_editorial", topic: "Qualquer coisa" }), "warm_editorial");
  assert.equal(loadStyleTokens("warm_editorial").colors.bg, "#FAF7F2");
});

test("beat sheet cobre cada frase do roteiro com direção e movimento", () => {
  const sheet = buildBeatSheet({
    project: { project_id: "p", topic: "Tema", language: "pt-BR", visual_style: "neon_grid", target_duration_seconds: 30 },
    script: { sections: [
      { id: "sec_001", role: "hook", title: "Abertura", narration: "Uma pergunta forte? Sim!", on_screen_text: "Gancho" },
      { id: "sec_002", role: "explanation", title: "Explicação", narration: "Primeira regra explica o fenômeno. Segunda regra fecha a prova.", on_screen_text: "Regras", bullets: ["Regra"] },
      { id: "sec_003", role: "conclusion", title: "Fim", narration: "Resumo final.", on_screen_text: "Resumo" },
    ] },
  });
  assert.equal(sheet.beats.length, 5);
  assert.equal(sheet.beats[0].role, "hook");
  assert.equal(sheet.beats[0].motion_action, "snap_reveal");
  assert.ok(sheet.beats.every((b) => b.sfx && b.camera && b.labels.length >= 1));
  assert.equal(sheet.beats.at(-1).role, "payoff");
});

test("palavras das legendas cobrem o intervalo e sfx são determinísticos", () => {
  const words = distributeWords("Olá mundo técnico", 1, 3);
  assert.equal(words.length, 3);
  assert.equal(words[0].start_seconds, 1);
  assert.equal(words.at(-1).end_seconds, 3);
  assert.ok(words.every((w, i) => i === 0 || w.start_seconds >= words[i - 1].end_seconds - 1e-6));
  const dir = mkdtempSync(join(tmpdir(), "vmf-sfx-"));
  try {
    const kit = generateSfxKit(dir);
    assert.ok(existsSync(kit.files.whoosh));
    assert.ok(readFileSync(kit.files.whoosh).length > 44);
    const cues = cuesFromTimeline([{ start_seconds: 0.45 }, { start_seconds: 12.5 }]);
    const track = writeSfxTrack({ projectDir: dir, cues, totalSeconds: 20 });
    assert.ok(existsSync(track));
    assert.equal(cues.filter((c) => c.name === "whoosh").length, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
