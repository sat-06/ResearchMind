from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime
from app.schemas.documents import DocumentResponse
from app.schemas.chat import SummaryResponse
from app.schemas.research import ConversationResponse
from app.database.models import DocumentStatus


class ScannedNoteResponse(BaseModel):
    id: int
    image_path: str
    extracted_text: Optional[str]
    status: DocumentStatus
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class ScannedNoteUpdate(BaseModel):
    extracted_text: str


class ReportResponse(BaseModel):
    id: int
    title: str
    file_path: str
    format: str
    created_at: datetime

    class Config:
        from_attributes = True


class ReportGenerateRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=500)
    document_ids: List[int] = Field(..., min_length=1)
    format: str = Field(..., pattern="^(pdf|docx)$")
    include_summaries: bool = True
    include_comparison: bool = False
    include_analysis: bool = False


class UserProfileResponse(BaseModel):
    id: int
    email: EmailStr
    full_name: Optional[str]
    is_active: bool
    created_at: datetime
    document_count: int
    conversation_count: int
    summary_count: int
    scanned_note_count: int
    report_count: int

    class Config:
        from_attributes = True