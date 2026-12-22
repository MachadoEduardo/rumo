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

SECTION_TITLES = ["Resumo Profissional", "Experiência Profissional"]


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


def test_page_is_a4_with_the_left_margin_of_the_specification() -> None:
    page = full_pdf().pages[0]
    points_per_cm = 72 / 2.54
    starts: list[float] = []

    def note_start(text: str, position: list[float], *_: Any) -> None:
        if text.strip():
            starts.append(position[4])

    page.extract_text(visitor_text=note_start)

    size = (page.mediabox.width, page.mediabox.height)
    assert [round(float(side) / points_per_cm, 1) for side in size] == [21.0, 29.7]
    assert round(min(starts) / points_per_cm, 1) == 2.5


def test_every_text_uses_a_liberation_font_that_is_inside_the_file() -> None:
    used = {}

    def note_font(text: str, _: Any, __: Any, font: dict[str, Any] | None, ___: Any) -> None:
        if text.strip() and font:
            used[font["/BaseFont"].split("+")[-1]] = font

    full_pdf().pages[0].extract_text(visitor_text=note_font)

    assert set(used) == {"LiberationSans", "LiberationSans-Bold"}
    for font in used.values():
        assert "/FontFile2" in font["/FontDescriptor"]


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


def test_character_missing_from_the_font_becomes_a_space() -> None:
    text = text_of(opened(summary="Python\U0001f680Docker e 漢字 fim"))

    assert "Python Docker e fim" in text


def test_long_resume_is_complete_and_small() -> None:
    activities = [f"Atividade {number} de eficiência e fluxo." for number in range(400)]
    file = build_pdf(
        build_ats_resume(
            parsed_resume(experiences=[job("2022", None) | {"description": activities}])
        )
    )

    pdf = PdfReader(BytesIO(file))
    lines = [line for page in pdf.pages for line in lines_of(page)]
    assert [line for line in lines if line.startswith("Atividade")] == activities
    assert len(pdf.pages) > 1
    assert len(file) < 2_500_000


@pytest.mark.parametrize("summary_lines", range(30, 48))
def test_title_never_ends_a_page_alone(summary_lines: int) -> None:
    """Each case pushes the titles one line further down, until they cross the end of the page."""
    pdf = opened(
        summary="\n".join(f"Linha {number}." for number in range(summary_lines)),
        experiences=[
            job("2022", None)
            | {"role": "Cargo", "company": "Empresa", "description": ["Atividade."]}
        ],
    )

    for page in pdf.pages:
        last_line = [line for line in lines_of(page) if line][-1]
        assert last_line not in [*SECTION_TITLES, "Cargo (2022 – Atual)", "Empresa"]


def test_cases_above_cross_the_end_of_the_page() -> None:
    """Otherwise they would pass without testing anything."""
    pages = []
    for summary_lines in (30, 47):
        pdf = opened(
            summary="\n".join(f"Linha {number}." for number in range(summary_lines)),
            experiences=[job("2022", None)],
        )
        [page] = [
            number
            for number, page in enumerate(pdf.pages, start=1)
            if "Experiência Profissional" in lines_of(page)
        ]
        pages.append(page)

    assert pages == [1, 2]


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


def test_properties_say_whose_resume_it_is_and_the_language() -> None:
    pdf = full_pdf()

    assert pdf.metadata is not None
    assert pdf.metadata.title == "Ana Souza"
    assert not pdf.metadata.author
    assert pdf.root_object["/Lang"] == "pt-BR"
