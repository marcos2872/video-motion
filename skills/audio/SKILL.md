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
Boson AI Higgs TTS (`POST /v1/audio/speech`, `response_format: wav`, `language: por`, retry 5xx/timeout); container offline espeak-ng como fallback; FFmpeg (alinhamento, sidechaincompress, loudnorm); container `--network none` no espeak.

## Processo recomendado
1. Sintetizar por sentença e medir duração do WAV real; 2. alinhar cenas/frames por duração real + lead/gap/tail; 3. gerar SRT/VTT; 4. montar narração atrasada por `adelay`; 5. sintetizar música; 6. ducking + limiter + loudnorm; 7. validar volume/duração/clipping.

## Critérios de validação
Áudio não silencioso, sem clipping, duração sincronizada à timeline ±0,25 s, legendas sincronizadas.

## Erros comuns
Não refazer timestamps ao alterar narração, não aplicar ducking, usar provider sem registrar voz/modelo/custo, logar chave de API.

## Exemplo
`projects/demo-full/artifacts/subtitles/captions.vtt` e `artifacts/narration/mix.wav` (Boson Higgs TTS, voz `louise`).

## Limitações
Alinhamento é por sentença (não word-level); provider depende de créditos/rede — fallback espeak é robótico.
