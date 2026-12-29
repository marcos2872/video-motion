# Pesquisa — O que é um harness de IA e como ele funciona

- Idioma: pt-BR
- Coletado em: 2026-12-29T23:11:06.131Z
- Fontes: 6
- Documentos web: 3
- Modelos 3D candidatos: 1

## Resumo para o roteiro

- **o que e harness** (web-search:auto+fetch): Se você já usou o ChatGPT para programar e depois testou o Codex, Cursor, Claude Code, GitHub Copilot ou Gemini CLI, provavelmente notou uma diferença estranha. O ChatGPT te entreg
- **harness ciclo** (web-search:auto+fetch): Entenda quem decide, quem executa uma ferramenta e como o resultado retorna ao modelo. > Vídeo original: Leo Tech Review. Autoria editorial do curso: Fernanda Kipper. Apoio escrito
- **engenharia de harness** (web-search:auto+fetch): Pontos-chave: 1\. Harness é toda a infraestrutura que envolve um agente de IA para torná-lo confiável em produção. A fórmula consolidada é: \Agent = Modelo + Harness\. 2. A engenha
- **Harness de agente de IA** (wikipedia-api-search): Um harness de agente de IA, também conhecido como andaime de agente ou harness de agente, é a infraestrutura de software em torno de um modelo de linguagem (LM) que permite que ele
- **Warmblood Holandês** (wikipedia-api-search): O Warmblood Holandês é uma raça de cavalo de sangue quente, registrada pela Koninklijk Warmbloed Paardenstamboek Nederland (trad: Cavalo Real de Sangue Quente Studbook dos Países B
- **Kill the Moon** (wikipedia-api-search): "Kill the Moon" (prt: "Matem a Lua") é o sétimo episódio da oitava temporada da série de ficção científica britânica Doctor Who, transmitido originalmente na BBC One em 4 de outubr

## Fontes

### [1] src_001 — o que e harness

- URL: https://www.alura.com.br/artigos/o-que-e-harness
- Autor/Organização: www.alura.com.br
- Acessado em: 2026-12-29
- Licença: reference (comercial: não, atribuição: sim)
- Obtido via: web-search:auto+fetch

> Se você já usou o ChatGPT para programar e depois testou o Codex, Cursor, Claude Code, GitHub Copilot ou Gemini CLI, provavelmente notou uma diferença estranha. O ChatGPT te entrega o código em formato de texto. O Codex abre o arquivo, edita, salva, roda o teste, vê que falhou e edita de novo, sozinho. O modelo em uso no Chat e no Codex pode ser exatamente o mesmo (GPT-5.5, por exemplo). Mas por que a diferença? A resposta tem nome: harness. É o que está em volta do modelo de inteligência artificial e faz tudo o que o modelo sozinho não consegue. Essa virou a palavra de 2026 no mundo dev, assim como "agentes" foi a palavra de 2025. Qual é a diferença entre um modelo e um agente? Antes de falar de harness, vale separar duas coisas que costumam ficar misturadas. Um modelo de linguagem (LLM), como o GPT-5.5 ou o Claude Opus 4.7, é basicamente uma função. Você manda texto, ele faz cálculos e devolve texto. Ponto. Não roda comando, não abre arquivo, não tem memória do que conversou ontem, não acessa a internet sozinho. Se você pedir algo como "liste os arquivos da minha pasta Documentos", o modelo te dá uma resposta plausível baseada no treinamento, mas não lista a sua pasta de verdade. Um agente é diferente. Costumamos dizer que ele é composto por pelo menos três coisas: o cérebro (o LLM que pensa e planeja), as mãos (ferramentas que dão acesso à internet, ao computador, a APIs) e a memória (de curto prazo na sessão atual ou longo prazo entre sessões). Quando você pede para o Codex "arruma esse bug aí", por exemplo, ele abre a pasta, lê seu código, identifica o erro, edita o arquivo, salva, roda o teste, refaz se precisar. Várias ações encadeadas, sem você clicar em nada. Isso acontece por causa do harness em volta. A palavra "harness" em inglês significa arreios ou rédeas. É ela que controla o cérebro (o LLM) como se fosse um cavalo poderoso mas indisciplinado e faz com que ele resolva o problema que você quer. Em outras palavras: o harness é a mistura entre mãos e memória do agente. E o conjunto cérebro + harness é o que chamamos de agente de IA. Visão em ângulo superior por cima do ombro de uma pessoa com cabelos escuros, focando em suas mãos digitando no teclado de um notebook preto sobre uma mesa com estampa geométrica cinza e branca. A tela do notebook está ligada e exibe a interface escura do ChatGPT, mostrando as três colunas padrão de informações organi

### [2] src_002 — harness ciclo

- URL: https://www.kipperacademy.com.br/cursos/llms-agentes/harness-ciclo
- Autor/Organização: www.kipperacademy.com.br
- Acessado em: 2026-12-29
- Licença: reference (comercial: não, atribuição: sim)
- Obtido via: web-search:auto+fetch

> Entenda quem decide, quem executa uma ferramenta e como o resultado retorna ao modelo. > Vídeo original: Leo Tech Review. Autoria editorial do curso: Fernanda Kipper. Apoio escrito: o modelo não executa sozinho a ferramenta Um harness é o programa que envolve a chamada ao modelo e coordena o restante da execução. Ele pode preparar mensagens, disponibilizar ferramentas, validar chamadas, executar código autorizado, registrar resultados e decidir se o ciclo continua. Abrir diagrama em tamanho original Suponha que você peça “some estes valores e salve o resultado”. O modelo pode produzir uma solicitação estruturada para usar uma ferramenta. O harness recebe essa solicitação, verifica se a ferramenta existe e se a chamada está dentro das regras, executa-a e retorna a saída ao modelo. Só então o modelo pode explicar o resultado ou pedir outra ação. O ciclo básico é: 1. O harness envia contexto e ferramentas disponíveis ao modelo. 2. O modelo produz uma resposta final ou uma solicitação de ferramenta. 3. O harness valida e executa a solicitação permitida. 4. O resultado entra no histórico; o modelo continua com esse novo contexto. Disponibilizar uma ferramenta não significa que qualquer pedido será executado. Permissões, validação de argumentos, limites e confirmação humana podem ser decisões do harness. O modelo propõe; o ambiente controla a execução. Cada nova interação também pode aumentar o histórico enviado ao modelo. Por isso, o desenho do ciclo e a gestão de contexto são partes do trabalho de engenharia, não detalhes invisíveis. Pergunta de recuperação: quem faz a chamada externa de fato — o modelo ou o programa que hospeda o modelo? Explique o papel de cada um. Para aprofundar OpenAI: chamadas de função — o ciclo entre modelo, aplicação, ferramenta e retorno do resultado. Anthropic: Building effective agents — observação do ambiente, condições de parada e tratamento de resultados. Material complementar da Fernanda Guia de Claude Code: tools — Use a seção como exemplo concreto do ciclo: o modelo solicita uma ferramenta, o ambiente executa e o resultado entra na próxima decisão. Diferencie solicitação de ferramenta de execução autorizada. Prática guiada O roteiro abaixo pode orientar seu estudo e ser adaptado para um chat de sua escolha. O comando /aprender pertence à proposta de integração da Academy com agentes via MCP, ainda em desenvolvimento; ele não es

### [3] src_003 — engenharia de harness

- URL: https://www.alura.com.br/empresas/artigos/engenharia-de-harness
- Autor/Organização: www.alura.com.br
- Acessado em: 2026-12-29
- Licença: reference (comercial: não, atribuição: sim)
- Obtido via: web-search:auto+fetch

> Pontos-chave: 1\. Harness é toda a infraestrutura que envolve um agente de IA para torná-lo confiável em produção. A fórmula consolidada é: \Agent = Modelo + Harness\. 2. A engenharia de harness organiza-se em dois mecanismos complementares: guias (\feedforward\), que orientam o agente antes de agir, e sensores (feedback), que monitoram e corrigem após a ação. 3\. O harness importa mais do que o modelo: a LangChain saltou do Top 30 para o Top 5 em benchmark internacional sem trocar o modelo, apenas melhorando o harness. A adoção de agentes de IA para desenvolvimento de software deixou de ser uma aposta para o futuro. Atualmente, esses sistemas já são capazes de executar tarefas de forma autônoma a partir de instruções em linguagem natural. Como exemplo, em 2026, a OpenAI construiu uma aplicação de produção com mais de um milhão de linhas de código e zero linhas escritas por mãos humanas. Esse sistema, com restrições, loops de feedback, documentação e linters, é o que a indústria passou a chamar de "harness". E a disciplina que projeta essas aplicações tem um nome: engenharia de harness. Para organizações que já incorporam ferramentas de IA às operações de tecnologia, essa não é uma questão teórica. Nela reside a diferença entre ter um agente que impressiona em demonstrações e falha em produção, e ter um sistema que entrega resultados confiáveis e escaláveis. Para conferir mais informações sobre o que é harness, continue acompanhando este artigo e entenda como esse sistema funciona na prática, e como a sua empresa pode estruturar essa tecnologia em demandas com Inteligência Artificial. Harness: o que é? O termo harness, que em português significa estrutura de suporte, vem do vocabulário equestre: é o conjunto de equipamentos, como rédeas, sela e freio, que direciona um cavalo para a direção escolhida. No contexto de Inteligência Artificial, podemos dizer que o modelo de IA é o cavalo: rápido e poderoso, mas sem saber para onde ir por conta própria. Desse modo, o harness é tudo que faz a IA ser produtiva e confiável para chegar nas respostas corretas. Na prática, a fórmula que a indústria consolidou é: Agent = Modelo + Harness. Ou seja, um agente de IA não é só o modelo de linguagem; é o modelo e mais todo o sistema construído ao redor dele. Em outras palavras, é esse sistema que diz ao agente de Inteligência Artificial o que ele pode fazer, verifica se o resu

### [4] src_004 — Harness de agente de IA

- URL: https://pt.wikipedia.org/wiki/Harness_de_agente_de_IA
- Autor/Organização: Wikipédia
- Acessado em: 2026-12-29
- Licença: CC BY-SA 4.0 (comercial: sim, atribuição: sim)
- Obtido via: wikipedia-api-search

> Um harness de agente de IA, também conhecido como andaime de agente ou harness de agente, é a infraestrutura de software em torno de um modelo de linguagem (LM) que permite que ele opere como um agente de IA. Ele gerencia o uso de ferramentas, memória, persistência de estado, ambientes de execução e ciclos de feedback, em oposição ao raciocínio interno do modelo. O AI Security Institute do Reino Unido descreveu um agente de IA como sendo formado pelo modelo mais o andaime já em 2023. A relação pode ser expressa como agente = modelo + harness .
> Como um LLM de "modelo de base" é uma função probabilística sem estado que mapeia sequências de tokens de entrada para sequências de tokens de saída, o harness é o que faz um agente a partir de um modelo, isto é, uma coisa que interage com ferramentas externas, entradas e saídas de dados não-token (como imagens) e interage com um ambiente de tarefa de forma coerente ao longo de muitas rodadas. Em vez de reler repetidamente uma transcrição cada vez maior dentro da janela de contexto, um harness pode descarregar o registro em um ambiente de software estruturado que gerencia o estado do agente. Um harness mínimo é desnecessário para uma única troca de prompt e resposta, mas se torna importante à medida que as tarefas se tornam de múltiplos passos, orientadas a ferramentas ou de longa duração.
> Harness de agentes populares estão focados no desenvolvimento de software assistido por IA, incluindo o Claude Code da Anthropic, o Codex da OpenAI, o Antigravity do Google DeepMind, o Cursor da SpaceXAI, OpenCode, jcode, CodeAF, OpenHands, Pi, Qwen, DeepSeek, Kimi e GLM e entre outros. 
> Outros harness mais gerais são OpenClaw, Hermes Agent e DeepSeek Harness..

### [5] src_005 — Warmblood Holandês

- URL: https://pt.wikipedia.org/wiki/Warmblood_Holand%C3%AAs
- Autor/Organização: Wikipédia
- Acessado em: 2026-12-29
- Licença: CC BY-SA 4.0 (comercial: sim, atribuição: sim)
- Obtido via: wikipedia-api-search

> O Warmblood Holandês é uma raça de cavalo de sangue quente, registrada pela Koninklijk Warmbloed Paardenstamboek Nederland (trad: Cavalo Real de Sangue Quente Studbook dos Países Baixos (conhecidos pela sigla KWPN)), na qual sendo uma raça competitiva de adestramento e saltos. Ele seria uma mescla dos cavalos da raça Dutch Harness Horse com o Gelderlander, e raças da América do Norte. Através de um programa de desenvolvimento da raça que começou em 1960, o Warmblood Holandês é um das raças mais vitorias em competições.

### [6] src_006 — Kill the Moon

- URL: https://pt.wikipedia.org/wiki/Kill_the_Moon
- Autor/Organização: Wikipédia
- Acessado em: 2026-12-29
- Licença: CC BY-SA 4.0 (comercial: sim, atribuição: sim)
- Obtido via: wikipedia-api-search

> "Kill the Moon" (prt: "Matem a Lua") é o sétimo episódio da oitava temporada da série de ficção científica britânica Doctor Who, transmitido originalmente na BBC One em 4 de outubro de 2014. Foi escrito por Peter Harness e dirigido por Paul Wilmshurst.
> Ambientado em 2049, o episódio mostra a professora Clara (Jenna Coleman), a estudante Courtney Woods (Ellis George) e a astronauta Lundvik (Hermione Norris) enfrentando um dilema moral urgente sobre matar uma criatura gigante sob a superfície da Lua - que é um ovo, dentro do qual a criatura vem crescendo lentamente - ou deixar a criatura chocar, as três sem saber o que acontecerá com as pessoas na Terra.
> O episódio recebeu críticas polarizadas dos avaliadores, embora a atuação de Coleman e a cena climática final entre Clara e o Doutor (Peter Capaldi) tenham recebido elogios universais. Enquanto alguns críticos aclamaram o episódio e o classificaram como o melhor da temporada, outros criticaram a imprecisão científica e o conteúdo temático.

## Modelos 3D pesquisados

| Modelo | Autor | Licença | Uso comercial | Fonte | Link |
|---|---|---|---|---|---|
| Àngela | albertluna | CC Attribution | sim | sketchfab | https://sketchfab.com/3d-models/none-7c2b04715cb44387b78c35bd0b2bbde3 |
