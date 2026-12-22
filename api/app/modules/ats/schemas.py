from typing import Literal

from pydantic import BaseModel

ContactField = Literal["name", "phone", "email"]


class AtsEntry(BaseModel):
    """Always drawn in the same order: the title with the period, the subtitle, the bullets and
    the paragraphs."""

    title: str | None = None
    subtitle: str | None = None
    period: str | None = None
    bullets: list[str] = []
    paragraphs: list[str] = []


class AtsSection(BaseModel):
    title: str
    entries: list[AtsEntry]


class AtsResume(BaseModel):
    name: str | None
    contact: list[str]
    sections: list[AtsSection]
    missing_contact: list[ContactField]
