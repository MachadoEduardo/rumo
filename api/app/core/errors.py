from collections.abc import Callable, Coroutine
from typing import Any

from fastapi import HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

ErrorHandler = Callable[[Request, Any], Coroutine[Any, Any, JSONResponse]]


def api_error(status_code: int, code: str, message: str) -> HTTPException:
    return HTTPException(status_code=status_code, detail={"code": code, "message": message})


async def describe_invalid_request(request: Request, error: RequestValidationError) -> JSONResponse:
    """FastAPI's default answer repeats what was sent, passwords included."""
    problems = [{key: problem[key] for key in ("loc", "msg", "type")} for problem in error.errors()]
    return JSONResponse({"detail": problems}, status.HTTP_422_UNPROCESSABLE_CONTENT)


def error_response(status_code: int, code: str, message: str) -> JSONResponse:
    """Same body as `api_error`, for exception handlers."""
    return JSONResponse({"detail": {"code": code, "message": message}}, status_code)


def answer_with(status_code: int, code: str, message: str) -> ErrorHandler:
    """A handler for an exception that always gets the same answer."""

    async def handle(request: Request, error: Exception) -> JSONResponse:
        return error_response(status_code, code, message)

    return handle
