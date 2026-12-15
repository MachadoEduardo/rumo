from io import BytesIO
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

import pytest
from pypdf import PdfWriter

from app.modules.resumes.documents import (
    MAX_FILE_SIZE,
    MAX_PDF_PAGES,
    MAX_UNZIPPED_SIZE,
    RejectedFileError,
    check_file,
    extract_text,
)

RESUMES_DIR = Path(__file__).parent / "fixtures" / "resumes"


def sample(name: str) -> bytes:
    return (RESUMES_DIR / name).read_bytes()


def blank_pdf(pages: int, password: str | None = None) -> bytes:
    writer = PdfWriter()
    for _ in range(pages):
        writer.add_blank_page(width=595, height=842)
    if password:
        writer.encrypt(password, algorithm="RC4-128")
    output = BytesIO()
    writer.write(output)
    return output.getvalue()


def zip_with(entry: str, content: bytes) -> bytes:
    output = BytesIO()
    with ZipFile(output, "w", ZIP_DEFLATED) as package:
        package.writestr(entry, content)
    return output.getvalue()


@pytest.mark.parametrize(
    ("name", "file_type"),
    [("one_column.pdf", "pdf"), ("two_columns.pdf", "pdf"), ("word.docx", "docx")],
)
def test_type_comes_from_the_content(name: str, file_type: str) -> None:
    assert check_file(sample(name)) == file_type


def test_pdf_at_the_page_limit_is_accepted() -> None:
    assert check_file(blank_pdf(MAX_PDF_PAGES)) == "pdf"


@pytest.mark.parametrize(
    ("content", "code"),
    [
        (b"%PDF-" + b"0" * MAX_FILE_SIZE, "file_too_large"),
        (b"", "unsupported_file_type"),
        (b"MZ\x90\x00 a program renamed to resume.pdf", "unsupported_file_type"),
        (zip_with("xl/workbook.xml", b"a spreadsheet"), "unsupported_file_type"),
        (blank_pdf(MAX_PDF_PAGES + 1), "too_many_pages"),
        (blank_pdf(1, password="secret"), "unreadable_file"),
        (b"%PDF-1.7 cut short", "unreadable_file"),
        (sample("word.docx")[:2000], "unreadable_file"),
        (zip_with("word/document.xml", b"not xml"), "unreadable_file"),
        (zip_with("word/document.xml", bytes(MAX_UNZIPPED_SIZE + 1)), "unreadable_file"),
    ],
    ids=[
        "too large",
        "empty",
        "program",
        "spreadsheet",
        "six pages",
        "password",
        "damaged pdf",
        "damaged docx",
        "docx without a document",
        "zip bomb",
    ],
)
def test_file_is_rejected_with_the_reason(content: bytes, code: str) -> None:
    with pytest.raises(RejectedFileError) as rejected:
        check_file(content)

    assert rejected.value.code == code


def test_text_of_a_two_column_pdf_keeps_each_column_together() -> None:
    text = extract_text(sample("two_columns.pdf"), "pdf")

    assert "SQL\nPower BI\nPython\nExcel" in text
    assert "Analista de Dados, Rede Mercado Fictício\nJaneiro de 2021 até hoje" in text


def test_text_of_a_docx_includes_the_page_header_and_tables() -> None:
    text = extract_text(sample("word.docx"), "docx")

    assert text.startswith("Lívia Sampaio | livia.sampaio@example.com")
    assert "Construí 5 páginas em React" in text
    assert "Técnicas | React, TypeScript, CSS, Git" in text


def test_scanned_pdf_has_no_text() -> None:
    assert extract_text(sample("scanned.pdf"), "pdf") == ""
