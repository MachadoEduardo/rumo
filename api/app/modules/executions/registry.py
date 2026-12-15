from app.modules.executions.demo_flow import DEMO_FLOWS
from app.modules.executions.flows import Flow
from app.modules.resumes.import_flow import RESUME_IMPORT_FLOW

# Each module that adds a flow (resumes, matching) registers it here.
FLOWS: dict[str, Flow] = {flow.flow_type: flow for flow in (*DEMO_FLOWS, RESUME_IMPORT_FLOW)}


def get_flow(flow_type: str) -> Flow:
    return FLOWS[flow_type]
