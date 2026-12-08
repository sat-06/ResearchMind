import pytest
import io
from fastapi.testclient import TestClient
from unittest.mock import patch


@patch("app.services.comparison.gemini_service.generate_structured_response")
def test_compare_documents(mock_gemini, client: TestClient, auth_headers: dict):
    """Test comparing multiple documents."""
    mock_gemini.return_value = """1. **Research Objectives & Problem Statements**
Paper 1 focuses on X, Paper 2 focuses on Y.

2. **Methodologies**
Paper 1 uses method A, Paper 2 uses method B.

3. **Similarities**
Both use machine learning.

4. **Differences**
Different datasets."""

    # Create two documents
    pdf_content = b"%PDF-1.4 minimal pdf"
    files1 = {"file": ("test1.pdf", io.BytesIO(pdf_content), "application/pdf")}
    files2 = {"file": ("test2.pdf", io.BytesIO(pdf_content), "application/pdf")}
    
    resp1 = client.post("/api/v1/documents/upload", files=files1, headers=auth_headers)
    resp2 = client.post("/api/v1/documents/upload", files=files2, headers=auth_headers)
    
    doc_id_1 = resp1.json()["id"]
    doc_id_2 = resp2.json()["id"]
    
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