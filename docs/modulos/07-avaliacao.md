# 07 — Avaliação

Status: especificação aprovada em 2026-12-22.

## Objetivo

Medir a qualidade das análises do Rumo e usar os números para escolher o modelo e a forma de ler o currículo. No fim do módulo, o produto já funciona com o que venceu, e o repositório tem um relatório que qualquer pessoa pode conferir.

O módulo tem três etapas, nesta ordem:

1. **Preparar:** o código passa a aceitar três provedores e o envio de PDF ao modelo, por uma camada que serve para qualquer outro, com limites de uso que impedem um gasto alto por erro ou abuso.
2. **Medir:** 6 pares novos, 12 arquivos de currículo e os scripts que comparam as respostas com o gabarito.
3. **Adotar:** o vencedor vira o padrão, com gravações, textos e documentos atualizados.

Fora do escopo:
- Tela com os resultados. O relatório é um arquivo do repositório.
- Currículos reais e bases públicas (D-025). Os números valem para currículos fictícios.
- Créditos para usuários públicos (D-132). O módulo entrega só o custo medido por análise.
- Troca automática de provedor quando um deles falha.
- Limite de análises por pessoa. Ele chega com os créditos, na publicação (D-132). Os limites deste módulo protegem a conta do Rumo inteira.
- DOCX enviado direto ao modelo. Ele continua lido por texto.
- Checagem com LLM no Quality Validator (D-138). O relatório diz se ela faz falta.
- Apresentação no README (D-098), que já existe. A etapa Adotar só atualiza nela o modelo, os números e, se a tela mudar, as imagens.

## Decisões deste módulo

| Assunto | Escolha |
|---|---|
| Modelos comparados (D-175) | `claude-haiku-5-5`, `gpt-6-luna` e `gemini-3.5-flash-lite`, que é a referência |
| Escolha do vencedor (D-175) | Qualidade primeiro, custo no empate. Um só modelo para todos os agentes |
| Gasto (D-040) | Até US$ 5 por provedor, em crédito pré-pago, sem recarga automática |
| Leitura do currículo (D-176) | PDF original no modelo, se ler melhor que o texto extraído. A análise continua separada, sobre os dados confirmados |
| Gabarito dos pares novos (D-177) | Dois subagentes classificam separados; o responsável decide onde discordarem |
| Camada de modelos (D-179) | Uma interface única. Trocar de modelo é configuração; um provedor novo é um cliente novo, sem mexer em agente nem em fluxo |
| Limites de uso (D-180) | Por minuto, por dia, por tamanho do pedido e por tamanho da resposta, aplicados no mesmo lugar para qualquer provedor |
| Pesos da nota (D-178) | Comparados com uma avaliação geral feita sem ver a nota. Só mudam com aprovação |

## Vocabulário

| Termo | Significado |
|---|---|
| Par | Um currículo e uma vaga, com o gabarito |
| Pares de ajuste | Os 6 atuais. Podem ser usados para mudar prompt, regra ou configuração |
| Pares de medida | Os 6 novos. Servem só para medir |
| Rodada | Uma passagem completa de um modelo por todos os pares e arquivos |
| Leitura por texto | O código extrai o texto do arquivo e o envia ao modelo (como é hoje) |
| Leitura direta | O PDF original é enviado ao modelo |

## Conceitos novos

- **Pares de ajuste e de medida separados.** Uma regra criada olhando para um caso acerta aquele caso por construção. Só um caso que ninguém usou para ajustar mostra como o Rumo se sai com um currículo novo.
- **Variação entre rodadas.** O mesmo pedido pode receber respostas diferentes. Repetir 3 vezes mostra se uma diferença entre modelos é real ou acaso.
- **Informação inventada.** Um valor na resposta que não existe no documento. É contada à parte porque é pior que um campo vazio: a pessoa pode confirmar sem perceber.
- **Limite de uso (rate limit).** Um contador no Redis soma cada chamada antes de ela sair. Passou do limite, a chamada é recusada sem chegar ao provedor. O Redis soma de forma atômica, então dois workers não passam juntos pela última vaga.
- **Arquivo em base64.** O PDF é transformado em texto para caber no JSON do pedido, e fica cerca de um terço maior.

## Fluxos

### Preparar

1. `LLM_PROVIDER` escolhe o provedor (`gemini`, `anthropic` ou `openai`) e `LLM_MODEL`, o modelo.
2. O pedido ao modelo passa a aceitar um arquivo, além dos textos. Cada cliente o converte para o formato do seu provedor.
3. Em `live` e `record`, toda chamada passa pelos [limites de uso](#limites-de-uso) antes de ir ao provedor.
4. Nada muda para quem usa o Rumo: o padrão continua sendo o Gemini com leitura por texto.

### Montar o gabarito

1. O agente principal escreve os 6 currículos e as 6 vagas, todos fictícios, e a lista de requisitos de cada vaga.
2. Dois subagentes recebem, cada um sem ver o outro, o currículo, a vaga, a lista de requisitos e a [regra de classificação](#regra-de-classificação). Nenhum recebe respostas de modelos nem notas.
3. Cada um classifica todos os requisitos, diz se a compatibilidade geral é boa, média ou baixa e aponta requisito mal escrito. Nos 6 pares de ajuste, eles dão só a compatibilidade geral.
4. Onde os dois concordam, a resposta vale. Onde discordam, o responsável pelo projeto decide.
5. O gabarito é commitado **antes** da primeira chamada de um modelo aos pares de medida.

### Medir

1. **Ajuste.** Nos 6 pares de ajuste, cada modelo é testado com o raciocínio desligado e no padrão, e fica com a melhor configuração. Mudanças de prompt acontecem só aqui.
2. **Congelamento.** Prompts, regras e configuração são commitados.
3. **Medida.** Cada modelo faz 3 rodadas nos 6 pares de medida e nos 12 arquivos, estes nas duas formas de leitura.
4. **Chamada única.** O vencedor recebe PDF e vaga juntos, em um pedido só, nos pares de medida que têm PDF. O resultado entra no relatório para comparação e não muda o fluxo do produto.
5. **Relatório.** O script calcula as métricas e escreve `evals/results/README.md` e `evals/results/results.json`.

### Adotar

1. O vencedor vira o padrão no código e no `.env.example`.
2. Se a leitura direta vencer, a importação de PDF passa a enviar o arquivo.
3. As gravações de `api/llm_recordings/` são refeitas com o vencedor.
4. Os textos que citam o Gemini ou o plano gratuito são corrigidos ([Interface](#interface)).

## Regras de negócio

### Regra de classificação

1. `meets` (atende): a informação está completa no currículo, no nível pedido.
2. `partial` (parcial): a informação existe, mas está incompleta ou em nível abaixo do pedido. Competência só listada, sem experiência ou projeto que mostre o uso, é parcial (D-106). Tempo de experiência é parcial a partir da metade do pedido (D-107).
3. `missing` (falta): a informação não aparece no currículo.
4. `not_assessable` (indefinível): só para requisito comportamental ou de disponibilidade que o currículo não permite avaliar (D-101). Requisito técnico, de formação ou de idioma que não aparece é `missing`.

### Conjunto de avaliação

5. Os pares de medida seguem a grade atual: Tecnologia e Dados, em júnior, pleno e sênior, com cerca de 10 requisitos cada.
6. Entre os 6 pares novos há pelo menos um caso de cada compatibilidade geral: boa, média e baixa.
7. Os 12 arquivos de currículo são: um para cada par novo, com o layout abaixo; os 5 de `api/tests/fixtures/resumes/`; e uma cópia escaneada torta e em baixa resolução.

| Par novo | Formato | Layout |
|---|---|---|
| Tecnologia júnior | PDF | Uma coluna, com projetos |
| Tecnologia pleno | PDF | Duas colunas, com barra lateral |
| Tecnologia sênior | PDF | Duas páginas |
| Dados júnior | DOCX | Tabela |
| Dados pleno | DOCX | Caixas de texto |
| Dados sênior | PDF | Tabela de competências com níveis |

8. O arquivo de cada par novo é gerado do `resume.json`, que por isso é o gabarito da leitura. O gabarito dos arquivos que já existiam é escrito à parte e conferido pelo responsável.
9. Os pares usam o `resume.json` como currículo confirmado, para que um erro de leitura não apareça como erro da análise.
10. Se um par de medida for usado para ajustar algo, ele vira par de ajuste, e o relatório diz isso.

### Métricas

11. **Acerto da leitura:** campos iguais ao gabarito sobre o total de campos do gabarito. A comparação ignora maiúsculas e espaços repetidos. Experiências, projetos e formações são pareados pelo nome antes da comparação.
12. **Informação inventada:** número de textos da resposta que não existem no documento. Data errada conta como erro de leitura, porque o formato muda entre o arquivo e a resposta.
13. **Requisitos da vaga:** encontrados, a mais, e com tipo, categoria e tempo mínimo certos.
14. **Concordância:** requisitos com a mesma classificação do gabarito sobre o total do gabarito. Requisito não encontrado conta como erro.
15. **Nota:** distância média até a nota do gabarito e número de pares em que a faixa mudou.
16. **Variação:** diferença entre a maior e a menor nota das 3 rodadas, e parte dos requisitos com a mesma classificação nas 3.
17. **Operação:** respostas reprovadas pelo Validator, tokens, duração e custo em dólar por leitura e por análise, com os preços e a data em que foram consultados.
18. Os valores de um modelo são a média das 3 rodadas. O relatório mostra também o resultado de cada par.

### Escolha

19. **Modelo:** sai da disputa o que inventar mais informação que o Gemini atual. Entre os outros, vence a maior concordância nos pares de medida. Diferença de até 5 pontos percentuais é empate, e vence o mais barato pelo custo medido. Se o custo também empatar (até 10%), vence a menor variação da nota.
20. **Um modelo só:** o vencedor vale para os três agentes. Se em um deles ele ficar mais de 5 pontos atrás de outro modelo, a escolha volta ao responsável.
21. **Leitura direta:** é adotada se, no modelo vencedor, acertar mais de 5 pontos acima da leitura por texto nos PDFs com texto, sem inventar mais. Caso contrário, PDF com texto continua lido por texto, que gasta menos tokens.
22. **Escaneado:** passa a ser aceito se a leitura direta dos dois arquivos escaneados ficar até 5 pontos abaixo da média dos PDFs com texto e não inventar nada. Vale mesmo que a regra 21 mantenha a leitura por texto para os demais: nesse caso, só o PDF sem texto vai direto.
23. **Pesos e faixas:** a nota calculada com as classificações do **gabarito** é comparada com a compatibilidade geral dos 12 pares. Se a faixa discordar em 3 ou mais pares na mesma direção, o relatório propõe novos valores. A mudança depende de aprovação e é conferida de novo nos 12 pares.

### Provedores e dados

24. As regras do [módulo 4](04-provedor-de-llm.md) continuam valendo: só a interface `LlmClient`, uma chamada por pedido, chave no cabeçalho e nunca no log.
25. `live` e `record` exigem a chave do provedor escolhido. Sem ela, a aplicação não inicia e diz qual variável falta.
26. Só currículos fictícios são enviados, mesmo a um provedor que não treina com os dados.
27. O arquivo enviado ao modelo não é copiado para `agent_calls` nem para as gravações. A chave da gravação usa o SHA-256 dele.
28. O conteúdo do PDF é dado não confiável. O prompt da leitura direta mantém a instrução de ignorar ordens que apareçam no documento, e um dos arquivos de teste traz uma.

### Camada única de modelos

29. Agentes, fluxos e scripts conhecem só a interface `LlmClient`, o pedido, a resposta e os erros comuns. Nome de provedor, endereço, formato do JSON e código de erro ficam dentro do cliente de cada um.
30. Trocar de modelo no mesmo provedor é mudar `LLM_MODEL`. Trocar de provedor é mudar também `LLM_PROVIDER` e a chave.
31. Um provedor novo exige um cliente, a chave na configuração e uma linha onde o cliente é escolhido. Nenhum agente, fluxo ou prompt muda.
32. Cada cliente informa se aceita PDF. Se não aceitar, a leitura é por texto, mesmo que a leitura direta tenha sido adotada.
33. Todos os clientes passam pelo mesmo conjunto de testes: resposta válida, contagem de tokens, arquivo e cada erro do módulo 4. Um cliente novo entra nesse conjunto.
34. Gravação, registro em `agent_calls` e limites de uso envolvem qualquer cliente e não se repetem em cada um.

A camada cobre só o que os três agentes usam: um pedido com texto ou PDF e uma resposta em JSON. Conversa, streaming e ferramentas não entram até alguém precisar (D-087).

### Limites de uso

| Limite | Valor inicial | Ao passar |
|---|---|---|
| Chamadas por minuto, somando todos os workers | 10 | `llm_rate_limited`: usa as novas tentativas da execução (D-069) |
| Chamadas por dia, somando todos os workers | 200 | `llm_quota_exhausted`: falha sem nova tentativa |
| Texto enviado em um pedido | 60 mil caracteres | `llm_input_too_large`: falha sem nova tentativa |
| Resposta, incluindo o raciocínio | 8 mil tokens | O provedor corta, e vira `llm_invalid_response` |

35. A chamada é contada **antes** de sair. Chamada que falha também conta, porque pode ter sido cobrada.
36. Os limites valem em `live` e `record`. O `replay` não gasta e não é contado.
37. Se o contador não responder, a chamada não é feita.
38. Chamada barrada fica registrada em `agent_calls` como falha e gera um aviso no log, sem o conteúdo do pedido.
39. O script de avaliação não usa o Redis: ele mostra quantas chamadas vai fazer, para em `--max-calls` e espera entre elas para respeitar o limite por minuto.
40. Os limites do código são a primeira barreira. A última é a conta do provedor: crédito pré-pago, sem recarga automática e com o limite de gasto do painel ligado (D-040).

Já existem e continuam: arquivo de até 5 MB e PDF de até 5 páginas, vaga de até 15 mil caracteres, uma execução ativa por pessoa, 3 tentativas por execução e 2 chamadas por agente. O limite de texto cobre o que faltava: um DOCX pequeno pode guardar um texto enorme.

Com esses valores, o pior dia no Haiku custaria cerca de US$ 1,30: 200 chamadas com um PDF de 5 páginas e a resposta no tamanho máximo.

## Concorrência, transações e idempotência

| Operação | Corrida | Transação | Idempotência |
|---|---|---|---|
| Rodar a avaliação | Um processo por vez. Dois juntos repetiriam chamadas; limite conhecido | Cada resposta é gravada em um arquivo temporário e renomeada. Se o processo cair, só a chamada em andamento se perde | Rodar de novo usa as respostas gravadas da mesma rodada e chama o modelo só para o que falta. Assim, a cota diária ou uma queda não obriga a pagar outra vez |
| Contar uma chamada | Dois workers na última vaga: o Redis soma um de cada vez, e só um passa | O contador soma antes da chamada. Se o worker cair entre os dois, uma vaga se perde e nada é cobrado a mais | Cada nova tentativa é outra chamada e conta de novo |
| Gerar o relatório | Não se aplica | Escrito de uma vez, das respostas gravadas, sem chamar modelos | As mesmas respostas dão o mesmo relatório |
| Importar currículo com leitura direta | Sem mudança: uma execução ativa por usuário (D-068) | O arquivo é lido do storage antes da chamada, e o resultado é gravado ao fim da etapa, como hoje | Uma nova tentativa envia o mesmo arquivo e substitui o resultado |

Limites conhecidos:
- Respostas de rodadas diferentes nunca se misturam, porque cada rodada tem a própria pasta.
- Trocar `LLM_PROVIDER` ou um limite exige reiniciar o worker, que lê a configuração na partida.
- Os contadores ficam só no Redis. Se ele for apagado, o dia recomeça do zero; o limite do painel do provedor continua valendo.
- As novas tentativas esperam 5 e 30 segundos, menos que um minuto. Uma execução barrada bem no começo do minuto pode esgotar as três; a pessoa vê a mensagem e tenta de novo.
- O dia do contador vira à meia-noite UTC, 21h em Brasília.
- Uma pessoa sozinha pode usar todo o limite do dia. Isso só importa com mais usuários e é resolvido pelos créditos (D-132).

## Dados

Nenhuma tabela ou coluna nova. `agent_calls.provider` passa a receber também `anthropic` e `openai`.

Configuração:

| Variável | Padrão | Uso |
|---|---|---|
| `LLM_PROVIDER` | `gemini`, até a etapa Adotar | `gemini`, `anthropic` ou `openai` |
| `LLM_MODEL` | `gemini-3.5-flash-lite`, até a etapa Adotar | Modelo usado por todos os agentes |
| `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` | vazio | Só a do provedor escolhido é obrigatória, em `live` e `record` |
| `LLM_MAX_CALLS_PER_MINUTE` | 10 | Chamadas por minuto |
| `LLM_MAX_CALLS_PER_DAY` | 200 | Chamadas por dia |

O tamanho do texto e o da resposta são constantes no código, porque dependem do produto e não do ambiente.

Arquivos em `evals/`:

| Caminho | Conteúdo | No git |
|---|---|---|
| `matching/<par>/` | Pares atuais e novos. `expected.json` ganha `split` (`tuning` ou `held_out`), `expected_band` e `labeled_by` (`person` ou `ai`) | Sim |
| `reading/<arquivo>/` | O arquivo do currículo e o `expected.json` da leitura | Sim |
| `results/` | Relatório e números | Sim |
| `private/runs/<modelo>/<rodada>/` | Respostas dos modelos | Não |

## API

Sem rota nova. As execuções ganham o `error_code` `llm_input_too_large`. O código `resume_no_text` continua existindo.

## Agentes e contratos

- Os contratos dos três agentes não mudam. Cada cliente adapta o JSON Schema ao que o seu provedor aceita, e a resposta continua validada pelo Pydantic.
- O Resume Parser recebe texto **ou** PDF. As regras do prompt são as mesmas; muda só o trecho que diz de onde vem o conteúdo.
- `compare`, em `analysis_flow.py`, passa a receber só o cliente do modelo. A leitura da vaga é separada da gravação, para a avaliação usar o mesmo código do produto em vez de copiá-lo.
- Os erros da Anthropic e da OpenAI são traduzidos para os do [módulo 4](04-provedor-de-llm.md#erros-do-provedor). Recusa do modelo e resposta cortada viram `llm_invalid_response`.
- A chamada única existe só em `evals/`, com contrato próprio.

## Interface

Sem tela nova. Os textos dos limites mudam na etapa Preparar; os demais, na etapa Adotar:

| Onde | Mudança |
|---|---|
| Perguntas frequentes da landing, sobre os dados | Hoje diz que o texto vai ao Gemini em um plano gratuito que permite usar o conteúdo. Passa a citar o provedor adotado e a política dele |
| Perguntas frequentes da landing, sobre o arquivo | Se o escaneado for aceito, sai a frase que diz que ele não funciona |
| `llm_quota_exhausted` | "O limite de uso de hoje acabou. Tente de novo amanhã." |
| `llm_input_too_large` | "O texto é longo demais para ser analisado. Envie uma versão mais curta." |
| `resume_no_text` | Se o escaneado for aceito: "Não conseguimos ler o conteúdo do arquivo. Envie o PDF exportado do editor de texto ou uma imagem mais nítida." |

## Critérios de aceite

Preparar:
1. Com `LLM_PROVIDER` em cada um dos três valores, uma leitura de currículo fictício em `live` termina com os dados na revisão.
2. Sem a chave do provedor escolhido, a API e o worker não iniciam, e a mensagem diz qual variável falta.
3. Limite por minuto, crédito esgotado, chave inválida, indisponibilidade, recusa e resposta cortada de cada provedor viram o `error_code` do módulo 4, com um teste para cada, sem rede.
4. As gravações atuais continuam respondendo em `replay`, sem ser refeitas, até a etapa Adotar.
5. Dois PDFs diferentes com o mesmo prompt geram chaves de gravação diferentes, e nem a gravação nem `agent_calls` contêm o arquivo.

Medir:
6. Há 12 pares e 12 arquivos de currículo com gabarito, e o commit do gabarito dos pares de medida é anterior ao dos resultados.
7. Um comando roda uma rodada de um modelo. Interrompido e rodado de novo, ele não repete chamadas já respondidas.
8. Outro comando gera o relatório sem rede e sem chave.
9. O relatório traz as métricas das regras 11 a 17 por modelo e por par, a comparação das leituras, a chamada única, os pesos, o custo por análise e os limites: currículos fictícios, gabarito feito por IA e parentesco entre os subagentes e o Haiku.
10. As contas das métricas têm testes com respostas inventadas de resultado conhecido.
11. O gasto de cada provedor fica abaixo de US$ 5 e aparece no relatório.

Adotar:
12. Com o modelo vencedor como padrão, os fluxos de currículo e de análise funcionam em `replay` com os arquivos de teste, e o CI passa.
13. Se o escaneado for aceito, enviar `scanned.pdf` leva à revisão com os dados preenchidos. Um PDF em branco mostra o texto novo de `resume_no_text`.
14. Nenhum texto da interface ou documento diz que o Rumo usa um provedor que ele deixou de usar.

Camada única e limites de uso:
15. Os três clientes passam no mesmo conjunto de testes, e nenhum agente ou fluxo importa um cliente ou cita o nome de um provedor.
16. Com o limite de 10 por minuto, a 11ª chamada no mesmo minuto não chega ao provedor, e a execução tenta de novo depois. Duas chamadas simultâneas na última vaga: só uma passa.
17. Com o limite do dia esgotado, a análise falha com o texto novo, sem chamar o provedor e sem nova tentativa.
18. Um DOCX com mais de 60 mil caracteres falha com o texto de `llm_input_too_large`, sem chamar o provedor.
19. Com o Redis fora do ar, nenhuma chamada é feita. Em `replay`, nada é contado.
20. O script de avaliação para ao chegar em `--max-calls`, e o que já foi respondido é aproveitado na próxima vez.

## Questões em aberto

Nenhuma que impeça começar. O modelo, a forma de leitura e os pesos saem dos resultados, pelas regras 19 a 23.

Antes da etapa Medir, o responsável pelo projeto cria as contas na Anthropic e na OpenAI, define o limite de gasto e coloca as chaves no `.env`.

## Como funciona

Preenchido após a implementação.
