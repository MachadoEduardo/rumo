"""Demonstration flow used to prove the queue, the worker, the progress screen and the LLM
provider before the real agents exist. Only reachable through the API in development."""

import logging
from collections.abc import Callable

from app.core.config import get_settings
from app.modules.executions.demo_llm import extract_demo_requirements
from app.modules.executions.flows import ExecutionContext, Flow, RetryableExecutionError

logger = logging.getLogger(__name__)

DEMO_STEP_KEYS = ("reading_resume", "analyzing_job", "comparing_requirements")
STEP_SECONDS = {"reading_resume": 1.5, "comparing_requirements": 2.0}
LLM_STEP = "analyzing_job"


def analyze_demo_job(context: ExecutionContext, should_fail: Callable[[int], bool]) -> None:
    result = extract_demo_requirements(context.llm, get_settings().llm_model)
    logger.info("Demo job has %d requirements", len(result.requirements))
    if should_fail(context.attempt_number):
        raise RetryableExecutionError("Simulated temporary failure", code="demo_simulated_failure")


def run_demo_steps(context: ExecutionContext, should_fail: Callable[[int], bool]) -> None:
    for step_key in DEMO_STEP_KEYS:
        with context.step(step_key):
            if step_key == LLM_STEP:
                analyze_demo_job(context, should_fail)
            else:
                context.pause(STEP_SECONDS[step_key])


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
