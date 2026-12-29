import subprocess
import sys
import threading

import pytest

from app import worker
from app.modules.executions import registry


def test_worker_process_registers_every_table_its_models_reference() -> None:
    # A fresh interpreter: this test process already imported every model through the API.
    script = (
        "import app.worker\nfrom sqlmodel import SQLModel\nprint(sorted(SQLModel.metadata.tables))"
    )
    output = subprocess.run(
        [sys.executable, "-c", script], capture_output=True, text=True, check=True
    ).stdout

    assert "'users'" in output
    assert "'agent_executions'" in output


def test_worker_registers_the_flows_when_it_starts(monkeypatch: pytest.MonkeyPatch) -> None:
    def stop_before_connecting(**options: object) -> None:
        raise ConnectionError

    # The API, imported by the other tests, has already filled the registry of this process.
    monkeypatch.setattr(registry, "FLOWS", {})
    monkeypatch.setattr(worker, "create_redis_client", stop_before_connecting)

    with pytest.raises(ConnectionError):
        worker.run_worker(threading.Event())

    assert set(registry.FLOWS) == {"resume.import", "match.analyze"}
