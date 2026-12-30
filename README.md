# Video Motion Factory — harness local do Pi

Fábrica de vídeos educativos 2D/3D que roda como **harness local do Pi** neste repositório, sem dashboard, API ou banco de dados. Você conversa com o Pi, ele orquestra subagentes/skills/plugins locais do projeto e salva tudo organizado em `videos/<id>/`.

## Exemplo

Vídeo gerado por este harness explicando como ele funciona (62,7 s, 1080×1920, quality gate 100/100):

https://github.com/user-attachments/assets/2b24ea95-33c3-4972-9d90-2754c8fd8b70

[video.mp4](videos/video-motion-factory-como-funciona-esta-fa-20261229232827/video.mp4) · [quality.md](videos/video-motion-factory-como-funciona-esta-fa-20261229232827/quality.md)

## Estilos visuais

`--style` (`auto`, `tech_dark`, `warm_editorial`, `neon_grid`, `flat_editorial`, `mechanical_cutaway`) escolhe tokens em `templates/styles/*.json`; `auto` resolve por tema/modo. Cada vídeo gera `beats.md`/`meta/beats.json` com direção de cena (movimento, câmera, SFX, ênfase) e legendas com palavras sincronizadas.

## Uso rápido

```bash
# Instala/atualiza o Pi, cria o .env (se não existir) e instala os plugins locais do projeto
make init

# Abre o Pi com o contexto deste projeto (ou use ./pi)
make pi

# ou direto com um pedido:
./pi "faça um vídeo de 120s sobre como funciona um motor brushless em 3D"

# slash commands disponíveis dentro do Pi:
#   /video <tema> [--duration 120] [--mode 3d]   cria e orquestra o vídeo
#   /videos [consulta]                          lista/pesquisa a biblioteca local
```

O que o `./pi` (e `make pi`) faz:
- usa auth/modelos do Pi instalado, mas isola o `agent-dir` em `.pi/pi-isolated`, então **não carrega plugins/extensões globais particulares** (funciona igual em outra máquina);
- carrega os plugins locais declarados em `.pi/settings.json`: o `pi-code-harness` vendorizado em `.pi/vendor/pi-code-harness` e o `npm:pi-web-access` instalado no projeto (`.pi/npm/`) via `make init`;
- carrega **apenas as skills do projeto** (`.pi/skills`) via `--no-skills --skill`, desativa a extensão ponytail (`PONYTAIL_DEFAULT_MODE=off`) e aceita/trust do projeto local (`--approve`);
- coloca um shim `.pi/bin/pi` no `PATH` para que subprocessos/subagentes filhos também usem só as skills do projeto;
- mantém prompts/agentes/extensões locais de `.pi/` (`/video`, `/videos`, plugin `video-factory`).

O `make init` também copia `.env.example` para `.env` na primeira execução (e avisa para preencher `BOSON_AI_URL`, `BOSON_AI_KEY` e `CHROME_BIN`).

## Arquitetura em módulos

```text
scripts/video.mjs → src/cli/video.mjs
                      └─ src/pipeline/run.mjs
                           ├─ src/core/           contratos, env, hash, runner, estado, llm
                           ├─ src/domains/
                           │    projects/         criação, README/markdown, biblioteca
                           │    editorial/        pesquisa, roteiro, fact-check, beats, storyboard
                           │    styles/           presets e resolução de estilo visual
                           │    assets/           router, registry, svg/, cad/
                           │    audio/            Boson TTS, timeline/legendas, SFX, mix
                           │    quality/          quality gate determinístico
                           ├─ templates/styles/   tokens de 5 estilos visuais
                           └─ apps/remotion/src/  composição modular (scenes/, components/, theme/, motion/)
```

## Harness local (`.pi/`)

| Caminho | Papel |
|---|---|
| `.pi/APPEND_SYSTEM.md` | Prompt do **agente principal orquestrador** (fluxo, regras de grounded research, animação, saída em `videos/`) |
| `.pi/agents/video-*.md` | Perfis de subagente (usados pelo plugin local de subagentes): `video-researcher`, `video-writer`, `video-fact-checker`, `video-visual`, `video-audio`, `video-qa` |
| `.pi/vendor/pi-code-harness/` | Cópia vendorizada do harness pi-code (subagentes, `ask_user_question`, web-fetch, guard, browser-relay etc.), carregada como pacote local em `.pi/settings.json` |
| `.pi/npm/` | Plugins da lib do Pi instalados localmente (`npm:pi-web-access` → `web_search`, `fetch_content`, `source_check`); gerado por `make init` |
| `Makefile` | `make init` (instala/atualiza Pi, cria `.env`, instala plugins locais) e `make pi` (abre o Pi com o contexto local) |
| `.pi/skills/` | Skills locais: `video-factory`, `video-library` (RAG local), `direction`, `style-direction`, `research`, `scripting`, `fact-check`, `storyboard`, `animation`, `audio`, `quality`, `anatomy`, `build123d`, `threejs`, `remotion` |
| `.pi/extensions/video-factory/index.js` | Plugin Pi local: `video_create`, `video_stage`, `video_cad` (build123d nativo), `video_tts` (Boson obrigatório), `video_search`, `video_list`, `video_status`; subagentes/web vêm dos plugins locais (`.pi/vendor/pi-code-harness` e `pi-web-access`) |
| `.pi/prompts/` | Templates slash: `/video`, `/videos` |
| `.pi/settings.json` | Settings do projeto (sessões em `.pi/sessions/`) |

Fluxo de orquestração (definido no prompt principal + skill `video-factory`):
1. Entende o pedido/opções (duração alvo, modo visual `mixed|2d|2d_animated|2d_anatomy|3d`, estilo visual `auto|tech_dark|warm_editorial|neon_grid|flat_editorial|mechanical_cutaway`, fps, resolução, fontes).
2. Consulta a biblioteca local (`video_search`), que faz busca lexical nos markdowns/fontes de `videos/` — RAG simples em arquivos, sem banco.
3. Cria `videos/<slug>/` com `video_create`.
4. Delega via `subagent`:
   - `video-researcher` → `research` (agente web via MCP + Wikipédia, fontes, candidatos 3D)
   - `video-writer` → `script` (roteiro grounded, duração alvo)
   - `video-fact-checker` → `fact-check` (bloqueia claim crítica sem suporte)
   - `video-visual` → `storyboard`, `assets` (CAD nativo build123d em `.venv`, sem Docker)
   - `video-audio` → `audio` (Boson TTS sempre com a voz do `.env`; sem fallback — falha explícita, timeline, legendas, mix)
   - `video-visual` → `previews` (frames + revisão de animação)
   - `video-qa` → `render`, `quality`, `package`
5. Entrega o caminho do vídeo, markdowns e `quality.md`.

## Saída organizada em `videos/<id>/`

```text
videos/<id>/
├── README.md          resumo, status, links, fontes, custos
├── research.md        pesquisa + fontes + modelos 3D candidatos (gerado de meta/research.json)
├── script.md          roteiro (gerado de meta/script.json)
├── fact-check.md      auditoria factual
├── storyboard.md      cenas, estratégia visual, MotionSpec
├── quality.md         resultado do quality gate
├── video.mp4          vídeo final
├── input.json / project.json / cad-spec.json
├── audio/             narração.wav, music.wav, mix.wav, sentences/, captions.srt/.vtt/.json
├── frames/            scene_*.png (previews)
├── assets/            svg/, cad/ (STEP/GLB), procedural/
├── sources/           trechos snapshotados das fontes
├── renders/           vídeo bruto do Remotion
├── meta/              JSONs de estado/cache, narrativa, áudio, quality-report, manifest, environment, custos, métricas e metadados de assets
└── logs/              orchestrator.log + events.jsonl
```

`videos/INDEX.md` é o catálogo local gerado automaticamente. `asset-library/` continua como registry compartilhado de assets aprovados (reuso só com mesmo assunto + parâmetros).

## CLI de estágios

O plugin chama `scripts/video.mjs`; você também pode usar no terminal:

```bash
node scripts/video.mjs create --topic "Como funciona um motor brushless" --duration 120 --mode 3d --style auto --fps 30 --resolution 1080x1920
node scripts/video.mjs stage <video_id> research
node scripts/video.mjs stage <video_id> script
node scripts/video.mjs stage <video_id> fact-check
node scripts/video.mjs stage <video_id> storyboard
node scripts/video.mjs stage <video_id> assets
node scripts/video.mjs stage <video_id> audio
node scripts/video.mjs stage <video_id> previews
node scripts/video.mjs stage <video_id> render
node scripts/video.mjs stage <video_id> quality
node scripts/video.mjs stage <video_id> package
node scripts/video.mjs list | status <id> | search "consulta" | export <id>
```

Estágios são idempotentes por hash de entradas (checkpoint em `meta/state.json`); repetir um estágio reaproveita tarefas em cache. O estágio `research` adapta a profundidade (fontes/trechos) à duração alvo; o roteiro seleciona frases técnicas até ~1,95 palavra/s e distribui em mais cenas conforme o alvo (ex.: 120 s → ~120–130 s).

## Modos visuais e animação

- `2d`: diagramas SVG; `2d_animated`: 2D animado com drift/zoom/rings/stagger; `2d_anatomy`: ilustração técnica Anatomy quando suportada; `3d`: CAD build123d (pistão e motor brushless) ou 3D procedural Three.js para temas gerais; `mixed`: mistura 2D + 3D.
- Toda cena explicativa anima o funcionamento: SVG inline no Remotion com `data-anim="spin|pulse|flow|oscillate"` (rotor/ímãs girando, bobinas pulsando, fluxo de corrente, pistão oscilando, nós/setas animados); 3D via `MotionSpec` (`slider_crank`, rotor brushless) ou cena procedural. O quality gate valida `scenes_animated`.

## Requisitos

Node 22+, Python 3 + `venv`/pip (build123d é instalado automaticamente no `.venv` local na primeira geração CAD; sem Docker/Podman), FFmpeg, Chrome/Chromium (`CHROME_BIN`) e `pi` 1.12+ (os plugins `pi-code-harness` e `pi-web-access` são locais deste repositório; `make init` instala/atualiza tudo). Credenciais em `.env` (nunca commitado, criado pelo `make init` a partir de `.env.example`): Boson TTS (`BOSON_AI_URL`/`BOSON_AI_KEY`) e opcional LLM; sem Boson o pipeline de áudio para com erro explícito (não há fallback).

## Testes

```bash
npm test                 # unitários (contratos, editorial, markdown/biblioteca, TTS, SVG, animação...)
npm run test:integration # pipeline/demo-full, harness .pi + launcher isolado, resume/cancel
npm run test:golden      # SSIM dos previews do demo-full + metadata/quality
npm run test:all
```
