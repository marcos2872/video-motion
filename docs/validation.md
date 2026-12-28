# Validação

- Harness local `.pi/`: agente orquestrador (`APPEND_SYSTEM.md`), 6 subagentes, skills locais, prompts `/video` e `/videos`, MCP web local e plugin `video-factory` (ferramentas `video_create`, `video_stage`, `video_search`, `video_list`, `video_status`, `subagent`, `subagents_list`).
- `./pi` smoke: cria `.pi/pi-isolated` sem packages/extensões/skills globais; listou o modelo `opencode-go/deepseek-v4.1-flash`; chamou `video_list` via plugin; chamou MCP web (`mcp__web__web_search`) e um subagente headless (`video-writer`).
- Pipeline completo migrado para `videos/`: `videos/demo-full` (47 s, alvo 45 s, quality 100/100, 25 checks, animação funcional, markdowns+áudio+frames+vídeo) e `videos/como-funciona-um-motor-a-combustao-20261228174650` (120 s, 3D, quality 100).
- Testes: `npm test` (38 unitários), `npm run test:integration` (pipeline/demo-full, biblioteca/RAG local, harness isolado, resume/cancel), `npm run test:golden` (SSIM previews + metadata/quality).
- Sem Pi Durable/SQLite, sem API/dashboard/Postgres.
