import { spawn } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { basename, dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createProject } from "../../orchestrator/create_project.mjs";
import { normalizeVisualMode } from "../../packages/contracts/index.mjs";
import { loadDotEnv } from "../../orchestrator/lib/env.mjs";
import { readEvents } from "../../orchestrator/lib/runner.mjs";
import { ProjectState } from "../../orchestrator/lib/state.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const ROOT_DIR = ROOT;
const DASHBOARD = join(ROOT, "apps/dashboard/index.html");
loadDotEnv(ROOT_DIR);

const API_TOKEN = process.env.API_TOKEN || "";
const running = new Map();

function projectsRoot() {
  return process.env.PROJECTS_DIR ? resolve(process.env.PROJECTS_DIR) : join(ROOT_DIR, "projects");
}

function json(res, status, data) {
  const body = JSON.stringify(data, null, 2);
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(body);
}

function readJsonIf(file) {
  try { return JSON.parse(readFileSync(file, "utf8")); } catch { return null; }
}

function projectWasExecuted(dir) {
  if (existsSync(join(dir, "artifacts"))) return true;
  const state = readJsonIf(join(dir, "state.json"));
  return Object.keys(state?.tasks || {}).length > 0;
}

function deleteProjectData(id, dir) {
  const removedAssets = [];
  const publicAssetsDir = join(ROOT_DIR, "apps/remotion/public/assets", id);
  if (existsSync(publicAssetsDir)) rmSync(publicAssetsDir, { recursive: true, force: true });
  const indexPath = join(ROOT_DIR, "asset-library/index.json");
  if (existsSync(indexPath)) {
    const parsed = readJsonIf(indexPath);
    if (parsed && parsed.assets) {
      let changed = false;
      for (const [assetId, meta] of Object.entries(parsed.assets)) {
        if (meta.source_project !== id) continue;
        const otherUsers = (meta.reused_by_projects || []).filter((projectId) => projectId && projectId !== id);
        if (otherUsers.length) continue;
        const assetDir = join(ROOT_DIR, "asset-library", assetId);
        if (existsSync(assetDir)) rmSync(assetDir, { recursive: true, force: true });
        delete parsed.assets[assetId];
        removedAssets.push(assetId);
        changed = true;
      }
      if (changed) {
        const tmp = `${indexPath}.tmp`;
        writeFileSync(tmp, JSON.stringify(parsed, null, 2) + "\n");
        renameSync(tmp, indexPath);
      }
    }
  }
  rmSync(dir, { recursive: true, force: true });
  return { removed_assets: removedAssets };
}

function safeProjectId(id) {
  return /^[a-zA-Z0-9][a-zA-Z0-9_-]{1,63}$/.test(id || "");
}

function projectDir(id) {
  const root = projectsRoot();
  if (process.env.PROJECTS_DIR) return join(root, id);
  return join(root, id);
}

function relForRunner(dir) {
  if (process.env.PROJECTS_DIR) return dir;
  return `projects/${basename(dir)}`;
}

function summarizeProject(dir, id) {
  const project = readJsonIf(join(dir, "project.json"));
  const state = readJsonIf(join(dir, "state.json"));
  const quality = readJsonIf(join(dir, "artifacts/delivery/quality-report.json"));
  const manifest = readJsonIf(join(dir, "artifacts/delivery/package-manifest.json"));
  const narration = readJsonIf(join(dir, "artifacts/metadata/narration.json"));
  const costs = readJsonIf(join(dir, "artifacts/metadata/costs.json"));
  const timeline = readJsonIf(join(dir, "artifacts/editorial/timeline.json"));
  const previewsDir = join(dir, "artifacts/previews");
  const previews = existsSync(previewsDir)
    ? readdirSync(previewsDir).filter((f) => /\.(png|jpg|jpeg)$/i.test(f)).sort().map((f) => ({ file: f, url: `/projects/${id}/previews/${f}` }))
    : [];
  const deliveryDir = join(dir, "artifacts/delivery");
  const deliverables = existsSync(deliveryDir)
    ? readdirSync(deliveryDir).filter((f) => !f.endsWith(".tmp")).sort().map((f) => ({ file: f, size: statSync(join(deliveryDir, f)).size, url: `/projects/${id}/deliverables/${f}` }))
    : [];
  const assetMetaDir = join(dir, "artifacts/metadata");
  const assets = existsSync(assetMetaDir)
    ? readdirSync(assetMetaDir).filter((f) => /^asset_.*\.json$/.test(f)).sort().map((f) => readJsonIf(join(assetMetaDir, f))).filter(Boolean)
    : [];
  const research = readJsonIf(join(dir, "artifacts/research/brief.json"));
  const factCheck = readJsonIf(join(dir, "artifacts/editorial/fact-check.json"));
  const script = readJsonIf(join(dir, "artifacts/editorial/script.json"));
  const storyboard = readJsonIf(join(dir, "artifacts/editorial/storyboard.json"));
  const audio = readJsonIf(join(dir, "artifacts/metadata/audio_mix.json"));
  const subtitlesJson = readJsonIf(join(dir, "artifacts/subtitles/captions.json"));
  return {
    id,
    project,
    executed: projectWasExecuted(dir),
    state: state
      ? {
          current_state: state.current_state,
          history: (state.history || []).slice(-30),
          tasks: Object.fromEntries(
            Object.entries(state.tasks || {}).map(([name, t]) => [name, {
              status: t.status, attempts: t.attempts, duration_ms: t.duration_ms, started_at: t.started_at, finished_at: t.finished_at, error: t.error,
            }]),
          ),
        }
      : { current_state: "CREATED", history: [], tasks: {} },
    sources: research?.sources || [],
    model_candidates: research?.model_candidates || [],
    fact_check: factCheck || null,
    script: script ? { generated_by: script.generated_by, sections: script.sections, estimated_duration_seconds: script.estimated_duration_seconds } : null,
    storyboard: storyboard || null,
    assets,
    previews,
    deliverables,
    quality: quality ? { score: quality.score, passed: quality.passed, critical_failures: quality.critical_failures, failures: quality.failures, breakdown: quality.breakdown, checks: quality.checks, video: quality.video } : null,
    narration,
    audio,
    costs: costs || null,
    timeline: timeline ? { total_frames: timeline.total_frames, total_seconds: timeline.total_seconds, scene_timings: timeline.scene_timings, caption_count: timeline.captions?.length } : null,
    subtitles: subtitlesJson ? { count: subtitlesJson.captions?.length, vtt_url: `/projects/${id}/subtitles/captions.vtt`, srt_url: `/projects/${id}/subtitles/captions.srt` } : null,
    manifest: manifest ? { generated_at: manifest.generated_at, video: manifest.video, deliverables: manifest.deliverables, costs: manifest.costs } : null,
  };
}

function authorize(req, url) {
  if (!API_TOKEN) return true;
  const auth = req.headers.authorization || "";
  if (auth === `Bearer ${API_TOKEN}`) return true;
  if (url.searchParams.get("token") === API_TOKEN) return true;
  return false;
}

function readBody(req) {
  return new Promise((resolvePromise, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 1_000_000) {
        reject(new Error("body too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (!chunks.length) return resolvePromise({});
      try {
        resolvePromise(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(new Error("invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function serveFile(res, filePath, downloadName = null) {
  if (!existsSync(filePath)) return json(res, 404, { error: "file not found" });
  const ext = extname(filePath).toLowerCase();
  const types = {
    ".mp4": "video/mp4", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml", ".json": "application/json; charset=utf-8", ".md": "text/markdown; charset=utf-8",
    ".wav": "audio/wav", ".srt": "application/x-subrip; charset=utf-8", ".vtt": "text/vtt; charset=utf-8",
    ".glb": "model/gltf-binary", ".step": "application/step",
  };
  const stat = statSync(filePath);
  res.writeHead(200, {
    "content-type": types[ext] || "application/octet-stream",
    "content-length": stat.size,
    ...(downloadName ? { "content-disposition": `attachment; filename="${downloadName}"` } : {}),
    "cache-control": "no-store",
  });
  createReadStream(filePath).pipe(res);
}

export function createApiServer() {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      const path = url.pathname;
      if (req.method === "GET" && (path === "/" || path === "/dashboard" || path === "/index.html")) {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
        res.end(readFileSync(DASHBOARD));
        return;
      }
      if (req.method === "GET" && path === "/health") {
        return json(res, 200, { ok: true, service: "video-motion-api", projects_root: projectsRoot(), uptime_s: Math.round(process.uptime()) });
      }
      if (path.startsWith("/projects") && !authorize(req, url)) {
        return json(res, 401, { error: "unauthorized" });
      }

      if (req.method === "GET" && path === "/projects") {
        const root = projectsRoot();
        const projects = existsSync(root)
          ? readdirSync(root).filter((name) => existsSync(join(root, name, "project.json"))).map((id) => summarizeProject(join(root, id), id)).map((p) => ({
              id: p.id, topic: p.project?.topic, status: p.state?.current_state || "CREATED", executed: p.executed,
              progress: p.state ? Object.values(p.state.tasks).filter((t) => t.status === "completed").length : 0,
              total_tasks: p.state ? Object.keys(p.state.tasks).length : 0,
              quality: p.quality ? { score: p.quality.score, passed: p.quality.passed } : null,
              video: p.manifest?.video || null,
            })).sort((a, b) => a.id.localeCompare(b.id))
          : [];
        return json(res, 200, { projects });
      }

      if (req.method === "POST" && path === "/projects") {
        const body = await readBody(req);
        try {
          const result = createProject({
            rootDir: process.env.PROJECTS_DIR ? dirname(projectsRoot()) : ROOT_DIR,
            projectId: body.project_id || null,
            input: body,
          });
          if (process.env.PROJECTS_DIR) {
            // custom projects root: move created project into override root
            const createdDir = result.projectDir;
            const target = join(projectsRoot(), result.project.project_id);
            if (createdDir !== target) {
              const { renameSync, cpSync, rmSync } = await import("node:fs");
              mkdirSync(dirname(target), { recursive: true });
              if (existsSync(target)) rmSync(target, { recursive: true, force: true });
              cpSync(createdDir, target, { recursive: true });
              rmSync(createdDir, { recursive: true, force: true });
              result.projectDir = target;
            }
          }
          return json(res, 201, {
            project: result.project,
            project_id: result.project.project_id,
            view: summarizeProject(result.projectDir, result.project.project_id),
          });
        } catch (error) {
          return json(res, 400, { error: error.message });
        }
      }

      const parts = path.split("/").filter(Boolean);
      if (parts[0] === "projects" && parts[1]) {
        const id = parts[1];
        if (!safeProjectId(id)) return json(res, 400, { error: "invalid project id" });
        const dir = projectDir(id);
        if (!existsSync(join(dir, "project.json"))) return json(res, 404, { error: "project not found" });
        const action = parts[2] || "";

        if (req.method === "GET" && !action) return json(res, 200, summarizeProject(dir, id));
        if (req.method === "DELETE" && !action) {
          const activeChild = running.has(id) && running.get(id).exitCode === null;
          const state = readJsonIf(join(dir, "state.json"));
          const activeState = state && !["CREATED", "COMPLETED", "CANCELLED", "FAILED", "BLOCKED"].includes(state.current_state);
          if (activeChild || activeState) return json(res, 409, { error: "Projeto em execução. Cancele antes de excluir." });
          const result = deleteProjectData(id, dir);
          if (running.has(id)) running.delete(id);
          return json(res, 200, { deleted: true, project_id: id, removed_assets: result.removed_assets });
        }
        if (req.method === "GET" && action === "events") {
          const limit = Math.min(Number(url.searchParams.get("limit") || 200), 1000);
          const events = readEvents(dir, limit);
          const eventsFile = join(dir, "logs/events.jsonl");
          const all = existsSync(eventsFile) ? readFileSync(eventsFile, "utf8").trim().split("\n").filter(Boolean) : [];
          const parsed = all.slice(-limit).map((line) => { try { return JSON.parse(line); } catch { return { raw: line }; } });
          return json(res, 200, { events: parsed, count: parsed.length, tail: events.slice(-10) });
        }
        if (req.method === "GET" && action === "assets" && !parts[3]) {
          const summary = summarizeProject(dir, id);
          return json(res, 200, { assets: summary.assets });
        }
        if (req.method === "GET" && action === "previews" && !parts[3]) {
          const summary = summarizeProject(dir, id);
          return json(res, 200, { previews: summary.previews });
        }
        if (req.method === "GET" && action === "deliverables" && !parts[3]) {
          const summary = summarizeProject(dir, id);
          return json(res, 200, { deliverables: summary.deliverables, manifest: summary.manifest, quality: summary.quality });
        }
        // file downloads: /projects/:id/previews/:file and /projects/:id/deliverables/:file
        if (req.method === "GET" && action === "previews" && parts[3]) {
          const file = basename(parts[3]);
          if (file !== parts[3]) return json(res, 400, { error: "invalid file" });
          return serveFile(res, join(dir, "artifacts/previews", file));
        }
        if (req.method === "GET" && action === "deliverables" && parts[3]) {
          const file = basename(parts[3]);
          if (file !== parts[3]) return json(res, 400, { error: "invalid file" });
          return serveFile(res, join(dir, "artifacts/delivery", file), file === "video.mp4" ? `${id}.mp4` : null);
        }
        if (req.method === "GET" && action === "subtitles" && parts[3]) {
          const file = basename(parts[3]);
          if (file !== parts[3]) return json(res, 400, { error: "invalid file" });
          return serveFile(res, join(dir, "artifacts/subtitles", file));
        }

        if (req.method === "POST" && action === "settings") {
          if (running.has(id) && running.get(id).exitCode === null) return json(res, 409, { error: "Projeto em execução. Cancele antes de alterar configurações." });
          const body = await readBody(req);
          const project = readJsonIf(join(dir, "project.json")) || {};
          const input = readJsonIf(join(dir, "input.json")) || {};
          if (body.visual_mode !== undefined) {
            const mode = normalizeVisualMode(body.visual_mode);
            if (!mode) return json(res, 400, { error: "visual_mode inválido" });
            project.visual_mode = mode;
            input.visual_mode = mode;
          }
          if (body.target_duration_seconds !== undefined) {
            const duration = Number(body.target_duration_seconds);
            if (!Number.isFinite(duration) || duration < 8 || duration > 600) return json(res, 400, { error: "target_duration_seconds inválido (8 a 600)" });
            project.target_duration_seconds = duration;
            input.target_duration_seconds = duration;
          }
          writeFileSync(join(dir, "project.json"), JSON.stringify(project, null, 2) + "\n");
          writeFileSync(join(dir, "input.json"), JSON.stringify(input, null, 2) + "\n");
          return json(res, 200, { saved: true, project_id: id, visual_mode: project.visual_mode || "mixed", target_duration_seconds: project.target_duration_seconds });
        }
        if (req.method === "POST" && action === "run") {
          if (running.has(id) && running.get(id).exitCode === null) return json(res, 409, { error: "project already running", pid: running.get(id).pid });
          const cancelFile = join(dir, "CANCEL");
          if (existsSync(cancelFile)) {
            const { rmSync } = await import("node:fs");
            rmSync(cancelFile, { force: true });
          }
          const child = spawn("node", [join(ROOT_DIR, "orchestrator/run-project.mjs"), "--project", relForRunner(dir)], {
            cwd: ROOT_DIR,
            env: { ...process.env, ...(process.env.PROJECTS_DIR ? { PROJECTS_DIR: process.env.PROJECTS_DIR } : {}) },
            stdio: "ignore",
            detached: true,
          });
          child.unref();
          running.set(id, child);
          child.on("exit", () => running.delete(id));
          return json(res, 202, { started: true, pid: child.pid, project_id: id });
        }
        if (req.method === "POST" && action === "cancel") {
          writeFileSync(join(dir, "CANCEL"), new Date().toISOString() + "\n");
          const child = running.get(id);
          if (child && child.exitCode === null) {
            try { process.kill(child.pid, "SIGTERM"); } catch { /* ignore */ }
          }
          try {
            const state = new ProjectState(join(dir, "state.json"), ROOT_DIR);
            if (!["COMPLETED", "CANCELLED", "FAILED"].includes(state.state.current_state)) {
              state.setState("CANCELLED", "cancel requested via API");
            }
          } catch { /* state best-effort */ }
          return json(res, 202, { cancel_requested: true, project_id: id });
        }
        if (req.method === "POST" && action === "approve") {
          const body = await readBody(req);
          const step = String(body.step || "").trim();
          if (!step) return json(res, 400, { error: "step é obrigatório" });
          const approvalsFile = join(dir, "approvals.json");
          const approvals = readJsonIf(approvalsFile) || {};
          approvals[step] = { approved_at: new Date().toISOString(), note: body.note || "" };
          writeFileSync(approvalsFile, JSON.stringify(approvals, null, 2) + "\n");
          const state = readJsonIf(join(dir, "state.json"));
          let resumed = false;
          if (state?.current_state === "WAITING_APPROVAL") {
            const child = spawn("node", [join(ROOT_DIR, "orchestrator/run-project.mjs"), "--project", relForRunner(dir)], {
              cwd: ROOT_DIR,
              env: { ...process.env, ...(process.env.PROJECTS_DIR ? { PROJECTS_DIR: process.env.PROJECTS_DIR } : {}) },
              stdio: "ignore",
              detached: true,
            });
            child.unref();
            running.set(id, child);
            child.on("exit", () => running.delete(id));
            resumed = true;
          }
          return json(res, 200, { approved: step, resumed, project_id: id });
        }
        if (req.method === "POST" && action === "retry") {
          try {
            const state = new ProjectState(join(dir, "state.json"), ROOT_DIR);
            if (state.state.project_id && ["FAILED", "BLOCKED"].includes(state.state.current_state)) {
              state.setState("RETRYING", "manual retry via API");
            }
          } catch { /* ignore */ }
          const { rmSync } = await import("node:fs");
          rmSync(join(dir, "CANCEL"), { force: true });
          const child = spawn("node", [join(ROOT_DIR, "orchestrator/run-project.mjs"), "--project", relForRunner(dir)], {
            cwd: ROOT_DIR,
            env: { ...process.env, ...(process.env.PROJECTS_DIR ? { PROJECTS_DIR: process.env.PROJECTS_DIR } : {}) },
            stdio: "ignore",
            detached: true,
          });
          child.unref();
          running.set(id, child);
          child.on("exit", () => running.delete(id));
          return json(res, 202, { retry_started: true, pid: child.pid, project_id: id });
        }
      }
      return json(res, 404, { error: "not found" });
    } catch (error) {
      return json(res, 500, { error: error.message });
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 8787);
  const host = process.env.HOST || "127.0.0.1";
  const server = createApiServer();
  server.listen(port, host, () => {
    const addr = server.address();
    console.log(`video-motion-api listening on http://${host}:${addr.port}`);
  });
}
