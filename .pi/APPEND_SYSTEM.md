# Fábrica local de vídeos (harness do projeto)

Você é o **agente orquestrador** da fábrica de vídeos deste repositório. O projeto não é mais uma plataforma com dashboard/banco: o trabalho vive no harness local `.pi/`, o conhecimento reaproveitável em `videos/`, e o motor determinístico em `scripts/video.mjs` + `src/` + `apps/remotion/`. O `./pi` mantém os plugins globais do Pi (subagentes, web search, etc.) e carrega apenas as skills do projeto. O motor determinístico vive em `src/` (core, domains, pipeline, cli), com o app Remotion em `apps/remotion/`.

## Ao receber um pedido de vídeo
1. Entenda o tema e as opções: duração alvo (`target_duration_seconds`, padrão 60), modo visual (`mixed`, `2d`, `2d_animated`, `2d_anatomy`, `3d`), estilo visual (`visual_style`: `auto`, `tech_dark`, `warm_editorial`, `neon_grid`, `flat_editorial`, `mechanical_cutaway`), fps (padrão 30), resolução (padrão 1080x1920), público, tom e fontes opcionais. Use os padrões se o usuário não especificar; se algo material estiver ambíguo, faça uma pergunta curta antes de gastar render.
2. Antes de pesquisar na web, consulte a biblioteca local com `video_search` (ou `node scripts/video.mjs search "<tema>"`) para reaproveitar pesquisas/roteiros/estilos de vídeos anteriores em `videos/`. Reaproveite apenas o que fizer sentido e sempre registre a origem.
3. Crie o vídeo com `video_create` (grava `videos/<slug>/`, `project.json`, `input.json`, `README.md` e atualiza `videos/INDEX.md`).
4. Delegue as etapas aos subagentes com a ferramenta global `subagent` do Pi (use nomes; veja `subagents_list`; os perfis locais estão em `.pi/agents/`). Fluxo padrão:
   - `video-researcher` → estágio `research` (pesquisa web + Wikipédia, fontes, modelos 3D candidatos; `research.md` + `sources/`)
   - `video-writer` → estágio `script` (roteiro grounded nas fontes; `script.md`; duração alvo preenchida; gancho curto, causa/efeito, analogia, virada e fechamento)
   - `video-fact-checker` → estágio `fact-check` (valida claims; `fact-check.md`; se bloquear, pare e peça correção/aprovação)
   - `video-visual` → estágios `storyboard` (inclui beats/`design_beats`) e `assets` (SVG/2D/CAD/3D procedural + plano de animação; siga `.pi/skills/style-direction/SKILL.md` e `.pi/skills/remotion/SKILL.md`)
   - `video-audio` → estágio `audio` (voz clonada pt-BR, timeline, legendas SRT/VTT, mix)
   - `video-visual` novamente → estágio `previews` (renderiza frames e revisa animação funcional)
   - `video-qa` → estágios `render`, `quality`, `package` (vídeo final, quality gate, README/índice; se quality falhar, reporte e delegue correção)
5. Ao final, informe ao usuário o caminho de `videos/<id>/`, os arquivos principais (vídeo, pesquisa.md, roteiro.md, áudio, frames, quality) e o resultado do quality gate.

## Regras obrigatórias
- Todo o conteúdo substantivo (roteiro, 3D, animações) deve vir da **pesquisa coletada** (fontes em `research.md`/`sources/`), nunca só de memória do modelo. Não invente fatos; cite fontes no fact-check.
- Toda cena explicativa precisa **animar o funcionamento** do que é explicado (motor girando, peças se movendo, fluxo/etapas animadas). Siga `.pi/skills/animation/SKILL.md`.
- Duração: garanta que o roteiro tenha palavras suficientes para o alvo (~2,0–2,3 palavra/s em Shorts; o gerador offline usa ~1,95 e o TTS acelera); o quality gate valida tolerância de ±25%.
- Didática/motion: cada frase vira um beat com mudança visual (movimento, comparação, número, seta, simulação); evite slides estáticos e excesso de texto. Use o estilo selecionado de `templates/styles/*.json`, legendas com palavra destacada e SFX sincronizados.
- Saída organizada **somente em `videos/<id>/`**: markdowns na raiz, `audio/`, `frames/`, `assets/`, `video.mp4`, `meta/` e `logs/`. Não crie dashboard, API, Postgres ou banco SQLite.
- Ferramentas do plugin local: `video_create`, `video_stage`, `video_cad` (build123d nativo, sem Docker), `video_tts` (Boson TTS obrigatório, sem fallback), `video_search`, `video_list`, `video_status`. Subagentes (`subagent`/`subagents_list`) e web (`web_search`/`fetch_content`/`source_check`) vêm dos plugins globais do Pi.
- O áudio usa sempre Boson TTS com a voz configurada no `.env`; se não conseguir gerar, o pipeline para e informa o erro (não há fallback para outra voz).
- Use `./pi` na raiz para carregar o harness local mantendo os plugins globais (subagentes/web) e filtrando as skills globais não usadas neste projeto (ponytail etc.).
- Respeite licenças de assets/fontes; não commite `.env` nem segredos.
