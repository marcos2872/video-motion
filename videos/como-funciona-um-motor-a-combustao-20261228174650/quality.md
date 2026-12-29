# Quality gate

- Resultado: APROVADO
- Score: 100/100 (limiar 80)
- Falhas críticas: nenhuma
- Falhas: nenhuma
- Avaliado em: 2026-12-28T17:55:40.931Z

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
| fact_check_passed (crítica) | PASS | {"total":11,"supported":11,"partially_supported":0,"disputed":0,"unsupported":0,"critical_unsupported":0,"approved":false} |
| sources_traceable (crítica) | PASS | 10 fontes com título/URL/data/trecho |
| no_placeholder_sources (crítica) | PASS | nenhuma fonte placeholder |
| script_sections_valid | PASS | 6 seções de roteiro |
| subtitles_valid (crítica) | PASS | 14 legendas SRT/VTT sincronizadas dentro de 124.2s |
| captions_cover_narration | PASS | 14/14 sentenças |
| svg_assets_valid (crítica) | PASS | [] |
| cad_assets_valid (crítica) | PASS | {"geometry_valid":true,"step":true,"glb":true,"units":"mm"} |
| asset_licenses_known (crítica) | PASS | [{"asset_id":"asset_piston_rig_v3","licenseOk":true}] |
| asset_hashes_match | PASS | [{"asset_id":"asset_piston_rig_v3","hashOk":true}] |
| registry_approved (crítica) | PASS | [{"asset_id":"asset_piston_rig_v3","registryOk":true}] |
| audio_not_silent (crítica) | PASS | {"mix":{"duration_seconds":124.2,"mean_volume_db":-18.1,"max_volume_db":-1.5,"peak_level_db":-1.499683,"flat_factor":0},"narration":{"duration_seconds":124.2,"mean_volume_db":-28.5,"max_volume_db":-6,"peak_level_db":-6.038378,"flat_factor":0}} |
| audio_no_clipping (crítica) | PASS | {"peak":-1.499683,"max":-1.5,"flat":0} |
| audio_sync (crítica) | PASS | mix=124.2s timeline=124.2s |
| previews_exist (crítica) | PASS | 1140742,962031,972894,964671,956403,940163 |
| previews_not_blank | PASS | [{"yavg":28.9671,"ymax":237},{"yavg":29.5725,"ymax":237},{"yavg":30.9392,"ymax":237},{"yavg":30.0504,"ymax":237},{"yavg":29.3708,"ymax":237},{"yavg":24.6851,"ymax":237}] |
| safe_area_clear | PASS | [{"top":{"yavg":15.1614,"ymax":17},"bottom":{"yavg":15,"ymax":15},"left":{"yavg":18.0498,"ymax":23},"right":{"yavg":18.0498,"ymax":23}},{"top":{"yavg":15.0053,"ymax":16},"bottom":{"yavg":15,"ymax":15},"left":{"yavg":17.4073,"ymax":22},"right":{"yavg":17.4071,"ymax":22}},{"top":{"yavg":15.0053,"ymax" |
| scenes_animated | PASS | [{"scene_id":"scene_001","ok":true,"detail":"motion graphics"},{"scene_id":"scene_002","ok":true,"detail":"piston-cycle-v1 (crankshaft,piston,connecting_rod)"},{"scene_id":"scene_003","ok":true,"detail":"piston-cycle-v1 (crankshaft,piston,connecting_rod)"},{"scene_id":"scene_004","ok":true,"detail": |
| video_exists (crítica) | PASS | /home/marcos/Projetos/video-motion/videos/como-funciona-um-motor-a-combustao-20261228174650/video.mp4 |
| video_decodes (crítica) | PASS | ffmpeg decode ok |
| video_format_matches_spec (crítica) | PASS | video=h264 1080x1920 @30 audio=aac |
| video_duration_matches_timeline (crítica) | PASS | video=124.2s timeline=124.2s |
| video_duration_in_target_tolerance | PASS | video=124.2s target=120s tol=±30.0s |
| video_frames_not_blank (crítica) | PASS | frames=124 minYMax=168 avgY=29.1 |
| video_no_brightness_flashes | PASS | maxDeltaY=7.1 |

## Vídeo

- 1080×1920 · 30 fps · h264/aac · 124.2s
