import pytest
import io
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock
from PIL import Image


def create_test_image():
    """Create a simple test image."""
    img = Image.new('RGB', (100, 50), color='white')
    # Add some text-like pattern
    from PIL import ImageDraw
    draw = ImageDraw.Draw(img)
    draw.text((10, 10), "Test", fill='black')
    
    img_bytes = io.BytesIO()
    img.save(img_bytes, format='PNG')
    img_bytes.seek(0)
    return img_bytes


@patch("app.services.ocr_service.ocr_service.extract_text")
def test_upload_scanned_note(mock_extract, client: TestClient, auth_headers: dict):
    """Test uploading a scanned note."""
    mock_extract.return_value = ("Extracted text from image", {"avg_confidence": 90, "word_count": 4})
    
    img_bytes = create_test_image()
    files = {"file": ("note.png", img_bytes, "image/png")}
    
    response = client.post("/api/v1/scanned-notes/upload", files=files, headers=auth_headers)
    assert response.status_code == 201
    data = response.json()
    assert "id" in data
    assert data["status"] == "completed"
    assert data["extracted_text"] == "Extracted text from image"


def test_upload_invalid_image_type(client: TestClient, auth_headers: dict):
    """Test uploading invalid file type."""
    files = {"file": ("test.txt", io.BytesIO(b"not an image"), "text/plain")}
    
    response = client.post("/api/v1/scanned-notes/upload", files=files, headers=auth_headers)
    assert response.status_code == 400


def test_list_scanned_notes(client: TestClient, auth_headers: dict):
    """Test listing scanned notes."""
    response = client.get("/api/v1/scanned-notes/", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


def test_get_scanned_note(client: TestClient, auth_headers: dict):
    """Test getting a specific scanned note."""
    with patch("app.services.ocr_service.ocr_service.extract_text") as mock_extract:
        mock_extract.return_value = ("Test text", {"avg_confidence": 90})
        img_bytes = create_test_image()
        files = {"file": ("note.png", img_bytes, "image/png")}
        upload_resp = client.post("/api/v1/scanned-notes/upload", files=files, headers=auth_headers)
        note_id = upload_resp.json()["id"]
    
    response = client.get(f"/api/v1/scanned-notes/{note_id}", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == note_id


def test_update_scanned_note(client: TestClient, auth_headers: dict):
    """Test updating scanned note text."""
    with patch("app.services.ocr_service.ocr_service.extract_text") as mock_extract:
        mock_extract.return_value = ("Original text", {"avg_confidence": 90})
        img_bytes = create_test_image()
        files = {"file": ("note.png", img_bytes, "image/png")}
        upload_resp = client.post("/api/v1/scanned-notes/upload", files=files, headers=auth_headers)
        note_id = upload_resp.json()["id"]
    
    response = client.put(f"/api/v1/scanned-notes/{note_id}", headers=auth_headers, json={
        "extracted_text": "Corrected text"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["extracted_text"] == "Corrected text"


def test_delete_scanned_note(client: TestClient, auth_headers: dict):
    """Test deleting a scanned note."""
    with patch("app.services.ocr_service.ocr_service.extract_text") as mock_extract:
        mock_extract.return_value = ("Test text", {"avg_confidence": 90})
        img_bytes = create_test_image()
        files = {"file": ("note.png", img_bytes, "image/png")}
        upload_resp = client.post("/api/v1/scanned-notes/upload", files=files, headers=auth_headers)
        note_id = upload_resp.json()["id"]
    
    response = client.delete(f"/api/v1/scanned-notes/{note_id}", headers=auth_headers)
    assert response.status_code == 204
    
    # Verify deleted
    response = client.get(f"/api/v1/scanned-notes/{note_id}", headers=auth_headers)
    assert response.status_code == 404


def test_ocr_unauthorized(client: TestClient):
    """Test OCR endpoints without auth."""
    response = client.post("/api/v1/scanned-notes/upload", files={"file": ("test.png", io.BytesIO(b""), "image/png")})
    assert response.status_code == 401