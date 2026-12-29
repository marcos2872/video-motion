import test from "node:test";
import assert from "node:assert/strict";
import { routeAsset } from "../../src/domains/assets/asset_router.mjs";
import {
  buildOfflineScript,
  factCheckScript,
  generateScript,
  planStoryboard,
  researchTopic,
} from "../../src/domains/editorial/editorial.mjs";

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
    webSearch: false,
    wikiSearch: false,
    modelSearch: false,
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

test("injection topic routes every scene to topic-specific SVG diagrams", () => {
  const injectionProject = { ...project, topic: "Como funciona a injeção eletrônica" };
  const injectionResearch = {
    ...researchFixture,
    topic: injectionProject.topic,
    sources: [{
      ...researchFixture.sources[0],
      title: "Injeção eletrônica",
      excerpt: "A injeção eletrônica usa sensores e uma ECU para controlar os bicos injetores e adaptar a mistura de ar e combustível no motor a combustão. O tempo de injeção define a quantidade de combustível entregue ao motor.",
    }],
  };
  const script = buildOfflineScript({ project: injectionProject, research: injectionResearch });
  const storyboard = planStoryboard({ project: injectionProject, script, research: injectionResearch, router: { routeAsset } });
  assert.equal(storyboard.visual_kind, "injection");
  assert.equal(storyboard.mechanism, false);
  assert.ok(storyboard.scenes.every((s) => s.visual_strategy === "svg_diagram" && s.asset_plan.kind === "svg_template" && s.asset_plan.generator === "injection_diagram"));
  assert.equal(storyboard.scenes[0].asset_plan.variant, "hook");
  assert.equal(storyboard.scenes.at(-1).asset_plan.variant, "recap");
  assert.ok(!/piston_rig|piston-cycle|asset_piston/.test(JSON.stringify(storyboard.scenes)));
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
  assert.equal(storyboard.visual_kind, "brushless");
  assert.equal(storyboard.mechanism, true);
  const serialized = JSON.stringify(storyboard.scenes);
  assert.ok(!/piston_rig|piston-cycle|asset_piston/.test(serialized));
  const diagrams = storyboard.scenes.filter((s) => s.asset_plan?.kind === "svg_template");
  assert.ok(diagrams.length >= 1);
  assert.ok(diagrams.every((s) => s.visual_strategy === "svg_diagram"));
});

const longResearch = {
  ...researchFixture,
  sources: [{
    ...researchFixture.sources[0],
    title: "Motor brushless",
    excerpt:
      "Um motor brushless é um motor elétrico de ímãs permanentes que usa comutação eletrônica para girar o rotor. O estator contém bobinas trifásicas fixas, enquanto o rotor com ímãs permanentes gira sem escovas. Um driver eletrônico energiza as fases em sequência para manter o campo magnético sincronizado com o rotor. Sensores Hall ou estimativa por corrente informam a posição do rotor ao controlador.",
  }],
};

test("modos visuais 2D, 2D animado, 2D anatomy, 3D e misto mudam o planejamento", () => {
  const brushProject = { ...project, topic: "Como funciona um motor brushless", target_duration_seconds: 60 };
  const script = buildOfflineScript({ project: brushProject, research: longResearch });
  const plan = (mode, p = brushProject, r = longResearch) => planStoryboard({
    project: { ...p, visual_mode: mode },
    script: buildOfflineScript({ project: { ...p, visual_mode: mode }, research: r }),
    research: r,
    router: { routeAsset },
  });
  const exp = (sb) => sb.scenes.slice(1, -1);
  assert.ok(exp(plan("mixed")).length >= 2);

  const twoD = plan("2d");
  assert.ok(exp(twoD).every((s) => s.visual_strategy === "svg_diagram" && s.asset_plan.kind === "svg_template"));
  assert.ok(exp(twoD).every((s) => s.motion_2d === false));

  const animated = plan("2d_animated");
  assert.ok(exp(animated).every((s) => s.visual_strategy === "svg_diagram" && s.motion_2d === true));

  const anatomy = plan("2d_anatomy");
  assert.ok(exp(anatomy).every((s) => s.visual_strategy === "svg_diagram" || s.visual_strategy === "anatomy_isometric"));

  const threeD = plan("3d");
  assert.ok(exp(threeD).every((s) => s.visual_strategy === "cad_3d" && s.asset_plan.generator === "brushless_motor"));
  assert.ok(exp(threeD).every((s) => s.motion?.motion_id === "brushless-rotor-v1"));

  const mixed = plan("mixed");
  assert.equal(exp(mixed)[0].visual_strategy, "svg_diagram");
  assert.equal(exp(mixed)[1].visual_strategy, "cad_3d");
  assert.equal(exp(mixed)[1].asset_plan.generator, "brushless_motor");

  const pistonProject = { ...project, visual_mode: "3d" };
  const pistonSb = planStoryboard({
    project: pistonProject,
    script,
    research: researchFixture,
    router: { routeAsset },
  });
  assert.ok(pistonSb.scenes.slice(1, -1).every((s) => s.visual_strategy === "cad_3d" && s.asset_plan.generator === "piston_rig"));

  const genericProject = { ...project, topic: "Como funciona a fotossíntese", visual_mode: "3d" };
  const genericResearch = {
    ...researchFixture,
    sources: [{ ...researchFixture.sources[0], excerpt: "A fotossíntese é o processo pelo qual plantas convertem luz solar em energia química. Esse processo ocorre nos cloroplastos e libera oxigênio para a atmosfera." }],
  };
  const genericSb = planStoryboard({
    project: genericProject,
    script: buildOfflineScript({ project: genericProject, research: genericResearch }),
    research: genericResearch,
    router: { routeAsset },
  });
  assert.ok(genericSb.scenes.slice(1, -1).every((s) => s.visual_strategy === "procedural_webgl" && s.asset_plan.kind === "procedural_3d"));
});

test("agente de pesquisa coleta múltiplos documentos web, filtra idioma e busca modelos 3D", async () => {
  const calls = [];
  const fakeClient = {
    async callTool(name, args) {
      calls.push([name, args]);
      if (name === "web_search") {
        return { isError: false, text: "**Provider:** exa\nSource: Motor PT (https://example.com/motor-pt)\nSource: Motor ES (https://example.com/motor-es)\n" };
      }
      if (name === "fetch_content") {
        const url = args.urls[0];
        if (url.includes("motor-pt")) {
          return { isError: false, text: "O motor brushless é um motor elétrico que usa ímãs permanentes e comutação eletrônica. Ele não possui escovas e é mais eficiente que motores com escovas. O estator contém bobinas trifásicas e o rotor gira de forma síncrona com o campo magnético gerado pelo driver." };
        }
        return { isError: false, text: "El motor brushless, también conocido como motor sin escobillas o BLDC, se ha convertido en uno de los tipos de motores más utilizados en tecnología moderna. Gracias a su eficiencia es ampliamente usado en drones, ventiladores y herramientas eléctricas." };
      }
      throw new Error("unexpected tool");
    },
  };
  const fakeFetch = async (url) => {
    if (String(url).includes("api.sketchfab.com")) {
      return {
        ok: true,
        json: async () => ({ results: [{ uid: "abc123", name: "Brushless Motor", viewerUrl: "https://sketchfab.com/3d-models/brushless-abc123", isDownloadable: true, faceCount: 1200, license: { label: "CC Attribution" }, user: { displayName: "Autor" } }] }),
      };
    }
    throw new Error("unexpected fetch " + url);
  };
  const brief = await researchTopic({
    project: { project_id: "p", topic: "Como funciona um motor brushless", language: "pt-BR" },
    input: {},
    webClient: fakeClient,
    webSearch: true,
    wikiSearch: false,
    modelSearch: true,
    fetchImpl: fakeFetch,
  });
  assert.equal(brief.sources.length, 1);
  assert.equal(brief.sources[0].url, "https://example.com/motor-pt");
  assert.match(brief.sources[0].retrieved_via, /web-search/);
  assert.equal(brief.model_candidates.length, 1);
  assert.equal(brief.model_candidates[0].license.type, "CC Attribution");
  assert.ok(calls.some(([name]) => name === "web_search"));
});

test("roteiro preenche alvo de 120s com mais fontes/trechos e mais cenas", () => {
  const longProject = { ...project, project_id: "proj_120", target_duration_seconds: 120 };
  const many = Array.from({ length: 6 }, (_, idx) => ({
    text: `O sistema ${idx + 1} converte energia elétrica em movimento através de bobinas e ímãs permanentes, enquanto o controlador eletrônico sincroniza as fases para manter o rotor girando com eficiência.`,
  }));
  const longResearch = {
    ...researchFixture,
    sources: [{
      ...researchFixture.sources[0],
      excerpt: many.map((m) => m.text).join(" "),
    }],
  };
  const script = buildOfflineScript({ project: longProject, research: longResearch });
  const words = script.sections.reduce((sum, sec) => sum + sec.narration.split(/\s+/).length, 0);
  assert.ok(words >= 180, `esperava >=180 palavras, veio ${words}`);
  assert.ok(script.sections.length >= 4, `esperava >=4 seções, veio ${script.sections.length}`);
  assert.ok(script.estimated_duration_seconds >= 80, `estimativa curta: ${script.estimated_duration_seconds}`);
});
