from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.dependencies import get_db, get_current_user
from app.database.models import User, Document, Summary
from app.schemas.chat import SummaryResponse
from app.services import generate_summary, get_existing_summary

router = APIRouter(prefix="/summaries", tags=["Summarization"])


@router.post("/{document_id}", response_model=SummaryResponse, status_code=status.HTTP_201_CREATED)
def create_summary(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Generate a summary for a document."""
    # Verify document ownership
    document = db.query(Document).filter(
        Document.id == document_id,
        Document.user_id == current_user.id
    ).first()
    
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    if document.status.value != "completed":
        raise HTTPException(status_code=400, detail="Document processing not completed")
    
    # Check for existing summary
    existing = get_existing_summary(db, document_id, current_user.id)
    if existing:
        return existing
    
    # Generate summary
    try:
        summary = generate_summary(db, document_id, current_user.id)
        db.commit()
        db.refresh(summary)
        return summary
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Summary generation failed: {str(e)}")


@router.get("/{document_id}", response_model=SummaryResponse)
def get_summary(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get existing summary for a document."""
    summary = get_existing_summary(db, document_id, current_user.id)
    
    if not summary:
        raise HTTPException(status_code=404, detail="Summary not found")
    
    return summary


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_summary(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a document's summary."""
    summary = db.query(Summary).filter(
        Summary.document_id == document_id,
        Summary.user_id == current_user.id
    ).first()
    
    if not summary:
        raise HTTPException(status_code=404, detail="Summary not found")
    
    db.delete(summary)
    db.commit()
    return None