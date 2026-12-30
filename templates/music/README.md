# Música de fundo (template)

Biblioteca de faixas instrumentais **CC0 1.0 Universal** (domínio público, uso comercial
livre, sem atribuição obrigatória) usada como leito musical em todos os vídeos.

- Origem: Kaino Free Asset Library — https://kaino.dev/library/music
- Licença: CC0 1.0 — https://creativecommons.org/publicdomain/zero/1.0/legalcode
- Catálogo e metadados: `index.json` (faixa padrão em `"default"`)

## Como escolher a faixa

- Padrão para todos os vídeos: campo `"default"` em `templates/music/index.json`.
- Para um vídeo específico, defina `VIDEO_MUSIC=<id-da-faixa>` no ambiente antes de rodar o
  estágio `audio` (ex.: `VIDEO_MUSIC=creator-explainer-07 node scripts/video.mjs stage <id> audio`).
- O pipeline faz loop da faixa até a duração do vídeo, aplica fade in (1 s) / fade out (1,5 s)
  e mixa com ducking sob a narração.

## Faixas incluídas

| ID | Título | Gênero | Clima | BPM | Duração |
|---|---|---|---|---|---|
| creator-explainer-02 | Digital Monsoon | Explainer bed | Focused | 100 | 1:30 |
| creator-explainer-03 | Wild Monsoon | Explainer bed | Bright | 116 | 1:30 |
| creator-explainer-04 | Pale Haven | Explainer bed | Bright | 116 | 1:30 |
| creator-explainer-05 | Silver Comet | Explainer bed | Curious | 108 | 1:00 |
| creator-explainer-06 | Ivory Thunder | Explainer bed | Curious | 108 | 1:00 |
| creator-explainer-07 | Golden Atlas | Explainer bed | Friendly | 106 | 2:00 |
| creator-explainer-08 | Digital Compass | Explainer bed | Friendly | 106 | 2:00 |
| tech-explainer-05 | Amber Circuit | Bright electronic pop | Curious | 120 | 1:00 |
| tech-explainer-06 | Drifting Anthem | Bright electronic pop | Curious | 120 | 1:00 |
