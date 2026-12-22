"""Draws the ATS resume as a Word file. The order and the texts come ready from `content`."""

from io import BytesIO

from docx import Document
from docx.document import Document as WordDocument
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor
from docx.styles.style import ParagraphStyle

from app.modules.ats.schemas import AtsEntry, AtsResume
from app.shared.clock import utc_now

DOCX_MEDIA_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"

FONT = "Arial"
TITLE_COLOR = RGBColor(0x0B, 0x1B, 0x5C)
LINE_COLOR = "D8E0EC"


def build_docx(resume: AtsResume) -> bytes:
    document = Document()
    set_page(document)
    set_styles(document)
    set_properties(document)

    if resume.name:
        document.add_paragraph(resume.name, style="Title")
    if resume.contact:
        document.add_paragraph(" | ".join(resume.contact))
    for section in resume.sections:
        document.add_paragraph(section.title, style="Heading 1")
        for entry in section.entries:
            add_entry(document, entry)

    file = BytesIO()
    document.save(file)
    return file.getvalue()


def add_entry(document: WordDocument, entry: AtsEntry) -> None:
    """The entry has at least one text: `content` drops the empty ones."""
    paragraphs = []
    has_details = bool(entry.bullets or entry.paragraphs)
    # A title never ends a page alone, so it stays with the next line of the entry, if any.
    if entry.heading:
        heading = document.add_paragraph()
        heading.add_run(entry.heading).bold = True
        heading.paragraph_format.keep_with_next = bool(entry.subtitle) or has_details
        paragraphs.append(heading)
    if entry.subtitle:
        subtitle = document.add_paragraph(entry.subtitle)
        subtitle.paragraph_format.keep_with_next = has_details
        paragraphs.append(subtitle)
    for bullet in entry.bullets:
        paragraphs.append(document.add_paragraph(bullet, style="List Bullet"))
    for text in entry.paragraphs:
        paragraphs.append(document.add_paragraph(text))

    paragraphs[0].paragraph_format.space_before = Pt(6)


def set_page(document: WordDocument) -> None:
    page = document.sections[0]
    page.page_width = Cm(21)
    page.page_height = Cm(29.7)
    page.left_margin = page.right_margin = Cm(2.5)
    page.top_margin = page.bottom_margin = Cm(2.5)


def set_styles(document: WordDocument) -> None:
    body = document.styles["Normal"]
    set_font(body, size=11)
    set_language(body, "pt-BR")
    body.paragraph_format.space_after = Pt(0)
    body.paragraph_format.line_spacing = 1.15

    name = document.styles["Title"]
    set_title_font(name, size=16)
    name.paragraph_format.space_after = Pt(2)
    remove_line_below(name)

    section_title = document.styles["Heading 1"]
    set_title_font(section_title, size=14)
    section_title.paragraph_format.space_before = Pt(14)
    add_line_below(section_title)


def set_title_font(style: ParagraphStyle, size: int) -> None:
    set_font(style, size)
    style.font.bold = True
    style.font.color.rgb = TITLE_COLOR


def set_font(style: ParagraphStyle, size: int) -> None:
    style.font.name = FONT
    style.font.size = Pt(size)
    # The template also names a font of the theme, and Word would prefer it.
    fonts = style.element.rPr.rFonts
    for attribute in list(fonts.attrib):
        if attribute.endswith(("Theme", "theme")):
            del fonts.attrib[attribute]


def set_language(style: ParagraphStyle, language: str) -> None:
    """Without this, Word would check the spelling in English and underline the whole text."""
    element = OxmlElement("w:lang")
    element.set(qn("w:val"), language)
    style.element.rPr.append(element)


def add_line_below(style: ParagraphStyle) -> None:
    line = OxmlElement("w:bottom")
    line.set(qn("w:val"), "single")
    line.set(qn("w:sz"), "4")
    line.set(qn("w:space"), "1")
    line.set(qn("w:color"), LINE_COLOR)
    borders = OxmlElement("w:pBdr")
    borders.append(line)
    # The Word schema is an ordered sequence, and the borders come before the spacing.
    style.element.pPr.find(qn("w:spacing")).addprevious(borders)


def remove_line_below(style: ParagraphStyle) -> None:
    borders = style.element.pPr.find(qn("w:pBdr"))
    style.element.pPr.remove(borders)


def set_properties(document: WordDocument) -> None:
    """The template brings its own author, comments and date."""
    properties = document.core_properties
    properties.author = ""
    properties.comments = ""
    properties.created = properties.modified = utc_now()
