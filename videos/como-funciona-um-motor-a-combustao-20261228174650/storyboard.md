# Storyboard — Como funciona um motor a combustão

- Modo visual: 3d
- Tipo visual detectado: piston
- Mecanismo dedicado: sim
- Cenas: 6

## 1. scene_001 — Abertura

- Estratégia: motion_graphics · router score 0.879 (flow_preferred)
- Asset plan: motion_graphics
- Motion: n/d
- Objetivo: Apresentar o tema: Como funciona um motor a combustão
- Overlays: title
- Narração: Vamos entender como funciona um motor a combustão em etapas simples.

## 2. scene_002 — O princípio

- Estratégia: cad_3d · router score 0.751 (mandatory_geometry)
- Asset plan: cad / piston_rig (asset_piston_rig)
- Motion: piston-cycle-v1
- Objetivo: Explicar: Os fundamentos
- Overlays: title, bullets, source
- Narração: O motor que normalmente equipa os automóveis é o motor de explosão ou de combustão de quatro tempos. Energia química convertida em movimento O motor de combustão interna transforma parte da energia química do combustível em trabalho mecânico. Motor de combustão externa é o motor onde a queima do combustível ocorre fora do cilindro.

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

## 3. scene_003 — Como as partes trabalham

- Estratégia: cad_3d · router score 0.751 (mandatory_geometry)
- Asset plan: cad / piston_rig (asset_piston_rig)
- Motion: piston-cycle-v1
- Objetivo: Explicar: Na prática
- Overlays: title, bullets, source
- Narração: E hoje nós vamos explicar a você como funciona um motor de combustão interna. Conhecer como esses estágios do funcionamento do motor de combustão interna ocorrem ajuda-nos a compreender por que é importante usar gasolinas de qualidade com alto índice de octanagem.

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

## 4. scene_004 — Componentes e controle

- Estratégia: cad_3d · router score 0.751 (mandatory_geometry)
- Asset plan: cad / piston_rig (asset_piston_rig)
- Motion: piston-cycle-v1
- Objetivo: Explicar: Anatomia do sistema
- Overlays: title, bullets, source
- Narração: Uma dúvida geral – que até poderia ser considerada uma curiosidade – é saber como funciona um motor de combustão interna. Motor de combustão interna é uma máquina térmica que transforma a energia proveniente de uma reação química em energia mecânica. Os motores de combustão externa têm a mais ampla aplicação na geração de eletricidade (usinas térmicas e nucleares são equipadas com turbinas a vapor).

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

## 5. scene_005 — Aplicações e detalhes

- Estratégia: cad_3d · router score 0.751 (mandatory_geometry)
- Asset plan: cad / piston_rig (asset_piston_rig)
- Motion: piston-cycle-v1
- Objetivo: Explicar: Aplicações
- Overlays: title, bullets, source
- Narração: O motor que normalmente equipa os automóveis movidos a gasolina é o motor de combustão interna, também chamado de motor de explosão interna ou motor a explosão de quatro tempos. Motores de combustão interna também são popularmente chamados motores de explosão. Motor Wankel - é um motor rotativo de combustão interna, inventado por Felix Wankel, que utiliza rotores com formato semelhante ao de um triângulo em vez dos pistões dos motores alternativos convencionais.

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

## 6. scene_006 — Resumo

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
| scene_002 | cad_3d | 0.751 | Restrição obrigatória aplicada (mandatory_geometry); estratégia escolhida por pontuação ponderada entre as permitidas. |
| scene_003 | cad_3d | 0.751 | Restrição obrigatória aplicada (mandatory_geometry); estratégia escolhida por pontuação ponderada entre as permitidas. |
| scene_004 | cad_3d | 0.751 | Restrição obrigatória aplicada (mandatory_geometry); estratégia escolhida por pontuação ponderada entre as permitidas. |
| scene_005 | cad_3d | 0.751 | Restrição obrigatória aplicada (mandatory_geometry); estratégia escolhida por pontuação ponderada entre as permitidas. |
| scene_006 | motion_graphics | 0.879 | Restrição obrigatória aplicada (flow_preferred); estratégia escolhida por pontuação ponderada entre as permitidas. |
