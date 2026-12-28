import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { splitSentences } from "../../orchestrator/lib/editorial.mjs";
import { loadDotEnv } from "../../orchestrator/lib/env.mjs";
import { getBosonConfig, synthesizeWithBoson } from "../tts/boson_tts.mjs";

const TTS_IMAGE = "video-motion/tts-worker:phase1";

function run(bin, args, opts = {}) {
  const res = spawnSync(bin, args, { encoding: "utf8", timeout: 10 * 60 * 1000, maxBuffer: 64 * 1024 * 1024, ...opts });
  if (res.error) throw res.error;
  if (res.status !== 0) {
    throw new Error(`${bin} failed (exit ${res.status}): ${(res.stderr || res.stdout || "").trim().split("\n").slice(-12).join("\n")}`);
  }
  return res;
}

export async function runTts({ rootDir, projectDir, script, voice = undefined, speed = 150, provider = undefined, logger = { info: () => {}, warn: () => {} } }) {
  loadDotEnv(rootDir);
  const chosen = provider || process.env.TTS_PROVIDER || "auto";
  const narDir = join(projectDir, "artifacts/narration");
  const sentencesDir = join(narDir, "sentences");
  mkdirSync(narDir, { recursive: true });
  rmSync(sentencesDir, { recursive: true, force: true });
  mkdirSync(sentencesDir, { recursive: true });

  let fallbackReason = null;
  const bosonConfig = getBosonConfig(process.env);
  if (chosen === "auto" || chosen === "boson") {
    if (!bosonConfig) {
      if (chosen === "boson") throw new Error("Boson TTS não configurado: defina BOSON_AI_URL/BOSON_AI_KEY no .env");
    } else {
      try {
        const config = { ...bosonConfig, voice: voice || bosonConfig.voice };
        const { timings, cost } = await synthesizeWithBoson({ script, outDir: sentencesDir, config, logger });
        timings.fallback_reason = null;
        writeFileSync(join(sentencesDir, "timings.json"), JSON.stringify(timings, null, 2) + "\n");
        return { jobPath: null, timings, cost, costCurrency: "USD", provider: "boson-higgs-tts", fallbackReason: null, sentencesDir };
      } catch (error) {
        if (chosen === "boson" && process.env.TTS_ALLOW_FALLBACK === "false") throw error;
        fallbackReason = error.message;
        logger.warn?.("tts_boson_fallback", `Boson TTS falhou; usando espeak-ng offline: ${error.message}`);
        rmSync(sentencesDir, { recursive: true, force: true });
        mkdirSync(sentencesDir, { recursive: true });
      }
    }
  }

  const jobPath = join(narDir, "tts-job.json");
  const job = {
    schema_version: "1.0",
    language: script.language || "pt-BR",
    voice: voice || "pt-br",
    speed,
    sections: script.sections.map((section) => ({
      section_id: section.id,
      sentences: splitSentences(section.narration).map((text) => ({ text })),
    })),
  };
  writeFileSync(jobPath, JSON.stringify(job, null, 2) + "\n");
  if (spawnSync("podman", ["image", "exists", TTS_IMAGE]).status !== 0) {
    logger.info?.("tts_image_build", `building ${TTS_IMAGE}`);
    run("podman", ["build", "-t", TTS_IMAGE, "-f", "infra/docker/tts-worker.Dockerfile", "."], { cwd: rootDir });
  }
  run("podman", [
    "run", "--rm", "--network", "none",
    "-v", `${projectDir}:/work:Z`,
    TTS_IMAGE,
    "/work/artifacts/narration/tts-job.json",
    "/work/artifacts/narration/sentences",
  ], { cwd: rootDir });
  const timings = JSON.parse(readFileSync(join(sentencesDir, "timings.json"), "utf8"));
  timings.fallback_reason = fallbackReason;
  writeFileSync(join(sentencesDir, "timings.json"), JSON.stringify(timings, null, 2) + "\n");
  return { jobPath, timings, cost: 0, costCurrency: "USD", provider: "espeak-ng-container", fallbackReason, sentencesDir };
}

export function alignTimeline({ project, script, tts }) {
  const fps = project.video.fps;
  const leadIn = 0.45;
  const sentenceGap = 0.16;
  const tail = 0.55;
  const minSceneSeconds = 2.4;
  const totalTtsSentences = tts.sections.reduce((sum, s) => sum + s.sentences.length, 0);
  const scenes = [];
  const sentenceTimeline = [];
  let sceneStart = 0;
  let capIndex = 0;

  script.sections.forEach((section, index) => {
    const timingSection = tts.sections.find((s) => s.section_id === section.id) || tts.sections[index];
    if (!timingSection) throw new Error(`Missing TTS timing for section ${section.id}`);
    let cursor = sceneStart + leadIn;
    const sectionSentences = [];
    for (const sentence of timingSection.sentences) {
      const start = cursor;
      const end = start + sentence.duration_seconds;
      sentenceTimeline.push({
        index: capIndex++,
        scene_id: project.scenes[index]?.scene_id || `scene_${String(index + 1).padStart(3, "0")}`,
        section_id: section.id,
        text: sentence.text,
        file: sentence.file,
        start_seconds: Number(start.toFixed(4)),
        end_seconds: Number(end.toFixed(4)),
        duration_seconds: sentence.duration_seconds,
      });
      sectionSentences.push({ text: sentence.text, start_seconds: Number(start.toFixed(4)), end_seconds: Number(end.toFixed(4)) });
      cursor = end + sentenceGap;
    }
    if (!sectionSentences.length) throw new Error(`No sentences synthesized for section ${section.id}`);
    const speechEnd = sectionSentences[sectionSentences.length - 1].end_seconds;
    const rawDuration = speechEnd - sceneStart + tail;
    const durationFrames = Math.max(Math.ceil(minSceneSeconds * fps), Math.ceil(rawDuration * fps));
    const durationSeconds = Number((durationFrames / fps).toFixed(4));
    const scene = {
      ...(project.scenes[index] || {}),
      schema_version: "1.0",
      scene_id: project.scenes[index]?.scene_id || `scene_${String(index + 1).padStart(3, "0")}`,
      duration_frames: durationFrames,
      narration_start_seconds: Number(sectionSentences[0].start_seconds.toFixed(3)),
      narration_end_seconds: Number(speechEnd.toFixed(3)),
      narration_sentences_timed: sectionSentences,
    };
    if (scene.motion && Object.keys(scene.motion).length) {
      scene.motion = { ...scene.motion, duration_frames: durationFrames, fps };
    }
    scenes.push(scene);
    sceneStart += durationSeconds;
  });

  const totalFrames = scenes.reduce((sum, s) => sum + s.duration_frames, 0);
  const totalSeconds = Number((totalFrames / fps).toFixed(4));
  const sceneTimings = [];
  let frameCursor = 0;
  for (const scene of scenes) {
    sceneTimings.push({
      scene_id: scene.scene_id,
      start_frame: frameCursor,
      end_frame: frameCursor + scene.duration_frames,
      start_seconds: Number((frameCursor / fps).toFixed(4)),
      end_seconds: Number(((frameCursor + scene.duration_frames) / fps).toFixed(4)),
      duration_frames: scene.duration_frames,
      duration_seconds: Number((scene.duration_frames / fps).toFixed(4)),
    });
    frameCursor += scene.duration_frames;
  }
  const captions = sentenceTimeline.map((s) => ({
    index: s.index,
    scene_id: s.scene_id,
    text: s.text,
    start_seconds: s.start_seconds,
    end_seconds: s.end_seconds,
  }));
  return {
    scenes,
    totalFrames,
    totalSeconds,
    captionCount: captions.length,
    sentenceTimeline,
    captions,
    sceneTimings,
    sentenceCount: totalTtsSentences,
  };
}

function wrapText(text, maxChars = 42) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let current = "";
  for (const word of words) {
    if (!current) current = word;
    else if (current.length + 1 + word.length <= maxChars) current += ` ${word}`;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [String(text)];
}

function srtTime(seconds) {
  const ms = Math.max(0, Math.round(seconds * 1000));
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const rem = ms % 1000;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(rem).padStart(3, "0")}`;
}

function vttTime(seconds) {
  return srtTime(seconds).replace(",", ".");
}

export function writeSubtitles({ projectDir, captions, totalSeconds }) {
  const dir = join(projectDir, "artifacts/subtitles");
  mkdirSync(dir, { recursive: true });
  const srtBlocks = captions.map((c, i) => `${i + 1}\n${srtTime(c.start_seconds)} --> ${srtTime(c.end_seconds)}\n${wrapText(c.text).join("\n")}\n`);
  const vttBlocks = captions.map((c, i) => `${i + 1}\n${vttTime(c.start_seconds)} --> ${vttTime(c.end_seconds)}\n${wrapText(c.text).join("\n")}\n`);
  const srtPath = join(dir, "captions.srt");
  const vttPath = join(dir, "captions.vtt");
  writeFileSync(srtPath, srtBlocks.join("\n"));
  writeFileSync(vttPath, `WEBVTT\n\n${vttBlocks.join("\n")}`);
  const jsonPath = join(dir, "captions.json");
  writeFileSync(jsonPath, JSON.stringify({ schema_version: "1.0", language: "pt-BR", total_seconds: totalSeconds, captions }, null, 2) + "\n");
  return { srtPath, vttPath, jsonPath };
}

export function assembleAudio({ projectDir, sentenceTimeline, totalSeconds }) {
  const narDir = join(projectDir, "artifacts/narration");
  mkdirSync(narDir, { recursive: true });
  const narrationPath = join(narDir, "narration.wav");
  const musicPath = join(narDir, "music.wav");
  const mixPath = join(narDir, "mix.wav");
  const sentencesDir = join(narDir, "sentences");

  // 1. aligned narration: delay each sentence WAV to its absolute start
  const args = ["-y", "-v", "error"];
  for (const s of sentenceTimeline) args.push("-i", join(sentencesDir, s.file));
  const chains = [];
  const labels = [];
  sentenceTimeline.forEach((s, i) => {
    const ms = Math.round(s.start_seconds * 1000);
    chains.push(`[${i}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay=${ms}|${ms}[a${i}]`);
    labels.push(`[a${i}]`);
  });
  chains.push(
    `${labels.join("")}amix=inputs=${sentenceTimeline.length}:normalize=0:dropout_transition=0,apad=whole_dur=${totalSeconds},atrim=0:${totalSeconds}[out]`,
  );
  args.push("-filter_complex", chains.join(";"), "-map", "[out]", "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", "-t", String(totalSeconds), narrationPath);
  run("ffmpeg", args);

  // 2. deterministic ambient music bed
  const musicExpr = "0.045*(sin(2*PI*220*t)+0.6*sin(2*PI*277.18*t)+0.45*sin(2*PI*329.63*t)+0.25*sin(2*PI*440*t))*(0.72+0.28*sin(2*PI*0.08*t))";
  run("ffmpeg", [
    "-y", "-v", "error", "-f", "lavfi", "-i", `aevalsrc=${musicExpr}:s=48000:d=${totalSeconds}`,
    "-ac", "2", "-ar", "48000", "-c:a", "pcm_s16le", "-t", String(totalSeconds), musicPath,
  ]);

  // 3. mix with sidechain ducking + limiter + loudness normalization
  run("ffmpeg", [
    "-y", "-v", "error", "-i", narrationPath, "-i", musicPath,
    "-filter_complex",
    "[1:a]volume=0.9[m];[0:a]asplit=2[narr][key];[m][key]sidechaincompress=threshold=0.03:ratio=5:attack=15:release=300[duck];[narr][duck]amix=inputs=2:normalize=0,alimiter=limit=0.92,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[out]",
    "-map", "[out]", "-ac", "2", "-ar", "48000", "-c:a", "pcm_s16le", "-t", String(totalSeconds), mixPath,
  ]);
  return { narrationPath, musicPath, mixPath };
}

export function audioStats(file) {
  const vol = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "volumedetect", "-f", "null", "-"]);
  const mean = vol.stderr.match(/mean_volume:\s*(-?[\d.]+)\s*dB/);
  const max = vol.stderr.match(/max_volume:\s*(-?[\d.]+)\s*dB/);
  const info = run("ffmpeg", ["-hide_banner", "-i", file, "-f", "null", "-"]);
  const dur = info.stderr.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  const duration = dur ? Number(dur[1]) * 3600 + Number(dur[2]) * 60 + Number(dur[3]) : null;
  const astats = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "astats=metadata=1:reset=0", "-f", "null", "-"]);
  const peak = astats.stderr.match(/Peak level dB:\s*(-?[\d.]+)/);
  const flat = astats.stderr.match(/Flat factor:\s*([\d.]+)/);
  return {
    duration_seconds: duration,
    mean_volume_db: mean ? Number(mean[1]) : null,
    max_volume_db: max ? Number(max[1]) : null,
    peak_level_db: peak ? Number(peak[1]) : null,
    flat_factor: flat ? Number(flat[1]) : null,
  };
}

export function relativeTo(projectDir, path) {
  return relative(projectDir, path);
}
