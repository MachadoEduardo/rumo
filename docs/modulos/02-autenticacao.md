# 02 — Autenticação

Status: concluído.

## Objetivo

Permitir que cada pessoa crie uma conta, entre e saia, e garantir que ela só veja os próprios dados. Entrega as telas de acesso, a sessão por cookie e a dependência `get_current_user`, que todos os módulos seguintes usam para filtrar consultas pelo dono.

Fora do escopo: recuperação de senha, verificação de email, limite de tentativas, login social e exclusão de conta (esta, antes do primeiro convidado, D-133).

## Decisões deste módulo

| Decisão | Escolha |
|---|---|
| Onde fica a sessão (D-060) | JWT em cookie `httpOnly`. O Next.js encaminha `/api/*` para a API, então navegador, frontend e API compartilham a mesma origem |
| Duração (D-061) | 7 dias, sem refresh token. A coluna `token_version` permite invalidar todos os tokens de um usuário |
| Hash de senha (D-062) | Argon2 via `pwdlib` |
| Campos do cadastro (D-063) | Nome, email e senha. Situação atual e objetivo ficam no onboarding, na fase de carreira (D-100) |
| Testes com banco (D-064) | Os testes de autenticação rodam contra um banco Postgres de teste (`rumo_test`), cada teste dentro de uma transação desfeita ao final |

## Fluxos

```mermaid
flowchart LR
    L[Landing] -->|Analisar meu currículo| C[/cadastro/]
    L -->|Entrar| E[/entrar/]
    C -->|conta criada| P[/painel/]
    E -->|login ok| P
    P -->|Sair| L
    X[Rota protegida sem sessão] --> E
```

1. **Cadastro.** A pessoa preenche nome, email e senha em `/cadastro`. O frontend chama `POST /api/auth/register`; a API cria o usuário, grava o cookie de sessão e devolve os dados públicos. O frontend leva ao `/painel`.
2. **Login.** Em `/entrar`, email e senha vão para `POST /api/auth/login`. Com sucesso, a API grava o cookie e o frontend leva ao endereço de `?next=` (se for um caminho interno) ou ao `/painel`.
3. **Sessão.** O frontend consulta `GET /api/auth/me` para saber quem está logado. Qualquer resposta 401 `not_authenticated` primeiro apaga o cookie (`POST /api/auth/logout`) e depois leva a `/entrar?next=<página atual>`; sem apagar, o `proxy.ts` veria o cookie e devolveria a pessoa ao painel, em ciclo.
4. **Sair.** `POST /api/auth/logout` apaga o cookie. "Sair de todos os dispositivos" chama `POST /api/auth/logout-all`, que também invalida tokens copiados para outros navegadores. Nos dois casos, a página inicial confirma a saída. Outra aba aberta confere a sessão quando a pessoa volta a ela e leva ao login.
5. **Proteção de rotas no frontend.** O `src/proxy.ts` do Next.js faz só uma checagem rápida: sem o cookie, rotas do app redirecionam para `/entrar?next=...`; com o cookie, `/entrar` e `/cadastro` redirecionam para `/painel`. A validação real do token é sempre da API.

## Regras de negócio

1. O email é único e guardado normalizado (sem espaços nas pontas e em minúsculas). `Ana@Email.com` e `ana@email.com` são a mesma conta.
2. Nome: de 2 a 80 caracteres, sem espaços nas pontas.
3. Senha: de 8 a 128 caracteres, sem exigência de maiúsculas, números ou símbolos (recomendação do NIST SP 800-63B: tamanho protege mais que regras de composição).
4. A senha é guardada só como hash Argon2 (`PasswordHash.recommended()` do `pwdlib`) e nunca aparece em resposta, log ou erro.
5. Login com email inexistente ou senha errada devolve a mesma mensagem ("Email ou senha incorretos.") e leva o mesmo tempo: quando o email não existe, a API verifica a senha contra um hash fixo, para que o tempo de resposta não revele quais emails têm conta.
6. Cadastro com email já usado devolve erro específico, com link para entrar. Revelar que o email existe é inevitável no cadastro e aceitável sem limite de tentativas num ambiente local.
7. O token é um JWT HS256 assinado com `JWT_SECRET` (mínimo de 32 caracteres, só no `.env`), com `sub` (id do usuário), `tv` (versão do token), `iat` e `exp` (7 dias). A decodificação exige `exp` e `sub` e aceita só o algoritmo `HS256`, o que bloqueia tokens com `alg: none`.
8. Um token só vale se `tv` for igual ao `token_version` atual do usuário. `logout-all` incrementa esse número.
9. O cookie se chama `rumo_session` e é `HttpOnly`, `SameSite=Lax`, `Path=/` e dura 7 dias. `Secure` vem da configuração (`SESSION_COOKIE_SECURE`): desligado em `http://localhost`, ligado em qualquer ambiente com HTTPS.
10. Proteção contra CSRF: `SameSite=Lax` impede que outro site envie o cookie em requisições `POST`, e as rotas que alteram dados só aceitam corpo JSON, que um formulário de outro site não consegue enviar sem passar pela checagem de CORS do navegador.
11. Toda rota de dados de usuário declara `current_user: CurrentUser` (dependência `get_current_user`) e filtra as consultas por `user_id`. Um recurso de outro usuário responde 404, não 403, para não confirmar que ele existe.
12. O redirecionamento `?next=` só aceita caminhos internos (começando com `/` e não com `//`), para não virar redirecionamento aberto para outro site.

## Dados

Tabela `users`:

| Campo | Tipo | Restrição |
|---|---|---|
| `id` | UUID | Chave primária, gerada como UUIDv7 (`uuid.uuid7()` do Python 3.14), que é ordenável por data de criação |
| `name` | `varchar(80)` | Obrigatório |
| `email` | `varchar(254)` | Obrigatório, único, normalizado |
| `password_hash` | `varchar(255)` | Obrigatório |
| `token_version` | `integer` | Obrigatório, padrão 0 |
| `created_at` | `timestamptz` | Obrigatório, padrão agora |
| `updated_at` | `timestamptz` | Obrigatório, atualizado a cada alteração |

Variáveis de ambiente: `JWT_SECRET`, `SESSION_COOKIE_SECURE` (API) e `API_INTERNAL_URL` (frontend).

## API

Rotas na API sob `/auth`; o navegador as acessa como `/api/auth/...`, encaminhadas pelo Next.js.

| Método e rota | Entrada | Sucesso | Erros |
|---|---|---|---|
| `POST /auth/register` | `{ name, email, password }` | 201, `UserPublic` e cookie | 409 `email_taken`, 422 validação |
| `POST /auth/login` | `{ email, password }` | 200, `UserPublic` e cookie | 401 `invalid_credentials`, 422 |
| `POST /auth/logout` | | 204, cookie apagado (funciona mesmo sem sessão) | |
| `POST /auth/logout-all` | | 204, versão incrementada e cookie apagado | 401 `not_authenticated` |
| `GET /auth/me` | | 200, `UserPublic` | 401 `not_authenticated` |

`UserPublic`: `{ id, name, email, created_at }`.

**Formato de erro da API** (vale para todos os módulos a partir daqui): `{ "detail": { "code": "email_taken", "message": "Já existe uma conta com este email." } }`. O `code` é estável e o frontend decide o que mostrar a partir dele; `message` é um texto padrão em português. Erros de validação mantêm o formato do FastAPI (422 com a lista de campos).

## Interface

### Telas de acesso (`/entrar` e `/cadastro`)

- **Layout:** no desktop, duas colunas. À esquerda, o formulário sobre fundo branco; à direita, um painel com gradiente navy e o mesmo cartão de resultado da landing, lembrando o que a pessoa vai receber. No celular, só o formulário, com o logo no topo.
- **Dumo acima do título**, reagindo ao formulário: trabalha enquanto envia, comemora no sucesso, mostra dúvida em credenciais erradas ou email já usado e cai de bico em falha do servidor.
- **Títulos:** "Entrar no Rumo" e "Crie sua conta". Abaixo do formulário, o link para a outra tela ("Ainda não tem conta? Criar conta" / "Já tem conta? Entrar").
- **Campos:** rótulo visível acima de cada campo, texto de 16 px (evita zoom automático no iOS), `autocomplete` correto (`name`, `email`, `current-password`, `new-password`) e botão de mostrar e esconder a senha (ícone `Eye`/`EyeOff`, com `aria-pressed`). No cadastro, a dica "Mínimo de 8 caracteres." fica visível abaixo da senha.
- **Validação:** no envio e, depois do primeiro envio, a cada alteração. O erro aparece abaixo do campo, ligado por `aria-describedby`, e o foco vai para o primeiro campo com erro.
- **Envio:** o botão mostra um indicador e muda o texto ("Entrando...", "Criando conta...") e fica desabilitado até a resposta, para evitar envio duplo.
- **Erros do servidor:** `email_taken` aparece no campo de email com o link "Entrar com este email"; `invalid_credentials` aparece num aviso acima do botão; falha de conexão gera um toast "Não foi possível conectar. Tente de novo."; resposta 5xx (API fora do ar ou com erro) gera "O servidor não respondeu. Tente de novo em instantes.". O link "Entrar com este email" abre `/entrar?email=...` com o campo preenchido.
- **Sucesso:** redirecionamento direto, sem toast; o painel já confirma o login com "Olá, {nome}".

## Como funciona

**Backend**
- `app/core/security.py`: hash, JWT e `spend_password_verification_time`, que iguala o tempo do login quando o email não existe.
- `app/core/errors.py`: `api_error(status, code, message)`, o formato de erro de todos os módulos. Uma exceção levantada no service vira resposta pelo exception handler listado em `app/modules/<módulo>/error_handlers.py` e registrado em `main.py`; a rota não a captura.
- `app/modules/auth/session_cookie.py` grava e apaga o cookie; `dependencies.py` tem `get_current_user` e `CurrentUser`.
- Uma rota protegida declara `current_user: CurrentUser` e filtra pelo `current_user.id`.
- `tests/conftest.py` cria o banco `rumo_test`, aplica as migrations e desfaz cada teste no fim (D-064).

**Frontend**
- `next.config.ts` encaminha `/api/*` para `API_INTERNAL_URL`.
- `src/proxy.ts` checa só a presença do cookie. Rotas novas do app entram no `matcher`.
- `shared/lib/api-client.ts`: `apiRequest`, `ApiError` (com `code`) e `NetworkError`. `safe-next-path.ts` valida o `?next=`.
- `shared/components/app-providers.tsx`: TanStack Query com tratamento global de sessão expirada, Motion e toasts.
- `features/auth/`: schemas Zod que espelham a API, hooks e telas.
