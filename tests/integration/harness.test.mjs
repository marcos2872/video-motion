import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { listVideos } from "../../orchestrator/lib/video_library.mjs";

const ROOT = join(import.meta.dirname, "../..");

test("harness local .pi contém orquestrador, subagentes, skills, prompts, MCP e plugin", () => {
  assert.ok(existsSync(join(ROOT, ".pi/APPEND_SYSTEM.md")));
  assert.match(readFileSync(join(ROOT, ".pi/APPEND_SYSTEM.md"), "utf8"), /agente orquestrador/);
  const settings = JSON.parse(readFileSync(join(ROOT, ".pi/settings.json"), "utf8"));
  assert.equal(settings.sessionDir, ".pi/sessions");
  const mcp = JSON.parse(readFileSync(join(ROOT, ".pi/mcp.json"), "utf8"));
  assert.ok(mcp.mcpServers.web);
  const agents = readdirSync(join(ROOT, ".pi/agents")).filter((f) => f.endsWith(".md")).sort();
  assert.ok(agents.length >= 5);
  for (const file of agents) {
    const text = readFileSync(join(ROOT, ".pi/agents", file), "utf8");
    assert.match(text, /^---\n[\s\S]*name:\s*\S+/);
    assert.match(text, /description:/);
  }
  for (const skill of ["video-factory", "video-library", "animation", "research", "scripting", "fact-check", "audio", "quality", "remotion", "threejs", "build123d"]) {
    assert.ok(existsSync(join(ROOT, ".pi/skills", skill, "SKILL.md")), `skill ausente: ${skill}`);
  }
  assert.ok(existsSync(join(ROOT, ".pi/prompts/video.md")));
  assert.ok(existsSync(join(ROOT, ".pi/extensions/video-factory/index.js")));
  execFileSync("node", ["--check", join(ROOT, ".pi/extensions/video-factory/index.js")]);
  assert.ok(!existsSync(join(ROOT, "apps/api")), "camada de API removida");
  assert.ok(!existsSync(join(ROOT, "apps/dashboard")), "dashboard removido");
});

test("launcher ./pi cria agent-dir isolado sem packages/skills globais e CLI de vídeos lista a biblioteca", () => {
  const piPath = join(ROOT, "pi");
  assert.ok((statSync(piPath).mode & 0o111) !== 0, "./pi deve ser executável");
  const version = spawnSync(piPath, ["--version"], { cwd: ROOT, encoding: "utf8", timeout: 30000 });
  assert.equal(version.status, 0, version.stderr);
  assert.match(version.stdout, /1\.\d+\.\d+/);
  const iso = join(ROOT, ".pi/pi-isolated");
  assert.ok(existsSync(join(iso, "settings.json")));
  const isoSettings = JSON.parse(readFileSync(join(iso, "settings.json"), "utf8"));
  assert.equal(isoSettings.defaultProjectTrust, "always");
  assert.equal(isoSettings.packages, undefined);
  assert.equal(isoSettings.extensions, undefined);
  assert.equal(isoSettings.skills, undefined);
  assert.ok(existsSync(join(iso, "auth.json")));
  assert.equal(statSync(join(iso, "auth.json")).mode & 0o777, 0o600);
  const listed = JSON.parse(execFileSync("node", ["scripts/video.mjs", "list", "--json"], { cwd: ROOT, encoding: "utf8" }));
  assert.ok(listed.videos.some((v) => v.id === "demo-full"));
  assert.ok(listVideos(ROOT).length >= 1);
  const found = JSON.parse(execFileSync("node", ["scripts/video.mjs", "search", "combustão", "--json"], { cwd: ROOT, encoding: "utf8" }));
  assert.ok(found.results.some((r) => r.video_id === "demo-full"));
});
