---
name: tarefas
description: Divide uma especificação aprovada do Rumo em tarefas pequenas e as publica como issues no GitHub, com dependências e milestone. Use quando o usuário pedir para criar tarefas, quebrar um módulo em partes ou montar a fila de trabalho.
argument-hint: "[módulo, documento ou achado a dividir]"
---

# Dividir em tarefas

Entrada: $ARGUMENTS

## Como cortar

- Cada tarefa atravessa as camadas de que precisa (banco, API, tela, teste) e entrega algo que dá para ver ou testar sozinho. "Criar todas as tabelas" não é uma tarefa; "enviar a vaga e vê-la na lista" é.
- Cabe em uma sessão e em um PR que se lê de uma vez.
- Se arrumar o código antes facilita a mudança, a arrumação é a primeira tarefa, separada e sem mudar comportamento.
- Troca que atinge muitos arquivos (renomear uma coluna, mudar um tipo compartilhado) vai em três tempos, com o CI verde em cada um: criar o novo ao lado do antigo, migrar os usos, apagar o antigo.
- Uma tarefa só bloqueia outra se a outra não puder mesmo começar sem ela. Tarefas que mexem nos mesmos arquivos ficam em sequência.

## Aprovação

Mostre a lista numerada com título, o que entrega e o que a bloqueia. Pergunte se o tamanho e a ordem estão bons e ajuste até o usuário aprovar. **Nada é publicado antes disso:** o repositório é público.

## Publicar

Milestone por módulo (`Módulo 08: Currículo ATS`), issues na ordem das dependências. Escreva o corpo em um arquivo temporário e use `--body-file`, para não perder acentos.

```bash
gh api repos/{owner}/{repo}/milestones -f title="Módulo NN: Nome"
gh issue create --title "..." --milestone "Módulo NN: Nome" --label enhancement --body-file corpo.md
# dependência: issue_id é o campo id da issue que bloqueia, não o número dela
gh api repos/{owner}/{repo}/issues/<bloqueada>/dependencies/blocked_by -F issue_id="$(gh api repos/{owner}/{repo}/issues/<bloqueia> --jq .id)"
```

Corpo da issue:

```markdown
## O que entrega
O comportamento de ponta a ponta, do ponto de vista de quem usa.

## Critérios de aceite
- [ ] Verificáveis por teste ou na tela

## Fora do escopo
O que parece fazer parte, mas não faz.

Especificação: docs/modulos/NN-nome.md
```

Não cite caminhos de código, que mudam. Nada de dados pessoais. No fim, mostre os links e qual tarefa pode começar.
