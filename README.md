# Rumo

O Rumo compara um currículo com uma vaga e mostra, requisito por requisito, o que o currículo atende e o trecho que comprova. A nota vai de 0 a 100 e a conta fica aberta na tela.

É um projeto de portfólio e aprendizado sobre pipeline de LLM com verificação: o modelo lê e classifica em passos de ordem fixa, e o código confere as respostas e calcula a nota. Na [medição](#quanto-o-modelo-acerta), 51 de 62 classificações (82%) foram iguais às do gabarito.

**[Abrir a demonstração](https://rumo-roan.vercel.app)**, sem cadastro, com currículo e vaga de exemplo. O servidor é gratuito e desliga quando fica sem uso, então o primeiro acesso pode demorar mais.

![Demonstração: a pessoa escolhe um currículo, cola a vaga, acompanha a análise, vê a nota com os trechos citados e abre o currículo em formato ATS](docs/imagens/demonstracao.gif)

Currículo, vaga e empresas são fictícios. A demonstração usa respostas gravadas do Gemini, por isso a análise termina em menos de um segundo. Com o modelo ao vivo, as da medição abaixo levaram de 6 a 20 segundos.

## O que dá para fazer

- **Enviar o currículo** em PDF ou DOCX e conferir os dados que o modelo extraiu antes de usá-los.
- **Colar o texto de uma vaga** e ver o que falta, o que é atendido e o que não dá para avaliar pelo currículo.
- **Baixar o currículo em formato ATS**, em DOCX ou PDF, montado com os dados conferidos e sem chamar o modelo.

| Resultado da análise | Currículo em formato ATS |
|---|---|
| ![Nota 84 de 100, com a conta aberta e um requisito parcial com o trecho citado do currículo](docs/imagens/analise.png) | ![Prévia do currículo em formato ATS, com os botões de baixar em DOCX e PDF](docs/imagens/curriculo-ats.png) |

## Como funciona

```mermaid
flowchart TB
    WEB["web<br/>Next.js"] <-->|HTTP| API["API<br/>FastAPI"]
    API <--> FILES[("SeaweedFS<br/>arquivos")]
    API <--> DB[("PostgreSQL")]
    API --> QUEUE[("Redis<br/>fila")]
    DB <--> WORKER["worker<br/>Python"]
    QUEUE --> WORKER
    WORKER <--> LLM["Gemini ou<br/>respostas gravadas"]
```

A análise de uma vaga roda no worker, em passos de ordem fixa:

| Passo | Quem faz | O que acontece |
|---|---|---|
| 1 | Modelo (Job Analyst) | Lê a vaga e separa os requisitos |
| 2 | Código | Confere se cada trecho citado está no texto da vaga |
| 3 | Modelo (Matching Agent) | Classifica cada requisito e cita o trecho do currículo |
| 4 | Código | Confere se cada trecho citado está no currículo |
| 5 | Código | Soma o tempo de experiência e aplica as regras. A nota sai dessas classificações |

A importação do currículo passa pela mesma fila, com um terceiro agente, o Resume Parser. A ordem é fixa porque toda análise precisa das mesmas etapas, e cada uma usa o resultado da anterior.

## Decisões de projeto

- **A nota é calculada em código.** O modelo só classifica cada requisito. Os pesos, a soma do tempo de experiência e a nota são contas em Python, então a mesma classificação sempre dá a mesma nota.
- **Toda citação é conferida.** O código procura no currículo o trecho que o modelo citou. Se não encontrar, devolve o problema ao modelo, que tem mais uma chance. Se falhar de novo, o item aparece como incerto e o trecho não é exibido.
- **Os testes usam respostas gravadas.** Cada gravação é achada pelo hash do pedido. Os testes rodam sem rede, sem custo e com o mesmo resultado, e mudar um prompt exige gravar de novo.
- **A fila foi escrita à mão sobre o Redis para aprender como uma fila funciona.** O estado oficial fica no Postgres, e o worker recupera os jobs perdidos. Em um produto com prazo, uma biblioteca pronta ou uma tabela no próprio Postgres resolveria.

O registro completo está em [docs/07-decisoes.md](docs/07-decisoes.md), e a documentação começa em [docs/README.md](docs/README.md).

## Quanto o modelo acerta

Medição de 21 de dezembro de 2026, com `gemini-3.5-flash-lite`, em 6 pares fictícios de currículo e vaga, de Tecnologia e Dados. O gabarito foi feito por uma pessoa e revisto com apoio de IA.

| Medida | Resultado |
|---|---|
| Requisitos da vaga encontrados | 62 de 62, mais 1 que não estava no gabarito |
| Classificações iguais às do gabarito | 51 de 62 (82%) |
| Distância média até a nota do gabarito | 5 pontos |
| Análises em que a faixa da nota mudou (boa, média ou baixa) | 1 de 6 |

A amostra é pequena e foi rodada uma vez só, então os números indicam uma ordem de grandeza. Os mesmos pares serviram depois para ajustar as regras. Com os ajustes, a concordância sobe para 89%, mas esse número não vale como medida, porque os casos já eram conhecidos. O próximo módulo mede de novo com pares inéditos.

Os erros, caso a caso, estão em [Vagas e matching](docs/modulos/06-vagas-e-matching.md#linha-de-base-da-avaliação), e o modo de repetir a medição, em [evals/README.md](evals/README.md).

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

Os tipos da API na web (`web/src/shared/api/`) são gerados do `api/openapi.json`. Depois de mudar uma rota ou um schema, atualize os dois; o CI acusa quando estão velhos:

```powershell
cd api
uv run python -m app.export_openapi

cd ../web
pnpm generate:api
```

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
$env:SITE_URL = "http://localhost:3000"   # o build de produção exige o endereço do site
pnpm build
pnpm audit
```
