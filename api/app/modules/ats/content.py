"""Turns the confirmed data into the sections and lines of the ATS resume, already in order and
with the final texts. The preview and the files only draw what comes from here."""

import re
import unicodedata
from collections.abc import Sequence

from app.agents.resume_parser.contract import (
    Certification,
    Education,
    Experience,
    Language,
    ParsedResume,
    PersonalInformation,
    Project,
    Skill,
)
from app.modules.ats.schemas import AtsEntry, AtsResume, AtsSection, ContactField
from app.shared.file_download import remove_forbidden_characters

LEVEL_NAMES = {
    "high_school": "Ensino médio",
    "technical": "Técnico",
    "undergraduate": "Graduação",
    "postgraduate": "Pós-graduação",
    "masters": "Mestrado",
    "doctorate": "Doutorado",
}

# Beginnings of words, without accents, that already tell the level in the name of a course.
LEVEL_WORDS = {
    "high_school": ["ensino medio", "segundo grau", "2o grau"],
    "technical": ["tecnico", "tecnica"],
    "undergraduate": ["graduacao", "bacharel", "licenciatura", "tecnologo"],
    "postgraduate": ["pos-graduacao", "pos graduacao", "especializacao", "mba"],
    "masters": ["mestrado", "mestre"],
    "doctorate": ["doutorado", "doutor"],
}

LANGUAGE_LEVEL_NAMES = {
    "basic": "básico",
    "intermediate": "intermediário",
    "advanced": "avançado",
    "fluent": "fluente",
    "native": "nativo",
}

# Later than any real date, so what is ongoing comes first.
ONGOING = "9999-12"


def build_ats_resume(resume: ParsedResume) -> AtsResume:
    personal_information = resume.personal_information
    # Without experience, its empty section is dropped and the projects take its place.
    sections = [
        AtsSection(title="Resumo Profissional", entries=summary_entries(resume.summary)),
        AtsSection(title="Habilidades", entries=skill_entries(resume.skills)),
        AtsSection(
            title="Experiência Profissional", entries=experience_entries(resume.experiences)
        ),
        AtsSection(title="Projetos", entries=project_entries(resume.projects)),
        AtsSection(title="Formação Acadêmica", entries=education_entries(resume.education)),
        AtsSection(title="Certificações", entries=certification_entries(resume.certifications)),
        AtsSection(title="Idiomas", entries=language_entries(resume.languages)),
    ]
    for section in sections:
        section.entries = [entry for entry in section.entries if has_text(entry)]
    return AtsResume(
        name=filled(personal_information.name),
        contact=contact_line(personal_information),
        sections=[section for section in sections if section.entries],
        missing_contact=missing_contact(personal_information),
    )


def ats_file_name(resume: AtsResume, uploaded_name: str) -> str:
    name = remove_forbidden_characters(resume.name or "") or uploaded_name
    return f"Curriculo - {name}"


def filled(text: str | None) -> str | None:
    """None for a blank text, so it never becomes an empty line."""
    return clean(text or "") or None


def without_blanks(texts: Sequence[str | None]) -> list[str]:
    cleaned = [clean(text or "") for text in texts]
    return [text for text in cleaned if text]


def has_text(entry: AtsEntry) -> bool:
    return bool(entry.heading or entry.subtitle or entry.bullets or entry.paragraphs)


def clean(text: str) -> str:
    """One line, with each accent joined to its letter and without the characters that a Word file
    does not accept."""
    text = unicodedata.normalize("NFC", text)
    accepted = "".join(
        character for character in text if character.isspace() or is_accepted_in_xml(character)
    )
    return " ".join(accepted.split())


def is_accepted_in_xml(character: str) -> bool:
    is_control_or_surrogate = unicodedata.category(character) in ("Cc", "Cs")
    return not is_control_or_surrogate and character not in "\ufffe\uffff"


def contact_line(person: PersonalInformation) -> list[str]:
    return without_blanks([person.location, person.phone, person.email, *person.links])


def missing_contact(person: PersonalInformation) -> list[ContactField]:
    missing: list[ContactField] = []
    if not filled(person.name):
        missing.append("name")
    if not filled(person.phone):
        missing.append("phone")
    if not filled(person.email):
        missing.append("email")
    return missing


def lines_entry(lines: list[str]) -> list[AtsEntry]:
    """A section made only of lines is a single entry, or none when there are no lines."""
    return [AtsEntry(paragraphs=lines)] if lines else []


def summary_entries(summary: str | None) -> list[AtsEntry]:
    return lines_entry(without_blanks((summary or "").splitlines()))


def skill_entries(skills: list[Skill]) -> list[AtsEntry]:
    lines = []
    for label, category in (("Técnicas", "technical"), ("Comportamentais", "behavioral")):
        names = without_blanks([skill.name for skill in skills if skill.category == category])
        if names:
            lines.append(f"{label}: {', '.join(names)}")
    return lines_entry(lines)


def experience_entries(experiences: list[Experience]) -> list[AtsEntry]:
    return [
        AtsEntry(
            title=filled(experience.role),
            subtitle=filled(experience.company),
            period=period(experience, ongoing="Atual"),
            bullets=without_blanks(experience.description),
        )
        for experience in sorted(experiences, key=recency, reverse=True)
    ]


def project_entries(projects: list[Project]) -> list[AtsEntry]:
    entries = []
    for project in projects:
        technologies = without_blanks(project.technologies)
        technology_line = f"Tecnologias: {', '.join(technologies)}" if technologies else None
        entries.append(
            AtsEntry(
                title=filled(project.name),
                bullets=without_blanks(project.description),
                paragraphs=without_blanks([technology_line, project.link]),
            )
        )
    return entries


def education_entries(education: list[Education]) -> list[AtsEntry]:
    return [
        AtsEntry(
            title=course_title(item),
            subtitle=filled(item.institution),
            period=period(item, ongoing="Em andamento"),
        )
        for item in sorted(education, key=recency, reverse=True)
    ]


def certification_entries(certifications: list[Certification]) -> list[AtsEntry]:
    lines = []
    for certification in certifications:
        line = " – ".join(without_blanks([certification.name, certification.issuer]))
        if certification.year is not None:
            line = f"{line} ({certification.year})"
        lines.append(line)
    return lines_entry(without_blanks(lines))


def language_entries(languages: list[Language]) -> list[AtsEntry]:
    lines = []
    for language in languages:
        level = LANGUAGE_LEVEL_NAMES[language.level] if language.level else None
        lines.append(": ".join(without_blanks([language.name, level])))
    return lines_entry(without_blanks(lines))


def recency(item: Experience | Education) -> tuple[str, str]:
    """Sort key: the end and then the start. A year alone counts as December in the end and as
    January in the start."""
    start = complete_date(item.start_date, month="01")
    if item.end_date is None and item.start_date is not None:
        return ONGOING, start
    return complete_date(item.end_date, month="12"), start


def complete_date(date: str | None, month: str) -> str:
    if date is None:
        return ""
    return date if "-" in date else f"{date}-{month}"


def period(item: Experience | Education, ongoing: str) -> str | None:
    if item.start_date is None:
        return written_date(item.end_date) if item.end_date else None
    end = written_date(item.end_date) if item.end_date else ongoing
    return f"{written_date(item.start_date)} – {end}"


def written_date(date: str) -> str:
    """2022-03 becomes 03/2022, and 2022 stays as it is."""
    year, _, month = date.partition("-")
    return f"{month}/{year}" if month else year


def course_title(item: Education) -> str | None:
    level = None
    if item.level != "other" and not tells_level(item.course, item.level):
        level = LEVEL_NAMES[item.level]
    return " – ".join(without_blanks([item.course, level])) or None


def tells_level(course: str, level: str) -> bool:
    name = without_accents(course).casefold()
    return any(re.search(rf"\b{re.escape(word)}", name) for word in LEVEL_WORDS[level])


def without_accents(text: str) -> str:
    """Splits each accented letter into the letter and its accent, and drops the accents."""
    decomposed = unicodedata.normalize("NFKD", text)
    return "".join(character for character in decomposed if not unicodedata.combining(character))
