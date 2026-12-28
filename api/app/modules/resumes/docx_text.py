"""Reads the text of a Word file. python-docx skips text boxes and fillable fields and repeats
merged cells, so the paragraphs and tables are read from the XML of the file."""

from io import BytesIO

from docx import Document
from docx.document import Document as WordDocument
from docx.oxml.ns import qn
from docx.oxml.xmlchemy import BaseOxmlElement

PARAGRAPH = qn("w:p")
TABLE = qn("w:tbl")
ROW = qn("w:tr")
CELL = qn("w:tc")
RUN = qn("w:r")
TEXT_BOX = qn("w:txbxContent")
FILLABLE_FIELD = qn("w:sdt")
FILLABLE_FIELD_CONTENT = qn("w:sdtContent")
MOVED_AWAY = qn("w:moveFrom")
# Word saves a text box twice: in the current format and, here, in the one of older versions.
OLD_FORMAT_COPY = "{http://schemas.openxmlformats.org/markup-compatibility/2006}Fallback"


def docx_text(content: bytes) -> str:
    lines: list[str] = []
    for part in text_parts(Document(BytesIO(content))):
        remove_copies(part)
        unwrap_fillable_fields(part)
        lines += block_lines(part)
    return "\n".join(lines)


def text_parts(document: WordDocument) -> list[BaseOxmlElement]:
    """Templates often keep the name and the contact details in the page header or footer."""
    headers = []
    footers = []
    for section in document.sections:
        if section.different_first_page_header_footer:
            headers.append(section.first_page_header)
            footers.append(section.first_page_footer)
        headers.append(section.header)
        footers.append(section.footer)
    # A linked one only repeats the previous section.
    header_parts = [header.part.element for header in headers if not header.is_linked_to_previous]
    footer_parts = [footer.part.element for footer in footers if not footer.is_linked_to_previous]
    return [*header_parts, document.element.body, *footer_parts]


def remove_copies(part: BaseOxmlElement) -> None:
    for copy in list(part.iter(OLD_FORMAT_COPY, MOVED_AWAY)):
        copy.getparent().remove(copy)


def unwrap_fillable_fields(part: BaseOxmlElement) -> None:
    """Puts what is inside each field in the place of the field."""
    for field in list(part.iter(FILLABLE_FIELD)):
        for field_content in field.findall(FILLABLE_FIELD_CONTENT):
            for element in list(field_content):
                field.addprevious(element)
        field.getparent().remove(field)


def block_lines(container: BaseOxmlElement) -> list[str]:
    """The lines of a body, header, footer, table cell or text box, without the blank ones."""
    lines: list[str] = []
    for block in container.iterchildren(PARAGRAPH, TABLE):
        if block.tag == TABLE:
            lines += table_lines(block)
        else:
            lines += paragraph_lines(block)
    return [line for line in lines if line.strip()]


def table_lines(table: BaseOxmlElement) -> list[str]:
    lines: list[str] = []
    for row in table.iterchildren(ROW):
        cells = ["\n".join(block_lines(cell)) for cell in row.iterchildren(CELL)]
        lines.append(" | ".join(cells))
    return lines


def paragraph_lines(paragraph: BaseOxmlElement) -> list[str]:
    # A text box is stored inside a paragraph. Taking it out keeps the two texts apart.
    text_boxes = list(paragraph.iter(TEXT_BOX))
    for text_box in text_boxes:
        text_box.getparent().remove(text_box)
    lines = ["".join(run.text for run in paragraph.iter(RUN))]
    for text_box in text_boxes:
        lines += block_lines(text_box)
    return lines
