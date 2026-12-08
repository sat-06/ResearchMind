import logging
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from app.database.models import Document, DocumentChunk
from app.core.config import settings

logger = logging.getLogger("researchmind.comparison")


def _get_gemini_service():
    """Lazy import of gemini_service to avoid protobuf issues on Python 3.14."""
    from app.services.gemini_service import gemini_service
    return gemini_service


COMPARISON_SYSTEM_PROMPT = (
    "You are ResearchMind AI, an expert academic research assistant. "
    "Compare multiple research papers based on the provided excerpts.\n\n"
    "Generate a structured comparative analysis with these categories:\n"
    "1. Research Objectives & Problem Statements - Compare what problems each paper addresses and their goals\n"
    "2. Methodologies - Compare approaches, methods, and experimental designs\n"
    "3. Datasets - Compare datasets used (size, type, domain)\n"
    "4. Algorithms & Technologies - Compare key algorithms, models, frameworks\n"
    "5. Experimental Approaches - Compare evaluation methods, baselines, metrics\n"
    "6. Results & Findings - Compare key results, performance, discoveries\n"
    "7. Limitations - Compare acknowledged limitations\n"
    "8. Research Contributions - Compare novel contributions of each paper\n"
    "9. Similarities - Key similarities across papers\n"
    "10. Differences - Key differences across papers\n"
    "11. Strengths & Weaknesses - Relative strengths and weaknesses\n"
    "12. Potential Research Gaps - Gaps or opportunities for future work\n\n"
    "For each category, provide a comparative analysis referencing specific papers by name. "
    "Base analysis ONLY on provided content. If information is not available for a paper in a category, "
    "note 'Not specified in excerpts.'"
)


def get_document_chunks_for_comparison(db: Session, document_ids: List[int], max_chunks_per_doc: int = 10) -> Dict[int, List[DocumentChunk]]:
    """Get representative chunks from each document for comparison."""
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


def compare_documents(db: Session, user_id: int, document_ids: List[int]) -> Dict[str, Any]:
    """Compare multiple documents."""
    # Verify ownership
    documents = db.query(Document).filter(
        Document.id.in_(document_ids),
        Document.user_id == user_id
    ).all()
    
    if len(documents) != len(document_ids):
        raise ValueError("Some documents not found or access denied")
    
    if len(documents) < 2:
        raise ValueError("At least 2 documents required for comparison")
    
    # Get chunks for each document
    doc_chunks = get_document_chunks_for_comparison(db, document_ids)
    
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
    
    # Build comparison prompt
    prompt_parts = ["Compare the following research papers:\n"]
    
    for doc_id, info in doc_contents.items():
        content = info["content"]
        # Truncate per document
        if len(content) > 30000:
            content = content[:30000] + "\n\n[Content truncated...]"
        prompt_parts.append(f"=== PAPER: {info['name']} ===\n{content}\n")
    
    prompt = "\n".join(prompt_parts)
    
    # Generate comparison
    gemini = _get_gemini_service()
    comparison_text = gemini.generate_structured_response(
        prompt=prompt,
        system_instruction=COMPARISON_SYSTEM_PROMPT,
        temperature=0.2,
        max_output_tokens=4096
    )
    
    # Parse into structured sections (simple parsing)
    sections = parse_comparison_sections(comparison_text)
    
    return {
        "document_ids": document_ids,
        "document_names": [d.filename for d in documents],
        "comparison": sections,
        "raw_text": comparison_text
    }


def parse_comparison_sections(text: str) -> List[Dict[str, Any]]:
    """Parse comparison text into structured sections."""
    sections = []
    current_section = None
    current_content = []
    
    for line in text.split('\n'):
        # Detect section headers (lines starting with numbers or **bold**)
        stripped = line.strip()
        if stripped and (stripped[0].isdigit() or stripped.startswith('**')):
            if current_section:
                sections.append({
                    "category": current_section,
                    "analysis": "\n".join(current_content).strip(),
                    "papers": {}
                })
            current_section = stripped.lstrip('0123456789. **').rstrip('**').strip()
            current_content = []
        elif current_section:
            current_content.append(line)
    
    if current_section:
        sections.append({
            "category": current_section,
            "analysis": "\n".join(current_content).strip(),
            "papers": {}
        })
    
    return sections