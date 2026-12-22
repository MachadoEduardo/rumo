from typing import Literal

from fastapi import APIRouter, Response

from app.modules.ats.content import build_ats_resume
from app.modules.ats.dependencies import ConfirmedContent
from app.modules.ats.docx_file import build_docx
from app.modules.ats.pdf_file import build_pdf
from app.modules.ats.schemas import AtsResume
from app.modules.resumes.dependencies import OwnedResume
from app.shared.file_download import file_download, remove_forbidden_characters

router = APIRouter(prefix="/resumes/{resume_id}/ats", tags=["ats"])


@router.get("")
def preview(content: ConfirmedContent) -> AtsResume:
    return build_ats_resume(content)


@router.get("/file", response_class=Response)
def download(
    format: Literal["docx", "pdf"], resume: OwnedResume, content: ConfirmedContent
) -> Response:
    ats_resume = build_ats_resume(content)
    file = build_docx(ats_resume) if format == "docx" else build_pdf(ats_resume)
    name = remove_forbidden_characters(ats_resume.name or resume.title)
    return file_download(file, f"Curriculo - {name}", format)
