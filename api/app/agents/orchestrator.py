"""Runs an agent, lets the code check the answer and, when something is wrong, asks once more.
The order of the steps is fixed by each flow: no agent chooses what runs next."""

from collections.abc import Callable
from dataclasses import dataclass


@dataclass(frozen=True)
class Problem:
    """Something the code can prove is wrong in an answer."""

    position: int
    code: str
    message: str
    """Goes back to the model in the prompt of the second attempt."""


def run_checked[Output](
    generate: Callable[[list[Problem]], Output],
    check: Callable[[Output], list[Problem]],
) -> tuple[Output, list[Problem]]:
    """Calls the agent at most twice. The problems returned are the ones the second answer
    still has, for the flow to mark as uncertain."""
    output = generate([])
    problems = check(output)
    if not problems:
        return output, []
    output = generate(problems)
    return output, check(output)
