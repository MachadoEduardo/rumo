from fastapi import status

from app.core.errors import answer_with
from app.modules.auth.service import EmailAlreadyRegisteredError

ERROR_HANDLERS = {
    EmailAlreadyRegisteredError: answer_with(
        status.HTTP_409_CONFLICT, "email_taken", "Já existe uma conta com este email."
    ),
}
