"""Finds in the uploaded Word file what makes some screening systems read it out of order."""

from io import BytesIO

from docx import Document
from docx.parts.document import DocumentPart
from docx.parts.hdrftr import FooterPart, HeaderPart

from app.integrations.storage.file_storage import FileStorage
from app.modules.ats.schemas import FormattingIssue
from app.modules.resumes.models import Resume, ResumeFileType
from app.modules.resumes.service import read_uploaded_file

# Word declares columns either by their number or by listing the width of each one. The page
# settings kept in the history of changes (`sectPrChange`) are no longer in use.
ISSUE_PATHS: dict[FormattingIssue, str] = {
    "tables": ".//w:tbl",
    "columns": ".//w:sectPr[not(parent::w:sectPrChange)]/w:cols[@w:num > 1 or count(w:col) > 1]",
    "text_boxes": ".//w:txbxContent",
}


def check_uploaded_file(resume: Resume, storage: FileStorage) -> list[FormattingIssue]:
    """Only Word files are checked: a PDF does not declare its tables and columns."""
    if resume.file_type != ResumeFileType.DOCX:
        return []
    return find_formatting_issues(read_uploaded_file(storage, resume))


def find_formatting_issues(content: bytes) -> list[FormattingIssue]:
    package = Document(BytesIO(content)).part.package
    # The body, the page headers and the page footers.
    text_parts = [
        part.element
        for part in package.iter_parts()
        if isinstance(part, DocumentPart | HeaderPart | FooterPart)
    ]
    issues: list[FormattingIssue] = []
    for issue, path in ISSUE_PATHS.items():
        if any(text_part.xpath(path) for text_part in text_parts):
            issues.append(issue)
    return issues
