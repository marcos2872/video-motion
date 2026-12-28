import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

function readJsonIf(path) {
  try {
    return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null;
  } catch {
    return null;
  }
}

function writeIf(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content.endsWith("\n") ? content : `${content}\n`);
}

function mdText(value, fallback = "") {
  const text = String(value ?? fallback ?? "");
  return text.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim();
}

export function renderResearchMd(brief = {}) {
  const sources = brief.sources || [];
  const models = brief.model_candidates || [];
  const lines = [
    `# Pesquisa — ${brief.topic || "sem tema"}`,
    "",
    `- Idioma: ${brief.language || "pt-BR"}`,
    `- Coletado em: ${brief.fetched_at || "n/d"}`,
    `- Fontes: ${sources.length}`,
    `- Documentos web: ${brief.notes?.web_search?.documents ?? sources.filter((s) => String(s.retrieved_via || "").startsWith("web-search")).length}`,
    `- Modelos 3D candidatos: ${models.length}`,
    "",
    "## Resumo para o roteiro",
    "",
    ...sources.slice(0, 6).map((s) => `- **${s.title || s.source_id}** (${s.retrieved_via || "fonte"}): ${mdText(String(s.excerpt || "").slice(0, 180))}`),
    "",
    "## Fontes",
    "",
  ];
  if (!sources.length) lines.push("_Nenhuma fonte registrada._", "");
  sources.forEach((source, index) => {
    lines.push(
      `### [${index + 1}] ${source.source_id || `src_${index + 1}`} — ${source.title || source.url}`,
      "",
      `- URL: ${source.url || "n/d"}`,
      `- Autor/Organização: ${source.author_or_org || "n/d"}`,
      `- Acessado em: ${source.accessed_at || "n/d"}`,
      `- Licença: ${source.license?.type || "n/d"} (comercial: ${source.license?.commercial_use_allowed ? "sim" : "não"}, atribuição: ${source.license?.attribution_required ? "sim" : "não"})`,
      `- Obtido via: ${source.retrieved_via || "n/d"}`,
      "",
      "> " + mdText(source.excerpt || "").replace(/\n/g, "\n> "),
      "",
    );
  });
  lines.push("## Modelos 3D pesquisados", "");
  if (!models.length) lines.push("_Nenhum modelo 3D candidato encontrado._", "");
  else {
    lines.push("| Modelo | Autor | Licença | Uso comercial | Fonte | Link |", "|---|---|---|---|---|---|");
    for (const m of models) {
      lines.push(`| ${m.title || m.uid} | ${m.author_or_org || "n/d"} | ${m.license?.type || "n/d"} | ${m.license?.commercial_use_allowed ? "sim" : "verificar"} | ${m.source || "n/d"} | ${m.url || "n/d"} |`);
    }
    lines.push("");
  }
  const warnings = brief.notes?.warnings || [];
  if (warnings.length) {
    lines.push("## Avisos da pesquisa", "", ...warnings.map((w) => `- ${w}`), "");
  }
  return lines.join("\n");
}

export function renderScriptMd(script = {}, project = {}) {
  const lines = [
    `# Roteiro — ${project.topic || script.project_id || "vídeo"}`,
    "",
    `- Projeto: ${script.project_id || project.project_id || "n/d"}`,
    `- Idioma: ${script.language || project.language || "pt-BR"}`,
    `- Duração alvo: ${script.target_duration_seconds ?? project.target_duration_seconds ?? "n/d"}s`,
    `- Duração estimada: ${script.estimated_duration_seconds ?? "n/d"}s`,
    `- Gerado por: ${script.generated_by?.provider || "n/d"}${script.generated_by?.model ? ` (${script.generated_by.model})` : ""}`,
    "",
  ];
  (script.sections || []).forEach((section, index) => {
    lines.push(
      `## ${index + 1}. ${section.title || section.id} (${section.role || "explanation"})`,
      "",
      `- ID: ${section.id || "n/d"}`,
      `- Texto em tela: ${section.on_screen_text || "n/d"}`,
      `- Duração estimada: ${section.estimated_duration_seconds ?? "n/d"}s`,
      `- Claims: ${(section.claim_ids || []).join(", ") || "nenhum"}`,
      `- Bullets: ${(section.bullets || []).join(" · ") || "nenhum"}`,
      "",
      "### Narração",
      "",
      mdText(section.narration || ""),
      "",
    );
    if (section.pronunciations?.length) {
      lines.push("### Pronúncia", "", ...section.pronunciations.map((p) => `- ${p.term}: ${p.pronunciation}`), "");
    }
  });
  if (script.claims?.length) {
    lines.push("## Claims", "", "| Claim | Texto | Fontes |", "|---|---|---|");
    for (const claim of script.claims) {
      lines.push(`| ${claim.claim_id} | ${String(claim.text).replace(/\|/g, "\\|")} | ${(claim.sources || []).map((s) => s.source_id || s.title || s.url).join(", ")} |`);
    }
    lines.push("");
  }
  return lines.join("\n");
}

export function renderFactCheckMd(report = {}) {
  const summary = report.summary || {};
  const lines = [
    "# Fact-check",
    "",
    `- Status: ${report.blocked ? "BLOQUEADO" : "OK"}`,
    `- Verificador: ${report.verified_by || "n/d"}`,
    `- Total: ${summary.total ?? 0} · apoiadas: ${summary.supported ?? 0} · parciais: ${summary.partially_supported ?? 0} · sem suporte: ${summary.unsupported ?? 0} · disputadas: ${summary.disputed ?? 0}`,
    `- Bloqueantes: ${(report.blocking_claim_ids || []).join(", ") || "nenhuma"}`,
    "",
    "| Claim | Status | Confiança | Crítica | Fontes | Texto | Observações |",
    "|---|---|---|---|---|---|---|",
  ];
  for (const c of report.claims || []) {
    lines.push(`| ${c.claim_id} | ${c.status} | ${c.confidence} | ${c.critical ? "sim" : "não"} | ${(c.sources || []).map((s) => s.title || s.source_id).join("; ")} | ${String(c.text).replace(/\|/g, "\\|")} | ${String(c.notes || "").replace(/\|/g, "\\|")} |`);
  }
  lines.push("");
  return lines.join("\n");
}

export function renderStoryboardMd(storyboard = {}, project = {}) {
  const scenes = storyboard.scenes || project.scenes || [];
  const lines = [
    `# Storyboard — ${project.topic || project.project_id || "vídeo"}`,
    "",
    `- Modo visual: ${storyboard.visual_mode || project.visual_mode || "mixed"}`,
    `- Tipo visual detectado: ${storyboard.visual_kind || "n/d"}`,
    `- Mecanismo dedicado: ${storyboard.mechanism ? "sim" : "não"}`,
    `- Cenas: ${scenes.length}`,
    "",
  ];
  scenes.forEach((scene, index) => {
    lines.push(
      `## ${index + 1}. ${scene.scene_id} — ${scene.title || "cena"}`,
      "",
      `- Estratégia: ${scene.visual_strategy || "n/d"} · router score ${scene.router_decision?.score ?? "n/d"}${scene.router_decision?.constraint ? ` (${scene.router_decision.constraint})` : ""}`,
      `- Asset plan: ${scene.asset_plan?.kind || "n/d"}${scene.asset_plan?.generator ? ` / ${scene.asset_plan.generator}` : ""}${scene.asset_plan?.asset_id ? ` (${scene.asset_plan.asset_id})` : ""}`,
      `- Motion: ${scene.motion?.motion_id || (scene.motion_2d ? "2d_animated" : "n/d")}`,
      `- Objetivo: ${scene.learning_objective || "n/d"}`,
      `- Overlays: ${(scene.overlays || []).map((o) => o.type).join(", ") || "nenhum"}`,
      `- Narração: ${mdText(scene.narration_text || "").slice(0, 500)}`,
      "",
    );
    if (scene.motion?.components) {
      lines.push("```json", JSON.stringify(scene.motion.components, null, 2), "```", "");
    }
  });
  if (storyboard.decisions?.length) {
    lines.push("## Decisões do Asset Router", "", "| Cena | Estratégia | Score | Razão |", "|---|---|---|---|");
    for (const d of storyboard.decisions) {
      lines.push(`| ${d.scene_id} | ${d.strategy} | ${d.score} | ${String(d.reason || "").replace(/\|/g, "\\|")} |`);
    }
    lines.push("");
  }
  return lines.join("\n");
}


export function renderBeatsMd(sheet = {}, project = {}) {
  const style = sheet.style || project.visual_style || "tech_dark";
  const beats = sheet.beats || [];
  const lines = [
    `# Direção de cenas (beats) — ${project.topic || sheet.project_id || "vídeo"}`,
    "",
    `- Estilo visual: ${style}`,
    `- Beats: ${beats.length}`,
    `- Duração estimada: ${sheet.estimated_total_seconds ?? "n/d"}s (alvo ${sheet.target_duration_seconds ?? project.target_duration_seconds ?? "n/d"}s)`,
    "",
    "| Beat | Cena | Papel | Narração | Texto em tela | Movimento | Câmera | SFX | Duração |",
    "|---|---|---|---|---|---|---|---|---|",
  ];
  for (const b of beats) {
    const clean = (value) => String(value || "").replace(/\|/g, "\\|").replace(/\n/g, " ");
    lines.push(`| ${b.beat_id} | ${b.scene_id} | ${b.role} | ${clean(b.narration).slice(0, 220)} | ${clean(b.on_screen_text)} | ${b.motion_action} | ${b.camera} | ${b.sfx} | ${b.duration_seconds}s |`);
  }
  lines.push("");
  return lines.join("\n");
}

export function renderQualityMd(report = {}) {
  const lines = [
    "# Quality gate",
    "",
    `- Resultado: ${report.passed ? "APROVADO" : "REPROVADO"}`,
    `- Score: ${report.score ?? "n/d"}/100 (limiar ${report.pass_threshold ?? 80})`,
    `- Falhas críticas: ${(report.critical_failures || []).join(", ") || "nenhuma"}`,
    `- Falhas: ${(report.failures || []).join(", ") || "nenhuma"}`,
    `- Avaliado em: ${report.evaluated_at || "n/d"}`,
    "",
    "| Dimensão | Score | Máximo |",
    "|---|---|---|",
  ];
  for (const [name, data] of Object.entries(report.breakdown || {})) {
    lines.push(`| ${name} | ${data.score} | ${data.max} |`);
  }
  lines.push("", "## Checagens", "", "| Check | Resultado | Detalhe |", "|---|---|---|");
  for (const check of report.checks || []) {
    lines.push(`| ${check.id}${check.critical ? " (crítica)" : ""} | ${check.ok ? "PASS" : "FAIL"} | ${String(check.detail || "").replace(/\|/g, "\\|").slice(0, 300)} |`);
  }
  lines.push("");
  if (report.video?.video) {
    lines.push("## Vídeo", "", `- ${report.video.video.width}×${report.video.video.height} · ${report.video.video.fps} fps · ${report.video.video.codec}/${report.video.audio?.codec || "sem áudio"} · ${report.video.duration}s`, "");
  }
  return lines.join("\n");
}

function assetSummary(projectDir) {
  const metaDir = join(projectDir, "meta");
  if (!existsSync(metaDir)) return [];
  const files = readdirSync(metaDir).filter((f) => /^asset_.*\.json$/.test(f)).sort();
  const out = [];
  for (const file of files) {
    const meta = readJsonIf(join(metaDir, file));
    if (meta?.asset_id) out.push(meta);
  }
  return out;
}

export function renderReadmeMd(projectDir) {
  const project = readJsonIf(join(projectDir, "project.json")) || {};
  const state = readJsonIf(join(projectDir, "meta/state.json")) || {};
  const manifest = readJsonIf(join(projectDir, "meta/manifest.json")) || null;
  const quality = readJsonIf(join(projectDir, "meta/quality-report.json")) || null;
  const timeline = readJsonIf(join(projectDir, "meta/timeline.json")) || null;
  const narration = readJsonIf(join(projectDir, "meta/narration.json")) || null;
  const costs = readJsonIf(join(projectDir, "meta/costs.json")) || null;
  const research = readJsonIf(join(projectDir, "meta/research.json")) || null;
  const status = manifest?.status || state.current_state || "CREATED";
  const assets = assetSummary(projectDir);
  const videoExists = existsSync(join(projectDir, "video.mp4"));
  const lines = [
    `# ${project.topic || project.project_id || "Vídeo"}`,
    "",
    `- **ID:** ${project.project_id || basename(projectDir)}`,
    `- **Status:** ${status}`,
    `- **Modo visual:** ${project.visual_mode || "mixed"}`,
    `- **Estilo visual:** ${project.visual_style || "tech_dark"}`,
    `- **Duração alvo:** ${project.target_duration_seconds ?? "n/d"}s${timeline ? ` · **Duração final:** ${timeline.total_seconds}s (${timeline.total_frames} frames)` : ""}`,
    `- **Formato:** ${project.video?.width || "n/d"}×${project.video?.height || "n/d"} · ${project.video?.fps || "n/d"} fps`,
    `- **Idioma:** ${project.language || "pt-BR"}`,
    `- **Público/tom:** ${project.audience || "n/d"} · ${project.tone || "n/d"}`,
    "",
    "## Arquivos",
    "",
    videoExists ? `- Vídeo final: [video.mp4](video.mp4)` : "- Vídeo final: ainda não renderizado",
    "- Pesquisa: [research.md](research.md)" + (research?.sources ? ` (${research.sources.length} fontes)` : ""),
    "- Roteiro: [script.md](script.md)",
    "- Fact-check: [fact-check.md](fact-check.md)",
    "- Direção de cenas: [beats.md](beats.md)",
    "- Storyboard: [storyboard.md](storyboard.md)",
    quality ? `- Quality gate: [quality.md](quality.md) — score ${quality.score}/100 (${quality.passed ? "APROVADO" : "REPROVADO"})` : "- Quality gate: ainda não executado",
    "- Áudio: [audio/](audio/) (narração, música, mix e legendas SRT/VTT)",
    "- Frames/previews: [frames/](frames/)",
    "- Assets: [assets/](assets/)",
    "- Metadados: [meta/](meta/) (JSONs de estado, custos, métricas e relatório de quality)",
    "",
  ];
  if (quality) {
    lines.push("## Quality gate", "", `- Score: **${quality.score}/100** — ${quality.passed ? "aprovado" : "reprovado"}`, `- Falhas: ${(quality.failures || []).join(", ") || "nenhuma"}`, "");
  }
  if (narration) {
    lines.push("## Narração", "", `- Provider: ${narration.provider} · engine ${narration.engine} · voz ${narration.voice_label || narration.voice}`, `- Frases: ${narration.total_sentences} · duração ${narration.total_duration_seconds}s · estimado US$ ${narration.estimated_cost}`, "");
  }
  if (assets.length) {
    lines.push("## Assets", "", "| Asset | Tipo | Licença | Comercial | Hash |", "|---|---|---|---|---|");
    for (const a of assets) lines.push(`| ${a.asset_id} | ${a.asset_type} | ${a.license?.type || "n/d"} | ${a.license?.commercial_use_allowed ? "sim" : "não"} | ${String(a.hash || "").slice(0, 23)}… |`);
    lines.push("");
  }
  if (research?.sources?.length) {
    lines.push("## Fontes", "", ...research.sources.map((s) => `- [${s.title || s.url}](${s.url}) — ${s.author_or_org || "fonte"} (${s.retrieved_via || "n/d"})`), "");
  }
  if (costs) lines.push("## Custos", "", `- Total: ${costs.total} ${Object.keys(costs.by_currency || {}).join(", ")}`, `- Por categoria: ${JSON.stringify(costs.by_category || {})}`, "");
  return lines.join("\n");
}

export function exportVideoMarkdown(projectDir) {
  const project = readJsonIf(join(projectDir, "project.json")) || {};
  const meta = (name) => readJsonIf(join(projectDir, "meta", name));
  const written = [];
  const write = (name, content) => {
    const path = join(projectDir, name);
    writeIf(path, content);
    written.push(path);
  };
  const research = meta("research.json");
  if (research) write("research.md", renderResearchMd(research));
  const script = meta("script.json");
  if (script) write("script.md", renderScriptMd(script, project));
  const factCheck = meta("fact-check.json");
  if (factCheck) write("fact-check.md", renderFactCheckMd(factCheck));
  const beats = meta("beats.json");
  if (beats) write("beats.md", renderBeatsMd(beats, project));
  const storyboard = meta("storyboard.json");
  if (storyboard) write("storyboard.md", renderStoryboardMd(storyboard, project));
  const quality = meta("quality-report.json");
  if (quality) write("quality.md", renderQualityMd(quality));
  write("README.md", renderReadmeMd(projectDir));
  const parent = dirname(projectDir);
  if (basename(parent) === "videos") updateLibraryIndex(parent);
  return written;
}

export function listVideoDirs(rootDir) {
  if (!existsSync(rootDir)) return [];
  return readdirSync(rootDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("_") && !entry.name.startsWith("."))
    .map((entry) => entry.name)
    .filter((id) => existsSync(join(rootDir, id, "project.json")))
    .sort();
}

export function videoSummary(rootDir, id) {
  const dir = join(rootDir, id);
  const project = readJsonIf(join(dir, "project.json")) || {};
  const state = readJsonIf(join(dir, "meta/state.json")) || {};
  const manifest = readJsonIf(join(dir, "meta/manifest.json")) || null;
  const quality = readJsonIf(join(dir, "meta/quality-report.json")) || null;
  const timeline = readJsonIf(join(dir, "meta/timeline.json")) || null;
  const research = readJsonIf(join(dir, "meta/research.json")) || null;
  const videoPath = join(dir, "video.mp4");
  return {
    id,
    dir,
    topic: project.topic || id,
    status: manifest?.status || state.current_state || "CREATED",
    visual_mode: project.visual_mode || "mixed",
    visual_style: project.visual_style || "tech_dark",
    target_duration_seconds: project.target_duration_seconds ?? null,
    duration_seconds: manifest?.video?.duration_seconds ?? timeline?.total_seconds ?? null,
    width: project.video?.width ?? null,
    height: project.video?.height ?? null,
    fps: project.video?.fps ?? null,
    quality_score: quality?.score ?? null,
    quality_passed: quality?.passed ?? null,
    sources_count: research?.sources?.length ?? null,
    video_path: existsSync(videoPath) ? `videos/${id}/video.mp4` : null,
    readme: `videos/${id}/README.md`,
    exists: existsSync(dir),
  };
}

export function updateLibraryIndex(rootDir) {
  const ids = listVideoDirs(rootDir);
  const lines = [
    "# Biblioteca de vídeos (RAG local)",
    "",
    "Catálogo gerado automaticamente a partir das pastas em `videos/`. Pesquise com `node scripts/video.mjs search \"consulta\"` ou pela ferramenta `video_search` no Pi.",
    "",
    "| Vídeo | Tema | Modo | Alvo | Duração | Status | Quality | Fontes |",
    "|---|---|---|---|---|---|---|---|",
  ];
  for (const id of ids) {
    const s = videoSummary(rootDir, id);
    lines.push(`| [${id}](${id}/README.md) | ${String(s.topic).replace(/\|/g, "\\|")} | ${s.visual_mode} | ${s.target_duration_seconds ?? "—"}s | ${s.duration_seconds ?? "—"}s | ${s.status} | ${s.quality_score ?? "—"} | ${s.sources_count ?? "—"} |`);
  }
  lines.push("");
  writeIf(join(rootDir, "INDEX.md"), lines.join("\n"));
  return join(rootDir, "INDEX.md");
}
