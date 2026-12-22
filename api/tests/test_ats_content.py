from typing import Any

import pytest

from app.modules.ats.content import build_ats_resume
from app.modules.ats.schemas import AtsEntry, AtsSection
from tests.test_extraction_checks import course, job, parsed_resume, project

# The example of the specification, with the items out of order.
FULL_RESUME = parsed_resume(
    personal_information={
        "name": "Ana Souza",
        "email": "ana.souza@example.com",
        "phone": "(81) 90000-0000",
        "location": "Recife, PE",
        "links": ["https://linkedin.com/in/ana-exemplo"],
    },
    summary="Desenvolvedora backend com quatro anos de experiência em APIs e dados.",
    experiences=[
        {
            "company": "Empresa Fictícia",
            "role": "Estagiária de Desenvolvimento",
            "start_date": "2021-01",
            "end_date": "2022-02",
            "description": ["Automatizou a conferência diária de cadastros."],
        },
        {
            "company": "Loja Exemplo",
            "role": "Desenvolvedora Backend",
            "start_date": "2022-03",
            "end_date": None,
            "description": [
                "Criou a API de pedidos usada por três sistemas internos.",
                "Reduziu o tempo de geração dos relatórios de vendas.",
            ],
        },
    ],
    projects=[
        {
            "name": "Agenda Aberta",
            "description": ["Aplicação web para marcar consultas."],
            "technologies": ["TypeScript", "Next.js"],
            "link": "https://github.com/ana-exemplo/agenda",
        }
    ],
    education=[
        {
            "institution": "Universidade Exemplo",
            "course": "Bacharelado em Ciência da Computação",
            "level": "undergraduate",
            "start_date": "2018",
            "end_date": "2022",
        }
    ],
    skills=[
        {"name": "Python", "category": "technical"},
        {"name": "Comunicação", "category": "behavioral"},
        {"name": "FastAPI", "category": "technical"},
        {"name": "Organização", "category": "behavioral"},
    ],
    languages=[{"name": "Inglês", "level": "advanced"}, {"name": "Espanhol", "level": None}],
    certifications=[
        {"name": "Fundamentos de Nuvem", "issuer": "Instituto Exemplo", "year": 2023},
        {"name": "Scrum", "issuer": None, "year": None},
    ],
)

# The text of the files, line by line.
FULL_RESUME_LINES = [
    "Ana Souza",
    "Recife, PE | (81) 90000-0000 | ana.souza@example.com | https://linkedin.com/in/ana-exemplo",
    "Resumo Profissional",
    "Desenvolvedora backend com quatro anos de experiência em APIs e dados.",
    "Habilidades",
    "Técnicas: Python, FastAPI",
    "Comportamentais: Comunicação, Organização",
    "Experiência Profissional",
    "Desenvolvedora Backend (03/2022 – Atual)",
    "Loja Exemplo",
    "Criou a API de pedidos usada por três sistemas internos.",
    "Reduziu o tempo de geração dos relatórios de vendas.",
    "Estagiária de Desenvolvimento (01/2021 – 02/2022)",
    "Empresa Fictícia",
    "Automatizou a conferência diária de cadastros.",
    "Projetos",
    "Agenda Aberta",
    "Aplicação web para marcar consultas.",
    "Tecnologias: TypeScript, Next.js",
    "https://github.com/ana-exemplo/agenda",
    "Formação Acadêmica",
    "Bacharelado em Ciência da Computação (2018 – 2022)",
    "Universidade Exemplo",
    "Certificações",
    "Fundamentos de Nuvem – Instituto Exemplo (2023)",
    "Scrum",
    "Idiomas",
    "Inglês: avançado",
    "Espanhol",
]


def sections_of(**content: Any) -> list[AtsSection]:
    return build_ats_resume(parsed_resume(**content)).sections


def test_letter_and_accent_written_apart_become_one_character() -> None:
    """Texts copied from some PDFs come like this, and the fonts misplace the accent."""
    [section] = sections_of(summary="Estagia\u0301ria em operac\u0327o\u0303es")

    assert section.entries[0].paragraphs == ["Estagi\u00e1ria em opera\u00e7\u00f5es"]


def test_full_resume_follows_the_example_of_the_specification() -> None:
    resume = build_ats_resume(FULL_RESUME)

    assert resume.name == "Ana Souza"
    assert resume.contact == [
        "Recife, PE",
        "(81) 90000-0000",
        "ana.souza@example.com",
        "https://linkedin.com/in/ana-exemplo",
    ]
    assert resume.missing_contact == []
    assert resume.sections == [
        AtsSection(
            title="Resumo Profissional",
            entries=[
                AtsEntry(
                    paragraphs=[
                        "Desenvolvedora backend com quatro anos de experiência em APIs e dados."
                    ]
                )
            ],
        ),
        AtsSection(
            title="Habilidades",
            entries=[
                AtsEntry(
                    paragraphs=[
                        "Técnicas: Python, FastAPI",
                        "Comportamentais: Comunicação, Organização",
                    ]
                )
            ],
        ),
        AtsSection(
            title="Experiência Profissional",
            entries=[
                AtsEntry(
                    title="Desenvolvedora Backend",
                    subtitle="Loja Exemplo",
                    period="03/2022 – Atual",
                    bullets=[
                        "Criou a API de pedidos usada por três sistemas internos.",
                        "Reduziu o tempo de geração dos relatórios de vendas.",
                    ],
                ),
                AtsEntry(
                    title="Estagiária de Desenvolvimento",
                    subtitle="Empresa Fictícia",
                    period="01/2021 – 02/2022",
                    bullets=["Automatizou a conferência diária de cadastros."],
                ),
            ],
        ),
        AtsSection(
            title="Projetos",
            entries=[
                AtsEntry(
                    title="Agenda Aberta",
                    bullets=["Aplicação web para marcar consultas."],
                    paragraphs=[
                        "Tecnologias: TypeScript, Next.js",
                        "https://github.com/ana-exemplo/agenda",
                    ],
                )
            ],
        ),
        AtsSection(
            title="Formação Acadêmica",
            entries=[
                AtsEntry(
                    title="Bacharelado em Ciência da Computação",
                    subtitle="Universidade Exemplo",
                    period="2018 – 2022",
                )
            ],
        ),
        AtsSection(
            title="Certificações",
            entries=[
                AtsEntry(paragraphs=["Fundamentos de Nuvem – Instituto Exemplo (2023)", "Scrum"])
            ],
        ),
        AtsSection(
            title="Idiomas", entries=[AtsEntry(paragraphs=["Inglês: avançado", "Espanhol"])]
        ),
    ]


def test_projects_take_the_place_of_a_missing_experience() -> None:
    content = FULL_RESUME.model_dump() | {"experiences": []}

    titles = [section.title for section in sections_of(**content)]

    assert titles == [
        "Resumo Profissional",
        "Habilidades",
        "Projetos",
        "Formação Acadêmica",
        "Certificações",
        "Idiomas",
    ]


def test_empty_resume_has_no_sections() -> None:
    assert sections_of(summary="  ") == []


def test_skill_line_without_skills_does_not_appear() -> None:
    [section] = sections_of(skills=[{"name": "Comunicação", "category": "behavioral"}])

    assert section.entries[0].paragraphs == ["Comportamentais: Comunicação"]


def test_each_line_of_the_summary_is_a_paragraph() -> None:
    [section] = sections_of(summary="Primeira linha.\n\nSegunda linha.")

    assert section.entries[0].paragraphs == ["Primeira linha.", "Segunda linha."]


def test_missing_contact_lists_only_name_phone_and_email() -> None:
    contact = {"name": " ", "email": None, "phone": "", "location": None, "links": []}

    resume = build_ats_resume(parsed_resume(personal_information=contact))

    assert (resume.name, resume.contact) == (None, [])
    assert resume.missing_contact == ["name", "phone", "email"]


# In each list, the first dates belong to the item that must come first.
ORDERED_DATES = [
    pytest.param([("2020", None), ("2021-01", "2025-12")], id="ongoing before finished"),
    pytest.param([("2023-05", None), ("2023", None)], id="ongoing by the latest start"),
    pytest.param([("2018", "2024-03"), ("2022", "2024-02")], id="latest end"),
    pytest.param([("2018", "2023"), ("2022", "2023-11")], id="year as end counts as December"),
    pytest.param([("2020-02", "2023"), ("2020", "2023")], id="year as start counts as January"),
    pytest.param([("2020", "2023"), (None, "2023")], id="same end, unknown start last"),
    pytest.param([(None, "2010"), (None, None)], id="no dates last"),
]


@pytest.mark.parametrize("dates", ORDERED_DATES)
@pytest.mark.parametrize(("section", "item"), [("experiences", job), ("education", course)])
def test_experience_and_education_order(section: str, item: Any, dates: list[Any]) -> None:
    first, second = (item(*period) for period in dates)
    name = "role" if section == "experiences" else "course"
    first[name], second[name] = "Bacharelado A", "Bacharelado B"

    [ordered] = sections_of(**{section: [second, first]})

    assert [entry.title for entry in ordered.entries] == ["Bacharelado A", "Bacharelado B"]


def test_full_tie_keeps_the_order_of_the_review() -> None:
    names = ["Primeiro", "Segundo", "Terceiro"]
    jobs = [job("2020", "2021") | {"role": name} for name in names]

    [section] = sections_of(experiences=jobs)

    assert [entry.title for entry in section.entries] == names


@pytest.mark.parametrize(
    ("start", "end", "expected"),
    [
        ("2022-03", "2024-05", "03/2022 – 05/2024"),
        ("2022", "2024-05", "2022 – 05/2024"),
        (None, "2024-05", "05/2024"),
        (None, None, None),
    ],
)
def test_period(start: str | None, end: str | None, expected: str | None) -> None:
    [experience] = sections_of(experiences=[job(start, end)])
    [education] = sections_of(education=[course(start, end)])

    assert experience.entries[0].period == expected
    assert education.entries[0].period == expected


def test_period_of_what_has_not_ended() -> None:
    [experience] = sections_of(experiences=[job("2022-03", None)])
    [education] = sections_of(education=[course("2023", None)])

    assert experience.entries[0].period == "03/2022 – Atual"
    assert education.entries[0].period == "2023 – Em andamento"


@pytest.mark.parametrize(
    ("level", "name", "expected"),
    [
        ("undergraduate", "Sistemas de Informação", "Sistemas de Informação – Graduação"),
        ("undergraduate", "Licenciatura em Letras", "Licenciatura em Letras"),
        ("undergraduate", "TECNÓLOGO EM REDES", "TECNÓLOGO EM REDES"),
        ("technical", "Tecnico em Informática", "Tecnico em Informática"),
        ("technical", "Informática", "Informática – Técnico"),
        ("high_school", "Ensino médio completo", "Ensino médio completo"),
        ("postgraduate", "MBA em Gestão", "MBA em Gestão"),
        ("postgraduate", "Samba e Cultura", "Samba e Cultura – Pós-graduação"),
        ("masters", "Física, segundo semestre", "Física, segundo semestre – Mestrado"),
        ("masters", "Mestrado em Física", "Mestrado em Física"),
        ("doctorate", "Física", "Física – Doutorado"),
        ("other", "Curso livre de Fotografia", "Curso livre de Fotografia"),
    ],
)
def test_education_level_appears_only_when_the_course_does_not_say_it(
    level: str, name: str, expected: str
) -> None:
    [section] = sections_of(education=[course("2018", "2022") | {"level": level, "course": name}])

    assert section.entries[0].title == expected


def test_project_without_technologies_or_link_has_no_paragraphs() -> None:
    [section] = sections_of(projects=[project() | {"technologies": []}])

    assert section.entries[0].paragraphs == []


def test_item_without_any_text_does_not_appear() -> None:
    blank = job(None, None) | {"role": " ", "company": "", "description": []}

    assert sections_of(experiences=[blank]) == []
    assert len(sections_of(experiences=[blank, job("2022", None)])[0].entries) == 1
