from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


class ResearchQuery(BaseModel):
    question: str = Field(..., min_length=1, max_length=2000)
    document_ids: Optional[List[int]] = None
    conversation_id: Optional[int] = None


class SourceCitation(BaseModel):
    document_id: int
    document_name: str
    page_number: int
    chunk_index: int
    excerpt: str


class ResearchResponse(BaseModel):
    answer: str
    sources: List[SourceCitation]
    conversation_id: int


class ConversationCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=500)


class ConversationResponse(BaseModel):
    id: int
    title: str
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class MessageResponse(BaseModel):
    id: int
    role: str
    content: str
    sources: Optional[List[SourceCitation]] = None
    created_at: datetime

    class Config:
        from_attributes = True


class ConversationDetailResponse(ConversationResponse):
    messages: List[MessageResponse] = []