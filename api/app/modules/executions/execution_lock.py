from collections.abc import Callable, Iterator
from contextlib import AbstractContextManager, contextmanager
from uuid import UUID

from sqlalchemy import Engine, text

ExecutionLock = Callable[[UUID], AbstractContextManager[bool]]

# Advisory locks are identified by a 64-bit number, so the UUID is hashed into one.
TRY_LOCK = text("SELECT pg_try_advisory_lock(hashtextextended(:execution_id, 0))")
UNLOCK = text("SELECT pg_advisory_unlock(hashtextextended(:execution_id, 0))")


def postgres_execution_lock(engine: Engine) -> ExecutionLock:
    """Lets one worker at a time process an execution. Yields False, without waiting, when
    another worker holds the lock. Postgres releases it if the worker's connection drops."""

    @contextmanager
    def lock(execution_id: UUID) -> Iterator[bool]:
        parameters = {"execution_id": str(execution_id)}
        # The lock belongs to the connection, and a session gives its connection back to the
        # pool on every commit. Hence a connection of its own, open until the job ends.
        with engine.connect().execution_options(isolation_level="AUTOCOMMIT") as connection:
            acquired = bool(connection.execute(TRY_LOCK, parameters).scalar_one())
            try:
                yield acquired
            finally:
                if acquired:
                    connection.execute(UNLOCK, parameters)

    return lock
