from typing import Annotated

from fastapi import Depends, status

from app.agents.resume_parser.contract import ParsedResume
from app.core.errors import api_error
from app.modules.resumes.dependencies import OwnedResume


def get_confirmed_content(resume: OwnedResume) -> ParsedResume:
    if resume.confirmed_content is None:
        raise api_error(
            status.HTTP_409_CONFLICT,
            "resume_not_confirmed",
            "Confirme os dados do currículo antes de baixar em formato ATS.",
        )
    return ParsedResume.model_validate(resume.confirmed_content)


ConfirmedContent = Annotated[ParsedResume, Depends(get_confirmed_content)]
