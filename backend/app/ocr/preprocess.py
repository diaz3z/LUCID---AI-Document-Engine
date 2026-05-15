import cv2
import numpy as np

DEFAULT_PREPROCESSING = {
    "grayscale": True,
    "denoise": True,
    "threshold_mode": "adaptive",
    "binary_threshold": 150,
    "adaptive_block_size": 31,
    "adaptive_c": 2,
    "invert": False,
    "target_max_dim": 1200,
}


def is_low_quality(image_bgr: np.ndarray) -> bool:
    gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY) if len(image_bgr.shape) == 3 else image_bgr
    blur_score = cv2.Laplacian(gray, cv2.CV_64F).var()
    contrast = float(gray.std())
    return blur_score < 80 or contrast < 35


def _coerce_options(options: dict | None) -> dict:
    merged = {**DEFAULT_PREPROCESSING, **(options or {})}
    merged["threshold_mode"] = str(merged["threshold_mode"]).lower()
    if merged["threshold_mode"] not in {"none", "binary", "adaptive"}:
        merged["threshold_mode"] = DEFAULT_PREPROCESSING["threshold_mode"]

    merged["binary_threshold"] = max(0, min(255, int(merged["binary_threshold"])))
    merged["adaptive_block_size"] = max(3, min(99, int(merged["adaptive_block_size"])))
    if merged["adaptive_block_size"] % 2 == 0:
        merged["adaptive_block_size"] += 1
    merged["adaptive_c"] = max(-20, min(20, int(merged["adaptive_c"])))
    merged["target_max_dim"] = max(400, min(2400, int(merged["target_max_dim"])))
    return merged


def _resize_preserving_orientation(image: np.ndarray, target_max_dim: int) -> np.ndarray:
    h, w = image.shape[:2]
    scale = target_max_dim / max(h, w, 1)
    if scale <= 0 or scale >= 1:
        return image

    out_w = int(round(w * scale))
    out_h = int(round(h * scale))
    return cv2.resize(image, (out_w, out_h), interpolation=cv2.INTER_AREA)


def preprocess_image(image_bgr: np.ndarray, options: dict | None = None) -> np.ndarray:
    opts = _coerce_options(options)

    if opts["grayscale"] or opts["threshold_mode"] != "none":
        output = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY) if len(image_bgr.shape) == 3 else image_bgr
    else:
        output = image_bgr.copy()

    if opts["denoise"]:
        if len(output.shape) == 2:
            output = cv2.fastNlMeansDenoising(output, None, 30, 7, 21)
        else:
            output = cv2.fastNlMeansDenoisingColored(output, None, 10, 10, 7, 21)

    if opts["threshold_mode"] == "binary":
        _, output = cv2.threshold(output, opts["binary_threshold"], 255, cv2.THRESH_BINARY)
    elif opts["threshold_mode"] == "adaptive":
        gray = output if len(output.shape) == 2 else cv2.cvtColor(output, cv2.COLOR_BGR2GRAY)
        output = cv2.adaptiveThreshold(
            gray,
            255,
            cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
            cv2.THRESH_BINARY,
            opts["adaptive_block_size"],
            opts["adaptive_c"],
        )

    if opts["invert"]:
        output = cv2.bitwise_not(output)

    # Preserve orientation. OCR boxes are in this preview's pixel space.
    return _resize_preserving_orientation(output, opts["target_max_dim"])

