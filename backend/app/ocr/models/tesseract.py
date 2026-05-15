import pytesseract

pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'

def run_ocr(image) -> dict:
    try:
        data = pytesseract.image_to_data(image, output_type=pytesseract.Output.DICT)
    except pytesseract.TesseractNotFoundError as exc:
        raise RuntimeError(
            "Tesseract OCR is not installed or is not on PATH. Install the tesseract binary, "
            "then set TESSERACT_CMD if needed."
        ) from exc

    words = []
    full = []
    confs = []

    n = len(data.get("text", []))
    for i in range(n):
        txt = (data["text"][i] or "").strip()
        if not txt:
            continue
        x, y = data["left"][i], data["top"][i]
        w, h = data["width"][i], data["height"][i]
        conf_raw = data["conf"][i]
        try:
            conf_val = float(conf_raw)
        except Exception:
            conf_val = 0.0
        conf = max(0.0, conf_val / 100.0)
        words.append({"text": txt, "bbox": [int(x), int(y), int(x + w), int(y + h)], "confidence": conf})
        full.append(txt)
        confs.append(conf)

    return {
        "text": " ".join(full),
        "words": words,
        "confidence": (sum(confs) / len(confs)) if confs else 0.0,
    }

