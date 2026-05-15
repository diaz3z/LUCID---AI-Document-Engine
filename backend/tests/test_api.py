import io

from fastapi.testclient import TestClient
from PIL import Image

from app.main import app

client = TestClient(app)


def _png_bytes() -> bytes:
    image = Image.new("RGB", (120, 60), color="white")
    buf = io.BytesIO()
    image.save(buf, format="PNG")
    return buf.getvalue()


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_mocked_ocr(monkeypatch):
    def mock_execute_ocr(*args, **kwargs):
        return {
            "text": "Sample extracted text",
            "words": [{"text": "Sample", "bbox": [0, 0, 10, 10], "confidence": 0.99}],
            "model_used": "tesseract",
            "processing_time": 0.1,
            "preview_url": "/files/mock.preview.jpg",
        }

    monkeypatch.setattr("app.api.routes.ocr.execute_ocr", mock_execute_ocr)

    response = client.post(
        "/api/ocr",
        files={"file": ("document.png", _png_bytes(), "image/png")},
        data={"model": "tesseract"},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["text"] == "Sample extracted text"
    assert data["model_used"] == "tesseract"
    assert data["words"][0]["bbox"] == [0, 0, 10, 10]
    assert data["preview_url"] == "/files/mock.preview.jpg"
