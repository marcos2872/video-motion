# Arquitetura — harness local do Pi

## Visão geral

O repositório é um **projeto Pi autocontido**: `.pi/` define agentes, subagentes, skills, prompts e o plugin da fábrica; `videos/` guarda o conhecimento e as entregas; `src/` contém o motor determinístico organizado por domínios; `apps/remotion/` renderiza as cenas.

```text
./pi (harness local + plugins globais do Pi)
  └─ pi --approve --no-skills --skill .pi/skills (PATH com shim .pi/bin/pi)
       ├─ .pi/APPEND_SYSTEM.md        orquestrador
       ├─ .pi/agents/*.md             subagentes (researcher/writer/fact-checker/visual/audio/qa)
       ├─ .pi/skills/                 skills locais (video-factory, style-direction, remotion-composition, ...)
       ├─ .pi/extensions/video-factory/index.js
       │    └─ video_create / video_stage / video_cad / video_tts / video_search / video_list / video_status
       ├─ plugins globais do Pi (subagent/subagents_list, web_search/fetch_content/source_check)
       └─ .pi/prompts/video.md, videos.md
            ↓
       scripts/video.mjs (entrada fina) → src/cli/video.mjs
            ↓
       src/pipeline/run.mjs --video videos/<id> --until <task>
            ↓
       src/
         core/                contracts, env, hash, llm, runner (custos/métricas), state
         domains/
           projects/          create_project, markdown/README, video_library (RAG local)
           editorial/         editorial (pesquisa/roteiro/fact-check/storyboard), web_research, beats
           styles/            presets e resolução de estilo visual
           assets/            router, registry, svg/ (adapter, template, injection, anatomy, sanitize), cad/
           audio/             pipeline (Boson TTS, timeline, legendas, mix), boson_tts, sfx
           quality/           quality gate determinístico
         pipeline/            orquestração de tarefas com cache por hash
         cli/                 comandos create/stage/cad/export/list/status/search
       templates/styles/*.json   tokens de cor/tipografia/movimento dos estilos
       apps/remotion/            composição modular (full/, scenes/, components/, theme/, motion/)
            ↓
       videos/<id>/ (md + audio + frames + assets + video.mp4 + meta/)
```

## Decisões

- **Sem plataforma/Docker**: dashboard, API HTTP, Postgres/MinIO/Redis, migrations, Pi Durable/SQLite, Docker/Podman e schemas JSON foram removidos. O estado/cache é um JSON por vídeo (`meta/state.json`) com hash de entradas; os artefatos humano-legíveis são Markdown. CAD roda nativo com build123d em `.venv`; áudio sempre via Boson TTS.
- **Domínios explícitos**: o pipeline não importa mais `orchestrator/`/`workers/`; cada capacidade mora em `src/domains/<domínio>` e só `src/pipeline/run.mjs` coordena as tarefas. `scripts/video.mjs` é só uma entrada fina para `src/cli/video.mjs`.
- **Estilos visuais**: `visual_style` no `project.json` escolhe um preset em `templates/styles/` (`tech_dark`, `warm_editorial`, `neon_grid`, `flat_editorial`, `mechanical_cutaway`). `auto` resolve por tema/modo em `src/domains/styles/index.mjs`. O pipeline injeta `styleTokens` no `active-project.json` e o tema modular em `apps/remotion/src/theme/theme.ts` controla paleta, fontes, tipografia, fundo e legendas.
- **Beat sheet**: todo vídeo gera `meta/beats.json` + `beats.md` (`design_beats`) com narração, texto em tela, labels, palavras de ênfase, movimento, câmera, SFX e duração por frase, usado como direção de storyboard/revisão.
- **Didática e motion**: o roteiro privilegia gancho curto, causa/efeito, analogia, virada e fechamento; o renderer usa springs/easing, stagger, holds, legendas com destaque por palavra (`caption.words`) e tema consistente. Referências externas são usadas como benchmark de princípios, não copiadas.
- **Áudio**: Boson Higgs TTS obrigatório (sem fallback) + música sintética + kit de SFX determinístico (`src/domains/audio/sfx.mjs`) mixado com ducking e loudnorm `-14 LUFS`; legendas SRT/VTT/JSON com timing por palavra.
- **RAG local em arquivos**: `src/domains/projects/video_library.mjs` pesquisa lexicalmente `videos/<id>/{README,research,script,fact-check,beats,storyboard,quality}.md`, `sources/*.txt` e `project.json`; `videos/INDEX.md` é o catálogo. Sem vetor DB/embeddings.
- **Grounded research**: `src/domains/editorial/editorial.mjs` + `web_research.mjs` usam o plugin global `pi-web-access` + Wikipédia, filtram pt-BR, salvam snapshots e candidatos 3D (Sketchfab). O roteiro só usa frases das fontes.
- **Remotion modular**: `apps/remotion/src/full/FullProject.tsx` apenas orquestra a composição; cenas ficam em `scenes/` (`HookScene`, `SvgScene`, `CadScene`, `Procedural3DScene`, `OutroScene`), componentes em `components/` (`SceneChrome`, `AnimatedSvg`, `CaptionOverlay`, `LensGraphics`, `LedGraphics`), tema em `theme/theme.ts`, helpers em `motion/`.
- **Plugins do Pi**: o plugin local registra ferramentas de vídeo (`video_cad` nativo, `video_tts` Boson etc.); subagentes e busca web vêm dos plugins globais do usuário, com `.pi/agents/` fornecendo os perfis locais. `./pi` restringe apenas as skills às do projeto.

## Pipeline determinístico (estágios)

Ordem das tarefas em `src/pipeline/run.mjs`: `research_project → draft_script → fact_check_script → design_beats → create_storyboard → plan_scene_assets → produce_scene_assets → tts_narration → align_timeline → assemble_audio → prepare_remotion_assets → render_scene_previews → render_video → run_quality_checks → package_delivery`.

`scripts/video.mjs stage <id> <estágio>` mapeia para `--until <task>`: `research`, `script`, `fact-check`, `beats`, `storyboard` (beats+cria+planeja), `assets`, `audio` (tts+align+assemble), `previews`, `render`, `quality`, `package`/`all`. Cada tarefa faz cache por hash de entradas e grava `videos/<id>/meta/state.json`.

## Referências de qualidade

Os benchmarks analisados (Shorts 3D/2D, cutaways técnicos, motion graphics editoriais, simulações em grade e tutoriais de produção com IA) orientam princípios: uma ideia visual por frase, contraste movimento/pausa, tipografia forte, paleta com um hero color, som nos hits, simulação real quando aplicável e verificação visual por frames. O harness não copia conteúdo, personagens ou estilos de terceiros; implementa as técnicas em componentes próprios.
