import os
import shutil
import logging
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.dependencies import get_db, get_current_user
from app.core.config import settings
from app.database.models import User, Document, DocumentChunk, DocumentType, DocumentStatus
from app.schemas.documents import DocumentResponse, DocumentDetailResponse, DocumentListResponse, ChunkResponse
from app.services import (
    validate_pdf_file,
    extract_text_from_pdf,
    extract_pdf_metadata,
    preprocess_document_text,
    chunk_pages,
    embedding_service,
    get_user_vector_store,
    get_page_count
)
from app.utils.file_validation import validate_pdf_file as validate_pdf, generate_unique_filename

router = APIRouter(tags=["Documents"])
logger = logging.getLogger("researchmind.api.documents")


@router.post("/upload", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Upload a single PDF document."""
    # Validate file
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided")
    
    # Generate unique filename
    unique_filename = generate_unique_filename(file.filename, current_user.id)
    file_path = os.path.join(settings.UPLOAD_DIR, unique_filename)
    
    # Save file
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        logger.error(f"Failed to save file: {e}")
        raise HTTPException(status_code=500, detail="Failed to save file")
    
    # Validate PDF
    valid, msg = validate_pdf(file_path, file.filename)
    if not valid:
        os.remove(file_path)
        raise HTTPException(status_code=400, detail=msg)
    
    # Validate with PyMuPDF
    valid, msg = validate_pdf_file(file_path)
    if not valid:
        os.remove(file_path)
        raise HTTPException(status_code=400, detail=msg)
    
    # Get file info
    file_size = os.path.getsize(file_path)
    page_count = get_page_count(file_path)
    metadata = extract_pdf_metadata(file_path)
    
    # Create document record
    document = Document(
        user_id=current_user.id,
        filename=file.filename,
        file_path=file_path,
        document_type=DocumentType.PDF,
        status=DocumentStatus.PROCESSING,
        page_count=page_count,
        file_size=file_size,
        doc_metadata=metadata
    )
    db.add(document)
    db.commit()
    db.refresh(document)
    
    # Process document asynchronously (in background)
    # For now, process synchronously
    try:
        process_document(document, db)
        document.status = DocumentStatus.COMPLETED
    except Exception as e:
        logger.error(f"Document processing failed: {e}")
        document.status = DocumentStatus.FAILED
    db.commit()
    db.refresh(document)
    
    return document


@router.post("/upload/multiple", response_model=List[DocumentResponse], status_code=status.HTTP_201_CREATED)
async def upload_multiple_documents(
    files: List[UploadFile] = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Upload multiple PDF documents."""
    if len(files) > 10:
        raise HTTPException(status_code=400, detail="Maximum 10 files per request")
    
    documents = []
    for file in files:
        if not file.filename:
            continue
        
        unique_filename = generate_unique_filename(file.filename, current_user.id)
        file_path = os.path.join(settings.UPLOAD_DIR, unique_filename)
        
        try:
            with open(file_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
        except Exception:
            continue
        
        valid, msg = validate_pdf(file_path, file.filename)
        if not valid:
            os.remove(file_path)
            continue
        
        valid, msg = validate_pdf_file(file_path)
        if not valid:
            os.remove(file_path)
            continue
        
        file_size = os.path.getsize(file_path)
        page_count = get_page_count(file_path)
        metadata = extract_pdf_metadata(file_path)
        
        document = Document(
            user_id=current_user.id,
            filename=file.filename,
            file_path=file_path,
            document_type=DocumentType.PDF,
            status=DocumentStatus.PROCESSING,
            page_count=page_count,
            file_size=file_size,
            doc_metadata=metadata
        )
        db.add(document)
        documents.append(document)
    
    db.commit()
    
    # Process each document
    for document in documents:
        db.refresh(document)
        try:
            process_document(document, db)
            document.status = DocumentStatus.COMPLETED
        except Exception as e:
            logger.error(f"Document processing failed: {e}")
            document.status = DocumentStatus.FAILED
    
    db.commit()
    for doc in documents:
        db.refresh(doc)
    
    return documents


def process_document(document: Document, db: Session):
    """Process document: extract text, chunk, embed, index."""
    # Extract text
    full_text, page_texts, _ = extract_text_from_pdf(document.file_path)
    
    # Preprocess
    _, cleaned_pages = preprocess_document_text(full_text, page_texts)
    
    # Chunk
    chunks_data = chunk_pages(
        cleaned_pages,
        document_id=document.id,
        user_id=document.user_id
    )
    
    if not chunks_data:
        logger.warning(f"No chunks generated for document {document.id}")
        raise ValueError("No content could be extracted from the PDF")
    
    # Generate embeddings
    chunk_texts = [c["content"] for c in chunks_data]
    embeddings = embedding_service.generate_embeddings(chunk_texts)
    
    # Save chunks to database
    for i, chunk_data in enumerate(chunks_data):
        chunk = DocumentChunk(
            document_id=document.id,
            chunk_index=chunk_data["chunk_index"],
            page_number=chunk_data["page_number"],
            content=chunk_data["content"],
            embedding=embeddings[i].tolist()
        )
        db.add(chunk)
    
    db.commit()
    
    # Add to vector store
    vector_store = get_user_vector_store(document.user_id)
    metadata_list = []
    for i, chunk_data in enumerate(chunks_data):
        metadata_list.append({
            "document_id": document.id,
            "document_name": document.filename,
            "chunk_index": chunk_data["chunk_index"],
            "page_number": chunk_data["page_number"],
            "content": chunk_data["content"]
        })
    
    vector_store.add_vectors(embeddings, metadata_list)
    logger.info(f"Processed document {document.id}: {len(chunks_data)} chunks indexed")


@router.get("/", response_model=DocumentListResponse)
def list_documents(
    page: int = 1,
    per_page: int = 20,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List user's documents."""
    query = db.query(Document).filter(Document.user_id == current_user.id).order_by(Document.created_at.desc())
    total = query.count()
    documents = query.offset((page - 1) * per_page).limit(per_page).all()
    
    return DocumentListResponse(documents=documents, total=total)


@router.get("/{document_id}", response_model=DocumentDetailResponse)
def get_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get document details."""
    document = db.query(Document).filter(
        Document.id == document_id,
        Document.user_id == current_user.id
    ).first()
    
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    return document


@router.get("/{document_id}/chunks", response_model=List[ChunkResponse])
def get_document_chunks(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get document chunks."""
    document = db.query(Document).filter(
        Document.id == document_id,
        Document.user_id == current_user.id
    ).first()
    
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    chunks = db.query(DocumentChunk).filter(
        DocumentChunk.document_id == document_id
    ).order_by(DocumentChunk.chunk_index).all()
    
    return chunks


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a document and its associated data."""
    document = db.query(Document).filter(
        Document.id == document_id,
        Document.user_id == current_user.id
    ).first()
    
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Delete file
    if os.path.exists(document.file_path):
        os.remove(document.file_path)
    
    # Delete from vector store
    vector_store = get_user_vector_store(current_user.id)
    vector_store.delete_document_vectors(document_id)
    
    # Delete from database (cascades to chunks, summaries)
    db.delete(document)
    db.commit()
    
    return None