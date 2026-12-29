import sys
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from typing import Any

import pytest
from pypdf import PageObject, PdfReader

from app.modules.ats.content import build_ats_resume
from app.modules.ats.pdf_file import build_pdf
from tests.test_ats_content import FULL_RESUME, FULL_RESUME_LINES
from tests.test_extraction_checks import job, parsed_resume


def opened(**content: Any) -> PdfReader:
    return PdfReader(BytesIO(build_pdf(build_ats_resume(parsed_resume(**content)))))


def full_pdf() -> PdfReader:
    return PdfReader(BytesIO(build_pdf(build_ats_resume(FULL_RESUME))))


def lines_of(page: PageObject) -> list[str]:
    """The bullet is part of the text of a PDF, unlike in a Word file."""
    return [line.removeprefix("•").strip() for line in page.extract_text().splitlines()]


def text_of(pdf: PdfReader) -> str:
    """In a single line, because long texts wrap on the page."""
    return " ".join(line for page in pdf.pages for line in lines_of(page))


def test_text_follows_the_example_of_the_specification() -> None:
    pdf = full_pdf()

    assert text_of(pdf) == " ".join(FULL_RESUME_LINES)
    lines = lines_of(pdf.pages[0])
    for alone in (
        "Experiência Profissional",
        "Formação Acadêmica",
        "Desenvolvedora Backend (03/2022 – Atual)",
        "Loja Exemplo",
        "Criou a API de pedidos usada por três sistemas internos.",
        "Bacharelado em Ciência da Computação (2018 – 2022)",
    ):
        assert alone in lines


def test_letters_that_fonts_usually_join_come_out_whole() -> None:
    summary = "Eficiência, fluxo, profissional, afinidade, oficial e conflito."

    assert summary in text_of(opened(summary=summary))


def test_markup_is_written_and_nothing_is_opened(monkeypatch: pytest.MonkeyPatch) -> None:
    def fail(*_: Any, **__: Any) -> None:
        raise AssertionError("the file tried to open an image")

    monkeypatch.setattr("reportlab.lib.utils.open_for_read", fail)
    monkeypatch.setattr("reportlab.lib.utils.ImageReader.__init__", fail)
    markup = '<b>negrito</b> & &amp; <img src="http://example.com/x.png"/> <br/> a < b </para>'

    pdf = opened(
        personal_information={
            "name": markup,
            "email": markup,
            "phone": None,
            "location": None,
            "links": [],
        },
        summary=markup,
        experiences=[
            job("2022", None) | {"role": markup, "company": markup, "description": [markup]}
        ],
    )

    assert text_of(pdf).count(markup) == 6


def embedded_fonts(file: bytes) -> dict[str, bytes]:
    fonts = PdfReader(BytesIO(file)).pages[0]["/Resources"]["/Font"].values()
    return {
        font["/BaseFont"]: font["/FontDescriptor"]["/FontFile2"].get_data()
        for font in (reference.get_object() for reference in fonts)
        if "/FontDescriptor" in font
    }


def test_downloads_at_the_same_time_do_not_mix_their_fonts() -> None:
    resume = build_ats_resume(FULL_RESUME)
    alone = embedded_fonts(build_pdf(resume))
    normal_interval = sys.getswitchinterval()
    # Threads take turns far more often than usual, so that a mix shows up in a few files.
    sys.setswitchinterval(1e-6)
    try:
        with ThreadPoolExecutor(8) as threads:
            files = list(threads.map(build_pdf, [resume] * 24))
    finally:
        sys.setswitchinterval(normal_interval)

    assert all(embedded_fonts(file) == alone for file in files)


def test_text_longer_than_a_page_and_word_longer_than_a_line_are_complete() -> None:
    long_text = " ".join(f"palavra{number}" for number in range(1500))
    long_word = "https://example.com/" + "a" * 300
    pdf = opened(
        experiences=[job("2022", None) | {"description": [long_text, long_word]}],
    )

    text = text_of(pdf)
    assert long_text in text
    assert long_word in text.replace(" ", "")
