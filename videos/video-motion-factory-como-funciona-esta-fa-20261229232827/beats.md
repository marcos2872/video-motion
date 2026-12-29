# Direção de cenas (beats) — Video Motion Factory: como funciona esta fábrica local de vídeos com Pi

- Estilo visual: tech_dark
- Beats: 9
- Duração estimada: 52.11s (alvo 60s)

| Beat | Cena | Papel | Narração | Texto em tela | Movimento | Câmera | SFX | Duração |
|---|---|---|---|---|---|---|---|---|
| beat_001 | scene_001 | hook | Sem dashboard, sem banco: você pede, e o Pi orquestra o vídeo. | Video Motion Factory · fábrica local com Pi | show_prompt_to_pi | push_in | whoosh | 5.58s |
| beat_002 | scene_002 | rule | O pedido define duração, modo visual, estilo e fontes. | O pedido: duração · modo · estilo · fontes | pulse_four_request_options | pan_right | click | 4.19s |
| beat_003 | scene_002 | mechanism | Daí o Pi delega tudo. | As opções viram um pedido; o Pi delega | converge_options_into_request | zoom_in | pop | 2.33s |
| beat_004 | scene_003 | mechanism | Antes da web, a biblioteca local faz busca lexical nos markdowns de vídeos. | video_search: busca lexical em videos/ | scan_video_markdowns | pan_right | whoosh | 6.05s |
| beat_005 | scene_004 | analogy | O video_create cria a pasta do vídeo com projeto, input e README. | video_create → videos/<slug>/ | video_create_writes_folder | push_in | whoosh | 5.58s |
| beat_006 | scene_005 | proof | Os subagentes entram em fila: pesquisa, roteiro, fact-check, visual, áudio e QA; claim crítica sem suporte trava. | Pesquisa → Roteiro → Fact-check → Visual → Áudio → QA | run_subagent_queue | orbit_slow | whoosh | 7.91s |
| beat_007 | scene_006 | rule | O pipeline é determinístico: estágios idempotentes por hash de entradas; repetir reaproveita o cache. | meta/state.json · estágios idempotentes | pulse_fifteen_stages | pan_right | click | 6.51s |
| beat_008 | scene_007 | mechanism | O quality gate roda 25 verificações e aprova com 80 ou mais, sem falhas críticas. | Quality gate: 25 checks · score ≥ 80 · zero falhas críticas | pulse_25_checks | pan_right | click | 6.98s |
| beat_009 | scene_008 | payoff | Tudo em arquivos: cada vídeo é uma pasta com fontes, roteiro, áudio e quality gate. | videos/<id>/ · tudo em arquivos | reveal_video_folder_artifacts | push_in | whoosh | 6.98s |
