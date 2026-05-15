from abc import ABC, abstractmethod


class StorageBackend(ABC):
    @abstractmethod
    def save_bytes(self, filename: str, content: bytes) -> str:
        """
        Save bytes and return a URL/path that the frontend can request.
        """
        raise NotImplementedError

