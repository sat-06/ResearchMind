import pytest
from fastapi.testclient import TestClient


def test_get_user_profile(client: TestClient, auth_headers: dict, test_user):
    """Test getting user profile."""
    response = client.get("/api/v1/users/profile", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == test_user.email
    assert data["full_name"] == "Test User"
    assert "document_count" in data
    assert "conversation_count" in data


def test_update_user_profile(client: TestClient, auth_headers: dict):
    """Test updating user profile."""
    response = client.put("/api/v1/users/profile", headers=auth_headers, json={
        "full_name": "Updated Name"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["full_name"] == "Updated Name"


def test_update_user_email(client: TestClient, auth_headers: dict):
    """Test updating user email."""
    response = client.put("/api/v1/users/profile", headers=auth_headers, json={
        "email": "newemail@example.com"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "newemail@example.com"


def test_update_email_conflict(client: TestClient, auth_headers: dict, db_session):
    """Test updating to an email that already exists."""
    from app.database.models import User
    from app.core.security import get_password_hash
    
    # Create another user
    other_user = User(
        email="other@example.com",
        hashed_password=get_password_hash("password"),
        full_name="Other User"
    )
    db_session.add(other_user)
    db_session.commit()
    
    response = client.put("/api/v1/users/profile", headers=auth_headers, json={
        "email": "other@example.com"
    })
    assert response.status_code == 400
    assert "already in use" in response.json()["detail"]


def test_profile_unauthorized(client: TestClient):
    """Test profile endpoint without auth."""
    response = client.get("/api/v1/users/profile")
    assert response.status_code == 401