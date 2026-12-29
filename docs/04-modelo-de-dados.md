# 04 — Modelo de dados

Visão conceitual. Os campos, tipos e restrições são definidos no documento do módulo ([modulos/](modulos/README.md)) enquanto ele é construído; com o módulo concluído, ficam no `models.py` dele. Nomes de tabelas e colunas são em inglês, no plural e em `snake_case`.

## Entidades do MVP 1

| Entidade | Responsabilidade | Módulo |
|---|---|---|
| `users` | Identidade e acesso. `is_demo` marca as contas temporárias da demonstração (D-187) | Autenticação |
| `resumes` | Currículo enviado: arquivo, texto extraído, extração e conteúdo confirmado. Versões entram no MVP 2 (D-090) | Currículos |
| `job_opportunities` | Vagas cadastradas: texto colado, cargo e empresa | Vagas e matching |
| `job_requirements` | Requisitos estruturados da vaga | Vagas e matching |
| `job_matches` | Resultado de um currículo contra uma vaga. Guarda o conteúdo do currículo usado na análise e é apagado junto com o currículo ou a vaga (D-112) | Vagas e matching |
| `job_match_items` | Classificação de cada requisito com evidência e, nas lacunas, a resposta da pessoa (D-099) | Vagas e matching |
| `agent_executions` | Uma execução de fluxo: tipo, status, datas | Execuções e fila |
| `agent_execution_attempts` | Cada vez que o worker processa uma execução | Execuções e fila |
| `agent_execution_steps` | Cada etapa de uma tentativa, com status e horários | Execuções e fila |
| `agent_calls` | Cada chamada ao modelo: prompts, schema, resposta, modelo, tokens (D-075) | Provedor de LLM |

## Relacionamentos

```mermaid
erDiagram
    USERS ||--o{ RESUMES : owns
    USERS ||--o{ JOB_OPPORTUNITIES : registers
    JOB_OPPORTUNITIES ||--o{ JOB_REQUIREMENTS : contains
    RESUMES ||--o{ JOB_MATCHES : "evaluated in"
    JOB_OPPORTUNITIES ||--o{ JOB_MATCHES : receives
    JOB_MATCHES ||--o{ JOB_MATCH_ITEMS : contains
    JOB_REQUIREMENTS ||--o{ JOB_MATCH_ITEMS : "classified in"
    USERS ||--o{ AGENT_EXECUTIONS : starts
    AGENT_EXECUTIONS ||--o{ AGENT_EXECUTION_ATTEMPTS : "tried in"
    AGENT_EXECUTION_ATTEMPTS ||--o{ AGENT_EXECUTION_STEPS : contains
    AGENT_EXECUTION_STEPS ||--o{ AGENT_CALLS : makes
```

## Entidades futuras

`career_goals` (D-100), `professional_profiles` (D-099), `skill_gaps`, `learning_resources`, `learning_paths` e `user_learning_progress` entram na fase de carreira. O MVP 1 não deve impedir que elas existam: competências e requisitos usam nomes e categorias consistentes para poderem ser comparados com objetivos depois.
