import os
import mimetypes
from typing import Tuple, Set
from app.core.config import settings

# Allowed MIME types
ALLOWED_PDF_MIME_TYPES: Set[str] = {
    "application/pdf",
    "application/x-pdf"
}

ALLOWED_IMAGE_MIME_TYPES: Set[str] = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/tiff",
    "image/bmp",
    "image/webp"
}

ALLOWED_PDF_EXTENSIONS: Set[str] = {".pdf"}
ALLOWED_IMAGE_EXTENSIONS: Set[str] = {".jpg", ".jpeg", ".png", ".tiff", ".tif", ".bmp", ".webp"}

# PDF magic bytes signature
PDF_MAGIC_BYTES = b'%PDF'


def validate_file_extension(filename: str, allowed_extensions: Set[str]) -> Tuple[bool, str]:
    """Validate file extension."""
    _, ext = os.path.splitext(filename.lower())
    if ext not in allowed_extensions:
        return False, f"File extension '{ext}' not allowed. Allowed: {', '.join(allowed_extensions)}"
    return True, ""


def validate_mime_type(file_path: str, allowed_mime_types: Set[str]) -> Tuple[bool, str]:
    """Validate MIME type using mimetypes (standard library) and file signatures."""
    # First check with mimetypes (extension-based)
    mime_type, _ = mimetypes.guess_type(file_path)
    
    # For PDFs, also check the file signature (magic bytes)
    if mime_type in ALLOWED_PDF_MIME_TYPES or mime_type is None:
        try:
            with open(file_path, 'rb') as f:
                header = f.read(4)
                if header == PDF_MAGIC_BYTES:
                    return True, ""
        except Exception:
            pass
    
    if mime_type and mime_type in allowed_mime_types:
        return True, ""
    
    # If mimetypes fails, try to read file signature for images
    if mime_type is None or mime_type not in allowed_mime_types:
        try:
            with open(file_path, 'rb') as f:
                header = f.read(12)
                # Check for common image signatures
                if header.startswith(b'\xff\xd8\xff'):  # JPEG
                    if "image/jpeg" in allowed_mime_types or "image/jpg" in allowed_mime_types:
                        return True, ""
                elif header.startswith(b'\x89PNG\r\n\x1a\n'):  # PNG
                    if "image/png" in allowed_mime_types:
                        return True, ""
                elif header.startswith(b'II*\x00') or header.startswith(b'MM\x00*'):  # TIFF
                    if "image/tiff" in allowed_mime_types:
                        return True, ""
                elif header.startswith(b'BM'):  # BMP
                    if "image/bmp" in allowed_mime_types:
                        return True, ""
                elif header.startswith(b'RIFF') and b'WEBP' in header:  # WebP
                    if "image/webp" in allowed_mime_types:
                        return True, ""
        except Exception:
            pass
    
    return False, f"File type not allowed. Allowed: {', '.join(allowed_mime_types)}"


def validate_file_size(file_path: str, max_size_mb: int = None) -> Tuple[bool, str]:
    """Validate file size."""
    max_size_mb = max_size_mb or settings.MAX_UPLOAD_SIZE_MB
    file_size = os.path.getsize(file_path)
    max_bytes = max_size_mb * 1024 * 1024
    
    if file_size > max_bytes:
        return False, f"File size {file_size / (1024*1024):.1f}MB exceeds maximum {max_size_mb}MB"
    if file_size == 0:
        return False, "File is empty"
    return True, ""


def validate_pdf_file(file_path: str, filename: str) -> Tuple[bool, str]:
    """Complete PDF file validation."""
    # Check extension
    valid, msg = validate_file_extension(filename, ALLOWED_PDF_EXTENSIONS)
    if not valid:
        return False, msg
    
    # Check MIME type
    valid, msg = validate_mime_type(file_path, ALLOWED_PDF_MIME_TYPES)
    if not valid:
        return False, msg
    
    # Check size
    valid, msg = validate_file_size(file_path)
    if not valid:
        return False, msg
    
    return True, ""


def validate_image_file(file_path: str, filename: str) -> Tuple[bool, str]:
    """Complete image file validation."""
    # Check extension
    valid, msg = validate_file_extension(filename, ALLOWED_IMAGE_EXTENSIONS)
    if not valid:
        return False, msg
    
    # Check MIME type
    valid, msg = validate_mime_type(file_path, ALLOWED_IMAGE_MIME_TYPES)
    if not valid:
        return False, msg
    
    # Check size
    valid, msg = validate_file_size(file_path)
    if not valid:
        return False, msg
    
    return True, ""


def generate_unique_filename(original_filename: str, user_id: int) -> str:
    """Generate a unique filename to prevent conflicts."""
    import uuid
    _, ext = os.path.splitext(original_filename)
    unique_id = uuid.uuid4().hex[:12]
    return f"user_{user_id}_{unique_id}{ext}"