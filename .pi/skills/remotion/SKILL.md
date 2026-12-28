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

- Composição registrada em `src/Root.tsx` com duração = soma dos frames das cenas.
- MP4 bruto e MP4 final remuxado pelo FFmpeg.

## Ferramentas permitidas

- Remotion 4.0.552 (fixado); CLI local `apps/remotion/node_modules/.bin/remotion`.
- Chrome `/usr/bin/google-chrome` via `--browser-executable`.
- FFmpeg para pós-processamento.

## Processo recomendado

1. `prepare_scene_assets` copia assets e `project.json` para o app.
2. Renderizar stills de preview por cena e revisar.
3. Renderizar `src/index.tsx` composição `Phase0Test` em H.264/AAC.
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

`apps/remotion/src/Main.tsx`, `src/Root.tsx`, `src/scenes/*.tsx`.

## Limitações

Sem `calculateMetadata` dinâmico; a composição demo lê o ProjectSpec gerado em build time.
