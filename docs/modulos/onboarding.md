# Onboarding

Status: adiado para a fase de carreira (D-100), fora do MVP 1. Este documento guarda o que já foi decidido.

## Objetivo

Depois do cadastro, perguntar a situação atual, a área e o objetivo profissional, e levar ao primeiro envio de currículo.

## Já decidido (D-084)

- Etapas em `/boas-vindas`, uma pergunta centralizada por tela, com respostas em botões grandes e transição suave.
- Progresso no topo, "Voltar" à esquerda com a resposta marcada e "Fazer depois" sempre visível.
- Escolher uma resposta avança sozinho. "Fazer depois" leva ao painel sem gravar nada.

| Pergunta | Respostas |
|---|---|
| Qual é a sua situação hoje? | Trabalhando; Procurando emprego; Estudando; Trabalhando por conta própria |
| Em que área você atua ou quer atuar? | Desenvolvimento de software; Dados e análise |
| O que você quer agora? | Conseguir o primeiro emprego na área; Trocar de emprego; Crescer onde estou; Mudar de área; Outro (texto livre) |

## Questões em aberto

- Desenho das telas.
- Dados: uma tabela `career_goals` com situação, área, objetivo e o texto de "Outro".
