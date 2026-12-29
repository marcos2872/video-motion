# Pesquisa — Video Motion Factory: como funciona esta fábrica local de vídeos com Pi

- Idioma: pt-BR
- Coletado em: 2026-12-29T23:29:57.924Z
- Fontes: 6
- Documentos web: 0
- Modelos 3D candidatos: 0

## Resumo para o roteiro

- **Video Motion Factory — README (harness local do Pi)** (repo-doc): Fábrica de vídeos educativos 2D/3D que roda como harness local do Pi neste repositório, sem dashboard, API ou banco de dados. Você conversa com o Pi, ele orquestra subagentes/skill
- **Arquitetura — harness local do Pi (docs/architecture.md)** (repo-doc): O repositório é um projeto Pi autocontido: .pi/ define agentes, subagentes, skills, prompts e o plugin da fábrica; videos/ guarda o conhecimento e as entregas; src/ contém o motor
- **Operações — comandos, estágios e áudio Boson (docs/operations.md)** (repo-doc): Comandos principais:
./pi                                              # harness local + plugins globais do Pi, skills só do projeto
./pi "faça um vídeo de 60s sobre X em modo 2d_a
- **Quality gates — dimensões, pesos e critérios (docs/quality-gates.md)** (repo-doc): Quality gates — Implementação: src/domains/quality/checks.mjs. Saída: videos/<id>/meta/quality-report.json + quality.md.

Dimensões, pesos e checks:
- Factual (peso 30): fact_check
- **Skill video-factory — orquestração da fábrica local (.pi/skills/video-factory/SKILL.md)** (repo-doc): Orquestra a fábrica local de vídeos em Pi — criação em videos/, estágios determinísticos, subagentes e artefatos em markdown/áudio/frames/vídeo.

Ferramentas:
- video_create: cria
- **Prompt do agente orquestrador — fábrica local de vídeos (.pi/APPEND_SYSTEM.md)** (repo-doc): Você é o agente orquestrador da fábrica de vídeos deste repositório. O projeto não é uma plataforma com dashboard/banco: o trabalho vive no harness local .pi/, o conhecimento reapr

## Fontes

### [1] src_001 — Video Motion Factory — README (harness local do Pi)

- URL: file:///home/marcos/Projetos/video-motion/README.md
- Autor/Organização: Projeto video-motion (documentação local)
- Acessado em: 2026-12-29
- Licença: Documentação do próprio repositório (projeto local) (comercial: sim, atribuição: não)
- Obtido via: repo-doc

> Fábrica de vídeos educativos 2D/3D que roda como harness local do Pi neste repositório, sem dashboard, API ou banco de dados. Você conversa com o Pi, ele orquestra subagentes/skills/plugins locais do projeto e salva tudo organizado em videos/<id>/.
> 
> Estilos visuais: --style (auto, tech_dark, warm_editorial, neon_grid, flat_editorial, mechanical_cutaway) escolhe tokens em templates/styles/*.json; auto resolve por tema/modo. Cada vídeo gera beats.md/meta/beats.json com direção de cena (movimento, câmera, SFX, ênfase) e legendas com palavras sincronizadas.
> 
> Fluxo de orquestração (definido no prompt principal + skill video-factory):
> 1. Entende o pedido/opções (duração alvo, modo visual mixed|2d|2d_animated|2d_anatomy|3d, estilo visual auto|tech_dark|warm_editorial|neon_grid|flat_editorial|mechanical_cutaway, fps, resolução, fontes).
> 2. Consulta a biblioteca local (video_search), que faz busca lexical nos markdowns/fontes de videos/ — RAG simples em arquivos, sem banco.
> 3. Cria videos/<slug>/ com video_create.
> 4. Delega via subagent:
>    - video-researcher → research (agente web via MCP + Wikipédia, fontes, candidatos 3D)
>    - video-writer → script (roteiro grounded, duração alvo)
>    - video-fact-checker → fact-check (bloqueia claim crítica sem suporte)
>    - video-visual → storyboard, assets (CAD nativo build123d em .venv, sem Docker)
>    - video-audio → audio (Boson TTS sempre com a voz do .env; sem fallback — falha explícita, timeline, legendas, mix)
>    - video-visual → previews (frames + revisão de animação)
>    - video-qa → render, quality, package
> 5. Entrega o caminho do vídeo, markdowns e quality.md.
> 
> Estágios são idempotentes por hash de entradas (checkpoint em meta/state.json); repetir um estágio reaproveita tarefas em cache. O estágio research adapta a profundidade (fontes/trechos) à duração alvo; o roteiro seleciona frases técnicas até ~1,95 palavra/s e distribui em mais cenas conforme o alvo.
> 
> Modos visuais e animação: 2d (diagramas SVG); 2d_animated (2D animado com drift/zoom/rings/stagger); 2d_anatomy (ilustração técnica Anatomy quando suportada); 3d (CAD build123d ou 3D procedural Three.js para temas gerais); mixed (mistura 2D + 3D). Toda cena explicativa anima o funcionamento: SVG inline no Remotion com data-anim="spin|pulse|flow|oscillate"; 3D via MotionSpec ou cena procedural. O quality gate valida scenes_animated.
> 
> Requisitos: Node 22+, Python 3 + venv/pip (build123d é instalado automaticamente no .venv local na primeira geração CAD; sem Docker/Podman), FFmpeg, Chrome/Chromium (CHROME_BIN) e pi 1.12+ com seus plugins globais (subagentes, web search). Credenciais em .env (nunca commitado): Boson TTS (BOSON_AI_URL/BOSON_AI_KEY) e opcional LLM; sem Boson o pipeline de áudio para com erro explícito (não há fallback).

### [2] src_002 — Arquitetura — harness local do Pi (docs/architecture.md)

- URL: file:///home/marcos/Projetos/video-motion/docs/architecture.md
- Autor/Organização: Projeto video-motion (docs/architecture.md)
- Acessado em: 2026-12-29
- Licença: Documentação do próprio repositório (projeto local) (comercial: sim, atribuição: não)
- Obtido via: repo-doc

> O repositório é um projeto Pi autocontido: .pi/ define agentes, subagentes, skills, prompts e o plugin da fábrica; videos/ guarda o conhecimento e as entregas; src/ contém o motor determinístico organizado por domínios; apps/remotion/ renderiza as cenas.
> 
> Decisões:
> - Sem plataforma/Docker: dashboard, API HTTP, Postgres/MinIO/Redis, migrations, Pi Durable/SQLite, Docker/Podman e schemas JSON foram removidos. O estado/cache é um JSON por vídeo (meta/state.json) com hash de entradas; os artefatos humano-legíveis são Markdown. CAD roda nativo com build123d em .venv; áudio sempre via Boson TTS.
> - Domínios explícitos: o pipeline não importa mais orchestrator/workers; cada capacidade mora em src/domains/<domínio> e só src/pipeline/run.mjs coordena as tarefas. scripts/video.mjs é só uma entrada fina para src/cli/video.mjs.
> - Estilos visuais: visual_style no project.json escolhe um preset em templates/styles/ (tech_dark, warm_editorial, neon_grid, flat_editorial, mechanical_cutaway). auto resolve por tema/modo em src/domains/styles/index.mjs. O pipeline injeta styleTokens no active-project.json e o tema modular em apps/remotion/src/theme/theme.ts controla paleta, fontes, tipografia, fundo e legendas.
> - Beat sheet: todo vídeo gera meta/beats.json + beats.md (design_beats) com narração, texto em tela, labels, palavras de ênfase, movimento, câmera, SFX e duração por frase, usado como direção de storyboard/revisão.
> - Didática e motion: o roteiro privilegia gancho curto, causa/efeito, analogia, virada e fechamento; o renderer usa springs/easing, stagger, holds, legendas com destaque por palavra (caption.words) e tema consistente.
> - Áudio: Boson Higgs TTS obrigatório (sem fallback) + música sintética + kit de SFX determinístico mixado com ducking e loudnorm -14 LUFS; legendas SRT/VTT/JSON com timing por palavra.
> - RAG local em arquivos: src/domains/projects/video_library.mjs pesquisa lexicalmente videos/<id>/{README,research,script,fact-check,beats,storyboard,quality}.md, sources/*.txt e project.json; videos/INDEX.md é o catálogo. Sem vetor DB/embeddings.
> - Grounded research: src/domains/editorial/editorial.mjs + web_research.mjs usam o plugin global pi-web-access + Wikipédia, filtram pt-BR, salvam snapshots e candidatos 3D (Sketchfab). O roteiro só usa frases das fontes.
> - Remotion modular: apps/remotion/src/full/FullProject.tsx apenas orquestra a composição; cenas ficam em scenes/ (HookScene, SvgScene, CadScene, Procedural3DScene, OutroScene), componentes em components/ (SceneChrome, AnimatedSvg, CaptionOverlay, LensGraphics, LedGraphics), tema em theme/theme.ts, helpers em motion/.
> - Plugins do Pi: o plugin local registra ferramentas de vídeo (video_cad nativo, video_tts Boson etc.); subagentes e busca web vêm dos plugins globais do usuário, com .pi/agents/ fornecendo os perfis locais. ./pi restringe apenas as skills às do projeto.
> 
> Pipeline determinístico (estágios): Ordem das tarefas em src/pipeline/run.mjs: research_project → draft_script → fact_check_script → design_beats → create_storyboard → plan_scene_assets → produce_scene_assets → tts_narration → align_timeline → assemble_audio → prepare_remotion_assets → render_scene_previews → render_video → run_quality_checks → package_delivery. scripts/video.mjs stage <id> <estágio> mapeia para --until <task>: research, script, fact-check, beats, storyboard, assets, audio, previews, render, quality, package/all. Cada tarefa faz cache por hash de entradas e grava videos/<id>/meta/state.json.
> 
> Os benchmarks analisados orientam princípios: uma ideia visual por frase, contraste movimento/pausa, tipografia forte, paleta com um hero color, som nos hits, simulação real quando aplicável e verificação visual por frames. O harness não copia conteúdo, personagens ou estilos de terceiros; implementa as técnicas em componentes próprios.

### [3] src_003 — Operações — comandos, estágios e áudio Boson (docs/operations.md)

- URL: file:///home/marcos/Projetos/video-motion/docs/operations.md
- Autor/Organização: Projeto video-motion (docs/operations.md)
- Acessado em: 2026-12-29
- Licença: Documentação do próprio repositório (projeto local) (comercial: sim, atribuição: não)
- Obtido via: repo-doc

> Comandos principais:
> ./pi                                              # harness local + plugins globais do Pi, skills só do projeto
> ./pi "faça um vídeo de 60s sobre X em modo 2d_animated"
> node scripts/video.mjs create --topic "Tema" --duration 120 --mode 3d --style mechanical_cutaway --fps 30 --resolution 1080x1920
> node scripts/video.mjs stage <id> <estágio>
> node scripts/video.mjs export <id>                # regenera markdowns/README/INDEX
> node scripts/video.mjs list | status <id> | search "consulta"
> 
> Estágios e ordem: research → script → fact-check → storyboard → assets → audio → previews → render → quality → package (all).
> - research: coleta fontes (agente web MCP + Wikipédia), salva meta/research.json, research.md, sources/ e candidatos 3D. Profundidade cresce com a duração alvo.
> - script: gera meta/script.json e script.md só com frases das fontes; preenche duração alvo (~1,95 palavra/s) e cria mais seções de explicação.
> - fact-check: verifica claims contra as fontes; claim crítica sem suporte bloqueia.
> - storyboard/assets: decide estratégia (svg_template, anatomy, cad, procedural_3d), gera assets e animação funcional (data-anim, MotionSpec).
> - audio: TTS Boson Higgs (voz pt-BR nativa clonada + pitch_low + atempo; sempre Boson, sem fallback: se falhar, para e informa o erro), timeline, legendas SRT/VTT e mix com ducking/loudnorm.
> - previews/render: stills em frames/, vídeo final em video.mp4 (Remotion --gl=angle + FFmpeg).
> - quality: 25 checks ponderados (factual/clareza/visual-animação/áudio/assets/formato) → quality.md + meta/quality-report.json.
> - package: meta/manifest.json, README.md, videos/INDEX.md.
> 
> Cancelamento: crie videos/<id>/CANCEL (o próximo runTask para). Aprovação humana: meta/approvals.json com { "fact_check": {...} }.
> 
> Plugins globais e skills do projeto:
> - ./pi usa a configuração global do Pi (auth/modelos/pacotes/plugins/MCPs — subagentes do pi-code-harness, web do pi-web-access, etc.) e aceita o projeto (--approve).
> - As skills globais não são carregadas: --no-skills --skill .pi/skills deixa apenas as skills deste projeto.
> - O shim .pi/bin/pi entra no PATH para que subagentes/processos filhos também carreguem só as skills do projeto.
> - CAD roda nativo com python3 -m venv .venv + pip install -r src/domains/assets/cad/requirements.txt (auto na primeira execução); sem Docker/Podman.
> - Áudio sempre via Boson TTS com BOSON_AI_URL/BOSON_AI_KEY do .env; sem fallback.
> 
> Variáveis de ambiente: BOSON_AI_URL e BOSON_AI_KEY (Boson AI Higgs TTS, POST /v1/audio/speech; voz nativa pt-BR via referência local); BOSON_TTS_PERSONA / BOSON_TTS_PROSODY / BOSON_TTS_TEMPO (padrões masculina / pitch_low / 1.22); CHROME_BIN (Chrome/Chromium para previews/Remotion/SVG); RESEARCH_WEB_SEARCH, RESEARCH_SEARCH_PROVIDER, PI_WEB_ACCESS_MCP (agente web, padrão ligado; provedor auto); LLM_BASE_URL, LLM_API_KEY, LLM_MODEL (roteiro LLM opcional; sem ele, roteiro determinístico grounded).
> 
> Diagnóstico: Cache de tarefa fica em videos/<id>/meta/state.json; apagar uma entrada ou mudar a entrada reexecuta só o necessário. --until para em qualquer tarefa.

### [4] src_004 — Quality gates — dimensões, pesos e critérios (docs/quality-gates.md)

- URL: file:///home/marcos/Projetos/video-motion/docs/quality-gates.md
- Autor/Organização: Projeto video-motion (docs/quality-gates.md)
- Acessado em: 2026-12-29
- Licença: Documentação do próprio repositório (projeto local) (comercial: sim, atribuição: não)
- Obtido via: repo-doc

> Quality gates — Implementação: src/domains/quality/checks.mjs. Saída: videos/<id>/meta/quality-report.json + quality.md.
> 
> Dimensões, pesos e checks:
> - Factual (peso 30): fact_check_passed, sources_traceable, no_placeholder_sources.
> - Clareza didática (peso 20): script_sections_valid, subtitles_valid, captions_cover_narration.
> - Qualidade visual (peso 20): previews_not_blank, video_frames_not_blank, video_no_brightness_flashes, safe_area_clear, scenes_animated.
> - Áudio (peso 10): audio_not_silent, audio_no_clipping, audio_sync.
> - Integridade dos assets (peso 15): svg_assets_valid, cad_assets_valid, asset_licenses_known, asset_hashes_match, registry_approved.
> - Formato (peso 5): video_exists, video_decodes, video_format_matches_spec, video_duration_matches_timeline, video_duration_in_target_tolerance.
> 
> Aprovação: score ≥ 80 e zero falhas críticas. scenes_animated exige data-anim nos SVGs e MotionSpec nos 3D/procedurais. Duração tolerada em ±25% do alvo (mín. 4 s). Previews em videos/<id>/frames/; golden SSIM em tests/check-golden.mjs contra tests/golden-renders/.

### [5] src_005 — Skill video-factory — orquestração da fábrica local (.pi/skills/video-factory/SKILL.md)

- URL: file:///home/marcos/Projetos/video-motion/.pi/skills/video-factory/SKILL.md
- Autor/Organização: Projeto video-motion (.pi/skills/video-factory)
- Acessado em: 2026-12-29
- Licença: Documentação do próprio repositório (projeto local) (comercial: sim, atribuição: não)
- Obtido via: repo-doc

> Orquestra a fábrica local de vídeos em Pi — criação em videos/, estágios determinísticos, subagentes e artefatos em markdown/áudio/frames/vídeo.
> 
> Ferramentas:
> - video_create: cria videos/<slug>/ (tema, duração, modo visual, fps, resolução, fontes).
> - video_stage(video_id, stage): executa o pipeline até o estágio: research, script, fact-check, storyboard, assets, audio, previews, render, quality, package, all.
> - video_cad(video_id): executa build123d nativo (venv local .venv, sem Docker) para gerar assets/cad/.
> - video_tts(video_id): gera narração/áudio com Boson TTS (voz + chave do .env; sem fallback, falha explicitamente).
> - video_search / video_list / video_status: biblioteca local em videos/.
> - subagent(agent, task) / subagents_list: ferramentas globais do Pi (plugin de subagentes); perfis do projeto em .pi/agents/. Web search/fetch também são plugins globais do Pi.
> 
> Layout de saída: videos/<id>/README.md, research.md, script.md, fact-check.md, storyboard.md, quality.md, video.mp4, audio/, frames/, assets/, sources/, meta/, logs/.
> 
> Regras:
> - Conteúdo sempre grounded na pesquisa (research.md/sources/); fact-check bloqueante não deve ser burlado.
> - Toda cena explicativa anima o funcionamento (ver animation).
> - Duração alvo controla pesquisa/roteiro/cenas; valide no quality gate.
> - Sem banco de dados/dashboard/Docker: tudo em arquivos na pasta do vídeo; CAD nativo em .venv, áudio sempre Boson TTS.

### [6] src_006 — Prompt do agente orquestrador — fábrica local de vídeos (.pi/APPEND_SYSTEM.md)

- URL: file:///home/marcos/Projetos/video-motion/.pi/APPEND_SYSTEM.md
- Autor/Organização: Projeto video-motion (.pi/APPEND_SYSTEM.md)
- Acessado em: 2026-12-29
- Licença: Documentação do próprio repositório (projeto local) (comercial: sim, atribuição: não)
- Obtido via: repo-doc

> Você é o agente orquestrador da fábrica de vídeos deste repositório. O projeto não é uma plataforma com dashboard/banco: o trabalho vive no harness local .pi/, o conhecimento reaproveitável em videos/, e o motor determinístico em scripts/video.mjs + src/ + apps/remotion/. O ./pi mantém os plugins globais do Pi (subagentes, web search, etc.) e carrega apenas as skills do projeto.
> 
> Ao receber um pedido de vídeo:
> 1. Entenda o tema e as opções: duração alvo (target_duration_seconds, padrão 60), modo visual (mixed, 2d, 2d_animated, 2d_anatomy, 3d), estilo visual (visual_style: auto, tech_dark, warm_editorial, neon_grid, flat_editorial, mechanical_cutaway), fps (padrão 30), resolução (padrão 1080x1920), público, tom e fontes opcionais.
> 2. Antes de pesquisar na web, consulte a biblioteca local com video_search (ou node scripts/video.mjs search "<tema>") para reaproveitar pesquisas/roteiros/estilos de vídeos anteriores em videos/. Reaproveite apenas o que fizer sentido e sempre registre a origem.
> 3. Crie o vídeo com video_create (grava videos/<slug>/, project.json, input.json, README.md e atualiza videos/INDEX.md).
> 4. Delegue as etapas aos subagentes com a ferramenta global subagent do Pi (use nomes; veja subagents_list; os perfis locais estão em .pi/agents/). Fluxo padrão:
>    - video-researcher → estágio research (pesquisa web + Wikipédia, fontes, modelos 3D candidatos; research.md + sources/)
>    - video-writer → estágio script (roteiro grounded nas fontes; script.md; duração alvo preenchida)
>    - video-fact-checker → estágio fact-check (valida claims; fact-check.md; se bloquear, pare e peça correção/aprovação)
>    - video-visual → estágios storyboard (inclui beats/design_beats) e assets (SVG/2D/CAD/3D procedural + plano de animação)
>    - video-audio → estágio audio (voz clonada pt-BR, timeline, legendas SRT/VTT, mix)
>    - video-visual novamente → estágio previews (renderiza frames e revisa animação funcional)
>    - video-qa → estágios render, quality, package (vídeo final, quality gate, README/índice; se quality falhar, reporte e delegue correção)
> 5. Ao final, informe ao usuário o caminho de videos/<id>/, os arquivos principais (vídeo, pesquisa, roteiro, áudio, frames, quality) e o resultado do quality gate.
> 
> Regras obrigatórias:
> - Todo o conteúdo substantivo (roteiro, 3D, animações) deve vir da pesquisa coletada (fontes em research.md/sources/), nunca só de memória do modelo. Não invente fatos; cite fontes no fact-check.
> - Toda cena explicativa precisa animar o funcionamento do que é explicado. Siga .pi/skills/animation/SKILL.md.
> - Saída organizada somente em videos/<id>/: markdowns na raiz, audio/, frames/, assets/, video.mp4, meta/ e logs/. Não crie dashboard, API, Postgres ou banco SQLite.
> - O áudio usa sempre Boson TTS com a voz configurada no .env; se não conseguir gerar, o pipeline para e informa o erro (não há fallback para outra voz).

## Modelos 3D pesquisados

_Nenhum modelo 3D candidato encontrado._

## Avisos da pesquisa

- Busca web automática não retornou documentos utilizáveis (0 documentos; URLs em espanhol descartadas por idioma incompatível com pt-BR).
- A consulta automática à Wikipédia retornou um artigo irrelevante (Lexus) e foi descartada; substituída por fontes primárias do próprio repositório (README.md, docs/*.md, .pi/skills/video-factory/SKILL.md, .pi/APPEND_SYSTEM.md).
- Nenhum modelo 3D candidato encontrado; vídeo sobre o próprio repositório não exige asset 3D externo (modo mixed pode usar SVG/procedural).
