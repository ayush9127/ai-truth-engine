from pydantic import BaseModel
from typing import Optional, List, Dict

class ModalityResult(BaseModel):
    modality: str
    authenticity_score: float
    confidence: float
    heatmap_url: Optional[str] = None
    flags: List[str] = []
    metadata: Dict = {}