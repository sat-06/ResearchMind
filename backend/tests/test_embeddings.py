import pytest
import numpy as np
from unittest.mock import patch, MagicMock


@patch("app.services.embedding_service.SentenceTransformer")
def test_embedding_service_initialization(mock_transformer):
    """Test embedding service initializes correctly."""
    mock_model = MagicMock()
    mock_model.get_sentence_embedding_dimension.return_value = 384
    mock_transformer.return_value = mock_model
    
    # Create a fresh instance
    from app.services.embedding_service import EmbeddingService
    service = EmbeddingService()
    assert service.dimension == 384


def test_embedding_generation_skipped():
    """Test embedding generation - skipped in test mode."""
    from app.services.embedding_service import embedding_service
    
    # In test mode, the model is not loaded, so we test the fallback dimension
    assert embedding_service.dimension == 384
    
    # The actual embedding generation would require the model to be loaded
    # which is skipped in TESTING mode
    pytest.skip("Embedding model not loaded in test mode")


def test_batch_embedding_generation_skipped():
    """Test batch embedding generation - skipped in test mode."""
    pytest.skip("Embedding model not loaded in test mode")


def test_embedding_normalization_skipped():
    """Test that embeddings are normalized - skipped in test mode."""
    pytest.skip("Embedding model not loaded in test mode")