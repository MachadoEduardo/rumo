# 03 — Pipeline de LLM com verificação

## Modelo

Agentes especializados, chamados por um orquestrador central (D-003). Aqui, "agente" é um passo que chama o modelo com prompt e contrato próprios, sem ferramentas nem liberdade para agir por conta própria. O orquestrador é escrito à mão (D-011) e é uma função pequena, `run_checked`: chama o agente, checa a resposta em código e, se houver problemas, chama mais uma vez. A ordem dos passos é fixa em cada fluxo, porque toda análise precisa das mesmas etapas e cada uma usa o resultado da anterior: deixar o modelo escolher o próximo passo só traria custo e variação.

## Agentes

| Agente | Entrada | Saída | Fase |
|---|---|---|---|
| Resume Parser | Documento do currículo | Currículo estruturado | MVP 1 |
| Job Analyst | Texto da vaga | Requisitos estruturados (tipo, categoria) | MVP 1 |
| Matching Agent | Currículo confirmado + requisitos | Classificação de cada requisito com evidência | MVP 1 |
| Career Analyst | Currículo ou perfil | Diagnóstico geral | MVP 2 |
| Resume Optimizer | Currículo + vaga | Nova versão adaptada | MVP 2 |
| Learning Advisor | Perfil + objetivo + gaps | Trilha recomendada | Carreira |

O Quality Validator do MVP 1 não é um agente: são checagens em código, que devolvem a lista de problemas ([abaixo](#quality-validator-d-018-d-022)).

## Fluxos do MVP 1

| Fluxo | Passos |
|---|---|
| Importar currículo | Parser, depois Validator |
| Analisar vaga | Job Analyst, depois Validator |
| Compatibilidade currículo × vaga | Job Analyst (se a vaga ainda não foi analisada), Matching, Validator, cálculo do score |

Cada fluxo só chama os agentes de que precisa, o que reduz o consumo do plano gratuito.

## Contratos

- Toda entrada e saída de agente é um schema Pydantic (`contract.py`), e a resposta do LLM é validada contra ele.
- Uma resposta fora do schema conta como falha do passo e usa as tentativas da execução (D-074). O Validator corrige o conteúdo, não o formato.
- Cada passo é registrado (entrada, saída, modelo, duração, tokens) para depuração e avaliação.

Exemplo simplificado da saída do Resume Parser:

```json
{
  "personal_information": { "name": "Maria Souza", "email": "maria@example.com" },
  "experiences": [
    {
      "company": "Empresa A",
      "role": "Backend Developer",
      "start_date": "2023-01",
      "end_date": null,
      "description": ["Desenvolvimento de APIs REST"]
    }
  ],
  "skills": [
    { "name": "Python", "category": "technical", "evidence": "experience" },
    { "name": "Docker", "category": "technical", "evidence": "explicitly_listed" }
  ],
  "education": [],
  "certifications": [],
  "extraction_warnings": []
}
```

## Leitura de documentos (D-026)

O produto usa a A. O módulo Avaliação compara as duas e adota a B se ela ler melhor (D-089, D-176):

| Abordagem | Como funciona | Expectativa |
|---|---|---|
| A. Texto + LLM | Biblioteca Python extrai o texto e o LLM estrutura | Menos tokens; pode perder colunas e tabelas |
| B. Documento direto | O arquivo é enviado ao modelo, que lê texto e layout | Melhor em layouts complexos e em arquivos escaneados; gasta mais tokens e só vale para PDF |

## Score de compatibilidade (D-017, D-021)

1. O Job Analyst estrutura cada requisito com **tipo** (`required`, `preferred`) e **categoria** (`technical`, `experience`, `education`, `language`, `behavioral`, `availability`). Também extrai o cargo e a empresa. Salário e benefícios são ignorados (D-105).
2. O Matching Agent classifica cada requisito como `meets`, `partial`, `missing` ou `not_assessable`, **citando a evidência**. `not_assessable` só vale para requisitos comportamentais e de disponibilidade, nunca para técnicos, de formação ou de idioma (D-101).
   - Competência só listada, sem experiência nem projeto que mostre o uso, é `partial` (D-106).
   - Em requisito de tempo, o LLM aponta as experiências que contam (projetos não têm datas, D-135), e o código soma os períodos sem contar sobreposições: `meets` com o tempo pedido, `partial` a partir da metade, `missing` abaixo disso (D-107).
3. O código calcula o score. O LLM nunca gera o número final.

```
score = 100 × soma(peso_tipo × valor_classificação) / soma(peso_tipo)
peso_tipo: required = 1, preferred = 0.5
valor_classificação: meets = 1, partial = 0.5, missing = 0
```

Requisitos `not_assessable` ficam fora das duas somas e aparecem à parte no resultado.

Os pesos são constantes em `scoring.py` e serão calibrados com o conjunto de avaliação. Peso por categoria só entra se a avaliação justificar (D-108).

Faixas: 75 ou mais é boa, de 50 a 74 é média, abaixo de 50 é baixa. Obrigatório ausente não limita a nota, mas aparece ao lado dela (D-109).

## Fonte da análise e resposta às lacunas (D-099)

- A análise currículo × vaga usa só o conteúdo confirmado do **currículo selecionado**.
- Em cada lacuna, a pessoa responde "Tenho, mas não está no currículo", "Não tenho" ou "Está no currículo". A última contesta a análise e pode virar caso de avaliação. Nenhuma resposta muda a nota (D-111).
- As respostas alimentam a otimização do currículo (MVP 2) e, depois, o perfil profissional (fase de carreira).

## Quality Validator (D-018, D-022)

1. **Checagens determinísticas primeiro:** schema válido, datas coerentes, evidência citada existe no texto de origem.
2. **Checagem com LLM** fica fora do MVP 1, a menos que a avaliação mostre erros que o código não pega (D-138).
3. Se reprovar, o agente é executado **uma única vez** de novo, recebendo o motivo.
4. Se reprovar de novo, o resultado é entregue **marcado como incerto**, com os avisos visíveis na interface. "Incerto" significa só isto: o Rumo não conseguiu confirmar a própria análise. Currículo pouco claro é `partial` (D-110).

## Migração para framework (D-016)

Um framework como o LangGraph só substitui o orquestrador próprio se trouxer ganho real (por exemplo, ciclos complexos ou pausa e retomada de execuções) e depois que a implementação própria estiver bem entendida.
