---
name: fact-check
description: Verifica cada claim contra os trechos das fontes e bloqueia afirmação crítica sem suporte.
---
# Fact-check

## Quando usar
Imediatamente após o roteiro e antes de storyboard/produção.

## Entradas obrigatórias
`script.json` e `research/brief.json`.

## Saídas esperadas
`artifacts/editorial/fact-check.json` com status `supported`, `partially_supported`, `unsupported`, `disputed`, confiança, fontes e `blocked`.

## Ferramentas permitidas
Verificação determinística por sobreposição normalizada claim↔fonte (`src/domains/editorial/editorial.mjs`).

## Processo recomendado
1. Normalizar acentos/caixa; 2. checar substring ou sobreposição de tokens; 3. classificar (≥85% supported, ≥50% partially_supported, senão unsupported); 4. bloquear claim crítica `unsupported`/`disputed`; 5. permitir aprovação humana registrada em `approvals.json`.

## Critérios de validação
Todas as claims críticas apoiadas ou aprovadas; nenhuma fonte placeholder.

## Erros comuns
Ignorar claim crítica sem fonte, aprovar sem auditoria.

## Exemplo
`videos/demo-full/artifacts/editorial/fact-check.json` (3/3 supported).

## Limitações
Não detecta contradição semântica entre fontes nem nuances de paráfrase; `disputed` manual/LLM pode ser adicionado.
