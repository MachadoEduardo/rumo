# 05 — Currículos

Status: em implementação. Especificação aprovada em 2026-12-15 e simplificada no mesmo dia (D-087 a D-091).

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

## Ordem de implementação

1. Fila: execução `pending` sem job volta para a fila (feito).
2. Storage: interface `FileStorage` e implementação no SeaweedFS (feito).
3. Tabela `resumes` (feito).
4. Envio: leitura e checagem do arquivo, currículos fictícios de exemplo, `POST /resumes` e a etapa `reading_document`, que extrai o texto (feito).
5. Resume Parser, as outras duas etapas de `resume.import` com `projects` (D-096) e as gravações reais dos quatro currículos de exemplo (feito).
6. Demais rotas: lista, detalhe, revisão, nova importação e exclusão (feito).
7. Telas: envio, acompanhamento, revisão, lista, painel e menu, ligadas à API (feito).
8. Fechamento: navegador, auditorias, documentação e remoção do que não é do fluxo principal. Os fluxos `demo.*` passaram para os testes.
   - Remover tudo que não faz parte do fluxo principal: rotas e pastas de protótipo, páginas de demonstração, telas sem lugar no fluxo (`upload-page.tsx` e o que restar do módulo 3 só para demonstração). Dados de exemplo usados só em testes vão para arquivos de teste (`resume-page.test.ts` importa `prototype/review-samples.ts`). Ao fim, varrer importações que só existiam por causa dos protótipos.
   - Leitura real no Gemini de dois PDFs fictícios de duas colunas: o enviado pelo desenvolvedor e outro exportado pelo Word. Conferir se o Parser separa nome e cargo, que o `pypdf` junta.
   - Ajustes de Design: foco que cai no `body` quando o botão é desabilitado (envio, nova tentativa, confirmação); "Não começou" no lugar de "Aguardando" em etapas que não vão rodar após falha; skeleton do currículo com o título da revisão e sem o link "Meus currículos"; "Leitura em andamento" na lista para quem está na fila; telefone sem quebra em 375 px; aviso "Sua sessão terminou. Entre de novo para continuar." no login quando a sessão vence; "Ver todos" alinhado aos cartões do painel.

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
    W->>A: acompanha por SSE (módulo 3)
```

1. A API confere o tamanho (413) e o tipo pelo conteúdo (415). No PDF, abre com `pypdf` e conta as páginas; no DOCX, confere o tamanho descompactado (422 nos dois casos).
2. Grava o arquivo no storage com uma chave nova.
3. Numa transação, cria o currículo e a execução `resume.import`. O job só entra na fila depois do commit, para o worker nunca procurar um currículo que ainda não existe.
4. Se a transação ou a fila falhar, a API desfaz as linhas, apaga o arquivo e responde o erro.
5. O worker roda três etapas:
   - `reading_document` ("Lendo o arquivo"): busca o arquivo e extrai o texto. Texto vazio falha com `resume_no_text`, permanente.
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

### Erros

| Situação | Resposta | `code` | Texto |
|---|---|---|---|
| Mais de 5 MB | 413 | `file_too_large` | O arquivo passa de 5 MB. Envie uma versão menor. |
| Não é PDF nem DOCX | 415 | `unsupported_file_type` | Envie o currículo em PDF ou DOCX. |
| PDF com mais de 5 páginas | 422 | `too_many_pages` | O PDF tem mais de 5 páginas. Envie uma versão mais curta. |
| Arquivo corrompido ou com senha | 422 | `unreadable_file` | Não deu para abrir o arquivo. Confira se ele abre no seu computador e se não tem senha. |
| Execução ativa, ao enviar ou importar de novo | 409 | `execution_in_progress` | Já há uma leitura ou análise em andamento. Espere ela terminar e tente de novo. |
| Excluir durante a leitura | 409 | `execution_in_progress` | Este currículo está sendo lido. Espere a leitura terminar para excluir. |
| Revisar antes de a leitura terminar | 409 | `resume_not_imported` | Este currículo ainda não foi lido. Espere a leitura terminar para revisar. |
| Importar de novo um currículo já lido | 409 | `resume_already_imported` | Este currículo já foi lido. |
| Currículo inexistente ou de outra pessoa | 404 | `resume_not_found` | Não encontramos esse currículo. |
| Fila fora, ao enviar ou importar de novo | 503 | `queue_unavailable` | Não deu para começar agora. Tente de novo em instantes. |
| Storage fora | 503 | `storage_unavailable` | Não deu para guardar o arquivo agora. Tente de novo em instantes. |
| PDF sem texto (na execução) | etapa falha | `resume_no_text` | Não encontramos texto no arquivo. Se ele for uma imagem escaneada, envie o PDF exportado do editor de texto. |
| Currículo apagado (na execução) | etapa falha | `resume_not_found` | O currículo foi excluído antes de a leitura terminar. |

## Concorrência, transações e idempotência

**Tratado:**
- **Envio.** Storage, banco e fila não têm transação em comum. A ordem é storage, banco, fila, e qualquer falha apaga o que já foi criado. Se apagar o arquivo também falhar, ele fica sem dono no storage, registrado no log.
- **Clique duplo ou duas abas no envio.** O índice de uma execução ativa por usuário deixa passar uma; a outra recebe 409 e apaga o próprio arquivo. O botão também fica desabilitado.
- **API cai entre o commit e a fila.** A pessoa ficaria impedida de começar outra análise; o worker reenfileira a execução depois de 1 minuto.
- **Nova tentativa do worker.** Grava os mesmos campos do mesmo currículo, numa transação só. Repetir dá o mesmo resultado.
- **Confirmar ou excluir duas vezes.** Confirmar substitui o conteúdo inteiro; excluir de novo responde 404.

**Limites conhecidos, sem código:**
- O Parser às vezes tira "Bacharelado em" ou "Tecnólogo em" do nome do curso. O nível fica em `level`, e a pessoa pode corrigir o nome na revisão.
- DOCX sem limite de texto: um arquivo com centenas de páginas pode passar do limite do modelo e a importação falha.
- A evidência procura o nome exato: "Postgres" na lista e "PostgreSQL" na experiência conta como só listada.
- Arquivo acima de 10 MB: o proxy do Next corta o corpo e responde 500 sem mensagem (a API sozinha responde 413). A tela confere o tamanho antes de enviar.
- PDF com senha só de edição e criptografia AES é recusado como `unreadable_file`: o `pypdf` precisaria da biblioteca `cryptography`.
- Duas abas editando a mesma revisão: vale a última gravação.
- As edições não salvas da revisão ficam só na memória da aba. Recarregar ou fechar a aba as perde; a pergunta de confirmação só aparece com a revisão aberta.
- Remover um item e desfazer deixa o rodapé em "Há alterações que ainda não foram salvas.", embora o conteúdo esteja igual ao salvo.
- Excluir e importar de novo no mesmo instante: o worker falha com `resume_not_found` e nada se perde.

## Dados

Tabela `resumes`:

| Campo | Tipo | Restrição |
|---|---|---|
| `id` | UUID | Chave primária, UUIDv7 |
| `user_id` | UUID | FK `users.id`, `on delete cascade`, indexado |
| `title` | `varchar(120)` | Obrigatório |
| `file_key` | `varchar(200)` | Chave no storage; única |
| `file_type` | `varchar(10)` | `pdf` ou `docx` (`CHECK`) |
| `import_execution_id` | UUID | FK `agent_executions.id`, `on delete set null`, único. A importação mais recente |
| `extracted_text` | `text` | Nulo até a importação terminar |
| `extraction` | `jsonb` | Saída do Parser depois das checagens; nulo até a importação terminar |
| `confirmed_content` | `jsonb` | Nulo até a primeira confirmação |
| `confirmed_at` | `timestamptz` | Nulo junto com `confirmed_content` (`CHECK`) |
| `created_at` | `timestamptz` | Obrigatório |

O estado não é coluna; a API o calcula:

| Estado | Condição |
|---|---|
| `importing` | Execução `pending`, `running` ou `retry_scheduled` |
| `import_failed` | Execução `failed` |
| `ready_for_review` | Execução `succeeded` e `confirmed_at` nulo |
| `confirmed` | `confirmed_at` preenchido |

## API

| Rota | Entrada | Saída |
|---|---|---|
| `POST /resumes` | `multipart/form-data` com `file` | 201 com o currículo e a execução |
| `GET /resumes` | | Lista com o estado de cada um, do mais novo ao mais antigo |
| `GET /resumes/{id}` | | Currículo, estado, execução, extração e conteúdo confirmado |
| `POST /resumes/{id}/imports` | | 201 com a nova execução; só quando a última falhou (senão 409) |
| `PUT /resumes/{id}/confirmed-content` | Conteúdo no formato do contrato | 200; 409 se a importação não terminou |
| `DELETE /resumes/{id}` | | 204; 409 durante a importação |

As rotas que devolvem um currículo usam o mesmo formato (`ResumeDetail`). `execution` só vem nulo se a fila falhar ao importar de novo; o estado continua `import_failed`, e a pessoa pode tentar outra vez.

Organização no backend:
- `app/modules/resumes/`: `router.py`, `dependencies.py` (currículo da pessoa autenticada), `service.py`, `models.py`, `schemas.py`, `documents.py` (checagem do arquivo e extração do texto), `import_flow.py` (o fluxo `resume.import`) e `extraction_checks.py` (a etapa 3: avisos, links e evidência).
- `app/agents/resume_parser/`: `agent.py`, `prompts.py`, `contract.py`.
- `app/modules/executions/`: `start_execution` passa a aceitar as linhas do chamador na mesma transação, e o contexto da execução informa o id dela, para o fluxo achar o currículo.

## Agentes e contratos

Resume Parser. Entrada: o texto extraído. Saída:

```python
class PersonalInformation(BaseModel):
    name: str | None
    email: str | None
    phone: str | None
    location: str | None
    links: list[str]

class Experience(BaseModel):
    company: str
    role: str
    start_date: ResumeDate | None
    end_date: ResumeDate | None  # None = atual
    description: list[str]

class Project(BaseModel):
    name: str
    description: list[str]
    technologies: list[str]
    link: str | None

class Education(BaseModel):
    institution: str
    course: str
    level: Literal["high_school", "technical", "undergraduate", "postgraduate",
                   "masters", "doctorate", "other"]
    start_date: ResumeDate | None
    end_date: ResumeDate | None

class Skill(BaseModel):
    name: str
    category: Literal["technical", "behavioral"]
    # preenchido pelo código na etapa 3; fica fora do schema enviado ao modelo (D-095)
    evidence: Literal["explicitly_listed", "experience", "project", "education"] = "explicitly_listed"

class Language(BaseModel):
    name: str
    level: Literal["basic", "intermediate", "advanced", "fluent", "native"] | None

class Certification(BaseModel):
    name: str
    issuer: str | None
    year: int | None

class ExtractionWarning(BaseModel):
    field: str    # caminho do item, ex.: "experiences.2.end_date"
    message: str  # em português, aparece na revisão

class ParsedResume(BaseModel):
    personal_information: PersonalInformation
    summary: str | None
    experiences: list[Experience]
    projects: list[Project]
    education: list[Education]
    skills: list[Skill]
    languages: list[Language]
    certifications: list[Certification]
    extraction_warnings: list[ExtractionWarning]
```

`ResumeDate` é um `str` com o padrão `AAAA-MM` ou `AAAA`. As categorias seguem as dos requisitos do Job Analyst, para o matching comparar os dois lados.

## Interface

Siga `05-ux-ui.md`, a skill `laws-uiux` e a identidade de `01-fundacao.md`.

### Envio (`/curriculos/novo`)

Desenho aprovado pelo desenvolvedor em 2026-12-15. O protótipo foi removido no fechamento do módulo.

- Link "Meus currículos", título "Envie seu currículo" e uma frase sobre o que acontece com o arquivo.
- Área de soltar o arquivo, com o Dumo e o botão "Escolher arquivo". Em telas de toque, o texto sobre arrastar dá lugar a "Escolha o arquivo do currículo". Abaixo: "PDF ou DOCX, até 5 MB. No PDF, até 5 páginas."
- Depois de escolher: nome, tipo, tamanho, "Trocar" e "Enviar currículo", que recebe o foco. Durante o envio, os botões ignoram o clique.
- Antes de enviar, a tela confere tipo, tamanho e se veio um arquivo só.
- Erros aparecem dentro da área, com o texto da tabela. Problema do arquivo (`file_too_large`, `unsupported_file_type`, `too_many_pages`, `unreadable_file`): "Escolher outro arquivo". Os demais: "Tentar de novo", com o arquivo mantido.
- Depois do envio, vai para `/curriculos/<id>`, que mostra o acompanhamento. Quem saiu da tela durante o envio não é levado para lá: encontra o currículo na lista.

### Acompanhamento da importação (`/curriculos/<id>`)

Aparece enquanto o estado é `importing` e continua na tela, com a página aberta, até a pessoa clicar em "Revisar dados". Reaproveita a rota de voo e os estados do [módulo 3](03-execucoes-e-fila.md#progresso-da-execução) (nova tentativa, conexão, falha). De cima para baixo:

1. **Título** com o `title` do currículo. Na fila: "Na fila". Rodando: "Lendo curriculo-ana", com "Etapa 1 de 3." logo abaixo.
2. **Aviso de saída**, na fila, rodando ou esperando nova tentativa: "Você pode sair desta página. A leitura continua, e o currículo fica na sua lista."
3. **Rota do Dumo**, com uma linha fixa dizendo o que cada etapa faz, além do estado e da duração:

| Etapa | Descrição |
|---|---|
| Lendo o arquivo | Tiramos o texto do PDF ou DOCX. |
| Extraindo os dados | Separamos experiências, projetos, formação, competências, idiomas e certificações. |
| Conferindo o resultado | Procuramos datas trocadas, competências repetidas e links inválidos. |

4. **Prévia da revisão:** os cartões das seções, com o nome real de cada uma e skeleton no conteúdo, na mesma ordem da revisão. Fica fora da leitura de tela (`aria-hidden`), some na falha e não mostra nenhum dado antes do fim, porque a extração só é gravada na etapa 3.
5. **Conclusão:** "Pronto para você conferir" e o botão "Revisar dados", que troca a prévia pela revisão e leva o foco ao título dela. Quem abre a página com a importação já concluída vê a revisão direto.

**Falha:** "Tentar de novo". Quando o arquivo não tem texto (`resume_no_text`), repetir daria o mesmo resultado, e o botão é "Enviar outro arquivo".

Sem porcentagem, sem estimativa de tempo (não há medição) e sem cancelar. Título, descrições das etapas e conclusão são informados por quem usa o `ExecutionProgress`, para o módulo 6 usar os próprios textos.

### Revisão (`/curriculos/<id>`)

Desenho aprovado pelo desenvolvedor em 2026-12-15. O protótipo foi removido no fechamento do módulo. A tela é a `ReviewPage`, em `web/src/features/resumes/review/`, que recebe o conteúdo e a função de salvar.

- **Topo:** link "Meus currículos", título "Confira seus dados", o nome do currículo e a frase "Encontramos 3 experiências, 1 projeto, 1 formação e 10 competências." (D-123). Com quase nada extraído: "Encontramos poucos dados neste arquivo. Adicione abaixo o que faltar."
- **Avisos:** um quadro "3 pontos para conferir" lista os avisos, cada um com link para o item. A mensagem aparece também junto do item, com `TriangleAlert`, em `text-warning`. O aviso some ao editar ou remover o item, ou em "Manter assim". Dá para confirmar com avisos pendentes (D-134).
- **Seções** em cartões, na ordem do contrato. Cada item mostra os campos principais e as ações "Editar" e "Remover"; dados pessoais e resumo só têm "Editar". As listas têm "Adicionar".
- **Editar e adicionar** abrem um formulário (painel inferior no celular, diálogo no desktop), com exemplos concretos nos campos (D-123). Datas aceitam `3/2022`, `03/2022` ou `2022`. Sem data de fim, é preciso marcar "Trabalho aqui atualmente" ou "Ainda estou cursando". Com algo digitado, clicar fora não fecha. Ao fechar, o foco volta ao botão de origem.
- **Remover** tira o item na hora e mostra um toast com "Desfazer" por 8 segundos, que devolve o item e o aviso ao mesmo lugar. O toast some ao sair da revisão.
- **Competências** em dois grupos: "Com exemplo no currículo" e "Só na lista de competências" (D-134). Um campo adiciona várias, separadas por vírgula, e recusa repetidas. O grupo só é recalculado depois de salvar, com a resposta da API.
- **Rodapé fixo** com o estado ("Nada é salvo até você confirmar.", "Há alterações que ainda não foram salvas.", "Dados confirmados.") e o botão "Confirmar dados". Depois: toast "Dados confirmados" e o botão vira "Salvar alterações", desabilitado até haver mudança. Na falha, um toast mostra o erro e as edições continuam na tela. Sair para outra tela do app, por link ou pelo botão Voltar, guarda as edições em memória, por currículo, e elas voltam ao reabrir. O rascunho some ao salvar, ao excluir o currículo e ao sair da conta, e nunca vai para o `localStorage`, porque são dados pessoais. Fechar ou recarregar a aba com alterações pede confirmação.
- **Estados:** skeleton ao carregar; importação em andamento mostra o acompanhamento acima; falha mostra a mensagem e "Tentar de novo".

### Lista (`/curriculos`) e painel

- Cada currículo: título, data de envio, tipo do arquivo e o estado em texto e ícone.
- Estados: "Leitura em andamento", "A leitura não terminou", "Falta conferir os dados" e "Dados confirmados". A lista se atualiza a cada 3 segundos enquanto houver leitura em andamento.
- Ação principal "Enviar currículo". Excluir fica no menu do item, em vermelho, com confirmação. Durante a leitura, o menu diz para esperar.
- Painel: com currículos, mostra os três mais recentes, sem o menu de excluir, e "Ver todos".
- Menu do topo: Painel e Currículos. Vagas (D-115) entra no módulo 6.
- Vazio: estado guiado com o Dumo e "Enviar currículo", que já existe no painel e passa a funcionar.

O acompanhamento de execução (`ExecutionProgress` e o hook do SSE) fica em `web/src/shared/executions/` (D-045). Já existem os textos da importação e o `ResumeImportProgress` (acompanhamento com a prévia da revisão), em `web/src/features/resumes/`. A `ResumePage` escolhe entre acompanhamento e revisão em `/curriculos/<id>`.

**Páginas visitadas ficam guardadas.** Com `cacheComponents`, o Next esconde a página em vez de desmontá-la, e ela volta como estava: o envio preso em "Enviando..." e `id` repetidos entre dois currículos. O `FreshVisit`, em volta das páginas de currículos, remove o conteúdo enquanto a página está escondida.

## Testes

Backend (sem rede; storage em memória):
- arquivo: PDF e DOCX válidos; extensão trocada; acima de 5 MB; PDF com 6 páginas; PDF com senha; arquivo corrompido; DOCX grande demais descompactado; PDF sem texto;
- `POST /resumes`: cria currículo e execução e enfileira; com execução ativa (409), storage fora (503) ou fila fora (503), não sobra linha nem arquivo;
- `resume.import` com resposta gravada: grava texto e extração, gera os avisos e descarta links que não são `http`;
- revisão: confirma, altera de novo, recusa conteúdo fora do contrato e recusa antes de a importação terminar;
- exclusão: apaga linha e arquivo; recusa durante a importação;
- isolamento: currículo de outra pessoa responde 404 em todas as rotas.

Frontend (Vitest): tipo e tamanho do arquivo, schema Zod da revisão, textos de erros e estados, títulos e descrições do acompanhamento.

Arquivos de exemplo: currículos fictícios em `api/tests/fixtures/resumes/` (PDF de 1 coluna, PDF de 2 colunas, PDF de júnior com projetos, DOCX e PDF escaneado sem texto), que também são os primeiros casos de avaliação. Os PDFs saem de HTML convertido pelo Chromium do container do Playwright (ferramenta, não dependência do projeto).

## Critérios de aceite

- Testes do backend e do frontend passando; Ruff, tipos e lint limpos.
- Uma importação real em `record` com um currículo fictício, gravada e com tokens em `agent_calls`.
- No navegador, em `replay`: envio de PDF e DOCX; sair durante a importação e voltar pela lista, com o andamento atual; conclusão com "Revisar dados"; erros de tamanho, tipo e páginas; revisão com edição, remoção com desfazer e confirmação; falha com "Tentar de novo"; exclusão. Em 375 px e no desktop, com contraste e alvos medidos.
- `pip-audit` e `pnpm audit` sem vulnerabilidades.

## Riscos

1. **Currículo em 2 colunas.** O `pypdf` pode misturar as colunas. O exemplo gerado pelo Chromium saiu em ordem (2026-12-15), mas um PDF do Word ou do Canva pode gravar o texto de outro jeito; falta testar um. Se a extração ficar ruim, a leitura direta do arquivo (D-089) pode ser antecipada.
2. **Schema maior no Gemini.** Aceito inteiro, com o padrão das datas (2026-12-15).
3. **Sobrecarga do Gemini.** O plano gratuito respondeu 503 várias vezes em 2026-12-15. A nova tentativa automática resolveu na prova, mas três falhas seguidas encerram a importação, e a pessoa usa "Tentar de novo".

## Questões em aberto

Nenhuma.

## Como funciona

O envio é síncrono só até enfileirar; a leitura roda no worker e a tela acompanha pelo SSE do módulo 3.

| Parte | Onde está |
|---|---|
| Checagem do arquivo e extração do texto | `api/app/modules/resumes/documents.py` |
| Fluxo `resume.import` | `api/app/modules/resumes/import_flow.py` |
| Parser | `api/app/agents/resume_parser/` |
| Avisos, links e evidência das competências | `api/app/modules/resumes/extraction_checks.py` |
| Envio, acompanhamento e lista | `web/src/features/resumes/` |
| Revisão e rascunho | `web/src/features/resumes/review/` (`kept-reviews.ts` guarda o rascunho fora do React) |

O que o código não deixa óbvio:

- Os botões ocupados usam `aria-disabled` e ignoram o clique. Com `disabled`, o navegador tiraria o foco deles. Quando o botão sai da tela (nova tentativa), o foco vai para o título.
- Em `replay`, só têm resposta gravada os arquivos de `api/tests/fixtures/resumes/`. Outro arquivo falha com "Não há resposta gravada para esse pedido".
- O Parser separou nome e cargo nos dois PDFs de duas colunas testados com o Gemini real (um deles exportado pelo Word), mesmo quando o `pypdf` juntou os dois na mesma linha. Ele pode manter o nome em caixa alta, como está no arquivo.
