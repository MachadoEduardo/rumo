---
name: fechar-modulo
description: Fecha um módulo concluído do Rumo, com conferência dos critérios de aceite, documento enxuto, tag e retrospectiva.
argument-hint: "[número do módulo]"
disable-model-invocation: true
---

# Fechar o módulo $ARGUMENTS

1. **Conferir.** Todas as issues do milestone fechadas e cada critério de aceite do documento atendido, com o teste ou a tela que comprova. O que faltar é relatado, e o módulo não fecha.
2. **Teste do usuário.** Se ainda não aconteceu, entregue o endereço, o roteiro e os arquivos que funcionam, e espere o resultado.
3. **Revisar o módulo inteiro** com `/revisar-arquitetura`. Cada PR foi revisto sozinho; aqui aparece o que só se vê no conjunto.
4. **Enxugar**, em branch própria: complete "Como funciona" e apague do documento o que só servia à construção; tire do código protótipos e dados de demonstração; atualize a tabela de módulos, o roadmap e o `docs/andamento.md`.
5. **Retrospectiva curta.** O que o usuário precisou corrigir mais de uma vez? O que a revisão deixou passar? Proponha no máximo três ajustes. Regra mecânica vira lint, teste ou hook; julgamento vai para o agente `revisor`; o `CLAUDE.md` é a última opção. Regra que não muda mais nada sai.
6. **Pedir o ok** para o PR e, depois do merge, para fechar o milestone e criar e enviar a tag `modulo-NN` na `main`.
