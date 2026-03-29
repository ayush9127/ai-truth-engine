"""
AI Truth Engine - Main FastAPI Application
Multimodal Deepfake & Misinformation Detection System
"""

from fastapi import FastAPI, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn
import uuid
import asyncio
from typing import Optional

from api.routes import image_router, video_router, audio_router, text_router, document_router, live_router
from api.websocket import websocket_router
from services.session_manager import SessionManager
from utils.logger import setup_logger

logger = setup_logger(__name__)

app = FastAPI(
    title="AI Truth Engine",
    description="Multimodal Generative AI System for Detecting Deepfakes and Digital Misinformation",
    version="2.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc"
)

# CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "https://aitruthengine.com"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(image_router,    prefix="/api/v1/analyze", tags=["Image Analysis"])
app.include_router(video_router,    prefix="/api/v1/analyze", tags=["Video Analysis"])
app.include_router(audio_router,    prefix="/api/v1/analyze", tags=["Audio Analysis"])
app.include_router(text_router,     prefix="/api/v1/analyze", tags=["Text Analysis"])
app.include_router(document_router, prefix="/api/v1/analyze", tags=["Document Analysis"])
app.include_router(live_router,     prefix="/api/v1/live",    tags=["Live Detection"])
app.include_router(websocket_router,prefix="/ws",             tags=["WebSocket"])

session_manager = SessionManager()

@app.get("/api/v1/health")
async def health_check():
    return {"status": "healthy", "version": "2.0.0", "models_loaded": True}

@app.post("/api/v1/analyze/multimodal")
async def analyze_multimodal(
    background_tasks: BackgroundTasks,
    image:    Optional[UploadFile] = File(None),
    video:    Optional[UploadFile] = File(None),
    audio:    Optional[UploadFile] = File(None),
    text:     Optional[str] = None,
    document: Optional[UploadFile] = File(None),
):
    """
    Unified multimodal analysis endpoint.
    Accepts any combination of image, video, audio, text, or document.
    Returns a fused authenticity score with per-modality breakdown.
    """
    session_id = str(uuid.uuid4())
    logger.info(f"Multimodal analysis started: session={session_id}")

    results = {}
    tasks = []

    if image:    tasks.append(("image",    image))
    if video:    tasks.append(("video",    video))
    if audio:    tasks.append(("audio",    audio))
    if document: tasks.append(("document", document))

    if not tasks and not text:
        raise HTTPException(status_code=400, detail="At least one modality must be provided.")

    from services.fusion_engine import FusionEngine
    fusion = FusionEngine()
    result = await fusion.run(tasks=tasks, text=text, session_id=session_id)

    background_tasks.add_task(session_manager.save, session_id, result)
    return JSONResponse(content={"session_id": session_id, **result})


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True, workers=4)
