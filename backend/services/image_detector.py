"""
Image Detector
- EfficientNet-B4 fine-tuned on FaceForensics++
- GAN fingerprint detection via FFT spectral analysis
- GradCAM heatmap generation for explainability
- EXIF metadata forensics
"""

import torch
import torch.nn as nn
import torchvision.transforms as transforms
import numpy as np
from PIL import Image
import io
import cv2
from typing import Optional
from pytorch_grad_cam import GradCAM
from pytorch_grad_cam.utils.image import show_cam_on_image
from efficientnet_pytorch import EfficientNet

from services.vector_store import VectorStore
from utils.storage import upload_heatmap
from utils.logger import setup_logger
from services.fusion_engine import ModalityResult

logger = setup_logger(__name__)

TRANSFORM = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406],
                         [0.229, 0.224, 0.225]),
])

class ImageDetector:
    def __init__(self, model_path: str = "models/efficientnet_ff++.pth"):
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.model  = self._load_model(model_path)
        self.vector_store = VectorStore()

    def _load_model(self, path: str) -> nn.Module:
        try:
            model = EfficientNet.from_pretrained("efficientnet-b4", num_classes=2)
            checkpoint = torch.load(path, map_location=self.device)
            model.load_state_dict(checkpoint["state_dict"])
            model.eval()
            logger.info("EfficientNet-B4 loaded successfully.")
            return model.to(self.device)
        except Exception as e:
            logger.warning(f"Using random weights (model not found): {e}")
            model = EfficientNet.from_pretrained("efficientnet-b4", num_classes=2)
            return model.eval().to(self.device)

    async def analyze(self, file) -> ModalityResult:
        content = await file.read()
        image   = Image.open(io.BytesIO(content)).convert("RGB")
        img_np  = np.array(image) / 255.0

        # --- 1. EfficientNet deepfake classification ---
        tensor  = TRANSFORM(image).unsqueeze(0).to(self.device)
        with torch.no_grad():
            logits = self.model(tensor)
            probs  = torch.softmax(logits, dim=1)
            fake_prob = probs[0][1].item()        # prob of being fake
            confidence = float(probs.max().item())

        authenticity_score = round((1 - fake_prob) * 100, 2)

        # --- 2. GAN Fingerprint via FFT ---
        gan_score = self._fft_gan_fingerprint(img_np)

        # --- 3. GradCAM heatmap ---
        heatmap_url = await self._generate_gradcam(tensor, img_np)

        # --- 4. Vector DB similarity check ---
        similarity_flag = self.vector_store.check_image_similarity(content)

        # --- 5. EXIF forensics ---
        exif_flags = self._check_exif(content)

        # --- Combine signals ---
        final_score = 0.6 * authenticity_score + 0.4 * gan_score
        flags = []
        if fake_prob > 0.7:   flags.append("High deepfake probability detected by neural model")
        if gan_score < 40:    flags.append("GAN spectral fingerprint detected in frequency domain")
        if similarity_flag:   flags.append("Visual similarity to known fake content in database")
        flags.extend(exif_flags)

        return ModalityResult(
            modality="image",
            authenticity_score=round(final_score, 2),
            confidence=confidence,
            heatmap_url=heatmap_url,
            flags=flags,
            metadata={
                "model_score":    authenticity_score,
                "gan_score":      gan_score,
                "fake_prob":      round(fake_prob, 4),
                "exif_anomalies": exif_flags,
            }
        )

    def _fft_gan_fingerprint(self, img_np: np.ndarray) -> float:
        """
        GANs leave spectral artifacts in the high-frequency domain.
        Compute FFT and measure energy distribution across frequency bands.
        Returns a score 0–100 (higher = more authentic).
        """
        gray = cv2.cvtColor((img_np * 255).astype(np.uint8), cv2.COLOR_RGB2GRAY)
        fft  = np.fft.fft2(gray)
        fft_shift = np.fft.fftshift(fft)
        magnitude = np.log(np.abs(fft_shift) + 1)

        h, w  = magnitude.shape
        cy, cx = h // 2, w // 2
        radius = min(h, w) // 4

        y, x = np.ogrid[:h, :w]
        mask = (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2
        center_energy = magnitude[mask].mean()
        total_energy  = magnitude.mean()

        ratio = center_energy / (total_energy + 1e-9)
        # Natural images have balanced frequency energy; GAN images skew toward center
        gan_authenticity = min(100, max(0, (ratio - 0.3) / 0.7 * 100))
        return round(gan_authenticity, 2)

    async def _generate_gradcam(self, tensor, img_np: np.ndarray) -> Optional[str]:
        """Generate GradCAM heatmap and upload to storage."""
        try:
            target_layer = self.model._blocks[-1]
            cam = GradCAM(model=self.model, target_layers=[target_layer])
            grayscale_cam = cam(input_tensor=tensor)[0]
            visualization = show_cam_on_image(img_np.astype(np.float32), grayscale_cam, use_rgb=True)
            heatmap_url = await upload_heatmap(visualization)
            return heatmap_url
        except Exception as e:
            logger.warning(f"GradCAM failed: {e}")
            return None

    def _check_exif(self, content: bytes) -> list:
        """Check EXIF metadata for tampering signals."""
        from PIL import ExifTags
        flags = []
        try:
            img  = Image.open(io.BytesIO(content))
            exif = img._getexif()
            if exif is None:
                flags.append("No EXIF metadata found (possible stripping)")
                return flags

            exif_data = {ExifTags.TAGS.get(k, k): v for k, v in exif.items()}

            if "Software" in exif_data:
                sw = str(exif_data["Software"]).lower()
                if any(kw in sw for kw in ["photoshop", "gimp", "midjourney", "stable diffusion"]):
                    flags.append(f"Editing software detected in EXIF: {exif_data['Software']}")

            if "DateTimeOriginal" not in exif_data and "DateTime" not in exif_data:
                flags.append("Missing timestamp in EXIF metadata")
        except Exception as e:
            flags.append(f"EXIF parse error: {str(e)}")
        return flags
