from uuid import UUID

from sqlmodel import Session, select

from app.agents.resume_parser.agent import parse_resume
from app.core.config import get_settings
from app.integrations.storage.build import get_file_storage
from app.modules.executions.flows import ExecutionContext, Flow, PermanentExecutionError
from app.modules.resumes.documents import extract_text
from app.modules.resumes.extraction_checks import check_extraction
from app.modules.resumes.models import Resume
from app.shared.clock import utc_now

RESUME_IMPORT = "resume.import"


def import_resume(context: ExecutionContext) -> None:
    with context.step("reading_document"):
        query = select(Resume).where(Resume.import_execution_id == context.execution_id)
        resume = context.db.exec(query).first()
        if resume is None:
            raise PermanentExecutionError("The resume was deleted", code="resume_not_found")
        text = extract_text(get_file_storage().get(resume.file_key), resume.file_type)
        if not text:
            raise PermanentExecutionError("The file has no text", code="resume_no_text")

    with context.step("extracting_resume"):
        parsed = parse_resume(context.llm, get_settings().llm_model, text)

    with context.step("checking_extraction"):
        checked = check_extraction(parsed, today=utc_now().date())
        # Saved by the commit that ends the step, so a finished step always has its result.
        resume.extracted_text = text
        resume.extraction = checked.model_dump(mode="json")


def find_resume_id(db: Session, execution_id: UUID) -> UUID | None:
    query = select(Resume.id).where(Resume.import_execution_id == execution_id)
    return db.exec(query).first()


RESUME_IMPORT_FLOW = Flow(
    flow_type=RESUME_IMPORT,
    step_keys=("reading_document", "extracting_resume", "checking_extraction"),
    run=import_resume,
    find_subject=find_resume_id,
)
