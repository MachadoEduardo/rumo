---
name: especificar
description: Especifica um módulo ou funcionalidade do Rumo por entrevista e escreve o documento em docs/modulos/. Use quando o usuário quiser planejar, especificar ou começar um módulo novo.
argument-hint: "[módulo ou funcionalidade]"
---

# Especificar

Entrada: $ARGUMENTS

Resultado: um documento em `docs/modulos/` aprovado pelo usuário. Nenhum código é escrito aqui.

1. **Levantar os fatos.** Leia o roadmap, o documento do módulo (se existir), as decisões relacionadas em `docs/07-decisoes.md` e o código da área. O que dá para descobrir no repositório ou na documentação oficial não vira pergunta.
2. **Entrevistar.** Use a skill `grilling`: rodadas de perguntas numeradas, cada uma com a sua recomendação. Durante a entrevista:
   - teste as regras com situações concretas ("a pessoa apaga o currículo com a análise em andamento: o que acontece?");
   - quando a fala do usuário contradisser o código ou uma decisão, mostre as duas versões e pergunte qual vale;
   - quando um termo tiver dois sentidos, proponha um nome só e use-o no documento e no código.
3. **Escrever** o documento com o modelo de `docs/modulos/README.md`. Os critérios de aceite descrevem o que a pessoa vê ou o que a API responde, para que cada um vire teste. Preencha também o que fica fora do escopo.
4. **Registrar decisões.** Entra em `docs/07-decisoes.md` a escolha que é difícil de desfazer, que surpreenderia quem lê o código depois ou que teve uma alternativa real descartada. O resto fica só no documento.
5. **Parar para aprovação.** Mostre um resumo curto: o que será entregue, as regras mais importantes e o que ficou de fora.

Depois de aprovado: se houver tela nova, os dois protótipos do Figma (`docs/05-ux-ui.md`) e a escolha do usuário. Em seguida, `/tarefas`.
