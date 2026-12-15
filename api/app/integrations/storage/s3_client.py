from functools import lru_cache
from typing import Any

import boto3
from botocore.config import Config

from app.core.config import get_settings

HEALTH_CHECK_TIMEOUT_SECONDS = 2
FILE_TIMEOUT_SECONDS = 10


@lru_cache
def get_s3_client(read_timeout: int = FILE_TIMEOUT_SECONDS) -> Any:
    settings = get_settings()
    return boto3.client(
        "s3",
        endpoint_url=settings.storage_endpoint_url,
        aws_access_key_id=settings.storage_access_key,
        aws_secret_access_key=settings.storage_secret_key.get_secret_value(),
        region_name="us-east-1",
        config=Config(connect_timeout=2, read_timeout=read_timeout, retries={"max_attempts": 1}),
    )


def check_storage_connection() -> None:
    client = get_s3_client(read_timeout=HEALTH_CHECK_TIMEOUT_SECONDS)
    client.head_bucket(Bucket=get_settings().storage_bucket)
