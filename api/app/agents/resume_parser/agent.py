from app.agents.resume_parser.contract import ParsedResume, extraction_schema
from app.agents.resume_parser.prompts import SYSTEM_PROMPT, user_prompt
from app.integrations.llm.llm_client import LlmClient
from app.integrations.llm.structured import generate_structured


def parse_resume(llm: LlmClient, model: str, resume_text: str) -> ParsedResume:
    return generate_structured(
        llm,
        model=model,
        system_prompt=SYSTEM_PROMPT,
        user_prompt=user_prompt(resume_text),
        output_type=ParsedResume,
        output_schema=extraction_schema(),
    )
