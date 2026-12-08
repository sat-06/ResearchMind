import logging
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from app.services.retrieval import retrieve_relevant_chunks, format_context_for_llm, prepare_sources_for_response
from app.database.models import Conversation, Message, Document
from app.core.config import settings

logger = logging.getLogger("researchmind.research")


def _get_gemini_service():
    """Lazy import of gemini_service to avoid protobuf issues on Python 3.14."""
    from app.services.gemini_service import gemini_service
    return gemini_service


RESEARCH_SYSTEM_PROMPT = """You are ResearchMind AI, an expert academic research assistant. Your role is to help researchers understand, analyze, and synthesize academic papers.

Guidelines:
1. Answer ONLY based on the provided document excerpts. Do not use external knowledge.
2. If the documents don't contain the answer, clearly state this.
3. Cite sources using the format [Source X] where X corresponds to the provided sources.
4. Be precise, academic, and evidence-based in your responses.
5. Distinguish between what the documents say and what you infer.
6. For follow-up questions, maintain context from the conversation history.

When citing, use the source numbers provided in the context. Each source shows the document name and page number."""


def build_research_prompt(
    question: str,
    context: str,
    conversation_history: Optional[List[Dict[str, str]]] = None
) -> str:
    """Build the complete prompt for research questions."""
    
    prompt_parts = []
    
    if conversation_history:
        prompt_parts.append("Previous conversation:")
        for msg in conversation_history[-4:]:  # Last 4 messages for context
            role = "User" if msg["role"] == "user" else "Assistant"
            prompt_parts.append(f"{role}: {msg['content']}")
        prompt_parts.append("")
    
    prompt_parts.append("Relevant document excerpts:")
    prompt_parts.append(context)
    prompt_parts.append("")
    prompt_parts.append(f"Question: {question}")
    prompt_parts.append("")
    prompt_parts.append("Provide a comprehensive, evidence-based answer with citations.")
    
    return "\n".join(prompt_parts)


def answer_research_question(
    db: Session,
    user_id: int,
    question: str,
    document_ids: Optional[List[int]] = None,
    conversation_id: Optional[int] = None
) -> Dict[str, Any]:
    """
    Main RAG pipeline for answering research questions.
    """
    # Retrieve relevant chunks
    retrieved_chunks = retrieve_relevant_chunks(
        user_id=user_id,
        query=question,
        document_ids=document_ids,
        top_k=settings.TOP_K
    )
    
    # Format context
    context = format_context_for_llm(retrieved_chunks)
    
    # Get conversation history if continuing
    conversation_history = None
    if conversation_id:
        conversation = db.query(Conversation).filter(
            Conversation.id == conversation_id,
            Conversation.user_id == user_id
        ).first()
        if conversation:
            messages = db.query(Message).filter(
                Message.conversation_id == conversation_id
            ).order_by(Message.created_at).all()
            conversation_history = [
                {"role": m.role, "content": m.content} for m in messages
            ]
    
    # Build prompt
    prompt = build_research_prompt(question, context, conversation_history)
    
    # Generate answer
    gemini = _get_gemini_service()
    answer = gemini.generate_response(
        prompt=prompt,
        system_instruction=RESEARCH_SYSTEM_PROMPT,
        temperature=0.3
    )
    
    # Prepare sources
    sources = prepare_sources_for_response(retrieved_chunks)
    
    return {
        "answer": answer,
        "sources": sources,
        "retrieved_count": len(retrieved_chunks)
    }


def create_or_get_conversation(
    db: Session,
    user_id: int,
    conversation_id: Optional[int],
    title: Optional[str] = None
) -> Conversation:
    """Create new conversation or get existing one."""
    if conversation_id:
        conversation = db.query(Conversation).filter(
            Conversation.id == conversation_id,
            Conversation.user_id == user_id
        ).first()
        if conversation:
            return conversation
    
    # Create new conversation
    if not title:
        title = "New Research Conversation"
    
    conversation = Conversation(
        user_id=user_id,
        title=title
    )
    db.add(conversation)
    db.flush()
    return conversation


def save_message(
    db: Session,
    conversation_id: int,
    role: str,
    content: str,
    sources: Optional[List[Dict[str, Any]]] = None
) -> Message:
    """Save a message to the conversation."""
    message = Message(
        conversation_id=conversation_id,
        role=role,
        content=content,
        sources=sources
    )
    db.add(message)
    return message