# 01 — Escopo e roadmap

## Fases do produto

| Fase | Foco | Status |
|---|---|---|
| **MVP 1 — Diagnóstico currículo × vaga** | Upload e extração do currículo, análise de vaga, score, lacunas, currículo em formato ATS | Atual |
| **Publicação** | Aplicação no ar em planos gratuitos, com LLM pago de baixo custo, cadastro por convite e conta de exemplo (D-129 a D-133) | Depois do MVP 1 |
| **MVP 2 — Otimização** | Otimização por vaga com palavras-chave da vaga, versões e, depois, diagnóstico geral do currículo (Career Analyst) | Depois da publicação |
| **Carreira** | Onboarding com objetivo, perfil profissional, diagnóstico de competências, trilhas, histórico de evolução | Futuro |
| **Expansão** | Entrevistas, LinkedIn, rastreador de candidaturas, recomendação de vagas | Futuro |

## MVP 1 em detalhe

| Funcionalidade | Incluída |
|---|---|
| Cadastro e login (multiusuário, local) | Sim (D-027) |
| Upload de currículo PDF/DOCX | Sim |
| Extração estruturada com IA e revisão pelo usuário | Sim |
| Cadastro e análise de vaga | Sim |
| Score de compatibilidade com evidências | Sim (D-017) |
| Lacunas (gaps) em relação à vaga | Sim |
| Resposta da pessoa a cada lacuna, sem mudar a nota | Sim (D-099, D-111) |
| Perfil profissional | Não, vai para a fase de carreira (D-099) |
| Onboarding com objetivo profissional | Não, vai para a fase de carreira (D-100) |
| Diagnóstico geral sem vaga (Career Analyst) | Não, vai para o MVP 2 (D-031) |
| Currículo em formato ATS, gerado dos dados confirmados, sem LLM | Sim (D-119) |
| Otimização de currículo por vaga | Não, vai para o MVP 2 (D-012, D-116) |

**Critério de conclusão:** o fluxo de ponta a ponta funciona localmente para Tecnologia e Dados, e as métricas de IA estão medidas no conjunto de avaliação ([06](06-qualidade-e-avaliacao.md)) e o README apresenta o projeto com um vídeo curto, capturas e o diagrama da arquitetura (D-098).

## Ordem de construção do MVP 1

Infraestrutura primeiro (D-029). Cada item é um **módulo** e segue o fluxo descrito em [modulos/README.md](modulos/README.md#fluxo-de-trabalho-por-módulo) (D-039).

| # | Módulo | Entregas | O que se aprende |
|---|---|---|---|
| 1 | **Fundação** | Monorepo, Docker Compose (Postgres, Redis, SeaweedFS), esqueleto FastAPI e Next.js, configuração, migrations | Estrutura de um projeto Python, FastAPI, SQLModel, Alembic |
| 2 | **Autenticação** | Cadastro, login, JWT, isolamento de dados por usuário, telas de acesso | Segurança básica de API, dependências do FastAPI |
| 3 | **Execuções e fila** | Fila sobre Redis feita à mão, worker, registro e acompanhamento de execuções | Redis, produtor/consumidor, processamento assíncrono |
| 4 | **Provedor de LLM** | Interface de provedor, provedor gratuito, provedor de respostas gravadas | Integração com LLM, saída estruturada, custo zero |
| 5 | **Currículos** | Upload, storage, Resume Parser, revisão da extração | Contratos de agente, leitura de documentos |
| 6 | **Vagas e matching** | Job Analyst, Matching Agent, score, Quality Validator, orquestrador, tela de resultado com resposta às lacunas (D-099) | Orquestração própria, score híbrido |
| 7 | **Avaliação** | Três provedores de LLM, conjunto de avaliação, comparação de modelos e de formas de leitura, conferência dos pesos, adoção do que vencer | Avaliação de sistemas com LLM |
| 8 | **Currículo ATS** | Arquivo em formato ATS a partir do currículo confirmado, para baixar, sem depender de uma vaga (D-119, D-146) | Geração de documentos em Python |

O módulo 8 foi construído antes do 7, para o fluxo inteiro ser testado logo (D-158). O módulo 7 começa antes: os 6 primeiros pares de currículo e vaga, com gabarito, ficam prontos antes de o Matching Agent ser escrito (D-102). A apresentação no README (D-098) veio antes do módulo 7, que fecha o MVP 1 e atualiza os números dela.
