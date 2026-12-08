import logging
import google.generativeai as genai
from typing import Optional, List, Dict, Any
from app.core.config import settings

logger = logging.getLogger("researchmind.gemini")


class GeminiService:
    _instance: Optional['GeminiService'] = None
    _model = None
    _initialized = False
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance
    
    def __init__(self):
        if not self._initialized:
            self._initialize()
    
    def _initialize(self):
        """Initialize Gemini API."""
        if not settings.GEMINI_API_KEY:
            logger.warning("GEMINI_API_KEY not set. Gemini service will not work.")
            self._initialized = True
            return
        
        try:
            genai.configure(api_key=settings.GEMINI_API_KEY)
            self._model = genai.GenerativeModel(settings.GEMINI_MODEL)
            self._initialized = True
            logger.info(f"Gemini service initialized with model: {settings.GEMINI_MODEL}")
        except Exception as e:
            logger.error(f"Failed to initialize Gemini: {e}")
            self._initialized = True
    
    def is_available(self) -> bool:
        return self._model is not None
    
    def generate_response(
        self,
        prompt: str,
        system_instruction: Optional[str] = None,
        temperature: float = 0.3,
        max_output_tokens: int = 4096
    ) -> str:
        """
        Generate a response from Gemini.
        """
        if not self.is_available():
            raise RuntimeError("Gemini API not configured. Please set GEMINI_API_KEY.")
        
        try:
            generation_config = genai.GenerationConfig(
                temperature=temperature,
                max_output_tokens=max_output_tokens,
            )
            
            if system_instruction:
                response = self._model.generate_content(
                    [system_instruction, prompt],
                    generation_config=generation_config
                )
            else:
                response = self._model.generate_content(
                    prompt,
                    generation_config=generation_config
                )
            
            if response.text:
                return response.text.strip()
            else:
                logger.warning("Gemini returned empty response")
                return "I apologize, but I couldn't generate a response."
                
        except Exception as e:
            logger.error(f"Gemini API error: {e}")
            raise
    
    def generate_structured_response(
        self,
        prompt: str,
        system_instruction: Optional[str] = None,
        temperature: float = 0.2,
        max_output_tokens: int = 4096
    ) -> str:
        """
        Generate a response optimized for structured output.
        """
        return self.generate_response(prompt, system_instruction, temperature, max_output_tokens)


# Singleton instance
gemini_service = GeminiService()