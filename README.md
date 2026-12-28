# Rumo

Plataforma de inteligência de carreira: o usuário envia o currículo e uma vaga e recebe um diagnóstico de compatibilidade baseado em evidências. Projeto de portfólio e aprendizado sobre pipeline de LLM com verificação: o modelo lê e classifica em passos de ordem fixa, e o código confere as respostas e calcula a nota.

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

## Ver uma análise sem chave

O projeto vem em `replay`: o modelo de linguagem não é chamado, e as respostas saem de gravações. Um par de arquivos fictícios tem o caminho inteiro gravado, do envio à nota.

1. Crie uma conta no site. Qualquer email serve, como `teste@example.com`.
2. Envie o currículo `api/tests/fixtures/resumes/word.docx` e abra "Revisar dados".
3. Clique em "Confirmar dados" **sem editar nada** e siga para "Analisar uma vaga".
4. Cole o texto inteiro de `evals/matching/tech-junior/job.txt` e clique em "Analisar vaga". A nota é 50.

A gravação só vale para o conteúdo exato. Editar os dados do currículo, mudar a vaga ou usar outro par termina em "Não há resposta gravada para esse pedido". Outros currículos e vagas, sempre fictícios, pedem uma chave do Gemini e o modo `live`, explicado abaixo.

## Modelo de linguagem

O worker chama o modelo (Gemini, plano gratuito) conforme o `LLM_MODE` do `.env`, lido na partida. O log do worker mostra o modo e o modelo em uso.

| Modo | O que faz |
|---|---|
| `replay` (padrão) | Responde só com as gravações de `api/llm_recordings/`, sem rede. Um pedido sem gravação falha com `llm_recording_missing` |
| `live` | Chama o Gemini. Precisa de `GEMINI_API_KEY` |
| `record` | Chama o Gemini e salva a resposta como gravação. Precisa de `GEMINI_API_KEY` |

Os testes rodam sempre em `replay`. As gravações ficam neste repositório público, então só conteúdo fictício ou anonimizado vai para o Gemini.

### Gravar uma resposta nova

A gravação é encontrada pelo hash do modelo, dos prompts e do schema. Mudar qualquer um deles exige gravar de novo; até lá, o `replay` responde `llm_recording_missing`. Um teste do `pytest` também falha se a gravação for usada por ele.

1. No `.env`, troque para `LLM_MODE=record` e preencha `GEMINI_API_KEY` com uma chave do Google AI Studio.
2. Reinicie o worker e rode o fluxo uma vez pela interface, só com currículo e vaga fictícios.
3. Abra o arquivo novo em `api/llm_recordings/` e confira o pedido e a resposta.
4. Volte para `LLM_MODE=replay`, reinicie o worker, apague a gravação que deixou de ser usada e rode `uv run pytest`.
5. Versione o arquivo novo.

## Verificações

O GitHub Actions (`.github/workflows/ci.yml`) roda, a cada push na `main` e em cada pull request, lint, formatação e testes da API e do frontend, a comparação entre os modelos e as migrations, os tipos e o build do frontend. A auditoria de dependências fica em um trabalho separado, com cada aviso ignorado e o motivo no próprio arquivo.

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
uv run ty check
uv run alembic check   # compara os modelos com o banco, depois do alembic upgrade head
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
