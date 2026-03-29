"""
Fusion Engine — Combines per-modality detection scores into a
unified authenticity assessment using confidence-weighted fusion.
"""

import asyncio
import numpy as np
from typing import Dict, List, Optional, Tuple, Any
from dataclasses import dataclass

from services.image_detector   import ImageDetector
from services.video_detector   import VideoDetector
from services.audio_detector   import AudioDetector
from services.text_detector    import TextDetector
from services.document_detector import DocumentDetector
from services.llm_explainer    import LLMExplainer
from utils.logger import setup_logger

logger = setup_logger(__name__)

# Modality weights (tunable based on task context)
MODALITY_WEIGHTS = {
    "image":    0.30,
    "video":    0.30,
    "audio":    0.20,
    "text":     0.15,
    "document": 0.05,
}

RISK_THRESHOLDS = {
    "low":    (75, 100),   # authenticity score 75–100 → LOW risk
    "medium": (45, 74),    # 45–74 → MEDIUM risk
    "high":   (0,  44),    # 0–44  → HIGH risk
}

@dataclass
class ModalityResult:
    modality:          str
    authenticity_score: float          # 0–100, higher = more authentic
    confidence:        float           # model confidence 0–1
    heatmap_url:       Optional[str]   # GradCAM / attention map URL
    flags:             List[str]       # specific anomalies detected
    metadata:          Dict[str, Any]  # modality-specific extras


class FusionEngine:
    def __init__(self):
        self.detectors = {
            "image":    ImageDetector(),
            "video":    VideoDetector(),
            "audio":    AudioDetector(),
            "text":     TextDetector(),
            "document": DocumentDetector(),
        }
        self.explainer = LLMExplainer()

    async def run(
        self,
        tasks:      List[Tuple[str, Any]],
        text:       Optional[str],
        session_id: str,
    ) -> Dict:
        """
        Run all detectors in parallel, then fuse + explain.
        """
        coroutines = []
        for modality, file in tasks:
            detector = self.detectors[modality]
            coroutines.append(self._run_detector(detector, modality, file))

        if text:
            coroutines.append(self._run_detector(self.detectors["text"], "text", text))

        modality_results: List[ModalityResult] = await asyncio.gather(*coroutines)

        fused_score = self._weighted_fusion(modality_results)
        risk_level  = self._compute_risk(fused_score)
        explanation = await self.explainer.generate(modality_results, fused_score, risk_level)

        return {
            "authenticity_score": round(fused_score, 2),
            "risk_level":         risk_level,
            "explanation":        explanation,
            "modality_breakdown": [self._serialize(r) for r in modality_results],
            "summary_flags":      self._aggregate_flags(modality_results),
        }

    async def _run_detector(self, detector, modality: str, input_data) -> ModalityResult:
        try:
            return await detector.analyze(input_data)
        except Exception as e:
            logger.error(f"Detector failed for {modality}: {e}")
            return ModalityResult(
                modality=modality, authenticity_score=50.0,
                confidence=0.0, heatmap_url=None,
                flags=[f"Detection failed: {str(e)}"], metadata={}
            )

    def _weighted_fusion(self, results: List[ModalityResult]) -> float:
        """
        Confidence-weighted average fusion.
        Each modality's contribution = weight × confidence × score.
        """
        total_weight = 0.0
        weighted_sum = 0.0

        for r in results:
            w = MODALITY_WEIGHTS.get(r.modality, 0.1) * r.confidence
            weighted_sum += w * r.authenticity_score
            total_weight  += w

        if total_weight == 0:
            return 50.0  # uncertain default

        return weighted_sum / total_weight

    def _compute_risk(self, score: float) -> str:
        for level, (lo, hi) in RISK_THRESHOLDS.items():
            if lo <= score <= hi:
                return level.upper()
        return "UNKNOWN"

    def _aggregate_flags(self, results: List[ModalityResult]) -> List[str]:
        flags = []
        for r in results:
            flags.extend([f"[{r.modality.upper()}] {flag}" for flag in r.flags])
        return flags

    def _serialize(self, r: ModalityResult) -> Dict:
        return {
            "modality":          r.modality,
            "authenticity_score": r.authenticity_score,
            "confidence":        r.confidence,
            "heatmap_url":       r.heatmap_url,
            "flags":             r.flags,
            "metadata":          r.metadata,
        }
