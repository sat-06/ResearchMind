from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from app.database.models import DocumentType, DocumentStatus


class MultipleUploadItem(BaseModel):
    filename: str
    success: bool
    document_id: Optional[int] = None
    status: Optional[str] = None
    error: Optional[str] = None


class MultipleUploadResponse(BaseModel):
    total_files: int
    successful_uploads: int
    failed_uploads: int
    results: List[MultipleUploadItem]


class DocumentResponse(BaseModel):
    id: int
    filename: str
    document_type: DocumentType
    status: DocumentStatus
    page_count: int
    file_size: int
    created_at: datetime

    class Config:
        from_attributes = True


class DocumentDetailResponse(DocumentResponse):
    doc_metadata: Optional[dict] = None
    updated_at: Optional[datetime] = None


class DocumentListResponse(BaseModel):
    documents: List[DocumentResponse]
    total: int


class ChunkResponse(BaseModel):
    id: int
    chunk_index: int
    page_number: int
    content: str

    class Config:
        from_attributes = True