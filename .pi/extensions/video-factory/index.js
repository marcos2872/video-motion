import { spawn } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Type } from "typebox";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const CLI = join(ROOT, "scripts/video.mjs");

function appendTail(buffer, chunk, max = 80_000) {
  buffer.value += chunk.toString();
  if (buffer.value.length > max) buffer.value = buffer.value.slice(-max);
}

function spawnCollect(bin, args, { cwd = ROOT, env = process.env, signal, onUpdate } = {}) {
  return new Promise((resolvePromise) => {
    const child = spawn(bin, args, { cwd, env, stdio: ["ignore", "pipe", "pipe"] });
    const stdout = { value: "" };
    const stderr = { value: "" };
    let aborted = false;
    const abort = () => { aborted = true; try { child.kill("SIGTERM"); } catch { /* ignore */ } };
    if (signal) {
      if (signal.aborted) abort();
      else signal.addEventListener("abort", abort, { once: true });
    }
    child.stdout.on("data", (chunk) => { appendTail(stdout, chunk); onUpdate?.(chunk.toString()); });
    child.stderr.on("data", (chunk) => { appendTail(stderr, chunk); });
    child.on("error", (error) => resolvePromise({ status: 1, stdout: stdout.value, stderr: `${stderr.value}\n${error.message}`, aborted }));
    child.on("close", (code) => {
      if (signal) signal.removeEventListener("abort", abort);
      resolvePromise({ status: code ?? (aborted ? 143 : 1), stdout: stdout.value, stderr: stderr.value, aborted });
    });
  });
}

async function runVideoCli(args, options = {}) {
  const res = await spawnCollect(process.execPath, [CLI, ...args], options);
  if (res.status !== 0) {
    const detail = (res.stderr || res.stdout || "").trim().slice(-4000);
    throw new Error(`scripts/video.mjs ${args[0]} falhou (exit ${res.status}): ${detail}`);
  }
  return res.stdout;
}

async function runStage(videoId, stage, options = {}) {
  const res = await spawnCollect(process.execPath, [CLI, "stage", videoId, stage], options);
  const tail = `${res.stdout}${res.stderr ? `\n${res.stderr}` : ""}`.trim().split(/\r?\n/).slice(-50).join("\n");
  return { ...res, tail };
}

function ok(text, details = {}) {
  return { content: [{ type: "text", text }], details };
}

function fail(text, details = {}) {
  return { content: [{ type: "text", text }], isError: true, details };
}

export default function videoFactoryExtension(pi) {
  pi.registerTool({
    name: "video_create",
    label: "Criar vídeo",
    description: "Cria um novo vídeo educativo em videos/<slug>/ com especificação (tema, duração alvo, modo visual, fps, resolução, fontes).",
    parameters: Type.Object({
      topic: Type.String({ description: "Tema do vídeo educativo" }),
      target_duration_seconds: Type.Optional(Type.Number({ description: "Duração alvo em segundos (padrão 60)" })),
      visual_mode: Type.Optional(Type.String({ description: "mixed | 2d | 2d_animated | 2d_anatomy | 3d" })),
      visual_style: Type.Optional(Type.String({ description: "auto | tech_dark | warm_editorial | neon_grid | flat_editorial | mechanical_cutaway" })),
      fps: Type.Optional(Type.Number({ description: "FPS (padrão 30)" })),
      resolution: Type.Optional(Type.String({ description: "Resolução WxH (padrão 1080x1920)" })),
      audience: Type.Optional(Type.String({ description: "Público-alvo" })),
      tone: Type.Optional(Type.String({ description: "Tom do vídeo" })),
      sources: Type.Optional(Type.Array(Type.String(), { description: "URLs opcionais de fontes iniciais" })),
    }),
    async execute(_id, params) {
      const args = ["create", "--topic", params.topic, "--json"];
      if (params.target_duration_seconds !== undefined) args.push("--duration", String(params.target_duration_seconds));
      if (params.visual_mode) args.push("--mode", params.visual_mode);
      if (params.visual_style) args.push("--style", params.visual_style);
      if (params.fps !== undefined) args.push("--fps", String(params.fps));
      if (params.resolution) args.push("--resolution", params.resolution);
      if (params.audience) args.push("--audience", params.audience);
      if (params.tone) args.push("--tone", params.tone);
      for (const url of params.sources || []) args.push("--source", url);
      try {
        const data = JSON.parse(await runVideoCli(args));
        return ok(`Vídeo criado: ${data.video_id}\nPasta: ${data.dir}\nAlvo: ${data.target_duration_seconds}s · modo ${data.visual_mode} · estilo ${data.visual_style} · ${data.fps}fps ${data.resolution}\nPróximo passo: delegar pesquisa ao subagente video-researcher ou executar video_stage(${data.video_id}, "research").`, data);
      } catch (error) {
        return fail(error.message);
      }
    },
  });

  pi.registerTool({
    name: "video_stage",
    label: "Executar estágio do vídeo",
    description: "Executa o pipeline determinístico de um vídeo até um estágio: research, script, fact-check, storyboard, assets, audio, previews, render, quality, package ou all.",
    parameters: Type.Object({
      video_id: Type.String({ description: "ID da pasta em videos/" }),
      stage: Type.String({ description: "research | script | fact-check | beats | storyboard | assets | audio | previews | render | quality | package | all" }),
    }),
    async execute(_id, params, signal, onUpdate) {
      try {
        const res = await runStage(params.video_id, params.stage, { signal, onUpdate });
        if (res.aborted) return fail(`Estágio ${params.stage} interrompido.`, { video_id: params.video_id, stage: params.stage });
        if (res.status !== 0) return fail(`Estágio ${params.stage} falhou (exit ${res.status}).\n${res.tail}`, { video_id: params.video_id, stage: params.stage });
        let extra = "";
        try {
          const status = JSON.parse(await runVideoCli(["status", params.video_id, "--json"]));
          extra = `\nStatus: ${status.status} · arquivos: ${JSON.stringify(status.files)}`;
        } catch { /* optional */ }
        return ok(`Estágio ${params.stage} concluído para ${params.video_id}.${extra}\n\nÚltimas linhas:\n${res.tail}`, { video_id: params.video_id, stage: params.stage });
      } catch (error) {
        return fail(error.message);
      }
    },
  });

  pi.registerTool({
    name: "video_cad",
    label: "Gerar CAD nativo (build123d)",
    description: "Executa o build123d nativo (venv local .venv, sem Docker/Podman) sobre videos/<video_id>/cad-spec.json e gera assets/cad (STEP/GLB/report).",
    parameters: Type.Object({ video_id: Type.String({ description: "ID do vídeo em videos/" }) }),
    async execute(_id, params, signal, onUpdate) {
      try {
        const res = await spawnCollect(process.execPath, [CLI, "cad", params.video_id, "--json"], { signal, onUpdate });
        if (res.status !== 0) return fail(`Geração CAD falhou (exit ${res.status}).\n${(res.stderr || res.stdout || "").slice(-4000)}`);
        const data = JSON.parse(res.stdout);
        return ok(`CAD nativo gerado para ${data.video_id}: ${data.cad_id}\nComponentes: ${(data.components || []).join(", ")}\nArquivos: ${data.glb_path} · ${data.step_path}\nValidação: ${JSON.stringify(data.validation)}`, data);
      } catch (error) {
        return fail(error.message);
      }
    },
  });

  pi.registerTool({
    name: "video_tts",
    label: "Gerar áudio (Boson TTS)",
    description: "Gera a narração e o áudio do vídeo com Boson TTS usando a voz e a chave do .env (sem Docker e sem fallback; falha explicitamente se não conseguir gerar).",
    parameters: Type.Object({ video_id: Type.String({ description: "ID do vídeo em videos/" }) }),
    async execute(_id, params, signal, onUpdate) {
      try {
        const res = await runStage(params.video_id, "audio", { signal, onUpdate });
        if (res.aborted) return fail("Geração de áudio interrompida.");
        if (res.status !== 0) return fail(`Não foi possível gerar o áudio (Boson TTS):\n${res.tail}`, { video_id: params.video_id, stage: "audio" });
        return ok(`Áudio gerado para ${params.video_id} (Boson TTS, sem fallback).\n\n${res.tail}`, { video_id: params.video_id, stage: "audio" });
      } catch (error) {
        return fail(`Não foi possível gerar o áudio: ${error.message}`);
      }
    },
  });

  pi.registerTool({
    name: "video_search",
    label: "Buscar na biblioteca de vídeos",
    description: "Busca por tema/termos nos markdowns e fontes de videos/ (RAG local por arquivos, sem banco).",
    parameters: Type.Object({
      query: Type.String({ description: "Consulta/tema a buscar" }),
      limit: Type.Optional(Type.Number({ description: "Máximo de resultados (padrão 8)" })),
    }),
    async execute(_id, params) {
      try {
        const data = JSON.parse(await runVideoCli(["search", params.query, "--limit", String(params.limit || 8), "--json"]));
        if (!data.results.length) return ok(`Nenhum resultado na biblioteca local para: ${params.query}`, data);
        const text = data.results.map((r) => `- [${r.score}] ${r.path} (${r.video_id}: ${r.topic})\n  ${r.snippet.slice(0, 280)}`).join("\n");
        return ok(`Resultados na biblioteca local para "${params.query}":\n${text}`, data);
      } catch (error) {
        return fail(error.message);
      }
    },
  });

  pi.registerTool({
    name: "video_list",
    label: "Listar vídeos",
    description: "Lista os vídeos em videos/ com tema, modo visual, duração, status e quality.",
    parameters: Type.Object({}),
    async execute() {
      try {
        const data = JSON.parse(await runVideoCli(["list", "--json"]));
        if (!data.videos.length) return ok("Nenhum vídeo em videos/ ainda.", data);
        const text = data.videos.map((v) => `- ${v.id} — ${v.topic} · ${v.status} · ${v.duration_seconds ?? "?"}s/${v.target_duration_seconds ?? "?"}s · modo ${v.visual_mode}${v.quality_score !== null ? ` · quality ${v.quality_score}` : ""}`).join("\n");
        return ok(text, data);
      } catch (error) {
        return fail(error.message);
      }
    },
  });

  pi.registerTool({
    name: "video_status",
    label: "Status do vídeo",
    description: "Mostra status detalhado, tarefas e arquivos presentes de um vídeo em videos/<id>/.",
    parameters: Type.Object({ video_id: Type.String({ description: "ID do vídeo" }) }),
    async execute(_id, params) {
      try {
        const data = JSON.parse(await runVideoCli(["status", params.video_id, "--json"]));
        return ok(`Vídeo ${data.id} — ${data.topic}\nStatus: ${data.status} · modo ${data.visual_mode} · duração ${data.duration_seconds ?? "?"}s / alvo ${data.target_duration_seconds ?? "?"}s\nArquivos: ${JSON.stringify(data.files)}\nTarefas: ${JSON.stringify(data.tasks)}`, data);
      } catch (error) {
        return fail(error.message);
      }
    },
  });
}
