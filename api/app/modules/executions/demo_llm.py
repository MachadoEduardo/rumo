"""The demonstration's call to the model: requirements of a fictional job posting."""

from typing import Literal

from pydantic import BaseModel, Field

from app.integrations.llm.llm_client import LlmClient
from app.integrations.llm.structured import generate_structured

DEMO_JOB_POSTING = """\
Pessoa Desenvolvedora Back-end Pleno - Cooperativa Fictícia Horizonte

Sobre a vaga
Buscamos uma pessoa para manter e evoluir as APIs do nosso aplicativo de crédito.

Requisitos
- Experiência profissional com Python e FastAPI.
- Modelagem de bancos relacionais com PostgreSQL.
- Escrita de testes automatizados.
- Uso diário de Git e revisão de código.

Diferenciais
- Experiência com filas de processamento, como Redis.
- Conhecimento de Docker.
- Inglês para leitura técnica.
"""

SYSTEM_PROMPT = """\
Você lê vagas de emprego e lista os requisitos que a vaga pede.
Cada requisito é uma frase curta, no português da vaga.
Use "required" para o que a vaga exige e "preferred" para diferenciais ou desejáveis.
Não invente requisitos que o texto não menciona."""


class DemoRequirement(BaseModel):
    text: str = Field(description="O requisito em uma frase curta")
    type: Literal["required", "preferred"]


class DemoJobRequirements(BaseModel):
    requirements: list[DemoRequirement]


def extract_demo_requirements(llm: LlmClient, model: str) -> DemoJobRequirements:
    return generate_structured(
        llm,
        model=model,
        system_prompt=SYSTEM_PROMPT,
        user_prompt=DEMO_JOB_POSTING,
        output_type=DemoJobRequirements,
    )
