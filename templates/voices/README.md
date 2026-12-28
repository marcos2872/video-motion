# Referências de voz (Boson Higgs TTS)

`pt-br-masculina.mp3` — clipe de referência falado em português brasileiro nativo (masculino),
com transcrição literal usada em `ref_text` por `src/domains/audio/boson_tts.mjs`.

Origem: copiado de `video-maker/mcp/boson-audio/references/pt-br-masculina.mp3`, já usado como
persona padrão (`masculina`) naquele projeto para evitar o sotaque estrangeiro dos presets
multilíngues do Higgs TTS. O texto é o preâmbulo da Declaração Universal dos Direitos Humanos
(domínio público).

Uso no nosso pipeline:

- `BOSON_TTS_PERSONA=masculina` (padrão quando `BOSON_TTS_VOICE` não é definido) envia o clipe
  como `ref_audio` (data URI) + `ref_text`, clonando o sotaque pt-BR nativo;
- `BOSON_TTS_PROSODY=pitch_low` (padrão) adiciona `<|prosody:pitch_low|>` (~−3 semitons) para
  deixar a voz um pouco mais grave;
- Para clonar outra voz (inclusive a sua), defina `BOSON_TTS_REF_AUDIO=/caminho/voz.mp3` e
  `BOSON_TTS_REF_TEXT="transcrição literal do áudio"`; o clipe deve ter 5–30 s, fala limpa, sem
  música ou ruído. Só use áudio de voz que você tem direito de clonar.
