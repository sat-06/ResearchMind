import os
import shutil
import logging
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.dependencies import get_db, get_current_user
from app.core.config import settings
from app.database.models import User, ScannedNote, DocumentChunk, DocumentStatus
from app.schemas.users import ScannedNoteResponse, ScannedNoteUpdate
from app.services import ocr_service, embedding_service, get_user_vector_store, chunk_text
from app.utils.file_validation import validate_image_file, generate_unique_filename

router = APIRouter(tags=["Scanned Notes"])
logger = logging.getLogger("researchmind.api.scanned_notes")


@router.post("/upload", response_model=ScannedNoteResponse, status_code=status.HTTP_201_CREATED)
async def upload_scanned_note(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Upload a scanned note image for OCR processing."""
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided")
    
    # Generate unique filename
    unique_filename = generate_unique_filename(file.filename, current_user.id)
    file_path = os.path.join(settings.SCANNED_NOTES_DIR, unique_filename)
    
    # Save file
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        logger.error(f"Failed to save file: {e}")
        raise HTTPException(status_code=500, detail="Failed to save file")
    
    # Validate image
    valid, msg = validate_image_file(file_path, file.filename)
    if not valid:
        os.remove(file_path)
        raise HTTPException(status_code=400, detail=msg)
    
    # Create record
    scanned_note = ScannedNote(
        user_id=current_user.id,
        image_path=file_path,
        status=DocumentStatus.PROCESSING
    )
    db.add(scanned_note)
    db.commit()
    db.refresh(scanned_note)
    
    # Process OCR
    try:
        extracted_text, metadata = ocr_service.extract_text(file_path)
        
        scanned_note.extracted_text = extracted_text
        scanned_note.status = DocumentStatus.COMPLETED
        db.commit()
        db.refresh(scanned_note)
        
        # If text extracted, add to vector store for search
        if extracted_text and len(extracted_text.strip()) > 50:
            index_scanned_note_text(scanned_note, extracted_text, db)
        
    except Exception as e:
        logger.error(f"OCR processing failed: {e}")
        scanned_note.status = DocumentStatus.FAILED
        db.commit()
    
    return scanned_note


def index_scanned_note_text(scanned_note: ScannedNote, text: str, db: Session):
    """Index scanned note text for retrieval."""
    try:
        # Chunk the text
        chunks_data = chunk_text(
            text=text,
            page_number=1,
            document_id=scanned_note.id,
            user_id=scanned_note.user_id,
            chunk_size=settings.CHUNK_SIZE,
            chunk_overlap=settings.CHUNK_OVERLAP
        )
        
        if not chunks_data:
            return
        
        # Generate embeddings
        chunk_texts = [c["content"] for c in chunks_data]
        embeddings = embedding_service.generate_embeddings(chunk_texts)
        
        # Add to vector store
        # Use a prefixed ID to avoid collision with PDF documents
        vector_store = get_user_vector_store(scanned_note.user_id)
        metadata_list = []
        for chunk_data in chunks_data:
            metadata_list.append({
                "document_id": f"sn_{scanned_note.id}",  # Prefix to avoid collision
                "document_name": f"Scanned Note: {os.path.basename(scanned_note.image_path)}",
                "chunk_index": chunk_data["chunk_index"],
                "page_number": chunk_data["page_number"],
                "content": chunk_data["content"],
                "source_type": "scanned_note"
            })
        
        vector_store.add_vectors(embeddings, metadata_list)
        logger.info(f"Indexed scanned note {scanned_note.id}: {len(chunks_data)} chunks")
        
    except Exception as e:
        logger.error(f"Failed to index scanned note {scanned_note.id}: {e}")


@router.get("/", response_model=List[ScannedNoteResponse])
def list_scanned_notes(
    page: int = 1,
    per_page: int = 20,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List user's scanned notes."""
    notes = db.query(ScannedNote).filter(
        ScannedNote.user_id == current_user.id
    ).order_by(ScannedNote.created_at.desc()).offset((page - 1) * per_page).limit(per_page).all()
    
    return notes


@router.get("/{note_id}", response_model=ScannedNoteResponse)
def get_scanned_note(
    note_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get scanned note details."""
    note = db.query(ScannedNote).filter(
        ScannedNote.id == note_id,
        ScannedNote.user_id == current_user.id
    ).first()
    
    if not note:
        raise HTTPException(status_code=404, detail="Scanned note not found")
    
    return note


@router.put("/{note_id}", response_model=ScannedNoteResponse)
def update_scanned_note(
    note_id: int,
    update_data: ScannedNoteUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update scanned note extracted text (manual correction)."""
    note = db.query(ScannedNote).filter(
        ScannedNote.id == note_id,
        ScannedNote.user_id == current_user.id
    ).first()
    
    if not note:
        raise HTTPException(status_code=404, detail="Scanned note not found")
    
    old_text = note.extracted_text
    note.extracted_text = update_data.extracted_text
    db.commit()
    db.refresh(note)
    
    # Re-index if text changed significantly
    if update_data.extracted_text != old_text:
        # Remove old vectors from vector store (use prefixed ID)
        vector_store = get_user_vector_store(current_user.id)
        vector_store.delete_document_vectors(f"sn_{note_id}")
        
        # Add new vectors if text is substantial
        if len(update_data.extracted_text.strip()) > 50:
            index_scanned_note_text(note, update_data.extracted_text, db)
    
    return note


@router.delete("/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_scanned_note(
    note_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a scanned note."""
    note = db.query(ScannedNote).filter(
        ScannedNote.id == note_id,
        ScannedNote.user_id == current_user.id
    ).first()
    
    if not note:
        raise HTTPException(status_code=404, detail="Scanned note not found")
    
    # Delete file
    if os.path.exists(note.image_path):
        os.remove(note.image_path)
    
    # Delete from vector store (use prefixed ID)
    vector_store = get_user_vector_store(current_user.id)
    vector_store.delete_document_vectors(f"sn_{note_id}")
    
    db.delete(note)
    db.commit()
    return None