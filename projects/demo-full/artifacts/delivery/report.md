# Relatório de entrega — demo-full

**Tema:** Como funciona um motor a combustão

**Status:** COMPLETED — 1080×1920, 30 fps, 49.1s (1473 frames)

**Quality gate:** APROVADO — score 100/100

## Fontes

- [Motor de combustão interna](https://pt.wikipedia.org/wiki/Motor_de_combust%C3%A3o_interna) — Wikipédia · acessado em 2026-12-28 · licença: CC BY-SA 4.0
  > Motor de combustão interna é uma máquina térmica que transforma a energia proveniente de uma reação química em energia mecânica. O processo de conversão dá-se através de ciclos termodinâmicos que envolvem expansão, compr…
- [Pistão](https://pt.wikipedia.org/wiki/Pist%C3%A3o) — Wikipédia · acessado em 2026-12-28 · licença: CC BY-SA 4.0
  > O pistão ou êmbolo ou piston(pt-AO) de um motor é uma peça cilíndrica normalmente feita de alumínio ou liga de alumínio, que se move no interior do cilindro dos motores de explosão.  …

## Fact-check

- 3 afirmações: 3 apoiadas, 0 parcialmente apoiadas, 0 sem suporte, 0 disputadas
- Bloqueante: não

## Roteiro e cenas

### 1. Abertura (hook)

Vamos entender como funciona um motor a combustão em etapas simples.

### 2. O princípio (explanation)

Motor de combustão interna é uma máquina térmica que transforma a energia proveniente de uma reação química em energia mecânica.

### 3. Como as partes trabalham (explanation)

O processo de conversão dá-se através de ciclos termodinâmicos que envolvem expansão, compressão e mudança de temperatura dos gases. A sua criação se dá durante o processo da Revolução Industrial no século XVIII, período em que ocorrem as transições e a introdução dos novos processos de manufatura.

### 4. Resumo (conclusion)

Agora você já pode explicar o princípio por trás do tema. Revise os pontos principais e note como cada etapa se conecta.

| Cena | Estratégia | Roteador (score) | Duração |
|---|---|---|---|
| scene_001 — Abertura | motion_graphics | 0.879 | 178 frames |
| scene_002 — O princípio | anatomy_isometric | 0.838 | 305 frames |
| scene_003 — Como as partes trabalham | cad_3d | 0.751 | 658 frames |
| scene_004 — Resumo | motion_graphics | 0.879 | 332 frames |

## Assets e licenças

| Asset | Tipo | Licença | Comercial | Atribuição | Hash |
|---|---|---|---|---|---|
| asset_piston_rig | cad_3d | generated | true | false | sha256:a0b80f7c85647e87… |
| asset_piston_svg_v2 | svg | generated | true | false | sha256:fef307c98c11604c… |

## Narração e legendas

- Provider: boson-higgs-tts · engine higgs-tts-3.1 · voz persona:masculina · 6 frases · 44.72s
- Legendas: 6 sentenças em SRT/VTT sincronizadas
- Mix: ducking=true, mean=-18.1 dB, peak=-1.499683 dB

## Quality gate

- PASS `fact_check_passed` — {"total":3,"supported":3,"partially_supported":0,"disputed":0,"unsupported":0,"critical_unsupported":0,"approved":false}
- PASS `sources_traceable` — 2 fontes com título/URL/data/trecho
- PASS `no_placeholder_sources` — nenhuma fonte placeholder
- PASS `script_sections_valid` — 4 seções de roteiro
- PASS `subtitles_valid` — 6 legendas SRT/VTT sincronizadas dentro de 49.1s
- PASS `captions_cover_narration` — 6/6 sentenças
- PASS `svg_assets_valid` — [{"file":"piston_rig.svg","xmlOk":true,"valid":true,"errors":[],"previewOk":true,"bytes":98219}]
- PASS `cad_assets_valid` — {"geometry_valid":true,"step":true,"glb":true,"units":"mm"}
- PASS `asset_licenses_known` — [{"asset_id":"asset_piston_rig","licenseOk":true},{"asset_id":"asset_piston_svg_v2","licenseOk":true}]
- PASS `asset_hashes_match` — [{"asset_id":"asset_piston_rig","hashOk":true},{"asset_id":"asset_piston_svg_v2","hashOk":true}]
- PASS `registry_approved` — [{"asset_id":"asset_piston_rig","registryOk":true},{"asset_id":"asset_piston_svg_v2","registryOk":true}]
- PASS `audio_not_silent` — {"mix":{"duration_seconds":49.1,"mean_volume_db":-18.1,"max_volume_db":-1.5,"peak_level_db":-1.499683,"flat_factor":0},"narration":{"duration_seconds":49.1,"mean_volume_db":-29,"max_volume_db":-11.1,"peak_level_db":-11.105028,"flat_factor":0}}
- PASS `audio_no_clipping` — {"peak":-1.499683,"max":-1.5,"flat":0}
- PASS `audio_sync` — mix=49.1s timeline=49.1s
- PASS `previews_exist` — 1131139,614801,969683,935105
- PASS `previews_not_blank` — [{"yavg":28.8626,"ymax":237},{"yavg":22.2186,"ymax":237},{"yavg":30.5574,"ymax":237},{"yavg":24.6577,"ymax":237}]
- PASS `safe_area_clear` — [{"top":{"yavg":15.1614,"ymax":17},"bottom":{"yavg":15,"ymax":15},"left":{"yavg":18.0498,"ymax":23},"right":{"yavg":18.0498,"ymax":23}},{"top":{"yavg":15.0053,"ymax":16},"bottom":{"yavg":15,"ymax":15},"left":{"yavg":16.9471,"ymax":21},"right":{"yavg":16.9487,"ymax":21}},{"top":{"yavg":15.0053,"ymax":16},"bottom":{"yavg":15,"ymax":15},"left":{"yavg":17.4073,"ymax":22},"right":{"yavg":17.4071,"ymax":22}},{"top":{"yavg":16.4538,"ymax":19},"bottom":{"yavg":15,"ymax":15},"left":{"yavg":18.6427,"ymax":24},"right":{"yavg":18.6415,"ymax":24}}]
- PASS `video_exists` — /home/marcos/Projetos/video-motion/projects/demo-full/artifacts/delivery/video.mp4
- PASS `video_decodes` — ffmpeg decode ok
- PASS `video_format_matches_spec` — video=h264 1080x1920 @30 audio=aac
- PASS `video_duration_matches_timeline` — video=49.11s timeline=49.1s
- PASS `video_duration_in_target_tolerance` — video=49.11s target=45s tol=±11.3s
- PASS `video_frames_not_blank` — frames=49 minYMax=244 avgY=26.9
- PASS `video_no_brightness_flashes` — maxDeltaY=6.8

## Custos e métricas

```json
{
  "costs": {
    "schema_version": "1.0",
    "currency": "BRL",
    "budget_limit": null,
    "total": 0.034328,
    "by_currency": {
      "USD": 0.034328
    },
    "by_category": {
      "tts_narration": 0.034328
    },
    "entries": [
      {
        "at": "2026-12-28T14:09:32.069Z",
        "category": "tts_narration",
        "provider": "boson-higgs-tts",
        "units": 613,
        "unit": "chars",
        "cost": 0.008582000000000001,
        "currency": "USD",
        "meta": {
          "model": "higgs-tts-3.1",
          "voice": "louise",
          "requests": 6
        }
      },
      {
        "at": "2026-12-28T14:34:37.929Z",
        "category": "tts_narration",
        "provider": "boson-higgs-tts",
        "units": 613,
        "unit": "chars",
        "cost": 0.008582000000000001,
        "currency": "USD",
        "meta": {
          "model": "higgs-tts-3.1",
          "voice": "louise",
          "requests": 6
        }
      },
      {
        "at": "2026-12-28T14:58:03.194Z",
        "category": "tts_narration",
        "provider": "boson-higgs-tts",
        "units": 613,
        "unit": "chars",
        "cost": 0.008582000000000001,
        "currency": "USD",
        "meta": {
          "model": "higgs-tts-3.1",
          "voice": "persona:masculina",
          "requests": 6
        }
      },
      {
        "at": "2026-12-28T15:04:12.137Z",
        "category": "tts_narration",
        "provider": "boson-higgs-tts",
        "units": 613,
        "unit": "chars",
        "cost": 0.008582000000000001,
        "currency": "USD",
        "meta": {
          "model": "higgs-tts-3.1",
          "voice": "persona:masculina",
          "requests": 6
        }
      }
    ]
  },
  "metrics": {
    "task_runs": 65,
    "retries": 0,
    "cache_hits": 256,
    "render_ms": 176842,
    "render_ms_per_frame": 120.06
  }
}
```

## Limitações

- Narração usa Boson AI Higgs TTS (ou espeak-ng como fallback offline); faixas de música são sintéticas determinísticas.
- Pesquisa usa allowlist de domínios e Wikipedia API (ou fontes configuradas); pipeline LLM é opcional via LLM_BASE_URL/LLM_MODEL.
- Pesquisa/fact-check por LLM é opcional; o verificador padrão é determinístico por sobreposição com as fontes.
- Render local (Chromium/Remotion + FFmpeg); filas distribuídas e render em cluster ficam fora do MVP local.
