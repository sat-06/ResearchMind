import pytest
import io
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock


@pytest.fixture
def mock_gemini():
    """Create a mock gemini service."""
    mock = MagicMock()
    mock.generate_response = MagicMock(return_value="Test response")
    mock.generate_structured_response = MagicMock(return_value="""# Paper Title: Test Paper

## Research Problem
This paper addresses the problem of test.

## Research Objectives
To test the testing framework.

## Methodology
We used a testing methodology.

## Dataset Information
Not specified in the provided excerpts.

## Algorithms & Technologies
Testing algorithms.

## Important Findings
Testing works.

## Results & Observations
All tests passed.

## Limitations
Limited test coverage.

## Conclusion
Testing is important.""")
    return mock


@patch("app.services.summarization._get_gemini_service")
def test_generate_summary(mock_get_gemini, client: TestClient, auth_headers: dict, test_user, db_session, mock_gemini):
    """Test generating a document summary."""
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
    doc_id = document.id
    
    # Mock Gemini service
    mock_get_gemini.return_value = mock_gemini
    
    response = client.post(f"/api/v1/summaries/{doc_id}", headers=auth_headers)
    assert response.status_code == 201
    data = response.json()
    assert data["document_id"] == doc_id
    assert "content" in data
    assert "Paper Title" in data["content"]


@patch("app.services.summarization._get_gemini_service")
def test_get_existing_summary(mock_get_gemini, client: TestClient, auth_headers: dict, mock_gemini):
    """Test getting an existing summary."""
    mock_get_gemini.return_value = mock_gemini
    response = client.get("/api/v1/summaries/99999", headers=auth_headers)
    assert response.status_code == 404


def test_summary_unauthorized(client: TestClient):
    """Test summary endpoint without auth."""
    response = client.post("/api/v1/summaries/1")
    assert response.status_code == 401