# Storyboard — Como funciona um motor a combustão

- Modo visual: mixed
- Tipo visual detectado: piston
- Mecanismo dedicado: sim
- Cenas: 4

## 1. scene_001 — Abertura

- Estratégia: motion_graphics · router score 0.879 (flow_preferred)
- Asset plan: motion_graphics
- Motion: n/d
- Objetivo: Apresentar o tema: Como funciona um motor a combustão
- Overlays: title
- Narração: Vamos entender como funciona um motor a combustão em etapas simples.

## 2. scene_002 — O princípio

- Estratégia: anatomy_isometric · router score 0.838 (components_preferred)
- Asset plan: anatomy / piston_rig (asset_piston_svg)
- Motion: n/d
- Objetivo: Explicar: Os fundamentos
- Overlays: title, bullets, source
- Narração: Motor de combustão interna é uma máquina térmica que transforma a energia proveniente de uma reação química em energia mecânica.

## 3. scene_003 — Como as partes trabalham

- Estratégia: cad_3d · router score 0.751 (mandatory_geometry)
- Asset plan: cad / piston_rig (asset_piston_rig)
- Motion: piston-cycle-v1
- Objetivo: Explicar: Na prática
- Overlays: title, bullets, source
- Narração: Motores de combustão interna também são popularmente chamados motores de explosão. O motor que normalmente equipa os automóveis movidos a gasolina é o motor de combustão interna, também chamado de motor de explosão interna ou motor a explosão de quatro tempos.

```json
{
  "crankshaft": {
    "type": "rotation",
    "axis": "z",
    "start_degrees": 0,
    "end_degrees": 720
  },
  "piston": {
    "type": "parametric_translation",
    "axis": "y",
    "driver": "crankshaft_angle",
    "formula": "slider_crank",
    "parameters": {
      "crank_radius_mm": 40,
      "rod_length_mm": 140
    }
  },
  "connecting_rod": {
    "type": "parametric_translation",
    "axis": "y",
    "driver": "crankshaft_angle",
    "formula": "slider_crank",
    "parameters": {
      "crank_radius_mm": 40,
      "rod_length_mm": 140
    }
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
| scene_002 | anatomy_isometric | 0.838 | Restrição obrigatória aplicada (components_preferred); estratégia escolhida por pontuação ponderada entre as permitidas. |
| scene_003 | cad_3d | 0.751 | Restrição obrigatória aplicada (mandatory_geometry); estratégia escolhida por pontuação ponderada entre as permitidas. |
| scene_004 | motion_graphics | 0.879 | Restrição obrigatória aplicada (flow_preferred); estratégia escolhida por pontuação ponderada entre as permitidas. |
