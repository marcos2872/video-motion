# Validações executadas (ambiente real)

Ambiente: Linux, Node v22.24.0, npm 10.9.9, Google Chrome 159.0.8154.112 headless, FFmpeg
7.0.2-static (sem ffprobe), Podman 6.2.1 rootless, Python 3.12 em containers.

## Versões fixadas

| Componente | Versão |
|---|---|
| Remotion / `@remotion/cli` / `@remotion/three` | 4.0.552 |
| React / React DOM | 19.3.1 |
| `@react-three/fiber` | 9.8.2 |
| Three.js | 0.188.0 |
| build123d | 0.15.0 (imagem `python:3.12-slim`) |
| `@earendil-works/pi-durable` / `pi-ai` / `chord` | 1.12.0 |
| espeak-ng (fallback) | 1.52.0 |
| Anatomy skill | kit MIT (`wheresryan22/anatomy`) |

## Fase 0 — `projects/demo-phase0`

- SVG Anatomy sanitizado (`piston_rig.svg`, viewBox 1000×1000) + preview PNG.
- CAD piston-biela-virabrequim com 7 componentes separados; STEP + GLB (níveis `crankshaft`,
  `connecting_rod`, `piston`).
- Remotion `Phase0Test` com cena 2D SVG, cena 3D R3F com `slider_crank` por frame, áudio sintético.
- MP4 1080×1920, 30 fps, 8 s, H.264/AAC; quality gate 100/100.
- Reexecução: todas as 8 tarefas em cache.

## Pipeline completo — `projects/demo-full`

Tema `Como funciona um motor a combustão`, alvo 45 s.

- **Pesquisa real**: agente web (`pi-web-access` MCP: Exa/degoog/DuckDuckGo + fetch) + múltiplas páginas da Wikipédia (pt), 6 fontes com snapshot
  e licença CC BY-SA 4.0.
- **Roteiro**: 4 seções (hook + 2 explicações + conclusão), 3 claims; provider LLM opcional não
  configurado ⇒ template determinístico sobre as fontes.
- **Fact-check**: 3/3 claims `supported`, confiança ≥ 0,9, bloqueio falso.
- **Asset Router**: hook `motion_graphics` (0,879), explicação 1 `anatomy_isometric` (0,838),
  explicação 2 `cad_3d` (0,751, restrição obrigatória de geometria), conclusão `motion_graphics`.
- **Registry**: SVG Anatomy e CAD registrados e aprovados; segunda execução reaproveitou CAD;
  mudança de tokens do tema gerou `asset_piston_svg_v2` (invalidação de cache por parâmetro),
  mantendo o CAD reaproveitado.
- **Narração**: Boson AI Higgs TTS (`higgs-tts-3.1`, `language=por`) com clipe de referência
  **pt-BR nativo masculino** (`templates/voices/pt-br-masculina.mp3`), `<|prosody:pitch_low|>` e
  `atempo 1.22` — evita o sotaque estrangeiro dos presets (`louise` etc.). 6 sentenças, 42,60 s de
  áudio; retry automático em 500 transitório (CUDA OOM do provedor) validado; fallback espeak-ng
  testado quando o erro persiste. Custo USD ~$0,0086 por rodada de narração.
- **Legendas**: 6 sentenças SRT/VTT com timestamps reais por sentença; cobertura 6/6.
- **Áudio**: narração alinhada + trilha sintética com `sidechaincompress` (ducking), `alimiter`,
  `loudnorm` (−16 LUFS), duração 47,0 s; mix `mean −18,5 dB`, `peak −1,5 dB`, sem clipping.
- **Vídeo final**: 1080×1920, 30 fps, 1410 frames (47,0 s), H.264/AAC; render local com
  `--gl=angle` em ~159 s (≈113 ms/frame). `ffmpeg` decodifica sem erros; transições em crossfade
  sem frames pretos.
- **Quality gate**: 24/24 checks, score 100/100, zero falhas críticas.
- **Pi Durable**: espelho SQLite real (`Harness`/`defineDoc`/`openNodeSqliteStorage`) grava snapshot
  e eventos de tarefa por projeto; reabertura testada.
- **API/Dashboard**: validados em navegador (página de `demo-full`, fontes, claims, timeline,
  quality, previews, entrega) e por teste de integração HTTP.
- **Testes**: 29 unit + 8 integration (incluindo retomada com falha simulada, cancelamento,
  Pi Durable, API, entregas) + golden SSIM 1,0.

## Decisões e limitações registradas

- O tempo de render levou à troca de `swangle` por `angle` (≈3× mais rápido) e `concurrency=4`.
- Sem `ffprobe`, quality usa parsing do cabeçalho `ffmpeg` + `signalstats`/`volumedetect`/`astats`.
- Pesquisa/roteiro via LLM são opcionais e configuráveis; o caminho padrão é determinístico sobre
  fontes reais. O pipeline LLM foi testado com mock HTTP (sucesso e fallback).
- Backend de storage padrão é filesystem; Postgres/MinIO/Redis têm compose + migration inicial
  prontos para deployment, mas o runtime validado não depende deles nem os exercita.
- Render distribuído e filas escaláveis não foram implementados; execução é local/sequencial.
- Temas fora do domínio mecânico usam SVG template + motion graphics; CAD/Anatomy dedicados
  existem para o conjunto pistão-biela-virabrequim.
