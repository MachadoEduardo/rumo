from app.core.config import get_settings
from app.integrations.storage.file_storage import FileStorage
from app.integrations.storage.s3_client import get_s3_client
from app.integrations.storage.s3_file_storage import S3FileStorage


def get_file_storage() -> FileStorage:
    return S3FileStorage(get_s3_client(), get_settings().storage_bucket)
