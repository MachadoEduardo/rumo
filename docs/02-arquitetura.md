# 02 — Arquitetura

## Princípios

1. **Organizada antes de sofisticada.** Separação clara de responsabilidades, sem classes que fazem tudo nem arquivos enormes, e sem camadas de abstração que não resolvem um problema real.
2. **Abstrações só nas fronteiras externas.** Interfaces existem para o que pode ser trocado: provedor de LLM, fila e storage. Dentro do domínio, o código é direto.
3. **Organização por módulo de negócio.** Tudo de um assunto (rotas, regras, modelos, schemas) fica junto. Encontrar algo deve exigir saber o assunto, não a camada técnica.
4. **Agentes não persistem dados.** Agentes produzem resultados estruturados; o backend valida, aplica regras e persiste.
5. **Escalável sem custo agora.** Tudo roda localmente e de graça, mas cada peça tem um equivalente de produção (Postgres, Redis, storage S3, provedor de LLM pago).

## Visão geral

```mermaid
flowchart LR
    WEB["web<br/>Next.js"] -->|HTTP| API["api<br/>FastAPI"]
    API --> DB[("PostgreSQL")]
    API --> S3[("SeaweedFS<br/>arquivos (S3)")]
    API -->|enfileira| R[("Redis<br/>fila")]
    R -->|consome| W["worker<br/>mesmo código da api"]
    W --> ORC["Orquestrador<br/>e agentes"]
    ORC --> LLM["Provedor de LLM<br/>(interface)"]
    W --> DB
```

A API e o worker são **o mesmo projeto Python** iniciado de duas formas: um processo atende HTTP e o outro consome a fila (D-010). Na publicação, `api/Dockerfile` inicia os dois em um processo só, por `app/server.py`, que antes aplica as migrations (D-185).

## Stack

| Camada | Escolha | Ref. |
|---|---|---|
| Backend | Python, FastAPI, Pydantic | D-010 |
| Banco | PostgreSQL com SQLModel e Alembic (migrations) | D-034 |
| Fila | Redis, com fila implementada à mão atrás de interface | D-020, D-023 |
| Arquivos | SeaweedFS (API compatível com S3) | D-042 |
| LLM | Provedor gratuito + respostas gravadas, atrás de interface | D-036 |
| Frontend | Next.js (App Router), TypeScript | D-013 |
| UI | Tailwind CSS, shadcn/ui, ícones Lucide | D-037 |
| Ambiente | Monorepo com Docker Compose | D-032 |

### Ferramentas de apoio (D-043)

| Uso | Ferramenta | Por quê |
|---|---|---|
| Gerenciador de pacotes Python | uv | Rápido, um só comando para ambiente virtual e dependências |
| Gerenciador de pacotes JS | pnpm (D-044) | Não executa scripts de instalação das dependências por padrão |
| JWT | PyJWT | Mantida e recomendada pela documentação do FastAPI; `python-jose` está abandonada e tem falhas sem correção |
| Hash de senha | pwdlib com Argon2 (D-062, D-186) | Sucessor mantido do `passlib`, que não funciona no Python 3.13+ |
| Lint e formatação Python | Ruff | Uma ferramenta substitui várias (flake8, isort, black) |
| Tipos do Python | ty (D-181) | Mesma empresa do uv e do Ruff; entende o Pydantic sem plugin |
| Testes Python | pytest | Padrão da comunidade |
| Formatação do frontend | Prettier (D-078) | Formatação automática, equivalente ao `ruff format` |
| Integração contínua | GitHub Actions e hook de pre-commit (D-077) | Gratuito em repositório público; roda as mesmas verificações a cada push |
| Estado de servidor no frontend | TanStack Query | Cache, refetch e polling do status das execuções |
| Tipos da API na web | Hey API (`@hey-api/openapi-ts`, D-182) | Gera os tipos do TypeScript a partir do OpenAPI da API |
| Formulários | React Hook Form + Zod | Validação tipada e boa experiência de erro |
| Animações | Motion (Framer Motion) | Transições suaves entre estados |
| Notificações | Sonner | Toasts já integrados ao shadcn/ui |

## Estrutura de pastas

```
agentic-curriculum/
├── api/
│   ├── app/
│   │   ├── main.py              # cria a aplicação FastAPI e registra os routers
│   │   ├── worker.py            # ponto de entrada do worker da fila
│   │   ├── server.py            # produção: migrations, API e worker em um processo
│   │   ├── module_wiring.py     # liga, na partida, os módulos que não podem se importar
│   │   ├── core/                # como a aplicação roda: configuração, banco, Redis, segurança, erros
│   │   ├── shared/              # o que dois ou mais módulos reutilizam (ver regra abaixo)
│   │   ├── modules/             # um pacote por assunto de negócio
│   │   │   ├── auth/
│   │   │   ├── resumes/
│   │   │   ├── jobs/
│   │   │   ├── matching/
│   │   │   ├── ats/
│   │   │   ├── demo/
│   │   │   └── executions/
│   │   ├── agents/              # orquestrador e um pacote por agente
│   │   └── integrations/        # implementações das fronteiras externas
│   │       ├── llm/
│   │       ├── queue/
│   │       └── storage/
│   ├── migrations/              # Alembic
│   └── tests/
├── web/
│   └── src/
│       ├── app/                 # rotas do Next.js
│       ├── features/            # um diretório por assunto (componentes, hooks, chamadas à API)
│       └── shared/
│           ├── api/             # tipos gerados do OpenAPI da API, nunca editados à mão
│           ├── ui/              # componentes base do shadcn/ui
│           ├── components/      # componentes compostos usados por duas ou mais features
│           ├── hooks/
│           └── lib/             # cliente da API, formatadores, utilitários
├── evals/                       # conjunto de avaliação e scripts de benchmark
├── docs/
└── docker-compose.yml
```

### Regra da pasta `shared` (D-045)

`shared/` organiza o que é reutilizado. Não é um depósito para arquivos sem lugar definido.

1. Um arquivo só vai para `shared/` quando **dois ou mais** módulos (ou features) o usam **e** ele não pertence a um assunto de negócio específico.
2. Todo código nasce dentro do módulo que precisa dele. Só vai para `shared/` quando surge o segundo uso.
3. `shared/` nunca importa de `modules/` nem de `features/`. A dependência vai sempre do módulo para o `shared`.
4. Se não está claro a qual módulo algo pertence, a dúvida é de modelagem: resolva antes de criar o arquivo.

| Pasta | Contém | Exemplos |
|---|---|---|
| `api/app/core/` | Infraestrutura da aplicação, configurada uma vez na inicialização | Configuração, sessão do banco, Redis, hash de senha e JWT, erros comuns |
| `api/app/shared/` | Código de domínio reutilizado entre módulos | Data e hora atuais, resposta de download, restrição de valores no banco |
| `web/src/shared/` | Interface e utilitários reutilizados entre features | Botões e diálogos do shadcn, `GuidedEmptyState`, cliente HTTP |

### Direção entre os módulos do backend (D-182)

Um módulo só importa os que estão abaixo dele, e dois módulos nunca se importam nos dois sentidos.

| Módulo | Pode importar |
|---|---|
| `health`, `auth` | nenhum |
| `executions` | `auth` |
| `jobs` | `auth` |
| `resumes` | `auth`, `executions` |
| `matching` | `auth`, `executions`, `resumes`, `jobs` |
| `ats` | `resumes` |
| `demo` | `auth`, `executions`, `resumes`, `jobs`, `matching` |

Às vezes o módulo de baixo precisa de algo do de cima: `executions` roda os fluxos de currículo e de análise, e excluir um currículo apaga as execuções das análises dele. Nesses casos, o de baixo declara a função de que precisa, e `connect_modules`, em `app/module_wiring.py`, a registra quando a API e o worker sobem.

O teste `api/tests/test_module_imports.py` confere a tabela no CI. Um módulo novo precisa entrar nela.

### Dentro de um módulo do backend

| Arquivo | Responsabilidade |
|---|---|
| `router.py` | Rotas HTTP: recebe a requisição, chama o service, devolve a resposta. Sem regra de negócio. |
| `service.py` | Regras de negócio do módulo. Usa a sessão do banco diretamente. |
| `models.py` | Tabelas (SQLModel). |
| `schemas.py` | Formatos de entrada e saída da API (Pydantic). |

Não há uma camada de repositório genérica. Se uma consulta ficar complexa ou se repetir, ela ganha uma função própria no módulo.

### Dentro de um agente

| Arquivo | Responsabilidade |
|---|---|
| `agent.py` | Monta a chamada ao LLM e devolve o resultado validado |
| `prompts.py` | Textos de instrução do agente |
| `contract.py` | Schemas Pydantic de entrada e saída |

## Execução assíncrona

1. O frontend pede uma análise. A API cria um registro de execução com status `pending` e enfileira um job.
2. O worker consome o job, roda o orquestrador e atualiza o status e as etapas no banco.
3. O frontend consulta a execução a cada 2 segundos até ela terminar (D-066), e a API responde com o estado lido do banco.

Escopo mínimo da fila manual (D-023): listas do Redis no padrão produtor/consumidor, worker em espera bloqueante, lista de "em processamento" para não perder jobs se o worker cair, e o status oficial sempre no banco. Uma biblioteca pronta só substitui a implementação se trouxer ganho real (D-016).

## Publicação

A demonstração roda em planos gratuitos (D-130), com `LLM_MODE=replay`:

| Parte | Onde | Configuração |
|---|---|---|
| Site | Vercel, pasta `web` | Variáveis do projeto na Vercel |
| API com o worker, e Redis | Render, Virgínia | `render.yaml`, na raiz |
| Postgres e arquivos | Neon, `us-east-1` | Senhas digitadas no painel do Render |

- **Site:** `API_INTERNAL_URL` com o endereço da API no Render, `SITE_URL` com o endereço público e `NEXT_PUBLIC_DEMO_MODE=true`. Os comandos do projeto chamam o Corepack: `npm install --global corepack@0.37.0 && corepack pnpm install --frozen-lockfile` na instalação e `corepack pnpm build` no build. Sem eles, a Vercel não encontra a versão do pnpm, que está no `package.json` de `web`, e usa uma antiga, que falha no Node 26.
- **API:** o Render publica quando o CI da `main` passa. As variáveis com `sync: false` no `render.yaml` ficam só no painel.
- **Banco:** a conexão confere o certificado do Neon e usa o host direto, sem `-pooler`, por causa das migrations. As migrations rodam na partida e precisam funcionar com a versão anterior do código, que segue no ar até a troca e pode voltar em um rollback. Se o banco já estiver em uma migration que a imagem não conhece, ela inicia sem migrar e avisa no log.
- O armazenamento de arquivos do Neon não existe em todas as regiões. O cliente S3 assina os pedidos com `us-east-1`; em outra região, mude `s3_client.py`.

## Provedor de LLM

O dia a dia e os testes usam respostas gravadas; execuções reais usam o plano gratuito do Gemini (D-036, D-071). O módulo 7 compara o Gemini com dois modelos pagos de custo muito baixo, dentro do limite da D-040, e adota o vencedor (D-175). A interface serve para qualquer provedor (D-179), e toda chamada paga passa por limites de uso (D-180). Detalhes em [04 — Provedor de LLM](modulos/04-provedor-de-llm.md).

**Regra de dados:** planos gratuitos podem usar o conteúdo enviado para treinar modelos. Só currículos **fictícios ou anonimizados** vão para provedores externos.

## Segurança de dependências (D-046)

As versões mínimas abaixo corrigem falhas críticas conhecidas até dezembro de 2026. Na instalação, use sempre a versão estável mais recente e confira os avisos de segurança do projeto.

| Componente | Versão mínima | Motivo |
|---|---|---|
| Next.js | 16.4.1 | Várias falhas críticas de execução remota de código em 2026 (agosto a outubro) |
| React | Versão estável atual da 19.x | CVE-2025-55182 (React2Shell), execução remota em React Server Components |
| Starlette | 1.0.1 | CVE-2026-48710 (BadHost), desvio de autenticação. Fixar explicitamente: atualizar o FastAPI não atualiza o Starlette |
| PyJWT | 2.13.0 | CVE-2026-48522 (SSRF no PyJWKClient) |
| uv | 0.13.4 | CVE-2026-119327 (certificado raiz comprometido) e falhas de path traversal na instalação de wheels |
| Redis | Versão corrigida mais recente da série escolhida | Falhas de execução remota divulgadas em maio de 2026 |
| SeaweedFS | Release estável mais recente | Substitui o MinIO, que deixou de receber correções |
| pypdf | 7.3.1 | Consumo de memória e laços infinitos com PDFs maliciosos, corrigidos até a 7.1.1 |
| lxml | 6.2.1 | CVE-2026-41066 (XXE com leitura de arquivo local), corrigida na 6.1.0. Fixar explicitamente: vem pelo `python-docx` |
| python-multipart | 0.0.34 | Negação de serviço e mistura de parâmetros em 2026, corrigidas até a 0.0.32 |
| ReportLab | 5.1.3 | CVE-2023-33733, execução de código por texto não confiável dentro de um parágrafo, corrigida na 3.6.13. Traz junto o Pillow |

**Política contra ataques de cadeia de suprimentos:**

- Lockfiles (`uv.lock`, `pnpm-lock.yaml`) sempre versionados; instalação reproduzível a partir deles.
- pnpm sem scripts de instalação de dependências, liberando só os pacotes que precisam (lista explícita).
- Ignorar versões publicadas há menos de 3 dias (`minimumReleaseAge` no pnpm e `exclude-newer` no uv), que é a janela em que pacotes maliciosos costumam ser removidos.
- Pacotes com nome parecido com um conhecido (ex.: `httpx2`, `cn`) só entram depois de conferir autor e repositório no registro. `httpx2` (Pydantic) e `cn` (shadcn) são legítimos.
- Imagens Docker com tag de versão fixa, nunca `latest`.
- Auditoria antes de atualizar dependências: `pnpm audit` e `pip-audit`.
- Serviços do Docker Compose expostos só em `localhost`, e Redis com senha.

## Segurança (MVP 1)

- Senhas com hash, autenticação por JWT e toda consulta filtrada pelo usuário autenticado.
- Segredos só em variáveis de ambiente (`.env` fora do controle de versão).
- Validação de tipo e tamanho dos arquivos enviados.
- Para depois de abrir a usuários: recuperação de senha, verificação de email, rate limiting e políticas de retenção (LGPD).
