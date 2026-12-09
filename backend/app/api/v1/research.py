import logging
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.dependencies import get_db, get_current_user
from app.database.models import User, Conversation, Message, Document
from app.schemas.research import ResearchQuery, ResearchResponse, ConversationCreate, ConversationResponse, ConversationDetailResponse, MessageResponse
from app.schemas.chat import AnalysisRequest, AnalysisResponse
from app.services import answer_research_question, create_or_get_conversation, save_message
from app.services.analysis import analyze_documents

router = APIRouter(tags=["Research Chat"])
logger = logging.getLogger("researchmind.api.research")


@router.post("/ask", response_model=ResearchResponse)
def ask_research_question(
    query: ResearchQuery,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Ask a research question about uploaded documents."""
    # Validate document ownership if document_ids provided
    if query.document_ids:
        owned_docs = db.query(Document).filter(
            Document.id.in_(query.document_ids),
            Document.user_id == current_user.id
        ).count()
        if owned_docs != len(query.document_ids):
            raise HTTPException(status_code=403, detail="Access denied to one or more documents")
    
    # Get or create conversation
    conversation = create_or_get_conversation(db, current_user.id, query.conversation_id)
    
    # If new conversation, set title from first question
    if not conversation.title or conversation.title == "New Research Conversation":
        conversation.title = query.question[:100]
    
    # Save user message
    save_message(db, conversation.id, "user", query.question)
    
    # Get answer from RAG pipeline
    result = answer_research_question(
        db=db,
        user_id=current_user.id,
        question=query.question,
        document_ids=query.document_ids,
        conversation_id=conversation.id
    )
    
    # Save assistant message
    save_message(db, conversation.id, "assistant", result["answer"], result["sources"])
    
    db.commit()
    db.refresh(conversation)
    
    return ResearchResponse(
        answer=result["answer"],
        sources=result["sources"],
        conversation_id=conversation.id
    )


@router.get("/history", response_model=List[ConversationResponse])
def get_conversation_history(
    page: int = 1,
    per_page: int = 20,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get user's conversation history."""
    conversations = db.query(Conversation).filter(
        Conversation.user_id == current_user.id
    ).order_by(Conversation.updated_at.desc()).offset((page - 1) * per_page).limit(per_page).all()
    
    return conversations


@router.get("/history/{conversation_id}", response_model=ConversationDetailResponse)
def get_conversation(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get a specific conversation with messages."""
    conversation = db.query(Conversation).filter(
        Conversation.id == conversation_id,
        Conversation.user_id == current_user.id
    ).first()
    
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    messages = db.query(Message).filter(
        Message.conversation_id == conversation_id
    ).order_by(Message.created_at).all()
    
    return ConversationDetailResponse(
        id=conversation.id,
        title=conversation.title,
        created_at=conversation.created_at,
        updated_at=conversation.updated_at,
        messages=[
            MessageResponse(
                id=m.id,
                role=m.role,
                content=m.content,
                sources=m.sources,
                created_at=m.created_at
            ) for m in messages
        ]
    )


@router.post("/conversations", response_model=ConversationResponse, status_code=status.HTTP_201_CREATED)
def create_conversation(
    conversation_data: ConversationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new conversation."""
    conversation = Conversation(
        user_id=current_user.id,
        title=conversation_data.title
    )
    db.add(conversation)
    db.commit()
    db.refresh(conversation)
    return conversation


@router.delete("/conversations/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a conversation."""
    conversation = db.query(Conversation).filter(
        Conversation.id == conversation_id,
        Conversation.user_id == current_user.id
    ).first()
    
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    db.delete(conversation)
    db.commit()
    return None


@router.post("/analyze", response_model=AnalysisResponse)
def analyze_papers(
    request: AnalysisRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Analyze research papers for themes, methodologies, findings, limitations, and gaps."""
    # Verify ownership of all documents
    documents = db.query(Document).filter(
        Document.id.in_(request.document_ids),
        Document.user_id == current_user.id
    ).all()
    
    if len(documents) != len(request.document_ids):
        raise HTTPException(status_code=403, detail="Access denied to one or more documents")
    
    # Check all documents are processed
    for doc in documents:
        if doc.status.value != "completed":
            raise HTTPException(status_code=400, detail=f"Document '{doc.filename}' not fully processed")
    
    # Perform analysis
    try:
        result = analyze_documents(db, current_user.id, request.document_ids, request.focus)
        
        return AnalysisResponse(
            document_ids=result["document_ids"],
            themes=[s["analysis"] for s in result["analysis"] if s["category"].lower().find("theme") >= 0],
            methodologies=[s["analysis"] for s in result["analysis"] if s["category"].lower().find("methodolog") >= 0],
            findings=[s["analysis"] for s in result["analysis"] if s["category"].lower().find("finding") >= 0],
            limitations=[s["analysis"] for s in result["analysis"] if s["category"].lower().find("limitation") >= 0],
            research_gaps=[s["analysis"] for s in result["analysis"] if s["category"].lower().find("gap") >= 0],
            created_at=__import__('datetime').datetime.utcnow()
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")