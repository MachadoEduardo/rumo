# 06 — Qualidade e avaliação

## Conjunto de avaliação (D-025)

Fica em `evals/` e cobre as áreas de Tecnologia e Dados nos níveis júnior, pleno e sênior.

| Fonte | Uso | Cuidados |
|---|---|---|
| Currículos fictícios gerados | Volume e variedade de layout (1 e 2 colunas, tabelas, PDF e DOCX) | Identificar como fictícios |
| Currículos reais anonimizados | Realismo | Autorização do dono; dados pessoais removidos antes de entrar no projeto; originais nunca no repositório |
| Vagas fictícias baseadas em vagas reais | Requisitos típicos do mercado brasileiro | Empresas inventadas; o texto original não entra no repositório público (D-120) |
| Datasets públicos | Escala | Geralmente em inglês; manter separados dos casos em português |

Cada caso tem um **gabarito**: a extração esperada e a classificação esperada de cada requisito.

**Primeiro lote (D-102):** 6 pares de currículo e vaga, 3 de Tecnologia e 3 de Dados, entre júnior, pleno e sênior, com currículos e vagas fictícios e a classificação inicial feita por uma pessoa, sem sugestão de IA. Uma conferência posterior, com apoio de IA, levou à mudança de 7 das 62 respostas, aprovada pela pessoa. Ficam prontos antes de o Matching Agent ser escrito, para que prompts e pesos sejam ajustados contra o gabarito.

## Métricas de IA

Medidas por script contra o conjunto de avaliação:

| Métrica | O que mede |
|---|---|
| Precisão da extração | Campos extraídos corretamente em relação ao gabarito |
| Informação inventada | Itens na saída que não existem no documento de origem |
| Concordância da classificação | Requisitos classificados como no gabarito |
| Consistência do score | Variação do score ao repetir a mesma análise |
| Taxa de reprovação no Validator | Por agente |
| Tempo e tokens por fluxo | Viabilidade dentro do plano gratuito |

O benchmark compara as abordagens de leitura de documentos (D-026) e os modelos disponíveis gratuitamente (D-024).

## Testes automatizados

| Tipo | Escopo | LLM |
|---|---|---|
| Unitários | Regras de negócio, cálculo do score, validações determinísticas | Não usa |
| Integração | Rotas da API, banco, fila | Respostas gravadas |
| Avaliação | Qualidade dos agentes | Provedor real gratuito, rodado manualmente |

Testes automatizados nunca chamam um provedor real: são rápidos, gratuitos e determinísticos.
