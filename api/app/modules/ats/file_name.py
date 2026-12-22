import re
from urllib.parse import quote

# Windows accepts none of these in a file name.
FORBIDDEN_CHARACTERS = r'[<>:"/\\|?*]'


def ats_file_name(person_name: str | None, resume_title: str, extension: str) -> str:
    allowed = re.sub(FORBIDDEN_CHARACTERS, "", person_name or resume_title).strip()
    return f"Curriculo - {allowed}.{extension}"


def attachment_header(file_name: str) -> str:
    """Tells the browser to save the answer with this name. Headers only carry ASCII, so the
    accents go percent-encoded, as in RFC 5987."""
    return f"attachment; filename*=UTF-8''{quote(file_name)}"
