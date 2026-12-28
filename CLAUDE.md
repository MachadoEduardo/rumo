# Rumo (agentic-curriculum)

Plataforma de inteligência de carreira construída sobre um pipeline de LLM com verificação: o usuário envia o currículo e uma vaga e recebe um diagnóstico de compatibilidade baseado em evidências. Projeto de **portfólio e aprendizado**, desenvolvido por uma pessoa.

A documentação está em `docs/` e começa por `docs/README.md`; as decisões, em `docs/07-decisoes.md`. O estado entre conversas fica em `docs/andamento.md`, e a fila de trabalho, nas issues do GitHub. `api/` e `web/` têm o próprio `CLAUDE.md`.

## Pipeline

| Etapa | Como | Quem aprova |
|---|---|---|
| Especificar | `/especificar`: entrevista e documento em `docs/modulos/` | usuário |
| Prototipar (só tela nova) | duas opções no Figma, ver `docs/05-ux-ui.md` | usuário |
| Dividir | `/tarefas`: issues pequenas, com dependências e milestone | usuário |
| Implementar | `/implementar N`: branch, teste, código, verificação, revisão, explicação | — |
| Entregar | PR com o CI verde | usuário |
| Fechar | `/fechar-modulo NN`: conferência, documento enxuto, tag | usuário |

- **Entre as aprovações, siga até o fim.** Pare antes só por uma decisão de produto ou arquitetura não documentada, por algo que não se desfaz ou por gasto. Registre a resposta em `docs/07-decisoes.md` (próximo `D-xxx`).
- **Mudança pequena** (texto, estilo, correção pontual) não precisa de issue nem de especificação: branch, correção, teste e PR.
- **Comece com uma ou duas frases** sobre o que vai fazer. Avise de novo quando o plano mudar ou um comando for demorar.
- **Teste o que mudou, uma vez;** a suíte completa, uma vez no fim. Não repita o que já passou. Bug difícil e migration merecem o quanto for preciso.
- **Faça o que foi pedido** e liste no fim o que mais valeria a pena.
- **Ensine ao terminar cada tarefa:** o caminho da mudança pelo código e cada conceito novo, em poucas frases, ligado à linha em que aparece. O usuário conhece pouco Python.
- **`/revisar-arquitetura`** avalia a estrutura e a clareza do que já existe, fora de uma tarefa.

## Git

- Repositório público: `github.com/MachadoEduardo/rumo`. Nada pessoal em commits, issues, PRs ou `docs/`. Só `docs/refs/` e `docs/andamento.md` ficam fora do repositório.
- **Uma branch por tarefa**, nunca commit direto na `main`. Commits são livres na branch; push, PR e merge só com o ok do usuário.
- Commits semânticos em português (`feat:`, `fix:`, `docs:`...), **sem co-autor**, menção ao Claude ou linha de atribuição.
- Um checkout tem um só agente editando. Trabalho em paralelo vai em worktrees, e duas tarefas que mexem nos mesmos arquivos são feitas em sequência.

## Restrição de custo

Nenhum serviço pago durante o desenvolvimento, exceto a API do modelo de linguagem, com crédito pré-pago de até US$ 5 por provedor (D-040). A infraestrutura roda no Docker Compose (Postgres, Redis, SeaweedFS). Testes nunca chamam um provedor real de LLM, e só currículos fictícios ou anonimizados vão para provedores externos.

## Arquitetura

- **Stack:** Python, FastAPI, SQLModel, Alembic e PyJWT, com uv (`api/`); Next.js, TypeScript, Tailwind, shadcn/ui, Lucide e TanStack Query, com pnpm (`web/`); fila à mão no Redis; SeaweedFS para arquivos. Detalhes em `docs/02-arquitetura.md`.
- **Organização por assunto de negócio.** O código nasce no módulo e só sobe para `shared/` no segundo uso. `shared/` nunca importa de módulos.
- **Equilíbrio de abstração.** Nada de classes que fazem tudo nem arquivos enormes; também nada de repositório genérico, fábricas ou herança profunda. Interfaces só nas fronteiras externas: LLM, fila e storage.
- A prioridade é ser fácil de navegar e entender.

## Código e textos

- Código, identificadores e tabelas em **inglês**. Documentação, interface e commits em **português do Brasil**.
- O nome claro é a principal documentação. Comentário só para um porquê que o código não mostra, sem citar documentos ou `D-xxx`.
- **Sem emojis** em nenhuma parte do projeto.
- **Textos sem cara de IA**, na interface e nos documentos: nada de "não é X, é Y", promessas vagas, trios de efeito, perguntas retóricas em série ou travessões dramáticos. Frases concretas sobre o que a pessoa faz e recebe.
- Documentação enxuta: atualize o documento existente em vez de criar outro paralelo.

## Pesquisa

A documentação oficial, na versão do projeto, define a API e o uso correto. **Biblioteca nova ou decisão de arquitetura** pede também a experiência da comunidade no Reddit, pelo Monid (D-148):

- `/free/reddit/search` e `/free/reddit/comments`, do provedor `sft`. Busque com 2 ou 3 palavras em inglês e `postedWithin` em `this-year` ou `all-time`. No Git Bash, defina `MSYS_NO_PATHCONV=1`.
- Um padrão só conta se aparecer em mais de uma fonte e valer para a versão usada. A documentação oficial prevalece.
- Cite no chat os links, com a data das discussões, e o que foi adotado ou descartado.

## Dependências

- Fora da stack documentada, pergunte antes. Verifique avisos de segurança recentes e as versões mínimas em `docs/02-arquitetura.md`.
- Lockfiles versionados, imagens Docker com versão fixa e pnpm sem scripts de instalação, exceto os liberados.
