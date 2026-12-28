# 06 — Qualidade e avaliação

## Conjunto de avaliação (D-025)

Fica em `evals/` e cobre as áreas de Tecnologia e Dados nos níveis júnior, pleno e sênior.

| Fonte | Uso | Cuidados |
|---|---|---|
| Currículos fictícios gerados | Volume e variedade de layout (1 e 2 colunas, tabelas, PDF e DOCX) | Identificar como fictícios |
| Vagas fictícias baseadas em vagas reais | Requisitos típicos do mercado brasileiro | Empresas inventadas; o texto original não entra no repositório público (D-120) |

Currículos reais e bases públicas ficam fora do MVP 1, então os números valem para currículos fictícios.

Cada caso tem um **gabarito**: a extração esperada e a classificação esperada de cada requisito.

**Primeiro lote (D-102):** 6 pares de currículo e vaga, 3 de Tecnologia e 3 de Dados, entre júnior, pleno e sênior, com currículos e vagas fictícios e a classificação inicial feita por uma pessoa, sem sugestão de IA. Uma conferência posterior, com apoio de IA, levou à mudança de 7 das 62 respostas, aprovada pela pessoa. Ficam prontos antes de o Matching Agent ser escrito, para que prompts e pesos sejam ajustados contra o gabarito.

**Segundo lote (D-177):** mais 6 pares, na mesma grade, usados só para medir. O gabarito é feito por dois subagentes separados, e o responsável decide onde discordarem. As regras estão no [módulo 7](modulos/07-avaliacao.md).

## Métricas de IA

Medidas por script contra o conjunto de avaliação:

| Métrica | O que mede |
|---|---|
| Precisão da extração | Campos extraídos corretamente em relação ao gabarito |
| Informação inventada | Itens na saída que não existem no documento de origem |
| Concordância da classificação | Requisitos classificados como no gabarito |
| Consistência do score | Variação do score ao repetir a mesma análise |
| Taxa de reprovação no Validator | Por agente |
| Tempo, tokens e custo por fluxo | Custo de cada leitura e de cada análise |

O benchmark compara as abordagens de leitura de documentos (D-026) e três modelos gratuitos ou de custo muito baixo (D-024, D-175).

## Testes automatizados

| Tipo | Escopo | LLM |
|---|---|---|
| Unitários | Regras de negócio, cálculo do score, validações determinísticas | Não usa |
| Integração | Rotas da API, banco, fila | Respostas gravadas |
| Avaliação | Qualidade dos agentes | Provedor real, rodado manualmente |

Testes automatizados nunca chamam um provedor real: são rápidos, gratuitos e determinísticos. No frontend, cobrem só o essencial (D-065).
