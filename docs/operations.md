# Operação

## Comandos

```bash
# Pipeline completo do projeto demo
node orchestrator/run-phase0.mjs

# Outro projeto Fase 0
node orchestrator/run-phase0.mjs --project projects/meu-projeto

# Testes
npm test
```

## O que acontece na primeira execução

1. Valida `project.json`, `cad-spec.json` e `MotionSpec` contra `packages/contracts`.
2. Gera o SVG com o kit Anatomy, sanitiza e valida XML/viewBox/ausência de scripts/refs externas,
   e captura um preview via Chrome headless.
3. Verifica se `video-motion/cad-worker:phase0` existe; se não, executa
   `podman build -t video-motion/cad-worker:phase0 -f infra/docker/cad-worker.Dockerfile .`.
4. Executa o worker com `podman run --rm --network none -v <projeto>:/work:Z ...`.
5. Gera `bed.wav` sintético com FFmpeg.
6. Copia assets para `apps/remotion/public/assets` e `project.json` para `src/generated`.
7. Renderiza stills dos frames 60 e 180 com Remotion (`--gl=swangle`).
8. Renderiza o MP4 bruto com Remotion e finaliza com FFmpeg (`faststart`, AAC 192k).
9. Roda o quality gate; somente `passed: true` libera o empacotamento.
10. Escreve `package-manifest.json` e `report.md`.

## Retomada e idempotência

- Cada tarefa tem `idempotency_key` (`<project>:<task>:<hash16>`) e `input_hash`.
- Em uma nova execução, a tarefa só é pulada se o hash de entrada é igual **e** todos os arquivos
  de saída existem com o SHA-256 registrado.
- Se o processo cair no meio, tarefas concluídas permanecem válidas; a execução retoma na primeira
  pendente.
- Falha de tarefa: `status: failed`, erro tipado com mensagem, retry automático (2 tentativas para
  tarefas recuperáveis; 1 para CAD/render/quality), estado do projeto `FAILED`.
- Mudança de uma entrada invalida apenas as tarefas afetadas e as seguintes. Exemplo real validado:
  mudar o gerador de áudio reexecutou áudio → assets → previews → vídeo → quality → pacote,
  mantendo SVG e CAD em cache.
- Quality gate reprovado leva o projeto a `BLOCKED` e sai com código 1, sem empacotar.

## Logs e observabilidade

- `projects/<id>/logs/orchestrator.log` — log legível com timestamp.
- `projects/<id>/logs/events.jsonl` — eventos estruturados (task_started, task_completed,
  task_skipped, task_failed, quality_gate, run_completed).
- `projects/<id>/state.json` — estado durável, histórico de transições, tentativas e hashes.
- `projects/<id>/artifacts/metadata/environment.json` — versões (Node, npm, FFmpeg, Chrome, podman,
  Remotion, Three.js, build123d, imagem do worker) e hash do kit Anatomy.

## Variáveis de ambiente

- `CHROME_BIN` — caminho do Chrome/Chromium (padrão `/usr/bin/google-chrome`).
- `--project <dir>` — diretório do projeto relativo à raiz (padrão `projects/demo-phase0`).

## Problemas comuns

- **Chrome não encontrado**: defina `CHROME_BIN`.
- **WebGL/Swangle**: o pipeline usa Remotion com `--gl=swangle` e `preserveDrawingBuffer` (validado
  em Chrome headless sem GPU). Se o ambiente exigir outra configuração, ajuste as flags no
  orquestrador e em `apps/remotion/remotion.config.ts`.
- **Podman rootless**: o bind mount usa `:Z`; em sistemas sem SELinux o sufixo é aceito pelo podman.
- **Sem `ffprobe`**: o quality gate usa apenas `ffmpeg` e faz parsing do cabeçalho/streams +
  `volumedetect` + `signalstats`.
