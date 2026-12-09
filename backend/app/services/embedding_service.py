import logging
import numpy as np
import os
from typing import List, Union, Optional
from sentence_transformers import SentenceTransformer
from app.core.config import settings

logger = logging.getLogger("researchmind.embeddings")


class EmbeddingService:
    _instance: Optional['EmbeddingService'] = None
    _model: Optional[SentenceTransformer] = None
    _dimension: Optional[int] = None
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance
    
    def __init__(self):
        # Only load model if not in test mode
        if not os.environ.get("TESTING") and self._model is None:
            self._load_model()
    
    def _load_model(self):
        """Load the sentence transformer model."""
        try:
            logger.info(f"Loading embedding model: {settings.EMBEDDING_MODEL}")
            self._model = SentenceTransformer(settings.EMBEDDING_MODEL)
            self._dimension = self._model.get_sentence_embedding_dimension()
            logger.info(f"Embedding model loaded successfully. Dimension: {self._dimension}")
        except Exception as e:
            logger.error(f"Failed to load embedding model: {e}")
            raise
    
    @property
    def dimension(self) -> int:
        """Get embedding dimension (default for test mode)."""
        if self._dimension is not None:
            return self._dimension
        # Default dimension for all-MiniLM-L6-v2
        return 384
    
    @property
    def model(self) -> SentenceTransformer:
        if self._model is None and not os.environ.get("TESTING"):
            self._load_model()
        return self._model
    
    
    def generate_embeddings(self, texts: Union[str, List[str]], normalize: bool = True) -> np.ndarray:
        """
        Generate embeddings for text(s).
        Returns numpy array of shape (n_texts, dimension).
        """
        if isinstance(texts, str):
            texts = [texts]
        
        if not texts:
            return np.array([])
        
        try:
            embeddings = self.model.encode(
                texts,
                normalize_embeddings=normalize,
                show_progress_bar=len(texts) > 10,
                batch_size=32
            )
            return embeddings
        except Exception as e:
            logger.error(f"Error generating embeddings: {e}")
            raise
    
    def generate_embedding(self, text: str, normalize: bool = True) -> np.ndarray:
        """Generate embedding for a single text."""
        return self.generate_embeddings(text, normalize=normalize)[0]
    
    def generate_batch_embeddings(self, texts: List[str], batch_size: int = 32, normalize: bool = True) -> List[np.ndarray]:
        """Generate embeddings in batches for large lists."""
        all_embeddings = []
        for i in range(0, len(texts), batch_size):
            batch = texts[i:i + batch_size]
            embeddings = self.generate_embeddings(batch, normalize=normalize)
            all_embeddings.extend(embeddings)
        return all_embeddings


# Lazy singleton instance
_embedding_service_instance = None

def get_embedding_service() -> EmbeddingService:
    """Get or create the embedding service singleton."""
    global _embedding_service_instance
    if _embedding_service_instance is None:
        _embedding_service_instance = EmbeddingService()
    return _embedding_service_instance


# For backward compatibility - this will be lazy
class _LazyEmbeddingService:
    def __getattr__(self, name):
        return getattr(get_embedding_service(), name)


embedding_service = _LazyEmbeddingService()