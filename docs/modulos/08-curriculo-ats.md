# 08 — Currículo ATS

Status: especificação aprovada em 2026-12-22.

## Objetivo

Quem tem um currículo mal formatado baixa uma versão simples e estruturada, que os sistemas de triagem (ATS, Applicant Tracking System) conseguem ler sem perder dados. O arquivo original continua guardado como foi enviado e também pode ser baixado.

Entrega: a tela "Currículo ATS" com prévia, os downloads em DOCX e PDF, os avisos de contato faltando e de formatação, os atalhos nas outras telas e o download do arquivo enviado.

Fora do escopo:
- Reescrever textos e aproximar o currículo das palavras-chave da vaga (otimização, MVP 2).
- "Nota ATS" ou promessa de aprovação. A interface fala em facilitar a leitura pelos sistemas de triagem.
- Títulos de seção em outro idioma (D-170), escolha de fonte ou modelo e escolha do que entra no arquivo.
- Aviso de formatação para PDF (D-127).

## Decisões deste módulo

| Assunto | Escolha |
|---|---|
| Entrada (D-146, D-147) | Item próprio no menu, a partir de um currículo confirmado e sem exigir vaga |
| Geração (D-119, D-126) | Na hora, dos dados confirmados mais recentes. Sem LLM, sem fila e sem gravar nada |
| Prévia (D-168) | Página desenhada na tela, com o mesmo conteúdo do DOCX e do PDF |
| Biblioteca do PDF (D-167) | ReportLab. O DOCX usa o `python-docx`, que já é dependência |
| Fonte (D-169) | Arial no DOCX e Liberation Sans no PDF |
| Aviso de formatação (D-127, D-171) | Só DOCX, detectado ao abrir a tela |

## Conceitos novos

- **Conteúdo separado do formato.** Uma função transforma os dados confirmados em uma lista de seções e linhas, já na ordem e com os textos prontos. A prévia, o DOCX e o PDF só desenham essa lista.
- **Fonte incorporada.** O PDF leva dentro dele a fonte que usa, por isso fica igual em qualquer computador. O DOCX só cita o nome da fonte, e o computador de quem abre precisa tê-la.
- **`Content-Disposition`.** O cabeçalho HTTP que diz ao navegador para baixar a resposta e com que nome.

## Fluxos

### Baixar a versão ATS

1. A pessoa chega de um destes lugares:
   - do menu: vê a lista dos currículos confirmados, mesmo que haja um só;
   - de um atalho na lista de Currículos, na página do currículo ou no resultado da análise: abre direto na prévia.
2. A tela pede a prévia e, à parte, a checagem de formatação.
3. A pessoa confere e baixa em DOCX ou PDF. A tela continua onde está, com os dois formatos disponíveis.
4. "Analisar uma vaga" abre a Nova análise com esse currículo escolhido. Se há texto de vaga guardado (D-137), o botão diz "Continuar a análise".

### Editar os dados

"Editar dados" abre a revisão do módulo 5. Ao salvar, a pessoa volta à prévia atualizada. A volta fica no endereço da página, então quem abriu a revisão por Currículos continua nela, como hoje.

### Enviar outro currículo

O envio aberto a partir desta tela segue o caminho normal do módulo 5 (leitura e revisão). Ao confirmar os dados, a pessoa volta para a prévia do currículo novo, mesmo que haja uma vaga guardada. O texto da vaga não se perde.

## Regras de negócio

### Conteúdo

1. Só entram dados confirmados. Nada é inventado para preencher uma seção, e nada do que foi confirmado é cortado.
2. Ordem das seções: contato, resumo, habilidades, experiência, projetos, formação, certificações e idiomas (D-128). Sem experiência, projetos ocupa o lugar dela. Seção vazia não aparece.
3. Títulos: "Resumo Profissional", "Habilidades", "Experiência Profissional", "Projetos", "Formação Acadêmica", "Certificações" e "Idiomas". Cada um fica sozinho na sua linha, acima do conteúdo, e aparece uma só vez.
4. Contato: o nome em destaque; abaixo, cidade, telefone, e-mail e links, os que existirem, na mesma linha e separados por ` | `. Os links aparecem escritos por extenso.
5. Experiência e formação, nesta ordem: em andamento, depois pela data de fim, da mais recente à mais antiga, e no empate pela data de início. Item sem nenhuma data vai para o fim da seção. No empate total, vale a ordem da revisão.
6. Uma data só com o ano conta como dezembro desse ano no fim e como janeiro no início, apenas para ordenar.
7. Período: `03/2022 – 05/2024`; só o ano quando não há mês; `03/2022 – Atual` na experiência sem fim e `2023 – Em andamento` na formação sem fim. Sem início e com fim, aparece só o fim. Sem nenhuma data, o período não aparece.
8. Experiência: "Cargo (período)" em uma linha, a empresa na linha de baixo e um item por atividade. O período vem no próprio texto, ao lado do cargo, e não alinhado à direita nem com tabulação. A barra `|` só separa os dados de contato. Projeto: nome, itens da descrição, "Tecnologias: ..." e o link. Formação: "Curso (período)" e, abaixo, a instituição; o nível, quando aparece, fica junto do curso. Certificação: "Nome – emissor (ano)", uma por linha.
9. O nível da formação aparece só quando não é `other` e o nome do curso ainda não o diz, depois do curso e antes do período: `Sistemas de Informação – Graduação (2018 – 2022)` (D-174).
10. Habilidades em duas linhas, "Técnicas: ..." e "Comportamentais: ...", com os nomes separados por vírgula. Linha sem habilidade não aparece. Idiomas: "Inglês: avançado", um por linha, sem o nível quando não foi informado.

### Formato

11. A4, uma coluna, margens de 2,5 cm, espaçamento entre 1 e 1,15. Só três tamanhos: nome em 16 pt, títulos de seção em 14 pt e todo o resto em 11 pt. Texto alinhado à esquerda, inclusive o nome e o contato.
12. Nome e títulos de seção em negrito e em uma só cor escura. Cada título tem uma linha fina embaixo, que no DOCX é a borda do parágrafo, e não um desenho. O texto dos títulos não vai em maiúsculas. Sem tabelas, colunas, caixas de texto, ícones, gráficos ou barras de habilidade. Nada em cabeçalho ou rodapé: o nome e o contato ficam no corpo, no topo da primeira página.
13. Os títulos usam os estilos de título do Word no DOCX. Um título nunca fica sozinho no fim da página.
14. Sem limite de páginas e sem aviso de currículo longo.
15. O texto extraído de cada arquivo gerado sai completo e na mesma ordem da prévia. Palavras com "fi" e "fl" (eficiência, fluxo), acentos, telefone e e-mail saem inteiros. O cargo e o período saem na mesma linha. Cada arquivo fica bem abaixo de 2,5 MB, o limite de leitura da Greenhouse.

### Arquivo e avisos

16. Nome: `Curriculo - Ana Souza.docx`. Sem nome confirmado, entra o título do currículo. Caracteres que não podem estar em nome de arquivo são removidos. Se não sobrar nenhum, entra "Currículo".
17. O arquivo enviado sai com o título do currículo e a extensão dele, porque o nome exato do envio não é guardado.
18. Sem nome, telefone ou e-mail, a tela avisa o que falta, com link para editar. O download continua liberado.
19. O aviso de formatação aparece quando o DOCX enviado tem tabela, mais de uma coluna ou caixa de texto. Sem detecção, nada aparece, nem "está tudo certo", porque a checagem não prova isso.
20. Com edições não salvas na revisão, a prévia mostra os últimos dados confirmados e avisa: "Há alterações que você ainda não salvou."

### Segurança

21. Toda rota confere se o currículo é da pessoa autenticada; o de outra pessoa responde 404.
22. O texto do currículo é dado, não marcação. O ReportLab interpreta tags como `<b>` e `<img src="...">` dentro de um parágrafo, e uma `<img>` faria o servidor abrir um arquivo ou endereço. Todo texto é escapado antes de entrar no PDF.
23. Caracteres de controle são removidos, porque o DOCX não os aceita.
24. As respostas dos downloads não ficam em cache (`Cache-Control: no-store`), porque contêm dados pessoais.

### Erros

| Situação | Resposta | `code` | Texto |
|---|---|---|---|
| Currículo inexistente ou de outra pessoa | 404 | `resume_not_found` | Não encontramos esse currículo. |
| Currículo ainda não confirmado | 409 | `resume_not_confirmed` | Confirme os dados do currículo antes de baixar em formato ATS. |
| Storage fora, ao baixar o arquivo enviado | 503 | `storage_unavailable` | Não deu para buscar o arquivo agora. Tente de novo em instantes. |
| Storage fora, na checagem de formatação | 503 | `storage_unavailable` | A tela não mostra o erro: só o aviso de formatação deixa de aparecer |

### Exemplo da estrutura

Dados fictícios. A prévia, o DOCX e o PDF seguem esta ordem.

```text
Ana Souza
Recife, PE | (81) 90000-0000 | ana.souza@example.com | https://linkedin.com/in/ana-exemplo

Resumo Profissional
Desenvolvedora backend com quatro anos de experiência em APIs e dados.

Habilidades
Técnicas: Python, FastAPI, PostgreSQL, Docker
Comportamentais: Comunicação, Organização

Experiência Profissional
Desenvolvedora Backend (03/2022 – Atual)
Loja Exemplo
• Criou a API de pedidos usada por três sistemas internos.
• Reduziu o tempo de geração dos relatórios de vendas.
Estagiária de Desenvolvimento (01/2021 – 02/2022)
Empresa Fictícia
• Automatizou a conferência diária de cadastros.

Projetos
Agenda Aberta
• Aplicação web para marcar consultas.
Tecnologias: TypeScript, Next.js
https://github.com/ana-exemplo/agenda

Formação Acadêmica
Bacharelado em Ciência da Computação (2018 – 2022)
Universidade Exemplo

Certificações
Fundamentos de Nuvem – Instituto Exemplo (2023)

Idiomas
Inglês: avançado
```

### Base da estrutura

Fontes lidas em 2026-12-22. "ATS" não é um formato único: cada sistema tem o próprio leitor, e as regras acima são o que as fontes têm em comum.

| Regra | Fonte |
|---|---|
| Uma coluna; sem tabela, gráfico ou foto; contato fora de cabeçalho, rodapé e caixa de texto; seções claras | [Greenhouse](https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse), [Gupy](https://www.gupy.io/blog-do-emprego/boas-praticas-curriculo-gupy) |
| Título comum e sozinho na linha; e-mail e telefone presentes e no topo; cargo, empresa, início e fim em cada experiência; nada em colunas | [Textkernel](https://developer.textkernel.com/tx-platform/v10/resume-parser/overview/parser-output), que fornece o leitor usado por outros sistemas |
| Mês e ano ao lado do cargo; DOCX de preferência | [Gupy](https://www.gupy.io/blog-do-emprego/boas-praticas-curriculo-gupy) |
| Experiência e habilidades são os campos usados para ordenar candidatos | [Gupy](https://www.gupy.io/blog-do-emprego/informacoes-no-curriculo) |
| Arial, corpo de 11 ou 12 pt, até três tamanhos, barra vertical só no contato, instituição e curso em linhas separadas | [Utah Valley University](https://www.uvu.edu/career-internship/docs/career-services/creating-ats-friendly-resumes.pdf) |
| Habilidades antes da experiência, A4, Arial 11 | [Modelo da Unifor, 2026](https://unifor.br/documents/d/guest/modelo_de_curriculo_2026) |

Onde as fontes divergem:
- **DOCX ou PDF.** A Gupy prefere DOCX; universidades americanas preferem PDF. Os dois são oferecidos, com o DOCX em destaque.
- **Seção de habilidades.** A Textkernel sugere citar habilidades dentro da experiência, como observação leve; a Gupy usa o campo. A seção fica.
- **Data na formação.** A Textkernel desaconselha; os modelos brasileiros pedem. A data fica.

Os modelos conhecidos também mostram o que evitar. No [exemplo de Harvard](https://cdn-careerservices.fas.harvard.edu/wp-content/uploads/sites/161/2026/07/resume-sample.pdf), com a data alinhada à direita, a extração com o `pypdf` separou a data do cargo em vários itens. No [do MIT](https://cdn.uconnectlabs.com/wp-content/uploads/sites/123/2021/08/sampe-resumes-capd.pdf), com os títulos em uma coluna lateral, "Leadership" e "Experience" caíram no meio das linhas. No [guia da Univates](https://univates.br/media/servicos/central-de-carreiras/dicas_curriculo.pdf), "profissional" saiu como "pro/f_issional".

### Repositório de modelos

O repositório [modelos-curriculo-ats-brasil](https://github.com/genildoburgos/modelos-curriculo-ats-brasil) (MIT), lido em 2026-12-22, serviu de referência. Nenhum código foi copiado.

- **Aproveitado:** contato em uma linha, período na linha do cargo, linha embaixo dos títulos, uma cor escura, "Resumo Profissional", habilidades em grupos, troca de caractere sem suporte por espaço e o cuidado com "fi" e "fl" no texto do PDF.
- **Descartado:** papel Carta, margens de cerca de 1,3 cm e corpo abaixo de 11 pt, que apertam a leitura; período alinhado à direita, usado no PDF de lá; limite de uma ou duas páginas, porque cortaria dados confirmados.
- **Guardado para a otimização (MVP 2):** tecnologia citada na experiência e ausente das habilidades, frases genéricas, períodos sobrepostos e datas dentro da descrição, que a Gupy pode ler como outra experiência.

## Concorrência, transações e idempotência

O módulo só lê: não grava no banco, no storage nem na fila. Durante um download, novos cliques são ignorados.

- **Currículo editado em outra aba.** Cada download usa os dados confirmados daquele momento e pode sair mais novo que a prévia aberta. Limite conhecido; a prévia se atualiza quando a pessoa volta à aba.
- **Currículo excluído em outra aba.** O download responde 404, e a tela mostra o texto da tabela.

## Dados

Nenhuma tabela ou coluna nova.

## API

| Rota | Saída |
|---|---|
| `GET /resumes/{id}/ats` | Prévia: contato, seções em ordem e o que falta no contato |
| `GET /resumes/{id}/ats/file?format=docx` ou `pdf` | O arquivo |
| `GET /resumes/{id}/formatting` | `{"issues": ["tables", "columns", "text_boxes"]}`, só com o que foi detectado. Em PDF, lista vazia |
| `GET /resumes/{id}/file` | O arquivo enviado |

Formato da prévia. Cada entrada é desenhada nesta ordem: título com o período, subtítulo, itens e texto corrido.

```python
class AtsEntry(BaseModel):
    title: str | None      # "Desenvolvedora"
    subtitle: str | None   # "Loja Exemplo"
    period: str | None     # "03/2022 – Atual"
    bullets: list[str]     # um item por atividade
    paragraphs: list[str]  # texto corrido

class AtsSection(BaseModel):
    title: str
    entries: list[AtsEntry]

class AtsResume(BaseModel):
    name: str | None
    contact: list[str]
    sections: list[AtsSection]
    missing_contact: list[Literal["name", "phone", "email"]]
```

Organização no backend: `app/modules/ats/`, com `router.py`, `schemas.py`, `content.py` (dados confirmados para `AtsResume`), `docx_file.py`, `pdf_file.py` e `formatting.py` (checagem do DOCX enviado). Cada módulo define o nome do próprio arquivo; os caracteres proibidos e os cabeçalhos do download ficam em `app/shared/file_download.py`. O módulo usa `resumes`, que não o conhece. O download do arquivo enviado fica em `resumes`.

## Interface

Rotas: `/ats` (escolha) e `/ats/<id>` (prévia). A organização é a da opção escolhida (D-172).

**Menu (D-173).** Muda em todas as telas de quem entrou na conta, com Painel, Currículos, Vagas e Currículo ATS, cada um com seu ícone.
- **A partir de 1024 px:** barra lateral fixa à esquerda, com a marca no topo e, embaixo, "Recolher menu" e a conta. Recolhida, mostra só os ícones, e o nome aparece ao passar o mouse ou ao receber o foco. A escolha fica guardada no navegador.
- **Abaixo de 1024 px:** topo com a marca, o botão "Menu" e a conta. O botão abre a lista por cima da página. Escolher um item, tocar fora ou apertar Esc fecha, e o Esc devolve o foco ao botão.
- **Movimento:** o destaque desliza até o item escolhido, e a barra abre e fecha em cerca de 0,3 s. Com "reduzir movimento" ligado no sistema, a troca é imediata.

**Escolha.** Os currículos confirmados, do confirmado mais recentemente ao mais antigo, e "Enviar outro currículo".

**Sem currículo confirmado.** As quatro situações da Nova análise, na mesma ordem (D-145):

| Situação | Título | Texto | Ação |
|---|---|---|---|
| Esperando conferência | Falta conferir seu currículo | Confirme os dados que o Rumo leu. O arquivo em formato ATS é feito com eles. | Revisar dados |
| Leitura em andamento | Seu currículo ainda está sendo lido | Quando a leitura terminar, confira os dados para baixar o arquivo. | Acompanhar a leitura |
| Só leituras que falharam | A leitura do seu currículo não terminou | Tente ler o arquivo de novo ou envie outro currículo. | Ver currículos |
| Nenhum enviado | Envie um currículo primeiro | O arquivo em formato ATS é feito com os dados que você conferir. | Enviar currículo |

**Prévia.** No computador, a folha fica à esquerda e as ações e os avisos, à direita. No celular, os botões de baixar ficam fixos embaixo, os avisos começam recolhidos em uma linha ("2 avisos antes de baixar") e a dica do DOCX vem acima da folha.
- Nome do currículo, "Trocar currículo" e "Editar dados".
- "Baixar DOCX", como ação principal, e "Baixar PDF", que no celular mostra só "PDF" e, durante o download, o ícone girando. Abaixo: "A Gupy recomenda enviar em DOCX. Se a vaga pedir PDF, use o PDF."
- Avisos, quando houver: edições não salvas, contato faltando ("Falta seu telefone.") e formatação ("O arquivo que você enviou tem tabelas e colunas. Alguns sistemas de triagem leem esse conteúdo fora de ordem.").
- A página do currículo, com a nota de que as quebras de página podem mudar no arquivo.
- "Analisar uma vaga" ou "Continuar a análise".

**Estados.** Skeleton ao carregar. Durante o download, o botão diz "Baixando..." e ignora novos cliques. No fim, um toast: "Arquivo baixado." Na falha, um toast com o erro, e o botão volta a funcionar.

**Atalhos.**

| Lugar | Texto |
|---|---|
| Menu de cada currículo confirmado, na lista | Baixar em formato ATS |
| Página do currículo confirmado | Baixar em formato ATS |
| Resultado da análise, em link discreto | Baixar currículo em formato ATS |
| Menu de cada currículo, em qualquer estado | Baixar arquivo enviado |

A partir do resultado, o arquivo usa os dados confirmados atuais, e não a cópia guardada na análise.

## Critérios de aceite

- [ ] A barra lateral recolhe, expande e continua como a pessoa deixou ao recarregar a página. Recolhida, cada ícone mantém um nome para leitor de tela.
- [ ] No celular, o botão "Menu" abre os quatro itens e fecha com Esc, com toque fora e ao escolher um item. Não há rolagem lateral em 320 px.
- [ ] O menu tem "Currículo ATS", que lista os currículos confirmados; os atalhos abrem direto na prévia do currículo certo.
- [ ] Sem currículo confirmado, cada uma das quatro situações mostra o texto e a ação da tabela.
- [ ] A prévia, o DOCX e o PDF têm os mesmos textos, na mesma ordem. O teste extrai o texto dos dois arquivos e compara, com acentos e com palavras que têm "fi" e "fl".
- [ ] Nos dois arquivos, cada cargo e seu período são extraídos na mesma linha, e cada título de seção, sozinho na dele.
- [ ] Um currículo sem experiência mostra projetos no lugar dela, e seções vazias não aparecem.
- [ ] Experiência e formação seguem a regra 5, inclusive com datas incompletas e ausentes.
- [ ] O DOCX gerado não tem tabela, coluna nem caixa de texto.
- [ ] Um currículo com `<b>`, `&` ou `<img src="...">` no texto gera os dois arquivos com esses caracteres escritos, sem abrir nada.
- [ ] Um currículo de várias páginas sai inteiro, sem título sozinho no fim da página.
- [ ] O arquivo baixado tem o nome da pessoa, com acentos, e usa o título quando não há nome.
- [ ] Contato faltando gera aviso e não impede o download.
- [ ] DOCX enviado com tabela, colunas ou caixa de texto mostra o aviso com o que foi detectado; PDF e DOCX simples não mostram nada.
- [ ] Com o storage fora, a prévia e os downloads do formato ATS funcionam.
- [ ] Salvar a revisão aberta por esta tela volta para a prévia atualizada; aberta por Currículos, continua na revisão.
- [ ] Um currículo enviado por esta tela volta a ela depois de confirmado, e a vaga guardada continua disponível.
- [ ] Edições não salvas mostram o aviso na prévia.
- [ ] "Baixar arquivo enviado" devolve exatamente o arquivo do envio.
- [ ] Todas as rotas respondem 404 para o currículo de outra pessoa e 401 sem sessão.
- [ ] A tela funciona no celular, no teclado e com leitor de tela.

## Limites conhecidos

- Currículo em outro idioma sai com os títulos em português (D-170).
- Caractere que a Liberation Sans não tem, como emoji ou ideograma, vira um espaço no PDF, para não juntar as palavras vizinhas, e fica fora da comparação do teste. No DOCX ele permanece.
- Sem Arial no computador, o editor de texto troca a fonte do DOCX por outra parecida.
- As edições não salvas só são percebidas na mesma aba, porque ficam em memória (módulo 5).
- Se o envio é recusado porque outra leitura está em andamento, o link "Acompanhar" abre essa leitura sem o caminho de volta: depois de confirmar, a pessoa fica na revisão.
- A leitura correta por um ATS de verdade não é testada: a conferência é a extração do texto.
