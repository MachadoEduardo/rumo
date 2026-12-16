# 04 — Provedor de LLM

Status: concluído. Para gravar uma resposta nova, veja o [README](../../README.md) da raiz.

## Objetivo

Dar aos agentes uma forma única de chamar um modelo de linguagem, sem custo no desenvolvimento e sem rede nos testes: uma interface, o provedor Gemini, o provedor de respostas gravadas e o registro de cada chamada em `agent_calls`.

Fora do escopo: envio de arquivos ao modelo (entra no módulo 7, com a abordagem B do D-026), streaming de tokens, controle de taxa no cliente (fila de chamadas para não passar do limite por minuto), um segundo provedor e tela para consultar as chamadas.

## Decisões deste módulo

| Decisão | Escolha |
|---|---|
| Provedor gratuito (D-071) | Gemini API pelo plano gratuito do Google AI Studio. Lê PDF (abordagem B do D-026) e aceita JSON Schema na resposta. Modelo padrão: o Flash-Lite mais recente do plano gratuito, configurável |
| Cliente HTTP (D-072) | `httpx2` direto, sem o SDK do Google. |
| Modos do LLM (D-073) | `replay` (padrão, só lê gravações), `live` (chama o Gemini) e `record` (chama e grava). Gravação ausente é erro, nunca uma chamada real escondida. Com `APP_ENV=test`, só `replay` |
| Erros do provedor (D-074) | Limite por minuto e indisponibilidade são retentáveis pela regra do D-069. Cota diária, chave inválida, pedido rejeitado e gravação ausente são permanentes. O cliente não tem laço de retentativa próprio |
| Registro das chamadas (D-075) | Tabela `agent_calls` ligada à etapa. O contexto da execução entrega ao fluxo um cliente que registra cada chamada; os agentes continuam sem acesso ao banco |

## Plano gratuito do Gemini

- **Limites** do `gemini-3.5-flash-lite`, no painel do AI Studio em 2026-12-11: 15 pedidos e 250 mil tokens de entrada por minuto. O Google muda modelos e limites com frequência; o modelo fica no `.env`.
- **Dados:** o Google usa entrada e saída para melhorar produtos, e pessoas podem revisar o conteúdo. Por isso só currículos fictícios ou anonimizados são enviados. Em produção, o plano é o pago (D-131).
- **429 diário ou por minuto:** a documentação não diz como distinguir. O cliente procura `QuotaFailure` com `PerDay` no `quotaId` e trata qualquer outro 429 como limite por minuto.
- **Schema:** o Gemini aceita parte do JSON Schema e ignora o que não conhece. `$ref`, `$defs` e padrões de texto funcionam. Um contrato novo precisa ser conferido em uma chamada real.

## Conceitos

- **Interface com `Protocol`.** Descreve os métodos que uma classe precisa ter, sem herança. Qualquer classe com `provider` e `generate(request)` serve como `LlmClient`.
- **Saída estruturada.** O Pydantic gera um JSON Schema do contrato, e o Gemini responde nesse formato. A validação na volta continua obrigatória.
- **Respostas gravadas.** Cada pedido vira uma chave, o hash do modelo, dos prompts e do schema. O modo `record` salva a resposta com esse nome, e o `replay` a lê. Mudar qualquer um deles exige gravar de novo.
- **Composição de clientes.** O cliente que grava e o que registra no banco recebem outro cliente e o envolvem. Cada um faz uma coisa só.

## Fluxos

```mermaid
sequenceDiagram
    participant F as Fluxo (etapa)
    participant L as Cliente que registra
    participant C as Cliente do modo
    participant G as Gemini ou arquivo
    participant DB as Postgres
    F->>L: generate(pedido)
    L->>C: generate(pedido)
    C->>G: HTTP (live, record) ou leitura (replay)
    G-->>C: resposta
    C-->>L: LlmResponse
    L->>DB: insere agent_calls (succeeded, tokens)
    L-->>F: LlmResponse
    F->>F: valida contra o contrato
```

1. **Montar o cliente.** Na inicialização do worker, `build_llm_client(settings)` escolhe pelo `LLM_MODE`: `replay` cria o leitor de gravações; `live` cria o cliente do Gemini; `record` cria o cliente do Gemini envolvido pelo gravador.
2. **Chamar dentro de uma etapa.** Dentro de `with context.step(...)`, o fluxo pega `context.llm`, um cliente que registra cada chamada ligada à etapa atual. O agente recebe esse cliente como `LlmClient` e não sabe que existe banco.
3. **Gerar com contrato.** `generate_structured(client, model, system_prompt, user_prompt, OutputModel)` monta o pedido com o schema, chama o cliente e valida a resposta. Resposta inválida levanta `LlmInvalidResponseError`.
4. **Falhar.** Um erro do provedor é registrado em `agent_calls` como `failed` e sobe sem conversão. O módulo de execuções classifica os erros do LLM num só lugar (`is_permanent` e `error_code_of` em `flows.py`, com a lista `PERMANENT_LLM_ERRORS` de `llm_calls.py`), e o módulo 3 cuida das tentativas. Resposta fora do contrato é diferente: a chamada fica `succeeded`, com o texto que o modelo devolveu, e a etapa falha com `llm_invalid_response`.
5. **Gravar uma resposta nova.** Com `LLM_MODE=record` e a chave no `.env`, roda-se uma leitura de currículo uma vez. O arquivo aparece em `api/llm_recordings/` e é versionado. De volta ao `replay`, a mesma leitura roda sem rede.

## Regras de negócio

1. Todo acesso a modelo passa pela interface `LlmClient`. Nenhum agente importa o cliente do Gemini.
2. `LLM_MODE` aceita `replay`, `live` e `record`; o padrão é `replay`. Com `APP_ENV=test`, qualquer outro valor impede a aplicação de iniciar.
3. `live` e `record` exigem `GEMINI_API_KEY`. Sem a chave, a aplicação não inicia e diz qual variável falta.
4. A chave vai no cabeçalho `x-goog-api-key`, nunca na URL, para não aparecer em logs.
5. No `replay`, um pedido sem gravação levanta `LlmRecordingMissingError` com a chave do pedido. Nunca há chamada real como alternativa.
6. A chave da gravação é o SHA-256 do JSON canônico (chaves ordenadas) de `model`, `system_prompt`, `user_prompt` e `output_schema`.
7. Gravações só contêm conteúdo fictício ou anonimizado, porque ficam no repositório público.
8. Cada chamada gera exatamente uma linha em `agent_calls`, com sucesso ou falha, ligada à etapa em andamento. Chamar fora de uma etapa é erro de programação.
9. A resposta do modelo sempre passa pela validação do contrato Pydantic antes de ser usada.
10. O cliente faz uma chamada só por pedido. Quem tenta de novo é o worker (D-069) ou o Validator (D-022).
11. O log de cada chamada mostra provedor, modelo, status, tokens e duração. Prompts e respostas não vão para o log, só para o banco.

### Erros do provedor

| Situação | Erro | Na execução | `error_code` |
|---|---|---|---|
| 429 por limite por minuto | `LlmRateLimitError` | Retentável | `llm_rate_limited` |
| 429 por cota diária | `LlmQuotaExhaustedError` | Permanente | `llm_quota_exhausted` |
| Timeout, falha de conexão, 5xx | `LlmUnavailableError` | Retentável | `llm_unavailable` |
| 401 ou 403 | `LlmAuthError` | Permanente | `llm_auth_failed` |
| Outro 4xx | `LlmRequestRejectedError` | Permanente | `llm_request_rejected` |
| Resposta cortada (limite de tokens, bloqueio de segurança) ou fora do contrato | `LlmInvalidResponseError` | Retentável | `llm_invalid_response` |
| Gravação ausente no `replay` | `LlmRecordingMissingError` | Permanente | `llm_recording_missing` |

Na API do Gemini, chave inválida chega como 400 com o motivo `API_KEY_INVALID` e vira `LlmAuthError`; crédito pré-pago esgotado chega como 402 e vira `LlmQuotaExhaustedError`.

## Dados

Uma etapa pode chamar o modelo mais de uma vez (correção do Validator, tentativas), então as chamadas são um grupo repetido da etapa e ficam em tabela própria.

Tabela `agent_calls`:

| Campo | Tipo | Restrição |
|---|---|---|
| `id` | UUID | Chave primária, UUIDv7 (a ordem dos ids segue a ordem das chamadas) |
| `step_id` | UUID | FK `agent_execution_steps.id` com `on delete cascade`, indexado |
| `provider` | `varchar(20)` | `gemini` ou `recorded` |
| `model` | `varchar(60)` | Modelo pedido |
| `status` | `varchar(20)` | `succeeded` ou `failed` (com `CHECK`) |
| `error_code` | `varchar(60)` | Preenchido em `failed` |
| `error_detail` | `text` | Interno, nunca exposto |
| `system_prompt` | `text` | Como enviado |
| `user_prompt` | `text` | Como enviado |
| `output_schema` | `jsonb` | Schema enviado |
| `response_text` | `text` | Texto bruto devolvido; nulo em falha |
| `input_tokens` | `integer` | Nulo em falha; `CHECK >= 0` |
| `output_tokens` | `integer` | Inclui os tokens de raciocínio; nulo em falha; `CHECK >= 0` |
| `started_at`, `finished_at` | `timestamptz` | Obrigatórios; `finished_at >= started_at`. A linha só é gravada quando a chamada termina |

Restrições de coerência: `succeeded` exige `response_text` e os dois contadores de tokens; `failed` exige `error_code`.

Gravações em `api/llm_recordings/<chave>.json`:

```json
{
  "request": { "model": "...", "system_prompt": "...", "user_prompt": "...", "output_schema": {} },
  "response": { "text": "...", "model": "...", "input_tokens": 812, "output_tokens": 164 },
  "recorded_at": "2026-12-11T15:00:00Z"
}
```

O arquivo é escrito num temporário e renomeado, para que uma interrupção não deixe uma gravação pela metade.

Configuração:

| Variável | Padrão | Uso |
|---|---|---|
| `LLM_MODE` | `replay` | `replay`, `live` ou `record` |
| `LLM_MODEL` | `gemini-3.5-flash-lite` | Modelo padrão dos agentes |
| `GEMINI_API_KEY` | vazio | Obrigatória em `live` e `record` |
| `LLM_TIMEOUT_SECONDS` | 60 | Tempo máximo de uma chamada |

## Interface

Textos de erro na tela de progresso:

| `error_code` | Texto |
|---|---|
| `llm_rate_limited` | O modelo recebeu pedidos demais em pouco tempo. Tente de novo em alguns minutos. |
| `llm_quota_exhausted` | O limite diário do modelo gratuito acabou. Tente de novo amanhã. |
| `llm_unavailable` | O modelo não respondeu. Tente de novo em alguns minutos. |
| `llm_invalid_response` | O modelo respondeu fora do formato esperado. |
| `llm_auth_failed`, `llm_request_rejected` | O modelo recusou o pedido. |
| `llm_recording_missing` | Não há resposta gravada para esse pedido. |

## Como funciona

- `app/integrations/llm/`: `llm_client.py` (pedido, resposta, interface e erros), `gemini_client.py`, `recordings.py` (leitor e gravador), `structured.py` (`generate_structured`) e `build.py` (escolhe o cliente pelo modo).
- `app/modules/executions/llm_calls.py`: `StepLlmClient`, que registra cada chamada com commit próprio, e `PERMANENT_LLM_ERRORS`.
- O worker monta o cliente uma vez. `context.llm` só funciona dentro de uma etapa; fora dela, levanta `RuntimeError`.
- O `replay` não tem cliente HTTP, então não há como ele chamar a rede.
- O commit de `StepLlmClient` grava tudo o que estiver pendente na sessão. Um fluxo só deve adicionar linhas próprias depois da última chamada da etapa.
- No Gemini, `finishReason` diferente de `STOP` vira `LlmInvalidResponseError`. Partes de raciocínio saem do texto, mas contam em `output_tokens`.
