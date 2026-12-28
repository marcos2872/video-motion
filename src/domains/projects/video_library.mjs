import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { listVideoDirs, videoSummary } from "./markdown.mjs";

const SAFE_ID = /^[a-zA-Z0-9][a-zA-Z0-9_-]{1,63}$/;

export function assertVideoId(id) {
  if (!SAFE_ID.test(String(id || ""))) throw new Error(`video_id inválido: ${id}`);
  return id;
}

export function videoDirFor(rootDir, id) {
  assertVideoId(id);
  const dir = join(rootDir, "videos", id);
  if (!existsSync(join(dir, "project.json"))) throw new Error(`Vídeo não encontrado em videos/: ${id}`);
  return dir;
}

export function listVideos(rootDir) {
  return listVideoDirs(join(rootDir, "videos")).map((id) => videoSummary(join(rootDir, "videos"), id));
}

export function videoStatus(rootDir, id) {
  const dir = videoDirFor(rootDir, id);
  const summary = videoSummary(join(rootDir, "videos"), id);
  let state = null;
  try { state = JSON.parse(readFileSync(join(dir, "meta/state.json"), "utf8")); } catch { /* fresh */ }
  const tasks = Object.fromEntries(Object.entries(state?.tasks || {}).map(([name, t]) => [name, { status: t.status, attempts: t.attempts, duration_ms: t.duration_ms }]));
  const files = {
    research_md: existsSync(join(dir, "research.md")),
    script_md: existsSync(join(dir, "script.md")),
    fact_check_md: existsSync(join(dir, "fact-check.md")),
    beats_md: existsSync(join(dir, "beats.md")),
    storyboard_md: existsSync(join(dir, "storyboard.md")),
    audio_mix: existsSync(join(dir, "audio/mix.wav")),
    captions_srt: existsSync(join(dir, "audio/captions.srt")),
    frames: existsSync(join(dir, "frames")) ? readdirSync(join(dir, "frames")).filter((f) => f.endsWith(".png")).length : 0,
    video: existsSync(join(dir, "video.mp4")),
    quality_md: existsSync(join(dir, "quality.md")),
  };
  return { ...summary, state: state?.current_state || summary.status, tasks, files };
}

function filesForVideo(dir) {
  const files = ["README.md", "research.md", "script.md", "fact-check.md", "beats.md", "storyboard.md", "quality.md", "project.json"];
  const sourcesDir = join(dir, "sources");
  if (existsSync(sourcesDir)) {
    for (const f of readdirSync(sourcesDir).filter((x) => x.endsWith(".txt") || x.endsWith(".md")).sort()) files.push(join("sources", f));
  }
  return files.map((rel) => ({ rel, abs: join(dir, rel) })).filter((f) => existsSync(f.abs));
}

function normalize(text) {
  return String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function termsOf(query) {
  const stop = new Set(["a", "o", "as", "os", "de", "da", "do", "das", "dos", "e", "ou", "que", "como", "para", "por", "com", "um", "uma", "sobre", "no", "na"]);
  return [...new Set(normalize(query).split(/[^a-z0-9]+/).filter((t) => t.length >= 2 && !stop.has(t)))];
}

export function searchVideos(rootDir, query, { limit = 8 } = {}) {
  const terms = termsOf(query);
  if (!terms.length) return { query, terms, results: [] };
  const root = join(rootDir, "videos");
  const results = [];
  for (const id of listVideoDirs(root)) {
    const dir = join(root, id);
    const summary = videoSummary(root, id);
    for (const file of filesForVideo(dir)) {
      const text = readFileSync(file.abs, "utf8");
      const norm = normalize(text);
      let score = 0;
      const matched = [];
      for (const term of terms) {
        const count = norm.split(term).length - 1;
        if (count > 0) {
          score += Math.min(6, count) + (normalize(summary.topic).includes(term) ? 4 : 0);
          matched.push(term);
        }
      }
      if (!score) continue;
      const first = norm.indexOf(matched[0]);
      const start = Math.max(0, first - 180);
      const snippet = text.slice(start, start + 520).replace(/\s+/g, " ").trim();
      results.push({
        video_id: id,
        topic: summary.topic,
        path: `videos/${id}/${file.rel}`,
        score,
        matched_terms: matched,
        snippet,
      });
    }
  }
  results.sort((a, b) => b.score - a.score || a.video_id.localeCompare(b.video_id) || a.path.localeCompare(b.path));
  const perVideo = new Map();
  const varied = results.filter((r) => {
    const count = perVideo.get(r.video_id) || 0;
    if (count >= 3) return false;
    perVideo.set(r.video_id, count + 1);
    return true;
  });
  return { query, terms, results: varied.slice(0, limit) };
}
