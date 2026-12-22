@AGENTS.md

# Frontend

- **Uma pasta por assunto** em `src/features/<assunto>/`. Cada seção de página tem um componente próprio (`sections/hero-section.tsx` exporta `HeroSection`), composto por um componente de página (`LandingPage`); o arquivo de rota em `app/` só o renderiza.
- TypeScript estrito. Dados da API com TanStack Query.
- Testes: `pnpm vitest run caminho/do/teste` para a parte alterada; `pnpm typecheck` quando mudar tipos.

## Interface

Siga `docs/05-ux-ui.md` e use a skill `laws-uiux` ao criar ou revisar telas. Os tokens, o mascote Dumo e o tom de voz estão em `docs/modulos/01-fundacao.md`.

- Tela nova ou mudança grande de estrutura só é codificada com o protótipo escolhido pelo usuário.
- Toda ação tem feedback imediato; processos longos mostram o progresso real vindo do backend.
- Todo dado tem estados de carregamento (skeleton), vazio, erro e sucesso.
- Mobile-first, acessibilidade WCAG AA, transições suaves e consistentes. Ícones Lucide.
- **Sem eyebrow:** nenhum texto pequeno em caixa alta acima de títulos.
