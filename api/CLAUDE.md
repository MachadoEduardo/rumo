# Backend

- **Um pacote por assunto** em `app/modules/<assunto>/`: `router.py` (HTTP, sem regra), `service.py` (regras), `models.py` (tabelas) e `schemas.py` (entrada e saída). `app/core/` é a infraestrutura da aplicação (configuração, banco, Redis, segurança, erros).
- **Direção dos imports:** `modules` usa `shared`, `core`, `integrations` e `agents`, nunca o contrário. Entre módulos: `auth`, depois `executions`, depois `resumes` e `jobs`, depois `matching`; `ats` usa `resumes`. `tests/test_module_imports.py` lista o que cada um pode importar. Quando um módulo de baixo precisa de um de cima, a função é registrada na partida, em `app/module_wiring.py`.
- **Agentes** em `app/agents/<agente>/`, com `agent.py`, `prompts.py` e `contract.py`. Não acessam o banco: devolvem resultados validados por schema, e o service persiste.
- **O score é calculado em código.** O LLM classifica requisitos com evidência e nunca gera o número final.
- **LLM** por uma interface com duas implementações: respostas gravadas (dia a dia e testes) e o Gemini gratuito. Mudar modelo, prompt ou schema invalida a gravação (ver `README.md`, na raiz).
- **Campo novo em `ParsedResume`**, ou nos modelos dentro dele, vem com valor padrão ou com migration que preenche os dados antigos. O contrato é também o formato dos currículos e das análises já salvos, e um campo obrigatório a mais impede de abri-los.
- **Python que se lê de cima a baixo.** O desenvolvedor conhece pouco Python: prefira a forma direta à compacta (laço simples em vez de compreensão aninhada, função em vez de decorador próprio). Type hints em tudo, conferidos por `uv run ty check`.
- **Mudou rota ou schema:** rode `uv run python -m app.export_openapi` e, em `web`, `pnpm generate:api`. A web usa os tipos gerados do `openapi.json`.
- JWT é com PyJWT; nunca use `python-jose`.
- Testes: `uv run pytest tests/test_x.py` para a parte alterada. Precisam do `docker compose up -d --wait` e nunca chamam um provedor real. Teste o que, se quebrar, abre falha de segurança, perde dados, trava o fluxo principal, mostra resultado errado ou gera custo, e não repita o que outro teste já pega; aparência e comportamento de biblioteca não se testam.
