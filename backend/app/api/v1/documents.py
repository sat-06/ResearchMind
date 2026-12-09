import os
import shutil
import logging
from typing import List, Optional

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
    UploadFile,
    File
)
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.dependencies import get_db, get_current_user
from app.core.config import settings

from app.database.models import (
    User,
    Document,
    DocumentChunk,
    DocumentType,
    DocumentStatus
)

from app.schemas.documents import (
    DocumentResponse,
    DocumentDetailResponse,
    DocumentListResponse,
    ChunkResponse
)

from app.services import (
    validate_pdf_file as validate_pdf_content,
    extract_text_from_pdf,
    extract_pdf_metadata,
    preprocess_document_text,
    chunk_pages,
    embedding_service,
    get_user_vector_store,
    get_page_count
)

from app.utils.file_validation import (
    validate_pdf_file as validate_uploaded_pdf,
    generate_unique_filename
)


router = APIRouter(tags=["Documents"])

logger = logging.getLogger("researchmind.api.documents")

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)


# ============================================================
# RESPONSE SCHEMAS FOR MULTIPLE UPLOADS
# ============================================================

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


# ============================================================
# HELPER FUNCTIONS
# ============================================================

def save_uploaded_file(file: UploadFile, user_id: int):
    """Save and validate an uploaded PDF."""

    if not file.filename:
        raise ValueError("No filename provided")

    unique_filename = generate_unique_filename(
        file.filename,
        user_id
    )

    file_path = os.path.join(
        settings.UPLOAD_DIR,
        unique_filename
    )

    try:
        file.file.seek(0)

        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # Validate extension, MIME type, signature and file size.
        valid, message = validate_uploaded_pdf(
            file_path,
            file.filename
        )

        if not valid:
            raise ValueError(message)

        # Validate the actual PDF structure using PyMuPDF.
        valid, message = validate_pdf_content(file_path)

        if not valid:
            raise ValueError(message)

        page_count = get_page_count(file_path)

        if page_count <= 0:
            raise ValueError("PDF contains no readable pages")

        return file_path, page_count

    except Exception:
        if os.path.exists(file_path):
            try:
                os.remove(file_path)
            except OSError:
                logger.exception("Could not remove invalid upload")

        raise


def create_document_record(
    file: UploadFile,
    file_path: str,
    page_count: int,
    current_user: User,
    db: Session
):
    """Create and persist a document database record."""

    file_size = os.path.getsize(file_path)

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
    db.commit()
    db.refresh(document)

    return document


# ============================================================
# DOCUMENT PROCESSING PIPELINE
# ============================================================

def process_document(document: Document, db: Session):
    """
    Process a PDF document:

    1. Extract PDF text.
    2. Clean extracted text.
    3. Generate chunks.
    4. Generate embeddings.
    5. Save chunks to database.
    6. Add embeddings to FAISS.
    """

    # Step 1: Extract PDF text.
    full_text, page_texts, extracted_page_count = (
        extract_text_from_pdf(document.file_path)
    )

    if not full_text or not full_text.strip():
        raise ValueError(
            "No extractable text found in the PDF. "
            "The document may be scanned or empty."
        )

    # Step 2: Preprocess extracted text.
    _, cleaned_pages = preprocess_document_text(
        full_text,
        page_texts
    )

    # Step 3: Generate text chunks.
    chunks_data = chunk_pages(
        cleaned_pages,
        document_id=document.id,
        user_id=document.user_id
    )

    if not chunks_data:
        raise ValueError(
            "No content could be extracted or chunked from the PDF"
        )

    # Step 4: Generate embeddings.
    chunk_texts = [
        chunk["content"]
        for chunk in chunks_data
    ]

    embeddings = embedding_service.generate_embeddings(
        chunk_texts
    )

    if len(embeddings) != len(chunks_data):
        raise ValueError(
            "Embedding count does not match generated chunk count"
        )

    # Step 5: Save chunks in the database.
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

    # Step 6: Add embeddings to the user's FAISS index.
    vector_store = get_user_vector_store(
        document.user_id
    )

    metadata_list = []

    for chunk_data in chunks_data:

        metadata_list.append({
            "document_id": document.id,
            "document_name": document.filename,
            "user_id": document.user_id,
            "source_type": "pdf",
            "chunk_index": chunk_data["chunk_index"],
            "page_number": chunk_data["page_number"],
            "content": chunk_data["content"]
        })

    vector_store.add_vectors(
        embeddings,
        metadata_list
    )

    logger.info(
        "Successfully processed document %s: %s chunks indexed",
        document.id,
        len(chunks_data)
    )


# ============================================================
# SINGLE PDF UPLOAD
# ============================================================

@router.post(
    "/upload",
    response_model=DocumentResponse,
    status_code=status.HTTP_201_CREATED
)
async def upload_document(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Upload and process a single PDF document."""

    file_path = None
    document = None

    try:

        # Save and validate uploaded file.
        file_path, page_count = save_uploaded_file(
            file,
            current_user.id
        )

        # Create database record.
        document = create_document_record(
            file,
            file_path,
            page_count,
            current_user,
            db
        )

        # Process PDF.
        try:
            process_document(document, db)

            document.status = DocumentStatus.COMPLETED

        except Exception as e:

            logger.exception(
                "Document processing failed: %s",
                document.id
            )

            db.rollback()

            document = db.query(Document).filter(
                Document.id == document.id,
                Document.user_id == current_user.id
            ).first()

            if document:
                document.status = DocumentStatus.FAILED

        db.commit()
        db.refresh(document)

        return document

    except ValueError as e:

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

    except HTTPException:
        raise

    except Exception as e:

        db.rollback()

        logger.exception("Single document upload failed")

        if document is None and file_path and os.path.exists(file_path):
            try:
                os.remove(file_path)
            except OSError:
                logger.exception("Could not remove failed upload")

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to upload or process document"
        ) from e

    finally:
        await file.close()


# ============================================================
# MULTIPLE PDF UPLOAD
# ============================================================

@router.post(
    "/upload/multiple",
    response_model=MultipleUploadResponse,
    status_code=status.HTTP_201_CREATED
)
async def upload_multiple_documents(
    files: List[UploadFile] = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Upload multiple PDFs.

    Each file receives an individual success or failure result.
    One invalid file does not prevent other files from processing.
    """

    if not files:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No files provided"
        )

    if len(files) > 10:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Maximum 10 files per request"
        )

    results = []

    for file in files:

        filename = file.filename or "unnamed_file"
        file_path = None
        document = None

        try:

            # Save and validate the uploaded PDF.
            file_path, page_count = save_uploaded_file(
                file,
                current_user.id
            )

            # Create document record.
            document = create_document_record(
                file,
                file_path,
                page_count,
                current_user,
                db
            )

            # Process document.
            try:

                process_document(document, db)

                document.status = DocumentStatus.COMPLETED
                db.commit()
                db.refresh(document)

                results.append(
                    MultipleUploadItem(
                        filename=filename,
                        success=True,
                        document_id=document.id,
                        status="completed"
                    )
                )

            except Exception as e:

                logger.exception(
                    "Processing failed for document %s",
                    document.id
                )

                db.rollback()

                document = db.query(Document).filter(
                    Document.id == document.id,
                    Document.user_id == current_user.id
                ).first()

                if document:
                    document.status = DocumentStatus.FAILED
                    db.commit()

                results.append(
                    MultipleUploadItem(
                        filename=filename,
                        success=False,
                        document_id=document.id if document else None,
                        status="failed",
                        error="Document processing failed"
                    )
                )

        except Exception as e:

            db.rollback()

            logger.exception(
                "Upload failed for file: %s",
                filename
            )

            if file_path and os.path.exists(file_path):
                try:
                    os.remove(file_path)
                except OSError:
                    logger.exception(
                        "Could not remove failed file: %s",
                        file_path
                    )

            results.append(
                MultipleUploadItem(
                    filename=filename,
                    success=False,
                    status="failed",
                    error=str(e)
                )
            )

        finally:
            await file.close()

    successful = sum(
        1 for item in results if item.success
    )

    failed = len(results) - successful

    return MultipleUploadResponse(
        total_files=len(files),
        successful_uploads=successful,
        failed_uploads=failed,
        results=results
    )


# ============================================================
# LIST USER DOCUMENTS
# ============================================================

@router.get(
    "/",
    response_model=DocumentListResponse
)
def list_documents(
    page: int = 1,
    per_page: int = 20,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List documents belonging to the authenticated user."""

    if page < 1:
        raise HTTPException(
            status_code=400,
            detail="Page must be greater than zero"
        )

    if per_page < 1 or per_page > 100:
        raise HTTPException(
            status_code=400,
            detail="per_page must be between 1 and 100"
        )

    query = db.query(Document).filter(
        Document.user_id == current_user.id
    ).order_by(
        Document.created_at.desc()
    )

    total = query.count()

    documents = query.offset(
        (page - 1) * per_page
    ).limit(per_page).all()

    return DocumentListResponse(
        documents=documents,
        total=total
    )


# ============================================================
# GET DOCUMENT DETAILS
# ============================================================

@router.get(
    "/{document_id}",
    response_model=DocumentDetailResponse
)
def get_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get details of a specific user document."""

    document = db.query(Document).filter(
        Document.id == document_id,
        Document.user_id == current_user.id
    ).first()

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    return document


# ============================================================
# GET DOCUMENT CHUNKS
# ============================================================

@router.get(
    "/{document_id}/chunks",
    response_model=List[ChunkResponse]
)
def get_document_chunks(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Retrieve chunks belonging to a specific user document."""

    document = db.query(Document).filter(
        Document.id == document_id,
        Document.user_id == current_user.id
    ).first()

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    chunks = db.query(DocumentChunk).filter(
        DocumentChunk.document_id == document_id
    ).order_by(
        DocumentChunk.chunk_index
    ).all()

    return chunks


# ============================================================
# DELETE DOCUMENT
# ============================================================

@router.delete(
    "/{document_id}",
    status_code=status.HTTP_204_NO_CONTENT
)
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
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    file_path = document.file_path

    try:

        # Remove vectors first.
        vector_store = get_user_vector_store(
            current_user.id
        )

        vector_store.delete_document_vectors(
            document_id
        )

        # Delete database record.
        # SQLAlchemy relationships cascade to document chunks
        # and summaries as defined in the database models.
        db.delete(document)
        db.commit()

        # Remove physical file after successful DB deletion.
        if file_path and os.path.exists(file_path):
            try:
                os.remove(file_path)
            except OSError:
                logger.exception(
                    "Database record deleted, but file cleanup failed: %s",
                    file_path
                )

    except Exception as e:

        db.rollback()

        logger.exception(
            "Failed to delete document %s",
            document_id
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete document safely"
        ) from e

    return None
