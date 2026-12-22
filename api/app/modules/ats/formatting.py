"""Finds in the uploaded Word file what makes some screening systems read it out of order."""

from io import BytesIO

from docx import Document
from docx.parts.document import DocumentPart
from docx.parts.hdrftr import FooterPart, HeaderPart

from app.modules.ats.schemas import FormattingIssue

# Word declares columns either by their number or by listing the width of each one. The page
# settings kept in the history of changes (`sectPrChange`) are no longer in use.
ISSUE_PATHS: dict[FormattingIssue, str] = {
    "tables": ".//w:tbl",
    "columns": (".//w:sectPr[not(parent::w:sectPrChange)]/w:cols[@w:num > 1 or count(w:col) > 1]"),
    "text_boxes": ".//w:txbxContent",
}


def find_formatting_issues(content: bytes) -> list[FormattingIssue]:
    package = Document(BytesIO(content)).part.package
    pages = [
        part.element
        for part in package.iter_parts()
        if isinstance(part, DocumentPart | HeaderPart | FooterPart)
    ]
    issues: list[FormattingIssue] = []
    for issue, path in ISSUE_PATHS.items():
        if any(page.xpath(path) for page in pages):
            issues.append(issue)
    return issues
