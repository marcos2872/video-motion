# Licenciamento e Asset Registry

## Estrutura do registry

```text
asset-library/
  index.json
  {asset_id}/
    source/      arquivos-fonte (ex.: model.py, report.json, piston_rig.step)
    exports/     arquivos de render/entrega (SVG, PNG, GLB)
    metadata/
      asset.json
      provenance.json
      validation.json
```

Implementação: `orchestrator/lib/asset_registry.mjs`.

## Metadados obrigatórios

`asset_id`, `lineage`, `version`, `asset_type`, `subject`, `tags`, `units`, `scale`,
`software`, `software_version`, `parameters`, `parameters_hash`, `source_files`,
`render_files`, `license`, `validation`, `hash` (SHA-256), `provenance`,
`source_project`, `reused_by_projects`, `reused_count`, `status`, `created_at`.

## Ciclo de vida e reuso

- Geração/template produz `validation`; o cadastro só fica `APPROVED` quando a licença é conhecida
  (`type` definido, `commercial_use_allowed` booleano, não `unknown`) e a validação passa.
- Validação falha com licença conhecida → `PENDING` (não reutilizável).
- Licença desconhecida/ausente → `QUARANTINED` (não reutilizável; quality gate reprova).
- `findReusable(lineage, asset_type, parameters_hash, subject)` retorna apenas assets `APPROVED` com o mesmo
  assunto e hash de parâmetros/software/versão; o `produce_scene_assets` copia os arquivos do registry em vez
  de regenerar quando encontra reuso.
- Mudança de parâmetro, tema, skill, biblioteca ou exportador muda `parameters_hash` e gera nova
  versão (`asset_*_v2`), preservando a anterior.
- `approve(id)` e `quarantine(id, motivo)` permitem intervenção humana/API.

## Regras de licença

Cada asset contém `license: { type, source_url, commercial_use_allowed, attribution_required }`.
Fontes de pesquisa registram licença (`CC BY-SA 4.0` para Wikipedia), data de acesso, autor/org e
trecho snapshotado em `artifacts/research/sources/`. O relatório de entrega lista fontes, assets,
licenças e validações.

Assets gerados neste repositório:

| Asset | Origem | Licença | Atribuição |
|---|---|---|---|
| `asset_piston_svg` / `asset_piston_svg_v2` | skill Anatomy (kit MIT) | `generated` | não |
| `asset_piston_rig` | `build123d` em container offline | `generated` | não |
| `asset_scene_*_svg` | template SVG do projeto | `generated` | não |
| `asset_audio_bed` / trilha sintética | FFmpeg sine synthesis | `generated` | não |
| narração Boson | Higgs TTS via API | uso conforme termos Boson AI | — |

## Assets externos (futuro/próximas ingestões)

Registrar URL, autor, licença/versão, permissões comerciais, restrições de modificação e snapshot dos
termos no momento da aquisição. Nunca reutilizar asset de licença desconhecida em vídeo comercial;
nunca remover créditos exigidos. O quality gate trata licença desconhecida como falha crítica.
