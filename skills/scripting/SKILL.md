---
name: scripting
description: Cria roteiro estruturado (gancho, explicação progressiva, transições, conclusão) com narração, texto de tela e claims.
---
# Script

## Quando usar
Após pesquisa, antes do fact-check e storyboard.

## Entradas obrigatórias
`ProjectSpec`, brief de pesquisa, duração alvo.

## Saídas esperadas
`artifacts/editorial/script.json` com seções (`role`, `narration`, `on_screen_text`, `bullets`, `claim_ids`, duração estimada) e claims citando `source_id`.

## Ferramentas permitidas
Provider LLM opcional OpenAI-compatible (`orchestrator/lib/llm.mjs`) ou gerador determinístico offline sobre frases das fontes.

## Processo recomendado
1. Estimar palavras pela duração (≈2,2 palavras/s); 2. dividir hook/explicações/conclusão; 3. citar fonte em cada frase factual; 4. normalizar pronúncia de siglas/unidades; 5. cair para template offline se LLM falhar.

## Critérios de validação
Seções com narração, claims com fonte, duração compatível com alvo.

## Erros comuns
Inventar fatos fora das fontes, claim sem `source_id`, excesso de informação por segundo.

## Exemplo
`projects/demo-full/artifacts/editorial/script.json`.

## Limitações
O template offline usa frases literais das fontes; promoção editorial fina requer LLM configurado.
