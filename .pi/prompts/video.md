---
description: Criar um vídeo educativo a partir de um tema/opções
argument-hint: "<tema> [--duration 60] [--mode mixed|2d|2d_animated|2d_anatomy|3d] [--fps 30] [--resolution 1080x1920]"
---
O usuário quer criar um vídeo educativo com o pedido abaixo:

$@

Fluxo:
1. Se faltar alguma opção material (duração, modo visual, fps, resolução), pergunte de forma curta ou use os padrões (60s, mixed, 30fps, 1080x1920).
2. Busque primeiro na biblioteca local (`video_search`) por vídeos/pesquisas relacionados que possam ser reaproveitados.
3. Crie o vídeo em `videos/` com `video_create`.
4. Delegue os estágios aos subagentes na ordem: `video-researcher` (research) → `video-writer` (script) → `video-fact-checker` (fact-check) → `video-visual` (storyboard, assets) → `video-audio` (audio) → `video-visual` (previews) → `video-qa` (render, quality, package).
5. Valide os arquivos gerados e entregue o resumo com o caminho do vídeo e do `quality.md`.
