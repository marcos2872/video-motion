# Arquitetura — harness local do Pi

## Visão geral

O repositório é um **projeto Pi autocontido**: `.pi/` define agentes, subagentes, skills, prompts, MCP e o plugin da fábrica; `videos/` guarda o conhecimento e as entregas; `orchestrator/` + `workers/` + `apps/remotion/` são o motor determinístico chamado por ferramentas/CLI.

```text
./pi (harness local + plugins globais do Pi)
  └─ pi --approve --no-skills --skill .pi/skills (PATH com shim .pi/bin/pi para filhos)
       ├─ .pi/APPEND_SYSTEM.md        agente principal orquestrador
       ├─ .pi/agents/*.md             subagentes (researcher/writer/fact-checker/visual/audio/qa)
       ├─ .pi/skills/                 skills locais (video-factory, video-library, animation, ...)
       ├─ .pi/extensions/video-factory/index.js
       │    └─ video_create / video_stage / video_cad / video_tts / video_search / video_list / video_status
       ├─ plugins globais do Pi (subagent/subagents_list do pi-code-harness, web_search/fetch_content do pi-web-access)
       └─ .pi/prompts/video.md, videos.md
            ↓
       scripts/video.mjs
            ↓
       orchestrator/run-project.mjs --video videos/<id> --until <task>
            ↓
       workers/ (research/editorial, SVG Anatomy/template, CAD build123d, TTS/audio, quality)
       apps/remotion/ (R13F/Three/Remotion render)
            ↓
       videos/<id>/ (md + audio + frames + assets + video.mp4 + meta/)
```

## Decisões

- **Sem plataforma/Docker**: dashboard, API HTTP, Postgres/MinIO/Redis, migrations, Pi Durable/SQLite, Docker/Podman e schemas JSON foram removidos. O estado/cache é um JSON por vídeo (`meta/state.json`) com hash de entradas; os artefatos humano-legíveis são Markdown. CAD roda nativo com build123d em `.venv`; áudio sempre via Boson TTS.
- **RAG local em arquivos**: `orchestrator/lib/video_library.mjs` pesquisa lexicalmente `videos/<id>/{README,research,script,fact-check,storyboard,quality}.md`, `sources/*.txt` e `project.json`; `videos/INDEX.md` é o catálogo. Sem vetor DB/embeddings.
- **Grounded research**: `orchestrator/lib/editorial.mjs` + `web_research.mjs` usam o plugin global `pi-web-access` (MCP/Exa/degoog/DuckDuckGo) + múltiplas páginas da Wikipédia, filtram pt-BR, salvam snapshots e candidatos 3D (Sketchfab). O roteiro só usa frases das fontes.
- **Duração alvo**: `target_duration_seconds` dimensiona nº de fontes/trechos (`excerptLimit`, `maxSources`, `web_docs`) e o roteiro seleciona sentenças técnicas até ~1,95 palavra/s, com mais cenas de explicação (até 5 seções de explicação).
- **Animação obrigatória**: `FullProject.tsx` embute SVG inline e aplica `data-anim` por frame (`spin`, `pulse`, `flow`, `oscillate`); 3D usa `MotionSpec`/R3F; quality check `scenes_animated`.
- **Plugins do Pi**: o plugin local registra ferramentas de vídeo (`video_cad` nativo, `video_tts` Boson etc.); subagentes e busca web vêm dos plugins globais do usuário, com `.pi/agents/` fornecendo os perfis locais. `./pi` restringe apenas as skills às do projeto.
- **Skills**: `./pi` usa `--no-skills --skill .pi/skills` e o shim `.pi/bin/pi` para que o agente principal e subagentes usem somente as skills do ramo de vídeo; plugins/extensões/MCPs globais continuam ativos.

## Pipeline determinístico (estágios)

Ordem das tarefas em `orchestrator/run-project.mjs`: `research_project → draft_script → fact_check_script → create_storyboard → plan_scene_assets → produce_scene_assets → tts_narration → align_timeline → assemble_audio → prepare_remotion_assets → render_scene_previews → render_video → run_quality_checks → package_delivery`.

`scripts/video.mjs stage <id> <estágio>` mapeia para `--until <task>`: `research`, `script`, `fact-check`, `storyboard` (create+plan), `assets`, `audio` (tts+align+assemble), `previews`, `render`, `quality`, `package`/`all`. Cada tarefa faz cache por hash de entradas e grava `videos/<id>/meta/state.json`.
