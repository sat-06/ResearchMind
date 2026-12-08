import logging
from typing import List, Dict, Any
from app.core.config import settings

logger = logging.getLogger("researchmind.chunking")


def chunk_text(
    text: str,
    page_number: int,
    document_id: int,
    user_id: int,
    chunk_size: int = None,
    chunk_overlap: int = None
) -> List[Dict[str, Any]]:
    """
    Split text into overlapping chunks.
    """
    chunk_size = chunk_size or settings.CHUNK_SIZE
    chunk_overlap = chunk_overlap or settings.CHUNK_OVERLAP
    
    if len(text) <= chunk_size:
        return [{
            "document_id": document_id,
            "user_id": user_id,
            "chunk_index": 0,
            "page_number": page_number,
            "content": text,
            "start_char": 0,
            "end_char": len(text)
        }]
    
    chunks = []
    start = 0
    chunk_index = 0
    
    while start < len(text):
        end = min(start + chunk_size, len(text))
        
        # Try to break at sentence boundary
        if end < len(text):
            # Look for sentence endings near the chunk boundary
            search_start = max(start + chunk_size - 100, start)
            sentence_end = -1
            for i in range(end - 1, search_start - 1, -1):
                if text[i] in '.!?':
                    sentence_end = i + 1
                    break
            if sentence_end > start:
                end = sentence_end
        
        chunk_text = text[start:end].strip()
        if chunk_text:
            chunks.append({
                "document_id": document_id,
                "user_id": user_id,
                "chunk_index": chunk_index,
                "page_number": page_number,
                "content": chunk_text,
                "start_char": start,
                "end_char": end
            })
            chunk_index += 1
        
        if end >= len(text):
            break
            
        start = end - chunk_overlap
        if start < 0:
            start = 0
    
    logger.info(f"Created {len(chunks)} chunks for document {document_id}, page {page_number}")
    return chunks


def chunk_pages(
    page_texts: List[Dict[str, Any]],
    document_id: int,
    user_id: int,
    chunk_size: int = None,
    chunk_overlap: int = None
) -> List[Dict[str, Any]]:
    """
    Chunk all pages and maintain page references.
    """
    all_chunks = []
    global_chunk_index = 0
    
    for page in page_texts:
        page_chunks = chunk_text(
            text=page["text"],
            page_number=page["page_number"],
            document_id=document_id,
            user_id=user_id,
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap
        )
        
        # Update global chunk indices
        for chunk in page_chunks:
            chunk["chunk_index"] = global_chunk_index
            global_chunk_index += 1
        
        all_chunks.extend(page_chunks)
    
    logger.info(f"Total chunks created for document {document_id}: {len(all_chunks)}")
    return all_chunks