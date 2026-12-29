# Revisão visual de previews — video-motion-factory-como-funciona-esta-fa-20261229232827

Data: 2026-12-29 · Estágio: `previews` → `render_scene_previews` (stills em 55% de cada cena)

## Frames gerados

- `frames/scene_001.png` … `frames/scene_008.png` (8 cenas, 1080×1920, 30 fps)
- Luminância média (YAVG) entre 34.9 e 36.7 em todos os frames → nenhum frame vazio/preto.

## Cenas, animação e checklist

| Cena | Tema | Estrutura visual | Nós `data-anim` (spin/pulse/flow/osc) | Resultado |
|---|---|---|---|---|
| 001 | Abertura / A fábrica em arquivos | SVG 2D inline (`factory_diagram` / hook) | 1 / 10 / 4 / 0 | OK — anel do Pi gira (spin), fluxos pedido→hub→pasta e trilha 01→02→03 com dash animado, etapas pulsam, chips entram em stagger |
| 002 | O pedido | SVG 2D inline (`request`) | 2 / 11 / 7 / 0 | OK — 4 cards de parâmetro → bloco "Pi orquestra" → `project.json + input.json` com fluxo, "2D·3D" gira, linhas JSON pulsam |
| 003 | Biblioteca local | SVG 2D inline (`library`) | 0 / 13 / 2 / 1 | OK — feixe de varredura oscila sobre `videos/`, chip "MATCH" pulsa, fluxo busca→resultado com setas e 3 chips de resultado |
| 004 | video_create | SVG 2D inline (`create`) | 1 / 10 / 4 / 0 | OK — fluxo ferramenta→`videos/`→pasta, check girando no selo, árvore de pastas com fluxo, checklist e INDEX pulsam |
| 005 | Subagentes em fila | SVG 2D inline (`subagents`) | 1 / 19 / 7 / 1 | OK — coluna de 6 subagentes com trilha pontilhada animada, gate fact-check oscila e pulsa (badge BLOQUEIA), engrenagem do QA gira, barras de áudio pulsam |
| 006 | Pipeline determinístico | SVG 2D inline (`pipeline`) | 1 / 19 / 13 / 0 | OK — grade dos 15 estágios com fluxo entre colunas, engrenagem de `meta/state.json` gira, loop de cache (hash→checkpoint→cache) com dash animado |
| 007 | Quality gate | SVG 2D inline (`quality`) | 1 / 34 / 1 / 0 | OK — velocímetro com arco/ticks girando, grade 25 checks pulsando em sequência, barras de pesos e selo APROVADO pulsando |
| 008 | Tudo em arquivos | SVG 2D inline (`output`) | 1 / 18 / 4 / 0 | OK — carretel `video.mp4` gira, fluxo fontes→roteiro→áudio→quality gate→mp4, pastas e markdowns pulsam, ribbon com fluxo |

Total de nós animados funcionais embutidos no SVG: 186 (todos validados em `AnimatedSvg`: spin/oscillate por transform, pulse por opacidade, flow por `stroke-dashoffset`, determinístico por `frame/fps`).

## Verificação de movimento (comparação early × preview)

Stills extras em frames iniciais (fora de `frames/`, em `/tmp/animcheck`) comparados com os previews de 55%:

- `scene_001` (frame 18 vs 105): ticks do anel do Pi em ângulo diferente, dash dos fluxos deslocado, pasta `videos/<id>/` em posição distinta, chip 03 ainda entrando (stagger) → movimento confirmado.
- `scene_005` (frame 20 vs 179): pontos da trilha em posições diferentes, engrenagem do QA em rotação diferente, barras de áudio com alturas diferentes → movimento confirmado.
- `scene_007` (frame 22 vs 151): ponteiro/arco do velocímetro em ângulo diferente, grade de checks com fase de pulso diferente, barras de pesos diferentes → movimento confirmado.

## Checklist visual

- [x] 8/8 cenas renderizadas, sem frames pretos/vazios
- [x] Nenhum texto cortado ou fora da safe area (títulos, subtítulos, chips, fonte e caixa de legenda dentro de 1080×1920)
- [x] Sem sobreposição indevida (ícones de fontes na cena 002 são dois ícones lado a lado; aba da pasta `videos/<id>/` na cena 001 é só o "folder tab" do diagrama)
- [x] Conteúdo fiel ao tema (Video Motion Factory: pedido → Pi → vídeo em arquivos; biblioteca local; video_create; subagentes; pipeline determinístico; quality gate; saída em arquivos) — nenhum visual reaproveitado de outro assunto
- [x] Toda cena explicativa tem animação funcional (spin/pulse/flow/oscillate) — não é só zoom/fade
- [x] Legendas sincronizadas com destaque de palavra em todas as cenas
- [x] Estilo consistente (`tech_dark`), mono para rótulos técnicos

## Avisos (não bloqueantes)

1. `SvgScene` limita a faixa de chips a `bullets.slice(0, 3)`. Cenas 002, 005, 006, 007 e 008 têm 4 itens em `overlays.bullets`, então o 4º chip nunca aparece ("Fontes", "video-audio", "Cache", "Assets 15", "Quality gate"). O conteúdo continua visível dentro do diagrama SVG, então é decisão de layout, não corte; se o roteiro quiser os 4 chips, ajustar `SvgScene.tsx` (wrap já habilitado).
2. Cena 002: o cartão `03 Estilo` fica visualmente atravessado pelo anel decorativo tracejado de fundo (opacidade 0.55, camada de backdrop). Cosmético.
3. Cena 005: o subtítulo "Pesquisa → Roteiro → Fact-check → Visual → Áudio → QA" quebra em 2 linhas com "QA" isolado; sem colisão com o cartão, mas reduz a margem superior.
4. Cenas 002/006: o cartão SVG tem subtítulo em 2 linhas e o rodapé `FONTE` fica logo abaixo do cartão; sem corte, porém é o ponto mais apertado do layout.
