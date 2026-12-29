# Storyboard — Video Motion Factory: como funciona esta fábrica local de vídeos com Pi

- Modo visual: mixed
- Tipo visual detectado: factory
- Mecanismo dedicado: não
- Cenas: 8

## 1. scene_001 — Abertura

- Estratégia: svg_diagram · router score 0.848 (flow_preferred)
- Asset plan: svg_template / factory_diagram (asset_scene_001_svg)
- Motion: factory-hook-v1
- Objetivo: Apresentar o tema: Video Motion Factory: como funciona esta fábrica local de vídeos com Pi
- Overlays: title, bullets
- Narração: Sem dashboard, sem banco: você pede, e o Pi orquestra o vídeo.

```json
{
  "prompt_to_hub_flow": {
    "type": "flow",
    "path": "prompt_to_pi_hub",
    "speed_px_s": 68
  },
  "hub_to_folder_flow": {
    "type": "flow",
    "path": "pi_hub_to_video_folder",
    "speed_px_s": 64
  },
  "hub_ring_spin": {
    "type": "spin",
    "axis": "z",
    "driver": "progress",
    "turns": 2
  },
  "hub_pulse": {
    "type": "pulse",
    "period_cycles": 3,
    "min_opacity": 0.62
  },
  "steps_flow": {
    "type": "flow",
    "path": "three_steps_track",
    "speed_px_s": 60
  },
  "steps_pulse": {
    "type": "pulse",
    "count": 3,
    "sequential": true,
    "period_cycles": 3
  },
  "blocked_platform_pulse": {
    "type": "pulse",
    "count": 2,
    "sequential": true,
    "period_cycles": 2.8
  }
}
```

## 2. scene_002 — O pedido

- Estratégia: svg_diagram · router score 0.848 (flow_preferred)
- Asset plan: svg_template / factory_diagram (asset_scene_002_svg)
- Motion: factory-request-v1
- Objetivo: Explicar: O pedido: duração · modo · estilo · fontes
- Overlays: title, bullets, source
- Narração: O pedido define duração, modo visual, estilo e fontes. Daí o Pi delega tudo.

```json
{
  "cards_pulse": {
    "type": "pulse",
    "count": 4,
    "sequential": true,
    "period_cycles": 3.2,
    "items": [
      "duracao",
      "modo",
      "estilo",
      "fontes"
    ]
  },
  "cards_to_panel_flow": {
    "type": "flow",
    "path": "four_options_to_request_panel",
    "speed_px_s": 66
  },
  "panel_dial_spin": {
    "type": "spin",
    "axis": "z",
    "driver": "progress",
    "turns": 1.5
  },
  "panel_to_json_flow": {
    "type": "flow",
    "path": "request_panel_to_project_input",
    "speed_px_s": 62
  },
  "json_lines_pulse": {
    "type": "pulse",
    "count": 4,
    "sequential": true,
    "period_cycles": 3
  },
  "relation_flow": {
    "type": "flow",
    "path": "four_options_one_request_pi_delegates",
    "speed_px_s": 64
  }
}
```

## 3. scene_003 — Biblioteca local

- Estratégia: svg_diagram · router score 0.848 (flow_preferred)
- Asset plan: svg_template / factory_diagram (asset_scene_003_svg)
- Motion: factory-library-v1
- Objetivo: Explicar: video_search: busca lexical em videos/
- Overlays: title, bullets, source
- Narração: Antes da web, a biblioteca local faz busca lexical nos markdowns de vídeos.

```json
{
  "scan_beam_oscillate": {
    "type": "oscillate",
    "axis": "x",
    "driver": "progress",
    "turns": 2,
    "amplitude_px": 102
  },
  "search_to_shelf_flow": {
    "type": "flow",
    "path": "search_bar_to_markdown_shelf",
    "speed_px_s": 64
  },
  "files_pulse": {
    "type": "pulse",
    "count": 8,
    "sequential": true,
    "period_cycles": 3.4,
    "items": [
      "README",
      "research",
      "script",
      "fact-check",
      "beats",
      "storyboard",
      "quality",
      "INDEX"
    ]
  },
  "match_pulse": {
    "type": "pulse",
    "period_cycles": 2.8,
    "min_opacity": 0.58
  },
  "result_flow": {
    "type": "flow",
    "path": "shelf_to_reused_snippets",
    "speed_px_s": 60
  },
  "result_chips_pulse": {
    "type": "pulse",
    "count": 3,
    "sequential": true,
    "period_cycles": 3
  }
}
```

## 4. scene_004 — video_create

- Estratégia: svg_diagram · router score 0.848 (flow_preferred)
- Asset plan: svg_template / factory_diagram (asset_scene_004_svg)
- Motion: factory-create-v1
- Objetivo: Explicar: video_create → videos/<slug>/
- Overlays: title, bullets, source
- Narração: O video_create cria a pasta do vídeo com projeto, input e README.

```json
{
  "tool_to_root_flow": {
    "type": "flow",
    "path": "video_create_tool_to_videos_root",
    "speed_px_s": 66
  },
  "badge_spin": {
    "type": "spin",
    "axis": "z",
    "driver": "progress",
    "turns": 2
  },
  "tree_flow": {
    "type": "flow",
    "path": "videos_root_to_slug_folder",
    "speed_px_s": 62
  },
  "folder_files_pulse": {
    "type": "pulse",
    "count": 3,
    "sequential": true,
    "period_cycles": 3.2,
    "items": [
      "project_json",
      "input_json",
      "readme_md"
    ]
  },
  "index_pulse": {
    "type": "pulse",
    "period_cycles": 2.8,
    "min_opacity": 0.58
  },
  "checklist_pulse": {
    "type": "pulse",
    "count": 5,
    "sequential": true,
    "period_cycles": 3.4
  }
}
```

## 5. scene_005 — Subagentes em fila

- Estratégia: svg_diagram · router score 0.848 (flow_preferred)
- Asset plan: svg_template / factory_diagram (asset_scene_005_svg)
- Motion: factory-subagents-v1
- Objetivo: Explicar: Pesquisa → Roteiro → Fact-check → Visual → Áudio → QA
- Overlays: title, bullets, source
- Narração: Os subagentes entram em fila: pesquisa, roteiro, fact-check, visual, áudio e QA; claim crítica sem suporte trava.

```json
{
  "queue_flow": {
    "type": "flow",
    "path": "subagent_queue_spine",
    "speed_px_s": 74
  },
  "agents_pulse": {
    "type": "pulse",
    "count": 6,
    "sequential": true,
    "period_cycles": 3.8,
    "items": [
      "researcher",
      "writer",
      "fact_checker",
      "visual",
      "audio",
      "qa"
    ]
  },
  "fact_check_gate_oscillate": {
    "type": "oscillate",
    "axis": "y",
    "driver": "progress",
    "turns": 3,
    "amplitude_px": 4
  },
  "fact_check_flow": {
    "type": "flow",
    "path": "claim_to_gate",
    "speed_px_s": 62
  },
  "qa_gear_spin": {
    "type": "spin",
    "axis": "z",
    "driver": "progress",
    "turns": 2
  },
  "audio_bars_pulse": {
    "type": "pulse",
    "count": 5,
    "sequential": true,
    "period_cycles": 2.6
  }
}
```

## 6. scene_006 — Pipeline determinístico

- Estratégia: svg_diagram · router score 0.848 (flow_preferred)
- Asset plan: svg_template / factory_diagram (asset_scene_006_svg)
- Motion: factory-pipeline-v1
- Objetivo: Explicar: meta/state.json · estágios idempotentes
- Overlays: title, bullets, source
- Narração: O pipeline é determinístico: estágios idempotentes por hash de entradas; repetir reaproveita o cache.

```json
{
  "stages_pulse": {
    "type": "pulse",
    "count": 15,
    "sequential": true,
    "period_cycles": 3.6
  },
  "columns_flow": {
    "type": "flow",
    "path": "fifteen_stages_left_to_right",
    "speed_px_s": 62
  },
  "checkpoint_flow": {
    "type": "flow",
    "path": "inputs_hash_to_state_to_cache",
    "speed_px_s": 68
  },
  "cache_loop_flow": {
    "type": "flow",
    "path": "repeat_stage_cache_loop",
    "speed_px_s": 70
  },
  "state_gear_spin": {
    "type": "spin",
    "axis": "z",
    "driver": "progress",
    "turns": 2
  },
  "cache_hit_pulse": {
    "type": "pulse",
    "period_cycles": 3,
    "min_opacity": 0.58
  }
}
```

## 7. scene_007 — Quality gate

- Estratégia: svg_diagram · router score 0.848 (flow_preferred)
- Asset plan: svg_template / factory_diagram (asset_scene_007_svg)
- Motion: factory-quality-v1
- Objetivo: Explicar: Quality gate: 25 checks · score ≥ 80 · zero falhas críticas
- Overlays: title, bullets, source
- Narração: O quality gate roda 25 verificações e aprova com 80 ou mais, sem falhas críticas.

```json
{
  "gauge_flow": {
    "type": "flow",
    "path": "score_gauge_arc",
    "speed_px_s": 80
  },
  "gauge_ticks_spin": {
    "type": "spin",
    "axis": "z",
    "driver": "progress",
    "turns": 1.5
  },
  "checks_pulse": {
    "type": "pulse",
    "count": 25,
    "sequential": true,
    "period_cycles": 3.6
  },
  "weights_pulse": {
    "type": "pulse",
    "count": 6,
    "sequential": true,
    "period_cycles": 3.2
  },
  "approved_pulse": {
    "type": "pulse",
    "period_cycles": 2.8,
    "min_opacity": 0.58
  },
  "critical_fail_pulse": {
    "type": "pulse",
    "period_cycles": 2.4,
    "min_opacity": 0.5
  }
}
```

## 8. scene_008 — Tudo em arquivos

- Estratégia: svg_diagram · router score 0.848 (flow_preferred)
- Asset plan: svg_template / factory_diagram (asset_scene_008_svg)
- Motion: factory-output-v1
- Objetivo: Consolidar os pontos principais
- Overlays: title, bullets
- Narração: Tudo em arquivos: cada vídeo é uma pasta com fontes, roteiro, áudio e quality gate.

```json
{
  "reel_spin": {
    "type": "spin",
    "axis": "z",
    "driver": "progress",
    "turns": 2
  },
  "artifacts_pulse": {
    "type": "pulse",
    "count": 13,
    "sequential": true,
    "period_cycles": 3.8
  },
  "folders_pulse": {
    "type": "pulse",
    "count": 6,
    "sequential": true,
    "period_cycles": 3.4
  },
  "markdowns_pulse": {
    "type": "pulse",
    "count": 6,
    "sequential": true,
    "period_cycles": 3.4
  },
  "ribbon_flow": {
    "type": "flow",
    "path": "sources_script_audio_quality_video",
    "speed_px_s": 68
  },
  "ribbon_pulse": {
    "type": "pulse",
    "count": 5,
    "sequential": true,
    "period_cycles": 3.2
  }
}
```

## Decisões do Asset Router

| Cena | Estratégia | Score | Razão |
|---|---|---|---|
| scene_001 | svg_diagram | 0.848 | Tema da Video Motion Factory (fluxo pedido → biblioteca local → video_create → subagentes → pipeline determinístico → quality gate → vídeo em arquivos): 3D procedural abstrato descartado; diagrama SVG dedicado "hook" com animação funcional determinística (data-anim=flow, data-anim=pulse, data-anim=spin). |
| scene_002 | svg_diagram | 0.848 | Tema da Video Motion Factory (fluxo pedido → biblioteca local → video_create → subagentes → pipeline determinístico → quality gate → vídeo em arquivos): 3D procedural abstrato descartado; diagrama SVG dedicado "request" com animação funcional determinística (data-anim=flow, data-anim=pulse, data-anim=spin). |
| scene_003 | svg_diagram | 0.848 | Tema da Video Motion Factory (fluxo pedido → biblioteca local → video_create → subagentes → pipeline determinístico → quality gate → vídeo em arquivos): 3D procedural abstrato descartado; diagrama SVG dedicado "library" com animação funcional determinística (data-anim=oscillate, data-anim=flow, data-anim=pulse). |
| scene_004 | svg_diagram | 0.848 | Tema da Video Motion Factory (fluxo pedido → biblioteca local → video_create → subagentes → pipeline determinístico → quality gate → vídeo em arquivos): 3D procedural abstrato descartado; diagrama SVG dedicado "create" com animação funcional determinística (data-anim=flow, data-anim=spin, data-anim=pulse). |
| scene_005 | svg_diagram | 0.848 | Tema da Video Motion Factory (fluxo pedido → biblioteca local → video_create → subagentes → pipeline determinístico → quality gate → vídeo em arquivos): 3D procedural abstrato descartado; diagrama SVG dedicado "subagents" com animação funcional determinística (data-anim=flow, data-anim=pulse, data-anim=oscillate, data-anim=spin). |
| scene_006 | svg_diagram | 0.848 | Tema da Video Motion Factory (fluxo pedido → biblioteca local → video_create → subagentes → pipeline determinístico → quality gate → vídeo em arquivos): 3D procedural abstrato descartado; diagrama SVG dedicado "pipeline" com animação funcional determinística (data-anim=flow, data-anim=pulse, data-anim=spin). |
| scene_007 | svg_diagram | 0.848 | Tema da Video Motion Factory (fluxo pedido → biblioteca local → video_create → subagentes → pipeline determinístico → quality gate → vídeo em arquivos): 3D procedural abstrato descartado; diagrama SVG dedicado "quality" com animação funcional determinística (data-anim=flow, data-anim=pulse, data-anim=spin). |
| scene_008 | svg_diagram | 0.848 | Tema da Video Motion Factory (fluxo pedido → biblioteca local → video_create → subagentes → pipeline determinístico → quality gate → vídeo em arquivos): 3D procedural abstrato descartado; diagrama SVG dedicado "output" com animação funcional determinística (data-anim=spin, data-anim=pulse, data-anim=flow). |
