# 06 — Vagas e matching

Status: concluído.

## Objetivo

A pessoa escolhe um currículo confirmado, cola o texto de uma vaga e recebe uma nota de 0 a 100, com a classificação e a evidência de cada requisito. Em cada lacuna, ela diz se tem ou não aquilo.

Entrega: cadastro da vaga por texto, os agentes Job Analyst e Matching Agent, o Quality Validator, o orquestrador, o cálculo da nota, a tela de resultado, a lista de vagas e o painel.

Fora do escopo: link de vaga, comparação lado a lado (D-114), perfil profissional (D-099), otimização do currículo (MVP 2), formato ATS (módulo 8) e calibração dos pesos (módulo 7).

**Antes do passo 4 da implementação:** os 6 pares de avaliação com gabarito (D-102).

## Decisões deste módulo

| Assunto | Escolha |
|---|---|
| Entrada (D-103) | Tela única: currículo e texto colado. Cargo e empresa são extraídos e editáveis |
| Requisitos (D-104, D-105) | Sem revisão antes do resultado. Seis categorias, com `availability` |
| Classificação (D-101, D-106) | `meets`, `partial`, `missing`, `not_assessable`. Competência só listada é `partial` |
| Tempo de experiência (D-107, D-135) | O LLM aponta as experiências e o código soma. Projetos não somam tempo |
| Nota (D-108, D-109) | Obrigatório 1, diferencial 0,5. Faixas em 75 e 50. Aviso de obrigatório ausente |
| Validator e incerto (D-110, D-138, D-139) | Checagens só em código. Incerto é o que foi reprovado duas vezes, e a tela diz o que não foi confirmado |
| Correção da vaga (D-136) | Vale para todas as análises dela |
| Currículo novo no meio da análise (D-137) | O texto da vaga fica guardado no navegador |
| Lacunas (D-099, D-111, D-140) | Três respostas, sem efeito na nota |
| Histórico (D-112, D-113, D-141) | A análise é um retrato do currículo. "Analisar de novo" reaproveita requisitos e respostas. Uma análise antiga leva à mais recente |
| Acompanhamento (D-122, D-143, D-144) | Cargo, empresa e número de requisitos ao fim da primeira etapa. "Corrigir o texto" apaga a vaga e guarda o texto antes. Execução ativa leva a "Acompanhar" |
| Sem currículo confirmado (D-145) | Quatro situações, em ordem de prioridade |
| Vagas e painel (D-149 a D-153) | Um estado por vaga, da cadastrada mais nova à mais antiga. O painel mostra pendências e cinco análises concluídas |

## Ordem de implementação

O protótipo da tela de Resultado, que liberava o passo 1, foi aprovado em 2026-12-16. No passo 6, cada tela só é construída com o protótipo dela aprovado ([fluxo](README.md#fluxo-de-trabalho-por-módulo)).

1. Tabelas e migration.
2. Nota, soma de períodos e regras de classificação, em funções puras com testes.
3. Orquestrador e Job Analyst, com uma gravação real.
4. Matching Agent e o fluxo `match.analyze` completo, com uma gravação real.
5. Rotas de análises e vagas, e a exclusão em cascata a partir do currículo.
6. Telas: nova análise, acompanhamento, resultado, vagas e painel.
7. Fechamento: comparação das telas com os protótipos, teste manual, auditorias e documentação.

## Conceitos novos

- **Orquestrador.** O código que decide qual agente roda, em que ordem, e o que fazer com a resposta. Aqui ele é uma função comum: o fluxo é conhecido, e nenhum agente escolhe o próximo passo.
- **Validar e corrigir.** Depois da resposta, o código procura erros que consegue provar, como uma citação que não existe no currículo. Se achar, chama o agente mais uma vez e informa o que estava errado.
- **Evidência verificável.** O agente devolve o caminho do item (`experiences.0`) e o trecho copiado. O código confere se o trecho está mesmo ali.
- **Retrato (snapshot).** A análise guarda uma cópia do currículo usado. Sem ela, editar o currículo deixaria evidências apontando para textos que mudaram.
- **Valor calculado na leitura.** A nota não é coluna: sai das classificações, dos tipos e dos pesos. Assim, corrigir a vaga nunca deixa uma nota velha gravada.

## Fluxos

### Nova análise

```mermaid
sequenceDiagram
    participant W as Navegador
    participant A as API
    participant DB as Postgres
    participant Q as Fila
    participant K as Worker
    W->>A: POST /matches (currículo, texto da vaga)
    A->>DB: vaga + análise + execução (uma transação)
    A->>Q: enfileira a execução
    A-->>W: 201
    K->>K: Job Analyst + checagem
    K->>DB: cargo, empresa e requisitos
    W->>A: GET /matches/{id} (mostra o que foi achado)
    K->>K: Matching Agent + checagem
    K->>K: aplica as regras de classificação
    K->>DB: itens da análise
    W->>A: GET /matches/{id} (resultado)
```

O fluxo `match.analyze` tem três etapas:

| Etapa | Nome na tela | O que faz |
|---|---|---|
| `analyzing_job` | Analisando a vaga | Job Analyst, checagem e gravação dos requisitos. Se a vaga já tem requisitos, termina na hora, sem chamar o LLM |
| `comparing_requirements` | Comparando os requisitos | Matching Agent e checagem |
| `checking_result` | Conferindo o resultado | Regras em código, respostas herdadas e gravação dos itens |

### Orquestrador

`run_checked` recebe a chamada do agente e a função de checagem:

1. Chama o agente e checa a resposta. Sem problemas, devolve o resultado.
2. Com problemas, chama o agente **mais uma vez**, com a lista de problemas no prompt (D-022).
3. Se ainda houver problemas, devolve o resultado com eles. Os itens afetados guardam o motivo da incerteza ([checagens](#checagens-do-validator)).

Resposta fora do schema não passa por aqui: continua sendo `llm_invalid_response`, com as tentativas da execução (D-074).

### Resultado

1. A pessoa responde às lacunas (`partial` e `missing`). Cada resposta é gravada na hora e pode ser trocada ou desfeita.
2. Ela pode trocar um requisito entre obrigatório e diferencial, removê-lo ou restaurá-lo. A tela busca a análise de novo, com a nota recalculada sem LLM.
3. Se o currículo foi confirmado de novo depois da análise, aparece "O currículo mudou depois desta análise", com "Analisar de novo".
4. Se já existe uma análise concluída mais nova, do mesmo currículo com a mesma vaga, aparece "Há uma análise mais nova", com "Ver a mais recente" no lugar de "Analisar de novo".

### Analisar de novo

Cria outra análise com o mesmo currículo e a mesma vaga. Os requisitos, com as correções, são reaproveitados. As respostas "Tenho, mas não está no currículo" e "Não tenho" passam para os requisitos que continuam sendo lacuna. "Está no currículo" não passa, porque contesta uma análise específica. O resultado mostra a nota anterior e a nova.

### Exclusão

Excluir um currículo ou uma vaga apaga as análises ligadas e as execuções delas, porque `agent_calls` guarda os textos enviados ao modelo (mesmo motivo da D-124). A confirmação diz quantas análises serão apagadas. Com uma análise em andamento, responde 409.

## Regras de negócio

**Entrada**
1. Só currículo confirmado pode ser analisado.
2. O texto da vaga tem de 200 a 15.000 caracteres, sem contar espaços nas pontas.
3. Cada texto colado cria uma vaga. Uma execução ativa por usuário (D-068).

**Requisitos**
4. Cada requisito traz o trecho da vaga de onde saiu. Requisitos unidos por "e" são separados; alternativas ("Python ou Java") ficam em um só.
5. Salário, benefícios e tarefas do dia a dia não são requisitos.
6. Texto que não é vaga encerra a execução com `not_a_job_posting`; vaga sem nenhum requisito, com `job_without_requirements`. Os dois são permanentes.
7. As correções do tipo e as remoções pertencem à vaga e valem para todas as análises dela. Requisito com o mesmo texto de outro, se continuar repetido na segunda resposta, é descartado, e fica só o primeiro.

**Classificação**
8. Na resposta do agente, `meets` e `partial` exigem ao menos uma evidência; `missing` e `not_assessable` não têm nenhuma. Em requisito com tempo mínimo, quem decide é a regra 12, e esta não se aplica.
9. `not_assessable` só vale para `behavioral` e `availability`.
10. Idioma em nível abaixo do pedido é `partial`; idioma que o currículo não cita é `missing` (D-162).
11. Requisito `technical`, ou `experience` sem tempo mínimo, cuja única evidência está na lista de competências vira `partial`, se a competência estiver marcada como `explicitly_listed` (D-095, D-106, D-159). Quando isso muda a classificação, o código também escreve o motivo: "Aparece só na lista de competências, sem experiência ou projeto que mostre o uso." Pelo mesmo motivo, vira `partial` o requisito desses tipos que veio `missing` quando o nome de uma competência `explicitly_listed` aparece, como palavra inteira, no texto do requisito; a evidência passa a ser essa competência (D-160).
12. Requisito com tempo mínimo é classificado pelo código: `meets` com o tempo pedido, `partial` a partir da metade e `missing` abaixo disso. Só experiências contam, porque projetos não têm datas no contrato. O motivo escrito pelo modelo é descartado, e a tela mostra a conta. As evidências das experiências contadas ficam, mesmo quando o resultado é `missing`.
13. Soma de períodos: meses sobrepostos contam uma vez; o mês final é incluído; fim nulo vale até a data da análise; ano sem mês conta como julho; experiência sem início não conta.
14. Nome, e-mail, telefone e links não são enviados ao Matching Agent, que não precisa deles.

**Nota**
15. `nota = 100 × soma(peso × valor) / soma(peso)`, arredondada para inteiro, com meio ponto sempre para cima (74,5 vira 75). A faixa sai da nota arredondada. A conta é feita só na API, com `Decimal`. Requisitos removidos e `not_assessable` ficam fora.
16. Sem requisito avaliável, não há nota.
17. Pontos que um requisito ainda vale: `100 × peso × (1 − valor) / soma(peso)`.
18. O aviso ao lado da nota conta os obrigatórios `missing`, não os parciais.
19. Item incerto entra na nota com a classificação que tem. O resultado informa quantos são, somando a incerteza do requisito e a da classificação. Cada requisito conta uma vez, e os removidos não contam.
20. Evidência com caminho ou trecho que o código não encontrou não é gravada nem exibida. Experiência contada que não existe é ignorada na soma.

**Acesso**
21. Toda consulta é filtrada pelo usuário autenticado; vaga ou análise de outra pessoa responde 404.
22. Os textos da vaga e do currículo entram nos prompts como dados, separados das instruções.

### Checagens do Validator

| Agente | O código reprova quando |
|---|---|
| Job Analyst | o trecho citado não está no texto da vaga; há requisito repetido |
| Matching Agent | falta ou sobra requisito; o caminho da evidência não existe; o trecho não está naquele item; as regras 8 e 9 são quebradas; uma experiência contada não existe |

O que continua reprovado na segunda resposta vira um código em `uncertain_reason`. Se houver mais de um, vale o primeiro desta ordem:

| Onde | Código | Quando | Texto na tela |
|---|---|---|---|
| Requisito | `job_quote_not_found` | O trecho não está na vaga | Não achamos na vaga o trecho que pede isto. |
| Item | `resume_evidence_not_found` | O caminho ou o trecho não existe, falta evidência ou uma experiência contada não existe | Não achamos no currículo o trecho que comprova isto. |
| Item | `inconsistent_classification` | Há evidência em `missing` ou `not_assessable`, ou a regra 9 foi quebrada | A classificação e a evidência desta análise não combinam. |

A comparação de trechos ignora maiúsculas e espaços repetidos. Se faltar ou sobrar requisito também na segunda resposta, a etapa falha com `llm_invalid_response`, porque não há resultado completo para mostrar.

### Erros

| Situação | Resposta | `code` | Texto |
|---|---|---|---|
| Texto com menos de 200 caracteres | 422 | `job_text_too_short` | O texto está curto demais. Cole a descrição completa da vaga. |
| Texto com mais de 15.000 caracteres | 422 | `job_text_too_long` | O texto passa de 15 mil caracteres. Cole só a descrição da vaga. |
| Currículo não confirmado | 409 | `resume_not_confirmed` | Confirme os dados deste currículo antes de analisar uma vaga. |
| Execução ativa | 409 | `execution_in_progress` | (texto do módulo 3). A tela mostra o link "Acompanhar", que leva à leitura ou análise em andamento a partir de `active_execution` (D-144) |
| Tentar de novo uma análise que não falhou | 409 | `match_not_failed` | Esta análise não falhou. |
| Excluir durante a análise | 409 | `execution_in_progress` | Há uma análise em andamento. Espere terminar para excluir. |
| Vaga inexistente ou de outra pessoa | 404 | `job_not_found` | Não encontramos essa vaga. |
| Análise inexistente ou de outra pessoa | 404 | `match_not_found` | Não encontramos essa análise. |
| Requisito que não é da análise ou da vaga | 404 | `match_item_not_found`, `requirement_not_found` | Não encontramos esse requisito. |
| Resposta a requisito que não é lacuna | 422 | `item_not_a_gap` | Só dá para responder a um requisito que falta ou é atendido em parte. |
| Não é vaga (na execução) | etapa falha | `not_a_job_posting` | O texto não parece ser de uma vaga. Cole a descrição com os requisitos. |
| Vaga sem requisitos (na execução) | etapa falha | `job_without_requirements` | Não encontramos requisitos no texto. Confira se a descrição está completa. |

## Concorrência, transações e idempotência

**Tratado:**
- **Criar a análise.** Vaga, análise e execução entram em uma transação. O job só vai para a fila depois do commit. Se a fila falhar, as linhas são apagadas e a API responde o erro.
- **Clique duplo ou duas abas.** O índice de uma execução ativa deixa passar uma; a outra recebe 409 e não grava nada.
- **Nova tentativa do worker.** Se a vaga já tem requisitos, a primeira etapa não chama o LLM de novo. A última etapa substitui os itens da análise em uma transação, então repetir não duplica.
- **Gravação no meio da etapa.** Cada chamada ao LLM faz commit em `agent_calls`. Por isso, as linhas da etapa só são adicionadas à sessão depois da última chamada.
- **Corrigir a vaga durante uma análise.** O Matching Agent classifica todos os requisitos, inclusive os removidos, e a leitura filtra. Remover ou restaurar nunca deixa uma análise sem item.
- **Responder duas vezes.** A resposta é um valor só; repetir não muda nada.

**Limites conhecidos, sem código:**
- Duas abas corrigindo a mesma vaga ou a mesma lacuna: vale a última gravação.
- Colar a mesma vaga duas vezes cria duas vagas.
- Mudar os pesos na configuração muda a nota das análises antigas.
- Um currículo com instruções escondidas pode influenciar a classificação. As citações são conferidas, o sentido não, e o efeito fica na conta da própria pessoa.
- Repetir a análise sem mudanças pode dar um resultado um pouco diferente. A consistência é medida no módulo 7.

## Dados

`job_opportunities`

| Campo | Tipo | Restrição |
|---|---|---|
| `id` | UUID | Chave primária, UUIDv7 |
| `user_id` | UUID | FK `users.id`, `on delete cascade`, indexado |
| `description` | `text` | Texto colado |
| `title` | `varchar(160)` | Nulo até a análise ou se a vaga não informa |
| `company` | `varchar(160)` | Idem |
| `created_at` | `timestamptz` | Obrigatório |

`job_requirements`

| Campo | Tipo | Restrição |
|---|---|---|
| `id` | UUID | Chave primária |
| `job_id` | UUID | FK `job_opportunities.id`, `on delete cascade` |
| `position` | `integer` | Único com `job_id` |
| `text` | `text` | Requisito em uma frase curta |
| `source_quote` | `text` | Trecho da vaga |
| `type` | `varchar(10)` | `required` ou `preferred` (`CHECK`) |
| `category` | `varchar(15)` | Uma das seis (`CHECK`) |
| `min_experience_months` | `integer` | Nulo quando a vaga não pede tempo; maior que zero |
| `uncertain_reason` | `varchar(40)` | Nulo ou `job_quote_not_found` (`CHECK`) |
| `removed_at` | `timestamptz` | Preenchido quando a pessoa remove |

`job_matches`

| Campo | Tipo | Restrição |
|---|---|---|
| `id` | UUID | Chave primária, UUIDv7 |
| `job_id` | UUID | FK `job_opportunities.id`, `on delete cascade`, indexado |
| `resume_id` | UUID | FK `resumes.id`, `on delete cascade`, indexado |
| `execution_id` | UUID | FK `agent_executions.id`, `on delete set null`, único |
| `resume_content` | `jsonb` | Cópia do conteúdo confirmado |
| `resume_confirmed_at` | `timestamptz` | Cópia de `resumes.confirmed_at`; se for diferente do atual, o currículo mudou |
| `created_at` | `timestamptz` | Obrigatório; também é a data usada na soma de períodos |

`job_match_items`

| Campo | Tipo | Restrição |
|---|---|---|
| `id` | UUID | Chave primária |
| `match_id` | UUID | FK `job_matches.id`, `on delete cascade` |
| `requirement_id` | UUID | FK `job_requirements.id`, `on delete cascade`; único com `match_id` |
| `classification` | `varchar(15)` | Uma das quatro (`CHECK`) |
| `reason` | `text` | Uma frase em português; nulo em requisito com tempo mínimo (regra 12) |
| `evidence` | `jsonb` | Lista de `{path, quote}`, só com trechos encontrados |
| `experience_months` | `integer` | Tempo somado pelo código; nulo sem tempo mínimo |
| `uncertain_reason` | `varchar(40)` | Nulo, `resume_evidence_not_found` ou `inconsistent_classification` (`CHECK`) |
| `gap_answer` | `varchar(20)` | `has_not_listed`, `does_not_have` ou `is_in_resume`; nulo sem resposta |

O dono da análise é o dono da vaga, então `job_matches` não repete `user_id`. Nota, faixa, pontos, nota anterior e origem da evidência são calculados na leitura. O estado da análise (`analyzing`, `failed`, `done`) sai da execução.

## API

| Rota | Entrada | Saída |
|---|---|---|
| `POST /matches` | `resume_id` e `job_description`, ou `resume_id` e `job_id` | 201 com a análise |
| `GET /matches` | `job_id`, `status` e `limit`, opcionais | Lista, da mais nova à mais antiga: vaga, currículo, estado e nota |
| `GET /matches/{id}` | | Vaga (com o texto colado), currículo, execução, nota, faixa, `score_parts`, itens, nota anterior, aviso de currículo alterado, `newer_match_id` e `requirement_count` |
| `POST /matches/{id}/retries` | | 201; só quando a última execução falhou. A nova substitui a que falhou |
| `PUT /matches/{id}/items/{item_id}/answer` | `answer`, que pode ser nulo | 200 com a análise; 422 se o item não é lacuna |
| `GET /jobs` | | Lista, da cadastrada mais nova à mais antiga: cargo, empresa, data, número de análises e `latest_match` (estado e nota), nulo sem análise |
| `GET /jobs/{id}` | | Vaga e requisitos, inclusive os removidos |
| `PATCH /jobs/{id}` | `title`, `company` | 200 |
| `PATCH /jobs/{id}/requirements/{requirement_id}` | `type`, `removed` | 200 |
| `DELETE /jobs/{id}` | | 204; 409 durante uma análise |

Em `GET /matches/{id}`:
- `score_parts` traz, para `required` e `preferred`, o peso, a soma obtida e a soma possível, sem arredondar. É a base de "Como a nota é calculada".
- Cada evidência traz `source`, o nome do item no retrato do currículo: "Assistente Administrativa, Distribuidora Pinhão Exemplo" em uma experiência, o nome do projeto, o curso e a instituição, ou o nome da seção.
- `requirement_count` conta os requisitos da vaga. Fica disponível ao fim da primeira etapa, quando ainda não há itens.
- `newer_match_id` é a análise concluída mais recente do mesmo currículo com a mesma vaga; nulo se a aberta for a mais recente.

`GET /resumes` passa a trazer `match_count`, para a confirmação de exclusão, e `confirmed_at`, para a escolha do currículo.

O achado da D-122 não muda o contrato da execução: quando a etapa `analyzing_job` termina, a tela busca `GET /matches/{id}`, que já traz cargo, empresa e `requirement_count`.

Organização no backend:
- `app/modules/jobs/`: `router.py`, `service.py`, `models.py`, `schemas.py`.
- `app/modules/matching/`: os mesmos quatro, `analysis_flow.py` (o fluxo), `scoring.py` (nota, faixa e pontos), `experience_time.py` (soma de períodos) e `result_rules.py` (regras 11, 12 e 20).
- `app/agents/orchestrator.py`: `run_checked`.
- `app/agents/job_analyst/` e `app/agents/matching/`: `agent.py`, `prompts.py`, `contract.py` e `checks.py`.

`matching` lê as tabelas de `resumes` e `jobs`. No sentido contrário, os services de `resumes` e `jobs` só usam `matching/links.py`, que conta as análises ligadas e apaga as execuções delas, sem importar os outros módulos. `GET /jobs` é respondida por `matching`, porque mostra o estado e a nota da análise.

## Agentes e contratos

**Job Analyst.** Entrada: o texto da vaga. Saída:

```python
class JobRequirement(BaseModel):
    text: str
    source_quote: str  # trecho copiado da vaga
    type: Literal["required", "preferred"]
    category: Literal["technical", "experience", "education", "language",
                      "behavioral", "availability"]
    min_experience_months: int | None

class JobAnalysis(BaseModel):
    is_job_posting: bool
    title: str | None
    company: str | None
    requirements: list[JobRequirement]
```

**Matching Agent.** Entrada: os requisitos numerados e o currículo em JSON, sem os dados da regra 14. Saída:

```python
class Evidence(BaseModel):
    path: str   # item do currículo, ex.: "experiences.0"
    quote: str  # trecho copiado desse item

class RequirementAssessment(BaseModel):
    position: int
    classification: Literal["meets", "partial", "missing", "not_assessable"]
    evidence: list[Evidence]
    counted_experiences: list[int]  # só para requisito com tempo mínimo
    reason: str                     # uma frase, em português

class MatchAssessment(BaseModel):
    items: list[RequirementAssessment]
```

**Quality Validator.** São as funções de `checks.py`: recebem a entrada e a saída do agente e devolvem a lista de problemas, cada um com a posição do requisito e um texto que volta no prompt da correção.

## Interface

Siga `05-ux-ui.md`, a skill `laws-uiux` e a identidade de `01-fundacao.md`.

### Nova análise (`/analises/nova`)

Protótipo aprovado em 2026-12-16.

- **Currículo.** Só os confirmados, do mais recente ao mais antigo, cada um com o título e "Confirmado em <data>". Três ficam à vista; os outros aparecem em "Mostrar mais N". O mais recente já vem escolhido. Com currículos ainda sem conferência, o aviso "Falta conferir os dados de N currículos." traz o link "Ver currículos".
- **Texto da vaga.** Campo grande e o botão "Analisar vaga". O contador aparece a partir de 14 mil caracteres e ignora espaços nas pontas, como a regra 2. Texto longo demais mostra o aviso na hora, ao lado do contador. Texto curto demais só avisa ao clicar em "Analisar vaga", nunca enquanto a pessoa digita, e o foco vai para o campo.
- Vindo da página de uma vaga, o texto já está salvo e só o currículo é pedido.
- **Sem currículo confirmado:** estado guiado, conforme o caso ([situações](#sem-currículo-confirmado)).
- **Enviar outro currículo** guarda o texto colado (D-137). Depois de confirmar os dados, a pessoa volta com o texto e o currículo novo preenchidos, e a tela diz "O currículo novo já está escolhido e o texto da vaga continua aqui."

#### Depois de confirmar o currículo

Na revisão do currículo (módulo 5), a barra do rodapé passa a mostrar "Dados confirmados." e o botão "Analisar uma vaga", que abre a Nova análise com esse currículo escolhido. Se há texto de vaga guardado (D-137), o botão diz "Continuar a análise".

#### Sem currículo confirmado

Quatro situações, na ordem de prioridade, com a ação que leva ao próximo passo (D-145):

| Situação | Título | Texto | Ação |
|---|---|---|---|
| Há currículo lido esperando conferência | Falta conferir seu currículo | Confirme os dados que o Rumo leu. Depois disso, dá para analisar vagas com eles. | Revisar dados |
| Há leitura em andamento | Seu currículo ainda está sendo lido | Quando a leitura terminar, confira os dados para analisar uma vaga. | Acompanhar a leitura |
| Só há leituras que falharam | A leitura do seu currículo não terminou | Tente ler o arquivo de novo ou envie outro currículo. | Ver currículos |
| Nenhum currículo enviado | Envie um currículo primeiro | A análise compara a vaga com um currículo que você já conferiu. | Enviar currículo |

### Acompanhamento (`/analises/<id>`)

Usa o `ExecutionProgress`. Protótipo aprovado em 2026-12-16.

- **Título.** Antes da primeira etapa terminar, "Análise da vaga", com o aviso "O cargo e a empresa aparecem aqui na primeira etapa." Depois, o cargo vira o título (ou "Vaga sem cargo informado", se a vaga não traz um), com a empresa logo abaixo e, em texto menor, "Currículo <título>".
- **Primeira etapa.** Ao terminar, a descrição dela diz "9 requisitos encontrados." (ou "1 requisito encontrado."). A tela busca `GET /matches/{id}` nesse momento.
- Ao fim, o botão "Ver resultado".
- **Corrigir o texto.** Em `not_a_job_posting` e `job_without_requirements` a nova tentativa falharia do mesmo jeito, então a ação é "Corrigir o texto", que apaga a vaga e volta ao formulário com o texto preenchido:
  1. O texto da vaga (que `GET /matches/{id}` já traz) e o currículo da análise são guardados no navegador, no mesmo rascunho da D-137, antes de qualquer chamada.
  2. `DELETE /jobs/{id}` apaga a vaga, a análise e a execução. Enquanto espera, o botão mostra que está trabalhando e não aceita outro clique.
  3. Com 204, a tela abre `/analises/nova` com o rascunho aplicado e o rascunho é apagado do navegador.
  4. Se a exclusão falhar (D-143), a pessoa continua na tela de acompanhamento e abaixo do botão aparece "Não deu para apagar a vaga. Tente de novo.", com o botão funcionando. O rascunho é apagado, porque a vaga continua existindo com o texto: nenhum dos dois caminhos perde o que foi colado.
- Para isso o `ExecutionProgress` precisa aceitar, em `failureAction`, uma ação além de um link ([módulo 3](03-execucoes-e-fila.md#progresso-da-execução)).

### Resultado (`/analises/<id>`)

Protótipo aprovado em 2026-12-16.

A nota fica sempre visível: coluna fixa ao lado dos requisitos no desktop, faixa abaixo do menu no celular.

De cima para baixo:
1. Cargo, empresa e currículo usado. Aviso de análise mais nova ou, se não houver, de currículo alterado.
2. Nota com o anel, a faixa ("Boa aderência", "Aderência média", "Aderência baixa"), "Falta 1 requisito obrigatório" e quantos itens são incertos. Em uma nova análise, "Antes 58, agora 71". "Como a nota é calculada", recolhido, traz os pesos e as somas por tipo.
3. Lacunas, obrigatórias primeiro e, em cada tipo, da que mais vale pontos para a que menos vale. Cada cartão traz classificação, evidência, motivo, pontos que ainda vale e as três respostas. Em requisito com tempo, o motivo é só a conta: "A vaga pede 2 anos e o currículo soma 1 ano e 7 meses."
4. Próximo passo, conforme as respostas (tabela abaixo).
5. Requisitos atendidos, com a evidência.
6. "Não dá para avaliar pelo currículo", à parte e fora da nota.
7. Removidos, em uma lista recolhida com "Restaurar".

**Sem nota.** "Esta vaga não tem requisitos que o currículo permita avaliar." Se a pessoa removeu tudo: "Você removeu todos os requisitos. Restaure pelo menos um para ver a nota."

**Respostas.** Depois de respondida, a lacuna mostra só a resposta, o efeito dela e "Trocar resposta", que também permite apagá-la. Em "Está no currículo", o efeito é "A análise pode ter errado. A nota não muda, mas você pode deixar esse trecho mais claro e analisar de novo", com o atalho para editar o currículo.

**Correção.** O menu de cada requisito mostra o trecho da vaga, "Tornar diferencial" ou "Tornar obrigatório", "Remover da análise" e o aviso de que a correção vale para todas as análises da vaga. Cada correção gera um toast com a mudança, como "A nota foi de 63 para 68", e "Desfazer".

**Próximo passo:**

| Situação | O que aparece |
|---|---|
| Há itens "Tenho, mas não está no currículo" | "Você tem 3 itens que faltam no currículo", com a lista e "Editar currículo" |
| Falta responder | Quantos requisitos estão sem resposta |
| Tudo respondido, sem nada para incluir | "Nada para incluir no currículo", com "Analisar outra vaga" |
| Nenhuma lacuna | "Seu currículo atende a todos os requisitos avaliados", com "Analisar outra vaga" |

**Incerto.** O cartão traz o texto do motivo, pela tabela das checagens. Se o requisito e a classificação forem incertos, aparecem os dois textos.

### Vagas (`/vagas` e `/vagas/<id>`) e painel

Protótipo aprovado em 2026-12-16.

- **Lista.** Da vaga cadastrada mais recentemente à mais antiga (D-153); analisar de novo não muda a posição. Cada uma traz o resultado de uma análise (D-149), o cargo, a empresa (a linha some se não houver), o número de análises e "Adicionada em <data>". Vazia: estado guiado com "Nova análise".
- **Sem cargo** (D-150). Com a análise em andamento, o título é "Análise da vaga"; depois, "Vaga sem cargo informado". Vale para a lista, a vaga e o painel.
- **Vaga.** Cargo e empresa editáveis, texto original recolhido e análises com currículo, data e nota. O botão diz "Analisar com outro currículo" ou, sem análises, "Analisar com um currículo". Excluir em vermelho, com confirmação.
- **Painel** (D-115, D-151). "Nova análise", pendências e as cinco últimas análises concluídas (`GET /matches?status=done&limit=5`); a que está em andamento é pedida à parte (D-152). Pendências são a análise em andamento e o currículo esperando conferência; falha e leitura em andamento não entram. Sem análise concluída nem em andamento, mostra "Analise sua primeira vaga" ou a situação [sem currículo confirmado](#sem-currículo-confirmado). O painel não lista currículos.
- O menu passa a ter Painel, Currículos e Vagas.

## Testes

Backend (LLM simulado ou gravado, sem rede):
- nota: pesos, meio ponto para cima (74,5 vira 75), somas por tipo, removidos, `not_assessable`, sem nota, limites das faixas (49, 50, 74 e 75) e pontos;
- períodos: sobreposição, emprego atual, ano sem mês, sem início, limites da metade e do total;
- checagens: um teste por motivo de reprovação e por código de incerteza; trecho não encontrado não é gravado; requisito repetido é descartado;
- regras 11 e 12: o motivo acompanha a classificação; tempo abaixo da metade mantém as evidências;
- orquestrador: aprova de primeira, corrige na segunda, devolve como incerto, nunca faz a terceira chamada;
- fluxo: grava requisitos e itens; nova tentativa não repete o Job Analyst nem duplica itens; não é vaga; sem requisitos;
- nova análise: herda duas das respostas, não herda a contestação, traz a nota anterior; a análise antiga aponta a mais recente;
- listas: estado da vaga nas três situações, ordem das vagas e filtro `status`;
- rotas: criação com execução ativa e com a fila fora sem sobrar linha; currículo não confirmado; correção da vaga muda a nota; exclusões apagam análises, execuções e chamadas;
- isolamento: 404 em todas as rotas para outra pessoa;
- os dados da regra 14 não aparecem no prompt do Matching Agent.

Frontend (Vitest): validação do formulário, textos de erros, ordem dos cartões, aviso de obrigatórios no singular e no plural, textos da nota.

## Critérios de aceite

- Testes do backend e do frontend passando; Ruff, tipos e lint limpos.
- Uma análise real em `record` com um par fictício da avaliação, com tokens e duração anotados aqui.
- Os 6 pares rodados uma vez, com a concordância por requisito anotada. O resultado é a linha de base do módulo 7 e não reprova o módulo.
- No navegador, em `replay`: análise completa, saída e volta durante o processamento, texto que não é vaga, respostas às lacunas, correção da vaga com a nota mudando, currículo alterado e nova análise, exclusão de vaga e de currículo. Em 375 px e no desktop, com contraste e alvos medidos.
- `pip-audit` e `pnpm audit` sem vulnerabilidades.

## Riscos

1. **Citação com palavras trocadas.** O modelo pode parafrasear em vez de copiar, e a checagem reprovaria uma análise correta. Medir na gravação real; se for frequente, ajustar o prompt antes de afrouxar a regra.
2. **Requisitos demais.** Uma vaga longa gera uma resposta longa. Acompanhar os tokens e a duração antes de dividir a comparação em mais chamadas.
3. **Plano gratuito.** Cada análise nova faz de 2 a 4 chamadas. O limite de 15 por minuto comporta o uso de uma pessoa.

## Questões em aberto

Nenhuma.

## Como funciona

A análise é assíncrona: a API grava vaga, análise e execução, enfileira e responde; o worker roda o fluxo `match.analyze` e a tela acompanha pelo SSE do módulo 3.

| Parte | Onde está |
|---|---|
| Rotas e regras das análises | `api/app/modules/matching/` (`service.py` grava, `reading.py` monta as respostas) |
| Vagas e requisitos | `api/app/modules/jobs/` |
| Fluxo `match.analyze` | `api/app/modules/matching/analysis_flow.py` |
| Agentes e suas checagens | `api/app/agents/job_analyst/` e `api/app/agents/matching/` |
| Segunda tentativa com os problemas apontados | `api/app/agents/orchestrator.py` |
| Nota, soma de períodos e regras 11 e 12 | `scoring.py`, `experience_time.py` e `result_rules.py`, em `matching/` |
| Nova análise, acompanhamento e resultado | `web/src/features/matching/` (`new-match/`, `progress/`, `result/`) |
| Vagas e painel | `web/src/features/matching/jobs/` e `web/src/features/dashboard/` |

O que o código não deixa óbvio:

- A nota não é gravada. Ela é calculada a cada leitura, por isso corrigir a vaga muda a nota de todas as análises dela.
- `GET /jobs` é respondido pelo módulo `matching`, porque a lista mostra o resultado da análise e `jobs` não conhece análises.
- Respostas e correções da mesma análise são gravadas uma por vez no navegador (`scope` do TanStack Query). Sem isso, uma resposta atrasada esconderia o clique seguinte.
- Lista de vagas, vaga e painel consultam a API a cada 3 segundos só enquanto há análise em andamento.
- Em `replay`, só têm resposta gravada os pares `tech-junior` e `tech-senior` de `evals/matching/`.

### Linha de base da avaliação

Os 6 pares de `evals/matching/`, rodados uma vez em 2026-12-21 com `gemini-3.5-flash-lite`, em `record`, pela fila e pelo worker. As gravações não foram versionadas.

| Par | Classificações iguais ao gabarito | Nota | Nota do gabarito | Tokens (entrada + saída) | Duração |
|---|---|---|---|---|---|
| dados-junior | 8 de 10 | 73 | 63 | 1.891 + 1.382 | 7,9 s |
| dados-pleno | 8 de 11 | 82 | 76 | 1.981 + 1.564 | 19,6 s |
| dados-senior | 9 de 11 | 71 | 71 | 2.021 + 1.749 | 10,9 s |
| tech-junior | 9 de 10 | 86 | 81 | 2.005 + 1.470 | 10,7 s |
| tech-pleno | 8 de 10 | 81 | 72 | 2.028 + 1.803 | 5,6 s |
| tech-senior | 9 de 10 | 84 | 86 | 2.030 + 1.728 | 11,4 s |

- **Job Analyst:** achou os 62 requisitos, todos com o tipo e o tempo mínimo certos, e 59 com a mesma categoria. Trouxe um a mais: "trabalho remoto", em `tech-pleno`.
- **Matching Agent:** 51 de 62 classificações iguais (82%). A nota ficou, em média, 5 pontos distante da do gabarito, e a faixa mudou em um par (`tech-pleno`).
- **Checagens:** nenhuma resposta foi reprovada, então cada análise fez 2 chamadas com resposta. Não houve citação com palavras trocadas (risco 1).
- **Falhas do provedor:** duas respostas 503 em `tech-senior`, resolvidas pela nova tentativa. A duração soma as tentativas, sem a espera entre elas.

Depois da D-160 e do gabarito revisto pela D-162, as mesmas respostas gravadas dão 55 de 62 (89%): `dados-pleno` vai a 88 e `dados-senior` a 76, porque as outras diferenças puxam a nota para cima.

As 11 diferenças da rodada:

| O que aconteceu | Casos |
|---|---|
| Mais generoso que o gabarito, `meets` em vez de `partial` | Excel avançado, SQL (2), microsserviços, 2 anos em engenharia de dados (contou os empregos de analista) |
| Idioma abaixo do nível pedido veio `partial`, e o gabarito dizia `missing`. O gabarito passou a `partial` (D-162) | Inglês (2) |
| Competência que está na lista do currículo veio `missing`, contra a regra 11. Corrigido em código (D-160) | Airflow, MLflow |
| `not_assessable` em vez de `partial` ou `meets` | Boa comunicação, plantão em fins de semana |

Limites conhecidos:

- O modelo varia entre rodadas. Com o prompt da D-162, `tech-junior` e `tech-senior` foram gravados de novo: o idioma não mudou, mas o Git de `tech-junior` passou a citar a lista de competências em vez do projeto, e a regra 11 o fez `partial`. A variação ainda não foi medida.
