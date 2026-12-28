import test from "node:test";
import assert from "node:assert/strict";
import { routeAsset } from "../../orchestrator/lib/asset_router.mjs";
import {
  buildOfflineScript,
  factCheckScript,
  generateScript,
  planStoryboard,
  researchTopic,
} from "../../orchestrator/lib/editorial.mjs";

const project = {
  project_id: "proj_test",
  topic: "Como funciona um motor a combustão",
  language: "pt-BR",
  target_duration_seconds: 30,
  video: { fps: 30, width: 1080, height: 1920 },
  audience: "público geral",
  tone: "educativo",
};

const researchFixture = {
  schema_version: "1.0",
  topic: project.topic,
  language: "pt-BR",
  sources: [
    {
      source_id: "src_001",
      title: "Motor de combustão interna",
      url: "https://pt.wikipedia.org/wiki/Motor_de_combust%C3%A3o_interna",
      author_or_org: "Wikipédia",
      accessed_at: "2026-12-28",
      excerpt:
        "Motor de combustão interna é uma máquina térmica que transforma a energia proveniente de uma reação química em energia mecânica. O processo de conversão dá-se através de ciclos termodinâmicos que envolvem expansão, compressão e mudança de temperatura dos gases.",
      license: { type: "CC BY-SA 4.0", commercial_use_allowed: true, attribution_required: true },
    },
  ],
};

test("researchTopic enforces allowlist and uses configured excerpt without network", async () => {
  const brief = await researchTopic({
    project,
    input: {
      research: {
        sources: [
          { url: "https://pt.wikipedia.org/wiki/Motor", excerpt: "Trecho de teste suficientemente longo para uma fonte válida.", title: "Motor" },
          { url: "https://evil.example/page" },
        ],
      },
    },
    fetchImpl: async () => {
      throw new Error("network should not be called");
    },
  });
  assert.equal(brief.sources.length, 1);
  assert.equal(brief.sources[0].url, "https://pt.wikipedia.org/wiki/Motor");
  assert.ok(brief.notes.warnings.some((w) => w.includes("allowlist")));
});

test("offline script + fact check + storyboard produce routed, supported content", () => {
  const script = buildOfflineScript({ project, research: researchFixture });
  assert.equal(script.sections[0].role, "hook");
  assert.equal(script.sections.at(-1).role, "conclusion");
  assert.ok(script.claims.length >= 1);
  assert.ok(script.sections[0].narration.startsWith("Vamos entender como funciona"));

  const factCheck = factCheckScript({ script, research: researchFixture });
  assert.equal(factCheck.blocked, false);
  assert.ok(factCheck.claims.every((c) => c.status === "supported"));

  const storyboard = planStoryboard({ project, script, research: researchFixture, router: { routeAsset } });
  assert.equal(storyboard.mechanism, true);
  assert.equal(storyboard.scenes.length, script.sections.length);
  const strategies = storyboard.scenes.map((s) => s.visual_strategy);
  assert.equal(strategies[0], "motion_graphics");
  assert.ok(strategies.includes("anatomy_isometric"));
  assert.ok(strategies.includes("cad_3d"));
  assert.equal(storyboard.scenes.at(-1).visual_strategy, "motion_graphics");
  assert.ok(storyboard.scenes.every((s) => s.router_decision?.score > 0));
});

test("generic topic routes explanation scenes to svg_diagram instead of CAD", () => {
  const genericProject = { ...project, topic: "Como funciona a fotossíntese" };
  const genericResearch = {
    ...researchFixture,
    sources: [{ ...researchFixture.sources[0], excerpt: "A fotossíntese é o processo pelo qual plantas convertem luz solar em energia química. Esse processo ocorre nos cloroplastos e libera oxigênio para a atmosfera." }],
  };
  const script = buildOfflineScript({ project: genericProject, research: genericResearch });
  const storyboard = planStoryboard({ project: genericProject, script, research: genericResearch, router: { routeAsset } });
  assert.equal(storyboard.mechanism, false);
  const explanation = storyboard.scenes.find((s) => s.visual_strategy !== "motion_graphics");
  assert.equal(explanation.visual_strategy, "svg_diagram");
  assert.ok(explanation.assets[0].startsWith("asset_scene_"));
});

test("critical unsupported claim blocks fact check", () => {
  const script = buildOfflineScript({ project, research: researchFixture });
  script.claims.push({
    claim_id: "claim_bad",
    text: "Xilofone quântico orbitava Saturno com treze jacarés azuis.",
    critical: true,
    sources: [{ source_id: "src_001", title: "Motor", url: "https://pt.wikipedia.org/wiki/Motor", accessed_at: "2026-12-28" }],
    status: "supported",
    confidence: 0.9,
  });
  script.sections[1].claim_ids.push("claim_bad");
  const factCheck = factCheckScript({ script, research: researchFixture });
  assert.equal(factCheck.blocked, true);
  assert.ok(factCheck.blocking_claim_ids.includes("claim_bad"));
});

test("generateScript falls back offline when LLM fails, and uses LLM when it succeeds", async () => {
  const warnings = [];
  const fallback = await generateScript({
    project,
    research: researchFixture,
    llmConfig: { baseUrl: "https://llm.invalid", apiKey: "test", model: "fake" },
    fetchImpl: async () => ({ ok: false, status: 500, text: async () => "boom" }),
    logger: { warn: (...args) => warnings.push(args) },
  });
  assert.equal(fallback.provider, "offline_template");
  assert.ok(warnings.some(([event]) => event === "llm_script_fallback"));

  const llmJson = {
    sections: [
      { id: "sec_001", role: "hook", title: "Abertura", narration: "Vamos entender o assunto.", on_screen_text: "Abertura", bullets: [], claim_ids: [] },
      { id: "sec_002", role: "explanation", title: "Explicação", narration: "Uma afirmação apoiada pela fonte.", on_screen_text: "Explicação", bullets: ["Fonte"], claim_ids: ["claim_001"] },
      { id: "sec_003", role: "conclusion", title: "Resumo", narration: "Resumo final.", on_screen_text: "Resumo", bullets: [], claim_ids: [] },
    ],
    claims: [{ claim_id: "claim_001", text: "Uma afirmação apoiada pela fonte.", critical: true, sources: [{ source_id: "src_001" }] }],
  };
  const okFetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      model: "fake-model",
      choices: [{ message: { content: JSON.stringify(llmJson) } }],
      usage: { prompt_tokens: 100, completion_tokens: 50, total_tokens: 150 },
    }),
  });
  const res = await generateScript({
    project,
    research: researchFixture,
    llmConfig: { baseUrl: "https://llm.invalid", apiKey: "test", model: "fake", inputCostPer1k: 1, outputCostPer1k: 2 },
    fetchImpl: okFetch,
  });
  assert.equal(res.provider, "llm");
  assert.equal(res.script.sections.length, 3);
  assert.ok(res.cost > 0);
});

test("tema brushless gera diagramas próprios e não reutiliza o rig de pistão", () => {
  const brushProject = { ...project, topic: "Como funciona um motor brushless" };
  const brushResearch = {
    ...researchFixture,
    topic: brushProject.topic,
    sources: [{
      ...researchFixture.sources[0],
      title: "Motor brushless",
      excerpt: "Um motor brushless é um motor elétrico de ímãs permanentes que usa comutação eletrônica para girar o rotor. O estator contém bobinas trifásicas fixas, enquanto o rotor com ímãs permanentes gira sem escovas.",
    }],
  };
  const script = buildOfflineScript({ project: brushProject, research: brushResearch });
  const storyboard = planStoryboard({ project: brushProject, script, research: brushResearch, router: { routeAsset } });
  assert.equal(storyboard.mechanism, false);
  const serialized = JSON.stringify(storyboard.scenes);
  assert.ok(!/piston_rig|piston-cycle|asset_piston/.test(serialized));
  const diagrams = storyboard.scenes.filter((s) => s.asset_plan?.kind === "svg_template");
  assert.ok(diagrams.length >= 1);
  assert.ok(diagrams.every((s) => s.visual_strategy === "svg_diagram"));
});
