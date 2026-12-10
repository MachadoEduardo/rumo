from collections.abc import Callable, Iterator
from contextlib import AbstractContextManager
from functools import lru_cache
from typing import Annotated

from fastapi import Depends
from sqlalchemy import Engine, text
from sqlmodel import Session, create_engine

from app.core.config import get_settings


@lru_cache
def get_engine() -> Engine:
    return create_engine(get_settings().database_url, pool_pre_ping=True)


def get_session() -> Iterator[Session]:
    with Session(get_engine()) as session:
        yield session


DatabaseSession = Annotated[Session, Depends(get_session)]

SessionOpener = Callable[[], AbstractContextManager[Session]]


def open_session() -> Session:
    return Session(get_engine())


def get_session_opener() -> SessionOpener:
    """For code that needs short sessions of its own, such as a long-lived event stream."""
    return open_session


SessionOpenerDependency = Annotated[SessionOpener, Depends(get_session_opener)]


def check_database_connection() -> None:
    with get_engine().connect() as connection:
        connection.execute(text("SELECT 1"))
