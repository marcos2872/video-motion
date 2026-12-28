import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defaultCadSpec, normalizeVisualMode, validateProjectSpec } from "../../core/contracts.mjs";
import { loadDotEnv } from "../../core/env.mjs";
import { normalizeVisualStyle, resolveVisualStyle } from "../styles/index.mjs";
import { exportVideoMarkdown } from "./markdown.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

function slugify(text) {
  return String(text)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 42) || "projeto";
}

export function newProjectId(topic) {
  const stamp = new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
  return `${slugify(topic)}-${stamp}`;
}

export function normalizeProjectInput(raw = {}, projectId = null) {
  const topic = String(raw.topic || "").trim();
  if (!topic) throw new Error("topic é obrigatório");
  const resolution = raw.resolution || "1080x1920";
  const match = String(resolution).match(/^(\d{2,5})x(\d{2,5})$/);
  if (!match) throw new Error("resolution deve estar no formato LARGURAxALTURA (ex.: 1080x1920)");
  const width = Number(match[1]);
  const height = Number(match[2]);
  const fps = Number(raw.fps || 30);
  const targetDuration = Number(raw.target_duration_seconds || 48);
  const autonomy = raw.autonomy === "approval_gated" ? "approval_gated" : "automatic";
  const budgetLimit = raw.budget_limit ?? raw.budget?.max_total ?? null;
  const language = raw.language || "pt-BR";
  const visualMode = normalizeVisualMode(raw.visual_mode ?? raw.visualMode);
  if (!visualMode) throw new Error("visual_mode inválido (use mixed, 2d, 2d_animated, 2d_anatomy ou 3d)");
  const requestedStyle = raw.visual_style ?? raw.style ?? "auto";
  if (!normalizeVisualStyle(requestedStyle)) throw new Error("visual_style inválido (use auto, tech_dark, warm_editorial, neon_grid, flat_editorial ou mechanical_cutaway)");
  const visualStyle = resolveVisualStyle({ requested: requestedStyle, topic, visualMode });
  const id = projectId || raw.project_id || newProjectId(topic);
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{1,63}$/.test(id)) throw new Error("project_id inválido");
  const video = {
    width,
    height,
    fps,
    codec: raw.video?.codec || "h264",
    container: raw.video?.container || "mp4",
  };
  const project = {
    schema_version: "1.0",
    project_id: id,
    topic,
    language,
    audience: raw.audience || "público geral",
    tone: raw.tone || "educativo e direto",
    visual_style: visualStyle,
    visual_mode: visualMode,
    target_duration_seconds: targetDuration,
    video,
    aspect_ratio: raw.aspect_ratio || (width > height ? "16:9" : "9:16"),
    autonomy,
    budget: {
      currency: raw.budget?.currency || "BRL",
      max_total: budgetLimit === null || budgetLimit === "" ? null : Number(budgetLimit),
    },
    quality_profile: raw.quality_profile || "standard",
    scenes: [],
  };
  const input = {
    ...raw,
    topic,
    language,
    visual_mode: visualMode,
    visual_style: visualStyle,
    fps,
    resolution,
    target_duration_seconds: targetDuration,
    autonomy,
    project_id: id,
    research: raw.research || {},
    budget: project.budget,
  };
  return { project, input };
}

export function createProject({ rootDir = ROOT, projectId = null, input = {}, env = process.env, overwrite = false } = {}) {
  loadDotEnv(rootDir);
  const { project, input: normalizedInput } = normalizeProjectInput(input, projectId);
  const projectDir = join(rootDir, "videos", project.project_id);
  if (existsSync(join(projectDir, "project.json")) && !overwrite) {
    throw new Error(`Vídeo já existe: ${project.project_id}`);
  }
  const errors = validateProjectSpec(project);
  if (errors.length) throw new Error(`ProjectSpec inválido: ${errors.join("; ")}`);
  mkdirSync(projectDir, { recursive: true });
  writeFileSync(join(projectDir, "project.json"), JSON.stringify(project, null, 2) + "\n");
  writeFileSync(join(projectDir, "input.json"), JSON.stringify(normalizedInput, null, 2) + "\n");
  const cadSpecPath = join(projectDir, "cad-spec.json");
  if (!existsSync(cadSpecPath) || overwrite) {
    writeFileSync(cadSpecPath, JSON.stringify(defaultCadSpec(project.project_id, project.topic), null, 2) + "\n");
  }
  exportVideoMarkdown(projectDir);
  return { project, input: normalizedInput, projectDir };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const get = (name) => {
    const i = args.indexOf(`--${name}`);
    return i >= 0 ? args[i + 1] : null;
  };
  try {
    const topic = get("topic") || args.find((a) => !a.startsWith("--")) || "";
    const result = createProject({
      projectId: get("project-id"),
      input: {
        topic,
        language: get("language") || "pt-BR",
        target_duration_seconds: get("duration") ? Number(get("duration")) : undefined,
        audience: get("audience") || undefined,
        tone: get("tone") || undefined,
        autonomy: get("autonomy") || undefined,
        resolution: get("resolution") || undefined,
        fps: get("fps") ? Number(get("fps")) : undefined,
        visual_mode: get("visual-mode") || get("mode") || undefined,
        visual_style: get("style") || get("visual-style") || undefined,
        budget_limit: get("budget") ? Number(get("budget")) : undefined,
      },
    });
    console.log(JSON.stringify({ project_id: result.project.project_id, project_dir: result.projectDir }, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
