import { chatJson } from "../../core/llm.mjs";
import { isBrushlessTopic, normalizeVisualMode } from "../../core/contracts.mjs";
import { WebAccessMcp, searchModelCandidates, searchWebDocuments } from "./web_research.mjs";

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

async function wikiExtract(host, title, fetchImpl, { intro = true } = {}) {
  const params = new URLSearchParams({
    action: "query",
    prop: "extracts",
    explaintext: "1",
    exintro: intro ? "1" : "0",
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

async function wikiSearchTitles(host, query, fetchImpl, limit = 5) {
  const params = new URLSearchParams({
    action: "query",
    list: "search",
    srsearch: query,
    srlimit: String(limit),
    format: "json",
  });
  const raw = await httpText(`https://${host}/w/api.php?${params.toString()}`, { fetchImpl });
  const json = JSON.parse(raw);
  return (json?.query?.search || []).map((item) => item.title).filter(Boolean);
}

async function wikiSearch(host, query, fetchImpl) {
  return (await wikiSearchTitles(host, query, fetchImpl, 1))[0] || null;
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

export async function researchTopic({
  project,
  input = {},
  fetchImpl = globalThis.fetch,
  allowedDomains = [],
  snapshotDir = null,
  webClient = undefined,
  webSearch = undefined,
  wikiSearch = true,
  modelSearch = true,
  searchProvider = null,
  logger = null,
}) {
  const sources = [];
  const warnings = [];
  const host = wikipediaHostFor(project.language || input.language);
  const configured = Array.isArray(input.research?.sources) ? input.research.sources : [];
  const accessed_at = new Date().toISOString().slice(0, 10);
  const targetSeconds = Number(project.target_duration_seconds || input.target_duration_seconds || 48);
  const maxSources = Math.max(2, Number(input.research?.max_sources || Math.min(14, Math.max(6, Math.ceil(targetSeconds / 15) + 2))));
  const excerptLimit = Math.min(6000, Math.max(2000, Number(input.research?.excerpt_chars || targetSeconds * 40)));
  const webDocsTarget = Math.min(8, Math.max(3, Number(input.research?.web_docs || Math.ceil(targetSeconds / 20))));
  const seenUrls = new Set();
  const addSource = (source) => {
    if (!source?.url || seenUrls.has(source.url) || sources.length >= maxSources) return null;
    seenUrls.add(source.url);
    const source_id = `src_${String(sources.length + 1).padStart(3, "0")}`;
    const entry = { source_id, accessed_at, ...source };
    sources.push(entry);
    return entry;
  };

  const webEnabled = webSearch ?? (input.research?.web_search !== false && process.env.RESEARCH_WEB_SEARCH !== "false");
  let client = webClient;
  let ownClient = false;
  if (webEnabled && client === undefined) {
    try {
      client = await WebAccessMcp.open();
      ownClient = Boolean(client);
      if (!client) warnings.push("Busca web: binário pi-web-access-mcp não encontrado; usando apenas Wikipédia.");
    } catch (error) {
      warnings.push(`Agente web indisponível: ${error.message}`);
      client = null;
    }
  }

  try {
    if (configured.length) {
      for (const cfg of configured.slice(0, 6)) {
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
            excerpt: String(cfg.excerpt).slice(0, excerptLimit),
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
            const page = await wikiExtract(parsed.hostname, wikiTitle, fetchImpl, { intro: false });
            addSource({
              title: page.title,
              url,
              author_or_org: "Wikipédia",
              excerpt: page.extract.slice(0, excerptLimit),
              license: { type: "CC BY-SA 4.0", source_url: url, commercial_use_allowed: true, attribution_required: true },
              retrieved_via: "wikipedia-api-extract",
            });
          } else {
            const text = stripHtml(await httpText(url, { fetchImpl }));
            addSource({
              title: cfg.title || url,
              url,
              author_or_org: parsed.hostname,
              excerpt: text.slice(0, excerptLimit),
              license: cfg.license || { type: "reference", source_url: url, commercial_use_allowed: false, attribution_required: true },
              retrieved_via: "http-html-text",
            });
          }
        } catch (error) {
          warnings.push(`Falha ao obter fonte ${url}: ${error.message}`);
        }
      }
    }

    const webInfo = { provider: null, queries: [], errors: [], documents: 0 };
    const terms = searchTerms(project.topic);
    const coreQuery = terms.length ? terms.join(" ") : project.topic;
    if (webEnabled && client) {
      const web = await searchWebDocuments({
        topic: coreQuery,
        language: project.language,
        client,
        provider: searchProvider || input.research?.search_provider || null,
        maxDocs: webDocsTarget,
        excerptChars: excerptLimit,
        queries: [
          `${coreQuery} como funciona`,
          `${coreQuery} componentes princípio funcionamento`,
          `${coreQuery} documentação técnica`,
        ],
        logger,
      });
      webInfo.provider = web.provider;
      webInfo.queries = web.queries;
      webInfo.errors = web.errors;
      for (const source of web.sources) {
        if (addSource({ ...source, excerpt: source.excerpt.slice(0, excerptLimit) })) webInfo.documents += 1;
      }
      for (const error of web.errors) warnings.push(`Busca web: ${error}`);
    }

    if (wikiSearch && sources.length < maxSources) {
      try {
        const wikiQueries = targetSeconds >= 60 && coreQuery
          ? [...new Set([coreQuery, `${coreQuery} componentes`, `${coreQuery} funcionamento`])]
          : [coreQuery];
        const titleSet = new Set();
        for (const wikiQuery of wikiQueries) {
          const found = await wikiSearchTitles(host, wikiQuery, fetchImpl, 8);
          for (const title of found) titleSet.add(title);
        }
        const titles = [...titleSet];
        if (!titles.length) warnings.push(`Wikipedia sem resultados para "${coreQuery}"`);
        let addedWiki = 0;
        const wikiLimit = Math.min(8, Math.max(3, Math.ceil(targetSeconds / 25)));
        for (const title of titles) {
          if (sources.length >= maxSources || addedWiki >= wikiLimit) break;
          const page = await wikiExtract(host, title, fetchImpl, { intro: false });
          const pageText = normalizeText(`${page.title} ${page.extract.slice(0, 400)}`);
          if (terms.length && !terms.some((term) => pageText.includes(term))) continue;
          const url = `https://${host}/wiki/${encodeURIComponent(page.title.replace(/ /g, "_"))}`;
          if (addSource({
            title: page.title,
            url,
            author_or_org: "Wikipédia",
            excerpt: page.extract.slice(0, excerptLimit),
            license: { type: "CC BY-SA 4.0", source_url: url, commercial_use_allowed: true, attribution_required: true },
            retrieved_via: "wikipedia-api-search",
          })) addedWiki += 1;
        }
      } catch (error) {
        warnings.push(`Pesquisa Wikipedia falhou: ${error.message}`);
      }
    }
  } finally {
    if (ownClient && client) client.close();
  }

  if (!sources.length) throw new Error(`Nenhuma fonte obtida para o tema "${project.topic}". ${warnings.join(" | ")}`);

  let modelCandidates = [];
  if (modelSearch && input.research?.model_search !== false) {
    modelCandidates = await searchModelCandidates({ topic: searchTerms(project.topic).join(" ") || project.topic, fetchImpl });
  }
  const brief = {
    schema_version: "1.0",
    topic: project.topic,
    language: project.language,
    fetched_at: new Date().toISOString(),
    sources,
    model_candidates: modelCandidates,
    notes: {
      warnings,
      divergences: [],
      allowed_domains: [...DEFAULT_ALLOWED_DOMAINS, ...allowedDomains],
      web_search: { enabled: webEnabled, documents: sources.filter((s) => String(s.retrieved_via || "").startsWith("web-search")).length },
      model_candidates_found: modelCandidates.length,
    },
  };
  if (snapshotDir) {
    const { mkdirSync, writeFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    mkdirSync(snapshotDir, { recursive: true });
    for (const source of sources) {
      writeFileSync(join(snapshotDir, `${source.source_id}.txt`), `${source.title}\n${source.url}\n\n${source.excerpt}\n`);
    }
    if (modelCandidates.length) {
      writeFileSync(join(snapshotDir, "model_candidates.json"), JSON.stringify(modelCandidates, null, 2) + "\n");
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

const QUESTION_STOPWORDS = new Set([
  "como", "funciona", "funcionam", "funcionamento", "que", "qual", "quais", "porque", "explica", "explicacao",
  "explique", "entenda", "entender", "passo", "passos", "simples", "etapas", "tema", "assunto", "sobre",
  "tudo", "voce", "pode", "podem", "faz", "fazer", "sao", "um", "uma", "uns", "umas", "dos", "das", "nos", "nas",
]);

export function searchTerms(text, limit = 4) {
  const words = normalizeText(text).split(" ").filter((w) => w.length >= 3 && !PT_STOPWORDS.has(w) && !QUESTION_STOPWORDS.has(w));
  const unique = [];
  for (const word of words) {
    if (!unique.includes(word)) unique.push(word);
    if (unique.length >= limit) break;
  }
  return unique;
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

function collectFactSentences(research, terms = []) {
  const seen = new Set();
  const out = [];
  const boilerplate = /(leia tambem|leia mais|saiba mais|clique aqui|neste artigo|nesse artigo|este artigo|esse artigo|mundo da eletrica|pensando nessas duvidas|vamos la|voce vai|confira|assine|newsletter|cookies|politica de privacidade|todos os direitos|publicidade|anuncio|whatsapp|compartilhe|siga a|instagram|facebook|youtube|ver mais|continuar lendo|fonte:|créditos|creditos)/;
  let order = 0;
  for (const source of research.sources) {
    const sourceTerms = searchTerms(source.title || "", 3);
    for (const raw of splitSentences(source.excerpt)) {
      const sentence = raw
        .replace(/ː/g, ":")
        .replace(/\[\d+\]\s*:?/g, "")
        .replace(/\*\*?|__?|`/g, "")
        .replace(/^\s*[-*+]\s+/, "")
        .replace(/\s+/g, " ")
        .trim();
      if (sentence.length < 45 || sentence.length > 240) continue;
      if (/^==|https?:\/\//.test(sentence) || sentence.includes(" | ")) continue;
      const key = normalizeText(sentence);
      if (seen.has(key)) continue;
      seen.add(key);
      const norm = normalizeText(sentence);
      if (boilerplate.test(norm)) continue;
      let score = 0;
      for (const term of terms) if (term && norm.includes(normalizeText(term))) score += 4;
      for (const term of sourceTerms) if (term.length >= 4 && norm.includes(term)) score += 1;
      const definitionHits = (norm.match(/\b(e|sao|consiste|funciona|funcionam|usa|usam|possui|contem|gira|converte|transforma|produz|gera|transmite|atraves|formado|composto|enquanto|quando|permite|ocorre|chamado|referencia|principio|energia|campo|objeto|processo)\b/g) || []).length;
      score += Math.min(4, definitionHits);
      const wordCount = sentence.split(/\s+/).filter(Boolean).length;
      if (wordCount < 10) score -= 3;
      if (wordCount > 42) score -= 2;
      out.push({ text: sentence, source, score, order: order++, wordCount });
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
  return Number(Math.max(1.5, words / 2.1 + 0.4).toFixed(2));
}

export function buildOfflineScript({ project, research }) {
  const fps = project.video?.fps || 30;
  const targetSeconds = Number(project.target_duration_seconds || 50);
  const targetWords = Math.max(45, Math.round(targetSeconds * 1.95));
  const terms = searchTerms(project.topic, 5);
  const sentences = collectFactSentences(research, terms);
  if (!sentences.length) throw new Error("Fontes não contêm frases utilizáveis para o roteiro");

  const cleanedTopic = project.topic.replace(/[.?]+$/, "");
  const hookTopic = /^[A-ZÀ-Ý][a-zà-ÿ]/.test(cleanedTopic) ? cleanedTopic[0].toLowerCase() + cleanedTopic.slice(1) : cleanedTopic;
  const hookText = `Vamos entender ${hookTopic} em etapas simples.`;
  const outroText = "Agora você já pode explicar o princípio por trás do tema. Revise os pontos principais e note como cada etapa se conecta.";
  const hookWords = hookText.split(/\s+/).length;
  const outroWords = outroText.split(/\s+/).length;
  const factBudget = Math.max(25, targetWords - hookWords - outroWords);

  const ranked = [...sentences].sort((a, b) => b.score - a.score || a.order - b.order);
  const chosen = [];
  const perSource = new Map();
  let words = 0;
  for (const limit of [2, 4, 99]) {
    for (const candidate of ranked) {
      if (chosen.includes(candidate)) continue;
      if ((perSource.get(candidate.source.source_id) || 0) >= limit) continue;
      if (words >= factBudget * 1.02) break;
      if (chosen.length >= 1 && words + candidate.wordCount > factBudget * 1.18) continue;
      chosen.push(candidate);
      perSource.set(candidate.source.source_id, (perSource.get(candidate.source.source_id) || 0) + 1);
      words += candidate.wordCount;
    }
    if (words >= factBudget * 0.92) break;
  }
  if (chosen.length < 2) {
    for (const candidate of ranked) {
      if (chosen.length >= 2) break;
      if (!chosen.includes(candidate)) chosen.push(candidate);
    }
  }
  chosen.sort((a, b) => a.order - b.order);
  const desiredGroups = Math.max(1, Math.min(chosen.length, Math.max(2, Math.ceil(targetSeconds / 30))));
  const groups = splitIntoBalanced(chosen, desiredGroups, (item) => item.text.split(/\s+/).length);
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
    const titles = ["O princípio", "Como as partes trabalham", "Componentes e controle", "Aplicações e detalhes", "Detalhes adicionais"];
    const screens = ["Os fundamentos", "Na prática", "Anatomia do sistema", "Aplicações", "Outros detalhes"];
    sections.push({
      id: `sec_${String(sections.length + 1).padStart(3, "0")}`,
      role: "explanation",
      title: titles[index] || `Detalhe ${index + 1}`,
      narration,
      on_screen_text: screens[index] || `Detalhe ${index + 1}`,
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
const INJECTION_RE = /inje[cç][aã]o\s+eletr[oô]nica/i;
export const INJECTION_SCENE_VARIANTS = ["hook", "sensors_ecu", "injector_pulse", "stoich_mix", "closed_loop", "port_vs_direct", "recap"];

export function isInjectionTopic(project) {
  return INJECTION_RE.test(String(project?.topic || ""));
}

export function isMechanismTopic(project, research) {
  const text = `${project.topic} ${(research?.sources || []).map((s) => s.excerpt).join(" ")}`;
  return MECHANISM_RE.test(text);
}

export function detectVisualKind(project, research) {
  if (isInjectionTopic(project)) return "injection";
  // Tema brushless explícito no tópico tem prioridade: fontes de pesquisa podem
  // citar "motor a combustão" apenas como comparação e não devem desviar o kind.
  if (isBrushlessTopic(project.topic)) return "brushless";
  if (isMechanismTopic(project, research)) return "piston";
  const researchText = `${project.topic} ${(research?.sources || []).map((s) => s.excerpt).join(" ")}`;
  if (/brushless|sem escovas/i.test(researchText)) return "brushless";
  return "generic";
}

export function planStoryboard({ project, script, research, router, mechanism = null, visualMode = null }) {
  const fps = project.video?.fps || 30;
  const visualKind = mechanism === false ? "generic" : detectVisualKind(project, research);
  const mode = normalizeVisualMode(visualMode || project.visual_mode) || "mixed";
  const topicIsMechanism = visualKind === "piston" || visualKind === "brushless";
  let explanationIndex = 0;
  const scenes = [];
  const decisions = [];

  script.sections.forEach((section, index) => {
    const scene_id = `scene_${String(index + 1).padStart(3, "0")}`;
    let requirements;
    let plannedAssets = [];
    let assetPlan = {};
    let forcedStrategy = null;
    let motion2d = false;

    const svgPlan = () => {
      const assetId = `asset_${scene_id}_svg`;
      plannedAssets = [assetId];
      const generator = visualKind === "brushless" ? "brushless_diagram" : visualKind === "injection" ? "injection_diagram" : "diagram_template";
      assetPlan = { kind: "svg_template", generator, asset_id: assetId };
      if (visualKind === "brushless") assetPlan.variant = explanationIndex === 0 ? "motor" : "drive";
      if (visualKind === "injection") {
        const explanationVariants = INJECTION_SCENE_VARIANTS.slice(1, -1);
        assetPlan.variant = section.role === "hook"
          ? "hook"
          : section.role === "conclusion"
            ? "recap"
            : explanationVariants[Math.min(explanationIndex, explanationVariants.length - 1)];
      }
      requirements = { requires_flow: true, requires_sequence: true };
      forcedStrategy = "svg_diagram";
    };
    const pistonAnatomyPlan = () => {
      plannedAssets = ["asset_piston_svg"];
      assetPlan = { kind: "anatomy", generator: "piston_rig", asset_id: "asset_piston_svg" };
      requirements = { requires_components: true, requires_motion: true };
      forcedStrategy = "anatomy_isometric";
    };
    const cadPlan = () => {
      if (visualKind === "piston") {
        plannedAssets = ["asset_piston_rig"];
        assetPlan = { kind: "cad", generator: "piston_rig", asset_id: "asset_piston_rig" };
      } else {
        plannedAssets = ["asset_brushless_rig"];
        assetPlan = { kind: "cad", generator: "brushless_motor", asset_id: "asset_brushless_rig" };
      }
      requirements = { requires_dimensional_geometry: true, requires_motion: true };
      forcedStrategy = "cad_3d";
    };
    const proceduralPlan = () => {
      const assetId = `asset_${scene_id}_3d`;
      plannedAssets = [assetId];
      assetPlan = { kind: "procedural_3d", generator: "procedural_threejs", asset_id: assetId };
      requirements = { requires_components: true, requires_motion: true };
      forcedStrategy = "procedural_webgl";
    };

    if (visualKind === "injection") {
      svgPlan();
      if (section.role !== "hook" && section.role !== "conclusion") explanationIndex += 1;
    } else if (section.role === "hook") {
      requirements = { typographic: true, requires_motion: true, abstract_process: true };
      assetPlan = { kind: "motion_graphics", design: "hook" };
      forcedStrategy = "motion_graphics";
    } else if (section.role === "conclusion") {
      requirements = { typographic: true, requires_motion: true, abstract_process: true };
      assetPlan = { kind: "motion_graphics", design: "outro" };
      forcedStrategy = "motion_graphics";
    } else {
      if (mode === "2d") {
        svgPlan();
      } else if (mode === "2d_animated") {
        svgPlan();
        motion2d = true;
      } else if (mode === "2d_anatomy") {
        if (visualKind === "piston" && explanationIndex === 0) pistonAnatomyPlan();
        else svgPlan();
      } else if (mode === "3d") {
        if (visualKind === "piston" || visualKind === "brushless") cadPlan();
        else proceduralPlan();
      } else if (visualKind === "piston") {
        if (explanationIndex === 0) pistonAnatomyPlan();
        else cadPlan();
      } else if (visualKind === "brushless") {
        if (explanationIndex === 0) svgPlan();
        else cadPlan();
      } else if (explanationIndex === 0) {
        svgPlan();
      } else {
        proceduralPlan();
      }
      explanationIndex += 1;
    }

    const route = router.routeAsset({ requirements });
    const chosenStrategy = forcedStrategy || route.strategy;
    const decision = {
      scene_id,
      strategy: chosenStrategy,
      score: route.score,
      constraint: route.constraint,
      candidates: route.candidates.slice(0, 3).map((c) => ({ strategy: c.strategy, score: c.score })),
      reason: forcedStrategy && forcedStrategy !== route.strategy
        ? `${route.reason} Modo visual "${mode}" fixou ${forcedStrategy}.`
        : route.reason,
    };
    decisions.push(decision);

    const estimatedFrames = Math.max(60, Math.round(section.estimated_duration_seconds * fps));
    const sentences = splitSentences(section.narration);
    const sourceTitles = [...new Set((research.sources || []).map((s) => s.title))].slice(0, 2);
    let motion = {};
    if (chosenStrategy === "cad_3d") {
      const startDeg = visualKind === "brushless" ? explanationIndex * 180 : 0;
      if (visualKind === "brushless") {
        motion = {
          schema_version: "1.0",
          motion_id: "brushless-rotor-v1",
          duration_frames: estimatedFrames,
          fps,
          components: {
            rotor: { type: "rotation", axis: "z", start_degrees: startDeg, end_degrees: startDeg + 720 },
            magnets: { type: "rotation", axis: "z", start_degrees: startDeg, end_degrees: startDeg + 720 },
            shaft: { type: "rotation", axis: "z", start_degrees: startDeg, end_degrees: startDeg + 720 },
            stator_core: { type: "static" },
          },
          camera: { type: "orbit", start: [0.6, 0.35, 0.65], end: [0.5, 0.42, 0.55] },
        };
      } else {
        motion = {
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
        };
      }
    } else if (chosenStrategy === "procedural_webgl") {
      motion = {
        schema_version: "1.0",
        motion_id: "procedural-orbit-v1",
        duration_frames: estimatedFrames,
        fps,
        components: {
          core: { type: "rotation", axis: "y", start_degrees: 0, end_degrees: 360 },
          ring: { type: "rotation", axis: "z", start_degrees: 0, end_degrees: 240 },
          satellite: { type: "rotation", axis: "x", start_degrees: 0, end_degrees: 180 },
        },
        camera: { type: "orbit", start: [0.6, 0.35, 0.65], end: [0.5, 0.42, 0.55] },
      };
    }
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
      visual_strategy: chosenStrategy,
      assets: plannedAssets,
      asset_plan: assetPlan,
      motion_2d: motion2d,
      camera: chosenStrategy === "cad_3d" ? { type: "orbit", start: [0.6, 0.4, 0.55], end: [0.5, 0.38, 0.65] } : {},
      motion,
      overlays: [
        { type: "title", text: section.on_screen_text },
        ...(section.bullets?.length ? [{ type: "bullets", items: section.bullets }] : []),
        ...(section.role === "explanation" && sourceTitles.length ? [{ type: "source", text: sourceTitles.join(" · ") }] : []),
      ],
      transition_in: index === 0 ? "cut" : "dissolve",
      transition_out: section.role === "conclusion" ? "cut" : "dissolve",
      fact_claim_ids: section.claim_ids || [],
      section_id: section.id,
      router_decision: { strategy: chosenStrategy, score: route.score, constraint: route.constraint },
    };
    scenes.push(scene);
  });

  return { scenes, decisions, mechanism: topicIsMechanism, visual_kind: visualKind, visual_mode: mode };
}
