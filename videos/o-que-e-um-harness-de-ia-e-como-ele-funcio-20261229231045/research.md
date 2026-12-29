# Pesquisa — O que é um harness de IA e como ele funciona

- Idioma: pt-BR
- Coletado em: 2026-12-29T23:11:06.131Z
- Fontes: 8
- Documentos web: 7
- Modelos 3D candidatos: 0

## Resumo para o roteiro

- **Harness: o que é, como funciona e por que virou a palavra de 2026** (web-search:auto+fetch (curadoria subagente research)): Se você já usou o ChatGPT para programar e depois testou o Codex, Cursor, Claude Code, GitHub Copilot ou Gemini CLI, provavelmente notou uma diferença estranha. O ChatGPT te entreg
- **Como funciona o harness de um agente?** (web-search:auto+fetch (curadoria subagente research)): Entenda quem decide, quem executa uma ferramenta e como o resultado retorna ao modelo. [...] Um harness é o programa que envolve a chamada ao modelo e coordena o restante da execuç
- **Engenharia de harness: o que é e para que serve** (web-search:auto+fetch (curadoria subagente research)): Pontos-chave: 1. Harness é toda a infraestrutura que envolve um agente de IA para torná-lo confiável em produção. A fórmula consolidada é: Agent = Modelo + Harness. 2. A engenharia
- **Harness de agente de IA** (wikipedia-api-search (curadoria subagente research)): Um harness de agente de IA, também conhecido como andaime de agente ou harness de agente, é a infraestrutura de software em torno de um modelo de linguagem (LM) que permite que ele
- **Harness e loop — as duas camadas de um agente** (web_search+fetch_content (curadoria subagente research)): O agente não é só o modelo. O modelo raciocina. O harness é tudo que ele pode tocar: ferramentas, sandbox, permissão, a forma do erro. O loop é o que acontece entre uma chamada e a
- **Engenharia do arnês: o agente é o modelo mais o que o rodeia** (web_search+fetch_content (curadoria subagente research)): O resto é o arnês: os prompts, as ferramentas, as políticas de contexto, os hooks, os sandboxes, os subagentes, os ciclos de feedback e os caminhos de recuperação. A tese de Osmani

## Fontes

### [1] src_001 — Harness: o que é, como funciona e por que virou a palavra de 2026

- URL: https://www.alura.com.br/artigos/o-que-e-harness
- Autor/Organização: Alura (Fabrício Carraro)
- Acessado em: 2026-12-29
- Licença: reference (comercial: não, atribuição: sim)
- Obtido via: web-search:auto+fetch (curadoria subagente research)

> Se você já usou o ChatGPT para programar e depois testou o Codex, Cursor, Claude Code, GitHub Copilot ou Gemini CLI, provavelmente notou uma diferença estranha. O ChatGPT te entrega o código em formato de texto. O Codex abre o arquivo, edita, salva, roda o teste, vê que falhou e edita de novo, sozinho. O modelo em uso no Chat e no Codex pode ser exatamente o mesmo (GPT-5.5, por exemplo). Mas por que a diferença? A resposta tem nome: harness. É o que está em volta do modelo de inteligência artificial e faz tudo o que o modelo sozinho não consegue. [...] Um modelo de linguagem (LLM), como o GPT-5.5 ou o Claude Opus 4.7, é basicamente uma função. Você manda texto, ele faz cálculos e devolve texto. Ponto. Não roda comando, não abre arquivo, não tem memória do que conversou ontem, não acessa a internet sozinho. [...] Um agente é diferente. Costumamos dizer que ele é composto por pelo menos três coisas: o cérebro (o LLM que pensa e planeja), as mãos (ferramentas que dão acesso à internet, ao computador, a APIs) e a memória (de curto prazo na sessão atual ou longo prazo entre sessões). [...] A palavra "harness" em inglês significa arreios ou rédeas. É ela que controla o cérebro (o LLM) como se fosse um cavalo poderoso mas indisciplinado e faz com que ele resolva o problema que você quer. [...] Cada vez que você pede algo ao Codex ou ao Claude Code, o harness executa, mais ou menos, sete etapas: Montar o contexto: juntar sua mensagem com instruções de sistema, histórico relevante e empacotar para a API entender. [...] Receber a resposta em streaming [...] Identificar pedidos de ação: frequentemente a resposta do modelo é um pedido do tipo "rode esse comando" ou "leia esse arquivo". O harness reconhece e parseia os argumentos. Executar a ação com segurança: rodar comandos arbitrários é perigoso, então passa por sandbox e, quando necessário, por aprovação do usuário. Devolver o resultado ao modelo: a saída do comando ou o conteúdo do arquivo vira input para o próximo round de raciocínio. Repetir o ciclo: cada ação pode disparar novas rodadas. O harness mantém o loop rodando sem entrar em loop infinito. Persistir tudo: a sessão fica salva para você fechar o terminal hoje e continuar amanhã. [...] A solução do Codex é o sandbox: um container pequenininho, descartável, onde os comandos rodam isolados. Dentro do sandbox, o comando pensa que está rodando no seu computador, mas só consegue mexer no que você autorizou.

### [2] src_002 — Como funciona o harness de um agente?

- URL: https://www.kipperacademy.com.br/cursos/llms-agentes/harness-ciclo
- Autor/Organização: Kipper Academy (Fernanda Kipper)
- Acessado em: 2026-12-29
- Licença: reference (comercial: não, atribuição: sim)
- Obtido via: web-search:auto+fetch (curadoria subagente research)

> Entenda quem decide, quem executa uma ferramenta e como o resultado retorna ao modelo. [...] Um harness é o programa que envolve a chamada ao modelo e coordena o restante da execução. Ele pode preparar mensagens, disponibilizar ferramentas, validar chamadas, executar código autorizado, registrar resultados e decidir se o ciclo continua. [...] Suponha que você peça “some estes valores e salve o resultado”. O modelo pode produzir uma solicitação estruturada para usar uma ferramenta. O harness recebe essa solicitação, verifica se a ferramenta existe e se a chamada está dentro das regras, executa-a e retorna a saída ao modelo. Só então o modelo pode explicar o resultado ou pedir outra ação. O ciclo básico é: 1. O harness envia contexto e ferramentas disponíveis ao modelo. 2. O modelo produz uma resposta final ou uma solicitação de ferramenta. 3. O harness valida e executa a solicitação permitida. 4. O resultado entra no histórico; o modelo continua com esse novo contexto. Disponibilizar uma ferramenta não significa que qualquer pedido será executado. Permissões, validação de argumentos, limites e confirmação humana podem ser decisões do harness. O modelo propõe; o ambiente controla a execução. Cada nova interação também pode aumentar o histórico enviado ao modelo. Por isso, o desenho do ciclo e a gestão de contexto são partes do trabalho de engenharia, não detalhes invisíveis.

### [3] src_003 — Engenharia de harness: o que é e para que serve

- URL: https://www.alura.com.br/empresas/artigos/engenharia-de-harness
- Autor/Organização: Alura para Empresas (Athena Bastos)
- Acessado em: 2026-12-29
- Licença: reference (comercial: não, atribuição: sim)
- Obtido via: web-search:auto+fetch (curadoria subagente research)

> Pontos-chave: 1. Harness é toda a infraestrutura que envolve um agente de IA para torná-lo confiável em produção. A fórmula consolidada é: Agent = Modelo + Harness. 2. A engenharia de harness organiza-se em dois mecanismos complementares: guias (feedforward), que orientam o agente antes de agir, e sensores (feedback), que monitoram e corrigem após a ação. 3. O harness importa mais do que o modelo: a LangChain saltou do Top 30 para o Top 5 em benchmark internacional sem trocar o modelo, apenas melhorando o harness. [...] Esse sistema, com restrições, loops de feedback, documentação e linters, é o que a indústria passou a chamar de "harness". [...] O termo harness, que em português significa estrutura de suporte, vem do vocabulário equestre: é o conjunto de equipamentos, como rédeas, sela e freio, que direciona um cavalo para a direção escolhida. No contexto de Inteligência Artificial, podemos dizer que o modelo de IA é o cavalo: rápido e poderoso, mas sem saber para onde ir por conta própria. [...] Em outras palavras, é esse sistema que diz ao agente de Inteligência Artificial o que ele pode fazer, verifica se o resultado está correto e corrige o curso quando algo sai errado. [...] Os guias são mecanismos que antecipam o comportamento do agente e buscam orientá-lo antes de ele agir. [...] Os sensores observam após o agente agir e ajudam o sistema a se autocorrigir. São especialmente eficazes quando produzem sinais otimizados para consumo por modelos de linguagem, por exemplo, em mensagens customizadas de linter que já incluem instruções de correção. [...] Computacionais: determinísticos e rápidos, executados pela CPU, como testes, linters e verificadores de tipos. Resultados confiáveis em milissegundos.

### [4] src_004 — Harness de agente de IA

- URL: https://pt.wikipedia.org/wiki/Harness_de_agente_de_IA
- Autor/Organização: Wikipédia (colaboradores)
- Acessado em: 2026-12-29
- Licença: CC BY-SA 4.0 (comercial: sim, atribuição: sim)
- Obtido via: wikipedia-api-search (curadoria subagente research)

> Um harness de agente de IA, também conhecido como andaime de agente ou harness de agente, é a infraestrutura de software em torno de um modelo de linguagem (LM) que permite que ele opere como um agente de IA. Ele gerencia o uso de ferramentas, memória, persistência de estado, ambientes de execução e ciclos de feedback, em oposição ao raciocínio interno do modelo. O AI Security Institute do Reino Unido descreveu um agente de IA como sendo formado pelo modelo mais o andaime já em 2023. A relação pode ser expressa como agente = modelo + harness. Como um LLM de "modelo de base" é uma função probabilística sem estado que mapeia sequências de tokens de entrada para sequências de tokens de saída, o harness é o que faz um agente a partir de um modelo, isto é, uma coisa que interage com ferramentas externas, entradas e saídas de dados não-token (como imagens) e interage com um ambiente de tarefa de forma coerente ao longo de muitas rodadas. [...] Um harness mínimo é desnecessário para uma única troca de prompt e resposta, mas se torna importante à medida que as tarefas se tornam de múltiplos passos, orientadas a ferramentas ou de longa duração. Harness de agentes populares estão focados no desenvolvimento de software assistido por IA, incluindo o Claude Code da Anthropic, o Codex da OpenAI [...].

### [5] src_005 — Harness e loop — as duas camadas de um agente

- URL: https://bassi.engineer/agent-harness/
- Autor/Organização: André Bassi
- Acessado em: 2026-12-29
- Licença: reference (comercial: não, atribuição: sim)
- Obtido via: web_search+fetch_content (curadoria subagente research)

> O agente não é só o modelo. O modelo raciocina. O harness é tudo que ele pode tocar: ferramentas, sandbox, permissão, a forma do erro. O loop é o que acontece entre uma chamada e a próxima — o que dispara, o que verifica, o que faz parar. Trocar de modelo muda pouco. Trocar essas duas muda o produto. [...] Harness — O que o agente consegue fazer? As ferramentas que existem — e como estão descritas. Ferramenta mal descrita é capacidade que nunca vai ser usada direito. O sandbox: sistema de arquivos, rede, limite de recurso. Permissão e aprovação — o que roda sozinho, o que espera gente, o que é recusado na hora. O que sobrevive a um reinício, e o que a compactação de contexto pode jogar fora. A forma do erro: uma ferramenta que falhou devolve algo estruturado, ou um stack trace opaco? [...] Loop — O que ele faz, e quando para? O que é uma iteração: planejar, agir, criticar, verificar. O que dispara a próxima — teste vermelho, veredicto, relógio, resposta humana. O critério de pronto. "Está bom" não é critério; "os testes passam e a cobertura não caiu" é. O que fazer quando falha: repetir igual, repetir diferente, voltar atrás ou parar. O teto de iterações e o detector de não-progresso.

### [6] src_006 — Engenharia do arnês: o agente é o modelo mais o que o rodeia

- URL: https://www.maximofn.com/pt-br/harness-engineering/
- Autor/Organização: MaximoFN (síntese de Addy Osmani)
- Acessado em: 2026-12-29
- Licença: reference (comercial: não, atribuição: sim)
- Obtido via: web_search+fetch_content (curadoria subagente research)

> O resto é o arnês: os prompts, as ferramentas, as políticas de contexto, os hooks, os sandboxes, os subagentes, os ciclos de feedback e os caminhos de recuperação. A tese de Osmani é que um modelo decente com um ótimo arnês vence um modelo excelente com um arnês ruim. [...] Em concreto, cabem nele: Prompts: o prompt de sistema, CLAUDE.md, AGENTS.md, os arquivos de skills e os prompts dos subagentes. Ferramentas: as ferramentas, as skills e os servidores MCP, com suas descrições. Infraestrutura incluída: sistema de arquivos, sandbox e navegador. [...] Hooks e middleware para o que é determinístico: compactação, continuação e verificações de lint. Observabilidade: logs, traces e medição de custo e latência. [...] O loop principal é do tipo ReAct: o modelo raciocina, age com uma chamada de ferramenta, observa e repete. [...] Sandboxes: O bash só serve se rodar em um lugar seguro. Executar no seu notebook código gerado por um agente é arriscado, e um único ambiente local não escala para muitos agentes em paralelo. O sandbox permite listas de comandos permitidos, isolamento de rede e ambientes criados e destruídos por tarefa. Um bom sandbox traz linguagens e pacotes instalados, Git, CLIs de testes e um navegador headless: é o que deixa o agente observar o próprio trabalho e se verificar. [...] Os hooks separam «eu disse ao agente para fazer X» de «o sistema impõe X». [...] Checar tipos, lint e testes depois de cada edição, e mostrar as falhas. [...] Memória e busca: Um modelo não sabe nada além do que está nos pesos e no contexto, então o único jeito de acrescentar conhecimento é injetá-lo. O arnês carrega o AGENTS.md a cada início; quando o agente o edita, o que foi aprendido passa para a sessão seguinte.

### [7] src_007 — Demystifying evals for AI agents (traduzido do inglês)

- URL: https://www.anthropic.com/research/demystifying-evals-for-ai-agents
- Autor/Organização: Anthropic
- Acessado em: 2026-12-29
- Licença: reference (comercial: não, atribuição: sim)
- Obtido via: web_search+fetch_content (tradução pt-BR: curadoria subagente research)

> [Traduzido do inglês] Uma avaliação (“eval”) é um teste para um sistema de IA: dê uma entrada à IA e aplique lógica de classificação à sua saída para medir sucesso. [...] Um harness de agente (ou scaffold) é o sistema que permite ao modelo agir como um agente: ele processa entradas, orquestra chamadas de ferramenta e devolve resultados. Quando avaliamos “um agente”, estamos avaliando o harness e o modelo trabalhando juntos. [...] Um harness de avaliação é a infraestrutura que executa evals de ponta a ponta. Ele fornece instruções e ferramentas, executa tarefas em paralelo, registra todos os passos, classifica saídas e agrega resultados.

### [8] src_008 — Building effective agents (traduzido do inglês)

- URL: https://www.anthropic.com/research/building-effective-agents
- Autor/Organização: Anthropic
- Acessado em: 2026-12-29
- Licença: reference (comercial: não, atribuição: sim)
- Obtido via: web_search+fetch_content (tradução pt-BR: curadoria subagente research)

> [Traduzido do inglês] A unidade básica dos sistemas agênticos é um LLM aprimorado com recursos como recuperação, ferramentas e memória. [...] Agentes são tipicamente apenas LLMs usando ferramentas com base no feedback do ambiente em um loop. [...] Durante a execução, é crucial que os agentes obtenham “ground truth” do ambiente a cada passo (como resultados de chamadas de ferramentas ou execução de código) para avaliar seu progresso. [...] A tarefa frequentemente termina após a conclusão, mas também é comum incluir condições de parada (como um número máximo de iterações) para manter o controle. [...] A natureza autônoma dos agentes significa custos maiores e potencial de erros acumulados. Recomendamos testes extensivos em ambientes isolados (sandboxed), além das salvaguardas apropriadas. [...] Os agentes podem iterar nas soluções usando os resultados dos testes como feedback.

## Modelos 3D pesquisados

_Nenhum modelo 3D candidato encontrado._

## Avisos da pesquisa

- Biblioteca local consultada via `node scripts/video.mjs search` (termos: "harness de ia", "harness", "agente de IA ferramentas loop"): nenhum vídeo/fonte local relevante sobre harness de IA; único resultado é o próprio projeto. Não houve reaproveitamento de pesquisas anteriores.
- Pesquisa automática inicial trouxe 2 fontes fora de escopo da Wikipédia ("Warmblood Holandês" e "Kill the Moon" — falsos positivos para "Harness" como raça/sobrenome) e 1 modelo 3D irrelevante ("Àngela", Sketchfab); todos removidos nesta curadoria.
- Fontes complementadas manualmente via web_search/fetch_content: bassi.engineer e maximofn.com (pt-BR), Anthropic "Demystifying evals for AI agents" e "Building effective agents" (trechos traduzidos do inglês para pt-BR).
- Licenças: Wikipédia em CC BY-SA 4.0 (atribuição, uso comercial permitido); demais fontes são "reference" (atribuição obrigatória, uso comercial não permitido) — citar atribuição no vídeo/descrição.
- Sem candidatos de modelos 3D aplicáveis: o tema é software/IA; visuais devem ser 2D/SVG/motion graphics (modo mixed).
- A página bassi.engineer não exibe data de publicação; registrada apenas a data de acesso (2026-12-29).
- Pesquisa web automática inicial marcou 6 fontes (3 documentos web); após curadoria ficam 8 fontes confiáveis, 6 em pt-BR e 2 traduzidas do inglês.
