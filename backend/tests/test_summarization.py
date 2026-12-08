import pytest
import io
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock


@patch("app.services.summarization.gemini_service.generate_structured_response")
def test_generate_summary(mock_gemini, client: TestClient, auth_headers: dict):
    """Test generating a document summary."""
    mock_gemini.return_value = """# Paper Title: Test Paper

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
Testing is important."""
    
    # First create a document
    pdf_content = b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\nxref\n0 1\n0000000000 65535 f \ntrailer\n<< /Size 1 >>\nstartxref\n0\n%%EOF"
    files = {"file": ("test.pdf", io.BytesIO(pdf_content), "application/pdf")}
    upload_resp = client.post("/api/v1/documents/upload", files=files, headers=auth_headers)
    doc_id = upload_resp.json()["id"]
    
    response = client.post(f"/api/v1/summaries/{doc_id}", headers=auth_headers)
    assert response.status_code == 201
    data = response.json()
    assert data["document_id"] == doc_id
    assert "content" in data
    assert "Paper Title" in data["content"]


@patch("app.services.summarization.gemini_service.generate_structured_response")
def test_get_existing_summary(mock_gemini, client: TestClient, auth_headers: dict):
    """Test getting an existing summary."""
    # This would require a document with existing summary
    # For now just test the endpoint structure
    response = client.get("/api/v1/summaries/99999", headers=auth_headers)
    assert response.status_code == 404


def test_summary_unauthorized(client: TestClient):
    """Test summary endpoint without auth."""
    response = client.post("/api/v1/summaries/1")
    assert response.status_code == 401