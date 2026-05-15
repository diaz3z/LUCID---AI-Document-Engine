from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "LUCID API"
    ENV: str = "dev"
    DEBUG: bool = True

    FRONTEND_ORIGIN: str = "http://localhost:3000"

    UPLOAD_DIR: str = "uploads"
    MAX_FILE_MB: int = 10

    OCR_MAX_PDF_PAGES: int = 5
    OCR_MOCK: bool = False


settings = Settings()

