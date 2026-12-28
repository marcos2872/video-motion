import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { splitSentences } from "../../orchestrator/lib/editorial.mjs";

export function parseWav(buffer) {
  if (buffer.length < 44 || buffer.subarray(0, 4).toString() !== "RIFF" || buffer.subarray(8, 12).toString() !== "WAVE") {
    throw new Error("Invalid WAV response");
  }
  let offset = 12;
  let fmt = null;
  let dataSize = null;
  while (offset + 8 <= buffer.length) {
    const id = buffer.subarray(offset, offset + 4).toString("ascii");
    const size = buffer.readUInt32LE(offset + 4);
    const body = offset + 8;
    if (id === "fmt ") {
      fmt = {
        audioFormat: buffer.readUInt16LE(body),
        channels: buffer.readUInt16LE(body + 2),
        sampleRate: buffer.readUInt32LE(body + 4),
        byteRate: buffer.readUInt32LE(body + 8),
        blockAlign: buffer.readUInt16LE(body + 12),
        bitsPerSample: buffer.readUInt16LE(body + 14),
      };
    } else if (id === "data") {
      dataSize = Math.min(size, buffer.length - body);
    }
    offset = body + size + (size % 2);
  }
  if (!fmt || dataSize === null) throw new Error("WAV missing fmt/data chunk");
  const seconds = dataSize / fmt.byteRate;
  const frames = dataSize / fmt.blockAlign;
  return { ...fmt, dataSize, frames, duration_seconds: Number(seconds.toFixed(4)) };
}

export function getBosonConfig(env = process.env) {
  const url = env.BOSON_AI_URL || "https://api.boson.ai/v1/audio/speech";
  const apiKey = env.BOSON_AI_KEY || env.BOSON_API_KEY || "";
  const model = env.BOSON_TTS_MODEL || "higgs-tts-3.1";
  const voice = env.BOSON_TTS_VOICE || "louise";
  const language = env.BOSON_TTS_LANGUAGE || "por";
  if (!apiKey) return null;
  return {
    url,
    apiKey,
    model,
    voice,
    language,
    timeoutMs: Number(env.BOSON_TTS_TIMEOUT_MS || 60000),
    maxAttempts: Number(env.BOSON_TTS_MAX_ATTEMPTS || 4),
    pricePerMillionChars: Number(env.BOSON_TTS_PRICE_PER_M_CHARS || 14),
  };
}

async function synthOneOnce({ text, config, fetchImpl }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);
  try {
    const res = await fetchImpl(config.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: config.model,
        input: text,
        voice: config.voice,
        response_format: "wav",
        language: config.language,
        normalize: true,
        timestamps: false,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      const safeBody = body.replace(/bai-[A-Za-z0-9_-]+/g, "<redacted>").slice(0, 240);
      const err = new Error(`Boson TTS HTTP ${res.status}: ${safeBody}`);
      err.retryable = res.status === 429 || res.status >= 500;
      throw err;
    }
    const contentType = res.headers.get("content-type") || "";
    if (contentType && !/audio|octet-stream/i.test(contentType)) {
      throw new Error(`Boson TTS unexpected content-type: ${contentType}`);
    }
    const buffer = Buffer.from(await res.arrayBuffer());
    const wav = parseWav(buffer);
    return { buffer, wav };
  } finally {
    clearTimeout(timer);
  }
}

async function synthOne({ text, config, fetchImpl, logger = null }) {
  const maxAttempts = Number(config.maxAttempts || 4);
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await synthOneOnce({ text, config, fetchImpl });
    } catch (error) {
      lastError = error;
      const retryable = error.retryable === true || error.name === "AbortError" || /fetch failed|ECONNRESET|ETIMEDOUT/i.test(error.message || "");
      if (!retryable || attempt === maxAttempts) throw error;
      const delay = 500 * 2 ** (attempt - 1);
      if (logger) logger.warn?.("boson_tts_retry", `tentativa ${attempt} falhou (${String(error.message).slice(0, 80)}); retry em ${delay}ms`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw lastError;
}

export async function synthesizeWithBoson({ script, outDir, config, fetchImpl = globalThis.fetch, concurrency = Number(process.env.BOSON_TTS_CONCURRENCY || 2), logger = null }) {
  mkdirSync(outDir, { recursive: true });
  const sections = [];
  const jobs = [];
  for (const section of script.sections) {
    const sentences = splitSentences(section.narration);
    sentences.forEach((text, idx) => {
      jobs.push({ sectionId: section.id, idx, text });
    });
  }

  // Boson is a paid external provider; sentences already on disk are not
  // re-requested if the task is retried with the same input.
  const results = new Map();
  let cursor = 0;
  async function worker() {
    while (cursor < jobs.length) {
      const job = jobs[cursor++];
      const fileName = `${job.sectionId}_s${String(job.idx + 1).padStart(2, "0")}.wav`;
      const filePath = join(outDir, fileName);
      const { buffer, wav } = await synthOne({ text: job.text, config, fetchImpl, logger });
      writeFileSync(filePath, buffer);
      results.set(`${job.sectionId}:${job.idx}`, {
        index: job.idx,
        text: job.text,
        file: fileName,
        duration_seconds: wav.duration_seconds,
        frames: wav.frames,
        sample_rate: wav.sampleRate,
        channels: wav.channels,
        sample_width: wav.bitsPerSample / 8,
        bytes: buffer.length,
      });
    }
  }
  const workers = Array.from({ length: Math.min(concurrency, jobs.length) }, () => worker());
  await Promise.all(workers);

  for (const section of script.sections) {
    const count = splitSentences(section.narration).length;
    const sentences = [];
    for (let i = 0; i < count; i += 1) sentences.push(results.get(`${section.id}:${i}`));
    sections.push({ section_id: section.id, sentences });
  }
  const totalChars = jobs.reduce((sum, j) => sum + j.text.length, 0);
  const totalSeconds = sections.reduce((sum, s) => sum + s.sentences.reduce((a, x) => a + x.duration_seconds, 0), 0);
  const cost = (totalChars / 1_000_000) * (config.pricePerMillionChars || 0);
  if (logger) logger.info?.("boson_tts_complete", `${jobs.length} frases, ${totalChars} caracteres, ${totalSeconds.toFixed(2)}s de áudio`);
  const timings = {
    schema_version: "1.0",
    provider: "boson-higgs-tts",
    engine: config.model,
    voice: config.voice,
    language: config.language,
    speed_wpm: null,
    sample_rate: sections[0]?.sentences[0]?.sample_rate || 24000,
    total_chars: totalChars,
    total_sentences: jobs.length,
    total_duration_seconds: Number(totalSeconds.toFixed(3)),
    estimated_cost: Number(cost.toFixed(6)),
    sections,
    usage: { requests: jobs.length, input_chars: totalChars, audio_bytes: [...results.values()].reduce((a, s) => a + s.bytes, 0) },
  };
  return { timings, cost };
}
