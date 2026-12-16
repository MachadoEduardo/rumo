# 08 — Currículo ATS

Status: a especificar. Este documento guarda o que já foi decidido (D-119, D-125 a D-128, D-146, D-147).

## Objetivo

Quem tem um currículo mal formatado baixa uma versão simples e estruturada, que os sistemas de triagem (ATS, Applicant Tracking System) conseguem ler sem perder dados. O arquivo original continua guardado como foi enviado.

Fora do escopo: reescrever textos e aproximar o currículo das palavras-chave da vaga. Isso é da otimização (MVP 2).

## Regras do formato

1. Texto selecionável, em uma coluna, com margens de cerca de 2,5 cm e espaçamento simples ou 1,15.
2. Fonte Arial, Calibri ou Times New Roman: 10 a 12 pt no corpo e 14 a 16 pt nos títulos.
3. Sem tabelas, colunas, caixas de texto, ícones, gráficos ou barras de habilidade, e nada importante em cabeçalho ou rodapé.
4. Ordem das seções: contato (nome, cidade e estado, telefone, e-mail, LinkedIn), resumo, experiência, projetos, formação, certificações, habilidades e idiomas. Sem experiência, projetos ocupa o lugar dela. Seção vazia não aparece.
5. Títulos tradicionais: "Experiência Profissional", "Formação Acadêmica", "Habilidades".
6. Experiência e formação da mais recente para a mais antiga.
7. Só entram dados confirmados pela pessoa. Nada é inventado para preencher uma seção.
8. Conferência: o texto extraído do arquivo gerado precisa sair completo e na ordem.

## Entrega

- DOCX e PDF, gerados na hora a partir dos dados confirmados mais recentes.
- Tela própria, "Currículo ATS" (`/ats`), com item no menu (D-147). A lista de Currículos, a página de cada currículo e o resultado da análise levam até ela com o currículo já escolhido.
- Aviso de formatação só para o que o código detecta com segurança, começando pelo DOCX: tabelas, colunas e caixas de texto. Sem "nota ATS".

A interface fala em facilitar a leitura pelos sistemas de triagem, sem prometer aprovação.

## Entrada e jornada (D-146, D-147)

1. A tela lista os currículos confirmados. Um enviado ali segue o caminho normal do módulo 5 (leitura e revisão) e volta a esta tela quando for confirmado, porque só dados confirmados entram no arquivo (regra 7).
2. Editar os dados é a revisão do módulo 5, aberta a partir desta tela. Ao salvar, a pessoa volta à versão ATS com a prévia atualizada.
3. A pessoa gera a versão ATS, vê a prévia e baixa em DOCX ou PDF.
4. No fim, "Analisar uma vaga" abre a Nova análise com esse currículo escolhido, como a barra depois de confirmar o currículo ([módulo 6](06-vagas-e-matching.md#depois-de-confirmar-o-currículo)). É um atalho: nenhuma vaga é pedida para gerar o arquivo.

## Questões em aberto

- Biblioteca que gera o PDF. O DOCX pode usar o `python-docx`, que já é dependência.
