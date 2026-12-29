# Storyboard — Como funciona o motor brushless e o ESC

- Modo visual: 3d
- Tipo visual detectado: brushless
- Mecanismo dedicado: sim
- Cenas: 8

## 1. scene_001 — Abertura

- Estratégia: motion_graphics · router score 0.879 (flow_preferred)
- Asset plan: motion_graphics
- Motion: n/d
- Objetivo: Apresentar o tema: Como funciona o motor brushless e o ESC
- Overlays: title
- Narração: O motor brushless não tem escovas. Então como ele gira? A resposta está no ESC.

## 2. scene_002 — Escovas x comutação eletrônica

- Estratégia: cad_3d · router score 0.751 (mandatory_geometry)
- Asset plan: cad / brushless_motor (asset_brushless_rig)
- Motion: brushless-rotor-v1
- Objetivo: Explicar: Escovas: contato que desgasta
- Overlays: title, bullets, source
- Narração: No motor comum, as escovas levam corrente às bobinas enquanto o rotor gira, com contato físico. Isso gera atrito e desgaste. O brushless elimina esse contato: a comutação vira eletrônica — e aí entra o ESC.

```json
{
  "rotor": {
    "type": "rotation",
    "axis": "z",
    "start_degrees": 180,
    "end_degrees": 900
  },
  "magnets": {
    "type": "rotation",
    "axis": "z",
    "start_degrees": 180,
    "end_degrees": 900
  },
  "shaft": {
    "type": "rotation",
    "axis": "z",
    "start_degrees": 180,
    "end_degrees": 900
  },
  "stator_core": {
    "type": "static"
  }
}
```

## 3. scene_003 — Estator e rotor

- Estratégia: cad_3d · router score 0.751 (mandatory_geometry)
- Asset plan: cad / brushless_motor (asset_brushless_rig)
- Motion: brushless-rotor-v1
- Objetivo: Explicar: Estator + rotor
- Overlays: title, bullets, source
- Narração: Duas partes: o estator, parado, com eletroímãs — bobinas que viram ímãs quando a corrente passa. E o rotor, com ímãs permanentes, que gira. Inverter a corrente inverte a polaridade: o eletroímã atrai em vez de repelir.

```json
{
  "rotor": {
    "type": "rotation",
    "axis": "z",
    "start_degrees": 360,
    "end_degrees": 1080
  },
  "magnets": {
    "type": "rotation",
    "axis": "z",
    "start_degrees": 360,
    "end_degrees": 1080
  },
  "shaft": {
    "type": "rotation",
    "axis": "z",
    "start_degrees": 360,
    "end_degrees": 1080
  },
  "stator_core": {
    "type": "static"
  }
}
```

## 4. scene_004 — Campo girante

- Estratégia: cad_3d · router score 0.751 (mandatory_geometry)
- Asset plan: cad / brushless_motor (asset_brushless_rig)
- Motion: brushless-rotor-v1
- Objetivo: Explicar: Campo magnético girante
- Overlays: title, bullets, source
- Narração: Energize uma bobina: o ímã do rotor se alinha e para. Energize a próxima, depois a seguinte: o campo gira, e os ímãs do rotor correm atrás dele. É esse campo girante que o ESC cria.

```json
{
  "rotor": {
    "type": "rotation",
    "axis": "z",
    "start_degrees": 540,
    "end_degrees": 1260
  },
  "magnets": {
    "type": "rotation",
    "axis": "z",
    "start_degrees": 540,
    "end_degrees": 1260
  },
  "shaft": {
    "type": "rotation",
    "axis": "z",
    "start_degrees": 540,
    "end_degrees": 1260
  },
  "stator_core": {
    "type": "static"
  }
}
```

## 5. scene_005 — A ponte trifásica

- Estratégia: cad_3d · router score 0.751 (mandatory_geometry)
- Asset plan: cad / brushless_motor (asset_brushless_rig)
- Motion: brushless-rotor-v1
- Objetivo: Explicar: 6 MOSFETs = 3 fases
- Overlays: title, bullets, source
- Narração: Para isso, o ESC converte a corrente contínua da bateria em pulsos trifásicos. Seis transistores MOSFET, em três pares, ligam e desligam a energia nos três fios do motor, seguindo a sequência do microcontrolador.

```json
{
  "rotor": {
    "type": "rotation",
    "axis": "z",
    "start_degrees": 720,
    "end_degrees": 1440
  },
  "magnets": {
    "type": "rotation",
    "axis": "z",
    "start_degrees": 720,
    "end_degrees": 1440
  },
  "shaft": {
    "type": "rotation",
    "axis": "z",
    "start_degrees": 720,
    "end_degrees": 1440
  },
  "stator_core": {
    "type": "static"
  }
}
```

## 6. scene_006 — Posição e velocidade

- Estratégia: cad_3d · router score 0.751 (mandatory_geometry)
- Asset plan: cad / brushless_motor (asset_brushless_rig)
- Motion: brushless-rotor-v1
- Objetivo: Explicar: Sensorless + PWM
- Overlays: title, bullets, source
- Narração: Mas o ESC precisa saber onde está o rotor. Muitos fazem isso sem sensor: leem a indução na bobina desligada. E a velocidade? O sinal do acelerador vira frequência de chaveamento: mais acelerador, mais rápido os MOSFETs trocam.

```json
{
  "rotor": {
    "type": "rotation",
    "axis": "z",
    "start_degrees": 900,
    "end_degrees": 1620
  },
  "magnets": {
    "type": "rotation",
    "axis": "z",
    "start_degrees": 900,
    "end_degrees": 1620
  },
  "shaft": {
    "type": "rotation",
    "axis": "z",
    "start_degrees": 900,
    "end_degrees": 1620
  },
  "stator_core": {
    "type": "static"
  }
}
```

## 7. scene_007 — Por que importa

- Estratégia: cad_3d · router score 0.751 (mandatory_geometry)
- Asset plan: cad / brushless_motor (asset_brushless_rig)
- Motion: brushless-rotor-v1
- Objetivo: Explicar: Eficiência e aplicações
- Overlays: title, bullets, source
- Narração: O resultado é alta eficiência, menos ruído e vida longa: sem escovas para desgastar, a rotação fica apoiada só nos rolamentos. Por isso estão em drones, aeromodelos, carrinhos, barcos, ventoinhas e ferramentas elétricas.

```json
{
  "rotor": {
    "type": "rotation",
    "axis": "z",
    "start_degrees": 1080,
    "end_degrees": 1800
  },
  "magnets": {
    "type": "rotation",
    "axis": "z",
    "start_degrees": 1080,
    "end_degrees": 1800
  },
  "shaft": {
    "type": "rotation",
    "axis": "z",
    "start_degrees": 1080,
    "end_degrees": 1800
  },
  "stator_core": {
    "type": "static"
  }
}
```

## 8. scene_008 — Resumo

- Estratégia: motion_graphics · router score 0.879 (flow_preferred)
- Asset plan: motion_graphics
- Motion: n/d
- Objetivo: Consolidar os pontos principais
- Overlays: title, bullets
- Narração: Resumindo: bobinas fixas, ímãs girando, campos que se revezam e um ESC que comanda tudo no ritmo certo. O acelerador só pede a velocidade; o ESC decide quando cada fase liga. Sem escovas, quem comuta é ele.

## Decisões do Asset Router

| Cena | Estratégia | Score | Razão |
|---|---|---|---|
| scene_001 | motion_graphics | 0.879 | Restrição obrigatória aplicada (flow_preferred); estratégia escolhida por pontuação ponderada entre as permitidas. |
| scene_002 | cad_3d | 0.751 | Restrição obrigatória aplicada (mandatory_geometry); estratégia escolhida por pontuação ponderada entre as permitidas. |
| scene_003 | cad_3d | 0.751 | Restrição obrigatória aplicada (mandatory_geometry); estratégia escolhida por pontuação ponderada entre as permitidas. |
| scene_004 | cad_3d | 0.751 | Restrição obrigatória aplicada (mandatory_geometry); estratégia escolhida por pontuação ponderada entre as permitidas. |
| scene_005 | cad_3d | 0.751 | Restrição obrigatória aplicada (mandatory_geometry); estratégia escolhida por pontuação ponderada entre as permitidas. |
| scene_006 | cad_3d | 0.751 | Restrição obrigatória aplicada (mandatory_geometry); estratégia escolhida por pontuação ponderada entre as permitidas. |
| scene_007 | cad_3d | 0.751 | Restrição obrigatória aplicada (mandatory_geometry); estratégia escolhida por pontuação ponderada entre as permitidas. |
| scene_008 | motion_graphics | 0.879 | Restrição obrigatória aplicada (flow_preferred); estratégia escolhida por pontuação ponderada entre as permitidas. |
