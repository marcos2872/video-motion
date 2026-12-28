# Operações

## Comandos principais

```bash
./pi                                              # Pi isolado só com harness local
./pi "faça um vídeo de 60s sobre X em modo 2d_animated"
./pi -p --no-session "use video_list"             # headless/smoke

node scripts/video.mjs create --topic "Tema" --duration 120 --mode 3d --fps 30 --resolution 1080x1920
node scripts/video.mjs stage <id> <estágio>
node scripts/video.mjs export <id>                # regenera markdowns/README/INDEX
node scripts/video.mjs list | status <id> | search "consulta"
```

## Estágios e ordem

`research` → `script` → `fact-check` → `storyboard` → `assets` → `audio` → `previews` → `render` → `quality` → `package` (`all`).

- `research`: coleta fontes (agente web MCP + Wikipédia), salva `meta/research.json`, `research.md`, `sources/` e candidatos 3D. Profundidade cresce com a duração alvo (ex.: 120 s → ~10 fontes/4800 chars por trecho).
- `script`: gera `meta/script.json` e `script.md` só com frases das fontes; preenche duração alvo (~1,95 palavra/s) e cria mais seções de explicação.
- `fact-check`: verifica claims contra as fontes; claim crítica sem suporte bloqueia.
- `storyboard`/`assets`: decide estratégia (`svg_template`, `anatomy`, `cad`, `procedural_3d`), gera assets e animação funcional (`data-anim`, `MotionSpec`).
- `audio`: TTS Boson Higgs (voz pt-BR nativa clonada + `pitch_low` + `atempo`, fallback espeak-ng), timeline, legendas SRT/VTT e mix com ducking/loudnorm.
- `previews`/`render`: stills em `frames/`, vídeo final em `video.mp4` (Remotion `--gl=angle` + FFmpeg).
- `quality`: 25 checks ponderados (factual/clareza/visual-animação/áudio/assets/formato) → `quality.md` + `meta/quality-report.json`.
- `package`: `meta/manifest.json`, `README.md`, `videos/INDEX.md`.

Cancelamento: crie `videos/<id>/CANCEL` (o próximo `runTask` para). Aprovação humana: `meta/approvals.json` com `{ "fact_check": {...} }`.

## Isolamento do Pi

- `.pi/pi-isolated/` é criado por `./pi` com `chmod 700`; `auth.json` copiado com `0600`.
- O launcher aceita `PI_GLOBAL_AGENT_DIR`, `PI_PROVIDER`, `PI_MODEL`, `PI_THINKING`, `PI_BIN`.
- `.pi/pi-isolated/`, `.pi/sessions/` e `.env` são gitignored.
- Subagentes rodam `pi --print --no-session --approve --agent-dir <isolated> --no-skills --skill .pi/skills --tools ...` com o perfil de `.pi/agents/`.

## Variáveis de ambiente

| Variável | Uso |
|---|---|
| `BOSON_AI_URL`, `BOSON_AI_KEY` | Boson AI Higgs TTS (`POST /v1/audio/speech`); voz nativa pt-BR via referência local |
| `BOSON_TTS_PERSONA` / `BOSON_TTS_PROSODY` / `BOSON_TTS_TEMPO` | padrões `masculina` / `pitch_low` / `1.22` |
| `BOSON_TTS_REF_AUDIO`, `BOSON_TTS_REF_TEXT` | clonar outra voz (5–30 s, só voz autorizada) |
| `TTS_PROVIDER` | `auto`/`boson`/`espeak` |
| `CHROME_BIN` | Chrome/Chromium para previews/Remotion/SVG |
| `RESEARCH_WEB_SEARCH`, `RESEARCH_SEARCH_PROVIDER`, `PI_WEB_ACCESS_MCP` | agente web (padrão ligado; provedor `auto`) |
| `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` | roteiro LLM opcional (sem ele, roteiro determinístico grounded) |
| `PI_GLOBAL_AGENT_DIR`, `PI_PROVIDER`, `PI_MODEL`, `PI_THINKING` | overrides do launcher isolado |
| `SKETCHFAB_API_TOKEN` | opcional para download de modelos 3D candidatos |

## Diagnóstico

- Isolado não carrega projeto? use `./pi --approve` (já incluído) e verifique permissão de `.pi/`.
- MCP web: teste direto `printf '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"t","version":"1"}}}\n' | node scripts/web-mcp.mjs`.
- Cache de tarefa: fica em `videos/<id>/meta/state.json`; apagar uma entrada ou mudar a entrada reexecuta só o necessário. `--until` para em qualquer tarefa.
- Render lento: use `--gl=angle` (padrão) e confira Podman/Chrome/FFmpeg instalados.
