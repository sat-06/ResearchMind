import pytest
import os
import io
from fastapi.testclient import TestClient


def create_test_pdf():
    """Create a simple test PDF content."""
    # Minimal PDF content
    return b"%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>\nendobj\n4 0 obj\n<< /Length 44 >>\nstream\nBT /F1 12 Tf 100 700 Td (Test PDF Content) Tj ET\nendstream\nendobj\nxref\n0 5\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000206 00000 n \ntrailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n299\n%%EOF"


def test_upload_pdf(client: TestClient, auth_headers: dict):
    """Test PDF upload."""
    pdf_content = create_test_pdf()
    files = {"file": ("test.pdf", io.BytesIO(pdf_content), "application/pdf")}
    
    response = client.post("/api/v1/documents/upload", files=files, headers=auth_headers)
    assert response.status_code == 201
    data = response.json()
    assert data["filename"] == "test.pdf"
    assert data["document_type"] == "pdf"
    assert data["page_count"] >= 0


def test_upload_invalid_file_type(client: TestClient, auth_headers: dict):
    """Test upload with invalid file type."""
    files = {"file": ("test.txt", io.BytesIO(b"not a pdf"), "text/plain")}
    
    response = client.post("/api/v1/documents/upload", files=files, headers=auth_headers)
    assert response.status_code == 400


def test_upload_empty_file(client: TestClient, auth_headers: dict):
    """Test upload with empty file."""
    files = {"file": ("empty.pdf", io.BytesIO(b""), "application/pdf")}
    
    response = client.post("/api/v1/documents/upload", files=files, headers=auth_headers)
    assert response.status_code == 400


def test_list_documents(client: TestClient, auth_headers: dict):
    """Test listing documents."""
    # Upload a document first
    pdf_content = create_test_pdf()
    files = {"file": ("test.pdf", io.BytesIO(pdf_content), "application/pdf")}
    client.post("/api/v1/documents/upload", files=files, headers=auth_headers)
    
    response = client.get("/api/v1/documents/", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert "documents" in data
    assert "total" in data
    assert data["total"] >= 1


def test_get_document(client: TestClient, auth_headers: dict):
    """Test getting document details."""
    pdf_content = create_test_pdf()
    files = {"file": ("test.pdf", io.BytesIO(pdf_content), "application/pdf")}
    upload_response = client.post("/api/v1/documents/upload", files=files, headers=auth_headers)
    doc_id = upload_response.json()["id"]
    
    response = client.get(f"/api/v1/documents/{doc_id}", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == doc_id
    assert data["filename"] == "test.pdf"


def test_get_nonexistent_document(client: TestClient, auth_headers: dict):
    """Test getting nonexistent document."""
    response = client.get("/api/v1/documents/99999", headers=auth_headers)
    assert response.status_code == 404


def test_delete_document(client: TestClient, auth_headers: dict):
    """Test deleting a document."""
    pdf_content = create_test_pdf()
    files = {"file": ("test.pdf", io.BytesIO(pdf_content), "application/pdf")}
    upload_response = client.post("/api/v1/documents/upload", files=files, headers=auth_headers)
    doc_id = upload_response.json()["id"]
    
    response = client.delete(f"/api/v1/documents/{doc_id}", headers=auth_headers)
    assert response.status_code == 204
    
    # Verify deleted
    response = client.get(f"/api/v1/documents/{doc_id}", headers=auth_headers)
    assert response.status_code == 404


def test_upload_multiple_pdfs(client: TestClient, auth_headers: dict):
    """Test multiple PDF upload."""
    pdf_content = create_test_pdf()
    files = [
        ("files", ("test1.pdf", io.BytesIO(pdf_content), "application/pdf")),
        ("files", ("test2.pdf", io.BytesIO(pdf_content), "application/pdf"))
    ]
    
    response = client.post("/api/v1/documents/upload/multiple", files=files, headers=auth_headers)
    assert response.status_code == 201
    data = response.json()
    assert len(data) == 2