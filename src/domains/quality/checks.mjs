import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { sha256File } from "../../core/hash.mjs";
import { validateSvg } from "../assets/svg/sanitize.mjs";
import { audioStats } from "../audio/pipeline.mjs";

function run(bin, args) {
  const res = spawnSync(bin, args, { encoding: "utf8", timeout: 120000, maxBuffer: 64 * 1024 * 1024 });
  return { status: res.status, stdout: res.stdout || "", stderr: res.stderr || "" };
}

function probeVideo(file) {
  const res = run("ffmpeg", ["-hide_banner", "-i", file, "-f", "null", "-"]);
  const text = res.stderr;
  const dm = text.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  const duration = dm ? Number(dm[1]) * 3600 + Number(dm[2]) * 60 + Number(dm[3]) : null;
  const videoLine = text.split("\n").find((l) => l.includes("Video:")) || "";
  const audioLine = text.split("\n").find((l) => l.includes("Audio:")) || "";
  const size = videoLine.match(/(\d{2,5})x(\d{2,5})/);
  const fps = videoLine.match(/(\d+(?:\.\d+)?)\s*fps/);
  return {
    duration,
    video: {
      codec: (videoLine.match(/Video:\s*([a-zA-Z0-9_]+)/) || [])[1] || null,
      width: size ? Number(size[1]) : null,
      height: size ? Number(size[2]) : null,
      fps: fps ? Number(fps[1]) : null,
    },
    audio: {
      present: Boolean(audioLine),
      codec: (audioLine.match(/Audio:\s*([a-zA-Z0-9_]+)/) || [])[1] || null,
    },
  };
}

function signalStats(file, vf = null) {
  const args = ["-v", "error", "-i", file];
  if (vf) args.push("-vf", vf);
  const filter = `${vf ? `${vf},` : ""}format=gray,signalstats,metadata=print:file=-`;
  args.push("-vf", filter, "-f", "null", "-");
  // rebuild args cleanly (only one -vf allowed)
  const cleanArgs = ["-v", "error", "-i", file, "-vf", filter, "-f", "null", "-"];
  const res = run("ffmpeg", cleanArgs);
  const text = res.stdout + res.stderr;
  const yavg = [...text.matchAll(/lavfi\.signalstats\.YAVG=([\d.]+)/g)].map((m) => Number(m[1]));
  const ymax = [...text.matchAll(/lavfi\.signalstats\.YMAX=([\d.]+)/g)].map((m) => Number(m[1]));
  return { yavg, ymax, count: yavg.length };
}

function parseSrt(text) {
  const timeToSec = (t) => {
    const m = t.match(/(\d+):(\d+):(\d+)[,.](\d+)/);
    return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 1000 : null;
  };
  return text
    .replace(/\r/g, "")
    .trim()
    .split(/\n\n+/)
    .filter(Boolean)
    .map((block) => {
      const lines = block.split("\n");
      const idx = lines.findIndex((l) => l.includes("-->"));
      if (idx < 0) return null;
      const [a, b] = lines[idx].split("-->");
      return { index: Number(lines[0]), start: timeToSec(a.trim()), end: timeToSec(b.trim()), text: lines.slice(idx + 1).join(" ").trim() };
    })
    .filter(Boolean);
}

function safeAreaBorders(file, width = 1080, height = 1920) {
  // sample 40px strips on all four edges
  const strips = [
    ["top", `crop=${width}:40:0:0`],
    ["bottom", `crop=${width}:40:0:${height - 40}`],
    ["left", `crop=40:${height}:0:0`],
    ["right", `crop=40:${height}:${width - 40}:0`],
  ];
  const out = {};
  for (const [name, crop] of strips) {
    const stats = signalStats(file, crop);
    out[name] = { yavg: stats.yavg[0] ?? null, ymax: stats.ymax[0] ?? null };
  }
  return out;
}

export function runFullQualityChecks({ rootDir, projectDir, project, videoPath, previewPaths }) {
  const checks = [];
  const failures = [];
  const critical = [];
  const add = (id, ok, detail, opts = {}) => {
    checks.push({ id, ok, detail, group: opts.group || null, critical: Boolean(opts.critical) });
    if (!ok) {
      failures.push(id);
      if (opts.critical) critical.push(id);
    }
    return ok;
  };

  const timeline = JSON.parse(readFileSync(join(projectDir, "meta/timeline.json"), "utf8"));
  const totalSeconds = timeline.total_seconds;

  // --- factual / sources ----------------------------------------------
  const factCheckPath = join(projectDir, "meta/fact-check.json");
  const factCheck = existsSync(factCheckPath) ? JSON.parse(readFileSync(factCheckPath, "utf8")) : null;
  const research = JSON.parse(readFileSync(join(projectDir, "meta/research.json"), "utf8"));
  const script = JSON.parse(readFileSync(join(projectDir, "meta/script.json"), "utf8"));
  let factApproved = false;
  try {
    const approvals = existsSync(join(projectDir, "approvals.json")) ? JSON.parse(readFileSync(join(projectDir, "approvals.json"), "utf8")) : {};
    factApproved = Boolean(approvals.fact_check);
  } catch { factApproved = false; }
  add("fact_check_passed", Boolean(factCheck) && (factCheck.blocked === false || factApproved), factCheck ? JSON.stringify({ ...factCheck.summary, approved: factApproved }) : "missing fact-check.json", { critical: true, group: "factual" });
  const placeholderSource = research.sources.some((s) => /example\.(org|com)/i.test(s.url) || !s.url || !s.excerpt);
  add("sources_traceable", research.sources.length >= 1 && research.sources.every((s) => s.title && s.url && s.accessed_at && s.excerpt) , `${research.sources.length} fontes com título/URL/data/trecho`, { critical: true, group: "factual" });
  add("no_placeholder_sources", !placeholderSource, placeholderSource ? "fonte placeholder ou incompleta detectada" : "nenhuma fonte placeholder", { critical: true, group: "factual" });
  add("script_sections_valid", script.sections.length >= 2 && script.sections.every((s) => s.narration && s.narration.length > 10), `${script.sections.length} seções de roteiro`, { group: "clarity" });

  // --- subtitles ------------------------------------------------------
  const srtPath = join(projectDir, "audio/captions.srt");
  const vttPath = join(projectDir, "audio/captions.vtt");
  const srtEntries = existsSync(srtPath) ? parseSrt(readFileSync(srtPath, "utf8")) : [];
  const vttExists = existsSync(vttPath) && readFileSync(vttPath, "utf8").startsWith("WEBVTT");
  const captionsOk =
    srtEntries.length > 0 &&
    vttExists &&
    srtEntries.every((e) => e.start !== null && e.end > e.start && e.end <= totalSeconds + 0.05) &&
    srtEntries.every((e, i) => i === 0 || e.start >= srtEntries[i - 1].end - 0.02);
  add("subtitles_valid", captionsOk, `${srtEntries.length} legendas SRT/VTT sincronizadas dentro de ${totalSeconds}s`, { critical: true, group: "clarity" });
  const captionsJson = JSON.parse(readFileSync(join(projectDir, "audio/captions.json"), "utf8"));
  add("captions_cover_narration", captionsJson.captions.length === timeline.captions.length, `${captionsJson.captions.length}/${timeline.captions.length} sentenças`, { group: "clarity" });
  const wordsOk = captionsJson.captions.length > 0 && captionsJson.captions.every((c) => Array.isArray(c.words) && c.words.length > 0 && c.words[0].start_seconds >= c.start_seconds - 0.02 && c.words.at(-1).end_seconds <= c.end_seconds + 0.02);
  add("captions_word_synced", wordsOk, `${captionsJson.captions.filter((c) => Array.isArray(c.words) && c.words.length).length}/${captionsJson.captions.length} legendas com palavras`, { group: "clarity" });
  const beatsPath = join(projectDir, "meta/beats.json");
  const beats = existsSync(beatsPath) ? JSON.parse(readFileSync(beatsPath, "utf8")) : null;
  const beatsOk = Boolean(beats && beats.beats?.length >= script.sections.length && beats.beats.every((b) => b.motion_action && b.sfx && b.role));
  add("beats_planned", beatsOk, beats ? `${beats.beats.length} beats para ${script.sections.length} seções` : "beats.json ausente", { group: "clarity" });

  // --- SVG assets -----------------------------------------------------
  const plannedAssets = (project.scenes || []).flatMap((s) => (s.asset_plan && s.asset_plan.kind ? [s.asset_plan.kind] : []));
  const requiresSvg = plannedAssets.some((kind) => ["anatomy", "svg_template"].includes(kind));
  const svgDir = join(projectDir, "assets/svg");
  const svgFiles = existsSync(svgDir) ? readdirSync(svgDir).filter((f) => f.endsWith(".svg")).sort() : [];
  const svgResults = [];
  let allSvgValid = svgFiles.length > 0 || !requiresSvg;
  for (const file of svgFiles) {
    const full = join(svgDir, file);
    let xmlOk = false;
    try {
      execFileSync("python3", ["-c", "import sys, xml.etree.ElementTree as ET; ET.parse(sys.argv[1])", full], { stdio: "pipe" });
      xmlOk = true;
    } catch { xmlOk = false; }
    const validation = validateSvg(readFileSync(full, "utf8"));
    const previewName = file.replace(/\.svg$/, ".preview.png");
    const preview = join(svgDir, previewName);
    const previewOk = existsSync(preview) && statSync(preview).size > 5000;
    const ok = xmlOk && validation.valid && previewOk;
    if (!ok) allSvgValid = false;
    svgResults.push({ file, xmlOk, valid: validation.valid, errors: validation.errors, previewOk, bytes: statSync(full).size });
  }
  add("svg_assets_valid", allSvgValid, JSON.stringify(svgResults), { critical: true, group: "assets" });

  // --- CAD assets -----------------------------------------------------
  const requiresCad = plannedAssets.includes("cad");
  let cadOk = true;
  let cadDetail = "n/a (nenhuma cena CAD)";
  const cadReportPath = join(projectDir, "assets/cad/report.json");
  if (requiresCad) {
    if (!existsSync(cadReportPath)) {
      cadOk = false;
      cadDetail = "report.json ausente";
    } else {
      const report = JSON.parse(readFileSync(cadReportPath, "utf8"));
      const stepOk = existsSync(join(projectDir, "assets/cad/piston_rig.step")) && readFileSync(join(projectDir, "assets/cad/piston_rig.step"), "utf8").includes("ISO-10303-21");
      const glbPath = join(projectDir, "assets/cad/piston_rig.glb");
      let glbOk = false;
      if (existsSync(glbPath)) {
        const buf = readFileSync(glbPath);
        const expected = report.expected_components || ["crankshaft", "connecting_rod", "piston"];
        glbOk = buf.length > 20 && buf.subarray(0, 4).toString() === "glTF" && expected.every((name) => (report.glb_nodes || []).includes(name));
      }
      const v = report.validation || {};
      cadOk = v.geometry_valid === true && v.step_valid === true && v.glb_valid === true && stepOk && glbOk;
      cadDetail = JSON.stringify({ geometry_valid: v.geometry_valid, step: stepOk, glb: glbOk, units: v.units });
    }
  }
  add("cad_assets_valid", cadOk, cadDetail, { critical: requiresCad, group: "assets" });

  // --- asset metadata, licenses, hashes, registry ---------------------
  const metadataDir = join(projectDir, "meta");
  const assetMetaFiles = existsSync(metadataDir) ? readdirSync(metadataDir).filter((f) => /^asset_.*\.json$/.test(f)).sort() : [];
  const registryPath = join(rootDir, "asset-library/index.json");
  const registry = existsSync(registryPath) ? JSON.parse(readFileSync(registryPath, "utf8")) : { assets: {} };
  let licensesOk = true;
  let hashesOk = true;
  let registryOk = true;
  const assetDetails = [];
  for (const file of assetMetaFiles) {
    let meta;
    try { meta = JSON.parse(readFileSync(join(metadataDir, file), "utf8")); } catch { licensesOk = false; hashesOk = false; registryOk = false; continue; }
    const licenseOk = Boolean(meta.license && typeof meta.license.commercial_use_allowed === "boolean" && meta.license.type && !/unknown|desconhecid/i.test(meta.license.type));
    if (!licenseOk) licensesOk = false;
    const candidates = [...(meta.source_files || []), ...(meta.render_files || [])].map((p) => join(projectDir, p));
    let hashOk = false;
    for (const path of candidates) {
      if (existsSync(path) && `sha256:${sha256File(path)}` === meta.hash) { hashOk = true; break; }
    }
    if (!hashOk) hashesOk = false;
    const reg = Object.values(registry.assets || {}).find((a) => a.asset_id === meta.asset_id || (a.lineage === (meta.asset_id || "").replace(/_v\d+$/, "") && a.hash === meta.hash));
    const regOk = Boolean(reg && reg.status === "APPROVED");
    if (!regOk) registryOk = false;
    assetDetails.push({ asset_id: meta.asset_id, asset_type: meta.asset_type, licenseOk, hashOk, registryOk: regOk, license: meta.license, hash: meta.hash });
  }
  add("asset_licenses_known", licensesOk && assetMetaFiles.length > 0, JSON.stringify(assetDetails.map(({ asset_id, licenseOk }) => ({ asset_id, licenseOk }))), { critical: true, group: "assets" });
  add("asset_hashes_match", hashesOk, JSON.stringify(assetDetails.map(({ asset_id, hashOk }) => ({ asset_id, hashOk }))), { group: "assets" });
  add("registry_approved", registryOk, JSON.stringify(assetDetails.map(({ asset_id, registryOk }) => ({ asset_id, registryOk }))), { critical: true, group: "assets" });

  // --- audio ----------------------------------------------------------
  const mixPath = join(projectDir, "audio/mix.wav");
  const narrationPath = join(projectDir, "audio/narration.wav");
  const mixStats = existsSync(mixPath) ? audioStats(mixPath) : null;
  const narrationStats = existsSync(narrationPath) ? audioStats(narrationPath) : null;
  const audioNotSilent = Boolean(mixStats && narrationStats && mixStats.mean_volume_db > -40 && narrationStats.mean_volume_db > -45);
  add("audio_not_silent", audioNotSilent, JSON.stringify({ mix: mixStats, narration: narrationStats }), { critical: true, group: "audio" });
  const noClipping = Boolean(mixStats && mixStats.peak_level_db !== null && mixStats.peak_level_db <= -0.1 && (mixStats.flat_factor ?? 0) < 0.05);
  add("audio_no_clipping", noClipping, JSON.stringify({ peak: mixStats?.peak_level_db, max: mixStats?.max_volume_db, flat: mixStats?.flat_factor }), { critical: true, group: "audio" });
  const audioSync = Boolean(mixStats && Math.abs((mixStats.duration_seconds || 0) - totalSeconds) <= 0.25);
  add("audio_sync", audioSync, `mix=${mixStats?.duration_seconds}s timeline=${totalSeconds}s`, { critical: true, group: "audio" });
  const audioMetaPath = join(projectDir, "meta/audio_mix.json");
  const audioMeta = existsSync(audioMetaPath) ? JSON.parse(readFileSync(audioMetaPath, "utf8")) : null;
  const sfxOk = Boolean(audioMeta?.sfx && audioMeta.sfx.cues > 0 && audioMeta.sfx.mix && existsSync(join(rootDir, audioMeta.sfx.mix)));
  add("audio_sfx_cues", sfxOk, JSON.stringify(audioMeta?.sfx || null), { group: "audio" });

  // --- previews / visual ----------------------------------------------
  const previewsOk = previewPaths.length > 0 && previewPaths.every((p) => existsSync(p) && statSync(p).size > 20_000);
  add("previews_exist", previewsOk, previewPaths.map((p) => (existsSync(p) ? statSync(p).size : 0)).join(","), { critical: true, group: "visual" });
  const previewSignals = previewPaths.map((p) => (existsSync(p) ? signalStats(p) : { yavg: [], ymax: [], count: 0 }));
  const previewsNotBlank = previewSignals.every((s) => s.count > 0 && s.ymax[0] > 80 && s.yavg[0] > 4);
  add("previews_not_blank", previewsNotBlank, JSON.stringify(previewSignals.map((s) => ({ yavg: s.yavg[0], ymax: s.ymax[0] }))), { group: "visual" });
  const borders = previewsOk ? previewPaths.map((p) => safeAreaBorders(p, project.video.width, project.video.height)) : [];
  const safeAreaOk = previewsOk && borders.every((b) => Object.values(b).every((s) => s.ymax !== null && s.ymax < 120));
  add("safe_area_clear", safeAreaOk, JSON.stringify(borders), { group: "visual" });

  // --- functional animation -------------------------------------------
  const sceneAnimation = [];
  let allScenesAnimated = Array.isArray(project.scenes) && project.scenes.length > 0;
  for (const scene of project.scenes || []) {
    const plan = scene.asset_plan || {};
    let ok = false;
    let detail = "motion graphics";
    if (plan.kind === "svg_template" || plan.kind === "anatomy") {
      const file = plan.kind === "anatomy" ? "piston_rig.svg" : `${scene.scene_id}_diagram.svg`;
      const svgPath = join(projectDir, "assets/svg", file);
      ok = existsSync(svgPath) && readFileSync(svgPath, "utf8").includes('data-anim="');
      detail = ok ? `${file} animado` : `${file} sem data-anim`;
    } else if (plan.kind === "cad" || plan.kind === "procedural_3d" || scene.visual_strategy === "procedural_webgl") {
      const comps = Object.keys(scene.motion?.components || {});
      ok = comps.length > 0 && Boolean(scene.motion?.motion_id);
      detail = ok ? `${scene.motion.motion_id} (${comps.join(",")})` : "MotionSpec ausente";
    } else if (plan.kind === "motion_graphics") {
      ok = true;
    }
    if (!ok) allScenesAnimated = false;
    sceneAnimation.push({ scene_id: scene.scene_id, ok, detail });
  }
  add("scenes_animated", allScenesAnimated, JSON.stringify(sceneAnimation), { group: "visual" });
  const styleName = project.visual_style || "tech_dark";
  const styleOk = existsSync(join(rootDir, "templates/styles", `${styleName}.json`));
  add("visual_style_valid", styleOk, `estilo=${styleName}`, { group: "visual" });

  // --- video ----------------------------------------------------------
  const videoExists = existsSync(videoPath);
  add("video_exists", videoExists, videoPath, { critical: true, group: "format" });
  let videoInfo = null;
  let decodeOk = false;
  let framesStats = null;
  let brightnessDeltas = null;
  if (videoExists) {
    videoInfo = probeVideo(videoPath);
    const decode = run("ffmpeg", ["-v", "error", "-i", videoPath, "-f", "null", "-"]);
    decodeOk = decode.status === 0 && decode.stderr.trim() === "";
    add("video_decodes", decodeOk, decodeOk ? "ffmpeg decode ok" : decode.stderr.slice(0, 300), { critical: true, group: "format" });
    const v = videoInfo.video;
    const spec = project.video;
    const formatOk =
      v.codec === "h264" && v.width === spec.width && v.height === spec.height &&
      Math.abs((v.fps || 0) - spec.fps) < 0.01 && videoInfo.audio.present && videoInfo.audio.codec === "aac";
    add("video_format_matches_spec", formatOk, `video=${v.codec} ${v.width}x${v.height} @${v.fps} audio=${videoInfo.audio.codec}`, { critical: true, group: "format" });
    const totalTolerance = Math.max(4, (project.target_duration_seconds || totalSeconds) * 0.25);
    const durationTargetOk = videoInfo.duration !== null && Math.abs(videoInfo.duration - (project.target_duration_seconds || totalSeconds)) <= totalTolerance;
    const durationTimelineOk = videoInfo.duration !== null && Math.abs(videoInfo.duration - totalSeconds) <= 0.4;
    add("video_duration_matches_timeline", durationTimelineOk, `video=${videoInfo.duration}s timeline=${totalSeconds}s`, { critical: true, group: "format" });
    add("video_duration_in_target_tolerance", durationTargetOk, `video=${videoInfo.duration}s target=${project.target_duration_seconds}s tol=±${totalTolerance.toFixed(1)}s`, { group: "format" });
    framesStats = signalStats(videoPath, "fps=1");
    const notBlank = Boolean(framesStats.count >= 3 && framesStats.ymax.every((y) => y >= 60) && framesStats.yavg.every((y) => y > 3) && framesStats.yavg.reduce((a, b) => a + b, 0) / framesStats.count > 6);
    add("video_frames_not_blank", notBlank, `frames=${framesStats.count} minYMax=${Math.min(...framesStats.ymax)} avgY=${(framesStats.yavg.reduce((a, b) => a + b, 0) / Math.max(1, framesStats.count)).toFixed(1)}`, { critical: true, group: "visual" });
    brightnessDeltas = [];
    for (let i = 1; i < framesStats.yavg.length; i += 1) brightnessDeltas.push(Math.abs(framesStats.yavg[i] - framesStats.yavg[i - 1]));
    const maxDelta = brightnessDeltas.length ? Math.max(...brightnessDeltas) : 0;
    add("video_no_brightness_flashes", maxDelta <= 80, `maxDeltaY=${maxDelta.toFixed(1)}`, { group: "visual" });
  } else {
    for (const [id, opts] of [
      ["video_decodes", { critical: true, group: "format" }],
      ["video_format_matches_spec", { critical: true, group: "format" }],
      ["video_duration_matches_timeline", { critical: true, group: "format" }],
      ["video_duration_in_target_tolerance", { group: "format" }],
      ["video_frames_not_blank", { critical: true, group: "visual" }],
      ["video_no_brightness_flashes", { group: "visual" }],
    ]) add(id, false, "video missing", opts);
  }

  // --- score ----------------------------------------------------------
  const groupChecks = {
    factual: ["fact_check_passed", "sources_traceable", "no_placeholder_sources"],
    clarity: ["script_sections_valid", "subtitles_valid", "captions_cover_narration", "captions_word_synced", "beats_planned"],
    visual: ["previews_not_blank", "video_frames_not_blank", "video_no_brightness_flashes", "safe_area_clear", "scenes_animated", "visual_style_valid"],
    audio: ["audio_not_silent", "audio_no_clipping", "audio_sync", "audio_sfx_cues"],
    assets: ["svg_assets_valid", "cad_assets_valid", "asset_licenses_known", "asset_hashes_match", "registry_approved"],
    format: ["video_exists", "video_decodes", "video_format_matches_spec", "video_duration_matches_timeline", "video_duration_in_target_tolerance"],
  };
  const weights = { factual: 30, clarity: 20, visual: 20, audio: 10, assets: 15, format: 5 };
  const byId = Object.fromEntries(checks.map((c) => [c.id, c]));
  const breakdown = {};
  for (const [group, ids] of Object.entries(groupChecks)) {
    const passed = ids.filter((id) => byId[id]?.ok).length;
    breakdown[group] = {
      score: Number(((weights[group] * passed) / ids.length).toFixed(2)),
      max: weights[group],
      checks: ids.map((id) => ({ id, ok: Boolean(byId[id]?.ok) })),
    };
  }
  const score = Number(Object.values(breakdown).reduce((sum, b) => sum + b.score, 0).toFixed(2));
  const passed = score >= 80 && critical.length === 0;
  const report = {
    schema_version: "1.0",
    project_id: project.project_id,
    profile: project.quality_profile || "standard",
    passed,
    score,
    pass_threshold: 80,
    critical_failures: critical,
    failures,
    breakdown,
    checks,
    explainability: "Score determinístico por critério; falha crítica reprova independentemente do score.",
    claims: factCheck?.claims || [],
    sources: research.sources,
    assets: assetDetails,
    subtitles: { count: srtEntries.length, srt: "audio/captions.srt", vtt: "audio/captions.vtt" },
    audio: { mix: mixStats, narration: narrationStats },
    video: videoInfo,
    video_frames: framesStats,
    previews: { paths: previewPaths, borders },
    timeline: { total_frames: timeline.total_frames, total_seconds: totalSeconds },
    evaluated_at: new Date().toISOString(),
  };
  const out = join(projectDir, "meta/quality-report.json");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(report, null, 2) + "\n");
  return { report, path: out };
}
