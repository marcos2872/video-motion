# Música de fundo (template)

Faixa instrumental **CC0 1.0 Universal** (domínio público, uso comercial livre, sem atribuição
obrigatória) usada como leito musical em todos os vídeos.

- Origem: Kaino Free Asset Library — https://kaino.dev/library/music
- Licença: CC0 1.0 — https://creativecommons.org/publicdomain/zero/1.0/legalcode
- Catálogo e metadados: `index.json` (faixa padrão em `"default"`)

## Como usar

- Padrão para todos os vídeos: `creator-explainer-08` (Digital Compass).
- Para um vídeo específico, defina `VIDEO_MUSIC=<id>` no ambiente antes de rodar o estágio
  `audio` (ex.: `VIDEO_MUSIC=creator-explainer-08 node scripts/video.mjs stage <id> audio`).
- O pipeline faz loop da faixa até a duração do vídeo, aplica fade in (1 s) / fade out (1,5 s)
  e mixa com ducking sob a narração.

## Faixas incluídas

| ID | Título | Gênero | Clima | BPM | Duração |
|---|---|---|---|---|---|
| creator-explainer-08 | Digital Compass | Explainer bed | Friendly | 106 | 2:00 |
| tech-explainer-05 | Amber Circuit | Bright electronic pop | Curious | 120 | 1:00 |
| tech-explainer-06 | Drifting Anthem | Bright electronic pop | Curious | 120 | 1:00 |
