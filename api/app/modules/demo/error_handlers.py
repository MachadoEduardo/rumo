from fastapi import status

from app.core.errors import answer_with
from app.modules.demo.service import DemoFullError

ERROR_HANDLERS = {
    DemoFullError: answer_with(
        status.HTTP_429_TOO_MANY_REQUESTS,
        "demo_full",
        "A demonstração está cheia agora. Tente de novo mais tarde.",
    ),
}
