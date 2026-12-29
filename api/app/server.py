"""Production process: migrates the database and runs the API and the worker together, so the
free hosting loads the libraries only once and one container is enough.

Run with: python -m app.server
"""

import logging
import os
import sys
import threading

import uvicorn
from alembic import command
from alembic.config import Config
from alembic.runtime.migration import MigrationContext
from alembic.script import ScriptDirectory

from app.core.config import API_DIR
from app.core.database import get_engine
from app.main import app
from app.worker import run_worker, stop_on_signals

logger = logging.getLogger("app.server")

DEFAULT_PORT = 10000


def migrate_database() -> None:
    config = Config(API_DIR / "alembic.ini")
    config.attributes["configure_logger"] = False
    with get_engine().connect() as connection:
        current = MigrationContext.configure(connection).get_current_revision()
    known = {script.revision for script in ScriptDirectory.from_config(config).walk_revisions()}
    if current is not None and current not in known:
        # After a newer version migrated, the previous one must still start, to roll back to it.
        logger.warning("Database at unknown migration %s: starting without migrating", current)
        return
    command.upgrade(config, "head")


def serve(http: uvicorn.Server, stopping: threading.Event) -> int:
    """Returns the exit code. If one of the two stops, the other stops too: the hosting only
    restarts the container when the whole process ends."""
    worker_failed = threading.Event()

    def work() -> None:
        try:
            run_worker(stopping)
        except Exception:
            logger.exception("The worker stopped unexpectedly")
            worker_failed.set()
        finally:
            http.should_exit = True

    worker = threading.Thread(target=work, name="worker")
    worker.start()
    try:
        http.run()
    finally:
        stopping.set()
        worker.join()
    return 1 if worker_failed.is_set() else 0


def main() -> int:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    migrate_database()
    stopping = threading.Event()
    # Uvicorn replaces these handlers while it runs and, once it closes the connections,
    # sends itself the same signal again. Without them that signal would kill the worker.
    stop_on_signals(stopping)
    port = int(os.environ.get("PORT", DEFAULT_PORT))
    http = uvicorn.Server(uvicorn.Config(app, host="0.0.0.0", port=port))
    return serve(http, stopping)


if __name__ == "__main__":
    sys.exit(main())
