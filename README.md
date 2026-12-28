# Video Motion Factory

Fábrica automatizada de vídeos educativos 2D/3D conforme `SPEC.md`, com pipeline executável de ponta a ponta:

```text
tema → pesquisa com fontes → roteiro → fact-check → storyboard → Asset Router
     → SVG Anatomy / build123d STEP+GLB / registry → narração Boson Higgs TTS
     → legendas SRT/VTT → mix com ducking → Remotion (SVG + R3F) + FFmpeg
     → quality gate → pacote + relatório
```

## Entregas validadas

| Projeto | O que prova | Vídeo | Quality |
|---|---|---|---|
| `projects/demo-phase0` | prova técnica mínima (Fase 0): SVG Anatomy + CAD STEP/GLB + R3F + MP4 | 1080×1920, 30 fps, 8 s | 100/100 |
| `projects/demo-full` | pipeline editorial completo + agente de pesquisa web + Boson TTS (voz masculina pt-BR nativa) + legendas + registry + router/custos + animação funcional | 1080×1920, 30 fps, 47 s | 100/100 (25 checks) |

- Vídeo principal: `projects/demo-full/artifacts/delivery/video.mp4`
- Relatório: `projects/demo-full/artifacts/delivery/report.md`
- Manifesto: `projects/demo-full/artifacts/delivery/package-manifest.json`
- Quality gate: `projects/demo-full/artifacts/delivery/quality-report.json`
- Previews: `projects/demo-full/artifacts/previews/*.png`

## Pré-requisitos

- Node.js 22.19+ (validado em v22.24.0) e npm;
- `podman` rootless (worker CAD e fallback espeak offline); Docker também funciona trocando o binário;
- Google Chrome/Chromium (`CHROME_BIN`, padrão `/usr/bin/google-chrome`);
- FFmpeg 7+ (sem necessidade de `ffprobe`);
- opcional: `.env` com `BOSON_AI_URL` e `BOSON_AI_KEY` para narração Higgs TTS. Sem a chave, o pipeline usa o worker offline espeak-ng;

## Executar

```bash
npm --prefix apps/remotion install
npm install

# Pipeline completo de um projeto existente
node orchestrator/run-project.mjs --project projects/demo-full

# Criar projeto novo (tema + parâmetros) e rodar
node orchestrator/create_project.mjs --project-id meu-video --topic "Como funciona uma fotossíntese" --duration 48
node orchestrator/run-project.mjs --project projects/meu-video

# Fase 0 (prova mínima)
node orchestrator/run-phase0.mjs

# Dashboard + API (http://127.0.0.1:8787)
npm run api

# Testes
npm test                  # 29 testes unitários
npm run test:integration  # API, retomada/idempotência, Pi Durable, entregas
npm run test:golden       # SSIM das referências + metadados do vídeo
npm run test:all
```

Reexecutar um projeto concluído reaproveita todas as tarefas em cache (`task_skipped`). Mudanças de entrada invalidam somente as tarefas afetadas (ex.: mudar o roteiro reexecuta storyboard → assets → TTS → timeline → render; SVG/CAD iguais continuam em cache).

## Pipeline durável e tarefas

`orchestrator/run-project.mjs` executa 14 tarefas com `idempotency_key`, `input_hash`, outputs com SHA-256, retry, logs JSONL e transições validadas:

`research_project → draft_script → fact_check_script → create_storyboard → plan_scene_assets → produce_scene_assets → tts_narration → align_timeline → assemble_audio → prepare_remotion_assets → render_scene_previews → render_video → run_quality_checks → package_delivery`

- Checkpoint primário em `projects/<id>/state.json` (escrita atômica).
- Espelho real em **Pi Durable** (`@earendil-works/pi-durable@1.12.0`, SQLite via `openNodeSqliteStorage`) em `projects/<id>/pi-durable.sqlite`, com snapshot do estado e histórico de eventos por tarefa.
- Cancelamento via `POST /projects/:id/cancel` ou arquivo `CANCEL`.
- Aprovação humana para fact-check bloqueado/autonomia `approval_gated` via `POST /projects/:id/approve` (grava `approvals.json` e retoma).

## Componentes

- **Pesquisa**: agente web em `orchestrator/lib/web_research.mjs` (MCP `pi-web-access` com Exa/degoog/DuckDuckGo + `fetch_content`), complementado por múltiplas páginas da Wikipédia; fontes configuradas continuam com allowlist; filtra idioma pt-BR, salva snapshots/licenças e pesquisa candidatos de modelos 3D (Sketchfab com licença/autor).
- **LLM opcional**: provider OpenAI-compatible configurável por `LLM_BASE_URL`/`LLM_API_KEY`/`LLM_MODEL`; sem provider, roteiro determinístico a partir das fontes.
- **Fact-check**: verificação determinística de sobreposição com as fontes; afirmação crítica sem suporte bloqueia produção (`WAITING_APPROVAL` ou falha).
- **Asset Router**: pontuação `0.30 clarity + 0.25 technical_fit + 0.15 reusability + 0.15 render_cost + 0.15 production_time` com restrições obrigatórias (geometria dimensional ⇒ CAD/hybrid; fluxo ⇒ SVG/motion).
- **Anatomy/SVG**: `skills/anatomy` gera o corte isométrico; template SVG para temas genéricos; sanitização + validação XML/viewBox/segurança + preview Chrome.
- **build123d**: `workers/cad-build123d` em container offline gera STEP/GLB nomeados e relatório geométrico.
- **Narração**: Boson AI Higgs TTS (`POST /v1/audio/speech`, WAV 24 kHz, retry em 5xx/timeout, custo por caractere), usando clipe de referência **pt-BR nativo masculino** (`templates/voices/pt-br-masculina.mp3`, sem sotaque estrangeiro) + `<|prosody:pitch_low|>` (mais grave) + `atempo 1.22`; `BOSON_TTS_REF_AUDIO/REF_TEXT` permitem clonar outra voz (inclusive a sua); fallback offline espeak-ng em container `--network none`.
- **Áudio/legendas**: timestamps por sentença, SRT/VTT, trilha sintética determinística, sidechain ducking, limiter e loudness (`-16 LUFS`).
- **Remotion**: composição dinâmica `VideoProject` com cenas motion-graphics, SVG, CAD R3F (`@remotion/three`, animação por frame, sem `useFrame`) e legendas sobrepostas.
- **Asset Registry**: `asset-library/<id>/{source,exports,metadata}` com status `APPROVED`/`PENDING`/`QUARANTINED`, reuso por lineage + hash de parâmetros, quarentena de licença desconhecida.
- **Custos/observabilidade**: `artifacts/metadata/costs.json`, `metrics.json`, `environment.json`, `logs/events.jsonl`; orçamento máximo bloqueia excesso.
- **API/Dashboard**: `apps/api/server.mjs` (Node HTTP) + `apps/dashboard/index.html`; endpoints §17.1, token opcional `API_TOKEN`, download de vídeo/relatório/previews/legendas.

## Estrutura

```text
apps/api/                API HTTP (projetos, run/cancel/delete/approve/retry, eventos, assets, previews, deliverables)
apps/dashboard/          dashboard web (criar projeto, timeline, fontes, fact-check, cenas, previews, quality, custos)
apps/remotion/           composições Phase0Test e VideoProject (dinâmica)
orchestrator/            create_project, run-project (14 tarefas), run-phase0, libs (state/runner/router/registry/editorial/llm/cost/pi-durable)
packages/contracts/      validadores + defaultCadSpec
workers/                 anatomy, svg, cad-build123d, tts (boson + espeak), audio, quality
skills/                  anatomy (kit MIT), build123d, threejs, remotion, direction, research, scripting, fact-check, storyboard, audio, quality
schemas/                 JSON Schemas dos contratos
templates/               design tokens e templates
projects/demo-phase0/    entrega Fase 0
projects/demo-full/      entrega completa (editorial + Boson TTS + legendas + registry)
asset-library/           registry local de assets aprovados
infra/docker/            Dockerfiles (cad-worker, tts-worker, api)
infra/compose/           compose opcional (postgres, minio, redis, api)
infra/migrations/        schema SQL inicial
tests/                   unit (29), integration, golden-renders
docs/                    arquitetura, operação, licenças, quality gates, validações
```

## Limitações atuais

- Backend padrão de persistência/storage é o filesystem do projeto (`state.json`, `asset-library/`); o compose e as migrations Postgres/MinIO/Redis estão presentes e documentados, mas o runtime local validado não os exige nem os exercita.
- Filas/render distribuídos e workers horizontalmente escaláveis ficam para deployment futuro; render local usa Chromium `--gl=angle` (≈110 ms/frame em 1080×1920).
- Revisão visual do quality gate é determinística (luminância, safe-area de borda, não-vazio); julgamento estético/semântico fica fora do gate automático.
- Pesquisa ao vivo depende de rede (agente `pi-web-access` / Wikipedia); em indisponibilidade usa-fontes configuradas no `input.json`. Candidatos de modelos 3D do Sketchfab são registrados na pesquisa; download automático requer token/conta. O pipeline LLM é opcional.
- O primeiro tema mecanismo suporta geração CAD/SVG Anatomy dedicados; temas genéricos usam SVG template + motion graphics.
