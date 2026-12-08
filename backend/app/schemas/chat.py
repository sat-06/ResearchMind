from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime


class SummaryRequest(BaseModel):
    document_id: int


class SummaryResponse(BaseModel):
    id: int
    document_id: int
    content: str
    created_at: datetime

    class Config:
        from_attributes = True


class ComparisonRequest(BaseModel):
    document_ids: List[int] = Field(..., min_length=2, max_length=10)


class ComparisonSection(BaseModel):
    category: str
    analysis: str
    papers: dict


class ComparisonResponse(BaseModel):
    document_ids: List[int]
    comparison: List[ComparisonSection]
    created_at: datetime


class AnalysisRequest(BaseModel):
    document_ids: List[int] = Field(..., min_length=1, max_length=10)
    focus: Optional[str] = None


class AnalysisResponse(BaseModel):
    document_ids: List[int]
    themes: List[str]
    methodologies: List[str]
    findings: List[str]
    limitations: List[str]
    research_gaps: List[str]
    created_at: datetime