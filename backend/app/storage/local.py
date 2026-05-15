import os
import re
import uuid

from app.core.config import settings
from app.storage.base import StorageBackend


class LocalStorage(StorageBackend):
    def __init__(self) -> None:
        os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

    def save_bytes(self, filename: str, content: bytes) -> str:
        # Sanitize filename for filesystem safety.
        safe = re.sub(r"[^a-zA-Z0-9._-]", "_", os.path.basename(filename))
        unique = f"{uuid.uuid4().hex}_{safe}"
        file_path = os.path.join(settings.UPLOAD_DIR, unique)

        with open(file_path, "wb") as f:
            f.write(content)

        # Served by FastAPI at `/files/<file>`
        return f"/files/{unique}"

