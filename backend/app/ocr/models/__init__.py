from app.ocr.models.doctr import run_ocr as run_doctr
from app.ocr.models.easyocr import run_ocr as run_easyocr
from app.ocr.models.tesseract import run_ocr as run_tesseract

__all__ = ["run_doctr", "run_easyocr", "run_tesseract"]

