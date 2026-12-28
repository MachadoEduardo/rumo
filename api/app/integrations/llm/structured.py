from typing import Any

from pydantic import BaseModel, ValidationError

from app.integrations.llm.llm_client import LlmClient, LlmInvalidResponseError, LlmRequest


def generate_structured[Output: BaseModel](
    client: LlmClient,
    *,
    model: str,
    system_prompt: str,
    user_prompt: str,
    output_type: type[Output],
    output_schema: dict[str, Any] | None = None,
) -> Output:
    """Ask for an answer in the shape of `output_type` and validate it. The schema makes the
    model answer in JSON, but only the validation guarantees the shape. Pass `output_schema` when
    the model must not be asked for every field of `output_type`."""
    request = LlmRequest(
        model=model,
        system_prompt=system_prompt,
        user_prompt=user_prompt,
        output_schema=output_schema or output_type.model_json_schema(),
    )
    response = client.generate(request)
    try:
        return output_type.model_validate_json(response.text)
    except ValidationError as error:
        raise LlmInvalidResponseError(
            f"Answer does not match {output_type.__name__}: {error}"
        ) from error
