"""What the code can prove about the Matching Agent's answer."""

from pydantic import BaseModel

from app.agents.matching.contract import Evidence
from app.agents.resume_parser.contract import ParsedResume

LIST_SECTIONS = ("experiences", "projects", "education", "skills", "languages", "certifications")


def resume_item(resume: ParsedResume, path: str) -> BaseModel | str | None:
    """The part of the resume a path such as "experiences.0" points at, if it exists."""
    if path == "summary":
        return resume.summary
    section, _, index = path.partition(".")
    if section not in LIST_SECTIONS or not index.isdecimal():
        return None
    items: list[BaseModel] = getattr(resume, section)
    return items[int(index)] if int(index) < len(items) else None


def normalized(text: str) -> str:
    return " ".join(text.split()).casefold()


def item_text(item: BaseModel | str) -> str:
    if isinstance(item, str):
        return item
    # A skill's category and evidence are labels of the app, not text a resume says.
    values = item.model_dump(exclude={"category", "evidence"}).values()
    parts = [part for value in values for part in (value if isinstance(value, list) else [value])]
    return " ".join(str(part) for part in parts if part is not None)


def is_quoted_from_resume(resume: ParsedResume, evidence: Evidence) -> bool:
    item = resume_item(resume, evidence.path)
    quote = normalized(evidence.quote)
    return item is not None and bool(quote) and quote in normalized(item_text(item))
