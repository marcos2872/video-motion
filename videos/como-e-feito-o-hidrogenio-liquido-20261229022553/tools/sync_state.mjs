// Keeps meta/state.json task hashes consistent with the revised beats/storyboard
// and the bespoke SVG assets so later pipeline stages reuse them instead of
// regenerating the generic/piston plan.
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const PROJECT_DIR = join(HERE, "..");
const ROOT = join(HERE, "../../..");

const { hashInput, sha256File } = await import(join(ROOT, "src/core/hash.mjs"));

const statePath = join(PROJECT_DIR, "meta/state.json");
const state = JSON.parse(readFileSync(statePath, "utf8"));
const project = JSON.parse(readFileSync(join(PROJECT_DIR, "project.json"), "utf8"));
const sha = (rel) => sha256File(join(PROJECT_DIR, rel));
const rootSha = (rel) => sha256File(join(ROOT, rel));

const script = sha("meta/script.json");
const research = sha("meta/research.json");
const factCheck = sha("meta/fact-check.json");
const beats = sha("meta/beats.json");
const storyboard = sha("meta/storyboard.json");
const styleName = project.visual_style || "tech_dark";
const editorial = rootSha("src/domains/editorial/editorial.mjs");
const router = rootSha("src/domains/assets/asset_router.mjs");
const llm = rootSha("src/core/llm.mjs");
const contracts = rootSha("src/core/contracts.mjs");

function updateTask(name, inputs, outputRels) {
  const task = state.tasks[name];
  if (!task) {
    console.warn(`task ausente no state: ${name}`);
    return;
  }
  task.status = "completed";
  task.error = null;
  task.input_hash = hashInput(inputs);
  task.outputs = outputRels.map((rel) => {
    const abs = join(PROJECT_DIR, rel);
    return { path: `videos/${project.project_id}/${rel}`, sha256: sha256File(abs), size: statSync(abs).size };
  });
}

const extra = process.argv.slice(2);
if (!extra.length) {
  updateTask(
    "design_beats",
    { script, research, fact_check: factCheck, style: styleName },
    ["meta/beats.json"],
  );
  updateTask(
    "create_storyboard",
    {
      script,
      research,
      fact_check: factCheck,
      beats,
      style: styleName,
      visual_mode: project.visual_mode || "mixed",
      editorial: { editorial, router, llm, contracts },
    },
    ["meta/storyboard.json"],
  );
  console.log("state sincronizado: design_beats, create_storyboard");
}

for (const name of extra) {
  const task = state.tasks[name];
  if (!task) {
    console.warn(`task ausente: ${name}`);
    continue;
  }
  if (name === "produce_scene_assets") {
    const registryIndex = join(ROOT, "asset-library/index.json");
    const inputs = {
      storyboard,
      registry_index: existsSync(registryIndex) ? sha256File(registryIndex) : null,
      generators: {
        anatomy: rootSha("src/domains/assets/svg/anatomy_build.mjs"),
        anatomy_adapter: rootSha("src/domains/assets/svg/anatomy_adapter.mjs"),
        svg_template: rootSha("src/domains/assets/svg/template.mjs"),
        svg_wankel: rootSha("src/domains/assets/svg/wankel.mjs"),
        svg_adapter: rootSha("src/domains/assets/svg/adapter.mjs"),
        cad: rootSha("src/domains/assets/cad/build_model.py"),
        cad_runner: rootSha("src/domains/assets/cad/runner.mjs"),
        cad_requirements: rootSha("src/domains/assets/cad/requirements.txt"),
        theme: rootSha("templates/styles/tech_dark.json"),
        full_project: rootSha("apps/remotion/src/full/FullProject.tsx"),
      },
      cad_spec: sha("cad-spec.json"),
    };
    task.input_hash = hashInput(inputs);
    console.log("input_hash atualizado: produce_scene_assets");
  }
  task.outputs = task.outputs.map((out) => {
    const rel = out.path.replace(new RegExp(`^videos/${project.project_id}/`), "");
    const abs = join(PROJECT_DIR, rel);
    return { path: out.path, sha256: sha256File(abs), size: statSync(abs).size };
  });
  console.log(`outputs atualizados: ${name} (${task.outputs.length})`);
}

writeFileSync(statePath, JSON.stringify(state, null, 2) + "\n");
