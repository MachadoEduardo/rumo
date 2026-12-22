from typing import Literal

from fastapi import APIRouter, Response

from app.modules.ats.content import build_ats_resume
from app.modules.ats.dependencies import ConfirmedContent
from app.modules.ats.docx_file import DOCX_MEDIA_TYPE, build_docx
from app.modules.ats.file_name import ats_file_name, attachment_header
from app.modules.ats.pdf_file import PDF_MEDIA_TYPE, build_pdf
from app.modules.ats.schemas import AtsResume
from app.modules.resumes.dependencies import OwnedResume

router = APIRouter(prefix="/resumes/{resume_id}/ats", tags=["ats"])


@router.get("")
def preview(content: ConfirmedContent) -> AtsResume:
    return build_ats_resume(content)


@router.get("/file", response_class=Response)
def download(
    format: Literal["docx", "pdf"], resume: OwnedResume, content: ConfirmedContent
) -> Response:
    ats_resume = build_ats_resume(content)
    if format == "docx":
        file, media_type = build_docx(ats_resume), DOCX_MEDIA_TYPE
    else:
        file, media_type = build_pdf(ats_resume), PDF_MEDIA_TYPE
    file_name = ats_file_name(ats_resume.name, resume.title, format)
    return Response(
        file,
        media_type=media_type,
        headers={
            "Content-Disposition": attachment_header(file_name),
            "Cache-Control": "no-store",
        },
    )
