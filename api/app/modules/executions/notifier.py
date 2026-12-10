import logging
from uuid import UUID

from redis import Redis

from app.modules.executions.flows import Notifier

logger = logging.getLogger(__name__)


def execution_channel(execution_id: UUID) -> str:
    return f"rumo:executions:{execution_id}"


def redis_notifier(client: Redis) -> Notifier:
    """The message only says "changed": whoever listens reads the current state from the
    database, so a lost message costs a delay, never wrong data."""

    def notify(execution_id: UUID) -> None:
        try:
            client.publish(execution_channel(execution_id), "changed")
        except Exception:
            # The change is already committed; failing the execution over a missed bell
            # would throw away finished work.
            logger.warning("Could not publish change of execution %s", execution_id)

    return notify
