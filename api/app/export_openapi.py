"""Writes the API's OpenAPI schema to `openapi.json`, from which the web generates its types."""

import json
from pathlib import Path

from app.main import app

OPENAPI_FILE = Path(__file__).resolve().parents[1] / "openapi.json"


def export_openapi() -> None:
    schema = json.dumps(app.openapi(), indent=2, ensure_ascii=False)
    OPENAPI_FILE.write_text(schema + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    export_openapi()
