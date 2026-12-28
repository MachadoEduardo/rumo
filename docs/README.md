# Rumo — Documentação

Plataforma de inteligência de carreira: do currículo à evolução profissional.
Projeto de portfólio e aprendizado, construído sobre um pipeline de LLM com verificação.

## Índice

| Documento | Conteúdo | Quando consultar |
|---|---|---|
| [00 — Visão do produto](00-visao-do-produto.md) | Problema, proposta de valor, personas, limites do projeto | Antes de decidir qualquer funcionalidade |
| [01 — Escopo e roadmap](01-escopo-e-roadmap.md) | MVP 1, MVP 2, fases e ordem dos módulos | Para saber o que fazer agora e o que fica para depois |
| [02 — Arquitetura](02-arquitetura.md) | Stack, organização de pastas, camadas, fila, storage, LLM | Antes de criar arquivos ou dependências |
| [03 — Pipeline de LLM](03-pipeline-de-llm.md) | Agentes, orquestrador, contratos, score, validação | Ao trabalhar em qualquer agente |
| [04 — Modelo de dados](04-modelo-de-dados.md) | Entidades e relacionamentos | Ao criar tabelas e migrations |
| [05 — UX/UI](05-ux-ui.md) | Princípios de interface, design system, jornadas | Ao criar telas e componentes |
| [06 — Qualidade e avaliação](06-qualidade-e-avaliacao.md) | Conjunto de avaliação, métricas de IA, testes | Ao medir agentes ou escrever testes |
| [07 — Decisões](07-decisoes.md) | Registro de decisões e itens adiados | Para entender o porquê de algo |
| [modulos/](modulos/README.md) | Especificação de cada módulo antes de codificar | A cada novo módulo |

## Como esta documentação evolui

1. Os documentos 00 a 07 são globais e curtos. Só contêm o que orienta decisões reais.
2. Cada módulo ganha um documento próprio em `modulos/` **antes** de ser implementado (ver o fluxo em [modulos/README.md](modulos/README.md)).
3. Toda decisão nova entra em [07 — Decisões](07-decisoes.md) com um identificador `D-xxx`, e os documentos afetados passam a referenciá-la.
