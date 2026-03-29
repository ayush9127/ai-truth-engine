"""
Text Detector — stub for prototype
Detects AI-generated text and misinformation using RoBERTa
"""
from services.fusion_engine import ModalityResult

class TextDetector:
    async def analyze(self, text: str) -> ModalityResult:
        # Stub: returns a neutral score
        # Replace with real RoBERTa model later
        word_count = len(text.split())
        # Simple heuristic for demo: longer text = slightly more authentic
        score = min(70.0, 50.0 + word_count * 0.1)
        return ModalityResult(
            modality="text",
            authenticity_score=round(score, 2),
            confidence=0.6,
            heatmap_url=None,
            flags=["Text analysis running in stub mode — real model not loaded"] if score < 60 else [],
            metadata={"word_count": word_count, "mode": "stub"}
        )
