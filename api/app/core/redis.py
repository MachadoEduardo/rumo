from functools import lru_cache

from redis import Redis
from redis.asyncio import Redis as AsyncRedis

from app.core.config import get_settings


def create_redis_client(db: int | None = None, socket_timeout: float | None = 2) -> Redis:
    """socket_timeout must be longer than any blocking command (such as BLMOVE) sent through
    the client, otherwise the connection gives up while Redis is still legitimately waiting."""
    settings = get_settings()
    return Redis(
        host=settings.redis_host,
        port=settings.redis_port,
        password=settings.redis_password.get_secret_value(),
        db=settings.redis_db if db is None else db,
        socket_connect_timeout=2,
        socket_timeout=socket_timeout,
        decode_responses=True,
    )


@lru_cache
def get_redis_client() -> Redis:
    return create_redis_client()


def check_redis_connection() -> None:
    get_redis_client().ping()


def create_async_redis_client() -> AsyncRedis:
    """For pub/sub in the API. Waiting for a message has no upper bound, so no socket timeout;
    each event stream creates and closes its own client."""
    settings = get_settings()
    return AsyncRedis(
        host=settings.redis_host,
        port=settings.redis_port,
        password=settings.redis_password.get_secret_value(),
        db=settings.redis_db,
        socket_connect_timeout=2,
        decode_responses=True,
    )
