# Conjunto de avaliação

Casos fictícios usados para medir os agentes. Nomes, empresas e vagas são inventados.

## Currículo × vaga (`matching/`)

Uma pasta por caso, em Tecnologia e Dados, nos níveis júnior, pleno e sênior.

| Arquivo | Conteúdo |
|---|---|
| `resume.json` | Currículo confirmado, no formato do contrato do Resume Parser |
| `job.txt` | Texto da vaga, como a pessoa colaria |
| `expected.json` | Gabarito: cargo, empresa e requisitos, com tipo, categoria e a classificação esperada |

Em `expected.json`:
- `reference_date` é a data usada para somar o tempo do emprego atual, para o resultado não mudar com o passar dos meses.
- `expected_classification` foi definida primeiro por uma pessoa, sem sugestão de IA. Depois, uma conferência com as regras do módulo 6, feita com apoio de IA, levou à mudança de 7 das 62 respostas, aprovada pela pessoa. A D-162 mudou mais 2 (idioma abaixo do nível pedido). Valores possíveis: `meets`, `partial`, `missing` ou `not_assessable`.
