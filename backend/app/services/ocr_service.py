import os
import logging
import cv2
import numpy as np
import pytesseract
from PIL import Image
from typing import Tuple, Optional, Dict, Any
from app.core.config import settings

logger = logging.getLogger("researchmind.ocr")


class OCRService:
    def __init__(self):
        if settings.TESSERACT_CMD:
            pytesseract.pytesseract.tesseract_cmd = settings.TESSERACT_CMD
    
    def preprocess_image(self, image_path: str) -> np.ndarray:
        """
        Preprocess image for better OCR results.
        """
        # Read image
        image = cv2.imread(image_path)
        if image is None:
            raise ValueError(f"Could not read image: {image_path}")
        
        # Convert to grayscale
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        
        # Resize if too small (improve OCR on small text)
        height, width = gray.shape
        if height < 1000:
            scale = 1000 / height
            gray = cv2.resize(gray, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
        
        # Denoise
        denoised = cv2.fastNlMeansDenoising(gray, h=10)
        
        # Adaptive thresholding for better text extraction
        thresh = cv2.adaptiveThreshold(
            denoised, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
            cv2.THRESH_BINARY, 11, 2
        )
        
        # Morphological operations to clean up
        kernel = np.ones((1, 1), np.uint8)
        cleaned = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel)
        
        return cleaned
    
    def extract_text(self, image_path: str, preprocess: bool = True) -> Tuple[str, Dict[str, Any]]:
        """
        Extract text from image using Tesseract OCR.
        Returns: (extracted_text, metadata)
        """
        try:
            if preprocess:
                processed_image = self.preprocess_image(image_path)
                # Convert back to PIL for tesseract
                pil_image = Image.fromarray(processed_image)
            else:
                pil_image = Image.open(image_path)
            
            # Configure tesseract
            custom_config = r'--oem 3 --psm 6 -l eng'
            
            # Extract text
            text = pytesseract.image_to_string(pil_image, config=custom_config)
            
            # Get detailed data
            data = pytesseract.image_to_data(pil_image, config=custom_config, output_type=pytesseract.Output.DICT)
            
            # Calculate confidence
            confidences = [int(c) for c in data['conf'] if int(c) > 0]
            avg_confidence = sum(confidences) / len(confidences) if confidences else 0
            
            metadata = {
                "avg_confidence": avg_confidence,
                "word_count": len([w for w in data['text'] if w.strip()]),
                "line_count": len(set(data['line_num'])),
                "preprocessed": preprocess
            }
            
            logger.info(f"OCR extracted {len(text)} chars from {image_path} (confidence: {avg_confidence:.1f}%)")
            return text.strip(), metadata
            
        except pytesseract.TesseractNotFoundError:
            logger.error("Tesseract not found. Please install Tesseract OCR.")
            raise RuntimeError("Tesseract OCR is not installed. Please install Tesseract and set TESSERACT_CMD in .env")
        except Exception as e:
            logger.error(f"OCR error for {image_path}: {e}")
            raise
    
    def extract_text_with_boxes(self, image_path: str) -> Dict[str, Any]:
        """
        Extract text with bounding box information.
        """
        try:
            processed_image = self.preprocess_image(image_path)
            pil_image = Image.fromarray(processed_image)
            
            custom_config = r'--oem 3 --psm 6 -l eng'
            data = pytesseract.image_to_data(pil_image, config=custom_config, output_type=pytesseract.Output.DICT)
            
            # Group by line
            lines = {}
            for i in range(len(data['text'])):
                if data['text'][i].strip():
                    line_num = data['line_num'][i]
                    if line_num not in lines:
                        lines[line_num] = {
                            "text": [],
                            "left": data['left'][i],
                            "top": data['top'][i],
                            "width": data['width'][i],
                            "height": data['height'][i],
                            "conf": data['conf'][i]
                        }
                    lines[line_num]["text"].append(data['text'][i])
            
            # Combine line texts
            result_lines = []
            for line_num, line_data in sorted(lines.items()):
                result_lines.append({
                    "line_number": line_num,
                    "text": " ".join(line_data["text"]),
                    "bbox": {
                        "left": line_data["left"],
                        "top": line_data["top"],
                        "width": line_data["width"],
                        "height": line_data["height"]
                    },
                    "confidence": line_data["conf"]
                })
            
            return {
                "lines": result_lines,
                "full_text": " ".join([l["text"] for l in result_lines])
            }
            
        except Exception as e:
            logger.error(f"OCR with boxes error: {e}")
            raise


# Singleton instance
ocr_service = OCRService()