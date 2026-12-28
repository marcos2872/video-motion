# Quality gates

Implementação: `workers/quality/check_quality_full.mjs`. Saída: `videos/<id>/meta/quality-report.json` + `quality.md`.

| Dimensão | Peso | Checks |
|---|---:|---|
| Factual | 30 | `fact_check_passed`, `sources_traceable`, `no_placeholder_sources` |
| Clareza didática | 20 | `script_sections_valid`, `subtitles_valid`, `captions_cover_narration` |
| Qualidade visual | 20 | `previews_not_blank`, `video_frames_not_blank`, `video_no_brightness_flashes`, `safe_area_clear`, `scenes_animated` |
| Áudio | 10 | `audio_not_silent`, `audio_no_clipping`, `audio_sync` |
| Integridade dos assets | 15 | `svg_assets_valid`, `cad_assets_valid`, `asset_licenses_known`, `asset_hashes_match`, `registry_approved` |
| Formato | 5 | `video_exists`, `video_decodes`, `video_format_matches_spec`, `video_duration_matches_timeline`, `video_duration_in_target_tolerance` |

Aprovação: score ≥ 80 e zero falhas críticas. `scenes_animated` exige `data-anim` nos SVGs e `MotionSpec` nos 3D/procedurais. Duração tolerada em ±25% do alvo (mín. 4 s). Previews em `videos/<id>/frames/`; golden SSIM em `scripts/check-golden.mjs` contra `tests/golden-renders/`.
