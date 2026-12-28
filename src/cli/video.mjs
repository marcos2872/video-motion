#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createProject } from "../domains/projects/create_project.mjs";
import { exportVideoMarkdown, updateLibraryIndex } from "../domains/projects/markdown.mjs";
import { listVideos, searchVideos, videoDirFor, videoStatus } from "../domains/projects/video_library.mjs";
import { buildCadModel } from "../domains/assets/cad/runner.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

export const STAGES = {
  research: "research_project",
  script: "draft_script",
  "fact-check": "fact_check_script",
  factcheck: "fact_check_script",
  beats: "design_beats",
  storyboard: "plan_scene_assets",
  assets: "produce_scene_assets",
  audio: "assemble_audio",
  previews: "render_scene_previews",
  render: "render_video",
  quality: "run_quality_checks",
  package: "package_delivery",
  all: "package_delivery",
};

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith("--")) {
      const eq = arg.indexOf("=");
      let key;
      let value;
      if (eq >= 0) {
        key = arg.slice(2, eq);
        value = arg.slice(eq + 1);
      } else {
        key = arg.slice(2);
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith("--")) {
          value = next;
          i += 1;
        } else value = true;
      }
      if (key === "source" || key === "sources") {
        flags.sources = flags.sources || [];
        flags.sources.push(...String(value).split(/[\s,]+/).filter(Boolean));
      } else flags[key] = value;
    } else positional.push(arg);
  }
  return { positional, flags };
}

function jsonOut(data) {
  console.log(JSON.stringify(data, null, 2));
}

function inputFromFlags(flags) {
  const input = {};
  if (flags.topic) input.topic = flags.topic;
  if (flags.duration) input.target_duration_seconds = Number(flags.duration);
  if (flags["target-duration"] || flags.target_duration_seconds) input.target_duration_seconds = Number(flags["target-duration"] || flags.target_duration_seconds);
  if (flags.mode || flags["visual-mode"] || flags.visual_mode) input.visual_mode = flags.mode || flags["visual-mode"] || flags.visual_mode;
  if (flags.style || flags["visual-style"] || flags.visual_style) input.visual_style = flags.style || flags["visual-style"] || flags.visual_style;
  if (flags.fps) input.fps = Number(flags.fps);
  if (flags.resolution) input.resolution = flags.resolution;
  if (flags.audience) input.audience = flags.audience;
  if (flags.tone) input.tone = flags.tone;
  if (flags.language) input.language = flags.language;
  if (flags.autonomy) input.autonomy = flags.autonomy;
  if (flags.budget || flags["budget-limit"]) input.budget_limit = Number(flags.budget || flags["budget-limit"]);
  if (flags.sources?.length) input.research = { ...(input.research || {}), sources: flags.sources.map((url) => ({ url })) };
  if (flags["no-web"] || flags.web_search === "false") input.research = { ...(input.research || {}), web_search: false };
  if (flags["no-model-search"] || flags.model_search === "false") input.research = { ...(input.research || {}), model_search: false };
  if (flags["max-sources"]) input.research = { ...(input.research || {}), max_sources: Number(flags["max-sources"]) };
  return input;
}

function cmdCreate(positional, flags) {
  const topic = flags.topic || positional.join(" ").trim();
  if (!topic) throw new Error('uso: scripts/video.mjs create --topic "Tema" [--duration 60] [--mode mixed] [--fps 30] [--resolution 1080x1920]');
  const input = { ...inputFromFlags(flags), topic };
  const result = createProject({ rootDir: ROOT, projectId: flags["project-id"] || flags.projectId || null, input });
  const summary = {
    video_id: result.project.project_id,
    dir: `videos/${result.project.project_id}`,
    topic: result.project.topic,
    target_duration_seconds: result.project.target_duration_seconds,
    visual_mode: result.project.visual_mode,
    visual_style: result.project.visual_style,
    fps: result.project.video.fps,
    resolution: `${result.project.video.width}x${result.project.video.height}`,
    readme: `videos/${result.project.project_id}/README.md`,
  };
  if (flags.json) jsonOut(summary);
  else {
    console.log(`Vídeo criado: ${summary.video_id}`);
    console.log(`Pasta: ${summary.dir}`);
    console.log(`Alvo: ${summary.target_duration_seconds}s · modo ${summary.visual_mode} · estilo ${summary.visual_style} · ${summary.fps}fps ${summary.resolution}`);
  }
  return 0;
}

function cmdStage(positional, flags) {
  const id = positional[0];
  const stage = positional[1] || "all";
  if (!id) throw new Error("uso: scripts/video.mjs stage <video_id> <research|script|fact-check|beats|storyboard|assets|audio|previews|render|quality|package|all>");
  const until = STAGES[stage];
  if (!until) throw new Error(`stage inválido: ${stage}. Use: ${Object.keys(STAGES).join(", ")}`);
  const dir = videoDirFor(ROOT, id);
  const rel = `videos/${id}`;
  const args = [join(ROOT, "src/pipeline/run.mjs"), "--video", rel, "--until", until];
  const res = spawnSync(process.execPath, args, { cwd: ROOT, stdio: "inherit", env: process.env });
  if (res.error) throw res.error;
  return res.status ?? 1;
}

function cmdExport(positional, flags) {
  const id = positional[0];
  if (!id) {
    const index = updateLibraryIndex(join(ROOT, "videos"));
    if (flags.json) jsonOut({ index: `videos/INDEX.md`, path: index });
    else console.log(`Índice atualizado: videos/INDEX.md`);
    return 0;
  }
  const dir = videoDirFor(ROOT, id);
  const written = exportVideoMarkdown(dir);
  if (flags.json) jsonOut({ video_id: id, written: written.map((p) => p.slice(ROOT.length + 1)) });
  else console.log(`Markdowns exportados: ${written.map((p) => p.slice(ROOT.length + 1)).join(", ")}`);
  return 0;
}

function cmdList(flags) {
  const videos = listVideos(ROOT);
  if (flags.json) jsonOut({ videos });
  else {
    if (!videos.length) console.log("Nenhum vídeo em videos/.");
    for (const v of videos) console.log(`${v.id}\t${v.status}\t${v.duration_seconds ?? "—"}s\t${v.visual_mode}\t${v.topic}`);
  }
  return 0;
}

function cmdStatus(positional, flags) {
  const id = positional[0];
  if (!id) throw new Error("uso: scripts/video.mjs status <video_id>");
  const status = videoStatus(ROOT, id);
  if (flags.json) jsonOut(status);
  else {
    console.log(`${status.id} — ${status.topic}`);
    console.log(`Status: ${status.status} · modo ${status.visual_mode} · ${status.duration_seconds ?? "—"}s / alvo ${status.target_duration_seconds ?? "—"}s`);
    console.log(`Arquivos: ${JSON.stringify(status.files)}`);
  }
  return 0;
}

function cmdCad(positional, flags) {
  const id = positional[0];
  if (!id) throw new Error("uso: scripts/video.mjs cad <video_id>");
  const dir = videoDirFor(ROOT, id);
  const report = buildCadModel({ projectDir: dir, logger: flags.json ? null : { info: (_e, m) => console.log(m) } });
  const summary = {
    video_id: id,
    cad_id: report.cad_id,
    components: report.expected_components || [],
    glb_nodes: report.glb_nodes,
    step_path: `videos/${id}/assets/cad/piston_rig.step`,
    glb_path: `videos/${id}/assets/cad/piston_rig.glb`,
    report_path: `videos/${id}/assets/cad/report.json`,
    validation: report.validation,
  };
  if (flags.json) jsonOut(summary);
  else console.log(`CAD nativo gerado (${summary.cad_id}): ${summary.glb_path}`);
  return 0;
}

function cmdSearch(positional, flags) {
  const query = flags.query || positional.join(" ");
  if (!query) throw new Error("uso: scripts/video.mjs search <consulta> [--limit 8]");
  const result = searchVideos(ROOT, query, { limit: Number(flags.limit || 8) });
  if (flags.json) jsonOut(result);
  else {
    console.log(`Busca: ${query}`);
    for (const r of result.results) {
      console.log(`- [${r.score}] ${r.path} (${r.video_id})`);
      console.log(`  ${r.snippet.slice(0, 240)}`);
    }
    if (!result.results.length) console.log("Nenhum resultado.");
  }
  return 0;
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const { positional, flags } = parseArgs(rest);
  switch (cmd) {
    case "create": return cmdCreate(positional, flags);
    case "stage": return cmdStage(positional, flags);
    case "export": return cmdExport(positional, flags);
    case "list": return cmdList(flags);
    case "status": return cmdStatus(positional, flags);
    case "cad": return cmdCad(positional, flags);
    case "search": return cmdSearch(positional, flags);
    default:
      console.log(`Video Motion Factory (harness local Pi)\n\nComandos:\n  create --topic "Tema" [--duration 60] [--mode mixed|2d|2d_animated|2d_anatomy|3d] [--style auto|tech_dark|warm_editorial|neon_grid|flat_editorial|mechanical_cutaway] [--fps 30] [--resolution 1080x1920] [--sources url,url] [--json]\n  stage <video_id> <research|script|fact-check|beats|storyboard|assets|audio|previews|render|quality|package|all>\n  cad <video_id> [--json]\n  export [video_id] [--json]\n  list [--json]\n  status <video_id> [--json]\n  search <consulta> [--limit 8] [--json]`);
      return cmd ? 1 : 0;
  }
}

main().then((code) => { if (code) process.exitCode = code; }).catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
