# 05 — UX/UI

A experiência de uso é requisito do produto. A interface deve ser bonita, suave e satisfatória, com resposta clara a cada ação do usuário.

## Design system

| Elemento | Escolha |
|---|---|
| Componentes | shadcn/ui (base Radix, acessível e customizável) |
| Estilo | Tailwind CSS com tokens de tema (cores, raios, espaçamentos) em um único lugar |
| Ícones | Lucide. Emojis nunca são usados na interface |
| Animação | Motion, com transições curtas e consistentes |
| Notificações | Sonner (toasts) |
| Idioma da interface | Português do Brasil |
| Tema | Somente claro (D-047) |
| Cores | Azul monocromático na proporção 60-30-10 (D-048) |
| Tipografia | Manrope nos títulos, Geist na interface (D-049) |
| Mascote | Aviãozinho de papel (D-050) |
| Orientação ao usuário | Estados vazios guiados em vez de tutoriais em texto ou tours (D-051) |

Os tokens, o contraste calculado, o tom de voz e as regras do mascote estão em [modulos/01-fundacao.md](modulos/01-fundacao.md#identidade-visual).

## Princípios

1. **Toda ação tem resposta imediata.** Clique, envio ou erro geram feedback visual na hora: estado de carregamento, toast ou mudança de estado.
2. **Processos longos mostram progresso real.** Execuções de agentes exibem as etapas (lendo currículo, analisando vaga, comparando) a partir do status vindo do backend, nunca uma barra falsa.
3. **Todo dado tem quatro estados desenhados:** carregando (skeleton), vazio (com próximo passo sugerido), erro (com ação de recuperação) e sucesso.
4. **Explicável.** O score sempre vem acompanhado dos requisitos e das evidências que o formaram. Resultados marcados como incertos mostram o motivo.
5. **Usuário no controle.** Nada extraído pela IA é usado na análise sem revisão. Ações destrutivas pedem confirmação:
   - **O que conta como delicada:** excluir dados, encerrar sessões em outros aparelhos ou qualquer coisa que não se desfaz com um clique. Sair da conta comum não entra: é fácil de reverter, e confirmar tudo faz a pessoa clicar em "confirmar" sem ler.
   - **Sinal visual:** a opção fica em vermelho (`text-danger`) já em repouso, não só no hover, porque toque não tem hover. Ao ser destacada, ganha fundo `danger-bg`.
   - **Confirmação:** modal `AlertDialog` (`shared/ui/alert-dialog.tsx`) com ícone da ação, título em pergunta e texto dizendo a consequência concreta. Os botões são "Cancelar" (contorno, recebe o foco ao abrir) e o verbo da ação (variante `danger`, vermelho sólido), nunca "OK" ou "Sim". Durante a execução o botão mostra progresso e o modal não fecha; ao cancelar, o foco volta ao elemento que abriu o fluxo.
6. **Mobile-first e acessível.** Contraste WCAG AA, navegação por teclado e foco visível.
7. **Textos honestos e diretos.** Sem prometer aprovação em vagas; o score indica aderência, não chance de contratação.
8. **Mostrar em vez de explicar.** Pouco texto no uso diário. A orientação vem de estados vazios guiados, demonstrações animadas curtas e do mascote Dumo.

## Jornadas do MVP 1

### Primeiro currículo

```mermaid
flowchart LR
    A[Cadastro] --> B[Painel vazio,<br/>com o próximo passo]
    B --> C[Upload do currículo]
    C --> D[Processando<br/>com etapas visíveis]
    D --> E[Revisão da extração]
    E --> F[Painel]
```

Na revisão, o usuário confirma, corrige ou remove cada item extraído. Avisos de extração (`extraction_warnings`) aparecem junto do item afetado.

### Compatibilidade com vaga

```mermaid
flowchart LR
    A[Nova análise:<br/>currículo e texto da vaga] --> C[Processando<br/>com etapas visíveis]
    C --> D[Resultado]
    D --> E[Responder<br/>às lacunas]
```

Durante o processamento, a tela mostra cargo, empresa e número de requisitos assim que a etapa da vaga termina (D-122).

A tela de resultado mostra:
- o score, a faixa e, quando houver, "Falta 1 requisito obrigatório" ao lado (D-109);
- os requisitos atendidos, parciais e ausentes, cada um em um só cartão, com a evidência, o motivo e quantos pontos ainda vale, sem repetir em outros blocos nem prometer nota futura (D-121);
- primeiro os requisitos com lacuna, com os obrigatórios no topo;
- em cada lacuna, as respostas "Tenho, mas não está no currículo", "Não tenho" e "Está no currículo" (D-111);
- a correção da vaga: trocar um requisito entre obrigatório e diferencial ou removê-lo recalcula a nota na hora, sem chamar o LLM (D-104);
- o aviso "O currículo mudou depois desta análise", com "Analisar de novo" (D-112); a nova análise mostra a mudança, como "Antes 58, agora 71" (D-113);
- os requisitos que o currículo não permite avaliar, à parte e fora da nota (D-101).

### Currículo ATS

```mermaid
flowchart LR
    A[Currículo ATS] --> B[Escolher um currículo<br/>confirmado ou enviar outro]
    B --> C[Conferir os dados<br/>na revisão do módulo 5]
    C --> D[Gerar a versão ATS]
    D --> E[Prévia]
    E --> F[Baixar DOCX ou PDF]
    F -.opcional.-> G[Analisar uma vaga]
```

Não exige vaga (D-146). A lista de Currículos, a página de cada currículo e o resultado da análise têm um botão que leva a esta jornada com o currículo já escolhido. Ao fim, o botão "Analisar uma vaga" abre a Nova análise com o mesmo currículo.

## Protótipos no Figma

Tela nova ou mudança grande de estrutura começa no Figma, no arquivo "Rumo" (D-154). Ajuste de texto, estado de erro e correção vão direto ao código. As telas já aprovadas do módulo 6 não voltam para o Figma.

- A página "Peças" do arquivo guarda as cores, os cantos, os estilos de texto, os botões e os ícones reutilizáveis nas propostas.
- Na página "Propostas" ficam duas opções, que diferem na organização ou no caminho da pessoa, não só na cor. Cada uma traz uma frase sobre o que ganha e o que perde.
- As opções são desenhadas primeiro para celular, com conteúdo difícil (textos longos, dados faltando) e só dados fictícios.
- A escolhida e o motivo ficam registrados em uma linha; a outra vai para a área de descartadas.
- O código é a versão final, onde se testam carregamento, erros, teclado e contraste. O responsável pelo projeto aprova duas vezes: a opção no Figma e a tela funcionando.
- A página "Fluxo atual", com até cinco telas principais, é atualizada só no fim de cada módulo.

## Telas do MVP 1

| Tela | Objetivo |
|---|---|
| Login e cadastro | Acesso |
| Revisão da extração | Confirmar e corrigir os dados extraídos |
| Painel | Botão "Nova análise", pendências (currículo por revisar, análise em andamento) e as cinco últimas análises com nota, sem gráficos. Menu: Painel, Currículos, Vagas e Currículo ATS (D-115, D-147) |
| Currículos | Lista de currículos |
| Nova análise | Escolher o currículo e colar o texto da vaga (D-103) |
| Currículo ATS | Escolher ou enviar um currículo, conferir os dados, ver a prévia e baixar o arquivo (D-146, D-147) |
| Vagas | Lista das vagas; a página de cada uma lista as análises com o currículo e a nota, sem comparação lado a lado (D-114) |
| Resultado da compatibilidade | Score, evidências, lacunas e respostas |

Os fluxos detalhados e os wireframes de cada tela ficam no documento do módulo correspondente.
