from typing import Literal

from fastapi import APIRouter, Response

from app.modules.ats.content import build_ats_resume
from app.modules.ats.dependencies import ConfirmedContent
from app.modules.ats.docx_file import DOCX_MEDIA_TYPE, build_docx
from app.modules.ats.file_name import ats_file_name, attachment_header
from app.modules.ats.schemas import AtsResume
from app.modules.resumes.dependencies import OwnedResume

router = APIRouter(prefix="/resumes/{resume_id}/ats", tags=["ats"])


@router.get("")
def preview(content: ConfirmedContent) -> AtsResume:
    return build_ats_resume(content)


@router.get("/file", response_class=Response)
def download(format: Literal["docx"], resume: OwnedResume, content: ConfirmedContent) -> Response:
    ats_resume = build_ats_resume(content)
    file_name = ats_file_name(ats_resume.name or resume.title, format)
    return Response(
        build_docx(ats_resume),
        media_type=DOCX_MEDIA_TYPE,
        headers={
            "Content-Disposition": attachment_header(file_name),
            "Cache-Control": "no-store",
        },
    )
