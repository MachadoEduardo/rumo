# 05 — Currículos

Status: concluído.

## Objetivo

A pessoa envia o currículo em PDF ou DOCX e recebe os dados organizados (experiências, projetos, formação, competências, idiomas, certificações) para conferir e corrigir. O resultado confirmado é a fonte do matching no módulo 6.

Entrega: envio e storage, o primeiro agente real (Resume Parser), o fluxo de execução `resume.import`, a tela de revisão e a lista de currículos.

Fora do escopo: onboarding (fase de carreira, D-100), envio do arquivo direto ao modelo (módulo 7, D-089), versões de um currículo (MVP 2, D-090), perfil profissional (fase de carreira, D-099), Quality Validator e orquestrador (módulo 6), baixar ou visualizar o arquivo enviado, indicador de execução ativa no cabeçalho do app (D-092).

## Decisões deste módulo

| Decisão | Escolha |
|---|---|
| Leitura do documento (D-089) | O código extrai o texto e o LLM o estrutura |
| Tabelas (D-090) | Uma só, `resumes` |
| Dados pessoais (D-081) | Sem aviso na tela no MVP 1 local |
| Limites do arquivo (D-082) | PDF ou DOCX, até 5 MB; PDF com até 5 páginas; tipo conferido pelo conteúdo |
| Dependências (D-085) | `pypdf`, `python-docx` (com `lxml`) e `python-multipart` |
| Acompanhamento da importação (D-092) | Em `/curriculos/<id>`, com o nome do currículo, o aviso de que dá para sair e a prévia das seções da revisão |
| Datas (D-094) | `AAAA-MM`, ou só `AAAA` quando o currículo não informa o mês |
| Evidência da competência (D-095) | Calculada em código, por busca do nome no texto |
| Projetos (D-096) | Seção própria no contrato: nome, descrição, tecnologias e link |
| Corridas e falhas (D-087) | Tratadas quando acontecem no uso real, ou quando causam perda de dados ou bloqueio |

## Conceitos novos

- **Upload multipart.** Um formulário com arquivo é enviado como `multipart/form-data`: o corpo é dividido em partes, uma por campo. No FastAPI, um parâmetro `UploadFile` recebe o arquivo, e quem lê esse formato é a biblioteca `python-multipart`.
- **Tipo pelo conteúdo ("magic bytes").** A extensão do nome pode mentir. Todo PDF começa com `%PDF-`; um DOCX é um arquivo ZIP (começa com `PK`) que contém `word/document.xml`.
- **Bomba de ZIP.** Um ZIP pequeno pode descompactar em gigabytes. Antes de abrir o DOCX, o código soma o tamanho descompactado declarado dos itens e recusa acima de um limite.
- **Storage S3.** Um arquivo é um objeto com uma chave (um caminho) dentro de um bucket. O banco guarda só a chave.
- **Contrato de agente.** O primeiro agente real segue `app/agents/<agente>/` com `agent.py`, `prompts.py` e `contract.py`. O agente recebe um `LlmClient` e devolve o contrato validado; quem grava no banco é o fluxo.
- **JSONB.** A extração e o conteúdo confirmado são documentos lidos e gravados inteiros, validados pelo contrato Pydantic. Por isso ficam em colunas `jsonb`, sem tabelas de experiências e competências.
- **Formulários com listas.** Na revisão, cada item é editado em um formulário próprio, com React Hook Form e Zod. A lista inteira fica em um rascunho na tela (`review-draft.ts`) até a pessoa confirmar.

## Fluxos

### Envio e importação

```mermaid
sequenceDiagram
    participant W as Navegador
    participant A as API
    participant S as Storage
    participant DB as Postgres
    participant Q as Fila
    participant K as Worker
    W->>A: POST /resumes (arquivo)
    A->>A: confere tamanho, tipo e páginas
    A->>S: put(chave, arquivo)
    A->>DB: currículo + execução (uma transação)
    A->>Q: enfileira a execução
    A-->>W: 201 (currículo e execução)
    K->>DB: carrega o currículo da execução
    K->>S: get(chave)
    K->>K: extrai o texto, chama o Parser, confere
    K->>DB: grava texto e extração
    W->>A: consulta a execução até terminar (módulo 3)
```

1. A API confere o tamanho (413) e o tipo pelo conteúdo (415). No PDF, abre com `pypdf` e conta as páginas; no DOCX, confere o tamanho descompactado (422 nos dois casos).
2. Grava o arquivo no storage com uma chave nova.
3. Numa transação, cria o currículo e a execução `resume.import`. O job só entra na fila depois do commit, para o worker nunca procurar um currículo que ainda não existe.
4. Se a transação ou a fila falhar, a API desfaz as linhas, apaga o arquivo e responde o erro.
5. O worker roda três etapas:
   - `reading_document` ("Lendo o arquivo"): busca o arquivo e extrai o texto. No DOCX, isso inclui caixas de texto, tabelas dentro de tabelas, campos preenchíveis dos modelos do Word, cabeçalhos e rodapés. Texto vazio falha com `resume_no_text`, permanente.
   - `extracting_resume` ("Extraindo os dados"): chama o Resume Parser.
   - `checking_extraction` ("Conferindo o resultado"): checagens em código que viram avisos. Sem LLM; a correção automática é do Quality Validator (módulo 6).
6. Ao fim da etapa 3, o texto e a extração são gravados juntos.

### Revisão

1. `/curriculos/<id>` mostra a extração em seções. A pessoa edita, remove ou adiciona itens; os avisos aparecem junto do item.
2. "Confirmar dados" grava o conteúdo confirmado. A tela continua editável e cada gravação substitui a anterior.
3. Importação com falha: a tela mostra o motivo e "Tentar de novo", que cria uma nova execução para o mesmo currículo.

### Exclusão

Pede confirmação, apaga a linha e a execução da importação, e depois o arquivo. A execução sai junto porque guarda o texto do currículo nas chamadas ao modelo (D-124). Durante a importação responde 409.

## Regras de negócio

1. PDF ou DOCX, até 5 MB; PDF até 5 páginas; DOCX até 30 MB descompactado. Os limites são constantes no código.
2. Cada envio cria um currículo. O título é o nome do arquivo sem a extensão.
3. A chave do arquivo é `resumes/<user_id>/<resume_id>.<pdf|docx>`, nunca o nome enviado pela pessoa.
4. A importação é uma execução como as do módulo 3: uma ativa por usuário (D-068) e até 3 tentativas (D-069).
5. O Parser nunca inventa: campo sem informação fica nulo ou vazio, e o que for duvidoso vira aviso, em português.
6. Checagens em código que viram avisos: fim antes do início, data no futuro (menos o fim da formação, que pode ser a previsão de conclusão), experiência sem início, competência repetida. Se o Parser avisou sobre o mesmo campo, vale o aviso do código.
7. Datas no formato `AAAA-MM` ou `AAAA`, como estiver no currículo; o mês nunca é inventado (D-094). Fim nulo significa "atual". Com precisões diferentes, só o ano é comparado.
8. Revisar exige importação concluída. O conteúdo confirmado passa pelo mesmo contrato da extração. Ao gravar, o código recalcula a evidência das competências (D-095) e esvazia os avisos, que a pessoa acabou de resolver.
9. A revisão não altera a extração original, que serve à avaliação do agente.
10. Toda consulta é filtrada pelo usuário autenticado; currículo de outra pessoa responde 404.
11. Links do currículo só são aceitos se começarem com `http://` ou `https://`, porque viram links clicáveis na tela. Os demais são descartados na etapa de conferência e recusados na revisão.
12. O texto do currículo entra no prompt como dado, separado das instruções. O agente não tem ferramentas, e a resposta só vale se passar no contrato, então um currículo com instruções escondidas altera, no máximo, a própria extração.

## Concorrência, transações e idempotência

**Tratado:**
- **Envio.** Storage, banco e fila não têm transação em comum. A ordem é storage, banco, fila, e qualquer falha apaga o que já foi criado. Se apagar o arquivo também falhar, ele fica sem dono no storage, registrado no log.
- **Clique duplo ou duas abas no envio.** O índice de uma execução ativa por usuário deixa passar uma; a outra recebe 409 e apaga o próprio arquivo. O botão também fica desabilitado.
- **API cai entre o commit e a fila.** A pessoa ficaria impedida de começar outra análise; o worker reenfileira a execução depois de 1 minuto.
- **Nova tentativa do worker.** Grava os mesmos campos do mesmo currículo, numa transação só. Repetir dá o mesmo resultado.
- **Confirmar ou excluir duas vezes.** Confirmar substitui o conteúdo inteiro; excluir de novo responde 404.

**Limites conhecidos, sem código:**
- O Parser às vezes tira "Bacharelado em" ou "Tecnólogo em" do nome do curso. O nível fica em `level`, e a pessoa pode corrigir o nome na revisão.
- DOCX: não são lidos o texto dentro de imagens, as notas de rodapé, os comentários e o cabeçalho e o rodapé próprios das páginas pares.
- DOCX sem limite de texto: um arquivo com centenas de páginas pode passar do limite do modelo e a importação falha.
- A evidência procura o nome exato: "Postgres" na lista e "PostgreSQL" na experiência conta como só listada.
- Arquivo acima de 10 MB: o proxy do Next corta o corpo e responde 500 sem mensagem (a API sozinha responde 413). A tela confere o tamanho antes de enviar.
- PDF com senha só de edição e criptografia AES é recusado como `unreadable_file`: o `pypdf` precisaria da biblioteca `cryptography`.
- Duas abas editando a mesma revisão: vale a última gravação.
- As edições não salvas da revisão ficam só na memória da aba. Recarregar ou fechar a aba as perde; a pergunta de confirmação só aparece com a revisão aberta.
- Remover um item e desfazer deixa o rodapé em "Há alterações que ainda não foram salvas.", embora o conteúdo esteja igual ao salvo.
- Excluir e importar de novo no mesmo instante: o worker falha com `resume_not_found` e nada se perde.
- Um PDF de duas colunas feito no Canva não foi testado.
- O plano gratuito do Gemini às vezes responde 503. A nova tentativa automática costuma resolver; após três falhas, a pessoa usa "Tentar de novo".

## Interface

O que cada tela faz por um motivo que não aparece nela:

- **Envio.** Tipo, tamanho e quantidade de arquivos são conferidos antes de enviar. Problema do arquivo pede outro arquivo; os demais oferecem "Tentar de novo" com o mesmo. Quem sai da tela durante o envio não é levado ao acompanhamento: encontra o currículo na lista.
- **Acompanhamento.** A prévia mostra só o nome das seções, porque a extração só é gravada na última etapa. Não há porcentagem nem estimativa de tempo, que não foram medidas. Sem texto no arquivo (`resume_no_text`), repetir daria o mesmo resultado, e a ação é "Enviar outro arquivo".
- **Avisos da revisão.** Somem ao editar ou remover o item, ou em "Manter assim". Não impedem a confirmação (D-134).
- **Competências.** Os dois grupos (D-134) só são recalculados depois de salvar, com a resposta da API.
- **Rascunho.** As edições não salvas ficam em memória, por currículo, e voltam ao reabrir a revisão. Somem ao salvar, ao excluir o currículo e ao sair da conta. Nunca vão para o `localStorage`, porque são dados pessoais.

## Como funciona

O envio é síncrono só até enfileirar; a leitura roda no worker e a tela acompanha pela consulta periódica do módulo 3.

| Parte | Onde está |
|---|---|
| Checagem do arquivo e extração do texto | `api/app/modules/resumes/documents.py` e `docx_text.py` |
| Fluxo `resume.import` | `api/app/modules/resumes/import_flow.py` |
| Parser | `api/app/agents/resume_parser/` |
| Avisos, links e evidência das competências | `api/app/modules/resumes/extraction_checks.py` |
| Envio, acompanhamento e lista | `web/src/features/resumes/` |
| Revisão e rascunho | `web/src/features/resumes/review/` (`kept-reviews.ts` guarda o rascunho fora do React) |

O que o código não deixa óbvio:

- O estado do currículo não é coluna: a API o calcula a partir da execução da importação e de `confirmed_at`.
- `execution` só vem nulo se a fila falhar ao importar de novo. O estado continua `import_failed`, e a pessoa pode tentar outra vez.
- `Skill.evidence` é preenchido pelo código depois da resposta e fica fora do schema enviado ao modelo.
- Com `cacheComponents`, o Next esconde a página em vez de desmontá-la, e ela voltaria como estava: o envio preso em "Enviando..." e `id` repetidos entre dois currículos. O `FreshVisit`, em volta das páginas que guardam estado, remove o conteúdo enquanto a página está escondida.
- Os botões ocupados usam `aria-disabled` e ignoram o clique. Com `disabled`, o navegador tiraria o foco deles. Quando o botão sai da tela (nova tentativa), o foco vai para o título.
- Em `replay`, só têm resposta gravada os arquivos de `api/tests/fixtures/resumes/`. Outro arquivo falha com "Não há resposta gravada para esse pedido".
- O Parser separou nome e cargo nos dois PDFs de duas colunas testados com o Gemini real (um deles exportado pelo Word), mesmo quando o `pypdf` juntou os dois na mesma linha. Ele pode manter o nome em caixa alta, como está no arquivo.

Os currículos fictícios de `api/tests/fixtures/resumes/` também são os primeiros casos de avaliação. Os PDFs saem de HTML convertido pelo Chromium do container do Playwright, que não é dependência do projeto.
