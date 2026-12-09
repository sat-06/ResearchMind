from app.services.pdf_service import (
    extract_text_from_pdf,
    extract_pdf_metadata,
    validate_pdf_file,
    get_page_count
)
from app.services.text_cleaning import (
    clean_text,
    clean_page_texts,
    filter_empty_content,
    preprocess_document_text
)
from app.services.chunking import (
    chunk_text,
    chunk_pages
)
from app.services.embedding_service import embedding_service, EmbeddingService
from app.services.vector_store import VectorStore, get_user_vector_store
from app.services.retrieval import (
    retrieve_relevant_chunks,
    format_context_for_llm,
    prepare_sources_for_response
)

# Lazy import for gemini_service to avoid protobuf issues on Python 3.14
_gemini_service = None
_GeminiService = None

def _get_gemini_service():
    global _gemini_service, _GeminiService
    if _gemini_service is None:
        from app.services.gemini_service import gemini_service, GeminiService
        _gemini_service = gemini_service
        _GeminiService = GeminiService
    return _gemini_service, _GeminiService

class _LazyGeminiService:
    def __getattr__(self, name):
        return getattr(_get_gemini_service()[0], name)

class _LazyGeminiServiceClass:
    def __getattr__(self, name):
        return getattr(_get_gemini_service()[1], name)

gemini_service = _LazyGeminiService()
GeminiService = _LazyGeminiServiceClass()

from app.services.research_service import (
    answer_research_question,
    create_or_get_conversation,
    save_message,
    RESEARCH_SYSTEM_PROMPT
)
from app.services.summarization import (
    generate_summary,
    get_existing_summary,
    get_document_chunks_for_summary
)
from app.services.comparison import (
    compare_documents,
    get_document_chunks_for_comparison
)
from app.services.report_generator import (
    generate_report_content,
    export_report_pdf,
    export_report_docx,
    generate_and_save_report
)
from app.services.ocr_service import ocr_service, OCRService
from app.services.analysis import analyze_documents

__all__ = [
    # PDF
    "extract_text_from_pdf",
    "extract_pdf_metadata",
    "validate_pdf_file",
    "get_page_count",
    # Text cleaning
    "clean_text",
    "clean_page_texts",
    "filter_empty_content",
    "preprocess_document_text",
    # Chunking
    "chunk_text",
    "chunk_pages",
    # Embeddings
    "embedding_service",
    "EmbeddingService",
    # Vector store
    "VectorStore",
    "get_user_vector_store",
    # Retrieval
    "retrieve_relevant_chunks",
    "format_context_for_llm",
    "prepare_sources_for_response",
    # Gemini
    "gemini_service",
    "GeminiService",
    # Research
    "answer_research_question",
    "create_or_get_conversation",
    "save_message",
    "RESEARCH_SYSTEM_PROMPT",
    # Summarization
    "generate_summary",
    "get_existing_summary",
    "get_document_chunks_for_summary",
    # Comparison
    "compare_documents",
    "get_document_chunks_for_comparison",
    # Reports
    "generate_report_content",
    "export_report_pdf",
    "export_report_docx",
    "generate_and_save_report",
    # OCR
    "ocr_service",
    "OCRService",
    # Analysis
    "analyze_documents"
]