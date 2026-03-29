"""
Storage utility — saves heatmap images locally for the prototype
In production: uploads to S3 or cloud storage
"""
import os
import uuid
import numpy as np
from PIL import Image

HEATMAP_DIR = "static/heatmaps"
os.makedirs(HEATMAP_DIR, exist_ok=True)

async def upload_heatmap(image_array: np.ndarray) -> str:
    """Save heatmap locally and return a URL path."""
    filename = f"{uuid.uuid4().hex}.jpg"
    path = os.path.join(HEATMAP_DIR, filename)
    Image.fromarray(image_array).save(path)
    return f"/static/heatmaps/{filename}"
