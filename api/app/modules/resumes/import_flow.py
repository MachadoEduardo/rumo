from sqlmodel import select

from app.integrations.storage.build import get_file_storage
from app.modules.executions.flows import ExecutionContext, Flow, PermanentExecutionError
from app.modules.resumes.documents import extract_text
from app.modules.resumes.models import Resume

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

    resume.extracted_text = text
    context.db.add(resume)
    context.db.commit()


RESUME_IMPORT_FLOW = Flow(
    flow_type=RESUME_IMPORT, step_keys=("reading_document",), run=import_resume
)
