# 06 — Vagas e matching

Status: concluído.

## Objetivo

A pessoa escolhe um currículo confirmado, cola o texto de uma vaga e recebe uma nota de 0 a 100, com a classificação e a evidência de cada requisito. Em cada lacuna, ela diz se tem ou não aquilo.

Entrega: cadastro da vaga por texto, os agentes Job Analyst e Matching Agent, o Quality Validator, o orquestrador, o cálculo da nota, a tela de resultado, a lista de vagas e o painel.

Fora do escopo: link de vaga, comparação lado a lado (D-114), perfil profissional (D-099), otimização do currículo (MVP 2), formato ATS (módulo 8) e calibração dos pesos (módulo 7).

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
15. `nota = 100 × soma(peso × valor) / soma(peso)`, arredondada para inteiro, com meio ponto sempre para cima (74,5 vira 75). A faixa sai da nota arredondada. A conta e a faixa são feitas só na API, com `Decimal`; a web recebe `band` pronta. Requisitos removidos e `not_assessable` ficam fora.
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

| Onde | Código | Quando |
|---|---|---|
| Requisito | `job_quote_not_found` | O trecho não está na vaga |
| Item | `resume_evidence_not_found` | O caminho ou o trecho não existe, falta evidência ou uma experiência contada não existe |
| Item | `inconsistent_classification` | Há evidência em `missing` ou `not_assessable`, ou a regra 9 foi quebrada |

A comparação de trechos ignora maiúsculas e espaços repetidos. Se faltar ou sobrar requisito também na segunda resposta, a etapa falha com `llm_invalid_response`, porque não há resultado completo para mostrar.

## Concorrência, transações e idempotência

**Tratado:**
- **Criar a análise.** Vaga, análise e execução entram em uma transação. O job só vai para a fila depois do commit. Se a fila falhar, as linhas são apagadas e a API responde o erro.
- **Clique duplo ou duas abas.** O índice de uma execução ativa deixa passar uma; a outra recebe 409 e não grava nada.
- **Nova tentativa do worker.** Se a vaga já tem requisitos, a primeira etapa não chama o LLM de novo. A última etapa substitui os itens da análise em uma transação, então repetir não duplica.
- **Gravação no meio da etapa.** Cada chamada ao LLM encerra a transação antes de sair e faz commit em `agent_calls` ao voltar. Por isso, as linhas da etapa só são adicionadas à sessão depois da última chamada.
- **Corrigir a vaga durante uma análise.** O Matching Agent classifica todos os requisitos, inclusive os removidos, e a leitura filtra. Remover ou restaurar nunca deixa uma análise sem item.
- **Responder duas vezes.** A resposta é um valor só; repetir não muda nada.

**Limites conhecidos, sem código:**
- Duas abas corrigindo a mesma vaga ou a mesma lacuna: vale a última gravação.
- Colar a mesma vaga duas vezes cria duas vagas.
- Mudar os pesos no código (`scoring.py`) muda a nota das análises antigas.
- Um currículo com instruções escondidas pode influenciar a classificação. As citações são conferidas, o sentido não, e o efeito fica na conta da própria pessoa.
- Repetir a análise sem mudanças pode dar um resultado um pouco diferente. A consistência é medida no módulo 7.

## Interface

O que cada tela faz por um motivo que não aparece nela:

- **Nova análise.** Texto longo demais avisa na hora; texto curto demais, só ao clicar em "Analisar vaga", para não reclamar de quem ainda está digitando.
- **Corrigir o texto (D-143).** Aparece em `not_a_job_posting` e `job_without_requirements`, em que tentar de novo falharia igual. O rascunho vai para o navegador antes de a vaga ser apagada. Se a exclusão falhar, o rascunho é descartado, porque a vaga continua com o texto. Nenhum dos dois caminhos perde o que foi colado.
- **Resultado.** A nota fica sempre visível. As lacunas vêm com as obrigatórias primeiro e, em cada tipo, da que mais vale pontos para a que menos vale. Requisitos que não dá para avaliar ficam à parte, e os removidos podem ser restaurados.
- **"Está no currículo".** Contesta a análise sem mudar a nota, e a tela diz isso junto do atalho para editar o currículo.
- **Correção de requisito.** O menu avisa que ela vale para todas as análises da vaga. Cada correção mostra o efeito na nota e pode ser desfeita.
- **Painel (D-151).** Falhas e leituras em andamento não entram nas pendências.

## Como funciona

A análise é assíncrona: a API grava vaga, análise e execução, enfileira e responde; o worker roda o fluxo `match.analyze` e a tela acompanha pela consulta periódica do módulo 3.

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
- `matching` cria e altera vagas e requisitos só pelas funções de `jobs/service.py`. No sentido contrário, `resumes` e `jobs` não importam `matching`: recebem na partida, por `app/module_wiring.py`, as funções de `matching/links.py` que contam as análises ligadas e apagam as execuções delas (D-182).
- `GET /jobs` é respondido pelo módulo `matching`, porque a lista mostra o resultado da análise.
- `job_matches` não repete `user_id`: o dono da análise é o dono da vaga. O estado da análise sai da execução.
- `created_at` da análise é também a data até onde conta um emprego atual na soma de períodos.
- `requirement_count`, em `GET /matches/{id}`, fica disponível ao fim da primeira etapa, quando ainda não há itens. É o que permite mostrar cargo, empresa e número de requisitos durante a análise.
- Respostas e correções da mesma análise são gravadas uma por vez no navegador (`scope` do TanStack Query). Sem isso, uma resposta atrasada esconderia o clique seguinte.
- Lista de vagas, vaga e painel consultam a API a cada 3 segundos só enquanto há análise em andamento.
- Em `replay`, só têm resposta gravada os pares `tech-junior` e `tech-senior` de `evals/matching/`.

### Linha de base da avaliação

Os 6 pares de `evals/matching/`, rodados uma vez em 2026-12-21 com `gemini-3.5-flash-lite`, em `record`, pela fila e pelo worker. As gravações não foram versionadas. Para comparar de novo, use `evals/run_matching.py` ([como rodar](../../evals/README.md)).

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
- **Checagens:** nenhuma resposta foi reprovada, então cada análise fez 2 chamadas com resposta. Não houve citação com palavras trocadas.
- **Falhas do provedor:** duas respostas 503 em `tech-senior`, resolvidas pela nova tentativa. A duração soma as tentativas, sem a espera entre elas.

Depois da D-160 e do gabarito revisto pela D-162, as mesmas respostas gravadas dão 55 de 62 (89%): `dados-pleno` vai a 88 e `dados-senior` a 76, porque as outras diferenças puxam a nota para cima. As duas mudanças saíram destes mesmos pares, então a medida de referência continua sendo 82%; o módulo 7 mede com pares novos.

As 11 diferenças da rodada:

| O que aconteceu | Casos |
|---|---|
| Mais generoso que o gabarito, `meets` em vez de `partial` | Excel avançado, SQL (2), microsserviços, 2 anos em engenharia de dados (contou os empregos de analista) |
| Idioma abaixo do nível pedido veio `partial`, e o gabarito dizia `missing`. O gabarito passou a `partial` (D-162) | Inglês (2) |
| Competência que está na lista do currículo veio `missing`, contra a regra 11. Corrigido em código (D-160) | Airflow, MLflow |
| `not_assessable` em vez de `partial` ou `meets` | Boa comunicação, plantão em fins de semana |

Limites conhecidos:

- Vaga longa gera resposta longa. Se os tokens ou a duração crescerem muito, a comparação pode ser dividida em mais chamadas.
- Cada análise nova faz de 2 a 4 chamadas. O plano gratuito aceita 15 por minuto, o que basta para uma pessoa.
- O modelo varia entre rodadas. Com o prompt da D-162, `tech-junior` e `tech-senior` foram gravados de novo: o idioma não mudou, mas o Git de `tech-junior` passou a citar a lista de competências em vez do projeto, e a regra 11 o fez `partial`. A variação ainda não foi medida.
