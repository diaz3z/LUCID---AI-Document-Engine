import easyocr

_reader = None


def _get_reader():
    global _reader
    if _reader is None:
        # CPU by default for predictable container behavior.
        _reader = easyocr.Reader(["en"], gpu=False)
    return _reader


def run_ocr(image) -> dict:
    result = _get_reader().readtext(image)
    words = []
    parts = []
    confs = []

    for item in result:
        bbox, text, conf = item
        # bbox is 4 points polygon.
        xs = [int(p[0]) for p in bbox]
        ys = [int(p[1]) for p in bbox]
        words.append(
            {
                "text": str(text),
                "bbox": [min(xs), min(ys), max(xs), max(ys)],
                "confidence": float(conf),
            }
        )
        parts.append(str(text))
        confs.append(float(conf))

    return {"text": " ".join(parts), "words": words, "confidence": (sum(confs) / len(confs)) if confs else 0.0}

