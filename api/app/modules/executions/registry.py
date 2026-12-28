from app.modules.executions.flows import Flow

FLOWS: dict[str, Flow] = {}


def register_flow(flow: Flow) -> None:
    FLOWS[flow.flow_type] = flow


def get_flow(flow_type: str) -> Flow:
    return FLOWS[flow_type]
