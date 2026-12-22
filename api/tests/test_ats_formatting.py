from io import BytesIO

import pytest
from docx import Document
from docx.document import Document as WordDocument
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls, qn

from app.modules.ats.formatting import find_formatting_issues
from tests.test_resume_documents import sample

WORDPROCESSING_SHAPE = "http://schemas.microsoft.com/office/word/2010/wordprocessingShape"
TEXT_BOX = (
    f'<w:r {nsdecls("w")}><w:drawing><wps:txbx xmlns:wps="{WORDPROCESSING_SHAPE}">'
    "<w:txbxContent><w:p><w:r><w:t>Contato</w:t></w:r></w:p></w:txbxContent>"
    "</wps:txbx></w:drawing></w:r>"
)
OLD_WORD_TEXT_BOX = (
    f'<w:r {nsdecls("w")}><w:pict><v:shape xmlns:v="urn:schemas-microsoft-com:vml"><v:textbox>'
    "<w:txbxContent><w:p><w:r><w:t>Contato</w:t></w:r></w:p></w:txbxContent>"
    "</v:textbox></v:shape></w:pict></w:r>"
)
EQUAL_COLUMNS = f'<w:cols {nsdecls("w")} w:num="2" w:space="720"/>'
UNEQUAL_COLUMNS = (
    f'<w:cols {nsdecls("w")} w:equalWidth="0">'
    '<w:col w:w="2640" w:space="720"/><w:col w:w="6000"/></w:cols>'
)
ONE_COLUMN = f'<w:cols {nsdecls("w")} w:num="1" w:space="720"/>'


def resume_document() -> WordDocument:
    document = Document()
    document.add_heading("Experiência")
    document.add_paragraph("Desenvolvedora na Loja Exemplo")
    return document


def set_columns(document: WordDocument, columns: str, section: int = 0) -> None:
    page_settings = document.sections[section]._sectPr
    page_settings.replace(page_settings.find(qn("w:cols")), parse_xml(columns))


def saved(document: WordDocument) -> bytes:
    file = BytesIO()
    document.save(file)
    return file.getvalue()


def test_simple_docx_has_no_issues() -> None:
    document = resume_document()
    set_columns(document, ONE_COLUMN)

    assert find_formatting_issues(saved(document)) == []


def test_table_is_found() -> None:
    assert find_formatting_issues(sample("word.docx")) == ["tables"]


@pytest.mark.parametrize("columns", [EQUAL_COLUMNS, UNEQUAL_COLUMNS])
def test_columns_are_found(columns: str) -> None:
    document = resume_document()
    set_columns(document, columns)

    assert find_formatting_issues(saved(document)) == ["columns"]


def test_columns_in_only_part_of_the_document_are_found() -> None:
    document = resume_document()
    set_columns(document, EQUAL_COLUMNS)
    document.add_section()
    set_columns(document, ONE_COLUMN, section=1)

    assert find_formatting_issues(saved(document)) == ["columns"]


def test_columns_kept_only_in_the_history_of_changes_do_not_count() -> None:
    document = resume_document()
    set_columns(document, ONE_COLUMN)
    old_settings = f"<w:sectPr>{EQUAL_COLUMNS}</w:sectPr>"
    change = (
        f'<w:sectPrChange {nsdecls("w")} w:id="1" w:author="Ana">{old_settings}</w:sectPrChange>'
    )
    document.sections[0]._sectPr.append(parse_xml(change))

    assert find_formatting_issues(saved(document)) == []


@pytest.mark.parametrize("text_box", [TEXT_BOX, OLD_WORD_TEXT_BOX])
def test_text_box_is_found(text_box: str) -> None:
    document = resume_document()
    document.paragraphs[0]._p.append(parse_xml(text_box))

    assert find_formatting_issues(saved(document)) == ["text_boxes"]


def test_text_box_in_the_page_header_is_found() -> None:
    document = resume_document()
    document.sections[0].header.paragraphs[0]._p.append(parse_xml(TEXT_BOX))

    assert find_formatting_issues(saved(document)) == ["text_boxes"]


def test_everything_found_comes_once_and_in_a_fixed_order() -> None:
    document = resume_document()
    document.paragraphs[0]._p.append(parse_xml(TEXT_BOX))
    set_columns(document, EQUAL_COLUMNS)
    document.add_table(rows=1, cols=2)
    document.add_table(rows=1, cols=2)

    assert find_formatting_issues(saved(document)) == ["tables", "columns", "text_boxes"]
