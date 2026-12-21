# 01 — Fundação

Status: concluído. Para subir o projeto, veja o [README](../../README.md) da raiz.

## Objetivo

Base do projeto: ambiente local com Docker Compose, esqueletos da API e do frontend, identidade visual em tokens e a landing page.

## Regras

1. Toda configuração vem de variáveis de ambiente, lidas e validadas em um só lugar (`api/app/core/config.py` com Pydantic Settings). O `.env.example` lista todas as variáveis sem valores secretos.
2. Os serviços do Compose expõem portas só em `127.0.0.1`, com imagens de versão fixa, e o Redis exige senha.
3. A API não sobe se uma variável obrigatória estiver ausente: o erro diz qual variável falta.
4. Os tokens de design ficam definidos em um único arquivo de tema (`web/src/app/globals.css`), e nenhum componente usa cor fixa fora desses tokens.
5. As fontes são carregadas com `next/font`, que as hospeda junto da aplicação, sem chamadas externas em tempo de execução.

## API

| Método | Rota | Resposta |
|---|---|---|
| GET | `/health` | `{ "status": "ok", "database": "ok", "redis": "ok", "storage": "ok" }`. Cada dependência informa `ok` ou `unavailable`. Se alguma falhar, `status` vira `degraded` e a resposta é HTTP 503 |

## Identidade visual

### Personalidade

Calma e confiável, puxando para **acolhedora e motivadora**. O Rumo é um mentor que acompanha a pessoa: explica com clareza, comemora o progresso e nunca julga.

### Tom de voz

- Fala com "você", em frases curtas e diretas.
- Mostra em vez de explicar: demonstração e ação valem mais que parágrafos.
- Motiva sem prometer: "Seu currículo atende 7 de 10 requisitos", nunca "Você vai ser contratado".
- Erros dizem o que aconteceu e o que fazer agora, sem culpar a pessoa.

**Fórmulas proibidas (D-056).** Textos que soam gerados por IA afastam a pessoa. Não usar:

| Padrão | Exemplo a evitar |
|---|---|
| Negar para depois afirmar | "Não é falta de experiência. É um robô lendo seu CV." / "Mais do que um currículo, uma jornada." |
| Promessa vaga e grandiosa | "Desbloqueie seu potencial", "Transforme sua carreira", "Eleve seu currículo ao próximo nível" |
| Trios ritmados de efeito | "Rápido. Simples. Inteligente." |
| Pergunta retórica como abertura padrão | "Cansado de não ser chamado?" em toda seção |
| Abertura genérica | "No mercado competitivo de hoje..." |
| Travessão como pausa dramática | "Seu currículo — finalmente — otimizado" |

No lugar disso, use afirmações concretas sobre o que a pessoa faz e o que recebe: "Cole a vaga e veja quais requisitos seu currículo já atende."

| Em vez de | Escreva |
|---|---|
| "Ocorreu um erro no processamento do arquivo." | "Não conseguimos ler este arquivo. Tente enviar em PDF ou DOCX." |
| "Nenhum registro encontrado." | "Você ainda não tem vagas. Cole a primeira e veja sua compatibilidade." |
| "Enviar" | "Analisar currículo" |

### Cores (D-048)

Somente tema claro (D-047). Proporção 60-30-10, com o destaque sendo um azul mais intenso da própria marca.

| Papel | Proporção | Uso |
|---|---|---|
| Neutros | 60% | Fundos, superfícies, texto, bordas |
| Azul da marca | 30% | Áreas de destaque suave, seleção, ícones, cabeçalhos de seção, mascote |
| Azul intenso | 10% | Botão principal (um por tela), foco e avisos importantes |

**Tokens** (nomes compatíveis com o shadcn/ui):

| Token | Valor | Uso |
|---|---|---|
| `--background` | `#FFFFFF` | Fundo da página |
| `--surface` | `#F6F8FC` | Seções alternadas, painéis |
| `--muted` | `#EDF1F7` | Fundos de apoio, skeletons |
| `--foreground` | `#0F1B2D` | Texto principal |
| `--muted-foreground` | `#55637A` | Texto secundário |
| `--border` | `#D8E0EC` | Divisores e bordas decorativas |
| `--input` | `#7A879E` | Borda de campos de formulário |
| `--brand-50` | `#EEF4FF` | Fundo de destaque suave |
| `--brand-100` | `#DCE8FF` | Seleção, badges |
| `--brand-500` | `#4C86F0` | Ícones e elementos gráficos da marca |
| `--brand-600` | `#2F6BE0` | Links |
| `--brand-700` | `#1F4FB8` | Texto sobre `brand-50` |
| `--brand-800` | `#1C3F8F` | Texto sobre `brand-100` |
| `--brand-200` | `#B9CFFF` | Texto secundário sobre `navy` sólido |
| `--navy` | `#0B1B5C` | Seções escuras de destaque e bloco da chamada final |
| `--navy-gradient` | `#0B1B5C` a `#2A55E8` | Fundo do bloco de chamada final |
| `--primary` | `#1D4ED8` | Botão principal, anel de foco |
| `--primary-hover` | `#1E40AF` | Botão principal ao passar o mouse ou pressionar |
| `--success` / `--success-bg` | `#166534` / `#E8F7EE` | Requisito atendido |
| `--warning` / `--warning-bg` | `#92400E` / `#FFF5E0` | Requisito parcial, resultado incerto |
| `--danger` / `--danger-bg` | `#B42318` / `#FDECEA` | Requisito ausente, erro |

**Contraste calculado (WCAG 2.x):**

| Par | Razão | Mínimo exigido |
|---|---|---|
| `foreground` sobre `background` | 17,28 | 4,5 |
| `muted-foreground` sobre `muted` (pior caso) | 5,37 | 4,5 |
| Branco sobre `primary` | 6,70 | 4,5 |
| `brand-700` sobre `brand-50` | 6,63 | 4,5 |
| `brand-600` (link) sobre branco | 4,88 | 4,5 |
| `brand-500` (elemento gráfico) sobre branco | 3,51 | 3,0 |
| `input` sobre branco | 3,63 | 3,0 |
| `success`, `warning` e `danger` sobre seus fundos | 6,44 / 6,55 / 5,75 | 4,5 |
| Branco sobre `navy` | 15,84 | 4,5 |
| Branco sobre o ponto mais claro do gradiente | 5,89 | 4,5 |
| `brand-200` sobre `navy` sólido | 10,13 | 4,5 |

Sobre o gradiente, o texto é sempre branco: `brand-200` cai para 3,77:1 no trecho mais claro.

`--border` (1,33:1) é só decorativo. Nenhum limite de componente interativo depende dele.

Os estados de requisito nunca dependem só da cor: cada um tem ícone e rótulo (`CircleCheck` "Atende", `CircleDot` "Parcial", `CircleX` "Não atende").

### Tipografia (D-049)

| Uso | Fonte | Peso |
|---|---|---|
| Títulos e números de destaque (score) | Manrope | 600 a 800 |
| Interface e texto corrido | Geist | 400 a 600 |

| Nível | Tamanho / altura de linha |
|---|---|
| Display (hero) | 48/56 no desktop, 36/44 no celular |
| H1 | 32/40 |
| H2 | 24/32 |
| H3 | 20/28 |
| Corpo | 16/24 |
| Pequeno | 14/20 |
| Legenda | 12/16 |

### Forma, espaçamento e profundidade

- Raio: botões e controles segmentados em **pílula** (totalmente arredondados); `8px` em campos; `12px` em cards; `24px` em painéis grandes e no bloco da chamada final. Formas arredondadas reforçam o tom acolhedor.
- **Sem eyebrow (D-056):** nenhum texto pequeno em caixa alta acima de títulos. O título se sustenta sozinho. Rótulos em caixa alta só aparecem como nome de seção dentro de um documento (ex.: "EXPERIÊNCIA" no mockup do currículo).
- Espaçamento em múltiplos de 4px.
- Sombras suaves e azuladas, só para elevar cards interativos e popovers. Superfícies estáticas usam borda ou fundo `surface`.
- Ícones: Lucide, traço 1,75, tamanhos 16, 20 e 24.

### Elementos visuais recorrentes

| Elemento | Descrição | Uso |
|---|---|---|
| Padrão de pontos | Grade de pontos discreta (`border` com baixa opacidade) no fundo | Hero e seções de demonstração |
| Bloco escuro | Fundo `navy` ou `navy-gradient`, texto branco, cantos de 24px quando é um cartão | Seção de problema (cartão) e chamada final com o rodapé (largura toda), no máximo duas por página |
| Anel de score | Anel circular com o número em Manrope no centro, cor pelo estado (success, warning, danger) mais um rótulo em texto | Demonstração e tela de resultado |
| Cartões de anotação | Cartões pequenos, levemente inclinados (até 3 graus), com fundo `success-bg` ou `danger-bg`, apontando um trecho do currículo | Demonstração de evidências |
| Chips de competência | Chips arredondados com fundo `success-bg` destacando termos encontrados | Mockups e resultado |
| Mockup de currículo | Card branco com sombra suave, linhas de texto simuladas e cards de fundo desfocados atrás | Painel das telas de acesso |

### Movimento

- Transições de 150 a 250 ms, com saída mais rápida que a entrada.
- O movimento comunica estado (entrar, sair, carregar, concluir), nunca serve só de decoração.
- Com `prefers-reduced-motion`, as animações viram transições de opacidade sem deslocamento.

### Mascote: Dumo (D-050, D-053)

**Dumo** é um aviãozinho de papel com um rostinho simples que mostra emoções. O nome lembra "Rumo" e Santos Dumont. É leve, lúdico e ligado à ideia de enviar o currículo e decolar na carreira. Precisa ser original e não lembrar mascotes ou logos de outras marcas (em especial o avião de papel do Telegram).

**Traços do personagem:** traço azul-marinho arredondado, corpo branco com dobras em `brand-100`/`brand-50`, asa inferior em `primary`, olhos ovais, bochechas em `brand-200` e dois traços curtos azuis acima da cabeça como marca registrada.

**Tamanho mínimo:** o Dumo com rosto aparece a partir de **64 px**. Abaixo disso, o rosto deixa de ser legível.

**Logo (D-058):** silhueta do aviãozinho **sem rosto**, ao lado do nome "Rumo" em Manrope. A mesma silhueta serve de favicon. O Dumo com rosto fica só nas ilustrações.

**Implementação:** `web/src/shared/components/brand/`. `paper-plane.tsx` tem a geometria única do aviãozinho, usada pelo logo e pelo Dumo; `dumo.tsx` recebe `state` e compõe o avião, o rosto (`dumo-faces.tsx`) e os detalhes de cada estado (`dumo-accents.tsx`: rastro, brilhos, interrogação, sombra no chão). O favicon é `web/src/app/icon.svg`, com as cores em hexadecimal porque o navegador não lê as variáveis do tema. O Dumo é decorativo por padrão (`aria-hidden`); com a prop `label` vira imagem com texto alternativo.

| Estado | Expressão / movimento | Onde aparece |
|---|---|---|
| Parado | Flutua devagar | Estados vazios, landing |
| Processando | Voa em círculo ou deixa um rastro | Execuções de agentes em andamento |
| Sucesso | Faz um looping | Análise concluída, primeiro currículo importado |
| Incerto | Inclina-se com uma interrogação | Resultado marcado como incerto |
| Erro | Pousa de bico no chão, olhos abertos e boca ondulada ("opa, vamos de novo") | Falhas, com a ação de recuperação ao lado |

Regras de uso:
- No máximo um mascote por tela, nunca competindo com a ação principal.
- Sempre acompanhado de texto: o mascote reforça a mensagem, não a substitui.
- Formato SVG, com animação em Motion e respeitando o movimento reduzido.

### Estados vazios guiados (D-051)

No lugar de tutoriais em texto ou tours, cada tela vazia ensina o próximo passo:

1. O mascote no estado adequado.
2. Uma frase curta dizendo o que a tela faz.
3. Um único botão com a ação principal.
4. Uma demonstração animada curta (3 a 5 segundos, em loop discreto) mostrando a ação acontecendo. Ex.: um currículo sendo solto na área de upload e virando uma lista de competências.

O padrão vira um componente compartilhado (`web/src/shared/components/guided-empty-state`) usado por todas as features.

Uso: `<GuidedEmptyState title description action dumoState demo />`. `action` é um único botão, com `href` (navegação) ou `onClick`. A demonstração é fornecida pela feature, que só anima a entrada dos elementos; o `DemoLoop` remonta a demonstração a cada 3 a 5 segundos (padrão 4,5 s), o que repete as animações. Com movimento reduzido, o loop para e o `MotionProvider` do layout raiz troca deslocamentos por fade.

## Landing page (D-052)

Rota `/`. Página única, com navegação por âncoras e um botão principal "Analisar meu currículo" que leva ao cadastro.

Estrutura (D-059): `web/src/features/landing/landing-page.tsx` compõe as seções, cada uma em `features/landing/sections/` (`header-section.tsx`, `hero-section.tsx` e assim por diante). `web/src/app/page.tsx` só renderiza `<LandingPage />`.

| Ordem | Seção | Conteúdo |
|---|---|---|
| 1 | Cabeçalho | Logo, links das seções, "Entrar" e o botão principal. No celular, o botão só aparece depois que o botão da abertura sai da tela e some quando a chamada final aparece |
| 2 | Hero | Título curto e concreto sobre o que a pessoa ganha, subtítulo, botão principal e um cartão com um trecho do currículo ligado à conclusão que ele sustenta, com o mascote. "Ver um exemplo" (leva à demonstração) aparece a partir de 640 px (D-161) |
| 3 | Demonstração | O mesmo currículo alternando entre duas vagas. No desktop, cartões de anotação ao redor do currículo; abaixo de 1024 px, a pessoa toca em um trecho e a conclusão abre logo abaixo dele. Mensagem central: cada conclusão mostra de onde veio |
| 4 | Problema | Três dores em uma frase cada: o que destacar, quanto atende à vaga, o que desenvolver |
| 5 | Como funciona | Quatro passos: envie o currículo, confira o que foi lido, cole a vaga, veja o diagnóstico. A partir de 768 px, cada passo tem uma ilustração animada; no celular, viram uma lista compacta. Abaixo, as etapas da análise como aparecem no produto, com o aviso de que dá para sair da página |
| 6 | Diferenciais | Rota de voo com três paradas: a nota vem das evidências; dúvida aparece como dúvida; o código está no GitHub. No desktop, o Dumo percorre a rota conforme a rolagem |
| 7 | Perguntas frequentes | Quatro perguntas: a nota é chance de contratação?; e se o Rumo ler algo errado?; quais formatos?; o que acontece com o currículo? A última diz que o texto vai para o Gemini no plano gratuito (D-071) e pede um currículo fictício ou sem dados pessoais |
| 8 | Chamada final | Frase motivadora e o botão principal, no mesmo bloco escuro do rodapé |
| 9 | Rodapé | Sobre o projeto (portfólio), link do GitHub, tecnologias usadas e o nome "Rumo" em tamanho grande |

**Regras de conteúdo:**
- Sem números de prova social inventados ("milhares de currículos analisados"), depoimentos falsos ou preços. Isso fere o princípio de honestidade dos dados.
- Os mockups mostram dados fictícios e são identificados como exemplo.
- Slogan: "Do currículo à evolução profissional" (D-054, provisório).
- Todo texto segue as fórmulas proibidas do tom de voz e não usa eyebrow.

## Como funciona

**Infraestrutura.** O Compose sobe Postgres, Redis (com senha) e SeaweedFS (S3, bucket criado na subida, acesso anônimo recusado), com versões fixas, volumes nomeados e healthcheck.

**API**
- `app/core/config.py` lê o `.env` com Pydantic Settings e valida os tipos na partida. Senhas são `SecretStr`, mascaradas nos logs.
- `get_settings()`, `get_engine()`, `get_redis_client()` e `get_s3_client()` usam `@lru_cache`: uma instância por processo.
- As rotas recebem dependências por `Depends`, e os testes as trocam com `app.dependency_overrides`.
- As migrations ficam em `migrations/versions/`. Todo `models.py` novo precisa ser importado em `migrations/env.py`, senão o Alembic não enxerga as tabelas.

**Frontend**
- `app/` só tem rotas; o conteúdo vive em `src/features/` (D-059).
- As cores são variáveis em `:root` (`globals.css`), e o bloco `@theme inline` as transforma em classes do Tailwind.
- Componentes são de servidor por padrão. `"use client"` fica só onde há interação ou animação.
- O `MotionProvider` desliga deslocamentos para quem pediu movimento reduzido. O que ele não cobre consulta `useReducedMotion`.
