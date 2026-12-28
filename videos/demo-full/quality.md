# Quality gate

- Resultado: APROVADO
- Score: 100/100 (limiar 80)
- Falhas críticas: nenhuma
- Falhas: nenhuma
- Avaliado em: 2026-12-28T22:51:22.300Z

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
| subtitles_valid (crítica) | PASS | 6 legendas SRT/VTT sincronizadas dentro de 45.4s |
| captions_cover_narration | PASS | 6/6 sentenças |
| captions_word_synced | PASS | 6/6 legendas com palavras |
| beats_planned | PASS | 6 beats para 4 seções |
| svg_assets_valid (crítica) | PASS | [{"file":"piston_rig.svg","xmlOk":true,"valid":true,"errors":[],"previewOk":true,"bytes":98291}] |
| cad_assets_valid (crítica) | PASS | {"geometry_valid":true,"step":true,"glb":true,"units":"mm"} |
| asset_licenses_known (crítica) | PASS | [{"asset_id":"asset_piston_rig_v5","licenseOk":true},{"asset_id":"asset_piston_svg_v2","licenseOk":true}] |
| asset_hashes_match | PASS | [{"asset_id":"asset_piston_rig_v5","hashOk":true},{"asset_id":"asset_piston_svg_v2","hashOk":true}] |
| registry_approved (crítica) | PASS | [{"asset_id":"asset_piston_rig_v5","registryOk":true},{"asset_id":"asset_piston_svg_v2","registryOk":true}] |
| audio_not_silent (crítica) | PASS | {"mix":{"duration_seconds":45.4,"mean_volume_db":-16.9,"max_volume_db":-1.5,"peak_level_db":-1.499683,"flat_factor":0},"narration":{"duration_seconds":45.4,"mean_volume_db":-28.8,"max_volume_db":-10.6,"peak_level_db":-10.584051,"flat_factor":0}} |
| audio_no_clipping (crítica) | PASS | {"peak":-1.499683,"max":-1.5,"flat":0} |
| audio_sync (crítica) | PASS | mix=45.4s timeline=45.4s |
| audio_sfx_cues | PASS | {"cues":8,"mix":"videos/demo-full/audio/sfx/mix.wav","kit":"generated"} |
| previews_exist (crítica) | PASS | 1094319,672732,987043,882564 |
| previews_not_blank | PASS | [{"yavg":29.8046,"ymax":237},{"yavg":21.7812,"ymax":237},{"yavg":31.6574,"ymax":237},{"yavg":23.4938,"ymax":237}] |
| safe_area_clear | PASS | [{"top":{"yavg":15.0053,"ymax":16},"bottom":{"yavg":15,"ymax":15},"left":{"yavg":17.4073,"ymax":22},"right":{"yavg":17.4071,"ymax":22}},{"top":{"yavg":15.0053,"ymax":16},"bottom":{"yavg":15,"ymax":15},"left":{"yavg":17.0274,"ymax":21},"right":{"yavg":17.0283,"ymax":21}},{"top":{"yavg":15.0053,"ymax" |
| scenes_animated | PASS | [{"scene_id":"scene_001","ok":true,"detail":"motion graphics"},{"scene_id":"scene_002","ok":true,"detail":"piston_rig.svg animado"},{"scene_id":"scene_003","ok":true,"detail":"piston-cycle-v1 (crankshaft,piston,connecting_rod)"},{"scene_id":"scene_004","ok":true,"detail":"motion graphics"}] |
| visual_style_valid | PASS | estilo=tech_dark |
| video_exists (crítica) | PASS | /home/marcos/Projetos/video-motion/videos/demo-full/video.mp4 |
| video_decodes (crítica) | PASS | ffmpeg decode ok |
| video_format_matches_spec (crítica) | PASS | video=h264 1080x1920 @30 audio=aac |
| video_duration_matches_timeline (crítica) | PASS | video=45.42s timeline=45.4s |
| video_duration_in_target_tolerance | PASS | video=45.42s target=45s tol=±11.3s |
| video_frames_not_blank (crítica) | PASS | frames=45 minYMax=255 avgY=26.9 |
| video_no_brightness_flashes | PASS | maxDeltaY=10.0 |

## Vídeo

- 1080×1920 · 30 fps · h264/aac · 45.42s
