import pytest
import io
from fastapi.testclient import TestClient
from unittest.mock import patch


@patch("app.services.report_generator.gemini_service.generate_structured_response")
def test_generate_report(mock_gemini, client: TestClient, auth_headers: dict):
    """Test generating a research report."""
    mock_gemini.return_value = """# Research Report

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
1. Test Paper"""

    # Create a document
    pdf_content = b"%PDF-1.4 minimal pdf"
    files = {"file": ("test.pdf", io.BytesIO(pdf_content), "application/pdf")}
    upload_resp = client.post("/api/v1/documents/upload", files=files, headers=auth_headers)
    doc_id = upload_resp.json()["id"]
    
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


@patch("app.services.report_generator.gemini_service.generate_structured_response")
def test_generate_report_docx(mock_gemini, client: TestClient, auth_headers: dict):
    """Test generating a DOCX report."""
    mock_gemini.return_value = "Test report content"
    
    pdf_content = b"%PDF-1.4 minimal pdf"
    files = {"file": ("test.pdf", io.BytesIO(pdf_content), "application/pdf")}
    upload_resp = client.post("/api/v1/documents/upload", files=files, headers=auth_headers)
    doc_id = upload_resp.json()["id"]
    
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


def test_get_report(client: TestClient, auth_headers: dict):
    """Test getting report details."""
    with patch("app.services.report_generator.gemini_service.generate_structured_response") as mock_gemini:
        mock_gemini.return_value = "Test report"
        pdf_content = b"%PDF-1.4 minimal pdf"
        files = {"file": ("test.pdf", io.BytesIO(pdf_content), "application/pdf")}
        upload_resp = client.post("/api/v1/documents/upload", files=files, headers=auth_headers)
        doc_id = upload_resp.json()["id"]
        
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