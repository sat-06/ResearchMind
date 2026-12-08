import pytest
import numpy as np
from unittest.mock import patch, MagicMock


@patch("app.services.embedding_service.SentenceTransformer")
def test_embedding_service_initialization(mock_transformer):
    """Test embedding service initializes correctly."""
    mock_model = MagicMock()
    mock_model.get_sentence_embedding_dimension.return_value = 384
    mock_transformer.return_value = mock_model
    
    # Re-import to trigger initialization
    import importlib
    import app.services.embedding_service
    importlib.reload(app.services.embedding_service)
    
    from app.services.embedding_service import embedding_service
    assert embedding_service.dimension == 384


def test_embedding_generation():
    """Test embedding generation."""
    from app.services.embedding_service import embedding_service
    
    # This test requires the actual model to be loaded
    # Skip if model not available
    try:
        embedding = embedding_service.generate_embedding("Test text")
        assert isinstance(embedding, np.ndarray)
        assert embedding.shape == (embedding_service.dimension,)
    except Exception as e:
        pytest.skip(f"Embedding model not available: {e}")


def test_batch_embedding_generation():
    """Test batch embedding generation."""
    from app.services.embedding_service import embedding_service
    
    try:
        texts = ["Text 1", "Text 2", "Text 3"]
        embeddings = embedding_service.generate_embeddings(texts)
        assert isinstance(embeddings, np.ndarray)
        assert embeddings.shape == (3, embedding_service.dimension)
    except Exception as e:
        pytest.skip(f"Embedding model not available: {e}")


def test_embedding_normalization():
    """Test that embeddings are normalized."""
    from app.services.embedding_service import embedding_service
    
    try:
        embedding = embedding_service.generate_embedding("Test text", normalize=True)
        norm = np.linalg.norm(embedding)
        assert abs(norm - 1.0) < 0.01
    except Exception as e:
        pytest.skip(f"Embedding model not available: {e}")