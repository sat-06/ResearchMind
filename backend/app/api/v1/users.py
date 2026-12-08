from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.dependencies import get_db, get_current_user
from app.database.models import User, Document, Conversation, Summary, ScannedNote, Report
from app.schemas.users import UserProfileResponse

router = APIRouter(prefix="/users", tags=["User Profile"])


@router.get("/profile", response_model=UserProfileResponse)
def get_user_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get current user profile with statistics."""
    # Count user's resources
    document_count = db.query(Document).filter(Document.user_id == current_user.id).count()
    conversation_count = db.query(Conversation).filter(Conversation.user_id == current_user.id).count()
    summary_count = db.query(Summary).filter(Summary.user_id == current_user.id).count()
    scanned_note_count = db.query(ScannedNote).filter(ScannedNote.user_id == current_user.id).count()
    report_count = db.query(Report).filter(Report.user_id == current_user.id).count()
    
    return UserProfileResponse(
        id=current_user.id,
        email=current_user.email,
        full_name=current_user.full_name,
        is_active=current_user.is_active,
        created_at=current_user.created_at.isoformat() if current_user.created_at else "",
        document_count=document_count,
        conversation_count=conversation_count,
        summary_count=summary_count,
        scanned_note_count=scanned_note_count,
        report_count=report_count
    )


@router.put("/profile", response_model=UserProfileResponse)
def update_user_profile(
    full_name: str = None,
    email: str = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update user profile."""
    if email and email != current_user.email:
        existing = db.query(User).filter(User.email == email).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email already in use")
        current_user.email = email
    
    if full_name is not None:
        current_user.full_name = full_name
    
    db.commit()
    db.refresh(current_user)
    
    # Return updated profile with stats
    return get_user_profile(current_user, db)