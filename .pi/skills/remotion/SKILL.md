---
name: remotion-composition
description: Use ao criar ou alterar composições, cenas e timeline do Remotion para os vídeos verticais, incluindo render CLI com Chrome headless e pós-processamento FFmpeg.
---

# Remotion

## Quando usar

Em toda composição final de vídeo: timeline de cenas, texto animado, SVG, cenas R3F, áudio e
render MP4.

## Entradas obrigatórias

- `project.json` (ProjectSpec) com `video` (width/height/fps) e `scenes`.
- Assets prontos em `public/assets/` antes do render final.
- Pacote `@remotion/cli`, `remotion` e `@remotion/three` em versões alinhadas.

## Saídas esperadas

- Composição registrada em `src/Root.tsx` (que delega para `src/full/FullProject.tsx`) com duração = soma dos frames das cenas.
- MP4 bruto e MP4 final remuxado pelo FFmpeg.

## Ferramentas permitidas

- Remotion 4.0.552 (fixado); CLI local `apps/remotion/node_modules/.bin/remotion`.
- Chrome `/usr/bin/google-chrome` via `--browser-executable`.
- FFmpeg para pós-processamento.

## Processo recomendado

1. `prepare_remotion_assets` copia assets, `styleTokens`, beats/legendas e `project.json` para `apps/remotion/src/generated/active-project.json`.
2. Renderizar stills de preview por cena e revisar (`render_scene_previews`).
3. Renderizar `src/index.tsx` composição `VideoProject` em H.264/AAC.
4. Remux com FFmpeg (`+faststart`, AAC 192k).
5. Rodar quality gate antes de empacotar.

## Critérios de validação

- resolução/fps/duração conferem com o ProjectSpec;
- arquivo decodifica sem erros;
- áudio presente e não silencioso;
- frames de amostra não vazios;
- legendas/safe areas (quando houver) respeitadas.

## Animação de SVG

- `SvgScene` embute o SVG inline (`svgMarkup` gerado em `prepare_remotion_assets`) e o `AnimatedSvg`
  aplica `data-anim="spin|pulse|flow|oscillate"` por `useCurrentFrame()`/`useLayoutEffect`.
- Toda cena explicativa deve animar o funcionamento do objeto (ver `.pi/skills/animation/SKILL.md`);
  zoom/fade sozinho não conta.

## Erros comuns

- Versões diferentes entre `remotion` e `@remotion/*`.
- Cena acessando estado externo mutável durante o render.
- Carregamento assíncrono sem `delayRender`/`continueRender`.
- Usar `useFrame` no R3F.

## Exemplo

`apps/remotion/src/full/FullProject.tsx`, `src/scenes/*.tsx`, `src/components/*.tsx`, `src/theme/theme.ts`.

## Limitações

Sem `calculateMetadata` dinâmico; a composição demo lê o ProjectSpec gerado em build time.


## Regras de motion design (benchmark editorial/tech)
Inspirado no skill MIT `haidrrrry/claude-remotion-skill`, adaptado ao harness:
1. Nunca use interpolação linear pura em entrada/saída; prefira `spring()` ou easing com clamp.
2. Entradas animam 2–3 propriedades juntas (opacidade + translate + escala); fade sozinho é proibido.
3. Faça stagger (3–6 frames) em listas, palavras, cards e elementos; nada entra junto.
4. Exits existem e são mais rápidos que entradas.
5. Cada cena tem camadas: fundo (gradiente/grid do estilo) → assets → gráficos/tipo → legenda → vinheta/grão leve.
6. Toda imagem estática ganha movimento (Ken Burns/parallax); SVG anima o funcionamento; 3D tem câmera/mecanismo.
7. Elementos que ficam >2s respiram com micro-movimento senoidal.
8. Todo tempo vem de `fps`/frames; nada de relógio real ou aleatoriedade não determinística.
9. Cores/fontes vêm de `theme`/`styleTokens` (preset em `templates/styles/*.json`); não hardcode hex em componentes.
10. Renderize stills, inspecione visualmente (sem corte/overflow/texto fora da safe area) e corrija antes de entregar.
11. Legendas usam palavras sincronizadas (`caption.words` gerado em `alignTimeline`) e destaque da palavra atual.
12. SFX sintéticos (`src/domains/audio/sfx.mjs`) entram nos cortes/hits e são mixados com ducking/loudnorm -14 LUFS.
