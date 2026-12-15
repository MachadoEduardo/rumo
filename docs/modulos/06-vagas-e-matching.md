# 06 — Vagas e matching

Status: especificação aprovada em 2026-12-15. A implementação começa depois do módulo 5.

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
| Validator e incerto (D-110, D-138) | Checagens só em código. Incerto é o que foi reprovado duas vezes |
| Correção da vaga (D-136) | Vale para todas as análises dela |
| Currículo novo no meio da análise (D-137) | O texto da vaga fica guardado no navegador |
| Lacunas (D-099, D-111) | Três respostas, sem efeito na nota |
| Histórico (D-112, D-113) | A análise é um retrato do currículo. "Analisar de novo" reaproveita requisitos e respostas |
| Acompanhamento (D-122) | Cargo, empresa e número de requisitos ao fim da primeira etapa |

## Ordem de implementação

O passo 1 começa com o protótipo da tela de Resultado aprovado. No passo 6, cada tela só é construída com o protótipo dela aprovado ([fluxo](README.md#fluxo-de-trabalho-por-módulo)).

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
3. Se ainda houver problemas, devolve o resultado com eles. Os itens afetados ficam marcados como incertos.

Resposta fora do schema não passa por aqui: continua sendo `llm_invalid_response`, com as tentativas da execução (D-074).

### Resultado

1. A pessoa responde às lacunas (`partial` e `missing`). Cada resposta é gravada na hora e pode ser trocada ou desfeita.
2. Ela pode trocar um requisito entre obrigatório e diferencial, removê-lo ou restaurá-lo. A nota é recalculada sem LLM.
3. Se o currículo foi confirmado de novo depois da análise, aparece "O currículo mudou depois desta análise", com "Analisar de novo".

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
7. As correções do tipo e as remoções pertencem à vaga e valem para todas as análises dela.

**Classificação**
8. `meets` e `partial` exigem ao menos uma evidência; `missing` e `not_assessable` não têm nenhuma.
9. `not_assessable` só vale para `behavioral` e `availability`.
10. Requisito `technical` cuja única evidência está na lista de competências vira `partial`, se a competência estiver marcada como `explicitly_listed` (D-095, D-106).
11. Requisito com tempo mínimo é classificado pelo código: `meets` com o tempo pedido, `partial` a partir da metade e `missing` abaixo disso. Só experiências contam, porque projetos não têm datas no contrato.
12. Soma de períodos: meses sobrepostos contam uma vez; o mês final é incluído; fim nulo vale até a data da análise; ano sem mês conta como julho; experiência sem início não conta.
13. Nome, e-mail, telefone e links não são enviados ao Matching Agent, que não precisa deles.

**Nota**
14. `nota = 100 × soma(peso × valor) / soma(peso)`, arredondada para inteiro. Requisitos removidos e `not_assessable` ficam fora.
15. Sem requisito avaliável, não há nota.
16. Pontos que um requisito ainda vale: `100 × peso × (1 − valor) / soma(peso)`.
17. O aviso ao lado da nota conta os obrigatórios `missing`, não os parciais.
18. Item incerto entra na nota com a classificação que tem, e o resultado informa quantos são.

**Acesso**
19. Toda consulta é filtrada pelo usuário autenticado; vaga ou análise de outra pessoa responde 404.
20. Os textos da vaga e do currículo entram nos prompts como dados, separados das instruções.

### Checagens do Validator

| Agente | O código reprova quando |
|---|---|
| Job Analyst | o trecho citado não está no texto da vaga; há requisito repetido |
| Matching Agent | falta ou sobra requisito; o caminho da evidência não existe; o trecho não está naquele item; as regras 8 e 9 são quebradas; uma experiência contada não existe |

A comparação de trechos ignora maiúsculas e espaços repetidos. Se faltar ou sobrar requisito também na segunda resposta, a etapa falha com `llm_invalid_response`, porque não há resultado completo para mostrar.

### Erros

| Situação | Resposta | `code` | Texto |
|---|---|---|---|
| Texto com menos de 200 caracteres | 422 | `job_text_too_short` | O texto está curto demais. Cole a descrição completa da vaga. |
| Texto com mais de 15.000 caracteres | 422 | `job_text_too_long` | O texto passa de 15 mil caracteres. Cole só a descrição da vaga. |
| Currículo não confirmado | 409 | `resume_not_confirmed` | Confirme os dados deste currículo antes de analisar uma vaga. |
| Execução ativa | 409 | `execution_in_progress` | (texto atual do módulo 3) |
| Tentar de novo uma análise que não falhou | 409 | `match_not_failed` | Esta análise não falhou. |
| Excluir durante a análise | 409 | `execution_in_progress` | Há uma análise em andamento. Espere terminar para excluir. |
| Vaga inexistente ou de outra pessoa | 404 | `job_not_found` | Não encontramos essa vaga. |
| Análise inexistente ou de outra pessoa | 404 | `match_not_found` | Não encontramos essa análise. |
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
| `is_uncertain` | `boolean` | Reprovado duas vezes pelo Validator |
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
| `reason` | `text` | Uma frase em português |
| `evidence` | `jsonb` | Lista de `{path, quote}` |
| `experience_months` | `integer` | Tempo somado pelo código; nulo sem tempo mínimo |
| `is_uncertain` | `boolean` | Reprovado duas vezes pelo Validator |
| `gap_answer` | `varchar(20)` | `has_not_listed`, `does_not_have` ou `is_in_resume`; nulo sem resposta |

O dono da análise é o dono da vaga, então `job_matches` não repete `user_id`. Nota, faixa, pontos e nota anterior são calculados na leitura. O estado da análise (`analyzing`, `failed`, `done`) sai da execução.

## API

| Rota | Entrada | Saída |
|---|---|---|
| `POST /matches` | `resume_id` e `job_description`, ou `resume_id` e `job_id` | 201 com a análise |
| `GET /matches` | `job_id` e `limit`, opcionais | Lista, da mais nova à mais antiga: vaga, currículo, estado e nota |
| `GET /matches/{id}` | | Vaga, currículo, execução, nota, faixa, itens, nota anterior e aviso de currículo alterado |
| `POST /matches/{id}/retries` | | 201; só quando a última execução falhou. A nova substitui a que falhou |
| `PUT /matches/{id}/items/{item_id}/answer` | `answer`, que pode ser nulo | 200 com a análise; 422 se o item não é lacuna |
| `GET /jobs` | | Lista com a última nota e o número de análises |
| `GET /jobs/{id}` | | Vaga e requisitos, inclusive os removidos |
| `PATCH /jobs/{id}` | `title`, `company` | 200 |
| `PATCH /jobs/{id}/requirements/{requirement_id}` | `type`, `removed` | 200 |
| `DELETE /jobs/{id}` | | 204; 409 durante uma análise |

`GET /resumes` passa a trazer `match_count`, para a confirmação de exclusão.

O achado da D-122 não muda o contrato da execução: quando a etapa `analyzing_job` termina, a tela busca `GET /matches/{id}`, que já traz cargo, empresa e número de requisitos.

Organização no backend:
- `app/modules/jobs/`: `router.py`, `service.py`, `models.py`, `schemas.py`.
- `app/modules/matching/`: os mesmos quatro, `analysis_flow.py` (o fluxo), `scoring.py` (nota, faixa e pontos), `experience_time.py` (soma de períodos) e `result_rules.py` (regras 10 e 11).
- `app/agents/orchestrator.py`: `run_checked`.
- `app/agents/job_analyst/` e `app/agents/matching/`: `agent.py`, `prompts.py`, `contract.py` e `checks.py`.

`matching` lê as tabelas de `resumes` e `jobs`. No sentido contrário, os services de `resumes` e `jobs` só chamam a função que apaga as análises ligadas.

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

**Matching Agent.** Entrada: os requisitos numerados e o currículo em JSON, sem os dados da regra 13. Saída:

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

- Seleção do currículo, só com os confirmados. Com um único, ele já vem escolhido.
- Campo grande para o texto da vaga, com contador a partir de 14 mil caracteres, e o botão "Analisar vaga".
- Vindo da página de uma vaga, o texto já está salvo e só o currículo é pedido.
- Sem currículo confirmado: estado guiado com "Enviar currículo" ou "Revisar dados", conforme o caso.
- "Enviar outro currículo" guarda o texto colado. Depois de confirmar os dados, a pessoa volta com "Continuar a análise", com o texto e o currículo novo preenchidos.

### Acompanhamento (`/analises/<id>`)

Usa o `ExecutionProgress`. Quando a primeira etapa termina, mostra, por exemplo, "Analista de Dados na Empresa Exemplo, 9 requisitos". Ao fim, o botão "Ver resultado". Em `not_a_job_posting` e `job_without_requirements`, a ação é "Corrigir o texto": apaga a vaga e volta ao formulário com o texto preenchido.

### Resultado (`/analises/<id>`)

De cima para baixo:
1. Cargo, empresa e currículo usado. Aviso de currículo alterado, quando houver.
2. Nota com o anel, a faixa ("Boa aderência", "Aderência média", "Aderência baixa") e "Falta 1 requisito obrigatório". Em uma nova análise, "Antes 58, agora 71". Sem nota: "Esta vaga não tem requisitos que o currículo permita avaliar".
3. Lacunas, obrigatórias primeiro. Cada cartão traz classificação, evidência, motivo, pontos que ainda vale e as três respostas.
4. Requisitos atendidos, com a evidência.
5. "Não dá para avaliar pelo currículo", à parte e fora da nota.

No menu de cada requisito: "Tornar diferencial" ou "Tornar obrigatório" e "Remover da análise". Remover mostra um toast com "Desfazer", e os removidos ficam em uma lista recolhida com "Restaurar". Depois das respostas, um resumo: "Você tem 3 itens que faltam no currículo", com o atalho para editar o currículo.

Item incerto traz o aviso "Não conseguimos confirmar esta classificação" junto do cartão.

### Vagas (`/vagas` e `/vagas/<id>`) e painel

- Lista: cargo, empresa, data, última nota e número de análises. Vazia: estado guiado com "Nova análise".
- Vaga: cargo e empresa editáveis, texto original recolhido, análises com currículo, data e nota, e "Analisar com outro currículo". Excluir em vermelho, com confirmação.
- Painel (D-115): "Nova análise", pendências e as cinco últimas análises. O menu passa a ter Painel, Currículos e Vagas.

## Testes

Backend (LLM simulado ou gravado, sem rede):
- nota: pesos, arredondamento, removidos, `not_assessable`, sem nota, limites das faixas (49, 50, 74 e 75) e pontos;
- períodos: sobreposição, emprego atual, ano sem mês, sem início, limites da metade e do total;
- checagens: um teste por motivo de reprovação;
- orquestrador: aprova de primeira, corrige na segunda, devolve como incerto, nunca faz a terceira chamada;
- fluxo: grava requisitos e itens; nova tentativa não repete o Job Analyst nem duplica itens; não é vaga; sem requisitos;
- nova análise: herda duas das respostas, não herda a contestação, traz a nota anterior;
- rotas: criação com execução ativa e com a fila fora sem sobrar linha; currículo não confirmado; correção da vaga muda a nota; exclusões apagam análises, execuções e chamadas;
- isolamento: 404 em todas as rotas para outra pessoa;
- os dados da regra 13 não aparecem no prompt do Matching Agent.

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

Preenchido após a implementação.
