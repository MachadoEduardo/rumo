from docx import Document
from docx.document import Document as WordDocument
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls

from app.modules.resumes.documents import extract_text
from tests.test_ats_formatting import OLD_WORD_TEXT_BOX, TEXT_BOX, saved

COMPATIBILITY = "http://schemas.openxmlformats.org/markup-compatibility/2006"


def text_of(document: WordDocument) -> str:
    return extract_text(saved(document), "docx")


def add_to_body(document: WordDocument, xml: str) -> None:
    # The page settings must stay as the last element of the body.
    document.element.body.sectPr.addprevious(parse_xml(xml))


def test_text_box_is_read_after_the_paragraph_that_holds_it() -> None:
    document = Document()
    document.add_paragraph("Ana Souza")._p.append(parse_xml(TEXT_BOX))
    document.add_paragraph("Experiência")

    assert text_of(document) == "Ana Souza\nContato\nExperiência"


def test_text_box_saved_in_the_new_and_the_old_format_is_read_once() -> None:
    document = Document()
    document.add_paragraph("Ana Souza")._p.append(
        parse_xml(
            f'<w:r {nsdecls("w")}><mc:AlternateContent xmlns:mc="{COMPATIBILITY}">'
            f'<mc:Choice Requires="wps">{TEXT_BOX}</mc:Choice>'
            f"<mc:Fallback>{OLD_WORD_TEXT_BOX}</mc:Fallback>"
            "</mc:AlternateContent></w:r>"
        )
    )

    assert text_of(document) == "Ana Souza\nContato"


def test_text_box_of_an_old_word_file_is_read() -> None:
    document = Document()
    document.add_paragraph("Ana Souza")._p.append(parse_xml(OLD_WORD_TEXT_BOX))

    assert text_of(document) == "Ana Souza\nContato"


def test_table_inside_a_table_is_read() -> None:
    document = Document()
    cell = document.add_table(rows=1, cols=1).cell(0, 0)
    cell.text = "Ferramentas"
    inner_table = cell.add_table(rows=1, cols=2)
    inner_table.cell(0, 0).text = "Docker"
    inner_table.cell(0, 1).text = "Kubernetes"

    assert text_of(document) == "Ferramentas\nDocker | Kubernetes"


def test_merged_cells_are_read_once() -> None:
    document = Document()
    table = document.add_table(rows=3, cols=2)
    table.cell(0, 0).merge(table.cell(0, 1)).text = "Experiência"
    table.cell(1, 0).merge(table.cell(2, 0)).text = "Loja Exemplo"
    table.cell(1, 1).text = "Desenvolvedora"
    table.cell(2, 1).text = "Líder técnica"

    text = text_of(document)

    assert text.count("Experiência") == 1
    assert text.count("Loja Exemplo") == 1
    assert "Loja Exemplo | Desenvolvedora" in text
    assert "Líder técnica" in text


def test_fillable_fields_of_word_templates_are_read() -> None:
    document = Document()
    add_to_body(
        document,
        f"<w:sdt {nsdecls('w')}><w:sdtContent>"
        "<w:p><w:r><w:t>Resumo profissional</w:t></w:r></w:p>"
        "</w:sdtContent></w:sdt>",
    )
    add_to_body(
        document,
        f"<w:p {nsdecls('w')}><w:r><w:t>Cargo: </w:t></w:r><w:sdt><w:sdtContent>"
        "<w:r><w:t>Analista de Dados</w:t></w:r>"
        "</w:sdtContent></w:sdt></w:p>",
    )
    add_to_body(
        document,
        f"<w:tbl {nsdecls('w')}><w:sdt><w:sdtContent><w:sdt><w:sdtContent>"
        "<w:tr><w:tc><w:p><w:r><w:t>SQL</w:t></w:r></w:p></w:tc></w:tr>"
        "</w:sdtContent></w:sdt></w:sdtContent></w:sdt></w:tbl>",
    )

    assert text_of(document) == "Resumo profissional\nCargo: Analista de Dados\nSQL"


def test_tracked_changes_are_read_as_the_document_shows_them() -> None:
    document = Document()
    add_to_body(
        document,
        f"<w:p {nsdecls('w')}><w:r><w:t>Python</w:t></w:r>"
        '<w:ins w:id="1" w:author="Ana"><w:r><w:t> e Go</w:t></w:r></w:ins>'
        '<w:del w:id="2" w:author="Ana"><w:r><w:delText> e Perl</w:delText></w:r></w:del>'
        '<w:moveFrom w:id="3" w:author="Ana"><w:r><w:t> e Java</w:t></w:r></w:moveFrom></w:p>',
    )

    assert text_of(document) == "Python e Go"


def test_first_page_header_and_footer_are_read_around_the_body() -> None:
    document = Document()
    document.add_paragraph("Experiência")
    section = document.sections[0]
    section.different_first_page_header_footer = True
    section.first_page_header.paragraphs[0].text = "Ana Souza"
    section.header.paragraphs[0].text = "Página seguinte"
    section.footer.paragraphs[0].text = "ana@example.com"

    assert text_of(document) == "Ana Souza\nPágina seguinte\nExperiência\nana@example.com"


def test_header_shared_by_two_sections_is_read_once() -> None:
    document = Document()
    document.sections[0].header.paragraphs[0].text = "Ana Souza"
    document.add_paragraph("Experiência")
    document.add_section()
    document.add_paragraph("Formação")

    assert text_of(document) == "Ana Souza\nExperiência\nFormação"


def test_header_of_a_later_section_is_read() -> None:
    document = Document()
    document.add_paragraph("Experiência")
    later_header = document.add_section().header
    later_header.is_linked_to_previous = False
    later_header.paragraphs[0].text = "Certificações"

    assert "Certificações" in text_of(document)
