from typing import Literal

from fastapi import APIRouter, Response

from app.modules.ats.content import ats_file_name, build_ats_resume
from app.modules.ats.dependencies import ConfirmedContent
from app.modules.ats.docx_file import build_docx
from app.modules.ats.formatting import check_uploaded_file
from app.modules.ats.pdf_file import build_pdf
from app.modules.ats.schemas import AtsResume, FormattingReport
from app.modules.resumes.dependencies import FileStorageDependency, OwnedResume
from app.modules.resumes.service import uploaded_file_name
from app.shared.file_download import build_download_response

router = APIRouter(prefix="/resumes/{resume_id}", tags=["ats"])


@router.get("/ats")
def preview(content: ConfirmedContent) -> AtsResume:
    return build_ats_resume(content)


@router.get("/ats/file", response_class=Response)
def download(
    format: Literal["docx", "pdf"], resume: OwnedResume, content: ConfirmedContent
) -> Response:
    ats_resume = build_ats_resume(content)
    file = build_docx(ats_resume) if format == "docx" else build_pdf(ats_resume)
    file_name = ats_file_name(ats_resume, uploaded_file_name(resume))
    return build_download_response(file, file_name, format)


@router.get("/formatting")
def check_formatting(resume: OwnedResume, storage: FileStorageDependency) -> FormattingReport:
    return FormattingReport(issues=check_uploaded_file(resume, storage))
