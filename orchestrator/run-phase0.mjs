import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateCadSpec, validateMotionSpec, validateProjectSpec } from "../packages/contracts/index.mjs";
import { generateAnatomyAsset } from "../workers/anatomy/anatomy_adapter.mjs";
import { runQualityChecks } from "../workers/quality/check_quality.mjs";
import { hashDirectory, hashInput, sha256File } from "./lib/hash.mjs";
import { ProjectState } from "./lib/state.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const projectArgIndex = process.argv.indexOf("--project");
const PROJECT_REL = projectArgIndex >= 0 ? process.argv[projectArgIndex + 1] : "projects/demo-phase0";
const PROJECT_DIR = resolve(ROOT, PROJECT_REL);
const LOG_DIR = join(PROJECT_DIR, "logs");
mkdirSync(LOG_DIR, { recursive: true });
const LOG_FILE = join(LOG_DIR, "orchestrator.log");
const EVENTS_FILE = join(LOG_DIR, "events.jsonl");
const STATE_FILE = join(PROJECT_DIR, "state.json");

const CAD_IMAGE = "video-motion/cad-worker:phase0";
const CHROME = process.env.CHROME_BIN || "/usr/bin/google-chrome";

function log(level, event, message, extra = {}) {
  const entry = { ts: new Date().toISOString(), level, event, message, ...extra };
  appendFileSync(EVENTS_FILE, JSON.stringify(entry) + "\n");
  appendFileSync(LOG_FILE, `[${entry.ts}] ${level} ${event}: ${message}\n`);
  console.log(`[${level}] ${event}: ${message}`);
}

function rel(path) {
  return relative(ROOT, path);
}

function runChecked(bin, args, opts = {}) {
  const res = spawnSync(bin, args, { encoding: "utf8", timeout: 15 * 60 * 1000, maxBuffer: 64 * 1024 * 1024, ...opts });
  if (res.error) throw res.error;
  if (res.status !== 0) {
    const stderr = (res.stderr || "").trim().split("\n").slice(-20).join("\n");
    const stdout = (res.stdout || "").trim().split("\n").slice(-10).join("\n");
    throw new Error(`${bin} ${args.slice(0, 4).join(" ")} failed (exit ${res.status}): ${stderr || stdout}`);
  }
  return res;
}

function collectEnvironment() {
  const commandText = (bin, args) => {
    const res = spawnSync(bin, args, { encoding: "utf8" });
    return res.status === 0 ? (res.stdout || res.stderr).trim().split("\n")[0] : null;
  };
  const imageId = spawnSync("podman", ["image", "inspect", "--format", "{{.Id}}", CAD_IMAGE], { encoding: "utf8" });
  let remotionVersion = null;
  try {
    remotionVersion = JSON.parse(readFileSync(join(ROOT, "apps/remotion/node_modules/remotion/package.json"), "utf8")).version;
  } catch {
    remotionVersion = JSON.parse(readFileSync(join(ROOT, "apps/remotion/package.json"), "utf8")).dependencies.remotion;
  }
  let threeVersion = null;
  try {
    threeVersion = JSON.parse(readFileSync(join(ROOT, "apps/remotion/node_modules/three/package.json"), "utf8")).version;
  } catch {
    threeVersion = null;
  }
  return {
    schema_version: "1.0",
    platform: process.platform,
    versions: {
      node: process.version,
      npm: commandText("npm", ["--version"]),
      ffmpeg: commandText("ffmpeg", ["-version"]),
      chrome: commandText(CHROME, ["--version"]),
      podman: commandText("podman", ["--version"]),
      remotion: remotionVersion,
      three: threeVersion,
      build123d: "0.15.0",
      python_cad_worker: "3.12 (python:3.12-slim)",
    },
    containers: { cad_worker_image: CAD_IMAGE, cad_worker_image_id: imageId.status === 0 ? imageId.stdout.trim() : null },
    anatomy_skill: {
      path: "skills/anatomy",
      license: "MIT",
      source: "https://github.com/wheresryan22/anatomy",
      kit_hash: hashDirectory(join(ROOT, "skills/anatomy/kit")).hash,
      skill_md_hash: sha256File(join(ROOT, "skills/anatomy/SKILL.md")),
    },
    limitations: [
      "Fase 0: projeto fixture com 2 cenas e 8 s; pipeline editorial completo (pesquisa, roteiro, fact-check, narração TTS) fica para as fases seguintes.",
      "Áudio da Fase 0 é uma trilha sintética determinística gerada por FFmpeg, não narração TTS.",
      "Pi Durable não está integrado nesta entrega; o estado durável é um checkpoint JSON com idempotência e retry.",
      "Render linear local (Chromium via Remotion + FFmpeg); sem filas distribuídas nem Dashboard.",
    ],
  };
}

async function runTask(state, { name, inputs, targetState, fn, maxAttempts = 2 }) {
  const inputHash = hashInput(inputs);
  if (state.isCached(name, inputHash)) {
    log("INFO", "task_skipped", `${name} cache hit`, { task: name, input_hash: inputHash });
    return state.task(name);
  }
  state.setState(targetState, `start task ${name}`);
  let lastError = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const record = state.beginTask(name, {
      inputHash,
      idempotencyKey: `${state.state.project_id}:${name}:${inputHash.slice(0, 16)}`,
    });
    log("INFO", "task_started", `${name} attempt ${record.attempts}`, { task: name, idempotency_key: record.idempotency_key });
    try {
      const outputs = await fn();
      const completed = state.completeTask(name, outputs);
      log("INFO", "task_completed", `${name}`, { task: name, outputs: outputs.length });
      return completed;
    } catch (error) {
      lastError = error;
      state.failTask(name, error);
      log("ERROR", "task_failed", `${name} attempt ${record.attempts}: ${error.message}`, { task: name });
      if (attempt < maxAttempts) log("WARN", "task_retry", `${name} will retry`, { task: name });
    }
  }
  throw lastError;
}

function writeAssetMetadata(path, data) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(data, null, 2) + "\n");
}

function copyIfChanged(src, dst) {
  mkdirSync(dirname(dst), { recursive: true });
  if (existsSync(dst) && sha256File(src) === sha256File(dst)) return;
  copyFileSync(src, dst);
}

async function main() {
  mkdirSync(LOG_DIR, { recursive: true });
  log("INFO", "run_started", `Phase 0 pipeline for ${PROJECT_REL}`);

  const project = JSON.parse(readFileSync(join(PROJECT_DIR, "project.json"), "utf8"));
  const cadSpec = JSON.parse(readFileSync(join(PROJECT_DIR, "cad-spec.json"), "utf8"));
  const errors = [...validateProjectSpec(project), ...validateCadSpec(cadSpec)];
  for (const scene of project.scenes) {
    if (scene.motion) errors.push(...validateMotionSpec(scene.motion));
  }
  if (errors.length) throw new Error(`Contract validation failed:\n${errors.join("\n")}`);

  const totalFrames = project.scenes.reduce((sum, s) => sum + s.duration_frames, 0);
  const durationSeconds = totalFrames / project.video.fps;
  if (Math.abs(durationSeconds - project.target_duration_seconds) > 0.1) {
    throw new Error(`Scene durations (${durationSeconds}s) do not match target_duration_seconds (${project.target_duration_seconds}s)`);
  }

  const state = new ProjectState(STATE_FILE, ROOT);
  state.setProject(project.project_id);

  const envPath = join(PROJECT_DIR, "artifacts/metadata/environment.json");
  mkdirSync(dirname(envPath), { recursive: true });
  writeFileSync(envPath, JSON.stringify(collectEnvironment(), null, 2) + "\n");

  // 1. Anatomy SVG ------------------------------------------------------
  const svgTask = await runTask(state, {
    name: "generate_anatomy_svg",
    targetState: "ASSET_PRODUCTION",
    inputs: {
      topic: project.topic,
      language: project.language,
      generator: sha256File(join(ROOT, "workers/anatomy/build_svg.mjs")),
      theme: sha256File(join(ROOT, "templates/visual-themes/phase0.json")),
      kit: hashDirectory(join(ROOT, "skills/anatomy/kit")).hash,
    },
    fn: async () => {
      const result = generateAnatomyAsset({
        rootDir: ROOT,
        projectDir: PROJECT_DIR,
        project,
        inputs: {
          hash: hashInput({
            topic: project.topic,
            generator: sha256File(join(ROOT, "workers/anatomy/build_svg.mjs")),
            theme: sha256File(join(ROOT, "templates/visual-themes/phase0.json")),
          }),
        },
      });
      return result.outputs;
    },
  });
  void svgTask;

  // 2. build123d CAD ----------------------------------------------------
  const cadTask = await runTask(state, {
    name: "build_cad_model",
    targetState: "ASSET_PRODUCTION",
    maxAttempts: 1,
    inputs: {
      cad_spec: sha256File(join(PROJECT_DIR, "cad-spec.json")),
      worker_script: sha256File(join(ROOT, "workers/cad-build123d/build_model.py")),
      dockerfile: sha256File(join(ROOT, "infra/docker/cad-worker.Dockerfile")),
      image: CAD_IMAGE,
    },
    fn: async () => {
      const imageExists = spawnSync("podman", ["image", "exists", CAD_IMAGE]);
      if (imageExists.status !== 0) {
        log("INFO", "cad_image_build", `building ${CAD_IMAGE}`);
        runChecked("podman", ["build", "-t", CAD_IMAGE, "-f", "infra/docker/cad-worker.Dockerfile", "."], { cwd: ROOT });
      }
      runChecked(
        "podman",
        ["run", "--rm", "--network", "none", "-v", `${PROJECT_DIR}:/work:Z`, CAD_IMAGE, "/work/cad-spec.json", "/work"],
        { cwd: ROOT },
      );
      const cadDir = join(PROJECT_DIR, "artifacts/cad");
      const reportPath = join(cadDir, "report.json");
      const report = JSON.parse(readFileSync(reportPath, "utf8"));
      const stepPath = join(cadDir, report.files.step.path);
      const glbPath = join(cadDir, report.files.glb.path);
      report.files.step.sha256 = sha256File(stepPath);
      report.files.glb.sha256 = sha256File(glbPath);
      writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n");

      const assetPath = join(PROJECT_DIR, "artifacts/metadata/asset_piston_rig.json");
      writeAssetMetadata(assetPath, {
        schema_version: "1.0",
        asset_id: "asset_piston_rig",
        asset_type: "cad_3d",
        source_method: "generated",
        source_project: project.project_id,
        source_files: ["artifacts/cad/piston_rig.step"],
        render_files: ["artifacts/cad/piston_rig.glb"],
        units: "mm",
        license: {
          type: "generated",
          source_url: "https://build123d.readthedocs.io/",
          commercial_use_allowed: true,
          attribution_required: false,
        },
        validation: report.validation,
        provenance: {
          cad_id: cadSpec.cad_id,
          parameters: cadSpec.parameters,
          tool: report.tool,
          worker_image: CAD_IMAGE,
          input_spec_hash: `sha256:${sha256File(join(PROJECT_DIR, "cad-spec.json"))}`,
          created_at: report.generated_at,
        },
        hash: `sha256:${sha256File(glbPath)}`,
        source_hash: `sha256:${sha256File(stepPath)}`,
      });
      const provenancePath = join(PROJECT_DIR, "artifacts/metadata/provenance_cad.json");
      writeAssetMetadata(provenancePath, {
        schema_version: "1.0",
        cad_id: cadSpec.cad_id,
        parameters: cadSpec.parameters,
        components: cadSpec.components.map((c) => c.component_id),
        tool: report.tool,
        worker_image: CAD_IMAGE,
        exports: {
          step: { path: "artifacts/cad/piston_rig.step", sha256: report.files.step.sha256 },
          glb: { path: "artifacts/cad/piston_rig.glb", sha256: report.files.glb.sha256 },
        },
        validation: report.validation,
      });
      return [rel(stepPath), rel(glbPath), rel(reportPath), rel(assetPath), rel(provenancePath)];
    },
  });
  void cadTask;

  // 3. Deterministic audio bed -----------------------------------------
  const audioTask = await runTask(state, {
    name: "generate_audio",
    targetState: "ASSET_PRODUCTION",
    inputs: { duration_seconds: durationSeconds, sample_rate: 48000, generator: "ffmpeg-sine-bed-v2" },
    fn: async () => {
      const audioDir = join(PROJECT_DIR, "artifacts/audio");
      mkdirSync(audioDir, { recursive: true });
      const wavPath = join(audioDir, "bed.wav");
      const d = durationSeconds.toFixed(3);
      const fadeOutStart = Math.max(0, durationSeconds - 1).toFixed(3);
      try {
        rmSync(wavPath, { force: true });
        runChecked("ffmpeg", [
          "-y", "-v", "error",
          "-f", "lavfi", "-i", `sine=frequency=220:sample_rate=48000:duration=${d}`,
          "-f", "lavfi", "-i", `sine=frequency=330:sample_rate=48000:duration=${d}`,
          "-filter_complex",
          `[0:a]volume=0.42[a0];[1:a]volume=0.28[a1];[a0][a1]amix=inputs=2:normalize=0,afade=t=in:st=0:d=0.8,afade=t=out:st=${fadeOutStart}:d=1,volume=0.7`,
          "-ac", "2", "-ar", "48000", "-c:a", "pcm_s16le", wavPath,
        ]);
      } catch (error) {
        throw new Error(`Audio generation failed: ${error.message}`);
      }
      const assetPath = join(PROJECT_DIR, "artifacts/metadata/asset_audio.json");
      writeAssetMetadata(assetPath, {
        schema_version: "1.0",
        asset_id: "asset_audio_bed",
        asset_type: "audio",
        source_method: "generated",
        source_project: project.project_id,
        source_files: [],
        render_files: ["artifacts/audio/bed.wav"],
        units: "s",
        license: { type: "generated", source_url: null, commercial_use_allowed: true, attribution_required: false },
        validation: { audio_generated: true, duration_seconds: durationSeconds, provider: "ffmpeg-sine-synthesis" },
        hash: `sha256:${sha256File(wavPath)}`,
      });
      return [rel(wavPath), rel(assetPath)];
    },
  });
  void audioTask;

  // 4. Prepare Remotion inputs -----------------------------------------
  const previews = [join(PROJECT_DIR, "artifacts/previews/scene_001.png"), join(PROJECT_DIR, "artifacts/previews/scene_002.png")];
  const rawVideo = join(PROJECT_DIR, "artifacts/renders/phase0_raw.mp4");
  const finalVideo = join(PROJECT_DIR, "artifacts/delivery/phase0-test.mp4");

  const remotionAppDir = join(ROOT, "apps/remotion");
  const remotionSourceHash = () => ({
    src: hashDirectory(join(remotionAppDir, "src")).hash,
    public_assets: hashInput({
      svg: sha256File(join(remotionAppDir, "public/assets/svg/piston_rig.svg")),
      glb: sha256File(join(remotionAppDir, "public/assets/cad/piston_rig.glb")),
      audio: sha256File(join(remotionAppDir, "public/assets/audio/bed.wav")),
    }),
    package_json: sha256File(join(remotionAppDir, "package.json")),
    lock: sha256File(join(remotionAppDir, "package-lock.json")),
    config: sha256File(join(remotionAppDir, "remotion.config.ts")),
  });

  await runTask(state, {
    name: "prepare_scene_assets",
    targetState: "ASSET_PRODUCTION",
    inputs: {
      project: sha256File(join(PROJECT_DIR, "project.json")),
      svg: sha256File(join(PROJECT_DIR, "artifacts/svg/piston_rig.svg")),
      glb: sha256File(join(PROJECT_DIR, "artifacts/cad/piston_rig.glb")),
      audio: sha256File(join(PROJECT_DIR, "artifacts/audio/bed.wav")),
    },
    fn: async () => {
      const targets = [
        [join(PROJECT_DIR, "artifacts/svg/piston_rig.svg"), join(remotionAppDir, "public/assets/svg/piston_rig.svg")],
        [join(PROJECT_DIR, "artifacts/cad/piston_rig.glb"), join(remotionAppDir, "public/assets/cad/piston_rig.glb")],
        [join(PROJECT_DIR, "artifacts/audio/bed.wav"), join(remotionAppDir, "public/assets/audio/bed.wav")],
        [join(PROJECT_DIR, "project.json"), join(remotionAppDir, "src/generated/project.json")],
      ];
      for (const [src, dst] of targets) copyIfChanged(src, dst);
      return targets.map(([, dst]) => rel(dst));
    },
  });

  // 5. Scene previews ---------------------------------------------------
  await runTask(state, {
    name: "render_scene_previews",
    targetState: "SCENE_RENDERING",
    maxAttempts: 1,
    inputs: { remotion: remotionSourceHash(), frames: [60, 180], chrome: CHROME },
    fn: async () => {
      const remotionBin = join(remotionAppDir, "node_modules/.bin/remotion");
      mkdirSync(dirname(previews[0]), { recursive: true });
      for (const [index, frame] of [60, 180].entries()) {
        rmSync(previews[index], { force: true });
        try {
          runChecked(
            remotionBin,
            [
              "still", "src/index.tsx", "Phase0Test", previews[index],
              `--frame=${frame}`,
              `--browser-executable=${CHROME}`,
              "--gl=angle",
              "--log=error",
            ],
            { cwd: remotionAppDir, env: { ...process.env, REMOTION_BROWSER_EXECUTABLE: CHROME } },
          );
        } catch (error) {
          throw new Error(`Remotion still frame ${frame} failed: ${error.message}`);
        }
      }
      return previews.map(rel);
    },
  });

  // 6. Video render -----------------------------------------------------
  const renderMetadataPath = join(PROJECT_DIR, "artifacts/metadata/render.json");
  await runTask(state, {
    name: "render_video",
    targetState: "EDITING",
    maxAttempts: 1,
    inputs: {
      remotion: remotionSourceHash(),
      previews: previews.map((p) => sha256File(p)),
      render_args: ["render", "Phase0Test", "h264", "aac", "192k", "crf=18", "concurrency=2", "gl=swangle"],
    },
    fn: async () => {
      const remotionBin = join(remotionAppDir, "node_modules/.bin/remotion");
      mkdirSync(dirname(rawVideo), { recursive: true });
      mkdirSync(dirname(finalVideo), { recursive: true });
      rmSync(rawVideo, { force: true });
      rmSync(finalVideo, { force: true });
      try {
        runChecked(
          remotionBin,
          [
            "render", "src/index.tsx", "Phase0Test", rawVideo,
            "--codec=h264",
            "--audio-codec=aac",
            "--audio-bitrate=192k",
            "--crf=18",
            "--concurrency=4",
            "--image-format=jpeg",
            "--jpeg-quality=80",
            `--browser-executable=${CHROME}`,
            "--gl=angle",
            "--log=error",
          ],
          { cwd: remotionAppDir, env: { ...process.env, REMOTION_BROWSER_EXECUTABLE: CHROME } },
        );
      } catch (error) {
        throw new Error(`Remotion render failed: ${error.message}`);
      }
      if (!existsSync(rawVideo)) throw new Error("Remotion did not produce raw video");

      runChecked("ffmpeg", [
        "-y", "-v", "error", "-i", rawVideo,
        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
        "-movflags", "+faststart", finalVideo,
      ]);
      if (!existsSync(finalVideo)) throw new Error("FFmpeg did not produce final video");

      writeAssetMetadata(renderMetadataPath, {
        schema_version: "1.0",
        composition: "Phase0Test",
        width: project.video.width,
        height: project.video.height,
        fps: project.video.fps,
        duration_frames: totalFrames,
        duration_seconds: durationSeconds,
        renderer: "Remotion",
        remotion_version: "4.0.552",
        three_version: "0.188.0",
        chromium: CHROME,
        gl: "angle",
        codec: "h264",
        audio_codec: "aac",
        post_processed_by: "FFmpeg (copy video, AAC 192k, faststart)",
        raw: { path: rel(rawVideo), sha256: sha256File(rawVideo) },
        final: { path: rel(finalVideo), sha256: sha256File(finalVideo) },
        previews: previews.map((p) => ({ path: rel(p), sha256: sha256File(p) })),
        created_at: new Date().toISOString(),
      });
      return [rel(rawVideo), rel(finalVideo), rel(renderMetadataPath)];
    },
  });

  // 7. Quality gate -----------------------------------------------------
  const qcTask = await runTask(state, {
    name: "run_quality_checks",
    targetState: "QUALITY_CHECK",
    maxAttempts: 1,
    inputs: {
      final: sha256File(finalVideo),
      previews: previews.map((p) => sha256File(p)),
      svg: sha256File(join(PROJECT_DIR, "artifacts/svg/piston_rig.svg")),
      cad_report: sha256File(join(PROJECT_DIR, "artifacts/cad/report.json")),
      project: sha256File(join(PROJECT_DIR, "project.json")),
      quality_script: sha256File(join(ROOT, "workers/quality/check_quality.mjs")),
    },
    fn: async () => {
      const { path } = runQualityChecks({ rootDir: ROOT, projectDir: PROJECT_DIR, project, videoPath: finalVideo, previewPaths: previews });
      return [rel(path)];
    },
  });
  void qcTask;
  const qualityReport = JSON.parse(readFileSync(join(PROJECT_DIR, "artifacts/delivery/quality-report.json"), "utf8"));
  log("INFO", "quality_gate", `score=${qualityReport.score} passed=${qualityReport.passed}`, {
    score: qualityReport.score,
    passed: qualityReport.passed,
    critical_failures: qualityReport.critical_failures,
  });
  if (!qualityReport.passed) {
    state.setState("BLOCKED", "quality gate failed");
    log("ERROR", "quality_blocked", `Quality gate blocked delivery (score ${qualityReport.score}, failures ${qualityReport.failures.join(",")})`);
    process.exitCode = 1;
    return;
  }

  // 8. Package delivery -------------------------------------------------
  await runTask(state, {
    name: "package_delivery",
    targetState: "PACKAGING",
    inputs: {
      final: sha256File(finalVideo),
      quality_report: sha256File(join(PROJECT_DIR, "artifacts/delivery/quality-report.json")),
      svg: sha256File(join(PROJECT_DIR, "artifacts/svg/piston_rig.svg")),
      cad_report: sha256File(join(PROJECT_DIR, "artifacts/cad/report.json")),
      environment: sha256File(envPath),
    },
    fn: async () => {
      const manifestPath = join(PROJECT_DIR, "artifacts/delivery/package-manifest.json");
      const reportMdPath = join(PROJECT_DIR, "artifacts/delivery/report.md");
      const cadReport = JSON.parse(readFileSync(join(PROJECT_DIR, "artifacts/cad/report.json"), "utf8"));
      const assetSvg = JSON.parse(readFileSync(join(PROJECT_DIR, "artifacts/metadata/asset_piston_svg.json"), "utf8"));
      const assetCad = JSON.parse(readFileSync(join(PROJECT_DIR, "artifacts/metadata/asset_piston_rig.json"), "utf8"));
      const assetAudio = JSON.parse(readFileSync(join(PROJECT_DIR, "artifacts/metadata/asset_audio.json"), "utf8"));
      const env = JSON.parse(readFileSync(envPath, "utf8"));
      const files = [
        ["video", finalVideo],
        ["svg", join(PROJECT_DIR, "artifacts/svg/piston_rig.svg")],
        ["svg_preview", join(PROJECT_DIR, "artifacts/svg/piston_rig.preview.png")],
        ["cad_step", join(PROJECT_DIR, "artifacts/cad/piston_rig.step")],
        ["cad_glb", join(PROJECT_DIR, "artifacts/cad/piston_rig.glb")],
        ["preview_scene_001", previews[0]],
        ["preview_scene_002", previews[1]],
        ["audio_bed", join(PROJECT_DIR, "artifacts/audio/bed.wav")],
        ["quality_report", join(PROJECT_DIR, "artifacts/delivery/quality-report.json")],
      ];
      const manifest = {
        schema_version: "1.0",
        project_id: project.project_id,
        topic: project.topic,
        status: "COMPLETED",
        generated_at: new Date().toISOString(),
        video: {
          path: rel(finalVideo),
          width: project.video.width,
          height: project.video.height,
          fps: project.video.fps,
          duration_seconds: durationSeconds,
          codec: project.video.codec,
          container: project.video.container,
        },
        deliverables: files.map(([id, path]) => ({ id, path: rel(path), sha256: sha256File(path), size: readFileSync(path).length })),
        assets: [assetSvg, assetCad, assetAudio].map((a) => ({
          asset_id: a.asset_id,
          asset_type: a.asset_type,
          license: a.license,
          validation: a.validation,
          hash: a.hash,
          metadata: rel(join(PROJECT_DIR, `artifacts/metadata/asset_${a.asset_id.replace("asset_", "")}.json`)),
        })),
        sources: [
          {
            name: "Anatomy skill (MIT)",
            url: "https://github.com/wheresryan22/anatomy",
            used_for: "SVG isométrico técnico",
            license: "MIT",
            attribution_required: false,
          },
          {
            name: "build123d 0.15.0 / OpenCascade",
            url: "https://build123d.readthedocs.io/",
            used_for: "Modelo CAD paramétrico STEP/GLB",
            license: "Apache-2.0 (biblioteca)",
            attribution_required: false,
          },
          {
            name: "Remotion + @remotion/three + Three.js",
            url: "https://www.remotion.dev/docs/three",
            used_for: "Composição da timeline e cena 3D sincronizada por frame",
            license: "Remotion License / MIT (Three.js)",
            attribution_required: false,
          },
          {
            name: "FFmpeg",
            url: "https://ffmpeg.org/",
            used_for: "Trilha sintética, mux e pós-processamento MP4",
            license: "LGPL/GPL (ferramenta)",
            attribution_required: false,
          },
        ],
        quality: {
          score: qualityReport.score,
          passed: qualityReport.passed,
          failures: qualityReport.failures,
          report: rel(join(PROJECT_DIR, "artifacts/delivery/quality-report.json")),
        },
        environment: {
          versions: env.versions,
          containers: env.containers,
          limitations: env.limitations,
        },
        cad_summary: {
          cad_id: cadReport.cad_id,
          units: cadReport.units,
          components: Object.keys(cadReport.components),
          assembly_bbox_mm: cadReport.assembly.bbox_mm,
          validation: cadReport.validation,
          frame0: cadReport.frame0,
        },
        scenes: project.scenes.map((scene) => ({
          scene_id: scene.scene_id,
          title: scene.title,
          duration_frames: scene.duration_frames,
          visual_strategy: scene.visual_strategy,
          assets: scene.assets,
        })),
      };
      writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");

      const md = `# Relatório de entrega — ${project.project_id}\n\n` +
        `**Tema:** ${project.topic}\n\n` +
        `**Status:** COMPLETED (${project.video.width}×${project.video.height}, ${project.video.fps} fps, ${durationSeconds}s)\n\n` +
        `**Quality gate:** ${qualityReport.passed ? "APROVADO" : "REPROVADO"} — score ${qualityReport.score}/100\n\n` +
        `## Cenas\n\n` +
        project.scenes.map((s) => `- \`${s.scene_id}\` — ${s.title} (${s.duration_frames} frames, ${s.visual_strategy})`).join("\n") +
        `\n\n## Assets, fontes e licenças\n\n` +
        `| Asset | Tipo | Licença | Uso comercial | Atribuição | Validação | Hash |\n|---|---|---|---|---|---|---|\n` +
        `| ${assetSvg.asset_id} | ${assetSvg.asset_type} | ${assetSvg.license.type} | ${assetSvg.license.commercial_use_allowed} | ${assetSvg.license.attribution_required} | SVG XML + viewBox + preview | ${assetSvg.hash.slice(0, 23)}… |\n` +
        `| ${assetCad.asset_id} | ${assetCad.asset_type} | ${assetCad.license.type} | ${assetCad.license.commercial_use_allowed} | ${assetCad.license.attribution_required} | STEP/GLB + geometria + nós | ${assetCad.hash.slice(0, 23)}… |\n` +
        `| ${assetAudio.asset_id} | ${assetAudio.asset_type} | ${assetAudio.license.type} | ${assetAudio.license.commercial_use_allowed} | ${assetAudio.license.attribution_required} | WAV sintético | ${assetAudio.hash.slice(0, 23)}… |\n\n` +
        `Fontes técnicas: Anatomy (https://github.com/wheresryan22/anatomy, MIT), build123d (https://build123d.readthedocs.io/), Remotion + Three.js (https://www.remotion.dev/docs/three), FFmpeg (https://ffmpeg.org/).\n\n` +
        `## Validações do quality gate\n\n` +
        qualityReport.checks.map((c) => `- ${c.ok ? "PASS" : "FAIL"} \`${c.id}\` — ${c.detail}`).join("\n") +
        `\n\n## Versões\n\n\`\`\`json\n${JSON.stringify(env.versions, null, 2)}\n\`\`\`\n\n` +
        `## Limitações da Fase 0\n\n` +
        env.limitations.map((l) => `- ${l}`).join("\n") + "\n";
      writeFileSync(reportMdPath, md);
      return [rel(manifestPath), rel(reportMdPath)];
    },
  });

  state.setState("COMPLETED", "phase0 delivery packaged");
  log("INFO", "run_completed", `delivery ready at ${rel(finalVideo)}`);
}

main().catch((error) => {
  log("ERROR", "run_failed", String(error.stack || error));
  try {
    const state = new ProjectState(STATE_FILE, ROOT);
    const current = state.state.current_state;
    if (!["FAILED", "BLOCKED", "COMPLETED", "CANCELLED"].includes(current) && state.state.project_id) {
      state.setState("FAILED", "unhandled pipeline error");
    }
  } catch {
    // ignore state update failure
  }
  process.exitCode = 1;
});
