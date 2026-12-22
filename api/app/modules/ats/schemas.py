from typing import Literal

from pydantic import BaseModel

ContactField = Literal["name", "phone", "email"]
FormattingIssue = Literal["tables", "columns", "text_boxes"]


class AtsEntry(BaseModel):
    """Always drawn in the same order: the title with the period, the subtitle, the bullets and
    the paragraphs."""

    title: str | None = None
    subtitle: str | None = None
    period: str | None = None
    bullets: list[str] = []
    paragraphs: list[str] = []

    @property
    def heading(self) -> str:
        period = f"({self.period})" if self.period else None
        return " ".join(text for text in (self.title, period) if text)


class AtsSection(BaseModel):
    title: str
    entries: list[AtsEntry]


class AtsResume(BaseModel):
    name: str | None
    contact: list[str]
    sections: list[AtsSection]
    missing_contact: list[ContactField]


class FormattingReport(BaseModel):
    """Only what was found. An empty list does not prove that the file is easy to read."""

    issues: list[FormattingIssue]
