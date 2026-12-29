# 07 — Decisões

Decisões em vigor. Quando uma decisão muda, o texto dela é atualizado ou ela sai, se outra a substituir. Os números não são reaproveitados, por isso há falhas na sequência.

## Produto e projeto

| ID | Decisão |
|---|---|
| D-001 | Produto híbrido: empregabilidade e inteligência de carreira |
| D-002 | Público B2C: quem procura emprego e quem já está empregado |
| D-003 | Pipeline de LLM com verificação: agentes especializados, chamados em ordem fixa por um orquestrador, e código que confere cada resposta. "Agente" é o passo que chama o modelo com prompt e contrato próprios. O projeto não se apresenta como arquitetura agêntica, porque nenhum agente decide o próximo passo |
| D-004 | Mercado inicial: Brasil |
| D-005 | Objetivo: portfólio e aprendizado em primeiro lugar; produto comercial se viável |
| D-006 | Modelo futuro: SaaS independente |
| D-007 | Estrutura multidisciplinar, com qualidade validada primeiro em poucas áreas |
| D-008 | Desenvolvimento individual |
| D-009 | Áreas de validação inicial: Tecnologia/desenvolvimento e Dados/análise |
| D-012 | O MVP 1 entrega o diagnóstico e o currículo em formato ATS; a otimização por vaga fica no MVP 2 |
| D-015 | MVP 1 somente local, como portfólio |
| D-019 | A análise currículo × vaga usa só o currículo. O perfil profissional é a fonte da frente de carreira |
| D-028 | Descoberta (entrevistas, concorrentes) adiada para antes de abrir a usuários |
| D-031 | Career Analyst fora do MVP 1 |
| D-035 | Nome do produto: Rumo (sujeito a verificação de domínio e registro) |
| D-081 | Sem aviso sobre dados pessoais na tela de envio no MVP 1, que só roda localmente. A regra de só enviar conteúdo fictício ou anonimizado ao provedor continua valendo para quem desenvolve |
| D-084 | Onboarding, na fase de carreira: em etapas, uma pergunta por tela, com respostas em botões (situação atual, área e objetivo). O objetivo aceita texto livre, e o onboarding pode ser pulado |
| D-098 | O MVP 1 é apresentado no README, com vídeo curto, capturas, diagrama da arquitetura e o resultado da medição. A apresentação vem antes do módulo 7, para o repositório já mostrar o projeto; se o módulo 7 trocar o modelo ou os números, ela é atualizada. O vídeo é um GIF versionado, porque o GitHub só exibe `.mp4` enviado pelo editor do site. A aplicação completa no ar é meta futura; hospedagem e LLM estão nas D-129 a D-133 |
| D-099 | O perfil profissional vai para a fase de carreira. No MVP 1, cada lacuna do resultado aceita a resposta "Tenho, mas não está no currículo" ou "Não tenho". Motivo: com um só currículo, o perfil repetiria os mesmos dados, e a resposta já dá à pessoa um próximo passo |
| D-100 | O onboarding fica na fase de carreira, quando o objetivo passa a mudar o resultado. Até lá, o estado vazio do painel leva ao envio do currículo |

## Forma de trabalho

| ID | Decisão |
|---|---|
| D-029 | Ordem de construção do MVP 1: infraestrutura primeiro |
| D-038 | Código e nomes em inglês; documentação, interface e mensagens de commit em português do Brasil |
| D-039 | Trabalho por módulo: a especificação é aprovada antes do código, e cada tela nova passa por protótipo aprovado, comparação com o protótipo e teste manual ([fluxo](modulos/README.md#fluxo-de-trabalho-por-módulo)) |
| D-040 | Custo próximo de zero no desenvolvimento: nenhum serviço pago. A exceção é a API do modelo de linguagem, com crédito pré-pago de até US$ 5 por provedor e sem recarga automática. Motivo: há modelos pagos que custam centavos por mil análises e não treinam com o conteúdo, ao contrário do plano gratuito do Gemini |
| D-041 | Sem emojis no projeto (código, documentação e interface); comentários só quando o código não se explica sozinho |
| D-087 | Simplicidade de MVP: uma corrida ou falha só ganha código se acontecer no uso real ou se causar perda de dados ou bloqueio da pessoa. As demais ficam anotadas no documento do módulo como limite conhecido |
| D-097 | `docs/` contém só o que orienta o trabalho. Serve a agentes de IA e a quem clona ou avalia o projeto, sem informação pessoal |

## Arquitetura e tecnologia

| ID | Decisão |
|---|---|
| D-010 | Backend e orquestração em um único projeto Python com FastAPI |
| D-011 | Orquestrador escrito à mão |
| D-013 | Frontend em Next.js com React |
| D-016 | Framework de orquestração só com ganho real e depois de entender a implementação própria |
| D-020 | Execução assíncrona com Redis e worker, implementada de forma didática |
| D-023 | Fila implementada à mão sobre o Redis, atrás de interface |
| D-027 | Autenticação simples multiusuário (email/senha e JWT) no MVP 1 |
| D-032 | Monorepo (`api/`, `web/`) com Postgres, Redis e storage S3 via Docker Compose |
| D-034 | SQLModel e Alembic |
| D-036 | LLM híbrido: respostas gravadas no desenvolvimento e nos testes, mais um provedor com plano gratuito para execuções reais |
| D-037 | UI com Tailwind, shadcn/ui e ícones Lucide |
| D-042 | Arquivos no SeaweedFS. Motivo: o MinIO Community foi arquivado e não recebe mais correções de segurança |
| D-043 | Ferramentas de apoio aprovadas: uv, Ruff, pytest, TanStack Query, React Hook Form + Zod, Motion, Sonner; JWT com PyJWT |
| D-044 | pnpm como gerenciador de pacotes do frontend |
| D-045 | Pastas `shared/` no backend e no frontend, só para o que dois ou mais módulos reutilizam |
| D-046 | Versões mínimas de segurança e política contra ataques de cadeia de suprimentos ([02](02-arquitetura.md#segurança-de-dependências-d-046)) |
| D-047 | Somente tema claro |
| D-048 | Paleta azul monocromática na proporção 60-30-10 (neutros, azul da marca, azul intenso de destaque) |
| D-049 | Tipografia: Manrope nos títulos, Geist na interface |
| D-050 | Mascote original: aviãozinho de papel, desenhado em SVG |
| D-051 | Orientação por estados vazios guiados, sem tours nem tutoriais em texto |
| D-052 | Landing page no módulo Fundação, sem prova social inventada nem preços |
| D-053 | Nome do mascote: Dumo (lembra "Rumo" e Santos Dumont) |
| D-054 | Slogan provisório: "Do currículo à evolução profissional" |
| D-056 | Textos sem fórmulas típicas de IA (ex.: "não é X, é Y") e design sem eyebrow acima de títulos |
| D-058 | Logo e favicon com a silhueta do aviãozinho sem rosto ao lado de "Rumo"; Dumo com rosto só em ilustrações a partir de 64 px |
| D-059 | Frontend componentizado por seção: cada seção de uma página é um componente próprio (ex.: `HeroSection`) em `features/<assunto>/sections/`, e um componente de página (ex.: `LandingPage`) as compõe; o arquivo de rota em `app/` só renderiza esse componente |
| D-060 | Sessão em cookie `httpOnly` com JWT; o Next.js encaminha `/api/*` para a API, que deixa de precisar de CORS |
| D-061 | Sessão de 7 dias sem refresh token; `token_version` no usuário invalida todos os tokens ("sair de todos os dispositivos"). Por causa dele, cada requisição consulta o usuário no banco, o que anula a vantagem do JWT de dispensar essa consulta. Mantido assim: encerrar as sessões na hora vale mais que a consulta economizada, uma busca pela chave primária. Uma tabela de sessões seria mais simples, mas a troca não mudaria nada para quem usa. Rever se for preciso listar as sessões ou encerrar uma só |
| D-062 | Hash de senha com Argon2 via `pwdlib` |
| D-063 | Cadastro pede nome, email e senha; situação e objetivo ficam no onboarding |
| D-064 | Testes que dependem do banco rodam contra o Postgres de teste `rumo_test`, com transação desfeita a cada teste |
| D-065 | Vitest no frontend só para o essencial: acesso às páginas e redirecionamentos, cliente da API, acompanhamento da execução, revisão do currículo e agrupamento do resultado. O resto se confere no navegador, com o Playwright local quando o caso pede script. Até 2026-12-28 havia também testes de textos, avisos e telas; foram retirados porque custavam mais manutenção do que protegiam. Pelo mesmo motivo, ficaram de fora o navegador simulado (jsdom) e a biblioteca de teste de componentes |
| D-066 | A tela de progresso consulta a execução a cada 2 segundos, até ela terminar, com o mesmo recurso do TanStack Query que as listas usam. Até 2026-12-28 era por SSE, com aviso do worker por Redis pub/sub. Foi retirado porque eram duas formas de acompanhar o mesmo estado, e uma tarefa de três etapas, que dura segundos, não precisa de conexão aberta, reconexão à mão nem cabeçalho para contornar o proxy |
| D-067 | Fluxo de demonstração, só nos testes, para exercitar fila, worker e uma chamada ao modelo com uma vaga fictícia |
| D-068 | Uma execução ativa por usuário, garantida por índice único parcial |
| D-069 | Falhas de infraestrutura: até 3 tentativas por execução, com espera de 5 s e 30 s |
| D-070 | Execuções normalizadas até a 3FN: execução, tentativa, etapa e chamada ao LLM em tabelas separadas, sem colunas deriváveis. A exceção é o `status` da execução, de que o índice único da D-068 depende |
| D-071 | Provedor gratuito: Gemini API pelo plano gratuito do AI Studio, com o Flash-Lite como modelo padrão configurável. Motivo: lê PDF (abordagem B do D-026) e aceita JSON Schema na resposta. O plano gratuito usa os dados para treino, o que mantém a regra de só enviar conteúdo fictício ou anonimizado |
| D-072 | Chamadas ao Gemini por HTTP direto com `httpx2`, sem o SDK do Google |
| D-073 | Modos do LLM: `replay` (padrão, só gravações), `live` e `record`. Gravação ausente é erro, nunca chamada real escondida; com `APP_ENV=test`, só `replay`. Gravações versionadas em `api/llm_recordings/` |
| D-074 | Erros do provedor: limite por minuto, indisponibilidade e resposta inválida são retentáveis pelo D-069; cota diária, autenticação, pedido rejeitado e gravação ausente são permanentes. O cliente não tem retentativa própria |
| D-075 | Tabela `agent_calls` ligada à etapa, com prompts, schema e resposta como enviados e recebidos. O contexto da execução entrega um cliente que registra cada chamada; agentes continuam sem acesso ao banco |
| D-077 | CI no GitHub Actions a cada push na `main` e em pull requests: Ruff e pytest na API; ESLint, Prettier, `tsc --noEmit` e Vitest no frontend. Hook local de pre-commit (`.githooks/`) só com lint e formatação. Actions fixadas por SHA de commit |
| D-078 | Prettier no frontend com linha de 100 caracteres (igual ao Ruff), sem `eslint-config-prettier` |
| D-082 | Currículo em PDF ou DOCX, até 5 MB; PDF com até 5 páginas. O tipo é conferido pelo conteúdo do arquivo, não pela extensão |
| D-085 | `pypdf` e `python-docx` (com `lxml`) para ler PDF e DOCX, e `python-multipart` para o FastAPI receber arquivos |
| D-088 | Sem trava por execução: com um worker não há disputa. O worker reenfileira execuções `pending` há mais de 1 minuto sem job e novas tentativas vencidas há mais de 1 minuto. Limite conhecido: com vários workers, um que passe 30 s vivo sem renovar o heartbeat pode ter a execução repetida por outro |
| D-090 | Uma tabela `resumes`, com arquivo, texto, extração e conteúdo confirmado. Versões de currículo entram no MVP 2, com a otimização |
| D-092 | O acompanhamento da importação fica em `/curriculos/<id>`: diz qual currículo está sendo lido, avisa que dá para sair, explica cada etapa, mostra a prévia das seções da revisão e termina no botão "Revisar dados". Sem porcentagem nem estimativa de tempo |
| D-093 | Ordem da landing: a demonstração vem logo depois do hero, e há perguntas frequentes. Nada que o produto ainda não faz aparece nela |
| D-124 | Cada currículo tem uma só execução de importação. Importar de novo apaga a que falhou, e excluir o currículo apaga a execução junto, porque as chamadas ao modelo (`agent_calls`) guardam o texto dele. O custo é perder o histórico das importações que falharam |
| D-184 | Testes da API só para o que, se quebrar, abre falha de segurança, perde dados, trava o fluxo principal, mostra resultado errado ou gera custo, sem repetir o que outro teste já pega. Os testes de aparência dos arquivos gerados, de comportamento de biblioteca e os repetidos foram retirados em 2026-12-29 porque custavam mais manutenção do que protegiam |

## Agentes e avaliação

| ID | Decisão |
|---|---|
| D-017 | Score híbrido: o LLM classifica cada requisito com evidência e o código calcula o número |
| D-018 | Quality Validator devolve o resultado para correção |
| D-021 | Pesos do score por tipo e, se a avaliação justificar, por categoria do requisito. Os valores estão na D-108 |
| D-022 | No máximo uma tentativa de correção por agente |
| D-024 | Modelo escolhido por benchmark, entre os gratuitos e os de custo muito baixo (D-175) |
| D-025 | Conjunto de avaliação com currículos e vagas fictícios, estas baseadas em vagas reais. Currículos reais anonimizados e bases públicas ficam fora do MVP 1: anonimizar sem estragar o layout é trabalhoso, e as bases costumam estar em inglês |
| D-026 | Leitura de documentos: comparar extração de texto com envio direto do arquivo |
| D-089 | No módulo Currículos, só a leitura por texto (`pypdf` e `python-docx`) estruturado pelo LLM. O envio direto do arquivo ao modelo vai para o módulo Avaliação, onde as duas são comparadas (D-026) |
| D-094 | Datas do currículo aceitam `AAAA-MM` ou só `AAAA`. Muitos currículos trazem só o ano na formação, e o Parser não pode inventar o mês. Na revisão, o mês é opcional; no cálculo de tempo de experiência (módulo 6), o ano sem mês é aproximado |
| D-095 | A evidência de cada competência (experiência, projeto, formação ou só listada, nesta prioridade) é calculada em código, procurando o nome no texto. Nas gravações, o modelo marcou a mais com um prompt e a menos com outro. Precisa ser recalculada quando a revisão mudar o conteúdo |
| D-096 | O contrato do Resume Parser ganha `projects`: nome, descrição, tecnologias e link. Para júnior e transição de carreira, projetos são a principal evidência. Um currículo fictício de júnior com projetos entra nos exemplos |
| D-101 | Quarta classe de requisito, `not_assessable` ("não dá para avaliar pelo currículo"), fora do cálculo da nota e mostrada à parte. Só para requisitos comportamentais e de disponibilidade, nunca para técnicos, de formação ou de idioma |
| D-102 | Os 6 primeiros pares de currículo e vaga (3 de Tecnologia e 3 de Dados), com gabarito humano, ficam prontos antes de o Matching Agent ser escrito. O gabarito dos pares seguintes segue a D-177 |
| D-103 | Uma tela única, "Nova análise": escolher o currículo e colar o texto da vaga. O Rumo extrai cargo e empresa, editáveis depois, e a vaga fica salva para novas análises. Sem link de vaga, porque muitos sites bloqueiam leitura automática |
| D-104 | Os requisitos da vaga não passam por revisão antes do resultado. Nele, a pessoa troca um requisito entre obrigatório e diferencial ou o remove, e o código recalcula a nota sem chamar o LLM |
| D-105 | Nova categoria de requisito, `availability`: presencial, viagens, horário e local. Salário e benefícios são ignorados |
| D-106 | Competência só listada, sem experiência ou projeto que mostre o uso, é classificada como parcial |
| D-107 | Tempo de experiência: o LLM aponta as experiências que contam e o código soma os períodos sem sobreposição. Atende com o tempo pedido, parcial a partir da metade |
| D-108 | Pesos iniciais: obrigatório 1, diferencial 0,5, sem peso por categoria até a avaliação justificar |
| D-109 | Faixas da nota: boa a partir de 75, média de 50 a 74, baixa abaixo de 50. Obrigatório ausente não limita a nota; aparece num aviso fixo ao lado dela |
| D-110 | "Incerto" é só o resultado que o Quality Validator reprovou duas vezes. Currículo que não deixa claro se a pessoa atende é "parcial" |
| D-111 | Terceira resposta à lacuna, "Está no currículo", para contestar a análise. Nenhuma resposta muda a nota, que mede o que está no currículo |
| D-112 | A análise é um retrato: editar o currículo não a altera, e a tela avisa e oferece "Analisar de novo". Excluir um currículo ou uma vaga apaga as análises ligadas, e a confirmação diz quantas são |
| D-113 | "Analisar de novo" reaproveita os requisitos da vaga, com as correções da pessoa, e as respostas às lacunas que sobrarem, e mostra a nota anterior e a nova. Texto curto demais é barrado no envio; texto que não é vaga para a análise com o motivo; sem requisito avaliável, o resultado sai sem nota |
| D-114 | Sem comparação lado a lado no MVP 1: a página da vaga lista as análises com o currículo e a nota |
| D-115 | Painel com "Nova análise", pendências e as cinco últimas análises com nota, sem gráficos. Menu: Painel, Currículos, Vagas e, a partir do módulo 8, Currículo ATS (D-147) |
| D-116 | O MVP 2 começa pela otimização por vaga; o diagnóstico geral (Career Analyst) vem depois |
| D-117 | A otimização reordena, reescreve e destaca o que existe, sem acrescentar fatos. Um item "Tenho, mas não está no currículo" só entra depois de a pessoa dizer onde usou e o que fez |
| D-118 | Cada mudança da otimização é aprovada separadamente, com antes, depois e motivo, e há "Aceitar todas". O resultado vira uma nova versão; a original fica intacta |
| D-119 | O currículo mantém o formato do arquivo enviado, e formatar para ATS é uma opção obrigatória do produto. A formatação (módulo 8, MVP 1) usa os dados confirmados, sem LLM; o uso de palavras-chave da vaga fica na otimização (MVP 2). Motivo: o Rumo precisa entregar um currículo correto, além do diagnóstico |
| D-120 | O conjunto de avaliação usa vagas fictícias baseadas em vagas reais, porque o repositório é público |
| D-121 | No resultado, cada requisito aparece em um só cartão, com a evidência, o motivo da classificação, as respostas à lacuna e quantos pontos ele ainda vale, pela fórmula da D-108. Sem nota futura prometida, porque ela dependeria de experiências que a pessoa pode não ter |
| D-122 | O acompanhamento da análise mostra cargo, empresa e número de requisitos quando a etapa da vaga termina |
| D-123 | A revisão do currículo abre com um resumo do que foi encontrado ("3 experiências, 1 projeto e 10 competências"), com os avisos contados em um quadro logo abaixo, e os campos dos formulários trazem exemplos concretos |
| D-125 | O arquivo original fica sempre disponível para baixar. Na otimização (MVP 2), quem enviou DOCX pode manter a aparência; quem enviou PDF recebe o formato ATS, porque trocar texto dentro de um PDF não é confiável. A tela explica a diferença |
| D-126 | O currículo ATS sai em DOCX e em PDF, gerado na hora a partir dos dados confirmados. A prévia e o download ficam na tela do Currículo ATS (D-147) |
| D-127 | O Rumo avisa sobre formatação que atrapalha a triagem só quando o código detecta com segurança, começando pelo DOCX (tabelas, colunas e caixas de texto). Sem "nota ATS" |
| D-128 | No formato ATS, Habilidades vem logo depois do Resumo, para quem recruta conferir primeiro o básico da vaga. Projetos vem depois de Experiência (ou no lugar dela, se não houver) e Certificações depois de Formação. Seção vazia não aparece |
| D-129 | Publicação depois do MVP 1, com cadastro por convite e uma conta de exemplo que usa respostas gravadas |
| D-130 | Hospedagem gratuita em duas partes: a web na Vercel, plano Hobby, e a API com o worker em um só contêiner no Render, que também fornece o Redis. O Postgres fica no Neon, porque o gratuito do Render expira em 30 dias, e os arquivos também, no Object Storage do Neon, compatível com S3. Ele substitui o Cloudflare R2, que pede uma assinatura com checkout, e deixa uma conta a menos para manter; é um produto lançado em 2026, e a interface de storage permite trocar. A fila e o worker continuam como estão. O contêiner dorme após 15 minutos sem acesso e leva cerca de 1 minuto para acordar; a landing, que abre na hora pela Vercel, deve acordá-lo na publicação. O Redis gratuito perde os dados ao reiniciar, e o worker recupera as execuções pelo Postgres (D-088). Rodar tudo na Vercel foi descartado: exigiria trocar a fila por um serviço ainda em beta. API e worker cabem em 512 MB e 0,1 CPU: pico de 176 MB e partida de cerca de 30 s no Docker com esses limites (D-185). O Neon gratuito cobre cerca de 400 horas ligado por mês, e o worker o mantém acordado, então nada deve manter o contêiner acordado de propósito. A resolver na publicação: se o envio pela Vercel aceita os 5 MB da D-082 e onde guardar o contador de chamadas pagas da D-180, que zeraria com o Redis. O Hobby só permite uso pessoal ou não comercial: cobrar pelo Rumo exige o plano Pro |
| D-131 | LLM em produção: o modelo que vencer a comparação do módulo 7 (D-175), pago, com crédito pré-pago. A API direta do DeepSeek e a do Kimi ficam de fora por causa do uso dos dados: a política do DeepSeek prevê treinar com o conteúdo e o guarda na China, e currículos têm dados pessoais. Sem modelo local (Ollama) |
| D-132 | Na publicação, cada pessoa recebe créditos gratuitos de análise, no lugar do limite fixo de 5 por dia, e há um teto mensal geral de gasto. A quantidade sai do custo por análise medido no módulo 7. Vender créditos fica para depois, porque o plano Hobby da Vercel não permite uso comercial (D-130) |
| D-133 | Antes do primeiro convidado: política de privacidade, aviso no envio do currículo e exclusão completa da conta |
| D-134 | Na revisão do currículo, as competências aparecem em dois grupos, com e sem exemplo de uso no currículo, para mostrar o que ainda falta provar. Avisos não impedem a confirmação, porque a pessoa pode não ter o dado que falta |
| D-135 | Só experiências somam tempo, porque projetos não têm datas. Projetos continuam valendo como prova de uso |
| D-136 | A correção de um requisito pertence à vaga e muda a nota de todas as análises dela, para as notas continuarem comparáveis. A nota é calculada na leitura, não gravada |
| D-137 | Enviar um currículo novo no meio da "Nova análise" guarda o texto da vaga no navegador e oferece "Continuar a análise" depois da revisão |
| D-138 | O Quality Validator do MVP 1 só tem checagens em código. A checagem com LLM entra se os 6 pares de avaliação mostrarem erros que o código não pega |
| D-139 | Item incerto diz o que não foi confirmado: o trecho da vaga, o trecho do currículo ou a coerência entre classificação e evidência. Trecho que o código não encontrou no currículo não aparece como evidência |
| D-140 | Ao responder "Está no currículo", a pessoa lê que a análise pode ter errado e recebe um atalho para editar o currículo. A nota não muda |
| D-141 | Uma análise antiga, quando existe outra mais nova do mesmo currículo com a mesma vaga, oferece "Ver a mais recente" no lugar de "Analisar de novo" |
| D-142 | A nota é arredondada só na API, com meio ponto para cima, e a faixa sai da nota arredondada |
| D-143 | "Corrigir o texto" guarda o texto no navegador, apaga a vaga e abre o formulário preenchido. Se a exclusão falhar, a tela mostra "Não deu para apagar a vaga. Tente de novo." e o botão volta a funcionar |
| D-144 | O 409 `execution_in_progress` traz a execução ativa, e a mensagem ganha o link "Acompanhar", que leva à leitura ou análise em andamento |
| D-145 | Sem currículo confirmado, a Nova análise segue a ordem: esperando conferência, leitura em andamento, só leituras que falharam ("Ver currículos"), nenhum enviado |
| D-146 | Formatar o currículo em ATS e analisar a aderência a uma vaga são duas funcionalidades separadas. A versão ATS parte de um currículo confirmado e não exige vaga. No fim dela pode haver um botão que leva à Nova análise com aquele currículo escolhido |
| D-147 | O formato ATS tem item próprio no menu, "Currículo ATS", onde a pessoa escolhe um currículo confirmado ou envia outro para formatar. A edição dos dados é a revisão do módulo 5. A lista de Currículos, a página de cada currículo e o resultado da análise levam a esse item |
| D-148 | A documentação oficial é consultada antes de usar qualquer ferramenta e prevalece em caso de conflito. A pesquisa no Reddit, pelo Monid, fica só para biblioteca nova ou decisão de arquitetura, porque em mudanças comuns acrescentava pouco. Só endpoints gratuitos, para manter a D-040 |
| D-149 | A vaga mostra na lista o resultado de uma análise: a que está em andamento; se não houver, a última concluída; se não houver, a que falhou |
| D-150 | Vaga sem cargo aparece como "Análise da vaga" enquanto a análise roda e como "Vaga sem cargo informado" depois |
| D-151 | As pendências do painel são a análise em andamento e o currículo esperando conferência. Sem análise concluída nem em andamento, o painel mostra o estado guiado |
| D-152 | `GET /matches` filtra por `status`, para o painel pedir as cinco análises concluídas e, à parte, a que está em andamento |
| D-153 | A lista de vagas vai da cadastrada mais recentemente à mais antiga. O painel não lista currículos |
| D-154 | Tela nova ou mudança grande de estrutura começa com dois protótipos em HTML, e só o escolhido vai para o código. Ajuste de texto, estado de erro e correção vão direto ao código. O Figma é opcional: o limite do plano gratuito impediu o uso dele nas telas em que a regra anterior o exigia ([como funciona](05-ux-ui.md#protótipos)) |
| D-155 | O projeto inteiro sobe com um comando no Docker Compose |
| D-156 | O CI confere as regras de arquitetura de imports, sem dependência nova |
| D-157 | Cada módulo concluído ganha uma tag do git |
| D-158 | O fluxo principal do MVP 1 vem primeiro, para ser testado inteiro: módulo 6, depois módulo 8, depois as correções do teste. A avaliação (módulo 7), a infraestrutura e as refatorações (D-155, D-156, tipos gerados do OpenAPI) ficam para depois |
| D-159 | A regra da competência só listada (D-106) vale também para requisito de experiência sem tempo mínimo, porque o modelo classifica "experiência com React" ora como técnico, ora como experiência |
| D-160 | Requisito técnico ou de experiência sem tempo mínimo que o modelo deu como `missing` vira `partial` quando o nome de uma competência só listada aparece no texto dele. O código decide, sem nova chamada, porque na avaliação o modelo negou duas competências que estavam na lista e escreveu um motivo falso |
| D-161 | A landing segue a opção "a prova vem primeiro": a abertura mostra um trecho do currículo ligado a uma conclusão, a comparação entre vagas fica na demonstração e a chamada final forma um bloco só com o rodapé |
| D-162 | Idioma em nível abaixo do pedido é `partial`, porque a pessoa tem parte do que a vaga pede. Sem o idioma no currículo, `missing`. Mudou duas respostas do gabarito |
| D-163 | O desenvolvimento segue uma pipeline em skills versionadas: especificar, prototipar, dividir, implementar, entregar e fechar ([fluxo](modulos/README.md#fluxo-de-trabalho-por-módulo)). O trabalho só para para aprovação na especificação, no protótipo, na lista de tarefas, no PR e no fechamento. Parte do método vem das [skills de Matt Pocock](https://github.com/mattpocock/skills) (MIT), adaptadas em vez de instaladas, para não manter um segundo vocabulário nem um segundo lugar para decisões |
| D-164 | A fila de trabalho fica nas issues do GitHub, com uma milestone por módulo. Cada tarefa atravessa as camadas de que precisa e pode ser testada sozinha |
| D-165 | Cada tarefa tem uma branch, com commits livres. Push, PR e merge dependem do responsável pelo projeto. Trabalho em paralelo usa worktrees |
| D-166 | A revisão tem duas partes: `/code-review` procura erros de funcionamento, e o agente `revisor` confere especificação, arquitetura e clareza, com critérios escritos e evidência no código. No máximo duas rodadas por tarefa |
| D-167 | O PDF do Currículo ATS é gerado com o ReportLab: licença BSD, parágrafos e quebras de página automáticos e nenhuma instalação no sistema. Descartados o fpdf2 (LGPL e mais controle manual da posição do texto) e o WeasyPrint (exige o Pango) |
| D-168 | A prévia do Currículo ATS é desenhada na tela, e não o PDF incorporado, que costuma funcionar mal no celular. Prévia, DOCX e PDF saem da mesma lista de seções e linhas montada pela API. A tela abre direto na prévia, sem botão de gerar |
| D-169 | No Currículo ATS, o DOCX usa Arial e o PDF incorpora a Liberation Sans, livre (SIL OFL) e com as mesmas larguras. O arquivo da Arial não pode ser distribuído no repositório |
| D-170 | Os títulos de seção do Currículo ATS são só em português no MVP 1, porque o Rumo não guarda o idioma do currículo |
| D-171 | Tabelas, colunas e caixas de texto do DOCX enviado são detectadas ao abrir o Currículo ATS, sem gravar o resultado. Funciona para os currículos já enviados e dispensa migration |
| D-172 | A tela do Currículo ATS segue a opção "a folha é a tela": escolha em uma página e, na seguinte, a folha ao lado das ações no computador, com os botões de baixar fixos embaixo no celular. A opção que abria direto no último currículo foi descartada |
| D-173 | O menu do topo dá lugar a uma barra lateral com ícones no computador, que pode ser recolhida e mostrar só os ícones. No celular, um botão "Menu" abre a mesma lista abaixo do topo. Vale para todas as telas de quem entrou na conta. As abas fixas na parte de baixo foram descartadas porque ocupariam espaço em todas as telas |
| D-174 | No Currículo ATS, o nível da formação vem depois do nome do curso, como em "Sistemas de Informação – Graduação (2018 – 2022)". "Graduação em" antes do curso foi descartado porque cria frases erradas com nomes como "Curso superior de Redes" |
| D-175 | O módulo 7 compara `claude-haiku-5-5`, `gpt-6-luna` e `gemini-3.5-flash-lite`. Vence quem mais concorda com o gabarito; diferença de até 5 pontos é empate, e vence o mais barato. Quem inventar mais informação que o Gemini sai. Um só modelo atende os três agentes, para haver uma conta e uma política de dados. O DeepSeek foi descartado porque custa mais que os dois primeiros e o modo JSON dele não garante o contrato |
| D-176 | O PDF original pode ir ao modelo na leitura do currículo, se o teste mostrar que lê melhor que o texto extraído. A análise continua em chamadas separadas, sobre os dados confirmados. Mandar currículo e vaga em uma chamada só foi descartado: perderia a revisão da pessoa, os dados do Currículo ATS e o reaproveitamento dos requisitos da vaga (D-113), para economizar frações de centavo |
| D-177 | O gabarito dos 6 pares novos é feito por dois subagentes, sem ver um ao outro nem as respostas dos modelos, e o responsável decide onde discordarem. Os pares novos servem só para medir; os 6 antigos, para ajustar. O relatório informa que o gabarito é de IA e que os subagentes são da mesma família do Haiku, o que pode favorecê-lo |
| D-178 | Os pesos e as faixas da nota são conferidos contra uma avaliação geral de cada par (boa, média ou baixa), feita sem ver a nota. Comparar com a nota do gabarito não serviria, porque ela usa os mesmos pesos. Só mudam com aprovação |
| D-179 | O acesso a modelos fica atrás de uma só interface, que serve para qualquer provedor. Trocar de modelo é configuração, e um provedor novo é um cliente novo, sem mexer em agentes nem em fluxos. Motivo: preços, modelos e políticas de dados mudam em poucos meses. A interface cobre só o que os agentes usam, sem biblioteca que unifique provedores |
| D-180 | Toda chamada paga passa por limites de uso no código: por minuto, por dia, por tamanho do pedido e da resposta. A chamada é contada no Redis antes de sair e, se o contador falhar, não é feita. O limite do painel do provedor é a última barreira. Motivo: um erro em laço ou um abuso não pode virar conta alta. O limite por pessoa vem com os créditos (D-132) |
| D-181 | Os tipos do Python em `api/app` são conferidos pelo ty no CI, e um aviso já reprova. Foi comparado com mypy e pyright no próprio código: acusou menos ruído e dispensa plugin do Pydantic e exceções para o boto3. Uma versão nova pode apontar erros novos, então a atualização vai em PR próprio. Cada exceção leva o motivo ao lado |
| D-182 | Os tipos das respostas da API na web são gerados do OpenAPI pelo `@hey-api/openapi-ts`, em versão exata, porque ainda é 0.x. Só os tipos: o cliente HTTP e as consultas seguem escritos à mão. O `api/openapi.json` fica no repositório, para a web gerar os tipos sem rodar Python, e o CI acusa quando ele ou os tipos estão desatualizados. Descartados o `openapi-typescript`, em modo de manutenção, e o orval, que gera cliente e hooks e traz mais dependências |
| D-183 | Os módulos da API têm direção declarada ([tabela](02-arquitetura.md#direção-entre-os-módulos-do-backend-d-182)), e um teste reprova o import fora dela. O que um módulo de baixo precisa de um de cima é registrado na partida da API e do worker. Descartados: pôr `job_matches` em um módulo abaixo de `resumes` e `jobs`, que só esconderia a dependência em nomes de tabela, e mover as exclusões para `matching`, que tiraria a contagem de análises das respostas de currículo |
| D-185 | Na publicação, a API e o worker rodam em um processo só (`app/server.py`), com o worker em uma thread, e as migrations rodam na partida. Motivo: com 0,1 CPU, dois processos carregam as bibliotecas duas vezes, e a primeira partida levou 174 s contra 31 s. Se um dos dois parar, o processo termina com erro e o Render reinicia o contêiner. Custo: ler um arquivo grande atrasa as respostas da API. No desenvolvimento os dois seguem separados |
| D-186 | Hash de senha com o mínimo que a OWASP recomenda para o Argon2id (19 MB, 2 iterações, 1 thread), no lugar do padrão do pwdlib (64 MB, 3, 4). Motivo: com 0,1 CPU, conferir uma senha levava de 4 a 6 s, e agora leva 0,3 s. As senhas antigas continuam valendo, porque cada hash guarda os próprios parâmetros |
| D-187 | A demonstração pública (`DEMO_MODE`) cria uma conta temporária por visitante, com currículo e vaga fictícios e análise respondida pelas gravações. A conta vale 24 h, há um teto de 300 contas ativas, e cadastro, envio de arquivos, releitura, edição do currículo, edição do cargo e da empresa e vaga colada ficam fechados. Motivo: ninguém envia dado pessoal antes da D-133, e uma conta única deixaria um visitante alterar o que outro vê |

## Pendentes

| Assunto | Onde será decidido |
|---|---|
| Estrutura do perfil (tabelas ou JSONB) | Fase de carreira (D-099) |

## Adiados

Ficam para quando o projeto abrir a usuários reais: precificação e planos, aquisição de usuários, entrevistas de descoberta, fontes de cursos e competências (fase de carreira), LGPD além do mínimo da D-133, verificação do nome "Rumo" (domínio e INPI) e estrutura societária.
