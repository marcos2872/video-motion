import test from "node:test";
import assert from "node:assert/strict";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { findWebAccessBinary } from "../../src/domains/editorial/web_research.mjs";

test("findWebAccessBinary encontra o binário no PI_CODING_AGENT_DIR configurado", () => {
  const agentDir = mkdtempSync(join(tmpdir(), "vmf-pi-agent-"));
  const binDir = join(agentDir, "npm/node_modules/.bin");
  const binary = join(binDir, "pi-web-access-mcp");
  try {
    mkdirSync(binDir, { recursive: true });
    writeFileSync(binary, "#!/bin/sh\n");
    chmodSync(binary, 0o755);
    assert.equal(findWebAccessBinary({ PI_CODING_AGENT_DIR: agentDir }), binary);
  } finally {
    rmSync(agentDir, { recursive: true, force: true });
  }
});
