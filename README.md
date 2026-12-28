# Video Motion Factory

Implementação executável da **Fase 0** de `SPEC.md`: um projeto de vídeo educativo vertical é transformado em

1. uma **cena SVG isométrica** gerada com a skill Anatomy, sanitizada e validada;
2. um **modelo CAD** paramétrico (pistão + biela + virabrequim) gerado com `build123d`, exportado em **STEP** e **GLB**;
3. uma **cena 3D animada** no Remotion com `@remotion/three` + React Three Fiber, usando a fórmula determinística `slider_crank`;
4. um **MP4 1080×1920, 30 fps, H.264/AAC** renderizado pelo Remotion e remuxado pelo FFmpeg;
5. logs, metadados, hashes, licenças, relatório de quality gate e manifesto de entrega.

O estado do pipeline é durável em JSON (`state.json`), com `idempotency_key` por tarefa, retry e cache por hash de entrada.

## Resultado validado

| Item | Resultado |
|---|---|
| Projeto fixture | `projects/demo-phase0` |
| Vídeo final | `projects/demo-phase0/artifacts/delivery/phase0-test.mp4` |
| Quality gate | **100/100, aprovado** |
| Vídeo | 1080×1920, 30 fps, 8 s, H.264 + AAC |
| SVG | XML válido, viewBox 1000×1000, sanitizado, preview em PNG |
| CAD | STEP + GLB com 7 componentes nomeados; `crankshaft`, `connecting_rod` e `piston` separados |
| Idempotência | segunda execução reaproveita todas as 8 tarefas via cache |
| Testes unitários | `npm test` (12/12) |

## Pré-requisitos

- Node.js 20.19+ (validado em v22.24.0) e npm;
- `podman` com acesso rootless (validado com podman 6.2.1) para o worker CAD;
- Google Chrome/Chromium (`/usr/bin/google-chrome` ou `CHROME_BIN`);
- FFmpeg 7+ (`ffmpeg`, sem necessidade de `ffprobe`).

## Executar

```bash
npm --prefix apps/remotion install

# A Fase 0 completa: SVG -> CAD (container) -> previews -> MP4 -> quality gate -> pacote
node orchestrator/run-phase0.mjs

# Rodar de novo deve pular todas as tarefas já concluídas (log "cache hit")
node orchestrator/run-phase0.mjs

# Testes unitários
npm test
```

A primeira execução compila a imagem do worker CAD automaticamente se ela não existir:
`video-motion/cad-worker:phase0` (Python 3.12 + `build123d==0.15.0`, sem rede no `podman run`).

## Entradas do projeto

- `projects/demo-phase0/project.json` — `ProjectSpec` (duas cenas, 240 frames, 8 s);
- `projects/demo-phase0/cad-spec.json` — `CADSpec` (parâmetros em mm, componentes e exports).

Para criar outro projeto da Fase 0, copie a pasta e ajuste os dois arquivos; rode
`node orchestrator/run-phase0.mjs --project projects/<nome>` (nesta fase os asset IDs são fixos por projeto; veja Limitações).

## Estrutura

```text
apps/remotion/           timeline Remotion, cenas SVG e R3F, fórmula slider_crank
orchestrator/            runner durável, estado, idempotência, retry, logs
packages/contracts/      validadores JS + schemas JSON compartilhados
schemas/                 JSON Schemas (ProjectSpec, SceneSpec, AssetSpec, CADSpec, MotionSpec)
skills/anatomy/          skill Anatomy (kit isométrico MIT) usada como gerador SVG
skills/build123d/        guia da integração CAD
skills/threejs/          guia da cena R3F
skills/remotion/         guia da composição Remotion
workers/cad-build123d/   worker Python determinístico (build123d -> STEP/GLB/report)
workers/anatomy/         adaptador Anatomy, sanitização e validação SVG
workers/quality/         quality gate determinístico
templates/visual-themes/ tokens de design da Fase 0
projects/demo-phase0/    projeto, estado, logs, artefatos e entrega
docs/                    arquitetura, operação, licenças, quality gates e validação da Fase 0
tests/unit/              testes de cinemática, SVG, contratos e estado
```

## Gráficos de exemplo

- `projects/demo-phase0/artifacts/previews/scene_001.png`
- `projects/demo-phase0/artifacts/previews/scene_002.png`
- `projects/demo-phase0/artifacts/delivery/report.md`
- `projects/demo-phase0/artifacts/delivery/package-manifest.json`
- `projects/demo-phase0/artifacts/delivery/quality-report.json`

## Escopo e limitações (Fase 0)

Esta entrega prova o caminho técnico ponta a ponta e entrega um MP4 de teste, conforme §27 da SPEC.
Ainda **não** incluem: pesquisa/roteiro/fact-check/storyboard por LLM, narração TTS, legendas,
asset registry com banco/S3, Dashboard/API, Pi Durable como harness nativo, filas distribuídas e
render distribuído. O estado durável desta fase é o checkpoint JSON do orquestrador. Detalhes em
`docs/phase0-validation.md`.
