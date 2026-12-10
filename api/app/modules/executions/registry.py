from app.modules.executions.demo_flow import DEMO_FLOWS
from app.modules.executions.flows import Flow

# Each module that adds a flow (resumes, matching) registers it here.
FLOWS: dict[str, Flow] = {flow.flow_type: flow for flow in DEMO_FLOWS}


def get_flow(flow_type: str) -> Flow:
    return FLOWS[flow_type]
