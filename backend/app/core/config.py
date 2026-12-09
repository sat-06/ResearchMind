from pydantic_settings import BaseSettings
from pydantic import Field
from typing import Optional
import os


class Settings(BaseSettings):
    # Gemini API
    GEMINI_API_KEY: str = Field(default="", validation_alias="GEMINI_API_KEY")
    GEMINI_MODEL: str = Field(default="gemini-1.5-flash", validation_alias="GEMINI_MODEL")

    CORS_ORIGINS: str = Field(
    default="http://localhost:3000,http://127.0.0.1:3000",
    validation_alias="CORS_ORIGINS"
    )

    # JWT Authentication
    SECRET_KEY: str = Field(default="your-super-secret-key-change-in-production-min-32-chars", validation_alias="SECRET_KEY")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=30, validation_alias="ACCESS_TOKEN_EXPIRE_MINUTES")
    ALGORITHM: str = "HS256"

    # Database
    DATABASE_URL: str = Field(default="sqlite:///./researchmind.db", validation_alias="DATABASE_URL")

    # Backend Server
    BACKEND_HOST: str = Field(default="127.0.0.1", validation_alias="BACKEND_HOST")
    BACKEND_PORT: int = Field(default=8000, validation_alias="BACKEND_PORT")

    # Embedding Model
    EMBEDDING_MODEL: str = Field(default="sentence-transformers/all-MiniLM-L6-v2", validation_alias="EMBEDDING_MODEL")

    # Text Chunking
    CHUNK_SIZE: int = Field(default=1200, validation_alias="CHUNK_SIZE")
    CHUNK_OVERLAP: int = Field(default=200, validation_alias="CHUNK_OVERLAP")

    # Retrieval
    TOP_K: int = Field(default=5, validation_alias="TOP_K")

    # File Storage Paths
    UPLOAD_DIR: str = Field(default="data/uploads", validation_alias="UPLOAD_DIR")
    VECTOR_STORE_DIR: str = Field(default="data/vector_store", validation_alias="VECTOR_STORE_DIR")
    SCANNED_NOTES_DIR: str = Field(default="data/scanned_notes", validation_alias="SCANNED_NOTES_DIR")
    REPORT_DIR: str = Field(default="data/generated_reports", validation_alias="REPORT_DIR")

    # Upload Limits
    MAX_UPLOAD_SIZE_MB: int = Field(default=50, validation_alias="MAX_UPLOAD_SIZE_MB")

    # Tesseract OCR
    TESSERACT_CMD: Optional[str] = Field(default=None, validation_alias="TESSERACT_CMD")

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True
        extra = "ignore"


settings = Settings()

# Ensure directories exist
for dir_path in [settings.UPLOAD_DIR, settings.VECTOR_STORE_DIR, settings.SCANNED_NOTES_DIR, settings.REPORT_DIR]:
    os.makedirs(dir_path, exist_ok=True)