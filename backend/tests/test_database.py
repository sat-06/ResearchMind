import pytest
from sqlalchemy.orm import Session
from app.database.models import User, Document, DocumentChunk, Conversation, Message, Summary, ScannedNote, Report, DocumentType, DocumentStatus
from app.core.security import get_password_hash


def test_user_creation(db_session: Session):
    """Test user model creation."""
    user = User(
        email="dbtest@example.com",
        hashed_password=get_password_hash("password123"),
        full_name="DB Test User"
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    
    assert user.id is not None
    assert user.email == "dbtest@example.com"
    assert user.full_name == "DB Test User"
    assert user.is_active is True
    assert user.created_at is not None


def test_document_creation(db_session: Session):
    """Test document model creation."""
    user = User(
        email="docuser@example.com",
        hashed_password=get_password_hash("password"),
        full_name="Doc User"
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    
    document = Document(
        user_id=user.id,
        filename="test.pdf",
        file_path="/path/test.pdf",
        document_type=DocumentType.PDF,
        status=DocumentStatus.COMPLETED,
        page_count=10,
        file_size=1024
    )
    db_session.add(document)
    db_session.commit()
    db_session.refresh(document)
    
    assert document.id is not None
    assert document.user_id == user.id
    assert document.filename == "test.pdf"
    assert document.status == DocumentStatus.COMPLETED


def test_document_chunk_creation(db_session: Session):
    """Test document chunk model creation."""
    user = User(email="chunk@example.com", hashed_password=get_password_hash("pwd"), full_name="Chunk User")
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    
    doc = Document(user_id=user.id, filename="test.pdf", file_path="/p/test.pdf", page_count=1, file_size=100)
    db_session.add(doc)
    db_session.commit()
    db_session.refresh(doc)
    
    chunk = DocumentChunk(
        document_id=doc.id,
        chunk_index=0,
        page_number=1,
        content="Test chunk content",
        embedding=[0.1] * 384
    )
    db_session.add(chunk)
    db_session.commit()
    db_session.refresh(chunk)
    
    assert chunk.id is not None
    assert chunk.document_id == doc.id
    assert chunk.chunk_index == 0


def test_conversation_and_messages(db_session: Session):
    """Test conversation and message models."""
    user = User(email="conv@example.com", hashed_password=get_password_hash("pwd"), full_name="Conv User")
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    
    conv = Conversation(user_id=user.id, title="Test Conversation")
    db_session.add(conv)
    db_session.commit()
    db_session.refresh(conv)
    
    msg1 = Message(conversation_id=conv.id, role="user", content="Hello")
    msg2 = Message(conversation_id=conv.id, role="assistant", content="Hi there!")
    db_session.add_all([msg1, msg2])
    db_session.commit()
    
    assert conv.id is not None
    messages = db_session.query(Message).filter(Message.conversation_id == conv.id).all()
    assert len(messages) == 2
    assert messages[0].role == "user"
    assert messages[1].role == "assistant"


def test_summary_creation(db_session: Session):
    """Test summary model."""
    user = User(email="sum@example.com", hashed_password=get_password_hash("pwd"), full_name="Sum User")
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    
    doc = Document(user_id=user.id, filename="test.pdf", file_path="/p/test.pdf", page_count=1, file_size=100)
    db_session.add(doc)
    db_session.commit()
    db_session.refresh(doc)
    
    summary = Summary(user_id=user.id, document_id=doc.id, content="This is a summary.")
    db_session.add(summary)
    db_session.commit()
    db_session.refresh(summary)
    
    assert summary.id is not None
    assert summary.document_id == doc.id


def test_scanned_note_creation(db_session: Session):
    """Test scanned note model."""
    user = User(email="scan@example.com", hashed_password=get_password_hash("pwd"), full_name="Scan User")
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    
    note = ScannedNote(
        user_id=user.id,
        image_path="/path/note.png",
        extracted_text="Extracted text",
        status=DocumentStatus.COMPLETED
    )
    db_session.add(note)
    db_session.commit()
    db_session.refresh(note)
    
    assert note.id is not None
    assert note.extracted_text == "Extracted text"


def test_report_creation(db_session: Session):
    """Test report model."""
    user = User(email="rep@example.com", hashed_password=get_password_hash("pwd"), full_name="Rep User")
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    
    report = Report(
        user_id=user.id,
        title="Test Report",
        file_path="/path/report.pdf",
        format="pdf",
        content="Report content"
    )
    db_session.add(report)
    db_session.commit()
    db_session.refresh(report)
    
    assert report.id is not None
    assert report.format == "pdf"


def test_user_document_relationship(db_session: Session):
    """Test user-document relationship."""
    user = User(email="rel@example.com", hashed_password=get_password_hash("pwd"), full_name="Rel User")
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    
    doc1 = Document(user_id=user.id, filename="doc1.pdf", file_path="/p/doc1.pdf", page_count=1, file_size=100)
    doc2 = Document(user_id=user.id, filename="doc2.pdf", file_path="/p/doc2.pdf", page_count=2, file_size=200)
    db_session.add_all([doc1, doc2])
    db_session.commit()
    
    user_docs = db_session.query(Document).filter(Document.user_id == user.id).all()
    assert len(user_docs) == 2


def test_cascade_delete(db_session: Session):
    """Test cascade delete for user documents."""
    user = User(email="cascade@example.com", hashed_password=get_password_hash("pwd"), full_name="Cascade User")
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    
    doc = Document(user_id=user.id, filename="test.pdf", file_path="/p/test.pdf", page_count=1, file_size=100)
    db_session.add(doc)
    db_session.commit()
    db_session.refresh(doc)
    
    chunk = DocumentChunk(document_id=doc.id, chunk_index=0, page_number=1, content="Chunk")
    db_session.add(chunk)
    db_session.commit()
    
    # Delete user should cascade to documents and chunks
    db_session.delete(user)
    db_session.commit()
    
    remaining_docs = db_session.query(Document).filter(Document.user_id == user.id).all()
    remaining_chunks = db_session.query(DocumentChunk).filter(DocumentChunk.document_id == doc.id).all()
    assert len(remaining_docs) == 0
    assert len(remaining_chunks) == 0