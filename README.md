# Video Motion Factory — harness local do Pi

Fábrica de vídeos educativos 2D/3D que roda como **harness local do Pi** neste repositório, sem dashboard, API ou banco de dados. Você conversa com o Pi, ele orquestra subagentes/skills/plugins locais do projeto e salva tudo organizado em `videos/<id>/`.

## Uso rápido

```bash
# Pi limpo: ignora packages/extensões/skills/agentes/MCPs globais e carrega só o harness deste projeto
./pi

# ou direto com um pedido:
./pi "faça um vídeo de 120s sobre como funciona um motor brushless em 3D"

# slash commands disponíveis dentro do Pi:
#   /video <tema> [--duration 120] [--mode 3d]   cria e orquestra o vídeo
#   /videos [consulta]                          lista/pesquisa a biblioteca local
```

O que o `./pi` faz:
- cria `.pi/pi-isolated/` (gitignored) com apenas auth/catálogo de modelos e settings mínimo (`defaultProvider`/`defaultModel`, sem packages/skills/agentes/MCPs globais);
- exporta `PI_CODING_AGENT_DIR`, `VIDEO_PI_AGENT_DIR`, `AI_AGENT`, `PI_CODING_AGENT`;
- executa `pi --agent-dir .pi/pi-isolated --approve --no-skills --skill .pi/skills`, carregando somente os recursos locais de `.pi/`.

Também é possível abrir `pi` normalmente na pasta do projeto e aceitar o trust (ou usar `pi --approve`), mas aí os recursos globais do seu `~/.pi` também são carregados.

## Harness local (`.pi/`)

| Caminho | Papel |
|---|---|
| `.pi/APPEND_SYSTEM.md` | Prompt do **agente principal orquestrador** (fluxo, regras de grounded research, animação, saída em `videos/`) |
| `.pi/agents/video-*.md` | Subagentes: `video-researcher`, `video-writer`, `video-fact-checker`, `video-visual`, `video-audio`, `video-qa` |
| `.pi/skills/` | Skills locais: `video-factory`, `video-library` (RAG local), `direction`, `research`, `scripting`, `fact-check`, `storyboard`, `animation`, `audio`, `quality`, `anatomy`, `build123d`, `threejs`, `remotion` |
| `.pi/extensions/video-factory/index.js` | Plugin Pi: ferramentas `video_create`, `video_stage`, `video_search`, `video_list`, `video_status`, `subagent`, `subagents_list` |
| `.pi/prompts/` | Templates slash: `/video`, `/videos` |
| `.pi/mcp.json` | MCP web local (`scripts/web-mcp.mjs` → `pi-web-access` instalado no projeto) |
| `.pi/settings.json` | Settings do projeto (sessões em `.pi/sessions/`) |

Fluxo de orquestração (definido no prompt principal + skill `video-factory`):
1. Entende o pedido/opções (duração alvo, modo visual `mixed|2d|2d_animated|2d_anatomy|3d`, fps, resolução, fontes).
2. Consulta a biblioteca local (`video_search`), que faz busca lexical nos markdowns/fontes de `videos/` — RAG simples em arquivos, sem banco.
3. Cria `videos/<slug>/` com `video_create`.
4. Delega via `subagent`:
   - `video-researcher` → `research` (agente web via MCP + Wikipédia, fontes, candidatos 3D)
   - `video-writer` → `script` (roteiro grounded, duração alvo)
   - `video-fact-checker` → `fact-check` (bloqueia claim crítica sem suporte)
   - `video-visual` → `storyboard`, `assets`
   - `video-audio` → `audio` (Boson TTS voz pt-BR nativa/fallback, timeline, legendas, mix)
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
node scripts/video.mjs create --topic "Como funciona um motor brushless" --duration 120 --mode 3d --fps 30 --resolution 1080x1920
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

Node 22+, FFmpeg, Chrome/Chromium (`CHROME_BIN`), Podman (workers offline de TTS/CAD), `pi` 1.12+ no PATH. Dependências npm: `npm install` (inclui `pi-web-access` local). Credenciais em `.env` (nunca commitado): Boson TTS (`BOSON_AI_URL`/`BOSON_AI_KEY`) e opcional LLM; provedor/modelo do Pi vêm do seu `auth.json`/settings global, copiados só para `.pi/pi-isolated/`.

## Testes

```bash
npm test                 # unitários (contratos, editorial, markdown/biblioteca, TTS, SVG, animação...)
npm run test:integration # pipeline/demo-full, harness .pi + launcher isolado, resume/cancel
npm run test:golden      # SSIM dos previews do demo-full + metadata/quality
npm run test:all
```
