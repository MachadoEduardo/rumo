# Rumo

Plataforma de inteligência de carreira: o usuário envia o currículo e uma vaga e recebe um diagnóstico de compatibilidade baseado em evidências. Projeto de portfólio e aprendizado sobre arquitetura agêntica.

## Pré-requisitos

| Ferramenta | Versão | Instalação |
|---|---|---|
| Docker | 29 ou superior | Docker Desktop |
| Node.js | 26 (LTS) | `nvm install 26.15.0` e `nvm use 26.15.0` |
| pnpm | 12.27 | `npm install -g pnpm@12.27.0` |
| uv | 0.13.4 ou superior | `winget install astral-sh.uv` |
| Python | 3.14 | `uv python install 3.14` (o uv gerencia a versão) |

## Subir o projeto

```powershell
# 1. Variáveis de ambiente: copie e troque todos os valores "change-me"
Copy-Item .env.example .env

# 2. Postgres, Redis e SeaweedFS
docker compose up -d

# 3. API (http://127.0.0.1:8000)
cd api
uv sync
uv run alembic upgrade head
uv run uvicorn app.main:app --reload

# 4. Worker, em outro terminal: processa as execuções da fila.
#    Ctrl+C termina o job atual e para; um segundo Ctrl+C para na hora.
cd api
uv run python -m app.worker

# 5. Frontend (http://localhost:3000), em outro terminal.
#    O Next.js encaminha /api/* para a API; mude o destino com API_INTERNAL_URL.
cd web
pnpm install
pnpm dev
```

## Verificações

O GitHub Actions (`.github/workflows/ci.yml`) roda lint, formatação, tipos e testes da API e do frontend a cada push na `main` e em cada pull request.

Localmente, um hook de pre-commit roda só o lint e a formatação da parte alterada. Ative uma vez por clone:

```powershell
git config core.hooksPath .githooks
```

Para rodar tudo à mão:

```powershell
# API
cd api
uv run ruff check .
uv run ruff format --check .
uv run pytest   # precisa do docker compose up: cria e usa o banco rumo_test
uvx pip-audit --path .venv\Lib\site-packages

# Frontend
cd web
pnpm lint
pnpm format:check   # pnpm format corrige
pnpm typecheck
pnpm test
pnpm build
pnpm audit
```
