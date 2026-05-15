import cv2

from doctr.io import DocumentFile
from doctr.models import ocr_predictor

_model = None


def _get_model():
    global _model
    if _model is None:
        _model = ocr_predictor(pretrained=True)
    return _model


def run_ocr(image) -> dict:
    ok, encoded = cv2.imencode(".png", image)
    if not ok:
        raise RuntimeError("DocTR input encoding failed")

    try:
        doc = DocumentFile.from_images([encoded.tobytes()])
        pred = _get_model()(doc).export()
    except Exception as exc:
        raise RuntimeError(
            "DocTR failed to initialize or read this image. Check python-doctr and torch installation."
        ) from exc

    words = []
    parts = []
    confs = []

    pages = pred.get("pages", [])
    if not pages:
        return {"text": "", "words": [], "confidence": 0.0}

    page = pages[0]
    for block in page.get("blocks", []):
        for line in block.get("lines", []):
            for word in line.get("words", []):
                val = word.get("value", "")
                conf = float(word.get("confidence", 0.0))
                geom = word.get("geometry", [[0, 0], [0, 0]])
                # Geometry is normalized in [0,1] for many doctr exports.
                # We keep a best-effort bbox in integer space using image dimensions.
                h, w = image.shape[:2]
                (x1n, y1n), (x2n, y2n) = geom
                x1, y1, x2, y2 = int(x1n * w), int(y1n * h), int(x2n * w), int(y2n * h)
                words.append({"text": str(val), "bbox": [x1, y1, x2, y2], "confidence": conf})
                if val:
                    parts.append(str(val))
                confs.append(conf)

    return {"text": " ".join(parts), "words": words, "confidence": (sum(confs) / len(confs)) if confs else 0.0}

