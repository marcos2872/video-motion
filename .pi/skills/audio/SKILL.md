---
name: audio
description: Produz narração TTS, timestamps, legendas SRT/VTT e mixagem com ducking e loudness.
---
# Áudio e legendas

## Quando usar
Após roteiro e antes/durante alinhamento da timeline.

## Entradas obrigatórias
`script.json`, idioma, provider/voice; saída das cenas para alinhar.

## Saídas esperadas
WAV por sentença, `timings.json`, `narration.wav`, `music.wav`, `mix.wav` (ducking + limiter + loudnorm), `captions.srt/.vtt/.json`.

## Ferramentas permitidas
Boson AI Higgs TTS (`POST /v1/audio/speech`, `response_format: wav`, `language: por`, retry 5xx/timeout) usando `BOSON_AI_URL`/`BOSON_AI_KEY` do `.env` e a voz/ref clonada configurada; sem fallback (se falhar, pare e informe o erro). FFmpeg para alinhamento, sidechaincompress e loudnorm.

## Processo recomendado
1. Sintetizar por sentença e medir duração do WAV real; 2. alinhar cenas/frames por duração real + lead/gap/tail; 3. gerar SRT/VTT; 4. montar narração atrasada por `adelay`; 5. sintetizar música; 6. ducking + limiter + loudnorm; 7. validar volume/duração/clipping.

## Critérios de validação
Áudio não silencioso, sem clipping, duração sincronizada à timeline ±0,25 s, legendas sincronizadas.

## Erros comuns
Não refazer timestamps ao alterar narração, não aplicar ducking, usar provider sem registrar voz/modelo/custo, logar chave de API.

## Exemplo
`videos/demo-full/artifacts/subtitles/captions.vtt` e `artifacts/narration/mix.wav` (Boson Higgs TTS, voz `louise`).

## Limitações
Alinhamento é por sentença (não word-level); provider Boson depende de créditos/rede; não trocar de voz ou cair em fallback silenciosamente.


## SFX, legendas e loudness
- `src/domains/audio/sfx.mjs` gera kit determinístico (whoosh/click/pop/hit/riser/tick) e mixa cues nos inícios de cena (`audio/sfx/mix.wav`).
- `alignTimeline` adiciona `words` por legenda para o destaque palavra-a-palavra no Remotion.
- Mix final em `-14 LUFS` (loudnorm two-pass via FFmpeg), true peak ≤ -1.5 dBTP.
