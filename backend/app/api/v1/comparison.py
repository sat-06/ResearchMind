from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.core.dependencies import get_db, get_current_user
from app.database.models import User, Document
from app.schemas.chat import ComparisonRequest, ComparisonResponse
from app.services import compare_documents
from datetime import datetime

router = APIRouter(prefix="/comparison", tags=["Paper Comparison"])


@router.post("/", response_model=ComparisonResponse)
def compare_papers(
    request: ComparisonRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Compare multiple research papers."""
    # Verify ownership of all documents
    documents = db.query(Document).filter(
        Document.id.in_(request.document_ids),
        Document.user_id == current_user.id
    ).all()
    
    if len(documents) != len(request.document_ids):
        raise HTTPException(status_code=403, detail="Access denied to one or more documents")
    
    # Check all documents are processed
    for doc in documents:
        if doc.status.value != "completed":
            raise HTTPException(status_code=400, detail=f"Document '{doc.filename}' not fully processed")
    
    # Perform comparison
    try:
        result = compare_documents(db, current_user.id, request.document_ids)
        
        return ComparisonResponse(
            document_ids=result["document_ids"],
            comparison=result["comparison"],
            created_at=datetime.utcnow()
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Comparison failed: {str(e)}")