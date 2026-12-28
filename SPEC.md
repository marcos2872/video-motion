# SPEC.md --- Fábrica Automatizada de Vídeos Educativos 2D/3D

**Status:** especificação-base para implementação\
**Versão:** 1.0\
**Idioma padrão dos vídeos:** português brasileiro (`pt-BR`)\
**Formato inicial:** vídeo vertical 1080 × 1920, 30 fps\
**Orquestração:** Pi Durable + um agente diretor central\
**Renderização:** Remotion + FFmpeg\
**Assets 2D:** Anatomy + SVG\
**CAD 3D:** build123d + OpenCascade\
**Visualização 3D:** Three.js + React Three Fiber + `@remotion/three`

------------------------------------------------------------------------

## 1. Objetivo

Construir um harness de produção que receba um tema e produza, com
intervenção humana mínima, um vídeo educativo curto, tecnicamente
confiável e visualmente consistente.

O sistema deve:

1.  pesquisar o tema e reunir fontes;
2.  produzir roteiro, narração e storyboard;
3.  decompor o vídeo em cenas e requisitos visuais;
4.  decidir automaticamente entre SVG/2D, CAD 3D e composição híbrida;
5.  procurar assets existentes com licença compatível;
6.  gerar ilustrações técnicas com Anatomy;
7.  construir modelos CAD programáticos com build123d quando necessário;
8.  exportar modelos para formatos adequados à visualização;
9.  animar modelos e diagramas de forma determinística;
10. compor cenas, narração, música, efeitos e legendas no Remotion;
11. renderizar, verificar qualidade e entregar MP4 e artefatos de
    projeto;
12. retomar trabalhos interrompidos sem corromper ou duplicar
    resultados.

O produto é uma **fábrica de vídeos**, não apenas um gerador de clipes.
Cada vídeo deve ser reprodutível, auditável e editável por meio de
especificações declarativas.

### 1.1 Objetivos de produto

-   Automação ponta a ponta a partir de um tema.
-   Qualidade técnica e didática como prioridade visual.
-   Uso automático de 2D, 3D ou híbrido conforme a necessidade de cada
    cena.
-   Reutilização de assets e redução de custo por cache.
-   Rastreabilidade de fatos, fontes, licenças e decisões de produção.
-   Execução resiliente e retomável.
-   Renderização determinística: o mesmo projeto, versões e parâmetros
    devem produzir o mesmo resultado visual, salvo serviços generativos
    externos não determinísticos.

### 1.2 Fora do escopo inicial

-   Publicação automática em redes sociais.
-   Geração de modelos CAD certificados para fabricação industrial.
-   Garantia de exatidão física de fenômenos complexos apenas por
    geração de IA.
-   Edição não linear completa dentro do dashboard.
-   Treinamento de modelos próprios.
-   Uso obrigatório de Blender. Blender não faz parte do núcleo desta
    arquitetura.

------------------------------------------------------------------------

## 2. Princípios arquiteturais

1.  **Um diretor, ferramentas especializadas:** um agente diretor
    central decide e coordena. Não criar uma sociedade de agentes
    autônomos com memórias independentes no MVP.
2.  **Especificação antes da execução:** agentes produzem `ProjectSpec`,
    `SceneSpec` e `AssetSpec`; motores executam essas especificações.
3.  **Separação entre raciocínio e execução:** o LLM planeja e
    interpreta; ferramentas determinísticas modelam, exportam, validam e
    renderizam.
4.  **Durabilidade:** tarefas longas devem ter checkpoints, estados
    explícitos e políticas de repetição.
5.  **Idempotência:** repetir uma tarefa após falha não pode criar
    arquivos duplicados nem efeitos colaterais inesperados.
6.  **Proveniência:** registrar fonte factual, origem do asset, licença,
    versão do software e parâmetros de geração.
7.  **Precisão técnica:** não confundir aparência convincente com
    correção científica ou mecânica.
8.  **Composição declarativa:** cenas devem ser controladas por
    tempo/frame e dados, não por animações dependentes de relógio de
    parede.
9.  **Fallbacks:** falha de um gerador não deve invalidar o projeto
    inteiro quando houver uma representação alternativa aceitável.
10. **Segurança por padrão:** ferramentas executam em workers isolados,
    com permissões mínimas e limites de recursos.

------------------------------------------------------------------------

## 3. Arquitetura de alto nível

``` text
Usuário / Dashboard
        |
        v
API de projetos
        |
        v
Pi Durable — sessão durável do projeto
        |
        v
Agente Diretor
  |       |        |          |
  |       |        |          +--> Quality Controller
  |       |        +-------------> Asset Router
  |       +----------------------> Storyboard / Scene Planner
  +------------------------------> Research & Script
                                      |
                                      v
                              ProjectSpec / SceneSpecs
                                      |
                       +--------------+--------------+
                       |                             |
                       v                             v
                Pipeline 2D                    Pipeline 3D
                Anatomy/SVG                 build123d/CAD
                       |                             |
                       +--------------+--------------+
                                      |
                               Asset Registry
                                      |
                                      v
                       Three.js / React Three Fiber
                         + SVG / HTML / CSS
                                      |
                                      v
                                  Remotion
                                      |
                                  FFmpeg
                                      |
                              Quality Controller
                                      |
                             MP4 + projeto + relatório
```

### 3.1 Componentes

  -----------------------------------------------------------------------
  Componente                          Responsabilidade
  ----------------------------------- -----------------------------------
  Dashboard                           Criar projetos, acompanhar estados,
                                      revisar previews e baixar entregas

  API                                 Autenticação, projetos, comandos e
                                      consulta de estado

  Pi Durable                          Sessões duráveis, tarefas,
                                      checkpoints, timers, retomada e
                                      coordenação

  Agente Diretor                      Planejar e tomar decisões de
                                      produção

  Research                            Buscar fontes e estruturar
                                      evidências

  Script Planner                      Criar roteiro, duração, narração e
                                      mensagens-chave

  Storyboard Planner                  Dividir roteiro em cenas e planos
                                      visuais

  Asset Router                        Escolher SVG, CAD 3D, asset
                                      existente ou composição híbrida

  Anatomy Adapter                     Executar a skill Anatomy em
                                      ambiente isolado e validar
                                      resultados

  build123d Worker                    Criar e exportar modelos CAD por
                                      scripts Python

  Asset Registry                      Armazenar assets, metadados, hash,
                                      licença e versões

  Scene Renderer                      Renderizar cenas React/Three.js/SVG

  Remotion Renderer                   Compor timeline, áudio, legendas e
                                      vídeo

  Quality Controller                  Verificações técnicas, visuais,
                                      sonoras e editoriais

  Storage                             Guardar assets, renders, fontes,
                                      previews e entregáveis
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 4. Stack tecnológica

### 4.1 Stack principal

  -----------------------------------------------------------------------
  Camada                  Tecnologia              Observações
  ----------------------- ----------------------- -----------------------
  Runtime do agente       Pi Durable              Harness durável e
                                                  extensível

  Modelo de linguagem     Provider configurável   Não acoplar a um único
                                                  fornecedor

  Backend                 TypeScript/Node.js      API, agente, workers JS
                                                  e integração Remotion

  CAD programático        Python + build123d      Geometria BREP
                                                  paramétrica sobre
                                                  OpenCascade

  Ilustração técnica      Anatomy                 Skill de criação de
                                                  figuras isométricas e
                                                  SVG

  3D web/render           Three.js                Runtime de geometria e
                                                  materiais

  Integração React        React Three Fiber       Componentes Three.js em
                                                  React

  3D dentro do vídeo      `@remotion/three`       `ThreeCanvas`
                                                  sincronizado com frames
                                                  do Remotion

  Motion graphics         Remotion                Timeline e composição

  Pós-processamento       FFmpeg                  Áudio, mux,
                                                  normalização e formatos

  Banco                   PostgreSQL              Projetos, jobs,
                                                  metadados e auditoria

  Cache/filas auxiliares  Redis (opcional)        Cache transitório e
                                                  coordenação não durável

  Arquivos                S3/MinIO                Assets, renders e
                                                  entregas

  Observabilidade         OpenTelemetry + logs    Traces, métricas e
                          estruturados            eventos

  Validação de schemas    JSON Schema + Zod (TS)  Contratos
                          / Pydantic (Python)     compartilhados
  -----------------------------------------------------------------------

### 4.2 Regra de compatibilidade

-   Fixar versões exatas em lockfiles e imagens de worker.
-   Manter `remotion`, `@remotion/*` e `@remotion/three` em versões
    compatíveis e alinhadas.
-   Não usar versões alpha/beta em produção sem uma decisão explícita.
-   Guardar versão do runtime, dependências, skill e modelo em cada job.
-   Fazer atualização de dependências em branch e passar pela suíte de
    render de referência.

------------------------------------------------------------------------

## 5. Pi Durable e modelo de execução

Pi Durable é o runtime de execução durável do harness. O projeto deve
usar suas extensões, ferramentas, hooks e tarefas duráveis de acordo com
a API efetiva da versão fixada.

### 5.1 Papel do Pi Durable

-   Manter uma sessão durável por projeto ou execução.
-   Persistir transcript e estado da aplicação conforme a arquitetura do
    runtime.
-   Executar ferramentas como tarefas duráveis.
-   Retomar tarefas após reinicialização.
-   Aplicar políticas de replay e aprovação.
-   Expor estado de execução ao dashboard.
-   Coordenar tarefas filhas e checkpoints.

### 5.2 Papel do agente diretor

O agente diretor é a única autoridade de planejamento no MVP. Ele:

-   recebe objetivo, formato, duração e preferências;
-   solicita pesquisa e verificação factual;
-   cria `ProjectSpec`;
-   divide o vídeo em cenas;
-   escolhe estratégia visual por cena;
-   chama ferramentas por contratos tipados;
-   avalia resultados e solicita correções;
-   controla limites de orçamento e tentativas;
-   decide quando um fallback é aceitável;
-   aprova a entrega final após os quality gates.

O agente não deve escrever diretamente em diretórios arbitrários nem
executar comandos shell irrestritos. Deve operar por ferramentas com
schemas e permissões.

### 5.3 Tarefas duráveis sugeridas

-   `research_project`
-   `draft_script`
-   `fact_check_script`
-   `create_storyboard`
-   `plan_scene_assets`
-   `search_asset_library`
-   `generate_anatomy_svg`
-   `build_cad_model`
-   `validate_cad_model`
-   `export_cad_assets`
-   `prepare_scene`
-   `render_scene_preview`
-   `render_video`
-   `run_quality_checks`
-   `package_delivery`

Cada tarefa deve ter: - `task_id` estável; - `project_id`; -
`idempotency_key`; - estado e timestamps; - inputs imutáveis ou
versionados; - outputs com hash; - contador e política de retry; - logs
e artefatos; - erro tipado e ação de recuperação.

### 5.4 Política de replay

Classificar cada ferramenta:

-   `safe`: pode ser repetida com segurança porque a operação é
    idempotente.
-   `unsafe`: não repetir automaticamente; exige reconciliação ou
    aprovação.
-   `read_only`: leitura sem efeitos colaterais.
-   `external_cost`: chamada externa que pode gerar cobrança; usar chave
    idempotente quando o provider suportar.

Antes de repetir uma chamada paga ou externa, consultar se o resultado
já foi registrado. Nunca presumir que timeout significa que a operação
não foi executada.

### 5.5 Estado do projeto

Estados possíveis:

`CREATED → RESEARCHING → SCRIPTING → FACT_CHECKING → STORYBOARDING → ASSET_PLANNING → ASSET_PRODUCTION → SCENE_RENDERING → EDITING → QUALITY_CHECK → PACKAGING → COMPLETED`

Estados alternativos: - `WAITING_APPROVAL` - `RETRYING` - `BLOCKED` -
`FAILED` - `CANCELLED`

Transições devem ser validadas no backend. Não aceitar mudança
arbitrária de estado enviada pelo cliente.

------------------------------------------------------------------------

## 6. Agente diretor e ferramentas

### 6.1 Ferramentas do diretor

O agente deve ter um catálogo pequeno e explícito de ferramentas:

  Ferramenta            Entrada                        Saída
  --------------------- ------------------------------ -------------------------
  `research_topic`      tema, idioma, profundidade     fontes e evidências
  `create_script`       evidências, duração, público   roteiro estruturado
  `fact_check`          roteiro e evidências           relatório de afirmações
  `create_storyboard`   roteiro                        lista de cenas
  `route_asset`         SceneSpec                      estratégia visual
  `search_assets`       consulta, formato, licença     assets candidatos
  `generate_svg`        brief técnico                  SVG + metadados
  `build_cad`           CADSpec                        STEP/GLB/preview
  `validate_asset`      asset + critérios              relatório
  `render_scene`        SceneSpec + assets             preview
  `render_project`      ProjectSpec                    MP4
  `quality_check`       vídeo + especificações         score e falhas
  `package_project`     outputs aprovados              pacote final

### 6.2 Limites do agente

-   Não pode marcar uma cena como tecnicamente validada sem evidência.
-   Não pode alterar silenciosamente medidas ou relações mecânicas
    fornecidas por fontes.
-   Não pode remover créditos ou informações de licença.
-   Não pode exceder orçamento sem autorização.
-   Não pode publicar conteúdo sem uma etapa de publicação
    explicitamente habilitada.
-   Não deve inventar assets, fontes ou resultados de renderização.

### 6.3 Política de aprovação humana

O modo padrão é automático, mas o sistema deve suportar pontos de
aprovação configuráveis: - afirmação técnica de alto risco ou
controversa; - asset cuja licença é desconhecida; - discrepância
geométrica acima do limite; - orçamento excedido; - falha repetida de
quality gate; - conteúdo potencialmente sensível ou regulado; - render
final opcional antes da entrega.

------------------------------------------------------------------------

## 7. Pipeline editorial

### 7.1 Entrada do projeto

Campos mínimos: - `topic`: tema do vídeo; - `language`: padrão
`pt-BR`; - `target_duration_seconds`: padrão 45--60; - `aspect_ratio`:
padrão `9:16`; - `resolution`: padrão `1080x1920`; - `fps`: padrão
`30`; - `audience`: público-alvo; - `tone`: tom; - `visual_style`:
`technical_educational`; - `budget_limit`: limite configurável; -
`autonomy`: `automatic` ou `approval_gated`.

### 7.2 Pesquisa

A pesquisa deve: - priorizar fontes primárias, documentação,
instituições e referências técnicas; - coletar título, URL,
autor/organização, data de acesso e trecho relevante; - separar fatos
confirmados, inferências e pontos incertos; - vincular cada afirmação
técnica importante a uma ou mais fontes; - registrar unidades,
tolerâncias e condições de validade; - sinalizar quando as fontes
divergem.

### 7.3 Roteiro

O roteiro deve conter: - gancho inicial; - explicação progressiva; - uma
ideia principal por bloco; - transições narrativas; - conclusão; - texto
de narração; - texto de tela; - pronúncia de termos técnicos; - duração
estimada por fala.

Evitar excesso de informação por segundo. O roteiro precisa ser adequado
ao tempo de leitura e à complexidade do assunto.

### 7.4 Fact checking

Cada afirmação factual deve receber: - `claim_id`; - texto da
afirmação; - fontes; - status: `supported`, `partially_supported`,
`disputed`, `unsupported`; - nível de confiança; - observações e
ressalvas.

Afirmações críticas `unsupported` ou `disputed` bloqueiam a produção até
correção ou aprovação.

### 7.5 Storyboard

Cada cena define: - objetivo didático; - fala associada; - duração; -
enquadramento; - representação visual; - elementos que entram/saem; -
movimento de câmera; - rótulos e setas; - transição; - asset
necessário; - fontes relacionadas.

------------------------------------------------------------------------

## 8. Asset Router: decisão automática 2D/3D

O Asset Router escolhe a forma mais clara e econômica de explicar o
conceito.

### 8.1 Tipos de representação

-   `svg_diagram`
-   `anatomy_isometric`
-   `cad_3d`
-   `hybrid_svg_3d`
-   `motion_graphics`
-   `existing_video_or_image`
-   `procedural_webgl`

### 8.2 Regras iniciais

  -----------------------------------------------------------------------
  Objetivo didático                   Estratégia preferida
  ----------------------------------- -----------------------------------
  Fluxo, sequência ou processo        SVG + motion graphics
  abstrato                            

  Identificação de componentes        Anatomy/SVG ou 3D

  Geometria mecânica precisa          build123d

  Montagem e desmontagem              build123d + hierarquia de
                                      componentes + R3F

  Movimento de engrenagens/eixos      CAD para geometria; R3F para
                                      animação

  Corte de carcaça ou peça            CAD com operações de corte

  Comparação dimensional              CAD + rótulos SVG

  Sistema com fenômenos difíceis de   diagrama 2D ou visualização
  modelar                             procedural claramente identificada

  Cena atmosférica ou contextual      asset licenciado ou mídia
                                      generativa opcional
  -----------------------------------------------------------------------

### 8.3 Pontuação do roteador

O roteador pode pontuar cada estratégia de 0 a 1:

`score = 0.30*clarity + 0.25*technical_fit + 0.15*reusability + 0.15*render_cost + 0.15*production_time`

Os pesos são configuráveis. A maior pontuação não deve superar uma
restrição obrigatória: se a cena exige geometria dimensional, um SVG
ilustrativo não substitui CAD.

### 8.4 Fallback

-   Anatomy falhou → SVG simples gerado por template ou motion graphics.
-   Busca não encontrou modelo licenciado → gerar CAD simplificado com
    build123d.
-   build123d não consegue representar a forma com precisão suficiente →
    diagrama esquemático, asset externo licenciado ou solicitar
    aprovação.
-   GLB inválido → regenerar exportação a partir do modelo-fonte.
-   R3F falhou → renderizar cena 2D equivalente ou sequência de imagens
    previamente aprovada.

------------------------------------------------------------------------

## 9. Pipeline 2D: Anatomy e SVG

### 9.1 Papel do Anatomy

Anatomy é uma skill para criar ilustrações isométricas detalhadas de
objetos e sistemas reais, principalmente SVG, com recursos opcionais de
WebGL/3D. Deve ser tratado como **gerador de ilustrações técnicas**, não
como substituto do CAD paramétrico.

Referência: https://github.com/wheresryan22/anatomy

### 9.2 Integração

Criar `AnatomyAdapter` que: 1. recebe um `IllustrationSpec`; 2. prepara
brief e fontes; 3. executa a skill em worker isolado; 4. coleta SVG e
arquivos auxiliares; 5. executa auditoria geométrica e visual
disponível; 6. sanitiza SVG; 7. gera preview; 8. registra hash, versão
da skill e fontes; 9. publica asset no registry se aprovado.

### 9.3 Requisitos de SVG

-   SVG deve ter `viewBox` válido.
-   Evitar scripts inline não confiáveis.
-   Sanitizar links, eventos, filtros e referências externas.
-   Fontes devem ser incorporadas ou convertidas para paths quando
    necessário.
-   Não depender de fontes locais não empacotadas.
-   Definir cores por tokens de design.
-   Manter IDs estáveis e sem colisão.
-   Não usar rasterização desnecessária em diagramas vetoriais.
-   Testar legibilidade no tamanho final 1080 × 1920.

### 9.4 Verificação

-   renderizar preview em Chromium;
-   validar estrutura XML/SVG;
-   verificar elementos fora do `viewBox`;
-   verificar linhas soltas, interseções e ordem de profundidade quando
    aplicável;
-   inspecionar screenshot em tamanho real;
-   conferir rótulos e setas;
-   validar contraste e legibilidade.

### 9.5 Limite de fidelidade

Uma ilustração Anatomy pode ser uma representação didática. Ela não deve
ser apresentada como desenho de engenharia, CAD exato ou modelo
dimensional certificado sem validação adicional.

------------------------------------------------------------------------

## 10. Pipeline 3D: build123d

### 10.1 Papel do build123d

build123d é uma biblioteca CAD paramétrica Python baseada em
OpenCascade/BREP. É o motor principal de geometria 3D técnica nesta
arquitetura.

Referências: - https://build123d.readthedocs.io/ -
https://github.com/build123d/build123d

### 10.2 Responsabilidades

-   gerar peças a partir de parâmetros;
-   construir sólidos e operações booleanas;
-   criar furos, eixos, engrenagens simplificadas e carcaças;
-   compor assemblies;
-   atribuir nomes, cores e propriedades;
-   validar dimensões e relações geométricas;
-   exportar formatos para CAD, web e renderização.

### 10.3 Formatos de exportação

  -----------------------------------------------------------------------
  Formato                             Uso no harness
  ----------------------------------- -----------------------------------
  STEP                                Fonte CAD interoperável e geometria
                                      exata

  BREP                                Persistência de geometria
                                      OpenCascade quando necessário

  GLB/glTF                            Visualização e renderização 3D

  STL                                 Malha para inspeção ou impressão;
                                      não é formato principal de vídeo

  SVG                                 Desenhos 2D técnicos

  DXF                                 Intercâmbio de desenho 2D
  -----------------------------------------------------------------------

A documentação de build123d lista exportadores como `export_step`,
`export_gltf`, `export_stl`, `ExportSVG` e `ExportDXF`. O GLTF é o
caminho prático para a cena Three.js; STEP deve ser preservado como
fonte CAD. STL não deve ser usado como formato primário para
visualização colorida, pois não carrega materiais, nomes e unidades de
forma equivalente ao GLTF.

### 10.4 Regras de modelagem

-   Usar unidades explícitas, preferencialmente milímetros no CAD.
-   Guardar parâmetros de entrada em JSON/YAML versionado.
-   Nomear peças e componentes com identificadores estáveis.
-   Manter cada peça como componente separado quando houver animação.
-   Preservar assembly hierarchy e metadados em arquivo auxiliar se o
    exportador não transportar tudo.
-   Usar tolerâncias explícitas para operações booleanas.
-   Evitar geometria degenerada e faces minúsculas.
-   Registrar bounding box, volume, área e centro de massa quando
    aplicável.
-   Não assumir que um modelo gerado por LLM é mecanicamente funcional.
-   Para mecanismos, definir juntas e relações cinemáticas em um
    `MotionSpec` independente do CAD.

### 10.5 Worker CAD

O worker Python deve: - rodar em container isolado; - não ter acesso à
rede por padrão; - receber `CADSpec` validado; - gerar script
determinístico; - executar com limite de CPU, RAM e tempo; - salvar
STEP, GLB e relatório; - validar que os arquivos abrem e têm
geometria; - gerar screenshot/preview; - devolver resultado estruturado.

### 10.6 Animação não é responsabilidade do build123d

build123d constrói a geometria CAD. A animação de câmera, peças,
desmontagem e movimento deve ser descrita separadamente em `MotionSpec`
e executada no Three.js/React Three Fiber.

Exemplo: build123d constrói pistão, biela e virabrequim como componentes
separados; `MotionSpec` define a relação entre ângulo do virabrequim e
posição do pistão; R3F calcula transforms por frame.

------------------------------------------------------------------------

## 11. Three.js, React Three Fiber e animação

### 11.1 Papel

-   carregar GLB/glTF;
-   aplicar materiais, luzes e câmeras;
-   exibir hierarquia de componentes;
-   animar transforms;
-   fazer cortes e destacar peças;
-   sincronizar movimentos com a timeline;
-   compor rótulos e callouts.

Referências: - https://threejs.org/ - https://r3f.docs.pmnd.rs/ -
https://drei.docs.pmnd.rs/

### 11.2 Princípios de animação

-   animação determinística baseada no frame;
-   não usar relógio de parede;
-   cada peça animável deve ter ID estável;
-   parâmetros de movimento ficam no `MotionSpec`;
-   câmeras usam posições e curvas declarativas;
-   manter escalas/unidades consistentes;
-   evitar simulações em tempo real que produzam resultados diferentes
    entre renders.

### 11.3 Exemplo de MotionSpec

``` json
{
  "motion_id": "piston-cycle-v1",
  "duration_frames": 240,
  "fps": 30,
  "components": {
    "crankshaft": {
      "type": "rotation",
      "axis": "z",
      "start_degrees": 0,
      "end_degrees": 720
    },
    "piston": {
      "type": "parametric_translation",
      "axis": "y",
      "driver": "crankshaft_angle",
      "formula": "slider_crank",
      "parameters": {
        "crank_radius_mm": 40,
        "rod_length_mm": 140
      }
    }
  },
  "camera": {
    "type": "orbit",
    "start": [4, 3, 5],
    "end": [6, 2, 4]
  }
}
```

A fórmula `slider_crank` deve ser implementada e testada em código
determinístico; não deve ser avaliada como código arbitrário recebido do
modelo.

### 11.4 Integração com Remotion

Usar `@remotion/three` e `<ThreeCanvas>` para sincronizar R3F com
`useCurrentFrame()` e `useVideoConfig()`. Dentro da cena, calcular
transforms diretamente a partir do frame. Não depender de `useFrame()`
para animações que precisam ser reprodutíveis no render do Remotion.

A documentação de Remotion indica que `<ThreeCanvas>` envolve o Canvas
do React Three Fiber e sincroniza com o frame atual. Em Remotion 4.x,
testar a configuração de Chromium/OpenGL do ambiente de renderização,
incluindo `angle` quando aplicável. Fixar versões compatíveis de
`remotion` e `@remotion/*`.

Referência: https://www.remotion.dev/docs/three

------------------------------------------------------------------------

## 12. Remotion e composição do vídeo

### 12.1 Responsabilidades

-   timeline e sequência de cenas;
-   texto animado;
-   diagramas SVG;
-   cenas R3F;
-   narração e trilha;
-   legendas;
-   transições;
-   composição final.

### 12.2 Requisitos de composição

-   composição baseada em `ProjectSpec`;
-   cada cena tem duração em frames;
-   sobreposições devem respeitar safe areas;
-   títulos devem ter tamanho legível em celular;
-   legendas sincronizadas com timestamps;
-   áudio com fade-in/fade-out e ducking quando necessário;
-   nenhuma cena deve depender de estado externo mutável durante render;
-   assets precisam estar versionados e disponíveis antes de iniciar o
    render final.

### 12.3 Presets

Preset inicial `vertical_educational`: - 1080 × 1920; - 30 fps; -
9:16; - H.264 MP4; - áudio AAC; - duração alvo 45--60 segundos; - espaço
de segurança para texto e elementos importantes.

Preset secundário futuro `horizontal_explainer`: - 1920 × 1080; - 30
fps; - 16:9.

### 12.4 Preview e render final

1.  Render de storyboard/animatic de baixa qualidade.
2.  Render de preview por cena.
3.  Quality gate de cenas.
4.  Render final em resolução total.
5.  Pós-processamento FFmpeg.
6.  Verificação do arquivo final.

------------------------------------------------------------------------

## 13. Contratos de dados

Os schemas devem viver em `packages/contracts` e ser compartilhados
entre TypeScript e Python por JSON Schema.

### 13.1 ProjectSpec

``` json
{
  "schema_version": "1.0",
  "project_id": "proj_001",
  "topic": "Como funciona um motor a combustão",
  "language": "pt-BR",
  "audience": "público geral",
  "tone": "educativo e direto",
  "visual_style": "technical_educational",
  "target_duration_seconds": 60,
  "video": {
    "width": 1080,
    "height": 1920,
    "fps": 30,
    "codec": "h264",
    "container": "mp4"
  },
  "autonomy": "automatic",
  "budget": {
    "currency": "BRL",
    "max_total": null
  },
  "quality_profile": "technical",
  "scenes": []
}
```

### 13.2 SceneSpec

``` json
{
  "schema_version": "1.0",
  "scene_id": "scene_001",
  "title": "Visão geral do motor",
  "duration_frames": 150,
  "narration_segment_id": "voice_001",
  "learning_objective": "Identificar os componentes principais",
  "visual_strategy": "hybrid_svg_3d",
  "assets": [],
  "camera": {},
  "motion": {},
  "overlays": [],
  "transition_in": "cut",
  "transition_out": "dissolve",
  "fact_claim_ids": ["claim_001"]
}
```

### 13.3 AssetSpec

``` json
{
  "asset_id": "asset_engine_block",
  "asset_type": "cad_3d",
  "source_method": "generated",
  "source_project": "proj_001",
  "source_files": ["engine.step"],
  "render_files": ["engine.glb"],
  "units": "mm",
  "license": {
    "type": "generated",
    "source_url": null,
    "commercial_use_allowed": true,
    "attribution_required": false
  },
  "validation": {
    "geometry_valid": true,
    "dimensions_checked": true,
    "visual_review": "passed"
  },
  "hash": "sha256:..."
}
```

### 13.4 CADSpec

``` json
{
  "schema_version": "1.0",
  "cad_id": "cad_engine_v1",
  "units": "mm",
  "model_type": "assembly",
  "parameters": {
    "cylinder_bore": 80,
    "stroke": 75,
    "cylinder_count": 4
  },
  "components": [
    {
      "component_id": "piston_01",
      "part_type": "piston",
      "parameters": {}
    }
  ],
  "constraints": [],
  "exports": ["step", "glb"],
  "validation_profile": "mechanical_educational"
}
```

### 13.5 FactClaim

``` json
{
  "claim_id": "claim_001",
  "text": "O pistão transmite movimento à biela.",
  "status": "supported",
  "confidence": 0.95,
  "sources": [
    {
      "title": "Referência técnica",
      "url": "https://example.org/reference",
      "accessed_at": "2026-01-01"
    }
  ],
  "notes": ""
}
```

`example.org` acima é apenas placeholder de schema e não pode ser
tratado como fonte real.

------------------------------------------------------------------------

## 14. Biblioteca e ciclo de vida dos assets

### 14.1 Estrutura de armazenamento

``` text
asset-library/
  {asset_id}/
    source/
      model.py
      illustration brief.md
      source.step
    exports/
      model.glb
      drawing.svg
      preview.png
    metadata/
      asset.json
      provenance.json
      validation.json
```

### 14.2 Metadados obrigatórios

-   ID e versão;
-   tipo de asset;
-   assunto e tags;
-   unidade e escala;
-   software e versão;
-   parâmetros de geração;
-   fonte e licença;
-   hash SHA-256;
-   arquivos exportados;
-   validações;
-   data de criação;
-   projetos que reutilizam o asset.

### 14.3 Busca e cache

-   pesquisar assets internos antes de gerar;
-   normalizar unidades e nomes;
-   comparar tags, geometria e finalidade;
-   calcular hash dos parâmetros e versões;
-   reutilizar apenas assets aprovados;
-   invalidar cache quando parâmetros, skill, biblioteca ou exportador
    mudarem;
-   nunca reutilizar asset de licença desconhecida em vídeo comercial.

### 14.4 Licenças

Cada asset externo precisa ter: - URL da origem; - autor quando
disponível; - licença e versão; - exigência de atribuição; - permissões
comerciais; - restrições de modificação; - evidência ou snapshot dos
termos no momento da aquisição.

Se a licença não puder ser determinada, o asset fica em `QUARANTINED` e
não entra no render final comercial.

------------------------------------------------------------------------

## 15. Quality gates

A qualidade é avaliada por dimensões independentes. Um score global não
pode mascarar falha crítica.

### 15.1 Factual

-   todas as afirmações importantes ligadas a fontes;
-   unidades e nomenclaturas corretas;
-   incertezas explicitadas;
-   sem contradições entre narração e imagem;
-   nenhuma afirmação crítica sem suporte.

### 15.2 CAD/3D

-   arquivo exportado abre;
-   geometria não vazia;
-   bounding box plausível;
-   componentes esperados presentes;
-   unidades corretas;
-   peças animáveis separadas;
-   ausência de interseções não intencionais quando verificável;
-   montagem e relações de movimento verificadas;
-   preview visual inspecionado.

### 15.3 SVG

-   XML válido;
-   viewBox e dimensões válidos;
-   sem scripts externos;
-   textos legíveis;
-   sem elementos importantes cortados;
-   preview aprovado.

### 15.4 Vídeo

-   duração dentro da tolerância;
-   resolução e fps corretos;
-   arquivo decodifica;
-   sem frames pretos inesperados;
-   sem tela vazia;
-   áudio presente e sincronizado;
-   legendas sem cortes;
-   safe areas respeitadas;
-   transições sem flashes;
-   preview e render final correspondem à mesma versão do projeto.

### 15.5 Pontuação

Score inicial: - factual: 30%; - clareza didática: 20%; - qualidade
visual: 20%; - áudio: 10%; - integridade técnica dos assets: 15%; -
conformidade de formato: 5%.

Regras: - score abaixo de 80: reprovar ou solicitar correção; - erro
factual crítico: reprovar independentemente do score; - licença
desconhecida: bloquear asset; - arquivo final inválido: reprovar; -
score e falhas devem ser explicáveis por critérios, não apenas
julgamento do LLM.

------------------------------------------------------------------------

## 16. Áudio, narração e legendas

O sistema deve manter áudio desacoplado da composição visual.

### 16.1 Pipeline

1.  gerar texto final da narração;
2.  normalizar pronúncia de siglas, unidades e termos;
3.  gerar voz por provider configurável;
4.  obter timestamps por alinhamento forçado ou transcrição;
5.  gerar legendas SRT/VTT e estrutura interna;
6.  adicionar música e efeitos;
7.  aplicar ducking e normalização;
8.  validar clipping, silêncio e sincronização.

### 16.2 Requisitos

-   voz em `pt-BR` por padrão;
-   não usar música/efeitos sem licença compatível;
-   guardar provider, voice ID e parâmetros;
-   não alterar a narração depois do alinhamento sem refazer timestamps;
-   legendas revisadas quanto a pontuação, termos e quebras de linha.

------------------------------------------------------------------------

## 17. API e dashboard

### 17.1 Endpoints conceituais

-   `POST /projects` --- criar projeto;
-   `GET /projects/{id}` --- consultar projeto;
-   `POST /projects/{id}/run` --- iniciar produção;
-   `POST /projects/{id}/cancel` --- cancelar;
-   `POST /projects/{id}/approve` --- aprovar etapa;
-   `GET /projects/{id}/events` --- eventos de execução;
-   `GET /projects/{id}/assets` --- assets;
-   `GET /projects/{id}/previews` --- previews;
-   `GET /projects/{id}/deliverables` --- entregáveis.

### 17.2 Dashboard MVP

-   formulário de tema e parâmetros;
-   status do projeto;
-   timeline de etapas;
-   custos estimados e realizados;
-   fontes e fact-check;
-   lista de cenas;
-   preview por cena;
-   lista de assets e licenças;
-   relatório de qualidade;
-   botão de retry de etapa;
-   download de MP4 e pacote do projeto.

------------------------------------------------------------------------

## 18. Segurança e isolamento

-   workers em containers separados por função;
-   sem shell irrestrito para o agente;
-   sem acesso de rede para worker CAD por padrão;
-   allowlist de domínios para pesquisa/download;
-   limite de tamanho e tipo de arquivo;
-   sanitização de SVG;
-   validação de arquivos GLB/glTF;
-   proteção contra path traversal;
-   secrets em secret manager ou variáveis protegidas;
-   não incluir secrets em logs, prompts ou artefatos;
-   permissões por projeto;
-   trilha de auditoria para aprovação e publicação;
-   limites de CPU, memória, GPU, disco e tempo por job;
-   verificação de arquivos baixados antes de abrir em ferramentas
    nativas.

------------------------------------------------------------------------

## 19. Observabilidade e custos

### 19.1 Métricas

-   duração por etapa;
-   custo por provider e projeto;
-   tokens por tarefa;
-   taxa de sucesso por ferramenta;
-   retries por etapa;
-   tempo de render por frame;
-   tamanho de assets;
-   taxa de reutilização de cache;
-   falhas de validação;
-   duração final do vídeo.

### 19.2 Cost Manager

Antes de executar: - estimar custo de pesquisa, LLM, geração e render; -
consultar cache; - escolher modelo adequado à complexidade; - reservar
orçamento por projeto.

Durante: - registrar custo real; - interromper ou solicitar aprovação
quando exceder limite; - priorizar assets reutilizáveis; - evitar
regenerar resultados aprovados.

### 19.3 Modos de qualidade

-   `draft`: rápido, baixa resolução e assets provisórios;
-   `standard`: produção normal;
-   `high`: mais verificações, melhores amostras e render final de alta
    qualidade.

------------------------------------------------------------------------

## 20. Estrutura do repositório

``` text
video-factory/
  apps/
    api/
    dashboard/
    remotion/
  packages/
    contracts/
    design-system/
    scene-components/
    asset-registry-client/
  orchestrator/
    pi-durable/
    director/
    tools/
    policies/
    workflows/
  workers/
    research/
    anatomy/
    cad-build123d/
    asset-ingestion/
    scene-render/
    video-render/
    quality/
  skills/
    research/
    scripting/
    fact-check/
    direction/
    storyboard/
    anatomy/
    build123d/
    threejs/
    remotion/
    audio/
    quality/
  schemas/
    project-spec.schema.json
    scene-spec.schema.json
    asset-spec.schema.json
    cad-spec.schema.json
    motion-spec.schema.json
  templates/
    visual-themes/
    remotion-compositions/
    svg/
    cad/
  projects/
    .gitkeep
  infra/
    docker/
    compose/
    migrations/
    observability/
  tests/
    unit/
    integration/
    fixtures/
    golden-renders/
  docs/
    architecture.md
    operations.md
    asset-licensing.md
    quality-gates.md
  .env.example
  README.md
  SPEC.md
```

### 20.1 Conteúdo mínimo de cada skill

``` text
skill-name/
  SKILL.md
  references/
  examples/
  templates/
  scripts/
  schemas/
  tests/
```

Cada `SKILL.md` deve informar: - quando usar; - entradas obrigatórias; -
saídas esperadas; - ferramentas permitidas; - processo recomendado; -
critérios de validação; - erros comuns; - exemplos; - limitações.

------------------------------------------------------------------------

## 21. Infraestrutura e execução

### 21.1 Serviços

-   `api`
-   `dashboard`
-   `pi-durable`
-   `worker-research`
-   `worker-anatomy`
-   `worker-build123d`
-   `worker-scene-render`
-   `worker-remotion`
-   `worker-quality`
-   `postgres`
-   `minio` ou S3 compatível
-   `redis` opcional
-   observabilidade

### 21.2 Desenvolvimento local

Usar Docker Compose para dependências e workers. O runtime Pi Durable
pode executar localmente ou em servidor JavaScript compatível. O worker
build123d deve usar imagem Python própria com dependências
OpenCascade/build123d.

### 21.3 Produção

-   armazenamento persistente;
-   backups do PostgreSQL e dos artefatos;
-   workers escaláveis horizontalmente;
-   filas separadas para CAD, render e tarefas de LLM;
-   monitoramento de disco e memória;
-   política de retenção para previews e renders intermediários;
-   render distribuído somente após validar consistência e custos.

------------------------------------------------------------------------

## 22. Testes

### 22.1 Unitários

-   schemas;
-   Asset Router;
-   cálculo de duração e frames;
-   conversões de unidades;
-   funções cinemáticas;
-   políticas de retry;
-   idempotência;
-   sanitização de SVG;
-   validação de metadados/licenças.

### 22.2 Integração

-   Anatomy gera SVG aceito pelo pipeline;
-   build123d gera STEP e GLB válidos;
-   GLB carrega no Three.js;
-   MotionSpec anima componentes esperados;
-   Remotion renderiza uma cena 2D e uma 3D;
-   FFmpeg gera arquivo final válido;
-   Pi Durable retoma tarefa interrompida;
-   repetição de tarefa não duplica entregáveis.

### 22.3 Golden renders

Manter projetos de referência: - diagrama SVG; - peça CAD simples; -
assembly com duas peças móveis; - cena híbrida SVG + 3D; - vídeo
completo vertical.

Comparar imagens de referência por tolerância visual, evitando testes
frágeis a diferenças irrelevantes de rasterização.

------------------------------------------------------------------------

## 23. Roadmap de implementação

### Fase 0 --- Prova de compatibilidade

-   validar Pi Durable e persistência;
-   executar Anatomy como skill;
-   gerar um modelo build123d;
-   exportar GLB e STEP;
-   carregar GLB no Three.js;
-   renderizar uma cena R3F com Remotion;
-   documentar versões e limitações.

**Saída:** prova técnica mínima de cada integração.

### Fase 1 --- Núcleo do harness

-   API e modelo de projeto;
-   sessão Pi Durable;
-   agente diretor;
-   ferramentas tipadas;
-   schemas;
-   storage e registry;
-   checkpoints e retries.

**Saída:** projeto pode ser criado, planejado e retomado.

### Fase 2 --- Produção 2D

-   Anatomy Adapter;
-   validação e sanitização SVG;
-   componentes de motion graphics;
-   templates visuais;
-   renderização de cenas 2D.

**Saída:** vídeo curto composto apenas por SVG e motion graphics.

### Fase 3 --- CAD e 3D

-   worker build123d;
-   CADSpec;
-   exportação STEP/GLB;
-   registry de componentes;
-   MotionSpec;
-   React Three Fiber;
-   integração `@remotion/three`.

**Saída:** cena 3D técnica animada e sincronizada com a timeline.

### Fase 4 --- Pipeline editorial completo

-   pesquisa;
-   roteiro;
-   fact-check;
-   storyboard;
-   roteamento de assets;
-   narração e legendas;
-   composição de cenas;
-   render final.

**Saída:** vídeo completo produzido a partir de um tema.

### Fase 5 --- Qualidade e escala

-   quality gates;
-   cache;
-   Cost Manager;
-   dashboard;
-   observabilidade;
-   workers escaláveis;
-   pacote de entrega.

**Saída:** harness operacional e recuperável.

------------------------------------------------------------------------

## 24. Critérios de aceite do MVP

O MVP é considerado funcional quando:

1.  usuário cria um projeto informando apenas tema e parâmetros básicos;
2.  diretor gera roteiro, storyboard e plano de assets;
3.  cada cena recebe uma decisão 2D, 3D ou híbrida;
4.  Anatomy gera pelo menos um SVG técnico validado;
5.  build123d gera ao menos um modelo CAD com STEP e GLB;
6.  Three.js/R3F carrega e anima o GLB;
7.  Remotion compõe SVG, 3D, texto e áudio;
8.  FFmpeg entrega MP4 1080 × 1920 a 30 fps;
9.  relatório lista fontes, assets, licenças e validações;
10. execução interrompida pode ser retomada sem duplicar resultados;
11. falhas críticas bloqueiam a entrega;
12. o projeto pode ser reaberto e renderizado novamente com os mesmos
    assets e versões.

------------------------------------------------------------------------

## 25. Decisões arquiteturais finais

  -----------------------------------------------------------------------
  Decisão                             Escolha
  ----------------------------------- -----------------------------------
  Orquestração                        Pi Durable

  Modelo de agente                    Um agente diretor central

  Estratégia de agentes               Ferramentas e workers
                                      especializados; sem agentes
                                      autônomos independentes no MVP

  2D técnico                          Anatomy + SVG

  CAD 3D                              build123d

  Kernel CAD                          OpenCascade

  Formato de intercâmbio CAD          STEP

  Formato 3D de render                GLB/glTF

  Visualização                        Three.js

  Integração React                    React Three Fiber

  3D dentro do vídeo                  `@remotion/three`

  Composição                          Remotion

  Pós-processamento                   FFmpeg

  Persistência operacional            Pi Durable + PostgreSQL, conforme
                                      responsabilidades

  Storage de assets                   S3/MinIO

  Contratos                           JSON Schema

  Linguagem backend                   TypeScript

  Linguagem CAD                       Python

  Saída inicial                       MP4 vertical 1080 × 1920, 30 fps

  Estilo                              Técnico e didático

  Seleção visual                      Automática por cena

  Aquisição de assets                 Busca licenciada, reutilização ou
                                      geração automática
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 26. Referências técnicas

-   Pi Durable: https://pi.dev/durable
-   Anatomy: https://github.com/wheresryan22/anatomy
-   build123d: https://build123d.readthedocs.io/
-   build123d --- importação e exportação:
    https://build123d.readthedocs.io/en/stable/how_to/import_export.html
-   Three.js: https://threejs.org/
-   React Three Fiber: https://r3f.docs.pmnd.rs/
-   Drei: https://drei.docs.pmnd.rs/
-   Remotion: https://www.remotion.dev/docs/
-   Remotion + Three.js: https://www.remotion.dev/docs/three
-   Remotion `ThreeCanvas`: https://www.remotion.dev/docs/three-canvas
-   FFmpeg: https://ffmpeg.org/documentation.html

------------------------------------------------------------------------

## 27. Nota de implementação

Este documento define a arquitetura e os contratos esperados; não afirma
que todos os adaptadores já existem nem que as integrações foram
executadas. Antes de iniciar a implementação completa, a Fase 0 deve
validar as APIs e versões reais das dependências, principalmente Pi
Durable, Anatomy, build123d e Remotion.

A primeira entrega de engenharia deve ser um repositório executável que
gere **uma cena SVG, uma cena CAD 3D animada e um MP4 de teste**, com
logs, metadados e validação. Depois disso, expandir para produção
editorial completa.
