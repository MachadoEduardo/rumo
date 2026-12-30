---
name: revisar-arquitetura
description: Revisão de arquitetura e clareza do código do Rumo, fora de uma tarefa. Use quando o usuário pedir para avaliar a arquitetura, achar código confuso ou decidir o que refatorar.
argument-hint: "[módulo ou pasta; vazio olha onde o código mais muda]"
---

# Revisar a arquitetura

Alvo: $ARGUMENTS

1. **Delimitar.** Sem alvo, use o histórico (`git log --since="2 months ago" --name-only --format=`) para achar os arquivos que mais mudam: é onde uma melhoria rende mais.
2. **Chamar o agente `revisor`** no modo arquitetura, com o alvo e nada da sua opinião.
3. **Conferir cada achado** no código. Descarte o que não se confirma, o que contradiz uma decisão registrada sem motivo novo e o que não tem um problema concreto por trás.
4. **Apresentar no máximo cinco**, do que mais rende para o que menos rende, em linguagem simples e com os termos técnicos explicados:
   - o problema, com um exemplo do que fica difícil hoje;
   - como é hoje e como ficaria, em um desenho pequeno de arquivos ou chamadas;
   - o que se ganha, o tamanho da mudança e o risco;
   - recomendação: fazer agora, fazer quando mexer na área ou deixar como está.
5. **O usuário escolhe.** O que for aprovado vira issue pela skill `tarefas`. O que for recusado por um motivo que vale no futuro entra em `docs/07-decisoes.md`, para não voltar na próxima revisão.

Se o código estiver bom, diga isso. Não refatore nada nesta skill.
