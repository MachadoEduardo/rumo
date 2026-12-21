from app.agents.matching.contract import MatchAssessment, RequirementToAssess
from app.agents.matching.prompts import SYSTEM_PROMPT, user_prompt
from app.agents.orchestrator import Problem
from app.agents.resume_parser.contract import ParsedResume
from app.integrations.llm.llm_client import LlmClient
from app.integrations.llm.structured import generate_structured


def assess_match(
    llm: LlmClient,
    model: str,
    requirements: list[RequirementToAssess],
    resume: ParsedResume,
    problems: list[Problem],
) -> MatchAssessment:
    return generate_structured(
        llm,
        model=model,
        system_prompt=SYSTEM_PROMPT,
        user_prompt=user_prompt(requirements, resume, problems),
        output_type=MatchAssessment,
    )
