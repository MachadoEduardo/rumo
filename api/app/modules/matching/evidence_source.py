"""Where a quote is in the resume, in words the person recognizes."""

from app.agents.matching.checks import resume_item
from app.agents.resume_parser.contract import Education, Experience, ParsedResume, Project

SECTION_NAMES = {
    "summary": "Resumo",
    "skills": "Competências",
    "languages": "Idiomas",
    "certifications": "Certificações",
}


def evidence_source(resume: ParsedResume, path: str) -> str:
    item = resume_item(resume, path)
    if isinstance(item, Experience):
        return f"{item.role}, {item.company}"
    if isinstance(item, Project):
        return item.name
    if isinstance(item, Education):
        return f"{item.course}, {item.institution}"
    return SECTION_NAMES.get(path.partition(".")[0], "Currículo")
