from io import BytesIO

import pytest
from docx import Document
from docx.document import Document as WordDocument
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls, qn

from app.modules.ats.formatting import find_formatting_issues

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


@pytest.mark.parametrize("columns", [EQUAL_COLUMNS, UNEQUAL_COLUMNS])
def test_columns_are_found(columns: str) -> None:
    document = resume_document()
    set_columns(document, columns)

    assert find_formatting_issues(saved(document)) == ["columns"]


@pytest.mark.parametrize("text_box", [TEXT_BOX, OLD_WORD_TEXT_BOX])
def test_text_box_is_found(text_box: str) -> None:
    document = resume_document()
    document.paragraphs[0]._p.append(parse_xml(text_box))

    assert find_formatting_issues(saved(document)) == ["text_boxes"]
