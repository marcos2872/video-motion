# Licenciamento de assets

## Regras aplicadas na Fase 0

Todo asset registrado em `artifacts/metadata/asset_*.json` contém:

- `asset_id`, `asset_type`, `source_method`, `source_project`;
- `source_files` e `render_files`;
- `license`: `type`, `source_url`, `commercial_use_allowed`, `attribution_required`;
- `validation` específico do tipo;
- `hash` SHA-256 (`sha256:<hex>`) do arquivo principal;
- `provenance` (gerador, parâmetros, ferramenta, data).

Assets gerados nesta fase:

| Asset | Origem | Licença | Atribuição |
|---|---|---|---|
| `asset_piston_svg` | skill Anatomy (kit MIT, uso programático) | `generated`, comercial permitido | não |
| `asset_piston_rig` | `build123d` dentro do worker isolado | `generated`, comercial permitido | não |
| `asset_audio_bed` | síntese senoidal via FFmpeg | `generated`, comercial permitido | não |

## Regras para assets externos (fases seguintes)

- Registrar URL de origem, autor, licença/versão, exigência de atribuição, permissões comerciais,
  restrições de modificação e snapshot dos termos no momento da aquisição.
- Licença desconhecida ou não determinável → `QUARANTINED`, bloqueando o render final comercial.
- Nunca remover créditos ou informações de licença exigidas.
- Reutilizar apenas assets aprovados no registro; nunca reutilizar asset de licença desconhecida.
- O quality gate trata licença desconhecida como falha crítica (`asset_licenses_known`).
