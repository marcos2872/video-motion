# Validação da Fase 0 (prova de compatibilidade)

Execução validada em 2026-12-28 neste ambiente.

## Versões efetivas

| Componente | Versão / configuração |
|---|---|
| Node.js | v22.24.0 |
| npm | 10.9.9 |
| Remotion / `@remotion/cli` / `@remotion/three` | 4.0.552 (alinhados) |
| React / React DOM | 19.3.1 |
| `@react-three/fiber` | 9.8.2 |
| Three.js | 0.188.0 |
| build123d | 0.15.0 (Python 3.12, imagem `python:3.12-slim`) |
| OpenCascade | via wheels do `build123d` 0.15.0 |
| Podman | 6.2.1 (rootless; `--network none`) |
| FFmpeg | 7.0.2-static (sem `ffprobe`) |
| Google Chrome | 159.0.8154.112 (headless) |
| Anatomy | skill `wheresryan22/anatomy` (MIT) — `kit/iso-kit.mjs` + `kit/lathe.mjs` |
| Pi Durable | não disponível no ambiente; checkpoint durável próprio em JSON |

## Integrações comprovadas

1. **Anatomy como skill**: `workers/anatomy/build_svg.mjs` importa o kit da skill, gera SVG
   standalone 1000×1000 (≈98 KB) com tokens de design, é sanitizado e validado (XML, viewBox,
   ausência de scripts/refs externas) e capturado em PNG pelo Chrome.
2. **build123d**: gera assembly com 7 componentes (base, parafusos, mancal, virabrequim, biela,
   pistão, bloco com janela de corte), exporta STEP (≈360 KB) e GLB binário (≈574 KB) com nós
   nomeados preservados e materiais por cor. Execução 100% offline no container.
3. **GLB no Three.js/R3F**: GLTFLoader carrega o GLB no Chrome headless; os nós animados são
   localizados por nome e reposicionados por frame. O exporter glTF converte mm → m e aplica
   rotação Z-up → Y-up no nó raiz; os transforms dos filhos são sobrescritos no frame local Z-up.
4. **Remotion + `@remotion/three`**: `<ThreeCanvas>` sincronizado por `useCurrentFrame()`;
   render com `--gl=swangle` e `preserveDrawingBuffer: true` funcionou em Chrome headless sem GPU.
   Nenhuma animação usa `useFrame()`.
5. **FFmpeg**: trilha sintética determinística, remux com `-movflags +faststart`, checagens de
   decodificação, stream e `volumedetect`.
6. **Durabilidade**: retomada via `state.json`; reexecução sem mudanças pulou todas as tarefas;
   mudança no gerador de áudio invalidou somente áudio → assets → previews → vídeo → quality →
   pacote; SVG e CAD permaneceram em cache.
7. **Quality gate**: 100/100, MP4 1080×1920 30 fps 8 s com H.264/AAC, áudio em −33,8 dB médios.

## Divergências e decisões registradas

- SPEC §4.1 sugere PostgreSQL/Redis/S3 e Pi Durable; a Fase 0 usa filesystem + checkpoint JSON e
  container local por ser a prova técnica mínima executável. Interfaces foram mantidas simples e
  isoladas para evoluir para esses serviços nas fases 1+.
- Sem `ffprobe` no ambiente, o quality gate faz parsing da saída do `ffmpeg`.
- Sem `pip` no Python do host, `build123d` roda em container `python:3.12-slim` com
  `libgl1`/`libglib2.0-0` (necessários para carregar as extensões OCP/nanocct).
- O áudio é uma trilha senoidal de teste, não narração TTS; os providers de voz ficam para a Fase 4.
- O projeto demo usa 8 s (2 cenas de 4 s) em vez de 45–60 s para manter o render de prova rápido.
- O adaptador Anatomy e o pipeline usam hoje caminhos do projeto demo; para múltiplos projetos
  será necessário parametrizar os caminhos de saída/asset IDs (Fase 1+).
