import re
import logging
from typing import List, Dict, Any

logger = logging.getLogger("researchmind.text_cleaning")


def clean_text(text: str) -> str:
    """
    Clean and normalize extracted text.
    """
    if not text:
        return ""
    
    # Replace multiple whitespace with single space
    text = re.sub(r'\s+', ' ', text)
    
    # Remove zero-width characters
    text = text.replace('\u200b', '').replace('\ufeff', '')
    
    # Normalize unicode
    text = text.encode('ascii', 'ignore').decode('ascii')
    
    # Remove excessive newlines
    text = re.sub(r'\n{3,}', '\n\n', text)
    
    # Strip leading/trailing whitespace
    text = text.strip()
    
    return text


def clean_page_texts(page_texts: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Clean text for each page.
    """
    cleaned_pages = []
    for page in page_texts:
        cleaned_text = clean_text(page["text"])
        if cleaned_text:  # Only keep pages with content
            cleaned_pages.append({
                "page_number": page["page_number"],
                "text": cleaned_text,
                "char_count": len(cleaned_text)
            })
    return cleaned_pages


def filter_empty_content(page_texts: List[Dict[str, Any]], min_chars: int = 50) -> List[Dict[str, Any]]:
    """
    Filter out pages with insufficient content.
    """
    return [page for page in page_texts if page["char_count"] >= min_chars]


def preprocess_document_text(full_text: str, page_texts: List[Dict[str, Any]]) -> Tuple[str, List[Dict[str, Any]]]:
    """
    Full preprocessing pipeline for document text.
    """
    cleaned_pages = clean_page_texts(page_texts)
    filtered_pages = filter_empty_content(cleaned_pages)
    full_cleaned_text = "\n\n".join([page["text"] for page in filtered_pages])
    full_cleaned_text = clean_text(full_cleaned_text)
    
    logger.info(f"Preprocessed document: {len(page_texts)} -> {len(filtered_pages)} pages, {len(full_cleaned_text)} chars")
    
    return full_cleaned_text, filtered_pages