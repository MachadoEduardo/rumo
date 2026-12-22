from io import BytesIO
from zipfile import ZipFile

from docx import Document
from docx.document import Document as WordDocument
from docx.shared import Pt, RGBColor

from app.modules.ats.content import build_ats_resume
from app.modules.ats.docx_file import build_docx
from tests.test_ats_content import FULL_RESUME
from tests.test_extraction_checks import job, parsed_resume


def docx_bytes(**content: object) -> bytes:
    return build_docx(build_ats_resume(parsed_resume(**content)))


def opened(file: bytes) -> WordDocument:
    return Document(BytesIO(file))


def lines_of(document: WordDocument) -> list[str]:
    return [paragraph.text for paragraph in document.paragraphs]


def full_document() -> WordDocument:
    return opened(build_docx(build_ats_resume(FULL_RESUME)))


def test_text_follows_the_example_of_the_specification() -> None:
    assert lines_of(full_document()) == [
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


def test_titles_and_activities_use_the_styles_of_word() -> None:
    styles = {paragraph.text: paragraph.style.name for paragraph in full_document().paragraphs}

    assert styles["Ana Souza"] == "Title"
    assert styles["Experiência Profissional"] == "Heading 1"
    assert styles["Criou a API de pedidos usada por três sistemas internos."] == "List Bullet"
    assert styles["Loja Exemplo"] == "Normal"


def test_page_is_a4_with_one_column_and_nothing_outside_the_body() -> None:
    document = full_document()
    section = document.sections[0]
    # Word measures in twentieths of a point, so the centimeters come back slightly rounded.
    page = (section.page_width, section.page_height)
    margins = (section.top_margin, section.bottom_margin, section.left_margin, section.right_margin)
    assert [round(size.cm, 1) for size in page] == [21.0, 29.7]
    assert [round(size.cm, 1) for size in margins] == [2.5] * 4

    xml = document.element.xml
    for forbidden in ("<w:tbl>", "<w:txbxContent", "<w:drawing", "<w:pict", "<w:tab/>", "w:num="):
        assert forbidden not in xml
    assert "headerReference" not in xml
    assert "footerReference" not in xml


def test_fonts_sizes_and_color() -> None:
    styles = full_document().styles
    navy = RGBColor(0x0B, 0x1B, 0x5C)

    sizes = {name: styles[name].font.size for name in ("Normal", "Title", "Heading 1")}
    assert sizes == {"Normal": Pt(11), "Title": Pt(16), "Heading 1": Pt(14)}
    for name in ("Title", "Heading 1"):
        font = styles[name].font
        assert (font.bold, font.color.rgb, font.color.theme_color) == (True, navy, None)
    for name in ("Normal", "Title", "Heading 1"):
        assert styles[name].font.name == "Arial"
        # Word prefers the font of the theme when a style names both.
        assert "Theme=" not in styles[name].element.rPr.rFonts.xml.split("<w:rFonts")[1]
    assert 1 <= styles["Normal"].paragraph_format.line_spacing <= 1.15


def test_only_section_titles_have_a_line_below() -> None:
    styles = full_document().styles

    assert "<w:pBdr>" in styles["Heading 1"].element.xml
    assert "<w:pBdr>" not in styles["Title"].element.xml


def test_titles_stay_with_what_comes_next() -> None:
    document = full_document()
    kept = [p.text for p in document.paragraphs if p.paragraph_format.keep_with_next]

    assert document.styles["Heading 1"].paragraph_format.keep_with_next
    assert kept == [
        "Desenvolvedora Backend (03/2022 – Atual)",
        "Loja Exemplo",
        "Estagiária de Desenvolvimento (01/2021 – 02/2022)",
        "Empresa Fictícia",
        "Agenda Aberta",
        "Bacharelado em Ciência da Computação (2018 – 2022)",
    ]


def test_markup_and_control_characters_do_not_break_the_file() -> None:
    document = opened(
        docx_bytes(
            summary='Uso <b>negrito</b> & <img src="http://example.com/x.png">',
            experiences=[
                job("2022", None)
                | {"role": "Dev\x00 \x0bBackend", "description": ["Linha\x07 um\nlinha\x1f\tdois"]}
            ],
        )
    )

    lines = lines_of(document)
    assert 'Uso <b>negrito</b> & <img src="http://example.com/x.png">' in lines
    assert "Dev Backend (2022 – Atual)" in lines
    assert "Linha um linha dois" in lines


def test_file_does_not_carry_the_author_of_the_template() -> None:
    properties = full_document().core_properties

    assert (properties.author, properties.comments) == ("", "")


def test_long_resume_is_complete_and_small() -> None:
    activities = [f"Atividade {number} de eficiência e fluxo." for number in range(400)]
    file = docx_bytes(experiences=[job("2022", None) | {"description": activities}])

    assert [line for line in lines_of(opened(file)) if line.startswith("Atividade")] == activities
    assert len(file) < 2_500_000
    assert ZipFile(BytesIO(file)).testzip() is None
