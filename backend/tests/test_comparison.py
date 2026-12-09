import pytest
import io
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock


@pytest.fixture
def mock_gemini():
    """Create a mock gemini service."""
    mock = MagicMock()
    mock.generate_response = MagicMock(return_value="Test response")
    mock.generate_structured_response = MagicMock(return_value="""1. **Research Objectives & Problem Statements**
Paper 1 focuses on X, Paper 2 focuses on Y.

2. **Methodologies**
Paper 1 uses method A, Paper 2 uses method B.

3. **Similarities**
Both use machine learning.

4. **Differences**
Different datasets.""")
    return mock


@patch("app.services.comparison._get_gemini_service")
def test_compare_documents(mock_get_gemini, client: TestClient, auth_headers: dict, test_user, db_session, mock_gemini):
    """Test comparing multiple documents."""
    # Create two test documents
    from app.database.models import Document, DocumentType, DocumentStatus
    document1 = Document(
        user_id=test_user.id,
        filename="test1.pdf",
        file_path="/fake/path/test1.pdf",
        document_type=DocumentType.PDF,
        status=DocumentStatus.COMPLETED,
        page_count=1,
        file_size=100
    )
    document2 = Document(
        user_id=test_user.id,
        filename="test2.pdf",
        file_path="/fake/path/test2.pdf",
        document_type=DocumentType.PDF,
        status=DocumentStatus.COMPLETED,
        page_count=1,
        file_size=100
    )
    db_session.add_all([document1, document2])
    db_session.commit()
    db_session.refresh(document1)
    db_session.refresh(document2)
    doc_id_1 = document1.id
    doc_id_2 = document2.id
    
    # Mock Gemini service
    mock_get_gemini.return_value = mock_gemini
    
    response = client.post("/api/v1/comparison/", headers=auth_headers, json={
        "document_ids": [doc_id_1, doc_id_2]
    })
    
    assert response.status_code == 200
    data = response.json()
    assert "comparison" in data
    assert len(data["document_ids"]) == 2


def test_compare_insufficient_documents(client: TestClient, auth_headers: dict):
    """Test comparison with less than 2 documents."""
    response = client.post("/api/v1/comparison/", headers=auth_headers, json={
        "document_ids": [1]
    })
    assert response.status_code == 422  # Validation error


def test_compare_unauthorized(client: TestClient):
    """Test comparison without auth."""
    response = client.post("/api/v1/comparison/", json={
        "document_ids": [1, 2]
    })
    assert response.status_code == 401