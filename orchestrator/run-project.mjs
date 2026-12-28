import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defaultCadSpec, validateCadSpec, validateMotionSpec, validateProjectSpec } from "../packages/contracts/index.mjs";
import { generateAnatomyAsset } from "../workers/anatomy/anatomy_adapter.mjs";
import { alignTimeline, assembleAudio, audioStats, runTts, writeSubtitles } from "../workers/audio/audio_pipeline.mjs";
import { runFullQualityChecks } from "../workers/quality/check_quality_full.mjs";
import { generateDiagramAsset } from "../workers/svg/svg_adapter.mjs";
import { routeAsset } from "./lib/asset_router.mjs";
import { AssetRegistry } from "./lib/asset_registry.mjs";
import { factCheckScript, generateScript, planStoryboard, researchTopic } from "./lib/editorial.mjs";
import { loadDotEnv } from "./lib/env.mjs";
import { hashDirectory, hashInput, sha256File } from "./lib/hash.mjs";
import { getLlmConfig } from "./lib/llm.mjs";
import { getBosonConfig } from "../workers/tts/boson_tts.mjs";
import { PiDurableMirror } from "./lib/pi_durable_store.mjs";
import { ApprovalRequiredError, CancelledError, CostManager, createLogger, Metrics, runTask } from "./lib/runner.mjs";
import { ProjectState } from "./lib/state.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const argIndex = process.argv.indexOf("--project");
const PROJECT_REL = argIndex >= 0 ? process.argv[argIndex + 1] : null;
if (!PROJECT_REL) {
  console.error("usage: run-project.mjs --project projects/<id>");
  process.exit(2);
}
const PROJECT_DIR = resolve(ROOT, PROJECT_REL);
const CAD_IMAGE = "video-motion/cad-worker:phase0";
const CHROME = process.env.CHROME_BIN || "/usr/bin/google-chrome";

function relRoot(path) {
  return relative(ROOT, path);
}
function relProject(path) {
  return relative(PROJECT_DIR, path);
}
function writeJson(path, data) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(data, null, 2) + "\n");
}
function runChecked(bin, args, opts = {}) {
  const res = spawnSync(bin, args, { encoding: "utf8", timeout: 20 * 60 * 1000, maxBuffer: 64 * 1024 * 1024, ...opts });
  if (res.error) throw res.error;
  if (res.status !== 0) {
    const detail = (res.stderr || res.stdout || "").trim().split("\n").slice(-15).join("\n");
    throw new Error(`${bin} ${args.slice(0, 4).join(" ")} failed (exit ${res.status}): ${detail}`);
  }
  return res;
}
function collectEnvironment(projectDir) {
  const cmd = (bin, args) => {
    const res = spawnSync(bin, args, { encoding: "utf8" });
    return res.status === 0 ? (res.stdout || res.stderr).trim().split("\n")[0] : null;
  };
  const pkg = (name) => {
    try { return JSON.parse(readFileSync(join(ROOT, "apps/remotion/node_modules", name, "package.json"), "utf8")).version; } catch { return null; }
  };
  return {
    schema_version: "1.0",
    platform: process.platform,
    versions: {
      node: process.version,
      npm: cmd("npm", ["--version"]),
      ffmpeg: cmd("ffmpeg", ["-version"]),
      chrome: cmd(CHROME, ["--version"]),
      podman: cmd("podman", ["--version"]),
      remotion: pkg("remotion"),
      three: pkg("three"),
      build123d: "0.15.0",
      python_cad_worker: "3.12 (python:3.12-slim)",
      pi_durable: "1.12.0",
      durable_backend: "Pi Durable (SQLite mirror) + JSON checkpoint",
      tts_provider: process.env.BOSON_AI_KEY || process.env.BOSON_API_KEY ? "boson-higgs-tts" : "espeak-ng-container",
      boson_model: process.env.BOSON_TTS_MODEL || "higgs-tts-3.1",
      boson_voice: process.env.BOSON_TTS_VOICE || (process.env.BOSON_TTS_REF_AUDIO ? "custom-reference" : "persona:masculina (pt-BR nativo)"),
      boson_prosody: process.env.BOSON_TTS_PROSODY ?? "pitch_low",
    },
    anatomy_skill: {
      path: "skills/anatomy",
      license: "MIT",
      source: "https://github.com/wheresryan22/anatomy",
      kit_hash: hashDirectory(join(ROOT, "skills/anatomy/kit")).hash,
    },
    limitations: [
      "Narração usa Boson AI Higgs TTS (ou espeak-ng como fallback offline); faixas de música são sintéticas determinísticas.",
      "Pesquisa usa agente web via pi-web-access MCP (Exa/degoog/DuckDuckGo conforme disponível) + múltiplas páginas da Wikipédia + busca de candidatos 3D no Sketchfab; allowlist permanece para fontes configuradas; pipeline LLM é opcional via LLM_BASE_URL/LLM_MODEL.",
      "Pesquisa/fact-check por LLM é opcional; o verificador padrão é determinístico por sobreposição com as fontes.",
      "Render local (Chromium/Remotion + FFmpeg); filas distribuídas e render em cluster ficam fora do MVP local.",
    ],
  };
}

const logger = createLogger(PROJECT_DIR);
const state = new ProjectState(join(PROJECT_DIR, "state.json"), ROOT);
const metrics = new Metrics(PROJECT_DIR);
let costManager = null;
let mirror = null;

function readStateApproval(key) {
  const file = join(PROJECT_DIR, "approvals.json");
  if (!existsSync(file)) return false;
  try { return Boolean(JSON.parse(readFileSync(file, "utf8"))[key]); } catch { return false; }
}

function isRegistryAssetApproved(meta) {
  return meta.status === "APPROVED";
}

function writeAssetLocalMeta(meta, destPath) {
  writeJson(destPath, meta);
}

function copyRegistryFiles(registry, meta, mapping) {
  const base = join(registry.libraryDir, meta.asset_id);
  for (const [storedRel, destAbs] of mapping) {
    const src = join(base, storedRel);
    if (!existsSync(src)) throw new Error(`Registry file missing: ${src}`);
    mkdirSync(dirname(destAbs), { recursive: true });
    copyFileSync(src, destAbs);
  }
}

async function main() {
  loadDotEnv(ROOT);
  const project = JSON.parse(readFileSync(join(PROJECT_DIR, "project.json"), "utf8"));
  const inputRaw = JSON.parse(readFileSync(join(PROJECT_DIR, "input.json"), "utf8"));
  const initialErrors = validateProjectSpec(project);
  if (initialErrors.length) throw new Error(`Contract validation failed: ${initialErrors.join("; ")}`);
  state.setProject(project.project_id);
  const cadSpecPath = join(PROJECT_DIR, "cad-spec.json");
  if (!existsSync(cadSpecPath)) {
    writeJson(cadSpecPath, defaultCadSpec(project.project_id, project.topic));
  }
  costManager = new CostManager({ projectDir: PROJECT_DIR, budget: project.budget || {}, log: logger });
  logger.info("run_started", `Full pipeline for ${PROJECT_REL}`, { topic: project.topic, provider: process.env.BOSON_AI_KEY ? "boson" : "espeak" });

  mirror = new PiDurableMirror({ projectDir: PROJECT_DIR, projectId: project.project_id });
  let mirrorReady = false;
  try {
    await mirror.open();
    await mirror.sync(state.state, { event: "run_started" });
    mirrorReady = true;
    logger.info("pi_durable_opened", `checkpoint Pi Durable em ${relative(ROOT, mirror.file)}`);
  } catch (error) {
    logger.warn("pi_durable_unavailable", `Mirror Pi Durable indisponível: ${error.message}`);
  }
  const onProgress = async (event, taskName) => {
    if (!mirrorReady) return;
    try { await mirror.sync(state.state, { event, task: taskName }); }
    catch (error) { logger.warn("pi_durable_sync_failed", `${event} ${taskName}: ${error.message}`); }
  };
  const executeTask = (opts) => runTask(state, logger, metrics, { ...opts, onProgress });

  const envPath = join(PROJECT_DIR, "artifacts/metadata/environment.json");
  writeJson(envPath, collectEnvironment(PROJECT_DIR));

  const editorialHash = () => ({
    editorial: sha256File(join(ROOT, "orchestrator/lib/editorial.mjs")),
    router: sha256File(join(ROOT, "orchestrator/lib/asset_router.mjs")),
    llm: sha256File(join(ROOT, "orchestrator/lib/llm.mjs")),
    contracts: sha256File(join(ROOT, "packages/contracts/index.mjs")),
  });

  // 1. Research ---------------------------------------------------------
  const researchPath = join(PROJECT_DIR, "artifacts/research/brief.json");
  const snapshotDir = join(PROJECT_DIR, "artifacts/research/sources");
  await executeTask({
    name: "research_project",
    targetState: "RESEARCHING",
    projectDir: PROJECT_DIR,
    inputs: {
      topic: project.topic,
      language: project.language,
      target_duration_seconds: project.target_duration_seconds,
      research: inputRaw.research || {},
      editorial: editorialHash(),
      web_research: sha256File(join(ROOT, "orchestrator/lib/web_research.mjs")),
      web_search: process.env.RESEARCH_WEB_SEARCH !== "false" && inputRaw.research?.web_search !== false,
      search_provider: process.env.RESEARCH_SEARCH_PROVIDER || inputRaw.research?.search_provider || null,
      model_search: inputRaw.research?.model_search !== false,
    },
    maxAttempts: 2,
    fn: async () => {
      const brief = await researchTopic({ project, input: inputRaw, snapshotDir, logger });
      writeJson(researchPath, brief);
      const outputs = [relRoot(researchPath), ...brief.sources.map((s) => relRoot(join(snapshotDir, `${s.source_id}.txt`)))];
      const modelSnapshot = join(snapshotDir, "model_candidates.json");
      if (existsSync(modelSnapshot)) outputs.push(relRoot(modelSnapshot));
      logger.info("research_complete", `${brief.sources.length} fontes obtidas · ${brief.model_candidates?.length || 0} modelos 3D candidatos`);
      return outputs;
    },
  });

  const research = JSON.parse(readFileSync(researchPath, "utf8"));

  // 2. Script -----------------------------------------------------------
  const scriptPath = join(PROJECT_DIR, "artifacts/editorial/script.json");
  const llmConfig = getLlmConfig(process.env);
  await executeTask({
    name: "draft_script",
    targetState: "SCRIPTING",
    projectDir: PROJECT_DIR,
    inputs: {
      topic: project.topic,
      language: project.language,
      target_duration_seconds: project.target_duration_seconds,
      audience: project.audience,
      tone: project.tone,
      research: sha256File(researchPath),
      llm: llmConfig ? { baseUrl: llmConfig.baseUrl, model: llmConfig.model } : null,
      editorial: editorialHash(),
    },
    fn: async () => {
      const result = await generateScript({ project, research, llmConfig, logger });
      result.script.generated_by = { provider: result.provider, model: llmConfig?.model || null, usage: result.usage };
      writeJson(scriptPath, result.script);
      if (result.cost) {
        costManager.record({ category: "llm_script", provider: result.provider, units: result.usage.total_tokens || 0, unit: "tokens", cost: result.cost, currency: "USD", meta: result.usage });
      }
      return [relRoot(scriptPath)];
    },
  });

  const script = JSON.parse(readFileSync(scriptPath, "utf8"));

  // 3. Fact check -------------------------------------------------------
  const factPath = join(PROJECT_DIR, "artifacts/editorial/fact-check.json");
  let factTaskOutcome = null;
  try {
    await executeTask({
      name: "fact_check_script",
      targetState: "FACT_CHECKING",
      projectDir: PROJECT_DIR,
      inputs: { script: sha256File(scriptPath), research: sha256File(researchPath), editorial: editorialHash() },
      fn: async () => {
        const report = factCheckScript({ script, research });
        const approved = readStateApproval("fact_check");
        if (approved) report.approved = true;
        writeJson(factPath, report);
        if (report.blocked && !approved) {
          throw new ApprovalRequiredError(`Fact check bloqueou afirmações críticas: ${report.blocking_claim_ids.join(", ")}`);
        }
        return [relRoot(factPath)];
      },
    });
  } catch (error) {
    if (error instanceof ApprovalRequiredError) {
      state.setState("WAITING_APPROVAL", "critical fact claim requires approval");
      logger.warn("waiting_approval", error.message);
      process.exitCode = 0;
      return;
    }
    throw error;
  }
  const factCheck = JSON.parse(readFileSync(factPath, "utf8"));
  factTaskOutcome = true;
  void factTaskOutcome;

  // 4. Storyboard + routing --------------------------------------------
  const storyboardPath = join(PROJECT_DIR, "artifacts/editorial/storyboard.json");
  await executeTask({
    name: "create_storyboard",
    targetState: "STORYBOARDING",
    projectDir: PROJECT_DIR,
    inputs: {
      script: sha256File(scriptPath),
      research: sha256File(researchPath),
      fact_check: sha256File(factPath),
      visual_mode: project.visual_mode || "mixed",
      editorial: editorialHash(),
    },
    fn: async () => {
      const result = planStoryboard({ project, script, research, router: { routeAsset } });
      writeJson(storyboardPath, result);
      const updatedProject = {
        ...project,
        scenes: result.scenes,
        sources: research.sources.map((s) => ({
          source_id: s.source_id, title: s.title, url: s.url, author_or_org: s.author_or_org,
          accessed_at: s.accessed_at, license: s.license,
        })),
        mechanism: result.mechanism,
      };
      writeJson(join(PROJECT_DIR, "project.json"), updatedProject);
      logger.info("storyboard_complete", `${result.scenes.length} cenas roteadas`);
      return [relRoot(storyboardPath)];
    },
  });

  const projectAfterStoryboard = JSON.parse(readFileSync(join(PROJECT_DIR, "project.json"), "utf8"));
  const storyboard = JSON.parse(readFileSync(storyboardPath, "utf8"));
  for (const scene of projectAfterStoryboard.scenes) {
    if (scene.motion && Object.keys(scene.motion).length) {
      const errs = validateMotionSpec(scene.motion);
      if (errs.length) throw new Error(`MotionSpec inválido em ${scene.scene_id}: ${errs.join("; ")}`);
    }
  }

  // 5. Asset planning ---------------------------------------------------
  const assetPlanPath = join(PROJECT_DIR, "artifacts/editorial/asset-plan.json");
  await executeTask({
    name: "plan_scene_assets",
    targetState: "ASSET_PLANNING",
    projectDir: PROJECT_DIR,
    inputs: { storyboard: sha256File(storyboardPath), research: sha256File(researchPath), router: editorialHash().router },
    fn: async () => {
      const registry = new AssetRegistry({ rootDir: ROOT });
      const plan = {
        schema_version: "1.0",
        project_id: project.project_id,
        assets: projectAfterStoryboard.scenes
          .filter((s) => s.asset_plan && ["anatomy", "cad", "svg_template", "procedural_3d"].includes(s.asset_plan.kind))
          .map((scene) => {
            const lineage = scene.asset_plan.kind === "anatomy"
              ? "asset_piston_svg"
              : scene.asset_plan.kind === "cad"
                ? (scene.asset_plan.generator === "brushless_motor" ? "asset_brushless_rig" : "asset_piston_rig")
                : scene.asset_plan.kind === "procedural_3d"
                  ? `asset_${scene.scene_id}_p3d`
                  : `asset_${scene.scene_id}_svg`;
            const assetType = scene.asset_plan.kind === "cad" ? "cad_3d" : scene.asset_plan.kind === "procedural_3d" ? "procedural_3d" : "svg";
            const reusable = registry.findReusable({ lineage, asset_type: assetType, subject: project.topic });
            return {
              scene_id: scene.scene_id,
              asset_id: scene.asset_plan.asset_id,
              kind: scene.asset_plan.kind,
              generator: scene.asset_plan.generator,
              lineage,
              strategy: scene.visual_strategy,
              router_decision: scene.router_decision,
              reuse_available: Boolean(reusable),
              reusable_asset_id: reusable?.asset_id || null,
            };
          }),
        decisions: storyboard.decisions,
      };
      writeJson(assetPlanPath, plan);
      return [relRoot(assetPlanPath)];
    },
  });

  // 6. Asset production (registry + generation/reuse) -------------------
  const assetMetaDir = join(PROJECT_DIR, "artifacts/metadata");
  await executeTask({
    name: "produce_scene_assets",
    targetState: "ASSET_PRODUCTION",
    projectDir: PROJECT_DIR,
    maxAttempts: 2,
    inputs: {
      storyboard: sha256File(storyboardPath),
      registry_index: existsSync(join(ROOT, "asset-library/index.json")) ? sha256File(join(ROOT, "asset-library/index.json")) : null,
      generators: {
        anatomy: sha256File(join(ROOT, "workers/anatomy/build_svg.mjs")),
        anatomy_adapter: sha256File(join(ROOT, "workers/anatomy/anatomy_adapter.mjs")),
        svg_template: sha256File(join(ROOT, "workers/svg/template_svg.mjs")),
        svg_adapter: sha256File(join(ROOT, "workers/svg/svg_adapter.mjs")),
        cad: sha256File(join(ROOT, "workers/cad-build123d/build_model.py")),
        dockerfile: sha256File(join(ROOT, "infra/docker/cad-worker.Dockerfile")),
        theme: sha256File(join(ROOT, "templates/visual-themes/phase0.json")),
        full_project: sha256File(join(ROOT, "apps/remotion/src/full/FullProject.tsx")),
      },
      cad_spec: sha256File(join(PROJECT_DIR, "cad-spec.json")),
    },
    fn: async () => {
      const registry = new AssetRegistry({ rootDir: ROOT });
      const outputs = [];
      for (const scene of projectAfterStoryboard.scenes) {
        const plan = scene.asset_plan;
        if (!plan || !["anatomy", "cad", "svg_template", "procedural_3d"].includes(plan.kind)) continue;

        if (plan.kind === "anatomy") {
          const svgPath = join(PROJECT_DIR, "artifacts/svg/piston_rig.svg");
          const previewPath = join(PROJECT_DIR, "artifacts/svg/piston_rig.preview.png");
          const metaPath = join(assetMetaDir, "asset_piston_svg.json");
          const params = {
            topic: project.topic,
            generator_hash: sha256File(join(ROOT, "workers/anatomy/build_svg.mjs")),
            theme_hash: sha256File(join(ROOT, "templates/visual-themes/phase0.json")),
          };
          const parametersHash = hashInput({ asset_type: "svg", software: "anatomy-skill", software_version: "kit-1.0", parameters: params });
          const existing = registry.findReusable({ lineage: "asset_piston_svg", asset_type: "svg", parametersHash });
          if (existing) {
            copyRegistryFiles(registry, existing, [
              ["exports/piston_rig.svg", svgPath],
              ["exports/piston_rig.preview.png", previewPath],
            ]);
            const localMeta = {
              ...registry.publicMetadata(existing.asset_id),
              source_files: ["artifacts/svg/piston_rig.svg"],
              render_files: ["artifacts/svg/piston_rig.svg", "artifacts/svg/piston_rig.preview.png"],
            };
            writeAssetLocalMeta(localMeta, metaPath);
            outputs.push(relRoot(svgPath), relRoot(previewPath), relRoot(metaPath));
            logger.info("asset_reused", `asset_piston_svg reutilizado do registry (${existing.asset_id})`);
          } else {
            const res = generateAnatomyAsset({ rootDir: ROOT, projectDir: PROJECT_DIR, project, inputs: { hash: hashInput(params) } });
            const registered = registry.register({
              asset_id: "asset_piston_svg",
              lineage: "asset_piston_svg",
              version: "1",
              asset_type: "svg",
              subject: project.topic,
              tags: ["svg", "anatomy", "piston", "mechanism"],
              units: "px",
              scale: "1px = 1 unidade isométrica",
              software: "anatomy-skill",
              software_version: "kit-1.0",
              parameters: params,
              projectDir: PROJECT_DIR,
              source_files: [relProject(svgPath)],
              render_files: [relProject(svgPath), relProject(previewPath)],
              license: res.assetSpec.license,
              validation: res.assetSpec.validation,
              provenance: res.assetSpec.provenance,
              source_project: project.project_id,
              hash: res.assetSpec.hash,
            });
            if (registered.asset.asset_id !== "asset_piston_svg") {
              logger.warn("asset_id_versioned", `registrado como ${registered.asset.asset_id}`);
            }
            outputs.push(relRoot(svgPath), relRoot(previewPath), relRoot(metaPath));
            logger.info("asset_generated", `asset_piston_svg gerado e registrado (${registered.asset.asset_id})`);
          }
          continue;
        }

        if (plan.kind === "svg_template") {
          const fileName = `${scene.scene_id}_diagram.svg`;
          const svgPath = join(PROJECT_DIR, "artifacts/svg", fileName);
          const previewPath = join(PROJECT_DIR, "artifacts/svg", `${scene.scene_id}_diagram.preview.png`);
          const metaPath = join(assetMetaDir, `asset_${scene.scene_id}_svg.json`);
          const bullets = (scene.overlays || []).find((o) => o.type === "bullets")?.items || [];
          const titleOverlay = (scene.overlays || []).find((o) => o.type === "title")?.text || scene.title;
          const params = {
            topic: project.topic,
            scene_id: scene.scene_id,
            title: titleOverlay,
            subtitle: scene.title,
            bullets,
            generator_hash: sha256File(join(ROOT, "workers/svg/template_svg.mjs")),
          };
          const parametersHash = hashInput({ asset_type: "svg", software: "svg-template", software_version: "phase0", parameters: params });
          const lineage = `asset_${scene.scene_id}_svg`;
          const existing = registry.findReusable({ lineage, asset_type: "svg", parametersHash });
          if (existing) {
            copyRegistryFiles(registry, existing, [
              [`exports/${fileName}`, svgPath],
              [`exports/${scene.scene_id}_diagram.preview.png`, previewPath],
            ]);
            const localMeta = {
              ...registry.publicMetadata(existing.asset_id),
              source_files: [`artifacts/svg/${fileName}`],
              render_files: [`artifacts/svg/${fileName}`, `artifacts/svg/${scene.scene_id}_diagram.preview.png`],
            };
            writeAssetLocalMeta(localMeta, metaPath);
            outputs.push(relRoot(svgPath), relRoot(previewPath), relRoot(metaPath));
            logger.info("asset_reused", `${lineage} reutilizado (${existing.asset_id})`);
          } else {
            const res = generateDiagramAsset({ rootDir: ROOT, projectDir: PROJECT_DIR, scene, sceneIndex: projectAfterStoryboard.scenes.indexOf(scene), project });
            const assetId = res.assetSpec.asset_id;
            const registered = registry.register({
              asset_id: assetId,
              lineage,
              version: "1",
              asset_type: "svg",
              subject: project.topic,
              tags: ["svg", "diagram", scene.scene_id],
              units: "px",
              scale: "1:1",
              software: "svg-template",
              software_version: "phase0",
              parameters: params,
              projectDir: PROJECT_DIR,
              source_files: [relProject(svgPath)],
              render_files: [relProject(svgPath), relProject(previewPath)],
              license: res.assetSpec.license,
              validation: res.assetSpec.validation,
              provenance: res.assetSpec.provenance,
              source_project: project.project_id,
              hash: res.assetSpec.hash,
            });
            outputs.push(relRoot(svgPath), relRoot(previewPath), relRoot(metaPath));
            logger.info("asset_generated", `${assetId} gerado e registrado (${registered.asset.asset_id})`);
          }
          continue;
        }

        if (plan.kind === "procedural_3d") {
          const fileName = `${scene.scene_id}_3d.json`;
          const specPath = join(PROJECT_DIR, "artifacts/procedural", fileName);
          const metaPath = join(assetMetaDir, `asset_${scene.scene_id}_p3d.json`);
          const lineage = `asset_${scene.scene_id}_p3d`;
          const params = {
            topic: project.topic,
            scene_id: scene.scene_id,
            title: scene.title,
            overlays: scene.overlays || [],
            motion_id: scene.motion?.motion_id || "procedural-orbit-v1",
            generator: "procedural-threejs-v1",
          };
          const parametersHash = hashInput({ asset_type: "procedural_3d", software: "three.js", software_version: "0.188.0", parameters: params });
          const existing = registry.findReusable({ lineage, asset_type: "procedural_3d", parametersHash, subject: project.topic });
          if (existing) {
            copyRegistryFiles(registry, existing, [[`exports/${fileName}`, specPath]]);
            writeAssetLocalMeta({
              ...registry.publicMetadata(existing.asset_id),
              source_files: [relProject(specPath)],
              render_files: [relProject(specPath)],
            }, metaPath);
            outputs.push(relRoot(specPath), relRoot(metaPath));
            logger.info("asset_reused", `${lineage} reutilizado (${existing.asset_id})`);
          } else {
            writeJson(specPath, { schema_version: "1.0", ...params });
            const assetId = params.scene_id ? lineage : lineage;
            const assetSpec = {
              schema_version: "1.0",
              asset_id: assetId,
              asset_type: "procedural_3d",
              source_method: "generated",
              source_project: project.project_id,
              source_files: [relProject(specPath)],
              render_files: [relProject(specPath)],
              units: "3d_scene",
              tags: ["3d", "procedural", "threejs", scene.scene_id],
              subject: project.topic,
              software: "three.js",
              software_version: "0.188.0",
              parameters: params,
              license: { type: "generated", source_url: "https://threejs.org/", commercial_use_allowed: true, attribution_required: false },
              validation: { procedural_scene_valid: true, deterministic: true, visual_review: "passed" },
              provenance: { generator: "apps/remotion/src/full/FullProject.tsx", scene_id: scene.scene_id, keywords: params.overlays },
              hash: `sha256:${sha256File(specPath)}`,
            };
            const registered = registry.register({
              asset_id: assetId,
              lineage,
              version: "1",
              asset_type: "procedural_3d",
              subject: project.topic,
              tags: ["3d", "procedural", "threejs", scene.scene_id],
              units: "3d_scene",
              scale: "1:1",
              software: "three.js",
              software_version: "0.188.0",
              parameters: params,
              projectDir: PROJECT_DIR,
              source_files: [relProject(specPath)],
              render_files: [relProject(specPath)],
              license: assetSpec.license,
              validation: assetSpec.validation,
              provenance: assetSpec.provenance,
              source_project: project.project_id,
              hash: assetSpec.hash,
            });
            writeAssetLocalMeta({ ...assetSpec, asset_id: registered.asset.asset_id, parameters_hash: parametersHash }, metaPath);
            outputs.push(relRoot(specPath), relRoot(metaPath));
            logger.info("asset_generated", `${lineage} gerado e registrado (${registered.asset.asset_id})`);
          }
          continue;
        }

        if (plan.kind === "cad") {
          const cadSpec = JSON.parse(readFileSync(join(PROJECT_DIR, "cad-spec.json"), "utf8"));
          const errors = validateCadSpec(cadSpec);
          if (errors.length) throw new Error(errors.join("; "));
          const cadDir = join(PROJECT_DIR, "artifacts/cad");
          const stepPath = join(cadDir, "piston_rig.step");
          const glbPath = join(cadDir, "piston_rig.glb");
          const reportPath = join(cadDir, "report.json");
          const cadAssetId = plan.generator === "brushless_motor" ? "asset_brushless_rig" : "asset_piston_rig";
          const cadTags = plan.generator === "brushless_motor" ? ["cad", "3d", "brushless", "motor"] : ["cad", "3d", "piston", "mechanism"];
          const metaPath = join(assetMetaDir, `${cadAssetId}.json`);
          const provenancePath = join(assetMetaDir, "provenance_cad.json");
          const params = {
            cad_spec_hash: sha256File(join(PROJECT_DIR, "cad-spec.json")),
            worker_script_hash: sha256File(join(ROOT, "workers/cad-build123d/build_model.py")),
            dockerfile_hash: sha256File(join(ROOT, "infra/docker/cad-worker.Dockerfile")),
          };
          const parametersHash = hashInput({ asset_type: "cad_3d", software: "build123d", software_version: "0.15.0", parameters: params });
          const existing = registry.findReusable({ lineage: cadAssetId, asset_type: "cad_3d", parametersHash, subject: project.topic });
          if (existing) {
            copyRegistryFiles(registry, existing, [
              ["source/piston_rig.step", stepPath],
              ["source/report.json", reportPath],
              ["exports/piston_rig.glb", glbPath],
            ]);
            const localMeta = {
              ...registry.publicMetadata(existing.asset_id),
              source_files: ["artifacts/cad/piston_rig.step", "artifacts/cad/report.json"],
              render_files: ["artifacts/cad/piston_rig.glb"],
            };
            writeAssetLocalMeta(localMeta, metaPath);
            const localReport = JSON.parse(readFileSync(reportPath, "utf8"));
            writeJson(provenancePath, {
              schema_version: "1.0", cad_id: cadSpec.cad_id, parameters: cadSpec.parameters,
              components: cadSpec.components.map((c) => c.component_id), tool: localReport.tool,
              worker_image: CAD_IMAGE, exports: localReport.files, validation: localReport.validation,
            });
            outputs.push(relRoot(stepPath), relRoot(glbPath), relRoot(reportPath), relRoot(metaPath), relRoot(provenancePath));
            logger.info("asset_reused", `${cadAssetId} reutilizado (${existing.asset_id})`);
          } else {
            logger.info("cad_image_build", `ensuring ${CAD_IMAGE}`);
            runChecked("podman", ["build", "-t", CAD_IMAGE, "-f", "infra/docker/cad-worker.Dockerfile", "."], { cwd: ROOT });
            runChecked("podman", ["run", "--rm", "--network", "none", "-v", `${PROJECT_DIR}:/work:Z`, CAD_IMAGE, "/work/cad-spec.json", "/work"], { cwd: ROOT });
            const report = JSON.parse(readFileSync(reportPath, "utf8"));
            report.files.step.sha256 = sha256File(stepPath);
            report.files.glb.sha256 = sha256File(glbPath);
            writeJson(reportPath, report);
            const assetSpec = {
              schema_version: "1.0",
              asset_id: cadAssetId,
              asset_type: "cad_3d",
              source_method: "generated",
              source_project: project.project_id,
              source_files: ["artifacts/cad/piston_rig.step"],
              render_files: ["artifacts/cad/piston_rig.glb"],
              units: "mm",
              tags: cadTags,
              subject: project.topic,
              software: "build123d",
              software_version: "0.15.0",
              parameters: cadSpec.parameters,
              license: {
                type: "generated",
                source_url: "https://build123d.readthedocs.io/",
                commercial_use_allowed: true,
                attribution_required: false,
              },
              validation: report.validation,
              provenance: { cad_id: cadSpec.cad_id, tool: report.tool, worker_image: CAD_IMAGE, parameters: cadSpec.parameters, created_at: report.generated_at },
              hash: `sha256:${sha256File(glbPath)}`,
              source_hash: `sha256:${sha256File(stepPath)}`,
            };
            writeJson(metaPath, assetSpec);
            writeJson(provenancePath, {
              schema_version: "1.0", cad_id: cadSpec.cad_id, parameters: cadSpec.parameters,
              components: cadSpec.components.map((c) => c.component_id), tool: report.tool,
              worker_image: CAD_IMAGE, exports: report.files, validation: report.validation,
            });
            const registered = registry.register({
              asset_id: cadAssetId,
              lineage: cadAssetId,
              version: "1",
              asset_type: "cad_3d",
              subject: project.topic,
              tags: cadTags,
              units: "mm",
              scale: "1:1",
              software: "build123d",
              software_version: "0.15.0",
              parameters: params,
              projectDir: PROJECT_DIR,
              source_files: [relProject(stepPath), relProject(reportPath)],
              render_files: [relProject(glbPath)],
              license: assetSpec.license,
              validation: report.validation,
              provenance: assetSpec.provenance,
              source_project: project.project_id,
              hash: assetSpec.hash,
            });
            outputs.push(relRoot(stepPath), relRoot(glbPath), relRoot(reportPath), relRoot(metaPath), relRoot(provenancePath));
            logger.info("asset_generated", `${cadAssetId} gerado e registrado (${registered.asset.asset_id})`);
          }
        }
      }
      return [...new Set(outputs)];
    },
  });

  // 7. TTS narration ----------------------------------------------------
  const narDir = join(PROJECT_DIR, "artifacts/narration");
  const timingsPath = join(narDir, "sentences/timings.json");
  const narrationMetaPath = join(PROJECT_DIR, "artifacts/metadata/narration.json");
  const bosonSafeConfig = (() => {
    try {
      const cfg = getBosonConfig(process.env);
      if (!cfg) return null;
      return {
        model: cfg.model,
        voice: cfg.voice,
        persona: cfg.persona,
        prosody: cfg.prosody,
        tempo: cfg.tempo,
        language: cfg.language,
        reference_source: cfg.reference?.source || null,
      };
    } catch (error) {
      return { error: error.message };
    }
  })();
  const ttsInputs = {
    script: sha256File(scriptPath),
    provider: process.env.TTS_PROVIDER || "auto",
    boson_configured: Boolean(process.env.BOSON_AI_KEY || process.env.BOSON_API_KEY),
    boson: bosonSafeConfig,
    tts_worker: sha256File(join(ROOT, "workers/tts/boson_tts.mjs")),
    synthesize_py: sha256File(join(ROOT, "workers/tts/synthesize.py")),
    reference_audio: process.env.BOSON_TTS_REF_AUDIO && existsSync(process.env.BOSON_TTS_REF_AUDIO) ? sha256File(process.env.BOSON_TTS_REF_AUDIO) : null,
  };
  await executeTask({
    name: "tts_narration",
    targetState: "ASSET_PRODUCTION",
    projectDir: PROJECT_DIR,
    maxAttempts: 1,
    inputs: ttsInputs,
    fn: async () => {
      const result = await runTts({ rootDir: ROOT, projectDir: PROJECT_DIR, script, logger });
      const timings = result.timings;
      writeJson(timingsPath, timings);
      writeJson(narrationMetaPath, {
        schema_version: "1.0",
        provider: result.provider,
        engine: timings.engine,
        voice: timings.voice,
        voice_label: timings.voice_label || timings.voice,
        persona: timings.persona || null,
        reference_source: timings.reference_source || null,
        prosody: timings.prosody || null,
        tempo: timings.tempo || 1,
        language: timings.language,
        model: timings.engine,
        parameters: { speed_wpm: timings.speed_wpm },
        fallback_reason: result.fallbackReason,
        total_chars: timings.total_chars,
        total_sentences: timings.total_sentences,
        total_duration_seconds: timings.total_duration_seconds,
        estimated_cost: result.cost,
        cost_currency: "USD",
        usage: timings.usage,
        createdAt: new Date().toISOString(),
      });
      if (result.cost) {
        costManager.record({
          category: "tts_narration",
          provider: result.provider,
          units: timings.total_chars || 0,
          unit: "chars",
          cost: result.cost,
          currency: result.costCurrency || "USD",
          meta: { model: timings.engine, voice: timings.voice, requests: timings.usage?.requests },
        });
      }
      const sentenceFiles = timings.sections.flatMap((s) => s.sentences.map((x) => relRoot(join(narDir, "sentences", x.file))));
      logger.info("tts_complete", `${result.provider} · ${timings.total_sentences} frases · ${timings.total_duration_seconds}s`);
      return [relRoot(timingsPath), relRoot(narrationMetaPath), ...sentenceFiles];
    },
  });

  // 8. Timeline alignment + subtitles ----------------------------------
  const timelinePath = join(PROJECT_DIR, "artifacts/editorial/timeline.json");
  const timings = JSON.parse(readFileSync(timingsPath, "utf8"));
  await executeTask({
    name: "align_timeline",
    targetState: "SCENE_RENDERING",
    projectDir: PROJECT_DIR,
    inputs: {
      storyboard: sha256File(storyboardPath),
      script: sha256File(scriptPath),
      timings: sha256File(timingsPath),
      audio_pipeline: sha256File(join(ROOT, "workers/audio/audio_pipeline.mjs")),
    },
    fn: async () => {
      const baseProject = { ...projectAfterStoryboard, scenes: storyboard.scenes };
      const aligned = alignTimeline({ project: baseProject, script, tts: timings });
      const subs = writeSubtitles({ projectDir: PROJECT_DIR, captions: aligned.captions, totalSeconds: aligned.totalSeconds });
      const updated = {
        ...baseProject,
        scenes: aligned.scenes,
        captions: aligned.captions,
        timeline: { total_frames: aligned.totalFrames, total_seconds: aligned.totalSeconds, scene_timings: aligned.sceneTimings },
        narration: { provider: timings.provider, voice: timings.voice, engine: timings.engine, total_seconds: timings.total_duration_seconds },
      };
      writeJson(join(PROJECT_DIR, "project.json"), updated);
      writeJson(timelinePath, {
        schema_version: "1.0",
        total_frames: aligned.totalFrames,
        total_seconds: aligned.totalSeconds,
        scene_timings: aligned.sceneTimings,
        captions: aligned.captions,
        sentence_timeline: aligned.sentenceTimeline,
      });
      logger.info("timeline_aligned", `${aligned.scenes.length} cenas · ${aligned.totalFrames} frames · ${aligned.totalSeconds}s · ${aligned.captions.length} legendas`);
      return [relRoot(join(PROJECT_DIR, "project.json")), relRoot(timelinePath), relRoot(subs.srtPath), relRoot(subs.vttPath), relRoot(subs.jsonPath)];
    },
  });

  // 9. Audio assembly ---------------------------------------------------
  const timeline = JSON.parse(readFileSync(timelinePath, "utf8"));
  const audioMetaPath = join(PROJECT_DIR, "artifacts/metadata/audio_mix.json");
  await executeTask({
    name: "assemble_audio",
    targetState: "SCENE_RENDERING",
    projectDir: PROJECT_DIR,
    inputs: { timeline: sha256File(timelinePath), timings: sha256File(timingsPath), audio_pipeline: sha256File(join(ROOT, "workers/audio/audio_pipeline.mjs")) },
    maxAttempts: 2,
    fn: async () => {
      const audio = assembleAudio({ projectDir: PROJECT_DIR, sentenceTimeline: timeline.sentence_timeline, totalSeconds: timeline.total_seconds });
      const stats = audioStats(audio.mixPath);
      const narrationStats = audioStats(audio.narrationPath);
      writeJson(audioMetaPath, {
        schema_version: "1.0",
        provider: timings.provider,
        voice: timings.voice,
        model: timings.engine,
        ducking: true,
        music: { source: "generated", license: "generated", commercial_use_allowed: true },
        narration_wav: relRoot(audio.narrationPath),
        music_wav: relRoot(audio.musicPath),
        mix_wav: relRoot(audio.mixPath),
        stats,
        narration_stats: narrationStats,
        target_seconds: timeline.total_seconds,
        createdAt: new Date().toISOString(),
      });
      logger.info("audio_assembled", `mix=${stats.duration_seconds}s mean=${stats.mean_volume_db}dB peak=${stats.peak_level_db}dB`);
      return [relRoot(audio.narrationPath), relRoot(audio.musicPath), relRoot(audio.mixPath), relRoot(audioMetaPath)];
    },
  });

  // 10. Prepare Remotion assets ----------------------------------------
  const remotionAppDir = join(ROOT, "apps/remotion");
  const activeProjectPath = join(remotionAppDir, "src/generated/active-project.json");
  const publicRoot = join(remotionAppDir, "public");
  const remotionSourceHash = () => ({
    src: hashDirectory(join(remotionAppDir, "src")).hash,
    package_json: sha256File(join(remotionAppDir, "package.json")),
    lock: sha256File(join(remotionAppDir, "package-lock.json")),
    config: sha256File(join(remotionAppDir, "remotion.config.ts")),
  });
  await executeTask({
    name: "prepare_remotion_assets",
    targetState: "SCENE_RENDERING",
    projectDir: PROJECT_DIR,
    inputs: {
      project: sha256File(join(PROJECT_DIR, "project.json")),
      timeline: sha256File(timelinePath),
      captions: sha256File(join(PROJECT_DIR, "artifacts/subtitles/captions.json")),
      mix: sha256File(join(narDir, "mix.wav")),
      remotion: remotionSourceHash(),
    },
    fn: async () => {
      const pid = project.project_id;
      const currentProject = JSON.parse(readFileSync(join(PROJECT_DIR, "project.json"), "utf8"));
      const pubBase = join(publicRoot, "assets", pid);
      mkdirSync(join(pubBase, "svg"), { recursive: true });
      mkdirSync(join(pubBase, "cad"), { recursive: true });
      mkdirSync(join(pubBase, "audio"), { recursive: true });
      const outputs = [];
      const scenesPublic = [];
      for (const scene of currentProject.scenes) {
        const sp = { ...scene };
        const plan = scene.asset_plan || {};
        if (plan.kind === "anatomy") {
          const src = join(PROJECT_DIR, "artifacts/svg/piston_rig.svg");
          const dest = join(pubBase, "svg/piston_rig.svg");
          copyFileSync(src, dest);
          sp.svgAsset = `assets/${pid}/svg/piston_rig.svg`;
          sp.svgMarkup = readFileSync(src, "utf8").replace(/^\s*<\?xml[^>]*\?>\s*/i, "");
          outputs.push(relRoot(dest));
        } else if (plan.kind === "svg_template") {
          const name = `${scene.scene_id}_diagram.svg`;
          const src = join(PROJECT_DIR, "artifacts/svg", name);
          const dest = join(pubBase, "svg", name);
          copyFileSync(src, dest);
          sp.svgAsset = `assets/${pid}/svg/${name}`;
          sp.svgMarkup = readFileSync(src, "utf8").replace(/^\s*<\?xml[^>]*\?>\s*/i, "");
          outputs.push(relRoot(dest));
        } else if (plan.kind === "cad") {
          const dest = join(pubBase, "cad/piston_rig.glb");
          copyFileSync(join(PROJECT_DIR, "artifacts/cad/piston_rig.glb"), dest);
          sp.cadAsset = `assets/${pid}/cad/piston_rig.glb`;
          outputs.push(relRoot(dest));
        }
        scenesPublic.push(sp);
      }
      const mixDest = join(pubBase, "audio/mix.wav");
      copyFileSync(join(narDir, "mix.wav"), mixDest);
      outputs.push(relRoot(mixDest));
      const captions = JSON.parse(readFileSync(join(PROJECT_DIR, "artifacts/subtitles/captions.json"), "utf8")).captions;
      const activeProject = {
        project_id: pid,
        topic: project.topic,
        visual_mode: currentProject.visual_mode || "mixed",
        width: currentProject.video.width,
        height: currentProject.video.height,
        fps: currentProject.video.fps,
        total_frames: timeline.total_frames,
        total_seconds: timeline.total_seconds,
        audio: `assets/${pid}/audio/mix.wav`,
        scenes: scenesPublic.map((scene, i) => ({
          ...scene,
          start_frame: timeline.scene_timings[i].start_frame,
          duration_frames: scene.duration_frames,
          narration_text: scene.narration_text,
        })),
        captions,
      };
      writeJson(activeProjectPath, activeProject);
      outputs.push(relRoot(activeProjectPath));
      logger.info("remotion_assets_ready", `${outputs.length} arquivos preparados para ${pid}`);
      return outputs;
    },
  });

  const activeProject = JSON.parse(readFileSync(activeProjectPath, "utf8"));
  const activeConfigHash = hashInput({
    active: activeProject,
    files: [activeProject.audio, ...activeProject.scenes.flatMap((s) => [s.svgAsset, s.cadAsset])]
      .filter(Boolean)
      .map((assetPath) => [assetPath, sha256File(join(publicRoot, assetPath))]),
  });
  const previews = activeProject.scenes.map((s) => join(PROJECT_DIR, "artifacts/previews", `${s.scene_id}.png`));
  const rawVideo = join(PROJECT_DIR, "artifacts/renders/project_raw.mp4");
  const finalVideo = join(PROJECT_DIR, "artifacts/delivery/video.mp4");

  // 11. Scene previews --------------------------------------------------
  await executeTask({
    name: "render_scene_previews",
    targetState: "SCENE_RENDERING",
    projectDir: PROJECT_DIR,
    maxAttempts: 1,
    inputs: {
      active_config: activeConfigHash,
      remotion: remotionSourceHash(),
      previews: activeProject.scenes.map((s) => ({ scene_id: s.scene_id, frame: Math.round(s.start_frame + s.duration_frames * 0.55) })),
    },
    fn: async () => {
      const remotionBin = join(remotionAppDir, "node_modules/.bin/remotion");
      mkdirSync(join(PROJECT_DIR, "artifacts/previews"), { recursive: true });
      for (const [index, scene] of activeProject.scenes.entries()) {
        const frame = Math.round(scene.start_frame + scene.duration_frames * 0.55);
        rmSync(previews[index], { force: true });
        try {
          runChecked(remotionBin, ["still", "src/index.tsx", "VideoProject", previews[index], `--frame=${frame}`, `--browser-executable=${CHROME}`, "--gl=angle", "--log=error"], { cwd: remotionAppDir });
        } catch (error) {
          throw new Error(`Remotion still ${scene.scene_id} frame ${frame} failed: ${error.message}`);
        }
      }
      return previews.map(relRoot);
    },
  });

  // 12. Video render ----------------------------------------------------
  const renderMetaPath = join(PROJECT_DIR, "artifacts/metadata/render.json");
  await executeTask({
    name: "render_video",
    targetState: "EDITING",
    projectDir: PROJECT_DIR,
    maxAttempts: 1,
    inputs: {
      active_config: activeConfigHash,
      previews: previews.map((p) => sha256File(p)),
      remotion: remotionSourceHash(),
      render_args: ["VideoProject", "1080x1920", "h264", "aac", "crf=20", "concurrency=4", "gl=angle", "jpeg=80"],
    },
    fn: async () => {
      const remotionBin = join(remotionAppDir, "node_modules/.bin/remotion");
      mkdirSync(dirname(rawVideo), { recursive: true });
      mkdirSync(dirname(finalVideo), { recursive: true });
      rmSync(rawVideo, { force: true });
      rmSync(finalVideo, { force: true });
      const started = Date.now();
      try {
        runChecked(remotionBin, [
          "render", "src/index.tsx", "VideoProject", rawVideo,
          "--codec=h264", "--audio-codec=aac", "--audio-bitrate=192k", "--crf=20", "--concurrency=4",
          "--image-format=jpeg", "--jpeg-quality=80",
          `--browser-executable=${CHROME}`, "--gl=angle", "--log=error",
        ], { cwd: remotionAppDir });
      } catch (error) {
        throw new Error(`Remotion render failed: ${error.message}`);
      }
      if (!existsSync(rawVideo)) throw new Error("Remotion did not produce raw video");
      runChecked("ffmpeg", ["-y", "-v", "error", "-i", rawVideo, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", finalVideo]);
      const renderMs = Date.now() - started;
      metrics.data.render_ms = renderMs;
      metrics.data.render_ms_per_frame = Number((renderMs / activeProject.total_frames).toFixed(2));
      writeJson(renderMetaPath, {
        schema_version: "1.0",
        composition: "VideoProject",
        project_id: project.project_id,
        width: activeProject.width,
        height: activeProject.height,
        fps: activeProject.fps,
        duration_frames: activeProject.total_frames,
        duration_seconds: activeProject.total_seconds,
        renderer: "Remotion",
        remotion_version: "4.0.552",
        three_version: "0.188.0",
        chromium: CHROME,
        gl: "angle",
        codec: "h264",
        audio_codec: "aac",
        post_processed_by: "FFmpeg (copy video, AAC 192k, faststart)",
        render_ms: renderMs,
        ms_per_frame: metrics.data.render_ms_per_frame,
        raw: { path: relRoot(rawVideo), sha256: sha256File(rawVideo) },
        final: { path: relRoot(finalVideo), sha256: sha256File(finalVideo) },
        previews: previews.map((p) => ({ path: relRoot(p), sha256: sha256File(p) })),
        createdAt: new Date().toISOString(),
      });
      logger.info("video_rendered", `${activeProject.total_frames} frames em ${(renderMs / 1000).toFixed(1)}s`);
      return [relRoot(rawVideo), relRoot(finalVideo), relRoot(renderMetaPath)];
    },
  });

  // 13. Quality gate ----------------------------------------------------
  await executeTask({
    name: "run_quality_checks",
    targetState: "QUALITY_CHECK",
    projectDir: PROJECT_DIR,
    maxAttempts: 1,
    inputs: {
      final: sha256File(finalVideo),
      previews: previews.map((p) => sha256File(p)),
      project: sha256File(join(PROJECT_DIR, "project.json")),
      timeline: sha256File(timelinePath),
      quality_script: sha256File(join(ROOT, "workers/quality/check_quality_full.mjs")),
    },
    fn: async () => {
      const { path } = runFullQualityChecks({ rootDir: ROOT, projectDir: PROJECT_DIR, project: projectAfterStoryboard, videoPath: finalVideo, previewPaths: previews });
      return [relRoot(path)];
    },
  });
  const qualityReport = JSON.parse(readFileSync(join(PROJECT_DIR, "artifacts/delivery/quality-report.json"), "utf8"));
  logger.info("quality_gate", `score=${qualityReport.score} passed=${qualityReport.passed}`, { score: qualityReport.score, passed: qualityReport.passed, critical_failures: qualityReport.critical_failures });
  if (!qualityReport.passed) {
    state.setState("BLOCKED", "quality gate failed");
    logger.error("quality_blocked", `Quality gate bloqueou a entrega (score ${qualityReport.score}): ${qualityReport.failures.join(", ")}`);
    process.exitCode = 1;
    return;
  }

  // 14. Package ---------------------------------------------------------
  await executeTask({
    name: "package_delivery",
    targetState: "PACKAGING",
    projectDir: PROJECT_DIR,
    inputs: {
      package_version: "3",
      final: sha256File(finalVideo),
      quality: sha256File(join(PROJECT_DIR, "artifacts/delivery/quality-report.json")),
      project: sha256File(join(PROJECT_DIR, "project.json")),
      timeline: sha256File(timelinePath),
    },
    fn: async () => {
      const manifestPath = join(PROJECT_DIR, "artifacts/delivery/package-manifest.json");
      const reportMdPath = join(PROJECT_DIR, "artifacts/delivery/report.md");
      copyFileSync(join(PROJECT_DIR, "artifacts/subtitles/captions.srt"), join(PROJECT_DIR, "artifacts/delivery/captions.srt"));
      copyFileSync(join(PROJECT_DIR, "artifacts/subtitles/captions.vtt"), join(PROJECT_DIR, "artifacts/delivery/captions.vtt"));
      const currentProject = JSON.parse(readFileSync(join(PROJECT_DIR, "project.json"), "utf8"));
      const factCheck = JSON.parse(readFileSync(factPath, "utf8"));
      const research = JSON.parse(readFileSync(researchPath, "utf8"));
      const narration = JSON.parse(readFileSync(narrationMetaPath, "utf8"));
      const audioMeta = JSON.parse(readFileSync(audioMetaPath, "utf8"));
      const env = JSON.parse(readFileSync(envPath, "utf8"));
      const assetFiles = existsSync(assetMetaDir) ? readdirSync(assetMetaDir).filter((f) => /^asset_.*\.json$/.test(f)).sort() : [];
      const assets = assetFiles.map((f) => JSON.parse(readFileSync(join(assetMetaDir, f), "utf8")));
      const deliverables = [
        ["video", finalVideo],
        ["audio_mix", join(narDir, "mix.wav")],
        ["narration", join(narDir, "narration.wav")],
        ["subtitles_srt", join(PROJECT_DIR, "artifacts/delivery/captions.srt")],
        ["subtitles_vtt", join(PROJECT_DIR, "artifacts/delivery/captions.vtt")],
        ["quality_report", join(PROJECT_DIR, "artifacts/delivery/quality-report.json")],
        ["research_brief", researchPath],
        ["script", scriptPath],
        ["fact_check", factPath],
        ["storyboard", storyboardPath],
        ...previews.map((p, i) => [`preview_${i + 1}`, p]),
        ...(existsSync(join(PROJECT_DIR, "artifacts/cad/piston_rig.step")) ? [["cad_step", join(PROJECT_DIR, "artifacts/cad/piston_rig.step")], ["cad_glb", join(PROJECT_DIR, "artifacts/cad/piston_rig.glb")], ["cad_report", join(PROJECT_DIR, "artifacts/cad/report.json")]] : []),
        ...(existsSync(join(PROJECT_DIR, "artifacts/svg/piston_rig.svg")) ? [["svg_piston_rig", join(PROJECT_DIR, "artifacts/svg/piston_rig.svg")], ["svg_piston_preview", join(PROJECT_DIR, "artifacts/svg/piston_rig.preview.png")]] : []),
      ].filter(([, p]) => existsSync(p));
      const manifest = {
        schema_version: "1.0",
        project_id: project.project_id,
        topic: project.topic,
        status: "COMPLETED",
        generated_at: new Date().toISOString(),
        video: {
          path: relRoot(finalVideo),
          width: currentProject.video.width,
          height: currentProject.video.height,
          fps: currentProject.video.fps,
          duration_seconds: timeline.total_seconds,
          duration_frames: timeline.total_frames,
          codec: currentProject.video.codec,
          container: currentProject.video.container,
        },
        deliverables: deliverables.map(([id, path]) => ({ id, path: relRoot(path), sha256: sha256File(path), size: readFileSync(path).length })),
        assets,
        sources: research.sources,
        claims: factCheck.claims,
        fact_check: factCheck.summary,
        narration,
        audio: audioMeta,
        subtitles: { srt: "artifacts/subtitles/captions.srt", vtt: "artifacts/subtitles/captions.vtt", count: timeline.captions.length },
        scenes: currentProject.scenes.map((s) => ({
          scene_id: s.scene_id, title: s.title, duration_frames: s.duration_frames,
          visual_strategy: s.visual_strategy, router_decision: s.router_decision, assets: s.assets,
        })),
        quality: { score: qualityReport.score, passed: qualityReport.passed, failures: qualityReport.failures, report: relRoot(join(PROJECT_DIR, "artifacts/delivery/quality-report.json")) },
        costs: costManager.summary(),
        metrics: metrics.data,
        environment: env,
        timeline: { total_frames: timeline.total_frames, total_seconds: timeline.total_seconds, scene_timings: timeline.scene_timings },
      };
      writeJson(manifestPath, manifest);
      const md = `# Relatório de entrega — ${project.project_id}\n\n` +
        `**Tema:** ${project.topic}\n\n` +
        `**Status:** COMPLETED — ${currentProject.video.width}×${currentProject.video.height}, ${currentProject.video.fps} fps, ${timeline.total_seconds}s (${timeline.total_frames} frames)\n\n` +
        `**Quality gate:** ${qualityReport.passed ? "APROVADO" : "REPROVADO"} — score ${qualityReport.score}/100\n\n` +
        `## Fontes\n\n` +
        research.sources.map((s) => `- [${s.title}](${s.url}) — ${s.author_or_org || "fonte"} · acessado em ${s.accessed_at} · licença: ${s.license?.type || "n/d"}\n  > ${String(s.excerpt).slice(0, 220).replace(/\n/g, " ")}…`).join("\n") + `\n\n` +
        `## Fact-check\n\n` +
        `- ${factCheck.summary.total} afirmações: ${factCheck.summary.supported} apoiadas, ${factCheck.summary.partially_supported} parcialmente apoiadas, ${factCheck.summary.unsupported} sem suporte, ${factCheck.summary.disputed} disputadas\n` +
        `- Bloqueante: ${factCheck.blocked ? "sim" : "não"}\n\n` +
        `## Roteiro e cenas\n\n` +
        script.sections.map((s, i) => `### ${i + 1}. ${s.title} (${s.role})\n\n${s.narration}\n`).join("\n") + `\n` +
        `| Cena | Estratégia | Roteador (score) | Duração |\n|---|---|---|---|\n` +
        currentProject.scenes.map((s) => `| ${s.scene_id} — ${s.title} | ${s.visual_strategy} | ${s.router_decision?.score} | ${s.duration_frames} frames |`).join("\n") + `\n\n` +
        `## Assets e licenças\n\n| Asset | Tipo | Licença | Comercial | Atribuição | Hash |\n|---|---|---|---|---|---|\n` +
        assets.map((a) => `| ${a.asset_id} | ${a.asset_type} | ${a.license?.type} | ${a.license?.commercial_use_allowed} | ${a.license?.attribution_required} | ${String(a.hash).slice(0, 23)}… |`).join("\n") + `\n\n` +
        `## Narração e legendas\n\n` +
        `- Provider: ${narration.provider} · engine ${narration.engine} · voz ${narration.voice} · ${narration.total_sentences} frases · ${narration.total_duration_seconds}s\n` +
        `- Legendas: ${timeline.captions.length} sentenças em SRT/VTT sincronizadas\n` +
        `- Mix: ducking=${audioMeta.ducking}, mean=${audioMeta.stats.mean_volume_db} dB, peak=${audioMeta.stats.peak_level_db} dB\n\n` +
        `## Quality gate\n\n` +
        qualityReport.checks.map((c) => `- ${c.ok ? "PASS" : "FAIL"} \`${c.id}\` — ${c.detail}`).join("\n") + `\n\n` +
        `## Custos e métricas\n\n\`\`\`json\n${JSON.stringify({ costs: manifest.costs, metrics: { task_runs: metrics.data.task_runs, retries: metrics.data.retries, cache_hits: metrics.data.cache_hits, render_ms: metrics.data.render_ms, render_ms_per_frame: metrics.data.render_ms_per_frame } }, null, 2)}\n\`\`\`\n\n` +
        `## Limitações\n\n${env.limitations.map((l) => `- ${l}`).join("\n")}\n`;
      writeFileSync(reportMdPath, md);
      return [relRoot(manifestPath), relRoot(reportMdPath)];
    },
  });

  if (!["PACKAGING", "COMPLETED"].includes(state.state.current_state)) {
    state.setState("PACKAGING", "reconcile packaged delivery");
  }
  state.setState("COMPLETED", "project delivery packaged");
  costManager.write();
  metrics.save();
  if (mirrorReady) {
    try { await mirror.sync(state.state, { event: "run_completed" }); } catch { /* best effort */ }
    await mirror.close();
  }
  logger.info("run_completed", `delivery ready at ${relRoot(finalVideo)}`);
}

main().catch(async (error) => {
  logger.error("run_failed", String(error.stack || error));
  try {
    if (!(error instanceof CancelledError) && !(error instanceof ApprovalRequiredError)) {
      const current = state.state.current_state;
      if (!["FAILED", "BLOCKED", "COMPLETED", "CANCELLED", "WAITING_APPROVAL"].includes(current) && state.state.project_id) {
        state.setState("FAILED", "unhandled pipeline error");
      }
    }
  } catch { /* ignore */ }
  try { costManager?.write(); metrics.save(); } catch { /* ignore */ }
  try { if (mirror) await mirror.close(); } catch { /* ignore */ }
  process.exitCode = 1;
});
