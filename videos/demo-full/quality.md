# Quality gate

- Resultado: APROVADO
- Score: 100/100 (limiar 80)
- Falhas críticas: nenhuma
- Falhas: nenhuma
- Avaliado em: 2026-12-28T18:55:37.459Z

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
| fact_check_passed (crítica) | PASS | {"total":3,"supported":3,"partially_supported":0,"disputed":0,"unsupported":0,"critical_unsupported":0,"approved":false} |
| sources_traceable (crítica) | PASS | 6 fontes com título/URL/data/trecho |
| no_placeholder_sources (crítica) | PASS | nenhuma fonte placeholder |
| script_sections_valid | PASS | 4 seções de roteiro |
| subtitles_valid (crítica) | PASS | 6 legendas SRT/VTT sincronizadas dentro de 47.6333s |
| captions_cover_narration | PASS | 6/6 sentenças |
| svg_assets_valid (crítica) | PASS | [{"file":"piston_rig.svg","xmlOk":true,"valid":true,"errors":[],"previewOk":true,"bytes":98291}] |
| cad_assets_valid (crítica) | PASS | {"geometry_valid":true,"step":true,"glb":true,"units":"mm"} |
| asset_licenses_known (crítica) | PASS | [{"asset_id":"asset_piston_rig","licenseOk":true},{"asset_id":"asset_piston_svg_v4","licenseOk":true}] |
| asset_hashes_match | PASS | [{"asset_id":"asset_piston_rig","hashOk":true},{"asset_id":"asset_piston_svg_v4","hashOk":true}] |
| registry_approved (crítica) | PASS | [{"asset_id":"asset_piston_rig","registryOk":true},{"asset_id":"asset_piston_svg_v4","registryOk":true}] |
| audio_not_silent (crítica) | PASS | {"mix":{"duration_seconds":47.57,"mean_volume_db":-18.4,"max_volume_db":-1.5,"peak_level_db":-1.499683,"flat_factor":0},"narration":{"duration_seconds":47.63,"mean_volume_db":-28.3,"max_volume_db":-8.9,"peak_level_db":-8.940563,"flat_factor":4.436975}} |
| audio_no_clipping (crítica) | PASS | {"peak":-1.499683,"max":-1.5,"flat":0} |
| audio_sync (crítica) | PASS | mix=47.57s timeline=47.6333s |
| previews_exist (crítica) | PASS | 1131311,615326,969065,932791 |
| previews_not_blank | PASS | [{"yavg":28.8626,"ymax":237},{"yavg":22.2146,"ymax":237},{"yavg":30.8268,"ymax":237},{"yavg":24.5743,"ymax":237}] |
| safe_area_clear | PASS | [{"top":{"yavg":15.1614,"ymax":17},"bottom":{"yavg":15,"ymax":15},"left":{"yavg":18.0498,"ymax":23},"right":{"yavg":18.0498,"ymax":23}},{"top":{"yavg":15.0053,"ymax":16},"bottom":{"yavg":15,"ymax":15},"left":{"yavg":16.9471,"ymax":21},"right":{"yavg":16.9487,"ymax":21}},{"top":{"yavg":15.0053,"ymax" |
| scenes_animated | PASS | [{"scene_id":"scene_001","ok":true,"detail":"motion graphics"},{"scene_id":"scene_002","ok":true,"detail":"piston_rig.svg animado"},{"scene_id":"scene_003","ok":true,"detail":"piston-cycle-v1 (crankshaft,piston,connecting_rod)"},{"scene_id":"scene_004","ok":true,"detail":"motion graphics"}] |
| video_exists (crítica) | PASS | /home/marcos/Projetos/video-motion/videos/demo-full/video.mp4 |
| video_decodes (crítica) | PASS | ffmpeg decode ok |
| video_format_matches_spec (crítica) | PASS | video=h264 1080x1920 @30 audio=aac |
| video_duration_matches_timeline (crítica) | PASS | video=47.64s timeline=47.6333s |
| video_duration_in_target_tolerance | PASS | video=47.64s target=45s tol=±11.3s |
| video_frames_not_blank (crítica) | PASS | frames=48 minYMax=253 avgY=26.9 |
| video_no_brightness_flashes | PASS | maxDeltaY=5.9 |

## Vídeo

- 1080×1920 · 30 fps · h264/aac · 47.64s
