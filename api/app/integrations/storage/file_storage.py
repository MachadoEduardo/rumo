from typing import Protocol


class StorageError(Exception):
    pass


class StorageUnavailableError(StorageError):
    """The storage did not answer or refused the operation. Trying again may work."""


class StoredFileNotFoundError(StorageError):
    def __init__(self, key: str) -> None:
        super().__init__(f"No file stored under {key}")
        self.key = key


class FileStorage(Protocol):
    """Files are whole byte strings identified by a key, such as resumes/<user>/<file>.pdf."""

    def put(self, key: str, content: bytes) -> None:
        """Store the file, replacing the one already under this key."""
        ...

    def get(self, key: str) -> bytes:
        """Raises StoredFileNotFoundError when there is nothing under this key."""
        ...

    def delete(self, key: str) -> None:
        """Deleting a file that does not exist is not an error."""
        ...
