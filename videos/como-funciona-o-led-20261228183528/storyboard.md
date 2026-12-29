# Storyboard — Como funciona o LED

- Modo visual: 3d
- Tipo visual detectado: generic
- Mecanismo dedicado: não
- Cenas: 5

## 1. scene_001 — Abertura

- Estratégia: motion_graphics · router score 0.879 (flow_preferred)
- Asset plan: motion_graphics
- Motion: n/d
- Objetivo: Apresentar o tema: Como funciona o LED
- Overlays: title
- Narração: Como um LED transforma eletricidade em luz? Vamos ver em três etapas.

## 2. scene_002 — O princípio: eletroluminescência

- Estratégia: procedural_webgl · router score 0.838 (components_preferred)
- Asset plan: procedural_3d / procedural_threejs (asset_scene_002_3d)
- Motion: procedural-orbit-v1
- Objetivo: Explicar: Eletroluminescência
- Overlays: title, bullets, source
- Narração: O LED é um diodo semicondutor que emite luz sob corrente elétrica: é a eletroluminescência. Na junção P-N polarizada diretamente, elétrons e lacunas se recombinam e parte da energia liberada é emitida como fótons.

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

## 3. scene_003 — A cor vem do material

- Estratégia: procedural_webgl · router score 0.838 (components_preferred)
- Asset plan: procedural_3d / procedural_threejs (asset_scene_003_3d)
- Motion: procedural-orbit-v1
- Objetivo: Explicar: Materiais e cores
- Overlays: title, bullets, source
- Narração: A cor emitida depende do material semicondutor empregado. Pela dopagem, controla-se a cor emitida: o nitreto de gálio é usado nos LEDs azuis. A luz branca vem de um LED azul que excita um material fosforescente, ou da combinação de LEDs vermelhos, verdes e azuis (RGB).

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

## 4. scene_004 — Eficiência e economia

- Estratégia: procedural_webgl · router score 0.838 (components_preferred)
- Asset plan: procedural_3d / procedural_threejs (asset_scene_004_3d)
- Motion: procedural-orbit-v1
- Objetivo: Explicar: Eficiência
- Overlays: title, bullets, source
- Narração: Os LEDs fornecem mais luz por watt e duram mais. Para a mesma luz, a lâmpada LED consome menos eletricidade que as incandescentes e fluorescentes equivalentes.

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

## 5. scene_005 — Resumo

- Estratégia: motion_graphics · router score 0.879 (flow_preferred)
- Asset plan: motion_graphics
- Motion: n/d
- Objetivo: Consolidar os pontos principais
- Overlays: title, bullets
- Narração: Resumindo: corrente elétrica na junção P-N faz o semicondutor emitir luz.

## Decisões do Asset Router

| Cena | Estratégia | Score | Razão |
|---|---|---|---|
| scene_001 | motion_graphics | 0.879 | Restrição obrigatória aplicada (flow_preferred); estratégia escolhida por pontuação ponderada entre as permitidas. |
| scene_002 | procedural_webgl | 0.838 | Restrição obrigatória aplicada (components_preferred); estratégia escolhida por pontuação ponderada entre as permitidas. Modo visual "3d" fixou procedural_webgl. |
| scene_003 | procedural_webgl | 0.838 | Restrição obrigatória aplicada (components_preferred); estratégia escolhida por pontuação ponderada entre as permitidas. Modo visual "3d" fixou procedural_webgl. |
| scene_004 | procedural_webgl | 0.838 | Restrição obrigatória aplicada (components_preferred); estratégia escolhida por pontuação ponderada entre as permitidas. Modo visual "3d" fixou procedural_webgl. |
| scene_005 | motion_graphics | 0.879 | Restrição obrigatória aplicada (flow_preferred); estratégia escolhida por pontuação ponderada entre as permitidas. |
