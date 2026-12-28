import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { basename, join, relative } from "node:path";
import { hashInput, sha256File } from "../../core/hash.mjs";

function atomicWrite(file, data) {
  mkdirSync(join(file, ".."), { recursive: true });
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, data);
  renameSync(tmp, file);
}

function licenseKnown(license) {
  return Boolean(
    license &&
      typeof license.type === "string" &&
      license.type.trim() !== "" &&
      !/unknown|desconhecid/i.test(license.type) &&
      typeof license.commercial_use_allowed === "boolean",
  );
}

function validationPassed(validation) {
  if (!validation || typeof validation !== "object") return false;
  if (validation.valid === true) return true;
  const booleans = Object.values(validation).filter((v) => typeof v === "boolean");
  if (booleans.length === 0) return false;
  const positiveKeys = Object.keys(validation).filter((k) => typeof validation[k] === "boolean" && !/pending|false|fail/i.test(k));
  return positiveKeys.some((k) => validation[k] === true) && !booleans.includes(false);
}

export class AssetRegistry {
  constructor({ rootDir }) {
    this.rootDir = rootDir;
    this.libraryDir = join(rootDir, "asset-library");
    this.indexFile = join(this.libraryDir, "index.json");
    mkdirSync(this.libraryDir, { recursive: true });
    this.index = this._loadIndex();
  }

  _loadIndex() {
    if (!existsSync(this.indexFile)) return { schema_version: "1.0", assets: {} };
    try {
      const parsed = JSON.parse(readFileSync(this.indexFile, "utf8"));
      return { schema_version: "1.0", assets: parsed.assets || {} };
    } catch {
      return { schema_version: "1.0", assets: {} };
    }
  }

  _saveIndex() {
    atomicWrite(this.indexFile, JSON.stringify(this.index, null, 2) + "\n");
  }

  list(filter = {}) {
    return Object.values(this.index.assets).filter((meta) => {
      if (filter.asset_type && meta.asset_type !== filter.asset_type) return false;
      if (filter.status && meta.status !== filter.status) return false;
      if (filter.tag && !(meta.tags || []).includes(filter.tag)) return false;
      return true;
    });
  }

  get(assetId) {
    return this.index.assets[assetId] || null;
  }

  findReusable({ lineage, asset_type, parametersHash, subject, tags = [], excludeStatus = ["QUARANTINED", "PENDING"] }) {
    const candidates = Object.values(this.index.assets).filter((meta) => {
      if (meta.status !== "APPROVED") return false;
      if (excludeStatus.includes(meta.status)) return false;
      if (asset_type && meta.asset_type !== asset_type) return false;
      if (lineage && meta.lineage !== lineage) return false;
      if (parametersHash && meta.parameters_hash !== parametersHash) return false;
      if (subject && meta.subject !== subject) return false;
      if (tags.length && !tags.every((tag) => (meta.tags || []).includes(tag))) return false;
      return true;
    });
    candidates.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    return candidates[0] || null;
  }

  _nextId(baseId) {
    if (!this.index.assets[baseId] && !existsSync(join(this.libraryDir, baseId))) return baseId;
    let n = 2;
    while (this.index.assets[`${baseId}_v${n}`] || existsSync(join(this.libraryDir, `${baseId}_v${n}`))) n += 1;
    return `${baseId}_v${n}`;
  }

  /**
   * Register an asset. Files are copied into asset-library/<id>/{source,exports}.
   * Reuses an approved asset with the same lineage + parameter hash instead of duplicating.
   */
  register({
    asset_id,
    lineage,
    version = "1",
    asset_type,
    subject = "",
    tags = [],
    units = "",
    scale = "",
    software = "",
    software_version = "",
    parameters = {},
    projectDir,
    source_files = [],
    render_files = [],
    license = {},
    validation = {},
    provenance = {},
    source_project = "",
    hash = null,
    extra_metadata = {},
  }) {
    const parametersHash = hashInput({ asset_type, software, software_version, parameters });
    const existing = this.findReusable({ lineage: lineage || asset_id, asset_type, parametersHash, subject });
    if (existing) {
      const projectList = new Set(existing.reused_by_projects || []);
      if (source_project) projectList.add(source_project);
      existing.reused_by_projects = [...projectList];
      existing.reused_count = (existing.reused_count || 0) + 1;
      existing.updated_at = new Date().toISOString();
      this.index.assets[existing.asset_id] = existing;
      this._saveIndex();
      atomicWrite(join(this.libraryDir, existing.asset_id, "metadata/asset.json"), JSON.stringify(existing, null, 2) + "\n");
      return { reused: true, asset: existing };
    }

    const id = this._nextId(asset_id);
    const dir = join(this.libraryDir, id);
    mkdirSync(join(dir, "source"), { recursive: true });
    mkdirSync(join(dir, "exports"), { recursive: true });
    mkdirSync(join(dir, "metadata"), { recursive: true });

    const storedSource = [];
    const storedRender = [];
    for (const file of source_files) {
      const abs = join(projectDir, file);
      if (!existsSync(abs)) throw new Error(`Source file not found for asset ${asset_id}: ${file}`);
      const destName = basename(file);
      copyFileSync(abs, join(dir, "source", destName));
      storedSource.push(`source/${destName}`);
    }
    for (const file of render_files) {
      const abs = join(projectDir, file);
      if (!existsSync(abs)) throw new Error(`Render file not found for asset ${asset_id}: ${file}`);
      const destName = basename(file);
      copyFileSync(abs, join(dir, "exports", destName));
      storedRender.push(`exports/${destName}`);
    }

    const known = licenseKnown(license);
    const valid = validationPassed(validation);
    const status = known ? (valid ? "APPROVED" : "PENDING") : "QUARANTINED";
    const mainFile = render_files[0] ? join(projectDir, render_files[0]) : null;
    const finalHash = hash || (mainFile && existsSync(mainFile) ? `sha256:${sha256File(mainFile)}` : null);
    const now = new Date().toISOString();
    const meta = {
      schema_version: "1.0",
      asset_id: id,
      lineage: lineage || asset_id,
      version,
      asset_type,
      subject,
      tags,
      units,
      scale,
      software,
      software_version,
      parameters,
      parameters_hash: parametersHash,
      source_method: "generated",
      source_project,
      reused_by_projects: source_project ? [source_project] : [],
      reused_count: 0,
      source_files: storedSource,
      render_files: storedRender,
      license,
      validation,
      hash: finalHash,
      status,
      quarantine_reason: known ? null : "Licença desconhecida ou ausente",
      created_at: now,
      updated_at: now,
      ...extra_metadata,
    };
    const provenanceData = {
      schema_version: "1.0",
      asset_id: id,
      source_project,
      provenance,
      parameters,
      parameters_hash: parametersHash,
      software,
      software_version,
      created_at: now,
    };
    atomicWrite(join(dir, "metadata/asset.json"), JSON.stringify(meta, null, 2) + "\n");
    atomicWrite(join(dir, "metadata/provenance.json"), JSON.stringify(provenanceData, null, 2) + "\n");
    atomicWrite(join(dir, "metadata/validation.json"), JSON.stringify({ asset_id: id, status, validation }, null, 2) + "\n");
    this.index.assets[id] = meta;
    this._saveIndex();
    return { reused: false, asset: meta };
  }

  approve(assetId) {
    const meta = this.get(assetId);
    if (!meta) throw new Error(`Asset not found: ${assetId}`);
    meta.status = "APPROVED";
    meta.quarantine_reason = null;
    meta.updated_at = new Date().toISOString();
    this.index.assets[assetId] = meta;
    this._saveIndex();
    atomicWrite(join(this.libraryDir, assetId, "metadata/asset.json"), JSON.stringify(meta, null, 2) + "\n");
    return meta;
  }

  quarantine(assetId, reason = "Licença desconhecida") {
    const meta = this.get(assetId);
    if (!meta) throw new Error(`Asset not found: ${assetId}`);
    meta.status = "QUARANTINED";
    meta.quarantine_reason = reason;
    meta.updated_at = new Date().toISOString();
    this.index.assets[assetId] = meta;
    this._saveIndex();
    atomicWrite(join(this.libraryDir, assetId, "metadata/asset.json"), JSON.stringify(meta, null, 2) + "\n");
    return meta;
  }

  publicMetadata(assetId) {
    const meta = this.get(assetId);
    if (!meta) return null;
    return { ...meta, library_path: relative(this.rootDir, join(this.libraryDir, assetId)) };
  }
}
