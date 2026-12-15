from app.integrations.storage.file_storage import (
    StorageUnavailableError,
    StoredFileNotFoundError,
)


class InMemoryFileStorage:
    def __init__(self) -> None:
        self.files: dict[str, bytes] = {}

    def put(self, key: str, content: bytes) -> None:
        self.files[key] = content

    def get(self, key: str) -> bytes:
        try:
            return self.files[key]
        except KeyError as error:
            raise StoredFileNotFoundError(key) from error

    def delete(self, key: str) -> None:
        self.files.pop(key, None)


class UnavailableFileStorage:
    def put(self, key: str, content: bytes) -> None:
        raise StorageUnavailableError("storage is down")

    def get(self, key: str) -> bytes:
        raise StorageUnavailableError("storage is down")

    def delete(self, key: str) -> None:
        raise StorageUnavailableError("storage is down")
