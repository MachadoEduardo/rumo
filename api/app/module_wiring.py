"""Connects the modules that cannot import each other. The API and the worker call it when they
start."""

from app.modules.executions.registry import register_flow
from app.modules.jobs.linked_analyses import register_mark_for_deletion
from app.modules.matching.analysis_flow import MATCH_ANALYZE_FLOW
from app.modules.matching.links import (
    count_matches_by_resume,
    mark_job_executions_for_deletion,
    mark_resume_executions_for_deletion,
)
from app.modules.resumes.import_flow import RESUME_IMPORT_FLOW
from app.modules.resumes.linked_analyses import LinkedAnalyses, register_linked_analyses


def connect_modules() -> None:
    register_flow(RESUME_IMPORT_FLOW)
    register_flow(MATCH_ANALYZE_FLOW)
    register_linked_analyses(
        LinkedAnalyses(
            count_by_resume=count_matches_by_resume,
            mark_for_deletion=mark_resume_executions_for_deletion,
        )
    )
    register_mark_for_deletion(mark_job_executions_for_deletion)
