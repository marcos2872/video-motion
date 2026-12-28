# Relatório de entrega — demo_phase0

**Tema:** Como funciona um pistão e virabrequim

**Status:** COMPLETED (1080×1920, 30 fps, 8s)

**Quality gate:** APROVADO — score 100/100

## Cenas

- `scene_001` — Anatomia do conjunto pistão-biela (120 frames, anatomy_isometric)
- `scene_002` — Cinemática do mecanismo biela-manivela (120 frames, cad_3d)

## Assets, fontes e licenças

| Asset | Tipo | Licença | Uso comercial | Atribuição | Validação | Hash |
|---|---|---|---|---|---|---|
| asset_piston_svg | svg | generated | true | false | SVG XML + viewBox + preview | sha256:8fda0394c2465586… |
| asset_piston_rig | cad_3d | generated | true | false | STEP/GLB + geometria + nós | sha256:a0b80f7c85647e87… |
| asset_audio_bed | audio | generated | true | false | WAV sintético | sha256:c6c90b00269a857c… |

Fontes técnicas: Anatomy (https://github.com/wheresryan22/anatomy, MIT), build123d (https://build123d.readthedocs.io/), Remotion + Three.js (https://www.remotion.dev/docs/three), FFmpeg (https://ffmpeg.org/).

## Validações do quality gate

- PASS `svg_xml_well_formed` — python ElementTree parse
- PASS `svg_structure_valid` — viewBox 0 0 1000 1000
- PASS `svg_preview_exists` — 107958 bytes
- PASS `svg_preview_not_blank` — {"yavg":21.4618,"ymax":221}
- PASS `cad_report_valid` — cad_piston_rig_v1
- PASS `cad_geometry_valid` — {"geometry_valid":true,"step_valid":true,"glb_valid":true,"expected_components_present":true,"units":"mm","animatable_components_separated":["crankshaft","connecting_rod","piston"],"dimensions_checked":true,"visual_review":"pending_preview"}
- PASS `cad_step_valid` — 360250 bytes
- PASS `cad_glb_valid` — 574420 bytes
- PASS `asset_licenses_known` — [{"asset_id":"asset_piston_svg","licenseOk":true,"hashOk":true},{"asset_id":"asset_piston_rig","licenseOk":true,"hashOk":true}]
- PASS `asset_hashes_match` — [{"asset_id":"asset_piston_svg","licenseOk":true,"hashOk":true},{"asset_id":"asset_piston_rig","licenseOk":true,"hashOk":true}]
- PASS `scene_previews_exist` — 627336,916780
- PASS `video_exists` — /home/marcos/Projetos/video-motion/projects/demo-phase0/artifacts/delivery/phase0-test.mp4
- PASS `video_decodes` — ffmpeg decode ok
- PASS `video_format_matches_spec` — video=h264 1080x1920 @30 audio=aac
- PASS `video_duration_in_tolerance` — duration=8s target=8s
- PASS `video_frames_not_blank` — [{"t":2,"yavg":21.8881,"ymax":255,"bytes":625312},{"t":6,"yavg":29.8445,"ymax":255,"bytes":535989}]
- PASS `audio_not_silent` — mean_volume=-33.8 dB

## Versões

```json
{
  "node": "v22.24.0",
  "npm": "10.9.9",
  "ffmpeg": "ffmpeg version 7.0.2-static https://johnvansickle.com/ffmpeg/  Copyright (c) 2000-2024 the FFmpeg developers",
  "chrome": "Google Chrome 159.0.8154.112",
  "podman": "podman version 6.2.1",
  "remotion": "4.0.552",
  "three": "0.188.0",
  "build123d": "0.15.0",
  "python_cad_worker": "3.12 (python:3.12-slim)"
}
```

## Limitações da Fase 0

- Fase 0: projeto fixture com 2 cenas e 8 s; pipeline editorial completo (pesquisa, roteiro, fact-check, narração TTS) fica para as fases seguintes.
- Áudio da Fase 0 é uma trilha sintética determinística gerada por FFmpeg, não narração TTS.
- Pi Durable não está integrado nesta entrega; o estado durável é um checkpoint JSON com idempotência e retry.
- Render linear local (Chromium via Remotion + FFmpeg); sem filas distribuídas nem Dashboard.
