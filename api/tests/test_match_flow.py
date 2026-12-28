import pytest
from sqlmodel import Session

from app.agents.matching.contract import RequirementAssessment
from app.modules.executions.models import AgentExecution, ExecutionStatus
from app.modules.executions.processing import process_execution
from app.modules.executions.service import describe_execution
from app.modules.jobs.models import JobOpportunity
from app.modules.matching import analysis_flow
from app.modules.matching.result_rules import ItemResult, apply_rules
from tests.llm_fakes import TransactionSpyLlmClient
from tests.match_helpers import ScriptedLlmClient, new_match, run_match, saved_items

JOB_TEXT = "Vaga de desenvolvimento. Python é essencial. Docker é um diferencial."

RESUME = {
    "personal_information": {
        "name": "Marina Segredo",
        "email": "marina@example.com",
        "phone": "(00) 91234-5678",
        "location": "Recife, PE",
        "links": ["https://github.com/example-marina"],
    },
    "summary": None,
    "experiences": [
        {
            "company": "Empresa",
            "role": "Desenvolvedora",
            "start_date": "2024-01",
            "end_date": "2024-12",
            "description": ["Criei APIs em Python."],
        }
    ],
    "projects": [],
    "education": [],
    "skills": [{"name": "Docker", "category": "technical", "evidence": "explicitly_listed"}],
    "languages": [],
    "certifications": [],
    "extraction_warnings": [],
}


def requirement(text: str, quote: str, kind: str = "required") -> dict:
    return {
        "text": text,
        "source_quote": quote,
        "type": kind,
        "category": "technical",
        "min_experience_months": None,
    }


def analysis(*requirements: dict, is_job_posting: bool = True) -> dict:
    return {
        "is_job_posting": is_job_posting,
        "title": "Desenvolvedora",
        "company": None,
        "requirements": list(requirements),
    }


ANALYSIS = analysis(
    requirement("Python", "Python é essencial"),
    requirement("Docker", "Docker é um diferencial", "preferred"),
)


def item(position: int, classification: str, *evidence: tuple[str, str]) -> dict:
    return {
        "position": position,
        "classification": classification,
        "evidence": [{"path": path, "quote": quote} for path, quote in evidence],
        "counted_experiences": [],
        "reason": "Motivo.",
    }


PYTHON = item(0, "meets", ("experiences.0", "APIs em Python"))
DOCKER = item(1, "meets", ("skills.0", "Docker"))
ASSESSMENT = {"items": [PYTHON, DOCKER]}


def test_saves_the_requirements_and_one_item_for_each(db: Session) -> None:
    match = new_match(db, RESUME, JOB_TEXT)

    execution = run_match(db, match, ScriptedLlmClient(ANALYSIS, ASSESSMENT))

    assert execution.status == ExecutionStatus.SUCCEEDED
    assert db.get_one(JobOpportunity, match.job_id).title == "Desenvolvedora"
    saved = saved_items(db, match)
    assert [(r.text, i.classification, i.uncertain_reason) for r, i in saved] == [
        ("Python", "meets", None),
        ("Docker", "partial", None),
    ]


def test_no_transaction_stays_open_while_the_model_answers(db: Session) -> None:
    invented = analysis(requirement("Python", "Python avançado"))
    wrong = {"items": [item(0, "meets", ("experiences.0", "Kubernetes"))]}
    llm = TransactionSpyLlmClient(ScriptedLlmClient(invented, invented, wrong, wrong), db)

    execution = run_match(db, new_match(db, RESUME, JOB_TEXT), llm)

    assert execution.status == ExecutionStatus.SUCCEEDED
    assert llm.open_transactions == [False] * 4


def test_name_and_contacts_are_not_sent_to_the_matching_agent(db: Session) -> None:
    llm = ScriptedLlmClient(ANALYSIS, ASSESSMENT)

    run_match(db, new_match(db, RESUME, JOB_TEXT), llm)

    prompt = llm.requests[1].user_prompt
    for private in ("Marina", "marina@", "91234", "example-marina", "Recife"):
        assert private not in prompt


def test_what_is_still_wrong_after_the_second_answer_is_marked(db: Session) -> None:
    invented = analysis(requirement("Python", "Python avançado"))
    wrong = {"items": [item(0, "meets", ("experiences.0", "Kubernetes"))]}
    llm = ScriptedLlmClient(invented, invented, wrong, wrong)
    match = new_match(db, RESUME, JOB_TEXT)

    run_match(db, match, llm)

    ((saved_requirement, saved_item),) = saved_items(db, match)
    assert saved_requirement.uncertain_reason == "job_quote_not_found"
    assert saved_item.uncertain_reason == "resume_evidence_not_found"
    assert saved_item.evidence == []
    assert len(llm.requests) == 4


def test_answer_without_every_requirement_fails_the_step(db: Session) -> None:
    short = {"items": [PYTHON]}
    match = new_match(db, RESUME, JOB_TEXT)

    execution = run_match(db, match, ScriptedLlmClient(ANALYSIS, short, short))

    assert describe_execution(db, execution).error_code == "llm_invalid_response"
    assert saved_items(db, match) == []


@pytest.mark.parametrize(
    ("answer", "code"),
    [
        (analysis(is_job_posting=False), "not_a_job_posting"),
        (analysis(), "job_without_requirements"),
    ],
)
def test_text_that_cannot_be_analyzed_fails_for_good(db: Session, answer: dict, code: str) -> None:
    match = new_match(db, RESUME, JOB_TEXT)

    execution = run_match(db, match, ScriptedLlmClient(answer))

    assert execution.status == ExecutionStatus.FAILED
    assert describe_execution(db, execution).error_code == code


def test_new_attempt_does_not_read_the_posting_again(db: Session) -> None:
    match = new_match(db, RESUME, JOB_TEXT)
    execution = run_match(db, match, ScriptedLlmClient(ANALYSIS, {"unexpected": True}))
    assert execution.status == ExecutionStatus.RETRY_SCHEDULED
    llm = ScriptedLlmClient(ASSESSMENT)

    run_match(db, match, llm)

    assert execution.status == ExecutionStatus.SUCCEEDED
    assert len(llm.requests) == 1
    assert len(saved_items(db, match)) == 2


def test_new_analysis_keeps_two_of_the_answers(db: Session) -> None:
    missing = {"items": [item(0, "missing"), item(1, "missing")]}
    first = new_match(db, RESUME, JOB_TEXT)
    run_match(db, first, ScriptedLlmClient(ANALYSIS, missing))
    for (_, saved), answer in zip(
        saved_items(db, first), ["does_not_have", "is_in_resume"], strict=True
    ):
        saved.gap_answer = answer
    db.commit()

    second = new_match(db, RESUME, JOB_TEXT, previous=first)
    run_match(db, second, ScriptedLlmClient(missing))

    assert [i.gap_answer for _, i in saved_items(db, second)] == ["does_not_have", None]


def test_saving_again_replaces_the_items(db: Session) -> None:
    match = new_match(db, RESUME, JOB_TEXT)
    execution = run_match(db, match, ScriptedLlmClient(ANALYSIS, ASSESSMENT))
    # As if the worker had died after saving the items and before closing the execution.
    execution.status = ExecutionStatus.RUNNING
    db.commit()

    run_match(db, match, ScriptedLlmClient(ASSESSMENT))

    assert execution.status == ExecutionStatus.SUCCEEDED
    assert len(saved_items(db, match)) == 2


def test_match_deleted_before_the_worker_takes_it(db: Session) -> None:
    match = new_match(db, RESUME, JOB_TEXT)
    execution_id = match.execution_id
    db.delete(match)
    db.commit()
    llm = ScriptedLlmClient()

    process_execution(db, execution_id, lambda execution_id: None, llm)

    execution = db.get_one(AgentExecution, execution_id)
    assert describe_execution(db, execution).error_code == "match_not_found"
    assert llm.requests == []


def test_failure_while_saving_leaves_no_items(db: Session, monkeypatch: pytest.MonkeyPatch) -> None:
    def fail_on_docker(assessment: RequirementAssessment, *rest: object) -> ItemResult:
        if assessment.position == 1:
            raise RuntimeError("Unexpected")
        return apply_rules(assessment, *rest)

    monkeypatch.setattr(analysis_flow, "apply_rules", fail_on_docker)
    match = new_match(db, RESUME, JOB_TEXT)

    execution = run_match(db, match, ScriptedLlmClient(ANALYSIS, ASSESSMENT))

    assert execution.status == ExecutionStatus.RETRY_SCHEDULED
    assert describe_execution(db, execution).steps[-1].status == "failed"
    assert saved_items(db, match) == []
