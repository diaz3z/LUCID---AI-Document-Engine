import os
import re
from typing import Tuple


ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg"}
ALLOWED_MIME = {"application/pdf", "image/png", "image/jpeg"}


def sanitize_filename(filename: str) -> str:
    base = os.path.basename(filename)
    base = base.replace("..", "")
    # Keep extensions; sanitize the rest.
    safe = re.sub(r"[^a-zA-Z0-9._-]", "_", base)
    return safe


def validate_upload(filename: str, content_type: str | None) -> Tuple[str, str]:
    safe_name = sanitize_filename(filename)
    ext = os.path.splitext(safe_name)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise ValueError("Unsupported file extension")

    # Prefer provided MIME; fallback to extension only when clients omit it.
    mime = content_type or ""
    if mime and mime not in ALLOWED_MIME:
        if mime in {"image/jpg"}:
            mime = "image/jpeg"
        else:
            raise ValueError("Unsupported MIME type")

    if not mime:
        mime = {
            ".pdf": "application/pdf",
            ".png": "image/png",
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
        }[ext]

    return safe_name, mime

