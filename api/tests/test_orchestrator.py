from app.agents.orchestrator import Problem, run_checked

PROBLEM = Problem(0, "code", "Algo está errado.")


def run(problems_per_answer: list[list[Problem]]) -> tuple[str, list[Problem], list[list[Problem]]]:
    received: list[list[Problem]] = []

    def generate(problems: list[Problem]) -> str:
        received.append(problems)
        return f"answer {len(received)}"

    answer, left = run_checked(generate, lambda _: problems_per_answer[len(received) - 1])
    return answer, left, received


def test_a_good_first_answer_is_returned_after_one_call() -> None:
    assert run([[]]) == ("answer 1", [], [[]])


def test_the_second_call_receives_the_problems_of_the_first() -> None:
    assert run([[PROBLEM], []]) == ("answer 2", [], [[], [PROBLEM]])


def test_problems_left_after_the_second_answer_are_returned_without_a_third_call() -> None:
    assert run([[PROBLEM], [PROBLEM]]) == ("answer 2", [PROBLEM], [[], [PROBLEM]])
