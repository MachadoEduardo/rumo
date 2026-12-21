# Módulos

Cada módulo do roadmap ([01](../01-escopo-e-roadmap.md#ordem-de-construção-do-mvp-1)) é especificado aqui antes de qualquer código (D-039).

## Fluxo de trabalho por módulo

1. **Especificar.** Criar `NN-nome-do-modulo.md` a partir do modelo abaixo. Para cada fluxo, mapear concorrência, transações e idempotência (ver a seção do modelo) antes de fechar dados e API.
2. **Aprovar a especificação.** Fechar as questões em aberto com o responsável pelo projeto, que aprova o documento. Decisões relevantes vão para [07 — Decisões](../07-decisoes.md).
3. **Prototipar.** Desenhar cada tela com dados fictícios até ser aprovada: duas opções no Figma ([como funciona](../05-ux-ui.md#protótipos-no-figma), D-154).
4. **Implementar.** Codificar seguindo a especificação, com explicação de cada conceito novo. Cada situação tratada em "Concorrência, transações e idempotência" ganha um teste. Uma tela só é construída com o protótipo dela aprovado.
5. **Comparar com o protótipo.** Conferir a tela pronta contra o desenho aprovado e corrigir as diferenças.
6. **Testar à mão.** O responsável pelo projeto usa a tela no navegador, como usuário, antes de o módulo ser concluído.
7. **Enxugar.** Completar "Como funciona" com o que o código não deixa claro e os limites conhecidos, e apagar o que só servia à construção: critérios de aceite, lista de testes, questões em aberto, protótipos e relatos de verificação. O módulo concluído ganha uma tag do git (D-157).

Módulo sem tela pula as etapas 3, 5 e 6. No módulo 6, o backend pode começar quando o protótipo da tela de Resultado for aprovado.

## Modelo de documento

```markdown
# NN — Nome do módulo

## Objetivo
O que o módulo entrega e para quem.

## Fluxos
Passo a passo do usuário e do sistema (diagrama quando ajudar).

## Regras de negócio
Lista numerada e testável.

## Concorrência, transações e idempotência
Para cada operação que grava algo, responder:
- Corrida: o que acontece se duas requisições, dois workers ou uma requisição e um worker
  agirem sobre o mesmo dado ao mesmo tempo? O que garante a regra (restrição do banco,
  trava de linha, operação atômica no Redis)?
- Transação: o que é gravado junto? Quando a operação envolve sistemas sem transação em
  comum (banco, Redis, storage, LLM), qual é a ordem dos passos e o que acontece se o
  processo cair entre dois deles?
- Idempotência: o que acontece se a mesma ação chegar duas vezes (clique duplo, nova
  tentativa do worker, job duplicado)? O resultado muda ou é o mesmo?
Só ganha código o que acontece no uso real ou causa perda de dados ou bloqueio (D-087).
O resto entra como limite conhecido, em uma linha.

## Dados
Entidades, campos, tipos e restrições.

## API
Rotas, entradas e saídas.

## Agentes e contratos
Somente se o módulo usar agentes.

## Interface
Telas e estados (carregando, vazio, erro, sucesso).

## Critérios de aceite
Como saber que o módulo está pronto.

## Questões em aberto
O que ainda precisa ser decidido.

## Como funciona
Preenchido após a implementação: onde está cada parte, decisões pouco óbvias e limites conhecidos.
```

## Módulos do MVP 1

| # | Módulo | Documento |
|---|---|---|
| 1 | Fundação | [01-fundacao.md](01-fundacao.md) (concluído) |
| 2 | Autenticação | [02-autenticacao.md](02-autenticacao.md) (concluído) |
| 3 | Execuções e fila | [03-execucoes-e-fila.md](03-execucoes-e-fila.md) (concluído) |
| 4 | Provedor de LLM | [04-provedor-de-llm.md](04-provedor-de-llm.md) (concluído) |
| 5 | Currículos | [05-curriculos.md](05-curriculos.md) (concluído) |
| 6 | Vagas e matching | [06-vagas-e-matching.md](06-vagas-e-matching.md) (especificação aprovada) |
| 7 | Avaliação | a criar |
| 8 | Currículo ATS | [08-curriculo-ats.md](08-curriculo-ats.md) (a especificar) |

O [onboarding](onboarding.md) foi adiado para a fase de carreira (D-100).
