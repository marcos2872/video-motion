# Quality gates

Implementação principal: `workers/quality/check_quality_full.mjs` (pipeline editorial) e
`workers/quality/check_quality.mjs` (Fase 0). Resultado em
`projects/<id>/artifacts/delivery/quality-report.json`.

## Pesos (SPEC §15.5)

| Dimensão | Peso | Checks (pipeline completo) |
|---|---:|---|
| Factual | 30 | `fact_check_passed`, `sources_traceable`, `no_placeholder_sources` |
| Clareza didática | 20 | `script_sections_valid`, `subtitles_valid`, `captions_cover_narration` |
| Qualidade visual | 20 | `previews_not_blank`, `video_frames_not_blank`, `video_no_brightness_flashes`, `safe_area_clear` |
| Áudio | 10 | `audio_not_silent`, `audio_no_clipping`, `audio_sync` |
| Integridade dos assets | 15 | `svg_assets_valid`, `cad_assets_valid`, `asset_licenses_known`, `asset_hashes_match`, `registry_approved` |
| Conformidade de formato | 5 | `video_exists`, `video_decodes`, `video_format_matches_spec`, `video_duration_matches_timeline`, `video_duration_in_target_tolerance` |

Aprovação: `score >= 80` **e** nenhuma falha crítica. Falhas críticas reprovam independentemente do
score: fact-check bloqueado, fonte placeholder, SVG inválido, CAD inválido, licença desconhecida,
asset fora do registry aprovado, legendas inválidas, áudio silencioso/clipping/dessincronizado,
vídeo ausente/indecodificável/formato errado/duração fora da timeline.

## O que cada verificação faz

- **Factual**: lê `fact-check.json`; bloqueia se houver claim crítica `unsupported`/`disputed` sem
  aprovação registrada em `approvals.json`; valida fontes com título/URL/data/trecho e bloqueia
  domínios placeholder (`example.org`).
- **Clareza/legendas**: roteiro com ≥2 seções não vazias; SRT e VTT parseáveis; timestamps
  crescentes, sem sobreposição, dentro da duração total; cobertura = sentenças sintetizadas.
- **SVG**: parse XML via Python ElementTree, `viewBox`, `validateSvg` (sem script/foreignObject/
  handlers/URLs externas), preview PNG > 5 KB; verifica todos os SVGs de `artifacts/svg`.
- **CAD**: se houver cena `cad`, exige `report.json`, STEP `ISO-10303-21`, GLB magic `glTF` com nós
  `crankshaft`, `connecting_rod`, `piston` e flags de validação; sem cena CAD marca `n/a`.
- **Assets/registry**: metadados `asset_*.json` com licença comercial permitida, hash igual a algum
  arquivo listado e presença `APPROVED` no `asset-library/index.json`.
- **Áudio**: `volumedetect` + `astats` no `mix.wav` (não silencioso, sem clipping, `flat_factor`),
  duração do mix vs timeline ±0,25 s.
- **Vídeo**: `ffmpeg` decodifica sem erros; H.264 + AAC, resolução/fps do `ProjectSpec`;
  duração vs timeline ±0,4 s e vs alvo ±25% (mín. 4 s); amostragem a 1 fps via `signalstats` para
  frames não vazios e sem saltos bruscos de luminância (`ΔYAvg ≤ 80`); bordas de 40 px dos previews
  com `YMAX < 120` para safe area.
- **Golden renders**: `scripts/check-golden.mjs` compara previews atuais às referências em
  `tests/golden-renders/` por SSIM (≥ 0,97) e valida metadados/score do vídeo final.

## Explicabilidade e limites

O score é calculado por critérios determinísticos e cada check traz detalhe reproduzível. Não há
avaliação estética/semântica automática (ex.: correção visual fina de rótulos ou julgamento
científico além das fontes/claims); revisão humana continua recomendada para temas sensíveis ou
high-risk (`autonomy: approval_gated`).
