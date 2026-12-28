import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SAMPLE_RATE = 48000;
export const SFX_NAMES = ["whoosh", "click", "pop", "hit", "riser", "tick"];

function seedFor(name) {
  let hash = 2166136261;
  for (const ch of String(name)) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  return hash >>> 0;
}

function noise(seed) {
  let state = seed || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) / 0xffffffff) * 2 - 1;
  };
}

function envelope(t, duration, attack = 0.02, release = 0.25) {
  const attackFactor = Math.min(1, t / Math.max(0.001, attack));
  const releaseStart = Math.max(0, duration - release);
  const releaseFactor = t > releaseStart ? Math.max(0, (duration - t) / Math.max(0.001, duration - releaseStart)) : 1;
  return Math.min(attackFactor, releaseFactor);
}

function renderMono(name) {
  const duration = name === "riser" ? 0.55 : name === "whoosh" ? 0.42 : name === "hit" ? 0.32 : 0.16;
  const frames = Math.round(SAMPLE_RATE * duration);
  const out = new Float32Array(frames);
  const rand = noise(seedFor(name));
  for (let i = 0; i < frames; i += 1) {
    const t = i / SAMPLE_RATE;
    const p = t / duration;
    let sample = 0;
    if (name === "whoosh") {
      const swept = 140 + p * 1600;
      sample = (rand() * 0.6 + Math.sin(2 * Math.PI * swept * t) * 0.12) * Math.sin(Math.PI * p) * 0.5;
    } else if (name === "riser") {
      const freq = 180 + p * 1500;
      sample = (Math.sin(2 * Math.PI * freq * t) * 0.35 + rand() * 0.12 * p) * p * p * 0.55;
    } else if (name === "hit") {
      const freq = 92 - p * 38;
      sample = (Math.sin(2 * Math.PI * freq * t) * 0.75 + rand() * 0.18) * Math.exp(-p * 4.5) * 0.8;
    } else if (name === "click") {
      sample = Math.sin(2 * Math.PI * 1450 * t) * Math.exp(-p * 18) * 0.35;
    } else if (name === "pop") {
      sample = Math.sin(2 * Math.PI * (320 + p * 500) * t) * Math.exp(-p * 8) * 0.4;
    } else {
      sample = Math.sin(2 * Math.PI * 880 * t) * 0.12 * envelope(t, duration, 0.004, 0.04);
    }
    out[i] = Math.max(-1, Math.min(1, sample * envelope(t, duration, 0.012, 0.12)));
  }
  return out;
}

function encodeWav(monoSamples) {
  const channels = 2;
  const dataBytes = monoSamples.length * channels * 2;
  const buffer = Buffer.alloc(44 + dataBytes);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataBytes, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(channels, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * channels * 2, 28);
  buffer.writeUInt16LE(channels * 2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < monoSamples.length; i += 1) {
    const sample = Math.max(-1, Math.min(1, monoSamples[i]));
    const value = Math.round(sample * 32767);
    const offset = 44 + i * 4;
    buffer.writeInt16LE(value, offset);
    buffer.writeInt16LE(value, offset + 2);
  }
  return buffer;
}

export function generateSfxKit(projectDir) {
  const dir = join(projectDir, "audio", "sfx");
  mkdirSync(dir, { recursive: true });
  const files = {};
  for (const name of SFX_NAMES) {
    const path = join(dir, `${name}.wav`);
    writeFileSync(path, encodeWav(renderMono(name)));
    files[name] = path;
  }
  return { dir, files };
}

export function writeSfxTrack({ projectDir, cues = [], totalSeconds }) {
  if (!cues.length || !Number.isFinite(totalSeconds) || totalSeconds <= 0) return null;
  const dir = join(projectDir, "audio", "sfx");
  mkdirSync(dir, { recursive: true });
  const files = {};
  for (const name of new Set(cues.map((c) => c.name).filter((name) => SFX_NAMES.includes(name)))) {
    files[name] = renderMono(name);
  }
  const totalFrames = Math.ceil(totalSeconds * SAMPLE_RATE);
  const track = new Float32Array(totalFrames);
  for (const cue of cues) {
    const samples = files[cue.name];
    if (!samples) continue;
    const start = Math.max(0, Math.round((cue.time || 0) * SAMPLE_RATE));
    const gain = Number.isFinite(cue.gain) ? cue.gain : 0.5;
    for (let i = 0; i < samples.length && start + i < totalFrames; i += 1) {
      track[start + i] += samples[i] * gain;
    }
  }
  for (let i = 0; i < track.length; i += 1) track[i] = Math.max(-1, Math.min(1, track[i]));
  const mixPath = join(dir, "mix.wav");
  writeFileSync(mixPath, encodeWav(track));
  return mixPath;
}

export function cuesFromTimeline(sceneTimings = []) {
  const cues = [];
  sceneTimings.forEach((scene, index) => {
    const start = Math.max(0, Number(scene.start_seconds || 0) - 0.06);
    cues.push({ time: start, name: "whoosh", gain: index === 0 ? 0.45 : 0.3 });
    if (index === 0) cues.push({ time: start, name: "click", gain: 0.25 });
    if (index > 0 && start > 0) cues.push({ time: Math.max(0, start - 0.35), name: "riser", gain: 0.14 });
  });
  return cues;
}
