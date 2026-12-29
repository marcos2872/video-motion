# Roteiro — Como funciona a injeção eletrônica

- Projeto: como-funciona-a-injecao-eletronica-20261228215853
- Idioma: pt-BR
- Duração alvo: 60s
- Duração estimada: 63.76s
- Gerado por: editorial_curated

## 1. Abertura (hook)

- ID: sec_001
- Texto em tela: Como funciona a injeção eletrônica
- Duração estimada: 6.11s
- Claims: nenhum
- Bullets: nenhum

### Narração

A cada volta, seu carro decide quanto combustível injetar. Vamos ver como.

## 2. Sensores e ECU (explanation)

- ID: sec_002
- Texto em tela: Sensores → ECU → Atuadores
- Duração estimada: 7.07s
- Claims: claim_001, claim_002, claim_003
- Bullets: Sensores · Central eletrônica (ECU) · Microprocessador

### Narração

Sensores enviam sinais elétricos à central eletrônica, a ECU. O microprocessador comanda os atuadores.

## 3. O pulso do bico injetor (explanation)

- ID: sec_003
- Texto em tela: Largura de pulso
- Duração estimada: 12.78s
- Claims: claim_004, claim_005, claim_006, claim_007
- Bullets: Bico injetor solenoide · Tempo de injeção · 5 a 15 ms

### Narração

O bico injetor é um solenoide que abre com o comando elétrico. O tempo em que fica aberto, a largura de pulso, define quanto combustível entra.

## 4. A mistura ar-combustível (explanation)

- ID: sec_004
- Texto em tela: Mistura ar-combustível
- Duração estimada: 9.45s
- Claims: claim_008, claim_009, claim_010, claim_020
- Bullets: 14,7:1 ar/gasolina · Mistura estequiométrica · Lambda = 1

### Narração

A mistura ideal é a estequiométrica: 14,7 partes de ar para 1 de gasolina — lambda igual a 1.

## 5. Sonda lambda e catalisador (explanation)

- ID: sec_005
- Texto em tela: Malha fechada
- Duração estimada: 11.83s
- Claims: claim_012, claim_013, claim_014, claim_021, claim_011, claim_015
- Bullets: Sonda lambda · Correção do pulso · Catalisador de 3 vias

### Narração

A sonda lambda mede o oxigênio no escape, e a ECU corrige a injeção em malha fechada. Só então o catalisador converte os poluentes.

## 6. Injeção indireta e direta (explanation)

- ID: sec_006
- Texto em tela: Indireta × Direta
- Duração estimada: 10.88s
- Claims: claim_017, claim_016, claim_018, claim_019
- Bullets: Indireta: antes da válvula · Direta: na câmara · Alta pressão

### Narração

Na injeção indireta, o combustível é borrifado antes da válvula de admissão. Na direta, é injetado a alta pressão dentro da câmara.

## 7. Resumo (conclusion)

- ID: sec_007
- Texto em tela: Recapitulando
- Duração estimada: 5.64s
- Claims: nenhum
- Bullets: Sensores → ECU · Largura de pulso · Mistura ideal + catalisador

### Narração

Sensores, ECU e bico trabalham juntos: mistura ideal e catalisador eficiente.

## Claims

| Claim | Texto | Fontes |
|---|---|---|
| claim_001 | Os sensores do sistema de injeção eletrônica monitoram diferentes condições de funcionamento do motor e do veículo e enviam essas informações, na forma de sinais elétricos, para a central eletrônica (ECU). | src_006 |
| claim_002 | O microprocessador usa esses dados para determinar a condição do motor e gerar sinais de comando amplificados que chegam aos atuadores. | src_003 |
| claim_003 | Em sistemas de injeção eletrônica Bosch Motronic, o gerenciamento eletrônico do motor fica reunido em uma única unidade de controle (ECU), que controla a ignição e a injeção de combustível e comanda os atuadores do motor de ignição por centelha. | src_003 |
| claim_004 | Nos sistemas de injeção eletrônica de combustível para motores a gasolina, os bicos injetores são solenoides que se abrem quando recebem um comando elétrico. | src_004 |
| claim_005 | A quantidade de combustível é determinada pelo tempo de injeção (largura de pulso): a duração básica vem do sinal de carga e da constante do bico, com correções de tensão da bateria, pós-partida, aquecimento, transição e controle lambda. | src_003 |
| claim_006 | Os injetores são pulsados em liga-desliga para controlar o volume de combustível: quanto mais tempo ficam abertos, maior a quantidade de combustível injetada no coletor de admissão ou no duto de admissão. | src_004 |
| claim_007 | Os injetores nunca operam com ciclo de trabalho de 100%; o tempo de “ligado” é chamado de largura de pulso (pulse width), e esse tempo costuma ficar na faixa de 5 a 15 milissegundos. | src_004 |
| claim_008 | No caso de motores ciclo Otto a gasolina, esta mistura é de 14,7 partes de ar para 1 parte de gasolina. | src_001 |
| claim_009 | Para realizar a queima completa de combustível, a fim de manter a eficiência do motor o mais alta possível e assim ajudar a reduzir o consumo de combustível, precisamos misturar ar e combustível em quantidades ideais, o que se conhece como “Mistura Estequiométrica”. | src_001 |
| claim_010 | A unidade de controle do motor usa as informações do sensor lambda para regular a mistura de modo que seja o mais estequiométrica possível (relação ar-combustível de lambda = 1). | src_005 |
| claim_011 | Só então o catalisador de três vias pode converter eficientemente todos os poluentes. | src_005 |
| claim_012 | O sensor de oxigênio, popularmente conhecido como sonda lambda, monitora a presença de oxigênio nos gases de escape; a informação é enviada para a central eletrônica e utilizada no gerenciamento da relação ar-combustível. | src_006 |
| claim_013 | O controle lambda em malha fechada usa uma sonda de oxigênio no escapamento antes do conversor catalítico de três vias, que transforma CO, HC e NOx em H2O, CO2 e N2. | src_003 |
| claim_014 | A ECU então alonga ou encurta o tempo de injeção para manter a mistura oscilando próxima de λ = 1; sensores antes e depois do catalisador monitoram o conversor. | src_003 |
| claim_015 | O conversor catalítico (catalisador) de três vias controlado converte os gases de escape/emissões brutas, como NOx, CO e hidrocarbonetos, em CO₂, água e nitrogênio a partir de uma determinada temperatura. | src_005 |
| claim_016 | Na injeção multiponto (port injection), cada cilindro recebe um bico que borrifa uma névoa fina de combustível no coletor de admissão, logo acima da válvula de admissão, onde o combustível evapora e se mistura ao ar antes de entrar no cilindro. | src_004 |
| claim_017 | Na injeção indireta (manifold injection), o ar e o combustível se misturam fora da câmara de combustão; na injeção multiponto (port injection), o combustível é injetado nos dutos de admissão logo antes da válvula de admissão de cada cilindro. | src_007 |
| claim_018 | Na injeção direta, o combustível é injetado dentro da câmara de combustão principal de cada cilindro; como o ar e o combustível só se misturam dentro da câmara, apenas ar é aspirado durante o curso de admissão. | src_007 |
| claim_019 | A injeção direta de gasolina (GDI) pulveriza combustível a alta pressão, de 8.000 a 13.000 kPa (1.200 a 1.950 psi), diretamente na câmara de combustão, quando o pistão se aproxima do ponto morto superior da compressão; a combinação com bicos de alta pressão e vórtice permite que o motor opere com mistura bem mais pobre que a injeção indireta. | src_004 |
| claim_020 | Em outras palavras, a injeção eletrônica consegue adaptar a mistura de ar e combustível adequada para cada etapa ou ciclo de rotação do motor. | src_002 |
| claim_021 | Misturas pobres (λ > 1) geram cerca de 100 mV na sonda, e misturas ricas (λ < 1), cerca de 800 mV; em λ = 1 a tensão salta abruptamente. | src_003 |
