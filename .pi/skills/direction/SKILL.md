---
name: direction
description: Coordenação editorial da fábrica de vídeos — decide roteiro, roteamento de assets, orçamento, aprovações e quality gates.
---
# Direção

## Quando usar
Em todo projeto, como autoridade central de planejamento (um diretor, ferramentas especializadas).

## Entradas obrigatórias
`ProjectSpec`/`input.json` (tema, idioma, duração, público, tom, autonomia, orçamento) e outputs das ferramentas.

## Saídas esperadas
`meta/research.json`, `meta/script.json`, `meta/fact-check.json`, `meta/beats.json` (`beats.md`), `meta/storyboard.json`, `meta/asset-plan.json`, `meta/timeline.json`, `meta/audio_mix.json`, decisão de entrega.

## Ferramentas permitidas
`scripts/video.mjs`, `src/pipeline/run.mjs` e ferramentas do plugin `.pi/extensions/video-factory`; sem shell irrestrito nem escrita fora de `videos/`.

## Processo recomendado
1. Validar contratos, orçamento e `visual_style` (auto/tech_dark/warm_editorial/neon_grid/flat_editorial/mechanical_cutaway); 2. executar tarefas na ordem do pipeline (`design_beats` antes do storyboard); 3. respeitar bloqueios de fact-check/licença/quality; 4. solicitar aprovação em pontos configurados (`approval_gated`, claim crítica sem suporte, orçamento); 5. empacotar somente com quality gate aprovado.

## Critérios de validação
Transições de estado válidas, claims críticas apoiadas, licenças conhecidas, score ≥ 80 e zero falhas críticas.
Duração final dentro da tolerância do alvo configurado (80–120% do alvo); animação funcional em toda cena explicativa (`.pi/skills/animation/SKILL.md`); beats planejados, legendas com palavras sincronizadas e SFX nos cortes.

## Erros comuns
Publicar sem gate, ignorar fato sem suporte, reexecutar tarefas já cacheadas ou ultrapassar orçamento.

## Exemplo
`videos/demo-full` (pipeline por estágios, score 100/100).

## Limitações
MVP com execução local; filas distribuídas e aprovação multi-usuário fora do escopo local.
