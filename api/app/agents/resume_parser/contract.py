from typing import Annotated, Literal

from pydantic import BaseModel, Field
from pydantic.json_schema import SkipJsonSchema

ResumeDate = Annotated[
    str,
    Field(
        pattern=r"^\d{4}(-(0[1-9]|1[0-2]))?$",
        description="AAAA-MM, ou só AAAA quando o currículo não informa o mês",
    ),
]


class PersonalInformation(BaseModel):
    name: str | None
    email: str | None
    phone: str | None
    location: str | None
    links: list[str]


class Experience(BaseModel):
    company: str
    role: str
    start_date: ResumeDate | None
    end_date: ResumeDate | None = Field(description="Nulo quando é o trabalho atual")
    description: list[str] = Field(description="Uma entrada por atividade ou resultado")


class Project(BaseModel):
    name: str
    description: list[str] = Field(description="Uma entrada por atividade ou resultado")
    technologies: list[str]
    link: str | None


class Education(BaseModel):
    institution: str
    course: str
    level: Literal[
        "high_school",
        "technical",
        "undergraduate",
        "postgraduate",
        "masters",
        "doctorate",
        "other",
    ]
    start_date: ResumeDate | None
    end_date: ResumeDate | None = Field(description="Nulo quando ainda está em andamento")


SkillEvidence = Literal["explicitly_listed", "experience", "project", "education"]


class Skill(BaseModel):
    name: str
    category: Literal["technical", "behavioral"]
    # Found by a text search after the model answers, so the model is not asked for it.
    evidence: SkipJsonSchema[SkillEvidence] = "explicitly_listed"


class Language(BaseModel):
    name: str
    level: Literal["basic", "intermediate", "advanced", "fluent", "native"] | None


class Certification(BaseModel):
    name: str
    issuer: str | None
    year: int | None


class ExtractionWarning(BaseModel):
    field: str = Field(description='Caminho do item, contando do zero: "experiences.0.end_date"')
    message: str = Field(description="O que a pessoa precisa conferir, em uma frase")


class ParsedResume(BaseModel):
    personal_information: PersonalInformation
    summary: str | None
    experiences: list[Experience]
    projects: list[Project]
    education: list[Education]
    skills: list[Skill]
    languages: list[Language]
    certifications: list[Certification]
    extraction_warnings: list[ExtractionWarning]
