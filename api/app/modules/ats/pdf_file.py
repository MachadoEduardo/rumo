"""Draws the ATS resume as a PDF. The order and the texts come ready from `content`."""

from io import BytesIO
from pathlib import Path
from threading import Lock
from xml.sax.saxutils import escape

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import cm
from reportlab.pdfbase.pdfmetrics import registerFont
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Flowable, HRFlowable, Paragraph, SimpleDocTemplate

from app.modules.ats.schemas import AtsEntry, AtsResume

PDF_MEDIA_TYPE = "application/pdf"

FONTS_FOLDER = Path(__file__).parent / "fonts"
REGULAR_FONT = TTFont("LiberationSans", FONTS_FOLDER / "LiberationSans-Regular.ttf")
BOLD_FONT = TTFont("LiberationSans-Bold", FONTS_FOLDER / "LiberationSans-Bold.ttf")
registerFont(REGULAR_FONT)
registerFont(BOLD_FONT)
# The downloads share the fonts, and the library cannot use a font in two files at the same time.
FONTS_IN_USE = Lock()

TITLE_COLOR = HexColor("#0B1B5C")
LINE_COLOR = HexColor("#D8E0EC")

# The library keeps this space between the margin and the text.
FRAME_PADDING = 6
MARGIN = 2.5 * cm - FRAME_PADDING

# The leading is the 1.15 of Word, which multiplies the height of the font and not its size.
BODY = ParagraphStyle(
    "Body",
    fontName=REGULAR_FONT.fontName,
    fontSize=11,
    leading=14.5,
    bulletFontName=REGULAR_FONT.fontName,
    bulletFontSize=11,
)
BULLET = ParagraphStyle("Bullet", parent=BODY, leftIndent=18, bulletIndent=6)
ENTRY_HEADING = ParagraphStyle("EntryHeading", parent=BODY, fontName=BOLD_FONT.fontName)
NAME = ParagraphStyle(
    "Name", parent=ENTRY_HEADING, fontSize=16, leading=21, spaceAfter=2, textColor=TITLE_COLOR
)
SECTION_TITLE = ParagraphStyle(
    "SectionTitle",
    parent=ENTRY_HEADING,
    fontSize=14,
    leading=18,
    spaceBefore=14,
    textColor=TITLE_COLOR,
    keepWithNext=True,
)


def build_pdf(resume: AtsResume) -> bytes:
    blocks: list[Flowable] = []
    if resume.name:
        blocks.append(paragraph(resume.name, NAME))
    if resume.contact:
        blocks.append(paragraph(" | ".join(resume.contact), BODY))
    for section in resume.sections:
        blocks.append(paragraph(section.title, SECTION_TITLE))
        blocks.append(line_below())
        for entry in section.entries:
            blocks.extend(entry_blocks(entry))

    file = BytesIO()
    document = SimpleDocTemplate(
        file,
        pagesize=A4,
        leftMargin=MARGIN,
        rightMargin=MARGIN,
        topMargin=MARGIN,
        bottomMargin=MARGIN,
        title=resume.name or "",
        author="",
        subject="",
        lang="pt-BR",
    )
    with FONTS_IN_USE:
        document.build(blocks)
    return file.getvalue()


def entry_blocks(entry: AtsEntry) -> list[Flowable]:
    """The entry has at least one text: `content` drops the empty ones."""
    blocks: list[Flowable] = []
    has_details = bool(entry.bullets or entry.paragraphs)
    # A title never ends a page alone, so it stays with the next line of the entry, if any.
    if entry.heading:
        heading = paragraph(entry.heading, ENTRY_HEADING)
        heading.keepWithNext = bool(entry.subtitle) or has_details
        blocks.append(heading)
    if entry.subtitle:
        subtitle = paragraph(entry.subtitle, BODY)
        subtitle.keepWithNext = has_details
        blocks.append(subtitle)
    for bullet in entry.bullets:
        blocks.append(paragraph(bullet, BULLET, bullet_text="•"))
    for text in entry.paragraphs:
        blocks.append(paragraph(text, BODY))

    blocks[0].spaceBefore = 6
    return blocks


def paragraph(text: str, style: ParagraphStyle, bullet_text: str | None = None) -> Paragraph:
    """The library reads tags inside the text, and an `<img>` would make the server open an
    address. Escaped, they are only written."""
    return Paragraph(escape(with_known_characters(text)), style, bulletText=bullet_text)


def with_known_characters(text: str) -> str:
    """A space takes the place of what the font does not have, like an emoji, so that the words
    around it stay apart."""
    known = REGULAR_FONT.face.charToGlyph
    return "".join(character if ord(character) in known else " " for character in text)


def line_below() -> HRFlowable:
    line = HRFlowable(width="100%", thickness=0.5, color=LINE_COLOR, spaceBefore=1, spaceAfter=0)
    line.keepWithNext = True
    return line
