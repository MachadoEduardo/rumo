import traceback

import psycopg
from sqlalchemy.exc import DBAPIError


def describe_error(error: Exception) -> str:
    """What failed and where, for the log. Error messages stay out: they can quote the resume
    or the job posting, as Postgres does with the row it refuses."""
    description = type(error).__name__
    if isinstance(error, DBAPIError) and isinstance(error.orig, psycopg.Error):
        description += f", {type(error.orig).__name__} {error.orig.sqlstate}"
        if error.orig.diag.constraint_name:
            description += f", constraint {error.orig.diag.constraint_name}"
    stack = "".join(traceback.format_tb(error.__traceback__))
    return f"{description}\n{stack}".rstrip()
