from collections.abc import Generator
from contextlib import contextmanager
from typing import Any

from botocore.exceptions import BotoCoreError, ClientError

from app.integrations.storage.file_storage import (
    StorageUnavailableError,
    StoredFileNotFoundError,
)


@contextmanager
def translate_errors(key: str) -> Generator[None]:
    """Turns the errors of boto3 into ours, so callers never depend on the library."""
    try:
        yield
    except ClientError as error:
        if error.response.get("Error", {}).get("Code") == "NoSuchKey":
            raise StoredFileNotFoundError(key) from error
        raise StorageUnavailableError(f"Storage refused {key}: {error}") from error
    except BotoCoreError as error:
        raise StorageUnavailableError(f"Storage did not answer for {key}: {error}") from error


class S3FileStorage:
    def __init__(self, client: Any, bucket: str) -> None:
        self._client = client
        self._bucket = bucket

    def put(self, key: str, content: bytes) -> None:
        with translate_errors(key):
            self._client.put_object(Bucket=self._bucket, Key=key, Body=content)

    def get(self, key: str) -> bytes:
        with translate_errors(key):
            # The body arrives after the headers, so reading it can fail on its own.
            return self._client.get_object(Bucket=self._bucket, Key=key)["Body"].read()

    def delete(self, key: str) -> None:
        with translate_errors(key):
            self._client.delete_object(Bucket=self._bucket, Key=key)
