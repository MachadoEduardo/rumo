"""Worker process: takes execution jobs from the queue and runs them.

Run with: uv run python -m app.worker
Ctrl+C finishes the current job and stops; a second Ctrl+C stops at once, and the job is
recovered by another worker once this one's heartbeat expires.
"""

import logging
import os
import signal
import socket
import threading
import time
import uuid
from datetime import timedelta
from types import FrameType

from redis.exceptions import RedisError

from app.core.config import get_settings
from app.core.database import open_session
from app.core.redis import create_redis_client
from app.integrations.llm.build import build_llm_client
from app.integrations.queue.job_queue import JobQueue
from app.integrations.queue.redis_job_queue import RedisJobQueue
from app.module_wiring import connect_modules
from app.modules.executions.error_logging import describe_error
from app.modules.executions.job_handler import handle_job, recover_jobs

logger = logging.getLogger("app.worker")

RESERVE_WAIT = timedelta(seconds=5)
HEARTBEAT_INTERVAL = timedelta(seconds=10)
HEARTBEAT_TTL = timedelta(seconds=30)
RECOVERY_INTERVAL = timedelta(seconds=15)
REDIS_DOWN_PAUSE = timedelta(seconds=2)


def new_worker_id() -> str:
    return f"{socket.gethostname()}-{os.getpid()}-{uuid.uuid4().hex[:6]}"


def keep_beating(queue: JobQueue, worker_id: str, stopping: threading.Event) -> None:
    # Event.wait works as a sleep that ends early when the worker is asked to stop.
    while not stopping.wait(HEARTBEAT_INTERVAL.total_seconds()):
        try:
            queue.beat(worker_id, HEARTBEAT_TTL)
        except RedisError:
            logger.warning("Heartbeat failed, Redis unavailable")


def stop_on_signals(stopping: threading.Event) -> None:
    def request_stop(signum: int, frame: FrameType | None) -> None:
        if stopping.is_set():
            raise KeyboardInterrupt
        logger.info("Finishing the current job before stopping (Ctrl+C again to force)")
        stopping.set()

    signal.signal(signal.SIGINT, request_stop)
    signal.signal(signal.SIGTERM, request_stop)


def run_worker(stopping: threading.Event) -> None:
    connect_modules()
    worker_id = new_worker_id()
    # BLMOVE waits up to RESERVE_WAIT on purpose, so the socket must wait longer than that.
    client = create_redis_client(socket_timeout=RESERVE_WAIT.total_seconds() + 5)
    queue = RedisJobQueue(client)
    settings = get_settings()
    llm = build_llm_client(settings)

    threading.Thread(
        target=keep_beating, args=(queue, worker_id, stopping), name="heartbeat", daemon=True
    ).start()
    logger.info(
        "Worker %s waiting for jobs (LLM %s, %s)", worker_id, settings.llm_mode, settings.llm_model
    )

    has_beaten = False
    next_recovery = 0.0
    try:
        while not stopping.is_set():
            try:
                if not has_beaten:
                    # Before taking any job, so no one mistakes this worker for a dead one.
                    queue.beat(worker_id, HEARTBEAT_TTL)
                    has_beaten = True
                if time.monotonic() >= next_recovery:
                    recover_jobs(queue, worker_id, open_session)
                    next_recovery = time.monotonic() + RECOVERY_INTERVAL.total_seconds()

                reserved = queue.reserve(worker_id, RESERVE_WAIT)
                if reserved is None:
                    continue
                logger.info("Running execution %s", reserved.job.execution_id)
                handle_job(queue, worker_id, reserved, open_session, llm)
            except RedisError as error:
                # The full exception would also bring the database error it may have interrupted.
                logger.error("Redis unavailable, trying again shortly: %s", describe_error(error))
                stopping.wait(REDIS_DOWN_PAUSE.total_seconds())
    finally:
        stopping.set()
        logger.info("Worker %s stopped", worker_id)


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    stopping = threading.Event()
    stop_on_signals(stopping)
    try:
        run_worker(stopping)
    except KeyboardInterrupt:
        logger.warning("Forced stop: the current job will be recovered by another worker")


if __name__ == "__main__":
    main()
