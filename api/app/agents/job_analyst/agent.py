from app.agents.job_analyst.contract import JobAnalysis
from app.agents.job_analyst.prompts import SYSTEM_PROMPT, user_prompt
from app.agents.orchestrator import Problem
from app.integrations.llm.llm_client import LlmClient
from app.integrations.llm.structured import generate_structured


def analyze_job(llm: LlmClient, model: str, job_text: str, problems: list[Problem]) -> JobAnalysis:
    return generate_structured(
        llm,
        model=model,
        system_prompt=SYSTEM_PROMPT,
        user_prompt=user_prompt(job_text, problems),
        output_type=JobAnalysis,
    )
