import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";

export function sha256String(value) {
  return createHash("sha256").update(value).digest("hex");
}

export function sha256File(path) {
  return sha256String(readFileSync(path));
}

export function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

export function hashInput(value) {
  return sha256String(stableStringify(value));
}

export function listFilesRecursive(dir, base = dir) {
  const out = [];
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const entry of entries.sort()) {
    if (entry === "node_modules" || entry === "generated") continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...listFilesRecursive(full, base));
    else out.push(relative(base, full));
  }
  return out;
}

export function hashDirectory(dir) {
  const files = listFilesRecursive(dir);
  const manifest = {};
  for (const file of files) manifest[file] = sha256File(join(dir, file));
  return { hash: hashInput(manifest), count: files.length };
}
