# Direção de cenas (beats) — Como funciona o motor brushless e o ESC

- Estilo visual: mechanical_cutaway
- Beats: 23
- Duração estimada: 123.76s (alvo 120s)

| Beat | Cena | Papel | Narração | Texto em tela | Movimento | Câmera | SFX | Duração |
|---|---|---|---|---|---|---|---|---|
| beat_001 | scene_001 | hook | O motor brushless não tem escovas. | Como funciona o motor brushless e o ESC | snap_reveal | push_in | whoosh | 2.79s |
| beat_002 | scene_001 | mechanism | Então como ele gira? | Então | animate_mechanism | orbit_slow | whoosh | 1.86s |
| beat_003 | scene_001 | mechanism | A resposta está no ESC. | Resposta | animate_mechanism | orbit_slow | whoosh | 2.33s |
| beat_004 | scene_002 | rule | No motor comum, as escovas levam corrente às bobinas enquanto o rotor gira, com contato físico. | Escovas: contato que desgasta | highlight_rule | pan_right | click | 7.44s |
| beat_005 | scene_002 | mechanism | Isso gera atrito e desgaste. | Desgaste · Atrito | animate_mechanism | orbit_slow | whoosh | 2.33s |
| beat_006 | scene_002 | mechanism | O brushless elimina esse contato: a comutação vira eletrônica — e aí entra o ESC. | Eletrônica · Brushless | animate_mechanism | orbit_slow | whoosh | 6.98s |
| beat_007 | scene_003 | mechanism | Duas partes: o estator, parado, com eletroímãs — bobinas que viram ímãs quando a corrente passa. | Estator + rotor | animate_mechanism | orbit_slow | whoosh | 7.44s |
| beat_008 | scene_003 | mechanism | E o rotor, com ímãs permanentes, que gira. | Permanentes · Rotor | animate_mechanism | orbit_slow | whoosh | 3.72s |
| beat_009 | scene_003 | mechanism | Inverter a corrente inverte a polaridade: o eletroímã atrai em vez de repelir. | Polaridade · Eletroímã | animate_mechanism | orbit_slow | whoosh | 6.05s |
| beat_010 | scene_004 | analogy | Energize uma bobina: o ímã do rotor se alinha e para. | Campo magnético girante | split_compare | orbit_slow | pop | 5.12s |
| beat_011 | scene_004 | mechanism | Energize a próxima, depois a seguinte: o campo gira, e os ímãs do rotor correm atrás dele. | Energize · Seguinte | animate_mechanism | orbit_slow | whoosh | 7.91s |
| beat_012 | scene_004 | mechanism | É esse campo girante que o ESC cria. | Girante · Campo | animate_mechanism | orbit_slow | whoosh | 3.72s |
| beat_013 | scene_005 | proof | Para isso, o ESC converte a corrente contínua da bateria em pulsos trifásicos. | 6 MOSFETs = 3 fases | animate_proof | zoom_in | tick | 6.05s |
| beat_014 | scene_005 | mechanism | Seis transistores MOSFET, em três pares, ligam e desligam a energia nos três fios do motor, seguindo a sequência do microcontrolador. | Microcontrolador · Transistores | animate_mechanism | orbit_slow | whoosh | 9.77s |
| beat_015 | scene_006 | rule | Mas o ESC precisa saber onde está o rotor. | Sensorless + PWM | highlight_rule | pan_right | click | 4.19s |
| beat_016 | scene_006 | mechanism | Muitos fazem isso sem sensor: leem a indução na bobina desligada. | Desligada · Indução | animate_mechanism | orbit_slow | whoosh | 5.12s |
| beat_017 | scene_006 | mechanism | E a velocidade? | Velocidade | animate_mechanism | orbit_slow | whoosh | 1.4s |
| beat_018 | scene_006 | mechanism | O sinal do acelerador vira frequência de chaveamento: mais acelerador, mais rápido os MOSFETs trocam. | Acelerador · Chaveamento | animate_mechanism | orbit_slow | whoosh | 6.98s |
| beat_019 | scene_007 | mechanism | O resultado é alta eficiência, menos ruído e vida longa: sem escovas para desgastar, a rotação fica apoiada só nos rolamentos. | Eficiência e aplicações | animate_mechanism | orbit_slow | whoosh | 9.77s |
| beat_020 | scene_007 | mechanism | Por isso estão em drones, aeromodelos, carrinhos, barcos, ventoinhas e ferramentas elétricas. | Aeromodelos · Ferramentas | animate_mechanism | orbit_slow | whoosh | 5.58s |
| beat_021 | scene_008 | payoff | Resumindo: bobinas fixas, ímãs girando, campos que se revezam e um ESC que comanda tudo no ritmo certo. | Resumo | assemble_summary | hold | hit | 8.37s |
| beat_022 | scene_008 | mechanism | O acelerador só pede a velocidade; o ESC decide quando cada fase liga. | Acelerador · Velocidade | animate_mechanism | orbit_slow | whoosh | 6.05s |
| beat_023 | scene_008 | mechanism | Sem escovas, quem comuta é ele. | Escovas · Comuta | animate_mechanism | orbit_slow | whoosh | 2.79s |
