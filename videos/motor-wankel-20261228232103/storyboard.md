# Storyboard — Motor Wankel

- Modo visual: mixed
- Tipo visual detectado: wankel
- Mecanismo dedicado: sim
- Cenas: 7

## 1. scene_001 — Abertura

- Estratégia: svg_diagram · router score 0.848 (flow_preferred)
- Asset plan: svg_template / wankel_diagram (asset_scene_001_svg)
- Motion: wankel-hook-v1
- Objetivo: Apresentar o tema: Motor Wankel
- Overlays: title
- Narração: E se um motor não tivesse pistões? O Wankel usa um rotor triangular.

```json
{
  "eccentric_shaft": {
    "type": "rotation",
    "axis": "z",
    "driver": "progress",
    "start_degrees": 0,
    "end_degrees": 540,
    "center": "shaft_axis"
  },
  "eccentric_lobe": {
    "type": "orbit_rotation",
    "axis": "z",
    "driver": "eccentric_shaft",
    "eccentricity": "e",
    "orbit_radius_px": 28
  },
  "rotor": {
    "type": "planetary_rotation",
    "axis": "z",
    "center": "eccentric_lobe",
    "orbit_turns": 1.5,
    "local_turns": -1,
    "world_turns": 0.5,
    "ratio": "1:3",
    "direction": "same_as_shaft",
    "geometry": "reuleaux_triangle_in_epitrochoid"
  },
  "apex_seals": {
    "type": "rotation_follow",
    "follows": "rotor",
    "highlight": "pulse"
  },
  "spark": {
    "type": "pulse",
    "period_cycles": 3,
    "min_opacity": 0.12
  },
  "rotation_arrow": {
    "type": "flow",
    "path": "rotation_arrow",
    "speed_px_s": 80
  }
}
```

## 2. scene_002 — Rotor e carcaça

- Estratégia: svg_diagram · router score 0.848 (flow_preferred)
- Asset plan: svg_template / wankel_diagram (asset_scene_002_svg)
- Motion: wankel-rotor_housing-v1
- Objetivo: Explicar: Rotor + carcaça
- Overlays: title, bullets, source
- Narração: O rotor é quase um triângulo de Reuleaux, de lados convexos, girando numa carcaça epitrocoidal em forma de oito.

```json
{
  "eccentric_shaft": {
    "type": "rotation",
    "axis": "z",
    "driver": "progress",
    "start_degrees": 0,
    "end_degrees": 540,
    "center": "shaft_axis"
  },
  "eccentric_lobe": {
    "type": "orbit_rotation",
    "axis": "z",
    "driver": "eccentric_shaft",
    "eccentricity": "e",
    "orbit_radius_px": 28
  },
  "rotor": {
    "type": "planetary_rotation",
    "axis": "z",
    "center": "eccentric_lobe",
    "orbit_turns": 1.5,
    "local_turns": -1,
    "world_turns": 0.5,
    "ratio": "1:3",
    "direction": "same_as_shaft",
    "geometry": "reuleaux_triangle_in_epitrochoid"
  },
  "apex_seals": {
    "type": "rotation_follow",
    "follows": "rotor",
    "highlight": "pulse"
  },
  "contour_guide": {
    "type": "flow",
    "path": "epitrochoid_contour",
    "speed_px_s": 70
  },
  "mini_rotor": {
    "type": "rotation",
    "axis": "z",
    "turns": 1.5,
    "driver": "progress"
  },
  "mini_housing": {
    "type": "flow",
    "path": "mini_epitrochoid_contour",
    "speed_px_s": 60
  }
}
```

## 3. scene_003 — Eixo excêntrico

- Estratégia: svg_diagram · router score 0.848 (flow_preferred)
- Asset plan: svg_template / wankel_diagram (asset_scene_003_svg)
- Motion: wankel-eccentric_shaft-v1
- Objetivo: Explicar: Eixo excêntrico
- Overlays: title, bullets, source
- Narração: O eixo excêntrico equivale ao virabrequim: num bambolê, o rotor gira em volta dele, uma volta do rotor para três do eixo.

```json
{
  "eccentric_shaft": {
    "type": "rotation",
    "axis": "z",
    "driver": "progress",
    "start_degrees": 0,
    "end_degrees": 1080,
    "center": "shaft_axis"
  },
  "eccentric_lobe": {
    "type": "orbit_rotation",
    "axis": "z",
    "driver": "eccentric_shaft",
    "eccentricity": "e",
    "orbit_radius_px": 28
  },
  "rotor": {
    "type": "planetary_rotation",
    "axis": "z",
    "center": "eccentric_lobe",
    "orbit_turns": 3,
    "local_turns": -2,
    "world_turns": 1,
    "ratio": "1:3",
    "direction": "same_as_shaft",
    "geometry": "reuleaux_triangle_in_epitrochoid"
  },
  "apex_seals": {
    "type": "rotation_follow",
    "follows": "rotor",
    "highlight": "pulse"
  },
  "spark": {
    "type": "pulse",
    "period_cycles": 3,
    "min_opacity": 0.06
  },
  "rotor_dial": {
    "type": "rotation",
    "axis": "z",
    "turns": 1,
    "driver": "progress"
  },
  "shaft_dial": {
    "type": "rotation",
    "axis": "z",
    "turns": 3,
    "driver": "progress"
  },
  "orbit_guide": {
    "type": "static_guide",
    "shape": "circle",
    "radius": "e"
  },
  "explosion_markers": {
    "type": "pulse",
    "period_cycles": 3,
    "count": 3,
    "sequential": true
  }
}
```

## 4. scene_004 — Quatro tempos, três câmaras

- Estratégia: svg_diagram · router score 0.848 (flow_preferred)
- Asset plan: svg_template / wankel_diagram (asset_scene_004_svg)
- Motion: wankel-four_strokes-v1
- Objetivo: Explicar: 4 tempos, 3 câmaras
- Overlays: title, bullets, source
- Narração: Nas três câmaras, admissão, compressão, combustão e exaustão acontecem ao mesmo tempo, em fases diferentes, sem válvulas de admissão.

```json
{
  "eccentric_shaft": {
    "type": "rotation",
    "axis": "z",
    "driver": "progress",
    "start_degrees": 0,
    "end_degrees": 540,
    "center": "shaft_axis"
  },
  "eccentric_lobe": {
    "type": "orbit_rotation",
    "axis": "z",
    "driver": "eccentric_shaft",
    "eccentricity": "e",
    "orbit_radius_px": 28
  },
  "rotor": {
    "type": "planetary_rotation",
    "axis": "z",
    "center": "eccentric_lobe",
    "orbit_turns": 1.5,
    "local_turns": -1,
    "world_turns": 0.5,
    "ratio": "1:3",
    "direction": "same_as_shaft",
    "geometry": "reuleaux_triangle_in_epitrochoid"
  },
  "apex_seals": {
    "type": "rotation_follow",
    "follows": "rotor",
    "highlight": "pulse"
  },
  "phase_arcs": {
    "type": "pulse+flow",
    "phases": [
      "admissao",
      "compressao",
      "combustao",
      "exaustao"
    ],
    "period_cycles": 2.4
  },
  "intake_flow": {
    "type": "flow",
    "path": "intake_window",
    "speed_px_s": 75
  },
  "exhaust_flow": {
    "type": "flow",
    "path": "exhaust_window",
    "speed_px_s": 62
  },
  "spark": {
    "type": "pulse",
    "period_cycles": 3,
    "min_opacity": 0.08
  },
  "phase_badges": {
    "type": "pulse",
    "count": 4,
    "period_cycles": 2.4
  }
}
```

## 5. scene_005 — Wankel x motor a pistão

- Estratégia: svg_diagram · router score 0.848 (flow_preferred)
- Asset plan: svg_template / wankel_diagram (asset_scene_005_svg)
- Motion: wankel-vs_piston-v1
- Objetivo: Explicar: Wankel x motor a pistão
- Overlays: title, bullets, source
- Narração: Sem bielas, tem menos peças móveis, gira mais suave, passa de 8.000 rpm e gera mais potência e torque que um convencional de mesma cilindrada.

```json
{
  "eccentric_shaft": {
    "type": "rotation",
    "axis": "z",
    "driver": "progress",
    "start_degrees": 0,
    "end_degrees": 540,
    "center": "shaft_axis"
  },
  "eccentric_lobe": {
    "type": "orbit_rotation",
    "axis": "z",
    "driver": "eccentric_shaft",
    "eccentricity": "e",
    "orbit_radius_px": 28
  },
  "rotor": {
    "type": "planetary_rotation",
    "axis": "z",
    "center": "eccentric_lobe",
    "orbit_turns": 1.5,
    "local_turns": -1,
    "world_turns": 0.5,
    "ratio": "1:3",
    "direction": "same_as_shaft",
    "geometry": "reuleaux_triangle_in_epitrochoid"
  },
  "apex_seals": {
    "type": "rotation_follow",
    "follows": "rotor",
    "highlight": "pulse"
  },
  "piston_reference": {
    "type": "oscillate",
    "axis": "y",
    "driver": "progress",
    "turns": 3,
    "amplitude_px": 30,
    "role": "comparison_only"
  },
  "crankshaft_reference": {
    "type": "rotation",
    "axis": "z",
    "driver": "progress",
    "turns": 3,
    "role": "comparison_only"
  },
  "wankel_flow_wave": {
    "type": "flow",
    "path": "smooth_rotation_wave",
    "speed_px_s": 60
  }
}
```

## 6. scene_006 — Desvantagens

- Estratégia: svg_diagram · router score 0.848 (flow_preferred)
- Asset plan: svg_template / wankel_diagram (asset_scene_006_svg)
- Motion: wankel-disadvantages-v1
- Objetivo: Explicar: Desvantagens
- Overlays: title, bullets, source
- Narração: Em troca, consome mais combustível e óleo, emite hidrocarbonetos não queimados e os selos do ápice desgastam rápido.

```json
{
  "eccentric_shaft": {
    "type": "rotation",
    "axis": "z",
    "driver": "progress",
    "start_degrees": 0,
    "end_degrees": 540,
    "center": "shaft_axis"
  },
  "eccentric_lobe": {
    "type": "orbit_rotation",
    "axis": "z",
    "driver": "eccentric_shaft",
    "eccentricity": "e",
    "orbit_radius_px": 28
  },
  "rotor": {
    "type": "planetary_rotation",
    "axis": "z",
    "center": "eccentric_lobe",
    "orbit_turns": 1.5,
    "local_turns": -1,
    "world_turns": 0.5,
    "ratio": "1:3",
    "direction": "same_as_shaft",
    "geometry": "reuleaux_triangle_in_epitrochoid"
  },
  "apex_seals": {
    "type": "rotation_follow",
    "follows": "rotor",
    "highlight": "pulse"
  },
  "apex_seal_heat": {
    "type": "pulse",
    "period_cycles": 2.2,
    "min_opacity": 0.3,
    "per_apex": 3
  },
  "oil_droplets": {
    "type": "pulse+flow",
    "path": "oil_injection",
    "period_cycles": 2.6
  },
  "oil_injection": {
    "type": "flow",
    "path": "intake_window",
    "speed_px_s": 66
  },
  "hc_exhaust": {
    "type": "flow",
    "path": "exhaust_window",
    "speed_px_s": 56
  },
  "gauges": {
    "type": "pulse",
    "period_cycles": 2.6,
    "count": 3
  }
}
```

## 7. scene_007 — Wankel hoje

- Estratégia: svg_diagram · router score 0.848 (flow_preferred)
- Asset plan: svg_template / wankel_diagram (asset_scene_007_svg)
- Motion: wankel-recap-v1
- Objetivo: Consolidar os pontos principais
- Overlays: title, bullets
- Narração: Um rotor, três câmaras, quatro tempos. O RX-8 saiu de linha em 2012; hoje o Wankel volta como gerador auxiliar em híbridos.

```json
{
  "eccentric_shaft": {
    "type": "rotation",
    "axis": "z",
    "driver": "progress",
    "start_degrees": 0,
    "end_degrees": 540,
    "center": "shaft_axis"
  },
  "eccentric_lobe": {
    "type": "orbit_rotation",
    "axis": "z",
    "driver": "eccentric_shaft",
    "eccentricity": "e",
    "orbit_radius_px": 28
  },
  "rotor": {
    "type": "planetary_rotation",
    "axis": "z",
    "center": "eccentric_lobe",
    "orbit_turns": 1.5,
    "local_turns": -1,
    "world_turns": 0.5,
    "ratio": "1:3",
    "direction": "same_as_shaft",
    "geometry": "reuleaux_triangle_in_epitrochoid"
  },
  "apex_seals": {
    "type": "rotation_follow",
    "follows": "rotor",
    "highlight": "pulse"
  },
  "wheels_reference": {
    "type": "rotation",
    "axis": "z",
    "turns": 3,
    "driver": "progress"
  },
  "energy_flow": {
    "type": "flow",
    "path": "wankel_battery_motor_wheels",
    "speed_px_s": 70
  },
  "timeline_flow": {
    "type": "flow",
    "path": "timeline_2012_hoje",
    "speed_px_s": 48
  }
}
```

## Decisões do Asset Router

| Cena | Estratégia | Score | Razão |
|---|---|---|---|
| scene_001 | svg_diagram | 0.848 | Tema Wankel (rotor de Reuleaux em carcaça epitrocoidal, relação 1:3): rig de pistão descartado; diagrama SVG cutaway dedicado "hook" com cinemática animada (spin aninhado = rotação do eixo θ e do rotor θ/3, flow, pulse). |
| scene_002 | svg_diagram | 0.848 | Tema Wankel (rotor de Reuleaux em carcaça epitrocoidal, relação 1:3): rig de pistão descartado; diagrama SVG cutaway dedicado "rotor_housing" com cinemática animada (spin aninhado = rotação do eixo θ e do rotor θ/3, flow, pulse). |
| scene_003 | svg_diagram | 0.848 | Tema Wankel (rotor de Reuleaux em carcaça epitrocoidal, relação 1:3): rig de pistão descartado; diagrama SVG cutaway dedicado "eccentric_shaft" com cinemática animada (spin aninhado = rotação do eixo θ e do rotor θ/3, flow, pulse). |
| scene_004 | svg_diagram | 0.848 | Tema Wankel (rotor de Reuleaux em carcaça epitrocoidal, relação 1:3): rig de pistão descartado; diagrama SVG cutaway dedicado "four_strokes" com cinemática animada (spin aninhado = rotação do eixo θ e do rotor θ/3, flow, pulse). |
| scene_005 | svg_diagram | 0.848 | Tema Wankel (rotor de Reuleaux em carcaça epitrocoidal, relação 1:3): rig de pistão descartado; diagrama SVG cutaway dedicado "vs_piston" com cinemática animada (spin aninhado = rotação do eixo θ e do rotor θ/3, flow, pulse). |
| scene_006 | svg_diagram | 0.848 | Tema Wankel (rotor de Reuleaux em carcaça epitrocoidal, relação 1:3): rig de pistão descartado; diagrama SVG cutaway dedicado "disadvantages" com cinemática animada (spin aninhado = rotação do eixo θ e do rotor θ/3, flow, pulse). |
| scene_007 | svg_diagram | 0.848 | Tema Wankel (rotor de Reuleaux em carcaça epitrocoidal, relação 1:3): rig de pistão descartado; diagrama SVG cutaway dedicado "recap" com cinemática animada (spin aninhado = rotação do eixo θ e do rotor θ/3, flow, pulse). |
