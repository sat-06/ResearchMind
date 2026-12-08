from fastapi import APIRouter

from app.api.v1 import auth, documents, research, summaries, comparison, reports, scanned_notes, users

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(documents.router, prefix="/documents", tags=["Documents"])
api_router.include_router(research.router, prefix="/research", tags=["Research"])
api_router.include_router(summaries.router, prefix="/summaries", tags=["Summaries"])
api_router.include_router(comparison.router, prefix="/comparison", tags=["Comparison"])
api_router.include_router(reports.router, prefix="/reports", tags=["Reports"])
api_router.include_router(scanned_notes.router, prefix="/scanned-notes", tags=["Scanned Notes"])
api_router.include_router(users.router, prefix="/users", tags=["Users"])