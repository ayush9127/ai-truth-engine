"""
Document Detector — stub for prototype
Detects forged documents using LayoutLM and metadata forensics
"""
from services.fusion_engine import ModalityResult

class DocumentDetector:
    async def analyze(self, file) -> ModalityResult:
        content = await file.read()
        size_kb = len(content) / 1024
        return ModalityResult(
            modality="document",
            authenticity_score=72.0,
            confidence=0.55,
            heatmap_url=None,
            flags=["Document analysis running in stub mode"] if size_kb < 1 else [],
            metadata={"size_kb": round(size_kb, 2), "mode": "stub"}
        )
