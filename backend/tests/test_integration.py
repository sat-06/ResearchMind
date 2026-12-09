import pytest
import io
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock

# Ensure PIL is available for OCR test
try:
    from PIL import Image, ImageDraw
    PIL_AVAILABLE = True
except ImportError:
    PIL_AVAILABLE = False


@pytest.fixture
def mock_gemini():
    """Create a mock gemini service."""
    mock = MagicMock()
    mock.generate_response = MagicMock(return_value="Based on the document, machine learning is a subset of AI.")
    mock.generate_structured_response = MagicMock(return_value="""# Paper Title: Test Paper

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
Test conclusion""")
    return mock


@patch("app.services.research_service.retrieve_relevant_chunks")
@patch("app.services.research_service._get_gemini_service")
def test_full_rag_pipeline(mock_get_gemini, mock_retrieve, client: TestClient, auth_headers: dict, test_user, db_session, mock_gemini):
    """Integration test for full RAG pipeline: upload -> process -> query."""
    from app.database.models import Document, DocumentType, DocumentStatus
    document = Document(
        user_id=test_user.id,
        filename="ml_paper.pdf",
        file_path="/fake/path/ml_paper.pdf",
        document_type=DocumentType.PDF,
        status=DocumentStatus.COMPLETED,
        page_count=1,
        file_size=100
    )
    db_session.add(document)
    db_session.commit()
    db_session.refresh(document)
    doc_id = document.id
    
    mock_retrieve.return_value = [
        {
            "document_id": doc_id,
            "document_name": "ml_paper.pdf",
            "page_number": 1,
            "chunk_index": 0,
            "content": "Machine learning is a subset of artificial intelligence.",
            "similarity_score": 0.95
        }
    ]
    
    mock_get_gemini.return_value = mock_gemini
    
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


@patch("app.services.summarization.get_document_chunks_for_summary")
@patch("app.services.summarization._get_gemini_service")
def test_summarization_pipeline(mock_get_gemini, mock_get_chunks, client: TestClient, auth_headers: dict, test_user, db_session, mock_gemini):
    """Integration test for summarization pipeline."""
    from app.database.models import Document, DocumentType, DocumentStatus
    document = Document(
        user_id=test_user.id,
        filename="paper.pdf",
        file_path="/fake/path/paper.pdf",
        document_type=DocumentType.PDF,
        status=DocumentStatus.COMPLETED,
        page_count=1,
        file_size=100
    )
    db_session.add(document)
    db_session.commit()
    db_session.refresh(document)
    doc_id = document.id
    
    # Create mock chunks
    from app.database.models import DocumentChunk
    mock_chunks = [
        DocumentChunk(document_id=doc_id, chunk_index=0, page_number=1, content="Test content 1"),
        DocumentChunk(document_id=doc_id, chunk_index=1, page_number=1, content="Test content 2"),
    ]
    mock_get_chunks.return_value = mock_chunks
    mock_get_gemini.return_value = mock_gemini
    
    response = client.post(f"/api/v1/summaries/{doc_id}", headers=auth_headers)
    assert response.status_code == 201
    data = response.json()
    assert "Paper Title" in data["content"]
    assert "Research Problem" in data["content"]


@patch("app.services.comparison._get_gemini_service")
def test_comparison_pipeline(mock_get_gemini, client: TestClient, auth_headers: dict, test_user, db_session, mock_gemini):
    """Integration test for comparison pipeline."""
    from app.database.models import Document, DocumentType, DocumentStatus
    document1 = Document(
        user_id=test_user.id,
        filename="paper1.pdf",
        file_path="/fake/path/paper1.pdf",
        document_type=DocumentType.PDF,
        status=DocumentStatus.COMPLETED,
        page_count=1,
        file_size=100
    )
    document2 = Document(
        user_id=test_user.id,
        filename="paper2.pdf",
        file_path="/fake/path/paper2.pdf",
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
    
    mock_get_gemini.return_value = mock_gemini
    
    response = client.post("/api/v1/comparison/", headers=auth_headers, json={
        "document_ids": [doc_id_1, doc_id_2]
    })
    
    assert response.status_code == 200
    data = response.json()
    assert len(data["document_ids"]) == 2
    assert "comparison" in data


@patch("app.services.report_generator._get_gemini_service")
def test_report_generation_pipeline(mock_get_gemini, client: TestClient, auth_headers: dict, test_user, db_session, mock_gemini):
    """Integration test for report generation pipeline."""
    from app.database.models import Document, DocumentType, DocumentStatus
    document = Document(
        user_id=test_user.id,
        filename="paper.pdf",
        file_path="/fake/path/paper.pdf",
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
def test_ocr_pipeline(mock_ocr, client: TestClient, auth_headers: dict, test_user, db_session, mock_gemini):
    """Integration test for OCR pipeline."""
    mock_ocr.return_value = ("Extracted text from handwritten note", {"avg_confidence": 85})
    
    from app.services.research_service import _get_gemini_service as original_get_gemini
    import app.services.research_service
    app.services.research_service._get_gemini_service = lambda: mock_gemini
    
    mock_ocr.return_value = ("Extracted text from handwritten note", {"avg_confidence": 85})
    
    from PIL import Image, ImageDraw
    img = Image.new('RGB', (200, 100), color='white')
    draw = ImageDraw.Draw(img)
    draw.text((10, 10), "Test Note", fill='black')
    
    img_bytes = io.BytesIO()
    img.save(img_bytes, format='PNG')
    img_bytes.seek(0)
    
    files = {"file": ("note.png", img_bytes, "image/png")}
    upload_resp = client.post("/api/v1/scanned-notes/upload", files=files, headers=auth_headers)
    assert upload_resp.status_code == 201
    data = upload_resp.json()
    assert data["extracted_text"] == "Extracted text from handwritten note"
    assert data["status"] == "completed"
    
    note_id = data["id"]
    
    from app.services.research_service import retrieve_relevant_chunks
    with patch("app.services.research_service.retrieve_relevant_chunks") as mock_retrieve:
        mock_retrieve.return_value = [
            {
                "document_id": f"sn_{note_id}",
                "document_name": f"Scanned Note: note.png",
                "page_number": 1,
                "chunk_index": 0,
                "content": "Extracted text from handwritten note",
                "similarity_score": 0.9
            }
        ]
        
        original_get_gemini = app.services.research_service._get_gemini_service
        app.services.research_service._get_gemini_service = lambda: mock_gemini
        
        response = client.post("/api/v1/research/ask", headers=auth_headers, json={
            "question": "What does the note say?"
        })
        
        assert response.status_code == 200
        assert "handwritten" in response.json()["answer"].lower()
        
        app.services.research_service._get_gemini_service = original_get_gemini