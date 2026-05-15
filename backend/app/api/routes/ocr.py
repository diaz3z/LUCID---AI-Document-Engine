import os
import tempfile

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from app.core.config import settings
from app.services.ocr_service import execute_ocr
from app.utils.files import validate_upload

router = APIRouter(prefix="/api", tags=["ocr"])


@router.post("/ocr")
async def ocr_endpoint(
    file: UploadFile = File(...),
    model: str = Form(default="tesseract"),
    grayscale: bool = Form(default=True),
    denoise: bool = Form(default=True),
    threshold_mode: str = Form(default="adaptive"),
    binary_threshold: int = Form(default=150),
    adaptive_block_size: int = Form(default=31),
    adaptive_c: int = Form(default=2),
    invert: bool = Form(default=False),
    target_max_dim: int = Form(default=1200),
):
    max_bytes = settings.MAX_FILE_MB * 1024 * 1024
    content = await file.read()
    if len(content) > max_bytes:
        raise HTTPException(status_code=413, detail="File too large (max 10MB)")

    try:
        safe_name, mime = validate_upload(file.filename or "upload", file.content_type)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    temp_path = None
    try:
        suffix = os.path.splitext(safe_name)[1]
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix, dir=settings.UPLOAD_DIR) as temp:
            temp.write(content)
            temp_path = temp.name

        preprocessing = {
            "grayscale": grayscale,
            "denoise": denoise,
            "threshold_mode": threshold_mode,
            "binary_threshold": binary_threshold,
            "adaptive_block_size": adaptive_block_size,
            "adaptive_c": adaptive_c,
            "invert": invert,
            "target_max_dim": target_max_dim,
        }
        result = execute_ocr(
            filename=safe_name,
            mime=mime,
            content=content,
            model_override=model,
            preprocessing=preprocessing,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"OCR failed: {exc}") from exc
    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)

    return {
        "text": result["text"],
        "words": result["words"],
        "model_used": result["model_used"],
        "processing_time": result["processing_time"],
        "preview_url": result["preview_url"],
    }

