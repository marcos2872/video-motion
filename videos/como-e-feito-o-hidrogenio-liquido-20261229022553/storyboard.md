# Storyboard — Como é feito o hidrogênio líquido

- Modo visual: mixed
- Tipo visual detectado: hydrogen_liquefaction
- Mecanismo dedicado: não
- Cenas: 8

## 1. scene_001 — 850× menos volume

- Estratégia: svg_diagram · router score 0.848 (flow_preferred)
- Asset plan: svg_template / hydrogen_liquefaction_diagram (asset_scene_001_svg)
- Motion: h2liq-hook-volume-v1
- Objetivo: Apresentar o tema: Como é feito o hidrogênio líquido
- Overlays: title
- Narração: 850 vezes menos volume. Como um gás vira líquido perto de 253 graus negativos?

```json
{
  "gas_cloud_molecules": {
    "type": "pulse",
    "period_cycles": 2.4,
    "min_opacity": 0.35,
    "count": 10
  },
  "gas_to_liquid_flow": {
    "type": "flow",
    "path": "gas_to_liquid_arrow",
    "speed_px_s": 78
  },
  "volume_gauge_850x": {
    "type": "pulse",
    "period_cycles": 2,
    "min_opacity": 0.55
  },
  "thermometer_mercury": {
    "type": "oscillate",
    "axis": "y",
    "amplitude_px": 14,
    "turns": 2
  },
  "liquid_droplets": {
    "type": "pulse",
    "period_cycles": 2.6,
    "min_opacity": 0.4
  }
}
```

## 2. scene_002 — Pré-resfriar a 80 K

- Estratégia: svg_diagram · router score 0.848 (flow_preferred)
- Asset plan: svg_template / hydrogen_liquefaction_diagram (asset_scene_002_svg)
- Motion: h2liq-precool-n2-v1
- Objetivo: Explicar: Etapa 1 · Pré-resfriar a 80 K
- Overlays: title, bullets, source
- Narração: O líquido é mais compacto de armazenar. Primeiro, nitrogênio pré-resfria o hidrogênio até 80 kelvin.

```json
{
  "n2_compressor_rotor": {
    "type": "rotation",
    "axis": "z",
    "driver": "progress",
    "turns": 3
  },
  "n2_closed_loop": {
    "type": "flow",
    "path": "n2_loop",
    "speed_px_s": 88
  },
  "h2_counterflow": {
    "type": "flow",
    "path": "h2_path",
    "speed_px_s": 70
  },
  "exchanger_fins": {
    "type": "pulse",
    "period_cycles": 2.4,
    "min_opacity": 0.4
  },
  "temperature_marker": {
    "type": "oscillate",
    "axis": "y",
    "amplitude_px": 12,
    "turns": 2
  }
}
```

## 3. scene_003 — 20 bar na caixa fria

- Estratégia: svg_diagram · router score 0.848 (flow_preferred)
- Asset plan: svg_template / hydrogen_liquefaction_diagram (asset_scene_003_svg)
- Motion: h2liq-compress-coldbox-v1
- Objetivo: Explicar: Etapa 2 · 20 bar na caixa fria
- Overlays: title, bullets, source
- Narração: Comprimido a 20 bar, o gás entra numa caixa fria de trocadores criogênicos.

```json
{
  "compressor_impeller": {
    "type": "rotation",
    "axis": "z",
    "driver": "progress",
    "turns": 4
  },
  "pressure_needle": {
    "type": "oscillate",
    "axis": "y",
    "amplitude_px": 6,
    "turns": 3
  },
  "cold_box_flow": {
    "type": "flow",
    "path": "gas_through_exchangers",
    "speed_px_s": 78
  },
  "cryo_exchangers": {
    "type": "pulse",
    "period_cycles": 2.2,
    "min_opacity": 0.42,
    "count": 3
  }
}
```

## 4. scene_004 — De 80 K a 20 K

- Estratégia: svg_diagram · router score 0.848 (flow_preferred)
- Asset plan: svg_template / hydrogen_liquefaction_diagram (asset_scene_004_svg)
- Motion: h2liq-h2-cycle-turbines-v1
- Objetivo: Explicar: Etapa 3 · 80 K → 20 K
- Overlays: title, bullets, source
- Narração: Um ciclo de hidrogênio, com turbinas de expansão, leva o gás de 80 a 20 kelvin. Aí ele se liquefaz.

```json
{
  "turbine_a": {
    "type": "rotation",
    "axis": "z",
    "driver": "progress",
    "turns": 5
  },
  "turbine_b": {
    "type": "rotation",
    "axis": "z",
    "driver": "progress",
    "turns": 5,
    "direction": -1
  },
  "h2_loop_flow": {
    "type": "flow",
    "path": "h2_closed_cycle",
    "speed_px_s": 86
  },
  "liquefaction_droplets": {
    "type": "pulse",
    "period_cycles": 2.6,
    "min_opacity": 0.35
  },
  "temp_range_marker": {
    "type": "oscillate",
    "axis": "y",
    "amplitude_px": 12,
    "turns": 2
  }
}
```

## 5. scene_005 — Válvula Joule-Thomson e ciclo Claude

- Estratégia: svg_diagram · router score 0.848 (flow_preferred)
- Asset plan: svg_template / hydrogen_liquefaction_diagram (asset_scene_005_svg)
- Motion: h2liq-jt-valve-claude-v1
- Objetivo: Explicar: Etapa 4 · Expansão até o tanque
- Overlays: title, bullets, source
- Narração: O líquido passa por uma válvula Joule-Thomson até a pressão do tanque. Em escala maior, entra o ciclo Clôde.

```json
{
  "jt_valve_stem": {
    "type": "oscillate",
    "axis": "y",
    "amplitude_px": 10,
    "turns": 4
  },
  "liquid_to_tank_flow": {
    "type": "flow",
    "path": "jt_expansion_to_tank",
    "speed_px_s": 80
  },
  "tank_level": {
    "type": "pulse",
    "period_cycles": 2.6,
    "min_opacity": 0.45
  },
  "claude_expander": {
    "type": "rotation",
    "axis": "z",
    "driver": "progress",
    "turns": 4
  },
  "claude_loop_flow": {
    "type": "flow",
    "path": "claude_cycle",
    "speed_px_s": 68
  }
}
```

## 6. scene_006 — Orto → para-hidrogênio

- Estratégia: svg_diagram · router score 0.848 (flow_preferred)
- Asset plan: svg_template / hydrogen_liquefaction_diagram (asset_scene_006_svg)
- Motion: h2liq-ortho-para-catalyst-v1
- Objetivo: Explicar: Orto → para-hidrogênio
- Overlays: title, bullets, source
- Narração: Detalhe decisivo: um catalisador converte orto em para-hidrogênio. Sem isso, o líquido evaporaria.

```json
{
  "molecule_flow": {
    "type": "flow",
    "path": "ortho_to_para_path",
    "speed_px_s": 74
  },
  "nuclear_spins": {
    "type": "oscillate",
    "axis": "x",
    "amplitude_px": 7,
    "turns": 4
  },
  "catalyst_bed": {
    "type": "pulse",
    "period_cycles": 2.2,
    "min_opacity": 0.42
  },
  "para_badge": {
    "type": "pulse",
    "period_cycles": 2.4,
    "min_opacity": 0.6
  },
  "boil_off_alert": {
    "type": "pulse",
    "period_cycles": 2,
    "min_opacity": 0.3
  }
}
```

## 7. scene_007 — O custo energético

- Estratégia: svg_diagram · router score 0.848 (flow_preferred)
- Asset plan: svg_template / hydrogen_liquefaction_diagram (asset_scene_007_svg)
- Motion: h2liq-energy-cost-bars-v1
- Objetivo: Explicar: 10–13 kWh/kg
- Overlays: title, bullets, source
- Narração: O preço: de 10 a 13 kWh por quilo de líquido, contra 33,3 de energia no hidrogênio.

```json
{
  "liquefaction_energy_flow": {
    "type": "flow",
    "path": "liquefaction_bar",
    "speed_px_s": 64
  },
  "lhv_energy_flow": {
    "type": "flow",
    "path": "lhv_bar",
    "speed_px_s": 64
  },
  "range_10_13_band": {
    "type": "pulse",
    "period_cycles": 2.2,
    "min_opacity": 0.45
  },
  "energy_meter_dial": {
    "type": "rotation",
    "axis": "z",
    "driver": "progress",
    "turns": 2
  }
}
```

## 8. scene_008 — 1 caminhão = 16 caminhões

- Estratégia: svg_diagram · router score 0.848 (flow_preferred)
- Asset plan: svg_template / hydrogen_liquefaction_diagram (asset_scene_008_svg)
- Motion: h2liq-truck-summary-v1
- Objetivo: Consolidar os pontos principais
- Overlays: title, bullets
- Narração: Um caminhão com 3,6 toneladas de líquido vale 16 de gás comprimido. Resfriar, comprimir, expandir, converter: 850 vezes menos volume.

```json
{
  "truck_wheels": {
    "type": "rotation",
    "axis": "z",
    "driver": "progress",
    "turns": 4
  },
  "equivalence_flow": {
    "type": "flow",
    "path": "liquid_truck_to_gas_trucks",
    "speed_px_s": 72
  },
  "gas_truck_grid": {
    "type": "pulse",
    "period_cycles": 2.6,
    "min_opacity": 0.4,
    "count": 16
  },
  "recap_chain_flow": {
    "type": "flow",
    "path": "recap_steps",
    "speed_px_s": 60
  },
  "volume_shrink_badge": {
    "type": "pulse",
    "period_cycles": 2.2,
    "min_opacity": 0.55
  }
}
```

## Decisões do Asset Router

| Cena | Estratégia | Score | Razão |
|---|---|---|---|
| scene_001 | svg_diagram | 0.848 | Fluxo criogênico + temperatura + comparação de volumes: SVG técnico bespoke (hook_850x) com animação funcional flow/pulse/oscillate; rig de pistão e template genérico descartados. |
| scene_002 | svg_diagram | 0.848 | Fluxo criogênico + temperatura + comparação de volumes: SVG técnico bespoke (precool_n2) com animação funcional flow/spin/pulse/oscillate; rig de pistão e template genérico descartados. |
| scene_003 | svg_diagram | 0.848 | Fluxo criogênico + temperatura + comparação de volumes: SVG técnico bespoke (compress_coldbox) com animação funcional spin/flow/pulse/oscillate; rig de pistão e template genérico descartados. |
| scene_004 | svg_diagram | 0.848 | Fluxo criogênico + temperatura + comparação de volumes: SVG técnico bespoke (h2_cycle) com animação funcional spin/flow/pulse/oscillate; rig de pistão e template genérico descartados. |
| scene_005 | svg_diagram | 0.848 | Fluxo criogênico + temperatura + comparação de volumes: SVG técnico bespoke (jt_claude) com animação funcional oscillate/flow/spin/pulse; rig de pistão e template genérico descartados. |
| scene_006 | svg_diagram | 0.848 | Fluxo criogênico + temperatura + comparação de volumes: SVG técnico bespoke (ortho_para) com animação funcional flow/oscillate/pulse; rig de pistão e template genérico descartados. |
| scene_007 | svg_diagram | 0.848 | Fluxo criogênico + temperatura + comparação de volumes: SVG técnico bespoke (energy_cost) com animação funcional flow/pulse/spin; rig de pistão e template genérico descartados. |
| scene_008 | svg_diagram | 0.848 | Fluxo criogênico + temperatura + comparação de volumes: SVG técnico bespoke (truck_summary) com animação funcional spin/flow/pulse; rig de pistão e template genérico descartados. |
