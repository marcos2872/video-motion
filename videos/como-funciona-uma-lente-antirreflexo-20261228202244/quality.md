# Quality gate

- Resultado: APROVADO
- Score: 100/100 (limiar 80)
- Falhas críticas: nenhuma
- Falhas: nenhuma
- Avaliado em: 2026-12-28T21:53:31.650Z

| Dimensão | Score | Máximo |
|---|---|---|
| factual | 30 | 30 |
| clarity | 20 | 20 |
| visual | 20 | 20 |
| audio | 10 | 10 |
| assets | 15 | 15 |
| format | 5 | 5 |

## Checagens

| Check | Resultado | Detalhe |
|---|---|---|
| fact_check_passed (crítica) | PASS | {"total":4,"supported":4,"partially_supported":0,"disputed":0,"unsupported":0,"critical_unsupported":0,"approved":false} |
| sources_traceable (crítica) | PASS | 6 fontes com título/URL/data/trecho |
| no_placeholder_sources (crítica) | PASS | nenhuma fonte placeholder |
| script_sections_valid | PASS | 4 seções de roteiro |
| subtitles_valid (crítica) | PASS | 7 legendas SRT/VTT sincronizadas dentro de 65.5s |
| captions_cover_narration | PASS | 7/7 sentenças |
| svg_assets_valid (crítica) | PASS | [{"file":"scene_002_diagram.svg","xmlOk":true,"valid":true,"errors":[],"previewOk":true,"bytes":5160},{"file":"scene_003_diagram.svg","xmlOk":true,"valid":true,"errors":[],"previewOk":true,"bytes":12452},{"file":"scene_004_diagram.svg","xmlOk":true,"valid":true,"errors":[],"previewOk":true,"bytes":8 |
| cad_assets_valid | PASS | n/a (nenhuma cena CAD) |
| asset_licenses_known (crítica) | PASS | [{"asset_id":"asset_scene_002_svg","licenseOk":true},{"asset_id":"asset_scene_003_p3d_v2","licenseOk":true},{"asset_id":"asset_scene_003_svg","licenseOk":true},{"asset_id":"asset_scene_004_svg","licenseOk":true}] |
| asset_hashes_match | PASS | [{"asset_id":"asset_scene_002_svg","hashOk":true},{"asset_id":"asset_scene_003_p3d_v2","hashOk":true},{"asset_id":"asset_scene_003_svg","hashOk":true},{"asset_id":"asset_scene_004_svg","hashOk":true}] |
| registry_approved (crítica) | PASS | [{"asset_id":"asset_scene_002_svg","registryOk":true},{"asset_id":"asset_scene_003_p3d_v2","registryOk":true},{"asset_id":"asset_scene_003_svg","registryOk":true},{"asset_id":"asset_scene_004_svg","registryOk":true}] |
| audio_not_silent (crítica) | PASS | {"mix":{"duration_seconds":65.5,"mean_volume_db":-18.7,"max_volume_db":-1.5,"peak_level_db":-1.499683,"flat_factor":0},"narration":{"duration_seconds":65.5,"mean_volume_db":-27.7,"max_volume_db":-7.5,"peak_level_db":-7.46157,"flat_factor":0}} |
| audio_no_clipping (crítica) | PASS | {"peak":-1.499683,"max":-1.5,"flat":0} |
| audio_sync (crítica) | PASS | mix=65.5s timeline=65.5s |
| previews_exist (crítica) | PASS | 753423,595020,1127689,729947 |
| previews_not_blank | PASS | [{"yavg":28.739,"ymax":237},{"yavg":22.5805,"ymax":237},{"yavg":38.3433,"ymax":253},{"yavg":27.4616,"ymax":237}] |
| safe_area_clear | PASS | [{"top":{"yavg":15.1614,"ymax":17},"bottom":{"yavg":15,"ymax":15},"left":{"yavg":18.0498,"ymax":23},"right":{"yavg":18.0494,"ymax":23}},{"top":{"yavg":15.0053,"ymax":16},"bottom":{"yavg":15,"ymax":15},"left":{"yavg":17.0274,"ymax":21},"right":{"yavg":17.0283,"ymax":21}},{"top":{"yavg":15.0053,"ymax" |
| scenes_animated | PASS | [{"scene_id":"scene_001","ok":true,"detail":"motion graphics"},{"scene_id":"scene_002","ok":true,"detail":"scene_002_diagram.svg animado"},{"scene_id":"scene_003","ok":true,"detail":"procedural-orbit-v1 (core,ring,satellite)"},{"scene_id":"scene_004","ok":true,"detail":"motion graphics"}] |
| video_exists (crítica) | PASS | /home/marcos/Projetos/video-motion/videos/como-funciona-uma-lente-antirreflexo-20261228202244/video.mp4 |
| video_decodes (crítica) | PASS | ffmpeg decode ok |
| video_format_matches_spec (crítica) | PASS | video=h264 1080x1920 @30 audio=aac |
| video_duration_matches_timeline (crítica) | PASS | video=65.51s timeline=65.5s |
| video_duration_in_target_tolerance | PASS | video=65.51s target=60s tol=±15.0s |
| video_frames_not_blank (crítica) | PASS | frames=66 minYMax=255 avgY=29.7 |
| video_no_brightness_flashes | PASS | maxDeltaY=15.8 |

## Vídeo

- 1080×1920 · 30 fps · h264/aac · 65.51s
