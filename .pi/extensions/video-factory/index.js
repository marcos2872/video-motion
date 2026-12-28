import { spawn } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Type } from "typebox";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const AGENTS_DIR = join(ROOT, ".pi/agents");
const SKILLS_DIR = join(ROOT, ".pi/skills");
const CLI = join(ROOT, "scripts/video.mjs");

function parseFrontmatter(text) {
  const match = String(text || "").match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { data: {}, body: String(text || "").trim() };
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx <= 0) continue;
    const key = line.slice(0, idx).trim();
    const raw = line.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
    if (key === "tools" || key === "skills" || key === "subagent_agents") {
      data[key] = raw.split(",").map((s) => s.trim()).filter(Boolean);
    } else data[key] = raw;
  }
  return { data, body: match[2].trim() };
}

function listAgents() {
  if (!existsSync(AGENTS_DIR)) return [];
  return readdirSync(AGENTS_DIR)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((file) => {
      const path = join(AGENTS_DIR, file);
      const parsed = parseFrontmatter(readFileSync(path, "utf8"));
      return {
        name: parsed.data.name || basename(file, ".md"),
        description: parsed.data.description || "",
        tools: Array.isArray(parsed.data.tools) ? parsed.data.tools : null,
        skills: Array.isArray(parsed.data.skills) ? parsed.data.skills : [],
        model: parsed.data.model || null,
        thinking: parsed.data.thinking || null,
        file,
        path,
        systemPrompt: parsed.body,
      };
    });
}

function appendTail(buffer, chunk, max = 80_000) {
  buffer.value += chunk.toString();
  if (buffer.value.length > max) buffer.value = buffer.value.slice(-max);
}

function spawnCollect(bin, args, { cwd = ROOT, env = process.env, signal, onUpdate, onChunk } = {}) {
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
    child.stdout.on("data", (chunk) => { appendTail(stdout, chunk); onChunk?.(chunk, "stdout"); onUpdate?.(chunk.toString()); });
    child.stderr.on("data", (chunk) => { appendTail(stderr, chunk); onChunk?.(chunk, "stderr"); });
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

async function runSubagent(profile, task, options = {}) {
  const agentDir = process.env.VIDEO_PI_AGENT_DIR || process.env.PI_CODING_AGENT_DIR || null;
  const piBin = process.env.PI_BIN || "pi";
  const args = ["--print", "--no-session", "--approve"];
  if (agentDir) args.push("--agent-dir", agentDir);
  if (existsSync(SKILLS_DIR)) args.push("--no-skills", "--skill", SKILLS_DIR);
  if (profile.model) args.push("--model", profile.model);
  if (profile.thinking) args.push("--thinking", profile.thinking);
  if (profile.tools?.length) args.push("--tools", profile.tools.join(","));
  args.push("--append-system-prompt", profile.systemPrompt);
  const skillHint = profile.skills?.length
    ? `Leia e siga as skills do projeto antes de agir: ${profile.skills.map((s) => `.pi/skills/${s}/SKILL.md`).join(", ")}.\n\n`
    : "";
  args.push("--", `${skillHint}Tarefa do orquestrador (seja autossuficiente e responda com o resultado final):\n\n${task}`);
  const env = {
    ...process.env,
    AI_AGENT: "pi",
    PI_CODING_AGENT: "true",
    PI_VIDEO_SUBAGENT_CHILD: "1",
  };
  if (agentDir) env.VIDEO_PI_AGENT_DIR = agentDir;
  return spawnCollect(piBin, args, { cwd: ROOT, env, ...options });
}

function ok(text, details = {}) {
  return { content: [{ type: "text", text }], details };
}

function fail(text, details = {}) {
  return { content: [{ type: "text", text }], isError: true, details };
}

export default function videoFactoryExtension(pi) {
  const isSubagentChild = process.env.PI_VIDEO_SUBAGENT_CHILD === "1";

  pi.registerTool({
    name: "video_create",
    label: "Criar vídeo",
    description: "Cria um novo vídeo educativo em videos/<slug>/ com especificação (tema, duração alvo, modo visual, fps, resolução, fontes).",
    parameters: Type.Object({
      topic: Type.String({ description: "Tema do vídeo educativo" }),
      target_duration_seconds: Type.Optional(Type.Number({ description: "Duração alvo em segundos (padrão 60; use 120 se pedido)" })),
      visual_mode: Type.Optional(Type.String({ description: "mixed | 2d | 2d_animated | 2d_anatomy | 3d" })),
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
      if (params.fps !== undefined) args.push("--fps", String(params.fps));
      if (params.resolution) args.push("--resolution", params.resolution);
      if (params.audience) args.push("--audience", params.audience);
      if (params.tone) args.push("--tone", params.tone);
      for (const url of params.sources || []) args.push("--source", url);
      try {
        const out = await runVideoCli(args);
        const data = JSON.parse(out);
        return ok(`Vídeo criado: ${data.video_id}\nPasta: ${data.dir}\nAlvo: ${data.target_duration_seconds}s · modo ${data.visual_mode} · ${data.fps}fps ${data.resolution}\nPróximo passo: delegar pesquisa ao subagente video-researcher ou executar video_stage(${data.video_id}, "research").`, data);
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
      stage: Type.String({ description: "research | script | fact-check | storyboard | assets | audio | previews | render | quality | package | all" }),
    }),
    async execute(_id, params, signal, onUpdate) {
      try {
        const res = await runStage(params.video_id, params.stage, { signal, onUpdate });
        if (res.aborted) return fail(`Estágio ${params.stage} interrompido.`, { video_id: params.video_id, stage: params.stage });
        if (res.status !== 0) return fail(`Estágio ${params.stage} falhou (exit ${res.status}).\n${res.tail}`, { video_id: params.video_id, stage: params.stage });
        let extra = "";
        try {
          const statusRaw = await runVideoCli(["status", params.video_id, "--json"]);
          const status = JSON.parse(statusRaw);
          extra = `\nStatus: ${status.status} · arquivos: ${JSON.stringify(status.files)}`;
        } catch { /* optional */ }
        return ok(`Estágio ${params.stage} concluído para ${params.video_id}.${extra}\n\nÚltimas linhas:\n${res.tail}`, { video_id: params.video_id, stage: params.stage });
      } catch (error) {
        return fail(error.message);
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
        const out = await runVideoCli(["search", params.query, "--limit", String(params.limit || 8), "--json"]);
        const data = JSON.parse(out);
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
        const out = await runVideoCli(["list", "--json"]);
        const data = JSON.parse(out);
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
        const out = await runVideoCli(["status", params.video_id, "--json"]);
        const data = JSON.parse(out);
        return ok(`Vídeo ${data.id} — ${data.topic}\nStatus: ${data.status} · modo ${data.visual_mode} · duração ${data.duration_seconds ?? "?"}s / alvo ${data.target_duration_seconds ?? "?"}s\nArquivos: ${JSON.stringify(data.files)}\nTarefas: ${JSON.stringify(data.tasks)}`, data);
      } catch (error) {
        return fail(error.message);
      }
    },
  });

  if (!isSubagentChild) {
    pi.registerTool({
      name: "subagents_list",
      label: "Listar subagentes",
      description: "Lista os perfis de subagente locais em .pi/agents/ (nome, descrição, skills).",
      parameters: Type.Object({}),
      async execute() {
        const agents = listAgents();
        const text = agents.map((a) => `- ${a.name}: ${a.description}${a.skills?.length ? ` [skills: ${a.skills.join(", ")}]` : ""}`).join("\n");
        return ok(text || "Nenhum subagente em .pi/agents/.", { agents: agents.map(({ systemPrompt, path, ...rest }) => rest) });
      },
    });

    pi.registerTool({
      name: "subagent",
      label: "Delegar para subagente",
      description: "Executa um subagente local (.pi/agents/<agent>.md) com contexto isolado e retorna o resultado final. Use para pesquisa, roteiro, fact-check, visual, áudio e QA.",
      parameters: Type.Object({
        agent: Type.String({ description: "Nome do perfil (ex.: video-researcher, video-writer, video-fact-checker, video-visual, video-audio, video-qa)" }),
        task: Type.String({ description: "Tarefa autossuficiente com video_id, objetivo e critérios de validação" }),
        name: Type.Optional(Type.String({ description: "Rótulo opcional da execução" })),
      }),
      async execute(_id, params, signal, onUpdate) {
        const agents = listAgents();
        const profile = agents.find((a) => a.name === params.agent);
        if (!profile) return fail(`Subagente desconhecido: ${params.agent}. Disponíveis: ${agents.map((a) => a.name).join(", ")}`);
        const started = Date.now();
        try {
          const res = await runSubagent(profile, params.task, { signal, onUpdate });
          const duration = Date.now() - started;
          const output = (res.stdout || res.stderr || "").trim();
          if (res.aborted) return fail(`Subagente ${profile.name} interrompido.`, { agent: profile.name, duration_ms: duration });
          if (res.status !== 0) return fail(`Subagente ${profile.name} falhou (exit ${res.status}).\n\n${output.slice(-6000)}`, { agent: profile.name, duration_ms: duration, status: res.status });
          return ok(`Subagente ${profile.name}${params.name ? ` (${params.name})` : ""} concluiu em ${Math.round(duration / 1000)}s:\n\n${output}`, { agent: profile.name, name: params.name || null, duration_ms: duration });
        } catch (error) {
          return fail(`Erro ao executar subagente ${profile.name}: ${error.message}`);
        }
      },
    });
  }
}
