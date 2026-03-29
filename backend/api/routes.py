"""
API Routes — individual modality + batch processing + blockchain provenance
"""
from fastapi import APIRouter, UploadFile, File, Form
from fastapi.responses import JSONResponse
from typing import List
import asyncio, hashlib

from services.image_detector    import ImageDetector
from services.video_detector    import VideoDetector
from services.audio_detector    import AudioDetector
from services.text_detector     import TextDetector
from services.document_detector import DocumentDetector

image_router    = APIRouter()
video_router    = APIRouter()
audio_router    = APIRouter()
text_router     = APIRouter()
document_router = APIRouter()
live_router     = APIRouter()

_image_det    = ImageDetector()
_video_det    = VideoDetector()
_audio_det    = AudioDetector()
_text_det     = TextDetector()
_document_det = DocumentDetector()

def _s(r):
    return {"modality": r.modality, "authenticity_score": r.authenticity_score,
            "confidence": r.confidence, "flags": r.flags,
            "heatmap_url": r.heatmap_url, "metadata": r.metadata}

@image_router.post("/image")
async def analyze_image(file: UploadFile = File(...)):
    return _s(await _image_det.analyze(file))

@video_router.post("/video")
async def analyze_video(file: UploadFile = File(...)):
    return _s(await _video_det.analyze(file))

@audio_router.post("/audio")
async def analyze_audio(file: UploadFile = File(...)):
    return _s(await _audio_det.analyze(file))

@text_router.post("/text")
async def analyze_text(text: str = Form(...)):
    return _s(await _text_det.analyze(text))

@document_router.post("/document")
async def analyze_document(file: UploadFile = File(...)):
    return _s(await _document_det.analyze(file))

@live_router.get("/status")
async def live_status():
    return {"status": "Live detection available via WebSocket at /ws/live/{session_id}"}

# ── BATCH PROCESSING (up to 50 images at once) ────────────────────────────────
@image_router.post("/batch")
async def batch_analyze(files: List[UploadFile] = File(...)):
    if len(files) > 50:
        return JSONResponse(status_code=400, content={"error": "Maximum 50 files per batch."})
    async def one(file, i):
        try:
            r = await _image_det.analyze(file)
            return {"index": i, "filename": file.filename, **_s(r)}
        except Exception as e:
            return {"index": i, "filename": file.filename, "modality": "image",
                    "authenticity_score": 50.0, "confidence": 0.0,
                    "flags": [f"Failed: {e}"], "heatmap_url": None, "metadata": {}}
    results = await asyncio.gather(*[one(f, i) for i, f in enumerate(files)])
    scores  = [r["authenticity_score"] for r in results]
    return {"batch_size": len(files),
            "avg_authenticity": round(sum(scores)/len(scores), 2) if scores else 0,
            "high_risk_count":   sum(1 for s in scores if s < 45),
            "medium_risk_count": sum(1 for s in scores if 45 <= s < 75),
            "low_risk_count":    sum(1 for s in scores if s >= 75),
            "results": results}

# ── BLOCKCHAIN PROVENANCE ─────────────────────────────────────────────────────
@image_router.post("/provenance")
async def provenance(file: UploadFile = File(...)):
    content = await file.read()
    sha256  = hashlib.sha256(content).hexdigest()
    return {"filename": file.filename, "size_bytes": len(content),
            "sha256": sha256, "md5": hashlib.md5(content).hexdigest(),
            "provenance_id": f"ATE-{sha256[:16].upper()}", "status": "registered",
            "note": "In production: anchored to immutable blockchain ledger."}
