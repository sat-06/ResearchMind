import logging
import numpy as np
from typing import List, Dict, Any, Optional
from app.services.embedding_service import embedding_service
from app.services.vector_store import get_user_vector_store
from app.core.config import settings

logger = logging.getLogger("researchmind.retrieval")


def retrieve_relevant_chunks(
    user_id: int,
    query: str,
    document_ids: Optional[List[int]] = None,
    top_k: int = None
) -> List[Dict[str, Any]]:
    """
    Retrieve relevant document chunks for a query.
    """
    top_k = top_k or settings.TOP_K
    
    # Generate query embedding
    query_embedding = embedding_service.generate_embedding(query)
    
    # Get user's vector store
    vector_store = get_user_vector_store(user_id)
    
    # Search
    results = vector_store.search(query_embedding, top_k=top_k * 2)  # Get more for filtering
    
    # Filter by document_ids if provided
    if document_ids:
        results = [r for r in results if r.get("document_id") in document_ids]
    
    # Limit to top_k
    results = results[:top_k]
    
    logger.info(f"Retrieved {len(results)} chunks for user {user_id}, query: '{query[:50]}...'")
    return results


def format_context_for_llm(retrieved_chunks: List[Dict[str, Any]]) -> str:
    """
    Format retrieved chunks into context for LLM.
    """
    if not retrieved_chunks:
        return "No relevant documents found."
    
    context_parts = []
    for i, chunk in enumerate(retrieved_chunks):
        doc_name = chunk.get("document_name", f"Document {chunk.get('document_id')}")
        page_num = chunk.get("page_number", "Unknown")
        content = chunk.get("content", "")
        
        context_parts.append(
            f"[Source {i+1}: {doc_name}, Page {page_num}]\n{content}\n"
        )
    
    return "\n".join(context_parts)


def prepare_sources_for_response(retrieved_chunks: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Prepare source citations for API response.
    """
    sources = []
    for i, chunk in enumerate(retrieved_chunks):
        sources.append({
            "source_index": i + 1,
            "document_id": chunk.get("document_id"),
            "document_name": chunk.get("document_name", f"Document {chunk.get('document_id')}"),
            "page_number": chunk.get("page_number"),
            "chunk_index": chunk.get("chunk_index"),
            "excerpt": chunk.get("content", "")[:300] + "..." if len(chunk.get("content", "")) > 300 else chunk.get("content", ""),
            "similarity_score": chunk.get("similarity_score", 0.0)
        })
    return sources