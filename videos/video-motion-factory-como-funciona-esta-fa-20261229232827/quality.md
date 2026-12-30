# Quality gate

- Resultado: APROVADO
- Score: 100/100 (limiar 80)
- Falhas críticas: nenhuma
- Falhas: nenhuma
- Avaliado em: 2026-12-30T00:17:39.106Z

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
| fact_check_passed (crítica) | PASS | {"total":20,"supported":20,"partially_supported":0,"disputed":0,"unsupported":0,"critical_unsupported":0,"approved":false} |
| sources_traceable (crítica) | PASS | 6 fontes com título/URL/data/trecho |
| no_placeholder_sources (crítica) | PASS | nenhuma fonte placeholder |
| script_sections_valid | PASS | 8 seções de roteiro |
| subtitles_valid (crítica) | PASS | 9 legendas SRT/VTT sincronizadas dentro de 62.7s |
| captions_cover_narration | PASS | 9/9 sentenças |
| captions_word_synced | PASS | 9/9 legendas com palavras |
| beats_planned | PASS | 9 beats para 8 seções |
| svg_assets_valid (crítica) | PASS | [{"file":"scene_001_diagram.svg","xmlOk":true,"valid":true,"errors":[],"previewOk":true,"bytes":13582},{"file":"scene_002_diagram.svg","xmlOk":true,"valid":true,"errors":[],"previewOk":true,"bytes":13072},{"file":"scene_003_diagram.svg","xmlOk":true,"valid":true,"errors":[],"previewOk":true,"bytes": |
| cad_assets_valid | PASS | n/a (nenhuma cena CAD) |
| asset_licenses_known (crítica) | PASS | [{"asset_id":"asset_scene_001_svg_v12","licenseOk":true},{"asset_id":"asset_scene_002_svg_v14","licenseOk":true},{"asset_id":"asset_scene_003_svg_v13","licenseOk":true},{"asset_id":"asset_scene_004_svg_v13","licenseOk":true},{"asset_id":"asset_scene_005_svg_v12","licenseOk":true},{"asset_id":"asset_ |
| asset_hashes_match | PASS | [{"asset_id":"asset_scene_001_svg_v12","hashOk":true},{"asset_id":"asset_scene_002_svg_v14","hashOk":true},{"asset_id":"asset_scene_003_svg_v13","hashOk":true},{"asset_id":"asset_scene_004_svg_v13","hashOk":true},{"asset_id":"asset_scene_005_svg_v12","hashOk":true},{"asset_id":"asset_scene_006_svg_v |
| registry_approved (crítica) | PASS | [{"asset_id":"asset_scene_001_svg_v12","registryOk":true},{"asset_id":"asset_scene_002_svg_v14","registryOk":true},{"asset_id":"asset_scene_003_svg_v13","registryOk":true},{"asset_id":"asset_scene_004_svg_v13","registryOk":true},{"asset_id":"asset_scene_005_svg_v12","registryOk":true},{"asset_id":"a |
| audio_not_silent (crítica) | PASS | {"mix":{"duration_seconds":62.7,"mean_volume_db":-17.3,"max_volume_db":-1.5,"peak_level_db":-1.494644,"flat_factor":0},"narration":{"duration_seconds":62.7,"mean_volume_db":-28.5,"max_volume_db":-6.2,"peak_level_db":-6.162511,"flat_factor":0}} |
| audio_no_clipping (crítica) | PASS | {"peak":-1.494644,"max":-1.5,"flat":0} |
| audio_sync (crítica) | PASS | mix=62.7s timeline=62.7s |
| audio_sfx_cues | PASS | {"cues":16,"mix":"videos/video-motion-factory-como-funciona-esta-fa-20261229232827/audio/sfx/mix.wav","kit":"generated"} |
| previews_exist (crítica) | PASS | 652693,661706,671949,671115,665066,682329,708296,678650 |
| previews_not_blank | PASS | [{"yavg":22.136,"ymax":237},{"yavg":21.9833,"ymax":237},{"yavg":23.723,"ymax":237},{"yavg":22.8029,"ymax":237},{"yavg":23.3591,"ymax":237},{"yavg":24.0546,"ymax":237},{"yavg":23.7932,"ymax":237},{"yavg":22.4796,"ymax":237}] |
| safe_area_clear | PASS | [{"top":{"yavg":15.0053,"ymax":16},"bottom":{"yavg":15,"ymax":15},"left":{"yavg":16.922,"ymax":20},"right":{"yavg":17.1114,"ymax":21}},{"top":{"yavg":15.0053,"ymax":16},"bottom":{"yavg":15,"ymax":15},"left":{"yavg":16.922,"ymax":20},"right":{"yavg":17.1114,"ymax":21}},{"top":{"yavg":15.0053,"ymax":1 |
| scenes_animated | PASS | [{"scene_id":"scene_001","ok":true,"detail":"scene_001_diagram.svg animado"},{"scene_id":"scene_002","ok":true,"detail":"scene_002_diagram.svg animado"},{"scene_id":"scene_003","ok":true,"detail":"scene_003_diagram.svg animado"},{"scene_id":"scene_004","ok":true,"detail":"scene_004_diagram.svg anima |
| visual_style_valid | PASS | estilo=tech_dark |
| video_exists (crítica) | PASS | /home/marcos/Projetos/video-motion/videos/video-motion-factory-como-funciona-esta-fa-20261229232827/video.mp4 |
| video_decodes (crítica) | PASS | ffmpeg decode ok |
| video_format_matches_spec (crítica) | PASS | video=h264 1080x1920 @30 audio=aac |
| video_duration_matches_timeline (crítica) | PASS | video=62.72s timeline=62.7s |
| video_duration_in_target_tolerance | PASS | video=62.72s target=60s tol=±15.0s |
| video_frames_not_blank (crítica) | PASS | frames=63 minYMax=231 avgY=22.9 |
| video_no_brightness_flashes | PASS | maxDeltaY=2.7 |

## Vídeo

- 1080×1920 · 30 fps · h264/aac · 62.72s
