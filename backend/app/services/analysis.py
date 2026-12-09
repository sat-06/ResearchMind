import logging
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from app.database.models import Document, DocumentChunk
from app.core.config import settings

logger = logging.getLogger("researchmind.analysis")


def _get_gemini_service():
    """Lazy import of gemini_service to avoid protobuf issues on Python 3.14."""
    from app.services.gemini_service import gemini_service
    return gemini_service


ANALYSIS_SYSTEM_PROMPT = (
    "You are ResearchMind AI, an expert academic research analyst. "
    "Analyze the provided research papers and identify key research themes, methodologies, findings, "
    "limitations, and potential research gaps.\n\n"
    "Provide your analysis in the following structured format:\n"
    "1. Key Research Themes - Major themes and topics across the papers\n"
    "2. Common Methodologies - Frequently used methods, approaches, and experimental designs\n"
    "3. Key Findings - Important results, discoveries, and observations\n"
    "4. Limitations - Common limitations acknowledged across papers\n"
    "5. Potential Research Gaps - Areas for future research, unexplored questions, or methodological gaps\n\n"
    "For each category, provide specific insights referencing the papers by name. "
    "Base your analysis ONLY on the provided content. If information is not available, "
    "note 'Not specified in provided excerpts.'"
)


def get_document_chunks_for_analysis(db: Session, document_ids: List[int], max_chunks_per_doc: int = 15) -> Dict[int, List[DocumentChunk]]:
    """Get representative chunks from each document for analysis."""
    result = {}
    
    for doc_id in document_ids:
        chunks = db.query(DocumentChunk).filter(
            DocumentChunk.document_id == doc_id
        ).order_by(DocumentChunk.chunk_index).all()
        
        if len(chunks) <= max_chunks_per_doc:
            result[doc_id] = chunks
        else:
            # Sample from beginning, middle, end
            first_n = max_chunks_per_doc // 3
            last_n = max_chunks_per_doc // 3
            middle_n = max_chunks_per_doc - first_n - last_n
            
            selected = []
            selected.extend(chunks[:first_n])
            
            if middle_n > 0 and len(chunks) > first_n + last_n:
                middle_start = len(chunks) // 2 - middle_n // 2
                selected.extend(chunks[middle_start:middle_start + middle_n])
            
            selected.extend(chunks[-last_n:])
            result[doc_id] = selected
    
    return result


def analyze_documents(db: Session, user_id: int, document_ids: List[int], focus: Optional[str] = None) -> Dict[str, Any]:
    """Analyze multiple documents for research themes, methodologies, findings, limitations, and gaps."""
    # Verify ownership
    documents = db.query(Document).filter(
        Document.id.in_(document_ids),
        Document.user_id == user_id
    ).all()
    
    if len(documents) != len(document_ids):
        raise ValueError("Some documents not found or access denied")
    
    if len(documents) < 1:
        raise ValueError("At least 1 document required for analysis")
    
    # Get chunks for each document
    doc_chunks = get_document_chunks_for_analysis(db, document_ids)
    
    # Prepare content for each document
    doc_contents = {}
    for doc in documents:
        chunks = doc_chunks.get(doc.id, [])
        content_parts = []
        for chunk in chunks:
            content_parts.append(f"[Page {chunk.page_number}]\n{chunk.content}")
        doc_contents[doc.id] = {
            "name": doc.filename,
            "content": "\n\n---\n\n".join(content_parts)
        }
    
    # Build analysis prompt
    prompt_parts = [f"Analyze the following {len(documents)} research paper(s).\n"]
    
    if focus:
        prompt_parts.append(f"Focus area: {focus}\n")
    
    for doc_id, info in doc_contents.items():
        content = info["content"]
        # Truncate per document
        if len(content) > 30000:
            content = content[:30000] + "\n\n[Content truncated...]"
        prompt_parts.append(f"=== PAPER: {info['name']} ===\n{content}\n")
    
    prompt = "\n".join(prompt_parts)
    
    # Generate analysis
    gemini = _get_gemini_service()
    analysis_text = gemini.generate_structured_response(
        prompt=prompt,
        system_instruction=ANALYSIS_SYSTEM_PROMPT,
        temperature=0.2,
        max_output_tokens=4096
    )
    
    # Parse into structured sections
    sections = parse_analysis_sections(analysis_text)
    
    return {
        "document_ids": document_ids,
        "document_names": [d.filename for d in documents],
        "analysis": sections,
        "raw_text": analysis_text
    }


def parse_analysis_sections(text: str) -> List[Dict[str, Any]]:
    """Parse analysis text into structured sections."""
    sections = []
    current_section = None
    current_content = []
    
    for line in text.split('\n'):
        stripped = line.strip()
        # Detect section headers (lines starting with numbers or **bold**)
        if stripped and (stripped[0].isdigit() or stripped.startswith('**')):
            if current_section:
                sections.append({
                    "category": current_section,
                    "analysis": "\n".join(current_content).strip()
                })
            current_section = stripped.lstrip('0123456789. **').rstrip('**').strip()
            current_content = []
        elif current_section:
            current_content.append(line)
    
    if current_section:
        sections.append({
            "category": current_section,
            "analysis": "\n".join(current_content).strip()
        })
    
    return sections