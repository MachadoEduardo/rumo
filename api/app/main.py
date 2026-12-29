from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError

from app.core.config import get_settings
from app.core.errors import describe_invalid_request
from app.module_wiring import connect_modules
from app.modules.ats.router import router as ats_router
from app.modules.auth.error_handlers import ERROR_HANDLERS as AUTH_ERRORS
from app.modules.auth.router import router as auth_router
from app.modules.demo.error_handlers import ERROR_HANDLERS as DEMO_ERRORS
from app.modules.demo.router import router as demo_router
from app.modules.executions.error_handlers import ERROR_HANDLERS as EXECUTION_ERRORS
from app.modules.executions.router import router as executions_router
from app.modules.health.router import router as health_router
from app.modules.jobs.error_handlers import ERROR_HANDLERS as JOB_ERRORS
from app.modules.jobs.router import router as jobs_router
from app.modules.matching.error_handlers import ERROR_HANDLERS as MATCHING_ERRORS
from app.modules.matching.router import job_list_router
from app.modules.matching.router import router as matches_router
from app.modules.resumes.error_handlers import ERROR_HANDLERS as RESUME_ERRORS
from app.modules.resumes.router import router as resumes_router

# Checked while the request arrives, before anything is kept in memory. It leaves room for the
# largest resume, which has its own limit and error message.
MAX_REQUEST_SIZE = 6 * 1024 * 1024


def create_app() -> FastAPI:
    connect_modules()
    in_production = get_settings().app_env == "production"
    app = FastAPI(
        title="Rumo API",
        version="0.1.0",
        max_body_size=MAX_REQUEST_SIZE,
        # Without the schema, FastAPI does not serve /docs and /redoc either.
        openapi_url=None if in_production else "/openapi.json",
        exception_handlers={
            RequestValidationError: describe_invalid_request,
            **AUTH_ERRORS,
            **EXECUTION_ERRORS,
            **RESUME_ERRORS,
            **JOB_ERRORS,
            **MATCHING_ERRORS,
            **DEMO_ERRORS,
        },
    )
    app.include_router(health_router)
    app.include_router(auth_router)
    app.include_router(executions_router)
    app.include_router(resumes_router)
    app.include_router(ats_router)
    app.include_router(job_list_router)
    app.include_router(jobs_router)
    app.include_router(matches_router)
    app.include_router(demo_router)
    return app


app = create_app()
