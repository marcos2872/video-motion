import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createProject } from "../../src/domains/projects/create_project.mjs";
import { exportVideoMarkdown, listVideoDirs, updateLibraryIndex, videoSummary } from "../../src/domains/projects/markdown.mjs";
import { listVideos, searchVideos } from "../../src/domains/projects/video_library.mjs";

test("projeto é criado em videos/<id>/ com README e metadados, e a biblioteca local é pesquisável", () => {
  const root = mkdtempSync(join(tmpdir(), "vmf-videos-"));
  try {
    const { project, projectDir } = createProject({
      rootDir: root,
      projectId: "meu-video",
      input: { topic: "Como funciona um motor brushless", target_duration_seconds: 60, visual_mode: "2d" },
    });
    assert.equal(projectDir, join(root, "videos/meu-video"));
    assert.ok(existsSync(join(projectDir, "project.json")));
    assert.ok(existsSync(join(projectDir, "input.json")));
    assert.ok(existsSync(join(projectDir, "README.md")));
    assert.ok(existsSync(join(root, "videos/INDEX.md")));
    const readme = readFileSync(join(projectDir, "README.md"), "utf8");
    assert.match(readme, /Como funciona um motor brushless/);
    assert.match(readme, /Modo visual:\*\* 2d/);

    // simula artefatos de pesquisa/roteiro/render e reexporta markdowns
    const meta = join(projectDir, "meta");
    mkdirSync(meta, { recursive: true });
    writeFileSync(join(meta, "research.json"), JSON.stringify({
      topic: project.topic,
      fetched_at: "2026-12-28T00:00:00Z",
      sources: [{ source_id: "src_001", title: "Motor brushless", url: "https://pt.wikipedia.org/wiki/Motor_brushless", author_or_org: "Wikipédia", accessed_at: "2026-12-28", license: { type: "CC BY-SA 4.0", commercial_use_allowed: true, attribution_required: true }, excerpt: "Um motor brushless usa ímãs permanentes e comutação eletrônica.", retrieved_via: "test" }],
      model_candidates: [],
      notes: { warnings: [] },
    }));
    writeFileSync(join(meta, "script.json"), JSON.stringify({
      project_id: "meu-video",
      target_duration_seconds: 60,
      estimated_duration_seconds: 60,
      generated_by: { provider: "test" },
      sections: [{ id: "sec_001", role: "hook", title: "Abertura", narration: "Vamos entender o motor brushless.", on_screen_text: "Motor brushless", bullets: ["Ímãs"], claim_ids: [] }],
      claims: [],
    }));
    writeFileSync(join(projectDir, "video.mp4"), "fake-video");
    exportVideoMarkdown(projectDir);
    assert.ok(existsSync(join(projectDir, "research.md")));
    assert.ok(existsSync(join(projectDir, "script.md")));
    assert.match(readFileSync(join(projectDir, "research.md"), "utf8"), /Motor brushless/);
    assert.match(readFileSync(join(projectDir, "script.md"), "utf8"), /Vamos entender/);

    const found = searchVideos(root, "brushless ímãs");
    assert.ok(found.results.some((r) => r.video_id === "meu-video" && r.path.endsWith("script.md")));
    assert.equal(listVideos(root).length, 1);
    const index = updateLibraryIndex(join(root, "videos"));
    assert.match(readFileSync(index, "utf8"), /meu-video/);
    assert.equal(listVideoDirs(join(root, "videos")).length, 1);
    assert.equal(videoSummary(join(root, "videos"), "meu-video").target_duration_seconds, 60);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
