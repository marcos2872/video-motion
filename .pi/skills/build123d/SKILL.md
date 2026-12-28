---
name: build123d-cad
description: Use ao criar ou alterar modelos CAD paramétricos da fábrica de vídeos com build123d, incluindo o worker isolado que recebe CADSpec e exporta STEP/GLB com relatório de validação.
---

# build123d (worker CAD)

## Quando usar

Quando uma cena precisa de geometria mecânica precisa, montagem/desmontagem, corte de carcaça ou
comparação dimensional em 3D — normalmente `visual_strategy: cad_3d` ou `hybrid_svg_3d`.

## Entradas obrigatórias

- `CADSpec` (`cad_id`, `units: "mm"`, `parameters`, `components` e `exports` `step`/`glb`).
- Parâmetros geométricos explícitos (raio da manivela, comprimento da biela, diâmetro do cilindro,
  etc.).

## Saídas esperadas

- `piston_rig.step` (ISO-10303-21) e `piston_rig.glb` (glTF 2.0 binário) em `assets/cad/`.
- `report.json` com bounding boxes, volumes, áreas, nós do GLB, parâmetros e flags de validação.
- Componentes animáveis separados e nomeados de forma estável (`crankshaft`, `connecting_rod`,
  `piston`).

## Ferramentas permitidas

- Execução nativa de `src/domains/assets/cad/build_model.py` via venv local `.venv` (criado/instalado automaticamente por `src/domains/assets/cad/runner.mjs` com `requirements.txt`: `build123d==0.15.0`). Sem Docker/Podman.
- `src/domains/assets/cad/build_model.py` e biblioteca `build123d==0.15.0`.
- Sem shell irrestrito para o agente e sem rede no worker.

## Processo recomendado

1. Validar o `CADSpec` contra o schema/contrato.
2. Construir peças em origens locais (pivôs) e locais de repouso determinísticos.
3. Atribuir `label` estável e `color` a cada componente; exportar STEP e GLB binário.
4. Revalidar STEP/GLB após a exportação (magic, nomes de nós, geometria não vazia).
5. Persistir metadados/proveniência e hashes SHA-256.
6. Animar fora do CAD, via `MotionSpec` + R3F.

## Critérios de validação

- `geometry_valid`, `step_valid`, `glb_valid`, `expected_components_present`;
- bounding box plausível; peças animáveis separadas;
- `units: mm`; GLB carrega no Three.js.

## Erros comuns

- Esquecer a ordem `Rot(...) * shape` antes de transladar (translada a rotação junto).
- Bloqueio de furos/bore ao adicionar flanges depois de cortar o interior.
- Sobreposição de peças móveis no mesmo plano Z (criar colisão visual); offset explícito.
- Depender de `libgl1` ausente na imagem (quebra importação do OCP).
- Exportar STL como formato principal de vídeo (perde materiais/nomes).

## Exemplo

`src/domains/assets/cad/build_model.py` + `videos/demo-full/cad-spec.json`.

## Limitações

Modelo didático, não certificado para fabricação; validação cinemática fica no `MotionSpec`/R3F.
