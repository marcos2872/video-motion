# Roteiro — Video Motion Factory: como funciona esta fábrica local de vídeos com Pi

- Projeto: video-motion-factory-como-funciona-esta-fa-20261229232827
- Idioma: pt-BR
- Duração alvo: 60s
- Duração estimada: 56.53s
- Gerado por: offline_template+curadoria_editorial

## 1. Abertura (hook)

- ID: sec_001
- Texto em tela: Video Motion Factory · fábrica local com Pi
- Duração estimada: 6.11s
- Claims: claim_001
- Bullets: Sem dashboard · Sem banco de dados · Subagentes locais

### Narração

Sem dashboard, sem banco: você pede, e o Pi orquestra o vídeo.

## 2. O pedido (explanation)

- ID: sec_002
- Texto em tela: O pedido: duração · modo · estilo · fontes
- Duração estimada: 7.07s
- Claims: claim_002, claim_003, claim_004
- Bullets: Duração alvo · Modo visual · Estilo · Fontes

### Narração

O pedido define duração, modo visual, estilo e fontes. Daí o Pi delega tudo.

## 3. Biblioteca local (explanation)

- ID: sec_003
- Texto em tela: video_search: busca lexical em videos/
- Duração estimada: 6.59s
- Claims: claim_005, claim_006, claim_007
- Bullets: video_search · Markdowns · Sem banco

### Narração

Antes da web, a biblioteca local faz busca lexical nos markdowns de vídeos.

## 4. video_create (explanation)

- ID: sec_004
- Texto em tela: video_create → videos/<slug>/
- Duração estimada: 6.11s
- Claims: claim_008, claim_009
- Bullets: project.json · input.json · README.md

### Narração

O video_create cria a pasta do vídeo com projeto, input e README.

### Pronúncia

- video_create: video create

## 5. Subagentes em fila (explanation)

- ID: sec_005
- Texto em tela: Pesquisa → Roteiro → Fact-check → Visual → Áudio → QA
- Duração estimada: 8.5s
- Claims: claim_010, claim_011, claim_012
- Bullets: video-researcher · video-writer · video-fact-checker · video-audio

### Narração

Os subagentes entram em fila: pesquisa, roteiro, fact-check, visual, áudio e QA; claim crítica sem suporte trava.

### Pronúncia

- QA: quê a

## 6. Pipeline determinístico (explanation)

- ID: sec_006
- Texto em tela: meta/state.json · estágios idempotentes
- Duração estimada: 7.07s
- Claims: claim_013, claim_014, claim_015
- Bullets: Determinístico · Idempotente · Checkpoint · Cache

### Narração

O pipeline é determinístico: estágios idempotentes por hash de entradas; repetir reaproveita o cache.

## 7. Quality gate (explanation)

- ID: sec_007
- Texto em tela: Quality gate: 25 checks · score ≥ 80 · zero falhas críticas
- Duração estimada: 7.54s
- Claims: claim_016, claim_017
- Bullets: Factual 30 · Clareza 20 · Visual 20 · Assets 15

### Narração

O quality gate roda 25 verificações e aprova com 80 ou mais, sem falhas críticas.

## 8. Tudo em arquivos (conclusion)

- ID: sec_008
- Texto em tela: videos/<id>/ · tudo em arquivos
- Duração estimada: 7.54s
- Claims: claim_018, claim_019, claim_020
- Bullets: Fontes · Roteiro · Áudio · Quality gate

### Narração

Tudo em arquivos: cada vídeo é uma pasta com fontes, roteiro, áudio e quality gate.

## Claims

| Claim | Texto | Fontes |
|---|---|---|
| claim_001 | Fábrica de vídeos educativos 2D/3D que roda como harness local do Pi neste repositório, sem dashboard, API ou banco de dados. | src_001 |
| claim_002 | Entende o pedido/opções (duração alvo, modo visual mixed\|2d\|2d_animated\|2d_anatomy\|3d, estilo visual auto\|tech_dark\|warm_editorial\|neon_grid\|flat_editorial\|mechanical_cutaway, fps, resolução, fontes). | src_001 |
| claim_003 | Entenda o tema e as opções: duração alvo (target_duration_seconds, padrão 60), modo visual (mixed, 2d, 2d_animated, 2d_anatomy, 3d), estilo visual (visual_style: auto, tech_dark, warm_editorial, neon_grid, flat_editorial, mechanical_cutaway), fps (padrão 30), resolução (padrão 1080x1920), público, tom e fontes opcionais. | src_006 |
| claim_004 | Você conversa com o Pi, ele orquestra subagentes/skills/plugins locais do projeto e salva tudo organizado em videos/<id>/. | src_001 |
| claim_005 | Antes de pesquisar na web, consulte a biblioteca local com video_search (ou node scripts/video.mjs search "<tema>") para reaproveitar pesquisas/roteiros/estilos de vídeos anteriores em videos/. | src_006 |
| claim_006 | Consulta a biblioteca local (video_search), que faz busca lexical nos markdowns/fontes de videos/ — RAG simples em arquivos, sem banco. | src_001 |
| claim_007 | RAG local em arquivos: src/domains/projects/video_library.mjs pesquisa lexicalmente videos/<id>/{README,research,script,fact-check,beats,storyboard,quality}.md, sources/*.txt e project.json; videos/INDEX.md é o catálogo. Sem vetor DB/embeddings. | src_002 |
| claim_008 | video_create: cria videos/<slug>/ (tema, duração, modo visual, fps, resolução, fontes). | src_005 |
| claim_009 | Crie o vídeo com video_create (grava videos/<slug>/, project.json, input.json, README.md e atualiza videos/INDEX.md). | src_006 |
| claim_010 | Delega via subagent:
   - video-researcher → research (agente web via MCP + Wikipédia, fontes, candidatos 3D)
   - video-writer → script (roteiro grounded, duração alvo)
   - video-fact-checker → fact-check (bloqueia claim crítica sem suporte)
   - video-visual → storyboard, assets (CAD nativo build123d em .venv, sem Docker)
   - video-audio → audio (Boson TTS sempre com a voz do .env; sem fallback — falha explícita, timeline, legendas, mix)
   - video-visual → previews (frames + revisão de animação)
   - video-qa → render, quality, package | src_001 |
| claim_011 | fact-check: verifica claims contra as fontes; claim crítica sem suporte bloqueia. | src_003 |
| claim_012 | Factual (peso 30): fact_check_passed, sources_traceable, no_placeholder_sources. | src_004 |
| claim_013 | Pipeline determinístico (estágios): Ordem das tarefas em src/pipeline/run.mjs: research_project → draft_script → fact_check_script → design_beats → create_storyboard → plan_scene_assets → produce_scene_assets → tts_narration → align_timeline → assemble_audio → prepare_remotion_assets → render_scene_previews → render_video → run_quality_checks → package_delivery. | src_002 |
| claim_014 | Estágios são idempotentes por hash de entradas (checkpoint em meta/state.json); repetir um estágio reaproveita tarefas em cache. | src_001 |
| claim_015 | O estado/cache é um JSON por vídeo (meta/state.json) com hash de entradas; os artefatos humano-legíveis são Markdown. | src_002 |
| claim_016 | quality: 25 checks ponderados (factual/clareza/visual-animação/áudio/assets/formato) → quality.md + meta/quality-report.json. | src_003 |
| claim_017 | Aprovação: score ≥ 80 e zero falhas críticas. | src_004 |
| claim_018 | Layout de saída: videos/<id>/README.md, research.md, script.md, fact-check.md, storyboard.md, quality.md, video.mp4, audio/, frames/, assets/, sources/, meta/, logs/. | src_005 |
| claim_019 | Saída organizada somente em videos/<id>/: markdowns na raiz, audio/, frames/, assets/, video.mp4, meta/ e logs/. | src_006 |
| claim_020 | Sem banco de dados/dashboard/Docker: tudo em arquivos na pasta do vídeo; CAD nativo em .venv, áudio sempre Boson TTS. | src_005 |
