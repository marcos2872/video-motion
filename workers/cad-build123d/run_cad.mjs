import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const VENV = process.env.CAD_VENV || join(ROOT, ".venv");
const PYTHON = join(VENV, "bin/python");
const REQUIREMENTS = join(ROOT, "workers/cad-build123d/requirements.txt");
const SCRIPT = join(ROOT, "workers/cad-build123d/build_model.py");

function failureDetail(res) {
  return [res.error?.message, res.stderr, res.stdout].filter(Boolean).join("\n").trim();
}

export function ensureCadEnv({ logger = null } = {}) {
  if (!existsSync(PYTHON)) {
    logger?.info?.("cad_venv_create", `criando venv local ${VENV}`);
    const venv = spawnSync("python3", ["-m", "venv", VENV], { encoding: "utf8" });
    if (venv.status !== 0) throw new Error(`Falha ao criar venv Python: ${failureDetail(venv).slice(-500)}`);
  }
  const probe = spawnSync(PYTHON, ["-c", "import build123d"], { encoding: "utf8" });
  if (probe.status !== 0) {
    logger?.info?.("cad_deps_install", "instalando build123d no venv local");
    const pip = spawnSync(PYTHON, ["-m", "pip", "install", "-q", "-r", REQUIREMENTS], { cwd: ROOT, encoding: "utf8", timeout: 600000 });
    if (pip.status !== 0) throw new Error(`Falha ao instalar build123d: ${failureDetail(pip).slice(-800)}`);
  }
  return PYTHON;
}

export function buildCadModel({ projectDir, cadSpecPath = join(projectDir, "cad-spec.json"), logger = null }) {
  if (!existsSync(cadSpecPath)) throw new Error(`CADSpec ausente: ${cadSpecPath}`);
  const python = ensureCadEnv({ logger });
  const res = spawnSync(python, [SCRIPT, cadSpecPath, projectDir], { cwd: ROOT, encoding: "utf8", timeout: 300000, maxBuffer: 32 * 1024 * 1024 });
  if (res.status !== 0) {
    throw new Error(`build123d falhou: ${failureDetail(res).split("\n").slice(-12).join("\n")}`);
  }
  const reportPath = join(projectDir, "assets/cad/report.json");
  if (!existsSync(reportPath)) throw new Error("build123d não gerou assets/cad/report.json");
  return JSON.parse(readFileSync(reportPath, "utf8"));
}
