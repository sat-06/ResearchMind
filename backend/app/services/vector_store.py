import os
import json
import logging
import numpy as np
import faiss
from typing import List, Dict, Any, Optional, Tuple
from app.core.config import settings
from app.services.embedding_service import embedding_service

logger = logging.getLogger("researchmind.vector_store")


class VectorStore:
    def __init__(self, user_id: int):
        self.user_id = user_id
        self.dimension = embedding_service.dimension
        self.index_path = os.path.join(settings.VECTOR_STORE_DIR, f"user_{user_id}_index.faiss")
        self.metadata_path = os.path.join(settings.VECTOR_STORE_DIR, f"user_{user_id}_metadata.json")
        
        self.index: Optional[faiss.Index] = None
        self.metadata: List[Dict[str, Any]] = []
        
        self._load_or_create_index()
    
    def _load_or_create_index(self):
        """Load existing index or create new one."""
        if os.path.exists(self.index_path) and os.path.exists(self.metadata_path):
            try:
                self.index = faiss.read_index(self.index_path)
                with open(self.metadata_path, 'r') as f:
                    self.metadata = json.load(f)
                logger.info(f"Loaded existing index for user {self.user_id}: {self.index.ntotal} vectors")
            except Exception as e:
                logger.warning(f"Failed to load index for user {self.user_id}: {e}. Creating new index.")
                self._create_new_index()
        else:
            self._create_new_index()
    
    def _create_new_index(self):
        """Create a new FAISS index."""
        # Use IndexFlatIP for cosine similarity (with normalized vectors)
        self.index = faiss.IndexFlatIP(self.dimension)
        self.metadata = []
        logger.info(f"Created new index for user {self.user_id}")
    
    def _save(self):
        """Persist index and metadata to disk."""
        try:
            faiss.write_index(self.index, self.index_path)
            with open(self.metadata_path, 'w') as f:
                json.dump(self.metadata, f)
            logger.debug(f"Saved index for user {self.user_id}: {self.index.ntotal} vectors")
        except Exception as e:
            logger.error(f"Failed to save index for user {self.user_id}: {e}")
            raise
    
    def add_vectors(self, embeddings: np.ndarray, metadata_list: List[Dict[str, Any]]) -> List[int]:
        """
        Add vectors to the index.
        Returns list of assigned vector IDs.
        """
        if len(embeddings) == 0:
            return []
        
        if embeddings.shape[1] != self.dimension:
            raise ValueError(f"Embedding dimension mismatch: expected {self.dimension}, got {embeddings.shape[1]}")
        
        # Ensure embeddings are float32
        embeddings = embeddings.astype(np.float32)
        
        # Get current count for ID assignment
        start_id = self.index.ntotal
        
        # Add to index
        self.index.add(embeddings)
        
        # Store metadata
        for i, meta in enumerate(metadata_list):
            meta["vector_id"] = start_id + i
            self.metadata.append(meta)
        
        self._save()
        
        logger.info(f"Added {len(embeddings)} vectors to user {self.user_id} index. Total: {self.index.ntotal}")
        return list(range(start_id, start_id + len(embeddings)))
    
    def search(self, query_embedding: np.ndarray, top_k: int = None) -> List[Dict[str, Any]]:
        """
        Search for similar vectors.
        Returns list of metadata with similarity scores.
        """
        top_k = top_k or settings.TOP_K
        
        if self.index.ntotal == 0:
            return []
        
        # Ensure query is 2D and float32
        if query_embedding.ndim == 1:
            query_embedding = query_embedding.reshape(1, -1)
        query_embedding = query_embedding.astype(np.float32)
        
        # Search
        scores, indices = self.index.search(query_embedding, min(top_k, self.index.ntotal))
        
        results = []
        for score, idx in zip(scores[0], indices[0]):
            if idx >= 0 and idx < len(self.metadata):
                result = self.metadata[idx].copy()
                result["similarity_score"] = float(score)
                results.append(result)
        
        return results
    
    def delete_document_vectors(self, document_id: int) -> int:
        """
        Delete all vectors belonging to a document.
        Note: FAISS doesn't support efficient deletion, so we rebuild the index.
        """
        # Filter metadata
        new_metadata = [m for m in self.metadata if m.get("document_id") != document_id]
        deleted_count = len(self.metadata) - len(new_metadata)
        
        if deleted_count == 0:
            return 0
        
        # Rebuild index
        self._create_new_index()
        
        if new_metadata:
            # Re-add remaining vectors
            # We need to regenerate embeddings - this is a limitation
            # For now, we just keep metadata; embeddings would need regeneration
            logger.warning(f"Deleted {deleted_count} vectors for document {document_id}. Index rebuilt (embeddings need regeneration).")
            self.metadata = new_metadata
            self._save()
        
        return deleted_count
    
    def get_document_vector_ids(self, document_id: int) -> List[int]:
        """Get vector IDs for a document."""
        return [m["vector_id"] for m in self.metadata if m.get("document_id") == document_id]
    
    def get_stats(self) -> Dict[str, Any]:
        """Get index statistics."""
        doc_ids = set(m.get("document_id") for m in self.metadata)
        return {
            "total_vectors": self.index.ntotal if self.index else 0,
            "total_documents": len(doc_ids),
            "dimension": self.dimension
        }


def get_user_vector_store(user_id: int) -> VectorStore:
    """Get or create vector store for a user."""
    return VectorStore(user_id)