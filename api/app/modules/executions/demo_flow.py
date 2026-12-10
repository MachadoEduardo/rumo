"""Simulated flow used to prove the queue, the worker and the progress screen before the
real agents exist (D-067). Only reachable through the API in development."""

from collections.abc import Callable

from app.modules.executions.flows import ExecutionContext, Flow, RetryableExecutionError

DEMO_STEP_KEYS = ("reading_resume", "analyzing_job", "comparing_requirements")
STEP_SECONDS = {"reading_resume": 1.5, "analyzing_job": 2.5, "comparing_requirements": 2.0}
FAILING_STEP = "analyzing_job"


def run_demo_steps(context: ExecutionContext, should_fail: Callable[[int], bool]) -> None:
    for step_key in DEMO_STEP_KEYS:
        with context.step(step_key):
            context.pause(STEP_SECONDS[step_key])
            if step_key == FAILING_STEP and should_fail(context.attempt_number):
                raise RetryableExecutionError(
                    "Simulated temporary failure", code="demo_simulated_failure"
                )


def demo_flow(flow_type: str, should_fail: Callable[[int], bool]) -> Flow:
    return Flow(
        flow_type=flow_type,
        step_keys=DEMO_STEP_KEYS,
        run=lambda context: run_demo_steps(context, should_fail),
    )


DEMO_FLOWS = (
    demo_flow("demo.success", should_fail=lambda attempt: False),
    demo_flow("demo.fail_once", should_fail=lambda attempt: attempt == 1),
    demo_flow("demo.fail", should_fail=lambda attempt: True),
)
