# Arquitetura implementada

## Fluxo completo (Fases 0–5)

```text
create_project (tema/parâmetros)
   |
   v
ProjectSpec + input.json + CADSpec default
   |
   v
run-project.mjs  (checkpoint JSON + espelho Pi Durable SQLite)
   |
   +-- research_project        agente web (pi-web-access MCP) + Wikipédia multi-página + candidatos 3D (Sketchfab) + snapshots
   +-- draft_script            LLM opcional ou template determinístico sobre fontes
   +-- fact_check_script       claims supported/partially/unsupported; crítico sem suporte bloqueia/aguarda aprovação
   +-- create_storyboard       seções → cenas + Asset Router (score + restrições obrigatórias)
   +-- plan_scene_assets       plano por cena + consulta de reuso no Asset Registry
   +-- produce_scene_assets    Anatomy/SVG template/build123d + registry (reuso por assunto+parâmetros/quarentena/hash)
   +-- tts_narration           Boson AI Higgs TTS (principal) ou espeak-ng (fallback offline)
   +-- align_timeline          durações reais por sentença → frames/cenas/legendas SRT/VTT
   +-- assemble_audio          narração alinhada + trilha sintética + ducking + loudness → mix.wav
   +-- prepare_remotion_assets copia assets para public/ + gera active-project.json
   +-- render_scene_previews   Remotion still por cena
   +-- render_video            Remotion render + FFmpeg remux/faststart
   +-- run_quality_checks      24 checagens ponderadas (factual/clareza/visual/áudio/assets/formato)
   +-- package_delivery        manifesto + relatório + hashes + custos/métricas
```

## Estados

`CREATED → RESEARCHING → SCRIPTING → FACT_CHECKING → STORYBOARDING → ASSET_PLANNING → ASSET_PRODUCTION → SCENE_RENDERING → EDITING → QUALITY_CHECK → PACKAGING → COMPLETED`

Alternativos: `WAITING_APPROVAL`, `RETRYING`, `BLOCKED`, `FAILED`, `CANCELLED`. Transições são validadas em `orchestrator/lib/state.mjs`; reprocessamento de estados ativos é permitido para invalidar/regerar etapas sem perder cache das tarefas cujo hash de entrada não mudou.

## Mapeamento com a SPEC

| Componente da SPEC | Implementação |
|---|---|
| Orquestração durável | `orchestrator/lib/runner.mjs` + `state.mjs` (tasks, retry, idempotência, outputs SHA-256) |
| Pi Durable | `orchestrator/lib/pi_durable_store.mjs` usando `@earendil-works/pi-durable@1.12.0` (`Harness`, `defineDoc`, `openNodeSqliteStorage`, `BACKGROUND_CONTEXT`) como espelho durável de estado/eventos em `pi-durable.sqlite` |
| Agente diretor / LLM | provider OpenAI-compatible em `lib/llm.mjs`; roteiro offline determinístico como fallback |
| Research | `lib/editorial.mjs` (Wikipedia API + URLs configuradas, allowlist, snapshot, licença) |
| Script / Fact-check / Storyboard | `lib/editorial.mjs` + JSON Schemas/Section/Claims |
| Asset Router | `lib/asset_router.mjs` (fórmula pontuada + constraints obrigatórias + fallback) |
| Anatomy Adapter | `workers/anatomy/` + `skills/anatomy/kit` (SVG isométrico), sanitização e preview |
| SVG template | `workers/svg/` para temas sem figura Anatomy dedicada |
| build123d Worker | `workers/cad-build123d/build_model.py` em container offline; STEP/GLB + relatório |
| Asset Registry | `orchestrator/lib/asset_registry.mjs` + `asset-library/` (source/exports/metadata, reuso, quarentena) |
| TTS/Audio | `workers/tts/boson_tts.mjs` (Higgs TTS, voz nativa pt-BR por referência + pitch_low/tempo, WAV 24kHz, retry), `workers/tts/synthesize.py` (espeak-ng fallback), `workers/audio/audio_pipeline.mjs` (align, SRT/VTT, mix/ducking/loudnorm) |
| Remotion | `apps/remotion/src/Root.tsx` (`Phase0Test` + `VideoProject`), `full/FullProject.tsx` (cenas dinâmicas + legendas) |
| Três/R3F | `ThreeCanvas`, `sliderCrank` determinístico por frame, câmera/luzes declarativas, sem `useFrame` |
| Quality Controller | `workers/quality/check_quality.mjs` (Fase 0) e `check_quality_full.mjs` (pipeline completo) |
| API | `apps/api/server.mjs` (Node HTTP, endpoints §17.1, auth opcional por token, downloads seguros) |
| Dashboard | `apps/dashboard/index.html` (SPA local, polling, criação, timeline, fontes, claims, previews, quality, custos) |
| Cost Manager | `CostManager` em `lib/runner.mjs`, ledger em `metadata/costs.json`, enforcement de `budget.max_total` |
| Observabilidade | `logs/events.jsonl`, `logs/orchestrator.log`, `metadata/metrics.json`, `metadata/environment.json` |
| Storage/DB opcional | filesystem local por padrão; `infra/compose/compose.yml` + `infra/migrations/001_init.sql` para Postgres/MinIO/Redis |

## Decisões

- **Unidades CAD em mm**; `export_gltf` converte para metros e aplica rotação Z-up→Y-up na raiz; o R3F sobrescreve transforms dos componentes animados no espaço local Z-up.
- **Narração desacoplada do visual**: timestamps por sentença vêm do WAV real de cada sentença (Boson ou espeak), então cenas e legendas são derivadas da duração sintetizada, não de estimativa.
- **Fronteira de mídia**: Boson é provedor externo pago; falhas transitórias 5xx/timeout têm retry com backoff; se persistir, o pipeline registra `fallback_reason` e usa espeak-ng offline.
- **Idempotência**: inputs hasheados excluem segredos e arquivos mutáveis por tarefas posteriores; outputs são validados por SHA-256 a cada execução.
- **Segurança**: sem shell irrestrito no agente; CAD/espeak em containers `--network none`; SVG sanitizado; allowlist de domínios de pesquisa; API valida ids/nomes de arquivo contra path traversal; segredos nunca aparecem em logs/metadados nem em hash de input.
