import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock


@pytest.fixture
def mock_gemini():
    """Create a mock gemini service."""
    mock = MagicMock()
    mock.generate_response = MagicMock(return_value="Based on the document, machine learning is a subset of AI.")
    mock.generate_structured_response = MagicMock(return_value="Test structured response")
    return mock


@patch("app.services.research_service.retrieve_relevant_chunks")
@patch("app.services.research_service._get_gemini_service")
def test_ask_question(mock_get_gemini, mock_retrieve, client: TestClient, auth_headers: dict, test_user, db_session, mock_gemini):
    """Test asking a research question."""
    # Create a test document
    from app.database.models import Document, DocumentType, DocumentStatus
    document = Document(
        user_id=test_user.id,
        filename="test.pdf",
        file_path="/fake/path/test.pdf",
        document_type=DocumentType.PDF,
        status=DocumentStatus.COMPLETED,
        page_count=1,
        file_size=100
    )
    db_session.add(document)
    db_session.commit()
    db_session.refresh(document)
    document_id = document.id
    
    # Mock retrieval
    mock_retrieve.return_value = [
        {
            "document_id": document_id,
            "document_name": "test.pdf",
            "page_number": 1,
            "chunk_index": 0,
            "content": "This is a test document about machine learning.",
            "similarity_score": 0.95
        }
    ]
    
    # Mock Gemini service
    mock_get_gemini.return_value = mock_gemini
    
    response = client.post("/api/v1/research/ask", headers=auth_headers, json={
        "question": "What is machine learning?",
        "document_ids": [document_id]
    })
    
    assert response.status_code == 200
    data = response.json()
    assert "answer" in data
    assert "sources" in data
    assert "conversation_id" in data
    assert len(data["sources"]) > 0


@patch("app.services.research_service.retrieve_relevant_chunks")
@patch("app.services.research_service._get_gemini_service")
def test_ask_question_no_documents(mock_get_gemini, mock_retrieve, client: TestClient, auth_headers: dict, mock_gemini):
    """Test asking question with no relevant documents."""
    mock_retrieve.return_value = []
    mock_get_gemini.return_value = mock_gemini
    
    response = client.post("/api/v1/research/ask", headers=auth_headers, json={
        "question": "What is quantum computing?"
    })
    
    assert response.status_code == 200
    data = response.json()
    assert "answer" in data
    assert data["sources"] == []


def test_ask_question_unauthorized(client: TestClient):
    """Test asking question without authentication."""
    response = client.post("/api/v1/research/ask", json={
        "question": "What is AI?"
    })
    assert response.status_code == 401


def test_get_conversation_history(client: TestClient, auth_headers: dict):
    """Test getting conversation history."""
    response = client.get("/api/v1/research/history", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


def test_create_conversation(client: TestClient, auth_headers: dict):
    """Test creating a new conversation."""
    response = client.post("/api/v1/research/conversations", headers=auth_headers, json={
        "title": "Test Conversation"
    })
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test Conversation"
    assert "id" in data


@patch("app.services.research_service.retrieve_relevant_chunks")
@patch("app.services.research_service._get_gemini_service")
def test_conversation_context(mock_get_gemini, mock_retrieve, client: TestClient, auth_headers: dict, test_user, db_session):
    """Test conversation context is maintained."""
    # Create a test document
    from app.database.models import Document, DocumentType, DocumentStatus
    document = Document(
        user_id=test_user.id,
        filename="test.pdf",
        file_path="/fake/path/test.pdf",
        document_type=DocumentType.PDF,
        status=DocumentStatus.COMPLETED,
        page_count=1,
        file_size=100
    )
    db_session.add(document)
    db_session.commit()
    db_session.refresh(document)
    document_id = document.id
    
    mock_retrieve.return_value = [
        {
            "document_id": document_id,
            "document_name": "test.pdf",
            "page_number": 1,
            "chunk_index": 0,
            "content": "Machine learning uses algorithms to learn from data.",
            "similarity_score": 0.9
        }
    ]
    
    mock_gemini = MagicMock()
    mock_gemini.generate_response.side_effect = [
        "ML algorithms learn patterns from data.",
        "Supervised learning uses labeled data."
    ]
    mock_gemini.generate_structured_response.return_value = "Test structured response"
    
    from app.services.research_service import _get_gemini_service as original_get_gemini
    import app.services.research_service
    app.services.research_service._get_gemini_service = lambda: mock_gemini
    
    # First question
    response1 = client.post("/api/v1/research/ask", headers=auth_headers, json={
        "question": "What is machine learning?",
        "document_ids": [document_id]
    })
    assert response1.status_code == 200
    conv_id = response1.json()["conversation_id"]
    
    # Follow-up question
    response2 = client.post("/api/v1/research/ask", headers=auth_headers, json={
        "question": "What about supervised learning?",
        "conversation_id": conv_id,
        "document_ids": [document_id]
    })
    assert response2.status_code == 200
    assert response2.json()["conversation_id"] == conv_id
    
    # Restore
    app.services.research_service._get_gemini_service = original_get_gemini


def test_get_conversation_detail(client: TestClient, auth_headers: dict):
    """Test getting conversation with messages."""
    response = client.get("/api/v1/research/history", headers=auth_headers)
    conversations = response.json()
    
    if conversations:
        conv_id = conversations[0]["id"]
        response = client.get(f"/api/v1/research/history/{conv_id}", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert "messages" in data
        assert isinstance(data["messages"], list)