import pytest
import io
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock


@pytest.fixture
def mock_gemini():
    """Create a mock gemini service."""
    mock = MagicMock()
    mock.generate_response = MagicMock(return_value="Test response")
    mock.generate_structured_response = MagicMock(return_value="""# Research Report

## Executive Summary
This report analyzes test papers.

## Introduction
We examine test documents.

## Paper Overviews
Paper 1: Test paper about testing.

## Key Insights & Findings
Testing is important.

## Conclusion
More testing needed.

## References
1. Test Paper""")
    return mock


@patch("app.services.report_generator._get_gemini_service")
def test_generate_report(mock_get_gemini, client: TestClient, auth_headers: dict, test_user, db_session, mock_gemini):
    """Test generating a research report."""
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
    
    mock_get_gemini.return_value = mock_gemini
    
    response = client.post("/api/v1/reports/generate", headers=auth_headers, json={
        "title": "Test Report",
        "document_ids": [doc_id],
        "format": "pdf",
        "include_summaries": True,
        "include_comparison": False,
        "include_analysis": False
    })
    
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Test Report"
    assert data["format"] == "pdf"
    assert "file_path" in data


@patch("app.services.report_generator._get_gemini_service")
def test_generate_report_docx(mock_get_gemini, client: TestClient, auth_headers: dict, test_user, db_session, mock_gemini):
    """Test generating a DOCX report."""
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
    
    mock_get_gemini.return_value = mock_gemini
    
    response = client.post("/api/v1/reports/generate", headers=auth_headers, json={
        "title": "Test Report DOCX",
        "document_ids": [doc_id],
        "format": "docx"
    })
    
    assert response.status_code == 201
    data = response.json()
    assert data["format"] == "docx"


def test_list_reports(client: TestClient, auth_headers: dict):
    """Test listing reports."""
    response = client.get("/api/v1/reports/", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


def test_get_report(client: TestClient, auth_headers: dict, test_user, db_session, mock_gemini):
    """Test getting report details."""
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
    
    with patch("app.services.report_generator._get_gemini_service") as mock_get_gemini:
        mock_get_gemini.return_value = mock_gemini
        gen_resp = client.post("/api/v1/reports/generate", headers=auth_headers, json={
            "title": "Test Report",
            "document_ids": [doc_id],
            "format": "pdf"
        })
        report_id = gen_resp.json()["id"]
    
    response = client.get(f"/api/v1/reports/{report_id}", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == report_id


def test_report_unauthorized(client: TestClient):
    """Test report endpoints without auth."""
    response = client.post("/api/v1/reports/generate", json={
        "title": "Test",
        "document_ids": [1],
        "format": "pdf"
    })
    assert response.status_code == 401