import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { listVideos } from "../../src/domains/projects/video_library.mjs";

const ROOT = join(import.meta.dirname, "../..");

test("harness local .pi contém orquestrador, subagentes, skills, prompts, MCP e plugin", () => {
  assert.ok(existsSync(join(ROOT, ".pi/APPEND_SYSTEM.md")));
  assert.match(readFileSync(join(ROOT, ".pi/APPEND_SYSTEM.md"), "utf8"), /agente orquestrador/);
  const settings = JSON.parse(readFileSync(join(ROOT, ".pi/settings.json"), "utf8"));
  assert.equal(settings.sessionDir, ".pi/sessions");
  assert.ok(!existsSync(join(ROOT, ".pi/mcp.json")), "web/MCP vem dos plugins globais do Pi");
  assert.ok(existsSync(join(ROOT, ".pi/bin/pi")));
  assert.ok((statSync(join(ROOT, ".pi/bin/pi")).mode & 0o111) !== 0);
  const agents = readdirSync(join(ROOT, ".pi/agents")).filter((f) => f.endsWith(".md")).sort();
  assert.ok(agents.length >= 5);
  for (const file of agents) {
    const text = readFileSync(join(ROOT, ".pi/agents", file), "utf8");
    assert.match(text, /^---\n[\s\S]*name:\s*\S+/);
    assert.match(text, /description:/);
  }
  for (const skill of ["video-factory", "video-library", "style-direction", "animation", "research", "scripting", "fact-check", "audio", "quality", "remotion", "threejs", "build123d"]) {
    assert.ok(existsSync(join(ROOT, ".pi/skills", skill, "SKILL.md")), `skill ausente: ${skill}`);
  }
  assert.ok(existsSync(join(ROOT, ".pi/prompts/video.md")));
  assert.ok(existsSync(join(ROOT, ".pi/extensions/video-factory/index.js")));
  execFileSync("node", ["--check", join(ROOT, ".pi/extensions/video-factory/index.js")]);
  assert.ok(!existsSync(join(ROOT, "apps/api")), "camada de API removida");
  assert.ok(!existsSync(join(ROOT, "apps/dashboard")), "dashboard removido");
  assert.ok(!existsSync(join(ROOT, "orchestrator")), "orchestrator legado removido");
  assert.ok(!existsSync(join(ROOT, "workers")), "workers legado removido");
  assert.ok(!existsSync(join(ROOT, "packages")), "packages legado removido");
  for (const dir of ["src/core", "src/domains/projects", "src/domains/editorial", "src/domains/styles", "src/domains/assets", "src/domains/audio", "src/domains/quality", "src/pipeline", "src/cli"]) {
    assert.ok(existsSync(join(ROOT, dir)), `módulo ausente: ${dir}`);
  }
  for (const style of ["tech_dark", "warm_editorial", "neon_grid", "flat_editorial", "mechanical_cutaway"]) {
    assert.ok(existsSync(join(ROOT, "templates/styles", `${style}.json`)), `estilo ausente: ${style}`);
  }
});

test("launcher ./pi mantém plugins globais e restringe skills ao projeto; CLI de vídeos lista a biblioteca", () => {
  const piPath = join(ROOT, "pi");
  assert.ok((statSync(piPath).mode & 0o111) !== 0, "./pi deve ser executável");
  const launcher = readFileSync(piPath, "utf8");
  assert.match(launcher, /--approve/);
  assert.match(launcher, /--no-skills/);
  assert.match(launcher, /--skill "\$ROOT\/\.pi\/skills"/);
  assert.doesNotMatch(launcher, /pi-isolated/);
  assert.match(launcher, /PONYTAIL_DEFAULT_MODE=off/);
  assert.ok(!existsSync(join(ROOT, ".pi/pi-isolated")));
  const shim = readFileSync(join(ROOT, ".pi/bin/pi"), "utf8");
  assert.match(shim, /--no-skills --skill/);
  const version = spawnSync(piPath, ["--version"], { cwd: ROOT, encoding: "utf8", timeout: 30000 });
  assert.equal(version.status, 0, version.stderr);
  assert.match(version.stdout, /1\.\d+\.\d+/);
  for (const env of [{ PI_BIN: "pi" }, { PATH: `${join(ROOT, ".pi/bin")}:${process.env.PATH}` }]) {
    const res = spawnSync(piPath, ["--version"], { cwd: ROOT, encoding: "utf8", timeout: 15000, env: { ...process.env, ...env } });
    assert.equal(res.status, 0, res.error?.message || res.stderr);
    assert.match(res.stdout, /1\.\d+\.\d+/);
  }
  const listed = JSON.parse(execFileSync("node", ["scripts/video.mjs", "list", "--json"], { cwd: ROOT, encoding: "utf8" }));
  assert.ok(listed.videos.some((v) => v.id === "demo-full"));
  assert.ok(listVideos(ROOT).length >= 1);
  const found = JSON.parse(execFileSync("node", ["scripts/video.mjs", "search", "combustão", "--json"], { cwd: ROOT, encoding: "utf8" }));
  assert.ok(found.results.some((r) => r.video_id === "demo-full"));
});
