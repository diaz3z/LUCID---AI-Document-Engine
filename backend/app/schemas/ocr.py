from pydantic import BaseModel


class OcrWord(BaseModel):
    text: str
    bbox: list[int]
    confidence: float


class OcrOutput(BaseModel):
    text: str
    words: list[OcrWord]
    model_used: str
    processing_time: float
    preview_url: str | None = None

