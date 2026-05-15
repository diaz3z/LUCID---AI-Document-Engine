SUPPORTED_MODELS = {"auto", "tesseract", "easyocr", "doctr"}


def select_model(filename: str, low_quality: bool, override: str = "auto") -> str:
    override = (override or "auto").lower()
    if override not in SUPPORTED_MODELS:
        raise ValueError(f"Unsupported OCR model: {override}")

    if override and override != "auto":
        return override

    if low_quality:
        return "easyocr"
    return "tesseract"


def run_model(model_name: str, image) -> dict:
    if model_name == "easyocr":
        from app.ocr.models.easyocr import run_ocr as run_easyocr

        return run_easyocr(image)
    if model_name == "doctr":
        from app.ocr.models.doctr import run_ocr as run_doctr

        return run_doctr(image)
    from app.ocr.models.tesseract import run_ocr as run_tesseract

    return run_tesseract(image)

