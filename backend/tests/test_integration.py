import pytest
import io
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock


@patch("app.services.gemini_service.gemini_service.generate_response")
@patch("app.services.retrieval.retrieve_relevant_chunks")
@patch("app.services.embedding_service.embedding_service.generate_embeddings")
def test_full_rag_pipeline(mock_generate_embeddings, mock_retrieve, mock_gemini, client: TestClient, auth_headers: dict):
    """Integration test for full RAG pipeline: upload -> process -> query."""
    # Mock embedding generation
    mock_generate_embeddings.return_value = MagicMock()
    mock_generate_embeddings.return_value.tolist = lambda: [[0.1] * 384]
    
    # Mock retrieval
    mock_retrieve.return_value = [
        {
            "document_id": 1,
            "document_name": "test.pdf",
            "page_number": 1,
            "chunk_index": 0,
            "content": "Machine learning is a subset of artificial intelligence.",
            "similarity_score": 0.95
        }
    ]
    
    # Mock Gemini
    mock_gemini.return_value = "Machine learning is a subset of AI that enables systems to learn from data."
    
    # Upload document
    pdf_content = b"%PDF-1.4 minimal test pdf content"
    files = {"file": ("ml_paper.pdf", io.BytesIO(pdf_content), "application/pdf")}
    upload_resp = client.post("/api/v1/documents/upload", files=files, headers=auth_headers)
    assert upload_resp.status_code == 201
    doc_id = upload_resp.json()["id"]
    
    # Ask question
    response = client.post("/api/v1/research/ask", headers=auth_headers, json={
        "question": "What is machine learning?",
        "document_ids": [doc_id]
    })
    
    assert response.status_code == 200
    data = response.json()
    assert "answer" in data
    assert "machine learning" in data["answer"].lower()
    assert len(data["sources"]) > 0
    assert data["sources"][0]["document_name"] == "ml_paper.pdf"


@patch("app.services.gemini_service.gemini_service.generate_structured_response")
@patch("app.services.embedding_service.embedding_service.generate_embeddings")
def test_summarization_pipeline(mock_generate_embeddings, mock_gemini, client: TestClient, auth_headers: dict):
    """Integration test for summarization pipeline."""
    mock_generate_embeddings.return_value = MagicMock()
    mock_generate_embeddings.return_value.tolist = lambda: [[0.1] * 384]
    
    mock_gemini.return_value = """# Paper Title: Test Paper

## Research Problem
Test problem

## Research Objectives
Test objectives

## Methodology
Test methodology

## Dataset Information
Not specified

## Algorithms & Technologies
Test algorithms

## Important Findings
Test findings

## Results & Observations
Test results

## Limitations
Test limitations

## Conclusion
Test conclusion"""
    
    # Upload document
    pdf_content = b"%PDF-1.4 test pdf"
    files = {"file": ("paper.pdf", io.BytesIO(pdf_content), "application/pdf")}
    upload_resp = client.post("/api/v1/documents/upload", files=files, headers=auth_headers)
    doc_id = upload_resp.json()["id"]
    
    # Generate summary
    response = client.post(f"/api/v1/summaries/{doc_id}", headers=auth_headers)
    assert response.status_code == 201
    data = response.json()
    assert "Paper Title" in data["content"]
    assert "Research Problem" in data["content"]


@patch("app.services.gemini_service.gemini_service.generate_structured_response")
@patch("app.services.embedding_service.embedding_service.generate_embeddings")
def test_comparison_pipeline(mock_generate_embeddings, mock_gemini, client: TestClient, auth_headers: dict):
    """Integration test for comparison pipeline."""
    mock_generate_embeddings.return_value = MagicMock()
    mock_generate_embeddings.return_value.tolist = lambda: [[0.1] * 384]
    
    mock_gemini.return_value = """1. **Research Objectives**
Paper 1: Objective A. Paper 2: Objective B.

2. **Methodologies**
Paper 1: Method X. Paper 2: Method Y.

3. **Similarities**
Both use ML.

4. **Differences**
Different approaches."""
    
    # Upload two documents
    pdf_content = b"%PDF-1.4 test"
    files1 = {"file": ("paper1.pdf", io.BytesIO(pdf_content), "application/pdf")}
    files2 = {"file": ("paper2.pdf", io.BytesIO(pdf_content), "application/pdf")}
    
    resp1 = client.post("/api/v1/documents/upload", files=files1, headers=auth_headers)
    resp2 = client.post("/api/v1/documents/upload", files=files2, headers=auth_headers)
    
    doc_id_1 = resp1.json()["id"]
    doc_id_2 = resp2.json()["id"]
    
    # Compare
    response = client.post("/api/v1/comparison/", headers=auth_headers, json={
        "document_ids": [doc_id_1, doc_id_2]
    })
    
    assert response.status_code == 200
    data = response.json()
    assert len(data["document_ids"]) == 2
    assert "comparison" in data


@patch("app.services.gemini_service.gemini_service.generate_structured_response")
@patch("app.services.embedding_service.embedding_service.generate_embeddings")
def test_report_generation_pipeline(mock_generate_embeddings, mock_gemini, client: TestClient, auth_headers: dict):
    """Integration test for report generation pipeline."""
    mock_generate_embeddings.return_value = MagicMock()
    mock_generate_embeddings.return_value.tolist = lambda: [[0.1] * 384]
    
    mock_gemini.return_value = """# Research Report

## Executive Summary
Test summary

## Introduction
Test introduction

## Paper Overviews
Paper 1 overview

## Key Insights
Test insights

## Conclusion
Test conclusion

## References
1. Paper 1"""
    
    # Upload document
    pdf_content = b"%PDF-1.4 test"
    files = {"file": ("paper.pdf", io.BytesIO(pdf_content), "application/pdf")}
    upload_resp = client.post("/api/v1/documents/upload", files=files, headers=auth_headers)
    doc_id = upload_resp.json()["id"]
    
    # Generate report
    response = client.post("/api/v1/reports/generate", headers=auth_headers, json={
        "title": "Integration Test Report",
        "document_ids": [doc_id],
        "format": "pdf",
        "include_summaries": True
    })
    
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == "Integration Test Report"
    assert data["format"] == "pdf"


@patch("app.services.ocr_service.ocr_service.extract_text")
@patch("app.services.embedding_service.embedding_service.generate_embeddings")
def test_ocr_pipeline(mock_generate_embeddings, mock_ocr, client: TestClient, auth_headers: dict):
    """Integration test for OCR pipeline."""
    mock_generate_embeddings.return_value = MagicMock()
    mock_generate_embeddings.return_value.tolist = lambda: [[0.1] * 384]
    
    mock_ocr.return_value = ("Extracted text from handwritten note", {"avg_confidence": 85})
    
    # Create test image
    from PIL import Image, ImageDraw
    img = Image.new('RGB', (200, 100), color='white')
    draw = ImageDraw.Draw(img)
    draw.text((10, 10), "Test Note", fill='black')
    
    img_bytes = io.BytesIO()
    img.save(img_bytes, format='PNG')
    img_bytes.seek(0)
    
    # Upload scanned note
    files = {"file": ("note.png", img_bytes, "image/png")}
    upload_resp = client.post("/api/v1/scanned-notes/upload", files=files, headers=auth_headers)
    assert upload_resp.status_code == 201
    data = upload_resp.json()
    assert data["extracted_text"] == "Extracted text from handwritten note"
    assert data["status"] == "completed"
    
    # The note should be searchable via research chat
    note_id = data["id"]
    
    with patch("app.services.retrieval.retrieve_relevant_chunks") as mock_retrieve:
        mock_retrieve.return_value = [
            {
                "document_id": note_id,
                "document_name": "Scanned Note: note.png",
                "page_number": 1,
                "chunk_index": 0,
                "content": "Extracted text from handwritten note",
                "similarity_score": 0.9
            }
        ]
        
        with patch("app.services.gemini_service.gemini_service.generate_response") as mock_gemini:
            mock_gemini.return_value = "The note contains text about handwritten notes."
            
            response = client.post("/api/v1/research/ask", headers=auth_headers, json={
                "question": "What does the note say?"
            })
            
            assert response.status_code == 200
            assert "handwritten" in response.json()["answer"].lower()