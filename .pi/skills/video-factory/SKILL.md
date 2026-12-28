---
name: video-factory
description: Orquestra a fábrica local de vídeos em Pi — criação em videos/, estágios determinísticos, subagentes e artefatos em markdown/áudio/frames/vídeo.
---
# Video Factory (harness local Pi)

## Ferramentas
- `video_create`: cria `videos/<slug>/` (tema, duração, modo visual, fps, resolução, fontes).
- `video_stage(video_id, stage)`: executa o pipeline até o estágio:
  `research`, `script`, `fact-check`, `storyboard`, `assets`, `audio`, `previews`, `render`, `quality`, `package`, `all`.
- `video_cad(video_id)`: executa build123d nativo (venv local `.venv`, sem Docker) para gerar `assets/cad/`.
- `video_tts(video_id)`: gera narração/áudio com Boson TTS (voz + chave do `.env`; sem fallback, falha explicitamente).
- `video_search` / `video_list` / `video_status`: biblioteca local em `videos/`.
- `subagent(agent, task)` / `subagents_list`: ferramentas globais do Pi (plugin de subagentes); perfis do projeto em `.pi/agents/`. Web search/fetch também são plugins globais do Pi.

## CLI equivalente
```bash
node scripts/video.mjs create --topic "Tema" --duration 60 --mode mixed --style auto --fps 30 --resolution 1080x1920
node scripts/video.mjs stage <id> research
node scripts/video.mjs stage <id> beats
node scripts/video.mjs stage <id> storyboard
node scripts/video.mjs list
node scripts/video.mjs search "consulta"
```

## Layout de saída
`videos/<id>/README.md`, `research.md`, `script.md`, `fact-check.md`, `storyboard.md`, `quality.md`, `video.mp4`, `audio/`, `frames/`, `assets/`, `sources/`, `meta/`, `logs/`.

## Regras
- Conteúdo sempre grounded na pesquisa (`research.md`/`sources/`); fact-check bloqueante não deve ser burlado.
- Toda cena explicativa anima o funcionamento (ver `animation`).
- Duração alvo controla pesquisa/roteiro/cenas; valide no quality gate.
- Sem banco de dados/dashboard/Docker: tudo em arquivos na pasta do vídeo; CAD nativo em `.venv`, áudio sempre Boson TTS.
