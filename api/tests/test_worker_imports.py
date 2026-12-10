import subprocess
import sys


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
