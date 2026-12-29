from io import BytesIO

from docx import Document
from docx.document import Document as WordDocument

from app.modules.ats.content import build_ats_resume
from app.modules.ats.docx_file import build_docx
from tests.test_ats_content import FULL_RESUME, FULL_RESUME_LINES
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
    assert lines_of(full_document()) == FULL_RESUME_LINES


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
