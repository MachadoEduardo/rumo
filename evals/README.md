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

## Rodar

`run_matching.py` passa cada par pelos dois agentes e pelas regras do código, sem banco, fila nem worker, e mostra as diferenças em relação ao gabarito e a nota de cada um. Ele segue o `LLM_MODE` do `.env`: em `replay`, só os pares com gravação respondem; em `record` ou `live`, chama o Gemini.

```powershell
cd api
$env:PYTHONPATH = "."
uv run python ../evals/run_matching.py              # todos os pares
uv run python ../evals/run_matching.py tech-junior  # só um
```

Em `record`, defina `LLM_RECORDINGS_DIR` com outra pasta para não misturar as respostas com as gravações dos testes. `evals/private/` fica fora do git.
