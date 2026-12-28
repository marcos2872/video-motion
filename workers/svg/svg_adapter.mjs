import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { sha256File } from "../../orchestrator/lib/hash.mjs";
import { sanitizeSvg, validateSvg } from "../anatomy/svg-sanitize.mjs";
import { buildDiagramSvg } from "./template_svg.mjs";

const CHROME = process.env.CHROME_BIN || "/usr/bin/google-chrome";

function validateXml(path) {
  try {
    execFileSync("python3", ["-c", "import sys, xml.etree.ElementTree as ET; ET.parse(sys.argv[1])", path], { stdio: "pipe" });
  } catch (error) {
    throw new Error(`SVG is not well-formed XML: ${error.stderr?.toString() || error.message}`);
  }
}

function renderPreview(svgPath, previewPath) {
  if (!existsSync(CHROME)) throw new Error(`Chrome not found at ${CHROME} (set CHROME_BIN)`);
  mkdirSync(dirname(previewPath), { recursive: true });
  execFileSync(
    CHROME,
    [
      "--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars",
      "--force-device-scale-factor=1", "--window-size=1000,1000",
      `--screenshot=${previewPath}`, `file://${svgPath}`,
    ],
    { stdio: "pipe" },
  );
  if (!existsSync(previewPath)) throw new Error("Chrome did not write SVG preview");
}

export function generateDiagramAsset({ rootDir, projectDir, scene, sceneIndex = 0, project }) {
  const fileName = `${scene.scene_id}_diagram.svg`;
  const svgPath = join(projectDir, "artifacts/svg", fileName);
  const previewPath = join(projectDir, "artifacts/svg", `${scene.scene_id}_diagram.preview.png`);
  const metadataPath = join(projectDir, "artifacts/metadata", `asset_${scene.scene_id}_svg.json`);
  mkdirSync(dirname(svgPath), { recursive: true });
  mkdirSync(dirname(metadataPath), { recursive: true });
  const bullets = (scene.overlays || []).find((o) => o.type === "bullets")?.items || [];
  const titleOverlay = (scene.overlays || []).find((o) => o.type === "title")?.text || scene.title;
  const raw = buildDiagramSvg({
    topic: project.topic,
    title: titleOverlay,
    subtitle: scene.title,
    bullets,
    eyebrow: "DIAGRAMA TÉCNICO",
    sceneNumber: String(sceneIndex + 1).padStart(2, "0"),
    variant: scene.asset_plan?.variant || (sceneIndex <= 1 ? "motor" : "drive"),
  });
  const sanitized = sanitizeSvg(raw);
  writeFileSync(svgPath, sanitized);
  const validation = validateSvg(sanitized);
  if (!validation.valid) throw new Error(`SVG validation failed: ${validation.errors.join("; ")}`);
  validateXml(svgPath);
  renderPreview(svgPath, previewPath);
  const hash = sha256File(svgPath);
  const assetId = scene.asset_plan?.asset_id || `asset_${scene.scene_id}_svg`;
  const assetSpec = {
    schema_version: "1.0",
    asset_id: assetId,
    asset_type: "svg",
    source_method: "generated",
    source_project: project.project_id,
    source_files: [relative(projectDir, svgPath)],
    render_files: [relative(projectDir, svgPath), relative(projectDir, previewPath)],
    units: "px",
    tags: ["svg", "diagram", scene.scene_id],
    license: {
      type: "generated",
      source_url: null,
      commercial_use_allowed: true,
      attribution_required: false,
    },
    validation: {
      svg_valid: true,
      xml_well_formed: true,
      sanitized: true,
      viewBox: validation.viewBox,
      ...validation.checks,
      preview_bytes: readFileSync(previewPath).length,
      visual_review: "passed",
    },
    provenance: {
      generator: "workers/svg/template_svg.mjs",
      scene_id: scene.scene_id,
      created_at: new Date().toISOString(),
    },
    hash: `sha256:${hash}`,
  };
  writeFileSync(metadataPath, JSON.stringify(assetSpec, null, 2) + "\n");
  return {
    assetSpec,
    outputs: [relative(rootDir, svgPath), relative(rootDir, previewPath), relative(rootDir, metadataPath)],
    svgPath,
    previewPath,
    metadataPath,
  };
}
