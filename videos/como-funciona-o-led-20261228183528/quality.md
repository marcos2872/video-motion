# Quality gate

- Resultado: APROVADO
- Score: 100/100 (limiar 80)
- Falhas críticas: nenhuma
- Falhas: nenhuma
- Avaliado em: 2026-12-28T19:22:08.133Z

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
| fact_check_passed (crítica) | PASS | {"total":10,"supported":10,"partially_supported":0,"disputed":0,"unsupported":0,"critical_unsupported":0,"approved":false} |
| sources_traceable (crítica) | PASS | 4 fontes com título/URL/data/trecho |
| no_placeholder_sources (crítica) | PASS | nenhuma fonte placeholder |
| script_sections_valid | PASS | 5 seções de roteiro |
| subtitles_valid (crítica) | PASS | 10 legendas SRT/VTT sincronizadas dentro de 69.8s |
| captions_cover_narration | PASS | 10/10 sentenças |
| svg_assets_valid (crítica) | PASS | [] |
| cad_assets_valid | PASS | n/a (nenhuma cena CAD) |
| asset_licenses_known (crítica) | PASS | [{"asset_id":"asset_scene_002_p3d","licenseOk":true},{"asset_id":"asset_scene_003_p3d","licenseOk":true},{"asset_id":"asset_scene_004_p3d","licenseOk":true}] |
| asset_hashes_match | PASS | [{"asset_id":"asset_scene_002_p3d","hashOk":true},{"asset_id":"asset_scene_003_p3d","hashOk":true},{"asset_id":"asset_scene_004_p3d","hashOk":true}] |
| registry_approved (crítica) | PASS | [{"asset_id":"asset_scene_002_p3d","registryOk":true},{"asset_id":"asset_scene_003_p3d","registryOk":true},{"asset_id":"asset_scene_004_p3d","registryOk":true}] |
| audio_not_silent (crítica) | PASS | {"mix":{"duration_seconds":69.8,"mean_volume_db":-18.5,"max_volume_db":-1.5,"peak_level_db":-1.499683,"flat_factor":0},"narration":{"duration_seconds":69.8,"mean_volume_db":-28.5,"max_volume_db":-8.3,"peak_level_db":-8.318574,"flat_factor":0}} |
| audio_no_clipping (crítica) | PASS | {"peak":-1.499683,"max":-1.5,"flat":0} |
| audio_sync (crítica) | PASS | mix=69.8s timeline=69.8s |
| previews_exist (crítica) | PASS | 1123716,934010,1043455,1032790,943779 |
| previews_not_blank | PASS | [{"yavg":28.5544,"ymax":255},{"yavg":35.6975,"ymax":252},{"yavg":39.4622,"ymax":255},{"yavg":39.8155,"ymax":255},{"yavg":24.9343,"ymax":237}] |
| safe_area_clear | PASS | [{"top":{"yavg":15.1614,"ymax":17},"bottom":{"yavg":15,"ymax":15},"left":{"yavg":18.0498,"ymax":23},"right":{"yavg":18.0494,"ymax":23}},{"top":{"yavg":15.0053,"ymax":16},"bottom":{"yavg":15,"ymax":15},"left":{"yavg":17.4073,"ymax":22},"right":{"yavg":17.4075,"ymax":22}},{"top":{"yavg":15.0053,"ymax" |
| scenes_animated | PASS | [{"scene_id":"scene_001","ok":true,"detail":"motion graphics"},{"scene_id":"scene_002","ok":true,"detail":"procedural-orbit-v1 (core,ring,satellite)"},{"scene_id":"scene_003","ok":true,"detail":"procedural-orbit-v1 (core,ring,satellite)"},{"scene_id":"scene_004","ok":true,"detail":"procedural-orbit- |
| video_exists (crítica) | PASS | /home/marcos/Projetos/video-motion/videos/como-funciona-o-led-20261228183528/video.mp4 |
| video_decodes (crítica) | PASS | ffmpeg decode ok |
| video_format_matches_spec (crítica) | PASS | video=h264 1080x1920 @30 audio=aac |
| video_duration_matches_timeline (crítica) | PASS | video=69.8s timeline=69.8s |
| video_duration_in_target_tolerance | PASS | video=69.8s target=60s tol=±15.0s |
| video_frames_not_blank (crítica) | PASS | frames=70 minYMax=250 avgY=35.4 |
| video_no_brightness_flashes | PASS | maxDeltaY=16.3 |

## Vídeo

- 1080×1920 · 30 fps · h264/aac · 69.8s
