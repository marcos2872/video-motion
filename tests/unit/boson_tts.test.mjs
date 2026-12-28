import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseWav, synthesizeWithBoson } from "../../src/domains/audio/boson_tts.mjs";

function makeWav(durationSeconds = 0.5, sampleRate = 24000, channels = 1, bits = 16) {
  const samples = Math.round(durationSeconds * sampleRate);
  const blockAlign = channels * (bits / 8);
  const dataSize = samples * blockAlign;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(channels, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * blockAlign, 28);
  buf.writeUInt16LE(blockAlign, 32);
  buf.writeUInt16LE(bits, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(dataSize, 40);
  return buf;
}

test("parseWav reads duration and format from RIFF header", () => {
  const wav = parseWav(makeWav(1.25));
  assert.equal(wav.sampleRate, 24000);
  assert.equal(wav.channels, 1);
  assert.equal(wav.duration_seconds, 1.25);
});

test("synthesizeWithBoson writes per-sentence WAVs, timings and cost", async () => {
  const dir = mkdtempSync(join(tmpdir(), "vmf-boson-"));
  try {
    const script = {
      sections: [
        { id: "sec_001", narration: "Primeira frase aqui. Segunda frase aqui." },
        { id: "sec_002", narration: "Terceira frase aqui." },
      ],
    };
    const calls = [];
    const fetchImpl = async (url, init) => {
      const body = JSON.parse(init.body);
      calls.push(body);
      assert.equal(init.headers.Authorization, "Bearer bai-test-key");
      assert.equal(body.model, "higgs-tts-3.1");
      assert.equal(body.response_format, "wav");
      assert.equal(body.language, "por");
      const wav = makeWav(0.4);
      return {
        ok: true,
        status: 200,
        headers: { get: () => "audio/wav" },
        arrayBuffer: async () => wav.buffer.slice(wav.byteOffset, wav.byteOffset + wav.byteLength),
      };
    };
    const res = await synthesizeWithBoson({
      script,
      outDir: dir,
      config: { url: "https://api.boson.ai/v1/audio/speech", apiKey: "bai-test-key", model: "higgs-tts-3.1", voice: "louise", language: "por", timeoutMs: 5000, pricePerMillionChars: 14, maxAttempts: 1 },
      fetchImpl,
      concurrency: 1,
    });
    assert.equal(calls.length, 3);
    assert.equal(res.timings.provider, "boson-higgs-tts");
    assert.equal(res.timings.total_sentences, 3);
    assert.equal(res.timings.sections[0].sentences.length, 2);
    assert.ok(Math.abs(res.timings.total_duration_seconds - 1.2) < 1e-6);
    assert.ok(res.cost > 0);
    assert.deepEqual(readdirSync(dir).sort(), ["sec_001_s01.wav", "sec_001_s02.wav", "sec_002_s01.wav"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("transient 5xx is retried and secret is redacted from errors", async () => {
  const dir = mkdtempSync(join(tmpdir(), "vmf-boson-"));
  try {
    let attempts = 0;
    const fetchImpl = async () => {
      attempts += 1;
      if (attempts === 1) return { ok: false, status: 500, text: async () => '{"error":"CUDA OOM"}' };
      const wav = makeWav(0.2);
      return { ok: true, status: 200, headers: { get: () => "audio/wav" }, arrayBuffer: async () => wav.buffer.slice(wav.byteOffset, wav.byteOffset + wav.byteLength) };
    };
    const script = { sections: [{ id: "sec_001", narration: "Uma frase de teste." }] };
    const res = await synthesizeWithBoson({
      script, outDir: dir,
      config: { url: "https://api.boson.ai/v1/audio/speech", apiKey: "bai-super-secret", model: "higgs-tts-3.1", voice: "louise", language: "por", timeoutMs: 5000, maxAttempts: 2 },
      fetchImpl, concurrency: 1,
    });
    assert.equal(attempts, 2);
    assert.equal(res.timings.total_sentences, 1);

    const failFetch = async () => ({ ok: false, status: 400, text: async () => 'bad key bai-super-secret' });
    await assert.rejects(
      () => synthesizeWithBoson({
        script, outDir: dir,
        config: { url: "https://api.boson.ai/v1/audio/speech", apiKey: "bai-super-secret", model: "higgs-tts-3.1", voice: "louise", language: "por", timeoutMs: 5000, maxAttempts: 1 },
        fetchImpl: failFetch, concurrency: 1,
      }),
      (error) => !String(error.message).includes("bai-super-secret"),
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("default config uses native pt-BR masculine reference and pitch_low instead of foreign-accent preset", async () => {
  const { getBosonConfig, buildPayload, plainTextChars } = await import("../../src/domains/audio/boson_tts.mjs");
  const cfg = getBosonConfig({ BOSON_AI_URL: "https://api.boson.ai/v1/audio/speech", BOSON_AI_KEY: "bai-test" });
  assert.equal(cfg.voice, null);
  assert.equal(cfg.persona, "masculina");
  assert.equal(cfg.prosody, "pitch_low");
  assert.equal(cfg.tempo, 1.22);
  assert.equal(cfg.reference.source, "persona:masculina");
  assert.match(cfg.reference.audio, /^data:audio\/mpeg;base64,/);
  assert.match(cfg.reference.text, /Declaração Universal/);
  const payload = buildPayload("Olá, Brasil.", cfg);
  assert.equal(payload.input, "<|prosody:pitch_low|>Olá, Brasil.");
  assert.equal(payload.ref_audio, cfg.reference.audio);
  assert.equal(payload.voice, undefined);
  assert.equal(payload.language, "por");
  assert.equal(plainTextChars(payload.input), 12);
  const custom = getBosonConfig({ BOSON_AI_KEY: "bai-test", BOSON_TTS_VOICE: "adam", BOSON_TTS_PROSODY: "none" });
  assert.equal(custom.voice, "adam");
  assert.equal(custom.reference, null);
  assert.equal(custom.prosody, null);
});

test("runTts não cai em fallback quando Boson não está configurado e preserva áudio existente", async () => {
  const { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { runTts } = await import("../../src/domains/audio/pipeline.mjs");
  const dir = mkdtempSync(join(tmpdir(), "vmf-tts-noBoson-"));
  const sentencesDir = join(dir, "audio/sentences");
  mkdirSync(sentencesDir, { recursive: true });
  writeFileSync(join(sentencesDir, "existing.wav"), "keep me");
  const saved = { url: process.env.BOSON_AI_URL, key: process.env.BOSON_AI_KEY, api: process.env.BOSON_API_KEY };
  delete process.env.BOSON_AI_URL; delete process.env.BOSON_AI_KEY; delete process.env.BOSON_API_KEY;
  try {
    await assert.rejects(
      () => runTts({ rootDir: dir, projectDir: dir, script: { language: "pt-BR", sections: [] } }),
      /Boson TTS não configurado/,
    );
    assert.ok(existsSync(join(sentencesDir, "existing.wav")), "runTts não deve apagar áudio existente ao falhar");
    assert.deepEqual(readdirSync(join(dir, "audio")).filter((f) => f.startsWith(".sentences.tmp-")), []);
  } finally {
    if (saved.url !== undefined) process.env.BOSON_AI_URL = saved.url;
    if (saved.key !== undefined) process.env.BOSON_AI_KEY = saved.key;
    if (saved.api !== undefined) process.env.BOSON_API_KEY = saved.api;
    rmSync(dir, { recursive: true, force: true });
  }
});
