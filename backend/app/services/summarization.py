import logging
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from app.database.models import Document, DocumentChunk, Summary
from app.core.config import settings

logger = logging.getLogger("researchmind.summarization")


def _get_gemini_service():
    """Lazy import of gemini_service to avoid protobuf issues on Python 3.14."""
    from app.services.gemini_service import gemini_service
    return gemini_service


SUMMARIZATION_SYSTEM_PROMPT = (
    "You are ResearchMind AI, an expert academic research assistant. "
    "Generate a comprehensive, structured summary of the research paper based on the provided excerpts.\n\n"
    "The summary MUST include these sections:\n"
    "1. Paper Title - The title of the paper\n"
    "2. Research Problem - What problem does this paper address?\n"
    "3. Research Objectives - What are the main goals/questions?\n"
    "4. Methodology - What methods/approaches were used?\n"
    "5. Dataset Information - What datasets were used (if mentioned)?\n"
    "6. Algorithms & Technologies - Key algorithms, models, or technologies\n"
    "7. Important Findings - Key results and discoveries\n"
    "8. Results & Observations - Detailed results and observations\n"
    "9. Limitations - Limitations acknowledged by authors or apparent\n"
    "10. Conclusion - Main conclusions and implications\n\n"
    "Format each section clearly with headers. Base the summary ONLY on the provided content. "
    "If a section cannot be determined from the text, state 'Not specified in the provided excerpts.'"
)


def get_document_chunks_for_summary(db: Session, document_id: int, max_chunks: int = 20) -> List[DocumentChunk]:
    """Get chunks for summarization, prioritizing early and late sections."""
    chunks = db.query(DocumentChunk).filter(
        DocumentChunk.document_id == document_id
    ).order_by(DocumentChunk.chunk_index).all()
    
    if len(chunks) <= max_chunks:
        return chunks
    
    # Take first chunks (intro), middle, and last chunks (conclusion)
    first_n = max_chunks // 3
    last_n = max_chunks // 3
    middle_n = max_chunks - first_n - last_n
    
    selected = []
    selected.extend(chunks[:first_n])
    
    if middle_n > 0 and len(chunks) > first_n + last_n:
        middle_start = len(chunks) // 2 - middle_n // 2
        selected.extend(chunks[middle_start:middle_start + middle_n])
    
    selected.extend(chunks[-last_n:])
    
    return selected


def generate_summary(db: Session, document_id: int, user_id: int) -> Summary:
    """Generate a structured summary for a document."""
    # Verify document ownership
    document = db.query(Document).filter(
        Document.id == document_id,
        Document.user_id == user_id
    ).first()
    
    if not document:
        raise ValueError("Document not found or access denied")
    
    # Get chunks for summarization
    chunks = get_document_chunks_for_summary(db, document_id)
    
    if not chunks:
        raise ValueError("No content available for summarization")
    
    # Prepare content
    content_parts = []
    for chunk in chunks:
        content_parts.append(f"[Page {chunk.page_number}, Chunk {chunk.chunk_index}]\n{chunk.content}")
    
    full_content = "\n\n---\n\n".join(content_parts)
    
    # Truncate if too long (Gemini has context limits)
    max_chars = 100000  # Conservative limit
    if len(full_content) > max_chars:
        full_content = full_content[:max_chars] + "\n\n[Content truncated...]"
    
    prompt = f"""Please generate a comprehensive structured summary of this research paper.

Document: {document.filename}

Content excerpts:
{full_content}"""
    
    # Generate summary
    gemini = _get_gemini_service()
    summary_text = gemini.generate_structured_response(
        prompt=prompt,
        system_instruction=SUMMARIZATION_SYSTEM_PROMPT,
        temperature=0.2,
        max_output_tokens=4096
    )
    
    # Save to database
    summary = Summary(
        user_id=user_id,
        document_id=document_id,
        content=summary_text
    )
    db.add(summary)
    db.flush()
    
    logger.info(f"Generated summary for document {document_id}")
    return summary


def get_existing_summary(db: Session, document_id: int, user_id: int) -> Optional[Summary]:
    """Get existing summary for a document."""
    return db.query(Summary).filter(
        Summary.document_id == document_id,
        Summary.user_id == user_id
    ).order_by(Summary.created_at.desc()).first()