# Arquitetura implementada (Fase 0)

## Fluxo

```text
ProjectSpec + CADSpec
        |
        v
orchestrator/run-phase0.mjs
  state.json (checkpoint durável + idempotência por hash de entrada)
        |
        +--> generate_anatomy_svg   (workers/anatomy/anatomy_adapter.mjs)
        |      build_svg.mjs -> SVG -> sanitize -> XML/viewBox/segurança -> preview Chrome
        |
        +--> build_cad_model        (podman, --network none)
        |      build_model.py -> STEP + GLB + report.json + metadados/provenance
        |
        +--> generate_audio         (FFmpeg sintético determinístico)
        |
        +--> prepare_scene_assets   (copia para apps/remotion/public e src/generated)
        |
        +--> render_scene_previews  (Remotion still: frames 60 e 180)
        |
        +--> render_video           (Remotion render -> FFmpeg remux/faststart)
        |
        +--> run_quality_checks     (workers/quality/check_quality.mjs)
        |
        +--> package_delivery       (manifesto + relatório + hashes)
```

## Mapeamento com a SPEC

| Componente da SPEC | Implementação Fase 0 |
|---|---|
| Contratos | `schemas/*.json` + `packages/contracts/index.mjs` |
| Orquestração durável | `orchestrator/lib/state.mjs` (checkpoint JSON, transições validadas, retry, cache) |
| Anatomy Adapter | `workers/anatomy/anatomy_adapter.mjs` + `skills/anatomy/kit` |
| build123d Worker | `workers/cad-build123d/build_model.py` em `python:3.12-slim`, `--network none` |
| Visualização 3D | `apps/remotion/src/scenes/ThreeScene.tsx` com GLTFLoader + R3F |
| MotionSpec / cinemática | `apps/remotion/src/motion/sliderCrank.js`, testado em singletons e ciclo completo |
| Remotion + `@remotion/three` | `apps/remotion/src/Root.tsx` e `Main.tsx`, `ThreeCanvas`, sem `useFrame()` |
| FFmpeg | trilha sintética + remux/`faststart` + checks de decodificação/áudio/frames |
| Quality Controller | `workers/quality/check_quality.mjs` |
| Asset Registry | metadados JSON versionados em `artifacts/metadata/` (sem DB/S3 nesta fase) |
| Storage | sistema de arquivos em `projects/<id>/artifacts/` |

## Decisões técnicas

- **Unidades CAD em mm**; o `export_gltf` converte para metros seguindo a especificação glTF e aplica
  rotação Z-up → Y-up no nó raiz. O R3F sobrescreve apenas transforms dos componentes animados
  (`crankshaft`, `connecting_rod`, `piston`) no espaço local Z-up do nó raiz.
- **Animação determinística**: transforms são funções puras de `useCurrentFrame()`; `slider_crank` é
  implementada em código próprio (não há avaliação de fórmula arbitrária vinda do LLM).
- **Pi Durable**: o ambiente desta Fase 0 não fornece o runtime Pi Durable; o orquestrador implementa
  o subconjunto necessário do contrato durável (tarefas nomeadas, `task_id`, `idempotency_key`,
  inputs por hash, outputs com SHA-256, retry, logs e transições de estado validadas).
- **Container**: imagem camada única fixada (`build123d==0.15.0`) e execução sem rede.
- **Design tokens**: `templates/visual-themes/phase0.json` alimenta o SVG Anatomy; a mesma paleta está
  replicada nas cenas Remotion.

## Estados

`CREATED → ASSET_PRODUCTION → SCENE_RENDERING → EDITING → QUALITY_CHECK → PACKAGING → COMPLETED`

Estados alternativos suportados: `FAILED`, `BLOCKED`, `RETRYING`, `WAITING_APPROVAL`, `CANCELLED`.
A grafia completa de transições permitidas está em `orchestrator/lib/state.mjs`. `COMPLETED` pode
voltar a estados ativos para re-render/reprocessamento quando uma entrada muda; tarefas cujo hash de
entrada não mudou continuam em cache.
