"""Runs the job and matching agents on every pair of evals/matching and compares the answers
with the expected ones. Uses the LLM mode of the .env and needs no database, queue or worker."""

import json
import re
import sys
from collections import Counter
from datetime import date
from pathlib import Path
from types import SimpleNamespace

from app.agents.job_analyst.agent import analyze_job
from app.agents.job_analyst.checks import check_job_analysis, without_repeated
from app.agents.orchestrator import run_checked
from app.agents.resume_parser.contract import ParsedResume
from app.core.config import get_settings
from app.integrations.llm.build import build_llm_client
from app.integrations.llm.llm_client import LlmClient, LlmError
from app.modules.jobs.models import JobRequirement, RequirementType
from app.modules.matching.analysis_flow import compare
from app.modules.matching.models import Classification
from app.modules.matching.result_rules import ItemResult, apply_rules
from app.modules.matching.scoring import ScoredRequirement, score_parts, total_score

CASES_DIR = Path(__file__).parent / "matching"
SAME_REQUIREMENT = 0.6
COMPARED_FIELDS = ("type", "category", "min_experience_months")

Found = list[tuple[JobRequirement, ItemResult]]


def analyze(folder: Path, reference_date: date, llm: LlmClient) -> Found:
    description = (folder / "job.txt").read_text(encoding="utf-8").strip()
    resume = ParsedResume.model_validate_json((folder / "resume.json").read_text(encoding="utf-8"))
    model = get_settings().llm_model
    analysis, _ = run_checked(
        lambda problems: analyze_job(llm, model, description, problems),
        lambda answer: check_job_analysis(description, answer),
    )
    requirements = [
        JobRequirement(position=position, **requirement.model_dump())
        for position, requirement in enumerate(without_repeated(analysis.requirements))
    ]
    assessment, _ = compare(SimpleNamespace(llm=llm), requirements, resume)
    assessed = {item.position: item for item in assessment.items}
    return [
        (
            requirement,
            apply_rules(
                assessed[requirement.position],
                requirement.text,
                requirement.category,
                requirement.min_experience_months,
                resume,
                reference_date,
            ),
        )
        for requirement in requirements
    ]


def similarity(quote: str, other: str) -> float:
    words, other_words = (set(re.findall(r"\w+", text.casefold())) for text in (quote, other))
    return len(words & other_words) / min(len(words), len(other_words))


def pair_by_quote(expected: list[dict], found: Found) -> dict[int, int]:
    """The model words each requirement its own way, but quotes the same part of the posting."""
    candidates = sorted(
        (
            (similarity(wanted["source_quote"], requirement.source_quote), i, j)
            for i, wanted in enumerate(expected)
            for j, (requirement, _) in enumerate(found)
        ),
        reverse=True,
    )
    pairs: dict[int, int] = {}
    for score, i, j in candidates:
        if score >= SAME_REQUIREMENT and i not in pairs and j not in pairs.values():
            pairs[i] = j
    return pairs


def score_of(classified: list[tuple[str, str]]) -> int | None:
    return total_score(
        score_parts(
            [ScoredRequirement(RequirementType(t), Classification(c)) for t, c in classified]
        )
    )


def report(name: str, expected: list[dict], found: Found) -> Counter[str]:
    pairs = pair_by_quote(expected, found)
    totals = Counter(expected=len(expected), found=len(pairs))
    print(f"\n== {name}")
    for i, wanted in enumerate(expected):
        if i not in pairs:
            print(f"   not found: {wanted['text']}")
            continue
        requirement, result = found[pairs[i]]
        for field in COMPARED_FIELDS:
            if wanted[field] == getattr(requirement, field):
                totals[field] += 1
            else:
                answer = f"{wanted[field]} -> {getattr(requirement, field)}"
                print(f"   {field}: {wanted['text']}: {answer}")
        if wanted["expected_classification"] == result.classification:
            totals["classification"] += 1
        else:
            answer = f"{wanted['expected_classification']} -> {result.classification}"
            print(f"   classification: {wanted['text']}: {answer} ({result.reason})")
    for j, (requirement, result) in enumerate(found):
        if j not in pairs.values():
            print(f"   extra: {requirement.text} ({result.classification})")

    score = score_of([(requirement.type, result.classification) for requirement, result in found])
    wanted_score = score_of([(w["type"], w["expected_classification"]) for w in expected])
    agreement = f"{totals['classification']}/{len(expected)} agree"
    print(f"   {agreement}, score {score}, expected {wanted_score}")
    return totals


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    llm = build_llm_client(get_settings())
    names = sys.argv[1:] or sorted(folder.name for folder in CASES_DIR.iterdir())
    totals: Counter[str] = Counter()
    for name in names:
        case = json.loads((CASES_DIR / name / "expected.json").read_text(encoding="utf-8"))
        try:
            found = analyze(CASES_DIR / name, date.fromisoformat(case["reference_date"]), llm)
        except LlmError as error:
            print(f"\n== {name}\n   failed: {error.code}")
            continue
        totals += report(name, case["requirements"], found)
    print(f"\n{dict(totals)}")


if __name__ == "__main__":
    main()
