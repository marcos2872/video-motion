# Quality gates (Fase 0)

Implementação determinística em `workers/quality/check_quality.mjs`. O resultado vai para
`artifacts/delivery/quality-report.json`.

## Pesos

| Dimensão | Peso | Regra Fase 0 |
|---|---:|---|
| Factual | 30 | Fixture sem claims externos; nenhum claim crítico sem suporte |
| Clareza didática | 20 | SVG estruturalmente válido + preview existe |
| Qualidade visual | 20 | SVG/preview e frames amostrados do vídeo (2 s e 6 s) não estão em branco |
| Áudio | 10 | Stream AAC presente e `mean_volume > -55 dB` |
| Integridade dos assets | 15 | CAD válido, STEP/GLB válidos, licença conhecida, hashes conferem |
| Conformidade de formato | 5 | MP4 existe, decodifica, H.264 1080×1920@30, AAC, duração 8 s ±0,35 s |

Aprovação: `score >= 80` **e** nenhuma falha crítica. Falhas críticas reprovam independentemente
do score: SVG inválido, preview ausente, CAD/STEP/GLB inválido, licença desconhecida, vídeo ausente/
inválido/fora do formato, áudio ausente/silencioso.

## Checks executados

- SVG: parse XML via Python ElementTree; `viewBox` válido; sem `<script>`, `foreignObject`,
  atributos `on*`, `javascript:` ou URLs externas; presença de paths; preview PNG > 5 KB e com
  brilho não nulo (`signalstats`).
- CAD: `report.json` válido; flags de validação verdadeiras; `crankshaft`, `connecting_rod` e
  `piston` separados; STEP com header `ISO-10303-21`; GLB com magic `glTF` e nós esperados.
- Proventiência: `asset_*.json` com licença comercial permitida e hash igual ao arquivo real.
- Vídeo: `ffmpeg -f null -` decodifica sem erro; header de stream confere com `project.json`;
  duração dentro da tolerância; frames em 2 s e 6 s não vazios; `volumedetect` acima do piso.
- Previews de cena: arquivos PNG dos frames 60 e 180 existem.

## Limitações

O quality gate da Fase 0 não avalia:
- correção científica/factual de afirmações (não há claims nesta fixture);
- revisão visual semântica automatizada (há apenas checagens de existência/brilho);
- sincronização fina de legendas, safe areas por heurística de layout, flashes de transição;
- clipping de áudio por amostra além de `volumedetect`;
- golden renders com comparação perceptual (Fase 2+).
