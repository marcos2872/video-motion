# Decisões de áudio e narração

Projeto: `como-e-feito-o-hidrogenio-liquido-20261229022553` (pt-BR, 60 s, modo mixed)

## 1. Pronúncia de "Claude" (aviso não bloqueante do fact-check)
- O hint original em `meta/script.json` (`sec_005.pronunciations`) era `Claude: cláudi`, incorreto para o sobrenome francês de Georges Claude (≈ "clôd").
- O pipeline de TTS (`src/domains/audio/boson_tts.mjs`) sintetiza exatamente `section.narration`; `pronunciations` é apenas metadado de markdown, não é aplicado ao TTS.
- Decisão: grafar `Clôde` na narração da `sec_005` ("Em escala maior, entra o ciclo Clôde."), para que a voz pt-BR nativa do Boson leia ≈ "clôdji/clôd" em vez de "cláudi". Atualizado o metadado de pronúncia para `clôd` (termo `Claude (grafado "Clôde" na narração)`).
- Nenhum claim foi alterado (`claim_009` intacto); `on_screen_text` e bullets continuam exibindo "Ciclo Claude".

## 2. Duração / tempo da fala (Boson TTS)
- Com o tempo padrão (1.22), a síntese das 14 frases durou 73,16 s e a timeline ficou em 82,2 s — acima da tolerância do quality gate para alvo de 60 s (máx. 75 s = +25%).
- Re-síntese executada com `BOSON_TTS_TEMPO=1.60` (variável de ambiente por execução, sem alterar `.env`):
  narração ≈ 54,6 s; timeline = 63,67 s (+6,1% sobre 60 s, 1910 frames a 30 fps), dentro da tolerância ±25%.
- O hash de cache de `tts_narration` inclui `boson.tempo`: qualquer execução futura (previews/render) deve usar o prefixo `BOSON_TTS_TEMPO=1.60 node scripts/video.mjs ...` para evitar re-síntese a 1.22 (~80 s de timeline, fora da tolerância).
- A reexecução sem o prefixo em `stage previews` chegou a regerar a narração a 1.22 (80,93 s); a timeline foi restaurada a 63,67 s com `BOSON_TTS_TEMPO=1.60` e está em cache hit.

## 3. Incidente de cache do pipeline (registro)
- `draft_script` tinha `input_hash` defasado (o `research.json` curado foi revisado depois da 1ª execução do task sem resync do hash). Ao rodar `stage audio`, o pipeline reexecutou `draft_script` com o gerador offline e sobrescreveu `script.json`/`beats.json`/`storyboard.json`/`asset-plan.json` com o template genérico.
- Recuperação: `script.json` restaurado via `/tmp/build_script.mjs --write` (roteiro editorial original, 8 seções, 15 claims), plano bespoke reaplicado com `tools/revise_plan.mjs`, `meta/asset-plan.json` regerado, `meta/state.json` ressincronizado (`tools/sync_state.mjs`, `produce_scene_assets`). Os 8 SVGs dedicados e `meta/asset_scene_*_svg.json` não foram perdidos.
- TTS foi sintetizado 3 vezes (incluindo a tentativa sobre o roteiro genérico e a de tempo 1.22): custo total registrado em `meta/costs.json` = US$ 0,032 (3 × ~768/749 chars). O Boson retornou HTTP 500 transitório ("CUDA out of memory") com retries automáticos até sucesso.
- Nenhuma alteração fora de `videos/como-e-feito-o-hidrogenio-liquido-20261229022553/`.
