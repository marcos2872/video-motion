import { chatJson } from "./llm.mjs";

export const DEFAULT_ALLOWED_DOMAINS = [
  "wikipedia.org", "*.wikipedia.org", "nasa.gov", "*.nasa.gov",
  "build123d.readthedocs.io", "docs.python.org", "remotion.dev", "ffmpeg.org",
];

const PT_STOPWORDS = new Set([
  "a", "o", "as", "os", "um", "uma", "uns", "umas", "de", "da", "do", "das", "dos",
  "em", "no", "na", "nos", "nas", "por", "pelo", "pela", "para", "com", "sem", "que",
  "e", "ou", "como", "mais", "menos", "muito", "sua", "seu", "suas", "seus", "são",
  "ser", "está", "estão", "sendo", "este", "esta", "esse", "essa", "isso", "isto",
  "também", "entre", "sobre", "após", "antes", "quando", "onde", "porque", "não",
  "já", "cada", "todo", "toda", "todos", "todas", "pode", "podem", "faz", "fazer",
]);

export function normalizeText(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(text) {
  return normalizeText(text).split(" ").filter(Boolean);
}

export function splitSentences(text) {
  return String(text || "")
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 1);
}

export function isAllowedUrl(url, extraDomains = []) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (!["https:", "http:"].includes(parsed.protocol)) return false;
  const host = parsed.hostname.toLowerCase();
  const domains = [...DEFAULT_ALLOWED_DOMAINS, ...extraDomains];
  return domains.some((domain) => {
    const d = domain.toLowerCase();
    if (d.startsWith("*.")) {
      const suffix = d.slice(1);
      return host.endsWith(suffix) && host !== d.slice(2);
    }
    return host === d || host.endsWith(`.${d}`);
  });
}

async function httpText(url, { fetchImpl = globalThis.fetch, timeoutMs = 15000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      headers: { "user-agent": "video-motion-factory/0.1 (educational video fixture)" },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function wikiExtract(host, title, fetchImpl) {
  const params = new URLSearchParams({
    action: "query",
    prop: "extracts",
    explaintext: "1",
    exintro: "1",
    redirects: "1",
    titles: title,
    format: "json",
  });
  const raw = await httpText(`https://${host}/w/api.php?${params.toString()}`, { fetchImpl });
  const json = JSON.parse(raw);
  const pages = Object.values(json?.query?.pages || {});
  const page = pages.find((p) => !p.missing && p.extract);
  if (!page) throw new Error(`Wikipedia page not found: ${title}`);
  return { title: page.title, extract: page.extract };
}

async function wikiSearch(host, query, fetchImpl) {
  const params = new URLSearchParams({
    action: "query",
    list: "search",
    srsearch: query,
    srlimit: "1",
    format: "json",
  });
  const raw = await httpText(`https://${host}/w/api.php?${params.toString()}`, { fetchImpl });
  const json = JSON.parse(raw);
  return json?.query?.search?.[0]?.title || null;
}

function stripHtml(html) {
  return String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function wikipediaHostFor(language) {
  const code = String(language || "pt-BR").split("-")[0].toLowerCase();
  return `${/^[a-z]{2,3}$/.test(code) ? code : "pt"}.wikipedia.org`;
}

export async function researchTopic({ project, input = {}, fetchImpl = globalThis.fetch, allowedDomains = [], snapshotDir = null }) {
  const sources = [];
  const warnings = [];
  const host = wikipediaHostFor(project.language || input.language);
  const configured = Array.isArray(input.research?.sources) ? input.research.sources : [];
  const accessed_at = new Date().toISOString().slice(0, 10);

  const addSource = (source) => {
    const source_id = `src_${String(sources.length + 1).padStart(3, "0")}`;
    sources.push({ source_id, accessed_at, ...source });
  };

  if (configured.length) {
    for (const cfg of configured.slice(0, 4)) {
      const url = cfg.url;
      if (!isAllowedUrl(url, allowedDomains)) {
        warnings.push(`Fonte fora da allowlist ignorada: ${url}`);
        continue;
      }
      if (cfg.excerpt) {
        addSource({
          title: cfg.title || url,
          url,
          author_or_org: cfg.author_or_org || new URL(url).hostname,
          excerpt: String(cfg.excerpt).slice(0, 1800),
          license: cfg.license || { type: "reference", source_url: url, commercial_use_allowed: false, attribution_required: true },
          retrieved_via: "provided_fixture",
        });
        continue;
      }
      try {
        const parsed = new URL(url);
        const wikiTitle = /wikipedia\.org$/.test(parsed.hostname) && parsed.pathname.startsWith("/wiki/")
          ? decodeURIComponent(parsed.pathname.slice("/wiki/".length)).replace(/_/g, " ")
          : null;
        if (wikiTitle) {
          const page = await wikiExtract(parsed.hostname, wikiTitle, fetchImpl);
          addSource({
            title: page.title,
            url,
            author_or_org: "Wikipédia",
            excerpt: page.extract.slice(0, 1800),
            license: { type: "CC BY-SA 4.0", source_url: url, commercial_use_allowed: true, attribution_required: true },
            retrieved_via: "wikipedia-api-extract",
          });
        } else {
          const text = stripHtml(await httpText(url, { fetchImpl }));
          addSource({
            title: cfg.title || url,
            url,
            author_or_org: parsed.hostname,
            excerpt: text.slice(0, 1800),
            license: cfg.license || { type: "reference", source_url: url, commercial_use_allowed: false, attribution_required: true },
            retrieved_via: "http-html-text",
          });
        }
      } catch (error) {
        warnings.push(`Falha ao obter fonte ${url}: ${error.message}`);
      }
    }
  }

  if (!sources.length) {
    try {
      const title = await wikiSearch(host, project.topic, fetchImpl);
      if (title) {
        const page = await wikiExtract(host, title, fetchImpl);
        const q = encodeURIComponent(page.title.replace(/ /g, "_"));
        addSource({
          title: page.title,
          url: `https://${host}/wiki/${q}`,
          author_or_org: "Wikipédia",
          excerpt: page.extract.slice(0, 1800),
          license: { type: "CC BY-SA 4.0", source_url: `https://${host}/wiki/${q}`, commercial_use_allowed: true, attribution_required: true },
          retrieved_via: "wikipedia-api-search",
        });
      }
    } catch (error) {
      warnings.push(`Pesquisa Wikipedia falhou: ${error.message}`);
    }
  }

  if (!sources.length) {
    throw new Error(`Nenhuma fonte obtida para o tema "${project.topic}". ${warnings.join(" | ")}`);
  }

  const brief = {
    schema_version: "1.0",
    topic: project.topic,
    language: project.language,
    fetched_at: new Date().toISOString(),
    sources,
    notes: {
      warnings,
      divergences: [],
      allowed_domains: [...DEFAULT_ALLOWED_DOMAINS, ...allowedDomains],
    },
  };
  if (snapshotDir) {
    const { mkdirSync, writeFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    mkdirSync(snapshotDir, { recursive: true });
    for (const source of sources) {
      writeFileSync(join(snapshotDir, `${source.source_id}.txt`), `${source.title}\n${source.url}\n\n${source.excerpt}\n`);
    }
  }
  return brief;
}

function sourceCitation(source) {
  return {
    source_id: source.source_id,
    title: source.title,
    url: source.url,
    author_or_org: source.author_or_org,
    accessed_at: source.accessed_at,
    license: source.license,
  };
}

export function keywordsOf(text, limit = 3) {
  const counts = new Map();
  for (const word of String(text || "").replace(/[^A-Za-zÀ-ÿ0-9\s-]/g, " ").split(/\s+/)) {
    const key = word.toLowerCase();
    if (key.length < 5 || PT_STOPWORDS.has(key)) continue;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, limit)
    .map(([word]) => word.charAt(0).toUpperCase() + word.slice(1));
}

function collectFactSentences(research) {
  const seen = new Set();
  const out = [];
  for (const source of research.sources) {
    for (const raw of splitSentences(source.excerpt)) {
      const sentence = raw.replace(/ː/g, ":").replace(/\s+/g, " ").trim();
      if (sentence.length < 45 || sentence.length > 230) continue;
      if (/^==|https?:\/\//.test(sentence)) continue;
      const key = normalizeText(sentence);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ text: sentence, source });
    }
  }
  return out;
}

function splitIntoBalanced(items, count, keyFn) {
  const groups = Array.from({ length: count }, () => []);
  const totals = Array.from({ length: count }, () => 0);
  for (const item of items) {
    let idx = totals.indexOf(Math.min(...totals));
    groups[idx].push(item);
    totals[idx] += keyFn(item);
  }
  return groups.filter((g) => g.length > 0);
}

function pronunciationsFor(text) {
  const map = { mm: "milímetros", rpm: "erre pê eme", "3D": "três dê", CAD: "cá a dê", GLB: "gê ele bê" };
  const found = [];
  for (const [term, pronunciation] of Object.entries(map)) {
    const re = new RegExp(`(^|[^A-Za-z0-9])${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^A-Za-z0-9]|$)`, /^[A-Z]/.test(term) ? "" : "i");
    if (re.test(text)) found.push({ term, pronunciation });
  }
  return found;
}

function estimateDuration(text) {
  const words = String(text).trim().split(/\s+/).filter(Boolean).length;
  return Number(Math.max(1.5, words / 2.35 + 0.4).toFixed(2));
}

export function buildOfflineScript({ project, research }) {
  const fps = project.video?.fps || 30;
  const targetWords = Math.max(45, Math.round((project.target_duration_seconds || 50) * 2.2));
  const sentences = collectFactSentences(research);
  if (!sentences.length) throw new Error("Fontes não contêm frases utilizáveis para o roteiro");

  const cleanedTopic = project.topic.replace(/[.?]+$/, "");
  const hookTopic = /^[A-ZÀ-Ý][a-zà-ÿ]/.test(cleanedTopic) ? cleanedTopic[0].toLowerCase() + cleanedTopic.slice(1) : cleanedTopic;
  const hookText = `Vamos entender ${hookTopic} em etapas simples.`;
  const outroText = "Agora você já pode explicar o princípio por trás do tema. Revise os pontos principais e note como cada etapa se conecta.";
  const hookWords = hookText.split(/\s+/).length;
  const outroWords = outroText.split(/\s+/).length;
  const factBudget = Math.max(25, targetWords - hookWords - outroWords);

  const chosen = [];
  let words = 0;
  for (const sentence of sentences) {
    const w = sentence.text.split(/\s+/).length;
    if (chosen.length >= 2 && words + w > factBudget * 1.12) break;
    chosen.push(sentence);
    words += w;
    if (words >= factBudget * 0.85) break;
  }
  if (chosen.length < 2 && sentences.length >= 2) {
    for (const sentence of sentences) {
      if (chosen.length >= 2) break;
      if (!chosen.includes(sentence)) chosen.push(sentence);
    }
  }

  const groups = splitIntoBalanced(chosen, Math.min(2, chosen.length), (item) => item.text.split(/\s+/).length);
  const claims = [];
  const sections = [];

  const makeClaim = (sentence, source) => {
    const claim_id = `claim_${String(claims.length + 1).padStart(3, "0")}`;
    claims.push({
      claim_id,
      text: sentence.text,
      status: "supported",
      confidence: 0.9,
      critical: true,
      sources: [sourceCitation(source)],
      notes: "",
    });
    return claim_id;
  };

  sections.push({
    id: "sec_001",
    role: "hook",
    title: "Abertura",
    narration: hookText,
    on_screen_text: project.topic,
    bullets: [],
    pronunciations: [],
    claim_ids: [],
    estimated_duration_seconds: estimateDuration(hookText),
  });

  groups.forEach((group, index) => {
    const narration = group.map((g) => g.text).join(" ");
    const claimIds = group.map((g) => makeClaim(g, g.source));
    const titles = ["O princípio", "Como as partes trabalham"];
    sections.push({
      id: `sec_${String(sections.length + 1).padStart(3, "0")}`,
      role: "explanation",
      title: titles[index] || `Detalhe ${index + 1}`,
      narration,
      on_screen_text: index === 0 ? "Os fundamentos" : "Na prática",
      bullets: keywordsOf(narration, 3),
      pronunciations: pronunciationsFor(narration),
      claim_ids: claimIds,
      estimated_duration_seconds: estimateDuration(narration),
    });
  });

  sections.push({
    id: `sec_${String(sections.length + 1).padStart(3, "0")}`,
    role: "conclusion",
    title: "Resumo",
    narration: outroText,
    on_screen_text: "Pontos principais",
    bullets: keywordsOf(chosen.map((c) => c.text).join(" "), 3),
    pronunciations: [],
    claim_ids: [],
    estimated_duration_seconds: estimateDuration(outroText),
  });

  const totalEstimated = Number(sections.reduce((sum, s) => sum + s.estimated_duration_seconds, 0).toFixed(2));
  return {
    schema_version: "1.0",
    script_id: `${project.project_id}_script_v1`,
    project_id: project.project_id,
    language: project.language || "pt-BR",
    fps,
    target_duration_seconds: project.target_duration_seconds,
    estimated_duration_seconds: totalEstimated,
    generated_by: { provider: "offline_template", model: null },
    sections,
    claims,
  };
}

function validateLlmScript(data, project, research) {
  if (!data || !Array.isArray(data.sections) || data.sections.length < 2) throw new Error("LLM script missing sections");
  const sourceIds = new Set(research.sources.map((s) => s.source_id));
  const claims = Array.isArray(data.claims) ? data.claims : [];
  for (const claim of claims) {
    if (!claim.claim_id || !claim.text) throw new Error("LLM claim missing fields");
    if (!Array.isArray(claim.sources) || claim.sources.length === 0) throw new Error(`LLM claim ${claim.claim_id} has no source`);
    for (const s of claim.sources) {
      const sid = s.source_id || s.id;
      if (sid && !sourceIds.has(sid)) throw new Error(`LLM claim cites unknown source ${sid}`);
    }
  }
  const sections = data.sections.map((s, i) => {
    const narration = String(s.narration || "").trim();
    if (!narration) throw new Error("LLM section missing narration");
    return {
      id: s.id || `sec_${String(i + 1).padStart(3, "0")}`,
      role: s.role || (i === 0 ? "hook" : i === data.sections.length - 1 ? "conclusion" : "explanation"),
      title: s.title || `Cena ${i + 1}`,
      narration,
      on_screen_text: s.on_screen_text || project.topic,
      bullets: Array.isArray(s.bullets) ? s.bullets.slice(0, 4) : keywordsOf(narration, 3),
      pronunciations: Array.isArray(s.pronunciations) ? s.pronunciations : pronunciationsFor(narration),
      claim_ids: Array.isArray(s.claim_ids) ? s.claim_ids : [],
      estimated_duration_seconds: estimateDuration(narration),
    };
  });
  return {
    schema_version: "1.0",
    script_id: `${project.project_id}_script_v1`,
    project_id: project.project_id,
    language: project.language || "pt-BR",
    fps: project.video?.fps || 30,
    target_duration_seconds: project.target_duration_seconds,
    estimated_duration_seconds: Number(sections.reduce((sum, s) => sum + s.estimated_duration_seconds, 0).toFixed(2)),
    generated_by: { provider: "llm", model: null },
    sections,
    claims,
  };
}

export async function generateScript({ project, research, llmConfig = null, fetchImpl = globalThis.fetch, logger = null }) {
  if (llmConfig) {
    try {
      const prompt = {
        topic: project.topic,
        language: project.language,
        audience: project.audience,
        tone: project.tone,
        target_duration_seconds: project.target_duration_seconds,
        sources: research.sources.map((s) => ({ source_id: s.source_id, title: s.title, url: s.url, excerpt: s.excerpt })),
        output_schema: {
          sections: [{ id: "sec_001", role: "hook|explanation|conclusion", title: "string", narration: "string", on_screen_text: "string", bullets: ["string"], claim_ids: ["claim_001"] }],
          claims: [{ claim_id: "claim_001", text: "string", critical: true, sources: [{ source_id: "src_001" }] }],
        },
      };
      const res = await chatJson({
        config: llmConfig,
        system: "Você planeja roteiros de vídeos educativos técnicos em pt-BR. Use apenas fatos presentes nas fontes fornecidas, cite source_id em cada claim e responda somente JSON válido.",
        user: JSON.stringify(prompt),
        fetchImpl,
      });
      const script = validateLlmScript(res.data, project, research);
      script.generated_by = { provider: "llm", model: res.provider };
      return { script, provider: "llm", usage: res.usage, cost: res.cost };
    } catch (error) {
      if (logger) logger.warn("llm_script_fallback", `LLM falhou, usando roteiro offline: ${error.message}`);
    }
  }
  const script = buildOfflineScript({ project, research });
  return { script, provider: "offline_template", usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 }, cost: 0 };
}

export function factCheckScript({ script, research }) {
  const sourceById = new Map(research.sources.map((s) => [s.source_id, s]));
  const claims = [];
  for (const claim of script.claims) {
    const sourceIds = new Set();
    for (const s of claim.sources || []) {
      if (s.source_id) sourceIds.add(s.source_id);
      else {
        const match = research.sources.find((src) => src.url === s.url || src.title === s.title);
        if (match) sourceIds.add(match.source_id);
      }
    }
    let bestScore = 0;
    const cited = [];
    const claimTokens = tokenize(claim.text);
    for (const sid of sourceIds) {
      const source = sourceById.get(sid);
      if (!source) continue;
      cited.push(sourceCitation(source));
      const normalizedSource = normalizeText(source.excerpt);
      const normalizedClaim = normalizeText(claim.text);
      let score;
      if (normalizedSource.includes(normalizedClaim)) {
        score = 1;
      } else if (claimTokens.length === 0) {
        score = 0;
      } else {
        const sourceTokens = new Set(tokenize(source.excerpt));
        const overlap = claimTokens.filter((t) => sourceTokens.has(t)).length;
        score = overlap / claimTokens.length;
      }
      bestScore = Math.max(bestScore, score);
    }
    let status;
    if (bestScore >= 0.85) status = "supported";
    else if (bestScore >= 0.5) status = "partially_supported";
    else status = "unsupported";
    if (!cited.length) status = "unsupported";
    const critical = claim.critical !== false;
    claims.push({
      claim_id: claim.claim_id,
      text: claim.text,
      status,
      confidence: Number(Math.min(0.99, 0.45 + 0.54 * bestScore).toFixed(2)),
      critical,
      sources: cited,
      notes: status === "supported" ? "" : `Sobreposição com fontes: ${(bestScore * 100).toFixed(0)}%`,
    });
  }
  const blocking = claims.filter((c) => c.critical && ["unsupported", "disputed"].includes(c.status));
  const summary = {
    total: claims.length,
    supported: claims.filter((c) => c.status === "supported").length,
    partially_supported: claims.filter((c) => c.status === "partially_supported").length,
    disputed: claims.filter((c) => c.status === "disputed").length,
    unsupported: claims.filter((c) => c.status === "unsupported").length,
    critical_unsupported: blocking.length,
  };
  return {
    schema_version: "1.0",
    script_id: script.script_id,
    verified_by: "deterministic-source-overlap-v1",
    blocked: blocking.length > 0,
    blocking_claim_ids: blocking.map((c) => c.claim_id),
    summary,
    claims,
  };
}

const MECHANISM_RE = /pist[aã]o|virabrequim|biela|combust[aã]o|motor a combust|motor de combust|cilindro|v[aá]lvula/i;

export function isMechanismTopic(project, research) {
  const text = `${project.topic} ${(research?.sources || []).map((s) => s.excerpt).join(" ")}`;
  return MECHANISM_RE.test(text);
}

export function planStoryboard({ project, script, research, router, mechanism = null }) {
  const fps = project.video?.fps || 30;
  const topicIsMechanism = mechanism === null ? isMechanismTopic(project, research) : mechanism;
  let explanationIndex = 0;
  const scenes = [];
  const decisions = [];

  script.sections.forEach((section, index) => {
    const scene_id = `scene_${String(index + 1).padStart(3, "0")}`;
    let requirements;
    let plannedAssets = [];
    let assetPlan = {};
    if (section.role === "hook") {
      requirements = { typographic: true, requires_motion: true, abstract_process: true };
      assetPlan = { kind: "motion_graphics", design: "hook" };
    } else if (section.role === "conclusion") {
      requirements = { typographic: true, requires_motion: true, abstract_process: true };
      assetPlan = { kind: "motion_graphics", design: "outro" };
    } else if (topicIsMechanism) {
      if (explanationIndex === 0) {
        requirements = { requires_components: true, requires_motion: true };
        plannedAssets = ["asset_piston_svg"];
        assetPlan = { kind: "anatomy", generator: "piston_rig", asset_id: "asset_piston_svg" };
      } else {
        requirements = { requires_dimensional_geometry: true, requires_motion: true };
        plannedAssets = ["asset_piston_rig"];
        assetPlan = { kind: "cad", generator: "piston_rig", asset_id: "asset_piston_rig" };
      }
      explanationIndex += 1;
    } else {
      requirements = { requires_flow: true, requires_sequence: true };
      const assetId = `asset_${scene_id}_svg`;
      plannedAssets = [assetId];
      assetPlan = { kind: "svg_template", generator: "diagram_template", asset_id: assetId };
    }

    const route = router.routeAsset({ requirements });
    decisions.push({
      scene_id,
      strategy: route.strategy,
      score: route.score,
      constraint: route.constraint,
      candidates: route.candidates.slice(0, 3).map((c) => ({ strategy: c.strategy, score: c.score })),
      reason: route.reason,
    });

    const estimatedFrames = Math.max(60, Math.round(section.estimated_duration_seconds * fps));
    const sentences = splitSentences(section.narration);
    const sourceTitles = [...new Set((research.sources || []).map((s) => s.title))].slice(0, 2);
    const scene = {
      schema_version: "1.0",
      scene_id,
      title: section.title,
      narration_segment_id: `voice_${String(index + 1).padStart(3, "0")}`,
      narration_text: section.narration,
      narration_sentences: sentences,
      duration_frames: estimatedFrames,
      learning_objective: section.role === "hook"
        ? `Apresentar o tema: ${project.topic}`
        : section.role === "conclusion"
          ? "Consolidar os pontos principais"
          : `Explicar: ${section.on_screen_text}`,
      visual_strategy: route.strategy,
      assets: plannedAssets,
      asset_plan: assetPlan,
      camera: route.strategy === "cad_3d" ? { type: "orbit", start: [0.6, 0.4, 0.55], end: [0.5, 0.38, 0.65] } : {},
      motion: route.strategy === "cad_3d"
        ? {
            schema_version: "1.0",
            motion_id: "piston-cycle-v1",
            duration_frames: estimatedFrames,
            fps,
            components: {
              crankshaft: { type: "rotation", axis: "z", start_degrees: 0, end_degrees: 720 },
              piston: { type: "parametric_translation", axis: "y", driver: "crankshaft_angle", formula: "slider_crank", parameters: { crank_radius_mm: 40, rod_length_mm: 140 } },
              connecting_rod: { type: "parametric_translation", axis: "y", driver: "crankshaft_angle", formula: "slider_crank", parameters: { crank_radius_mm: 40, rod_length_mm: 140 } },
            },
            camera: { type: "orbit", start: [0.6, 0.4, 0.55], end: [0.5, 0.38, 0.65] },
          }
        : {},
      overlays: [
        { type: "title", text: section.on_screen_text },
        ...(section.bullets?.length ? [{ type: "bullets", items: section.bullets }] : []),
        ...(section.role === "explanation" && sourceTitles.length ? [{ type: "source", text: sourceTitles.join(" · ") }] : []),
      ],
      transition_in: index === 0 ? "cut" : "dissolve",
      transition_out: section.role === "conclusion" ? "cut" : "dissolve",
      fact_claim_ids: section.claim_ids || [],
      section_id: section.id,
      router_decision: { strategy: route.strategy, score: route.score, constraint: route.constraint },
    };
    scenes.push(scene);
  });

  return { scenes, decisions, mechanism: topicIsMechanism };
}
