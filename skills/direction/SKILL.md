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
`research/brief.json`, `editorial/script.json`, `fact-check.json`, `storyboard.json`, `asset-plan.json`, `timeline.json`, decisão de entrega.

## Ferramentas permitidas
`orchestrator/run-project.mjs`, `create_project.mjs`, API (`apps/api/server.mjs`); sem shell irrestrito nem escrita fora de `projects/`.

## Processo recomendado
1. Validar contratos e orçamento; 2. executar tarefas na ordem do pipeline; 3. respeitar bloqueios de fact-check/licença/quality; 4. solicitar aprovação em pontos configurados (`approval_gated`, claim crítica sem suporte, orçamento); 5. empacotar somente com quality gate aprovado.

## Critérios de validação
Transições de estado válidas, claims críticas apoiadas, licenças conhecidas, score ≥ 80 e zero falhas críticas.
Duração final dentro da tolerância do alvo configurado (80–120% do alvo; alvos longos exigem mais fontes/trechos na pesquisa e roteiro proporcional) e animação funcional em toda cena explicativa (`skills/animation/SKILL.md`).

## Erros comuns
Publicar sem gate, ignorar fato sem suporte, reexecutar tarefas já cacheadas ou ultrapassar orçamento.

## Exemplo
`projects/demo-full` (14 tarefas, score 100/100).

## Limitações
MVP com execução local; filas distribuídas e aprovação multi-usuário fora do escopo local.
