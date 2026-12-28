import test from "node:test";
import assert from "node:assert/strict";
import { sanitizeSvg, validateSvg } from "../../src/domains/assets/svg/sanitize.mjs";

const good = `<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M0 0 L10 10"/></svg>`;

test("validateSvg accepts a minimal valid SVG", () => {
  const res = validateSvg(good);
  assert.equal(res.valid, true);
  assert.deepEqual(res.viewBox, [0, 0, 100, 100]);
});

test("sanitizeSvg strips scripts, event handlers, foreignObject and external links", () => {
  const dirty = `<svg viewBox="0 0 10 10" onload="alert(1)"><script>alert(1)</script><foreignObject><b>x</b></foreignObject><a href="https://evil.example/x" xlink:href="javascript:alert(1)"><path d="M0 0h1"/></a><g onclick="x()"></g></svg>`;
  const clean = sanitizeSvg(dirty);
  assert.doesNotMatch(clean, /<script/i);
  assert.doesNotMatch(clean, /onload|onclick/i);
  assert.doesNotMatch(clean, /foreignObject/i);
  assert.doesNotMatch(clean, /javascript:/i);
  assert.doesNotMatch(clean, /https:\/\/evil/i);
  assert.match(clean, /<path/);
  assert.equal(validateSvg(clean).valid, true);
});

test("validateSvg rejects unsafe or malformed inputs", () => {
  assert.equal(validateSvg(`<svg><path d="M0 0"/></svg>`).valid, false);
  assert.equal(validateSvg(`<svg viewBox="0 0 10 10"><script>x</script><path d="M0 0"/></svg>`).valid, false);
  assert.equal(validateSvg(`<svg viewBox="0 0 10 10"><path d="M0 0" onclick="x()"/></svg>`).valid, false);
  assert.equal(validateSvg(`<svg viewBox="0 0 10 10"><image href="https://x/y.png"/></svg>`).valid, false);
});
