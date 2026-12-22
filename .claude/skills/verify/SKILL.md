---
name: verify
description: Sobe o Rumo localmente e confere uma mudança no navegador ou na API. Use para rodar o projeto, ver uma tela funcionando ou verificar uma mudança visível antes do commit.
---

# Rodar e verificar

## Subir

1. `docker compose up -d --wait` na raiz.
2. Em `api`: `uv run alembic upgrade head`, se houver migration nova.
3. `preview_start` com `api` (porta 8010) e depois `web` (porta 3020), definidos em `.claude/launch.json`. A 8000 pertence a outro projeto.
4. Análise e importação também precisam do worker: em `api`, `uv run python -m app.worker`, em segundo plano. Ele não recarrega sozinho: reinicie depois de mudar código da API.

Se faltar o `.claude/launch.json` (ele é local), crie: `api` com `uv run uvicorn app.main:app --port 8010 --reload` em `cwd: api`; `web` com `pnpm dev --port 3020` em `cwd: web` e `API_INTERNAL_URL=http://127.0.0.1:8010`.

Com `LLM_MODE=replay`, só funcionam os currículos de `api/tests/fixtures/resumes` e as vagas que têm gravação. Crie uma conta `@example.com` para o teste. `record` e `live` gastam a cota do Gemini: peça antes.

## Conferir

Só o que a mudança afeta, uma vez cada:

- o caminho principal, do começo ao fim, como a pessoa usaria;
- os estados que a mudança toca: carregando, vazio, erro;
- celular (375 px) e desktop, se o layout mudou; teclado, se há controle novo;
- console sem erros e respostas da rede com o status esperado.

Prefira ler a página a tirar captura; a captura serve para dúvida de aparência e para o PR. No fim, encerre só os processos que você iniciou e relate o que não foi conferido.
