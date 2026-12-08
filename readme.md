# ResearchMind AI - Backend

AI-powered academic research assistant backend built with FastAPI, PyTorch, Sentence Transformers, FAISS, and Google Gemini.

## Features

- **User Authentication**: JWT-based authentication with secure password hashing
- **PDF Document Ingestion**: Upload, extract text, chunk, and index research papers
- **Semantic Search**: FAISS vector database with sentence transformer embeddings
- **RAG Pipeline**: Retrieval-Augmented Generation for evidence-based research answers
- **Paper Summarization**: Structured AI-generated summaries of research papers
- **Paper Comparison**: Compare multiple papers across research objectives, methodologies, results
- **Research Analysis**: Identify themes, methodologies, gaps across papers
- **Report Generation**: Export research reports as PDF or DOCX
- **OCR Support**: Process camera-scanned notes with Tesseract OCR
- **User Isolation**: Strict data isolation between users

## Tech Stack

- **Framework**: FastAPI, Python 3.11+
- **ML/NLP**: PyTorch, Sentence Transformers, Hugging Face Transformers
- **Vector DB**: FAISS (CPU)
- **LLM**: Google Gemini API
- **PDF**: PyMuPDF
- **OCR**: Tesseract, OpenCV, Pillow
- **Database**: SQLAlchemy + SQLite
- **Auth**: python-jose (JWT), passlib (bcrypt)
- **Reports**: ReportLab (PDF), python-docx (DOCX)

## Prerequisites

1. **Python 3.11+**
2. **Tesseract OCR** (for scanned notes feature)
   - Windows: Download from https://github.com/UB-Mannheim/tesseract/wiki
   - Linux: `sudo apt-get install tesseract-ocr`
   - macOS: `brew install tesseract`
3. **Google Gemini API Key** (for AI features)

## Installation

### 1. Clone and navigate to backend
```powershell
cd D:\ResearchMind\backend
```

### 2. Create virtual environment
```powershell
python -m venv venv
venv\Scripts\activate
```

### 3. Install dependencies
```powershell
pip install --upgrade pip
pip install -r requirements.txt
```

### 4. Configure environment
```powershell
copy .env.example .env
```

Edit `.env` with your settings:
```env
GEMINI_API_KEY=your-gemini-api-key-here
SECRET_KEY=your-secure-random-secret-key-min-32-chars
TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe  # Windows only
```

### 5. Run the server
```powershell
python -m app.main
```

Or with uvicorn directly:
```powershell
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 6. Access API Documentation
- Swagger UI: http://127.0.0.1:8000/docs
- ReDoc: http://127.0.0.1:8000/redoc

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login and get JWT token
- `POST /api/v1/auth/logout` - Logout
- `GET /api/v1/auth/me` - Get current user profile
- `PUT /api/v1/auth/me` - Update profile

### Documents
- `POST /api/v1/documents/upload` - Upload single PDF
- `POST /api/v1/documents/upload/multiple` - Upload multiple PDFs
- `GET /api/v1/documents/` - List user's documents
- `GET /api/v1/documents/{id}` - Get document details
- `GET /api/v1/documents/{id}/chunks` - Get document chunks
- `DELETE /api/v1/documents/{id}` - Delete document

### Research Chat
- `POST /api/v1/research/ask` - Ask research question
- `GET /api/v1/research/history` - Get conversation history
- `GET /api/v1/research/history/{id}` - Get conversation with messages
- `POST /api/v1/research/conversations` - Create new conversation
- `DELETE /api/v1/research/conversations/{id}` - Delete conversation

### Summarization
- `POST /api/v1/summaries/{document_id}` - Generate summary
- `GET /api/v1/summaries/{document_id}` - Get existing summary
- `DELETE /api/v1/summaries/{document_id}` - Delete summary

### Comparison
- `POST /api/v1/comparison/` - Compare multiple papers

### Reports
- `POST /api/v1/reports/generate` - Generate research report
- `GET /api/v1/reports/` - List reports
- `GET /api/v1/reports/{id}` - Get report details
- `GET /api/v1/reports/{id}/download` - Download report file
- `DELETE /api/v1/reports/{id}` - Delete report

### Scanned Notes
- `POST /api/v1/scanned-notes/upload` - Upload image for OCR
- `GET /api/v1/scanned-notes/` - List scanned notes
- `GET /api/v1/scanned-notes/{id}` - Get scanned note
- `PUT /api/v1/scanned-notes/{id}` - Update extracted text
- `DELETE /api/v1/scanned-notes/{id}` - Delete scanned note

### User Profile
- `GET /api/v1/users/profile` - Get profile with stats
- `PUT /api/v1/users/profile` - Update profile

### Health
- `GET /health` - Health check

## Usage Examples

### Register and Login
```bash
curl -X POST "http://127.0.0.1:8000/api/v1/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "securepass123", "full_name": "Researcher"}'

curl -X POST "http://127.0.0.1:8000/api/v1/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "securepass123"}'
```

### Upload PDF
```bash
curl -X POST "http://127.0.0.1:8000/api/v1/documents/upload" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@research_paper.pdf"
```

### Ask Research Question
```bash
curl -X POST "http://127.0.0.1:8000/api/v1/research/ask" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"question": "What methodology was used?", "document_ids": [1, 2]}'
```

### Generate Summary
```bash
curl -X POST "http://127.0.0.1:8000/api/v1/summaries/1" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Compare Papers
```bash
curl -X POST "http://127.0.0.1:8000/api/v1/comparison/" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"document_ids": [1, 2, 3]}'
```

### Upload Scanned Note
```bash
curl -X POST "http://127.0.0.1:8000/api/v1/scanned-notes/upload" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@handwritten_note.jpg"
```

## Project Structure

```
backend/
├── app/
│   ├── main.py                 # FastAPI application entry
│   ├── api/v1/                 # API routes
│   │   ├── auth.py
│   │   ├── documents.py
│   │   ├── research.py
│   │   ├── summaries.py
│   │   ├── comparison.py
│   │   ├── reports.py
│   │   ├── scanned_notes.py
│   │   └── users.py
│   ├── core/                   # Core configuration
│   │   ├── config.py
│   │   ├── security.py
│   │   ├── dependencies.py
│   │   └── logging.py
│   ├── database/               # Database models
│   │   ├── database.py
│   │   └── models.py
│   ├── schemas/                # Pydantic schemas
│   ├── services/               # Business logic
│   │   ├── pdf_service.py
│   │   ├── text_cleaning.py
│   │   ├── chunking.py
│   │   ├── embedding_service.py
│   │   ├── vector_store.py
│   │   ├── retrieval.py
│   │   ├── gemini_service.py
│   │   ├── research_service.py
│   │   ├── summarization.py
│   │   ├── comparison.py
│   │   ├── report_generator.py
│   │   └── ocr_service.py
│   └── utils/                  # Utilities
├── data/                       # Data directories
│   ├── uploads/
│   ├── vector_store/
│   ├── scanned_notes/
│   └── generated_reports/
├── tests/                      # Test suite
├── requirements.txt
├── .env.example
└── .gitignore
```

## Testing

```powershell
# Run all tests
pytest

# Run with coverage
pytest --cov=app

# Run specific test file
pytest tests/test_auth.py -v

# Run integration tests (requires Gemini API key)
pytest tests/test_integration.py -v
```

## Configuration

Key environment variables in `.env`:

| Variable | Description | Default |
|----------|-------------|---------|
| `GEMINI_API_KEY` | Google Gemini API key | Required |
| `GEMINI_MODEL` | Gemini model to use | `gemini-1.5-flash` |
| `SECRET_KEY` | JWT secret key | Required |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Token expiry | `30` |
| `DATABASE_URL` | SQLite database path | `sqlite:///./researchmind.db` |
| `EMBEDDING_MODEL` | Sentence transformer model | `sentence-transformers/all-MiniLM-L6-v2` |
| `CHUNK_SIZE` | Text chunk size | `1200` |
| `CHUNK_OVERLAP` | Chunk overlap | `200` |
| `TOP_K` | Retrieval top-k | `5` |
| `MAX_UPLOAD_SIZE_MB` | Max upload size | `50` |
| `TESSERACT_CMD` | Tesseract executable path | Auto-detect |

## Security

- Passwords hashed with bcrypt
- JWT tokens with configurable expiry
- User-level resource authorization
- File type and size validation
- No secrets in logs or responses

## Limitations & Known Issues

1. **Tesseract OCR**: Handwriting recognition quality varies significantly
2. **Gemini API**: Requires valid API key for AI features
3. **Vector Store**: FAISS index rebuilding on document deletion (not incremental)
4. **Large PDFs**: Processing time scales with document size
5. **SQLite**: For production, consider PostgreSQL

## Production Deployment

For production, consider:
- Use PostgreSQL instead of SQLite
- Set up proper CORS origins
- Use environment-specific secrets
- Enable HTTPS
- Set up monitoring and logging
- Use a process manager (systemd, supervisor)
- Consider Redis for caching

## License

MIT License