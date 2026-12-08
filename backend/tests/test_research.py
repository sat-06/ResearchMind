import pytest
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock


@patch("app.services.gemini_service.gemini_service.generate_response")
@patch("app.services.retrieval.retrieve_relevant_chunks")
def test_ask_question(mock_retrieve, mock_gemini, client: TestClient, auth_headers: dict):
    """Test asking a research question."""
    # Mock retrieval
    mock_retrieve.return_value = [
        {
            "document_id": 1,
            "document_name": "test.pdf",
            "page_number": 1,
            "chunk_index": 0,
            "content": "This is a test document about machine learning.",
            "similarity_score": 0.95
        }
    ]
    
    # Mock Gemini response
    mock_gemini.return_value = "Based on the document, machine learning is a subset of AI."
    
    response = client.post("/api/v1/research/ask", headers=auth_headers, json={
        "question": "What is machine learning?",
        "document_ids": [1]
    })
    
    assert response.status_code == 200
    data = response.json()
    assert "answer" in data
    assert "sources" in data
    assert "conversation_id" in data
    assert len(data["sources"]) > 0


@patch("app.services.gemini_service.gemini_service.generate_response")
@patch("app.services.retrieval.retrieve_relevant_chunks")
def test_ask_question_no_documents(mock_retrieve, mock_gemini, client: TestClient, auth_headers: dict):
    """Test asking question with no relevant documents."""
    mock_retrieve.return_value = []
    mock_gemini.return_value = "I couldn't find relevant information in your documents."
    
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


@patch("app.services.gemini_service.gemini_service.generate_response")
@patch("app.services.retrieval.retrieve_relevant_chunks")
def test_conversation_context(mock_retrieve, mock_gemini, client: TestClient, auth_headers: dict):
    """Test conversation context is maintained."""
    mock_retrieve.return_value = [
        {
            "document_id": 1,
            "document_name": "test.pdf",
            "page_number": 1,
            "chunk_index": 0,
            "content": "Machine learning uses algorithms to learn from data.",
            "similarity_score": 0.9
        }
    ]
    mock_gemini.return_value = "ML algorithms learn patterns from data."
    
    # First question
    response1 = client.post("/api/v1/research/ask", headers=auth_headers, json={
        "question": "What is machine learning?"
    })
    assert response1.status_code == 200
    conv_id = response1.json()["conversation_id"]
    
    # Follow-up question
    mock_gemini.return_value = "Supervised learning uses labeled data."
    response2 = client.post("/api/v1/research/ask", headers=auth_headers, json={
        "question": "What about supervised learning?",
        "conversation_id": conv_id
    })
    assert response2.status_code == 200
    assert response2.json()["conversation_id"] == conv_id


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