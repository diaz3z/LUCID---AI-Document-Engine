import time

import cv2
import numpy as np
from fastapi import HTTPException
from pdf2image import convert_from_bytes

from app.core.config import settings
from app.ocr.preprocess import is_low_quality, preprocess_image
from app.ocr.router import run_model, select_model
from app.storage.local import LocalStorage


def _decode_image(content: bytes) -> np.ndarray:
    arr = np.frombuffer(content, np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if img is None:
        raise HTTPException(status_code=400, detail="Invalid image")
    return img


def _pdf_to_image_first_page(content: bytes) -> np.ndarray:
    pages = convert_from_bytes(content, first_page=1, last_page=1)
    if not pages:
        raise HTTPException(status_code=400, detail="No pages found in PDF")
    # pdf2image returns PIL in RGB
    pil_img = pages[0]
    np_img = np.array(pil_img)
    return cv2.cvtColor(np_img, cv2.COLOR_RGB2BGR)


def execute_ocr(
    *,
    filename: str,
    mime: str,
    content: bytes,
    model_override: str = "auto",
    preprocessing: dict | None = None,
) -> dict:
    """
    Runs mandatory preprocessing, model routing, OCR, and returns standardized output.

    Note: bbox coordinates are returned in the same pixel-space as the processed preview image
    (what we store in Document.file_url for the frontend overlay).
    """
    start = time.perf_counter()

    if mime not in {"application/pdf", "image/png", "image/jpeg"}:
        raise HTTPException(status_code=400, detail="Unsupported file type")

    if settings.OCR_MOCK:
        # Deterministic mock output for local dev/tests.
        return {
            "text": "Sample extracted text",
            "words": [
                {"text": "Sample", "bbox": [40, 40, 160, 80], "confidence": 0.9},
                {"text": "extracted", "bbox": [180, 40, 340, 80], "confidence": 0.88},
                {"text": "text", "bbox": [360, 40, 440, 80], "confidence": 0.87},
            ],
            "model_used": model_override if model_override != "auto" else "tesseract",
            "processing_time": round(time.perf_counter() - start, 3),
            "preview_url": "/files/mock.preview.jpg",
        }

    # 1) Load original image (or first page from PDF)
    if mime == "application/pdf":
        original = _pdf_to_image_first_page(content)
    else:
        original = _decode_image(content)

    # 2) Preprocess (OpenCV pipeline)
    low_quality = is_low_quality(original)
    processed = preprocess_image(original, preprocessing)

    # Ensure a 3-channel BGR image for OCR engines that assume color.
    if len(processed.shape) == 2:
        processed_bgr = cv2.cvtColor(processed, cv2.COLOR_GRAY2BGR)
    else:
        processed_bgr = processed

    # 3) Model router + OCR
    model_name = select_model(filename=filename, low_quality=low_quality, override=model_override)
    raw = run_model(model_name, processed_bgr)

    # 4) Save processed preview image so bbox overlay matches exactly.
    ok, encoded = cv2.imencode(".jpg", processed)
    if not ok:
        raise HTTPException(status_code=500, detail="Failed to encode preview image")

    storage = LocalStorage()
    processed_bytes = encoded.tobytes()
    preview_url = storage.save_bytes(f"{filename}.preview.jpg", processed_bytes)

    processing_time = round(time.perf_counter() - start, 3)

    # 5) Normalize/validate word list
    words = []
    for w in raw.get("words", []) or []:
        try:
            words.append(
                {
                    "text": str(w.get("text", "")).strip(),
                    "bbox": [int(w["bbox"][0]), int(w["bbox"][1]), int(w["bbox"][2]), int(w["bbox"][3])],
                    "confidence": float(w.get("confidence", 0.0)),
                }
            )
        except Exception:
            continue

    return {
        "text": str(raw.get("text", "")),
        "words": words,
        "model_used": model_name,
        "processing_time": processing_time,
        "preview_url": preview_url,
    }

