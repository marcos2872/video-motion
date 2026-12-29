# Fact-check

- Status: OK
- Verificador: deterministic-source-overlap-v1
- Total: 20 · apoiadas: 20 · parciais: 0 · sem suporte: 0 · disputadas: 0
- Bloqueantes: nenhuma

| Claim | Status | Confiança | Crítica | Fontes | Texto | Observações |
|---|---|---|---|---|---|---|
| claim_001 | supported | 0.99 | sim | Video Motion Factory — README (harness local do Pi) | Fábrica de vídeos educativos 2D/3D que roda como harness local do Pi neste repositório, sem dashboard, API ou banco de dados. |  |
| claim_002 | supported | 0.99 | sim | Video Motion Factory — README (harness local do Pi) | Entende o pedido/opções (duração alvo, modo visual mixed\|2d\|2d_animated\|2d_anatomy\|3d, estilo visual auto\|tech_dark\|warm_editorial\|neon_grid\|flat_editorial\|mechanical_cutaway, fps, resolução, fontes). |  |
| claim_003 | supported | 0.99 | sim | Prompt do agente orquestrador — fábrica local de vídeos (.pi/APPEND_SYSTEM.md) | Entenda o tema e as opções: duração alvo (target_duration_seconds, padrão 60), modo visual (mixed, 2d, 2d_animated, 2d_anatomy, 3d), estilo visual (visual_style: auto, tech_dark, warm_editorial, neon_grid, flat_editorial, mechanical_cutaway), fps (padrão 30), resolução (padrão 1080x1920), público, tom e fontes opcionais. |  |
| claim_004 | supported | 0.99 | sim | Video Motion Factory — README (harness local do Pi) | Você conversa com o Pi, ele orquestra subagentes/skills/plugins locais do projeto e salva tudo organizado em videos/<id>/. |  |
| claim_005 | supported | 0.99 | sim | Prompt do agente orquestrador — fábrica local de vídeos (.pi/APPEND_SYSTEM.md) | Antes de pesquisar na web, consulte a biblioteca local com video_search (ou node scripts/video.mjs search "<tema>") para reaproveitar pesquisas/roteiros/estilos de vídeos anteriores em videos/. |  |
| claim_006 | supported | 0.99 | sim | Video Motion Factory — README (harness local do Pi) | Consulta a biblioteca local (video_search), que faz busca lexical nos markdowns/fontes de videos/ — RAG simples em arquivos, sem banco. |  |
| claim_007 | supported | 0.99 | sim | Arquitetura — harness local do Pi (docs/architecture.md) | RAG local em arquivos: src/domains/projects/video_library.mjs pesquisa lexicalmente videos/<id>/{README,research,script,fact-check,beats,storyboard,quality}.md, sources/*.txt e project.json; videos/INDEX.md é o catálogo. Sem vetor DB/embeddings. |  |
| claim_008 | supported | 0.99 | sim | Skill video-factory — orquestração da fábrica local (.pi/skills/video-factory/SKILL.md) | video_create: cria videos/<slug>/ (tema, duração, modo visual, fps, resolução, fontes). |  |
| claim_009 | supported | 0.99 | sim | Prompt do agente orquestrador — fábrica local de vídeos (.pi/APPEND_SYSTEM.md) | Crie o vídeo com video_create (grava videos/<slug>/, project.json, input.json, README.md e atualiza videos/INDEX.md). |  |
| claim_010 | supported | 0.99 | sim | Video Motion Factory — README (harness local do Pi) | Delega via subagent:
   - video-researcher → research (agente web via MCP + Wikipédia, fontes, candidatos 3D)
   - video-writer → script (roteiro grounded, duração alvo)
   - video-fact-checker → fact-check (bloqueia claim crítica sem suporte)
   - video-visual → storyboard, assets (CAD nativo build123d em .venv, sem Docker)
   - video-audio → audio (Boson TTS sempre com a voz do .env; sem fallback — falha explícita, timeline, legendas, mix)
   - video-visual → previews (frames + revisão de animação)
   - video-qa → render, quality, package |  |
| claim_011 | supported | 0.99 | sim | Operações — comandos, estágios e áudio Boson (docs/operations.md) | fact-check: verifica claims contra as fontes; claim crítica sem suporte bloqueia. |  |
| claim_012 | supported | 0.99 | sim | Quality gates — dimensões, pesos e critérios (docs/quality-gates.md) | Factual (peso 30): fact_check_passed, sources_traceable, no_placeholder_sources. |  |
| claim_013 | supported | 0.99 | sim | Arquitetura — harness local do Pi (docs/architecture.md) | Pipeline determinístico (estágios): Ordem das tarefas em src/pipeline/run.mjs: research_project → draft_script → fact_check_script → design_beats → create_storyboard → plan_scene_assets → produce_scene_assets → tts_narration → align_timeline → assemble_audio → prepare_remotion_assets → render_scene_previews → render_video → run_quality_checks → package_delivery. |  |
| claim_014 | supported | 0.99 | sim | Video Motion Factory — README (harness local do Pi) | Estágios são idempotentes por hash de entradas (checkpoint em meta/state.json); repetir um estágio reaproveita tarefas em cache. |  |
| claim_015 | supported | 0.99 | sim | Arquitetura — harness local do Pi (docs/architecture.md) | O estado/cache é um JSON por vídeo (meta/state.json) com hash de entradas; os artefatos humano-legíveis são Markdown. |  |
| claim_016 | supported | 0.99 | sim | Operações — comandos, estágios e áudio Boson (docs/operations.md) | quality: 25 checks ponderados (factual/clareza/visual-animação/áudio/assets/formato) → quality.md + meta/quality-report.json. |  |
| claim_017 | supported | 0.99 | sim | Quality gates — dimensões, pesos e critérios (docs/quality-gates.md) | Aprovação: score ≥ 80 e zero falhas críticas. |  |
| claim_018 | supported | 0.99 | sim | Skill video-factory — orquestração da fábrica local (.pi/skills/video-factory/SKILL.md) | Layout de saída: videos/<id>/README.md, research.md, script.md, fact-check.md, storyboard.md, quality.md, video.mp4, audio/, frames/, assets/, sources/, meta/, logs/. |  |
| claim_019 | supported | 0.99 | sim | Prompt do agente orquestrador — fábrica local de vídeos (.pi/APPEND_SYSTEM.md) | Saída organizada somente em videos/<id>/: markdowns na raiz, audio/, frames/, assets/, video.mp4, meta/ e logs/. |  |
| claim_020 | supported | 0.99 | sim | Skill video-factory — orquestração da fábrica local (.pi/skills/video-factory/SKILL.md) | Sem banco de dados/dashboard/Docker: tudo em arquivos na pasta do vídeo; CAD nativo em .venv, áudio sempre Boson TTS. |  |
