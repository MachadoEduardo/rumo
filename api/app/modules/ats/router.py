from fastapi import APIRouter

from app.modules.ats.content import build_ats_resume
from app.modules.ats.dependencies import ConfirmedContent
from app.modules.ats.schemas import AtsResume

router = APIRouter(prefix="/resumes/{resume_id}/ats", tags=["ats"])


@router.get("")
def preview(content: ConfirmedContent) -> AtsResume:
    return build_ats_resume(content)
