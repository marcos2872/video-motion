---
name: storyboard
description: Divide o roteiro em cenas e decide 2D/3D/híbrido pelo Asset Router com restrições obrigatórias.
---
# Storyboard + Asset Router

## Quando usar
Após fact-check, antes da produção de assets.

## Entradas obrigatórias
`script.json`, fontes, `ProjectSpec`.

## Saídas esperadas
`artifacts/editorial/storyboard.json` (cenas com objetivo, estratégia, overlays, motion, assets, decisão do router) e `project.json` atualizado.

## Ferramentas permitidas
`src/domains/assets/asset_router.mjs` e `src/domains/editorial/beats.mjs` (pesos configuráveis; constraints: geometria dimensional ⇒ CAD/híbrido, fluxo ⇒ SVG/motion, componentes ⇒ Anatomy, tipografia ⇒ motion graphics).

## Processo recomendado
1. Mapear cada seção a uma cena; 2. derivar requisitos didáticos; 3. aplicar restrição obrigatória; 4. pontuar `0.30 clarity + 0.25 technical_fit + 0.15 reusability + 0.15 render_cost + 0.15 production_time`; 5. registrar decisão explicável para o relatório.

## Critérios de validação
Toda cena tem estratégia, score e justificativa; cena CAD tem `MotionSpec` válido; toda cena explicativa
tem animação funcional planejada (peças girando/oscilando, fluxo/setas animadas ou nós pulsando — ver
`.pi/skills/animation/SKILL.md`).

## Erros comuns
Escolher SVG ilustrativo quando a cena exige geometria dimensional certa; MotionSpec ausente para peças móveis.

## Exemplo
`videos/demo-full/artifacts/editorial/storyboard.json`.

## Limitações
Heurísticas de requisitos vêm de palavras-chave/roles; roteiro LLM pode fornecer requisitos mais finos no futuro.
