import re
from urllib.parse import quote

from fastapi import Response

MEDIA_TYPES = {
    "pdf": "application/pdf",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}

# Windows accepts none of these in a file name.
FORBIDDEN_CHARACTERS = r'[<>:"/\\|?*]'


def remove_forbidden_characters(name: str) -> str:
    return re.sub(FORBIDDEN_CHARACTERS, "", name).strip()


def build_download_response(content: bytes, name: str, extension: str) -> Response:
    """An answer that the browser saves as a file. `name` comes without the forbidden characters.
    Headers only carry ASCII, so the accents go percent-encoded, as in RFC 5987."""
    encoded_name = quote(f"{name}.{extension}")
    return Response(
        content,
        media_type=MEDIA_TYPES[extension],
        headers={
            "Content-Disposition": f"attachment; filename*=UTF-8''{encoded_name}",
            "Cache-Control": "no-store",
        },
    )
