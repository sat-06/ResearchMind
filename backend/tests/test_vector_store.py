import pytest
import numpy as np
import os
import shutil
from unittest.mock import patch, MagicMock


@pytest.fixture
def clean_vector_store():
    """Clean up vector store before and after test."""
    test_dir = "./test_data/vector_store"
    if os.path.exists(test_dir):
        shutil.rmtree(test_dir)
    os.makedirs(test_dir, exist_ok=True)
    yield
    if os.path.exists(test_dir):
        shutil.rmtree(test_dir)


def test_vector_store_creation(clean_vector_store):
    """Test vector store creation."""
    from app.services.vector_store import VectorStore
    
    with patch("app.services.vector_store.embedding_service") as mock_embedding:
        mock_embedding.dimension = 384
        
        store = VectorStore(user_id=999)
        assert store.index is not None
        assert store.index.ntotal == 0
        assert store.metadata == []


def test_add_vectors(clean_vector_store):
    """Test adding vectors to store."""
    from app.services.vector_store import VectorStore
    
    with patch("app.services.vector_store.embedding_service") as mock_embedding:
        mock_embedding.dimension = 384
        
        store = VectorStore(user_id=999)
        
        embeddings = np.random.rand(3, 384).astype(np.float32)
        metadata = [
            {"document_id": 1, "content": "Text 1", "page_number": 1},
            {"document_id": 1, "content": "Text 2", "page_number": 1},
            {"document_id": 2, "content": "Text 3", "page_number": 2}
        ]
        
        ids = store.add_vectors(embeddings, metadata)
        assert len(ids) == 3
        assert store.index.ntotal == 3
        assert len(store.metadata) == 3


def test_search_vectors(clean_vector_store):
    """Test searching vectors."""
    from app.services.vector_store import VectorStore
    
    with patch("app.services.vector_store.embedding_service") as mock_embedding:
        mock_embedding.dimension = 384
        
        store = VectorStore(user_id=999)
        
        # Add some vectors
        embeddings = np.random.rand(5, 384).astype(np.float32)
        metadata = [{"document_id": 1, "content": f"Text {i}", "page_number": 1} for i in range(5)]
        store.add_vectors(embeddings, metadata)
        
        # Search
        query = np.random.rand(384).astype(np.float32)
        results = store.search(query, top_k=3)
        
        assert len(results) == 3
        assert all("similarity_score" in r for r in results)


def test_delete_document_vectors(clean_vector_store):
    """Test deleting document vectors."""
    from app.services.vector_store import VectorStore
    
    with patch("app.services.vector_store.embedding_service") as mock_embedding:
        mock_embedding.dimension = 384
        
        store = VectorStore(user_id=999)
        
        embeddings = np.random.rand(4, 384).astype(np.float32)
        metadata = [
            {"document_id": 1, "content": "Doc 1 chunk 1"},
            {"document_id": 1, "content": "Doc 1 chunk 2"},
            {"document_id": 2, "content": "Doc 2 chunk 1"},
            {"document_id": 2, "content": "Doc 2 chunk 2"}
        ]
        store.add_vectors(embeddings, metadata)
        
        deleted = store.delete_document_vectors(1)
        assert deleted == 2
        assert store.index.ntotal == 2  # 2 vectors remaining for document_id=2
        assert len(store.metadata) == 2
        assert all(m["document_id"] == 2 for m in store.metadata)


def test_persistence(clean_vector_store):
    """Test index persistence."""
    from app.services.vector_store import VectorStore
    
    with patch("app.services.vector_store.embedding_service") as mock_embedding:
        mock_embedding.dimension = 384
        
        # Create and populate store
        store1 = VectorStore(user_id=999)
        embeddings = np.random.rand(2, 384).astype(np.float32)
        metadata = [{"document_id": 1, "content": f"Text {i}"} for i in range(2)]
        store1.add_vectors(embeddings, metadata)
        
        # Create new store instance (should load from disk)
        store2 = VectorStore(user_id=999)
        
        assert store2.index.ntotal == 2
        assert len(store2.metadata) == 2


def test_empty_index_search(clean_vector_store):
    """Test searching empty index."""
    from app.services.vector_store import VectorStore
    
    with patch("app.services.vector_store.embedding_service") as mock_embedding:
        mock_embedding.dimension = 384
        
        store = VectorStore(user_id=999)
        query = np.random.rand(384).astype(np.float32)
        results = store.search(query, top_k=5)
        
        assert results == []


def test_get_stats(clean_vector_store):
    """Test getting index statistics."""
    from app.services.vector_store import VectorStore
    
    with patch("app.services.vector_store.embedding_service") as mock_embedding:
        mock_embedding.dimension = 384
        
        store = VectorStore(user_id=999)
        embeddings = np.random.rand(3, 384).astype(np.float32)
        metadata = [
            {"document_id": 1, "content": "Text 1"},
            {"document_id": 1, "content": "Text 2"},
            {"document_id": 2, "content": "Text 3"}
        ]
        store.add_vectors(embeddings, metadata)
        
        stats = store.get_stats()
        assert stats["total_vectors"] == 3
        assert stats["total_documents"] == 2
        assert stats["dimension"] == 384