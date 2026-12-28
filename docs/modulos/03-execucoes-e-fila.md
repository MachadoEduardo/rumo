# 03 — Execuções e fila

Status: concluído.

## Objetivo

Rodar trabalhos longos (as análises dos agentes) fora da requisição HTTP e mostrar o progresso real para a pessoa. Todo fluxo de agentes usa esta base: fila sobre o Redis, worker, registro no banco, SSE e tela de progresso. Os testes usam fluxos simulados (sucesso, falha na primeira tentativa e falha definitiva) que ficam em `api/tests/`.

Fora do escopo: cancelar uma execução em andamento, histórico de execuções na interface, prioridade entre jobs e mais de um tipo de fila.

## Decisões deste módulo

| Decisão | Escolha |
|---|---|
| Acompanhamento do progresso (D-066) | SSE. O worker avisa por Redis pub/sub que algo mudou; a API relê o banco e envia o estado completo da execução. O banco continua sendo a fonte da verdade |
| Prova do módulo (D-067) | Fluxos simulados nos testes, com etapas e chamada ao modelo gravada; a tela de progresso real foi provada com a importação de currículos (módulo 5) |
| Execuções simultâneas (D-068) | Uma execução ativa por usuário, garantida por índice único parcial no banco |
| Falhas de infraestrutura (D-069) | Até 3 tentativas, com espera de 5 s e depois 30 s. Separado da correção de agentes (D-022) |

## Conceitos

- **Fila confiável com listas do Redis.** O produtor coloca o job numa lista (`LPUSH`). O worker move o job de forma atômica da lista de prontos para a sua lista de "em processamento" (`BLMOVE`), esperando bloqueado enquanto não há nada. Só depois de terminar ele remove o job dessa lista. Se o worker morrer no meio, o job continua guardado e é recuperado.
- **Heartbeat.** Cada worker renova a cada 10 s uma chave no Redis que expira em 30 s. Chave expirada significa worker morto, e os jobs da lista dele voltam para a fila.
- **Jobs atrasados com sorted set.** Retentativas entram num conjunto ordenado (`ZADD`) com o horário em que podem rodar como pontuação; o worker promove para a fila os que já venceram.
- **Pub/sub.** Canal de mensagens sem armazenamento: quem está ouvindo recebe na hora, quem não está perde. Por isso cada mensagem só avisa "mudou", e o estado é sempre lido do banco.
- **SSE (Server-Sent Events).** Uma resposta HTTP que fica aberta e recebe eventos de texto do servidor. O navegador usa `EventSource`, que reconecta sozinho se a conexão cair.
- **Rotas assíncronas no FastAPI.** A rota de SSE é `async`, para que muitas conexões abertas não ocupem uma thread cada. As leituras do banco, que são síncronas, rodam num pool de threads.

## Fluxos

```mermaid
sequenceDiagram
    participant W as Frontend
    participant A as API
    participant DB as Postgres
    participant Q as Redis
    participant K as Worker
    W->>A: POST da rota do módulo (ex.: /resumes)
    A->>DB: cria execução (pending) e etapas (pending)
    A->>Q: LPUSH job {execution_id}
    A-->>W: 202 com a execução
    W->>A: GET /executions/{id}/events (SSE)
    A->>Q: SUBSCRIBE canal da execução
    A-->>W: snapshot inicial
    K->>Q: BLMOVE prontos -> em processamento
    K->>DB: running, etapa 1 running...
    K->>Q: PUBLISH "mudou"
    A->>DB: relê a execução
    A-->>W: snapshot
    K->>DB: succeeded
    K->>Q: LREM em processamento, PUBLISH
    A-->>W: snapshot final e fecha
```

1. **Criar.** O módulo de domínio (a importação de currículos, por exemplo) chama `start_execution(user, flow)`. O service cria a execução como `pending`, faz o commit e enfileira o job. Se o Redis estiver fora, a execução é apagada e a API responde 503 `queue_unavailable`.
2. **Processar.** O worker reserva o job, cria a tentativa com todas as etapas do plano como `pending`, marca a execução como `running` e roda o fluxo. Cada etapa passa por `running` e termina em `succeeded` ou `failed`. A cada mudança, o worker publica um aviso no canal da execução.
3. **Retentar.** Se o fluxo levantar um erro que não seja permanente e ainda houver tentativas, a tentativa termina como `failed`, a execução vira `retry_scheduled` e o job entra no conjunto de atrasados (5 s depois da 1ª falha, 30 s depois da 2ª). Na 3ª falha, ou num erro permanente, vira `failed`.
4. **Recuperar.** A cada 15 s o worker procura listas "em processamento" de workers sem heartbeat e devolve os jobs para a fila. Devolve também o que sobrou na própria lista, que entre um job e outro deveria estar vazia. O job recuperado conta como nova tentativa.
5. **Acompanhar.** O frontend abre o SSE. A API assina o canal **antes** de ler o estado (para não perder uma mudança entre as duas coisas), envia o estado atual e depois um novo estado a cada aviso. Ao chegar a um estado final, envia o último e fecha. Sem mudanças, manda um comentário a cada 15 s para manter a conexão viva.
6. **Reabrir a página.** A tela do currículo ou da análise recebe a execução junto com os próprios dados e volta a acompanhá-la.

## Regras de negócio

1. Estados da execução: `pending`, `running`, `retry_scheduled`, `succeeded`, `failed`. Os três primeiros são "ativos".
2. Uma pessoa tem no máximo uma execução ativa. Uma nova tentativa de criar devolve 409 `execution_in_progress` com o id da ativa. A regra é garantida por um índice único parcial (`user_id` onde o status é ativo), que vale mesmo com dois pedidos simultâneos.
3. Estados da etapa: `pending`, `running`, `succeeded`, `failed`. As etapas são criadas no início de cada tentativa, na ordem do plano, para que a tela mostre o caminho inteiro desde o começo. Antes da primeira tentativa, a API devolve o plano do fluxo com todas as etapas como `pending`.
4. No máximo 3 tentativas por execução (linhas em `agent_execution_attempts`). Esperas entre tentativas: 5 s e 30 s.
5. Erros são retentáveis por padrão. Um `PermanentExecutionError` (por exemplo, entrada inválida ou currículo apagado) falha na hora, sem nova tentativa.
6. O job carrega só o `execution_id`. O worker sempre relê o banco; se a execução já estiver em estado final, confirma o job e não faz nada (processar duas vezes não causa efeito duplicado).
7. A pessoa só vê as próprias execuções. A de outra pessoa responde 404, inclusive no SSE.
8. Para a pessoa, o erro aparece por `error_code` com texto definido no frontend. O detalhe técnico (`error_detail`, com a exceção inteira) fica só no banco, nunca na resposta nem no log, porque a mensagem pode citar o currículo ou a vaga. O log do worker traz o id da execução, o tipo do erro, o ponto do código e, numa recusa do Postgres, o código e a restrição; numa tentativa que falhou, também o número dela e o `error_code`.

## Dados

Três tabelas, normalizadas até a 3FN (D-070): a execução é o pedido, a tentativa é cada vez que o worker o processa, e a etapa é cada passo dentro de uma tentativa.

```mermaid
erDiagram
    USERS ||--o{ AGENT_EXECUTIONS : starts
    AGENT_EXECUTIONS ||--o{ AGENT_EXECUTION_ATTEMPTS : "tried in"
    AGENT_EXECUTION_ATTEMPTS ||--o{ AGENT_EXECUTION_STEPS : contains
```

Tabela `agent_executions`:

| Campo | Tipo | Restrição |
|---|---|---|
| `id` | UUID | Chave primária, UUIDv7 |
| `user_id` | UUID | FK `users.id`, obrigatório, indexado |
| `flow_type` | `varchar(40)` | Obrigatório (ex.: `resume.import`) |
| `status` | `varchar(20)` | Obrigatório, com `CHECK` limitando aos estados válidos |
| `next_attempt_at` | `timestamptz` | Preenchido só em `retry_scheduled` |
| `created_at`, `updated_at` | `timestamptz` | |

Índice único parcial `uq_agent_executions_one_active_per_user` em `user_id` onde `status in ('pending', 'running', 'retry_scheduled')`.

O `status` é uma redundância intencional: daria para deduzi-lo das tentativas, mas ele é a máquina de estados oficial e o índice único parcial só funciona sobre uma coluna da própria tabela.

Tabela `agent_execution_attempts`:

| Campo | Tipo | Restrição |
|---|---|---|
| `id` | UUID | Chave primária |
| `execution_id` | UUID | FK com `on delete cascade` |
| `number` | `integer` | 1, 2 ou 3; único junto com `execution_id` |
| `status` | `varchar(20)` | `running`, `succeeded`, `failed` (com `CHECK`) |
| `error_code` | `varchar(60)` | Preenchido em `failed` |
| `error_detail` | `text` | Interno, nunca exposto |
| `started_at`, `finished_at` | `timestamptz` | |

Tabela `agent_execution_steps`:

| Campo | Tipo | Restrição |
|---|---|---|
| `id` | UUID | Chave primária |
| `attempt_id` | UUID | FK com `on delete cascade` |
| `position` | `integer` | Único junto com `attempt_id` |
| `step_key` | `varchar(40)` | Ex.: `reading_resume` |
| `status` | `varchar(20)` | `pending`, `running`, `succeeded`, `failed` (com `CHECK`) |
| `error_code` | `varchar(60)` | |
| `started_at`, `finished_at` | `timestamptz` | |

Número de tentativas, início, fim e duração são calculados na leitura. Os textos das etapas ficam no frontend; o banco guarda a chave.

Chaves no Redis (prefixo `rumo:`):

| Chave | Tipo | Uso |
|---|---|---|
| `rumo:queue:executions:ready` | lista | Jobs prontos |
| `rumo:queue:executions:processing:<worker_id>` | lista | Jobs reservados por um worker |
| `rumo:queue:executions:delayed` | sorted set | Retentativas, pontuação = horário |
| `rumo:workers:<worker_id>` | string com TTL | Heartbeat |
| `rumo:executions:<id>` | canal pub/sub | Aviso de mudança |

Configuração: `APP_ENV` (`development`, `test`, `production`) e `REDIS_DB` (padrão 0; os testes usam o 15).

## API

| Método e rota | Sucesso | Erros |
|---|---|---|
| `GET /executions/{id}` | 200 `ExecutionPublic` | 404 `execution_not_found` |
| `GET /executions/{id}/events` | `text/event-stream` com eventos `snapshot` | 404 antes de abrir o stream |

Toda rota que cria uma execução usa os mesmos textos, que servem para leitura e análise:
- 409 `execution_in_progress`: "Já há uma leitura ou análise em andamento. Espere ela terminar e tente de novo." Além de `code` e `message`, o `detail` traz `active_execution: { flow_type, subject_id }`, em que `subject_id` é o currículo (`resume.import`) ou a análise (`match.analyze`) que está rodando. É o que permite à tela levar a pessoa até lá. Cada fluxo informa o seu `subject_id`, porque este módulo não conhece currículos nem análises.
- 503 `queue_unavailable`: "Não deu para começar agora. Tente de novo em instantes."


`ExecutionPublic`: `{ id, flow_type, status, attempt_number, max_attempts, next_attempt_at, error_code, created_at, steps: [{ key, status, started_at, finished_at }] }`. `attempt_number`, `error_code` e `steps` vêm da tentativa mais recente.

Organização no backend:
- `app/integrations/queue/`: `job_queue.py` (interface `JobQueue` e o tipo `Job`) e `redis_job_queue.py` (implementação). É a fronteira externa trocável.
- `app/modules/executions/`: `models.py`, `schemas.py`, `service.py` (ler e iniciar, usado pela API), `processing.py` (tentativas e recuperação, usado pelo worker), `flows.py` (`Flow`, `ExecutionContext` com `with context.step("reading_resume"):` e os tipos de erro), `registry.py` (catálogo `flow_type` -> fluxo), `notifier.py` (pub/sub), `error_logging.py` (o que do erro vai para o log), `job_handler.py` (trata um job: processa, agenda a nova tentativa, confirma), `events.py` (gerador do SSE), `dependencies.py` (fila e posse da execução) e `router.py`.
- `app/worker.py`: o laço do worker, o heartbeat numa thread e o encerramento com Ctrl+C esperando o job atual terminar.

## Interface

Organização (o acompanhamento subiu para `shared/` com o segundo uso, D-045): `web/src/shared/executions/` com `api.ts`, `execution-copy.ts` (os textos que cada fluxo informa: título, etapas, erros próprios e aviso de saída), `execution-text.ts` (rótulos, mensagens de erro, durações), `execution-view.ts` (estado do Dumo, etapa atual, contagem, anúncio para leitor de tela), `hooks/use-execution-stream.ts` (abre o `EventSource`, grava cada snapshot no cache do TanStack Query, fecha no estado final e reabre sozinho até 5 vezes quando o navegador desiste), e `components/execution-progress.tsx` (a tela do acompanhamento, que os módulos seguintes reaproveitam).

### Progresso da execução

- **Rota de voo vertical:** as etapas ficam numa linha tracejada, como na seção de diferenciais da landing, e o Dumo voa até a etapa atual. Concluídas ganham um check verde, a atual um indicador girando, as futuras um círculo vazio e a que falhou um X vermelho. Com movimento reduzido, o Dumo aparece parado ao lado da etapa atual.
- **Estado do Dumo:** `processing` enquanto roda, `uncertain` esperando nova tentativa, `success` ao concluir e `error` na falha.
- **Textos das etapas** vêm de um mapa no frontend (`reading_resume` vira "Lendo o currículo"). Cada etapa concluída mostra quanto tempo levou.
- **Nova tentativa agendada:** um aviso diz "Uma etapa falhou. Tentando de novo em 5 s (tentativa 2 de 3)", com contagem regressiva.
- **Falha final:** mensagem pelo `error_code` e a ação "Tentar de novo". O fluxo pode trocar essa ação por outra (`failureAction`), que é um link (`href`) ou uma função assíncrona (`onClick`). Com função, o botão fica ocupado e sem novo clique enquanto ela não termina, e, se ela falhar, a mensagem do erro aparece abaixo do botão, que volta a funcionar.
- **Conexão:** se o SSE cair, aparece "Reconectando..." discreto enquanto o `EventSource` tenta de novo; ao voltar, o estado completo chega no primeiro evento.
- **Acessibilidade:** as mudanças de etapa são anunciadas numa região `aria-live="polite"`, e a lista usa `<ol>` com o estado de cada etapa em texto, não só em ícone.
- **Carregando:** skeleton da lista enquanto o primeiro snapshot não chega.

## Como funciona

- **Ordem das gravações.** Uma nova tentativa entra em `delayed` antes de o job ser confirmado. Numa queda entre os dois passos, o job fica duplicado em vez de perdido. A cópia é inofensiva: execução terminada é ignorada, e uma que espera nova tentativa só começa antes da hora.
- **Resultado recusado pelo banco.** O resultado e a conclusão da etapa são gravados no mesmo commit. Se o banco recusar, tudo é desfeito, a etapa falha com o erro real e a nova tentativa segue as esperas normais.
- **Tentativa abandonada.** Uma tentativa ainda `running` quando o job volta significa worker morto. Ela é fechada como `worker_lost`.
- **Execução sem job (D-088).** Se a API cair entre o commit e o `LPUSH`, a execução ficaria `pending` e impediria a pessoa de começar outra. A cada 15 s, `recover_jobs` reenfileira as que estão assim há mais de 1 minuto. O mesmo vale para uma nova tentativa vencida há mais de 1 minuto, que se perde se o Redis cair enquanto ela passa de `delayed` para `ready`.
- **Redis fora ao agendar a nova tentativa.** O job não é confirmado e fica na lista do worker, que continua vivo. O próprio worker o devolve à fila na recuperação seguinte.
- **SSE e banco.** A sessão usada na autenticação é fechada antes do stream, e cada leitura usa uma sessão curta, para um stream aberto não segurar uma conexão do pool.
- **SSE e proxy do Next.** A compressão do Next segura os eventos até o fim. A rota envia `Cache-Control: no-cache, no-transform` para evitar isso, por uma dependência, porque o cabeçalho precisa sair antes do primeiro evento.
- **Stream interrompido.** Quando o navegador desiste, uma requisição comum descobre o motivo: 401 leva ao login, 404 avisa que a análise não existe mais, e o resto reabre o stream a cada 3 s, até 5 vezes.

**Limites conhecidos**
- Com vários workers, um que passe 30 s vivo sem renovar o heartbeat pode ter a execução repetida por outro (D-088).
- Uma falha de infraestrutura no worker, como o banco fora, devolve o job com 5 s de espera, sem limite de vezes.
- O worker precisa estar ligado para processar a fila. Na publicação ele divide um contêiner com a API, que dorme sem acesso; o que ficar na fila espera o próximo (D-130).
