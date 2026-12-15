import os
from collections.abc import Iterator
from uuid import uuid7

import boto3
import pytest
from botocore.config import Config

from app.core.config import get_settings
from app.integrations.storage.file_storage import (
    FileStorage,
    StorageUnavailableError,
    StoredFileNotFoundError,
)
from app.integrations.storage.s3_client import get_s3_client
from app.integrations.storage.s3_file_storage import S3FileStorage
from tests.storage_fakes import InMemoryFileStorage


def s3_storage() -> S3FileStorage:
    return S3FileStorage(get_s3_client(), get_settings().storage_bucket)


@pytest.fixture(params=[InMemoryFileStorage, s3_storage], ids=["memory", "seaweedfs"])
def storage(request: pytest.FixtureRequest) -> FileStorage:
    """The same tests run on both, so the fake used elsewhere behaves like the real one."""
    return request.param()


@pytest.fixture
def key(storage: FileStorage) -> Iterator[str]:
    key = f"tests/{uuid7()}.pdf"
    yield key
    storage.delete(key)


def test_file_comes_back_exactly_as_stored(storage: FileStorage, key: str) -> None:
    five_megabytes = os.urandom(5 * 1024 * 1024)

    storage.put(key, five_megabytes)

    assert storage.get(key) == five_megabytes


def test_storing_under_the_same_key_replaces_the_file(storage: FileStorage, key: str) -> None:
    storage.put(key, b"first")
    storage.put(key, b"second")

    assert storage.get(key) == b"second"


def test_deleted_file_is_gone_and_deleting_again_is_harmless(
    storage: FileStorage, key: str
) -> None:
    storage.put(key, b"content")

    storage.delete(key)
    storage.delete(key)

    with pytest.raises(StoredFileNotFoundError) as caught:
        storage.get(key)
    assert caught.value.key == key


def test_unreachable_storage_raises_our_own_error() -> None:
    client = boto3.client(
        "s3",
        endpoint_url="http://127.0.0.1:1",
        aws_access_key_id="any",
        aws_secret_access_key="any",
        region_name="us-east-1",
        config=Config(connect_timeout=0.2, retries={"total_max_attempts": 1}),
    )
    storage = S3FileStorage(client, "any")

    with pytest.raises(StorageUnavailableError):
        storage.put("key", b"content")
    with pytest.raises(StorageUnavailableError):
        storage.get("key")


def test_missing_bucket_is_not_confused_with_a_missing_file() -> None:
    storage = S3FileStorage(get_s3_client(), "bucket-that-does-not-exist")

    with pytest.raises(StorageUnavailableError):
        storage.get("key")
