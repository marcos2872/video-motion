# Storyboard — Como funciona uma lente antirreflexo

- Modo visual: mixed
- Tipo visual detectado: generic
- Mecanismo dedicado: não
- Cenas: 4

## 1. scene_001 — Abertura

- Estratégia: motion_graphics · router score 0.879 (flow_preferred)
- Asset plan: motion_graphics
- Motion: n/d
- Objetivo: Apresentar o tema: Como funciona uma lente antirreflexo
- Overlays: title
- Narração: Vamos entender como funciona uma lente antirreflexo em etapas simples.

## 2. scene_002 — O princípio

- Estratégia: svg_diagram · router score 0.8475 (flow_preferred)
- Asset plan: svg_template / diagram_template (asset_scene_002_svg)
- Motion: n/d
- Objetivo: Explicar: Os fundamentos
- Overlays: title, bullets, source
- Narração: Na verdade, o antirreflexo é formado por camadas extremamente finas aplicadas sobre a lente, calculadas para interferir na luz refletida e diminuir sua intensidade. O antirreflexo é um dos tratamentos no panorama de tipos de lentes de óculos, que classifica as lentes por correção, material, tratamento e controle de luz.

## 3. scene_003 — Como as partes trabalham

- Estratégia: procedural_webgl · router score 0.838 (components_preferred)
- Asset plan: procedural_3d / procedural_threejs (asset_scene_003_3d)
- Motion: procedural-orbit-v1
- Objetivo: Explicar: Na prática
- Overlays: title, bullets, source
- Narração: É por isso que lentes de alto índice, como 1.67 e 1.74, costumam se beneficiar bastante de um bom tratamento antirreflexo. O que é o tratamento antirreflexo (e por que não é uma lente separada) Uma dúvida comum de clientes no balcão: “lente antirreflexo” é um tipo diferente de lente?

```json
{
  "core": {
    "type": "rotation",
    "axis": "y",
    "start_degrees": 0,
    "end_degrees": 360
  },
  "ring": {
    "type": "rotation",
    "axis": "z",
    "start_degrees": 0,
    "end_degrees": 240
  },
  "satellite": {
    "type": "rotation",
    "axis": "x",
    "start_degrees": 0,
    "end_degrees": 180
  }
}
```

## 4. scene_004 — Resumo

- Estratégia: motion_graphics · router score 0.879 (flow_preferred)
- Asset plan: motion_graphics
- Motion: n/d
- Objetivo: Consolidar os pontos principais
- Overlays: title, bullets
- Narração: Agora você já pode explicar o princípio por trás do tema. Revise os pontos principais e note como cada etapa se conecta.

## Decisões do Asset Router

| Cena | Estratégia | Score | Razão |
|---|---|---|---|
| scene_001 | motion_graphics | 0.879 | Restrição obrigatória aplicada (flow_preferred); estratégia escolhida por pontuação ponderada entre as permitidas. |
| scene_002 | svg_diagram | 0.8475 | Restrição obrigatória aplicada (flow_preferred); estratégia escolhida por pontuação ponderada entre as permitidas. |
| scene_003 | procedural_webgl | 0.838 | Restrição obrigatória aplicada (components_preferred); estratégia escolhida por pontuação ponderada entre as permitidas. Modo visual "mixed" fixou procedural_webgl. |
| scene_004 | motion_graphics | 0.879 | Restrição obrigatória aplicada (flow_preferred); estratégia escolhida por pontuação ponderada entre as permitidas. |
