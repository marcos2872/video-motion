---
name: style-direction
description: Define estilo visual, ritmo, tipografia, ideia visual por frase e critérios de didática antes do storyboard; evita vídeos genéricos e escolhe um preset de estilo do harness.
---

# Direção de estilo e didática

## Quando usar
Ao criar/ajustar um vídeo, antes ou junto do storyboard, e ao revisar previews.

## Estilos disponíveis
Presets em `templates/styles/*.json` (aplicados via `visual_style` no `project.json`):
- `tech_dark`: técnico escuro com destaque âmbar; padrão para temas gerais.
- `warm_editorial`: creme/peach editorial, tipografia serifada e laranja; ótimo para conceitos, histórias e explicações limpas.
- `neon_grid`: grade escura com neon amarelo/laranja/rosa; matemática, simulações, algoritmos e dados.
- `flat_editorial`: paleta ilustrada clara (céu/creme/teal); comparativos, história, ciências e temas visuais.
- `mechanical_cutaway`: aço escuro com labels monoespaçadas e destaque âmbar; mecanismos, CAD e cutaways.
`auto` resolve pelo tema/modo em `src/domains/styles/index.mjs`. Use `--style` no CLI ou `visual_style` no `video_create`.

## Processo de direção
1. Pesquisa de referência: extraia **princípios** (ritmo, contraste, tipo, paleta, som, metáfora visual), nunca copie personagens, frames ou scripts.
2. Defina a ideia visual de cada frase: o que se move, o que aparece, o que muda de estado. Se uma frase não muda nada na tela, reescreva a direção ou o roteiro.
3. Roteiro didático: gancho em até 3 s (pergunta, contraste ou afirmação impossível); uma ideia por frase; números/datas concretos; analogia simples (“gangorra”); virada “mas/e aí”; fechamento memorável com CTA curto.
4. Ritmo: ~2,0–2,4 palavras/s em Shorts; alternar movimento rápido → pausa (hold) → novo movimento; um foco visual por vez.
5. Tipografia e cor: um hero color por frame, display forte, corpo legível, legendas com destaque por palavra; nunca poluir com labels técnicos de validação.
6. Som: whoosh/click/pop/riser sintéticos nos hits e transições; música baixa com ducking; loudness final -14 LUFS.

## Saídas esperadas
- `videos/<id>/meta/beats.json` + `beats.md`: beats com papel, narração, texto em tela, labels, palavras de ênfase, movimento, câmera, SFX e duração.
- `project.json` com `visual_style` resolvido e cenas coerentes com os beats.

## Critérios de validação
- Toda frase tem direção visual/movimento coerente.
- O estilo escolhido é consistente da abertura ao fechamento.
- Nenhuma cena longa estática; pausas são intencionais.
- Nenhum texto fora da safe area; contraste legível; zoom/transição não cortam conteúdo.

## Erros comuns
Slides genéricos com parágrafos, zoom sem propósito, excesso de cores/efeitos, copiar referência, legenda desalinhada, som ausente ou mixagem saturada.
