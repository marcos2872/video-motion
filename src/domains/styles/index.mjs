import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

export const STYLE_NAMES = ["tech_dark", "warm_editorial", "neon_grid", "flat_editorial", "mechanical_cutaway"];
export const STYLE_ALIASES = {
  technical_educational: "tech_dark",
  technical: "tech_dark",
  dark: "tech_dark",
  tech: "tech_dark",
  editorial: "warm_editorial",
  warm: "warm_editorial",
  neon: "neon_grid",
  simulation: "neon_grid",
  flat: "flat_editorial",
  illustrated: "flat_editorial",
  mechanical: "mechanical_cutaway",
  cutaway: "mechanical_cutaway",
};

const cache = new Map();

export function normalizeVisualStyle(raw) {
  const key = String(raw ?? "").trim().toLowerCase();
  if (!key || key === "auto") return "auto";
  const resolved = STYLE_ALIASES[key] || key;
  return STYLE_NAMES.includes(resolved) ? resolved : null;
}

export function resolveVisualStyle({ requested = null, topic = "", visualMode = "mixed" } = {}) {
  const explicit = normalizeVisualStyle(requested);
  if (explicit && explicit !== "auto") return explicit;
  const text = String(topic || "");
  if (/motor|combust|pist[aã]o|virabrequim|vtec|engrenagem|turbina|compressor|mec[aâ]nic|inje[cç][aã]o|c[aâ]mbio|eixo/i.test(text)) return "mechanical_cutaway";
  if (/formiga|langton|aut[oô]mato|algoritmo|matem[aá]tica|simula[cç][aã]o|gr[aá]fico|caos|computa[cç]/i.test(text)) return "neon_grid";
  if (visualMode === "2d_animated") return "warm_editorial";
  if (visualMode === "2d" || visualMode === "2d_anatomy") return "flat_editorial";
  return "tech_dark";
}

export function loadStyleTokens(name) {
  const resolved = normalizeVisualStyle(name);
  if (!resolved || resolved === "auto") throw new Error(`Estilo visual inválido: ${name}`);
  if (cache.has(resolved)) return cache.get(resolved);
  const file = join(ROOT, "templates/styles", `${resolved}.json`);
  if (!existsSync(file)) throw new Error(`Preset de estilo ausente: ${file}`);
  const data = JSON.parse(readFileSync(file, "utf8"));
  const tokens = { ...data, name: resolved };
  cache.set(resolved, tokens);
  return tokens;
}

export function listStyles() {
  return STYLE_NAMES.map((name) => {
    const style = loadStyleTokens(name);
    return { name, label: style.label || name, description: style.description || "" };
  });
}
