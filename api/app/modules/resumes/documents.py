"""Reads the files people send. They come from outside, so nothing here trusts the file name,
the declared type or the content."""

from io import BytesIO
from zipfile import BadZipFile, ZipFile

from docx import Document
from docx.table import Table
from pypdf import PdfReader

from app.modules.resumes.models import ResumeFileType

MAX_FILE_SIZE = 5 * 1024 * 1024
MAX_PDF_PAGES = 5
# A small zip can expand to gigabytes, and a DOCX is a zip.
MAX_UNZIPPED_SIZE = 30 * 1024 * 1024


class RejectedFileError(Exception):
    """The file cannot be accepted. `code` is stable and tells the reason."""

    def __init__(self, code: str) -> None:
        super().__init__(code)
        self.code = code


def check_file(content: bytes) -> ResumeFileType:
    """Find out the type by the content and make sure the file can be read later."""
    if len(content) > MAX_FILE_SIZE:
        raise RejectedFileError("file_too_large")
    if content.startswith(b"%PDF-"):
        check_pdf(content)
        return ResumeFileType.PDF
    if content.startswith(b"PK"):
        check_docx(content)
        return ResumeFileType.DOCX
    raise RejectedFileError("unsupported_file_type")


def check_pdf(content: bytes) -> None:
    try:
        page_count = len(PdfReader(BytesIO(content)).pages)
    except Exception as error:
        # Damaged and password-protected files fail in many different ways inside pypdf.
        raise RejectedFileError("unreadable_file") from error
    if page_count > MAX_PDF_PAGES:
        raise RejectedFileError("too_many_pages")


def check_docx(content: bytes) -> None:
    try:
        with ZipFile(BytesIO(content)) as package:
            entries = package.infolist()
    except BadZipFile as error:
        raise RejectedFileError("unreadable_file") from error
    if "word/document.xml" not in {entry.filename for entry in entries}:
        raise RejectedFileError("unsupported_file_type")
    if sum(entry.file_size for entry in entries) > MAX_UNZIPPED_SIZE:
        raise RejectedFileError("unreadable_file")
    try:
        Document(BytesIO(content))
    except Exception as error:
        raise RejectedFileError("unreadable_file") from error


def extract_text(content: bytes, file_type: ResumeFileType) -> str:
    text = pdf_text(content) if file_type == ResumeFileType.PDF else docx_text(content)
    # Some PDF fonts produce null characters, which Postgres does not accept in text.
    return text.replace("\x00", "").strip()


def pdf_text(content: bytes) -> str:
    return "\n".join(page.extract_text() for page in PdfReader(BytesIO(content)).pages)


def docx_text(content: bytes) -> str:
    document = Document(BytesIO(content))
    # Templates often keep the name and the contact details in the page header.
    header = document.sections[0].header
    lines: list[str] = []
    for block in [*header.iter_inner_content(), *document.iter_inner_content()]:
        if isinstance(block, Table):
            lines += [" | ".join(cell.text for cell in row.cells) for row in block.rows]
        else:
            lines.append(block.text)
    return "\n".join(line for line in lines if line.strip())
