---
name: video-library
description: Pesquisa e reaproveita o conhecimento local da pasta videos/ (RAG por arquivos markdown/fontes) antes de nova pesquisa web.
---
# Biblioteca local de vídeos (RAG em arquivos)

Antes de pesquisar novamente um tema, rode `video_search` (ou `node scripts/video.mjs search "<tema>"`). Os arquivos indexáveis são `README.md`, `research.md`, `script.md`, `fact-check.md`, `storyboard.md`, `quality.md` e `sources/*.txt` em `videos/<id>/`.

## Como reaproveitar
1. Verifique se o tema/escopo é compatível; não copie fatos de um vídeo antigo sem conferir a fonte original.
2. Cite no seu trabalho o `videos/<id>/...` de onde veio a referência ou o trecho reaproveitado.
3. Você pode copiar trechos de fontes (`sources/`) para a nova pesquisa via script/CLI, mantendo URL, autor, data e licença.
4. Prefira reaproveitar assets aprovados do `asset-library/` quando o assunto for idêntico; nunca reutilize asset de outro tema.
5. O catálogo fica em `videos/INDEX.md` (gerado automaticamente).
