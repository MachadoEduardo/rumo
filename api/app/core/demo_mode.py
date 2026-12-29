from fastapi import status

from app.core.config import get_settings
from app.core.errors import api_error


def refuse_in_demo() -> None:
    """For what would let a visitor of the public demonstration send personal data."""
    if get_settings().demo_mode:
        raise api_error(
            status.HTTP_403_FORBIDDEN,
            "closed_in_demo",
            "Isso fica fechado na demonstração, que usa um currículo e uma vaga de exemplo.",
        )
