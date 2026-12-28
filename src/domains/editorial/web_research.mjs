import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

export function findWebAccessBinary(env = process.env) {
  const agentDir = env.PI_CODING_AGENT_DIR || env.PI_GLOBAL_AGENT_DIR || join(homedir(), ".pi/agent");
  const candidates = [
    env.PI_WEB_ACCESS_MCP,
    join(agentDir, "npm/node_modules/.bin/pi-web-access-mcp"),
    join(homedir(), ".pi/agent/npm/node_modules/.bin/pi-web-access-mcp"),
  ].filter(Boolean);
  return candidates.find((candidate) => existsSync(candidate)) || null;
}

// Minimal JSON-RPC client for the local pi-web-access MCP server (stdlib + SSE-free stdio).
export class WebAccessMcp {
  constructor({ binary = findWebAccessBinary(), timeoutMs = 25000 } = {}) {
    this.binary = binary;
    this.timeoutMs = timeoutMs;
    this.nextId = 1;
    this.pending = new Map();
    this.buffer = "";
    this.child = null;
  }

  static async open(options = {}) {
    const client = new WebAccessMcp(options);
    if (!client.binary) return null;
    await client.start();
    return client;
  }

  async start() {
    this.child = spawn(this.binary, [], { stdio: ["pipe", "pipe", "pipe"] });
    this.child.stderr.on("data", () => {});
    this.child.on("error", (error) => {
      for (const { reject, timer } of this.pending.values()) {
        clearTimeout(timer);
        reject(error);
      }
      this.pending.clear();
    });
    this.child.stdout.on("data", (chunk) => {
      this.buffer += chunk.toString("utf8");
      let index;
      while ((index = this.buffer.indexOf("\n")) >= 0) {
        const line = this.buffer.slice(0, index).trim();
        this.buffer = this.buffer.slice(index + 1);
        if (!line) continue;
        let msg;
        try { msg = JSON.parse(line); } catch { continue; }
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve, reject, timer } = this.pending.get(msg.id);
          clearTimeout(timer);
          this.pending.delete(msg.id);
          if (msg.error) reject(new Error(msg.error.message || "MCP error"));
          else resolve(msg.result);
        }
      }
    });
    this.child.on("exit", (code) => {
      for (const { reject, timer } of this.pending.values()) {
        clearTimeout(timer);
        reject(new Error(`MCP server exited (${code})`));
      }
      this.pending.clear();
    });
    await this.request("initialize", {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "video-motion-research", version: "1.0" },
    });
    this.child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
  }

  request(method, params) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`MCP ${method} timeout`));
      }, this.timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      this.child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
    });
  }

  async callTool(name, args = {}) {
    const result = await this.request("tools/call", { name, arguments: args });
    const text = (result?.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n");
    return { text, isError: Boolean(result?.isError) };
  }

  close() {
    if (!this.child) return;
    try { this.child.kill("SIGTERM"); } catch { /* ignore */ }
    this.child = null;
  }
}

const SKIP_URL_RE = /\.(png|jpe?g|gif|svg|webp|ico|css|js|mp4|webm|mp3|wav|zip)(\?|#|$)/i;

export function extractUrlsFromSearchText(text) {
  const urls = [];
  const seen = new Set();
  const re = /https?:\/\/[^\s)\]>"']+/g;
  let match;
  while ((match = re.exec(String(text || "")))) {
    const url = match[0].replace(/[.,;:]+$/, "");
    if (SKIP_URL_RE.test(url) || seen.has(url)) continue;
    seen.add(url);
    urls.push(url);
  }
  return urls;
}

export function cleanExtractedText(text, maxChars = 2200) {
  const cleaned = String(text || "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/[*_`]{1,3}([^*_`]+)[*_`]{1,3}/g, "$1")
    .replace(/[*_`]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.slice(0, maxChars);
}

export function titleFromUrl(url, fallback = "") {
  try {
    const parsed = new URL(url);
    const last = decodeURIComponent(parsed.pathname.split("/").filter(Boolean).pop() || "");
    const label = last.replace(/[-_]+/g, " ").replace(/\.(html?|php|pdf)$/i, "").trim();
    return label || fallback || parsed.hostname;
  } catch {
    return fallback || url;
  }
}

const PT_HIGH = ["nao", "sao", "dos", "das", "com", "pelo", "pela", "voce", "tambem", "entao", "muito", "seu", "sua", "isso", "isto", "da", "do", "na", "nas", "aos", "uma", "um", "os", "as", "e", "ou", "em", "de", "mais", "ja", "é", "não", "são", "também", "então", "pode", "ser", "foi"];
const ES_HIGH = ["los", "las", "del", "con", "una", "unos", "unas", "son", "sus", "muy", "pero", "el", "es", "y", "en", "su", "más", "también", "tecnologia", "tecnología", "utilizados", "convertido", "gracias", "eficiencia", "usado", "ampliamente", "herramientas", "vehículos", "vehiculos", "sin", "escobillas", "conocido", "tipos", "moderna", "al", "lo", "mantenimiento", "precisión", "precisao", "electricos", "eléctricos"];
const EN_HIGH = ["the", "and", "of", "to", "with", "is", "are", "for", "this", "that", "from", "by", "as", "be", "can", "it", "how", "what", "which", "was", "were", "will", "has", "have"];

function normalizeForLang(text) {
  return String(text || "").toLowerCase();
}

export function languageMatches(text, language = "pt-BR") {
  const lang = String(language || "pt-BR").split("-")[0].toLowerCase();
  if (lang !== "pt") return true;
  const value = normalizeForLang(text);
  const tokens = value.match(/[\p{L}]+/gu) || [];
  const count = (set) => tokens.filter((t) => set.includes(t)).length;
  const pt = count(PT_HIGH);
  const es = count(ES_HIGH);
  const en = count(EN_HIGH);
  if (es >= 3 && es > pt) return false;
  if (en >= 3 && en > pt) return false;
  return pt >= 1 || (es === 0 && en === 0);
}

function searchSucceeded(text, isError) {
  if (isError) return false;
  return !/\bError?:/i.test(String(text || "").slice(0, 800));
}

export async function searchWebDocuments({
  topic,
  language = "pt-BR",
  client = null,
  provider = null,
  maxDocs = 4,
  logger = null,
  queries = null,
  excerptChars = 2200,
}) {
  const out = { sources: [], queries: [], provider: null, errors: [] };
  if (!client) return out;
  const searchQueries = queries || [
    `${topic} como funciona`,
    `${topic} componentes princípio de funcionamento`,
    `${topic} documentação técnica caracteristicas`,
  ];
  out.queries = searchQueries;
  const providerCandidates = provider
    ? [provider]
    : [process.env.RESEARCH_SEARCH_PROVIDER, "auto", "degoog", "duckduckgo"].filter(Boolean);
  let searchText = null;
  let usedProvider = null;
  for (const candidateProvider of [...new Set(providerCandidates)]) {
    try {
      const res = await client.callTool("web_search", {
        queries: searchQueries,
        numResults: 5,
        ...(candidateProvider && candidateProvider !== "default" ? { provider: candidateProvider } : {}),
      });
      if (searchSucceeded(res.text, res.isError)) {
        const urls = extractUrlsFromSearchText(res.text);
        if (urls.length > 0) {
          searchText = res.text;
          usedProvider = candidateProvider;
          break;
        }
        out.errors.push(`${candidateProvider}: sem resultados`);
      } else {
        const firstError = (res.text || "").split("\n").find((line) => /error/i.test(line)) || "erro desconhecido";
        out.errors.push(`${candidateProvider}: ${firstError.slice(0, 180)}`);
      }
    } catch (error) {
      out.errors.push(`${candidateProvider}: ${error.message}`);
    }
  }
  if (!searchText) return out;
  out.provider = usedProvider;
  const candidateUrls = extractUrlsFromSearchText(searchText);
  const urlsToFetch = [];
  for (const url of candidateUrls) {
    if (urlsToFetch.length >= maxDocs) break;
    if (out.sources.some((s) => s.url === url)) continue;
    urlsToFetch.push(url);
  }
  for (const url of urlsToFetch) {
    try {
      const fetched = await client.callTool("fetch_content", { urls: [url], mode: "readable" });
      if (fetched.isError || !fetched.text || fetched.text.length < 120) {
        out.errors.push(`fetch ${url}: conteúdo insuficiente`);
        continue;
      }
      const excerpt = cleanExtractedText(fetched.text, excerptChars);
      if (excerpt.length < 120) continue;
      if (!languageMatches(excerpt, language)) {
        out.errors.push(`fetch ${url}: idioma incompatível com ${language}`);
        continue;
      }
      let host = url;
      try { host = new URL(url).hostname; } catch { /* keep */ }
      out.sources.push({
        title: titleFromUrl(url, host),
        url,
        author_or_org: host,
        excerpt,
        license: { type: "reference", source_url: url, commercial_use_allowed: false, attribution_required: true },
        retrieved_via: `web-search:${usedProvider}+fetch`,
      });
    } catch (error) {
      out.errors.push(`fetch ${url}: ${error.message}`);
    }
  }
  if (logger) logger.info("web_research_sources", `${out.sources.length} documentos web (${out.provider || "n/d"})`);
  return out;
}

function sketchfabLicense(license = {}) {
  const label = String(license.label || license.name || "unknown");
  const commercial = /cc0|public domain|cc attribution(?!.*non)|cc by(?!.*nc|.*nd)/i.test(label) && !/non.?commercial|no.?deriv/i.test(label);
  return {
    type: label,
    source_url: license.url || null,
    commercial_use_allowed: commercial,
    attribution_required: !/cc0|public domain/i.test(label),
  };
}

export async function searchModelCandidates({ topic, fetchImpl = globalThis.fetch, env = process.env, max = 6, timeoutMs = 12000 }) {
  const candidates = [];
  const seen = new Set();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = `https://api.sketchfab.com/v3/search?${new URLSearchParams({
      type: "models",
      q: topic,
      downloadable: "true",
      count: String(max),
    })}`;
    const res = await fetchImpl(url, { signal: controller.signal, headers: { "user-agent": "video-motion-factory/0.1" } });
    if (res.ok) {
      const data = await res.json();
      for (const model of data.results || []) {
        if (!model?.uid || seen.has(model.uid)) continue;
        seen.add(model.uid);
        candidates.push({
          source: "sketchfab",
          uid: model.uid,
          title: model.name || model.uid,
          url: model.viewerUrl || `https://sketchfab.com/3d-models/${model.uid}`,
          author_or_org: model.user?.displayName || model.user?.username || "",
          license: sketchfabLicense(model.license),
          format: "glb",
          face_count: model.faceCount ?? null,
          downloadable: Boolean(model.isDownloadable),
          download_requires_auth: true,
          has_api_token: Boolean(env.SKETCHFAB_API_TOKEN),
        });
      }
    }
  } catch {
    // Model search is best-effort; research still returns text sources.
  } finally {
    clearTimeout(timer);
  }
  return candidates.slice(0, max);
}
