"""Server-Sent Events for one execution (D-066).

Every event carries the whole current state (a snapshot), read from the database. Redis
pub/sub only wakes the stream up, so a missed message delays an update but never shows a
wrong one.
"""

from collections.abc import AsyncIterator
from datetime import timedelta
from uuid import UUID

from fastapi import Response
from fastapi.sse import ServerSentEvent
from starlette.concurrency import run_in_threadpool

from app.core.database import SessionOpener
from app.core.redis import create_async_redis_client
from app.modules.executions.models import ACTIVE_EXECUTION_STATUSES, AgentExecution
from app.modules.executions.notifier import execution_channel
from app.modules.executions.schemas import ExecutionPublic
from app.modules.executions.service import describe_execution

# Read the state again even without a message, in case one was lost.
RESYNC_INTERVAL = timedelta(seconds=15)
# Tells the browser's EventSource how long to wait before reconnecting.
RECONNECT_DELAY_MS = 3000


def forbid_proxy_transform(response: Response) -> None:
    """Without no-transform, the Next.js proxy compresses the stream and holds every event
    until the end. A dependency, because the headers are sent before the first event."""
    response.headers["Cache-Control"] = "no-cache, no-transform"


def read_execution(open_session: SessionOpener, execution_id: UUID) -> ExecutionPublic | None:
    with open_session() as db:
        execution = db.get(AgentExecution, execution_id)
        return describe_execution(db, execution) if execution else None


async def execution_events(
    execution_id: UUID, open_session: SessionOpener
) -> AsyncIterator[ServerSentEvent]:
    client = create_async_redis_client()
    subscription = client.pubsub(ignore_subscribe_messages=True)
    try:
        # Subscribe before the first read: a change between the two still rings the bell.
        await subscription.subscribe(execution_channel(execution_id))
        last_sent: str | None = None
        while True:
            # The database driver blocks, so it runs on a thread instead of the event loop.
            view = await run_in_threadpool(read_execution, open_session, execution_id)
            if view is None:
                return
            snapshot = view.model_dump_json()
            if snapshot != last_sent:
                yield ServerSentEvent(event="snapshot", raw_data=snapshot, retry=RECONNECT_DELAY_MS)
                last_sent = snapshot
            if view.status not in ACTIVE_EXECUTION_STATUSES:
                return
            await subscription.get_message(timeout=RESYNC_INTERVAL.total_seconds())
    finally:
        await subscription.aclose()
        await client.aclose()
