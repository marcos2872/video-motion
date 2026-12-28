---
name: research
description: Pesquisa fontes confiáveis e produz brief citável com snapshots, licença e trechos.
---
# Research

## Quando usar
Primeira etapa de todo projeto, antes do roteiro.

## Entradas obrigatórias
Tema, idioma e opcionalmente `research.sources` (`{url,title,excerpt}`).

## Saídas esperadas
`artifacts/research/brief.json` com fontes (`source_id`, título, URL, autor/org, data de acesso, trecho, licença) e snapshots em `artifacts/research/sources/`.

## Ferramentas permitidas
Wikipedia API, URLs sob allowlist (`DEFAULT_ALLOWED_DOMAINS` + configuráveis), timeout HTTP; nenhuma escrita fora do projeto.

## Processo recomendado
1. Validar allowlist; 2. usar trecho fornecido ou buscar API/HTML; 3. limitar trechos; 4. registrar licença/data; 5. sinalizar falhas/divergências em `notes.warnings`.

## Critérios de validação
≥1 fonte com título, URL, data e trecho; sem domínio placeholder; snapshots gravados.

## Erros comuns
Fonte fora da allowlist, URL placeholder, depender de conteúdo sem snapshot.

## Exemplo
`projects/demo-full/artifacts/research/brief.json` (Wikipedia, CC BY-SA 4.0).

## Limitações
Allowlist padrão cobre Wikipédia/NASA/docs técnicas; ampliar exige configuração explícita.
