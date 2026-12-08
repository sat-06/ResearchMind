import fitz
import os
import logging
from typing import List, Dict, Any, Tuple
from app.core.config import settings

logger = logging.getLogger("researchmind.pdf")


def extract_text_from_pdf(file_path: str) -> Tuple[str, List[Dict[str, Any]], int]:
    """
    Extract text from PDF using PyMuPDF.
    Returns: (full_text, page_texts, page_count)
    """
    try:
        doc = fitz.open(file_path)
        page_count = len(doc)
        
        full_text_parts = []
        page_texts = []
        
        for page_num in range(page_count):
            page = doc[page_num]
            text = page.get_text("text")
            
            page_texts.append({
                "page_number": page_num + 1,
                "text": text,
                "char_count": len(text)
            })
            full_text_parts.append(text)
        
        full_text = "\n\n".join(full_text_parts)
        doc.close()
        
        logger.info(f"Extracted text from {file_path}: {page_count} pages, {len(full_text)} chars")
        return full_text, page_texts, page_count
        
    except Exception as e:
        logger.error(f"Error extracting text from PDF {file_path}: {e}")
        raise


def extract_pdf_metadata(file_path: str) -> Dict[str, Any]:
    """Extract metadata from PDF."""
    try:
        doc = fitz.open(file_path)
        metadata = doc.metadata
        doc.close()
        return metadata or {}
    except Exception as e:
        logger.warning(f"Could not extract metadata from {file_path}: {e}")
        return {}


def validate_pdf_file(file_path: str) -> Tuple[bool, str]:
    """
    Validate PDF file.
    Returns: (is_valid, error_message)
    """
    if not os.path.exists(file_path):
        return False, "File does not exist"
    
    if os.path.getsize(file_path) == 0:
        return False, "File is empty"
    
    if os.path.getsize(file_path) > settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024:
        return False, f"File exceeds maximum size of {settings.MAX_UPLOAD_SIZE_MB}MB"
    
    try:
        doc = fitz.open(file_path)
        if len(doc) == 0:
            doc.close()
            return False, "PDF has no pages"
        doc.close()
        return True, ""
    except Exception as e:
        return False, f"Invalid or corrupted PDF: {str(e)}"


def get_page_count(file_path: str) -> int:
    """Get page count of PDF."""
    try:
        doc = fitz.open(file_path)
        count = len(doc)
        doc.close()
        return count
    except Exception:
        return 0