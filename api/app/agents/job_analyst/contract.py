from typing import Literal

from pydantic import BaseModel, Field, field_validator

# The size of the columns that store them.
MAX_NAME_LENGTH = 160


class JobRequirement(BaseModel):
    text: str = Field(description="O requisito em uma frase curta")
    source_quote: str = Field(description="Trecho copiado da vaga, sem mudar nenhuma palavra")
    type: Literal["required", "preferred"]
    category: Literal[
        "technical", "experience", "education", "language", "behavioral", "availability"
    ]
    min_experience_months: int | None = Field(
        description="Tempo mínimo de experiência em meses; nulo se a vaga não pede tempo"
    )

    @field_validator("min_experience_months")
    @classmethod
    def drop_empty_time(cls, months: int | None) -> int | None:
        """Zero means no time was asked, and the database only accepts positive numbers."""
        return months if months and months > 0 else None


class JobAnalysis(BaseModel):
    is_job_posting: bool
    title: str | None
    company: str | None
    requirements: list[JobRequirement]

    @field_validator("title", "company")
    @classmethod
    def fit_the_column(cls, name: str | None) -> str | None:
        return (name or "").strip()[:MAX_NAME_LENGTH] or None
