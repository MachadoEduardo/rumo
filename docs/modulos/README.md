# Módulos

Cada módulo do roadmap ([01](../01-escopo-e-roadmap.md#ordem-de-construção-do-mvp-1)) é especificado aqui antes de qualquer código (D-039).

## Fluxo de trabalho por módulo

Cada etapa tem uma skill em `.claude/skills/`, que guarda o passo a passo (D-163).

1. **Especificar** (`/especificar`). Entrevista e documento `NN-nome-do-modulo.md`, com o modelo abaixo. Para cada fluxo, mapear concorrência, transações e idempotência antes de fechar dados e API. O responsável pelo projeto aprova.
2. **Prototipar.** Para cada tela nova, duas opções em HTML com dados fictícios ([como funciona](../05-ux-ui.md#protótipos), D-154). O responsável escolhe, e só então a tela é construída.
3. **Dividir** (`/tarefas`). Issues pequenas no GitHub, uma milestone por módulo, com critérios de aceite e dependências (D-164). O responsável aprova a lista antes da publicação.
4. **Implementar** (`/implementar`). Uma tarefa por branch: teste, código, verificação no navegador, revisão e explicação. Cada situação tratada em "Concorrência, transações e idempotência" ganha um teste. A tela pronta é comparada com o protótipo.
5. **Entregar.** Um PR por tarefa, com o CI verde. O responsável aprova e faz o merge (D-165).
6. **Fechar** (`/fechar-modulo`). Teste manual do responsável, revisão do conjunto e documento enxuto: completar "Como funciona" e apagar critérios de aceite, lista de testes, questões em aberto, relatos de verificação e o que se lê direto no código (tabelas e colunas, rotas, contratos, textos de tela). O que tiver um motivo que o código não mostra fica em uma linha. O módulo ganha uma tag do git (D-157).

Módulo sem tela pula a etapa 2.

## Modelo de documento

```markdown
# NN — Nome do módulo

## Objetivo
O que o módulo entrega e para quem.

## Fluxos
Passo a passo do usuário e do sistema (diagrama quando ajudar).

## Regras de negócio
Lista numerada e testável.

## Concorrência, transações e idempotência
Para cada operação que grava algo, responder:
- Corrida: o que acontece se duas requisições, dois workers ou uma requisição e um worker
  agirem sobre o mesmo dado ao mesmo tempo? O que garante a regra (restrição do banco,
  trava de linha, operação atômica no Redis)?
- Transação: o que é gravado junto? Quando a operação envolve sistemas sem transação em
  comum (banco, Redis, storage, LLM), qual é a ordem dos passos e o que acontece se o
  processo cair entre dois deles?
- Idempotência: o que acontece se a mesma ação chegar duas vezes (clique duplo, nova
  tentativa do worker, job duplicado)? O resultado muda ou é o mesmo?
Só ganha código o que acontece no uso real ou causa perda de dados ou bloqueio (D-087).
O resto entra como limite conhecido, em uma linha.

## Dados
Entidades, campos, tipos e restrições.

## API
Rotas, entradas e saídas.

## Agentes e contratos
Somente se o módulo usar agentes.

## Interface
Telas e estados (carregando, vazio, erro, sucesso).

## Critérios de aceite
Como saber que o módulo está pronto.

## Questões em aberto
O que ainda precisa ser decidido.

## Como funciona
Preenchido após a implementação: onde está cada parte, decisões pouco óbvias e limites conhecidos.
```

## Módulos do MVP 1

| # | Módulo | Documento |
|---|---|---|
| 1 | Fundação | [01-fundacao.md](01-fundacao.md) (concluído) |
| 2 | Autenticação | [02-autenticacao.md](02-autenticacao.md) (concluído) |
| 3 | Execuções e fila | [03-execucoes-e-fila.md](03-execucoes-e-fila.md) (concluído) |
| 4 | Provedor de LLM | [04-provedor-de-llm.md](04-provedor-de-llm.md) (concluído) |
| 5 | Currículos | [05-curriculos.md](05-curriculos.md) (concluído) |
| 6 | Vagas e matching | [06-vagas-e-matching.md](06-vagas-e-matching.md) (concluído) |
| 7 | Avaliação | [07-avaliacao.md](07-avaliacao.md) (aprovado) |
| 8 | Currículo ATS | [08-curriculo-ats.md](08-curriculo-ats.md) (concluído) |

O [onboarding](onboarding.md) foi adiado para a fase de carreira (D-100).
