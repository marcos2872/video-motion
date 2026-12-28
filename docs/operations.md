# Operação

## Comandos

```bash
# Criar projeto a partir de tema/parâmetros
node orchestrator/create_project.mjs --project-id meu-video --topic "Como funciona uma fotossíntese" --duration 48

# Rodar pipeline completo (retoma do checkpoint; pula tarefas em cache)
node orchestrator/run-project.mjs --project projects/meu-video

# Fase 0
node orchestrator/run-phase0.mjs

# API + Dashboard
npm run api                 # http://127.0.0.1:8787
PORT=8787 API_TOKEN=segredo npm run api

# Testes
npm test
npm run test:integration
npm run test:golden
npm run test:all
```

## Primeira execução de um projeto

1. Valida `project.json` e `cad-spec.json` contra os contratos.
2. Pesquisa fontes (fontes configuradas em `input.json` ou Wikipedia API) respeitando allowlist; grava snapshot em `artifacts/research/sources/`.
3. Gera roteiro (LLM se configurado; senão template determinístico sobre as frases das fontes).
4. Fact-check por sobreposição com fontes; claims críticas sem suporte bloqueiam (`WAITING_APPROVAL` ou erro).
5. Storyboard + Asset Router respeitando `visual_mode` (`mixed`, `2d`, `2d_animated`, `2d_anatomy`, `3d`); planejamento de assets consulta o registry.
6. Produção de assets: gera ou reutiliza SVG Anatomy/template (diagramas específicos por tema; motor brushless tem arte própria) e CAD (container offline `video-motion/cad-worker:phase0`); reuso exige mesmo assunto (`subject`) e parâmetros; registra em `asset-library/`.
7. TTS: Boson AI Higgs TTS via `BOSON_AI_URL`/`BOSON_AI_KEY` (retry 5xx/timeout), voz masculina pt-BR nativa por clipe de referência + `pitch_low` + `tempo 1.22`; fallback espeak-ng em `video-motion/tts-worker:phase1` (`--network none`).
8. Alinha timelines por duração real das sentenças, gera SRT/VTT e `active-project.json`.
9. Monta narração alinhada + trilha sintética com sidechain ducking/loudnorm.
10. Renderiza previews e vídeo (Remotion `--gl=angle`, concurrency 4); FFmpeg faz remux `+faststart`.
11. Quality gate de 24 checks; apenas `passed: true` libera o pacote.
12. Escreve manifesto, relatório Markdown, custos, métricas e snapshot espelhado no Pi Durable.

## Serviços e containers

- `video-motion/cad-worker:phase0`: Python 3.12 + `build123d==0.15.0`; executado com `--network none`.
- `video-motion/tts-worker:phase1`: Python 3.12 + `espeak-ng 1.52.0`; fallback offline.
- Boson AI: chamada HTTPS direta ao endpoint em `BOSON_AI_URL` (padrão `https://api.boson.ai/v1/audio/speech`).
- `infra/compose/compose.yml`: opcional para Postgres/MinIO/Redis + API; migrations em `infra/migrations/001_init.sql`.

## Variáveis de ambiente

Todas podem vir do `.env` (ignorado pelo git) ou do ambiente do processo; valores existentes no ambiente não são sobrescritos.

| Variável | Uso |
|---|---|
| `CHROME_BIN` | Chrome/Chromium para previews e Remotion (padrão `/usr/bin/google-chrome`) |
| `BOSON_AI_URL` / `BOSON_AI_KEY` | endpoint e chave Higgs TTS |
| `BOSON_TTS_MODEL` / `BOSON_TTS_LANGUAGE` | padrões `higgs-tts-3.1` / `por` |
| `BOSON_TTS_PERSONA` / `BOSON_TTS_PROSODY` / `BOSON_TTS_TEMPO` | padrões `masculina` (pt-BR nativo) / `pitch_low` (~−3 semitons) / `1.22` |
| `BOSON_TTS_REF_AUDIO` / `BOSON_TTS_REF_TEXT` | clipe e transcrição literais para clonar outra voz (5–30 s, só voz autorizada) |
| `BOSON_TTS_VOICE` | preset multilíngue alternativo (tem sotaque estrangeiro em pt-BR) |
| `RESEARCH_WEB_SEARCH` / `RESEARCH_SEARCH_PROVIDER` | pesquisa web via agente (padrão ligado / provedor `auto`) |
| `PI_WEB_ACCESS_MCP` | binário alternativo do MCP pi-web-access |
| `BOSON_TTS_CONCURRENCY` / `BOSON_TTS_MAX_ATTEMPTS` | padrões 2 / 4 |
| `BOSON_TTS_PRICE_PER_M_CHARS` | custo para o Cost Manager (padrão 14 USD/1M chars) |
| `TTS_PROVIDER` / `TTS_ALLOW_FALLBACK` | `auto`\|`boson`\|`espeak`; fallback padrão permitido |
| `LLM_BASE_URL` / `LLM_API_KEY` / `LLM_MODEL` | provider LLM opcional OpenAI-compatible |
| `API_TOKEN` | exigir Bearer token na API (dashboard envia em header; arquivos aceitam `?token=`) |
| `PORT` / `HOST` | API (padrão 8787 / 127.0.0.1) |
| `PROJECTS_DIR` | diretório alternativo de projetos |
| `PI_DURABLE_ENABLED=0` | desativa o espelho Pi Durable (JSON checkpoint continua) |

Segredos não são escritos em logs, relatórios, metadados ou hashes de idempotência.

## API (endpoints)

- `POST /projects` — cria projeto (tema + parâmetros)
- `GET /projects` / `GET /projects/:id` — lista / detalhe (estado, tarefas, fontes, claims, cenas, assets, previews, quality, custos)
- `POST /projects/:id/run` — inicia/reinicia execução em background
- `POST /projects/:id/cancel` — grava flag `CANCEL` e encerra processo
- `POST /projects/:id/retry` — reexecuta após falha/bloqueio
- `POST /projects/:id/approve` — aprova etapa (`{"step":"fact_check"}`) e retoma `WAITING_APPROVAL`
- `GET /projects/:id/events` — eventos JSONL
- `GET /projects/:id/assets` — metadados de assets/licenças
- `GET /projects/:id/previews` — previews; arquivos em `/projects/:id/previews/:file`
- `GET /projects/:id/deliverables` — entregáveis; arquivos em `/projects/:id/deliverables/:file`
- `GET /projects/:id/subtitles/:file` — SRT/VTT
- `GET /health`

Dashboard em `/` permite criar projeto, acompanhar timeline, ver fontes/fact-check/cenas/previews, quality gate, custos, eventos, aprovar, cancelar, fazer retry e assistir/baixar o vídeo.

## Retomada e idempotência

- `state.json` é a fonte de verdade de idempotência; `pi-durable.sqlite` espelha o snapshot e eventos via runtime Pi Durable.
- Cache hit exige mesmo `input_hash` e outputs existentes com SHA-256 conferindo.
- Mudanças de uma entrada invalidam apenas tarefas dependentes. Exemplo validado: mudança no gerador de áudio invalidou áudio → assets → previews → vídeo → quality → pacote, mantendo SVG/CAD em cache; mudança no tema SVG gerou nova versão `asset_piston_svg_v2` no registry reaproveitando o CAD.
- Falha de tarefa: `failed` com erro tipado, retry automático quando aplicável, estado `FAILED`; quality reprovado leva a `BLOCKED`; cancelamento leva a `CANCELLED`.

## Logs e artefatos

- `logs/orchestrator.log`, `logs/events.jsonl`
- `state.json`, `pi-durable.sqlite`
- `artifacts/research/`, `artifacts/editorial/`, `artifacts/svg/`, `artifacts/cad/`, `artifacts/narration/`, `artifacts/subtitles/`, `artifacts/previews/`, `artifacts/delivery/`
- `artifacts/metadata/{environment,costs,metrics,narration,audio_mix,render,asset_*,provenance_cad}.json`

## Problemas comuns

- **Boson 500/CUDA OOM transitório**: retries com backoff (4 tentativas); se persistir, fallback espeak com registro em `narration.fallback_reason`.
- **Sem `.env`**: narração usa espeak-ng offline; LLM usa template determinístico.
- **Pesquisa sem rede**: forneça `research.sources` com `{url, title, excerpt}` no `input.json` (URLs ainda precisam estar na allowlist).
- **Render lento**: garanta `--gl=angle` (padrão do runner); `swangle` é ~3x mais lento. Não existe `ffprobe` neste ambiente; o quality gate usa `ffmpeg`.
- **Container**: primeira execução compila `cad-worker` e `tts-worker`; depois ficam em cache no podman.
- **SQLite experimental**: o runtime Pi Durable emite `ExperimentalWarning: SQLite` no Node 22; é apenas aviso.
