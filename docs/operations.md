# Operações

## Comandos principais

```bash
./pi                                              # harness local + plugins globais do Pi, skills só do projeto
./pi "faça um vídeo de 60s sobre X em modo 2d_animated"
./pi -p --no-session "use video_list"             # headless/smoke

node scripts/video.mjs create --topic "Tema" --duration 120 --mode 3d --style mechanical_cutaway --fps 30 --resolution 1080x1920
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
- `audio`: TTS Boson Higgs (voz pt-BR nativa clonada + `pitch_low` + `atempo`; sempre Boson, sem fallback: se falhar, para e informa o erro), timeline, legendas SRT/VTT e mix com ducking/loudnorm.
- `previews`/`render`: stills em `frames/`, vídeo final em `video.mp4` (Remotion `--gl=angle` + FFmpeg).
- `quality`: 25 checks ponderados (factual/clareza/visual-animação/áudio/assets/formato) → `quality.md` + `meta/quality-report.json`.
- `package`: `meta/manifest.json`, `README.md`, `videos/INDEX.md`.

Cancelamento: crie `videos/<id>/CANCEL` (o próximo `runTask` para). Aprovação humana: `meta/approvals.json` com `{ "fact_check": {...} }`.

## Plugins globais e skills do projeto

- `./pi` usa a configuração global do Pi (auth/modelos/pacotes/plugins/MCPs — subagentes do `pi-code-harness`, web do `pi-web-access`, etc.) e aceita o projeto (`--approve`).
- As skills globais não são carregadas: `--no-skills --skill .pi/skills` deixa apenas as skills deste projeto (sem ponytail etc.).
- O shim `.pi/bin/pi` entra no `PATH` para que subagentes/processos filhos também carreguem só as skills do projeto.
- Pode sobrescrever o binário com `PI_BIN=...`.
- CAD roda nativo com `python3 -m venv .venv` + `pip install -r src/domains/assets/cad/requirements.txt` (auto na primeira execução); sem Docker/Podman.
- Áudio sempre via Boson TTS com `BOSON_AI_URL`/`BOSON_AI_KEY` do `.env`; sem fallback.

## Variáveis de ambiente

| Variável | Uso |
|---|---|
| `BOSON_AI_URL`, `BOSON_AI_KEY` | Boson AI Higgs TTS (`POST /v1/audio/speech`); voz nativa pt-BR via referência local |
| `BOSON_TTS_PERSONA` / `BOSON_TTS_PROSODY` / `BOSON_TTS_TEMPO` | padrões `masculina` / `pitch_low` / `1.22` |
| `BOSON_TTS_REF_AUDIO`, `BOSON_TTS_REF_TEXT` | clonar outra voz (5–30 s, só voz autorizada) |

| `CHROME_BIN` | Chrome/Chromium para previews/Remotion/SVG |
| `RESEARCH_WEB_SEARCH`, `RESEARCH_SEARCH_PROVIDER`, `PI_WEB_ACCESS_MCP` | agente web (padrão ligado; provedor `auto`) |
| `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` | roteiro LLM opcional (sem ele, roteiro determinístico grounded) |
| `PI_GLOBAL_AGENT_DIR`, `PI_PROVIDER`, `PI_MODEL`, `PI_THINKING` | overrides do launcher isolado |
| `SKETCHFAB_API_TOKEN` | opcional para download de modelos 3D candidatos |

## Diagnóstico

- Isolado não carrega projeto? use `./pi --approve` (já incluído) e verifique permissão de `.pi/`.
- Web/MCP: `./pi` usa o plugin global `pi-web-access` (`web_search`/`fetch_content`); `./pi mcp list` mostra os MCPs globais.
- Cache de tarefa: fica em `videos/<id>/meta/state.json`; apagar uma entrada ou mudar a entrada reexecuta só o necessário. `--until` para em qualquer tarefa.
- CAD: primeira execução cria `.venv` e instala `src/domains/assets/cad/requirements.txt`; depois roda nativo sem Docker.
- Render lento: use `--gl=angle` (padrão) e confira Chrome/FFmpeg instalados.
