---
name: quality
description: Avalia factual, clareza, visual, áudio, integridade de assets e formato, reprovando falhas críticas.
---
# Quality Controller

## Quando usar
Depois do render final, antes de empacotar a entrega.

## Entradas obrigatórias
Vídeo final, `project.json`, `timeline.json`, fontes/fact-check, SVGs, relatório CAD, metadados de assets/registry, previews.

## Saídas esperadas
`artifacts/delivery/quality-report.json` com score por dimensão, checks explicáveis, falhas críticas e `passed`.

## Ferramentas permitidas
`workers/quality/check_quality_full.mjs` (FFmpeg `signalstats`/`volumedetect`/`astats`, Python XML, validações determinísticas), golden SSIM.

## Processo recomendado
1. Verificar claims/fontes; 2. validar SVGs/CAD/assets/hashes/registry; 3. validar áudio e dry sync; 4. decodificar e amostrar vídeo; 5. pontuar pesos 30/20/20/10/15/5; 6. bloquear entrega se score <80 ou falha crítica.

## Critérios de validação
Falhas críticas: fact bloqueado, SVG/CAD inválido, licença desconhecida, asset não aprovado, vídeo/legendas/áudio inválidos.

## Erros comuns
Aprovar vídeo que não decodifica, mascarar falha crítica com score alto, ignorar safe area/legendas.

## Exemplo
`projects/demo-full/artifacts/delivery/quality-report.json` (24 checks, 100/100).

## Limitações
Sem revisão estética/semântica automática; checagem de bordas/safe area é por luminância; golden cobre previews e metadados do vídeo.
