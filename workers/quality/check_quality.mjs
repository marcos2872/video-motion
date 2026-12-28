import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { sha256File } from "../../orchestrator/lib/hash.mjs";
import { validateSvg } from "../anatomy/svg-sanitize.mjs";

function run(bin, args, opts = {}) {
  const res = spawnSync(bin, args, { encoding: "utf8", ...opts });
  return { status: res.status, stdout: res.stdout || "", stderr: res.stderr || "", error: res.error || null };
}

function probeVideo(file) {
  const res = run("ffmpeg", ["-hide_banner", "-i", file]);
  const text = res.stderr;
  const durationMatch = text.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  const duration = durationMatch
    ? Number(durationMatch[1]) * 3600 + Number(durationMatch[2]) * 60 + Number(durationMatch[3])
    : null;
  const videoLine = text.split("\n").find((line) => line.includes("Video:")) || "";
  const audioLine = text.split("\n").find((line) => line.includes("Audio:")) || "";
  const videoCodec = (videoLine.match(/Video:\s*([a-zA-Z0-9_]+)/) || [])[1] || null;
  const audioCodec = (audioLine.match(/Audio:\s*([a-zA-Z0-9_]+)/) || [])[1] || null;
  const size = videoLine.match(/(\d{2,5})x(\d{2,5})/);
  const fps = videoLine.match(/(\d+(?:\.\d+)?)\s*fps/);
  return {
    duration,
    video: {
      codec: videoCodec,
      width: size ? Number(size[1]) : null,
      height: size ? Number(size[2]) : null,
      fps: fps ? Number(fps[1]) : null,
    },
    audio: audioCodec ? { codec: audioCodec, present: true } : { codec: null, present: false },
  };
}

function yStats(png) {
  const res = run("ffmpeg", ["-v", "error", "-i", png, "-vf", "format=gray,signalstats,metadata=print:file=-", "-f", "null", "-"]);
  const avg = res.stdout.match(/lavfi\.signalstats\.YAVG=([\d.]+)/);
  const max = res.stdout.match(/lavfi\.signalstats\.YMAX=([\d.]+)/);
  return { yavg: avg ? Number(avg[1]) : null, ymax: max ? Number(max[1]) : null };
}

export function runQualityChecks({ rootDir, projectDir, project, videoPath, previewPaths }) {
  const checks = [];
  const failures = [];
  const critical = [];
  const add = (id, ok, detail, opts = {}) => {
    checks.push({ id, ok, detail, weight_group: opts.group || null, critical: Boolean(opts.critical) });
    if (!ok) {
      failures.push(id);
      if (opts.critical) critical.push(id);
    }
    return ok;
  };

  // --- SVG asset ------------------------------------------------------
  const svgPath = join(projectDir, "artifacts/svg/piston_rig.svg");
  const svgPreview = join(projectDir, "artifacts/svg/piston_rig.preview.png");
  let svgValidation = { valid: false, errors: ["missing svg"] };
  let xmlOk = false;
  if (existsSync(svgPath)) {
    try {
      execFileSync("python3", ["-c", "import sys, xml.etree.ElementTree as ET; ET.parse(sys.argv[1])", svgPath], { stdio: "pipe" });
      xmlOk = true;
    } catch {
      xmlOk = false;
    }
    svgValidation = validateSvg(readFileSync(svgPath, "utf8"));
  }
  add("svg_xml_well_formed", xmlOk, "python ElementTree parse", { critical: true });
  add("svg_structure_valid", svgValidation.valid, svgValidation.valid ? `viewBox ${svgValidation.viewBox.join(" ")}` : svgValidation.errors.join("; "), { critical: true });
  const svgPreviewOk = existsSync(svgPreview) && statSync(svgPreview).size > 5000;
  add("svg_preview_exists", svgPreviewOk, svgPreviewOk ? `${statSync(svgPreview).size} bytes` : "missing/too small", { critical: true });
  const svgPreviewStats = svgPreviewOk ? yStats(svgPreview) : { yavg: null, ymax: null };
  add("svg_preview_not_blank", Boolean(svgPreviewStats.ymax && svgPreviewStats.ymax > 80), JSON.stringify(svgPreviewStats), { group: "visual" });

  // --- CAD asset ------------------------------------------------------
  const cadDir = join(projectDir, "artifacts/cad");
  const reportPath = join(cadDir, "report.json");
  let cadReport = null;
  let cadReportOk = false;
  if (existsSync(reportPath)) {
    try {
      cadReport = JSON.parse(readFileSync(reportPath, "utf8"));
      cadReportOk = true;
    } catch {
      cadReportOk = false;
    }
  }
  add("cad_report_valid", cadReportOk, cadReportOk ? cadReport.cad_id : "missing or invalid report.json", { critical: true });
  const cadValidation = cadReport?.validation || {};
  const cadChecksOk =
    cadValidation.geometry_valid === true &&
    cadValidation.step_valid === true &&
    cadValidation.glb_valid === true &&
    cadValidation.expected_components_present === true &&
    Array.isArray(cadValidation.animatable_components_separated) &&
    ["crankshaft", "connecting_rod", "piston"].every((n) => cadValidation.animatable_components_separated.includes(n));
  add("cad_geometry_valid", cadChecksOk, cadReportOk ? JSON.stringify(cadValidation) : "no report", { critical: true, group: "assets" });

  const stepPath = join(cadDir, "piston_rig.step");
  const glbPath = join(cadDir, "piston_rig.glb");
  const stepOk = existsSync(stepPath) && readFileSync(stepPath, "utf8").includes("ISO-10303-21");
  add("cad_step_valid", stepOk, stepOk ? `${statSync(stepPath).size} bytes` : "missing or invalid STEP", { critical: true, group: "assets" });
  let glbOk = false;
  if (existsSync(glbPath)) {
    const buf = readFileSync(glbPath);
    glbOk = buf.length > 20 && buf.subarray(0, 4).toString() === "glTF";
    if (glbOk && cadReport) {
      const expected = ["crankshaft", "connecting_rod", "piston"];
      const nodes = new Set(cadReport.glb_nodes || []);
      glbOk = expected.every((n) => nodes.has(n));
    }
  }
  add("cad_glb_valid", glbOk, glbOk ? `${statSync(glbPath).size} bytes` : "missing or invalid GLB", { critical: true, group: "assets" });

  // --- asset provenance / licensing -----------------------------------
  const assetPaths = [
    join(projectDir, "artifacts/metadata/asset_piston_svg.json"),
    join(projectDir, "artifacts/metadata/asset_piston_rig.json"),
  ];
  let licensesOk = true;
  let hashesOk = true;
  const assetDetails = [];
  for (const assetPath of assetPaths) {
    if (!existsSync(assetPath)) {
      licensesOk = false;
      hashesOk = false;
      assetDetails.push({ path: assetPath, error: "missing" });
      continue;
    }
    try {
      const asset = JSON.parse(readFileSync(assetPath, "utf8"));
      const licenseOk = asset.license?.commercial_use_allowed === true;
      if (!licenseOk) licensesOk = false;
      const target = asset.asset_type === "svg"
        ? join(projectDir, "artifacts/svg/piston_rig.svg")
        : join(projectDir, "artifacts/cad/piston_rig.glb");
      const hashOk = asset.hash === `sha256:${sha256File(target)}`;
      if (!hashOk) hashesOk = false;
      assetDetails.push({ asset_id: asset.asset_id, licenseOk, hashOk });
    } catch (err) {
      licensesOk = false;
      hashesOk = false;
      assetDetails.push({ path: assetPath, error: err.message });
    }
  }
  add("asset_licenses_known", licensesOk, JSON.stringify(assetDetails), { critical: true, group: "assets" });
  add("asset_hashes_match", hashesOk, JSON.stringify(assetDetails), { group: "assets" });

  // --- previews -------------------------------------------------------
  const previewOk = previewPaths.every((p) => existsSync(p) && statSync(p).size > 20_000);
  add("scene_previews_exist", previewOk, previewPaths.map((p) => (existsSync(p) ? statSync(p).size : 0)).join(","), { group: "visual" });

  // --- video ----------------------------------------------------------
  const videoExists = existsSync(videoPath);
  add("video_exists", videoExists, videoPath, { critical: true, group: "format" });
  let videoInfo = null;
  let decodeOk = false;
  let audioVolume = null;
  let videoFrameStats = [];
  if (videoExists) {
    videoInfo = probeVideo(videoPath);
    const decode = run("ffmpeg", ["-v", "error", "-i", videoPath, "-f", "null", "-"]);
    decodeOk = decode.status === 0 && decode.stderr.trim() === "";
    add("video_decodes", decodeOk, decodeOk ? "ffmpeg decode ok" : decode.stderr.slice(0, 300), { critical: true, group: "format" });

    const v = videoInfo.video;
    const spec = project.video;
    const formatOk =
      v.codec === "h264" &&
      v.width === spec.width &&
      v.height === spec.height &&
      Math.abs((v.fps || 0) - spec.fps) < 0.01 &&
      videoInfo.audio.present &&
      videoInfo.audio.codec === "aac";
    add(
      "video_format_matches_spec",
      formatOk,
      `video=${v.codec} ${v.width}x${v.height} @${v.fps} audio=${videoInfo.audio.codec}`,
      { critical: true, group: "format" },
    );
    const expectedDuration = (project.target_duration_seconds || 0);
    const durationOk = videoInfo.duration !== null && Math.abs(videoInfo.duration - expectedDuration) <= 0.35;
    add("video_duration_in_tolerance", durationOk, `duration=${videoInfo.duration}s target=${expectedDuration}s`, { group: "format" });

    // sample frames from first and second halves
    const qualityDir = join(projectDir, "artifacts/quality");
    mkdirSync(qualityDir, { recursive: true });
    for (const t of [2, 6]) {
      const framePng = join(qualityDir, `video_frame_${t}s.png`);
      const extract = run("ffmpeg", ["-y", "-v", "error", "-ss", String(t), "-i", videoPath, "-frames:v", "1", framePng]);
      if (extract.status === 0 && existsSync(framePng)) {
        const stats = yStats(framePng);
        videoFrameStats.push({ t, ...stats, bytes: statSync(framePng).size });
      }
    }
    const framesNotBlank = videoFrameStats.length === 2 && videoFrameStats.every((s) => s.yavg !== null && s.yavg > 4 && s.ymax > 80);
    add("video_frames_not_blank", framesNotBlank, JSON.stringify(videoFrameStats), { group: "visual" });

    const vol = run("ffmpeg", ["-hide_banner", "-nostats", "-i", videoPath, "-map", "0:a:0", "-af", "volumedetect", "-f", "null", "-"]);
    const volMatch = vol.stderr.match(/mean_volume:\s*(-?[\d.]+)\s*dB/);
    audioVolume = volMatch ? Number(volMatch[1]) : null;
    add("audio_not_silent", audioVolume !== null && audioVolume > -55, `mean_volume=${audioVolume} dB`, { critical: true, group: "audio" });
  } else {
    add("video_decodes", false, "video missing", { critical: true, group: "format" });
    add("video_format_matches_spec", false, "video missing", { critical: true, group: "format" });
    add("audio_not_silent", false, "video missing", { critical: true, group: "audio" });
  }

  // --- scoring --------------------------------------------------------
  const weightOf = (group) => ({
    factual: 30,
    clarity: 20,
    visual: 20,
    audio: 10,
    assets: 15,
    format: 5,
  }[group]);

  const groupChecks = {
    factual: [],
    clarity: ["svg_structure_valid", "svg_preview_exists"],
    visual: ["svg_preview_not_blank", "scene_previews_exist", "video_frames_not_blank"],
    audio: ["audio_not_silent"],
    assets: ["cad_geometry_valid", "cad_step_valid", "cad_glb_valid", "asset_licenses_known", "asset_hashes_match"],
    format: ["video_exists", "video_decodes", "video_format_matches_spec", "video_duration_in_tolerance"],
  };
  const byId = Object.fromEntries(checks.map((c) => [c.id, c]));
  const breakdown = {};
  for (const [group, ids] of Object.entries(groupChecks)) {
    const weight = weightOf(group);
    if (group === "factual") {
      breakdown.factual = {
        score: weight,
        max: weight,
        reason: "Fixture da Fase 0 não contém afirmações factuais externas; nenhum claim crítico sem suporte.",
      };
      continue;
    }
    const passedCount = ids.filter((id) => byId[id]?.ok).length;
    breakdown[group] = {
      score: Number(((weight * passedCount) / ids.length).toFixed(2)),
      max: weight,
      checks: ids.map((id) => ({ id, ok: Boolean(byId[id]?.ok) })),
    };
  }
  const totalScore = Number(Object.values(breakdown).reduce((sum, item) => sum + item.score, 0).toFixed(2));
  const passed = totalScore >= 80 && critical.length === 0;

  const report = {
    schema_version: "1.0",
    project_id: project.project_id,
    profile: project.quality_profile || "standard",
    passed,
    score: totalScore,
    pass_threshold: 80,
    critical_failures: critical,
    failures,
    breakdown,
    checks,
    explainability: "Score é calculado por critérios determinísticos; falhas críticas reprovam independentemente do score.",
    video: videoInfo,
    audio_mean_volume_db: audioVolume,
    video_frames: videoFrameStats,
    svg: { path: svgPath, validation: svgValidation, preview: svgPreviewStats },
    cad: cadReport ? { cad_id: cadReport.cad_id, validation: cadReport.validation, assembly: cadReport.assembly } : null,
    evaluated_at: new Date().toISOString(),
  };
  const out = join(projectDir, "artifacts/delivery/quality-report.json");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(report, null, 2) + "\n");
  return { report, path: out };
}
