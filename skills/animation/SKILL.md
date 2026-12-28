---
name: animation
description: Garante animação determinística do funcionamento do que está sendo explicado em toda cena (2D SVG, 2D animado, 3D CAD/procedural), não apenas transições.
---

# Animação do funcionamento

## Regra obrigatória

Toda imagem/cena que explica um objeto ou processo deve **animar o funcionamento** durante o tempo em que está na tela, por frame determinístico (`useCurrentFrame()`), nunca por relógio real:

- Motor/mecanismo → rotor, eixo, ímãs, pistão, biela ou virabrequim em movimento coerente com o `MotionSpec`.
- Processo/fluxo → setas com fluxo animado, nós pulsando em sequência, destaque percorrendo etapas.
- Diagrama técnico → partes móveis giram/oscilam; coils/etapas pulsam; nunca deixar o SVG estático durante toda a cena.
- 3D → animar os componentes nomeados do GLB (build123d) ou a cena procedural Three.js; câmera/partículas não substituem o movimento funcional quando há peça móvel.

## Convenções SVG (Remotion)

O SVG é embutido inline no `SvgScene` e animado por atributos `data-anim` lidos por `AnimatedSvg` em `apps/remotion/src/full/FullProject.tsx`:

- `data-anim="spin"` com `data-cx`, `data-cy`, `data-turns`, `data-direction` → rotação acumulada (ex.: rotor do motor brushless).
- `data-anim="oscillate"` com `data-axis`, `data-amp`, `data-turns` → vai-e-vem (ex.: pistão 2D).
- `data-anim="pulse"` com `data-delay`, `data-period`, `data-min` → pulso de opacidade (bobinas, etapas do fluxo).
- `data-anim="flow"` com `data-dash`, `data-flow` → tracejado percorrendo caminhos/setas (corrente, sinal, fluxo).
- O sanitizador permite `data-*`; nunca usar `<script>`, `on*`, CSS animation ou SMIL dependente de tempo real.
- Grupos animados não podem sobrescrever `transform` original de filhos; agrupe os filhos e aplique o `data-anim` no `<g>` externo.

## 3D e timeline

- `build123d`: componentes móveis precisam de nomes estáveis (`rotor`, `magnets`, `shaft`, `crankshaft`, `connecting_rod`, `piston`) e `MotionSpec` válido por cena.
- `procedural_webgl`: rotação/órbitas/pulsos em função pura de `progress` do frame.
- Modo `2d_animated` adiciona drift/zoom/rings/stagger; nos demais modos a animação funcional do SVG continua obrigatória.
- Validar em pelo menos dois frames (início/meio) que a peça mudou de posição/ângulo e que o preview renderiza sem erro.

## Critérios de validação

- Nenhuma explicação visual parada a cena inteira.
- Movimento coerente com o texto narrado e com a direção do mecanismo.
- Determinístico: mesmo frame ⇒ mesma imagem.
- `render_scene_previews` e `render_video` sem erros de SVG/WebGL.

## Erros comuns

- Só aplicar zoom/fade na imagem inteira e chamar isso de animação.
- Deixar peça móvel parada no 3D ou SVG de motor sem rotação.
- Animar com `Date.now()`, `requestAnimationFrame` ou CSS keyframes.
