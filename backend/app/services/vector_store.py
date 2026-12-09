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
        This implementation preserves embeddings for remaining documents by
        extracting them from the existing index before rebuilding.
        """
        # Filter metadata - find vectors to keep
        vectors_to_keep = []
        deleted_count = 0
        
        for i, meta in enumerate(self.metadata):
            if meta.get("document_id") != document_id:
                vectors_to_keep.append((i, meta))
            else:
                deleted_count += 1
        
        if deleted_count == 0:
            return 0
        
        if not vectors_to_keep:
            # All vectors deleted, create empty index
            self._create_new_index()
            self._save()
            return deleted_count
        
        # Extract embeddings for vectors to keep from the existing index
        try:
            # Reconstruct embeddings from FAISS index
            kept_embeddings = []
            new_metadata = []
            
            for old_idx, meta in vectors_to_keep:
                # Get the vector from FAISS index
                vector = self.index.reconstruct(old_idx)
                kept_embeddings.append(vector)
                # Update vector_id to be sequential
                meta["vector_id"] = len(new_metadata)
                new_metadata.append(meta)
            
            if kept_embeddings:
                kept_embeddings = np.array(kept_embeddings, dtype=np.float32)
            else:
                kept_embeddings = np.array([], dtype=np.float32).reshape(0, self.dimension)
            
            # Create new index and add kept vectors
            self._create_new_index()
            if kept_embeddings.size > 0:
                self.index.add(kept_embeddings)
            self.metadata = new_metadata
            self._save()
            
            logger.info(f"Deleted {deleted_count} vectors for document {document_id}. "
                       f"Preserved {len(new_metadata)} vectors. New total: {self.index.ntotal}")
            return deleted_count
            
        except Exception as e:
            logger.error(f"Failed to rebuild index after deletion: {e}")
            # Fallback: create empty index (will need re-embedding)
            self._create_new_index()
            self.metadata = []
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