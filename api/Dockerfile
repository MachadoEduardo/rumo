# Production image: the API and the worker in one process (app/server.py).
FROM ghcr.io/astral-sh/uv:0.13.13 AS uv

FROM python:3.14.11-slim-trixie
COPY --from=uv /uv /bin/uv
WORKDIR /srv/api

# Compiled in the build: without it, every start compiles everything again on a very small CPU.
ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PYTHON_DOWNLOADS=never \
    PATH="/srv/api/.venv/bin:$PATH"

COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev --no-cache

COPY alembic.ini ./
COPY migrations ./migrations
COPY llm_recordings ./llm_recordings
COPY app ./app
RUN python -m compileall -q app migrations

RUN useradd --system rumo
USER rumo

CMD ["python", "-m", "app.server"]
