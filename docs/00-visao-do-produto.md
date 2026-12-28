# 00 — Visão do produto

## Resumo

**Rumo** é uma plataforma de inteligência profissional baseada em IA. Ela ajuda pessoas a entender o próprio posicionamento no mercado, melhorar suas candidaturas e construir um caminho até seus objetivos de carreira.

> O principal ativo do Rumo é uma representação confiável do profissional, usada para ajudá-lo a decidir melhor. Currículos, análises de vagas e trilhas são aplicações dessa mesma base.

## Natureza do projeto

| Aspecto | Definição | Ref. |
|---|---|---|
| Objetivo | Portfólio e aprendizado em primeiro lugar; comercializar só se o produto se mostrar viável | D-005 |
| Desenvolvimento | Individual | D-008 |
| Custo de desenvolvimento | Próximo de zero: só a API do modelo de linguagem pode ser paga, até US$ 5 por provedor | D-040 |
| Ambiente do MVP 1 | Somente local, sem usuários externos | D-015 |
| Modelo futuro | SaaS B2C independente, mercado brasileiro | D-002, D-004, D-006 |

## Problemas

- **A — Posicionamento:** a pessoa não sabe como apresentar suas experiências, o que destacar nem como adaptar o currículo a cada vaga.
- **B — Desenvolvimento:** a pessoa sabe onde está, mas não sabe o que precisa desenvolver para chegar aonde quer.

O produto conecta os dois problemas em duas frentes:

| Frente | Objetivo | Fonte principal de dados |
|---|---|---|
| Empregabilidade | Melhorar como o profissional se apresenta | O currículo (D-019) |
| Desenvolvimento | Mostrar o que falta para chegar ao objetivo | O perfil profissional, na fase de carreira (D-099) |

## Proposta de valor

> Entenda seu potencial profissional, descubra o que falta para alcançar seus objetivos e use inteligência artificial para construir o caminho até lá.

## Personas

| # | Persona | Situação | Necessidade principal | Prioridade |
|---|---|---|---|---|
| 01 | Candidato ativo | Procurando emprego | Apresentar-se melhor e entender a aderência às vagas | MVP 1 |
| 02 | Profissional em evolução | Empregado, quer subir de nível | Saber quais competências desenvolver | MVP 1 (parcial) e fase de carreira |
| 03 | Profissional em transição | Quer mudar de área | Entender o que é transferível e o caminho viável | Fase de carreira |
| 04 | Profissional experiente | Histórico relevante | Apresentar melhor o histórico | Pós-MVP |

Áreas de validação inicial: **Tecnologia/desenvolvimento** e **Dados/análise** (D-009). A estrutura não pode ter nada fixo em uma profissão, mas a qualidade é medida primeiro nessas duas áreas.

## Princípios de produto

1. **Inferência não é fato.** Tudo o que a IA extrai ou deduz passa pela confirmação do usuário antes de virar dado do perfil.
2. **Evidência acima de opinião.** Scores e diagnósticos citam de onde tiraram cada conclusão.
3. **Nada é sobrescrito.** Currículos originais são preservados e as adaptações viram novas versões.
4. **Experiência de uso é requisito do produto**, planejada junto com cada funcionalidade (ver [05 — UX/UI](05-ux-ui.md)).

## Fora do escopo atual

Ficam adiados até o projeto abrir para usuários reais (ver [07 — Decisões](07-decisoes.md#adiados)): monetização, aquisição de usuários, entrevistas de descoberta, LGPD completa, deploy em nuvem e marca/registro do nome.
