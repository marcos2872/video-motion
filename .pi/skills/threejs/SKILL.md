---
name: threejs-motion
description: Use ao carregar GLB, animar componentes e compor câmera/luzes dentro do Remotion com React Three Fiber, mantendo animação determinística por frame.
---

# Three.js / React Three Fiber

## Quando usar

Cenas 3D ou híbridas que exibem um GLB exportado pelo worker build123d e precisam de animação
sincronizada com a timeline do Remotion.

## Entradas obrigatórias

- GLB versionado em `apps/remotion/public/assets/`.
- Nomes estáveis dos componentes no GLB.
- `MotionSpec` com parâmetros cinemáticos (ex.: `slider_crank` com `crank_radius_mm` e
  `rod_length_mm`).

## Saídas esperadas

- Componente React com `<ThreeCanvas>` do `@remotion/three`.
- Transforms calculados por `useCurrentFrame()`; nenhuma dependência de relógio de parede ou
  `useFrame()`.
- Overlays HTML com leituras técnicas (ângulo, deslocamento) para didática.

## Ferramentas permitidas

- Three.js `0.188.0`, `@react-three/fiber 9.8.2`, `@remotion/three 4.0.552`, React 19.3.1.
- Carregamento por `GLTFLoader` com `delayRender`/`continueRender`.
- Flags Remotion `--gl=swangle` em Chrome headless sem GPU.

## Processo recomendado

1. Carregar GLB com `GLTFLoader`, tratando falha com `cancelRender`.
2. Identificar nós por nome (`scene.getObjectByName`).
3. Calcular cinemática em função pura (`apps/remotion/src/motion/sliderCrank.js`).
4. Aplicar `position`/`rotation` em `useLayoutEffect` a cada frame.
5. Ajustar câmera para o enquadramento vertical 9:16 e luzes direcionais + ambiente.
6. Validar frames de referência (TDC, meio curso, BDC).

## Animação obrigatória

- O componente `motion_id` deve animar as peças que o roteiro explica (ex.: `brushless-rotor-v1`
  gira `rotor`/`magnets`/`shaft`; `piston-cycle-v1` resolve `slider_crank`). Ver
  `.pi/skills/animation/SKILL.md`.

## Critérios de validação

- GLB contém os nós esperados;
- distância entre pino da manivela e pino do pistão permanece igual ao comprimento da biela;
- o mesmo frame gera sempre a mesma imagem;
- preview e vídeo renderizam sem erro de WebGL.

## Erros comuns

- Usar `useFrame` (relógio real) em vez do frame do Remotion.
- Esquecer que o exportador glTF do build123d usa metros e aplica rotação Z-up → Y-up na raiz.
- Câmera perto demais para 9:16 (cortar o modelo nas laterais).
- Não preservar `drawingBuffer` no WebGL headless.

## Exemplo

`apps/remotion/src/scenes/ThreeScene.tsx`.

## Limitações

A câmera é determinística e simples (órbita declarativa); não há física/simulação em tempo real.
